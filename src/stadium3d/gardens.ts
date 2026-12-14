// =============================================================================
// STADION IN 3D – GÄRTEN (Wunsch Pascal 14.12.2026: Gärten und Rasenflächen in
// der Qualität der neuen Häuser). Je Wohnhaus: gepflasterter Weg mit Blumen-
// rabatte am Haus, Sträucher im Vorgarten, hinten Terrasse mit Sitzgruppe,
// Staudenbeet entlang der Grenze, Gemüsebeet oder Sandkasten, Obstbäume,
// Trittplatten zum Schuppen. Die Grenze zum Nachbarn ist Hecke (vorn niedrig,
// hinten hoch) oder Holzzaun – nicht mehr überall dieselbe lange Hecke.
// Alles fest je Parzelle (hash). Ohne DOM.
// =============================================================================
import { Acc, V } from './acc';
import type { Frame } from './layout';
import type { Mat } from './palette';
import { blob, hash, tree } from './plants';

const FLOWERS: Mat[] = ['flowerRed', 'flowerYellow', 'flowerWhite', 'flowerPink', 'flowerViolet'];
const SHRUBS: Mat[] = ['hedge', 'treeDark', 'treeLight', 'tree'];
const world = (f: Frame, u: number, v: number): [number, number] => [f.x + f.nx * v - f.ny * u, f.y + f.ny * v + f.nx * u];

/** Runder Strauch, `bloom` setzt Blütentupfen obenauf. */
export function shrub(acc: Acc, f: Frame, u: number, v: number, r: number, k: number, bloom?: Mat) {
  const [x, y] = world(f, u, v);
  blob(acc, SHRUBS[Math.floor(hash(k) * SHRUBS.length)], [x, y, r * 0.75], r, r * 0.85, k);
  if (bloom) for (let i = 0; i < 3; i++) { const a = hash(k + i * 3.1) * 6.283, d = r * 0.5; blob(acc, bloom, [x + Math.cos(a) * d, y + Math.sin(a) * d, r * 1.25], r * 0.3, r * 0.22, k + i + 9); }
}
/** Beet: Erde mit Einfassung, darauf Stauden in zwei bis drei Blütenfarben und niedriges Grün. */
export function flowerBed(acc: Acc, f: Frame, u0: number, u1: number, v0: number, v1: number, k: number) {
  const a = Math.min(v0, v1), b = Math.max(v0, v1);
  acc.box('earth', f, u0, u1, a, b, 0.04, 0.14);
  const long = Math.max(u1 - u0, b - a), n = Math.max(3, Math.min(9, Math.round(long / 0.9))), alongU = u1 - u0 >= b - a;
  const c1 = FLOWERS[Math.floor(hash(k + 1) * FLOWERS.length)], c2 = FLOWERS[Math.floor(hash(k + 2) * FLOWERS.length)];
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n, j = (hash(k + i * 1.7) - 0.5) * 0.5;
    const pu = alongU ? u0 + (u1 - u0) * t : (u0 + u1) / 2 + j * (u1 - u0), pv = alongU ? (a + b) / 2 + j * (b - a) : a + (b - a) * t;
    const [x, y] = world(f, pu, pv), r = 0.28 + hash(k + i * 2.3) * 0.16;
    const m: Mat = i % 3 === 2 ? 'treeLight' : i % 2 ? c1 : c2;
    blob(acc, 'treeLight', [x, y, 0.22], r * 1.1, 0.16, k + i);
    if (m !== 'treeLight') blob(acc, m, [x, y, 0.36 + r * 0.3], r * 0.8, 0.14, k + i + 40);
  }
}
/** Gemüsebeet: Erde in Reihen mit niedrigem Grün. */
function vegetables(acc: Acc, f: Frame, u0: number, u1: number, v0: number, v1: number) {
  const a = Math.min(v0, v1), b = Math.max(v0, v1);
  acc.box('earth', f, u0, u1, a, b, 0.04, 0.12);
  for (let v = a + 0.35; v < b - 0.2; v += 0.7) acc.box('treeLight', f, u0 + 0.25, u1 - 0.25, v, v + 0.28, 0.12, 0.3);
}
/** Holzzaun: Pfosten und zwei Riegel entlang v (bei festem u). */
function fence(acc: Acc, f: Frame, u: number, v0: number, v1: number) {
  const a = Math.min(v0, v1), b = Math.max(v0, v1);
  for (const z of [0.45, 0.95]) acc.box('bench', f, u - 0.03, u + 0.03, a, b, z, z + 0.1);
  for (let v = a; v <= b + 0.01; v += Math.max(1.2, (b - a) / Math.max(1, Math.round((b - a) / 2.2)))) acc.box('trunk', f, u - 0.06, u + 0.06, v - 0.06, v + 0.06, 0, 1.15);
}

