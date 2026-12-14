// =============================================================================
// Vereinsauswahl mit Wappen (Umbau 12/2026, Mockup 6): statt einer Vereins-ID tippen
// öffnet ein Klick eine Liste mit Suche, nach Land gruppiert. Feste Fenstergröße,
// Liste scrollt intern. Tastatur: Pfeile, Enter wählt, Esc schließt.
// Für Tests: Knopf `[data-act=<act>]` (Wert in `data-value`), Fenster `.ed-cpk-pop`,
// Suche `.ed-cpk-q`, Einträge `.ed-cpk-it[data-id]`.
// =============================================================================
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import ClubCrest from '../components/ClubCrest';
import Icon from '../components/Icon';
import { CountryFlag } from '../components/competition/CountryFlag';
import type { Dataset } from '../data/dataset/schema';
import { CAREER_ELSEWHERE, CAREER_END } from '../data/legends';
import { clubIndex, clubRef, crestClub, type ClubRef } from './clubRef';

const POP_W = 460, POP_H = 470, MAX = 250;
const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/** Wappen + Name + Land eines Vereins (auch für Listen außerhalb der Auswahl). */
export function ClubLabel({ ds, id, size = 22, sub = true }: { ds: Dataset; id: string | undefined; size?: number; sub?: boolean }) {
  if (id === CAREER_END) return <span className="ed-club"><span className="ed-club-n">Karriereende</span></span>;
  // „?“ = Verein unbekannt (Datenlücke in den Quellen; alle Länder sind im Spiel): bewusst gesetzt, kein Fehler.
  if (id === CAREER_ELSEWHERE) return <span className="ed-club"><span className="ed-club-t"><span className="ed-club-n">Verein unbekannt (Datenlücke)</span>{sub && <span className="ed-club-s">beim Spielstart nicht dabei</span>}</span></span>;
  const r = clubRef(ds, id);
  if (!r) return <span className="ed-club bad"><span className="ed-club-n">{id ? `Unbekannt: ${id}` : 'kein Verein'}</span></span>;
  return (
    <span className="ed-club">
      <ClubCrest club={crestClub(ds, r)} size={size} />
      <span className="ed-club-t">
        <span className="ed-club-n">{r.name}</span>
        {sub && <span className="ed-club-s"><CountryFlag country={r.flag} height={10} noLink /> {r.country}{r.league ? ` · ${r.league}` : ''}</span>}
      </span>
    </span>
  );
}

interface Props {
  ds: Dataset;
  value: string | undefined;
  onPick: (id: string | undefined) => void;
  /** Heimatland (Anzeige-/Flaggenname) – eigene Auswahl „nur dieses Land“. */
  home?: string;
  /** Eintrag für „kein Verein“ (Feld leer), z. B. „nach Laufbahn“. */
  empty?: string;
  /** Karriereende anbieten (Laufbahn). */
  end?: boolean;
  act?: string;
}

export function ClubPicker({ ds, value, onPick, home, empty, end, act = 'club-pick' }: Props) {
  const [open, setOpen] = useState(false);
  const btn = useRef<HTMLButtonElement>(null);
  return (
    <>
      <button type="button" ref={btn} className={`ed-cpk ${open ? 'open' : ''}`} data-act={act} data-value={value ?? ''} onClick={() => setOpen((o) => !o)}>
        {value ? <ClubLabel ds={ds} id={value} size={24} /> : <span className="ed-cpk-ph">{empty ?? 'Verein wählen'}</span>}
        <Icon name="navDown" size={14} />
      </button>
      {open && <PickerPop ds={ds} value={value} home={home} empty={empty} end={end} anchor={btn.current} onClose={() => setOpen(false)}
        onPick={(id) => { setOpen(false); onPick(id); }} />}
    </>
  );
}

type Row = { kind: 'grp'; label: string } | { kind: 'it'; id: string | undefined; r?: ClubRef; label?: string; i: number };

