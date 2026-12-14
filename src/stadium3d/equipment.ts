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
import { Acc, V } from './acc';
import { Dim, Frame, PITCH_X, PITCH_Y, Profile, frameOf, pointAt } from './layout';
import type { Mat } from './palette';

export interface EquipmentInput {
  board?: 'none' | 'hand' | 'elektro' | 'video' | 'led' | 'cube';
  spots?: string[];
  ads?: 'holz' | 'druck' | 'prisma' | 'led';
  /** Flutlicht-Stufe (0 = keines). */
  floodlight?: number;
}

const hash = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const AD_MATS: Record<string, Mat[]> = {
  holz: ['adWhite', 'adWhite', 'adClub', 'adYellow'], druck: ['adWhite', 'adClub', 'adBlue', 'adYellow', 'adRed'],
  prisma: ['adClub', 'adBlue', 'adWhite', 'adRed', 'adYellow'], led: ['adLed', 'adLedB', 'adLed', 'adLedC'],
};

/** Banden: Felder von einigen Metern Länge an beiden Seitenlinien und hinter den Toren. */
function ads(acc: Acc, kind: NonNullable<EquipmentInput['ads']>, track: boolean) {
  const h = kind === 'led' ? 1 : kind === 'prisma' ? 0.95 : 0.8, len = kind === 'holz' ? 4 : kind === 'led' ? 8 : 6;
  const off = track ? 2.5 : 4, mats = AD_MATS[kind];
  const run = (f: Frame, half: number, seed: number) => {
    const n = Math.floor((2 * half) / len);
    for (let i = 0; i < n; i++) {
      const u0 = -half + ((2 * half) - n * len) / 2 + i * len;
      const m = mats[Math.floor(hash(seed + i * 3.7) * mats.length)];
      acc.box(m, f, u0 + (kind === 'led' ? 0 : 0.06), u0 + len - (kind === 'led' ? 0 : 0.06), 0, 0.12, 0.05, h);
      if (kind !== 'led') acc.box('steel', f, u0 - 0.05, u0 + 0.05, 0.02, 0.2, 0, h + 0.04);
    }
  };
  // Gegengerade und Hintertor-Seiten ganz, an der Haupttribüne bleibt die Mitte frei (Trainerbänke)
  run({ x: 0, y: -(PITCH_Y / 2 + off), nx: 0, ny: -1 }, PITCH_X / 2 - 2, 1);
  run({ x: -(PITCH_X / 2 + off + 1), y: 0, nx: -1, ny: 0 }, PITCH_Y / 2 - 1, 2);
  run({ x: PITCH_X / 2 + off + 1, y: 0, nx: 1, ny: 0 }, PITCH_Y / 2 - 1, 3);
  for (const s of [-1, 1]) run({ x: s * (PITCH_X / 4 + 9), y: PITCH_Y / 2 + off, nx: 0, ny: 1 }, PITCH_X / 4 - 11, 4 + s);
}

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
  // Bildfläche auf der Seite zum Feld (v kleiner = näher am Feld)
  if (kind === 'hand') {
    for (let i = 0; i < 4; i++) { const u = -w / 2 + 0.9 + i * ((w - 1.8) / 3); acc.box('adWhite', f, u - 0.55, u + 0.55, d - 0.36, d - 0.3, zb + 0.7, zb + h - 0.7); }
  } else if (kind === 'elektro') {
    acc.box('boardLit', f, -w / 2 + 0.6, w / 2 - 0.6, d - 0.36, d - 0.3, zb + h * 0.55, zb + h - 0.6);
    acc.box('boardLit', f, -w / 2 + 0.6, -0.6, d - 0.36, d - 0.3, zb + 0.6, zb + h * 0.42);
    acc.box('boardLit', f, 0.6, w / 2 - 0.6, d - 0.36, d - 0.3, zb + 0.6, zb + h * 0.42);
  } else {
    acc.box(kind === 'led' ? 'screenLed' : 'screen', f, -w / 2 + 0.4, w / 2 - 0.4, d - 0.36, d - 0.3, zb + 0.4, zb + h - 0.4);
  }
}

