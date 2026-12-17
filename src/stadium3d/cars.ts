// =============================================================================
// STADION IN 3D – GEPARKTE AUTOS (Kritik Pascal 14.12.2026: „Autos sehen
// schlecht aus“). Gerechnet statt Modell: Karosserie als Seitenprofil quer
// zur Fahrtrichtung gezogen, schmalere Kabine aus Glas mit Dach und Säulen,
// Räder, Scheinwerfer, Rückleuchten. Form und Lackfarben je Epoche (1970er
// kantige Limousine in Beige/Orange/Braun, 1990er rundlicher, ab 2001 Kombi,
// Kleinwagen und SUV in Weiß/Schwarz/Grau). Fest je Standort (hash).
// =============================================================================
import type { Group, MeshStandardMaterial } from 'three';
import { Acc, V } from './acc';
import type { Frame } from './layout';
import type { Mat } from './palette';
import { hash } from './plants';

const P = (f: Frame, u: number, v: number, z: number): V => [f.x + f.nx * v - f.ny * u, f.y + f.ny * v + f.nx * u, z];

/**
 * Bauplan eines Autos (Front bei −v): Stationen der Karosserie [v, Oberkante, Breitenanteil] von vorn nach hinten,
 * Fensterpartie [Fuß Frontscheibe, Dachbeginn, Dachende, Fuß Heckscheibe], Dachhöhe, Bodenfreiheit, Radhalbmesser,
 * Achsen (v), Dachbreite (Anteil) und Breite der hinteren Säule.
 */
type Spec = { W: number; st: [number, number, number][]; gh: [number, number, number, number]; roof: number; zb: number; wr: number; ax: [number, number]; top: number; cw: number; four: boolean };
const SEDAN70: Spec = { W: 1.7, zb: 0.27, wr: 0.3, ax: [-1.35, 1.25], roof: 1.36, top: 0.8, cw: 0.3, four: true, gh: [-0.95, -0.4, 0.9, 1.3],
  st: [[-2.2, 0.66, 0.92], [-2.16, 0.8, 0.98], [-1.7, 0.84, 1], [-0.95, 0.86, 1], [1.3, 0.88, 1], [1.95, 0.86, 1], [2.17, 0.82, 0.98], [2.2, 0.68, 0.94]] };
const COUPE70: Spec = { W: 1.68, zb: 0.26, wr: 0.3, ax: [-1.3, 1.2], roof: 1.3, top: 0.78, cw: 0.45, four: false, gh: [-0.85, -0.25, 0.55, 1.75],
  st: [[-2.1, 0.64, 0.92], [-2.05, 0.78, 0.98], [-1.5, 0.8, 1], [-0.85, 0.83, 1], [1.75, 0.86, 1], [2.02, 0.82, 0.98], [2.08, 0.66, 0.94]] };
const SEDAN90: Spec = { W: 1.74, zb: 0.3, wr: 0.31, ax: [-1.38, 1.3], roof: 1.42, top: 0.76, cw: 0.32, four: true, gh: [-1.05, -0.25, 0.95, 1.5],
  st: [[-2.25, 0.56, 0.84], [-2.2, 0.74, 0.94], [-1.85, 0.84, 0.99], [-1.05, 0.92, 1], [1.5, 0.97, 1], [2.05, 0.95, 0.99], [2.22, 0.86, 0.95], [2.26, 0.66, 0.88]] };
const HATCH: Spec = { W: 1.74, zb: 0.31, wr: 0.31, ax: [-1.25, 1.25], roof: 1.5, top: 0.76, cw: 0.38, four: true, gh: [-0.95, -0.1, 1.45, 1.85],
  st: [[-1.98, 0.56, 0.84], [-1.93, 0.76, 0.94], [-1.55, 0.88, 0.99], [-0.95, 0.96, 1], [1.7, 0.99, 1], [1.9, 0.94, 0.98], [1.98, 0.74, 0.92]] };
const ESTATE: Spec = { W: 1.8, zb: 0.32, wr: 0.33, ax: [-1.45, 1.35], roof: 1.48, top: 0.78, cw: 0.32, four: true, gh: [-1.1, -0.25, 2.0, 2.2],
  st: [[-2.3, 0.58, 0.85], [-2.25, 0.78, 0.95], [-1.85, 0.88, 0.99], [-1.1, 0.95, 1], [2.05, 0.98, 1], [2.24, 0.95, 0.98], [2.3, 0.76, 0.93]] };
