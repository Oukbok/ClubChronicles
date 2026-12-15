// =============================================================================
// Entscheidung am Ball (Plan „Spieler entscheiden nach ihren Werten“, P2, 12/2026):
// Vorher würfelte die Taktik den Angriffsweg; jetzt wählt der Spieler am Ball, der den
// Angriff aufbaut („Entscheider“). Die Taktik bleibt die Vorgabe, aber:
//   • Passung je Weg (`routeFit`): wie gut liegt jeder Weg der eigenen Elf gegen diesen
//     Gegner (Pass gegen Spielgespür, Flanke + Kopfball gegen Außen + Luft, Dribbling
//     gegen Tackling, langer Ball + Kopfball, Steilpass gegen Abfangen) – in Logit-Punkten,
//     um typische Ligawerte zentriert (ROUTE_REF), so bleibt der Ligamix gleich.
//   • Entscheidungen: wie stark der Entscheider die passendere Lösung wählt (β).
//   • Übersicht: ob er den Steilpass überhaupt sieht.
//   • Flair: Vorliebe für Dribbling und Steilpass (Risiko).
//   • Teamwork der Elf: wie eng sie sich an die Taktik hält.
// Kein zusätzlicher Zufall außer der einen Wahl; die Passung wird je Mannschaft und Gegner
// zwischengespeichert (neu bei refreshSkills und alle 5 Minuten wegen der Energie).
// =============================================================================
import type { MatchSim } from './sim';
import { fieldPlayers, type TeamState } from './state';
import {
  aerialSkill, crossSkill, DUEL_K, dribbleSkill, finishSkill, interceptSkill, longPassSkill, passSkill, skillGen, tackleSkill, boxSkill,
} from './skills';
import { ROUTES, type Route } from './tacticPlan';
import { isWidePosition, isCentreForward } from '../positions';
import { REF } from './traits';
import type { MPlayer } from './types';

const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);

/**
 * Typische Passung je Weg (Logit-Punkte; gemessen über alle Ligapaarungen 1975–2030 mit
 * tests/routefitref.ts). Abgezogen, damit eine durchschnittliche Elf wie vorher spielt.
 */
export const ROUTE_REF: Record<Route, number> = { kurz: -0.062, flanke: -0.119, steil: -0.038, dribbling: -0.311, weit: -0.021 };
/** Wie stark ein durchschnittlicher Entscheider die passendere Lösung bevorzugt (je Logit-Punkt Passung). */
export const BETA = 1.6;
/** Typischer Wert „Entscheidungen“ der Entscheider (Mittelfeld, gemessen wie ROUTE_REF). */
export const DEC_REF = 71;

/** Gewichteter Mittelwert `val` über `ms` mit Gewicht `w`. */
function avgW(ms: MPlayer[], w: (m: MPlayer) => number, val: (m: MPlayer) => number, d = 60): number {
  let s = 0, n = 0;
  for (const m of ms) { const x = w(m); if (x > 0) { s += x * val(m); n += x; } }
  return n > 0 ? s / n : d;
}
const passW = (m: MPlayer) => (m.group === 'MID' ? 2 : m.group === 'DEF' ? 0.9 : m.group === 'ATT' ? 0.8 : 0);
const attW = (m: MPlayer) => (m.group === 'ATT' ? (isCentreForward(m.pos) ? 3 : 2.2) : m.group === 'MID' ? (m.pos === 'OM' ? 1.8 : isWidePosition(m.pos) ? 1.2 : 0.6) : 0);
const defW = (m: MPlayer) => (m.group === 'DEF' ? 2.5 : m.group === 'MID' ? (m.pos === 'DM' ? 1.8 : 0.9) : 0);
const wideW = (m: MPlayer) => (isWidePosition(m.pos) && m.group !== 'GK' ? 2 : 0);
const airAttW = (m: MPlayer) => (m.group === 'ATT' ? (isCentreForward(m.pos) ? 4 : 1.5) : m.group === 'MID' ? 0.6 : 0);
const airDefW = (m: MPlayer) => (m.group === 'DEF' ? (isWidePosition(m.pos) ? 1.2 : 3) : m.pos === 'DM' ? 1.4 : 0);
const longW = (m: MPlayer) => (m.group === 'DEF' ? 2 : m.pos === 'DM' ? 1.5 : m.group === 'MID' ? 0.8 : 0);

