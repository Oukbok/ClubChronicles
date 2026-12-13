// =============================================================================
// Training › Trainingsplan › Jugendspieler (Wunsch Pascal: „… permanent mit der
// 1. Mannschaft trainieren“). Seit 13.12.2026 Mockup training-mockups/5-jugendspieler/03
// „Zwei Listen“: links oben, wer bei den Profis trainiert (mittrainierend + verfügbar
// gemacht), darunter die Wirkung als Fotobühne; rechts die Kandidaten aus der eigenen Jugend.
// Logik: game/youthProTraining.ts, game/youthCall.ts.
// =============================================================================
import { useState } from 'react';
import FaceThumb from '../../../components/FaceThumb';
import Icon from '../../../components/Icon';
import PlayerModal from '../../../components/PlayerModal';
import PosBadge from '../../../components/PosBadge';
import { youthAgeClass, type Player } from '../../../types';
import { yearOf } from '../../../engine/economy';
import { Game } from '../../../game/state';
import { calledUpYouth, endYouthCall, youthCallLeft, youthCallMinAge } from '../../../game/youthCall';
import {
  PRO_TRAINING_MAX, PRO_TRAINING_MIN_AGE, crowdMalus, crowdMalusWord, endProTraining,
  proTrainees, proTrainingBlocker, proTrainingLeft, startProTraining,
} from '../../../game/youthProTraining';
import { DashBox, DashPage } from '../../../ui/DashPage';
import { PhotoFigure, PhotoStage, photoFor } from '../../../ui/photo/PhotoKit';
import { ScoutStarBar } from '../../shared';
import { clubMgmt } from '../../../game/clubMgmt';
import { TrRows } from '../trainingKit';

const byTalent = (a: Player, b: Player) => (b.scoutedPotentialMax ?? b.potentialStars) - (a.scoutedPotentialMax ?? a.potentialStars) || b.overall - a.overall;

