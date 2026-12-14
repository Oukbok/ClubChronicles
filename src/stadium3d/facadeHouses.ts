// =============================================================================
// STADION IN 3D – HÄUSER MIT FASSADENBILD (12/2026, Wunsch Pascal: saubere,
// gerade Häuser in vielen Varianten). Die Form wird gerechnet (Wände, Dach,
// Gauben – alle Kanten exakt gerade), die Fassade ist ein gerade von vorn
// erzeugtes Bild (`images/stadium3d/facades/<name>.jpg`, im Spiel `assets/…`),
// das look.ts auf das Material `fx_<name>` legt. Seitenwände nehmen einen
// Streifen freier Wand aus demselben Bild (`plain`, in wahrer Größe gekachelt
// und abwechselnd gespiegelt, damit Ziegel und Bretter nicht gezerrt werden),
// dazu in der Mitte eine Fensterachse (`col`) in ihrer wahren Breite – so
// passen Putz, Bänder und Sockel rundum zusammen. Ohne DOM.
// =============================================================================
import { Acc, P, V } from './acc';
import type { Frame } from './layout';
import type { FxName, Mat } from './palette';

export interface Skin { /** Breite und Höhe der abgebildeten Wand (m). */ wide: number; high: number;
  /** Streifen freier Wand und eine Fensterachse im Bild (Anteile der Breite). */ plain: [number, number]; col: [number, number];
  /** Mögliche Dächer (je Haus fest gewählt), Dachhöhe, Gauben zur Straße. */ roofs: Mat[]; roofH: number; dormers?: number;
  /** Flachdach mit Attika statt Satteldach (Plattenbau). */ flat?: boolean }
const RED: Mat[] = ['tile', 'tile', 'roofDark'], DARK: Mat[] = ['roofDark', 'slate', 'tile'], OLD: Mat[] = ['tile', 'slate', 'tile'];
export const SKINS: Record<FxName, Skin> = {
  // Wohnhäuser (zwei Geschosse)
  house70: { wide: 11, high: 6.3, plain: [0.366, 0.382], col: [0.085, 0.365], roofs: DARK, roofH: 3.6 },
  brick60: { wide: 11.1, high: 6.2, plain: [0.19, 0.25], col: [0.22, 0.42], roofs: RED, roofH: 3.8 },
  yellow50: { wide: 11.5, high: 6.4, plain: [0.006, 0.034], col: [0.23, 0.43], roofs: RED, roofH: 4 },
  cream50: { wide: 11.6, high: 6, plain: [0.008, 0.048], col: [0.225, 0.395], roofs: RED, roofH: 4 },
  wood70: { wide: 10.7, high: 6.1, plain: [0.355, 0.4], col: [0.075, 0.365], roofs: DARK, roofH: 3 },
  wood75: { wide: 9.9, high: 6.5, plain: [0.325, 0.395], col: [0.1, 0.33], roofs: DARK, roofH: 3.2 },
  // Altbauten
  old1900: { wide: 13.5, high: 9.6, plain: [0.215, 0.25], col: [0.25, 0.4], roofs: OLD, roofH: 5.2, dormers: 3 },
  town1890: { wide: 10.6, high: 7.5, plain: [0.2, 0.25], col: [0.22, 0.41], roofs: OLD, roofH: 4.6, dormers: 2 },
  town1910: { wide: 12.5, high: 11, plain: [0.19, 0.235], col: [0.2, 0.42], roofs: OLD, roofH: 5, dormers: 3 },
  town1905: { wide: 13.7, high: 10, plain: [0.21, 0.255], col: [0.215, 0.43], roofs: OLD, roofH: 5.2, dormers: 3 },
  townBrick: { wide: 14, high: 10.2, plain: [0.2265, 0.2335], col: [0.235, 0.41], roofs: OLD, roofH: 5.2, dormers: 3 },
  townBand: { wide: 12.5, high: 8, plain: [0.153, 0.164], col: [0.165, 0.285], roofs: OLD, roofH: 4.8, dormers: 2 },
  // Wohnblöcke
  block60: { wide: 30, high: 14.6, plain: [0.105, 0.185], col: [0.19, 0.285], roofs: RED, roofH: 3 },
  block50: { wide: 21.9, high: 16, plain: [0.21, 0.25], col: [0.125, 0.235], roofs: RED, roofH: 3.4 },
  block55: { wide: 20, high: 13.6, plain: [0.28, 0.34], col: [0.185, 0.285], roofs: DARK, roofH: 3.2 },
  panel70: { wide: 22, high: 15, plain: [0.275, 0.3], col: [0.275, 0.39], roofs: ['roofDark'], roofH: 0, flat: true },
  panel75: { wide: 29.3, high: 20, plain: [0.125, 0.17], col: [0.14, 0.27], roofs: ['roofDark'], roofH: 0, flat: true },
};

