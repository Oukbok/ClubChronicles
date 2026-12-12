// =============================================================================
// Training › Trainingsplan › Jugendspieler (Wunsch Pascal: „… permanent mit der
// 1. Mannschaft trainieren. Das muss beim Training irgendwo eingestellt werden
// können.“): wer gerade bei den Profis trainiert (mittrainierend + abgestellt),
// Auswahl aus der eigenen Jugend, Wirkung (Lernreiz der Talente, Abzug am
// Profitraining mit Begründung). Logik: game/youthProTraining.ts, game/youthCall.ts.
// =============================================================================
import { useState } from 'react';
import Icon from '../../../components/Icon';
import PlayerModal from '../../../components/PlayerModal';
import PosBadge from '../../../components/PosBadge';
import { youthAgeClass, type Player } from '../../../types';
import { Game } from '../../../game/state';
import { calledUpYouth, endYouthCall, youthCallLeft, youthCallMinAge } from '../../../game/youthCall';
import {
  PRO_TRAINING_CAP, PRO_TRAINING_FREE, PRO_TRAINING_MAX, PRO_TRAINING_MIN_AGE, PRO_TRAINING_STEP, crowdMalus, endProTraining,
  proSquadLevel, proTrainees, proTrainingBlocker, proTrainingGrowth, proTrainingLeft, startProTraining,
} from '../../../game/youthProTraining';
import { DashBox, DashPage, Kpi } from '../../../ui/DashPage';
import { ScoutStarBar } from '../../shared';
import { clubMgmt } from '../../../game/clubMgmt';

const pct = (v: number) => `${v > 0 ? '+' : v < 0 ? '−' : '±'}${Math.abs(Math.round(v * 100))} %`;
const byTalent = (a: Player, b: Player) => (b.scoutedPotentialMax ?? b.potentialStars) - (a.scoutedPotentialMax ?? a.potentialStars) || b.overall - a.overall;

