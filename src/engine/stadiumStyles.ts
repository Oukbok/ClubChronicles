// =============================================================================
// STADION-STILE (Wunsch Pascal 12/2026): fünf Stillinien, die sich über fünf
// Epochen weiterentwickeln (bis 1987, ab 1988, ab 2003, ab 2022, ab 2030) und in
// den 2030ern je in einem Vorzeigebau enden. Rein optisch – keine Wirkung auf
// Komfort, Haltbarkeit oder Plätze. Die Linie steht je Block in
// `StadiumBlock.style`, die Epoche folgt aus `StadiumBlock.look` (Jahr der
// Bauweise, engine/stadiumStandard.ts). Fehlt die Linie (alte Spielstände),
// gilt die Linie, die zur bisherigen Bauweise der Epoche passt.
// Darstellung: src/stadium3d/styleParts.ts. Reine Rechenlogik.
// =============================================================================
import type { Stadium, StadiumBlock } from '../types';
import { blockCapacity } from './stadiumBlocks';

export type StyleLine = 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G' | 'H';
export const STYLE_LINES: { id: StyleLine; name: string }[] = [
  { id: 'A', name: 'Backstein & Giebel' }, { id: 'B', name: 'Sichtbeton' }, { id: 'C', name: 'Stahl' },
  { id: 'D', name: 'Geschwungene Schale' }, { id: 'E', name: 'Glaskasten' },
  { id: 'F', name: 'Holzbau' }, { id: 'G', name: 'Faltwerk' }, { id: 'H', name: 'Raumfachwerk & Glas' },
];
/**
 * Die Linien F bis H gibt es erst ab der Epoche 2022 (Wahl Pascal 15.12.2026: je acht Stadien für „ab 2022“ und
 * die 2030er). Für ältere Epochen tragen sie die Ausprägung einer verwandten Linie (A, C, E).
 */
export const LATE_LINES_FROM = 3;
/** Wählbare Linien einer Epoche; `keep` bleibt in der Liste, auch wenn es sie dort sonst nicht gäbe. */
export function styleLinesFor(epoch: number, keep?: StyleLine | null): StyleLine[] {
  return STYLE_LINES.map((l) => l.id).filter((id) => epoch >= LATE_LINES_FROM || id <= 'E' || id === keep);
}
/** Beginn der fünf Epochen. */
export const STYLE_EPOCHS = [0, 1988, 2003, 2022, 2030];
export const EPOCH_NAME = ['bis 1987', 'ab 1988', 'ab 2003', 'ab 2022', '2030er'];
/** Ausprägung je Linie und Epoche. */
export const STYLE_TEXT: Record<StyleLine, string[]> = {
  A: ['Giebeldach auf Stützen, Ziegelwände', 'Weißes Raumfachwerk, Ziegelsockel mit Bögen', 'Ziegelsockel mit Bögen, Glasband', 'Geschlossener Ring, dunkles Dach', 'Holzring mit Gründach'],
  B: ['Betonschüssel mit auskragendem Dach', 'Schräge Betonrippen', 'Wellendach über Lamellen', 'Weiße Lamellenhülle', 'V-Stützen, Betonband, Gründach'],
  C: ['Stahlfachwerk über dem Dach, Blechwände in Vereinsfarbe', 'Pylonen mit Abspannung, Blechwände in Vereinsfarbe', 'Hohe Masten tragen das Dach', 'Seilnetzdach, Glasfassade', 'Gefaltetes Stahldach, Rautengitter'],
  D: ['Erdwall, Tribüne mit Ziegeldach', 'Dach am Stahlbogen, Putzfassade mit Stufengiebeln', 'Runde weiße Hülle', 'Hülle mit Membranring', 'Geschwungene Dachkante'],
  E: ['Tonnendächer aus Blech, Wände in Vereinsfarbe', 'Treppentürme aus Beton, Trägerrost über dem Dach', 'Stahlbögen über Glasfassade', 'Lamellenfassade', 'Medienfassade mit Leuchtbändern'],
  F: ['Giebeldach auf Stützen, Ziegelwände', 'Weißes Raumfachwerk, Ziegelsockel mit Bögen', 'Ziegelsockel mit Bögen, Glasband', 'Holzlamellen und Gründach', 'Holzlamellen, gewelltes Solardach'],
  G: ['Stahlfachwerk über dem Dach, Blechwände in Vereinsfarbe', 'Pylonen mit Abspannung, Blechwände in Vereinsfarbe', 'Hohe Masten tragen das Dach', 'Faltdach über Rautengitter', 'Kristalldach über Leuchtbändern'],
  H: ['Tonnendächer aus Blech, Wände in Vereinsfarbe', 'Treppentürme aus Beton, Trägerrost über dem Dach', 'Stahlbögen über Glasfassade', 'Weißes Raumfachwerk über Glas', 'Gefaltetes Solardach über Glas'],
};
/** Linie, die zur früheren Bauweise einer Epoche passt (alte Spielstände, KI). */
const DEFAULT_LINE: StyleLine[] = ['B', 'C', 'E', 'E', 'E'];

