// =============================================================================
// Spielerkarte auf dem Spielfeld (Aufstellung, Bank, Taktik-Seite): Position,
// Stärke auf der Position in der Farbe der Vertrautheit, Gesicht, Nachname;
// optional darunter eine Zusatzzeile (Taktik-Seite: Name der Rolle).
// CSS `.lu-card*` in 08-lineup-match.css und 28-faces.css.
// =============================================================================
import type { Player, Position } from '../../types';
import { familiarity, positionSuitability } from '../../engine/positions';
import { posGroupClass } from '../../ui/positionBadges';
import FaceThumb from '../FaceThumb';
import { LeaderName } from '../player/LeaderMark';
import { CaptainMark } from './CaptainMark';

const isOut = (p: Player) => p.availability !== 'available' || !!p.injury || p.suspensionMatches > 0;

export function LineupCard({ p, pos, captain, small, sub, face = 50 }: {
  p: Player; pos: Position; captain: boolean; small?: boolean;
  /** Zusatzzeile unter dem Namen (z. B. Rolle). */
  sub?: string;
  /** Breite des Gesichts über der Karte in px. */
  face?: number;
}) {
  const suit = positionSuitability(p, pos);
  // Box in der Farbe der Eignung auf der Position (Vertrautheit), nicht der Stärke (Wunsch Pascal).
  const fam = Math.round(p.positionSkill?.v[pos] ?? familiarity(p, pos) * 100);
  const famCls = fam >= 90 ? 'f4' : fam >= 70 ? 'f3' : fam >= 50 ? 'f2' : 'f1';
  return (
    <div className={`lu-card ${small ? 'sm' : ''} ${isOut(p) ? 'out' : ''}`}>
      <div className="lu-card-top">
        <span className={`lu-card-pos ${posGroupClass(pos)}`}>{pos}</span>
        {captain && <CaptainMark />}
        <span className={`lu-card-suit ${famCls}`} title={`Stärke auf dieser Position ${suit} · Vertrautheit ${fam} %`}>{suit}</span>
      </div>
      {!small && <FaceThumb p={p} size={face} className="lu-card-head" />}
      <div className="lu-card-name">{small && <FaceThumb p={p} size={16} className="lu-card-face" />}<LeaderName p={p}>{p.lastName}</LeaderName></div>
      {sub != null && <div className="lu-card-sub">{sub}</div>}
    </div>
  );
}

/** Leerer Platz. */
export function EmptyCard({ pos, sub }: { pos: Position; sub?: string }) {
  return (
    <div className="lu-card empty">
      <div className="lu-card-top"><span className={`lu-card-pos ${posGroupClass(pos)}`}>{pos}</span></div>
      <div className="lu-card-name dim">frei</div>
      {sub != null && <div className="lu-card-sub">{sub}</div>}
    </div>
  );
}