const pt = (f: Frame, u: number, v: number, z: number): V => [f.x + f.nx * v - f.ny * u, f.y + f.ny * v + f.nx * u, z];
const hash = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

/** Haus mit Fassadenbild: Mitte `c` entlang u, Vorderwand bei `v`, Tiefe `depth` in Richtung `dir`; `scale` passt es an die Parzelle an, `k` wählt das Dach. */
export function skinned(acc: Acc, f: Frame, name: FxName, c: number, v: number, dir: number, depth: number, scale = 1, k = 0) {
  const s = SKINS[name], m: Mat = `fx_${name}`, hw = (s.wide * scale) / 2, H = s.high * scale, vb = v + dir * depth, vm = (v + vb) / 2, rh = s.roofH * scale;
  const roof = s.roofs[Math.floor(hash(k + 61) * s.roofs.length)];
  const wall = (ua: number, va: number, ub: number, vbb: number, t0: number, t1: number) =>
    acc.quad(m, pt(f, ua, va, 0), pt(f, ub, vbb, 0), pt(f, ub, vbb, H), pt(f, ua, va, H), [[t0, 0], [t1, 0], [t1, 1], [t0, 1]]);
  wall(c - hw, v, c + hw, v, 0, 1);
  wall(c + hw, vb, c - hw, vb, 0, 1);
  // Seiten: freie Wand – Fensterachse – freie Wand; die freie Wand in wahrer Größe gekachelt, abwechselnd gespiegelt
  const cw = Math.min(depth - 0.6, (s.col[1] - s.col[0]) * s.wide * scale), a = (depth - cw) / 2, pw = (s.plain[1] - s.plain[0]) * s.wide * scale;
  const plain = (u: number, d0: number, d1: number) => {
    const n = Math.max(1, Math.round((d1 - d0) / pw));
    for (let i = 0; i < n; i++) wall(u, v + dir * (d0 + ((d1 - d0) * i) / n), u, v + dir * (d0 + ((d1 - d0) * (i + 1)) / n), s.plain[i % 2], s.plain[1 - (i % 2)]);
  };
  for (const u of [c - hw, c + hw]) {
    plain(u, 0, a);
    wall(u, v + dir * a, u, v + dir * (a + cw), s.col[0], s.col[1]);
    plain(u, a + cw, depth);
    if (!s.flat) {
      // Giebel: derselbe Wandstreifen aus dem oberen Geschoss, in Bahnen bis unter den First
      const n = Math.max(2, 2 * Math.round(depth / 2 / pw)), z = (d: number) => H + rh * (1 - Math.abs(d - depth / 2) / (depth / 2)), t0 = 0.58, tv = (zz: number): number => t0 + ((zz - H) / H);
      for (let i = 0; i < n; i++) {
        const d0 = (depth * i) / n, d1 = (depth * (i + 1)) / n, x0 = s.plain[i % 2], x1 = s.plain[1 - (i % 2)];
        acc.quad(m, pt(f, u, v + dir * d0, H), pt(f, u, v + dir * d1, H), pt(f, u, v + dir * d1, z(d1)), pt(f, u, v + dir * d0, z(d0)), [[x0, t0], [x1, t0], [x1, Math.min(0.97, tv(z(d1)))], [x0, Math.min(0.97, tv(z(d0)))]] as [P, P, P, P]);
      }
    }
  }
  if (s.flat) {
    // Flachdach mit Attika und Aufzugskopf
    acc.box('concrete', f, c - hw - 0.15, c + hw + 0.15, Math.min(v, vb) - 0.15, Math.max(v, vb) + 0.15, H, H + 0.45);
    acc.box(roof, f, c - hw + 0.3, c + hw - 0.3, Math.min(v, vb) + 0.3, Math.max(v, vb) - 0.3, H + 0.3, H + 0.5);
    acc.box('concrete', f, c - hw * 0.3, c - hw * 0.3 + 3, vm - 1.5, vm + 1.5, H + 0.45, H + 2.4);
    return;
  }
  // Satteldach mit Überstand, First entlang der Straße; Traufbrett
  const o = 0.45 * scale, lo = Math.min(v, vb) - o, hi = Math.max(v, vb) + o, zb = H - (o * rh) / (depth / 2);
  acc.quad(roof, pt(f, c - hw - o, lo, zb), pt(f, c + hw + o, lo, zb), pt(f, c + hw + o, vm, H + rh), pt(f, c - hw - o, vm, H + rh));
  acc.quad(roof, pt(f, c - hw - o, hi, zb), pt(f, c + hw + o, hi, zb), pt(f, c + hw + o, vm, H + rh), pt(f, c - hw - o, vm, H + rh));
  acc.box('curb', f, c - hw - o, c + hw + o, Math.min(v - dir * o, v - dir * (o - 0.12)), Math.max(v - dir * o, v - dir * (o - 0.12)), zb - 0.2, zb + 0.04);
  acc.box('curb', f, c - hw - o, c + hw + o, Math.min(vb + dir * o, vb + dir * (o - 0.12)), Math.max(vb + dir * o, vb + dir * (o - 0.12)), zb - 0.2, zb + 0.04);
  const cu = c + hw * (hash(k + 62) < 0.5 ? 0.5 : -0.55);
  acc.box('brick', f, cu, cu + 0.7, vm + dir * depth * 0.12, vm + dir * depth * 0.12 + 0.7, H + rh * 0.55, H + rh + 0.8);
  // Gauben zur Straße: kleiner Kasten mit Fenster und eigenem Dach
  for (let i = 0; i < (s.dormers ?? 0); i++) {
    const u = c + ((i + 0.5) / s.dormers! - 0.5) * 2 * hw * 0.8, d0 = depth * 0.14, d1 = depth * 0.36, z = H + (d0 / (depth / 2)) * rh;
    const a0 = Math.min(v + dir * d0, v + dir * d1), a1 = Math.max(v + dir * d0, v + dir * d1), w = 0.85 * scale, top = z + 1.7 * scale;
    acc.box(roof, f, u - w, u + w, a0, a1, z - 0.3, top);
    acc.box('curb', f, u - w * 0.72, u + w * 0.72, Math.min(v + dir * d0, v + dir * (d0 - 0.06)), Math.max(v + dir * d0, v + dir * (d0 - 0.06)), z + 0.25, top - 0.25);
    acc.box('glass', f, u - w * 0.58, u + w * 0.58, Math.min(v + dir * (d0 - 0.06), v + dir * (d0 - 0.09)), Math.max(v + dir * (d0 - 0.06), v + dir * (d0 - 0.09)), z + 0.38, top - 0.38);
    acc.box(roof, f, u - w - 0.2, u + w + 0.2, a0 - 0.2, a1, top, top + 0.14);
  }
}