/** Videowürfel über dem Mittelkreis mit vier Bildflächen, an Seilen. */
function cube(acc: Acc, roofZ: number, reach: number) {
  const z0 = Math.max(16, roofZ - 14), w = 5, h = 5.5;
  const f: Frame = { x: 0, y: 0, nx: 0, ny: 1 };
  acc.box('boardCase', f, -w, w, -w, w, z0, z0 + h);
  acc.box('screenLed', f, -w + 0.4, w - 0.4, -w - 0.06, -w, z0 + 0.4, z0 + h - 0.4);
  acc.box('screenLed', f, -w + 0.4, w - 0.4, w, w + 0.06, z0 + 0.4, z0 + h - 0.4);
  acc.box('screenLed', f, -w - 0.06, -w, -w + 0.4, w - 0.4, z0 + 0.4, z0 + h - 0.4);
  acc.box('screenLed', f, w, w + 0.06, -w + 0.4, w - 0.4, z0 + 0.4, z0 + h - 0.4);
  for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) acc.beam('steel', [sx * w, sy * w, z0 + h], [sx * (PITCH_X / 2 - 8), sy * reach, roofZ], 0.12);
}

/**
 * Flutlichtmast in der Ecke (Wunsch Pascal 14.12.2026: klar und ruhig statt Gittergewirr, das fertige Modell entfällt):
 * schlanker Stahlmast, der sich nach oben verjüngt, darauf ein aufgeräumtes Lampenfeld im Raster, zum Mittelpunkt gedreht.
 */
function mast(acc: Acc, x: number, y: number, hgt: number, lv: number) {
  const l = Math.hypot(x, y), nx = -x / l, ny = -y / l;
  const f: Frame = { x, y, nx, ny };
  acc.box('concrete', f, -1.5, 1.5, -1.5, 1.5, 0, 0.7);
  const cuts = [0.7, hgt * 0.4, hgt * 0.72, hgt + 0.3], wd = [1.25, 0.95, 0.7];
  wd.forEach((w, i) => acc.beam('steel', [x, y, cuts[i]], [x, y, cuts[i + 1]], w));
  // Lampenfeld: dunkler Rahmen, davor Scheinwerfer in Reihen; darunter eine schmale Wartungsbühne
  const cols = 4 + lv, rows = 2 + lv, cw = 1.15, rh = 1.05;
  const w = (cols * cw) / 2 + 0.25, h = rows * rh + 0.5, z0 = hgt - h * 0.35;
  acc.box('boardCase', f, -w, w, 0.35, 0.6, z0, z0 + h);
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const u = -w + 0.25 + c * cw + 0.12, z = z0 + 0.25 + r * rh + 0.1;
    acc.box('lamp', f, u, u + cw - 0.24, 0.6, 0.78, z, z + rh - 0.2);
  }
  acc.box('steel', f, -w, w, -0.5, 0.9, z0 - 0.25, z0 - 0.1);
}

export function buildEquipment(dim: Dim, blocks: StadiumBlock[], profiles: Record<string, Profile>, eq: EquipmentInput): Acc {
  const acc = new Acc();
  const by = Object.fromEntries(blocks.map((b) => [b.id, b])) as Record<BlockId, StadiumBlock>;
  if (eq.ads) ads(acc, eq.ads, dim.track);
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
  if (eq.board && eq.board !== 'none' && eq.board !== 'cube') for (const s of eq.spots ?? []) {
    const sp = SPOT[s];
    if (!sp) continue;
    const p = profiles[sp.ids[0]];
    const f = frameOf(dim, sp.ids[0], sp.t);
    const roofed = sp.ids.some((id) => by[id]?.roof !== 'none' && by[id]?.tiers.length);
    // ohne Tribüne frei auf dem Bauplatz, sonst hinter der letzten Reihe; unter einem Dach an der Rückwand unter dem Dach
    if (p && p.depth && roofed) board(acc, eq.board, f, p.depth - 0.5, p.height + 1.1, true);
    else board(acc, eq.board, f, p && p.depth ? p.depth + 0.4 : 6, p && p.depth ? p.height : 0);
  }
  const roofTop = Math.max(0, ...blocks.filter((b) => b.roof === 'full').map((b) => profiles[b.id].height + 7));
  if (eq.board === 'cube' && roofTop > 0) cube(acc, roofTop, PITCH_Y / 2 + 4);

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
