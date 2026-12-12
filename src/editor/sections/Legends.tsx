import { useEffect, useState } from 'react';
import { markRemoved } from '../../data/dataset/upgrade';
import Icon from '../../components/Icon';
import { Dataset } from '../../data/dataset/schema';
import { BUILTIN_LEGENDS, completeLegends, fitPotentialToStars, starPotRange, type LegendDef } from '../../data/legends';
import { STAR_EXTRA, STARS_TARGET } from '../../data/starRules';
import Select from '../../ui/Select';
import { useNavTarget } from '../nav';
import { duplicateRow } from '../TableEditor';
import { LegendCard, type CardTab } from './LegendCard';
import { BackstoryBar, StarFileBar } from './LegendFiles';
import { EMPTY_FILTER, KIND_NOUN, LegendList, type LegendKind, type ListFilter } from './LegendList';

import { decSep } from '../../i18n';
// =============================================================================
// STARSPIELER der Fußballgeschichte (Datensatz-Feld `legendsV2`, früher „Ausnahmetalente“).
// Umbau 12/2026 (Mockup 2): links die Liste (nur lesen, feste Filter), rechts die Karteikarte
// des gewählten Eintrags mit Reitern. Datenformat unverändert (alle Zahlen weiter in `hidden`).
// =============================================================================
// Seit 12/2026 zwei Menüpunkte über dieselbe Seite: „Starspieler“ (recherchierte Legenden und eigene
// Stars) und „Kaderspieler“ (echte Kader, `squad: true`) – Wunsch Pascal: Kaderspieler nicht mehr als Stars.
type P = { ds: Dataset; onChange: () => void; rev: number; kind: LegendKind };

const START_YEARS = [1975, 1980, 1985, 1990, 1995, 2000, 2005, 2010, 2015, 2020, 2025];
const starLabel = (x: number) => String(x).replace('.', decSep());
/** Spannen der Sterne für die Erklärung (aus `STAR_POT`, nie doppelt gepflegt). */
const STAR_TEXT = [1, 2, 3, 3.5, 4, 4.5, 5].map((x) => { const [lo, hi] = starPotRange(x); return `${starLabel(x)} ★ = ${lo}–${hi}`; }).join(', ');

// Auswahl, Filter, Reiter und Spielstart bleiben beim Wechsel zwischen Bereichen erhalten.
type Memo = { sel: number | null; filter: ListFilter; tab: CardTab; year: number };
const memos: Record<LegendKind, Memo> = {
  star: { sel: null, filter: EMPTY_FILTER, tab: 'person', year: 1975 },
  squad: { sel: null, filter: EMPTY_FILTER, tab: 'person', year: 2025 },
};

