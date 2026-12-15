// =============================================================================
// Abschluss, Fouls, Karten, Verletzungen, Elfmeterschießen.
// Angriffswege stehen in attack.ts, Standards in setpieces.ts.
// Der Abschluss: Torwahrscheinlichkeit = Chancenqualität (Art × Ausgang des
// vorherigen Duells) × Abschlusswert des Schützen gegen den Torwart in genau
// dieser Situation (Reflexe, Stellungsspiel, Eins gegen eins, Strafraum).
// =============================================================================
import { hasTrait } from '../playerTraits';
import { injuryRiskFactor } from '../injuryRisk';
import { injuryRateScale, pickDiagnosis, sampleDays, severityOfDays } from '../injuries';
import { careOptions } from '../../data/injuryCatalog';

/** Abgleich auf die echte Häufigkeit (gemessen mit `BAL=1 node scripts/sim.mjs`). */
const MATCH_INJURY_K = 1.6;
import { injuryEnergyFactor, injuryFreshFactor } from './fatigue';
import type { InjurySeverity } from '../../types';
import type { MatchSim } from './sim';
import { lineupChanged, onPitch, type TeamState } from './state';
import { matchBase, rating } from './team';
import { attRole, counter, keeperOf, pickC, pulse } from './attack';
import { aggrFoulF, kickF, leadPressF, REF, reboundF, whyFinish, type Why } from './traits';
import { corner, freeKick } from './setpieces';
import { blockSkill, boxSkill, duelP, finishSkill, keeperValue, weighted, type KeeperSituation, type ShotKind } from './skills';
import type { BuildKind, ChanceKind, DefAction, MPlayer, ShotOutcome } from './types';
import { cardF, gkLongF } from './instr';

/** Gesamtskala der Torgefahr (Kalibrierung über `node scripts/matchbench.mjs`). */
const GOAL_SCALE = 0.846;
/**
 * Wie stark Schütze und Torwart durchschlagen (Exponenten auf das Verhältnis zu 62). 12/2026 von 1,3/1,15
 * auf 0,7/0,6 (Wunsch Pascal): Schütze und Torwart multiplizieren sich – ein Spitzenteam traf sonst weit
 * über seinem xG (6,7 Tore aus 4,5 xG bei Stärkeunterschied 30). Echte Spitzenschützen liegen ≈ 10–20 % darüber.
 */
const FIN_EXP = 0.7, GK_EXP = 0.6;
/**
 * Schütze und Torwart um ihre typischen Werte zentriert (Plan „Spieler entscheiden nach ihren Werten“, P1, 12/2026):
 * Abschluss/Reflexe wirkten 60 → 85 kaum (Verwertung +0,6 Punkte). Um den typischen Schützen (≈ 70, tests/shotref.ts)
 * bzw. Torwart (≈ 80) schlagen sie jetzt stärker durch ({@link FIN_IND}/{@link GK_IND}); am typischen Wert ist der Faktor
 * gleich wie vorher, die Torzahl bleibt. Den größeren Abstand zwischen starken und schwachen Teams gleicht
 * `attack.ts` `LAMBDA` (abstrakte Mannschaftsstärke) aus – Gewicht wandert von der Stärke-Zahl zu den echten Werten.
 */
const FIN_REF = 70, GK_REF = 80, FIN_IND = 0.9, GK_IND = 0.85;
const FIN_BASE = Math.pow(FIN_REF / 62, FIN_EXP) * Math.pow(62 / GK_REF, GK_EXP);
/** Faktor Schütze gegen Torwart auf die Torwahrscheinlichkeit. */
export const finGkF = (fin: number, gk: number): number =>
  FIN_BASE * Math.pow(Math.max(1, fin) / FIN_REF, FIN_IND) * Math.pow(GK_REF / Math.max(20, gk), GK_IND);
/** Messhaken für Benchmarks (tests/shotref.ts): Schütze/Torwart-Werte je Schuss; im Spiel leer. */
export const shotTap: { f?: (fin: number, gk: number, kind: ChanceKind) => void } = {};

const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);

