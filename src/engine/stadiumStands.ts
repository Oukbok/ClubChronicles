// =============================================================================
// STADION – PLANEN JE TRIBÜNE (Planer 12/2026, Wunsch Pascal: der Ausbau je
// Block war zu fummelig). Geplant wird in fünf Teilen: Haupttribüne,
// Gegengerade, Nord- und Südtribüne und die vier Ecken zusammen. Jede Tribüne
// hat EINE Größe auf einer festen Leiter (kein Rang … drei volle Ränge), eine
// Platzart für den Unterrang und eine für die Ränge darüber, Platzangebot,
// Dach, VIP-Bereich, Logen und Stil. Alle Funktionen hier nehmen die 14 Blöcke
// und geben neue 14 Blöcke zurück – Kosten, Bauzeit und Genehmigung rechnet
// weiter engine/stadiumBlocks.ts über den Entwurf (views/club/stadium/planModel.ts).
// =============================================================================
import type { BlockId, RoofType, SeatType, StadiumBlock } from '../types';
import { BLOCK_SIDE, blockCapacity, blocksCapacity, seatAvailable, sideBlocks, vipAllowed } from './stadiumBlocks';
import { CORNER_IDS, CornerState, SpaceKind, STAND_SIDES, StandSide, cornerBlock, cornerState, clipCorners, spaceOf, withRows } from './stadiumRules';
import { loungeLimit } from './stadiumStandard';

export type StandKey = StandSide | 'corners';
export const STAND_KEYS: StandKey[] = ['main', 'opposite', 'north', 'south', 'corners'];
export const STAND_LABEL: Record<StandKey, string> = { main: 'Haupttribüne', opposite: 'Gegengerade', north: 'Nordtribüne', south: 'Südtribüne', corners: 'Kurven' };
/** Tribüne (oder „Ecken“) eines Blocks. */
export const standOf = (id: BlockId): StandKey => (BLOCK_SIDE[id] === 'curve' ? 'corners' : BLOCK_SIDE[id] as StandSide);

/** Größenleiter einer Tribüne: Reihen je Rang. Ein weiterer Rang beginnt erst, wenn der darunter voll ausgebaut ist. */
export const LADDER: number[][] = [[], [8], [16], [26], [36], [36, 8], [36, 16], [36, 26], [36, 36], [36, 36, 8], [36, 36, 16], [36, 36, 26], [36, 36, 36]];
export const LADDER_MAX = LADDER.length - 1;
const sum = (a: number[]) => a.reduce((s, v) => s + v, 0);
const copy = <T,>(v: T): T => JSON.parse(JSON.stringify(v));
/** Stufe auf der Leiter; `exact` = die Reihen stehen genau so auf der Leiter (sonst die nächstliegende Stufe). */
export function ladderStep(rows: number[]): { step: number; exact: boolean } {
  const hit = LADDER.findIndex((l) => l.length === rows.length && l.every((r, i) => r === rows[i]));
  if (hit >= 0) return { step: hit, exact: true };
  let best = 0;
  LADDER.forEach((l, i) => { if (Math.abs(sum(l) - sum(rows)) < Math.abs(sum(LADDER[best]) - sum(rows))) best = i; });
  return { step: best, exact: false };
}
export const stepName = (step: number): string => (step === 0 ? 'keine Tribüne' : `${LADDER[step].length === 1 ? 'ein Rang' : LADDER[step].length === 2 ? 'zwei Ränge' : 'drei Ränge'} · ${sum(LADDER[step])} Reihen`);

export type VipLevel = 'none' | 'mid' | 'all';
export interface StandState {
  key: StandSide; ids: BlockId[];
  rows: number[]; step: number; exact: boolean; minStep: number;
  lower: SeatType | null; upper: SeatType | null; space: SpaceKind; roof: RoofType;
  /** Platzart je Rang (unten zuerst), Wunsch Pascal 14.12.2026: jeder Rang einzeln wählbar. */
  seats: SeatType[];
  vip: VipLevel; lounges: number; maxLounges: number; canLounge: boolean;
  capacity: number;
}
/** Übliche Sitzart eines Jahres (für neue Ränge). */
export const defaultSeat = (year: number): SeatType => (year >= 1985 ? 'schale' : 'bank');
const by = (blocks: StadiumBlock[], id: BlockId) => blocks.find((b) => b.id === id)!;
const mid = (side: StandSide): BlockId => (side === 'main' ? 'main_m' : side === 'opposite' ? 'opp_m' : sideBlocks(side)[0]);
/** Reihenfolge, in der Logen auf die Blöcke einer Tribüne verteilt werden: Mitte zuerst. */
const loungeOrder = (side: StandSide): BlockId[] => { const ids = sideBlocks(side), m = mid(side); return [m, ...ids.filter((i) => i !== m)]; };

