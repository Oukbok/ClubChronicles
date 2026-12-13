// =============================================================================
// Spielertabelle für Transfermarkt, Spielerpool und Beobachtung – eine Tabelle, drei Orte
// (Wunsch Pascal 11/2026, freigegebenes Mockup: „So soll jetzt der Transfermarkt und auch der
// Spielerpool angezeigt werden“). Design-Vorbild aller Spielerlisten, Bausteine in
// components/playerList/PlayerListCells.tsx (CLAUDE.md „Design-Vorbild Spielerlisten“).
// Spalten: Auswahl · Spieler (Gesicht, Info-Knopf, Name, darunter Hauptposition) · Alter ·
// Nat. (Flagge) · Verein (Wappen, Name, darunter Land · Liga) · Pos. (≤ 2 Etiketten + „+N“) ·
// Stärke (Zahl/Spanne) · Potenzial (Sterne mit Spanne) · Marktwert (Spanne) · Gehalt/Jahr ·
// Empf. (Kreis) · Kenntnisse (Balken). Kein Rang, kein Verhandeln-Knopf: verhandelt wird über die
// Spielerinfo-Box rechts (Transfermarkt, Spielerpool). Beobachtung (`compact`, ohne Box) behält
// ihre Aktionsspalte (`action`) und lässt das Gehalt weg.
// Spaltenname „Marktwert“ an allen drei Orten: die Zahl ist überall dieselbe Schätzung des Stabs
// (game/knownMoney.ts) – was der Verein wirklich verlangt, zeigt die Spielerinfo-Box als „Ablöse“.
// Zeilen = PoolRow (volle Spieler und Weltspieler), Werte aus game/marketView.ts. Spaltenköpfe
// sortieren – intern oder, mit `sort`/`onSort`, beim Aufrufer (Spielerpool: Seiten über die ganze
// Liste). `onSelect`: Klick wählt die Zeile (Pfeil hoch/runter wechselt), Doppelklick öffnet das
// Profil, beim Öffnen ist der erste Spieler gewählt. Strg/Umschalt markiert mehrere (Rechtsklick-Menü
// über `data-pid`/`data-pidsel`, `bulk` = Aktionen dafür in der Kopfzeile, z. B. „n scouten“).
// Kleine Flächen: Spalten mit `data-pri` fallen weg (ui/stableTables.ts) – zuerst Gehalt, dann Pos.
// CSS: 28-playerlist.css (`.pl-*`), 28-market.css (`.mk-*`).
// =============================================================================
import Short from '../../ui/Short';
import { useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ClubCell, PlayerCell, PosCell, RecCircle, StrengthValue, usePlayerListKeys } from '../../components/playerList/PlayerListCells';
import { NatFlagTip } from '../../components/competition/CountryFlag';
import { KnowledgeBar, StarRating } from '../../components/StarRating';
import { knowWord, poolRows, type PoolRow } from '../../game/playerPool';
import { marketInfoRows, type MarketInfo } from '../../game/marketView';
import type { MarketInfoLookup } from '../../game/packedMarketInfo';
import type { Game } from '../../game/state';
import { worldPreviewPlayer } from '../../game/worldPool';
import { fmtPriceRange, fmtWageRange, wageHead } from '../../ui/format';
import { INFO_TEXTS, type InfoKey } from '../../data/infoTexts';
import { useMultiSelect } from '../../ui/useMultiSelect';
import { clubObj, leagueLabel } from './pool/poolParts';

export type MarketSortKey = 'name' | 'age' | 'ability' | 'potential' | 'value' | 'wage' | 'cur' | 'rec' | 'know';
export interface MarketSort { k: MarketSortKey; dir: 1 | -1 }
const REC_ORDER: Record<string, number> = { '1+': 8, '1': 7, '2+': 6, '2': 5, '2-': 4, '3': 3, '3-': 2, '4': 1, '–': 0 };

