// =============================================================================
// MASSENÄNDERUNG (Umbau 12/2026, Mockup 10): Leiste unten in einer Liste, sobald Zeilen
// markiert sind. Feld wählen, bei Zahlen „setzen auf / erhöhen um / senken um“, Wert, „Auf N
// anwenden“ – ein Schritt für Rückgängig (Strg+Z). Dazu Markierung löschen und aufheben.
// Markieren: Kästchen je Zeile, Umschalt+Klick = Bereich, Kästchen im Kopf = alle im Filter.
// Für Tests: `.ed-mb`, `[data-act=bulk-field|bulk-mode|bulk-value|bulk-apply|bulk-delete|bulk-clear]`.
// =============================================================================
import { useRef, useState } from 'react';
import Icon from '../components/Icon';
import Select from '../ui/Select';

import { decSep } from '../i18n';
export interface BulkField<T> {
  key: string;
  label: string;
  /** Zahl: setzen/erhöhen/senken in Schritten `step`, begrenzt auf min–max. Auswahl: nur setzen. */
  num?: { min: number; max: number; step: number; fmt?: (v: number) => string };
  options?: { value: string; label: string }[];
  get: (row: T) => number | string | undefined;
  set: (row: T, v: number | string) => void;
}

type Mode = 'set' | 'inc' | 'dec';
const MODES: [Mode, string][] = [['set', 'setzen auf'], ['inc', 'erhöhen um'], ['dec', 'senken um']];

function numOpts(n: NonNullable<BulkField<unknown>['num']>, delta: boolean) {
  const out: { value: string; label: string }[] = [];
  const lo = delta ? n.step : n.min;
  const hi = delta ? n.max - n.min : n.max;
  for (let v = lo; v <= hi + 1e-9 && out.length < 200; v += n.step) {
    const x = Math.round(v * 1000) / 1000;
    out.push({ value: String(x), label: n.fmt ? n.fmt(x) : String(x).replace('.', decSep()) });
  }
  return out;
}

/** Ergebnis eines Feldes für eine Zeile (oder undefined = unverändert). */
export function bulkValue<T>(f: BulkField<T>, row: T, mode: Mode, value: string): number | string | undefined {
  if (!f.num) return value === '' ? undefined : value;
  const v = Number(value);
  if (Number.isNaN(v)) return undefined;
  const cur = Number(f.get(row) ?? f.num.min);
  const next = mode === 'set' ? v : mode === 'inc' ? cur + v : cur - v;
  return Math.round(Math.min(f.num.max, Math.max(f.num.min, next)) * 1000) / 1000;
}

export function BulkBar<T>({ rows, fields, noun, onApply, onDelete, onClear }: {
  rows: T[]; fields: BulkField<T>[]; noun: [string, string];
  onApply: () => void; onDelete?: () => void; onClear: () => void;
}) {
  const [fk, setFk] = useState(fields[0]?.key ?? '');
  const [mode, setMode] = useState<Mode>('set');
  const [value, setValue] = useState('');
  const f = fields.find((x) => x.key === fk) ?? fields[0];
  const m: Mode = f?.num ? mode : 'set';
  const opts = !f ? [] : f.num ? numOpts(f.num, m !== 'set') : f.options ?? [];
  const val = opts.some((o) => o.value === value) ? value : '';
  const changes = !f || val === '' ? 0 : rows.filter((r) => { const n = bulkValue(f, r, m, val); return n !== undefined && n !== f.get(r); }).length;
  const n = rows.length;
  const apply = () => {
    if (!f) return;
    for (const r of rows) { const nv = bulkValue(f, r, m, val); if (nv !== undefined && nv !== f.get(r)) f.set(r, nv); }
    onApply();
  };
  return (
    <div className="ed-mb" data-n={n}>
      {!f && <div className="ed-mb-main"><span className="ed-mb-n"><b>{n}</b> markiert</span></div>}
      {f && <div className="ed-mb-main">
        <span className="ed-mb-n"><b>{n}</b> markiert</span>
        <span className="ed-mb-l">Feld</span>
        <Select className="ed-sel" value={f.key} onChange={(v) => { setFk(v); setValue(''); }} data-act="bulk-field" options={fields.map((x) => ({ value: x.key, label: x.label }))} />
        {f.num && (
          <span className="ed-mb-modes" data-act="bulk-mode">
            {MODES.map(([k, label]) => <button key={k} type="button" className={`rad ${m === k ? 'on' : ''}`} data-value={k} onClick={() => { setMode(k); setValue(''); }}>{label}</button>)}
          </span>
        )}
        {!f.num && <span className="ed-mb-l">setzen auf</span>}
        <Select className="ed-sel ed-mb-v" value={val} onChange={setValue} data-act="bulk-value" options={[{ value: '', label: 'Wert wählen' }, ...opts]} />
        <span className="ed-mb-prev">{val === '' ? '' : changes ? `ändert ${changes} von ${n}` : 'ändert nichts'}</span>
        <button type="button" className="b3 b3-s b3-primary" data-act="bulk-apply" disabled={!changes} onClick={apply}>Auf {n} anwenden</button>
      </div>}
      <div className="ed-mb-sub">
        {onDelete && <BulkDelete n={n} noun={noun} onDelete={onDelete} />}
        <button type="button" className="b3 b3-s" data-act="bulk-clear" onClick={onClear}>Markierung aufheben</button>
        <span className="ed-hint">Alles auf einmal rückgängig mit Strg+Z</span>
      </div>
    </div>
  );
}

/** Löschen mit zweitem Klick zur Bestätigung (kein Browser-Dialog). */
function BulkDelete({ n, noun, onDelete }: { n: number; noun: [string, string]; onDelete: () => void }) {
  const [ask, setAsk] = useState(false);
  const t = useRef<number>();
  return ask
    ? <button type="button" className="b3 b3-s ed-mb-del on" data-act="bulk-delete-ok" onClick={() => { setAsk(false); onDelete(); }}><Icon name="trash" size={15} /> Wirklich {n} {n === 1 ? noun[0] : noun[1]} löschen?</button>
    : <button type="button" className="b3 b3-s ed-mb-del" data-act="bulk-delete" onClick={() => { setAsk(true); window.clearTimeout(t.current); t.current = window.setTimeout(() => setAsk(false), 4000); }}><Icon name="trash" size={15} /> Löschen</button>;
}

/** Markierung mit Umschalt+Klick-Bereich über die sichtbare Reihenfolge. */
export function useMarks(order: string[]) {
  const [marks, setMarks] = useState<Set<string>>(new Set());
  const last = useRef<string | null>(null);
  const toggle = (id: string, shift: boolean) => {
    const from = last.current;
    setMarks((m) => {
      const next = new Set(m);
      const on = !m.has(id);
      if (shift && from && order.includes(from)) {
        const a = order.indexOf(from), b = order.indexOf(id);
        for (const x of order.slice(Math.min(a, b), Math.max(a, b) + 1)) { if (on) next.add(x); else next.delete(x); }
      } else if (on) next.add(id); else next.delete(id);
      return next;
    });
    last.current = id;
  };
  const allOn = order.length > 0 && order.every((id) => marks.has(id));
  const toggleAll = () => setMarks((m) => { const next = new Set(m); for (const id of order) { if (allOn) next.delete(id); else next.add(id); } return next; });
  return { marks, setMarks, toggle, allOn, toggleAll, clear: () => setMarks(new Set()) };
}
