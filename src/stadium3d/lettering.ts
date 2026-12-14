// =============================================================================
// STADION IN 3D – SCHRIFTZÜGE AN GEBÄUDEN (Pascal 14.12.2026: Schrift war nur
// mit Balken angedeutet). Einfache Strichschrift auf einem Raster 4 × 6, jeder
// Strich ein flacher Balken vor der Wand. Nur Großbuchstaben, Ziffern, Leerzeichen.
// =============================================================================
import type { Acc, V } from './acc';
import type { Frame } from './layout';
import type { Mat } from './palette';

type Seg = [number, number, number, number];
const O: Seg[] = [[1, 0, 3, 0], [3, 0, 4, 1], [4, 1, 4, 5], [4, 5, 3, 6], [3, 6, 1, 6], [1, 6, 0, 5], [0, 5, 0, 1], [0, 1, 1, 0]];
const Pp: Seg[] = [[0, 0, 0, 6], [0, 6, 3, 6], [3, 6, 4, 5], [4, 5, 4, 4], [4, 4, 3, 3], [3, 3, 0, 3]];
const GLYPHS: Record<string, Seg[]> = {
  A: [[0, 0, 0, 4], [0, 4, 2, 6], [2, 6, 4, 4], [4, 4, 4, 0], [0, 3, 4, 3]],
  B: [[0, 0, 0, 6], [0, 6, 3, 6], [3, 6, 4, 5], [4, 5, 4, 4], [4, 4, 3, 3], [0, 3, 3, 3], [3, 3, 4, 2], [4, 2, 4, 1], [4, 1, 3, 0], [3, 0, 0, 0]],
  C: [[4, 6, 1, 6], [1, 6, 0, 5], [0, 5, 0, 1], [0, 1, 1, 0], [1, 0, 4, 0]],
  D: [[0, 0, 0, 6], [0, 6, 3, 6], [3, 6, 4, 5], [4, 5, 4, 1], [4, 1, 3, 0], [3, 0, 0, 0]],
  E: [[4, 6, 0, 6], [0, 6, 0, 0], [0, 0, 4, 0], [0, 3, 3, 3]],
  F: [[4, 6, 0, 6], [0, 6, 0, 0], [0, 3, 3, 3]],
  G: [[4, 6, 1, 6], [1, 6, 0, 5], [0, 5, 0, 1], [0, 1, 1, 0], [1, 0, 4, 0], [4, 0, 4, 3], [4, 3, 2, 3]],
  H: [[0, 0, 0, 6], [4, 0, 4, 6], [0, 3, 4, 3]],
  I: [[2, 0, 2, 6], [1, 6, 3, 6], [1, 0, 3, 0]],
  J: [[4, 6, 4, 1], [4, 1, 3, 0], [3, 0, 1, 0], [1, 0, 0, 1]],
  K: [[0, 0, 0, 6], [4, 6, 0, 2], [1, 3, 4, 0]],
  L: [[0, 6, 0, 0], [0, 0, 4, 0]],
  M: [[0, 0, 0, 6], [0, 6, 2, 3], [2, 3, 4, 6], [4, 6, 4, 0]],
  N: [[0, 0, 0, 6], [0, 6, 4, 0], [4, 0, 4, 6]],
  O,
  P: Pp,
  Q: [...O, [2, 2, 4, 0]],
  R: [...Pp, [2, 3, 4, 0]],
  S: [[4, 6, 1, 6], [1, 6, 0, 5], [0, 5, 0, 4], [0, 4, 1, 3], [1, 3, 3, 3], [3, 3, 4, 2], [4, 2, 4, 1], [4, 1, 3, 0], [3, 0, 0, 0]],
  T: [[0, 6, 4, 6], [2, 6, 2, 0]],
  U: [[0, 6, 0, 1], [0, 1, 1, 0], [1, 0, 3, 0], [3, 0, 4, 1], [4, 1, 4, 6]],
  V: [[0, 6, 2, 0], [2, 0, 4, 6]],
  W: [[0, 6, 1, 0], [1, 0, 2, 3], [2, 3, 3, 0], [3, 0, 4, 6]],
  X: [[0, 6, 4, 0], [0, 0, 4, 6]],
  Y: [[0, 6, 2, 3], [4, 6, 2, 3], [2, 3, 2, 0]],
  Z: [[0, 6, 4, 6], [4, 6, 0, 0], [0, 0, 4, 0]],
  '0': [...O, [1, 1, 3, 5]],
  '1': [[1, 5, 2, 6], [2, 6, 2, 0], [1, 0, 3, 0]],
  '2': [[0, 5, 1, 6], [1, 6, 3, 6], [3, 6, 4, 5], [4, 5, 4, 4], [4, 4, 0, 0], [0, 0, 4, 0]],
  '3': [[0, 6, 3, 6], [3, 6, 4, 5], [4, 5, 4, 4], [4, 4, 3, 3], [1, 3, 3, 3], [3, 3, 4, 2], [4, 2, 4, 1], [4, 1, 3, 0], [3, 0, 0, 0]],
  '4': [[3, 0, 3, 6], [3, 6, 0, 2], [0, 2, 4, 2]],
  '5': [[4, 6, 0, 6], [0, 6, 0, 3], [0, 3, 3, 3], [3, 3, 4, 2], [4, 2, 4, 1], [4, 1, 3, 0], [3, 0, 0, 0]],
  '6': [[4, 6, 1, 6], [1, 6, 0, 5], [0, 5, 0, 1], [0, 1, 1, 0], [1, 0, 3, 0], [3, 0, 4, 1], [4, 1, 4, 2], [4, 2, 3, 3], [3, 3, 0, 3]],
  '7': [[0, 6, 4, 6], [4, 6, 1, 0]],
  '8': [...O, [0, 3, 4, 3]],
  '9': [[0, 0, 3, 0], [3, 0, 4, 1], [4, 1, 4, 5], [4, 5, 3, 6], [3, 6, 1, 6], [1, 6, 0, 5], [0, 5, 0, 4], [0, 4, 1, 3], [1, 3, 4, 3]],
};
const GAP = 1.6, SPACE = 3;
const P = (f: Frame, u: number, v: number, z: number): V => [f.x + f.nx * v - f.ny * u, f.y + f.ny * v + f.nx * u, z];

