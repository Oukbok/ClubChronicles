import { decSep } from '../i18n';
// =============================================================================
// Notenskala 0–10 (Wunsch Pascal 12/2026): 10 = Weltklasse-Spiel, 5 = Durchschnitt
// (Startwert jedes Spielers), 0 = Totalausfall. Höher ist besser.
// Entstehung der Note: engine/match/rating.ts. Hier nur gemeinsame Helfer für
// Anzeige, Stufen und die Umrechnung alter Schulnoten (1,0 sehr gut … 6,0).
// =============================================================================

/** Neutrale Note (Startwert im Spiel, Ersatz ohne Bewertung). */
export const GRADE_NEUTRAL = 5;

/**
 * Alte Schulnote (1,0 … 6,0) → neue Note (0 … 10). Linear: 3,5 → 5,0, 1,0 → 9,0, 6,0 → 1,0
 * (Spielstände vor 12/2026, game/loadMigrations.ts `migrateGrades10`).
 */
export function gradeFromSchool(old: number): number {
  return Math.max(0, Math.min(10, 10.6 - 1.6 * old));
}
/** Summe von n alten Schulnoten → Summe der neuen Noten (gleiche lineare Umrechnung). */
export function gradeSumFromSchool(sum: number, n: number): number {
  return Math.max(0, Math.min(10 * n, 10.6 * n - 1.6 * sum));
}

/** Stufe für die Einfärbung (CSS `g-top` / `g-good` / `g-mid` / `g-bad`). */
export type GradeTone = 'g-top' | 'g-good' | 'g-mid' | 'g-bad';
export function gradeTone(g: number): GradeTone {
  return g >= 7.5 ? 'g-top' : g >= 6 ? 'g-good' : g >= 4 ? 'g-mid' : 'g-bad';
}
/** Farbe einer Note in Listen (Grün = stark, Rot = schwach, sonst neutral). */
export function gradeColor(g: number): string {
  return g >= 7 ? 'var(--pos)' : g < 4 ? 'var(--neg)' : 'var(--text)';
}

/** Note mit einer Nachkommastelle („6,8“). */
export const fmtGrade = (g: number): string => g.toFixed(1).replace('.', decSep());
/** Notenschnitt mit zwei Nachkommastellen („6,45“). */
export const fmtGradeAvg = (g: number): string => g.toFixed(2).replace('.', decSep());
