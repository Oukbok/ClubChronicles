// =============================================================================
// Aufstellung: Kaderliste links (Startelf / Ersatzbank / Reserve) mit Spalten
// und Sortierung je Abschnitt. Zeilen sind Ziehquelle und Ablageziel.
// Ansichten Übersicht/Leistung/Karriere: squadViews.tsx (Wunsch Pascal 12.12.2026). Keine Spalte
// „Eig.“: die Stärke steht in der Startelf für die aufgestellte Position, sonst für die volle Stärke.
// =============================================================================
import { YouthCallTag } from '../player/YouthCallTag';
import SuspensionCard from '../status/SuspensionCard';
import FaceThumb from '../FaceThumb';
import { PlayerCell } from '../playerList/PlayerListCells';
import { useState, type PointerEvent as RPE, type ReactNode } from 'react';
import type { Player, Position } from '../../types';
import { POSITION_NAMES_DE, positionSuitability } from '../../engine/positions';
import { vColor } from '../../ui/format';
import { NatFlagTip } from '../competition/CountryFlag';
import { viewCols, strengthCol, type Col, type SquadView } from './squadViews';
import { PosTag } from '../PosBadge';
import { fitProps, listFit } from './FitGlow';
import { CaptainMark } from './CaptainMark';

export interface ListRow { p: Player; pos: Position | null; slotId?: string; benchIndex?: number }

type SortKey = string;
const POS_ORDER: Position[] = ['TW', 'LIB', 'IV', 'RV', 'LV', 'DM', 'ZM', 'RM', 'LM', 'OM', 'RA', 'LA', 'HS', 'MS'];

const isOut = (p: Player) => p.availability !== 'available' || !!p.injury || p.suspensionMatches > 0;

export function rowSuit(r: ListRow): number {
  return positionSuitability(r.p, r.pos ?? r.p.naturalPosition);
}

/** Angezeigte Stärke: in der Startelf die Stärke auf der aufgestellten Position, auf Bank/Reserve
 *  die volle Stärke (Gesamtstärke) – rutscht beim Herausnehmen zurück (Wunsch Pascal 12.12.2026). */
export const rowStrength = (r: ListRow): number => (r.slotId && r.pos ? positionSuitability(r.p, r.pos) : r.p.overall);

function sortVal(r: ListRow, k: SortKey, idx: number, cols: Col[]): number | string {
  const p = r.p;
  if (k === 'name') return p.lastName;
  if (k === 'nr') return p.shirtNumber ?? 99;
  const c = cols.find((x) => x.k === k);
  if (c?.sort) return c.sort(r);
  return r.slotId || r.benchIndex != null ? idx : POS_ORDER.indexOf(p.naturalPosition) * 100 - p.overall / 100;
}

// Spalten nach dem Transfermarkt-Vorbild (Paket 5, Wunsch Pascal 12/2026): Spieler mit Gesicht,
// Name und darunter Rückennummer + Stammposition; Erklärung der Spaltenköpfe per title.
// Sortierung nach Nr./Name über die Spielerspalte (Klick sortiert nach Name).
const HEAD_COLS: Col[] = [
  { k: 'pos', label: 'Pos.', title: 'Position in der Aufstellung bzw. Stammposition', w: 'pl-w-slot', cell: () => null },
  { k: 'name', label: 'Spieler', title: 'Name (darunter Nationalität, Rückennummer und Stammposition)', w: 'pl-w-player', cell: () => null },
];

/** Abschnitt eines Ablageziels: Startelf (Slots/xi), Bank oder Reserve. */
const drop2kind = (k: string | null) => !k ? null : k.startsWith('slot:') || k === 'xi' ? 'xi' : k.startsWith('bench:') ? 'bench' : k === 'reserve' ? 'reserve' : null;

/** Unbesetzter Platz der Startelf (bleibt in der Liste als leere Position stehen). */
export interface FreeSlot { slotId: string; pos: Position }