/** Sortierwert einer Zeile (auch für den Spielerpool, der selbst sortiert). */
export function marketSortValue(k: MarketSortKey, r: PoolRow, m: MarketInfo): number | string {
  switch (k) {
    case 'name': return r.name;
    case 'age': return r.age;
    case 'ability': return m.est.ov;
    case 'potential': return m.potential.lo + m.potential.hi;
    case 'value': return m.value[0] + m.value[1];
    case 'wage': return m.wage[0] + m.wage[1];
    case 'cur': return m.cur;
    case 'rec': return REC_ORDER[m.rec.grade] ?? 0;
    case 'know': return m.k;
  }
}
export function sortRows(rows: PoolRow[], info: MarketInfoLookup, s: MarketSort): PoolRow[] {
  // Sortierwerte einmal je Zeile (gleiche Reihenfolge wie der Vergleich je Paar: stabile Sortierung, gleiche Vergleiche).
  const keys = rows.map((r) => marketSortValue(s.k, r, info.get(r.id)!));
  const idx = rows.map((_, i) => i).sort((a, b) => {
    const va = keys[a], vb = keys[b];
    return (typeof va === 'string' ? va.localeCompare(vb as string) : va - (vb as number)) * s.dir;
  });
  return idx.map((i) => rows[i]);
}
/** Klick auf einen Spaltenkopf: absteigend → aufsteigend → Grundsortierung (null). */
const helpText = (k: InfoKey): string => { const e = INFO_TEXTS[k] as { title: string; text: unknown }; return typeof e.text === 'string' ? `${e.title}: ${e.text}` : e.title; };
/** Betrag in fester Spaltenbreite (Spanne vorher über compactRange gekürzt): passt er nicht (Spannen, „Mio.“),
 *  wird nur dieser Betrag so weit kleiner, dass er ganz zu sehen ist – statt „…“. Gemessen mit
 *  der Spielschrift (Canvas), zwischengespeichert je Text; reine Anzeige. Spaltenbreite,
 *  Innenabstand und Grundschrift kommen gemessen aus der Tabelle (`--pl-scale`, 28-playerlist.css). */
interface MoneyBox { w: number; pad: number; fs: number }
const MONEY_BOX: MoneyBox = { w: 250.67 * 0.75, pad: 10.67 * 0.75, fs: 24 * 0.75 }; // vor dem ersten Messen (1920×1080)
/** Kleinste Schrift (= 11 px auf dem Bildschirm bei 1366×768); passt es dann nicht, bricht der Betrag um. */
const MONEY_MIN = 17.6;
const fitCache = new Map<string, number>();
let fitCtx: CanvasRenderingContext2D | null | undefined;
function moneySize(s: string, bold: boolean, box: MoneyBox): number {
  const room = box.w - 2 * box.pad - 3; // 3 px Reserve: Spielschrift mit tabellarischen Ziffern ist etwas breiter als im Canvas
  const key = `${bold ? 1 : 0}${Math.round(room)}|${box.fs}|${s}`;
  const hit = fitCache.get(key);
  if (hit) return hit;
  if (fitCtx === undefined) fitCtx = typeof document === 'undefined' ? null : document.createElement('canvas').getContext('2d');
  if (!fitCtx) return box.fs;
  fitCtx.font = `${bold ? 700 : 400} ${box.fs}px Archivo, sans-serif`;
  const w = fitCtx.measureText(s).width;
  const size = w <= room ? box.fs : Math.floor((box.fs * room / w) * 10) / 10; // unter MONEY_MIN: zwei Zeilen (Money)
  if (document.fonts?.check?.(`700 ${box.fs}px Archivo`)) fitCache.set(key, size);
  return size;
}
/** Spanne für die Tabelle auf drei geltende Stellen in EINER Größenordnung (Wunsch Pascal 01.12.:
 *  Marktwert/Gehalt einzeilig in voller Schrift): „34,87–37,22 Mio. €“ → „34,9–37,2 Mio. €“,
 *  „958 Tsd. M – 1,17 Mio. M“ → „0,96–1,17 Mio. M“, „576,39 Mio. Lire – 1,01 Mrd. Lire“ →
 *  „0,58–1,01 Mrd. Lire“. Genaue Beträge stehen im Tooltip und in der Spielerinfo-Box. */
