// =============================================================================
// ALTERSKURVE DER STÄRKE – eine Rechnung für das laufende Spiel und den Spielstart
// (Wunsch Pascal 12/2026: „Die Entwicklung im laufenden Spiel und die neue Würfelung
// beim Start sollten dieselben Alterskurven verwenden“).
// -----------------------------------------------------------------------------
//  • Reifung: Anteil des Potenzials, den ein Profi in einem Alter höchstens erreicht
//    (`ripeness`, Frühreife ±8 %) – im Spiel die Obergrenze der Entwicklung
//    (engine/talent.ts `ageCeiling`), beim Start die Stärke junger Starspieler.
//  • Wöchentliche Grundrate (`baseWeeklyRate`): Wachstum bis Mitte/Ende 20, danach Abbau;
//    der Beginn verschiebt sich mit Epoche (Sportwissenschaft), Langlebigkeit (±1,5 Jahre)
//    und Position (Torhüter altern zwei Jahre später, `GK_AGE_SHIFT`).
//  • Erwartete Stärke beim Start (`expectedStrength`): bis 24 Reifung, danach Höhepunkt
//    knapp unter dem Potenzial, abzüglich des Abbaus, den die Grundrate im laufenden Spiel
//    bis zu diesem Alter erzeugt hätte (`expectedDecline`, Jahr für Jahr mit der Epoche
//    des jeweiligen Kalenderjahres).
// Verwendet von engine/development.ts (Entwicklung je Woche), engine/talent.ts
// (Reifegrad), game/legendFactory.ts (Starspieler beim Start) und engine/careerShape.ts
// (Werte nach Alter beim Erzeugen).
// =============================================================================

/** Reifegrad je Alter (Anteil des Potenzials), Kurven in docs/research/player-curves.md. */
export const RIPENESS: Record<number, number> = { 16: 0.68, 17: 0.74, 18: 0.79, 19: 0.84, 20: 0.88, 21: 0.92, 22: 0.95, 23: 0.97, 24: 0.99 };

/** Reifegrad in einem Alter mit Frühreife `m` (−1 … +1, verschiebt um bis zu ±8 %). */
export function ripeness(age: number, m = 0): number {
  if (age >= 25) return 1;
  return Math.min(1, (RIPENESS[Math.max(16, age)] ?? 0.68) + 0.08 * m);
}

/** Torhüter altern später (Höhepunkt und Abbau um so viele Jahre verschoben). */
export const GK_AGE_SHIFT = 2;
/** Alter für Karriereende/Altstar-Regeln: Torhüter zählen um GK_AGE_SHIFT jünger (Realismus 12/2026). */
export const careerAge = (age: number, pos: string): number => (pos === 'TW' ? age - GK_AGE_SHIFT : age);

/** Epochenfaktoren: Sportwissenschaft beschleunigt Entwicklung und verschiebt den Abbau. */
export function eraFactors(year: number): { growth: number; declineShift: number } {
  if (year < 1984) return { growth: 0.92, declineShift: 0 };
  if (year < 1993) return { growth: 0.96, declineShift: 0.5 };
  if (year < 2004) return { growth: 1.0, declineShift: 1 };
  if (year < 2014) return { growth: 1.05, declineShift: 1.5 };
  return { growth: 1.08, declineShift: 2.5 };
}

/** Verschiebung des Abbaus in Jahren: Epoche + Langlebigkeit (−1 … +1 → ±1,5) + Torhüter. */
export function agingShift(year: number, longevity: number, gk: boolean): number {
  return eraFactors(year).declineShift + longevity * 1.5 + (gk ? GK_AGE_SHIFT : 0);
}

/** Wöchentliche Basisrate (Stärkepunkte) nach Alter. Negativ = Abbau. */
export function baseWeeklyRate(age: number, declineShift: number): number {
  const a = age - declineShift;
  // Höhepunkt im Mittel mit 25–28 (Wunsch Pascal: volle Fitness + genug Spielintelligenz):
  // bis 24 etwas langsamer als früher, dafür wachsen 25- bis 27-Jährige noch spürbar;
  // mit später einsetzendem Abbau (Epoche, Langlebigkeit) hält das Plateau bis höchstens 30.
  if (age <= 20) return 0.11;
  if (age <= 22) return 0.07;
  if (age <= 24) return 0.052;
  if (age <= 26) return 0.036;
  if (age <= 30 && a <= 27.5) return 0.022;
  if (age <= 30 && a <= 28.5) return 0.008;
  // Abbau im Alter deutlich steiler (Wunsch Pascal: Teambonus geht mit dem Formverlust).
  if (a <= 30) return -0.03;
  if (a <= 32) return -0.055;
  if (a <= 33) return -0.09;
  if (a <= 34) return -0.12;
  if (a <= 35) return -0.16;
  return -0.21;
}

/**
 * Typische Bremse des Abbaus im laufenden Spiel (engine/development.ts: Bremse aus Training und
 * Professionalität, Rundung und Rest-Deckel der Auszahlung) – gemessen mit tests/agecurve-check.ts
 * (Profis 26–28 laufen zehn Jahre durch die echte Entwicklung, 1975/1990/2005/2020): mit 0,85
 * liegen erwarteter und erlebter Abbau je Alter höchstens 0,8 Punkte auseinander.
 */
export const TYPICAL_DECLINE_BRAKE = 0.85;

export interface CurveOpts {
  /** Kalenderjahr, in dem der Spieler dieses Alter hat (Epoche des Abbaus). */
  year: number;
  /** Frühreife −1 … +1. */
  maturity?: number;
  /** Langlebigkeit −1 … +1. */
  longevity?: number;
  gk?: boolean;
}

/**
 * Erwarteter Abbau (Stärkepunkte) vom Höhepunkt bis zur Mitte des Lebensjahres `age`:
 * Summe der negativen Grundraten des laufenden Spiels, je Lebensjahr mit der Epoche
 * des Kalenderjahres, in dem er so alt war.
 */
export function expectedDecline(age: number, o: CurveOpts): number {
  let loss = 0;
  for (let a = 25; a <= age; a++) {
    const r = baseWeeklyRate(a, agingShift(o.year - (age - a), o.longevity ?? 0, !!o.gk));
    if (r < 0) loss -= r * (a === age ? 26 : 52) * TYPICAL_DECLINE_BRAKE;
  }
  return loss;
}

/**
 * Erwartete Stärke eines Spielers mit Potenzial `pot` in einem Alter: bis 24 Reifung,
 * danach knapp unter dem Potenzial (die letzten Punkte erreicht kaum einer), ab Ende 20
 * abzüglich des Abbaus. Ohne Deckel der Jugend (engine/talent.ts `youngTop`).
 */
export function expectedStrength(pot: number, age: number, o: CurveOpts): number {
  if (age <= 24) return pot * ripeness(age, o.maturity ?? 0);
  return pot - 1 - expectedDecline(age, o);
}