const SUV: Spec = { W: 1.88, zb: 0.42, wr: 0.38, ax: [-1.45, 1.4], roof: 1.74, top: 0.8, cw: 0.36, four: true, gh: [-1.1, -0.2, 1.95, 2.18],
  st: [[-2.3, 0.78, 0.88], [-2.25, 1.0, 0.96], [-1.85, 1.1, 0.99], [-1.1, 1.15, 1], [2.0, 1.17, 1], [2.24, 1.14, 0.98], [2.3, 0.94, 0.93]] };

const PAINT: Mat[][] = [
  ['carBeige', 'carOrange', 'carBrown', 'carGreen', 'carRed', 'carWhite', 'carBlue', 'car'],
  ['car', 'carRed', 'carGreen', 'carBlue', 'carNavy', 'carWhite', 'carBlack', 'car'],
  ['car', 'car', 'carBlack', 'carWhite', 'carNavy', 'carBlue', 'carRed', 'carBlack'],
  ['carWhite', 'carWhite', 'carBlack', 'car', 'carBlack', 'carNavy', 'carRed', 'carBlue'],
];
const SHAPES: Spec[][] = [[SEDAN70, SEDAN70, COUPE70], [SEDAN90, SEDAN90, ESTATE, HATCH], [ESTATE, HATCH, SEDAN90, SUV], [SUV, HATCH, ESTATE, SUV]];

/** Oberkante der Karosserie bei v (zwischen den Stationen linear). */
function zAt(sp: Spec, v: number) {
  const st = sp.st;
  for (let i = 0; i + 1 < st.length; i++) if (v <= st[i + 1][0]) return st[i][1] + ((st[i + 1][1] - st[i][1]) * (v - st[i][0])) / (st[i + 1][0] - st[i][0]);
  return st[st.length - 1][1];
}

/**
 * Geparktes Auto mit der Mitte bei (u, v), lang entlang v; `k` wählt Form, Farbe und ob es vorwärts eingeparkt ist,
 * `era` 0–3 wie clubBuildings.ts, `z` = Höhe des Bodens (Parkdeck). `lit` = fahrendes Auto: Scheinwerfer und
 * Rücklichter leuchten am Abend (Leuchtstoffe `lamp`/`ledRed`), geparkte bleiben dunkel.
 */