export function standState(blocks: StadiumBlock[], side: StandSide, built: number | undefined): StandState {
  const ids = sideBlocks(side), first = by(blocks, ids[0]), m = by(blocks, mid(side));
  const rows = first.tiers.map((t) => t.rows);
  const vipN = ids.filter((id) => by(blocks, id).vip).length;
  return {
    key: side, ids, rows, ...ladderStep(rows), minStep: side === 'main' ? 1 : 0,
    lower: m.tiers[0]?.seat ?? null, upper: m.tiers.length > 1 ? m.tiers[1].seat : null, seats: m.tiers.map((t) => t.seat),
    space: m.tiers[0] ? spaceOf(m.tiers[0]) : 'normal', roof: m.roof,
    vip: vipN === 0 ? 'none' : vipN === ids.length ? 'all' : 'mid',
    lounges: ids.reduce((s, id) => s + by(blocks, id).lounges, 0), maxLounges: ids.reduce((s, id) => s + loungeLimit(id, built), 0),
    canLounge: rows.length >= 2 || m.roof === 'full',
    capacity: ids.reduce((s, id) => s + blockCapacity(by(blocks, id)), 0),
  };
}

/** Aufräumen nach einer Änderung: ohne Rang kein Dach, VIP oder Logen; Logen brauchen zwei Ränge oder ein volles Dach. */
function tidy(blocks: StadiumBlock[]): StadiumBlock[] {
  return blocks.map((b) => {
    if (!b.tiers.length) return b.roof === 'none' && !b.vip && !b.lounges ? b : { ...b, roof: 'none' as RoofType, vip: false, lounges: 0, scoreboard: false };
    if (b.lounges > 0 && b.tiers.length < 2 && b.roof !== 'full') return { ...b, lounges: 0 };
    return b;
  });
}
const put = (blocks: StadiumBlock[], changed: StadiumBlock[]): StadiumBlock[] => blocks.map((b) => changed.find((c) => c.id === b.id) ?? b);
/** Ecken nach einem Tribünen-Umbau im alten Zustand halten (offen bleibt offen, niedrig niedrig, voll voll). */
function keepCorners(before: StadiumBlock[], after: StadiumBlock[], year: number): StadiumBlock[] {
  let out = after;
  for (const id of CORNER_IDS) {
    const st = cornerState(before, id);
    if (st === 'low' || st === 'full') out = put(out, [cornerBlock(out, id, st, by(before, id).tiers[0]?.seat ?? 'steh', by(before, id))]);
  }
  out = put(out, clipCorners(out));
  void year;
  return tidy(out);
}

/** Größe einer Tribüne auf eine Stufe der Leiter setzen. Neue Ränge bekommen die Platzart des obersten Rangs bzw. die übliche des Jahres. */
export function setStandStep(blocks: StadiumBlock[], side: StandSide, step: number, year: number): StadiumBlock[] {
  const rows = LADDER[Math.max(side === 'main' ? 1 : 0, Math.min(LADDER_MAX, step))];
  const next = put(blocks, sideBlocks(side).map((id) => {
    const b = by(blocks, id);
    const top = b.tiers[b.tiers.length - 1]?.seat;
    const fresh: SeatType = top && top !== 'steh' && top !== 'business' ? top : b.tiers.length ? defaultSeat(year) : side === 'north' || side === 'south' ? 'steh' : defaultSeat(year);
    const out = withRows(b, rows, fresh);
    // der erste Rang einer neuen Hintertor-Tribüne steht, alles darüber sitzt
    out.tiers = out.tiers.map((t, i) => (i > 0 && t.seat === 'steh' && !b.tiers[i] ? { ...t, seat: defaultSeat(year) } : t));
    return out;
  }));
  return keepCorners(blocks, next, year);
}
/** Platzart: `lower` = Unterrang, `upper` = alle Ränge darüber. */
export function setStandSeat(blocks: StadiumBlock[], side: StandSide, which: 'lower' | 'upper', seat: SeatType): StadiumBlock[] {
  return put(blocks, sideBlocks(side).map((id) => {
    const b = copy(by(blocks, id));
    // Business-Seats: nur ein Rang je Block – der mittlere; ein dritter Rang darüber behält seine Sitze
    b.tiers = b.tiers.map((t, i) => ((which === 'lower') !== (i === 0) ? t : seat === 'business' && i > 1 ? (t.seat === 'business' || t.seat === 'steh' ? { ...t, seat: 'schale' as SeatType } : t) : { ...t, seat }));
    return b;
  }));
}
/** Platzart eines Rangs (0 = Unterrang) auf der ganzen Tribüne. Business-Seats gibt es je Block nur in einem Rang
 *  über dem Unterrang: wer sie in einen anderen Rang legt, bekommt im alten Rang wieder Schalensitze. */
