// =============================================================================
// STADION-BAUREGELN (eigener Verein, Wunsch Pascal 12/2026 – Grundlage der 3D-Ansicht)
// -----------------------------------------------------------------------------
// • Jeder Rang hat vier feste Größen (8, 16, 26, 36 Reihen) statt frei wählbarer
//   Reihen – Tribünen sind nie um wenige Reihen ungleich hoch.
// • Gebaut wird je Tribüne (Haupttribüne, Gegengerade, Nord, Süd): alle Blöcke
//   einer Tribüne haben dieselben Ränge in derselben Größe. Platzart, Dach, Logen
//   und Platzangebot bleiben je Block wählbar.
// • Ein weiterer Rang ist erst möglich, wenn der Rang darunter Größe 3 oder 4 hat.
// • Ecken kennen drei Zustände: offen (kein Rang), niedrig (so hoch wie die
//   niedrigere Nachbartribüne), voll (so hoch wie die höhere). Eine Ecke ist nie
//   höher als ihre Nachbarn.
// • Logenband: Logen und VIP-Bereich liegen als Band zwischen Unter- und
//   Mittelrang; hat ein Block der Tribüne eines, beginnt der Mittelrang der ganzen
//   Tribüne höher (`loungeBand`, für die Darstellung).
// • Platzangebot je Rang (`StadiumTier.space`): eng +10 % Plätze, großzügig −10 %
//   (Kapazität in engine/stadiumBlocks.ts, Komfort in engine/stadiumStandard.ts).
// • `fitStructure` bringt beliebige Blöcke auf diese Regeln und trifft dabei eine
//   Zielkapazität so gut wie möglich (Einführung, Neubau, alte Spielstände).
// Reine Rechenlogik. Spielablauf: game/stadiumGame.ts.
// =============================================================================
import type { BlockId, BlockSide, SeatType, StadiumBlock, StadiumTier } from '../types';
import { BLOCK_NAME, BLOCK_SIDE, SIDE_NAME, TIER_NAME, blocksCapacity } from './stadiumBlocks';

/** Reihen der vier Ausbaugrößen eines Rangs. */
export const SIZE_ROWS = [8, 16, 26, 36];
/** Ab dieser Reihenzahl (Größe 3) trägt ein Rang einen weiteren. */
export const UNLOCK_ROWS = SIZE_ROWS[2];
export const MAX_TIERS = 3;
export type StandSide = Exclude<BlockSide, 'curve'>;
export const STAND_SIDES: StandSide[] = ['main', 'opposite', 'north', 'south'];
export const CORNER_IDS: BlockId[] = ['curve_nw', 'curve_ne', 'curve_sw', 'curve_se'];
/** Nachbartribünen einer Ecke (Haupttribüne = West, Gegengerade = Ost). */
export const CORNER_SIDES: Partial<Record<BlockId, [StandSide, StandSide]>> = {
  curve_nw: ['main', 'north'], curve_ne: ['opposite', 'north'], curve_sw: ['main', 'south'], curve_se: ['opposite', 'south'],
};
export type CornerState = 'open' | 'low' | 'full';
export const CORNER_NAME: Record<CornerState, string> = { open: 'Offen', low: 'Niedrig', full: 'Voll' };
export type SpaceKind = 'tight' | 'normal' | 'wide';
export const SPACE_NAME: Record<SpaceKind, string> = { tight: 'Eng', normal: 'Normal', wide: 'Großzügig' };
/** Plätze je Reihe gegenüber dem normalen Platzangebot. */
export const SPACE_FACTOR: Record<SpaceKind, number> = { tight: 1.1, normal: 1, wide: 0.9 };
export const spaceOf = (t: Pick<StadiumTier, 'space'>): SpaceKind => t.space ?? 'normal';

