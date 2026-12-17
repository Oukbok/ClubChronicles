// =============================================================================
// STADION IN 3D – MASSE UND QUERSCHNITTE (ohne three.js, reine Rechnung).
// Einheiten: Meter. Ursprung = Mittelpunkt des Spielfelds. x läuft entlang der
// Seitenlinie (Nord = −x, Süd = +x), y quer dazu (Haupttribüne = +y,
// Gegengerade = −y), z nach oben. Die Tribünen stehen an einer „Vorderkante“:
// einem Rechteck mit runden Ecken um das Feld (mit Laufbahn größer und runder).
// Jeder Block hat einen Pfad auf dieser Kante (frameOf) und einen Querschnitt
// (profileOf): d = Abstand von der Vorderkante nach außen, z = Höhe.
// Regeln der Ränge: engine/stadiumRules.ts. Körper daraus: build.ts.
// =============================================================================
import type { BlockId, BlockSide, SeatType, StadiumBlock } from '../types';
import { BLOCK_SIDE } from '../engine/stadiumBlocks';

export const PITCH_X = 105, PITCH_Y = 68;
/** Vorderkante: halbe Ausdehnung entlang x und y, Eckradius. */
export interface Dim { fx: number; fy: number; r: number; track: boolean }
// Mit Laufbahn (Wunsch Pascal 15.12.2026): Eckradius 22 statt 38 – die Tribüne hinter dem Tor ist dann 52 m breit
// statt 20 m (fast wie ohne Laufbahn), die Kurven entsprechend schmaler. Die Bahn folgt derselben Rundung.
export const dimOf = (track: boolean): Dim => (track ? { fx: 92, fy: 48, r: 22, track } : { fx: 61.5, fy: 41, r: 14, track });

/** Stufentiefe je Reihe, Stufenhöhe je Rang (oben steiler), Umgang hinter jedem Rang. */
export const TREAD = 0.75;
export const RISE = [0.32, 0.44, 0.54];
const WALK = 1.2;
/** So weit ragt ein Rang höchstens über den darunter. */
const OVERHANG = 8;
/** Höhe des Bands zwischen zwei Rängen: schlicht oder mit Logen. */
const BAND = 2.6;
/** Dicke der Deckenplatte unter einem oberen Rang. */
export const SLAB = 0.5;

export interface Frame { x: number; y: number; nx: number; ny: number }
const ORDER: Record<Exclude<BlockSide, 'curve'>, BlockId[]> = {
  main: ['main_n', 'main_m', 'main_s'], opposite: ['opp_n', 'opp_m', 'opp_s'], north: ['north_e', 'north_w'], south: ['south_e', 'south_w'],
};

/** Punkt der Vorderkante und Richtung nach außen an der Stelle t (0–1) eines Blocks. */
export function frameOf(dim: Dim, id: BlockId, t: number): Frame {
  const sx = dim.fx - dim.r, sy = dim.fy - dim.r;
  const side = BLOCK_SIDE[id];
  if (side === 'main' || side === 'opposite') {
    const k = ORDER[side].indexOf(id), s = side === 'main' ? 1 : -1;
    return { x: -sx + ((k + t) / 3) * 2 * sx, y: s * dim.fy, nx: 0, ny: s };
  }
  if (side === 'north' || side === 'south') {
    const k = ORDER[side].indexOf(id), s = side === 'north' ? -1 : 1;
    return { x: s * dim.fx, y: -sy + ((k + t) / 2) * 2 * sy, nx: s, ny: 0 };
  }
  // Ecke: Viertelkreis von der Hintertor-Seite zur Längsseite
  const ex = id === 'curve_nw' || id === 'curve_ne' ? -1 : 1, ey = id === 'curve_nw' || id === 'curve_sw' ? 1 : -1;
  const a = (t * Math.PI) / 2, c = Math.cos(a) * ex, s = Math.sin(a) * ey;
  return { x: ex * sx + dim.r * c, y: ey * sy + dim.r * s, nx: c, ny: s };
}
/** Länge eines Blocks im Abstand d von der Vorderkante. */
export function lengthOf(dim: Dim, id: BlockId, d = 0): number {
  const side = BLOCK_SIDE[id];
  if (side === 'main' || side === 'opposite') return (2 * (dim.fx - dim.r)) / 3;
  if (side === 'north' || side === 'south') return dim.fy - dim.r;
  return ((dim.r + d) * Math.PI) / 2;
}
/** Welt-Punkt: Stelle t des Blocks, Abstand d, Höhe z. */
export const pointAt = (f: Frame, d: number, z: number): [number, number, number] => [f.x + f.nx * d, f.y + f.ny * d, z];

