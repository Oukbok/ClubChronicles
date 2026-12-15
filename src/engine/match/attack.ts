// =============================================================================
// Angriff in Einzelduellen: Die Taktik wählt den Angriffsweg (tacticPlan.ts),
// jeder Schritt wird zwischen zwei konkreten Spielern mit passenden Attributen
// entschieden (skills.ts):
//   Kombination  Pass (Passspiel/Übersicht) gegen Abfangen (Antizipation), dann
//                Zweikampf im Strafraum oder Distanzschuss
//   Flanke       Außen gegen Außenverteidiger, dann Kopfballduell (hoch) bzw.
//                Duell um die flache Hereingabe; Torwart kann abfangen
//   Steilpass    Pass in die Tiefe, Abseitslinie, Laufduell, Eins gegen eins
//   Dribbling    Dribbling gegen Tackling (Foul möglich)
//   Langer Ball  Weiter Schlag, Kopfballduell des Zielspielers, zweiter Ball
//   Konter       nach Ballgewinn: Laufduell gegen die zurückeilende Abwehr
// Die Mannschaftsstärke (Angriff gegen Abwehr, Heimvorteil, Ausrichtung) wirkt
// als Verschiebung `adv` in allen Duellen.
// =============================================================================
import type { MatchSim } from './sim';
import { fieldPlayers, frictionBias, onPitch, tacticsOf, type TeamState } from './state';
import { shot, card } from './actions';
import { corner, freeKick, penalty } from './setpieces';
import {
  aerialSkill, boxSkill, countDuel, crossSkill, dribbleSkill, duelP, interceptSkill, keeperValue, longPassSkill,
  paceSkill, passSkill, recoverSkill, tackleSkill, timingSkill, weighted,
} from './skills';
import { ROUTES, type Route } from './tacticPlan';
import { chooseRoute, holdP, pressDuelF, pressResSkill, routeFit, squareP } from './decide';
import { chooseStance, defAction } from './defend';
import { airBias, bodyBias } from './physical';
import { laneAdv, pressResist, type Lane } from '../defCover';
import type { DefAction, MPlayer, Side } from './types';
import { bigI, dBias, dribF, forcesShot, foulF, gkKickF, layF, laysOff, longF, markerOf, offF, passBiasI, runF, shotQ, steilPassF, steilQ } from './instr';
import { isCentreForward, isWidePosition, sideOf } from '../positions';
import {
  commBias, counterPaceF, errorTraitF, kickF, kickValue, lapseBias, paceDribBias, raceP, REF, steilRouteF, teamworkBias,
  whyAerial, whyDribble, whyIntercept, whyPass, whyRace, type Why,
} from './traits';

const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
/** Wie stark die Mannschaftsstärke (Angriff/Abwehr, Heimvorteil, Ausrichtung) die Duelle verschiebt. */
const LAMBDA = 0.4;
/** Zusätzlicher Heimvorteil in den Duellen (Publikum, Platzkenntnis, Schiedsrichter). */
const HOME_EXTRA = 0.75;

// Grund-Logits je Situation (Kalibrierung über `node scripts/matchbench.mjs`).
const B = {
  kurz: 0.75, box: -0.65, cross: 0.55, air: -0.7, low: -0.45, steil: 0.1, race: -0.55, drib: -0.25, longball: 0.2, airLong: -0.5,
  counterPass: 0.9, counterRace: 0.35,
};

export const pulse = (sim: MatchSim, side: Side, v: number) => { sim.pulse += side === 'home' ? v : -v; };
export const keeperOf = (t: TeamState) => onPitch(t).find((m) => m.group === 'GK');
export const fieldOf = fieldPlayers;

/** Verhältnis Angriff/Abwehr inkl. Heimvorteil, Druckphase, Ausrichtung und Zurufen. */
export function threat(sim: MatchSim, T: TeamState, O: TeamState): number {
  const ha = Math.sqrt(sim.era.homeAdvantage);
  const home = T.side === 'home' ? ha : 1 / ha;
  const momBoost = 1 + 0.03 * (T.side === 'home' ? sim.mom : -sim.mom);
  const a = T.units.attack * T.mods.att * home * momBoost;
  const d = O.units.defense * O.mods.def * (0.85 + 0.15 * (O.units.keeper / 65));
  return Math.pow(a / Math.max(1, d), sim.derby ? 0.97 : 1);
}

/** Logit-Vorteil der angreifenden Mannschaft. */
export const advantage = (sim: MatchSim, T: TeamState, O: TeamState) =>
  LAMBDA * Math.log(threat(sim, T, O)) + (T.side === 'home' ? HOME_EXTRA : -HOME_EXTRA) * Math.log(sim.era.homeAdvantage);

// -----------------------------------------------------------------------------
// Rollen: wer ist an welcher Aktion beteiligt?
// -----------------------------------------------------------------------------

// Einzelanweisungen/Bewachung (instr.ts): aF/dF/pF Beteiligung aus „Position“, „Anlaufen“, „Läufe“; mkF = eng gedeckt, seltener am Ball.
export function attRole(m: MPlayer): number { return attRole0(m) * (m.rf ? m.rf[0] : 1) * m.aF * m.mkF; }
function attRole0(m: MPlayer): number {
  if (m.group === 'ATT') return isCentreForward(m.pos) ? 3.2 : isWidePosition(m.pos) ? 2.1 : 2.6;
  if (m.group === 'MID') return m.pos === 'OM' ? 1.8 : isWidePosition(m.pos) ? 1.2 : m.pos === 'DM' ? 0.45 : 0.8;
  if (m.group === 'DEF') return isWidePosition(m.pos) ? 0.3 : 0.18;
  return 0;
}
export function defRole(m: MPlayer): number { return defRole0(m) * (m.rf ? m.rf[1] : 1) * m.dF; }
function defRole0(m: MPlayer): number {
  if (m.group === 'DEF') return isWidePosition(m.pos) ? 2.0 : 2.6;
  if (m.group === 'MID') return m.pos === 'DM' ? 1.8 : m.pos === 'OM' ? 0.5 : 1.0;
  if (m.group === 'ATT') return 0.2;
  return 0;
}
function passRole(m: MPlayer): number { return passRole0(m) * (m.rf ? m.rf[2] : 1) * m.pF * m.mkF; }
function passRole0(m: MPlayer): number {
  if (m.group === 'MID') return m.pos === 'OM' ? 2.2 : m.pos === 'DM' ? 1.6 : 2;
  if (m.group === 'DEF') return m.pos === 'LIB' ? 1.4 : 0.9;
  if (m.group === 'ATT') return 0.8;
  return 0.1;
}
function wideRole(m: MPlayer): number { return wideRole0(m) * (m.rf ? m.rf[3] : 1) * m.mkF; }
function wideRole0(m: MPlayer): number {
  const w = isWidePosition(m.pos);
  if (m.group === 'ATT') return w ? 3 : 0.4;
  if (m.group === 'MID') return w ? 2.5 : m.pos === 'OM' ? 1 : 0.5;
  if (m.group === 'DEF') return w ? 1.8 : 0.05;
  return 0;
}
function wideDefRole(m: MPlayer): number { return wideDefRole0(m) * (m.rf ? m.rf[4] : 1); }
function wideDefRole0(m: MPlayer): number {
  const w = isWidePosition(m.pos);
  if (m.group === 'DEF') return w ? 3 : 1;
  if (m.group === 'MID') return w ? 1.6 : m.pos === 'DM' ? 0.8 : 0.3;
  if (m.group === 'ATT') return w ? 0.6 : 0.05;
  return 0;
}
/**
 * Wer stellt sich dem Angreifer? (Wunsch Pascal 12/2026) Meist ein Verteidiger, am ehesten der direkte
 * Gegenspieler auf seiner Seite (Rechtsaußen ↔ Linksverteidiger, Mittelstürmer ↔ Innenverteidiger),
 * manchmal ein anderer Verteidiger, selten ein Mittelfeldspieler. Faktor auf die bisherige Rollenwahl.
 */
