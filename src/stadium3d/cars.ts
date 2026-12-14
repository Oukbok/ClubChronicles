// =============================================================================
// STADION IN 3D – GEPARKTE AUTOS (Kritik Pascal 14.12.2026: „Autos sehen
// schlecht aus“). Gerechnet statt Modell: Karosserie als Seitenprofil quer
// zur Fahrtrichtung gezogen, schmalere Kabine aus Glas mit Dach und Säulen,
// Räder, Scheinwerfer, Rückleuchten. Form und Lackfarben je Epoche (1970er
// kantige Limousine in Beige/Orange/Braun, 1990er rundlicher, ab 2001 Kombi,
// Kleinwagen und SUV in Weiß/Schwarz/Grau). Fest je Standort (hash).
// =============================================================================
import { Acc, V } from './acc';
import type { Frame } from './layout';
import type { Mat } from './palette';
import { hash } from './plants';

const P = (f: Frame, u: number, v: number, z: number): V => [f.x + f.nx * v - f.ny * u, f.y + f.ny * v + f.nx * u, z];

/** Konvexes Profil (v, z) zwischen u0 und u1 hochziehen: zwei Seitenflächen und der Mantel. */
function prism(acc: Acc, m: Mat, f: Frame, poly: [number, number][], u0: number, u1: number, z0: number, side?: Mat) {
  const n = poly.length;
  for (let i = 1; i + 1 < n; i++) for (const u of [u0, u1]) acc.tri(side ?? m, P(f, u, poly[0][0], z0 + poly[0][1]), P(f, u, poly[i][0], z0 + poly[i][1]), P(f, u, poly[i + 1][0], z0 + poly[i + 1][1]));
  for (let i = 0; i < n; i++) { const a = poly[i], b = poly[(i + 1) % n]; acc.quad(m, P(f, u0, a[0], z0 + a[1]), P(f, u1, a[0], z0 + a[1]), P(f, u1, b[0], z0 + b[1]), P(f, u0, b[0], z0 + b[1])); }
}
/** Rad als Achteck-Zylinder quer zur Fahrtrichtung. */
function wheel(acc: Acc, f: Frame, u0: number, u1: number, v: number, r: number, z0: number) {
  const poly: [number, number][] = Array.from({ length: 8 }, (_, i) => { const a = ((i + 0.5) / 8) * Math.PI * 2; return [v + Math.cos(a) * r, r + Math.sin(a) * r]; });
  prism(acc, 'tyre', f, poly, u0, u1, z0);
  const hub: [number, number][] = poly.map(([a, b]) => [v + (a - v) * 0.55, r + (b - r) * 0.55]);
  const uo = Math.abs(u0) > Math.abs(u1) ? u0 : u1, d = Math.sign(uo) * 0.015;
  prism(acc, 'steel', f, hub, uo, uo + d, z0);
}

type Shape = { L: number; W: number; body: [number, number][]; cab: [number, number][]; wr: number; axle: number };
// Seitenprofile, Front bei −v; Höhe über dem Boden
const SEDAN70: Shape = { L: 4.35, W: 1.68, wr: 0.3, axle: 1.32,
  body: [[-2.17, 0.3], [2.17, 0.3], [2.17, 0.74], [2.05, 0.86], [-2.02, 0.86], [-2.17, 0.76]],
  cab: [[-0.95, 0.86], [1.2, 0.86], [0.95, 1.36], [-0.4, 1.36]] };
const SEDAN90: Shape = { L: 4.45, W: 1.72, wr: 0.31, axle: 1.36,
  body: [[-2.2, 0.32], [2.2, 0.32], [2.22, 0.72], [2.05, 0.9], [-1.9, 0.86], [-2.2, 0.68]],
  cab: [[-1.05, 0.88], [1.35, 0.9], [0.95, 1.4], [-0.25, 1.42]] };
const ESTATE: Shape = { L: 4.6, W: 1.8, wr: 0.33, axle: 1.4,
  body: [[-2.28, 0.34], [2.28, 0.34], [2.3, 0.8], [2.2, 0.95], [-1.85, 0.9], [-2.28, 0.7]],
  cab: [[-1.1, 0.92], [2.15, 0.95], [2.05, 1.46], [-0.2, 1.48]] };
const HATCH: Shape = { L: 3.95, W: 1.74, wr: 0.31, axle: 1.22,
  body: [[-1.97, 0.32], [1.97, 0.32], [1.99, 0.82], [1.9, 0.94], [-1.65, 0.9], [-1.97, 0.7]],
  cab: [[-0.95, 0.92], [1.85, 0.94], [1.72, 1.48], [-0.1, 1.5]] };