/** Grund-xG je Chancenart (vor Duell-Qualität). */
const XG: Record<ChanceKind, [number, number]> = {
  big: [0.26, 0.3], counter: [0.24, 0.26], solo: [0.22, 0.26], normal: [0.06, 0.1], header: [0.05, 0.09],
  long: [0.045, 0.045], freekick: [0.04, 0.05], penalty: [0.76, 0],
};
const SIT: Record<ChanceKind, KeeperSituation> = {
  big: 'oneOnOne', counter: 'oneOnOne', solo: 'oneOnOne', normal: 'shot', header: 'air', long: 'long', freekick: 'long', penalty: 'penalty',
};
const KIND: Record<ChanceKind, ShotKind> = {
  big: 'foot', counter: 'foot', solo: 'foot', normal: 'foot', header: 'header', long: 'long', freekick: 'freekick', penalty: 'penalty',
};
/** Anteil geblockter Schüsse und Anteil aufs Tor bei Fehlschüssen (Grundwerte). */
const BLOCK: Record<ChanceKind, number> = { big: 0.08, counter: 0.06, solo: 0.1, normal: 0.26, header: 0.06, long: 0.34, freekick: 0.3, penalty: 0 };
const ON_T: Record<ChanceKind, number> = { big: 0.52, counter: 0.5, solo: 0.5, normal: 0.42, header: 0.38, long: 0.38, freekick: 0.42, penalty: 0.7 };

export interface ShotSpec {
  build: BuildKind;
  type: ChanceKind;
  shooter: MPlayer;
  assister?: MPlayer;
  /** Chancenqualität aus dem vorherigen Duell (1 = normal). */
  q?: number;
  culprit?: string;
  /** Beteiligter Gegenspieler (Duell verloren) für den Kommentar. */
  other?: string;
  rebound?: boolean;
  sp?: 'corner' | 'freekick';
  low?: boolean;
  /** Entscheidendes Attribut des Duells davor (Kommentar). */
  why?: Why;
  /** Abwehraktion im Duell davor (P4, für 3D). */
  defAct?: DefAction;
}