function facingF(att: MPlayer, m: MPlayer): number {
  const sa = sideOf(att.pos), sd = sideOf(m.pos);
  const facing = sa === 'L' ? 'R' : sa === 'R' ? 'L' : 'C';
  return (m.group === 'DEF' ? 2 : 1) * (sd === facing ? 3 : sd === 'C' || facing === 'C' ? 1 : 0.3);
}
/** Zielspieler in der Luft (bei Standards rücken die Innenverteidiger mit auf). */
export function airRole(m: MPlayer, setPiece: boolean): number { return airRole0(m, setPiece) * (m.rf ? m.rf[5] : 1) * (setPiece ? 1 : m.mkF); }
function airRole0(m: MPlayer, setPiece: boolean): number {
  if (m.group === 'ATT') return isCentreForward(m.pos) ? 4 : 1.6;
  if (m.group === 'MID') return m.pos === 'OM' ? 1 : 0.6;
  if (m.group === 'DEF') return setPiece ? (isWidePosition(m.pos) ? 0.5 : 2.2) : 0.25;
  return 0;
}
export function airDefRole(m: MPlayer): number { return airDefRole0(m) * (m.rf ? m.rf[6] : 1); }
function airDefRole0(m: MPlayer): number {
  if (m.group === 'DEF') return isWidePosition(m.pos) ? 1.2 : 3;
  if (m.group === 'MID') return m.pos === 'DM' ? 1.4 : 0.5;
  if (m.group === 'ATT') return isCentreForward(m.pos) ? 0.6 : 0.2;
  return 0;
}

const sq = (v: number) => (v / 60) * (v / 60);
/**
 * Beteiligten nach Gewicht ziehen (`slot` = Nummer der Situation, nur zur Kennzeichnung;
 * `pitch` = alle Spieler auf dem Platz statt nur Feldspieler; `not` = darf nicht gezogen werden).
 * Die Gewichte nutzen die zwischengespeicherten Fähigkeiten (skills.ts) – deshalb ohne eigene Tabellen.
 */
export function pickC(sim: MatchSim, T: TeamState, _slot: number, w: (m: MPlayer) => number, not?: MPlayer, pitch = false): MPlayer | undefined {
  const ms = pitch ? onPitch(T) : fieldOf(T);
  return weighted(sim.rng, ms, not ? (m) => (m === not ? 0 : w(m)) : w);
}

/**
 * Wie `pickC`, aber nie leer (vorher `pickC(…)!`): Haben alle Kandidaten Gewicht 0 (selten, z. B. nur ein Feldspieler
 * mit Eignung), nimmt der Ausgeschlossene `not` die Aufgabe, sonst ein beliebiger Feldspieler. Der Rückfall greift nur
 * dort, wo das Spiel früher mit „Cannot read properties of undefined“ abbrach (Kontrolllauf 11/2026) – sonst gleiche
 * Zufallsfolge wie zuvor.
 */
export function pickMust(sim: MatchSim, T: TeamState, slot: number, w: (m: MPlayer) => number, not?: MPlayer): MPlayer {
  const r = pickC(sim, T, slot, w, not);
  if (r) return r;
  if (not) return not;
  const f = fieldOf(T);
  const ms = f.length ? f : onPitch(T);
  return ms[Math.floor(sim.rng() * ms.length)];
}

// -----------------------------------------------------------------------------
// Ausgang eines gescheiterten Angriffs
// -----------------------------------------------------------------------------

type FailKind = 'intercept' | 'tackle' | 'aerial' | 'claim' | 'cross_blocked' | 'race' | 'recycle' | 'longball';

function fail(sim: MatchSim, T: TeamState, O: TeamState, kind: FailKind, loser?: MPlayer, winner?: MPlayer, why?: Why, defAct?: DefAction): void {
  sim.note('attack_fail', { side: T.side, player: loser?.id, other: winner?.id, fail: kind, why, defAct });
  // Gegenpressing: Ball nach dem Verlust sofort zurück – kein Konter des Gegners, oft eine Chance gegen die ungeordnete Abwehr
  if (T.plan.regain && (kind === 'intercept' || kind === 'tackle' || kind === 'race') && sim.rng() < T.plan.regain) return regain(sim, T, O, winner);
  if (loser?.mkBy && loser.mkBy === winner) { loser.impact -= 0.08; winner.impact += 0.04; } // vom Bewacher abgemeldet (instr.ts)
  // Ballgewinn → Konter. Abgefangene Pässe und gewonnene Zweikämpfe im Mittelfeld kontern am besten.
  // Schnelle Angreifer gegen langsame Abwehr kontern öfter, Laufbereitschaft der Verlierer bremst (traits.ts);
  // nach einer gefangenen Flanke entscheidet der Abschlag des Torwarts.
  const kindF = kind === 'intercept' || kind === 'tackle' ? 1.25 : kind === 'race' ? 1.1 : kind === 'recycle' ? 0.4 : kind === 'claim' ? 0.65 * kickF(winner) : 0.65;
  const eraF = sim.year < 1985 ? 0.93 : sim.year < 2000 ? 1.08 : sim.year < 2010 ? 1.18 : sim.year < 2020 ? 1.3 : 1.38;
  if (sim.rng() < 0.11 * kindF * eraF * O.plan.counter * T.mods.exposed * counterPaceF(O.tr, T.tr)) counter(sim, O, T, winner);
}

const RBASE = { kurz: 0, flanke: 0, steil: 0, dribbling: 0, weit: 0 } as Record<Route, number>;
const FLANK_LANES: readonly Lane[] = [0, 2], ALL_LANES: readonly Lane[] = [0, 1, 2];