/** Rohe Passung je Weg der Elf T gegen O (Logit-Punkte, ohne Zentrierung). */
export function routeFitRaw(T: TeamState, O: TeamState): Record<Route, number> {
  const fT = fieldPlayers(T), fO = fieldPlayers(O);
  const pass = avgW(fT, passW, passSkill), icp = avgW(fO, defW, interceptSkill);
  const steilQ = avgW(fT, passW, (m) => passSkill(m) * 0.7 + m.p.attributes.vision * 0.3 * (m.cond ?? 1));
  const box = avgW(fT, attW, boxSkill), drib = avgW(fT, attW, dribbleSkill), tack = avgW(fO, defW, tackleSkill);
  const cross = avgW(fT, wideW, crossSkill), wideTack = avgW(fO, wideW, tackleSkill);
  const airA = avgW(fT, airAttW, aerialSkill), airD = avgW(fO, airDefW, aerialSkill);
  const lp = avgW(fT, longW, longPassSkill);
  const K = DUEL_K;
  return {
    kurz: ((pass - icp) * 0.6 + (box - tack) * 0.4) / K,
    steil: (steilQ - icp) / K,
    flanke: ((cross - wideTack) * 0.4 + (airA - airD) * 0.6) / K,
    dribbling: (drib - tack) / K,
    weit: ((lp - 62) * 0.35 + (airA - airD) * 0.65) / K,
  };
}

interface FitCache { gen: number; slot: number; vs: TeamState; f: Record<Route, number> }
const CACHE = new WeakMap<TeamState, FitCache>();

/** Passung je Weg, um typische Ligawerte zentriert (zwischengespeichert). */
export function routeFit(sim: MatchSim, T: TeamState, O: TeamState): Record<Route, number> {
  const gen = skillGen(), slot = Math.floor(sim.minute / 5);
  const c = CACHE.get(T);
  if (c && c.gen === gen && c.slot === slot && c.vs === O) return c.f;
  const raw = routeFitRaw(T, O);
  const f = {} as Record<Route, number>;
  for (const k of ROUTES) f[k] = raw[k] - ROUTE_REF[k];
  CACHE.set(T, { gen, slot, vs: O, f });
  return f;
}

/**
 * Der Entscheider wählt den Weg. `base` = Wege aus Taktik/Tempo/Einzelanweisungen (Summe beliebig).
 * Gewicht je Weg = base^τ × exp(β × Passung) × Übersicht/Flair, τ aus Teamwork, β aus Entscheidungen.
 */
export function chooseRoute(sim: MatchSim, T: TeamState, O: TeamState, decider: MPlayer, base: Record<Route, number>): Route {
  const fit = routeFit(sim, T, O);
  const a = decider.p.attributes;
  const beta = BETA * clamp(a.decisions / DEC_REF, 0.5, 1.4) ** 1.5;
  // Teamwork: eingespielte, mannschaftsdienliche Elf hält sich enger an die Taktik (τ > 1 schärft die Vorgabe)
  const tau = clamp(1 + (T.tr.teamwork - 68) / 80, 0.7, 1.3);
  const vis = clamp((a.vision / REF.vision) ** 2, 0.5, 1.5);
  const flair = Math.exp(clamp((a.flair - REF.flair) / 40, -1, 1) * 0.35);
  const w = WBUF;
  let sum = 0, i = 0;
  for (const k of ROUTES) {
    let x = Math.pow(Math.max(0, base[k]), tau) * Math.exp(beta * fit[k]);
    if (k === 'steil') x *= vis * flair;
    else if (k === 'dribbling') x *= flair;
    w[i++] = x; sum += x;
  }
  let r = sim.rng() * sum;
  i = 0;
  for (const k of ROUTES) { r -= w[i++]; if (r <= 0) return k; }
  return 'kurz';
}
const WBUF = new Float64Array(5);

// -----------------------------------------------------------------------------
// Ballbesitz in Phasen (P3, 12/2026)
//   • Pressingresistenz je Spieler: wer im Aufbau den Ball hat (Ballannahme, Ruhe, Technik,
//     Entscheidungen), gegen den Jäger des Gegners (Laufbereitschaft, Aggressivität, Antritt,
//     Stellungsspiel) – vorher zählte nur die Spielkontrolle der ganzen Elf.
//   • Geduld: passt der gewählte Weg schlecht, lässt der Entscheider den Ball laufen und ein
//     Mitspieler sucht neu (einmal je Angriff). Kluge, ruhige Spieler tun das öfter, Flair und
//     hohes Tempo seltener. Gegen Pressing kostet das Risiko.
// -----------------------------------------------------------------------------

