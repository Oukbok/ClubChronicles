// =============================================================================
// STADION IN 3D – HÄUSER MIT FASSADENBILD (12/2026, Wunsch Pascal: saubere,
// gerade Häuser in vielen Varianten). Die Form wird gerechnet (Wände, Dach,
// Gauben – alle Kanten exakt gerade), die Fassade ist ein gerade von vorn
// erzeugtes Bild (`images/stadium3d/facades/<name>.jpg`, im Spiel `assets/…`),
// das look.ts auf das Material `m` legt. Seitenwände nehmen einen schmalen
// Streifen freier Wand aus demselben Bild (`plain`), dazu in der Mitte eine
// Fensterachse (`col`) in ihrer wahren Breite – so passen Putz und Sockel
// rundum zusammen. Ohne DOM.
// =============================================================================
import { Acc, P, V } from './acc';
import type { Frame } from './layout';
import type { Mat } from './palette';

export interface Skin { m: Mat; /** Breite und Höhe der abgebildeten Wand (m). */ wide: number; high: number;
  /** Streifen freier Wand und eine Fensterachse im Bild (Anteile der Breite). */ plain: [number, number]; col: [number, number];
  roof: Mat; roofH: number; dormers?: number }
export const SKINS: Record<string, Skin> = {
  block60: { m: 'fxBlock60', wide: 30, high: 14.6, plain: [0.105, 0.185], col: [0.19, 0.285], roof: 'tile', roofH: 3 },
  house70: { m: 'fxHouse70', wide: 11, high: 6.3, plain: [0.366, 0.382], col: [0.085, 0.365], roof: 'roofDark', roofH: 3.6 },
  old1900: { m: 'fxOld1900', wide: 13.5, high: 9.6, plain: [0.215, 0.25], col: [0.25, 0.4], roof: 'tile', roofH: 5.2, dormers: 3 },
};

const pt = (f: Frame, u: number, v: number, z: number): V => [f.x + f.nx * v - f.ny * u, f.y + f.ny * v + f.nx * u, z];

/** Haus mit Fassadenbild: Mitte `c` entlang u, Vorderwand bei `v`, Tiefe `depth` in Richtung `dir`; `scale` passt es an die Parzelle an. */
export function skinned(acc: Acc, f: Frame, name: string, c: number, v: number, dir: number, depth: number, scale = 1) {
  const s = SKINS[name], hw = (s.wide * scale) / 2, H = s.high * scale, vb = v + dir * depth, vm = (v + vb) / 2, rh = s.roofH * scale;
  const wall = (ua: number, va: number, ub: number, vbb: number, t0: number, t1: number) =>
    acc.quad(s.m, pt(f, ua, va, 0), pt(f, ub, vbb, 0), pt(f, ub, vbb, H), pt(f, ua, va, H), [[t0, 0], [t1, 0], [t1, 1], [t0, 1]]);
  wall(c - hw, v, c + hw, v, 0, 1);
  wall(c + hw, vb, c - hw, vb, 0, 1);
  // Seiten: freie Wand – Fensterachse – freie Wand
  const cw = Math.min(depth - 0.6, (s.col[1] - s.col[0]) * s.wide * scale), a = (depth - cw) / 2;
  for (const u of [c - hw, c + hw]) {
    wall(u, v, u, v + dir * a, s.plain[0], s.plain[1]);
    wall(u, v + dir * a, u, v + dir * (a + cw), s.col[0], s.col[1]);
    wall(u, v + dir * (a + cw), u, vb, s.plain[0], s.plain[1]);
    const pm = (s.plain[0] + s.plain[1]) / 2;
    acc.tri(s.m, pt(f, u, v, H), pt(f, u, vb, H), pt(f, u, vm, H + rh), [[s.plain[0], 0.52], [s.plain[1], 0.52], [pm, 0.9]] as [P, P, P]);
  }
  // Satteldach mit Überstand, First entlang der Straße; Traufbrett
  const o = 0.45 * scale, lo = Math.min(v, vb) - o, hi = Math.max(v, vb) + o, zb = H - (o * rh) / (depth / 2);
  acc.quad(s.roof, pt(f, c - hw - o, lo, zb), pt(f, c + hw + o, lo, zb), pt(f, c + hw + o, vm, H + rh), pt(f, c - hw - o, vm, H + rh));
  acc.quad(s.roof, pt(f, c - hw - o, hi, zb), pt(f, c + hw + o, hi, zb), pt(f, c + hw + o, vm, H + rh), pt(f, c - hw - o, vm, H + rh));
  acc.box('curb', f, c - hw - o, c + hw + o, Math.min(v - dir * o, v - dir * (o - 0.12)), Math.max(v - dir * o, v - dir * (o - 0.12)), zb - 0.2, zb + 0.04);
  acc.box('curb', f, c - hw - o, c + hw + o, Math.min(vb + dir * o, vb + dir * (o - 0.12)), Math.max(vb + dir * o, vb + dir * (o - 0.12)), zb - 0.2, zb + 0.04);
  acc.box('brick', f, c + hw * 0.5, c + hw * 0.5 + 0.7, vm + dir * depth * 0.12, vm + dir * depth * 0.12 + 0.7, H + rh * 0.55, H + rh + 0.8);
  // Gauben zur Straße: kleiner Kasten mit Fenster und eigenem Dach
  for (let i = 0; i < (s.dormers ?? 0); i++) {
    const u = c + ((i + 0.5) / s.dormers! - 0.5) * 2 * hw * 0.8, d0 = depth * 0.14, d1 = depth * 0.36, z = H + (d0 / (depth / 2)) * rh;
    const a0 = Math.min(v + dir * d0, v + dir * d1), a1 = Math.max(v + dir * d0, v + dir * d1), w = 0.85 * scale, top = z + 1.7 * scale;
    acc.box(s.roof, f, u - w, u + w, a0, a1, z - 0.3, top);
    acc.box('curb', f, u - w * 0.72, u + w * 0.72, Math.min(v + dir * d0, v + dir * (d0 - 0.06)), Math.max(v + dir * d0, v + dir * (d0 - 0.06)), z + 0.25, top - 0.25);
    acc.box('glass', f, u - w * 0.58, u + w * 0.58, Math.min(v + dir * (d0 - 0.06), v + dir * (d0 - 0.09)), Math.max(v + dir * (d0 - 0.06), v + dir * (d0 - 0.09)), z + 0.38, top - 0.38);
    acc.box(s.roof, f, u - w - 0.2, u + w + 0.2, a0 - 0.2, a1, top, top + 0.14);
  }
}