/** Anteil des Pressingrisikos beim Umlaufenlassen (Geduld, P3). */
const HOLD_PRESS = 0.5;
/** Gestellter Dribbler dreht öfter ab (P4, Anteil zusätzlich). */
const JOCK_RECYCLE = 0.08;
/** Grundwert fürs sichere Umlaufen (Logit; ≈ 88 % bei gleich starken Spielern). */
const HOLD_B = 2;
/**
 * Pressing des Gegners im Aufbau (P3): Jäger von O gegen den Spieler am Ball von T. Taktik (lange Bälle) und
 * Spielkontrolle der Elf zählen wie bisher, dazu das Duell der beiden (decide.ts `pressDuelF`).
 */
function tryPress(sim: MatchSim, T: TeamState, O: TeamState, k: number): boolean {
  const hunter = pickC(sim, O, 6, (m) => (m.group === 'DEF' ? 0.15 : m.group === 'MID' ? 1 : 1.2) * (0.4 + m.p.attributes.workRate / 100) * (0.5 + m.energy / 200));
  const carrier = pickC(sim, T, 6, (m) => (m.group === 'ATT' ? 0.3 : m.group === 'DEF' ? 1.3 : 1));
  const p = O.pressWin * k * pressResist(tacticsOf(T)?.buildup, T.units.control) * pressDuelF(carrier, hunter);
  if (sim.rng() >= p) return false;
  pressWin(sim, T, O, hunter, carrier);
  return true;
}
/** O erobert den Ball im Aufbau von T (Pressing vorn); kurzer Weg zum Tor → oft ein Gegenangriff. */
function pressWin(sim: MatchSim, T: TeamState, O: TeamState, hunter?: MPlayer, lost?: MPlayer): void {
  if (hunter) hunter.tackles++;
  sim.note('regain', { side: O.side, player: hunter?.id, other: lost?.id, detail: 'press' });
  if (sim.rng() < PRESS_COUNTER) counter(sim, O, T, hunter);
}
/** Anteil der Ballgewinne vorn, aus denen ein schneller Gegenangriff wird. */
const PRESS_COUNTER = 0.35;

function regain(sim: MatchSim, T: TeamState, O: TeamState, lost?: MPlayer): void {
  const hunter = pickC(sim, T, 6, (m) => (m.group === 'DEF' ? 0.4 : 1) * attRole(m) * (0.5 + m.energy / 200)) ;
  if (sim.rng() < 0.4) {
    const sh = pickC(sim, T, 1, attRole, hunter) ?? hunter;
    if (sh) return void shot(sim, T, O, { build: 'gegenpressing', type: sim.rng() < 0.2 ? 'big' : 'normal', shooter: sh, assister: hunter !== sh ? hunter : undefined, q: 1.05, other: lost?.id });
  }
  sim.note('regain', { side: T.side, player: hunter?.id, other: lost?.id });
}

/** Grund nur ermitteln, wenn ihn jemand liest (Textmodus/Benchmarks). */
const told = (sim: MatchSim) => sim.live || sim.trace;

// -----------------------------------------------------------------------------
// Angriff
// -----------------------------------------------------------------------------

export function attack(sim: MatchSim, T: TeamState, O: TeamState): void {
  const rng = sim.rng;
  pulse(sim, T.side, 0.3);
  // `loose`: Manndecker/Fokus des Gegners lassen an anderer Stelle Raum (instr.ts)
  let adv = advantage(sim, T, O) + (O.loose ?? 0);
  const fT = fieldOf(T), fO = fieldOf(O);
  if (!fT.length || !fO.length) return;

  // Fehler des Gegners im Aufbau (Pressing, Tempo, Wetter, schwache Ballkontrolle) → Großchance
  const errP = 0.0075 * O.mods.errors * (1 + 0.6 * T.plan.pressBias) * (sim.weather === 'regen' || sim.weather === 'schnee' ? 1.2 : 1)
    * clamp(62 / Math.max(30, O.units.control), 0.7, 1.5)
    // Pressingresistenz, Konzentration (spät doppelt), Kommandos, Führung gegen Laufbereitschaft/Aggressivität (traits.ts)
    * errorTraitF(O.tr, T.tr, sim.minute);
  if (rng() < errP) {
    const culprit = weighted(rng, fO, (m) => (m.group === 'ATT' ? 0 : m.group === 'DEF' ? 2 : 1) * (120 - m.p.attributes.composure * 0.6 - (m.p.attributes.experience ?? 50) * 0.4));
    if (culprit) { culprit.errors++; culprit.impact -= 0.5; }
    const sh = pickC(sim, T, 1, attRole);
    if (sh) shot(sim, T, O, { build: 'fehler', type: 'big', shooter: sh, q: 1, culprit: culprit?.id });
    return;
  }

  // Ballgewinn vorn (Pressing, Pascal 13.12.2026, match/cover.ts): der Angriff endet schon im Aufbau, oft mit Gegenangriff.
  // P3 (decide.ts): Spieler am Ball gegen den Jäger des Gegners – Pressingresistenz je Spieler statt nur der Elf.
  if (O.pressWin && tryPress(sim, T, O, 1)) return;

  const r = T.plan.route;
  // Schnelle Angreifer suchen gegen langsame bzw. hoch stehende Abwehr öfter den Steilpass (traits.ts);
  // Einzelanweisungen „Dribbling“/„Läufe in die Tiefe“ verschieben die Wege der Mannschaft leicht.
  const sf = steilRouteF(T.tr, O.tr, O.plan.lineHigh) * (T.insAny ? T.rSt ?? 1 : 1);
  const fd = T.insAny ? T.rDr ?? 1 : 1;
  const base = RBASE;
  for (const k of ROUTES) base[k] = r[k] * (k === 'steil' ? sf : k === 'dribbling' ? fd : 1);
  // Entscheidung am Ball (P2, decide.ts): der Spieler, der den Angriff aufbaut, wählt den Weg nach Passung,
  // Entscheidungen, Übersicht und Flair; die Taktik bleibt die Vorgabe.
  let decider = pickMust(sim, T, 2, (m) => passRole(m) * sq(passSkill(m)));
  let route: Route = chooseRoute(sim, T, O, decider, base);
  // Ballbesitz in Phasen (P3): passt der Weg schlecht, lässt der Entscheider den Ball laufen; ein Mitspieler
  // sucht neu (einmal). Gegen Pressing kostet das Umlaufen Risiko.
  if (rng() < holdP(T, decider, routeFit(sim, T, O)[route])) {
    if (O.pressWin && tryPress(sim, T, O, HOLD_PRESS)) return;
    // Umlaufen ist nicht umsonst: wer schwach passt oder hektisch ist, verliert den Ball dabei (typisch ≈ 12 %).
    const icp = pickMust(sim, O, 4, (m) => defRole(m) * (interceptSkill(m) / 60));
    if (rng() >= duelP(passSkill(decider) * 0.6 + pressResSkill(decider) * 0.4, interceptSkill(icp), HOLD_B + T.plan.passBias - O.plan.pressBias)) {
      icp.tackles++; icp.impact += 0.04;
      return fail(sim, T, O, 'recycle', decider, icp);
    }
    const d2 = pickMust(sim, T, 2, (m) => passRole(m) * sq(passSkill(m)), decider);
    decider = d2;
    route = chooseRoute(sim, T, O, decider, base);
  }
  // Angriffsweg (Wunsch Pascal 13.12.2026, match/cover.ts): wo der Gegner den Raum nicht abdeckt, Bonus; Flanken nur außen.
  const ln = T.lanes;
  if (ln) {
    const pl = route === 'flanke' ? ln.p[0] + ln.p[2] : 1;
    let x = rng() * pl, lane: Lane = 2;
    for (const l of route === 'flanke' ? FLANK_LANES : ALL_LANES) { x -= ln.p[l]; if (x <= 0) { lane = l; break; } }
    adv += laneAdv(ln.red[lane], lane);
  }
  switch (route) {
    case 'kurz': return kurz(sim, T, O, fT, fO, adv, decider);
    case 'flanke': return flanke(sim, T, O, fT, fO, adv);
    case 'steil': return steil(sim, T, O, fT, fO, adv, decider);
    case 'dribbling': return dribbling(sim, T, O, fT, fO, adv);
    case 'weit': return weit(sim, T, O, fT, fO, adv);
  }
}