export function setStandTierSeat(blocks: StadiumBlock[], side: StandSide, tier: number, seat: SeatType): StadiumBlock[] {
  return put(blocks, sideBlocks(side).map((id) => {
    const b = copy(by(blocks, id));
    b.tiers = b.tiers.map((t, i) => (i === tier ? { ...t, seat } : seat === 'business' && t.seat === 'business' ? { ...t, seat: 'schale' as SeatType } : t));
    return b;
  }));
}
export function setStandSpace(blocks: StadiumBlock[], side: StandSide, space: SpaceKind): StadiumBlock[] {
  return put(blocks, sideBlocks(side).map((id) => {
    const b = copy(by(blocks, id));
    b.tiers = b.tiers.map((t) => { const n = { ...t }; if (space === 'normal') delete n.space; else n.space = space; return n; });
    return b;
  }));
}
export function setStandRoof(blocks: StadiumBlock[], side: StandSide, roof: RoofType): StadiumBlock[] {
  return tidy(put(blocks, sideBlocks(side).map((id) => ({ ...by(blocks, id), roof: by(blocks, id).tiers.length ? roof : 'none' }))));
}
/** VIP-Bereich: aus, nur der mittlere Block (Haupttribüne/Gegengerade) oder die ganze Tribüne. */
export function setStandVip(blocks: StadiumBlock[], side: StandSide, level: VipLevel): StadiumBlock[] {
  const m = mid(side);
  return put(blocks, sideBlocks(side).map((id) => ({ ...by(blocks, id), vip: vipAllowed(id) && by(blocks, id).tiers.length > 0 && (level === 'all' || (level === 'mid' && id === m)) })));
}
/** Logen der Tribüne: auf die Blöcke verteilt, Mitte zuerst, je Block höchstens das Limit des Baujahrs. */
export function setStandLounges(blocks: StadiumBlock[], side: StandSide, n: number, built: number | undefined): StadiumBlock[] {
  let left = Math.max(0, Math.round(n));
  const got: Partial<Record<BlockId, number>> = {};
  for (const id of loungeOrder(side)) { const k = Math.min(left, loungeLimit(id, built)); got[id] = k; left -= k; }
  return tidy(put(blocks, sideBlocks(side).map((id) => ({ ...by(blocks, id), lounges: got[id] ?? 0 }))));
}
/** Stil der Tribüne: Linie und Baujahr der Optik (engine/stadiumStyles.ts). */
export function setStandStyle(blocks: StadiumBlock[], key: StandKey, style: StadiumBlock['style'], look?: number): StadiumBlock[] {
  const ids = key === 'corners' ? CORNER_IDS : sideBlocks(key);
  return put(blocks, ids.map((id) => ({ ...by(blocks, id), style, ...(look != null ? { look } : {}) })));
}

/** Eine Tribüne (oder die Ecken) auf den heutigen Stand zurücksetzen. Ecken, die mit der Tribüne gewachsen waren,
 *  werden wieder auf die Höhe der Nachbarn gekürzt – sonst bliebe eine zu hohe Ecke stehen (Fehler „darf nicht höher sein“). */
