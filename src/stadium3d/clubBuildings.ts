// =============================================================================
// STADION IN 3D – VEREINSBAUTEN AM STADION (Wunsch Pascal 14.12.2026: die Bauten
// unmittelbar ums Stadion „deutlich besser und realistischer“). Kassen, Fanshop,
// Megastore, Parkplatz/Parkhaus, Hospitality, Vereinsheim, Museum und Fan-Zone
// als gerechnete Bauten mit Fenstern, Türen, Vordächern, Schriftband und Wappen
// in Vereinsfarbe, Dachrand und Technik, Möbeln davor. Jeder Bau sieht je
// Epoche anders aus (1975–85 Putz/Klinker/Holz, 1986–2000 Fertigteil und
// Blech, 2001–15 Glas und dunkle Paneele, ab 2016 Glas, Holz und Vereinsfarbe).
// Rahmen: u entlang der Front, v vom Stadion weg (Front bei v = 0 zeigt zum
// Stadion), z oben. Ohne DOM, fest je Lage.
// =============================================================================
import { Acc, V } from './acc';
import type { Frame } from './layout';
import type { Mat } from './palette';
import { cone, hash, tree } from './plants';
import { gable } from './houses';
import { parkedCar } from './cars';
import { letters } from './lettering';

/** Epoche der Bauten: 0 = bis 1985, 1 = bis 2000, 2 = bis 2015, 3 = danach. */
export type Era = 0 | 1 | 2 | 3;
export const eraOf = (year?: number): Era => (year == null ? 1 : year < 1986 ? 0 : year < 2001 ? 1 : year < 2016 ? 2 : 3);

const P = (f: Frame, u: number, v: number, z: number): V => [f.x + f.nx * v - f.ny * u, f.y + f.ny * v + f.nx * u, z];
const W = (f: Frame, u: number, v: number): [number, number] => [f.x + f.nx * v - f.ny * u, f.y + f.ny * v + f.nx * u];

/** Rahmen einer Wand von (ua, va) nach (ub, vb): u entlang der Wand, außen ist −v (wie die Front). */
function wallFrame(f: Frame, ua: number, va: number, ub: number, vb: number): [Frame, number] {
  const [xa, ya] = W(f, ua, va), [xb, yb] = W(f, ub, vb), l = Math.hypot(xb - xa, yb - ya) || 1, dx = (xb - xa) / l, dy = (yb - ya) / l;
  return [{ x: xa, y: ya, nx: dy, ny: -dx }, l];
}
/** Die vier Wände eines Rechtecks, gegen den Uhrzeigersinn ab der Front. */
export const walls = (f: Frame, u0: number, u1: number, v0: number, v1: number) => [
  wallFrame(f, u0, v0, u1, v0), wallFrame(f, u1, v0, u1, v1), wallFrame(f, u1, v1, u0, v1), wallFrame(f, u0, v1, u0, v0),
];

// ---------------------------------------------------------------- Bauteile an einer Wand (Rahmen aus wallFrame)
/** Fenster: Rahmen, Glas, Sprossen, Bank. */
export function win(acc: Acc, w: Frame, u: number, z: number, wd: number, h: number, frame: Mat = 'fascia', bars = 0, sill = true) {
  const t = 0.08, o = -0.07;
  acc.box('glass', w, u - wd / 2, u + wd / 2, -0.025, 0, z, z + h);
  acc.box(frame, w, u - wd / 2 - t, u + wd / 2 + t, o, 0, z + h, z + h + t);
  acc.box(frame, w, u - wd / 2 - t, u + wd / 2 + t, o, 0, z - t, z);
  acc.box(frame, w, u - wd / 2 - t, u - wd / 2, o, 0, z, z + h);
  acc.box(frame, w, u + wd / 2, u + wd / 2 + t, o, 0, z, z + h);
  for (let i = 1; i <= bars; i++) { const x = u - wd / 2 + (wd * i) / (bars + 1); acc.box(frame, w, x - 0.03, x + 0.03, -0.05, 0, z, z + h); }
  if (bars) acc.box(frame, w, u - wd / 2, u + wd / 2, -0.05, 0, z + h * 0.62, z + h * 0.62 + 0.05);
  if (sill) acc.box('curb', w, u - wd / 2 - 0.12, u + wd / 2 + 0.12, -0.18, 0, z - 0.16, z - t);
}
/** Fensterreihe gleichmäßig über [u0, u1]. */
function winRow(acc: Acc, w: Frame, u0: number, u1: number, z: number, wd: number, h: number, step: number, frame: Mat = 'fascia', bars = 0) {
  const n = Math.max(1, Math.floor((u1 - u0) / step)), s = (u1 - u0) / n;
  for (let i = 0; i < n; i++) win(acc, w, u0 + s * (i + 0.5), z, wd, h, frame, bars);
}
/** Tür mit Rahmen; `glassy` = Glastür. */
export function door(acc: Acc, w: Frame, u: number, wd: number, h: number, frame: Mat = 'dark', glassy = true) {
  acc.box(glassy ? 'glass' : 'dark', w, u - wd / 2, u + wd / 2, -0.03, 0, 0.02, h);
  acc.box(frame, w, u - wd / 2 - 0.1, u + wd / 2 + 0.1, -0.09, 0, h, h + 0.1);
  for (const x of [u - wd / 2 - 0.1, u + wd / 2]) acc.box(frame, w, x, x + 0.1, -0.09, 0, 0, h);
  if (glassy && wd > 1.4) acc.box(frame, w, u - 0.04, u + 0.04, -0.07, 0, 0, h);
  acc.box('concrete', w, u - wd / 2 - 0.5, u + wd / 2 + 0.5, -1.2, 0, 0, 0.12);
}
/** Glasfassade: Scheibe mit Pfosten alle `step` m und Riegeln in den Höhen `rails`. */
function curtain(acc: Acc, w: Frame, u0: number, u1: number, z0: number, z1: number, step: number, rails: number[] = [], frame: Mat = 'steel') {
  acc.box('glass', w, u0, u1, -0.04, 0, z0, z1);
  const n = Math.max(1, Math.round((u1 - u0) / step));
  for (let i = 0; i <= n; i++) { const x = u0 + ((u1 - u0) * i) / n; acc.box(frame, w, x - 0.05, x + 0.05, -0.14, 0, z0, z1); }
  for (const z of [z0, z1, ...rails]) acc.box(frame, w, u0, u1, -0.12, 0, z - 0.05, z + 0.05);
}
/** Wappen: Schild mit weißem Rand, Feld in Vereinsfarbe, weißem Querband und kleinem Ball; `r` = halbe Höhe, Mitte (u, z), `d` = Abstand vor der Wand. */
const SHIELD: [number, number][] = [[-0.8, 1], [0.8, 1], [0.8, -0.1], [0.62, -0.55], [0.32, -0.85], [0, -1], [-0.32, -0.85], [-0.62, -0.55], [-0.8, -0.1]];
export function crest(acc: Acc, w: Frame, u: number, z: number, r: number, d = 0.12, mount = true) {
  const fan = (s: number, dz: number, vv: number, m: Mat) => {
    for (let i = 0; i < SHIELD.length; i++) {
      const a = SHIELD[i], b = SHIELD[(i + 1) % SHIELD.length];
      acc.tri(m, P(w, u, vv, z + dz), P(w, u + b[0] * r * s, vv, z + dz + b[1] * r * s), P(w, u + a[0] * r * s, vv, z + dz + a[1] * r * s));
    }
  };
  fan(1, 0, -d, 'adWhite'); fan(0.84, -0.02 * r, -d - 0.01, 'adClub');
  acc.box('adWhite', w, u - r * 0.66, u + r * 0.66, -d - 0.03, -d - 0.01, z + r * 0.38, z + r * 0.6);
  const n = 12, br = r * 0.24, bz = z - r * 0.22;
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, b = ((i + 1) / n) * Math.PI * 2; acc.tri('adWhite', P(w, u, -d - 0.03, bz), P(w, u + Math.cos(b) * br, -d - 0.03, bz + Math.sin(b) * br), P(w, u + Math.cos(a) * br, -d - 0.03, bz + Math.sin(a) * br)); }
  if (mount) acc.box('dark', w, u - r * 0.15, u + r * 0.15, -d, 0, z - r * 0.15, z + r * 0.15);
}
/** Schriftband in Vereinsfarbe mit Wappen links, weißem Schriftzug `label` (ohne: Buchstaben nur angedeutet) und Lichtleiste. */
export function signBand(acc: Acc, w: Frame, u0: number, u1: number, z0: number, z1: number, d = 0.25, lit = true, label?: string) {
  const h = z1 - z0;
  acc.box('awning', w, u0, u1, -d, 0, z0, z1);
  const cu = u0 + h * 0.75;
  crest(acc, w, cu, (z0 + z1) / 2, h * 0.42, d + 0.02);
  if (label) {
    const a = cu + h * 0.6, b = u1 - h * 0.3;
    letters(acc, w, label, (a + b) / 2, z0 + h * 0.19, h * 0.62, d, 'adWhite', b - a);
    if (lit) acc.box('lamp', w, u0 + 0.2, u1 - 0.2, -d - 0.06, -d, z0 - 0.06, z0);
    return;
  }
  // Schriftzug: Buchstabenblöcke unterschiedlicher Breite
  let x = cu + h * 0.7;
  const end = Math.min(u1 - h * 0.5, cu + h * 0.7 + (u1 - u0) * 0.55);
  for (let i = 0; x < end; i++) {
    const bw = h * (0.28 + hash(u0 * 3.1 + i * 1.7) * 0.22);
    if (x + bw > end) break;
    acc.box('adWhite', w, x, x + bw, -d - 0.04, -d, z0 + h * 0.3, z1 - h * 0.3);
    x += bw + h * (i % 5 === 4 ? 0.35 : 0.1);
  }
  if (lit) acc.box('lamp', w, u0 + 0.2, u1 - 0.2, -d - 0.06, -d, z0 - 0.06, z0);
}
/** Gestreifte Markise über [u0, u1] in Höhe z, ragt `out` m vor. */
function awning(acc: Acc, w: Frame, u0: number, u1: number, z: number, out = 1.4, drop = 0.7) {
  const n = Math.max(2, Math.round((u1 - u0) / 0.5));
  for (let i = 0; i < n; i++) {
    const a = u0 + ((u1 - u0) * i) / n, b = u0 + ((u1 - u0) * (i + 1)) / n, m: Mat = i % 2 ? 'adWhite' : 'awning';
    acc.quad(m, P(w, a, 0, z), P(w, b, 0, z), P(w, b, -out, z - drop), P(w, a, -out, z - drop));
    acc.quad(m, P(w, a, -out, z - drop), P(w, b, -out, z - drop), P(w, b, -out, z - drop - 0.3), P(w, a, -out, z - drop - 0.3));
  }
}
/** Flaches Vordach mit Unterseite, `posts` = Stützen vorn. */
function canopy(acc: Acc, w: Frame, u0: number, u1: number, z: number, out: number, m: Mat = 'roof', posts = false, edge: Mat = 'fascia') {
  acc.box(m, w, u0, u1, -out, 0, z, z + 0.18);
  acc.box(edge, w, u0, u1, -out - 0.05, -out + 0.05, z - 0.1, z + 0.32);
  acc.box('lamp', w, u0 + 0.5, u1 - 0.5, -out * 0.6, -out * 0.55, z - 0.03, z);
  if (posts) for (let x = u0 + 0.3; x <= u1 - 0.29; x += Math.max(3, (u1 - u0 - 0.6) / Math.max(1, Math.round((u1 - u0) / 6)))) acc.box('steel', w, x - 0.09, x + 0.09, -out + 0.2, -out + 0.38, 0, z);
}
/** Bild auf einer Leinwand (Wand-Rahmen, vor der Fläche bei −d): Spielszene von oben mit Rasenstreifen, Linien und Spielstand-Leiste. */
function broadcast(acc: Acc, w: Frame, u0: number, u1: number, z0: number, z1: number, d: number) {
  const n = 8, W0 = u1 - u0, H = z1 - z0, dd = -d - 0.01;
  for (let i = 0; i < n; i++) acc.box(i % 2 ? 'screen' : 'screenLed', w, u0 + (W0 * i) / n, u0 + (W0 * (i + 1)) / n, dd - 0.005, -d, z0, z1);
  for (let i = 0; i < n; i++) acc.box(i % 2 ? 'treeLight' : 'lawn', w, u0 + (W0 * i) / n, u0 + (W0 * (i + 1)) / n, dd - 0.01, dd, z0, z1 - H * 0.2);
  const t = Math.max(0.04, H * 0.012), um = (u0 + u1) / 2, zb = z0 + H * 0.06, zt = z1 - H * 0.24;
  for (const [a, b, c, e] of [[u0, u1, zb, zb + t], [u0, u1, zt - t, zt], [um - t / 2, um + t / 2, zb, zt], [u0 + W0 * 0.12, u0 + W0 * 0.12 + t, zb + (zt - zb) * 0.25, zb + (zt - zb) * 0.75], [u1 - W0 * 0.12 - t, u1 - W0 * 0.12, zb + (zt - zb) * 0.25, zb + (zt - zb) * 0.75]])
    acc.box('mark', w, a, b, dd - 0.02, dd - 0.01, c, e);
  for (let i = 0; i < 9; i++) { const x = u0 + W0 * (0.2 + hash(i * 3.3 + u0) * 0.6), z = zb + (zt - zb) * (0.15 + hash(i * 5.1 + z0) * 0.7); acc.box(i % 2 ? 'adWhite' : 'awning', w, x - W0 * 0.006, x + W0 * 0.006, dd - 0.03, dd - 0.02, z - H * 0.02, z + H * 0.02); }
  acc.box('dark', w, u0, u1, dd - 0.01, dd, z1 - H * 0.2, z1);
  acc.box('adWhite', w, u0 + W0 * 0.05, u0 + W0 * 0.3, dd - 0.02, dd - 0.01, z1 - H * 0.15, z1 - H * 0.05);
  acc.box('awning', w, u0 + W0 * 0.32, u0 + W0 * 0.42, dd - 0.02, dd - 0.01, z1 - H * 0.15, z1 - H * 0.05);
}
/** Fallrohr an der Wand bei u. */
const downpipe = (acc: Acc, w: Frame, u: number, h: number) => acc.box('steel', w, u - 0.06, u + 0.06, -0.16, -0.04, 0.1, h);

