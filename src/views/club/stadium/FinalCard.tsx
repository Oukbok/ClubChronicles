// =============================================================================
// STADION › SPIELTAG – FINALTAG (Wunsch Pascal 14.12.2026). Karte oben rechts in der
// Spieltagsansicht: steht ein Endspiel des eigenen Vereins an (oder ist es gerade
// gespielt), zeigt das Modell den Pokal auf dem Podest am Spielertunnel. Knöpfe
// spielen das Einlaufen und die Siegerehrung ab. Ohne Endspiel lässt sich der
// Finaltag als Vorschau einschalten. Feste Größe, nichts verschiebt sich.
// =============================================================================
import type { ReactNode } from 'react';
import type { FinalDay } from '../../../game/finalCeremony';
import type { CeremonyPhase } from '../../../stadium3d/ceremony';
import { t, tr } from '../../../i18n';

const fmtD = (iso: string) => `${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(0, 4)}`;

interface Props {
  final: FinalDay | null; myId: string;
  /** Finaltag im Modell an (bei Endspiel immer, sonst Vorschau). */
  on: boolean; onToggle: () => void;
  phase: CeremonyPhase | null; onPlay: (p: CeremonyPhase) => void;
  /** Wetter/Uhrzeit-Wahl (WeatherPick) – seit 15.12.2026 hier statt in der Knopfleiste. */
  weather?: ReactNode;
  /** Torjubel in der Kurve (nur mit Fans). */
  onGoal?: () => void; goalTip?: string;
}

export function FinalCard({ final, myId, on, onToggle, phase, onPlay, weather, onGoal, goalTip }: Props) {
  const done = !!final?.winner;
  const line = final
    ? t('{0} gegen {1} · {2}', tr(final.comp), final.oppName, fmtD(final.date))
    : 'Kein Endspiel in Sicht. Der Finaltag lässt sich als Vorschau ansehen.';
  const result = done ? (final!.winner === myId ? 'Gewonnen – dein Verein reckt den Pokal.' : t('Verloren – {0} reckt den Pokal.', final!.oppName)) : final ? 'Siegerehrung als Vorschau mit deinem Verein.' : '';
  return (
    <div className="sv-final" onClick={(e) => e.stopPropagation()}>
      <div className="sv-final-head">
        <b>Spieltag</b>
        <button className="b3 b3-s sv-goal" disabled={!onGoal} onClick={onGoal} title={goalTip}>Tor!</button>
      </div>
      <div className="sv-final-wx">{weather}</div>
      <div className="sv-final-head sv-final-sub">
        <b>Finaltag</b>
        {!final && <button className={`chk ${on ? 'on' : ''}`} aria-pressed={on} onClick={onToggle} title="Pokal auf dem Podest am Spielertunnel zeigen, Einlaufen und Siegerehrung ansehen">Vorschau</button>}
      </div>
      <div className="sv-final-line">{line}</div>
      <div className="sv-final-note">{on ? result : ''}</div>
      <div className="sv-final-btns">
        <button className={`b3 b3-xl ${phase === 'walkout' ? 'on' : ''}`} disabled={!on} onClick={() => onPlay('walkout')} title="Die Mannschaften laufen aus dem Tunnel am Pokal vorbei und stellen sich vor der Haupttribüne auf">Einlaufen</button>
        <button className={`b3 b3-xl ${phase === 'award' ? 'on' : ''}`} disabled={!on} onClick={() => onPlay('award')} title="Siegerehrung auf der Bühne vor der Haupttribüne: Übergabe an den Kapitän, dann wird der Pokal in die Luft gereckt">Siegerehrung</button>
      </div>
    </div>
  );
}