export interface TierProfile {
  seat: SeatType; rise: number;
  /** Vorderkante des Rangs (d, z der ersten Reihe). */
  d0: number; z0: number;
  rows: number;
  /** Hinterkante mit Umgang und Höhe der obersten Stufe. */
  d1: number; z1: number;
  /** Rückwand des Rangs darunter (0 beim Unterrang) und deren Oberkante. */
  backD: number; backZ: number;
  /** Logenband unter diesem Rang. */
  lounge: boolean;
}
/** Logenreihe auf einer Tribüne mit nur einem Rang (Wunsch Pascal 17.12.2026: Logen sichtbar): Glasfront über der obersten Reihe. */
export interface BoxRow { d0: number; d1: number; z0: number; z1: number }
/**
 * Logenebene (Wunsch Pascal 17.12.2026, Vorbild Frankfurt): ein eigenes Geschoss über dem vollständigen Unterrang –
 * Balkon mit zwei Reihen Logenplätzen hinter einer Glasbrüstung, dahinter die Glasfront der Logen (F, Boden zr,
 * Decke zc). Der Rang darüber rückt um dieses Geschoss nach oben, das Stadion wird höher.
 */
export interface Balcony { d0: number; z0: number; rows: number; rise: number; tread: number; F: number; zr: number; zc: number }
export interface Profile { tiers: TierProfile[]; depth: number; height: number; box?: BoxRow; balcony?: Balcony }
/** Logenreihe: Tiefe und lichte Höhe. */
export const BOX_DEPTH = 5, BOX_HEIGHT = 3.4;
/** Logenbalkon: Reihen, Stufentiefe, Stufenhöhe, Stufe über dem Unterrang, Gang vor der Glasfront. */
export const BALCONY_ROWS = 2;
const BAL_TREAD = 0.95, BAL_RISE = 0.38, BAL_STEP = 1.1, BAL_AISLE = 0.7;
function balconyAt(d: number, z: number): Balcony {
  const z0 = z + BAL_STEP, F = d + BALCONY_ROWS * BAL_TREAD + BAL_AISLE, zr = z0 + BALCONY_ROWS * BAL_RISE;
  return { d0: d, z0, rows: BALCONY_ROWS, rise: BAL_RISE, tread: BAL_TREAD, F, zr, zc: zr + BOX_HEIGHT - 0.2 };
}

/** Querschnitt eines Blocks. `lounge` = Logenband zwischen Unter- und Mittelrang (gilt je Tribüne). */
export function profileOf(b: StadiumBlock, lounge: boolean): Profile {
  const tiers: TierProfile[] = [];
  let d = 0, z = b.tiers[0]?.seat === 'steh' ? 0.8 : 1.2;
  let balcony: Balcony | undefined;
  b.tiers.forEach((t, i) => {
    let d0 = d, z0 = z, backD = 0, backZ = 0;
    const lg = i === 1 && lounge;
    if (i > 0) {
      const prev = tiers[i - 1];
      backD = d; backZ = z;
      d0 = d - Math.min(OVERHANG, (prev.d1 - prev.d0) * 0.3);
      z0 = z + BAND;
      // Logenebene: Balkon + Logen über dem ganzen Unterrang, der Rang darüber beginnt über der Logendecke
      if (lg) { balcony = balconyAt(d, z); backD = balcony.F; backZ = balcony.zr; z0 = balcony.zc + SLAB + 0.6; }
    }
    const rise = RISE[Math.min(i, RISE.length - 1)] * (t.seat === 'steh' ? 0.75 : 1);
    d = d0 + t.rows * TREAD + WALK;
    z = z0 + t.rows * rise;
    tiers.push({ seat: t.seat, rise, d0, z0, rows: t.rows, d1: d, z1: z, backD, backZ, lounge: lg });
  });
  // Ein Rang mit Logen: Logenreihe hinter der obersten Reihe statt Band zwischen zwei Rängen
  if (lounge && tiers.length === 1) {
    const bal = balconyAt(d, z);
    const box = { d0: bal.F, d1: bal.F + BOX_DEPTH, z0: bal.zr, z1: bal.zc };
    return { tiers, depth: box.d1, height: box.z1 + 0.4, box, balcony: bal };
  }
  return { tiers, depth: d, height: tiers.length ? z : 0, balcony };
}