export interface GardenLot { /** linke Kante und Breite der Parzelle */ u: number; w: number; /** Tiefe */ depth: number; /** Hausmitte, halbe Hausbreite */ c: number; hw: number; /** Vorder- und Rückwand als Abstand von der Straße */ d0: number; d1: number; /** rechts neben dem Haus steht eine Garage */ garage: boolean; k: number }

/** Garten einer Wohnhaus-Parzelle; `at(d)` = v im Abstand d von der Straße, `shedAt` = Platz des Schuppens (oder null). */
export function garden(acc: Acc, f: Frame, lot: GardenLot, at: (d: number) => number, shedAt: [number, number] | null) {
  const { u, w, depth, c, hw, d0, d1, garage, k } = lot;
  const span = (a: number, b: number): [number, number] => [Math.min(at(a), at(b)), Math.max(at(a), at(b))];
  const P = (pu: number, d: number, z: number): V => { const [x, y] = world(f, pu, at(d)); return [x, y, z]; };
  // Weg zur Haustür: Platten mit Fugen, dazu Blumenrabatte an der Hauswand und Sträucher im Vorgarten
  const [w0, w1] = span(0.9, d0 - 1.1);
  acc.box('paved', f, c - 0.6, c + 0.6, w0, w1, 0.05, 0.09);
  const [r0, r1] = span(d0 - 0.75, d0 - 0.1);
  if (hw > 2.2) { flowerBed(acc, f, c - hw + 0.3, c - 1.2, r0, r1, k + 70); flowerBed(acc, f, c + 1.2, c + hw - 0.3, r0, r1, k + 71); }
  if (hash(k + 72) < 0.7) shrub(acc, f, c - hw * 0.55 - 1, at(d0 * 0.45), 0.6 + hash(k + 73) * 0.3, k + 74, hash(k + 75) < 0.5 ? FLOWERS[Math.floor(hash(k + 76) * 5)] : undefined);
  if (!garage && hash(k + 77) < 0.6) shrub(acc, f, c + hw * 0.6 + 0.8, at(d0 * 0.5), 0.55 + hash(k + 78) * 0.3, k + 79);
  // Terrasse hinter dem Haus: Platten, Tisch mit Stühlen oder Liegen, manchmal ein Sonnenschirm
  const tw = Math.min(hw * 0.9, 3.4), tu = c - hw * 0.25, [t0, t1] = span(d1, d1 + 3.2);
  acc.box('paved', f, tu - tw, tu + tw, t0, t1, 0.05, 0.1);
  const tv = at(d1 + 1.7);
  acc.box('bench', f, tu - 0.75, tu + 0.75, tv - 0.42, tv + 0.42, 0.68, 0.74); acc.box('trunk', f, tu - 0.06, tu + 0.06, tv - 0.06, tv + 0.06, 0.1, 0.68);
  for (const [du, dv] of [[-1.15, 0], [1.15, 0], [0, -0.85], [0, 0.85]]) { acc.box('bench', f, tu + du - 0.22, tu + du + 0.22, tv + dv - 0.22, tv + dv + 0.22, 0.38, 0.45); const bu = tu + du * 1.17, bv = tv + dv * 1.24; acc.box('bench', f, bu - (du ? 0.03 : 0.22), bu + (du ? 0.03 : 0.22), bv - (du ? 0.22 : 0.03), bv + (du ? 0.22 : 0.03), 0.1, 0.9); }
  if (hash(k + 80) < 0.45) { const m = FLOWERS[Math.floor(hash(k + 81) * 3)], top = P(tu, d1 + 1.7, 2.5); acc.beam('trunk', P(tu, d1 + 1.7, 0.7), top, 0.05); for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283, b = ((i + 1) / 8) * 6.283, [x, y] = world(f, tu, tv); acc.tri(m, [x + Math.cos(a) * 1.5, y + Math.sin(a) * 1.5, 2.1], [x + Math.cos(b) * 1.5, y + Math.sin(b) * 1.5, 2.1], top); } }
  // Staudenbeet entlang der linken Grenze, hinten Gemüsebeet oder Sandkasten
  const back = depth - 0.6;
  if (back > d1 + 7) flowerBed(acc, f, u + 0.8, u + 1.7, at(d1 + 1), at(Math.min(back - 4, d1 + 9)), k + 82);
  const kind = hash(k + 83);
  if (back > d1 + 9 && kind < 0.4) { const [g0, g1] = span(back - 4.6, back - 1.2); vegetables(acc, f, u + w - 5, u + w - 1.4, g0, g1); }
  else if (back > d1 + 8 && kind < 0.6) { const [g0, g1] = span(d1 + 5.5, d1 + 7.5); acc.box('bench', f, u + w - 4.2, u + w - 1.8, g0, g1, 0.04, 0.3); acc.box('sand', f, u + w - 4.05, u + w - 1.95, g0 + 0.15, g1 - 0.15, 0.2, 0.32); }
  // Obstbäume und Sträucher locker im hinteren Garten
  const n = back > d1 + 10 ? 1 + Math.floor(hash(k + 84) * 2.2) : back > d1 + 6 ? 1 : 0;
  for (let i = 0; i < n; i++) { const [x, y] = world(f, u + 2.4 + hash(k + 85 + i) * (w - 5), at(d1 + 5.5 + hash(k + 88 + i) * Math.max(1, back - d1 - 8))); tree(acc, x, y, 0.36 + hash(k + 91 + i) * 0.22); }
  for (let i = 0; i < 2; i++) if (hash(k + 94 + i) < 0.65 && back > d1 + 5) shrub(acc, f, u + w - 1.5 - hash(k + 96 + i), at(d1 + 2 + hash(k + 98 + i) * Math.max(1, back - d1 - 8)), 0.55 + hash(k + 100 + i) * 0.4, k + 102 + i, hash(k + 104 + i) < 0.4 ? FLOWERS[Math.floor(hash(k + 106 + i) * 5)] : undefined);
  // Trittplatten von der Terrasse zum Schuppen
  if (shedAt && Math.hypot(shedAt[0] - tu, shedAt[1] - (d1 + 3.2)) < 16) { const steps = Math.max(2, Math.round(Math.hypot(shedAt[0] - tu, shedAt[1] - (d1 + 3.2)) / 1.1)); for (let i = 1; i < steps; i++) { const t = i / steps, su = tu + (shedAt[0] - tu) * t, sv = at(d1 + 3.2 + (shedAt[1] - d1 - 3.2) * t); acc.box('paved', f, su - 0.3, su + 0.3, sv - 0.3, sv + 0.3, 0.05, 0.08); } }
  // Grenze zum Nachbarn: vorn niedrige, hinten hohe Hecke – oder Holzzaun
  const [n0, n1] = span(0.9, d0), [m0, m1] = span(d0, depth - 0.3), style = hash(k + 23);
  if (style < 0.62) {
    const hm: Mat = hash(k + 24) < 0.5 ? 'hedge' : 'treeDark', hh = 1.4 + hash(k + 25) * 0.6;
    acc.box(hm, f, u, u + 0.5, n0, n1, 0, 0.8); acc.box(hm, f, u - 0.03, u + 0.55, m0, m1, 0, hh);
  } else { fence(acc, f, u + 0.2, at(0.9), at(depth - 0.3)); if (hash(k + 26) < 0.6) shrub(acc, f, u + 1.1, at(d1 + 1.5 + hash(k + 27) * 3), 0.7, k + 28); }
}