/** Pressingresistenz am Ball (0–99-Mischung). */
export function pressResSkill(m: MPlayer): number {
  const a = m.p.attributes;
  return (a.firstTouch * 0.3 + a.composure * 0.3 + a.technique * 0.2 + a.decisions * 0.2) * (m.cond ?? 1);
}
/** Güte des Pressingjägers (0–99-Mischung, Energie zählt). */
export function pressHuntSkill(m: MPlayer): number {
  const a = m.p.attributes;
  return (a.workRate * 0.35 + a.aggression * 0.2 + a.acceleration * 0.25 + a.positioning * 0.2) * (0.6 + m.energy / 250);
}
/** Typische Werte (Aufbauspieler ≈ 71, Jäger ≈ 68; Jäger-Bezug so gesetzt, dass der mittlere Duellfaktor ≈ 1 ist, tests/pressref.ts). */
export const PRESS_RES_REF = 71, PRESS_HUNT_REF = 70;
/** Wahrscheinlichkeitsfaktor für einen Ballgewinn im Pressing: Jäger gegen Spieler am Ball. */
export function pressDuelF(carrier: MPlayer | undefined, hunter: MPlayer | undefined): number {
  if (!carrier || !hunter) return 1;
  const x = (pressHuntSkill(hunter) - PRESS_HUNT_REF) * 0.6 - (pressResSkill(carrier) - PRESS_RES_REF);
  return clamp(Math.exp(x / 18), 0.45, 2);
}

/** Wie stark die Geduld wirkt (je Logit-Punkt schlechter Passung). */
export const HOLD_K = 1.1;
/** Wahrscheinlichkeit, dass der Entscheider den schlecht passenden Weg abbricht und den Ball laufen lässt. */
export function holdP(T: TeamState, decider: MPlayer, fit: number): number {
  if (fit >= 0) return 0;
  const a = decider.p.attributes;
  const dec = clamp(a.decisions / DEC_REF, 0.5, 1.4) ** 2;
  const calm = clamp(a.composure / REF.composure, 0.6, 1.3);
  const flair = clamp(1 - (a.flair - REF.flair) / 80, 0.6, 1.3);
  return clamp(-fit * HOLD_K * dec * calm * flair * (1 - 0.5 * clamp(T.plan.tempo, -1, 1)), 0, 0.6);
}

// -----------------------------------------------------------------------------
// Selbst schießen oder ablegen (P5 Persönlichkeit, 12/2026)
//   Wer sich am Strafraum durchgesetzt hat, wählt zwischen eigenem Abschluss und der Ablage auf
//   einen Mitspieler. Nutzen der Ablage = Passsicherheit × bessere Lage (× 1,15) × Abschluss des
//   Mitspielers gegen den eigenen. Entscheidungen schärfen die Wahl; Ehrgeiz und Flair machen
//   eigensinnig, Teamwork mannschaftsdienlich.
// -----------------------------------------------------------------------------

/** Grundneigung zur Ablage (Logit; ≈ 9 % bei gleich starkem Mitspieler). */
export const SQ0 = -2;
/** Wahrscheinlichkeit, dass `from` den Ball auf `mate` ablegt statt selbst zu schießen. */
export function squareP(from: MPlayer, mate: MPlayer): number {
  if (mate === from) return 0;
  const a = from.p.attributes;
  const pOk = clamp(0.76 + (a.passing - 62) / 250, 0.5, 0.95);
  const gain = Math.log(1.15 * pOk) + (finishSkill(mate, 'foot') - finishSkill(from, 'foot')) / DUEL_K;
  const beta = 2 * clamp(a.decisions / DEC_REF, 0.5, 1.4) ** 1.5;
  const selfish = ((from.p.development?.ambition ?? 60) - 60) / 60 * 0.6 + (a.flair - REF.flair) / 80 * 0.4 - (a.teamwork - 68) / 60 * 0.6;
  return 1 / (1 + Math.exp(-(SQ0 + beta * gain - selfish)));
}