export function YouthTab({ g, refresh }: { g: Game; refresh: () => void }) {
  const [sel, setSel] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const club = g.clubs[g.managedClubId];
  const today = g.calendar.currentDate;
  const minAge = youthCallMinAge(today);
  const level = proSquadLevel(g, club);
  const trainees = proTrainees(g).sort(byTalent);
  const called = calledUpYouth(g).sort(byTalent);
  const inIds = new Set([...trainees, ...called].map((p) => p.id));
  const total = inIds.size;
  const malus = crowdMalus(total);
  const nextMalus = crowdMalus(total + 1);
  const cands = club.youthPlayerIds.map((id) => g.youthPlayers[id])
    .filter((p): p is Player => !!p && p.age >= PRO_TRAINING_MIN_AGE && !inIds.has(p.id)).sort(byTalent);
  const avgBonus = trainees.length ? trainees.reduce((s, p) => s + proTrainingGrowth(p, level), 0) / trainees.length : 0;
  const run = (e: string | null) => { setNote(e); refresh(); };
  const selP = sel ? g.youthPlayers[sel] ?? g.players[sel] : null;

  const Row = ({ p, kind }: { p: Player; kind: 'train' | 'call' }) => {
    const e = clubMgmt(g).youthProTraining?.[p.id];
    const art = kind === 'call' ? `Verfügbar gemacht · ${youthCallLeft(p, today)}` : e?.until ? `Mittraining · ${proTrainingLeft(g, p.id)}` : 'Mittraining · dauerhaft';
    return (
      <tr data-pid={p.id}>
        <td><PosBadge p={p} /></td>
        <td className="rl-name"><button className="tr3-namebtn" onClick={() => setSel(p.id)}>{p.fullName}</button></td>
        <td className="r muted">{p.age}</td>
        <td className="r">{Math.round(p.overall)}</td>
        <td><ScoutStarBar p={p} /></td>
        <td className="nowrap">{art}</td>
        <td>{kind === 'call' ? <span className="tr3-ok">spielberechtigt</span> : p.age >= minAge ? 'ja, per „Verfügbar machen“' : <span className="muted">ab {minAge} Jahren</span>}</td>
        <td className="r">{kind === 'call' ? <span className="muted">mit Spielpraxis</span> : pct(proTrainingGrowth(p, level))}</td>
        <td className="r">
          {kind === 'call'
            ? <button className="tr3-star" onClick={() => { endYouthCall(g, p, today, 'Du hast ihn zurück in die Jugend geschickt.', true); run(null); }}>Zurückschicken</button>
            : <button className="tr3-star on" onClick={() => { endProTraining(g, p.id); run(null); }}><Icon name="close" size={16} />Beenden</button>}
        </td>
      </tr>
    );
  };

  return (
    <DashPage className="tr3-youth">
      <DashBox title={`Jugendspieler im Profitraining (${total}/${PRO_TRAINING_MAX})`} icon="youth" span={2} flush info="jugendProfitraining">
        <div className="tr3-tablewrap">
          <table className="dtable rl-players tr3-ptable">
            <thead><tr>
              <th>Pos.</th><th>Name</th><th className="r">Alter</th><th className="r">Stärke</th><th>Talent</th>
              <th>Art</th><th title="Bei den Profis spielberechtigt">Spielberechtigt</th><th className="r">Lernreiz</th><th />
            </tr></thead>
            <tbody>
              {called.map((p) => <Row key={p.id} p={p} kind="call" />)}
              {trainees.map((p) => <Row key={p.id} p={p} kind="train" />)}
              {!total && <tr className="tr3-empty"><td colSpan={9}>Niemand aus der Jugend trainiert gerade bei den Profis.</td></tr>}
            </tbody>
          </table>
        </div>
      </DashBox>

      <DashBox title="Wirkung" icon="stats" info="jugendProfitraining">
        <div className="dkpis tr3-kpis">
          <Kpi value={`${total}`} label="Jugendspieler" sub={`davon ${called.length} verfügbar gemacht`} />
          <Kpi value={trainees.length ? pct(avgBonus) : '–'} label="Lernreiz Ø" sub="Jugendentwicklung" />
          <Kpi value={malus ? pct(-malus) : '±0 %'} label="Profitraining" color={malus ? 'var(--neg)' : undefined} sub="Lernfaktor" />
        </div>
        {/* Feste Erklärung zuerst, wechselnder Abzug-Satz zuletzt: Mittrainieren schiebt nichts. */}
        <div className="tr3-hallnote">
          <b>Lernreiz:</b> am größten, wenn die Profis etwas besser sind (Kader Ø {Math.round(level)}); weit schwächere und sehr junge
          Spieler lernen kaum mit. Die altersgemäße Reife-Grenze bleibt. Mittrainierende spielen weiter in ihrer Jugendmannschaft.
        </div>
        <div className="tr3-hallnote">
          {malus
            ? <><b>Abzug {pct(-malus)}:</b> {total} Jugendspieler binden die Trainer – bis {PRO_TRAINING_FREE} ohne Folgen, je weiterem −{Math.round(PRO_TRAINING_STEP * 100)} %, höchstens −{Math.round(PRO_TRAINING_CAP * 100)} %.</>
            : <><b>Kein Abzug:</b> bis {PRO_TRAINING_FREE} Jugendspieler (mittrainierende und verfügbar gemachte zusammen) trainieren ohne Folgen mit.{nextMalus > malus && total < PRO_TRAINING_MAX ? ` Der nächste kostet die Profis −${Math.round(nextMalus * 100)} %.` : ''}</>}
        </div>
      </DashBox>

      <DashBox title="Aus der Jugend auswählen" icon="squad" span={3} flush right={note ? <span className="tr3-glead neg">{note}</span> : <span className="tr3-glead">ab {PRO_TRAINING_MIN_AGE} Jahren · dauerhaft bis auf Widerruf</span>}>
        <div className="tr3-tablewrap">
          <table className="dtable rl-players tr3-ptable">
            <thead><tr>
              <th>Pos.</th><th>Name</th><th>Klasse</th><th className="r">Alter</th><th className="r">Stärke</th><th>Talent</th>
              <th className="r">Abstand zu den Profis</th><th className="r">Lernreiz</th><th>Spielberechtigt</th><th />
            </tr></thead>
            <tbody>
              {cands.map((p) => {
                const block = proTrainingBlocker(g, p);
                return (
                  <tr key={p.id} data-pid={p.id} className={p.injury ? 'tr3-inj' : ''}>
                    <td><PosBadge p={p} /></td>
                    <td className="rl-name"><button className="tr3-namebtn" onClick={() => setSel(p.id)}>{p.fullName}</button></td>
                    <td className="muted">{youthAgeClass(p.age) ?? ''}-Jugend</td>
                    <td className="r muted">{p.age}</td>
                    <td className="r">{Math.round(p.overall)}</td>
                    <td><ScoutStarBar p={p} /></td>
                    <td className="r muted">{Math.round(level - p.overall)}</td>
                    <td className="r">{pct(proTrainingGrowth(p, level))}</td>
                    <td className="muted">{p.age >= minAge ? 'ab sofort' : `ab ${minAge}`}</td>
                    <td className="r">
                      <button className="tr3-star" disabled={!!block} title={block ?? 'Trainiert dauerhaft mit den Profis, bis du es beendest'}
                        onClick={() => run(startProTraining(g, p.id))}>
                        <Icon name="training" size={16} />Mittrainieren
                      </button>
                    </td>
                  </tr>
                );
              })}
              {!cands.length && <tr className="tr3-empty"><td colSpan={10}>Keine weiteren Jugendspieler ab {PRO_TRAINING_MIN_AGE} Jahren.</td></tr>}
            </tbody>
          </table>
        </div>
      </DashBox>
      {selP && <PlayerModal player={selP} club={club} squad={[]} today={today} season={g.season} onClose={() => { setSel(null); refresh(); }} />}
    </DashPage>
  );
}