function offside(sim: MatchSim, T: TeamState, runner: MPlayer, passer: MPlayer, build: 'kurzpass' | 'weit'): void {
  T.stats.offsides++;
  sim.emit('offside', { side: T.side, player: runner.id, assist: passer.id, build });
}

/** Pass zählen (Spieler + Team). */
function passed(T: TeamState, m: MPlayer, ok: boolean): void {
  m.passes++; T.stats.passes++;
  if (ok) { m.passesOk++; T.stats.passesOk++; }
}

/** Foul in aussichtsreicher Lage: Karte, dann Elfmeter oder Freistoß. */
function attackFoul(sim: MatchSim, T: TeamState, O: TeamState, fouler: MPlayer, victim: MPlayer | undefined, sev: number, inBoxP: number, notbremse = false, detail?: 'tackle'): void {
  O.stats.fouls++;
  sim.emit('foul', { side: O.side, player: fouler.id, other: victim?.id, zone: 'att', detail });
  // Elfmeter je Spiel: Bundesliga 1963–2021 im Schnitt ~0,28, 2018/19 0,30, 2019/20 0,24
  const pen = sim.rng() < inBoxP * (sim.year < 1995 ? 1.6 : sim.year < 2010 ? 1.4 : 1.2);
  card(sim, O, fouler, sev, notbremseCard(sim, notbremse, pen));
  if (pen) penalty(sim, T, O);
  else freeKick(sim, T, O, victim);
}

/**
 * Notbremse je Epoche (Wunsch Pascal 12/2026, „Doppelbestrafung“):
 *  - bis 1989: kein automatischer Platzverweis – Karte nur nach Härte des Fouls;
 *  - 1990–2015: Rot, im Strafraum also Elfmeter und Rot;
 *  - ab 2016/17: im Strafraum meist nur Gelb (Versuch, den Ball zu spielen), Rot nur noch bei
 *    Halten/Stoßen ohne Chance auf den Ball; außerhalb des Strafraums weiter Rot.
 */
function notbremseCard(sim: MatchSim, notbremse: boolean, pen: boolean): boolean | 'yellow' {
  if (!notbremse || sim.year < 1990) return false;
  if (pen && sim.year >= 2016) return sim.rng() < 0.7 ? 'yellow' : true;
  return true;
}

/** Wahrscheinlichkeit, dass ein geschlagener Verteidiger foult (Aggressivität, Härte-Taktik, schlechtes Tackling). */
function foulP(m: MPlayer, O: TeamState, base: number, victim?: MPlayer): number {
  const a = m.p.attributes;
  return base * (0.55 + a.aggression / 110) * (1.25 - a.tackling / 220) * O.plan.foul * O.mods.foul * foulF(m, victim);
}

// --- Kombination durch die Mitte ------------------------------------------------
function kurz(sim: MatchSim, T: TeamState, O: TeamState, fT: MPlayer[], fO: MPlayer[], adv: number, passer: MPlayer): void {
  const rng = sim.rng;
  const recv = pickC(sim, T, 3, attRole, passer) ?? passer;
  const icp = pickMust(sim, O, 4, (m) => defRole(m) * (interceptSkill(m) / 60));
  // Ballannahme des Empfängers und Teamwork der Elf helfen dem Pass (traits.ts)
  const touch = (recv.p.attributes.firstTouch - REF.touch) * 0.3;
  const ok = rng() < duelP(passSkill(passer) + touch, interceptSkill(icp), B.kurz + adv + T.plan.passBias - O.plan.pressBias + teamworkBias(T.tr) + passBiasI(passer) + frictionBias(T, passer, recv));
  passed(T, passer, ok);
  if (!ok) { icp.tackles++; icp.impact += 0.04; return fail(sim, T, O, 'intercept', passer, icp, told(sim) ? whyIntercept(icp, passer) : undefined); }
  if (rng() < (0.02 + 0.03 * O.plan.trap) * 2 * duelP(64, timingSkill(recv))) return offside(sim, T, recv, passer, 'kurzpass');
  // Am Strafraum: Distanzschuss (Neigung aus Taktik × Fernschuss-Wert) oder Weg in den Strafraum
  const ls = recv.p.attributes.longShots;
  if (rng() < T.plan.longShot * clamp((ls / 60) ** 1.2, 0.5, 1.6) * (1 - 0.15 * O.plan.lineHigh) * longF(recv)) {
    return void shot(sim, T, O, { build: 'kurzpass', type: 'long', shooter: recv, assister: rng() < 0.4 ? passer : undefined, q: 1 });
  }
  const def = (recv.mkBy ? markerOf(sim, recv) : undefined) ?? pickC(sim, O, 5, (m) => defRole(m) * facingF(recv, m) * (tackleSkill(m) / 60), icp) ?? icp;
  const att = (dribbleSkill(recv) + boxSkill(recv)) / 2;
  // Abwehrhaltung (P4, defend.ts): am Strafraum draufgehen oder stellen
  const st = chooseStance(sim, def, recv, true);
  const eng = st.engage, stQ = st.q, stFoul = st.foul;
  const dv = st.dv * O.mods.duel;
  // Spät lässt die Konzentration einer unkonzentrierten Abwehr nach (traits.ts)
  const p = duelP(att, dv, B.box + st.bias + adv + T.plan.workBias + T.plan.threat - O.plan.tackleBias + lapseBias(O.tr, sim.minute) - dBias(def, recv) + bodyBias(recv, def));
  const won = rng() < p;
  const da = defAction(sim, def, recv, eng, !won);
  countDuel(won ? recv : def, won ? def : recv, won ? T.stats : O.stats, won ? O.stats : T.stats);
  if (won) {
    if (rng() < foulP(def, O, 0.14, recv) * stFoul) return attackFoul(sim, T, O, def, recv, 1.3, 0.16);
    const margin = clamp(1 - p, 0.1, 0.9); // knapp gewonnen = enge Lage, klar gewonnen = frei
    // Übersicht des Passgebers: der eine Pass, der die Abwehr aushebelt
    const big = rng() < 0.05 + 0.25 * (1 - margin) * (1 - margin) + (passer.p.attributes.vision - REF.vision) / 400 + bigI(passer);
    const why = told(sim) ? (big ? whyPass(passer, recv, icp) : undefined) ?? whyDribble(recv, def, true) : undefined;
    // „Schüsse: selten“ – er legt aus guter Lage öfter auf den besser postierten Mitspieler ab (kann abgefangen werden)
    if (laysOff(sim, recv)) return layOff(sim, T, O, recv, def, 'kurzpass', big, (0.8 + 0.5 * (1 - margin)) * stQ);
    // Selbst schießen oder ablegen (P5, decide.ts): Ehrgeiz/Flair gegen Teamwork, Entscheidungen
    const mate = pickC(sim, T, 41, attRole, recv);
    if (mate && rng() < squareP(recv, mate)) return layOff(sim, T, O, recv, def, 'kurzpass', big, (0.8 + 0.5 * (1 - margin)) * stQ, mate);
    return void shot(sim, T, O, { build: 'kurzpass', type: big ? 'big' : 'normal', shooter: recv, assister: passer, q: (0.8 + 0.5 * (1 - margin)) * shotQ(recv) * stQ, other: def.id, why, defAct: da });
  }
  if (forcesShot(sim, recv)) return void shot(sim, T, O, { build: 'kurzpass', type: 'normal', shooter: recv, assister: passer, q: 0.6, other: def.id, defAct: da });
  def.tackles++;
  return fail(sim, T, O, 'tackle', recv, def, told(sim) ? whyDribble(recv, def, false) : undefined, da);
}

