// =============================================================================
// Einzelduelle der Match-Engine: Welche Attribute entscheiden welche Aktion?
// Jede Fähigkeit ist ein gewichteter Mittelwert passender Attribute (0–100),
// skaliert mit Tagesform, Energie und (mild) der Eignung für die gespielte Position.
// Ein Duell wird logistisch entschieden: 60 gegen 85 gewinnt der Bessere in
// gut drei von vier Fällen – deutlich, aber mit Zufall.
// =============================================================================
import type { MPlayer } from './types';
import type { Player, Position } from '../../types';
import { sideOf } from '../positions';
import { cachedSuitability } from './team';
import { fatigueFactor } from './fatigue';

/**
 * Breite der Duell-Kurve: Differenz / DUEL_K = Logit-Vorsprung. 12/2026 von 21 auf 30 abgeflacht
 * (Wunsch Pascal): Jede Stufe eines Angriffs ist ein eigenes Duell, der Vorteil multipliziert sich über
 * die Kette – bei großen Stärkeunterschieden gab es sonst Kantersiege wie 10:0 (Messung tests/gapbench.ts).
 */
export const DUEL_K = 30;

export const logistic = (x: number) => 1 / (1 + Math.exp(-x));

/** Gewinnwahrscheinlichkeit von a gegen d (bias = Logit-Verschiebung für die Situation). */
export function duelP(a: number, d: number, bias = 0): number {
  return logistic((a - d) / DUEL_K + bias);
}

/**
 * Spieler-Faktor ohne Energie: Tagesform × Tagesleistung (Konstanz) × milde Positionseignung
 * (Kopfball bleibt Kopfball, auch fehlbesetzt). Die Energie wirkt beim Abruf (`energyF`).
 */
export function phys(m: MPlayer): number {
  // Eignungsfaktor zwischenspeichern; ändert sich nur mit der Position (Wechsel, Torwart-Ersatz).
  if (m.fitBase !== m.base) {
    const nat = cachedSuitability(m.p, m.p.naturalPosition) || 1;
    m.fitF = 0.55 + 0.45 * Math.min(1.02, Math.max(0.55, m.base / Math.max(1, nat * 0.82 + Math.min(m.p.overall, nat) * 0.18)));
    m.fitBase = m.base;
  }
  return m.cond * (m.fitF ?? 1) * (m.day ?? 1) * (m.rfit ?? 1) * (m.hf ?? 1);
}
/** Energie im Spiel: ab 80 kein Verlust, darunter bis zu 18 % in jedem Duell (60 ≈ −5 %, 50 ≈ −8 %; Kurve `fatigue.ts`). */
export const energyF = (m: MPlayer): number => fatigueFactor(m.energy, 'duel');

/**
 * Tagesleistung aus der Konstanz: niedrige Konstanz streut stärker, Erfahrung stabilisiert
 * leicht. Unbeständige Spieler haben zudem häufiger schwache Tage: das Mittel liegt je
 * 10 Punkte Konstanz unter 62 um 0,25 % tiefer (bei 30 ≈ −0,8 %), darüber entsprechend
 * höher (bei 95 ≈ +0,8 %). Wird je Spiel einmal gewürfelt (MatchSim).
 */
export function dayForm(m: MPlayer, rng: () => number): number {
  const cons = m.p.development?.consistency ?? 60;
  const exp = m.p.attributes.experience ?? 50;
  // Erfahrung macht konstanter (Wunsch Pascal): bis −0,022 Streuung bei 100.
  const sigma = Math.max(0.01, 0.021 + (100 - cons) / 100 * 0.055 - exp / 100 * 0.022);
  // Summe von drei Gleichverteilungen ≈ Normalverteilung (Mittel 0, Streuung 1)
  const g = (rng() + rng() + rng() - 1.5) * 2;
  const mean = (cons - 62) * 0.00025;
  return Math.max(0.85, Math.min(1.15, 1 + mean + g * sigma));
}

/**
 * Nervenstärke unter Druck (Big-Match-Temperament + Ruhe am Ball). `pressure` 0–1 aus der Spielsituation
 * (Derby, Pokal, Europapokal, enge Schlussphase, Elfmeterschießen). Faktor um 1, bis etwa ±6 %.
 */
