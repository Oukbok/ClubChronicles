// =============================================================================
// STADIONGESTALTUNG (Wunsch Pascal 17.12.2026): Sitzfarbe je Tribüne und Schrift-
// züge in den Sitzen von Haupt- und Gegentribüne. Rein optisch, wirkt sofort
// (Stadium.look). Voreinstellung aus dem Datensatz (RealClub.look, Editor ›
// Vereine › Stadion), solange der Spieler nichts geändert hat. Farben als
// Kennungen (club = Vereinsfarbe, club2 = Zweitfarbe, sonst feste Farbe).
// 3D: stadium3d/seatLook.ts (Pixelschrift 5 × 7, je Pixel einige Sitze).
// =============================================================================
import type { BlockSide, Stadium, StadiumBlock, StadiumLook } from '../types';
import { BLOCK_SIDE } from './stadiumBlocks';
import { realClub } from '../data/world/index';

/** Wählbare Sitzfarben (Kennung, Name, Farbe; club/club2 nehmen die Vereinsfarben). */
export const SEAT_COLORS: { id: string; name: string; hex?: string }[] = [
  { id: 'club', name: 'Vereinsfarbe' }, { id: 'club2', name: 'Zweitfarbe' },
  { id: 'red', name: 'Rot', hex: '#b8352c' }, { id: 'claret', name: 'Weinrot', hex: '#7a1f2e' }, { id: 'orange', name: 'Orange', hex: '#d0682a' },
  { id: 'yellow', name: 'Gelb', hex: '#e2b62e' }, { id: 'green', name: 'Grün', hex: '#2f7d4a' }, { id: 'sky', name: 'Himmelblau', hex: '#5d9bd5' },
  { id: 'blue', name: 'Blau', hex: '#2a5caa' }, { id: 'navy', name: 'Dunkelblau', hex: '#1d2f55' }, { id: 'purple', name: 'Lila', hex: '#5c3d8f' },
  { id: 'white', name: 'Weiß', hex: '#ecebe6' }, { id: 'grey', name: 'Grau', hex: '#8d9196' }, { id: 'black', name: 'Schwarz', hex: '#25272a' },
];
/** Tribünen mit eigener Sitzfarbe (Kurven = alle vier Ecken). */
export const LOOK_SIDES: { id: BlockSide; name: string; short: string }[] = [
  { id: 'main', name: 'Haupttribüne', short: 'Haupt' }, { id: 'opposite', name: 'Gegentribüne', short: 'Gegen' }, { id: 'north', name: 'Nordtribüne', short: 'Nord' },
  { id: 'south', name: 'Südtribüne', short: 'Süd' }, { id: 'curve', name: 'Kurven', short: 'Kurven' },
];
export const TEXT_SIDES: { id: 'main' | 'opposite'; name: string }[] = [{ id: 'main', name: 'Haupttribüne' }, { id: 'opposite', name: 'Gegentribüne' }];

/** Farbe einer Kennung; unbekannt = Vereinsfarbe. */
export function seatHex(id: string | undefined, colors: { primary: string; secondary: string }): string {
  if (!id || id === 'club') return colors.primary;
  if (id === 'club2') return colors.secondary;
  return SEAT_COLORS.find((c) => c.id === id)?.hex ?? (/^#[0-9a-f]{6}$/i.test(id) ? id : colors.primary);
}

/** Fertige Farben für das 3D-Modell (stadium3d/palette.ts SeatLook). Schrift ohne Farbe: Zweitfarbe. */
export function resolveLook(look: StadiumLook | undefined, colors: { primary: string; secondary: string }) {
  if (!look) return undefined;
  const sides: Partial<Record<BlockSide, string>> = {};
  for (const [k, v] of Object.entries(look.seats ?? {})) if (v) sides[k as BlockSide] = seatHex(v, colors);
  const text: Partial<Record<'main' | 'opposite', { text: string; color: string }>> = {};
  for (const [k, v] of Object.entries(look.text ?? {})) if (v?.text?.trim()) text[k as 'main' | 'opposite'] = { text: v.text, color: seatHex(v.color ?? 'club2', colors) };
  return { sides, text };
}

/** Gestaltung des Stadions: eigene Wahl, sonst Voreinstellung aus dem Datensatz (Heimatland, Deutschland auch DDR-IDs). */
export function stadiumLookOf(st: Stadium, cc: string, clubId: string): StadiumLook | undefined {
  if (st.look) return st.look;
  return (realClub(cc, clubId) ?? (cc === 'ger' ? realClub('gdr', clubId) : undefined))?.look;
}

/** Warum ein Schriftzug auf dieser Tribüne nicht geht (null = geht). */
export function textBlocked(blocks: StadiumBlock[], side: 'main' | 'opposite'): string | null {
  const own = blocks.filter((b) => BLOCK_SIDE[b.id] === side);
  if (own.length < 3 || own.some((b) => !b.tiers.length)) return 'Die Tribüne braucht über die ganze Länge mindestens einen Rang.';
  if (own.some((b) => b.tiers.some((t) => t.seat === 'steh'))) return 'Schriftzüge gehen nur in Sitzplätzen – die Tribüne hat Stehplätze.';
  return null;
}

export { TEXT_MAX, cleanText, textRaster } from './seatFont';
