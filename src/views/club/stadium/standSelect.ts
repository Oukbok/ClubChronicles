// =============================================================================
// AUSWAHL DER TRIBÜNEN im Planer (Wunsch Pascal 15.12.2026, Mockup 01): Klick = nur
// diese, Strg (Mac: Cmd) = einzeln dazu oder weg, Shift = alle zwischen der letzten
// und der neuen Wahl rund ums Stadion. Abgewählt wird auf dieselbe Weise, wenn alle
// gerade betroffenen schon gewählt waren. Die Kurven (Ecken) gelten zusammen als
// eine Wahl, liegen im Ring aber an ihren vier Plätzen zwischen den Tribünen.
// Ring im Uhrzeigersinn von oben gesehen: Haupttribüne (West, unten im Grundriss),
// Kurve Nordwest, Nordtribüne, Kurve Nordost, Gegengerade, Kurve Südost, Südtribüne,
// Kurve Südwest.
// =============================================================================
import type { BlockId } from '../../../types';
import { STAND_KEYS, type StandKey } from '../../../engine/stadiumStands';

export type PickHow = 'only' | 'toggle' | 'range';
export const RING: StandKey[] = ['main', 'corners', 'north', 'corners', 'opposite', 'corners', 'south', 'corners'];
const CORNER_POS: Partial<Record<BlockId, number>> = { curve_nw: 1, curve_ne: 3, curve_se: 5, curve_sw: 7 };

/** Platz einer Tribüne im Ring; bei den Kurven der angeklickte Block, sonst die erste Kurve. */
export function ringPos(k: StandKey, block?: BlockId): number {
  if (k === 'corners') return (block && CORNER_POS[block]) ?? 1;
  return RING.indexOf(k);
}

/** Wie ein Klick gemeint ist: Strg/Cmd = einzeln, Shift = Bereich, sonst nur diese. */
export const howOf = (e?: { shiftKey?: boolean; ctrlKey?: boolean; metaKey?: boolean }): PickHow =>
  e?.shiftKey ? 'range' : e?.ctrlKey || e?.metaKey ? 'toggle' : 'only';

/** Tribünen auf dem kürzeren Weg rund ums Stadion von `from` bis `to` (bei Gleichstand im Uhrzeigersinn). */
export function ringRange(from: number, to: number): StandKey[] {
  const n = RING.length, cw = (to - from + n) % n, ccw = (from - to + n) % n;
  const step = cw <= ccw ? 1 : -1, len = Math.min(cw, ccw);
  const out: StandKey[] = [];
  for (let i = 0; i <= len; i++) { const k = RING[(from + step * i + n * 2) % n]; if (!out.includes(k)) out.push(k); }
  return out;
}

/** Neue Auswahl nach einem Klick. Reihenfolge der Ausgabe = feste Reihenfolge der Tribünen. */
export function nextSelection(cur: StandKey[], anchor: number | null, k: StandKey, pos: number, how: PickHow): { sel: StandKey[]; anchor: number } {
  const order = (ks: StandKey[]) => STAND_KEYS.filter((x) => ks.includes(x));
  if (how === 'only') return { sel: cur.length === 1 && cur[0] === k ? [] : [k], anchor: pos };
  if (how === 'toggle') return { sel: order(cur.includes(k) ? cur.filter((x) => x !== k) : [...cur, k]), anchor: pos };
  const range = anchor == null ? [k] : ringRange(anchor, pos);
  const all = range.every((x) => cur.includes(x));
  return { sel: order(all ? cur.filter((x) => !range.includes(x)) : [...cur, ...range]), anchor: pos };
}
