// =============================================================================
// STADION IN 3D – AUSSTATTUNG. Werbebanden rund ums Feld (Holz, Kunststoff,
// Prismenwender, LED), Anzeigetafeln an ihren Orten (Handtafel, elektronische
// Tafel, Videowand, LED-Wand), Videowürfel über dem Mittelkreis, Flutlicht
// (Masten in den Ecken oder Lichtband an der Dachkante), Trainerbänke und
// Eckfahnen. Was es gibt und was es bewirkt: engine/stadiumExtras.ts,
// Flutlicht-Stufe: engine/grounds.ts (Modul `floodlight`).
// Motive der Banden sind Farbfelder – keine Schrift, keine echten Marken.
// =============================================================================
import type { BlockId, StadiumBlock } from '../types';
import { BLOCK_SIDE } from '../engine/stadiumBlocks';
import { available } from './props';
import { Acc, Screen, V } from './acc';
import { Dim, Frame, PITCH_X, PITCH_Y, Profile, frameOf, pointAt } from './layout';
import type { Mat } from './palette';

export interface EquipmentInput {
  /** 'ledcube' = LED-Videowände und Würfel zusammen, 'modcube' = moderner breiter Würfel mit Laufband (Wunsch Pascal 14.12.2026). */
  board?: 'none' | 'hand' | 'elektro' | 'video' | 'led' | 'cube' | 'ledcube' | 'modcube';
  spots?: string[];
  ads?: 'holz' | 'druck' | 'prisma' | 'led';
  /** Flutlicht-Stufe (0 = keines). */
  floodlight?: number;
}

const hash = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

/**
 * Anzeigetafel, Bildfläche zum Feld. Ohne Dach steht sie auf zwei Pfosten hinter der letzten Reihe. Unter einem Dach
 * (`under`) hängt sie flacher und breiter an der Rückwand über der letzten Reihe – nie auf dem Dach, dort sähe sie
 * im Stadion niemand (Hinweis Pascal 12/2026).
 */
function board(acc: Acc, kind: string, f: Frame, d: number, z0: number, under = false) {
  const [w0, h0] = kind === 'hand' ? [7, 3.2] : kind === 'elektro' ? [11, 5] : kind === 'video' ? [14, 8] : [18, 10];
  const h = under ? Math.min(h0, 4.2) : h0, w = under ? Math.round(w0 * h0 / h * 0.8) : w0;
  const zb = under ? z0 : z0 + (kind === 'hand' ? 1.2 : 2);
  if (!under) for (const u of [-w * 0.35, w * 0.35]) acc.box('steel', f, u - 0.2, u + 0.2, d + 0.1, d + 0.5, z0, zb + h * 0.5);
  acc.box('boardCase', f, -w / 2, w / 2, d - 0.3, d + 0.3, zb, zb + h);
  // Bildfläche auf der Seite zum Feld (v kleiner = näher am Feld), Inhalt zeichnet scoreboards.ts
  const m = kind === 'hand' ? 0.25 : 0.35, v = d - 0.32;
  const p = (u: number, z: number): V => [f.x + f.nx * v - f.ny * u, f.y + f.ny * v + f.nx * u, z];
  acc.screens.push({ kind: kind as Screen['kind'], pts: [p(-w / 2 + m, zb + m), p(w / 2 - m, zb + m), p(w / 2 - m, zb + h - m), p(-w / 2 + m, zb + h - m)] });
}