export function nerveF(m: MPlayer, pressure: number): number {
  if (pressure <= 0) return 1;
  const nerve = (m.p.development?.bigMatchTemperament ?? 55) * 0.6 + m.p.attributes.composure * 0.4;
  // Erfahrung in wichtigen Spielen: gering, bis etwa ±1,5 % bei vollem Druck (Wunsch Pascal).
  const exp = m.p.attributes.experience ?? 50;
  // Merkmal Trainingsweltmeister: liefert im Training, nicht am Samstag (−3 % bei vollem Druck).
  const twm = m.trt?.has('trainingsweltmeister') ? 0.03 * pressure : 0;
  return 1 + (nerve - 55) / 100 * 0.14 * pressure + (exp - 50) / 100 * 0.03 * pressure - twm;
}

const A = (m: MPlayer) => m.p.attributes;

/**
 * Starker/schwacher Fuß (Wunsch Pascal 12/2026: nur hier, nicht in der Positionsstärke).
 * Erwarteter Faktor für Pässe, Flanken und Schüsse: Anteil der Aktionen mit dem schwachen Fuß
 * × Abzug {@link WEAK_FOOT}. Außen auf der Seite des starken Fußes flankt er fast immer mit dem
 * starken Fuß, auf der Gegenseite oft mit dem schwachen; beim Schuss zieht der inverse Flügel nach
 * innen auf den starken Fuß. Beidfüßige verlieren nie etwas. Kein Zufall (Abläufe bleiben gleich).
 */
export const WEAK_FOOT = 0.12;
export function footF(p: Pick<Player, 'preferredFoot'>, pos: Position, kind: 'pass' | 'cross' | 'shot'): number {
  const f = p.preferredFoot;
  if (!f || f === 'both') return 1;
  const side = sideOf(pos);
  const strong = f === 'right' ? 'R' : 'L';
  let weak: number;
  if (kind === 'pass') weak = 0.22;
  else if (kind === 'cross') weak = side === 'C' ? 0.3 : side === strong ? 0.1 : 0.6;
  else weak = side === 'C' ? 0.3 : side === strong ? 0.35 : 0.2;
  return 1 - weak * WEAK_FOOT;
}
const footM = (m: MPlayer, kind: 'pass' | 'cross' | 'shot') => footF(m.p, m.pos, kind);
const heightBonus = (m: MPlayer) => 50 + ((m.p.height || 182) - 182) * 2.2;

// --- Ballführung & Zweikampf --------------------------------------------------
const raw_dribbleSkill = (m: MPlayer) => {
  const a = A(m);
  // P1 (12/2026): Beweglichkeit (Haken, Richtungswechsel) und Balance (bleibt nach Kontakt auf den Beinen) wirkten kaum – mehr Gewicht.
  return (a.dribbling * 0.27 + a.firstTouch * 0.1 + a.technique * 0.06 + a.agility * 0.18 + a.balance * 0.15 + a.acceleration * 0.14 + a.flair * 0.1) * phys(m);
};
const raw_tackleSkill = (m: MPlayer) => {
  const a = A(m);
  return (a.tackling * 0.34 + a.strength * 0.15 + a.aggression * 0.08 + a.acceleration * 0.13 + a.marking * 0.15 + a.positioning * 0.15) * phys(m);
};
/** Körperliches Duell um einen freien Ball (Hintergrund-Zweikämpfe). */
const raw_duelSkill = (m: MPlayer) => {
  const a = A(m);
  return (a.strength * 0.3 + a.balance * 0.2 + a.firstTouch * 0.15 + a.tackling * 0.15 + a.aggression * 0.1 + a.workRate * 0.1) * phys(m);
};
// --- Luft ---------------------------------------------------------------------
const raw_aerialSkill = (m: MPlayer) => {
  const a = A(m);
  return (a.heading * 0.42 + a.jumping * 0.26 + a.strength * 0.16 + heightBonus(m) * 0.16) * phys(m);
};
// --- Pass ---------------------------------------------------------------------
const raw_passSkill = (m: MPlayer) => {
  const a = A(m);
  return (a.passing * 0.45 + a.technique * 0.15 + a.vision * 0.2 + a.decisions * 0.2) * phys(m) * footM(m, 'pass');
};
const raw_longPassSkill = (m: MPlayer) => {
  const a = A(m);
  return (a.longPassing * 0.55 + a.vision * 0.2 + a.technique * 0.15 + a.decisions * 0.1) * phys(m) * footM(m, 'pass');
};
const raw_crossSkill = (m: MPlayer) => {
  const a = A(m);
  return (a.crossing * 0.65 + a.technique * 0.15 + a.vision * 0.1 + a.decisions * 0.1) * phys(m) * footM(m, 'cross');
};
/** Antizipation des Abfangenden: Spielgespür (`interceptions`), Stellungsspiel, Konzentration, Entscheidungen. */
const raw_interceptSkill = (m: MPlayer) => {
  const a = A(m);
  return (a.interceptions * 0.4 + a.positioning * 0.3 + a.concentration * 0.15 + a.decisions * 0.15) * phys(m);
};
// --- Tempo ----------------------------------------------------------------------
const raw_paceSkill = (m: MPlayer) => {
  const a = A(m);
  return (a.speed * 0.55 + a.acceleration * 0.45) * phys(m);
};
/** Laufduell des Verteidigers: Tempo plus Stellungsspiel (wer richtig steht, muss weniger laufen). */
const raw_recoverSkill = (m: MPlayer) => raw_paceSkill(m) * 0.7 + A(m).positioning * 0.3 * phys(m);
/** Timing des Läufers gegen die Abseitslinie: vor allem Laufwege (Spielerwerte 2.0). */
const raw_timingSkill = (m: MPlayer) => {
  const a = A(m);
  return (lw(a) * 0.3 + a.decisions * 0.2 + a.concentration * 0.2 + a.vision * 0.1 + a.composure * 0.1 + (a.experience ?? 50) * 0.1) * m.cond * (m.day ?? 1);
};
/**
 * Laufwege; Altbestand ohne Wert (vor der Migration): Entscheidungen. Laufwege sind für Angreifer ein
 * Positionswert und liegen daher im Schnitt ~8 Punkte über ihren Entscheidungen (die sie hier ersetzen) –
 * der Abzug hält die Torzahl gleich (Messung matchbench, neue Welt und SAVE=…).
 */
