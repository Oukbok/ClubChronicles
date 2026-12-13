// =============================================================================
// Sterne mit Spanne (Wunsch Pascal): fünf Vektor-Sterne (scharf in jeder Größe),
// je Stern in Vierteln gefüllt: links unten, links oben, rechts unten, rechts oben. Sicherer Teil (bis `lo`)
// gelb, geschätzter Teil (`lo` bis `hi`) hellgelb, Rest leer (nur grauer Umriss). Farben wie im
// Transfermarkt-Mockup (Wunsch Pascal 30.11.): Tokens `--star-*` in 00-base.css / 31-dossier.css. Hover/Fokus/Tippen zeigt
// nur „Potenzial: x–y Sterne“ (Wunsch Pascal 12/2026: kein Erklärsatz) (status/StatusTip.tsx `useFloatTip`).
// =============================================================================
import { useId } from 'react';
import { useFloatTip } from './status/StatusTip';

import { decSep } from '../i18n';
/** Fünfzackiger Stern im Raster 0..24 (neuer Symbolsatz 12/2026; abgerundete Spitzen über stroke-linejoin). */
const STAR = 'M12 2L14.76 8.2L21.51 8.91L16.47 13.45L17.88 20.09L12 16.7L6.12 20.09L7.53 13.45L2.49 8.91L9.24 8.2Z';

/** Reihenfolge der Viertel (Wunsch Pascal): ¼ links unten, ½ = ganze linke Hälfte, ¾ = dazu rechts unten, dann rechts oben. */
const QUARTERS: [number, number, number, number][] = [[0, 12.4, 12, 11.6], [0, 0, 12, 12.4], [12, 12.4, 12, 11.6], [12, 0, 12, 12.4]];

/** Viertel des Sterns von Anteil f0 bis f1 (Schritte zu 0,25) als Rechtecke; ganzer Stern = Rechteck. */
function sector(x: number, f0: number, f1: number): string {
  if (f1 - f0 >= 0.999) return `M${x} 0h24v24h-${24}z`;
  let d = '';
  for (let q = Math.round(f0 * 4); q < Math.round(f1 * 4); q++) {
    const [qx, qy, w, h] = QUARTERS[q];
    d += `M${x + qx} ${qy}h${w}v${h}h-${w}z`;
  }
  return d;
}

const fmt = (x: number) => String(Math.round(x * 100) / 100).replace('.', decSep());
export const starText = (lo: number, hi: number) => (lo === hi ? `${fmt(lo)} Sterne` : `${fmt(lo)}–${fmt(hi)} Sterne`);

export function StarRating({ lo, hi, size = 22, label, plain }: {
  /** sicher (gelb) bis lo, geschätzt (weiß) bis hi – je in Vierteln 0..5 */
  lo: number; hi: number; size?: number;
  /** Titel im Hover, z. B. „Potenzial“ */
  label: string;
  /** Ohne Hover/Fokus – für Sterne innerhalb eines Knopfes (Listenzeile). */
  plain?: boolean;
}) {
  const id = useId().replace(/:/g, '');
  const a = Math.max(0, Math.min(5, Math.round(lo * 4) / 4));
  const b = Math.max(a, Math.min(5, Math.round(hi * 4) / 4));
  const tip = useFloatTip(() => (
    <>
      <b>{label}: </b><span className="st-tip-val">{starText(a, b)}</span>
    </>
  ), `${a}|${b}`);
  const gap = 2;
  const w = 5 * 24 + 4 * gap;
  return (
    <span className="mk-stars" {...(plain ? {} : { tabIndex: 0, ...tip.handlers })} aria-label={`${label}: ${starText(a, b)}`}>
      <svg viewBox={`0 0 ${w} 24`} width={(size * w) / 24} height={size} aria-hidden>
        <defs>
          <clipPath id={`${id}s`}>{[0, 1, 2, 3, 4].map((i) => <path key={i} d={STAR} transform={`translate(${i * (24 + gap)} 0)`} />)}</clipPath>
        </defs>
        {[0, 1, 2, 3, 4].map((i) => <path key={i} className="mk-star-bg" d={STAR} transform={`translate(${i * (24 + gap)} 0)`} />)}
        <g clipPath={`url(#${id}s)`}>
          {[0, 1, 2, 3, 4].map((i) => {
            const x = i * (24 + gap);
            const sure = Math.max(0, Math.min(1, a - i)), est = Math.max(0, Math.min(1, b - i));
            // Viertel in fester Reihenfolge (Wunsch Pascal): links unten → links oben → rechts unten → rechts oben,
            // der Rest bleibt leer – alle Sterne gleich breit, ein halber Stern ist die linke Hälfte.
            return (
              <g key={i}>
                {est > sure && <path className="mk-star-est" d={sector(x, sure, est)} />}
                {sure > 0 && <path className="mk-star-sure" d={sector(x, 0, sure)} />}
              </g>
            );
          })}
        </g>
        {/* Umriss wie im Mockup (Wunsch Pascal): sicher dunkleres Gold, Spanne helles Gold, leer grau ohne Füllung */}
        {[0, 1, 2, 3, 4].map((i) => <path key={i} className={`mk-star-line ${a > i ? 'sure' : b > i ? 'est' : 'empty'}`} d={STAR} transform={`translate(${i * (24 + gap)} 0)`} />)}
      </svg>
      {!plain && tip.layer}
    </span>
  );
}

/** Kenntnisse als senkrechter Balken (unten → oben), Farbe rot → grün (Wunsch Pascal). */
export function KnowledgeBar({ k, word }: { k: number; word: string }) {
  const pct = Math.round(Math.max(0, Math.min(1, k)) * 100);
  const lvl = k >= 0.8 ? 5 : k >= 0.6 ? 4 : k >= 0.4 ? 3 : k >= 0.2 ? 2 : 1;
  const tip = useFloatTip(() => (
    <>
      <b>Kenntnisse: </b><span className="st-tip-val">{pct} %</span> – {word}
      <div className="mk-tip-note">Je mehr du über einen Spieler weißt, desto enger die Spannen bei Stärke, Potenzial, Wert und Gehalt. Mehr erfährst du über Spiele gegen seinen Verein, Medien, Scouting-Mitarbeiter und Scouting-Aufträge.</div>
    </>
  ), pct);
  return (
    <span className="mk-know" tabIndex={0} aria-label={`Kenntnisse ${pct} %`} {...tip.handlers}>
      <span className={`mk-know-fill lv${lvl}`} style={{ height: `${Math.max(6, pct)}%` }} />
      {tip.layer}
    </span>
  );
}
