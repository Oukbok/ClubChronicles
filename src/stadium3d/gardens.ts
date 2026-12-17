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
const VEG: Mat[] = ['treeLight', 'hedge', 'treeLight', 'roofGreen', 'treeDark'];
function vegetables(acc: Acc, f: Frame, u0: number, u1: number, v0: number, v1: number) {
  const a = Math.min(v0, v1), b = Math.max(v0, v1);
  acc.box('earth', f, u0, u1, a, b, 0.04, 0.12);
  let i = 0;
  for (let v = a + 0.25; v < b - 0.2; v += 0.5, i++) acc.box(VEG[(((i + Math.floor(u0 * 7)) % VEG.length) + VEG.length) % VEG.length], f, u0 + 0.2, u1 - 0.2, v, v + 0.3, 0.12, i % 3 === 1 ? 0.5 : 0.34);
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

const P3 = (f: Frame, u: number, v: number, z: number): V => { const [x, y] = world(f, u, v); return [x, y, z]; };
const HUT_WALL: Mat[] = ['bench', 'house', 'carGreen', 'carBlue', 'plaster', 'carBeige', 'bench', 'carGreen'];
const HUT_ROOF: Mat[] = ['tile', 'roofDark', 'slate', 'tile'];

/** Gartenlaube (bis 24 m²): Holzhaus mit Satteldach, Vordach auf zwei Pfosten zur Gartenseite, Fenster, Tür. `dir` zeigt vom Haus zum Tor. */
function laube(acc: Acc, f: Frame, u: number, v: number, dir: number, s: number) {
  const hw = 1.7 + hash(s + 1) * 0.5, hd = 1.4 + hash(s + 2) * 0.3, h = 2.25, wall = HUT_WALL[Math.floor(hash(s + 3) * HUT_WALL.length)], roof = HUT_ROOF[Math.floor(hash(s + 4) * HUT_ROOF.length)];
  const front = v + dir * hd, porch = front + dir * 1.3;
  acc.box(wall, f, u - hw, u + hw, v - hd, v + hd, 0, h);
  acc.box('concrete', f, u - hw - 0.1, u + hw + 0.1, v - hd - 0.1, v + hd + 0.1, 0, 0.18);
  // Dach: First quer, die vordere Fläche zieht über die Veranda
  const back = v - dir * (hd + 0.3), ridge = v, top = h + 1.05;
  acc.quad(roof, P3(f, u - hw - 0.3, back, h - 0.1), P3(f, u + hw + 0.3, back, h - 0.1), P3(f, u + hw + 0.3, ridge, top), P3(f, u - hw - 0.3, ridge, top));
  acc.quad(roof, P3(f, u - hw - 0.3, porch + dir * 0.2, h - 0.35), P3(f, u + hw + 0.3, porch + dir * 0.2, h - 0.35), P3(f, u + hw + 0.3, ridge, top), P3(f, u - hw - 0.3, ridge, top));
  for (const su of [u - hw, u + hw]) acc.tri(wall, P3(f, su, v - hd, h), P3(f, su, v + hd, h), P3(f, su, ridge, top));
  for (const su of [u - hw + 0.1, u + hw - 0.1]) acc.box('trunk', f, su - 0.07, su + 0.07, porch - 0.07, porch + 0.07, 0, h - 0.3);
  // Tür und Fenster zur Veranda, Fensterläden in einer zweiten Farbe
  const a = Math.min(front, front + dir * 0.04), b = Math.max(front, front + dir * 0.04);
  acc.box('dark', f, u - hw + 0.35, u - hw + 1.15, a, b, 0.18, 1.95);
  acc.box('curb', f, u + 0.15, u + hw - 0.35, a, b, 0.95, 1.85); acc.box('glass', f, u + 0.25, u + hw - 0.45, a + dir * 0.01, b + dir * 0.01, 1.03, 1.77);
  if (hash(s + 5) < 0.6) for (const su of [u - 0.05, u + hw - 0.25]) acc.box(wall === 'carGreen' ? 'plaster' : 'carGreen', f, su, su + 0.3, a + dir * 0.02, b + dir * 0.02, 0.95, 1.85);
  // Veranda: Holzdielen, Tisch, zwei Stühle
  const [d0, d1] = [Math.min(front, porch), Math.max(front, porch)];
  acc.box('bench', f, u - hw, u + hw, d0, d1, 0.05, 0.2);
  const tv = (front + porch) / 2;
  acc.box('plaster', f, u + 0.2, u + 1.1, tv - 0.35, tv + 0.35, 0.7, 0.75); acc.box('trunk', f, u + 0.6, u + 0.7, tv - 0.05, tv + 0.05, 0.2, 0.7);
  for (const du of [-0.25, 1.55]) acc.box('plaster', f, u + du - 0.2, u + du + 0.2, tv - 0.2, tv + 0.2, 0.42, 0.48);
}

/** Gewächshaus: Glas auf Stahlrahmen mit Satteldach. */
function glasshouse(acc: Acc, f: Frame, u: number, v: number, s: number) {
  const hw = 1.1, hd = 1.6, h = 1.8;
  acc.box('glassClear', f, u - hw, u + hw, v - hd, v + hd, 0, h);
  const top = h + 0.6;
  acc.quad('glassClear', P3(f, u - hw, v - hd, h), P3(f, u, v - hd, top), P3(f, u, v + hd, top), P3(f, u - hw, v + hd, h));
  acc.quad('glassClear', P3(f, u + hw, v - hd, h), P3(f, u, v - hd, top), P3(f, u, v + hd, top), P3(f, u + hw, v + hd, h));
  for (const du of [-hw, 0, hw]) for (const dv of [-hd, hd]) acc.box('steel', f, u + du - 0.03, u + du + 0.03, v + dv - 0.03, v + dv + 0.03, 0, du ? h : top);
  acc.box('steel', f, u - 0.03, u + 0.03, v - hd, v + hd, top - 0.04, top);
  vegetables(acc, f, u - hw + 0.2, u + hw - 0.2, v - hd + 0.2, v + hd - 0.2);
  void s;
}

/**
 * Parzelle einer Kleingartenkolonie (etwa 12 × 25 m) zwischen u0 und u0 + pw; `gate` = Kante am Gartenweg,
 * `far` = hintere Kante. Am Weg niedrige Hecke oder Lattenzaun mit Törchen, Plattenweg zur Laube mit Veranda,
 * vorn Gemüse- und Blumenbeete (manchmal Sonnenblumen oder ein Rosenbogen), daneben Rasen mit Liege, hinten
 * Obstbäume, Beerensträucher, Gewächshaus, Kompost und Regentonne. Zum Nachbarn Hecke oder Maschendraht.
 * `last` = letzte Parzelle der Reihe (zieht auch die rechte Grenze).
 */
export function allotment(acc: Acc, f: Frame, u0: number, pw: number, gate: number, far: number, s: number, last = false) {
  const dir = far > gate ? 1 : -1, len = Math.abs(far - gate), at = (dv: number) => gate + dir * dv;
  const span = (a: number, b: number): [number, number] => [Math.min(at(a), at(b)), Math.max(at(a), at(b))];
  const hd = len * (0.5 + hash(s + 10) * 0.12), hu = hash(s + 11) < 0.5 ? u0 + 3.2 : u0 + pw - 3.2, gu = hu;
  // Grenze am Weg mit Törchen
  const [g0, g1] = span(0, 0.4);
  if (hash(s + 8) < 0.6) { acc.box('hedge', f, u0 + 0.3, gu - 0.6, g0, g1, 0, 0.95); acc.box('hedge', f, gu + 0.6, u0 + pw - 0.3, g0, g1, 0, 0.95); }
  else for (let x = u0 + 0.4; x < u0 + pw - 0.3; x += 0.42) if (Math.abs(x - gu) > 0.65) acc.box('plaster', f, x, x + 0.12, g0 + 0.15, g0 + 0.21, 0, 1.0);
  for (const du of [-0.6, 0.6]) acc.box('trunk', f, gu + du - 0.06, gu + du + 0.06, g0, g1, 0, 1.15);
  if (hash(s + 9) < 0.25) { const [r0, r1] = span(0.9, 1.2); for (const du of [-0.7, 0.6]) acc.box('trunk', f, gu + du, gu + du + 0.1, r0, r1, 0, 2.2); acc.box('trunk', f, gu - 0.7, gu + 0.7, r0, r1, 2.2, 2.3); for (let i = 0; i < 4; i++) { const [x, y] = world(f, gu - 0.6 + i * 0.4, at(1.05)); blob(acc, i % 2 ? 'flowerPink' : 'flowerRed', [x, y, 2.2], 0.35, 0.25, s + i); } }
  // Grenze zum Nachbarn: Hecke oder Maschendraht auf Pfosten
  // Grenze zum Nachbarn: Holzzaun, Staketen oder Jägerzaun
  const side = (u: number, k: number) => {
    const [a, b] = span(0.4, len - 0.2), n = Math.max(1, Math.round((b - a) / 2.4)), wood: Mat = hash(k + 3) < 0.5 ? 'bench' : 'trunk';
    for (let i = 0; i <= n; i++) { const v = a + (i * (b - a)) / n; acc.box(wood, f, u - 0.06, u + 0.06, v - 0.06, v + 0.06, 0, 1.15); }
    for (const z of [0.3, 0.85]) acc.box(wood, f, u - 0.03, u + 0.03, a, b, z, z + 0.08);
    if (hash(k) < 0.55) for (let v = a + 0.15; v < b - 0.05; v += 0.32) acc.box(hash(k + 4) < 0.5 ? 'plaster' : wood, f, u - 0.025, u + 0.025, v, v + 0.09, 0.08, 1.05);
    else for (let v = a; v < b - 0.6; v += 1.2) { const m = (z0: number, z1: number, dv0: number, dv1: number) => acc.quad(wood, P3(f, u, v + dv0, z0), P3(f, u, v + dv0 + 0.08, z0), P3(f, u, v + dv1 + 0.08, z1), P3(f, u, v + dv1, z1)); m(0.15, 1.0, 0, 1.2); m(0.15, 1.0, 1.2, 0); }
  };
  side(u0 + 0.15, s + 20);
  if (last) side(u0 + pw - 0.15, s + 25);
  // Laube etwa in der Mitte, seitlich versetzt; Plattenweg vom Tor
  laube(acc, f, hu, at(hd), -dir, s);
  // gerader Plattenweg vom Törchen zur Veranda
  const pathEnd = hd - 3.2;
  for (let d = 0.5; d < pathEnd - 0.2; d += 0.62) { const [p0, p1] = span(d, Math.min(d + 0.52, pathEnd)); acc.box('paved', f, gu - 0.4, gu + 0.4, p0, p1, 0.05, 0.09); }
  // Vorn: Beete auf der Seite ohne Laube, Rasen mit Liege daneben
  const bedL = hu > u0 + pw / 2 ? u0 + 0.8 : gu + 1.1, bedR = hu > u0 + pw / 2 ? gu - 1.1 : u0 + pw - 0.8;
  const nb = Math.max(1, Math.min(4, Math.floor((hd - 4) / 2.3)));
  for (let i = 0; i < nb; i++) {
    const [b0, b1] = span(1.4 + i * 2.3, 1.4 + i * 2.3 + 1.6);
    if (bedR - bedL < 1.4) break;
    if (hash(s + 30 + i) < 0.6) vegetables(acc, f, bedL, bedR, b0, b1); else flowerBed(acc, f, bedL, bedR, b0 + 0.3, b1 - 0.3, s + 40 + i);
  }
  if (hash(s + 12) < 0.4) for (let i = 0; i < 5; i++) { const pu = bedL + 0.3 + i * 0.55, [x, y] = world(f, pu, at(0.9)); if (pu > bedR) break; acc.beam('treeLight', [x, y, 0], [x, y, 1.7], 0.04); blob(acc, 'flowerYellow', [x, y, 1.8], 0.22, 0.08, s + 50 + i); }
  { const lu = (bedL + bedR) / 2 + (hu > u0 + pw / 2 ? -0.5 : 0.5), lv = at(Math.max(2, hd - 4.4)); if (bedR - bedL > 2) acc.box('plaster', f, lu - 0.3, lu + 0.3, lv - 0.9, lv + 0.9, 0.2, 0.35); }
  // Hinten: Obstbäume, Beerensträucher, Gewächshaus oder Gemüse, Kompost, Regentonne
  const rest = len - hd - 2.5;
  if (rest > 3) {
    const nt = Math.min(4, 2 + Math.floor(rest / 7));
    for (let i = 0; i < nt; i++) if (hash(s + 60 + i) < 0.9) { const [x, y] = world(f, u0 + 2.2 + ((i % 2) * 0.6 + hash(s + 63 + i) * 0.4) * (pw - 4.4), at(hd + 3.5 + (i + 0.5) * (rest - 2) / nt)); tree(acc, x, y, 0.8 + hash(s + 69 + i) * 0.3, { id: 'fruit' }); }
    // Blumenrabatte entlang der Grenze und ein zweites Gemüsebeet hinten
    { const bu = hu > u0 + pw / 2 ? u0 + pw - 1.6 : u0 + 0.6, [r0, r1] = span(hd + 4, len - 4); if (r1 - r0 > 2) flowerBed(acc, f, bu, bu + 1.0, r0, r1, s + 90); }
    if (rest > 9) { const vu = hu > u0 + pw / 2 ? u0 + 1.2 : u0 + pw - 4.8, [v0, v1] = span(len - 7.5, len - 4.2); vegetables(acc, f, vu, vu + 3.6, v0, v1); }
    if (hash(s + 13) < 0.35) glasshouse(acc, f, hu > u0 + pw / 2 ? u0 + 2.2 : u0 + pw - 2.2, at(hd + 1.8), s);
    else { const [v0, v1] = span(hd + 0.5, hd + 3); vegetables(acc, f, hu > u0 + pw / 2 ? u0 + 0.9 : u0 + pw - 3.6, hu > u0 + pw / 2 ? u0 + 3.6 : u0 + pw - 0.9, v0, v1); }
    for (let i = 0; i < 4; i++) if (hash(s + 70 + i) < 0.75) shrub(acc, f, u0 + 1.2 + i * ((pw - 2.4) / 3), at(len - 1.2), 0.7 + hash(s + 74 + i) * 0.25, s + 78 + i, i % 2 ? 'flowerRed' : undefined);
    const cu = hu > u0 + pw / 2 ? u0 + pw - 1.6 : u0 + 1.6, [c0, c1] = span(len - 3.2, len - 2.1);
    acc.box('trunk', f, cu - 0.6, cu + 0.6, c0, c1, 0, 0.75); acc.box('earth', f, cu - 0.5, cu + 0.5, c0 + 0.1, c1 - 0.1, 0.6, 0.8);
  }
  const [rx, ry] = world(f, hu + (hu > u0 + pw / 2 ? -2.3 : 2.3), at(hd + 1.2)); acc.beam('dark', [rx, ry, 0], [rx, ry, 0.95], 0.32);
}

/** Grün eines Wohnblocks: Eingangsweg mit Beeten, Hecke zur Straße, Bänke, Spielplatz, Wäschestangen; `doors` = Hausmitten, `front` = Abstand der Hauswand. */
export function blockGreen(acc: Acc, f: Frame, w: number, front: number, doors: number[], k: number) {
  const P = (u: number, v: number, z: number): V => { const [x, y] = world(f, u, v); return [x, y, z]; };
  // Gehweg quer vor den Häusern, Eingangswege, Beete und Bank am Eingang
  acc.box('paved', f, -w + 3, w - 3, front - 3.2, front - 1.8, 0.05, 0.08);
  doors.forEach((c, i) => {
    acc.box('paved', f, c - 1, c + 1, 0.6, front, 0.05, 0.09);
    flowerBed(acc, f, c - 5.5, c - 1.6, front - 1.2, front - 0.3, k + i * 7); flowerBed(acc, f, c + 1.6, c + 5.5, front - 1.2, front - 0.3, k + i * 7 + 3);
    const bu = c + (i % 2 ? -2.4 : 2.4);
    acc.box('bench', f, bu - 0.9, bu + 0.9, front - 4.3, front - 3.85, 0.4, 0.48); acc.box('bench', f, bu - 0.9, bu + 0.9, front - 4.4, front - 4.32, 0.48, 0.9);
    for (const du of [-0.8, 0.8]) acc.box('steel', f, bu + du - 0.04, bu + du + 0.04, front - 4.35, front - 3.9, 0, 0.4);
  });
  // Hecke zur Straße mit Lücken an den Wegen
  let u = -w + 2;
  for (const c of [...doors, w]) { if (c - 1.6 > u) acc.box('hedge', f, u, Math.min(c - 1.6, w - 2), 0.4, 1, 0, 0.9); u = c + 1.6; }
  // Spielplatz zwischen den ersten beiden Häusern: Sandkasten, Schaukel, Bank
  if (doors.length > 1 && front > 12) {
    const c = (doors[0] + doors[1]) / 2, v = front * 0.45;
    acc.box('bench', f, c - 3.2, c - 0.2, v - 1.5, v + 1.5, 0.04, 0.3); acc.box('sand', f, c - 3.05, c - 0.35, v - 1.35, v + 1.35, 0.2, 0.32);
    for (const du of [1.2, 4]) { acc.beam('steel', P(c + du, v - 0.9, 0), P(c + du, v, 2.3), 0.09); acc.beam('steel', P(c + du, v + 0.9, 0), P(c + du, v, 2.3), 0.09); }
    acc.beam('steel', P(c + 1.2, v, 2.3), P(c + 4, v, 2.3), 0.09);
    for (const du of [2.1, 3.1]) { for (const e of [-0.2, 0.2]) acc.beam('dark', P(c + du + e, v, 2.3), P(c + du + e, v, 0.55), 0.025); acc.box('awning', f, c + du - 0.25, c + du + 0.25, v - 0.1, v + 0.1, 0.5, 0.56); }
  }
  // Wäschestangen und Strauchgruppen auf der Wiese
  if (doors.length > 0 && front > 12) {
    const c = doors[doors.length - 1] + 7, v = front * 0.42;
    if (c + 4 < w - 3) { for (const du of [0, 4]) { acc.beam('steel', P(c + du, v, 0), P(c + du, v, 1.9), 0.07); acc.beam('steel', P(c + du, v - 0.9, 1.9), P(c + du, v + 0.9, 1.9), 0.06); } for (const dv of [-0.8, 0, 0.8]) acc.beam('mark', P(c, v + dv, 1.88), P(c + 4, v + dv, 1.88), 0.02); }
  }
  // Baumreihe am Gehweg, Lücken an den Eingängen
  for (let tu = -w + 7; tu < w - 6; tu += 13) if (doors.every((c) => Math.abs(tu - c) > 4)) { const [x, y] = world(f, tu, front - 6.5 + (hash(k + tu) - 0.5) * 2); tree(acc, x, y, 0.55 + hash(k + tu * 1.3) * 0.3); }
  for (let i = 0; i < 7; i++) { const su = (hash(k + i * 2.3) * 2 - 1) * (w - 5), sv = 2.5 + hash(k + i * 3.1) * (front - 8); if (doors.every((c) => Math.abs(su - c) > 3.5)) shrub(acc, f, su, sv, 0.7 + hash(k + i) * 0.5, k + i * 9, hash(k + i * 4.3) < 0.35 ? FLOWERS[i % 5] : undefined); }
}