const LW_OFFSET = 8;
const lw = (a: Player['attributes']) => (a.offTheBall != null ? a.offTheBall - LW_OFFSET : a.decisions);

// --- Abschluss ------------------------------------------------------------------
export type ShotKind = 'foot' | 'header' | 'long' | 'penalty' | 'freekick';
export function finishSkill(m: MPlayer, kind: ShotKind, pressure = 0): number {
  const a = A(m);
  let v: number;
  switch (kind) {
    case 'header': v = a.heading * 0.6 + a.jumping * 0.2 + a.strength * 0.1 + a.composure * 0.1; break;
    case 'long': v = a.longShots * 0.5 + a.shotPower * 0.35 + a.technique * 0.15; break;
    case 'penalty': v = (a.penalties ?? 55) * 0.7 + a.composure * 0.3; break;
    case 'freekick': v = (a.freeKicks ?? 50) * 0.7 + a.shotPower * 0.15 + a.technique * 0.15; break;
    // P1 (12/2026): Abschluss ist der Kernwert des Schützen – Gewicht 0,45 → 0,6 (wirkte 60 → 85 kaum).
    default: v = a.shooting * 0.6 + a.shotPower * 0.08 + a.composure * 0.15 + a.technique * 0.1 + a.firstTouch * 0.07;
  }
  // Kopfball und Elfmeter (der Schütze wählt seinen Fuß) ohne Fuß-Abzug.
  const foot = kind === 'header' || kind === 'penalty' ? 1 : footM(m, 'shot');
  return v * foot * (m.cond * (m.day ?? 1) * fatigueFactor(m.energy, 'finish')) * nerveF(m, pressure);
}
/** Wer sich im Strafraum freiläuft und den Ball verarbeitet (flache Hereingabe, Abpraller): Laufwege zuerst. */
const raw_boxSkill = (m: MPlayer) => {
  const a = A(m);
  return (lw(a) * 0.25 + a.firstTouch * 0.2 + a.acceleration * 0.15 + a.composure * 0.15 + a.shooting * 0.15 + a.decisions * 0.1) * phys(m);
};
/** Blocken eines Schusses. */
const raw_blockSkill = (m: MPlayer) => {
  const a = A(m);
  return (a.positioning * 0.45 + a.marking * 0.25 + a.concentration * 0.15 + a.agility * 0.15) * phys(m);
};

