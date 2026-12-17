// Auswahl des Hintergrundbildes (Wunsch Pascal 17.12.2026): kleines Bildsymbol links im Footer.
// Öffnet über dem Footer eine Leiste mit „Automatisch“ (Jahrzehnt des Spieldatums) und den
// sieben Epochen 1970er–2030er, jeweils mit dem Bild des aktuellen Bereichs als Vorschau.
// Logik und Bildadressen: ui/backdrop.ts. Nur im hellen Look (im Dunkeln liegt das Stadion bei Nacht).
import { useEffect, useRef, useState } from 'react';
import Icon from '../components/Icon';
import type { AppSettings } from '../engine/save';
import { BACKDROP_ERAS, backdropSrc, eraOfYear, type BackdropSetting } from '../ui/backdrop';

const eraLabel = (e: string) => `${e}er`;

export function BackdropPicker({ settings, onSettings, year }: {
  settings: AppSettings; onSettings: (s: AppSettings) => void; year: number;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!open) return;
    const down = (e: PointerEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('pointerdown', down);
    window.addEventListener('keydown', key);
    return () => { window.removeEventListener('pointerdown', down); window.removeEventListener('keydown', key); };
  }, [open]);

  const cur: BackdropSetting = settings.backdropEra ?? 'auto';
  const area = typeof document === 'undefined' ? undefined : document.documentElement.dataset.area;
  const autoEra = eraOfYear(year);
  const pick = (v: BackdropSetting) => { onSettings({ ...settings, backdropEra: v }); setOpen(false); };
  const opts: { v: BackdropSetting; label: string; sub: string; img: string }[] = [
    { v: 'auto', label: 'Automatisch', sub: eraLabel(autoEra), img: backdropSrc(autoEra, area) },
    ...BACKDROP_ERAS.map((e) => ({ v: e as BackdropSetting, label: eraLabel(e), sub: e === autoEra ? 'heute' : '', img: backdropSrc(e, area) })),
  ];

  return (
    <span className="bdp" ref={ref}>
      <button type="button" className={`bdp-btn${open ? ' on' : ''}`} aria-label="Hintergrundbild wählen" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <Icon name="backdrop" size={18} />
      </button>
      {open && (
        <div className="bdp-pop" role="listbox" aria-label="Hintergrundbild">
          <div className="bdp-head">Hintergrundbild</div>
          <div className="bdp-grid">
            {opts.map((o) => (
              <button key={o.v} type="button" role="option" aria-selected={cur === o.v} className={`bdp-opt${cur === o.v ? ' sel' : ''}`} onClick={() => pick(o.v)}>
                <span className="bdp-thumb" style={{ backgroundImage: `url("${o.img}")` }} />
                <span className="bdp-lab">{o.label}</span>
                <span className="bdp-sub">{o.sub}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </span>
  );
}