export function shot(sim: MatchSim, T: TeamState, O: TeamState, s: ShotSpec): void {
  const rng = sim.rng;
  const { type, build, shooter, assister, rebound } = s;
  const [b0, b1] = XG[type];
  let xg = (b0 + rng() * b1) * clamp(s.q ?? 1, 0.5, 1.8);
  // Fernschüsse waren früher gefährlicher (Torhüter, Bälle, Plätze; Distanztore 1970er ≈ 20 %, heute ≈ 11 %)
  if (type === 'long') xg *= sim.year < 1985 ? 1.22 : sim.year < 1995 ? 1.15 : sim.year < 2005 ? 1.12 : sim.year < 2015 ? 1.2 : 1;
  if (build === 'fehler') xg = 0.3 + rng() * 0.3;
  if (rebound) xg = 0.12 + rng() * 0.18;

  // Druck des Moments – ein Kapitän mit Führungsqualität nimmt ihn der Mannschaft (traits.ts)
  const press = sim.pressureNow() * leadPressF(T.tr);
  let fin = finishSkill(shooter, KIND[type], press);
  // Nervenstärke allein vor dem Torwart: wer ruhig bleibt, schiebt ein (zusätzlich zum Anteil im Abschluss)
  if (SIT[type] === 'oneOnOne') fin *= 1 + (shooter.p.attributes.composure - REF.composure) / 220;
  const keeper = keeperOf(O);
  const gk = keeperValue(keeper, SIT[type], press);
  const wetBoost = (sim.weather === 'regen' || sim.weather === 'schnee') && (type === 'long' || type === 'freekick') ? 1.12 : 1;
  // Direkter Freistoß: der Spezialist zählt stärker (Schuss über die Mauer), zentriert auf den üblichen Schützen
  const fkF = type === 'freekick' ? Math.pow(fin / REF.fkFin, 1.1) : 1;
  // Schusskraft (Wunsch Pascal 12/2026): ein harter Schuss ist bei jedem Abschluss mit dem Fuß schwerer
  // zu halten – um den üblichen Schützen zentriert (85 ≈ +4 %, 55 ≈ −6 %), Kopfball/Elfmeter ohne.
  const powF = KIND[type] === 'header' || KIND[type] === 'penalty' ? 1 : clamp(1 + (shooter.p.attributes.shotPower - REF.power) / 300, 0.85, 1.12);
  shotTap.f?.(fin, gk, type);
  const pGoal = clamp(xg * finGkF(fin, gk) * sim.era.goalFactor * GOAL_SCALE * wetBoost * fkF * powF * (type === 'long' ? gkLongF(keeper) : 1), 0.006, 0.92);
  const big = xg >= 0.3;
  // Verhinderte Tore (Note des Torwarts, rating.ts): Torwahrscheinlichkeit dieses Schusses gegen den Torwart der
  // anderen Seite minus der gegen diesen – was er mehr (oder weniger) hält als sein Gegenüber, auch wenn der Schuss
  // danebengeht. Über eine Saison liegt ein üblicher Torwart so bei 0. Kostet keinen Zufall.
  if (keeper && keeper.group === 'GK') {
    const ko = keeperOf(T);
    const ref = ko && ko.group === 'GK' ? keeperValue(ko, SIT[type], press) : gk;
    const pRef = clamp(xg * finGkF(fin, ref) * sim.era.goalFactor * GOAL_SCALE * wetBoost * fkF * powF * (type === 'long' ? gkLongF(keeper) : 1), 0.006, 0.92);
    keeper.gkPrev = (keeper.gkPrev ?? 0) + pRef - pGoal;
  }

  // Angezeigter xG-Wert = Torwahrscheinlichkeit für einen durchschnittlichen Schützen
  xg *= GOAL_SCALE * sim.era.goalFactor;
  T.stats.shots++; shooter.shots++;
  T.stats.xg += xg; shooter.xg += xg;
  if (big) T.stats.bigChances++;
  if (assister) { assister.keyPasses++; assister.impact += 0.12; }
  pulse(sim, T.side, 0.6 + xg * 2);

  let outcome: ShotOutcome;
  let blocker: MPlayer | undefined;
  if (rng() < pGoal) outcome = 'goal';
  else {
    // Block: bester Verteidiger in der Schusslinie gegen Technik/Schussauswahl des Schützen
    const bp = BLOCK[type];
    if (bp > 0) {
      blocker = pickC(sim, O, 28, (m) => (m.group === 'DEF' ? 3 : m.group === 'MID' ? 1 : 0.1) * (m.group === 'GK' ? 0 : 1), undefined, true);
      const bv = blocker ? blockSkill(blocker) : 55;
      const sv = shooter.p.attributes.technique * 0.5 + shooter.p.attributes.decisions * 0.5;
      if (rng() < bp * 2 * duelP(bv, sv)) outcome = 'blocked';
    }
    // Aufs Tor: Genauigkeit des Schützen
    // Heute gehen weniger Schüsse aufs Tor (Daten 2005–2025: 36–38 % inkl. Tore)
    outcome ??= rng() < ON_T[type] * (0.75 + 0.5 * duelP(fin, 62)) * (sim.year < 2000 ? 1 : 0.86) ? 'saved'
      : rng() < 0.08 ? 'post'
      : type === 'header' || type === 'long' ? (rng() < 0.55 ? 'over' : 'wide') : (rng() < 0.45 ? 'over' : 'wide');
  }
  if (outcome === 'blocked' && blocker) { blocker.impact += 0.08; blocker.tackles++; }

  let ownGoal = false;
  let scorer = shooter;
  if (outcome === 'goal' && (type === 'header' || type === 'normal') && rng() < 0.065) {
    const def = weighted(rng, onPitch(O), (m) => (m.group === 'DEF' ? 1 : 0));
    if (def) { ownGoal = true; scorer = def; }
  }
  let disallowed = false;
  if (outcome === 'goal' && sim.era.var && rng() < 0.05) disallowed = true;
  else if (outcome === 'goal' && !sim.era.var && rng() < 0.025) disallowed = true; // Abseits/Foul vom Schiedsrichter gesehen

  if (outcome === 'goal' && !disallowed) {
    T.goals++;
    T.stats.shotsOnTarget++; shooter.shotsOnTarget++;
    if (ownGoal) { scorer.ownGoals++; scorer.impact -= 0.6; }
    else {
      shooter.goals++;
      shooter.impact += type === 'long' || type === 'freekick' ? 1.1 : big ? 0.8 : 0.95;
      if (assister) { assister.assists++; assister.impact += 0.45; }
    }
    // Torwart: nur ein kleiner Abzug je Gegentor – was er hätte halten können, zählen die verhinderten Tore (rating.ts)
    if (keeper) keeper.impact -= big ? 0.1 : type === 'long' ? 0.35 : 0.2;
    for (const d of onPitch(O)) if (d.group === 'DEF') d.impact -= 0.1;
    sim.incident(1);
    pulse(sim, T.side, 1.5);
  } else if (outcome === 'saved') {
    T.stats.shotsOnTarget++; shooter.shotsOnTarget++; O.stats.saves++;
    shooter.impact += 0.05;
    if (keeper) { keeper.saves++; keeper.impact += 0.12 + xg * 0.9; }
  }
  if (outcome !== 'goal' && big) { shooter.bigMissed++; shooter.impact -= 0.25; }
  if (outcome === 'goal' && disallowed) shooter.impact += 0.1;

  const fin2 = sim.live || sim.trace ? whyFinish(shooter, keeper, SIT[type] === 'oneOnOne' ? 'oneOnOne' : SIT[type] === 'long' ? 'long' : SIT[type] === 'air' ? 'air' : 'shot', outcome === 'goal' && !ownGoal && !disallowed, outcome === 'saved', xg) : undefined;
  sim.emit('chance', {
    side: T.side, player: scorer.id, assist: ownGoal ? undefined : assister?.id, keeper: keeper?.id, build,
    other: s.culprit ?? (outcome === 'blocked' ? blocker?.id : s.other), why: s.why, fin: fin2, defAct: s.defAct,
    chance: {
      type, xg: Math.round(xg * 100) / 100, outcome, big, ownGoal: ownGoal || undefined, disallowed: disallowed || undefined,
      rebound: rebound || undefined, sp: s.sp, low: s.low || undefined,
    },
  });
  if (disallowed) sim.emit('var', { side: T.side, player: scorer.id, detail: rng() < 0.6 ? 'abseits' : 'foul' });

  // Nachspiel: Abpraller (wer ist zuerst da?), Ecke
  if (outcome === 'saved' || outcome === 'blocked') {
    // Fangsicherheit: ein Torwart, der den Ball festhält, lässt keine Abpraller zu (nur nach Paraden)
    if (!rebound && rng() < 0.11 * (outcome === 'saved' ? reboundF(keeper) : 1)) {
      const r = pickC(sim, T, 29, (m) => attRole(m) * (boxSkill(m) / 60) ** 2, undefined, true);
      if (r) { shot(sim, T, O, { build: 'abpraller', type: 'normal', shooter: r, rebound: true, sp: s.sp, why: outcome === 'saved' && keeper && keeper.p.attributes.handling < 62 ? 'handling' : undefined }); return; }
    }
    if (rng() < (outcome === 'blocked' ? 0.4 : 0.3)) { corner(sim, T, O); return; }
    // Gehalten und festgehalten: schneller Abwurf/Abschlag leitet den Gegenstoß ein (Abschlag)
    if (outcome === 'saved' && keeper && keeper.onPitch && rng() < 0.055 * kickF(keeper) * O.plan.counter) counter(sim, O, T, keeper);
  }
}