// ---------------------------------------------------------------- Baukörper
/** Flachdach mit Attika, Kies und Technik. `units` = Lüftungsgeräte auf dem Dach. */
export function flatRoof(acc: Acc, f: Frame, u0: number, u1: number, v0: number, v1: number, z: number, edge: Mat, units = 0, k = 0) {
  acc.box('roofDark', f, u0, u1, v0, v1, z, z + 0.25);
  const t = 0.3, h = 0.65;
  acc.box(edge, f, u0 - 0.05, u1 + 0.05, v0 - 0.05, v0 + t, z, z + h); acc.box(edge, f, u0 - 0.05, u1 + 0.05, v1 - t, v1 + 0.05, z, z + h);
  acc.box(edge, f, u0 - 0.05, u0 + t, v0, v1, z, z + h); acc.box(edge, f, u1 - t, u1 + 0.05, v0, v1, z, z + h);
  acc.box('curb', f, u0 - 0.1, u1 + 0.1, v0 - 0.1, v0 + t, z + h, z + h + 0.06); acc.box('curb', f, u0 - 0.1, u1 + 0.1, v1 - t, v1 + 0.1, z + h, z + h + 0.06);
  for (let i = 0; i < units; i++) {
    const uu = u0 + 2 + hash(k + i * 1.3) * Math.max(0.1, u1 - u0 - 6), vv = v0 + 2 + hash(k + i * 2.9) * Math.max(0.1, v1 - v0 - 5), big = hash(k + i) < 0.4;
    acc.box('clad', f, uu, uu + (big ? 3.2 : 1.6), vv, vv + (big ? 1.8 : 1.2), z + 0.25, z + (big ? 1.6 : 1.0));
    if (big) for (const o of [0.8, 2.4]) cone(acc, 'dark', P(f, uu + o, vv + 0.9, z + 1.6), 0.6, 0.06, 10);
  }
}
/** Quader mit Sockel. */
export function body(acc: Acc, f: Frame, u0: number, u1: number, v0: number, v1: number, h: number, wall: Mat, plinth: Mat = 'concrete') {
  acc.box(plinth, f, u0 - 0.04, u1 + 0.04, v0 - 0.04, v1 + 0.04, 0, 0.45);
  acc.box(wall, f, u0, u1, v0, v1, 0.45, h);
}