/** Ausbaugröße 1–4 einer Reihenzahl (0 = kein Rang); krumme Reihen alter Spielstände zählen zur nächsten Größe. */
export function sizeOf(rows: number): number {
  if (rows <= 0) return 0;
  let best = 0;
  for (let i = 1; i < SIZE_ROWS.length; i++) if (Math.abs(SIZE_ROWS[i] - rows) < Math.abs(SIZE_ROWS[best] - rows)) best = i;
  return best + 1;
}
const isSize = (rows: number) => SIZE_ROWS.includes(rows);
const rowsOf = (b: StadiumBlock | undefined): number[] => (b ? b.tiers.map((t) => t.rows) : []);
const sameRows = (a: number[], b: number[]) => a.length === b.length && a.every((r, i) => r === b[i]);
const sum = (a: number[]) => a.reduce((s, v) => s + v, 0);

/** Reihen je Rang einer Tribüne (erster Block der Seite). */
export function standRows(blocks: StadiumBlock[], side: StandSide): number[] {
  return rowsOf(blocks.find((b) => BLOCK_SIDE[b.id] === side));
}
/** Reihen je Rang einer Ecke im gewünschten Zustand, aus den Reihen der beiden Nachbartribünen. */
export function cornerRows(state: CornerState, a: number[], b: number[]): number[] {
  if (state === 'open') return [];
  if (state === 'low') return Array.from({ length: Math.min(a.length, b.length) }, (_, i) => Math.min(a[i], b[i]));
  return Array.from({ length: Math.max(a.length, b.length) }, (_, i) => Math.max(a[i] ?? 0, b[i] ?? 0));
}
const neighbours = (blocks: StadiumBlock[], id: BlockId): [number[], number[]] => {
  const [s1, s2] = CORNER_SIDES[id]!;
  return [standRows(blocks, s1), standRows(blocks, s2)];
};
/** Zustand einer Ecke; `own` = eigene Höhe aus früheren Umbauten (weder niedrig noch voll). */
export function cornerState(blocks: StadiumBlock[], id: BlockId): CornerState | 'own' {
  const rows = rowsOf(blocks.find((b) => b.id === id));
  if (!rows.length) return 'open';
  const [a, b] = neighbours(blocks, id);
  if (sameRows(rows, cornerRows('full', a, b))) return 'full';
  if (sameRows(rows, cornerRows('low', a, b))) return 'low';
  return 'own';
}
/** Logenband der Tribüne: ein Block mit Logen oder VIP-Bereich hebt den Mittelrang der ganzen Tribüne an. */
export const loungeBand = (blocks: StadiumBlock[], side: BlockSide): boolean => blocks.some((b) => BLOCK_SIDE[b.id] === side && (b.lounges > 0 || b.vip));

/** Fehler in den Rängen eines Blocks: feste Größen, Rangfreigabe, Mindestbestand der Haupttribüne. */
export function tierErrors(b: StadiumBlock): string[] {
  const errors: string[] = [];
  const corner = BLOCK_SIDE[b.id] === 'curve';
  if (!b.tiers.length && BLOCK_SIDE[b.id] === 'main') errors.push('Die Haupttribüne braucht mindestens einen Rang.');
  if (b.tiers.length > MAX_TIERS) errors.push('Höchstens drei Ränge.');
  if (b.tiers.some((t) => !isSize(t.rows))) errors.push(`Ein Rang hat ${SIZE_ROWS.slice(0, -1).join(', ')} oder ${SIZE_ROWS[SIZE_ROWS.length - 1]} Reihen.`);
  if (!corner) for (let i = 1; i < b.tiers.length; i++) {
    if (b.tiers[i - 1].rows < UNLOCK_ROWS) errors.push(`Der ${TIER_NAME[i]} ist erst möglich, wenn der ${TIER_NAME[i - 1]} Größe 3 oder 4 hat.`);
  }
  if (!b.tiers.length && (b.lounges > 0 || b.vip || b.roof !== 'none')) errors.push('Ohne Rang gibt es weder Dach noch Logen oder VIP-Bereich.');
  return errors;
}
/** Fehler im Zusammenspiel der Blöcke: gleich hohe Blöcke je Tribüne, Ecken nicht höher als die Nachbarn. */
export function structureErrors(blocks: StadiumBlock[]): string[] {
  const errors: string[] = [];
  for (const side of STAND_SIDES) {
    const rows = standRows(blocks, side);
    if (blocks.some((b) => BLOCK_SIDE[b.id] === side && !sameRows(rowsOf(b), rows))) errors.push(`Die Blöcke der ${SIDE_NAME[side]} müssen gleich hoch sein – plane die ganze Tribüne.`);
  }
  for (const id of CORNER_IDS) {
    const b = blocks.find((x) => x.id === id);
    if (!b) continue;
    const full = cornerRows('full', ...neighbours(blocks, id));
    if (b.tiers.length > full.length || b.tiers.some((t, i) => t.rows > full[i])) errors.push(`Die ${BLOCK_NAME[id]} darf nicht höher sein als ihre Nachbartribünen.`);
  }
  return errors;
}

