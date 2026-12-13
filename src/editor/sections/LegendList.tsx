// =============================================================================
// Starspieler › Liste (Umbau 12/2026, Mockup 2): nur lesen, Tabelle im Stil der
// Spielerlisten (feine Linie + leichter Zebrastreifen), Filter an festen Plätzen.
// Bearbeitet wird in der Karteikarte rechts (LegendCard.tsx).
// Seit 12/2026 zwei Bereiche (Wunsch Pascal: zu viele „Starspieler“): Starspieler (recherchierte
// Legenden) und Kaderspieler der echten Kader (`squad: true`, über 26.000) – dieselbe Liste mit `kind`.
// Lange Listen werden nur im sichtbaren Ausschnitt gezeichnet (feste Zeilenhöhe), Sortierschlüssel
// einmal je Zeile berechnet – Sortieren nach Sternen bleibt auch bei 27.000 Einträgen sofort.
// Für Tests: Zeilen `.ed-table tbody tr[data-rowid]` (Sterne in `data-stars`), Anzahl `.ed-fcount b`,
// Spaltenköpfe sortieren.
// =============================================================================
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import Icon from '../../components/Icon';
import { PosTag } from '../../components/PosBadge';
import { StarRating } from '../../components/StarRating';
import type { Dataset } from '../../data/dataset/schema';
import type { LegendDef } from '../../data/legends';
import Select from '../../ui/Select';
import { ALL_POSITIONS } from '../../types';
import { ClubLabel } from '../ClubPicker';
import { SortTh, useSort } from '../TableEditor';
import { clubRef } from '../clubRef';
import { BulkBar, useMarks, type BulkField } from '../BulkBar';
import { clubAtStart, legendCountry, LegendFace, LegendFlag, starNum } from './legendBits';

import { decSep } from '../../i18n';
/** Zeilenhöhe vor der ersten Messung (records.css `.ed-rows td` 44 px) und Puffer über/unter dem Ausschnitt. */
const ROW_H = 44;
const OVERSCAN = 12;
const DECADES = [1920, 1930, 1940, 1950, 1960, 1970, 1980, 1990, 2000, 2010];
const STAR_FILTER = [
  { value: '', label: 'Sterne' }, { value: '5', label: '5 Sterne' }, { value: '4.5', label: 'ab 4,5 Sterne' },
  { value: '4', label: 'ab 4 Sterne' }, { value: '3', label: 'ab 3 Sterne' }, { value: '-3', label: 'unter 3 Sterne' },
];

export interface ListFilter { q: string; country: string; pos: string; decade: string; stars: string }
export const EMPTY_FILTER: ListFilter = { q: '', country: '', pos: '', decade: '', stars: '' };
/** Starspieler (recherchierte Legenden, eigene Stars) oder Kaderspieler der echten Kader (`squad`). */
export type LegendKind = 'star' | 'squad';
export const KIND_NOUN: Record<LegendKind, [string, string]> = { star: ['Starspieler', 'Starspieler'], squad: ['Kaderspieler', 'Kaderspieler'] };

const norm = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
/** Sortiervergleich ohne Intl (schnell bei 27.000 Zeilen): Zahlen numerisch, Texte vorab normalisiert. */
const cmp = (x: number | string, y: number | string): number => {
  const ex = x === '' , ey = y === '';
  if (ex || ey) return ex === ey ? 0 : ex ? 1 : -1;
  if (typeof x === 'number' && typeof y === 'number') return x - y;
  return x < y ? -1 : x > y ? 1 : 0;
};

const FOOT = [{ value: 'right', label: 'rechts' }, { value: 'left', label: 'links' }, { value: 'both', label: 'beidfüßig' }];