// ---------------------------------------------------------------- Möbel und Kleinteile auf dem Vorplatz
function bench(acc: Acc, f: Frame, u: number, v: number, along = true) {
  const [a, b] = along ? [0.9, 0.25] : [0.25, 0.9];
  acc.box('bench', f, u - a, u + a, v - b, v + b, 0.42, 0.48);
  for (const s of [-1, 1]) acc.box('steel', f, along ? u + s * (a - 0.15) - 0.04 : u - b, along ? u + s * (a - 0.15) + 0.04 : u + b, along ? v - b : v + s * (a - 0.15) - 0.04, along ? v + b : v + s * (a - 0.15) + 0.04, 0, 0.42);
}
const bin = (acc: Acc, f: Frame, u: number, v: number) => { acc.box('steel', f, u - 0.25, u + 0.25, v - 0.25, v + 0.25, 0, 0.9); acc.box('dark', f, u - 0.27, u + 0.27, v - 0.27, v + 0.27, 0.9, 0.97); };
function bikeRack(acc: Acc, f: Frame, u: number, v: number, n: number) {
  for (let i = 0; i < n; i++) { const x = u + i * 0.9; acc.box('steel', f, x - 0.03, x + 0.03, v - 0.4, v - 0.34, 0, 0.8); acc.box('steel', f, x - 0.03, x + 0.03, v + 0.34, v + 0.4, 0, 0.8); acc.box('steel', f, x - 0.03, x + 0.03, v - 0.4, v + 0.4, 0.74, 0.8); }
}
export function lampPost(acc: Acc, f: Frame, u: number, v: number, era: Era) {
  const h = era >= 2 ? 5 : 4.2;
  acc.box('steel', f, u - 0.07, u + 0.07, v - 0.07, v + 0.07, 0, h);
  if (era >= 2) acc.box('dark', f, u - 0.18, u + 0.18, v - 0.6, v + 0.1, h - 0.12, h + 0.05), acc.box('lamp', f, u - 0.14, u + 0.14, v - 0.55, v + 0.05, h - 0.15, h - 0.12);
  else { acc.box('dark', f, u - 0.22, u + 0.22, v - 0.22, v + 0.22, h, h + 0.12); acc.box('lamp', f, u - 0.2, u + 0.2, v - 0.2, v + 0.2, h - 0.45, h); }
}
/** Fahnenmast mit Fahne in Vereinsfarbe. */
function flag(acc: Acc, f: Frame, u: number, v: number, h = 9) {
  acc.box('fascia', f, u - 0.06, u + 0.06, v - 0.06, v + 0.06, 0, h);
  acc.box('awning', f, u + 0.06, u + 1.9, v - 0.02, v + 0.02, h - 3.2, h - 0.2);
  crest(acc, wallFrame(f, u + 0.06, v - 0.02, u + 1.9, v - 0.02)[0], 0.92, h - 1.7, 0.6, 0.01, false);
  crest(acc, wallFrame(f, u + 1.9, v + 0.02, u + 0.06, v + 0.02)[0], 0.92, h - 1.7, 0.6, 0.01, false);
}
/** Pflanzkübel oder Beet mit Baum. */
function planter(acc: Acc, f: Frame, u: number, v: number, s = 1, era: Era = 2) {
  acc.box(era >= 2 ? 'dark' : 'concrete', f, u - 1.2 * s, u + 1.2 * s, v - 1.2 * s, v + 1.2 * s, 0, 0.55);
  acc.box('lawn', f, u - 1.1 * s, u + 1.1 * s, v - 1.1 * s, v + 1.1 * s, 0.55, 0.58);
  const [x, y] = W(f, u, v); tree(acc, x, y, 0.45 * s);
}
/** Absperrgitter (Hamburger Gitter) von u0 bis u1 bei v. */
function barrier(acc: Acc, f: Frame, u0: number, u1: number, v: number) {
  for (let x = u0; x < u1 - 0.1; x += 2.2) {
    const e = Math.min(u1, x + 2.1);
    acc.box('steel', f, x, e, v - 0.03, v + 0.03, 1.05, 1.1); acc.box('steel', f, x, e, v - 0.03, v + 0.03, 0.15, 0.2);
    for (const p of [x, e - 0.05]) acc.box('steel', f, p, p + 0.05, v - 0.25, v + 0.25, 0, 1.1);
    for (let s = x + 0.2; s < e - 0.1; s += 0.25) acc.box('steel', f, s, s + 0.02, v - 0.01, v + 0.01, 0.2, 1.05);
  }
}
/** Sonnenschirm in Vereinsfarbe oder Weiß. */
function parasol(acc: Acc, f: Frame, u: number, v: number, m: Mat = 'awning', z = 0) {
  acc.box('steel', f, u - 0.04, u + 0.04, v - 0.04, v + 0.04, z, z + 2.3);
  cone(acc, m, P(f, u, v, z + 2.05), 1.5, 0.45, 8);
}
/** Biertisch mit zwei Bänken, lang entlang u. */
function beerSet(acc: Acc, f: Frame, u: number, v: number) {
  acc.box('bench', f, u - 1.1, u + 1.1, v - 0.3, v + 0.3, 0.72, 0.76); acc.box('steel', f, u - 1, u + 1, v - 0.25, v + 0.25, 0, 0.72);
  for (const s of [-0.65, 0.65]) { acc.box('bench', f, u - 1.1, u + 1.1, v + s - 0.13, v + s + 0.13, 0.42, 0.46); acc.box('steel', f, u - 1, u + 1, v + s - 0.1, v + s + 0.1, 0, 0.42); }
}
/** Geparktes Auto (cars.ts), lang entlang v, in der Form und Farbe seiner Epoche. */
const car = (acc: Acc, f: Frame, u: number, v: number, k: number, e: Era, z = 0) => parkedCar(acc, f, u, v, k + f.x * 0.37 + f.y * 0.11, e, z);
/** Schild „P“: blaue Tafel mit weißem Buchstaben, Mitte (u, z) an der Wand. */
function pSign(acc: Acc, w: Frame, u: number, z: number, s: number) {
  acc.box('adBlue', w, u - s / 2, u + s / 2, -0.15, 0, z - s / 2, z + s / 2);
  const d0 = -0.18, d1 = -0.15, t = s * 0.13;
  acc.box('adWhite', w, u - s * 0.2, u - s * 0.2 + t, d0, d1, z - s * 0.32, z + s * 0.32);
  acc.box('adWhite', w, u - s * 0.2, u + s * 0.16, d0, d1, z + s * 0.32 - t, z + s * 0.32);
  acc.box('adWhite', w, u - s * 0.2, u + s * 0.16, d0, d1, z, z + t);
  acc.box('adWhite', w, u + s * 0.16, u + s * 0.16 + t, d0, d1, z, z + s * 0.32);
}
/** Zwanzigflächner, einmal unterteilt (Ball, Kugel). */
function ball(acc: Acc, m: Mat, c: V, r: number) {
  const t = (1 + Math.sqrt(5)) / 2;
  const v0: V[] = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]];
  const F = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
  const n = (a: V): V => { const l = Math.hypot(...a); return [c[0] + (a[0] / l) * r, c[1] + (a[1] / l) * r, c[2] + (a[2] / l) * r]; };
  const mid = (a: V, b: V): V => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
  // abgestumpft: an jeder Ecke ein dunkles Fünfeck (Drittel der Kante), dazwischen weiße Sechsecke – wie ein Fußball
  const at = (a: V, b: V, t: number): V => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  for (const [i, j, k] of F) {
    const a = v0[i], b = v0[j], cc = v0[k], ctr = mid(mid(a, b), cc);
    const h = [at(a, b, 1 / 3), at(a, b, 2 / 3), at(b, cc, 1 / 3), at(b, cc, 2 / 3), at(cc, a, 1 / 3), at(cc, a, 2 / 3)];
    acc.tri('dark', n(a), n(h[0]), n(h[5])); acc.tri('dark', n(b), n(h[2]), n(h[1])); acc.tri('dark', n(cc), n(h[4]), n(h[3]));
    const c3: V = [(a[0] + b[0] + cc[0]) / 3, (a[1] + b[1] + cc[1]) / 3, (a[2] + b[2] + cc[2]) / 3];
    for (let q = 0; q < 6; q++) acc.tri(m, n(c3), n(h[q]), n(h[(q + 1) % 6]));
    void ctr;
  }
}