/** Videowürfel über dem Mittelkreis mit vier Bildflächen, an Seilen. */
function cube(acc: Acc, roofZ: number, reach: number, modern = false) {
  const z0 = Math.max(16, roofZ - 14), w = modern ? 8.5 : 5, h = modern ? 6 : 5.5;
  const f: Frame = { x: 0, y: 0, nx: 0, ny: 1 };
  acc.box('boardCase', f, -w, w, -w, w, z0, z0 + h);
  // Unterseite schließen (von unten sah man in den offenen Kasten), beide Drehrichtungen
  const bl: V = [-w, -w, z0], br: V = [w, -w, z0], tr: V = [w, w, z0], tl: V = [-w, w, z0];
  acc.quad('boardCase', bl, br, tr, tl); acc.quad('boardCase', tl, tr, br, bl);
  // vier Bildflächen, je eine zu einer Seite (Rahmen um den Würfel: u quer, v nach außen)
  for (const [nx, ny] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
    const g: Frame = { x: 0, y: 0, nx, ny }, v = w + 0.05, m = 0.35;
    const p = (u: number, z: number): V => [g.x + g.nx * v - g.ny * u, g.y + g.ny * v + g.nx * u, z];
    acc.screens.push({ kind: 'led', pts: [p(w - m, z0 + m), p(-w + m, z0 + m), p(-w + m, z0 + h - m), p(w - m, z0 + h - m)] });
  }
  for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) acc.beam('steel', [sx * w, sy * w, z0 + h], [sx * (PITCH_X / 2 - 8), sy * reach, roofZ], 0.12);
  // moderner Würfel: darunter ein schmales, etwas eingerücktes Laufband rundum
  if (modern) {
    const r = w - 1.2, zb = z0 - 1.5;
    acc.box('boardCase', f, -r, r, -r, r, zb, z0);
    acc.box('screenLed', f, -r - 0.06, r + 0.06, -r - 0.06, r + 0.06, zb + 0.25, z0 - 0.25);
    acc.quad('boardCase', [-r, -r, zb], [r, -r, zb], [r, r, zb], [-r, r, zb]); acc.quad('boardCase', [-r, r, zb], [r, r, zb], [r, -r, zb], [-r, -r, zb]);
  }
}

/**
 * Flutlichtmast in der Ecke (Wunsch Pascal 14.12.2026: klar und ruhig statt Gittergewirr, das fertige Modell entfällt):
 * schlanker Stahlmast, der sich nach oben verjüngt, darauf ein aufgeräumtes Lampenfeld im Raster, zum Mittelpunkt gedreht.
 */
const world3 = (f: Frame, u: number, v: number, z: number): V => [f.x + f.nx * v - f.ny * u, f.y + f.ny * v + f.nx * u, z];
function mast(acc: Acc, x: number, y: number, hgt: number, lv: number) {
  const l = Math.hypot(x, y), nx = -x / l, ny = -y / l;
  const f: Frame = { x, y, nx, ny };
  acc.box('concrete', f, -1.5, 1.5, -1.5, 1.5, 0, 0.7);
  const cuts = [0.7, hgt * 0.4, hgt * 0.72, hgt + 0.3], wd = [1.25, 0.95, 0.7];
  wd.forEach((w, i) => acc.beam('steel', [x, y, cuts[i]], [x, y, cuts[i + 1]], w));
  // Lampenfeld: dunkler Rahmen, davor Scheinwerfer in Reihen; darunter eine schmale Wartungsbühne
  const cols = 4 + lv, rows = 2 + lv, cw = 1.15, rh = 1.05;
  const w = (cols * cw) / 2 + 0.25, h = rows * rh + 0.5, z0 = hgt - h * 0.35;
  // Gehäuse 1 m tief und die Scheinwerfer nur als Fläche vorn: aus der Ferne schimmerten die hellen Lampen sonst
  // als Punkte durch die dünne Rückwand (Tiefenpuffer, Fehler Pascal 15.12.2026)
  acc.box('boardCase', f, -w, w, -0.4, 0.6, z0, z0 + h);
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const u = -w + 0.25 + c * cw + 0.12, z = z0 + 0.25 + r * rh + 0.1, u1 = u + cw - 0.24, z1 = z + rh - 0.2;
    acc.quad('lamp', world3(f, u, 0.64, z), world3(f, u1, 0.64, z), world3(f, u1, 0.64, z1), world3(f, u, 0.64, z1));
  }
  acc.box('steel', f, -w, w, -0.5, 0.9, z0 - 0.25, z0 - 0.1);
}

