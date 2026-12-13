// =============================================================================
// TRAINING — Übersicht (Wahl Pascal 13.12.2026, Mockup training-mockups/1-training/01
// „Woche als Fotobühne“): oben die Woche als große Fotobühne mit Kennzahlen und den
// sieben Tagen, daneben das Trainerteam als Fotobühne; unten Wochenwirkung (Kästchen),
// Belastung (müdeste Spieler) und Saisonplan (Phasen als Auswahl-Boxen).
// Bausteine: views/training/trainingKit.tsx, CSS styles/28-training4.css.
// =============================================================================
import FaceThumb from '../../components/FaceThumb';
import { FitnessIcon, FreshnessIcon, fitness100, freshness100 } from '../../components/status';
import { campDestination } from '../../data/campDestinations';
import { POSITION_NAMES_DE } from '../../engine/positions';
import { economyScale, formatMoneyShort, yearOf } from '../../engine/economy';
import { FOCUS_LABEL, memberMonthlySalary, phaseOf } from '../../engine/staffPeople';
import { EFFECT_GROUPS, mondayOf } from '../../engine/trainingPlan';
import { Game } from '../../game/state';
import { ensureStaff, MAX_FOERDER } from '../../game/staffGame';
import { ensureStaffWorld } from '../../game/staffWorld';
import { coachingOutlook } from '../../game/coachingGame';
import { currentWeekEffect, effectiveWeek } from '../../game/trainingWeek';
import { campState } from '../../game/winterShared';
import { teamRolesAvailable } from '../../engine/staffSkills';
import { clubTrainingFactor } from '../../engine/development';
import { Screen } from '../../shell/navigation';
import { DashBox, DashPage } from '../../ui/DashPage';
import { fmtDateShort, wagePeriod, wageUnit } from '../../ui/format';
import { PhotoFigure, PhotoStage, photoFor } from '../../ui/photo/PhotoKit';
import { squadOf } from '../shared';
import { clubMgmt } from '../../game/clubMgmt';
import { PHASE_NAME, PhasePicks, Steps, TrRows, TrSec, WeekChips, oppName } from './trainingKit';