export default function SquadList({ xi, free = [], slotOrder = [], bench, reserve, benchSize, captainId, hover, dragId, full, glowSrcPos, onDown, view = 'over' }: {
  xi: ListRow[]; free?: FreeSlot[]; slotOrder?: string[]; bench: ListRow[]; reserve: ListRow[]; benchSize: number; captainId: string | null;
  hover: string | null; dragId: string | null; full: 'bench' | 'xi' | null;
  /** Beim Ziehen vom Feld (FitGlow): Position des gezogenen Spielers; Bank/Reserve leuchten nach ihrer Eignung dafür. */
  glowSrcPos?: Position | null;
  onDown: (e: RPE, p: Player) => void;
  /** Ansicht Übersicht / Leistung / Karriere (squadViews.tsx). */
  view?: SquadView;
}) {
  const [sort, setSort] = useState<SortKey>('pos');
  const vcols = viewCols(view, strengthCol((r) => -rowStrength(r)));
  const COLS = [...HEAD_COLS, ...vcols];
  const maxMin = Math.max(1, ...[...xi, ...bench, ...reserve].map((r) => r.p.seasonStats?.minutesPlayed ?? 0));
  const sorted = (rows: ListRow[]) => rows.map((r, i) => ({ r, v: sortVal(r, sort, i, vcols) }))
    .sort((a, b) => (a.v < b.v ? -1 : a.v > b.v ? 1 : 0)).map((x) => x.r);

  const row = (r: ListRow) => {
    const p = r.p;
    const glow = listFit(glowSrcPos, p, !!r.slotId);
    const st = glow ?? rowStrength(r);
    const fullTxt = st !== p.overall ? ` (volle Stärke ${p.overall})` : '';
    const strength = () => (
      <b className={`mk-ov ${glow != null ? 'lu-stglow' : ''}`} style={{ color: vColor(st) }}
        title={glow != null && glowSrcPos ? `Stärke auf ${glowSrcPos}${fullTxt}` : r.slotId && r.pos ? `Stärke auf ${r.pos}${fullTxt}` : 'Volle Stärke'}>{st}</b>
    );
    const drop = r.slotId ? `slot:${r.slotId}` : r.benchIndex != null ? `bench:${r.benchIndex}` : 'reserve';
    const fp = fitProps(glow);
    const flag = p.injury || p.availability === 'injured' ? <span className="lu-flag neg">verletzt</span>
      : p.suspensionMatches > 0 ? <SuspensionCard p={p} size={18} /> : null;
    return (
      <tr key={p.id} className={`lu-row ${hover === drop && drop !== 'reserve' && !full ? 'over' : ''} ${dragId === p.id ? 'dragging' : ''} ${isOut(p) ? 'out' : ''} ${fp.cls}`}
        style={fp.style} data-lu-drop={drop} data-pid={p.id} onPointerDown={(e) => onDown(e, p)}>
        <td className="lu-c-pos"><PosTag pos={r.pos ?? p.naturalPosition} className={r.pos ? undefined : 'lu-pos-dim'} /></td>
        <td className="pl-c-player">
          <PlayerCell r={{ id: p.id, name: p.fullName, pos: p.naturalPosition, age: p.age, player: p }}
            sub={<><span className="sqv-subflag"><NatFlagTip nat={p.nationality} height={11} /></span>{p.shirtNumber ? <span className="lu-nr">{p.shirtNumber}</span> : null}{POSITION_NAMES_DE[p.naturalPosition] ?? p.naturalPosition}</>}
            tag={<>{captainId === p.id && <CaptainMark />}<YouthCallTag p={p} short />{flag}</>} />
        </td>
        {vcols.map((c) => <td key={c.k} className={c.cls ?? ''}>{c.cell(r, { maxMin, strength })}</td>)}
      </tr>
    );
  };

  const freeRow = (f: FreeSlot) => {
    const drop = `slot:${f.slotId}`;
    return (
      <tr key={`free-${f.slotId}`} className={`lu-row lu-row-free ${hover === drop && !full ? 'over' : ''}`} data-lu-drop={drop}>
        <td className="lu-c-pos"><PosTag pos={f.pos} /></td>
        <td className="pl-c-player"><span className="pl-player"><span className="pl-face"><FaceThumb size={136 / 3} /></span><span className="pl-who"><span className="pl-name lu-free">frei</span></span></span></td>
        {vcols.map((c) => <td key={c.k} />)}
      </tr>
    );
  };
  /** Startelf: bei Sortierung nach Position in Formationsreihenfolge mit leeren Plätzen dazwischen, sonst leere Plätze am Ende. */
  const xiBody = () => {
    if (sort === 'pos' && slotOrder.length) {
      const bySlot = new Map(xi.map((r) => [r.slotId, r]));
      const freeBy = new Map(free.map((f) => [f.slotId, f]));
      return slotOrder.map((id) => { const r = bySlot.get(id); if (r) return row(r); const f = freeBy.get(id); return f ? freeRow(f) : null; });
    }
    return [...sorted(xi).map(row), ...free.map(freeRow)];
  };

  const kind = drop2kind(hover);
  const section = (title: string, count: string, drop: string, rows: ListRow[], empty?: string, body?: ReactNode) => (
    <tbody className={`lu-sec lu-sec-${drop.split(':')[0]} ${kind === drop2kind(drop) && !hover?.startsWith('slot:') ? (full ? 'full' : 'over') : ''}`} data-lu-drop={drop}>
      <tr className="lu-sec-head" data-lu-drop={drop}><td colSpan={COLS.length}><span>{title}</span><span className="lu-sec-n">{count}</span></td></tr>
      {body ?? rows.map(row)}
      {!rows.length && !body && empty && <tr className="lu-row-empty" data-lu-drop={drop}><td colSpan={COLS.length}>{empty}</td></tr>}
    </tbody>
  );

  return (
    <div className="mk pl own lu-pl">
      <div className="mk-scroll lu-list">
      <table key={view} className="dtable mk-table pl-table">
        <thead>
          <tr>{COLS.map(({ k, label, title, w, cls }) => (
            <th key={k} title={title} className={`mk-sort ${w} ${cls ?? ''} ${sort === k ? 'on' : ''}`} data-flex={k === 'name' ? '' : undefined} onClick={() => setSort(k)}>
              {label}{sort === k ? <span className="mk-sort-dir">▼</span> : null}
            </th>
          ))}</tr>
        </thead>
        {section('Startelf', `${xi.length}/11`, 'xi', xi, undefined, xiBody())}
        {section('Ersatzbank', `${bench.length}/${benchSize}`, 'bench:end', sorted(bench), 'Spieler hierher ziehen')}
        {section('Reserve', `${reserve.length}`, 'reserve', sorted(reserve), 'Keine weiteren Spieler')}
      </table>
      </div>
    </div>
  );
}