// --- Torwart ----------------------------------------------------------------------
export type KeeperSituation = 'shot' | 'oneOnOne' | 'air' | 'long' | 'penalty';
/** Torwart in einer Situation. Feldspieler im Tor sind kaum besser als 25. */
export function keeperValue(m: MPlayer | undefined, s: KeeperSituation, pressure = 0): number {
  if (!m) return 25;
  if (m.group !== 'GK') return 25 + A(m).agility * 0.15;
  const a = A(m);
  const f = m.cond * (m.day ?? 1) * fatigueFactor(m.energy, 'keeper') * nerveF(m, pressure);
  switch (s) {
    // Ablaufen (Spielerwerte 2.0): wer früh herauskommt, verkürzt den Winkel.
    case 'oneOnOne': return (a.oneOnOnes * 0.4 + a.reflexes * 0.2 + (a.rushingOut ?? a.oneOnOnes) * 0.15 + a.positioning * 0.15 + a.composure * 0.1) * f;
    case 'air': return (a.aerialReach * 0.45 + a.handling * 0.2 + a.jumping * 0.15 + a.communication * 0.2) * f;
    case 'long': return (a.positioning * 0.35 + a.reflexes * 0.35 + a.handling * 0.3) * f;
    case 'penalty': return (a.reflexes * 0.5 + a.agility * 0.2 + a.composure * 0.3) * f;
    default: return (a.reflexes * 0.45 + a.positioning * 0.3 + a.handling * 0.15 + a.agility * 0.1) * f;
  }
}

/** Zufällige Auswahl nach Gewicht (ohne Speicheranlage: Gewichte in einem festen Puffer). */
const WBUF = new Float64Array(64);
export function weighted<T>(rng: () => number, items: T[], w: (x: T) => number): T | undefined {
  const n = Math.min(items.length, WBUF.length);
  let sum = 0;
  for (let i = 0; i < n; i++) { const v = w(items[i]); const x = v > 0 ? v : 0; WBUF[i] = x; sum += x; }
  if (sum <= 0) return undefined;
  let r = rng() * sum;
  for (let i = 0; i < n; i++) { r -= WBUF[i]; if (r <= 0 && WBUF[i] > 0) return items[i]; }
  for (let i = n - 1; i >= 0; i--) if (WBUF[i] > 0) return items[i];
  return undefined;
}

/** Zweikampf mitzählen (beide Spieler, Gewinner). */
export function countDuel(win: MPlayer | undefined, lose: MPlayer | undefined, statsW?: { duels: number; duelsWon: number }, statsL?: { duels: number }): void {
  if (win) { win.duels++; win.duelsWon++; }
  if (lose) lose.duels++;
  if (statsW) { statsW.duels++; statsW.duelsWon++; }
  if (statsL) statsL.duels++;
}

// --- Zwischenspeicher: alle Fähigkeiten je Spieler, neu berechnet bei refresh() (alle 5 Minuten, nach Wechseln) ---
const RAW = [raw_dribbleSkill, raw_tackleSkill, raw_duelSkill, raw_aerialSkill, raw_passSkill, raw_longPassSkill, raw_crossSkill, raw_interceptSkill, raw_paceSkill, raw_recoverSkill, raw_timingSkill, raw_boxSkill, raw_blockSkill];
let GEN = 1;
/** Zwischenspeicher verwerfen (Positionen ändern sich nur nach Wechseln; die Energie wirkt beim Abruf). */
export function refreshSkills(): void { GEN++; }
/** Aktuelle Generation des Zwischenspeichers (für abgeleitete Tabellen). */
export const skillGen = (): number => GEN;
function cached(m: MPlayer, i: number): number {
  const g = m.skg!, sk = m.sk!;
  if (g[i] !== GEN) { sk[i] = RAW[i](m); g[i] = GEN; }
  return sk[i];
}
export const dribbleSkill = (m: MPlayer): number => cached(m, 0) * energyF(m);
export const tackleSkill = (m: MPlayer): number => cached(m, 1) * energyF(m);
export const duelSkill = (m: MPlayer): number => cached(m, 2) * energyF(m);
export const aerialSkill = (m: MPlayer): number => cached(m, 3) * energyF(m);
export const passSkill = (m: MPlayer): number => cached(m, 4) * energyF(m);
export const longPassSkill = (m: MPlayer): number => cached(m, 5) * energyF(m);
export const crossSkill = (m: MPlayer): number => cached(m, 6) * energyF(m);
export const interceptSkill = (m: MPlayer): number => cached(m, 7) * energyF(m);
export const paceSkill = (m: MPlayer): number => cached(m, 8) * energyF(m);
export const recoverSkill = (m: MPlayer): number => cached(m, 9) * energyF(m);
export const timingSkill = (m: MPlayer): number => cached(m, 10) * energyF(m);
export const boxSkill = (m: MPlayer): number => cached(m, 11) * energyF(m);
export const blockSkill = (m: MPlayer): number => cached(m, 12) * energyF(m);