// ---------------------------------------------------------------- Die Bauten
/** Kassen: einzelne Kassenhäuschen (bis 2000) oder ein Kassenpavillon mit Vordach. */
function tickets(acc: Acc, f: Frame, e: Era): number {
  if (e <= 1) {
    const n = e ? 4 : 3, wall: Mat = e ? 'plaster' : 'brick';
    for (let i = 0; i < n; i++) {
      const c = (i - (n - 1) / 2) * 4.4;
      body(acc, f, c - 1.4, c + 1.4, 0, 2.6, 2.7, wall);
      const [fw] = walls(f, c - 1.4, c + 1.4, 0, 2.6)[0];
      win(acc, fw, 1.4, 1.05, 1.5, 1.05, e ? 'steel' : 'trunk', 2, false);
      acc.box('curb', fw, 0.5, 2.3, -0.45, 0, 0.98, 1.05); // Zahlteller
      acc.box('awning', fw, 0.4, 2.4, -0.12, 0, 2.2, 2.55);
      acc.box(e ? 'roof' : 'roofDark', f, c - 1.7, c + 1.7, -0.9, 2.9, 2.7, 2.9);
      acc.box('fascia', f, c - 1.72, c + 1.72, -0.92, -0.82, 2.62, 2.98);
      letters(acc, fw, `KASSE ${i + 1}`, 1.4, 2.68, 0.24, 0.93, 'dark', 2.8);
      const [sw] = walls(f, c - 1.4, c + 1.4, 0, 2.6)[1];
      door(acc, sw, 1.3, 0.9, 2.05, e ? 'steel' : 'trunk', false);
      if (i < n - 1) for (const s of [-1, 1]) barrier(acc, wallFrame(f, c + 2.2 + s * 0.6, -0.3, c + 2.2 + s * 0.6, -6)[0], 0, 5.7, 0);
    }
    return 5;
  }
  // Pavillon: dunkle Box mit Schaltern, großes Vordach, Bildschirm mit Preisen
  const hw = 9, d = 4.5, h = 3.4, wall: Mat = e === 3 ? 'bench' : 'dark';
  body(acc, f, -hw, hw, 0, d, h, wall);
  const [fw] = walls(f, -hw, hw, 0, d)[0];
  for (let i = 0; i < 6; i++) { win(acc, fw, 1.6 + i * 2.95, 1.0, 1.9, 1.2, 'steel', 0, false); acc.box('steel', fw, 0.6 + i * 2.95, 2.6 + i * 2.95, -0.4, 0, 0.95, 1.0); }
  canopy(acc, fw, -1.5, 2 * hw + 1.5, 3.6, 3.2, 'roof', true, e === 3 ? 'adClub' : 'fascia');
  signBand(acc, fw, 2, 2 * hw - 2, 3.9, 4.6, 0.3, false, 'TICKETS');
  acc.box('boardCase', fw, 2 * hw - 4.5, 2 * hw - 0.8, -0.15, 0, 2.3, 3.3); acc.box('screen', fw, 2 * hw - 4.4, 2 * hw - 0.9, -0.17, -0.15, 2.4, 3.2);
  flatRoof(acc, f, -hw, hw, 0, d, h, 'fascia', 2, 3);
  for (let i = 0; i < 6; i++) { const u = -hw + 1.6 + i * 2.95; barrier(acc, wallFrame(f, u + 0.7, -0.4, u + 0.7, -6)[0], 0, 5.5, 0); }
  return 6;
}

/** Rückseite eines Vereinsbaus: Fenster je Geschoss, Lieferzone mit Vordach, Fallrohre und Schriftzug mit Wappen oben –
 *  die Standardansicht blickt von außen auf die Bauten, also oft auf diese Seite (17.12.2026). `doorAt` 0 = ohne Tür. */
function rear(acc: Acc, w: Frame, l: number, h: number, floors: number, fh: number, e: Era, frame: Mat, label: string, doorAt = 0.25) {
  for (let s = 0; s < floors; s++) winRow(acc, w, doorAt ? l * doorAt + 2.2 : 1.2, l - 1.2, 1.1 + s * fh, e >= 2 ? 1.6 : 1.2, e >= 2 ? 1.6 : 1.4, e >= 2 ? 3 : 2.6, frame);
  if (doorAt) {
    const u = l * doorAt;
    door(acc, w, u, 1.8, 2.5, e <= 1 ? 'steel' : 'dark', false);
    canopy(acc, w, u - 1.6, u + 1.6, 2.9, 1.4, e <= 1 ? 'roof' : 'dark');
    acc.box('lamp', w, u - 0.3, u + 0.3, -0.25, -0.05, 3.05, 3.15);
  }
  for (const x of [0.35, l - 0.35]) downpipe(acc, w, x, h);
  const zt = h - 0.15, lh = Math.min(0.75, Math.max(0.4, (h - floors * fh) + 0.35));
  const cr = Math.min(0.9, lh * 1.1), cu = l / 2 - Math.min(l * 0.3, 5) - cr - 0.4;
  if (e >= 2) acc.box('cladClub', w, cu - cr - 0.3, l - cu + cr + 0.3, -0.12, 0, zt - lh - 0.25, zt + 0.15);
  crest(acc, w, cu, zt - lh / 2 - 0.05, cr, 0.18);
  letters(acc, w, label, l / 2 + cr / 2, zt - lh - 0.05, lh, 0.16, e >= 2 ? 'adWhite' : 'awning', Math.min(l * 0.6, 10));
}

/** Fanshop (Stufe 1–5): Laden mit Schaufenstern, Markise und Schriftband, später Glasbau mit Portal. */
function fanshop(acc: Acc, f: Frame, lv: number, e: Era, label = 'FANSHOP'): number {
  const hw = 5 + lv * 1.6, d = 9 + lv, floors = lv >= 4 ? 2 : 1, h = floors * 3.8 + 0.5;
  const wall: Mat = e === 0 ? 'plaster' : e === 1 ? 'facade' : e === 2 ? 'dark' : 'bench';
  body(acc, f, -hw, hw, 0, d, h, wall, e === 0 ? 'brick' : 'concrete');
  const ws = walls(f, -hw, hw, 0, d), [fw, fl] = ws[0];
  const frame: Mat = e === 0 ? 'trunk' : e === 1 ? 'steel' : 'dark';
  if (e <= 1) {
    // zwei Schaufenster links und rechts der Tür
    const sw = (fl - 3.2) / 2 - 1.2;
    win(acc, fw, 0.9 + sw / 2, 0.7, sw, 2.3, frame, Math.max(1, Math.round(sw / 2.2) - 1));
    win(acc, fw, fl - 0.9 - sw / 2, 0.7, sw, 2.3, frame, Math.max(1, Math.round(sw / 2.2) - 1));
    door(acc, fw, fl / 2, 1.8, 2.5, frame);
    if (e === 0) awning(acc, fw, 0.5, fl - 0.5, 3.35, 1.5, 0.6);
    else canopy(acc, fw, 0.3, fl - 0.3, 3.05, 1.6, 'roof');
    signBand(acc, fw, 0.6, fl - 0.6, 3.45, 4.15, 0.2, true, label);
  } else {
    // Glasfront über die ganze Breite, Portal in Vereinsfarbe um den Eingang
    curtain(acc, fw, 0.6, fl - 0.6, 0.45, floors * 3.8 - 0.2, 1.8, floors > 1 ? [3.9] : [], 'dark');
    door(acc, fw, fl / 2, 2.4, 2.7, 'dark');
    const pw = Math.min(5, fl * 0.3);
    acc.box('cladClub', fw, fl / 2 - pw / 2 - 0.5, fl / 2 + pw / 2 + 0.5, -0.9, 0, 3.2, h + 0.6);
    for (const x of [fl / 2 - pw / 2 - 0.5, fl / 2 + pw / 2]) acc.box('cladClub', fw, x, x + 0.5, -0.9, 0, 0, 3.2);
    crest(acc, fw, fl / 2, (3.2 + h + 0.6) / 2, Math.min(1.6, (h - 2.6) * 0.42), 0.92);
    acc.box('lamp', fw, 0.8, fl - 0.8, -0.2, -0.05, 0.45, 0.5);
    // Schriftzug links vom Portal über der Glasfront (oberstes Geschoss)
    const a = 0.8, b = fl / 2 - pw / 2 - 1, zt = floors * 3.8 - 0.1;
    letters(acc, fw, label, (a + b) / 2, zt + 0.12, Math.min(0.5, h - zt - 0.3), 0.04, 'adWhite', b - a);
  }
  // Seiten: Fenster oben, Fallrohre
  for (const i of [1, 3]) { const [sw, sl] = ws[i]; if (floors > 1) winRow(acc, sw, 1.2, sl - 1.2, 4.6, 1.3, 1.5, 2.6, frame); downpipe(acc, sw, 0.4, h); }
  rear(acc, ws[2][0], ws[2][1], h, floors, 3.8, e, frame, label);
  if (floors > 1 && e <= 1) winRow(acc, fw, 0.8, fl - 0.8, 4.9, 1.4, 1.5, 2.8, frame, e ? 0 : 1);
  flatRoof(acc, f, -hw, hw, 0, d, h, e >= 2 ? 'dark' : 'fascia', 1 + Math.floor(lv / 2), lv);
  // davor: Bänke, Mülleimer, Fahrräder, Fahnen
  bench(acc, f, -hw - 2.5, -3); bench(acc, f, hw + 2.5, -3); bin(acc, f, -hw - 0.8, -2.6); bin(acc, f, hw + 0.8, -2.6);
  if (lv >= 2) bikeRack(acc, f, hw + 1.2, 3, 5);
  if (e >= 2) for (const s of [-1, 1]) flag(acc, f, s * (hw + 1.6), -4.5, 7 + lv * 0.4);
  return h + 3;
}

