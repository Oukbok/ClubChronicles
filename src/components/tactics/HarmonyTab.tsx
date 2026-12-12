// =============================================================================
// Taktik-Seite, Reiter „Harmonie“ (Wunsch Pascal, Ansicht nach der abgestimmten
// Vorlage): je Nachbar der Aufstellung eine Karte mit Gesicht, Position, Name und
// Stufe, darunter die Gründe in ein bis zwei Sätzen und drei dünne Balken
// (Zusammenspiel, Vergangenheit, Persönliches – ohne Zahlen). Unten: wer die Partner
// sind und was die Harmonie im Spiel bewirkt (in Worten; die Prozentzahl nur in der
// Einblendung). Daten: game/harmonyGame.ts `lineupHarmony` – nie der Zahlenwert.
// =============================================================================
import type { Player, Position } from '../../types';
import { GRADE_LABEL } from '../../engine/harmony';
import type { LinkHarmony } from '../../game/harmonyGame';
import { InfoTip } from '../../ui/InfoTip';
import FaceThumb from '../FaceThumb';
import { PosTag } from '../PosBadge';
import { useFloatTip } from '../status/StatusTip';

import { decSep } from '../../i18n';
export interface Neighbour { link: LinkHarmony; p: Player; pos: Position }

const BARS: [keyof LinkHarmony['parts'], string][] = [['play', 'Zusammenspiel'], ['past', 'Vergangenheit'], ['personal', 'Persönliches']];
const tone = (v: number) => (v >= 60 ? 'hi' : v >= 30 ? 'mid' : 'lo');

/** Wirkung in Worten (Faktor 0,97 … 1,03 aus `playerHarmonyBoost`). */
export function boostWord(f: number): string {
  const pct = (f - 1) * 100;
  return pct >= 1.5 ? 'stärkt ihn deutlich' : pct >= 0.3 ? 'stärkt ihn leicht' : pct > -0.3 ? 'wirkt sich bei ihm kaum aus' : pct > -1.5 ? 'schwächt ihn leicht' : 'schwächt ihn deutlich';
}
const pctText = (f: number) => { const v = Math.round((f - 1) * 1000) / 10; return `${v > 0 ? '+' : v < 0 ? '−' : '±'}${String(Math.abs(v)).replace('.', decSep())} %`; };

function Effect({ boost }: { boost: number }) {
  const tip = useFloatTip(() => <><b>{pctText(boost)} Stärke im Spiel</b><span>Mittel seiner Verbindungen, höchstens ±3 %.</span></>, boost, 'tax-tip');
  return <span className="tax-hm-eff" {...tip.handlers} tabIndex={0}>Die Harmonie {boostWord(boost)}{tip.layer}</span>;
}

export function HarmonyTab({ me, list, boost }: { me: Player | undefined; list: Neighbour[]; boost: number | undefined }) {
  if (!me) return <div className="tax-hm-none">Besetze den Platz unter Aufstellung – dann siehst du hier, wie gut der Spieler mit seinen Nachbarn harmoniert.</div>;
  const anyWide = list.some((n) => n.link.wide);
  return (
    <div className={`tax-hm${list.length >= 4 ? ' mid' : ''}${list.length >= 5 ? ' dense' : ''}${list.length >= 6 ? ' max' : ''}`} data-n={list.length}>
      <div className="tax-hm-cols" aria-hidden="true">{BARS.map(([k, label]) => <span key={k}>{label}</span>)}</div>
      <div className="tax-hm-list">
        {list.map(({ link, p, pos }) => (
          <div key={p.id} className="tax-hm-card" data-grade={link.grade} data-pid={p.id}>
            <div className="tax-hm-top">
              <FaceThumb p={p} size={30} />
              <PosTag pos={pos} compact />
              <b>{p.lastName}</b>
              <span className={`tax-htag g-${link.grade}`}>{GRADE_LABEL[link.grade]}</span>
            </div>
            <div className="tax-hm-why" title={link.reasons.slice(0, 2).join(' ')}>{link.reasons.slice(0, 2).join(' ')}</div>
            <div className="tax-hm-bars">
              {BARS.map(([k, label]) => (
                <div key={k} className="tax-hm-bar" title={label}><span>{label}</span><i><b className={tone(link.parts[k])} style={{ width: `${Math.max(3, Math.min(100, link.parts[k]))}%` }} /></i></div>
              ))}
            </div>
          </div>
        ))}
        {!list.length && <div className="tax-hm-none">Ohne Nachbarn in der Aufstellung gibt es keine Verbindungen.</div>}
      </div>
      <div className="tax-hm-note">
        <span>Partner von {me.lastName} sind seine Nachbarn in der Aufstellung{list.length ? `: ${list.map((n) => n.p.lastName).join(', ')}` : ''}.{anyWide ? ' Auf der Außenbahn gehören Vorder- und Hintermann der Seite immer dazu.' : ''} </span>
        {boost != null && <Effect boost={boost} />}
        <span>. Gute Harmonie stärkt beide Spieler, Reibung schwächt sie.</span> <InfoTip k="harmonie" />
      </div>
    </div>
  );
}