const SUV: Shape = { L: 4.6, W: 1.86, wr: 0.37, axle: 1.4,
  body: [[-2.28, 0.4], [2.28, 0.4], [2.3, 0.98], [2.2, 1.1], [-1.9, 1.06], [-2.28, 0.86]],
  cab: [[-1.05, 1.08], [2.12, 1.1], [2.02, 1.68], [-0.1, 1.7]] };

const PAINT: Mat[][] = [
  ['carBeige', 'carOrange', 'carBrown', 'carGreen', 'carRed', 'carWhite', 'carBlue', 'car'],
  ['car', 'carRed', 'carGreen', 'carBlue', 'carNavy', 'carWhite', 'carBlack', 'car'],
  ['car', 'car', 'carBlack', 'carWhite', 'carNavy', 'carBlue', 'carRed', 'carBlack'],
  ['carWhite', 'carWhite', 'carBlack', 'car', 'carBlack', 'carNavy', 'carRed', 'carBlue'],
];
const SHAPES: Shape[][] = [[SEDAN70, SEDAN70, HATCH], [SEDAN90, SEDAN90, ESTATE, HATCH], [ESTATE, HATCH, SEDAN90, SUV], [SUV, HATCH, ESTATE, SUV]];

/**
 * Geparktes Auto mit der Mitte bei (u, v), lang entlang v; `k` wählt Form, Farbe und ob es vorwärts eingeparkt ist,
 * `era` 0–3 wie clubBuildings.ts, `z` = Höhe des Bodens (Parkdeck).
 */
export function parkedCar(acc: Acc, f: Frame, u: number, v: number, k: number, era = 2, z = 0) {
  const sh = SHAPES[era][Math.floor(hash(k + 0.31) * SHAPES[era].length)];
  const paint = PAINT[era][Math.floor(hash(k + 0.77) * PAINT[era].length)];
  const flip = hash(k + 0.13) < 0.5 ? 1 : -1;
  const g: Frame = { x: f.x + f.nx * v - f.ny * u, y: f.y + f.ny * v + f.nx * u, nx: f.nx * flip, ny: f.ny * flip };
  const hw = sh.W / 2;
  prism(acc, paint, g, sh.body, -hw, hw, z);
  // Kabine: Glas etwas schmaler, Dach und Säulen in Lackfarbe
  const ci = era ? 0.12 : 0.1, top = sh.cab[2][1];
  prism(acc, 'glass', g, sh.cab, -hw + ci, hw - ci, z);
  const r0 = sh.cab[3][0], r1 = sh.cab[2][0];
  prism(acc, paint, g, [[r0 - 0.02, top], [r1 + 0.02, top], [r1 - 0.02, top + 0.06], [r0 + 0.02, top + 0.06]], -hw + ci - 0.02, hw - ci + 0.02, z);
  const mid = (sh.cab[0][0] + sh.cab[1][0]) / 2 + 0.15;
  for (const s of [-1, 1]) acc.box(paint, g, s * (hw - ci) - 0.03, s * (hw - ci) + 0.03, mid - 0.07, mid + 0.07, z + sh.cab[0][1], z + top);
  // Räder, Scheinwerfer, Rückleuchten, Kennzeichen, Stoßfänger
  for (const a of [-sh.axle, sh.axle]) for (const s of [-1, 1]) wheel(acc, g, s * (hw - 0.22), s * (hw + 0.01), a, sh.wr, z);
  const fv = sh.body[0][0], bv = sh.body[1][0], lz = (sh.body[5][1] + sh.body[0][1]) / 2 + 0.1;
  for (const s of [-1, 1]) {
    acc.box('lamp', g, s * hw * 0.62 - 0.17, s * hw * 0.62 + 0.17, fv - 0.02, fv + 0.02, z + lz, z + lz + (era ? 0.1 : 0.14));
    acc.box('adRed', g, s * hw * 0.7 - 0.16, s * hw * 0.7 + 0.16, bv - 0.02, bv + 0.02, z + lz + 0.05, z + lz + 0.17);
  }
  for (const vv of [fv - 0.03, bv + 0.03]) {
    acc.box('adWhite', g, -0.26, 0.26, Math.min(vv, vv + 0.01), Math.max(vv, vv + 0.01), z + sh.body[0][1] + 0.06, z + sh.body[0][1] + 0.17);
    acc.box(era ? 'carBlack' : 'steel', g, -hw + 0.02, hw - 0.02, vv - 0.04, vv + 0.04, z + sh.body[0][1] - 0.02, z + sh.body[0][1] + 0.05);
  }
}