// -----------------------------------------------------------------------------
// Fouls, Karten, Verletzungen
// -----------------------------------------------------------------------------

export function openPlayFoul(sim: MatchSim, T: TeamState, O: TeamState): void {
  const eraF = sim.era.foulRate;
  const derby = sim.derby ? 1.15 : 1;
  // Aggressivität der Elf: mehr Fouls im Spielaufbau (traits.ts)
  // Einzelanweisung „Zweikampf“ und „hart angehen“ (instr.ts): mehr Fouls, öfter vom Bewacher am Gegenspieler im Fokus
  const hb = T.hardBy && T.hardBy.onPitch && T.hardBy.mkOn?.onPitch ? T.hardBy : undefined;
  if (sim.rng() >= 0.096 * T.mods.foul * T.plan.foul * eraF * derby * aggrFoulF(T.tr) * (T.foulF ?? 1) * (hb ? 1.06 : 1)) return;
  let fouler = weighted(sim.rng, onPitch(T), (m) => (m.group === 'GK' ? 0 : m.group === 'DEF' ? 1.5 : m.group === 'MID' ? 1.4 : 0.8) * (0.4 + m.p.attributes.aggression / 100) * (m.ins ? 1 + 0.25 * m.ins.tk : 1));
  let victim = weighted(sim.rng, onPitch(O), (m) => (m.group === 'GK' ? 0 : 0.5 + m.p.attributes.dribbling / 100));
  if (hb && sim.rng() < 0.15) { fouler = hb; victim = hb.mkOn; }
  if (!fouler) return;
  T.stats.fouls++;
  const zone = sim.rng() < 0.6 ? 'mid' : 'def';
  sim.emit('foul', { side: T.side, player: fouler.id, other: victim?.id, zone });
  card(sim, T, fouler, 1, false);
  if (hb && victim === hb.mkOn && victim) victim.energy = Math.max(20, victim.energy - 1); // hart angegangen: kostet Kraft
  // Foul in der eigenen Hälfte nahe dem Strafraum → Freistoß in aussichtsreicher Lage für den Gegner
  if (zone === 'def' && sim.rng() < (sim.year < 1995 ? 0.5 : sim.year < 2005 ? 0.45 : sim.year < 2015 ? 0.5 : 0.6)) freeKick(sim, O, T, victim);
}