export function YouthTab({ g, refresh }: { g: Game; refresh: () => void }) {
  const [sel, setSel] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const club = g.clubs[g.managedClubId];
  const today = g.calendar.currentDate;
  const minAge = youthCallMinAge(today);
  const trainees = proTrainees(g).sort(byTalent);
  const called = calledUpYouth(g).sort(byTalent);
  const inIds = new Set([...trainees, ...called].map((p) => p.id));
  const total = inIds.size;
  const malus = crowdMalus(total);
  const nextMalus = crowdMalus(total + 1);
  const cands = club.youthPlayerIds.map((id) => g.youthPlayers[id])
    .filter((p): p is Player => !!p && p.age >= PRO_TRAINING_MIN_AGE && !inIds.has(p.id)).sort(byTalent);
  const run = (e: string | null) => { setNote(e); refresh(); };
  const selP = sel ? g.youthPlayers[sel] ?? g.players[sel] : null;
  const who = (p: Player, sub: string) => (
    <button type="button" className="tr4-pl tr4-plbtn" data-pid={p.id} onClick={() => setSel(p.id)} title="Spielerprofil öffnen">
      <FaceThumb p={p} size={34} /><span><b>{p.fullName}</b><small>{sub}</small></span>
    </button>
  );
  const cls = (p: Player) => `${youthAgeClass(p.age) ?? ''}-Jugend · ${p.age} J.`;

  const inRows = [
    ...called.map((p) => ({
      key: p.id, cells: [
        <PosBadge p={p} />, who(p, `verfügbar gemacht · ${youthCallLeft(p, today)}`), <b className="tr4-r">{Math.round(p.overall)}</b>,
        <span className="tr4-dim">spielberechtigt</span>,
        <button type="button" className="tr4-fbtn" onClick={() => { endYouthCall(g, p, today, 'Du hast ihn zurück in die Jugend geschickt.', true); run(null); }}>Zurückschicken</button>,
      ],
    })),
    ...trainees.map((p) => {
      const e = clubMgmt(g).youthProTraining?.[p.id];
      return {
        key: p.id, cells: [
          <PosBadge p={p} />, who(p, cls(p)), <b className="tr4-r">{Math.round(p.overall)}</b>,
          <span className="tr4-dim">{e?.until ? proTrainingLeft(g, p.id) : 'dauerhaft'}</span>,
          <button type="button" className="tr4-fbtn" onClick={() => { endProTraining(g, p.id); run(null); }}>Beenden</button>,
        ],
      };
    }),
  ];

  return (
    <DashPage className="tr4-youth">
      <DashBox title="Im Profitraining" info="jugendProfitraining" right={`${total} / ${PRO_TRAINING_MAX}`}>
        {inRows.length ? (
          <TrRows cols="80px minmax(0,1fr) 54px 160px 150px" head={['Pos.', 'Spieler', <span className="tr4-r">Stärke</span>, 'Dauer', '']} rows={inRows} />
        ) : null}
        {total < PRO_TRAINING_MAX && (
          <div className="tr4-emptyslot">{PRO_TRAINING_MAX - total === 1 ? 'Ein Platz frei – Spieler rechts auswählen' : `${PRO_TRAINING_MAX - total} Plätze frei – Spieler rechts auswählen`}</div>
        )}
      </DashBox>

      <DashBox title="Aus der Jugend" span={2} rows={2} className="tr4-ycands"
        right={note ? <span className="tr4-neg">{note}</span> : `${cands.length} Kandidaten · ab ${PRO_TRAINING_MIN_AGE} Jahren`}>
        <div className="tr4-scroll">
          <TrRows cols="90px minmax(0,1.4fr) 60px 140px 120px 170px"
            head={['Pos.', 'Spieler', <span className="tr4-r">Stärke</span>, 'Talent', 'Spielber.', '']}
            rows={cands.map((p) => {
              const block = proTrainingBlocker(g, p);
              return {
                key: p.id, cells: [
                  <PosBadge p={p} />, who(p, cls(p)), <b className="tr4-r">{Math.round(p.overall)}</b>, <ScoutStarBar p={p} />,
                  <span>{p.age >= minAge ? 'ab sofort' : `ab ${minAge}`}</span>,
                  <button type="button" className="tr4-fbtn wide" disabled={!!block || total >= PRO_TRAINING_MAX} title={block ?? 'Trainiert dauerhaft mit den Profis, bis du es beendest'}
                    onClick={() => run(startProTraining(g, p.id))}><Icon name="plus" size={16} />Mittrainieren</button>,
                ],
              };
            })} />
          {!cands.length && <div className="tr4-emptyslot">Keine weiteren Jugendspieler ab {PRO_TRAINING_MIN_AGE} Jahren.</div>}
        </div>
      </DashBox>

      <DashBox title="Wirkung" bare className="pk-box">
        <PhotoStage src={photoFor(yearOf(today), { press: ['nachwuchs'] }, 'tr-youth')} cap="Wirkung"
          title={trainees.length ? 'Alle lernen schneller' : 'Noch niemand dabei'}
          sub={<>
            <span>Jeder Jugendspieler im Profitraining entwickelt sich schneller, ganz gleich wie weit er noch von den Profis entfernt ist.</span>
            {' '}<span>Er spielt weiter in seiner Jugendmannschaft. Je mehr Jugendspieler dabei sind, desto weniger Zeit haben die Trainer für die Profis.</span>
          </>}>
          <div className="pk-figs">
            <PhotoFigure label="Plätze" value={`${total} / ${PRO_TRAINING_MAX}`} sub={called.length ? `davon ${called.length} verfügbar gemacht` : undefined} />
            <PhotoFigure label="Abzug Profis" value={crowdMalusWord(malus)} />
            {total < PRO_TRAINING_MAX && <PhotoFigure label="Mit einem mehr" value={crowdMalusWord(nextMalus)} />}
          </div>
        </PhotoStage>
      </DashBox>
      {selP && <PlayerModal player={selP} club={club} squad={[]} today={today} season={g.season} onClose={() => { setSel(null); refresh(); }} />}
    </DashPage>
  );
}