/** Breite des Schriftzugs bei Zeilenhöhe h (m). */
export function textWidth(s: string, h: number) {
  const k = h / 6;
  let w = 0;
  for (const ch of s) w += (GLYPHS[ch] ? 4 : SPACE) * k + GAP * k;
  return Math.max(0, w - GAP * k);
}
/**
 * Schriftzug an einer Wand (Rahmen aus wallFrame, Front bei −v): mittig bei uc, Unterkante z0, Höhe h,
 * Abstand d vor der Wand. Passt er nicht in `maxW`, wird er kleiner. Gibt die tatsächliche Höhe zurück.
 */
export function letters(acc: Acc, w: Frame, s: string, uc: number, z0: number, h: number, d: number, m: Mat = 'adWhite', maxW = Infinity): number {
  s = s.toUpperCase();
  const tw = textWidth(s, h);
  if (tw > maxW) { const f = maxW / tw; z0 += (h - h * f) / 2; h *= f; }
  const k = h / 6, t = Math.max(0.03, h * 0.13);
  let x = uc - textWidth(s, h) / 2;
  for (const ch of s) {
    const g = GLYPHS[ch];
    if (g) for (const [a, b, c, e] of g) {
      // Strich an beiden Enden um die halbe Strichstärke verlängert, damit Ecken geschlossen sind
      const l = Math.hypot(c - a, e - b) || 1, ex = ((c - a) / l) * (t / 2), ez = ((e - b) / l) * (t / 2);
      acc.beam(m, P(w, x + a * k - ex, -d - t / 2, z0 + b * k - ez), P(w, x + c * k + ex, -d - t / 2, z0 + e * k + ez), t);
    }
    x += ((g ? 4 : SPACE) + GAP) * k;
  }
  return h;
}