/** Karte nach einem Foul. `sev` > 1 = taktisches/hartes Foul. */
/** `notbremse`: true = sicher Rot, 'yellow' = sicher Gelb (Notbremse im Strafraum ab 2016, attack.ts `notbremseCard`). */
export function card(sim: MatchSim, T: TeamState, m: MPlayer, sev: number, notbremse: boolean | 'yellow'): void {
  const rng = sim.rng;
  const a = m.p.attributes;
  sev *= cardF(m); // Einzelanweisung „Zweikampf“ / Bewacher mit „hart angehen“
  const late = sim.minute > 70 ? 1.2 : 1;
  // Disziplin: Aggressivität gegen Ruhe/Konzentration; Erfahrung hilft in hitzigen Phasen (Derby, Schlussphase, Rückstand).
  const heated = sim.derby || sim.minute > 70 || sim.effDiff(T.side) < 0;
  const temper = (0.65 + a.aggression / 100 * 0.6 - a.composure / 100 * 0.12 - a.concentration / 100 * 0.08)
    * (heated ? 1.12 - (a.experience ?? 50) / 100 * 0.24 : 1);
  const derby = sim.derby ? 1.2 : 1;
  // Schiedsrichter verwarnen Gäste öfter; 0,6 → 0,4 seit dem höheren Heimvorteil 12/2026 (Karten je Seite unverändert).
  const ref = T.side === 'away' ? 1 + (sim.era.homeAdvantage - 1) * 0.4 : 1;
  const hot = hasTrait(m.p, 'hitzkopf') ? 2 : 1; // Merkmal Hitzkopf: doppelt so oft Rot
  if (notbremse === true || (notbremse !== 'yellow' && rng() < sim.era.redPerFoul * sev * temper * derby * T.mods.cards * hot)) {
    m.red++; m.impact -= 1.2;
    sendOff(sim, T, m, 'red');
    return;
  }
  const pY = sim.era.yellowPerFoul * sev * temper * late * derby * ref * T.mods.cards * (m.yellow ? 0.65 : 1);
  if (notbremse !== 'yellow' && rng() >= pY) return;
  if (m.yellow && !sim.era.yellowRed) {
    // Vor 1991/92 gibt es keine Gelb-Rote Karte: die zweite Verwarnung bleibt ohne Platzverweis.
    m.yellow++; m.impact -= 0.15; T.stats.yellow++;
    sim.emit('card', { side: T.side, player: m.id, card: 'yellow' });
    return;
  }
  if (m.yellow) {
    m.yellowRed++; m.impact -= 1.0;
    sendOff(sim, T, m, 'yellowRed');
  } else {
    m.yellow++; m.impact -= 0.15; T.stats.yellow++;
    // Zeitstrafe (Chronik „Blaue Karte“, nur mit Zukunftsregeln): ein Teil der Verwarnungen schickt den
    // Spieler zehn Minuten vom Platz (Torhüter ausgenommen). Würfel nur, wenn die Regel gilt.
    const binned = sim.era.sinBin > 0 && m.group !== 'GK' && rng() < sim.era.sinBin;
    if (binned) { m.onPitch = false; m.sinBin = 10; lineupChanged(T); sim.incident(0.5); }
    sim.emit('card', { side: T.side, player: m.id, card: 'yellow', ...(binned ? { detail: 'zeitstrafe' } : {}) });
  }
}