/** Megastore (1 = kleiner Laden, 2 = Megastore am Stadion, 3 = Erlebnis-Megastore). */
function megastore(acc: Acc, f: Frame, lv: number, e: Era): number {
  if (lv <= 1) return fanshop(acc, f, 3, e, 'MEGASTORE');
  const big = lv >= 3, hw = big ? 21 : 15, d = big ? 24 : 18, h = big ? 11.5 : 8.6;
  const main: Mat = e <= 1 ? 'clad' : 'dark';
  body(acc, f, -hw, hw, 0, d, h, main);
  const ws = walls(f, -hw, hw, 0, d), [fw, fl] = ws[0];
  // Erdgeschoss ganz verglast, darüber geschlossenes Band mit Fensterschlitzen
  curtain(acc, fw, 0.5, fl - 0.5, 0.45, 4.6, 2.4, [], e <= 1 ? 'steel' : 'dark');
  if (big) curtain(acc, fw, 0.5, fl * 0.38, 4.6, h - 0.4, 2.4, [8], 'dark'); // Glasecke über zwei Geschosse
  // Portal in Vereinsfarbe, höher als der Bau, mit großem Wappen
  const pc = fl * (big ? 0.66 : 0.5), pw = big ? 12 : 9, ph = h + (big ? 2.2 : 1.4);
  acc.box('cladClub', fw, pc - pw / 2, pc + pw / 2, -1.4, 0.2, 4.8, ph);
  for (const x of [pc - pw / 2, pc + pw / 2 - 0.8]) acc.box('cladClub', fw, x, x + 0.8, -1.4, 0.2, 0, 4.8);
  const cz = (4.8 + ph) / 2 + 0.2, cr = Math.min(2.6, (ph - 4.8) * 0.4);
  crest(acc, fw, pc, cz, cr, 1.42);
  letters(acc, fw, 'MEGASTORE', pc, 5.15, Math.max(0.45, Math.min(0.9, cz - cr * 1.15 - 5.35)), 1.42, 'adWhite', pw - 2.2);
  curtain(acc, fw, pc - pw / 2 + 0.8, pc + pw / 2 - 0.8, 0.45, 4.6, 1.6, [], 'dark');
  door(acc, fw, pc - 1.6, 2.2, 2.8, 'dark'); door(acc, fw, pc + 1.6, 2.2, 2.8, 'dark');
  canopy(acc, fw, 0.5, pc - pw / 2 - 0.2, 4.4, 2.6, e <= 1 ? 'roof' : 'dark', false, 'fascia');
  canopy(acc, fw, pc + pw / 2 + 0.2, fl - 0.5, 4.4, 2.6, e <= 1 ? 'roof' : 'dark', false, 'fascia');
  if (big) {
    // Leinwand zwischen rotem Portal und Gebäudeecke, mit Abstand zu beiden (Pascal 14.12.2026: verschwand im Portal)
    const l0 = pc + pw / 2 + 0.6, l1 = fl - 0.6, sc = (l0 + l1) / 2, sw = (l1 - l0) / 2, z0 = 5.4, z1 = h - 0.4;
    acc.box('fascia', fw, sc - sw, sc + sw, -1.2, -0.2, z0 - 0.4, z1 + 0.4);
    for (const x of [sc - sw * 0.6, sc + sw * 0.6]) acc.box('steel', fw, x - 0.12, x + 0.12, -0.2, 0, z0, z1);
    acc.box('boardCase', fw, sc - sw + 0.3, sc + sw - 0.3, -1.25, -1.2, z0 - 0.1, z1 + 0.1);
    broadcast(acc, fw, sc - sw + 0.4, sc + sw - 0.4, z0, z1, 1.25);
    acc.box('lamp', fw, sc - sw, sc + sw, -1.25, -0.2, z0 - 0.46, z0 - 0.4);
  }
  else for (let x = 2; x < pc - pw / 2 - 2; x += 3) acc.box('glass', fw, x, x + 1.6, -0.03, 0, 6, 7.4);
  // Seiten und Rückseite: Lieferzone, Fallrohre, schmale Fenster
  for (const i of [1, 2, 3]) { const [sw, sl] = ws[i]; for (let x = 2; x < sl - 1; x += 7) downpipe(acc, sw, x, h); if (i !== 2) winRow(acc, sw, 2, sl - 2, 5.6, 0.8, 2.2, 3.5, 'dark'); }
  const [bw, bl] = ws[2];
  rear(acc, bw, bl, h, 0, 4.6, e, 'dark', 'MEGASTORE', 0); // nur Schriftzug: unten liegt die Lieferzone
  for (let i = 0; i < 2; i++) { const x = bl * 0.25 + i * 5; acc.box('clad', bw, x, x + 3.6, -0.06, 0, 0.45, 4.2); acc.box('concrete', bw, x - 0.4, x + 4, -2.5, 0, 0, 1.2); }
  flatRoof(acc, f, -hw, hw, 0, d, h, e <= 1 ? 'fascia' : 'dark', big ? 6 : 4, 31 + lv);
  // Vorplatz: Fahnenreihe, Pflanzkübel mit Bäumen, Bänke, Fahrräder
  for (let i = 0; i < (big ? 5 : 3); i++) flag(acc, f, -hw + 3 + i * 3, -6.5, 10);
  for (const u of [-hw + 2, hw - 2]) planter(acc, f, u, -4.5, 1.1, e);
  bench(acc, f, -hw + 6, -9); bench(acc, f, hw - 6, -9); bin(acc, f, 0, -9);
  bikeRack(acc, f, hw - 12, -3.5, 7);
  return ph + 3;
}

