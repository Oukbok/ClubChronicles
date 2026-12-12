// =============================================================================
// Führungsspieler-Zeichen (Wunsch Pascal: „ein Symbol immer hinter seinem Namen“).
// Kleines Wappenschild mit Winkeln in Bronze/Silber/Gold (1/2/3 Winkel – auch ohne
// Farbe lesbar) hinter dem Namen jedes Spielers mit Teambonus (engine/teamBoost.ts).
// Gezeichnet als SVG, Größe 0,8 em, steht auf der Grundlinie des Namens.
// Zeigen/Fokus/Tippen: Erklärung über useFloatTip (wie Positions-Etiketten).
// <PlayerLink> hängt es selbst an; Stellen ohne PlayerLink nutzen <LeaderMark p={…} />
// oder <LeaderName p={…}>Name</LeaderName> (Name kürzbar, Zeichen bleibt sichtbar).
// CSS `.ldm*` in styles/28-leadermark.css.
// =============================================================================
import { useId, type ReactNode } from 'react';
import { BOOST_DE, BOOST_PCT, TEAM_BOOST_CAP, type TeamBoost } from '../../engine/teamBoost';
import { useFloatTip } from '../status/StatusTip';

import { decSep } from '../../i18n';
const pct = (v: number) => `${String(Math.round(v * 1000) / 10).replace('.', decSep())} %`;

/** Erklärsatz zum Zeichen (Tooltip, Wiki-Abgleich). */
export function leaderText(t: TeamBoost): string {
  return `Führungsspieler ${BOOST_DE[t]}: reißt seinen Mannschaftsteil mit (+${pct(BOOST_PCT[t])} für Abwehr, Mittelfeld oder Angriff, je nachdem wo er spielt; je Teil höchstens +${pct(TEAM_BOOST_CAP)})`;
}

/** Winkel nach oben (neuer Symbolsatz 12/2026): Spitze je Stufe, 24er-Raster. */
const CHEVRONS: Record<TeamBoost, number[]> = { bronze: [9], silver: [7, 11], gold: [5, 9, 13] };

/** Metallverlauf je Stufe (Wunsch Pascal 6.12.2026: „wie echtes Silber glänzen“): dunkel – hell – Glanzlicht – hell – dunkel. */
const METAL: Record<TeamBoost, string> = { bronze: 'bronze', silver: 'silber', gold: 'gold' };

/** Nur das gezeichnete Schild (auch für Legenden/Wiki). */
export function LeaderShield({ tier }: { tier: TeamBoost }) {
  const id = `ldm-g-${useId().replace(/:/g, '')}`;
  const m = METAL[tier];
  const stop = (o: number, n: 1 | 2 | 3) => <stop offset={o} style={{ stopColor: `var(--hon-${m}-${n})` }} />;
  return (
    <svg className={`ldm-svg ldm-${tier}`} viewBox="2 1 20 22" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          {stop(0, 1)}{stop(0.22, 2)}{stop(0.42, 1)}{stop(0.52, 1)}{stop(0.72, 2)}{stop(1, 3)}
        </linearGradient>
      </defs>
      <path className="ldm-shield" d="M3 2H21V10C21 16 17 20 12 22C7 20 3 16 3 10Z" style={{ fill: `url(#${id})` }} />
      {CHEVRONS[tier].map((y) => <path key={y} className="ldm-chev" d={`M8 ${y + 2}L12 ${y}L16 ${y + 2}`} />)}
    </svg>
  );
}

function Mark({ tier }: { tier: TeamBoost }) {
  const tip = useFloatTip(() => <span className="ldm-tip-row"><LeaderShield tier={tier} /><span>{leaderText(tier)}</span></span>, tier, 'ldm-tip');
  return (
    <span {...tip.handlers} className="ldm" tabIndex={0} role="img" aria-label={leaderText(tier)} data-leader={tier}>
      <LeaderShield tier={tier} />
      {tip.layer}
    </span>
  );
}

/** Zeichen hinter dem Namen – nichts, wenn der Spieler kein Führungsspieler ist. */
export function LeaderMark({ p, tier }: { p?: { teamBoost?: TeamBoost } | null; tier?: TeamBoost | null }) {
  const t = tier ?? p?.teamBoost;
  return t ? <Mark tier={t} /> : null;
}

/**
 * Name + Zeichen: ohne Teambonus nur der Name (unverändert), sonst ein Inline-Flex-Paar,
 * in dem der Name gekürzt wird und das Zeichen stehen bleibt. Mit `className` trägt der
 * äußere Span diese Klasse in beiden Fällen (ersetzt z. B. `<span className="mk-pname">`).
 */
export function LeaderName({ p, tier, children, className = '' }: {
  p?: { teamBoost?: TeamBoost } | null; tier?: TeamBoost | null; children: ReactNode; className?: string;
}) {
  const t = tier ?? p?.teamBoost;
  if (!t) return className ? <span className={className}>{children}</span> : <>{children}</>;
  return <span className={`ldm-wrap${className ? ` ${className}` : ''}`}><span className="ldm-name">{children}</span><Mark tier={t} /></span>;
}

const TIERS: TeamBoost[] = ['gold', 'silver', 'bronze'];

/** Kleine Legende: je vorhandener Stufe Schild + Anzahl (Kader › Kader). */
export function LeaderLegend({ players }: { players: { teamBoost?: TeamBoost }[] }) {
  const n = (t: TeamBoost) => players.filter((p) => p.teamBoost === t).length;
  return (
    <span className="ldm-legend">
      {TIERS.filter((t) => n(t) > 0).map((t) => (
        <span key={t} title={leaderText(t)}><LeaderShield tier={t} />{BOOST_DE[t]} {n(t)}</span>
      ))}
    </span>
  );
}
