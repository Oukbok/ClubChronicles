// Betragsfeld auf Fotobühnen (Privat › Vermögen, Wahl Pascal 15.12.2026 Mockup 02 „Betrag je Topf“):
// −  [Betrag frei eintippen]  +. Wert intern in DM (nominal), Anzeige/Eingabe in der Landeswährung.
import { useState } from 'react';
import { currencyAt } from '../../engine/economy';
import { decSep } from '../../i18n';

const thou = () => (decSep() === ',' ? '.' : ',');
const group = (n: number) => String(Math.max(0, Math.round(n))).replace(/\B(?=(\d{3})+(?!\d))/g, thou());

export function MoneyStepper({ value, step, year, onChange, label }: {
  value: number; step: number; year: number; onChange: (v: number) => void; label: string;
}) {
  const cur = currencyAt(year);
  const [edit, setEdit] = useState<string | null>(null);
  const shown = edit ?? group(value * cur.perDM);
  const commit = (txt: string) => {
    const n = Number(txt.replace(/[^\d]/g, ''));
    onChange(Number.isFinite(n) ? n / cur.perDM : 0);
  };
  return (
    <div className="pv-amt" role="group" aria-label={label}>
      <button type="button" className="pv-amt-b" disabled={value <= 0} onClick={() => onChange(Math.max(0, value - step))} aria-label={`${label} weniger`}>−</button>
      <label className="pv-amt-v">
        <input inputMode="numeric" value={shown} aria-label={label}
          onFocus={(e) => { setEdit(group(value * cur.perDM)); e.currentTarget.select(); }}
          onChange={(e) => { setEdit(e.target.value); commit(e.target.value); }}
          onBlur={() => setEdit(null)}
          onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }}
          style={{ width: `${Math.max(4, shown.length + 1)}ch` }} />
        <span translate="no">{cur.unit}</span>
      </label>
      <button type="button" className="pv-amt-b" onClick={() => onChange(value + step)} aria-label={`${label} mehr`}>+</button>
    </div>
  );
}