export function LegendsSection({ ds, onChange, rev, kind }: P) {
  const isMine = (l: LegendDef | undefined) => !!l && (kind === 'squad') === !!l.squad;
  let memo = memos[kind];
  const save = (m: Memo) => { memo = memos[kind] = m; };
  if (!Array.isArray(ds.legendsV2)) ds.legendsV2 = JSON.parse(JSON.stringify(BUILTIN_LEGENDS));
  const rows = ds.legendsV2!;
  // Ältere Datensätze ohne Sterne/Laufbahnen: aus der eingebauten Liste ergänzen (sonst „–“ und keine Laufbahn).
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (completeLegends(rows)) onChange(); }, [rows]);
  const target = useNavTarget();
  const hit = target?.id ? rows.findIndex((l) => l.id === target.id) : -1;
  const first = () => { const k = rows.findIndex(isMine); return k >= 0 ? k : null; };
  const [sel, setSelS] = useState<number | null>(hit >= 0 ? hit : memo.sel != null && isMine(rows[memo.sel]) ? memo.sel : first());
  const [filter, setFilterS] = useState<ListFilter>(hit >= 0 ? EMPTY_FILTER : memo.filter);
  const [tab, setTabS] = useState<CardTab>(memo.tab);
  const [year, setYearS] = useState(memo.year);
  const [about, setAbout] = useState(false);
  const setSel = (v: number | null) => { save({ ...memo, sel: v }); setSelS(v); };
  const setFilter = (f: ListFilter) => { save({ ...memo, filter: f }); setFilterS(f); };
  const setTab = (t: CardTab) => { save({ ...memo, tab: t }); setTabS(t); };
  const setYear = (y: number) => { save({ ...memo, year: y }); setYearS(y); };
  const cur = sel != null && isMine(rows[sel]) ? rows[sel] : undefined;
  const noun = KIND_NOUN[kind][0];

  // Sterne als Zahl speichern; Potenzial folgt in die Spanne der Sterne (types.ts `fitPotentialToStars`).
  const changed = () => { for (const l of rows) { if (typeof l.stars === 'string') l.stars = Number(l.stars); if (l.stars != null) fitPotentialToStars(l); } onChange(); };
  const add = () => {
    const used = new Set(rows.map((l) => l.id));
    let n = rows.length + 1;
    while (used.has(`talent${n}`)) n++;
    const l: LegendDef = {
      id: `talent${n}`, firstName: 'Vorname', lastName: 'Nachname', birth: '2010-01-01', country: 'GER', pos: 'ZM',
      foot: 'right', type: 'regisseur', potential: 86, stars: 3.5, height: 180, maturity: 0, longevity: 0, career: [],
      hidden: { consistency: 75, nerves: 75, injury: 25, tempo: 70, professionalism: 80, ambition: 80, adaptability: 70 },
      persona: { loyalitaet: 55, geld: 50, heimat: 55, abenteuer: 50, rampenlicht: 50, familie: 50 },
      ...(kind === 'squad' ? { squad: true } : {}),
    };
    rows.push(l); setFilter(EMPTY_FILTER); setSel(rows.length - 1); setTab('person'); changed();
  };
  const copy = () => { if (!cur) return; rows.splice(sel! + 1, 0, duplicateRow(rows, cur)); setSel(sel! + 1); changed(); };
  const del = () => { if (sel == null) return; markRemoved(ds, `legend:${rows[sel].id}`); rows.splice(sel, 1); const next = rows.findIndex((l, i) => i >= sel && isMine(l)); setSel(next >= 0 ? next : first()); changed(); };

  return (
    <div className="ed-rec ed-legends">
      <div className="ed-box ed-rec-list">
        <div className="ed-box-h">
          <span className="ed-box-t">{KIND_NOUN[kind][1]}</span>
          <span className="ed-box-r">
            <span className="ed-box-l">Spielstart</span>
            <Select className="ed-sel ed-year" size="s" value={String(year)} onChange={(v) => setYear(Number(v))} data-act="legend-year"
              options={START_YEARS.map((y) => ({ value: String(y), label: String(y) }))} />
            <button type="button" className={`ed-hbtn ${about ? 'on' : ''}`} data-act="legend-about" onClick={() => setAbout((a) => !a)}><Icon name="info" size={15} /> Regeln & Datei</button>
          </span>
        </div>
        <div className="ed-box-b">
          <div className="ed-about" hidden={!about}>
            {kind === 'squad' && <div className="ed-explain">Kaderspieler sind die Spieler der echten Kader (Top-Vereine seit 1975 und alle Kader ab 2022). Sie erscheinen nur bei einem Spielstart, an dem ihre <b>Laufbahn</b> sie bei einem Verein führt – nie als Jugendliche in früheren Spielständen und nie zufällig später. Sie zählen nicht zu den Starspielern. Bearbeiten geht wie bei den Starspielern; ein Haken „Kaderspieler“ gibt es nicht, neue Einträge hier sind automatisch Kaderspieler.</div>}
            <div className="ed-explain" hidden={kind === 'squad'}>Starspieler der Fußballgeschichte und eigene Starspieler erscheinen in jedem neuen Spielstand (Option beim Spielstart, Standard an) – still, ohne Nachricht oder Markierung. Dazu entstehen in jedem Jahrgang weltweit zufällige Starspieler; je Jahrgang zusammen mit der Liste rund {STARS_TARGET + STAR_EXTRA[0]}. Die <b>Sterne</b> (0,5–5) legen das Potenzial zum Karrierestart fest ({STAR_TEXT}); <b>5 Sterne</b> = Jahrhunderttalent. Richtwerte: 3,5 ★ gute Erstligaspieler, 3 ★ Stammspieler einer 1. Liga, 2 ★ 2./3. Liga, 1 ★ unterste Profiebene. Die <b>Laufbahn</b> legt fest, wo er beim Spielstart spielt (auch bei deinem Verein); ohne Laufbahn und ohne festen Startverein erscheint er nach den Regeln seines Heimatlandes, mit 15 in der Jugend. Danach entwickelt er sich frei. Bitte nur erfundene Namen eintragen.</div>
            <StarFileBar ds={ds} onChange={onChange} />
            <BackstoryBar ds={ds} onChange={onChange} />
          </div>
          <LegendList ds={ds} rows={rows} rev={rev} kind={kind} sel={sel} onSelect={setSel} startYear={year} filter={filter} setFilter={setFilter} onAdd={add}
            onBulk={changed} onBulkDelete={(ids) => { const id = cur?.id; for (let i = rows.length - 1; i >= 0; i--) if (ids.has(rows[i].id)) { markRemoved(ds, `legend:${rows[i].id}`); rows.splice(i, 1); } const k = id && !ids.has(id) ? rows.findIndex((l) => l.id === id) : -1; setSel(k >= 0 ? k : first()); changed(); }} />
        </div>
      </div>
      <div className="ed-box ed-rec-card">
        {cur
          ? <LegendCard key={sel} ds={ds} l={cur} tab={tab} setTab={setTab} startYear={year} onChange={changed} onCopy={copy} onDelete={del} />
          : <div className="ed-empty">Links einen {noun} wählen oder mit „Neuer {noun}“ anlegen.</div>}
      </div>
    </div>
  );
}
