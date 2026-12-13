// =============================================================================
// Wechsel-Bildschirm: Reiter „Spielergespräche“ (kurzer Zuruf an einzelne Spieler, einmal je
// Halbzeit, Engine playerTalk). Die Halbzeitansprache ist seit 12/2026 ein eigener Schritt
// (HalftimeTalkPage.tsx). Die Spiel-Taktik („Taktik öffnen“) steht in MatchTactics.tsx.
// =============================================================================
import { grade } from '../../../engine/match/finish';
import type { MatchSim } from '../../../engine/match/sim';
import { onPitch } from '../../../engine/match/state';
import type { MPlayer, PlayerTalk, Side } from '../../../engine/match/types';
import type { Draft } from './draft';
import { MoraleIcon, playerMorale100 } from '../../../components/status';
import { fmtGrade, gradeCls, gradeEarly } from '../board/LineupBoard';
import { posGroupClass } from '../../../ui/positionBadges';

import { decSep } from '../../../i18n';
const PT: [PlayerTalk, string][] = [['loben', 'Loben'], ['fordern', 'Mehr fordern'], ['beruhigen', 'Beruhigen'], ['mut', 'Mut machen']];
const DONE: Record<PlayerTalk, string> = { loben: 'Gelobt', fordern: 'Mehr gefordert', beruhigen: 'Beruhigt', mut: 'Mut gemacht' };
const REACT: Record<PlayerTalk, Record<'gut' | 'neutral' | 'schlecht', string>> = {
  loben: { gut: 'blüht auf, spielt befreiter', neutral: 'nimmt es zur Kenntnis', schlecht: 'wird etwas zu bequem' },
  fordern: { gut: 'reißt sich zusammen, legt zu', neutral: 'nickt, ändert wenig', schlecht: 'fühlt sich ungerecht behandelt' },
  beruhigen: { gut: 'wirkt sofort ruhiger und konzentrierter', neutral: 'kaum Wirkung', schlecht: 'wirkt eher verunsichert' },
  mut: { gut: 'hebt den Kopf, traut sich wieder etwas', neutral: 'nickt kurz', schlecht: 'fühlt sich nicht ernst genommen' },
};

/** Wirkung des Gesprächs (Wunsch Pascal): Reaktion + Leistung in Prozent für den Rest des Spiels. */
function TalkResult({ m }: { m: MPlayer }) {
  const r = m.talkRes;
  if (!r) return <span className="tm-dim">schon gesprochen</span>;
  const cls = r.res === 'gut' ? 'pos' : r.res === 'schlecht' ? 'neg' : '';
  const pct = `${r.pct > 0 ? '+' : r.pct < 0 ? '−' : '±'}${String(Math.abs(r.pct)).replace('.', decSep())} %`;
  return (
    <span className={`tm-pt-res ${cls}`}>
      <b>{DONE[r.kind]}:</b> {REACT[r.kind][r.res]} <span className="tm-pt-pct">Leistung {pct}</span>
    </span>
  );
}

export function PlayerTalks({ sim, side, d, onChange }: { sim: MatchSim; side: Side; d: Draft; onChange: (id: string, k: PlayerTalk | null) => void }) {
  const early = gradeEarly(sim);
  return (
    <div className="tm-talk">
      <p className="tm-talk-lead">Ein kurzes Wort an einzelne Spieler – einmal je Halbzeit. Lob hilft denen, die gut spielen; Fordern weckt schwache, kränkt aber starke; Beruhigen hilft Verwarnten und Nervösen.</p>
      <div className="tm-pt-list">
        {onPitch(sim.team(side)).map((m) => {
          const done = (m.talked ?? 0) === sim.period;
          const g = grade(sim, m);
          return (
            <div key={m.id} className={`tm-pt-row ${done ? 'done' : ''}`}>
              <span className={`tm-pos ${posGroupClass(m.pos)}`}>{m.pos}</span>
              <span className="tm-name">{m.p.firstName ? `${m.p.firstName[0]}. ` : ''}{m.p.lastName}{m.yellow > 0 && <i className="ms-card y" />}</span>
              <span className={early ? 'tm-dim' : `ms-grade ${gradeCls(g)}`}>{early ? '–' : fmtGrade(g)}</span>
              <MoraleIcon value={playerMorale100(m.p)} size={20} />
              <div className="tm-pt-btns">
                {done ? <TalkResult m={m} /> : PT.map(([k, label]) => (
                  <button key={k} type="button" className={`tm-chip ${d.talks[m.id] === k ? 'on' : ''}`}
                    onClick={() => onChange(m.id, d.talks[m.id] === k ? null : k)}>{label}</button>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
