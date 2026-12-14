// =============================================================================
// <Seg> — Segment-Umschalter des Knopf-Systems (CSS `.seg3` in 29-buttons.css)
// =============================================================================
// Wenige gleichrangige Ansichten („Gesamt / Heim / Auswärts / Form“) als
// Segmentleiste (gewählt Navy gefüllt). Ab `maxSeg` Einträgen – oder wenn die
// Leiste nicht in ihren Platz passt (lange Übersetzungen, enge Boxen) – wird
// daraus automatisch eine Auswahlliste (ui/Select), damit nichts umbricht,
// abgeschnitten oder gequetscht wird (Wunsch Pascal 14.12.2026: „Knöpfe oder
// Dropdown, je nachdem, was der Platz zulässt“). Die Messung läuft vor dem
// ersten Zeichnen und nach der Übersetzung im DOM; nach dem Klick ändert sich nichts.
// =============================================================================
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import Select from './Select';

export interface SegOption<T extends string | number> {
  v: T;
  label: ReactNode;
  disabled?: boolean;
  title?: string;
}

export default function Seg<T extends string | number>({
  value, options, onChange, size = 'm', fill, maxSeg = 6, selectWidth = 220, className, 'aria-label': ariaLabel,
}: {
  value: T;
  options: SegOption<T>[];
  onChange: (v: T) => void;
  size?: 's' | 'm' | 'l';
  /** Volle Breite, Felder gleich breit. */
  fill?: boolean;
  /** Ab so vielen Einträgen Auswahlliste statt Segmenten (passt die Leiste nicht, ohnehin). */
  maxSeg?: number;
  selectWidth?: number;
  className?: string;
  'aria-label'?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  // Platzmangel gemessen: Breite, die die Leiste hatte (für die Auswahlliste), sonst null.
  // Schlüssel = Beschriftungen: ändern sie sich (andere Ansicht/Sprache), wird neu gemessen.
  const sig = options.map((o) => (typeof o.label === 'string' || typeof o.label === 'number' ? String(o.label) : String(o.v))).join('|');
  const [tight, setTight] = useState<{ sig: string; w: number } | null>(null);
  const isTight = tight?.sig === sig;
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || isTight) return;
    const check = () => {
      if (el.scrollWidth - el.clientWidth > 1) setTight({ sig, w: el.clientWidth });
    };
    check();
    // Die Sprachschicht übersetzt Texte erst im DOM (i18n/dom.ts): danach noch einmal messen.
    const mo = new MutationObserver(check);
    mo.observe(el, { subtree: true, childList: true, characterData: true });
    const raf = requestAnimationFrame(check);
    return () => { mo.disconnect(); cancelAnimationFrame(raf); };
  }, [sig, isTight]);
  if (options.length > maxSeg || isTight) {
    return (
      <Select
        className={className}
        size={size}
        width={isTight ? Math.max(120, Math.min(selectWidth, tight!.w)) : selectWidth}
        aria-label={ariaLabel}
        value={value}
        onChange={(raw) => {
          const hit = options.find((o) => String(o.v) === raw);
          if (hit) onChange(hit.v);
        }}
        options={options.map((o) => ({ value: o.v, label: o.label, disabled: o.disabled }))}
      />
    );
  }
  return (
    <span
      ref={ref}
      className={`seg3${size !== 'm' ? ` seg3-${size}` : ''}${fill ? ' seg3-fill' : ''}${className ? ` ${className}` : ''}`}
      role="group"
      aria-label={ariaLabel}
    >
      {options.map((o) => (
        <button
          key={String(o.v)}
          type="button"
          className={value === o.v ? 'on' : ''}
          aria-pressed={value === o.v}
          disabled={o.disabled}
          title={o.title}
          onClick={() => onChange(o.v)}
        >
          {o.label}
        </button>
      ))}
    </span>
  );
}
