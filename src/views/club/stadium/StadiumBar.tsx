// =============================================================================
// STADION › Knopfleiste unten (Wahl Pascal 15.12.2026, Mockup 02 „Kacheln mit Kennzahl“):
// acht gleich breite Kacheln füllen die Leiste, jede mit Namen und darunter einem echten
// Wert – was dahinter steckt, sieht man ohne Klick. Kein langer Hinweistext mehr: die
// Bedienung steht als Erklärung an der Ansicht-Kachel, Rückmeldungen (Bau beauftragt)
// in der Planen-Kachel. Wetter, Uhrzeit und Torjubel der Spieltagsansicht sitzen in der
// Spieltag-Karte oben rechts (FinalCard). Feste Höhe, nichts verschiebt sich.
// =============================================================================
import type { ReactNode } from 'react';
import Select from '../../../ui/Select';

export interface BarTile {
  key: string;
  title: ReactNode;
  sub: ReactNode;
  /** Erklärung beim Überfahren (ui/titleTips.ts). */
  tip?: string;
  on?: boolean;
  primary?: boolean;
  disabled?: boolean;
  badge?: number;
  onClick?: () => void;
  /** Alte Klassennamen (Tests, Spieltagsansicht): sv-plan-btn, sv-compare … */
  cls?: string;
}

export function BarTileButton({ tile }: { tile: BarTile }) {
  return (
    <button type="button" className={`sv-tile sv-tile-${tile.key}${tile.primary ? ' pri' : ''}${tile.on ? ' on' : ''}${tile.cls ? ` ${tile.cls}` : ''}`} aria-pressed={tile.on ?? undefined}
      disabled={tile.disabled} title={tile.tip} onClick={tile.onClick}>
      <b>{tile.title}{tile.badge ? <em>{tile.badge}</em> : null}</b>
      <small>{tile.sub}</small>
    </button>
  );
}

/** Ansicht als Kachel: Auswahlliste in Kachelgröße, darunter die Zeile, was anklickbar ist. */
export function ViewTile({ value, options, onChange, sub, tip }: {
  value: string | null; options: { value: string; label: string }[]; onChange: (v: string) => void; sub: ReactNode; tip: string;
}) {
  return (
    <div className="sv-tile sv-tile-view" title={tip}>
      <Select className="sv-tile-sel sv-modes" size="l" aria-label="Ansicht" placeholder="Ansicht" value={value} onChange={onChange} listHeight={420}
        options={options} />
      <small>{sub}</small>
    </div>
  );
}