/** Einzelanweisung „Schüsse: selten“: Ablage auf den besser postierten Mitspieler – bessere Chance, wenn sie ankommt. */
function layOff(sim: MatchSim, T: TeamState, O: TeamState, from: MPlayer, def: MPlayer, build: 'kurzpass' | 'flanke' | 'dribbling', big: boolean, q: number, mate0?: MPlayer): void {
  const mate = mate0 ?? pickC(sim, T, 41, attRole, from) ?? from;
  const ok = mate !== from && sim.rng() < 0.76 + (from.p.attributes.passing - 62) / 250;
  passed(T, from, ok);
  if (!ok) { def.tackles++; return fail(sim, T, O, 'intercept', from, def); }
  return void shot(sim, T, O, { build, type: big ? 'big' : 'normal', shooter: mate, assister: from, q: q * 1.15, other: def.id });
}

// --- Flanke ----------------------------------------------------------------------
function flanke(sim: MatchSim, T: TeamState, O: TeamState, fT: MPlayer[], fO: MPlayer[], adv: number): void {
  const rng = sim.rng;
  const crosser = pickMust(sim, T, 6, (m) => wideRole(m) * sq(crossSkill(m)));
  const wd = pickMust(sim, O, 7, wideDefRole);
  // Außen gegen Außen: Platz für die Flanke?
  const free = duelP(crossSkill(crosser) * 0.55 + dribbleSkill(crosser) * 0.25 + paceSkill(crosser) * 0.2, tackleSkill(wd) * O.mods.duel,
    B.cross + adv * 0.6 + T.plan.workBias + T.plan.crossBias - 0.5 * O.plan.tackleBias - dBias(wd, crosser));
  crosser.crosses = (crosser.crosses ?? 0) + 1; T.stats.crosses = (T.stats.crosses ?? 0) + 1;
  const freeOk = rng() < free;
  countDuel(freeOk ? crosser : wd, freeOk ? wd : crosser, freeOk ? T.stats : O.stats, freeOk ? O.stats : T.stats);
  if (!freeOk) {
    // Geblockte Flanke → Ecke (heute öfter: mehr Flanken unter Druck, 9,6–10,1 Ecken je Spiel)
    if (rng() < (sim.year < 1995 ? 0.36 : sim.year < 2005 ? 0.4 : 0.44)) return corner(sim, T, O, crosser);
    return fail(sim, T, O, 'cross_blocked', crosser, wd);
  }
  const cq = crossSkill(crosser);
  const high = rng() < T.plan.highCross;
  const gk = keeperOf(O);
  if (high) {
    // Torwart fängt die Flanke ab (Hohe Bälle gegen Flankenqualität)
    if (gk && rng() < 0.11 * clamp((keeperValue(gk, 'air') / 65) ** 2, 0.4, 2) * clamp(68 / Math.max(30, cq), 0.6, 1.6)) {
      gk.claims = (gk.claims ?? 0) + 1;
      return fail(sim, T, O, 'claim', crosser, gk);
    }
    const tgt = pickC(sim, T, 8, (m) => airRole(m, false) * sq(aerialSkill(m)), crosser) ?? crosser;
    const dd = (tgt.mkBy ? markerOf(sim, tgt) : undefined) ?? pickMust(sim, O, 9, (m) => airDefRole(m) * sq(aerialSkill(m)));
    // Deckung (Zuordnung im Strafraum) und Kommandos des Torwarts helfen der Abwehr (traits.ts)
    const p = duelP(aerialSkill(tgt) + (cq - 60) * 0.6, aerialSkill(dd) + markF(dd), B.air + adv * 0.5 - 0.15 * O.plan.lineHigh + (O.plan.zone > 0 ? 0.07 : 0) - commBias(O.tr) - dBias(dd, tgt) + airBias(tgt, dd));
    const won = rng() < p;
    aerial(T, O, won ? tgt : dd, won ? dd : tgt, won);
    if (won) {
      crosser.crossesOk = (crosser.crossesOk ?? 0) + 1; T.stats.crossesOk = (T.stats.crossesOk ?? 0) + 1;
      // Nicht jeder gewonnene Kopfball ist ein Torschuss (Ablage, Verlängerung ins Aus)
      if (rng() < 0.3 * layF(tgt)) return fail(sim, T, O, 'recycle', tgt, undefined);
      return void shot(sim, T, O, { build: 'flanke', type: 'header', shooter: tgt, assister: crosser, q: (0.75 + 0.6 * (1 - p)) * shotQ(tgt), other: dd.id, why: told(sim) ? whyAerial(tgt, dd) : undefined });
    }
    if (rng() < 0.15) return corner(sim, T, O, crosser);
    return fail(sim, T, O, 'aerial', tgt, dd, told(sim) ? whyAerial(dd, tgt) : undefined);
  }
  // Flache Hereingabe / Rückraum
  const tgt = pickC(sim, T, 10, (m) => attRole(m) * sq(boxSkill(m)), crosser) ?? crosser;
  const dd = (tgt.mkBy ? markerOf(sim, tgt) : undefined) ?? pickMust(sim, O, 11, (m) => defRole(m) * (interceptSkill(m) / 60));
  const p = duelP(boxSkill(tgt) + (cq - 60) * 0.55, interceptSkill(dd) + markF(dd) * 0.8, B.low + adv * 0.5 + lapseBias(O.tr, sim.minute) - dBias(dd, tgt));
  if (rng() < p) {
    crosser.crossesOk = (crosser.crossesOk ?? 0) + 1; T.stats.crossesOk = (T.stats.crossesOk ?? 0) + 1;
    if (rng() < 0.25 * layF(tgt)) return fail(sim, T, O, 'recycle', tgt, undefined);
    const big = rng() < 0.06 + 0.2 * (1 - p);
    if (laysOff(sim, tgt)) return layOff(sim, T, O, tgt, dd, 'flanke', big, 0.85 + 0.4 * (1 - p));
    return void shot(sim, T, O, { build: 'flanke', type: big ? 'big' : 'normal', shooter: tgt, assister: crosser, q: (0.85 + 0.4 * (1 - p)) * shotQ(tgt), low: true, other: dd.id });
  }
  dd.tackles++;
  if (rng() < 0.12) return corner(sim, T, O, crosser);
  return fail(sim, T, O, 'intercept', tgt, dd, told(sim) ? whyIntercept(dd, crosser) : undefined);
}

