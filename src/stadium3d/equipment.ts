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
  /** Mehrere Anzeigen nebeneinander (Vorrang vor `board`/`spots`): 'ring' = Videoband ums Stadion, 'halo' = Videoring am Dach. */
  boards?: { kind: string; spots: string[] }[];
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
 * Umlaufendes Bildband über alle Blöcke: `at` gibt je Block Abstand von der Vorderkante und Unterkante. `out` = Bild zeigt
 * nach außen zu den Rängen (Videoring am Dach), sonst zum Feld (Videoring an der Rückwand). Ecken in sechs Stücken.
 */
function ribbon(acc: Acc, dim: Dim, ids: BlockId[], at: (id: BlockId) => { d: number; z: number } | null, h: number, out: boolean) {
  for (const id of ids) {
    const p = at(id);
    if (!p) continue;
    const n = BLOCK_SIDE[id] === 'curve' ? 6 : 1, back = out ? -0.35 : 0.35;
    for (let i = 0; i < n; i++) {
      const fa = frameOf(dim, id, i / n), fb = frameOf(dim, id, (i + 1) / n);
      const q = (m: Mat, d: number, z0: number, z1: number) => {
        const a = pointAt(fa, d, z0), b = pointAt(fb, d, z0), c = pointAt(fb, d, z1), e = pointAt(fa, d, z1);
        acc.quad(m, a, b, c, e); acc.quad(m, e, c, b, a);
      };
      q('boardCase', p.d + back, p.z - 0.2, p.z + h + 0.2);
      q('screenLed', p.d, p.z, p.z + h);
      // Deckel oben und unten, damit das Band ein Körper ist
      for (const z of [p.z - 0.2, p.z + h + 0.2]) { const a = pointAt(fa, p.d, z), b = pointAt(fb, p.d, z), c = pointAt(fb, p.d + back, z), e = pointAt(fa, p.d + back, z); acc.quad('boardCase', a, b, c, e); acc.quad('boardCase', e, c, b, a); }
    }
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

export function buildEquipment(dim: Dim, blocks: StadiumBlock[], profiles: Record<string, Profile>, eq: EquipmentInput, roofEdges: Record<string, { d: number; z: number }> = {}): Acc {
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
  const sets = eq.boards ?? (!eq.board || eq.board === 'none' ? [] : eq.board === 'ledcube' ? [{ kind: 'led', spots: ['north', 'south'] }, { kind: 'cube', spots: [] }] : [{ kind: eq.board as string, spots: eq.spots ?? [] }]);
  const has = (k: string) => sets.some((s) => s.kind === k);
  for (const set of sets) if (['hand', 'elektro', 'video', 'led'].includes(set.kind)) for (const s of set.spots) {
    const wall = set.kind;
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
  if ((has('cube') || has('modcube')) && roofTop > 0) cube(acc, roofTop, PITCH_Y / 2 + 4, has('modcube'));
  const ids = blocks.filter((b) => b.tiers.length).map((b) => b.id);
  // Videoring: Band an der Rückwand über der letzten Reihe, rund ums ganze Stadion
  if (has('ring')) ribbon(acc, dim, ids, (id) => ({ d: profiles[id].depth - 0.45, z: profiles[id].height + 0.9 }), 2.2, false);
  // Videoring am Dach: hängt unter der Innenkante des Dachs über dem Spielfeldrand, Bild zu den Rängen
  if (has('halo') && blocks.every((b) => b.roof === 'full' && b.tiers.length)) {
    // an der Innenkante des jeweiligen Dachs (styleParts.ts roofEdge): Satteldächer enden weiter hinten und tiefer
    const edge = (id: BlockId) => roofEdges[id] ?? { d: -2.5, z: profiles[id].height + 5.2 + (profiles[id].depth + 3.3) * 0.06 };
    const zr = Math.min(...ids.map((id) => edge(id).z)), dr = Math.max(...ids.map((id) => edge(id).d));
    ribbon(acc, dim, ids, () => ({ d: dr + 0.15, z: zr - 3.4 }), 3, true);
  }

  // Flutlicht: unter einem vollen Dach als Lichtband an der Dachkante, sonst Masten in den Ecken
  const lv = eq.floodlight ?? 0;
  if (lv > 0) {
    const straight = blocks.filter((b) => BLOCK_SIDE[b.id] === 'main' || BLOCK_SIDE[b.id] === 'opposite');
    const inRoof = straight.length > 0 && straight.every((b) => b.roof === 'full' && b.tiers.length);
    if (inRoof) {
      for (const b of straight) {
        // Lichtband unter der Innenkante des jeweiligen Dachs (Sattel- und Tonnendächer enden weiter hinten: dort hing es sonst frei in der Luft)
        const p = profiles[b.id], e = roofEdges[b.id] ?? { d: -2.5, z: p.height + 5.2 + (p.depth + 3.3) * 0.06 };
        const a = frameOf(dim, b.id, 0.04), c = frameOf(dim, b.id, 0.96);
        acc.quad('lamp', pointAt(a, e.d + 0.2, e.z - 0.1), pointAt(c, e.d + 0.2, e.z - 0.1), pointAt(c, e.d + 1.3, e.z - 0.16), pointAt(a, e.d + 1.3, e.z - 0.16));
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