const MULT: Record<string, number> = { 'Tsd.': 1e3, 'Mio.': 1e6, 'Mrd.': 1e9, 'Bio.': 1e12 };
const STEPS: [number, string][] = [[1e12, 'Bio.'], [1e9, 'Mrd.'], [1e6, 'Mio.'], [1e3, 'Tsd.']];
const deNum = (x: string) => Number(x.replace(/\./g, '').replace(',', '.').replace('−', '-'));
function parseMoney(x: string): { v: number; cur: string } | null {
  const m = /^([−-]?[\d.,]+)\s(?:(Tsd\.|Mio\.|Mrd\.|Bio\.)\s)?(.+)$/.exec(x.trim());
  return m ? { v: deNum(m[1]) * (m[2] ? MULT[m[2]] : 1), cur: m[3] } : null;
}
export function compactRange(s: string): string {
  let a: string, b: string;
  const shared = /^([−-]?[\d.,]+)–([−-]?[\d.,]+)\s(.+)$/.exec(s);
  if (s.includes(' – ')) [a, b] = s.split(' – ');
  else if (shared) { a = `${shared[1]} ${shared[3]}`; b = `${shared[2]} ${shared[3]}`; }
  else a = b = s;
  const lo = parseMoney(a), hi = parseMoney(b);
  if (!lo || !hi || lo.cur !== hi.cur || !Number.isFinite(lo.v) || !Number.isFinite(hi.v)) return s;
  const top = Math.max(Math.abs(lo.v), Math.abs(hi.v));
  const step = STEPS.find(([m]) => top >= m);
  if (!step) return s; // kleine Beträge bleiben wie sie sind
  const [mul, word] = step;
  const dec = mul === 1e3 ? 0 : Math.min(2, Math.max(0, 3 - String(Math.floor(top / mul)).length)); // Tsd. ohne Nachkommastellen (wie bisher)
  const f = (v: number) => (v / mul).toLocaleString('de-DE', { minimumFractionDigits: dec, maximumFractionDigits: dec });
  const fa = f(lo.v), fb = f(hi.v);
  return fa === fb ? `${fb} ${word} ${hi.cur}` : `${fa}–${fb} ${word} ${hi.cur}`;
}
function Money({ s: full, b = false, box }: { s: string; b?: boolean; box: MoneyBox }) {
  const s = compactRange(full);
  const f = moneySize(s, b, box);
  const style = f < box.fs ? { fontSize: `${Math.max(MONEY_MIN, f)}px` } : undefined;
  const cls = `pl-money${f < MONEY_MIN ? ' wrap' : ''}`;
  const title = s !== full ? full : undefined;
  return b ? <b className={cls} style={style} title={title}>{s}</b> : <span className={cls} style={style} title={title}>{s}</span>;
}
const nextSort = (s: MarketSort | null, k: MarketSortKey): MarketSort | null => (s?.k === k ? (s.dir === -1 ? { k, dir: 1 } : null) : { k, dir: k === 'name' ? 1 : -1 });