const copy = <T,>(v: T): T => JSON.parse(JSON.stringify(v));
/** Block mit neuen Reihen je Rang; Platzart und Platzangebot bleiben, neue Ränge übernehmen sie von `from` bzw. `seat`. */
export function withRows(b: StadiumBlock, rows: number[], seat: SeatType, from?: StadiumBlock): StadiumBlock {
  const tiers: StadiumTier[] = rows.map((r, i) => ({ ...(b.tiers[i] ?? from?.tiers[i] ?? { seat }), rows: r }));
  const out: StadiumBlock = { ...copy(b), tiers };
  if (!tiers.length) { out.roof = 'none'; out.lounges = 0; out.vip = false; out.scoreboard = false; }
  return out;
}
/** Ecke im gewünschten Zustand (Nachbarn aus `blocks`). */
export function cornerBlock(blocks: StadiumBlock[], id: BlockId, state: CornerState, seat: SeatType, from?: StadiumBlock): StadiumBlock {
  const b = blocks.find((x) => x.id === id)!;
  return withRows(b, cornerRows(state, ...neighbours(blocks, id)), seat, from);
}
/** Alle Blöcke einer Tribüne auf die Ränge von `draft` bringen (Platzart je Block bleibt, neue Ränge wie im Entwurf). */
export function standTargets(blocks: StadiumBlock[], draft: StadiumBlock): StadiumBlock[] {
  const side = BLOCK_SIDE[draft.id];
  const rows = rowsOf(draft);
  const last = draft.tiers[draft.tiers.length - 1]?.seat ?? 'steh';
  return blocks.filter((b) => BLOCK_SIDE[b.id] === side).map((b) => (b.id === draft.id ? copy(draft) : sameRows(rowsOf(b), rows) ? copy(b) : withRows(b, rows, last, draft)));
}
/** Ecken, die höher sind als ihre Nachbartribünen, auf deren Höhe kürzen (nur die geänderten Ecken). */
export function clipCorners(blocks: StadiumBlock[]): StadiumBlock[] {
  const out: StadiumBlock[] = [];
  for (const id of CORNER_IDS) {
    const b = blocks.find((x) => x.id === id);
    if (!b) continue;
    const full = cornerRows('full', ...neighbours(blocks, id));
    const rows = rowsOf(b).slice(0, full.length).map((r, i) => Math.min(r, full[i]));
    if (!sameRows(rows, rowsOf(b))) out.push(withRows(b, rows, 'steh'));
  }
  return out;
}

