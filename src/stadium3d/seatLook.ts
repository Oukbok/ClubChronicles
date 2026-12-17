// =============================================================================
// STADION IN 3D – SITZFARBEN UND SCHRIFTZÜGE (Wunsch Pascal 17.12.2026: Farben
// der Tribünen ändern, Schriftzüge in den Sitzen von Haupt- und Gegentribüne).
// Ohne three.js: bestimmt für jeden Sitz sein Material. Reihenfolge:
// VIP-Bereich und Logenplätze (dunkle Polster) → Business-Rang → Schriftzug →
// Farbe der Tribüne. Schrift = Pixelschrift 5 × 7 wie echte Sitz-Schriftzüge:
// jedes Pixel deckt einige Sitze und Reihen. Genutzt von seats.ts (einzelne
// Sitze) und build.ts (Farbbänder der einfachen Grafikstufe).
// =============================================================================
import type { BlockSide, StadiumBlock } from '../types';
import { BLOCK_SIDE } from '../engine/stadiumBlocks';
import { Dim, Profile, TierProfile, inVipZone } from './layout';
import { SIDE_SEAT, type Mat, type SeatLook } from './palette';
import { boxSeatAt, type LoungeSlot } from './lounges';
import { cleanText, textRaster } from '../engine/seatFont';

/** Sitzabstand entlang der Reihe (wie seats.ts / crowd.ts). */
const PITCH = 0.5;

/** Lage des Schriftzugs auf einer Tribüne: Rang, Pixelgröße in Sitzen (auch gebrochen) und Reihen, unterste Reihe. */
export interface TextMask { side: 'main' | 'opposite'; tier: number; bits: boolean[][]; sx: number; sy: number; r0: number; u0: number }

/** Schriftzug einer Geraden: im obersten Rang, den alle Blöcke dieser Seite haben, mittig über die ganze Breite. */
export function textMask(dim: Dim, blocks: StadiumBlock[], profiles: Record<string, Profile>, side: 'main' | 'opposite', text: string): TextMask | null {
  const clean = cleanText(text);
  const own = blocks.filter((b) => BLOCK_SIDE[b.id] === side);
  if (!clean || own.length < 3 || own.some((b) => !b.tiers.length || b.tiers.some((t) => t.seat === 'steh'))) return null;
  const tier = Math.min(...own.map((b) => b.tiers.length)) - 1;
  const R = Math.min(...own.map((b) => profiles[b.id]?.tiers[tier]?.rows ?? b.tiers[tier].rows));
  const bits = textRaster(clean), C = bits[0].length;
  const N = Math.floor((2 * (dim.fx - dim.r)) / PITCH) - 6;
  // Pixel so groß wie möglich: Höhe passt in den Rang (eine Reihe Rand), Breite in die Tribüne (1,5 Sitze je Reihe,
  // bei langem Text schmaler, aber nie schmaler als 0,9 Sitze je Reihe – sonst eine Reihe weniger)
  if (N / C < 1) return null;
  let sy = Math.max(1, Math.floor((R - 2) / 7)), sx = Math.min(sy * 1.5, N / C);
  while (sy > 1 && sx < sy * 0.9) { sy--; sx = Math.min(sy * 1.5, N / C); }
  const r0 = Math.max(0, Math.floor((R - 7 * sy) / 2));
  return { side, tier, bits, sx, sy, r0, u0: -(C * sx * PITCH) / 2 };
}
/** Liegt der Sitz (Rang ti, Reihe r, Welt-x) im Schriftzug? Von der Seitenlinie aus gelesen. */
export function inText(m: TextMask, ti: number, r: number, x: number): boolean {
  if (ti !== m.tier || r < m.r0 || r >= m.r0 + 7 * m.sy) return false;
  // Blick von der Seitenlinie: auf der Haupttribüne liegt links +x, auf der Gegengeraden −x
  const u = m.side === 'main' ? -x : x;
  const col = Math.floor((u - m.u0) / (m.sx * PITCH));
  const row = 6 - Math.floor((r - m.r0) / m.sy);
  return col >= 0 && col < m.bits[0].length && m.bits[row][col];
}

/** Alles, was ein Block für die Sitzmaterialien braucht. */
export interface SeatCtx { look?: SeatLook; masks: Partial<Record<'main' | 'opposite', TextMask>>; slots: Record<string, LoungeSlot[]> }

export function seatCtxOf(dim: Dim, blocks: StadiumBlock[], profiles: Record<string, Profile>, slots: Record<string, LoungeSlot[]>, look?: SeatLook): SeatCtx {
  const masks: SeatCtx['masks'] = {};
  for (const side of ['main', 'opposite'] as const) {
    const t = look?.text?.[side];
    const m = t?.text ? textMask(dim, blocks, profiles, side, t.text) : null;
    if (m) masks[side] = m;
  }
  return { look, masks, slots };
}

/** Material eines Sitzes; null = kein Sitz (Stehplatz). */
export function seatMatAt(ctx: SeatCtx, b: StadiumBlock, prof: Profile, ti: number, t: TierProfile, r: number, tt: number, x: number): Mat | null {
  if (t.seat === 'steh') return null;
  if (t.seat === 'bank') return 'bench';
  if (inVipZone(b, ti, r, t.rows, tt) || (ti === 0 && boxSeatAt(ctx.slots[b.id], prof, r, t.rows, tt))) return 'seatVip';
  if (t.seat === 'business') return 'seatBusiness';
  const side: BlockSide = BLOCK_SIDE[b.id];
  const mask = side === 'main' || side === 'opposite' ? ctx.masks[side] : undefined;
  if (mask && inText(mask, ti, r, x)) return side === 'main' ? 'seatTextMain' : 'seatTextOpp';
  if (t.seat === 'komfort' && !ctx.look?.sides?.[side]) return 'seatComfort';
  return SIDE_SEAT[side];
}