/** Deckung eines Verteidigers im Strafraum (Zuordnung, Gegenspieler nicht aus den Augen lassen), zentriert. */
const markF = (m: MPlayer) => (m.group === 'DEF' ? (m.p.attributes.marking - REF.marking) * 0.25 : 0);

/** Luftduell zählen. */
export function aerial(T: TeamState, O: TeamState, win: MPlayer, lose: MPlayer, attWon: boolean): void {
  const W = attWon ? T : O, L = attWon ? O : T;
  countDuel(win, lose, W.stats, L.stats);
  win.aerials = (win.aerials ?? 0) + 1; win.aerialsWon = (win.aerialsWon ?? 0) + 1; lose.aerials = (lose.aerials ?? 0) + 1;
  W.stats.aerials = (W.stats.aerials ?? 0) + 1; W.stats.aerialsWon = (W.stats.aerialsWon ?? 0) + 1;
  L.stats.aerials = (L.stats.aerials ?? 0) + 1;
}

// --- Steilpass -------------------------------------------------------------------
function steil(sim: MatchSim, T: TeamState, O: TeamState, fT: MPlayer[], fO: MPlayer[], adv: number, decider: MPlayer): void {
  const rng = sim.rng;
  // Der Entscheider spielt den Steilpass selbst – außer ein Mitspieler hat die Anweisung „Steilpässe“ (instr.ts).
  const passer = steilPassF(decider) >= 1 ? decider : pickMust(sim, T, 12, (m) => passRole(m) * sq(passSkill(m) * 0.7 + m.p.attributes.vision * 0.3) * steilPassF(m));
  const runner = pickC(sim, T, 13, (m) => attRole(m) * sq(paceSkill(m)) * runF(m), passer) ?? passer;
  const icp = pickMust(sim, O, 14, (m) => defRole(m) * (interceptSkill(m) / 60));
  const vis = (passer.p.attributes.vision - 60) * 0.25;
  const ok = rng() < duelP(passSkill(passer) + vis, interceptSkill(icp), B.steil + adv + 0.5 * T.plan.passBias - 0.5 * O.plan.pressBias + 0.5 * teamworkBias(T.tr) + passBiasI(passer) + frictionBias(T, passer, runner));
  passed(T, passer, ok);
  if (!ok) { icp.tackles++; return fail(sim, T, O, 'intercept', passer, icp, told(sim) ? whyIntercept(icp, passer) : undefined); }
  // Abseitslinie: Timing des Läufers gegen Linie/Falle; die Falle schnappt nur bei einer eingespielten Kette zu (Teamwork)
  const offP = (0.4 + 0.18 * O.plan.trap * (1 + 1.2 * teamworkBias(O.tr)) + 0.06 * O.plan.lineHigh) * (sim.year < 1990 ? 1.8 : sim.year < 2000 ? 1.45 : 1.2) * 2 * duelP(64, timingSkill(runner)) * offF(runner);
  if (rng() < offP) {
    T.stats.offsides++;
    sim.emit('offside', { side: T.side, player: runner.id, assist: passer.id, build: 'steilpass' });
    return;
  }
  const chaser = (runner.mkBy ? markerOf(sim, runner) : undefined) ?? pickMust(sim, O, 15, (m) => (m.group === 'DEF' ? 3 : m.pos === 'DM' ? 1 : 0.2) * facingF(runner, m) * sq(recoverSkill(m)));
  // Laufduell gegen die Linie: hoch = reines Tempo, tief = Stellungsspiel (traits.ts raceP)
  const p = raceP(runner, chaser, O.plan.lineHigh, B.race + adv * 0.5 + T.plan.workBias + T.plan.threat + O.plan.lineRisk + 0.3 * O.plan.trap - 0.14 * O.plan.zone - O.plan.sweep + lapseBias(O.tr, sim.minute) - dBias(chaser, runner));
  const won = rng() < p;
  countDuel(won ? runner : chaser, won ? chaser : runner, won ? T.stats : O.stats, won ? O.stats : T.stats);
  if (won) {
    if (rng() < foulP(chaser, O, 0.08, runner)) return attackFoul(sim, T, O, chaser, runner, 2.6, 0.21, rng() < 0.05);
    // Ballannahme im Lauf: wer den Ball sauber mitnimmt, hat die bessere Chance
    const q = (0.85 + 0.4 * (1 - p)) * (1 + (runner.p.attributes.firstTouch - REF.touch) / 250) * steilQ(passer) * shotQ(runner);
    return void shot(sim, T, O, { build: 'steilpass', type: rng() < 0.55 ? 'big' : 'normal', shooter: runner, assister: passer, q, other: chaser.id, why: told(sim) ? whyRace(runner, chaser, true, O.plan.lineHigh) : undefined });
  }
  chaser.tackles++;
  if (rng() < foulP(chaser, O, 0.06, runner)) return attackFoul(sim, T, O, chaser, runner, 1.4, 0.07);
  return fail(sim, T, O, 'race', runner, chaser, told(sim) ? whyRace(chaser, runner, false, O.plan.lineHigh) : undefined);
}