/** Monatsgehalt → gewählter Zeitraum. */
const PERIOD_F = { woche: 12 / 52, monat: 1, jahr: 12 } as const;
const DAY_LONG = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];
const sgn = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${Math.abs(n)}` : '0');
const de = (n: number) => sgn(n).replace('.', ',');
export const riskWord = (ix: number) => (ix < 0.6 ? 'gering' : ix < 1.3 ? 'normal' : ix < 2.2 ? 'erhöht' : 'hoch');
/** Wirkung einer Gruppe als 0–6 Kästchen und Wort. */
export const effSteps = (v: number) => Math.max(0, Math.min(6, Math.round(v / 0.75)));
/** Wirkung je Bereich als Wort (Wunsch Pascal: „mittel“ = drittbeste Stufe). */
export const effWord = (v: number) => (v < 0.3 ? '–' : v < 1.5 ? 'gering' : v < 3 ? 'mittel' : v < 4.5 ? 'stark' : 'sehr stark');
export const EFF_LEGEND = 'sehr stark · stark · mittel · gering';
/** Entwicklung durch den Trainingsumfang als Wort statt Prozent (Wunsch Pascal 13.12.2026). */
export const devWord = (pct: number) => (pct >= 4 ? 'stark' : pct >= 1 ? 'gut' : pct >= -2 ? 'ok' : pct >= -6 ? 'schlecht' : 'sehr schlecht');

export function TrainingDashboard({ g, onGoto }: { g: Game; onGoto: (s: Screen) => void }) {
  const today = g.calendar.currentDate;
  const year = yearOf(today);
  const scale = economyScale(year);
  const monday = mondayOf(today);
  const { infos, days } = effectiveWeek(g, monday);
  const fx = currentWeekEffect(g);
  const effects = EFFECT_GROUPS.map((gr) => ({ gr, v: fx.groups[gr.key] })).sort((a, b) => b.v - a.v).slice(0, 7);
  const squad = squadOf(g);
  const tired = [...squad].sort((a, b) => freshness100(a) - freshness100(b)).slice(0, 6);
  const injured = squad.filter((p) => p.injury);
  const staff = ensureStaff(g);
  ensureStaffWorld(g);
  const avail = teamRolesAvailable(year);
  const team = staff.filter((m) => avail.includes(m.roleId));
  const wages = team.reduce((s, m) => s + memberMonthlySalary(m, scale), 0);
  const outlook = coachingOutlook(g);
  const coach = outlook.team;
  const myClub = g.clubs[g.managedClubId];
  const devPct = myClub ? Math.round((clubTrainingFactor(myClub, coach.extra) / clubTrainingFactor(myClub, 0) - 1) * 100) : 0;
  const camps = campState(g).bookings.filter((b) => !b.done).sort((a, b) => a.start.localeCompare(b.start));
  const phase = phaseOf(today);
  const focus = clubMgmt(g).trainingFocus ?? {};
  const foerder = (clubMgmt(g).foerderSpieler ?? []).length;
  const dev = Math.round((fx.devFactor - 1) * 100);
  // Schlagzeile: Einheiten + erstes Spiel der Woche.
  const mi = infos.findIndex((i) => i.fixture);
  const mf = mi >= 0 ? infos[mi].fixture : null;
  const head = <>
    <span>{fx.units === 1 ? 'Eine Einheit' : `${fx.units} Einheiten`}</span>
    {mf ? <>, <span>{DAY_LONG[mi]}</span> <span>{mf.comp}</span> <span>{mf.home ? `gegen ${oppName(g, mf.oppId)}` : `bei ${oppName(g, mf.oppId)}`}</span></> : <>, <span>kein Spiel</span></>}
  </>;
  const coachSub = [
    `${outlook.rank}. von ${outlook.of} in der Liga`,
    outlook.limited.length === 1 ? 'Ein Spieler wird vom Niveau der Trainer gebremst' : outlook.limited.length > 1 ? `${outlook.limited.length} Spieler werden vom Niveau der Trainer gebremst` : '',
    !coach.head ? 'Kein Cheftrainer – die Entwicklung leidet deutlich' : '',
    coach.missing > 0 ? (coach.missing === 1 ? 'Ein Co-Trainer fehlt' : `${coach.missing} Co-Trainer fehlen`) : '',
  ].filter(Boolean);

  return (
    <DashPage className="tr4-dash">
      <DashBox title="Diese Woche" bare span={2} className="pk-box">
        <PhotoStage src={photoFor(year, { press: ['training'] }, `tr-week|${monday}`)}
          cap={`Diese Woche · ${fmtDateShort(monday).dmy.slice(0, 6)}–${fmtDateShort(infos[6].date).dmy}`} title={head}>
          <div className="pk-figs">
            <PhotoFigure label="Fitness je Tag" value={de(fx.fitnessPerDay)} />
            <PhotoFigure label="Entwicklung" value={devWord(dev)} sub="durch den Umfang" />
            <PhotoFigure label="Verletzungsrisiko" value={riskWord(fx.injuryIndex)} />
            <PhotoFigure label="Philosophie" value={FOCUS_LABEL[focus[phase] ?? 'balance']} sub={PHASE_NAME[phase]} />
          </div>
          <WeekChips g={g} infos={infos} days={days} onDay={() => onGoto('training')} />
        </PhotoStage>
      </DashBox>

      <DashBox title="Trainerteam" bare className="pk-box">
        <PhotoStage src={photoFor(year, { press: ['trainer'] }, 'tr-coach')} cap={team.length === 1 ? 'Trainerteam · eine Person' : `Trainerteam · ${team.length} Personen`}
          title={`Niveau ${Math.round(coach.level)}`} sub={coachSub.map((t, i) => <span key={i}>{i > 0 ? ' – ' : ''}<span>{t}</span></span>)}>
          <div className="pk-figs">
            <PhotoFigure label="Entwicklung" value={`${sgn(devPct)} %`} />
            <PhotoFigure label="Gehälter" value={formatMoneyShort(wages * PERIOD_F[wagePeriod()], year)} sub={`pro ${wageUnit()}`} />
          </div>
          <div className="pk-actions"><button type="button" className="b3 b3-xl tr4-ghost" onClick={() => onGoto('trainerteam')}>Trainerteam öffnen</button></div>
        </PhotoStage>
      </DashBox>

      <DashBox title="Wochenwirkung" info="wochenwirkung" onTitle={() => onGoto('training')} right={EFF_LEGEND}>
        <TrRows cols="minmax(0,1fr) minmax(0,1.6fr) 110px" rows={effects.map(({ gr, v }) => ({
          key: gr.key, cells: [gr.label, <Steps n={effSteps(v)} of={6} />, <span className="tr4-dim tr4-r">{effWord(v)}</span>],
        }))} />
        <div className="tr4-note"><span>Entwicklung durch den Trainingsumfang:</span> <span>{devWord(dev)}</span></div>
      </DashBox>

      <DashBox title="Belastung" onTitle={() => onGoto('squad')} right={`${injured.length} verletzt`}>
        <TrRows cols="minmax(0,1fr) 100px 100px" head={['Spieler', 'Fitness', 'Frische']} rows={tired.map((p) => ({
          key: p.id, cells: [
            <span className="tr4-pl" data-pid={p.id}><FaceThumb p={p} size={34} /><span><b>{p.fullName}</b><small>{POSITION_NAMES_DE[p.naturalPosition]}</small></span></span>,
            <span className="tr4-st"><FitnessIcon value={fitness100(p)} size={18} />{fitness100(p)}</span>,
            <span className="tr4-st"><FreshnessIcon value={freshness100(p)} size={18} />{freshness100(p)}</span>,
          ],
        }))} />
      </DashBox>

      <DashBox title="Saisonplan" info="philosophie" onTitle={() => onGoto('training')} right={PHASE_NAME[phase]}>
        <PhasePicks focus={focus} on={phase} />
        <TrSec style={{ marginTop: 20 }}>Förderspieler</TrSec>
        <div className="tr4-inline"><Steps n={foerder} of={MAX_FOERDER} className="tall" /><span className="tr4-dim">{foerder} von {MAX_FOERDER} gewählt</span></div>
        <TrSec style={{ marginTop: 20 }}>Nächstes Trainingslager</TrSec>
        <span className="tr4-dim">{camps[0] ? `${fmtDateShort(camps[0].start).dmy} · ${campDestination(camps[0].destId)?.name ?? camps[0].destId}` : 'Noch keins geplant.'}</span>
      </DashBox>
    </DashPage>
  );
}