function PickerPop({ ds, value, home, empty, end, anchor, onClose, onPick }: Omit<Props, 'onPick' | 'act'> & { anchor: HTMLElement | null; onClose: () => void; onPick: (id: string | undefined) => void }) {
  const cur = clubRef(ds, value);
  const scopes = [...new Set([cur?.country, home].filter((x): x is string => !!x))];
  const [scope, setScope] = useState<string>(scopes[0] ?? '');
  const [q, setQ] = useState('');
  const [act, setAct] = useState(0);
  const [pos, setPos] = useState({ left: 0, top: 0 });
  const pop = useRef<HTMLDivElement>(null);
  const inp = useRef<HTMLInputElement>(null);

  useLayoutEffect(() => {
    const r = anchor?.getBoundingClientRect();
    if (!r) return;
    const left = Math.max(8, Math.min(window.innerWidth - POP_W - 8, r.left));
    let top = r.bottom + 4;
    if (top + POP_H > window.innerHeight - 8) top = Math.max(8, r.top - POP_H - 4);
    setPos({ left, top });
    inp.current?.focus();
  }, [anchor]);
  useEffect(() => {
    const down = (e: MouseEvent) => { if (!pop.current?.contains(e.target as Node) && !anchor?.contains(e.target as Node)) onClose(); };
    window.addEventListener('mousedown', down);
    return () => window.removeEventListener('mousedown', down);
  }, [anchor, onClose]);

  const rows = useMemo<Row[]>(() => {
    const words = norm(q).split(/\s+/).filter(Boolean);
    const find = (only: string) => {
      const hits: ClubRef[] = [];
      for (const r of clubIndex(ds).values()) {
        if (only && r.country !== only) continue;
        const hay = norm(`${r.name} ${r.city} ${r.id} ${r.country}`);
        if (words.every((w) => hay.includes(w))) hits.push(r);
        if (hits.length >= MAX) break;
      }
      return hits;
    };
    let hits = find(scope);
    // Nichts im gewählten Land: Treffer aus allen Ländern zeigen (mit Hinweis).
    const wide = !!(scope && words.length && !hits.length);
    if (wide) hits = find('');
    const out: Row[] = [];
    if (wide) out.push({ kind: 'grp', label: `Nichts in ${scope} – Treffer aus allen Ländern` });
    let i = 0;
    if (!words.length && empty) out.push({ kind: 'it', id: undefined, label: empty, i: i++ });
    if (!words.length && end) out.push({ kind: 'it', id: CAREER_END, label: 'Karriereende', i: i++ });
    if (!words.length && end) out.push({ kind: 'it', id: CAREER_ELSEWHERE, label: 'Verein unbekannt (Datenlücke)', i: i++ });
    let grp = '';
    for (const r of hits) {
      const g = `${r.country}${r.league ? ` · ${r.league}` : ''}`;
      if (g !== grp) { out.push({ kind: 'grp', label: g }); grp = g; }
      out.push({ kind: 'it', id: r.id, r, i: i++ });
    }
    return out;
  }, [ds, q, scope, empty, end]);
  const items = rows.filter((x): x is Extract<Row, { kind: 'it' }> => x.kind === 'it');
  useEffect(() => setAct(0), [q, scope]);
  useEffect(() => { pop.current?.querySelector('.ed-cpk-it.act')?.scrollIntoView({ block: 'nearest' }); }, [act]);

  const key = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') { e.preventDefault(); onClose(); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); setAct((a) => Math.min(items.length - 1, a + 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setAct((a) => Math.max(0, a - 1)); }
    else if (e.key === 'Enter') { e.preventDefault(); const it = items[act]; if (it) onPick(it.id); }
  };

  return createPortal(
    <div ref={pop} className="ed-cpk-pop" style={{ left: pos.left, top: pos.top, width: POP_W, height: POP_H }} onKeyDown={key}>
      <div className="ed-cpk-search">
        <Icon name="search" size={15} />
        <input ref={inp} className="ed-cpk-q" value={q} placeholder="Verein, Stadt oder ID suchen" onChange={(e) => setQ(e.target.value)} />
      </div>
      <div className="ed-cpk-scope">
        {scopes.map((s) => <button key={s} type="button" className={`rad b3-s ${scope === s ? 'on' : ''}`} onClick={() => setScope(s)}>{s}</button>)}
        <button type="button" className={`rad b3-s ${scope === '' ? 'on' : ''}`} onClick={() => setScope('')}>Alle Länder</button>
      </div>
      <div className="ed-cpk-list">
        {rows.map((x, k) => x.kind === 'grp'
          ? <div key={`g${k}`} className="ed-cpk-grp">{x.label}</div>
          : (
            <button key={x.id ?? '_'} type="button" className={`ed-cpk-it ${x.i === act ? 'act' : ''} ${x.id === value ? 'sel' : ''}`} data-id={x.id ?? ''}
              onMouseEnter={() => setAct(x.i)} onClick={() => onPick(x.id)}>
              {x.r ? <><ClubCrest club={crestClub(ds, x.r)} size={24} /><span className="ed-cpk-n">{x.r.name}</span><span className="ed-cpk-c">{x.r.city}</span></>
                : <span className="ed-cpk-n ed-cpk-special">{x.label}</span>}
            </button>
          ))}
        {!items.length && <div className="ed-cpk-none">Kein Verein gefunden{scope ? ` in ${scope}` : ''}.</div>}
      </div>
    </div>,
    document.body,
  );
}