// --- Dribbling -------------------------------------------------------------------
function dribbling(sim: MatchSim, T: TeamState, O: TeamState, fT: MPlayer[], fO: MPlayer[], adv: number): void {
  const rng = sim.rng;
  const dr = pickMust(sim, T, 16, (m) => attRole(m) * sq(dribbleSkill(m)) * (0.6 + m.p.attributes.flair / 150) * dribF(m));
  const wide = isWidePosition(dr.pos);
  const def = (dr.mkBy ? markerOf(sim, dr) : undefined) ?? pickMust(sim, O, wide ? 40 : 17, (m) => (wide ? wideDefRole(m) : defRole(m)) * facingF(dr, m) * (tackleSkill(m) / 60));
  dr.dribbles = (dr.dribbles ?? 0) + 1; T.stats.dribbles = (T.stats.dribbles ?? 0) + 1;
  // Tempodribbling: ein schneller Flügelspieler lässt den langsameren Verteidiger einfach stehen (traits.ts)
  // Abwehrhaltung (P4, defend.ts): draufgehen oder stellen – nach Aggressivität, Entscheidungen, Lage
  const st = chooseStance(sim, def, dr, !wide);
  const eng = st.engage, stQ = st.q, stFoul = st.foul;
  const p = duelP(dribbleSkill(dr), st.dv * O.mods.duel, B.drib + st.bias + adv + T.plan.workBias + T.plan.dribBias - O.plan.tackleBias + paceDribBias(dr, def, wide) - dBias(def, dr) + bodyBias(dr, def));
  const won = rng() < p;
  const da = defAction(sim, def, dr, eng, !won);
  countDuel(won ? dr : def, won ? def : dr, won ? T.stats : O.stats, won ? O.stats : T.stats);
  if (!won && forcesShot(sim, dr)) return void shot(sim, T, O, { build: 'dribbling', type: 'normal', shooter: dr, q: 0.6, other: def.id, defAct: da });
  // Misslungenes Tackling (Spielerwerte 2.0, 12/2026): der Verteidiger kommt an den Mann statt an den Ball – Foul,
  // obwohl er das Duell nicht verloren hat. Dafür foult der geschlagene Verteidiger seltener (0,2 → 0,13), Fouls je Spiel bleiben gleich.
  if (!won && rng() < foulP(def, O, 0.07, dr) * stFoul) return attackFoul(sim, T, O, def, dr, 1.4, wide ? 0.07 : 0.12, false, 'tackle');
  if (!won) { def.tackles++; def.impact += 0.04; return fail(sim, T, O, 'tackle', dr, def, told(sim) ? whyDribble(dr, def, false) : undefined, da); }
  const why = told(sim) ? whyDribble(dr, def, true) : undefined;
  dr.dribblesOk = (dr.dribblesOk ?? 0) + 1; T.stats.dribblesOk = (T.stats.dribblesOk ?? 0) + 1;
  if (rng() < foulP(def, O, 0.13, dr) * stFoul) return attackFoul(sim, T, O, def, dr, 1.5, wide ? 0.09 : 0.15);
  const r = rng();
  const di = dr.ins; // „Schüsse“: bricht seltener ab bzw. spielt öfter weiter; „Fernschüsse“: zieht öfter aus der Distanz ab
  // Gestellt statt ausgespielt: der Verteidiger läuft mit, der Dribbler muss öfter abdrehen (P4)
  if (r > (di ? 1 - 0.2 * layF(dr) : 0.8) - (eng ? 0 : JOCK_RECYCLE)) return fail(sim, T, O, 'recycle', dr, undefined, undefined, da);
  // Flair: der Kreative sucht nach dem Dribbling öfter selbst den Abschluss
  if (r < 0.1 + 0.15 * (1 - p) + (dr.p.attributes.flair - REF.flair) / 450 + (di ? 0.05 * di.sh : 0)) return void shot(sim, T, O, { build: 'dribbling', type: 'solo', shooter: dr, q: (0.8 + 0.4 * (1 - p)) * shotQ(dr) * stQ, other: def.id, why, defAct: da });
  if (r < 0.45 && rng() < clamp((dr.p.attributes.longShots / 60) ** 1.2, 0.4, 1.5) * 0.7 * longF(dr)) {
    return void shot(sim, T, O, { build: 'dribbling', type: 'long', shooter: dr, q: 1, other: def.id, why, defAct: da });
  }
  if (wide && r < 0.75) {
    // Außen durchgebrochen → Flanke ohne weiteren Zweikampf
    const tgt = pickC(sim, T, 18, (m) => airRole(m, false) * sq(aerialSkill(m)), dr) ?? dr;
    const dd = pickMust(sim, O, 19, (m) => airDefRole(m) * sq(aerialSkill(m)), def);
    dr.crosses = (dr.crosses ?? 0) + 1; T.stats.crosses = (T.stats.crosses ?? 0) + 1;
    const pa = duelP(aerialSkill(tgt) + (crossSkill(dr) - 60) * 0.35, aerialSkill(dd) + markF(dd), B.air + 0.3 + adv * 0.5 - commBias(O.tr) + airBias(tgt, dd));
    const w = rng() < pa;
    aerial(T, O, w ? tgt : dd, w ? dd : tgt, w);
    if (!w) return fail(sim, T, O, 'aerial', tgt, dd, told(sim) ? whyAerial(dd, tgt) : undefined);
    dr.crossesOk = (dr.crossesOk ?? 0) + 1; T.stats.crossesOk = (T.stats.crossesOk ?? 0) + 1;
    return void shot(sim, T, O, { build: 'flanke', type: 'header', shooter: tgt, assister: dr, q: 0.8 + 0.5 * (1 - pa), other: dd.id, why: told(sim) ? whyAerial(tgt, dd) : undefined });
  }
  if (laysOff(sim, dr)) return layOff(sim, T, O, dr, def, 'dribbling', false, (0.9 + 0.4 * (1 - p)) * stQ);
  const mate = pickC(sim, T, 41, attRole, dr);
  if (mate && rng() < squareP(dr, mate)) return layOff(sim, T, O, dr, def, 'dribbling', false, (0.9 + 0.4 * (1 - p)) * stQ, mate);
  return void shot(sim, T, O, { build: 'dribbling', type: 'normal', shooter: dr, q: (0.9 + 0.4 * (1 - p)) * shotQ(dr) * stQ, other: def.id, why, defAct: da });
}