export function parkedCar(acc: Acc, f: Frame, u: number, v: number, k: number, era = 2, z = 0, lit = false) {
  const head: Mat = lit ? 'lamp' : 'adWhite', tail: Mat = lit ? 'ledRed' : 'adRed';
  const sp = SHAPES[era][Math.floor(hash(k + 0.31) * SHAPES[era].length)];
  const paint = PAINT[era][Math.floor(hash(k + 0.77) * PAINT[era].length)];
  const flip = hash(k + 0.13) < 0.5 ? 1 : -1;
  const g: Frame = { x: f.x + f.nx * v - f.ny * u, y: f.y + f.ny * v + f.nx * u, nx: f.nx * flip, ny: f.ny * flip };
  const Q = (a: number, b: number, c: number) => P(g, a, b, z + c);
  const H = sp.W / 2, zb = sp.zb, trim: Mat = era === 0 ? 'steel' : 'carBlack';
  // Karosserie: Querschnitt je Station (unten eingezogen, Schulter gerundet), Stationen verbunden
  const ring = (s: [number, number, number]): [number, number][] => {
    const h = H * s[2], t = s[1];
    return [[-h * 0.93, zb], [-h, zb + 0.13], [-h, t - 0.12], [-h * 0.93, t], [h * 0.93, t], [h, t - 0.12], [h, zb + 0.13], [h * 0.93, zb]];
  };
  for (let i = 0; i + 1 < sp.st.length; i++) {
    const a = ring(sp.st[i]), b = ring(sp.st[i + 1]), va = sp.st[i][0], vb = sp.st[i + 1][0];
    for (let j = 0; j < 7; j++) acc.quad(paint, Q(a[j][0], va, a[j][1]), Q(b[j][0], vb, b[j][1]), Q(b[j + 1][0], vb, b[j + 1][1]), Q(a[j + 1][0], va, a[j + 1][1]));
  }
  for (const s of [sp.st[0], sp.st[sp.st.length - 1]]) { const r = ring(s); for (let j = 1; j + 1 < 8; j++) acc.tri(paint, Q(r[0][0], s[0], r[0][1]), Q(r[j][0], s[0], r[j][1]), Q(r[j + 1][0], s[0], r[j + 1][1])); }
  acc.quad('tyre', Q(-H * 0.9, sp.st[0][0] + 0.1, zb + 0.01), Q(H * 0.9, sp.st[0][0] + 0.1, zb + 0.01), Q(H * 0.9, sp.st[sp.st.length - 1][0] - 0.1, zb + 0.01), Q(-H * 0.9, sp.st[sp.st.length - 1][0] - 0.1, zb + 0.01));
  // Fensterpartie: zur Mitte eingezogen, Scheiben aus Glas, Dach in Lack, Säulen
  const [s0, s1, s2, s3] = sp.gh, b0 = zAt(sp, s0), b3 = zAt(sp, s3), R = sp.roof, hb = H * 0.93, hr = H * sp.top;
  acc.quad('glass', Q(-hb, s0, b0), Q(hb, s0, b0), Q(hr, s1, R), Q(-hr, s1, R));
  acc.quad('glass', Q(-hb, s3, b3), Q(hb, s3, b3), Q(hr, s2, R), Q(-hr, s2, R));
  acc.quad(paint, Q(-hr, s1, R), Q(hr, s1, R), Q(hr, s2, R), Q(-hr, s2, R));
  acc.quad(paint, Q(-hr - 0.02, s1 + 0.05, R + 0.03), Q(hr + 0.02, s1 + 0.05, R + 0.03), Q(hr + 0.02, s2 - 0.05, R + 0.03), Q(-hr - 0.02, s2 - 0.05, R + 0.03));
  const side = (sg: number, vv: number, t: number) => { // Punkt auf der Seitenscheibe: v, Höhenanteil t (0 = Gürtel, 1 = Dach)
    const zbv = b0 + ((b3 - b0) * (vv - s0)) / (s3 - s0);
    return Q(sg * (hb + (hr - hb) * t + 0.012), vv, zbv + (R - zbv) * t);
  };
  for (const sg of [-1, 1]) {
    acc.tri('glass', Q(sg * hb, s0, b0), Q(sg * hr, s1, R), Q(sg * hr, s2, R));
    acc.tri('glass', Q(sg * hb, s0, b0), Q(sg * hr, s2, R), Q(sg * hb, s3, b3));
    // A-Säule, Mittelsäule, hintere Säule (Hauptlinie des Fensters), Dachkante
    const at = (t: number, a: number, b: number) => a + (b - a) * t;
    acc.quad(paint, side(sg, s0, 0), side(sg, s0 + 0.14, 0), side(sg, at(1, s0, s1) + 0.1, 1), side(sg, s1, 1));
    const mb = sp.four ? (s1 + s2) / 2 - 0.05 : s2 - 0.05;
    acc.quad(sp.four && era >= 2 ? 'carBlack' : paint, side(sg, mb - 0.05, 0), side(sg, mb + 0.05, 0), side(sg, mb + 0.05, 1), side(sg, mb - 0.05, 1));
    acc.quad(paint, side(sg, s3 - sp.cw, 0), side(sg, s3, 0), side(sg, s2, 1), side(sg, s2 - sp.cw * 0.6, 1));
    acc.quad(trim, side(sg, s0 + 0.1, 0), side(sg, s3 - 0.1, 0), side(sg, s3 - 0.1, 0.05), side(sg, s0 + 0.1, 0.05));
    // Spiegel
    acc.box(era >= 2 ? paint : trim, g, sg > 0 ? hb : -hb - 0.14, sg > 0 ? hb + 0.14 : -hb, s0 + 0.12, s0 + 0.24, z + b0 + 0.06, z + b0 + 0.18);
    // Türfugen und Griffe
    const ws = sg * (H + 0.004), zt = zAt(sp, 0) - 0.06;
    for (const dv of sp.four ? [s0 + 0.05, mb, s2 - 0.15] : [s0 + 0.05, mb + 0.2]) acc.quad('carBlack', Q(ws, dv - 0.012, zb + 0.16), Q(ws, dv + 0.012, zb + 0.16), Q(ws, dv + 0.012, zt), Q(ws, dv - 0.012, zt));
    for (const dv of sp.four ? [mb - 0.3, s2 - 0.45] : [mb]) acc.quad(trim === 'steel' || era < 2 ? 'steel' : paint === 'carBlack' ? 'steel' : 'carBlack', Q(ws * 1.002, dv - 0.09, zt - 0.14), Q(ws * 1.002, dv + 0.09, zt - 0.14), Q(ws * 1.002, dv + 0.09, zt - 0.1), Q(ws * 1.002, dv - 0.09, zt - 0.1));
    // Radkästen (dunkel) und Räder mit Felge
    for (const ax of sp.ax) {
      const r = sp.wr + 0.07, n = 7, arch: V[] = [];
      for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI; arch.push(Q(sg * (H + 0.003), ax + Math.cos(a) * r, sp.wr + Math.sin(a) * r)); }
      const c0 = Q(sg * (H + 0.003), ax, sp.wr);
      for (let i = 0; i < n; i++) acc.tri('tyre', c0, arch[i], arch[i + 1]);
      acc.quad('tyre', Q(sg * (H + 0.003), ax - r, sp.wr), Q(sg * (H + 0.003), ax + r, sp.wr), Q(sg * (H + 0.003), ax + r, zb), Q(sg * (H + 0.003), ax - r, zb));
      const m = 10, wo = sg * (H - 0.01), wi = sg * (H - 0.23), rim: V[] = [], out: V[] = [], inn: V[] = [];
      for (let i = 0; i < m; i++) {
        const a = ((i + 0.5) / m) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
        out.push(Q(wo + sg * 0.006, ax + c * sp.wr, sp.wr + s * sp.wr)); inn.push(Q(wi, ax + c * sp.wr, sp.wr + s * sp.wr));
        rim.push(Q(wo + sg * 0.012, ax + c * sp.wr * 0.62, sp.wr + s * sp.wr * 0.62));
      }
      for (let i = 0; i < m; i++) { const j = (i + 1) % m; acc.quad('tyre', out[i], out[j], inn[j], inn[i]); }
      for (let i = 1; i + 1 < m; i++) { acc.tri('tyre', out[0], out[i], out[i + 1]); acc.tri(era >= 2 ? 'steel' : 'mark', rim[0], rim[i], rim[i + 1]); }
    }
    if (sp === SUV) acc.quad('carBlack', Q(ws * 1.003, sp.st[1][0] + 0.2, zb + 0.02), Q(ws * 1.003, sp.st[sp.st.length - 2][0] - 0.2, zb + 0.02), Q(ws * 1.003, sp.st[sp.st.length - 2][0] - 0.2, zb + 0.16), Q(ws * 1.003, sp.st[1][0] + 0.2, zb + 0.16));
  }
  // Front: Kühlergrill, Scheinwerfer, Stoßfänger, Kennzeichen
  const fv = sp.st[0][0] - 0.01, ft = sp.st[0][1], fh = H * sp.st[0][2];
  const face = (m: Mat, vv: number, u0: number, u1: number, z0: number, z1: number) => acc.quad(m, Q(u0, vv, z0), Q(u1, vv, z0), Q(u1, vv, z1), Q(u0, vv, z1));
  face('carBlack', fv, -fh * 0.42, fh * 0.42, ft - 0.2, ft - 0.04);
  for (const sg of [-1, 1]) {
    if (era === 0) for (const du of [0.62, 0.8]) face(head, fv - 0.005, sg * fh * du - 0.07, sg * fh * du + 0.07, ft - 0.18, ft - 0.05);
    else face(head, fv - 0.005, sg * fh * 0.52, sg * fh * 0.86, ft - (era >= 3 ? 0.1 : 0.16), ft - 0.05);
  }
  const bump = era >= 2 ? paint : trim;
  acc.box(bump, g, -fh * 0.97, fh * 0.97, fv - 0.06, fv + 0.05, z + zb + 0.03, z + zb + 0.17);
  face('adWhite', fv - 0.065, -0.24, 0.24, zb + 0.06, zb + 0.15);
  // Heck: Rückleuchten, Stoßfänger, Kennzeichen
  const last = sp.st[sp.st.length - 1], bv = last[0] + 0.01, bt = last[1], bh = H * last[2];
  for (const sg of [-1, 1]) face(tail, bv, sg * bh * 0.55, sg * bh * 0.93, bt - 0.17, bt - 0.04);
  if (era >= 3) face(tail, bv, -bh * 0.55, bh * 0.55, bt - 0.08, bt - 0.05);
  acc.box(bump, g, -bh * 0.97, bh * 0.97, bv - 0.05, bv + 0.06, z + zb + 0.03, z + zb + 0.17);
  face('adWhite', bv + 0.065, -0.24, 0.24, bt - 0.34, bt - 0.24);
}

/**
 * Fahrendes Auto (actors.ts, Verkehr auf der Ringstraße): dasselbe Auto wie geparkt, als eigene Gruppe
 * mit der Front in +z (three.js), Mitte am Boden.
 */
export function carRig(mats: Record<Mat, MeshStandardMaterial>, k: number, era = 2): Group {
  const acc = new Acc();
  // parkedCar dreht je nach k um (flip); der Rahmen gleicht das aus, damit die Front immer vorn liegt
  const flip = hash(k + 0.13) < 0.5 ? 1 : -1;
  parkedCar(acc, { x: 0, y: 0, nx: 0, ny: -flip }, 0, 0, k, Math.max(0, Math.min(3, era)), 0, true);
  const g = acc.group(mats);
  g.traverse((o) => { o.raycast = () => {}; });
  return g;
}