export function MarketTable({ g, rows, onOpen, action, compact = false, extra, info: infoIn, sort: sortIn, onSort, selectedId, onSelect, count, scoutToggle = true, bulk }: {
  g: Game; rows: PoolRow[]; onOpen: (id: string) => void;
  /** Aktionsspalte rechts (nur Beobachtung: Verhandeln + Verschieben – dort gibt es keine Spielerinfo-Box) */
  action?: (r: PoolRow) => ReactNode;
  /** Beobachtung: schmalere Box ohne Spielerinfo – ohne Gehalt */
  compact?: boolean;
  /** Zusatz rechts in der Kopfzeile (z. B. Bedarf, Hinweis) */
  extra?: ReactNode;
  /** Liste ist schon gefiltert (Suche, Filter, Mannschaftsteil) – nur noch für Aufrufer, die es setzen */
  filtered?: boolean;
  /** vorberechnete Marktdaten (Transfermarkt, Spielerpool) */
  info?: MarketInfoLookup;
  /** Sortierung beim Aufrufer (dann wird hier nicht sortiert); `null` = Grundsortierung des Aufrufers */
  sort?: MarketSort | null; onSort?: (s: MarketSort | null) => void;
  selectedId?: string | null;
  /** Zeile wählen (Spielerinfo-Box): Klick wählt, Doppelklick öffnet `onOpen`. */
  onSelect?: (id: string) => void;
  /** Trefferzahl, wenn `rows` nur eine Seite davon ist */
  count?: number;
  /** Schalter „Nur gescoutete Spieler“ (Spielerpool hat dafür einen eigenen Reiter) */
  scoutToggle?: boolean;
  /** Aktionen für die angehakten Zeilen, rechts in der Kopfzeile. */
  bulk?: (ids: string[], clear: () => void) => ReactNode;
}) {
  const [onlyScouted, setOnlyScouted] = useState(false);
  const [sortOwn, setSortOwn] = useState<MarketSort | null>(null);
  const sort = onSort ? sortIn ?? null : sortOwn;
  const setSort = onSort ?? setSortOwn;
  const info = useMemo(() => infoIn ?? marketInfoRows(g, rows), [infoIn, g, rows, g.calendar.currentDate]);
  const shown = useMemo(() => {
    const xs = onlyScouted ? rows.filter((r) => info.get(r.id)?.scouted) : rows;
    return !onSort && sort ? sortRows(xs, info, sort) : xs;
  }, [rows, info, onlyScouted, sort, onSort]);
  const world = useMemo(() => poolRows(g).clubs, [g, g.calendar.currentDate]);
  const ids = useMemo(() => shown.map((r) => r.id), [shown]);
  const ms = useMultiSelect(ids);
  const bodyRef = useRef<HTMLTableSectionElement>(null);
  usePlayerListKeys(ids, selectedId, onSelect, bodyRef);
  // Geldspalten (CSS-px): Breite, Innenabstand, Grundschrift gemessen – hängen an --pl-scale und
  // sind auf kleinen Flächen anteilig schmaler (28-playerlist.css)
  const [moneyBox, setMoneyBox] = useState(MONEY_BOX);
  useLayoutEffect(() => {
    const th = bodyRef.current?.closest('table')?.querySelector<HTMLElement>('th.pl-w-money');
    const td = bodyRef.current?.querySelector<HTMLElement>('td.mk-num'); // nicht das Kästchen (Innenabstand 0)
    if (!th || !td) return;
    const cs = getComputedStyle(td);
    const next = { w: th.offsetWidth, pad: parseFloat(cs.paddingLeft) || 0, fs: Math.round(parseFloat(cs.fontSize) * 100) / 100 };
    if (next.w && (Math.abs(next.w - moneyBox.w) > 1 || Math.abs(next.pad - moneyBox.pad) > 0.5 || next.fs !== moneyBox.fs)) setMoneyBox(next);
  });

  // Spalten-Wichtigkeit (data-pri, ui/stableTables.ts): höchste Zahl fällt auf kleiner Fläche zuerst weg.
  // Spaltenköpfe ohne i-Knopf (Mockup): die Erklärung steht als Tooltip am Kopf (`help`).
  const th = (k: MarketSortKey, label: ReactNode, cls = '', pri?: number, help?: InfoKey) => (
    <th className={`mk-sort ${cls} ${sort?.k === k ? 'on' : ''}`} data-pri={pri} data-flex={k === 'name' ? '' : undefined} onClick={() => setSort(nextSort(sort, k))}
      title={help ? helpText(help) : undefined}>
      {label}{sort?.k === k ? <span className="mk-sort-dir">{sort.dir === -1 ? '▼' : '▲'}</span> : null}
    </th>
  );
  const total = count ?? shown.length;

  return (
    <div className={`mk pl ${compact ? 'compact' : ''} ${onSelect ? 'side' : ''}`}>
      <div className="mk-bar">
        <span className="mk-count"><b>{total.toLocaleString('de-DE')}</b><span>Spieler gefunden</span></span>
        {scoutToggle && (
          <label className="mk-only-wrap">
            <span>Nur gescoutete Spieler</span>
            <button type="button" className={`toggle mk-only ${onlyScouted ? 'on' : ''}`} aria-pressed={onlyScouted} aria-label="Nur gescoutete Spieler" onClick={() => setOnlyScouted((v) => !v)} />
          </label>
        )}
        {ms.count > 0 && <span className="muted">{ms.count} ausgewählt</span>}
        {bulk && ms.count > 0 && <span className="mk-bulk">{bulk(shown.filter((r) => ms.has(r.id)).map((r) => r.id), ms.clear)}</span>}
        <span className="mk-extra">{extra}</span>
      </div>
      <div className="mk-scroll">
        <table className="dtable mk-table pl-table" {...ms.attr}>
          <thead><tr>
            <th className="mk-c-check pl-w-check" />
            {th('name', 'Spieler', 'pl-w-player')}
            {th('age', 'Alter', 'ctr pl-w-age')}
            <th className="ctr pl-w-nat">Nat.</th>
            <th className="pl-w-club">Verein</th>
            <th className="pl-w-pos" data-pri={3}>Pos.</th>
            {th('ability', 'Stärke', 'ctr pl-w-ov', undefined, 'faehigkeitSterne')}
            {th('potential', <Short s="Pot.">Potenzial</Short>, 'pl-w-pot', undefined, 'potenzial')}
            {th('value', <Short s="Wert">Marktwert</Short>, 'pl-w-money', undefined, 'marktwert')}
            {!compact && th('wage', <Short s="Gehalt">{wageHead()}</Short>, 'pl-w-money', 4)}
            {th('rec', 'Empf.', 'ctr pl-w-rec', undefined, 'empfehlung')}
            {th('know', <span aria-label="Kenntnisse" title="Kenntnisse" />, 'ctr mk-c-know pl-w-know', 2)}
            {action && <th className="pl-w-act" />}
          </tr></thead>
          <tbody ref={bodyRef}>
            {shown.map((r) => {
              const c = clubObj(g, r.clubId, world);
              const m = info.get(r.id)!;
              const sel = ms.has(r.id);
              return (
                <tr key={r.id} data-pid={r.id} className={`clickable ${sel ? 'msel' : selectedId === r.id ? 'sel' : ''}`}
                  onMouseDown={ms.onMouseDown} onClick={(e) => { if (!ms.click(e, r.id)) (onSelect ?? onOpen)(r.id); }}
                  onDoubleClick={onSelect ? () => onOpen(r.id) : undefined} aria-selected={onSelect ? selectedId === r.id : undefined}>
                  <td className="mk-c-check" onClick={(e) => { e.stopPropagation(); ms.click({ ...e, ctrlKey: true, metaKey: false, shiftKey: e.shiftKey } as unknown as React.MouseEvent, r.id); }}>
                    <span className={`mk-box ${sel ? 'on' : ''}`} role="checkbox" aria-checked={sel} aria-label={`${r.name} markieren`} />
                  </td>
                  <td className="pl-c-player"><PlayerCell r={r} club={c} resolve={() => worldPreviewPlayer(g, r.id)} /></td>
                  <td className="ctr mk-num">{r.age}</td>
                  <td className="ctr"><span className="mk-nat"><NatFlagTip nat={r.nat} height={64 / 3} /></span></td>
                  <td className="pl-c-club"><ClubCell id={r.clubId} club={c} sub={leagueLabel(r)} /></td>
                  <td className="nowrap pl-c-pos"><PosCell r={r} /></td>
                  <td className="ctr nowrap mk-num"><StrengthValue e={m.est} /></td>
                  <td className="nowrap"><StarRating lo={m.potential.lo} hi={m.potential.hi} size={88 / 3} label="Potenzial" /></td>
                  <td className="nowrap"><Money box={moneyBox} b s={fmtPriceRange(m.value[0], m.value[1])} /></td>
                  {!compact && <td className="nowrap"><Money box={moneyBox} s={fmtWageRange(m.wage[0], m.wage[1])} /></td>}
                  <td className="ctr nowrap"><RecCircle rec={m.rec} /></td>
                  <td className="ctr mk-c-know"><KnowledgeBar k={m.k} word={knowWord(m.k)} /></td>
                  {action && <td className="num nowrap" onClick={(e) => e.stopPropagation()}>{action(r)}</td>}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