// --- Langer Ball -------------------------------------------------------------------
function weit(sim: MatchSim, T: TeamState, O: TeamState, fT: MPlayer[], fO: MPlayer[], adv: number): void {
  const rng = sim.rng;
  // Jeder fünfte lange Ball kommt direkt vom Torwart (Abschlag/Abwurf, Attribut Abschlag)
  const gkT = keeperOf(T);
  const fromGk = !!gkT && gkT.group === 'GK' && rng() < 0.2 * gkKickF(gkT);
  const passer = fromGk ? gkT! : pickMust(sim, T, 20, (m) => (m.group === 'DEF' ? 2 : m.pos === 'DM' ? 1.5 : m.group === 'MID' ? 0.8 : 0.2) * sq(longPassSkill(m)));
  const tgt = pickC(sim, T, 21, (m) => airRole(m, false) * sq(aerialSkill(m)), passer) ?? passer;
  const ok = rng() < duelP(fromGk ? kickValue(passer) : longPassSkill(passer), 62, B.longball + T.plan.threat + (fromGk ? -0.15 : 0));
  passed(T, passer, ok);
  if (!ok) return fail(sim, T, O, 'longball', passer, undefined);
  if (rng() < (0.06 + 0.06 * O.plan.trap) * 2 * duelP(64, timingSkill(tgt))) return offside(sim, T, tgt, passer, 'weit');
  const dd = (tgt.mkBy ? markerOf(sim, tgt) : undefined) ?? pickMust(sim, O, 22, (m) => airDefRole(m) * sq(aerialSkill(m)));
  const p = duelP(aerialSkill(tgt), aerialSkill(dd), B.airLong + adv * 0.5 - dBias(dd, tgt) + airBias(tgt, dd));
  const won = rng() < p;
  aerial(T, O, won ? tgt : dd, won ? dd : tgt, won);
  if (!won) return fail(sim, T, O, 'aerial', tgt, dd, told(sim) ? whyAerial(dd, tgt) : undefined);
  // Ablage auf den zweiten Mann
  const second = pickC(sim, T, 23, attRole, tgt) ?? tgt;
  const r = rng();
  // Zweiter Mann: „Schüsse“ und „Fernschüsse“ verschieben, ob er abschließt, abzieht oder neu aufbaut
  const si = second.ins;
  const a1 = si ? 0.32 + 0.07 * si.sh : 0.32, a2 = si ? a1 + 0.18 * longF(second) : 0.5, a3 = si ? a2 + 0.12 : 0.62;
  if (r < a1) return void shot(sim, T, O, { build: 'weit', type: 'normal', shooter: second, assister: tgt, q: (0.85 + 0.3 * (1 - p)) * shotQ(second), other: dd.id });
  if (r < a2) return void shot(sim, T, O, { build: 'weit', type: 'long', shooter: second, assister: tgt, q: 1 });
  if (r < a3) return void shot(sim, T, O, { build: 'weit', type: 'header', shooter: tgt, assister: passer, q: 0.75, other: dd.id });
  return fail(sim, T, O, 'recycle', second, undefined);
}

// --- Konter --------------------------------------------------------------------------
/** Gegenstoß von A gegen D nach Ballgewinn durch `winner`. */
export function counter(sim: MatchSim, A: TeamState, D: TeamState, winner?: MPlayer): void {
  const rng = sim.rng;
  const fA = fieldOf(A), fD = fieldOf(D);
  if (!fA.length || !fD.length) return;
  A.stats.counters = (A.stats.counters ?? 0) + 1;
  const adv = advantage(sim, A, D) + (D.loose ?? 0);
  const launcher = winner && winner.onPitch && winner.side === A.side ? winner : pickMust(sim, A, 24, (m) => passRole(m) * sq(passSkill(m)));
  const runner = pickC(sim, A, 25, (m) => attRole(m) * sq(paceSkill(m)) * 1.4 * runF(m), launcher) ?? launcher;
  const icp = pickMust(sim, D, 26, (m) => (m.group === 'MID' ? 2 : m.group === 'DEF' ? 1 : 0.3) * (interceptSkill(m) / 60));
  // Erster Pass nach Ballgewinn: Torwart mit Abschlag, Feldspieler kurz/lang (Lange Bälle), Teamwork der Läufer
  const lv = launcher.group === 'GK' ? kickValue(launcher) : passSkill(launcher) * 0.65 + longPassSkill(launcher) * 0.35;
  const ok = rng() < duelP(lv, interceptSkill(icp), B.counterPass + 0.5 * A.plan.passBias + 0.5 * teamworkBias(A.tr));
  passed(A, launcher, ok);
  if (!ok) { icp.tackles++; sim.note('attack_fail', { side: A.side, player: launcher.id, other: icp.id, fail: 'intercept', build: 'konter', why: told(sim) ? whyIntercept(icp, launcher) : undefined }); return; }
  if (rng() < (0.13 + 0.14 * D.plan.trap) * 2 * duelP(64, timingSkill(runner))) {
    A.stats.offsides++;
    sim.emit('offside', { side: A.side, player: runner.id, assist: launcher.id, build: 'konter' });
    return;
  }
  const chaser = (runner.mkBy ? markerOf(sim, runner) : undefined) ?? pickMust(sim, D, 27, (m) => (m.group === 'DEF' ? 3 : m.pos === 'DM' ? 1.2 : 0.2) * facingF(runner, m) * sq(recoverSkill(m)));
  // Konter-Laufduell: aufgerückte (hohe) Linie = reines Tempo, tiefe = Stellungsspiel (traits.ts raceP)
  const p = raceP(runner, chaser, D.plan.lineHigh, B.counterRace + adv * 0.5 + A.plan.workBias + D.plan.lineRisk - 0.1 * D.plan.zone - D.plan.sweep + lapseBias(D.tr, sim.minute) - dBias(chaser, runner));
  const won = rng() < p;
  countDuel(won ? runner : chaser, won ? chaser : runner, won ? A.stats : D.stats, won ? D.stats : A.stats);
  pulse(sim, A.side, 0.4);
  if (won) {
    if (rng() < foulP(chaser, D, 0.12)) return attackFoul(sim, A, D, chaser, runner, 2.6, 0.12, rng() < 0.06);
    const why = told(sim) ? (launcher.group === 'GK' && launcher.p.attributes.kicking >= 75 ? 'kicking' : whyRace(runner, chaser, true, D.plan.lineHigh)) : undefined;
    return void shot(sim, A, D, { build: 'konter', type: rng() < 0.62 ? 'counter' : 'normal', shooter: runner, assister: launcher, q: 0.85 + 0.4 * (1 - p), other: chaser.id, why });
  }
  chaser.tackles++;
  if (rng() < foulP(chaser, D, 0.1)) {
    D.stats.fouls++;
    sim.emit('foul', { side: D.side, player: chaser.id, other: runner.id, zone: 'mid', build: 'konter' });
    card(sim, D, chaser, 2.4, false);
    return;
  }
  sim.note('attack_fail', { side: A.side, player: runner.id, other: chaser.id, fail: 'race', build: 'konter', why: told(sim) ? whyRace(chaser, runner, false, D.plan.lineHigh) : undefined });
}
