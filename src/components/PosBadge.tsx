// =============================================================================
// Positionsetikett in Gruppenfarbe (TW türkis, Abwehr grün, Mittelfeld blau,
// Angriff rot) – einzige Darstellung eines Positionskürzels in Listen.
// =============================================================================
// <PosBadge pos="IV" />          ein Etikett (Archive, Ehrungen, Slot-Positionen)
// <PosBadge p={player} />        bis zu zwei Etiketten (stärkste zuerst) + „+“ bei mehr;
//                                feste Breite, damit Spalten nicht springen.
//                                Hover/Fokus/Tippen: „Positionen“ – je Position Name + Balken der Stärke.
// <PosBadge p={player} single /> nur die stärkste Position (enge Stellen), mit Einblendung.
// `compact` = schmalere Etiketten für enge Listen.
// `count`   = statt „+“ ein grauer Chip „+N“ (die Einblendung zeigt alle Positionen mit Stärke)
//             (Spielerlisten nach Design-Vorbild, components/playerList/).
// Regeln (Schwelle, Reihenfolge) in ui/positionBadges.ts.
// =============================================================================
import type { Player } from '../types';
import { POSITION_NAMES_DE } from '../engine/positions';
import { fallbackPositions, playablePositions, posGroupClass, type PosEntry } from '../ui/positionBadges';
import { vBar } from '../ui/format';
import { useFloatTip } from './status/StatusTip';

interface Props {
  pos?: string | null;
  p?: Player | null;
  single?: boolean;
  compact?: boolean;
  /** Weitere Positionen als Chip „+N“ (Tooltip: welche) statt eines bloßen „+“. */
  count?: boolean;
  className?: string;
}

/** Ein einzelnes Etikett (ohne Einblendung). */
export function PosTag({ pos, compact, className }: { pos: string; compact?: boolean; className?: string }) {
  const g = posGroupClass(pos);
  return <span data-tx="pos" className={`pos-badge${g ? ` ${g}` : ''}${compact ? ' pb-c' : ''}${className ? ` ${className}` : ''}`}>{pos}</span>;
}

export default function PosBadge({ pos, p, single, compact, count, className }: Props) {
  if (!p) return pos ? <PosTag pos={pos} compact={compact} className={className} /> : <span className="pos-badge pb-empty">–</span>;
  return <PlayerPos p={p} single={single} compact={compact} count={count} className={className} />;
}

function PlayerPos({ p, single, compact, count, className }: { p: Player; single?: boolean; compact?: boolean; count?: boolean; className?: string }) {
  const list = playablePositions(p);
  const shown = list.slice(0, single ? 1 : 2);
  const more = !single && list.length > 2;
  const tip = useFloatTip(() => <PosTipBody p={p} list={list} />, list.length, 'pb-tip');
  const label = `Positionen: ${list.map((e) => e.pos).join(', ')}`;
  return (
    <span {...tip.handlers} tabIndex={0} aria-label={label} data-tx="pos"
      className={`posb${single ? ' posb-1' : ''}${compact ? ' posb-c' : ''}${count ? ' posb-n' : ''}${className ? ` ${className}` : ''}`}>
      {shown.map((e) => <PosTag key={e.pos} pos={e.pos} compact={compact} />)}
      {more && (count
        ? <span className="pb-more-n" aria-label={`Weitere Positionen: ${list.slice(2).map((e) => e.pos).join(', ')}`}>+{list.length - 2}</span>
        : <span className="pb-more" aria-hidden="true">+</span>)}
      {tip.layer}
    </span>
  );
}

function TipRow({ e }: { e: PosEntry }) {
  const v = Math.max(0, Math.min(100, e.value));
  return (
    <span className="pb-tip-row" title={`${POSITION_NAMES_DE[e.pos]}: ${e.value}`}>
      <PosTag pos={e.pos} compact />
      <span className="pb-tip-name">{POSITION_NAMES_DE[e.pos]}</span>
      <span className="pb-tip-bar" role="img" aria-label={`Stärke ${e.value}`}><i style={{ width: `${v}%`, background: vBar(e.value) }} /></span>
    </span>
  );
}

/** Einblendung (Wunsch Pascal): „Positionen“, je Position Name + gefüllter Balken für die Stärke dort. */
function PosTipBody({ p, list }: { p: Player; list: PosEntry[] }) {
  const rows = [...list, ...fallbackPositions(p)];
  return (
    <>
      <span className="pb-tip-head">Positionen</span>
      {rows.map((e) => <TipRow key={e.pos} e={e} />)}
    </>
  );
}