export function resetStand(design: StadiumBlock[], current: StadiumBlock[], key: StandKey): StadiumBlock[] {
  const ids = key === 'corners' ? CORNER_IDS : sideBlocks(key);
  let out = design.map((b) => (ids.includes(b.id) ? current.find((c) => c.id === b.id) ?? b : b));
  if (key !== 'corners') out = put(out, clipCorners(out));
  return tidy(out);
}
export interface CornersState { state: CornerState | 'mixed'; seat: SeatType | null; roof: RoofType; capacity: number; built: number }
export function cornersState(blocks: StadiumBlock[]): CornersState {
  const sts = CORNER_IDS.map((id) => cornerState(blocks, id));
  const withTier = CORNER_IDS.map((id) => by(blocks, id)).filter((b) => b.tiers.length);
  return {
    state: sts.every((s) => s === sts[0]) && sts[0] !== 'own' ? sts[0] as CornerState : 'mixed',
    seat: withTier[0]?.tiers[0].seat ?? null, roof: withTier.some((b) => b.roof === 'full') ? 'full' : withTier.some((b) => b.roof === 'partial') ? 'partial' : 'none',
    capacity: CORNER_IDS.reduce((s, id) => s + blockCapacity(by(blocks, id)), 0), built: withTier.length,
  };
}
/** Alle vier Ecken: offen, niedrig (so hoch wie die niedrigere Nachbartribüne) oder voll (so hoch wie die höhere). */
export function setCorners(blocks: StadiumBlock[], state: CornerState, year: number): StadiumBlock[] {
  let out = blocks;
  for (const id of CORNER_IDS) {
    const old = by(blocks, id);
    out = put(out, [cornerBlock(out, id, state, old.tiers[0]?.seat ?? 'steh', old)]);
  }
  void year;
  return tidy(out);
}
export function setCornerSeat(blocks: StadiumBlock[], seat: SeatType): StadiumBlock[] {
  return put(blocks, CORNER_IDS.map((id) => { const b = copy(by(blocks, id)); b.tiers = b.tiers.map((t) => ({ ...t, seat })); return b; }));
}
/** Rang i aller vier Ecken (Auswahl „Ganzes Stadion“, Wunsch Pascal 15.12.2026: eine Wahl gilt auch für die Kurven).
 *  Komfort-/Business-Sitze gibt es in den Kurven nicht: dort werden es Schalensitze. Hat eine Kurve diesen Rang nicht, bleibt sie. */
export function setCornerTierSeat(blocks: StadiumBlock[], i: number, seat: SeatType): StadiumBlock[] {
  const s: SeatType = seat === 'komfort' || seat === 'business' ? 'schale' : seat;
  return put(blocks, CORNER_IDS.map((id) => {
    const b = copy(by(blocks, id));
    b.tiers = b.tiers.map((t, j) => (j === i ? { ...t, seat: s } : t));
    return b;
  }));
}
export function setCornerRoof(blocks: StadiumBlock[], roof: RoofType): StadiumBlock[] {
  return put(blocks, CORNER_IDS.map((id) => ({ ...by(blocks, id), roof: by(blocks, id).tiers.length ? roof : 'none' })));
}

/** Platzarten, die in diesem Jahr zur Wahl stehen (plus die, die schon verbaut ist). */
export function seatChoices(year: number, which: 'lower' | 'upper' | 'corner', side: StandKey, current: SeatType | null): SeatType[] {
  // Stehplätze in jedem Rang (Wunsch Pascal 14.12.2026: man muss alles mit Stehplätzen füllen können)
  const all: SeatType[] = which === 'upper' ? ['steh', 'bank', 'schale', 'komfort', 'business'] : which === 'corner' ? ['steh', 'bank', 'schale'] : ['steh', 'bank', 'schale', 'komfort'];
  const list = all.filter((s) => s === current || (seatAvailable(s, year) && (s !== 'business' || side === 'main' || side === 'opposite')));
  return current && !list.includes(current) ? [current, ...list] : list;
}

/**
 * Vorgabe für einen Neubau im Planer: aus einem Grundstadion (Platzarten, Dach, Stil stehen schon) ein rundes
 * Stadion mit möglichst genau `target` Plätzen. Alle vier Tribünen gleich groß oder die Hintertortribünen
 * höchstens zwei Stufen kleiner, Ecken geschlossen – so wirkt der Entwurf aus einem Guss statt hoher Ecken
 * neben flachen Tribünen. Gewählt wird die Kombination, die der Wunschzahl am nächsten kommt.
 */
export function templateBlocks(base: StadiumBlock[], target: number, year: number): StadiumBlock[] {
  let best = base, miss = Infinity;
  for (let side = 1; side <= LADDER_MAX; side++) {
    for (let end = Math.max(1, side - 2); end <= side; end++) {
      for (const corner of (end < side ? ['full', 'low'] : ['full']) as CornerState[]) {
        let b = base;
        for (const k of STAND_SIDES) b = setStandStep(b, k, k === 'main' || k === 'opposite' ? side : end, year);
        b = setCorners(b, corner, year);
        const d = Math.abs(blocksCapacity(b) - target) + (side - end) * 150 + (corner === 'low' ? 100 : 0);
        if (d < miss) { miss = d; best = b; }
      }
    }
  }
  return best;
}