// ----------------------------------------------------------------------------- Anpassen an eine Zielkapazität
interface Shape { rows: Record<StandSide, number[]>; corners: CornerState[] }
const toSizes = (rows: number[]) => rows.map(sizeOf);
const fromSizes = (s: number[]) => s.map((v) => SIZE_ROWS[v - 1]);
/** Größen einer Tribüne gültig machen: Ränge unter einem weiteren Rang haben mindestens Größe 3. */
function repair(s: number[], main: boolean): number[] {
  const out = s.filter((v) => v > 0).slice(0, MAX_TIERS);
  for (let i = 0; i < out.length - 1; i++) out[i] = Math.max(out[i], 3);
  return !out.length && main ? [1] : out;
}
/** Nachbar-Formen einer Tribüne: eine Größe mehr oder weniger je Rang, Rang dazu, oberster Rang weg. */
function standMoves(s: number[], main: boolean): number[][] {
  const out: number[][] = [];
  s.forEach((v, i) => {
    if (v < 4) out.push(s.map((x, k) => (k === i ? x + 1 : x)));
    const last = i === s.length - 1;
    if (v > 1 && (last || v - 1 >= 3)) out.push(s.map((x, k) => (k === i ? x - 1 : x)));
    if (v === 1 && last && (i > 0 || !main)) out.push(s.slice(0, -1));
  });
  if (s.length < MAX_TIERS && (!s.length || s[s.length - 1] >= 3)) out.push([...s, 1]);
  return out;
}

/**
 * Blöcke auf die Bauregeln bringen und dabei die Kapazität `target` möglichst genau treffen (verändert `blocks`).
 * Ausgangspunkt sind die heutigen Reihen (auf die nächste Größe gerundet); von dort wird Schritt für Schritt die
 * Form gesucht, die der Zielkapazität am nächsten kommt und Nord/Süd bzw. die Geraden nicht unnötig ungleich macht.
 * Neue Ränge bekommen die Platzart aus `seatFor`.
 */
export function fitStructure(blocks: StadiumBlock[], target: number, seatFor: (b: StadiumBlock) => SeatType): void {
  const first = (side: BlockSide) => blocks.filter((b) => BLOCK_SIDE[b.id] === side);
  const init: Shape = { rows: {} as Record<StandSide, number[]>, corners: [] };
  for (const side of STAND_SIDES) {
    const bs = first(side);
    const n = Math.max(0, ...bs.map((b) => b.tiers.length));
    const avg = Array.from({ length: n }, (_, i) => { const r = bs.filter((b) => b.tiers[i]).map((b) => b.tiers[i].rows); return r.length * 2 >= bs.length ? sum(r) / r.length : 0; });
    init.rows[side] = fromSizes(repair(toSizes(avg), side === 'main'));
  }
  init.corners = CORNER_IDS.map((id) => {
    const b = blocks.find((x) => x.id === id);
    const have = sum(rowsOf(b));
    if (!have) return 'open';
    const [s1, s2] = CORNER_SIDES[id]!;
    const lo = sum(cornerRows('low', init.rows[s1], init.rows[s2])), hi = sum(cornerRows('full', init.rows[s1], init.rows[s2]));
    return have * 2 >= lo + hi ? 'full' : 'low';
  });
  const seatOf = (b: StadiumBlock): SeatType => (b.tiers.length ? seatFor(b) : first(CORNER_SIDES[b.id]?.[1] ?? BLOCK_SIDE[b.id]).find((x) => x.tiers.length)?.tiers[0].seat ?? 'steh');
  const build = (sh: Shape): StadiumBlock[] => blocks.map((b) => {
    const side = BLOCK_SIDE[b.id];
    if (side !== 'curve') return withRows(b, sh.rows[side], seatOf(b));
    const [s1, s2] = CORNER_SIDES[b.id]!;
    return withRows(b, cornerRows(sh.corners[CORNER_IDS.indexOf(b.id)], sh.rows[s1], sh.rows[s2]), seatOf(b));
  });
  const initTotal = (sh: Shape) => STAND_SIDES.reduce((s, sd) => s + Math.abs(sum(sh.rows[sd]) - sum(init.rows[sd])), 0);
  const cost = (sh: Shape): number => {
    const cap = blocksCapacity(build(sh));
    const r = sh.rows;
    const uneven = Math.abs(sum(r.north) - sum(r.south)) + 0.5 * Math.abs(sum(r.main) - sum(r.opposite));
    const mixed = new Set(sh.corners).size - 1;
    return Math.abs(cap - target) / Math.max(1, target) + 0.0015 * uneven + 0.004 * mixed + 0.0001 * initTotal(sh);
  };
  let cur = init, curCost = cost(cur);
  for (let step = 0; step < 200; step++) {
    let best: Shape | null = null, bestCost = curCost - 1e-6;
    const tryShape = (sh: Shape) => { const c = cost(sh); if (c < bestCost) { best = sh; bestCost = c; } };
    for (const side of STAND_SIDES) {
      for (const s of standMoves(toSizes(cur.rows[side]), side === 'main')) tryShape({ rows: { ...cur.rows, [side]: fromSizes(s) }, corners: cur.corners });
    }
    for (const st of ['open', 'low', 'full'] as CornerState[]) {
      if (cur.corners.some((c) => c !== st)) tryShape({ rows: cur.rows, corners: cur.corners.map(() => st) });
      cur.corners.forEach((c, i) => { if (c !== st) tryShape({ rows: cur.rows, corners: cur.corners.map((x, k) => (k === i ? st : x)) }); });
    }
    if (!best) break;
    cur = best; curCost = bestCost;
  }
  build(cur).forEach((nb, i) => { blocks[i] = nb; });
}