/** Epoche (0–4) eines Jahres. */
export function epochOf(year: number): number {
  let e = 0;
  STYLE_EPOCHS.forEach((from, i) => { if (year >= from) e = i; });
  return e;
}
export interface BlockStyle { line: StyleLine; epoch: number }
/** Stil eines Blocks. */
export function blockStyle(b: Pick<StadiumBlock, 'look' | 'style'>, st: Pick<Stadium, 'built'>): BlockStyle {
  const epoch = epochOf(b.look ?? st.built ?? 1960);
  return { line: b.style ?? DEFAULT_LINE[epoch], epoch };
}
/** Kurzform für das 3D-Modell, z. B. „C3“. */
export const styleKey = (s: BlockStyle): string => `${s.line}${s.epoch}`;
export const styleName = (s: BlockStyle): string => `${STYLE_LINES.find((l) => l.id === s.line)!.name} · ${EPOCH_NAME[s.epoch]}`;
/** Vorherrschender Stil des Stadions (nach Plätzen). */
export function stadiumStyle(st: Pick<Stadium, 'built' | 'blocks'>): BlockStyle {
  const w = new Map<string, { s: BlockStyle; n: number }>();
  for (const b of st.blocks ?? []) {
    const s = blockStyle(b, st), k = styleKey(s);
    w.set(k, { s, n: (w.get(k)?.n ?? 0) + blockCapacity(b) });
  }
  let best: { s: BlockStyle; n: number } | undefined;
  for (const v of w.values()) if (!best || v.n > best.n) best = v;
  return best?.s ?? blockStyle({}, st);
}
/**
 * Wählbare Epochen beim Umbau eines Blocks: die aktuelle und jede ältere, von der noch ein Teil steht
 * (Regel Pascal: alte Stile nur, solange noch Teile aus der alten Epoche stehen).
 */
export function epochChoices(st: Pick<Stadium, 'built' | 'blocks'>, year: number): number[] {
  const now = epochOf(year);
  const old = (st.blocks ?? []).filter((b) => b.tiers.length).map((b) => blockStyle(b, st).epoch).filter((e) => e < now);
  return [...new Set([...old, now])].sort((a, b) => a - b);
}
/** Alle Epochen bis heute (Wunsch Pascal 15.12.2026: Stil jeder früheren Bauzeit wählbar, auch beim Neubau). */
export function allEpochsUntil(year: number, keep?: number | null): number[] {
  const now = epochOf(year);
  return [...new Set([...Array.from({ length: now + 1 }, (_, i) => i), ...(keep != null ? [keep] : [])])].sort((a, b) => a - b);
}
/** Jahr, das für eine Epoche steht (für `StadiumBlock.look`). */
export function epochYear(epoch: number, st: Pick<Stadium, 'built'>, year: number): number {
  if (epochOf(year) === epoch) return year;
  const b = st.built ?? 1960;
  return epochOf(b) === epoch ? b : Math.max(1950, STYLE_EPOCHS[epoch]);
}