/** Parkplatz (1 = Schotter, 2 = Asphalt mit Inseln, 3 = Parkhaus, 4 = Parkhaus mit Leitsystem). */
function parking(acc: Acc, f: Frame, lv: number, e: Era, k: number): number {
  if (lv <= 2) {
    const hw = 30, d = lv === 1 ? 26 : 34, gravel = lv === 1;
    acc.box(gravel ? 'sand' : 'asphalt', f, -hw, hw, 0, d, 0, 0.1);
    if (!gravel) { acc.box('curb', f, -hw - 0.3, hw + 0.3, -0.3, 0.05, 0, 0.18); acc.box('curb', f, -hw - 0.3, hw + 0.3, d - 0.05, d + 0.3, 0, 0.18); }
    const rows = gravel ? [3.2, 14] : [3.2, 14.2, 19.8, 30.8];
    for (let r = 0; r < rows.length; r++) {
      const v = rows[r];
      for (let i = 0, u = -hw + 1.6; u < hw - 1.4; i++, u += 2.6) {
        const island = !gravel && i % 7 === 3;
        if (island) { acc.box('curb', f, u - 1.2, u + 1.2, v - 0.2, v + 4.4, 0, 0.2); acc.box('lawn', f, u - 1.05, u + 1.05, v - 0.05, v + 4.25, 0.2, 0.23); if (r % 2 === 0) { const [x, y] = W(f, u, v + 2.1); tree(acc, x, y, 0.6); } continue; }
        if (!gravel) acc.box('mark', f, u - 1.33, u - 1.25, v - 0.1, v + 4.3, 0.1, 0.12);
        if (hash(i * 7.3 + r * 13.1 + k) > (gravel ? 0.45 : 0.3)) car(acc, f, u + (gravel ? (hash(i + r) - 0.5) * 0.5 : 0), v + 2.1, i * 3.1 + r, e);
      }
    }
    if (gravel) { for (let u = -hw; u <= hw; u += 2.5) for (const v of [0, d]) acc.box('trunk', f, u - 0.08, u + 0.08, v - 0.08, v + 0.08, 0, 0.6); }
    else for (let u = -hw + 5; u < hw; u += 15) lampPost(acc, f, u, 9.2, e), lampPost(acc, f, u, 25.4, e);
    // Einfahrt mit Schranke und Häuschen
    acc.box(gravel ? 'trunk' : 'plaster', f, -3.2, -1.2, -3, -0.6, 0, 2.5); acc.box('roofDark', f, -3.4, -1, -3.2, -0.4, 2.5, 2.7);
    win(acc, wallFrame(f, -3.2, -3, -1.2, -3)[0], 1, 1.1, 1.4, 0.9, 'steel', 0, false);
    acc.box('adRed', f, -0.8, 3.5, -1.5, -1.38, 0.95, 1.05); acc.box('steel', f, -1, -0.7, -1.6, -1.3, 0, 1.05);
    return 4;
  }
  // Parkhaus: Decks auf Stützen, Brüstungsbänder, Rampe, Treppenturm, Schild
  const hw = 24, d = 32, decks = lv >= 4 ? 4 : 3, dh = 3, top = decks * dh;
  const band: Mat = e <= 1 ? 'facade' : 'clad';
  acc.box('asphalt', f, -hw, hw, 0, d, 0, 0.1);
  for (let s = 1; s <= decks; s++) {
    const z = s * dh, fh = s === decks ? 1.1 : dh - 0.35;
    acc.box('concrete', f, -hw, hw, 0, d, z - 0.32, z);
    // Brüstung: geschlossenes Band (Fertigteil) oder Streckmetall-Lamellen (ab 2001)
    if (e <= 1) { for (const [a, b, c, dd] of [[-hw, hw, -0.25, 0.05], [-hw, hw, d - 0.05, d + 0.25], [-hw - 0.25, -hw + 0.05, 0, d], [hw - 0.05, hw + 0.25, 0, d]]) acc.box(band, f, a, b, c, dd, z, z + 1.1); }
    else for (let u = -hw; u <= hw; u += 0.6) { acc.box(band, f, u, u + 0.12, -0.35, -0.05, z - 0.3, z + fh); acc.box(band, f, u, u + 0.12, d + 0.05, d + 0.35, z - 0.3, z + fh); }
    if (e >= 2) for (let v = 0; v <= d; v += 0.6) for (const u of [-hw - 0.35, hw + 0.05]) if (u > 0 || v > 8.5) acc.box(band, f, u, u + 0.3, v, v + 0.12, z - 0.3, z + fh);
    // Autos auf dem Deck, Markierungen
    for (const v of [2.5, d - 2.5]) for (let u = -hw + 2.5, i = 0; u < hw - 2; u += 2.6, i++) {
      acc.box('mark', f, u - 1.33, u - 1.25, v - 2.3, v + 2.3, z, z + 0.02);
      if (hash(i * 3.7 + s * 11 + k) > (s < decks ? 0.35 : 0.7)) car(acc, f, u, v, i + s * 50, e, z);
    }
  }
  // Stützen (unten sichtbar)
  for (let u = -hw + 0.4; u <= hw; u += 8) for (const v of [0.4, d / 2, d - 0.4]) acc.box('concrete', f, u - 0.3, u + 0.3, v - 0.3, v + 0.3, 0, top);
  // Rampe an der rechten Seite
  for (let s = 0; s < decks; s++) acc.quad('concrete', P(f, hw - 7, 6, s * dh + 0.1), P(f, hw - 1, 6, s * dh + 0.1), P(f, hw - 1, d - 6, (s + 1) * dh - 0.3), P(f, hw - 7, d - 6, (s + 1) * dh - 0.3));
  // Treppenturm aus Glas mit Aufzug, ragt über das Dach
  const tw = 6, tu = -hw - tw + 0.2;
  body(acc, f, tu, tu + tw, 1, 8, top + 3.2, e <= 1 ? 'concrete' : 'dark');
  const [tf] = walls(f, tu, tu + tw, 1, 8)[0];
  curtain(acc, tf, 0.6, tw - 0.6, 0.6, top + 2.8, 1.4, Array.from({ length: decks }, (_, i) => (i + 1) * dh), e <= 1 ? 'fascia' : 'dark');
  door(acc, tf, tw / 2, 1.2, 2.2, 'dark');
  flatRoof(acc, f, tu, tu + tw, 1, 8, top + 3.2, e <= 1 ? 'fascia' : 'dark');
  pSign(acc, tf, tw / 2, top + 1.3, 2.2);
  // Einfahrt: Schranken, Ticketsäule, Leitsystem (freie Plätze)
  const [ef] = walls(f, -hw, hw, 0, d)[0];
  for (const o of [hw * 2 - 9, hw * 2 - 5]) { acc.box('steel', ef, o, o + 0.5, -1.4, -0.9, 0, 1.2); acc.box('adRed', ef, o + 0.5, o + 3.6, -1.2, -1.1, 1.0, 1.1); }
  acc.box('awning', ef, hw * 2 - 10, hw * 2 - 1, -0.3, 0, dh - 0.3, dh + 0.4);
  if (lv >= 4) { acc.box('boardCase', ef, hw * 2 - 12.6, hw * 2 - 10.4, -1.6, -1.3, 0, 2.8); acc.box('adLed', ef, hw * 2 - 12.5, hw * 2 - 10.5, -1.62, -1.6, 1.6, 2.6); }
  return top + 5;
}

/** Hospitality (1 = VIP-Zelt, 2 = Business-Club, 3 = Premium). */
function hospitality(acc: Acc, f: Frame, lv: number, e: Era): number {
  if (lv <= 1) {
    // Pagodenzelte in einer Reihe: weiße Planen, Fensterstreifen, spitze Dächer
    const n = 3, s = 8;
    for (let i = 0; i < n; i++) {
      const c = (i - (n - 1) / 2) * s;
      acc.box('membrane', f, c - s / 2, c + s / 2, 0, s, 0, 2.8);
      const [fw] = walls(f, c - s / 2, c + s / 2, 0, s)[0];
      for (let x = 0.6; x < s - 0.5; x += 1.9) acc.box('glassClear', fw, x, x + 1.4, -0.03, 0, 0.9, 2.3);
      for (let j = 0; j < 4; j++) {
        const a = j * Math.PI / 2, b = a + Math.PI / 2, r = s / Math.SQRT2;
        const pa = P(f, c + Math.cos(a + Math.PI / 4) * r, s / 2 + Math.sin(a + Math.PI / 4) * r, 2.8), pb = P(f, c + Math.cos(b + Math.PI / 4) * r, s / 2 + Math.sin(b + Math.PI / 4) * r, 2.8);
        acc.tri('membrane', pa, pb, P(f, c, s / 2, 6));
      }
      for (const [u, v] of [[c - s / 2, 0], [c + s / 2, 0]]) acc.box('steel', f, u - 0.06, u + 0.06, v - 0.06, v + 0.06, 0, 2.9);
    }
    acc.box('awning', f, -3, 3, -3.5, 0, 0, 0.04); // Teppich zum Eingang
    const cw = walls(f, -n * s / 2, n * s / 2, 0, s)[0][0];
    canopy(acc, cw, n * s / 2 - 2, n * s / 2 + 2, 2.6, 3.2, 'membrane', true, 'fascia');
    letters(acc, cw, 'VIP', n * s / 2, 2.56, 0.3, 3.27, 'awning', 3.4);
    for (const u of [-n * s / 2 + 1, n * s / 2 - 1]) flag(acc, f, u, -3, 7);
    for (const u of [-n * s / 2 - 2, n * s / 2 + 2]) planter(acc, f, u, -2, 0.8, e);
    return 8;
  }
  const big = lv >= 3, hw = big ? 17 : 13, d = big ? 16 : 13, floors = big ? 3 : 2, fh = 3.9, h = floors * fh + 0.5;
  body(acc, f, -hw, hw, 0, d, h, e <= 1 ? 'facade' : 'dark');
  const ws = walls(f, -hw, hw, 0, d), [fw, fl] = ws[0];
  for (let s = 0; s < floors; s++) {
    const z = 0.45 + s * fh;
    if (e <= 1) { winRow(acc, fw, 0.8, fl - 0.8, z + 0.9, 2.2, 1.9, 2.8, 'steel'); acc.box('fascia', fw, 0, fl, -0.3, 0, z + fh - 0.45, z + fh); }
    else curtain(acc, fw, 0.4, fl - 0.4, z, z + fh - 0.3, 1.5, [], 'dark');
    if (s > 0) { // Balkon über die Front mit Glasbrüstung; ab 2001 über dem Eingang im ersten Obergeschoss offen (Portal)
      const parts: [number, number][] = e >= 2 && s === 1 ? [[0.3, fl / 2 - 4.7], [fl / 2 + 4.7, fl - 0.3]] : [[0.3, fl - 0.3]];
      for (const [a, b] of parts) {
        acc.box('concrete', fw, a, b, -2, 0, z - 0.25, z);
        acc.box('glassClear', fw, a, b, -2, -1.92, z, z + 1.05); acc.box('steel', fw, a, b, -2.02, -1.9, z + 1.05, z + 1.12);
        if (b < fl - 0.4) acc.box('glassClear', fw, b - 0.08, b, -2, 0, z, z + 1.05);
        if (a > 0.4) acc.box('glassClear', fw, a, a + 0.08, -2, 0, z, z + 1.05);
      }
    }
  }
  for (const i of [1, 3]) { const [sw, sl] = ws[i]; for (let s = 0; s < floors; s++) winRow(acc, sw, 1, sl - 1, 1.2 + s * fh, 1.6, 2, 3, e <= 1 ? 'steel' : 'dark'); }
  rear(acc, ws[2][0], ws[2][1], h, floors, fh, e, e <= 1 ? 'steel' : 'dark', 'BUSINESS CLUB', 0.2);
  // Eingang: Vordach auf Stützen, Teppich, Wappen über dem Eingang
  canopy(acc, fw, fl / 2 - 4, fl / 2 + 4, 3.6, 5, e <= 1 ? 'roof' : 'dark', true, e === 3 ? 'adClub' : 'fascia');
  door(acc, fw, fl / 2, 2.6, 2.8, 'dark');
  acc.box('awning', fw, fl / 2 - 1.5, fl / 2 + 1.5, -5, 0, 0, 0.04);
  // Absperrpfosten mit Kordel entlang des Teppichs
  for (const s of [-1, 1]) {
    for (let v = -1.2; v >= -4.8; v -= 1.2) { acc.box('steel', fw, fl / 2 + s * 1.9 - 0.04, fl / 2 + s * 1.9 + 0.04, v - 0.04, v + 0.04, 0, 0.95); acc.box('steel', fw, fl / 2 + s * 1.9 - 0.12, fl / 2 + s * 1.9 + 0.12, v - 0.12, v + 0.12, 0, 0.04); }
    acc.box('awning', fw, fl / 2 + s * 1.9 - 0.025, fl / 2 + s * 1.9 + 0.025, -4.8, -1.2, 0.82, 0.86);
  }
  if (e >= 2) {
    // zweigeschossiges Portal in Vereinsfarbe um den Eingang, senkrechte Lisenen über die Front
    for (const s of [-1, 1]) acc.box('cladClub', fw, fl / 2 + s * 4.3 - 0.35, fl / 2 + s * 4.3 + 0.35, -0.8, 0, 0.45, 2 * fh + 0.45);
    acc.box('cladClub', fw, fl / 2 - 4.65, fl / 2 + 4.65, -0.8, 0, 2 * fh - 0.25, 2 * fh + 0.45);
    for (let x = 3; x < fl - 2; x += 6) if (Math.abs(x - fl / 2) > 5.5) acc.box(e === 3 ? 'bench' : 'clad', fw, x - 0.2, x + 0.2, -0.35, 0, 0.45, h - 0.1);
  }
  signBand(acc, fw, fl / 2 - 6, fl / 2 + 6, h - 0.1, h + 1.1, 0.3, true, 'BUSINESS CLUB');
  // Dachterrasse (Premium) mit Glasbrüstung und Schirmen
  if (big) {
    acc.box('deck', f, -hw, hw, 0, d, h, h + 0.1);
    for (const [a, b, c, dd] of [[-hw, hw, 0, 0.1], [-hw, hw, d - 0.1, d], [-hw, -hw + 0.1, 0, d], [hw - 0.1, hw, 0, d]]) acc.box('glassClear', f, a, b, c, dd, h + 0.1, h + 1.2);
    for (let i = 0; i < 4; i++) parasol(acc, f, -hw + 5 + i * 8, d / 2, i % 2 ? 'adWhite' : 'awning', h + 0.1);
    acc.box('glassClear', f, hw - 9, hw - 1, d - 7, d - 1, h + 0.1, h + 3); acc.box('dark', f, hw - 9.3, hw - 0.7, d - 7.3, d - 0.7, h + 3, h + 3.3);
  } else flatRoof(acc, f, -hw, hw, 0, d, h, e <= 1 ? 'fascia' : 'dark', 3, 17);
  // Vorfahrt mit dunklen Wagen, Fahnen
  for (const s of [-1, 1]) { flag(acc, f, s * (hw - 2), -6, 10); planter(acc, f, s * (hw + 2), -2, 1, e); }
  return h + (big ? 5 : 3);
}