function sendOff(sim: MatchSim, T: TeamState, m: MPlayer, kind: 'red' | 'yellowRed'): void {
  m.onPitch = false; m.sentOff = true; m.minuteOut = sim.minute;
  T.stats.red++;
  if (kind === 'yellowRed') T.stats.yellow++;
  lineupChanged(T);
  sim.incident(1.5);
  sim.emit('card', { side: T.side, player: m.id, card: kind });
  // Torwart vom Platz: Feldspieler oder Ersatztorwart muss rein
  if (m.group === 'GK') {
    const sub = T.players.find((x) => !x.onPitch && !x.started && x.minuteOut === null && x.p.naturalPosition === 'TW');
    const out = onPitch(T).filter((x) => x.group === 'ATT').sort((x, y) => rating(x) - rating(y))[0] ?? onPitch(T)[0];
    if (sub && out && sim.subsLeft(T) > 0) {
      sim.substitute(T.side, out.id, sub.id, 'torwart');
      sub.pos = 'TW'; sub.group = 'GK'; sub.base = matchBase(sub.p, 'TW');
    }
  }
}

export function maybeInjury(sim: MatchSim, T: TeamState, O: TeamState): void {
  const hard = 1 + (O.mods.foul - 1) * 0.6;
  // Vorprüfung (Team). Ziel: 27,5 Verletzungen je 1000 Spielstunden ≈ 0,45 je Mannschaft und Spiel
  // (UEFA-Studie der Spitzenvereine, data/injuryCatalog.ts [E11]); MATCH_INJURY_K gleicht Energie/Frische/Anfälligkeit aus.
  if (sim.rng() >= 0.03 * hard) return;
  const cand = onPitch(T)[Math.floor(sim.rng() * onPitch(T).length)];
  if (!cand) return;
  const prone = (cand.p.development?.injuryProneness ?? 40) / 100;
  if (sim.rng() >= 0.12 * MATCH_INJURY_K * injuryRateScale() * (0.5 + prone) * injuryEnergyFactor(cand.energy) * injuryFreshFactor(cand.p.frische) * injuryRiskFactor(cand.p) * T.mods.injury * cand.hurtF) return;
  if (cand.injured && T.coach && !T.coach.autoSubs) return;
  // Diagnose und Ausfallzeit aus dem Verletzungskatalog (engine/injuries.ts).
  const def = pickDiagnosis('match', sim.year, sim.rng, cand.p);
  const t = careOptions(def, sim.year)[0];
  const days = sampleDays(t.days ?? def.days, sim.rng);
  const severity: InjurySeverity = severityOfDays(days);
  sim.injuries.set(cand.id, severity);
  sim.injuryInfo.set(cand.id, { code: def.id, days });
  cand.injured = true;
  sim.incident(1.5);
  // Kopfverletzungs-Wechsel (Chronik, fiktiv ab 2028/29): Verdacht auf Gehirnerschütterung = raus, Wechsel zählt nicht.
  const free = sim.era.concussionSub && def.type === 'concussion';
  // Leicht angeschlagen: spielt manchmal weiter (Wurf vor der Meldung, damit die Reihenfolge der Zufallszahlen gleich bleibt)
  const playsOn = severity === 'minor' && sim.rng() < 0.45 && !free;
  // Menschlicher Trainer ohne Co-Trainer-Wechsel: der Verletzte humpelt weiter, bis du reagierst (Textmodus hält an).
  const waits = !playsOn && !free && T.human && !!T.coach && !T.coach.autoSubs && sim.subsLeft(T) > 0;
  sim.emit('injury', { side: T.side, player: cand.id, severity, detail: waits ? 'wartet' : undefined });
  if (playsOn) { cand.energy = Math.max(20, cand.energy - 15); T.dirty = true; return; }
  if (waits) { cand.energy = Math.min(cand.energy, 35); cand.cond *= 0.9; T.dirty = true; return; }
  const rep = sim.subsLeft(T) > 0 || free ? sim.bestReplacement(T, cand) : undefined;
  if (!rep || !sim.substitute(T.side, cand.id, rep.id, 'verletzt', free)) { cand.onPitch = false; cand.minuteOut = sim.minute; lineupChanged(T); }
}