export function buildEquipment(dim: Dim, blocks: StadiumBlock[], profiles: Record<string, Profile>, eq: EquipmentInput): Acc {
  const acc = new Acc();
  const by = Object.fromEntries(blocks.map((b) => [b.id, b])) as Record<BlockId, StadiumBlock>;
  // Werbebanden: adboards.ts
  // Trainerbänke vor der Haupttribüne, Eckfahnen
  for (const s of [-1, 1]) {
    const f: Frame = { x: s * 9, y: PITCH_Y / 2 + 3.2, nx: 0, ny: 1 };
    // mit fertigem Modell steht die Trainerbank in details.ts (eine je Seite des Tunnels)
    if (available.has('dugout')) continue;
    acc.box('boardCase', f, -4, 4, 1.2, 1.5, 0, 1.9); acc.box('glassClear', f, -4, 4, -0.4, 1.5, 1.9, 2); acc.box('bench', f, -3.7, 3.7, 0.5, 1, 0.35, 0.5);
  }
  // Eckfahnen: goals.ts (buildCornerFlags)

  // Anzeigetafeln: hinter den Toren mittig über der Tribüne, in den Ecken über dem Eckblock
  const SPOT: Record<string, { ids: BlockId[]; t: number }> = {
    north: { ids: ['north_e', 'north_w'], t: 1 }, south: { ids: ['south_e', 'south_w'], t: 1 },
    nw: { ids: ['curve_nw'], t: 0.5 }, ne: { ids: ['curve_ne'], t: 0.5 }, sw: { ids: ['curve_sw'], t: 0.5 }, se: { ids: ['curve_se'], t: 0.5 },
  };
  const wall = eq.board === 'ledcube' ? 'led' : eq.board;
  if (wall && wall !== 'none' && wall !== 'cube' && wall !== 'modcube') for (const s of eq.board === 'ledcube' ? ['north', 'south'] : eq.spots ?? []) {
    const sp = SPOT[s];
    if (!sp) continue;
    const p = profiles[sp.ids[0]];
    const f = frameOf(dim, sp.ids[0], sp.t);
    const roofed = sp.ids.some((id) => by[id]?.roof !== 'none' && by[id]?.tiers.length);
    // ohne Tribüne frei auf dem Bauplatz, sonst hinter der letzten Reihe; unter einem Dach an der Rückwand unter dem Dach
    if (p && p.depth && roofed) board(acc, wall, f, p.depth - 0.5, p.height + 1.1, true);
    else board(acc, wall, f, p && p.depth ? p.depth + 0.4 : 6, p && p.depth ? p.height : 0);
  }
  const roofTop = Math.max(0, ...blocks.filter((b) => b.roof === 'full').map((b) => profiles[b.id].height + 7));
  if ((eq.board === 'cube' || eq.board === 'ledcube' || eq.board === 'modcube') && roofTop > 0) cube(acc, roofTop, PITCH_Y / 2 + 4, eq.board === 'modcube');

  // Flutlicht: unter einem vollen Dach als Lichtband an der Dachkante, sonst Masten in den Ecken
  const lv = eq.floodlight ?? 0;
  if (lv > 0) {
    const straight = blocks.filter((b) => BLOCK_SIDE[b.id] === 'main' || BLOCK_SIDE[b.id] === 'opposite');
    const inRoof = straight.length > 0 && straight.every((b) => b.roof === 'full' && b.tiers.length);
    if (inRoof) {
      for (const b of straight) {
        const p = profiles[b.id], zB = p.height + 5.2, dB = p.depth + 0.8, zF = zB + (dB + 2.5) * 0.06;
        const a = frameOf(dim, b.id, 0.04), c = frameOf(dim, b.id, 0.96);
        acc.quad('lamp', pointAt(a, -2.3, zF - 0.1), pointAt(c, -2.3, zF - 0.1), pointAt(c, -1.2, zF - 0.16), pointAt(a, -1.2, zF - 0.16));
      }
    } else {
      const maxD = Math.max(0, ...blocks.filter((b) => BLOCK_SIDE[b.id] === 'curve').map((b) => profiles[b.id].depth));
      const o = (dim.r + maxD + 6) * Math.SQRT1_2, hgt = 32 + lv * 4;
      for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) mast(acc, sx * (dim.fx - dim.r + o), sy * (dim.fy - dim.r + o), hgt, lv);
    }
  }
  return acc;
}
export type { V };