/** Felder der Massenänderung (Mockup 10). Sterne ziehen das Potenzial mit (`changed` in Legends.tsx). */
function bulkFields(countries: string[]): BulkField<LegendDef>[] {
  return [
    { key: 'stars', label: 'Sterne', num: { min: 0.5, max: 5, step: 0.5, fmt: (v) => `${String(v).replace('.', decSep())} ★` }, get: (l) => (l.stars != null ? starNum(l.stars) : undefined), set: (l, v) => { l.stars = Number(v); } },
    { key: 'height', label: 'Größe (cm)', num: { min: 150, max: 210, step: 1 }, get: (l) => l.height, set: (l, v) => { l.height = Number(v); } },
    { key: 'spawnYear', label: 'Erscheinungsjahr', num: { min: 1900, max: 2100, step: 1 }, get: (l) => l.spawnYear, set: (l, v) => { l.spawnYear = Number(v); } },
    { key: 'country', label: 'Land', options: countries.map((c) => ({ value: c, label: legendCountry(c) })), get: (l) => l.country, set: (l, v) => { l.country = String(v); } },
    { key: 'pos', label: 'Position', options: (ALL_POSITIONS as string[]).map((p) => ({ value: p, label: p })), get: (l) => l.pos, set: (l, v) => { l.pos = v as LegendDef['pos']; } },
    { key: 'foot', label: 'Fuß', options: FOOT, get: (l) => l.foot, set: (l, v) => { l.foot = v as LegendDef['foot']; } },
  ];
}