/** Vereinsheim (1 = Vereinsheim, 2 = Clubhaus mit Gaststätte, 3 = Clubrestaurant & Eventräume). */
function vereinsheim(acc: Acc, f: Frame, lv: number, e: Era): number {
  const hw = lv === 1 ? 7.5 : lv === 2 ? 10.5 : 13, d = lv === 1 ? 9 : lv === 2 ? 11 : 13;
  const modern = e >= 2 && lv >= 2, floors = lv >= 3 ? 2 : 1, fh = 3.1, h = floors * fh + 0.5;
  const wall: Mat = e === 0 ? 'plaster' : e === 1 ? 'brick' : modern ? 'bench' : 'plaster';
  const frame: Mat = e === 0 ? 'trunk' : e === 1 ? 'fascia' : 'dark';
  body(acc, f, -hw, hw, 0, d, h, wall, e === 0 ? 'brick' : 'concrete');
  const ws = walls(f, -hw, hw, 0, d), [fw, fl] = ws[0];
  // Front: Fensterreihe mit Eingang; Gaststätte mit großen Fenstern zur Terrasse
  const du = fl * 0.3;
  door(acc, fw, du, 1.2, 2.3, frame, e >= 1);
  if (modern) curtain(acc, fw, du + 1.5, fl - 0.6, 0.45, 3.2, 1.5, [], 'dark');
  else winRow(acc, fw, du + 1.4, fl - 0.6, 1.0, e === 0 ? 1.5 : 1.9, 1.5, 2.5, frame, e === 0 ? 1 : 0);
  winRow(acc, fw, 0.6, du - 1, 1.2, 1.1, 1.2, 2.3, frame, e === 0 ? 1 : 0);
  if (floors > 1) winRow(acc, fw, 0.6, fl - 0.6, fh + 1.1, 1.3, 1.4, 2.4, frame);
  for (const i of [1, 2, 3]) { const [sw, sl] = ws[i]; winRow(acc, sw, 1, sl - 1, 1.1, 1.1, 1.3, 2.8, frame, e === 0 ? 1 : 0); downpipe(acc, sw, 0.3, h); }
  // Vordach über dem Eingang und Schild mit Wappen
  canopy(acc, fw, du - 1.4, du + 1.4, modern ? 2.6 : 2.4, 1.4, modern ? 'dark' : 'roof');
  if (modern) signBand(acc, fw, du + 1.6, Math.min(fl - 0.8, du + 9), 3.35, 3.95, 0.15, true, 'CLUBHAUS');
  else { acc.box('awning', fw, du - 2, du + 2, -0.12, 0, 2.66, 3.14); crest(acc, fw, du - 1.6, 2.9, 0.22, 0.14); letters(acc, fw, 'CLUBHAUS', du + 0.25, 2.76, 0.28, 0.12, 'adWhite', 3.1); }
  // Dach: Satteldach (Ziegel, ab 1986 dunkel) – moderner Bau mit Flachdach und Dachterrasse
  if (modern) flatRoof(acc, f, -hw, hw, 0, d, h, 'dark', 2, 9);
  else { gable(acc, e === 0 ? 'tile' : 'roofDark', wall, f, -hw, hw, 0, d, h, lv === 1 ? 2.8 : 3.4, 0.6); acc.box(e === 0 ? 'brick' : 'dark', f, hw * 0.4, hw * 0.4 + 0.8, d * 0.6, d * 0.6 + 0.8, h, h + 3.6); }
  // Terrasse mit Tischen und Schirmen, Hecke, Fahne, Fahrräder
  const tu0 = du + 1, tu1 = fl - 0.5, t0 = -hw + tu0, t1 = -hw + tu1;
  acc.box(modern ? 'deck' : 'paved', f, t0, t1, -6.5, 0, 0, 0.12);
  acc.box('hedge', f, t0, t1, -7, -6.4, 0, 0.9);
  for (let x = t0 + 2; x < t1 - 1.5; x += 4) { beerSet(acc, f, x, -3.4); if (lv >= 2) parasol(acc, f, x, -3.4, (x | 0) % 2 ? 'awning' : 'adWhite'); }
  flag(acc, f, -hw - 2.5, -2, 8); bikeRack(acc, f, -hw + 0.5, -2.5, 4);
  if (lv >= 2) bench(acc, f, -hw - 2.5, 3, false);
  return h + 4;
}