// -----------------------------------------------------------------------------
// Elfmeterschießen (ein Schuss pro step)
// -----------------------------------------------------------------------------

export function shootoutKick(sim: MatchSim): void {
  const s = sim.shoot;
  if (s.done) return;
  const side = s.next;
  const T = sim.team(side);
  const O = sim.team(side === 'home' ? 'away' : 'home');
  // Elfmeterschießen: zuerst die Reihenfolge der Elfmeterschützen, dann nach Können.
  const ord = T.orders?.penalty ?? (T.penaltyTakerId ? [T.penaltyTakerId] : []);
  const rank = (id: string) => { const i = ord.indexOf(id); return i < 0 ? 99 : i; };
  const takers = onPitch(T).slice().sort((a, b) => {
    if (rank(a.id) !== rank(b.id)) return rank(a.id) - rank(b.id);
    return (b.p.attributes.penalties ?? 50) + b.p.attributes.composure * 0.3 - ((a.p.attributes.penalties ?? 50) + a.p.attributes.composure * 0.3);
  });
  const idx = side === 'home' ? s.kicksH : s.kicksA;
  // Notfall: niemand mehr auf dem Platz (z. B. Amateurverein mit Mini-Kader) → irgendein Spieler.
  const taker = takers[idx % Math.max(1, takers.length)] ?? T.players[idx % Math.max(1, T.players.length)];
  const keeper = keeperOf(O);
  const pressure = idx >= 4 ? 0.95 : 1;
  const p = taker
    ? clamp(0.75 * Math.pow(finishSkill(taker, 'penalty', 1) / 65, 0.6) * Math.pow(62 / keeperValue(keeper, 'penalty', 1), 0.45) * pressure, 0.5, 0.92)
    : 0;
  const scored = sim.rng() < p;
  const saved = !scored && sim.rng() < 0.6;
  if (side === 'home') { s.kicksH++; if (scored) s.home++; } else { s.kicksA++; if (scored) s.away++; }
  if (keeper && saved) keeper.impact += 0.35;
  sim.emit('shootout_kick', { side, player: taker?.id ?? '', keeper: keeper?.id, shootout: { scored, saved, home: s.home, away: s.away, round: Math.max(s.kicksH, s.kicksA) } });
  s.next = side === 'home' ? 'away' : 'home';
  // Entscheidung?
  const remH = Math.max(0, 5 - s.kicksH), remA = Math.max(0, 5 - s.kicksA);
  let decided = false;
  if (s.kicksH <= 5 && s.kicksA <= 5 && (s.kicksH < 5 || s.kicksA < 5)) {
    if (s.home > s.away + remA || s.away > s.home + remH) decided = true;
  } else if (s.kicksH === s.kicksA && s.home !== s.away) decided = true;
  if (s.kicksH === 5 && s.kicksA === 5 && s.home !== s.away) decided = true;
  if (decided) {
    s.done = true;
    sim.phase = 'done';
    sim.emit('shootout_end', { side: s.home > s.away ? 'home' : 'away', shootout: { scored, home: s.home, away: s.away, round: Math.max(s.kicksH, s.kicksA) } });
  }
}