/**
 * VIP-Bereich (Wunsch Pascal 17.12.2026: deutlich erkennbar): im Block mit `vip` die oberen Reihen des untersten Rangs
 * in der Mitte, direkt vor dem Business-Club im Logenband. Gilt für Sitze (seats.ts, build.ts) und Zuschauer (crowd.ts).
 */
export const VIP_SPAN = 0.22;
export function inVipZone(b: StadiumBlock, ti: number, r: number, rows: number, tt: number, prof?: Profile): boolean {
  // mit Logenebene sitzen die VIP-Gäste auf dem Balkon vor dem Business-Club, der Unterrang bleibt normal
  return b.vip && !prof?.balcony && ti === 0 && r >= Math.floor(rows * 0.5) && Math.abs(tt - 0.5) < VIP_SPAN;
}

/**
 * Tiefe der größtmöglichen Tribüne (drei Ränge in Größe 4 mit Logenband). Dahinter beginnt das Umfeld:
 * Plätze, Vorplatz und Kamera hängen an diesem festen Maß, damit sich beim Ausbau nichts verschiebt (Wunsch Pascal).
 */
export const MAX_DEPTH = profileOf({ id: 'main_m', tiers: [36, 36, 36].map((rows) => ({ seat: 'schale' as SeatType, rows })), roof: 'full', vip: false, lounges: 1 }, true).depth;

/** Abschnitte eines Blocks zwischen den Treppen (t0–t1), etwa alle neun Meter ein Aufgang. */
export function sectionsOf(len: number): [number, number][] {
  const n = Math.max(1, Math.round(len / 9)), gap = Math.min(0.2, 0.45 / len);
  return Array.from({ length: n }, (_, k) => [k / n + gap, (k + 1) / n - gap] as [number, number]);
}

// Tunnelmund (Wunsch Pascal 14.12.2026: der Spielertunnel braucht einen eigenen Eingang in der Haupttribüne): Mitte von
// main_m, 6 m breit, dunkle Öffnung 4 × 2,8 m in einem Betonkörper über den unteren Reihen. Sitze und Zuschauer entfallen dort.
export const TUNNEL_HALF = 3;
export const TUNNEL_DOOR = 3.1;
/** Tiefe und Höhe des Tunnelmunds im untersten Rang: so viele Reihen, bis die Stufen über der Türhöhe liegen. */
export function tunnelMouth(t: TierProfile): { depth: number; top: number } {
  const r = Math.max(1, Math.min(t.rows, Math.ceil((TUNNEL_DOOR + 0.3 - t.z0) / (t.rise || 0.4))));
  return { depth: t.d0 + r * TREAD, top: Math.max(TUNNEL_DOOR + 0.4, t.z0 + r * t.rise + 0.5) };
}
/** Liegt ein Platz (Block, Tiefe d, Anteil tt entlang des Blocks) im Tunnelmund? */
export function inTunnelMouth(dim: Dim, id: BlockId, prof: Profile, d: number, tt: number): boolean {
  if (id !== 'main_m' || !prof.tiers.length) return false;
  const m = tunnelMouth(prof.tiers[0]);
  return d < m.depth && Math.abs((tt - 0.5) * lengthOf(dim, id, d)) < TUNNEL_HALF + 0.3;
}