/**
 * Neubau aus einem Guss (Wunsch Pascal 13.12.2026: die Tribünen eines Neubaus sehen gleich aus): alle vier Tribünen
 * bekommen dieselben Ränge und alle Ecken denselben Zustand; gewählt wird die Form, die `target` am nächsten kommt.
 * Nur wenn das um mehr als rund 1,5 % genauer ist, dürfen die Geraden eine Größe von den Hintertor-Tribünen abweichen
 * (Haupttribüne = Gegengerade, Nord = Süd bleibt immer). Verändert `blocks`; neue Ränge bekommen `seatFor`.
 */
export function fitUniform(blocks: StadiumBlock[], target: number, seatFor: (b: StadiumBlock) => SeatType): void {
  const shapes: number[][] = [];
  for (let a = 1; a <= 4; a++) shapes.push([a]);
  for (const a of [3, 4]) for (let b = 1; b <= 4; b++) shapes.push([a, b]);
  for (const a of [3, 4]) for (const b of [3, 4]) for (let c = 1; c <= 4; c++) shapes.push([a, b, c]);
  const build = (long: number[], end: number[], corner: CornerState): StadiumBlock[] => blocks.map((b) => {
    const side = BLOCK_SIDE[b.id], rl = fromSizes(long), re = fromSizes(end);
    const rows = side === 'curve' ? cornerRows(corner, rl, re) : side === 'main' || side === 'opposite' ? rl : re;
    return withRows(b, rows, seatFor(b));
  });
  let best: StadiumBlock[] | null = null, bestCost = Infinity;
  for (const long of shapes) for (const end of shapes) {
    const same = long.length === end.length && long.every((v, i) => v === end[i]);
    // ungleich nur bei gleicher Rangzahl und höchstens einer Größe Unterschied im obersten Rang
    if (!same && (long.length !== end.length || long.slice(0, -1).some((v, i) => v !== end[i]) || Math.abs(long[long.length - 1] - end[end.length - 1]) > 1)) continue;
    for (const [corner, pen] of [['full', 0], ['low', 0.012], ['open', 0.03]] as [CornerState, number][]) {
      const out = build(long, end, corner);
      const c = Math.abs(blocksCapacity(out) - target) / Math.max(1, target) + pen + (same ? 0 : 0.015);
      if (c < bestCost) { best = out; bestCost = c; }
    }
  }
  best?.forEach((nb, i) => { blocks[i] = nb; });
}

/** Entspricht das Stadion den Bauregeln? (alte Spielstände: freie Reihen, ungleich hohe Blöcke) */
export function followsRules(blocks: StadiumBlock[]): boolean {
  return !structureErrors(blocks).length && blocks.every((b) => !tierErrors(b).length);
}