export function LegendList({ ds, rows, rev, kind, sel, onSelect, startYear, filter, setFilter, onAdd, onBulk, onBulkDelete }: {
  ds: Dataset; rows: LegendDef[]; rev: number; kind: LegendKind; sel: number | null; onSelect: (i: number) => void; startYear: number;
  filter: ListFilter; setFilter: (f: ListFilter) => void; onAdd: () => void;
  onBulk: () => void; onBulkDelete: (ids: Set<string>) => void;
}) {
  const { sort, toggle } = useSort();
  const set = (k: keyof ListFilter, v: string) => setFilter({ ...filter, [k]: v });
  const noun = KIND_NOUN[kind];
  // Einträge dieses Bereichs (Index in der ganzen Liste bleibt die Auswahl).
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const mine = useMemo(() => { const out: { l: LegendDef; i: number }[] = []; rows.forEach((l, i) => { if ((kind === 'squad') === !!l.squad) out.push({ l, i }); }); return out; }, [rows, kind, rev]);
  const countries = useMemo(() => [...new Set(mine.map(({ l }) => l.country))].sort((a, b) => legendCountry(a).localeCompare(legendCountry(b), undefined)), [mine]);

  const shown = useMemo(() => {
    const words = norm(filter.q).split(/\s+/).filter(Boolean);
    const st = filter.stars ? Number(filter.stars) : 0;
    const dec = filter.decade ? Number(filter.decade) : 0;
    const clubName = (l: LegendDef) => clubRef(ds, clubAtStart(l, startYear).id)?.name ?? '';
    const idx = mine.filter(({ l }) => {
      if (filter.country && l.country !== filter.country) return false;
      if (filter.pos && l.pos !== filter.pos && !((l.pos2 ?? []) as string[]).includes(filter.pos)) return false;
      if (dec) { const y = Number(l.birth?.slice(0, 4)); if (!(y >= dec && y < dec + 10)) return false; }
      if (st > 0 && starNum(l.stars) < st) return false;
      if (st < 0 && starNum(l.stars) >= -st) return false;
      if (words.length) {
        const hay = norm(`${l.firstName} ${l.lastName} ${l.nickname ?? ''} ${l.id} ${legendCountry(l.country)} ${clubName(l)}`);
        if (!words.every((w) => hay.includes(w))) return false;
      }
      return true;
    });
    if (!sort) return idx;
    // Schlüssel einmal je Zeile (nicht je Vergleich), dann stabil sortieren.
    const key = (l: LegendDef): number | string => {
      const k = sort.key;
      if (k === 'name') return norm(l.nickname?.trim() || `${l.lastName} ${l.firstName}`);
      if (k === 'country') return norm(legendCountry(l.country));
      if (k === 'stars') return l.stars == null || (l.stars as unknown) === '' ? '' : starNum(l.stars);
      if (k === 'club') return norm(clubName(l));
      const v = (l as unknown as Record<string, unknown>)[k];
      return typeof v === 'number' ? v : v == null ? '' : norm(String(v));
    };
    const dec2 = idx.map((x, n) => ({ x, n, k: key(x.l) }));
    dec2.sort((a, b) => cmp(a.k, b.k) * sort.dir || a.n - b.n);
    return dec2.map((d) => d.x);
  }, [mine, filter, sort, ds, startYear]);
  const active = Object.values(filter).some(Boolean);
  const order = useMemo(() => shown.map((x) => x.l.id), [shown]);
  const { marks, toggle: mark, allOn, toggleAll, clear } = useMarks(order);
  const marked = marks.size ? mine.filter(({ l }) => marks.has(l.id)).map(({ l }) => l) : [];

  // Nur den sichtbaren Ausschnitt zeichnen. Start immer gerade, damit der Zebrastreifen stehen bleibt.
  const scroller = useRef<HTMLDivElement>(null);
  const [view, setView] = useState({ top: 0, h: 900 });
  const [rowH, setRowH] = useState(ROW_H);
  const onScroll = () => { const el = scroller.current; if (el) setView({ top: el.scrollTop, h: el.clientHeight }); };
  useLayoutEffect(() => {
    const el = scroller.current;
    if (!el) return;
    onScroll();
    const ro = new ResizeObserver(onScroll);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  let from = Math.max(0, Math.floor(view.top / rowH) - OVERSCAN);
  from -= from % 2;
  const to = Math.min(shown.length, Math.ceil((view.top + view.h) / rowH) + OVERSCAN);
  const page = shown.slice(from, to);
  // Echte Zeilenhöhe messen (Anzeige-Skalierung); feste Höhe aus records.css.
  useLayoutEffect(() => {
    const tr = scroller.current?.querySelector<HTMLElement>('tbody tr[data-rowid]');
    const h = tr?.getBoundingClientRect().height;
    if (h && Math.abs(h - rowH) > 0.5) setRowH(h);
  });
  // Gewählter Eintrag (z. B. nach einem Sprung aus der Suche oder beim Öffnen) in den Ausschnitt holen.
  const selPos = sel == null ? -1 : shown.findIndex((x) => x.i === sel);
  useEffect(() => {
    const el = scroller.current;
    if (!el || selPos < 0) return;
    const y = selPos * rowH;
    if (y < el.scrollTop || y + rowH > el.scrollTop + el.clientHeight - 32) el.scrollTop = Math.max(0, y - el.clientHeight / 3);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selPos >= 0 ? shown[selPos]?.l.id : '', kind]);
  // Neuer Filter/Sortierung: oben beginnen.
  useEffect(() => { const el = scroller.current; if (el && selPos < 0) el.scrollTop = 0; /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [filter, sort]);

  return (
    <>
      <div className="ed-fbar f5" data-act="legend-filter">
        <label className="ed-fsearch"><Icon name="search" size={15} />
          <input value={filter.q} placeholder="Name, Land, Verein" onChange={(e) => set('q', e.target.value)} data-act="legend-search" />
        </label>
        <Select className="ed-sel ed-f-country" value={filter.country} onChange={(v) => set('country', v)} data-act="legend-country"
          options={[{ value: '', label: 'Land' }, ...countries.map((c) => ({ value: c, label: legendCountry(c) }))]} />
        <Select className="ed-sel ed-f-pos" value={filter.pos} onChange={(v) => set('pos', v)} data-act="legend-pos"
          options={[{ value: '', label: 'Position' }, ...(ALL_POSITIONS as string[]).map((p) => ({ value: p, label: p }))]} />
        <Select className="ed-sel ed-f-dec" value={filter.decade} onChange={(v) => set('decade', v)} data-act="legend-decade"
          options={[{ value: '', label: 'Jahrgang' }, ...DECADES.map((d) => ({ value: String(d), label: `${d}er` }))]} />
        <Select className="ed-sel ed-f-stars" value={filter.stars} onChange={(v) => set('stars', v)} data-act="legend-stars" options={STAR_FILTER} />
      </div>
      <div className="ed-fcount">
        <b>{mine.length.toLocaleString('de-DE')}</b><span>{noun[1]}{active ? ` · ${shown.length} im Filter` : ''}</span>
        {!marked.length && <span className="ed-hint ed-mark-hint">Kästchen markiert, Umschalt+Klick einen Bereich</span>}
        {active && <button type="button" className="ed-link" onClick={() => setFilter(EMPTY_FILTER)}>Filter zurücksetzen</button>}
      </div>
      <div className="ed-tscroll" ref={scroller} onScroll={onScroll} data-act="legend-scroll">
        <div className="ed-vsp" style={{ height: from * rowH }} />
        <table className="ed-table ed-rows ed-legend-list">
          <colgroup><col className="c-mk" /><col /><col className="c-pos" /><col className="c-land" /><col className="c-jg" /><col className="c-st" /><col className="c-club" /></colgroup>
          <thead>
            <tr>
              <th className="ed-mk"><button type="button" className={`chk ${allOn ? 'on' : ''}`} aria-label="alle im Filter markieren" title="alle im Filter markieren" data-act="mark-all" onClick={toggleAll} /></th>
              <SortTh k="name" label="Name" sort={sort} onSort={toggle} />
              <SortTh k="pos" label="Pos." sort={sort} onSort={toggle} />
              <SortTh k="country" label="Land" sort={sort} onSort={toggle} />
              <SortTh k="birth" label="Jg." sort={sort} onSort={toggle} />
              <SortTh k="stars" label="Sterne" sort={sort} onSort={toggle} />
              <SortTh k="club" label={`Verein ${startYear}`} sort={sort} onSort={toggle} />
            </tr>
          </thead>
          <tbody>
            {page.map(({ l, i }) => {
              const at = clubAtStart(l, startYear);
              return (
                <tr key={`${l.id}-${i}`} data-rowid={l.id} data-squad={l.squad ? 1 : undefined} data-stars={l.stars ?? ''} className={`${i === sel ? 'sel' : ''} ${marks.has(l.id) ? 'marked' : ''}`} onClick={() => onSelect(i)}>
                  <td className="ed-mk" onClick={(e) => { e.stopPropagation(); mark(l.id, e.shiftKey); }}><button type="button" className={`chk ${marks.has(l.id) ? 'on' : ''}`} aria-label="markieren" data-act="mark" /></td>
                  <td><span className="ed-nm"><LegendFace ds={ds} l={l} size={30} /><span className="ed-nm-t">{l.nickname?.trim() || `${l.firstName} ${l.lastName}`}{l.nickname?.trim() && <span className="ed-nm-civil">{l.firstName} {l.lastName}</span>}</span></span></td>
                  <td><PosTag pos={l.pos} compact /></td>
                  <td title={legendCountry(l.country)}><span className="ed-land"><LegendFlag code={l.country} /><span className="ed-land-n">{legendCountry(l.country)}</span><span className="ed-land-c">{l.country}</span></span></td>
                  <td className="num">{l.birth?.slice(0, 4)}</td>
                  <td>{l.stars != null ? <StarRating lo={starNum(l.stars)} hi={starNum(l.stars)} size={14} label="Sterne" plain /> : <span className="ed-dim">–</span>}</td>
                  <td>{at.id ? <ClubLabel ds={ds} id={at.id} size={20} sub={false} />
                    : <span className="ed-dim">{at.how === 'young' ? 'noch nicht dabei' : at.how === 'end' ? 'Karriere beendet' : 'nach Regeln'}</span>}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <div className="ed-vsp" style={{ height: (shown.length - to) * rowH }} />
        {!shown.length && <div className="ed-empty">Kein {noun[0]} passt zum Filter.</div>}
      </div>
      {marked.length > 0 && <BulkBar rows={marked} fields={bulkFields(countries)} noun={noun} onApply={onBulk} onClear={clear}
        onDelete={() => { onBulkDelete(new Set(marked.map((l) => l.id))); clear(); }} />}
      <div className="ed-lfoot" hidden={marked.length > 0}>
        <button type="button" className="b3 b3-s" data-act="legend-add" onClick={onAdd}><Icon name="plus" size={15} /> Neuer {noun[0]}</button>
        <span className="ed-hint">Klick auf eine Zeile öffnet die Karteikarte.</span>
      </div>
    </>
  );
}