/** Vereinsmuseum (1 = Museum, 2 = Erlebnismuseum): Natursteinkubus mit Schlitzfenstern, später mit auskragender Box. */
function museum(acc: Acc, f: Frame, lv: number, e: Era): number {
  const big = lv >= 2, hw = big ? 16 : 11, d = big ? 20 : 15, h = big ? 12 : 9;
  body(acc, f, -hw, hw, 0, d, h, 'facade');
  const ws = walls(f, -hw, hw, 0, d), [fw, fl] = ws[0];
  // tiefer Eingang aus Glas, Schlitzfenster, großes Wappen, Banner in Vereinsfarbe
  acc.box('dark', fw, fl * 0.12, fl * 0.42, -0.02, 0, 0.45, 5.2);
  curtain(acc, fw, fl * 0.12 + 0.2, fl * 0.42 - 0.2, 0.45, 5, 1.6, [3], 'dark');
  door(acc, fw, fl * 0.27, 2.4, 2.7, 'dark');
  canopy(acc, fw, fl * 0.1, fl * 0.44, 5.3, 2.4, 'dark');
  letters(acc, fw, 'MUSEUM', fl * 0.27, 5.9, 0.9, 0.02, 'dark', fl * 0.3);
  // Schlitzfenster, darüber das Wappen (nicht über dem Schriftzug am Eingang)
  for (let x = fl * 0.5; x < fl - 1; x += 1.6) acc.box('glass', fw, x, x + 0.35, -0.03, 0, 1.2, big ? h - 4.6 : h - 3.6);
  crest(acc, fw, fl * 0.75, big ? h - 2.3 : h - 1.75, big ? 1.7 : 1.25, 0.15);
  for (const i of [1, 3]) { const [sw, sl] = ws[i]; acc.box('awning', sw, sl * 0.3, sl * 0.3 + 2.6, -0.1, 0, 1.5, h - 0.8); acc.box('adWhite', sw, sl * 0.3 + 0.4, sl * 0.3 + 2.2, -0.12, -0.1, h - 3.4, h - 2.4); }
  flatRoof(acc, f, -hw, hw, 0, d, h, 'facade', 2, 5);
  if (big) { // auskragende Box in Vereinsfarbe über dem Eingang mit LED-Band
    acc.box('cladClub', f, -hw - 4, -hw + 12, -6, 7, h - 4, h + 0.5);
    acc.box('glass', f, -hw - 3.6, -hw + 11.6, -6.05, -6, h - 3.2, h - 1);
    acc.box('adLed', f, -hw - 4, -hw + 12, -6.08, -6, h - 0.6, h - 0.2);
    acc.box('concrete', f, -hw - 3.6, -hw - 3, -5.6, -5, 0, h - 4);
  }
  // Skulptur: großer Ball auf einem Sockel, Bänke
  acc.box('concrete', f, hw * 0.45 - 1.3, hw * 0.45 + 1.3, -7.3, -4.7, 0, 1.2);
  ball(acc, 'goal', P(f, hw * 0.45, -6, 2.6), 1.4);
  bench(acc, f, -hw * 0.1, -7); bench(acc, f, hw - 2, -7); planter(acc, f, -hw - 2.5, -3, 1, e);
  return h + 3;
}

/** Fan-Zone (1 = Großbildleinwand, 2 = Bühne & Public Viewing). */
function fanZone(acc: Acc, f: Frame, lv: number, e: Era): number {
  const hw = lv >= 2 ? 26 : 18, d = 24;
  acc.box('paved', f, -hw, hw, 0, d, 0, 0.08);
  // Leinwand auf zwei Gittertürmen am hinteren Rand, Bild zum Stadion
  const sw = lv >= 2 ? 12 : 9, sh = sw * 0.56, z0 = 3.2;
  const truss = (u: number, v: number, top: number) => {
    for (const [a, b] of [[-0.35, -0.35], [0.35, -0.35], [-0.35, 0.35], [0.35, 0.35]]) acc.box('steel', f, u + a - 0.05, u + a + 0.05, v + b - 0.05, v + b + 0.05, 0, top);
    for (let z = 0.6; z < top; z += 0.9) acc.beam('steel', P(f, u - 0.35, v - 0.35, z), P(f, u + 0.35, v - 0.35, z + 0.85), 0.04);
  };
  const sc = lv >= 2 ? hw - sw / 2 - 3 : 0;
  for (const s of [-1, 1]) truss(sc + s * (sw / 2 + 0.5), d - 3, z0 + sh + 0.6);
  acc.box('boardCase', f, sc - sw / 2 - 0.3, sc + sw / 2 + 0.3, d - 3.3, d - 2.6, z0 - 0.3, z0 + sh + 0.3);
  broadcast(acc, wallFrame(f, sc - sw / 2, d - 3.3, sc + sw / 2, d - 3.3)[0], 0, sw, z0, z0 + sh, 0.02);
  if (lv >= 2) { // Bühne mit Traversendach und Boxentürmen
    const bc = -hw + 11;
    acc.box('dark', f, bc - 8, bc + 8, d - 11, d - 1, 0, 1.4);
    for (const [u, v] of [[bc - 7.6, d - 10.6], [bc + 7.6, d - 10.6], [bc - 7.6, d - 1.4], [bc + 7.6, d - 1.4]]) truss(u, v, 8);
    acc.box('steel', f, bc - 8, bc + 8, d - 11, d - 1, 8, 8.5);
    gable(acc, 'membrane', 'membrane', f, bc - 8.4, bc + 8.4, d - 11.4, d - 0.6, 8.5, 1.6, 0.2);
    for (const s of [-1, 1]) acc.box('dark', f, bc + s * 9.6 - 0.8, bc + s * 9.6 + 0.8, d - 10.5, d - 9.3, 0, 4.2);
    for (let x = bc - 7; x <= bc + 7; x += 2) acc.box('lamp', f, x - 0.2, x + 0.2, d - 10.8, d - 10.5, 7.5, 7.9);
  }
  // Biertische, Buden an der Seite, Absperrung zum Vorplatz mit Einlass
  for (let r = 0; r < 2; r++) for (let x = -hw + 4; x < hw - 4; x += 4.2) if (Math.abs(x) > 2.5) beerSet(acc, f, x, 6 + r * 3.4);
  for (let i = 0; i < 3; i++) {
    const v = 4 + i * 5.5, u = hw - 2.2;
    acc.box('plaster', f, u - 1.8, u + 1.8, v - 2, v + 2, 0, 2.6);
    acc.box('awning', f, u - 2.1, u + 2.1, v - 2.3, v + 2.3, 2.6, 2.75);
    acc.box('glass', wallFrame(f, u - 1.8, v - 2, u - 1.8, v + 2)[0], 0.4, 3.6, -0.03, 0, 1, 2);
  }
  barrier(acc, f, -hw, -2.5, -0.5); barrier(acc, f, 2.5, hw, -0.5);
  for (const s of [-1, 1]) { acc.box('awning', f, s * 2.5 - 0.15, s * 2.5 + 0.15, -0.7, -0.3, 0, 4); }
  acc.box('awning', f, -2.7, 2.7, -0.7, -0.3, 3.6, 4.4);
  letters(acc, f, 'FAN ZONE', 0, 3.78, 0.44, 0.7, 'adWhite', 5); letters(acc, walls(f, -2.7, 2.7, -0.7, -0.3)[2][0], 'FAN ZONE', 2.7, 3.78, 0.44, 0.02, 'adWhite', 5);
  for (let x = -hw + 6; x < hw; x += 12) bin(acc, f, x, 1.5);
  void e;
  return sh + z0 + 3;
}

/** Grundfläche eines Platzes: halbe Breite entlang der Front und Tiefe (m), Möbel davor eingerechnet – damit Beete und Bäume Abstand halten. */
export function footprint(key: string, lv: number): [number, number] {
  const n = Math.max(1, lv);
  switch (key) {
    case 'tickets': return [11, 5];
    case 'merchandising': return [8 + n * 1.6, 9 + n];
    case 'megastore': return n <= 1 ? [12.8, 12] : n >= 3 ? [24, 24] : [18, 18];
    case 'parking': return n <= 2 ? [31, 34] : [31, 32];
    case 'hospitality': return n <= 1 ? [15, 8] : n >= 3 ? [20, 16] : [16, 13];
    case 'vereinsheim': return n === 1 ? [10.5, 9] : n === 2 ? [13.5, 11] : [16, 13];
    case 'museum': return n >= 2 ? [21, 20] : [13, 15];
    case 'fanZone': return [n >= 2 ? 26 : 18, 24];
    default: return [8, 10];
  }
}
/** Baut den Vereinsbau `key` in Stufe `lv` (≥ 1) im Rahmen `f`; gibt die Höhe zurück oder `null`, wenn hier nichts Eigenes steht. */
export function clubBuilding(acc: Acc, key: string, lv: number, f: Frame, year?: number): number | null {
  const e = eraOf(year);
  switch (key) {
    case 'tickets': return tickets(acc, f, e);
    case 'merchandising': return fanshop(acc, f, lv, e);
    case 'megastore': return megastore(acc, f, lv, e);
    case 'parking': return parking(acc, f, lv, e, Math.round(f.x * 3 + f.y));
    case 'hospitality': return hospitality(acc, f, lv, e);
    case 'vereinsheim': return vereinsheim(acc, f, lv, e);
    case 'museum': return museum(acc, f, lv, e);
    case 'fanZone': return fanZone(acc, f, lv, e);
    default: return null;
  }
}
