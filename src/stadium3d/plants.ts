// Bäume und Hecken des 3D-Stadions: runde, leicht unregelmäßige Kronen statt Würfeln (Wunsch Pascal 12/2026).
// Laubbaum = Stamm mit zwei bis drei Kronenballen, Nadelbaum = drei Kegelstufen. Formen und Grüntöne
// hängen fest am Standort – das Bild bleibt bei jedem Öffnen gleich.
import { Acc, V } from './acc';
import type { Mat } from './palette';

export const hash = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

// Zwanzigflächner: 12 Ecken, 20 Flächen
const T = (1 + Math.sqrt(5)) / 2, L = Math.hypot(1, T);
const ICO_V: V[] = ([[-1, T, 0], [1, T, 0], [-1, -T, 0], [1, -T, 0], [0, -1, T], [0, 1, T], [0, -1, -T], [0, 1, -T], [T, 0, -1], [T, 0, 1], [-T, 0, -1], [-T, 0, 1]] as V[]).map((v) => [v[0] / L, v[1] / L, v[2] / L]);
const ICO_F = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];

/** Unregelmäßiger Ballen um `c` (Spiel-Koordinaten, z oben): Radius `r` waagerecht, `rz` senkrecht. */
export function blob(acc: Acc, m: Mat, c: V, r: number, rz: number, seed: number) {
  const p = ICO_V.map((v, i): V => { const k = 0.82 + hash(seed + i * 3.7) * 0.36; return [c[0] + v[0] * r * k, c[1] + v[1] * r * k, c[2] + v[2] * rz * k]; });
  for (const [i, j, k] of ICO_F) acc.tri(m, p[i], p[j], p[k]);
}
/** Kegel mit `n` Seiten, Spitze oben. */
export function cone(acc: Acc, m: Mat, c: V, r: number, h: number, n = 7, turn = 0) {
  const top: V = [c[0], c[1], c[2] + h];
  for (let i = 0; i < n; i++) {
    const a = turn + (i / n) * Math.PI * 2, b = turn + ((i + 1) / n) * Math.PI * 2;
    acc.tri(m, [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r, c[2]], [c[0] + Math.cos(b) * r, c[1] + Math.sin(b) * r, c[2]], top);
  }
}
const GREENS: Mat[] = ['tree', 'treeDark', 'treeLight'];

/** Baum bei (x, y) mit Größe `s` (1 ≈ 9 m hoch). Etwa jeder fünfte ist ein Nadelbaum. */
export function tree(acc: Acc, x: number, y: number, s: number) {
  const k = x * 0.731 + y * 1.913;
  if (hash(k + 5) < 0.2) {
    acc.beam('trunk', [x, y, 0], [x, y, 2 * s], 0.5 * s);
    for (let i = 0; i < 3; i++) cone(acc, 'treeDark', [x, y, (1.4 + i * 2.3) * s], (2.6 - i * 0.6) * s, 3.6 * s, 7, hash(k + i));
    return;
  }
  const h = (3 + hash(k + 1) * 1.4) * s, g = GREENS[Math.floor(hash(k + 2) * 3)];
  acc.beam('trunk', [x, y, 0], [x, y, h + s], 0.55 * s);
  blob(acc, g, [x, y, h + 2.2 * s], 3.1 * s, 2.7 * s, k);
  const n = 1 + Math.floor(hash(k + 3) * 2.4);
  for (let i = 0; i < n; i++) {
    const a = hash(k + 7 + i) * Math.PI * 2, d = (1.4 + hash(k + 11 + i)) * s;
    blob(acc, i % 2 ? GREENS[Math.floor(hash(k + 13 + i) * 3)] : g, [x + Math.cos(a) * d, y + Math.sin(a) * d, h + (0.8 + hash(k + 17 + i) * 2.6) * s], (1.9 + hash(k + 19 + i) * 0.8) * s, 1.8 * s, k + 31 * (i + 1));
  }
}
