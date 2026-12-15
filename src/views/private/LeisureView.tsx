// =============================================================================
// PRIVAT › FREIZEIT (Wunsch Pascal #47; Look Wahl Pascal 15.12.2026, Mockup 06-freizeit/01 „Automatisch mit
// Schalter“): Fotobühne mit Zustand, „Wie planst du?“ (automatisch / Wochenrhythmus / selbst planen),
// Zustand, Wochenverlauf, Hobby & Weiterbildung mit großen Knöpfen. Fenster in LeisureModals.tsx,
// Logik game/private/leisurePlan.ts + privateGame.ts `weekly`. CSS 28-private-leisure.css.
// =============================================================================
import { useState } from 'react';
import type { Game } from '../../game/state';
import { ensurePrivate, partnerOf } from '../../game/private/privateState';
import { freeUnitsFor, vacation, vacationCost } from '../../game/private/privateGame';
import { courses, modeLabel, modeOf, rhythmOf, setMode } from '../../game/private/leisurePlan';
import { HOBBIES } from '../../data/privateLife';
import { yearOf } from '../../engine/economy';
import { CalendarEngine } from '../../engine/calendar';
import { DashBox, DashPage } from '../../ui/DashPage';
import { PhotoFigure, PhotoStage, photoFor } from '../../ui/photo/PhotoKit';
import { fmtDM } from '../../ui/format';
import { Feedback, MeterRow, useFeedback } from './parts';
import { CourseModal, HobbyModal, PlanWeekModal, RhythmModal } from './LeisureModals';

type Win = 'rhythm' | 'plan' | 'hobby' | 'course' | null;

export function LeisureView({ g, onChange }: { g: Game; onChange: () => void }) {
  const st = ensurePrivate(g);
  const [fb, setFb] = useFeedback();
  const [win, setWin] = useState<Win>(null);
  const today = g.calendar.currentDate;
  const year = yearOf(today);
  const monday = CalendarEngine.addDays(today, -((new Date(`${today}T00:00:00Z`).getUTCDay() + 6) % 7));
  const wk = freeUnitsFor(g, monday);
  const mode = modeOf(st);
  const partner = partnerOf(st);
  const onVac = !!st.vacation && st.vacation.to >= today;
  const hobby = HOBBIES.find((h) => h.id === st.hobby);
  const kurs = courses(g).find((c) => c.running);
  const done = (t: string) => { setWin(null); setFb(t); onChange(); };

  const title = mode === 'auto' ? 'Läuft von allein' : mode === 'self' ? 'Selbst geplant' : rhythmOf(st.rhythm).label;
  const sub = mode === 'auto'
    ? (partner ? `Der Alltag plant sich selbst: genug Erholung in englischen Wochen, Zeit für ${partner.first}, dein Hobby am Wochenende. Du musst hier nichts tun.` : 'Der Alltag plant sich selbst: genug Erholung in englischen Wochen, Zeit für dich, dein Hobby am Wochenende. Du musst hier nichts tun.')
    : mode === 'self' ? 'Du verteilst deine Abende selbst. Der Plan gilt jede Woche, bis du ihn änderst.'
      : `${rhythmOf(st.rhythm).text} Gilt jede Woche, bis du es änderst.`;
  const picks: { k: 'auto' | 'rhythm' | 'self'; t: string; s: string; on: () => void }[] = [
    { k: 'auto', t: 'Automatisch', s: 'Dein Alltag regelt sich selbst. Wird es eng, meldet sich der Co-Trainer im Newscenter.', on: () => { setMode(g, 'auto'); setFb('Freizeit läuft wieder automatisch.'); onChange(); } },
    { k: 'rhythm', t: 'Wochenrhythmus wählen', s: 'Einmal festlegen, gilt bis du es änderst.', on: () => setWin('rhythm') },
    { k: 'self', t: 'Selbst planen', s: 'Abende frei verteilen.', on: () => setWin('plan') },
  ];
  const vacTxt = onVac ? `${st.vacation!.label} bis ${CalendarEngine.formatDate(st.vacation!.to)}`
    : wk.off ? (mode === 'auto' ? 'Pause · wird automatisch gebucht' : 'Pause · jetzt buchbar') : 'nur in Sommer- und Winterpause';

  return (
    <DashPage className="pv-page fz-page">
      <DashBox title="Freizeit" bare span={2} className="pk-box">
        <PhotoStage src={photoFor(year, { news: ['private'] }, `leisure|${mode}|${st.rhythm ?? ''}`, null)} shade="left" cap={`Freizeit · ${modeLabel(st)}`} title={title} sub={sub}>
          <div className="pk-figs">
            <PhotoFigure label="Energie" value={Math.round(st.energy)} />
            <PhotoFigure label="Laune" value={Math.round(st.mood)} />
            <PhotoFigure label="Gesundheit" value={Math.round(st.health)} />
            <PhotoFigure label="Kontakte" value={Math.round(st.net)} />
          </div>
        </PhotoStage>
      </DashBox>

      <DashBox title="Wie planst du?" right="Einstellung" info="privatwoche">
        <div className="fz-picks">
          {picks.map((p) => (
            <button key={p.k} type="button" className={`fz-pickbtn ${mode === p.k ? 'on' : ''}`} onClick={p.on}>
              <b>{p.t}</b><span>{p.s}</span>
            </button>
          ))}
        </div>
        <Feedback text={fb} />
      </DashBox>

      <DashBox title="Zustand" right={`${wk.units} Abende diese Woche`}>
        <MeterRow k="Energie" v={st.energy} hint="Unter 30: Training −3 %, Gespräche schwerer" />
        <MeterRow k="Laune" v={st.mood} />
        <MeterRow k="Gesundheit" v={st.health} />
        <MeterRow k="Kontakte" v={st.net} />
        {partner && <MeterRow k="Beziehung" v={st.rel} />}
      </DashBox>

      <DashBox title="Was zuletzt passiert ist" right="letzte Wochen" flush>
        {st.weeks?.length ? (
          <table className="dtable rl-sm fz-log">
            <tbody>
              {st.weeks.slice(0, 6).map((w) => {
                const [kw, ...rest] = w.t.split(': ');
                const parts = rest.join(': ').split(' · ');
                return <tr key={w.d}><td className="rl-main">{kw}</td><td>{parts.map((x, i) => <span key={i}>{i ? ' · ' : ''}<span>{x}</span></span>)}</td></tr>;
              })}
            </tbody>
          </table>
        ) : <div className="dnote fz-empty">Noch keine Woche ausgewertet. Montags wird die Woche abgerechnet.</div>}
      </DashBox>

      <DashBox title="Hobby & Weiterbildung" right="einmal wählen" info="privatbildung">
        <div className="fz-rows">
          <div><span>Hobby</span><b>{hobby ? `${hobby.label} · Erholung ${hobby.energy}${hobby.net ? ` · Kontakte ${hobby.net}` : ''}` : '–'}</b></div>
          <div><span>Lehrgang</span><b>{kurs ? `${kurs.label} · ${Math.round((kurs.prog / kurs.need) * 100)} %` : 'keiner'}</b></div>
          <div><span>Urlaub</span><b>{vacTxt}</b></div>
        </div>
        <div className="fz-acts">
          <button type="button" className="b3 b3-xl" onClick={() => setWin('hobby')}>Hobby wechseln</button>
          <button type="button" className="b3 b3-xl" onClick={() => setWin('course')}>Lehrgang wählen</button>
          {wk.off && !onVac && <>
            <button type="button" className="b3 b3-xl" onClick={() => { setFb(vacation(g, 'kurz')); onChange(); }}>{`Kurzurlaub · ${fmtDM(vacationCost(g, 'kurz'))}`}</button>
            <button type="button" className="b3 b3-xl" onClick={() => { setFb(vacation(g, 'lang')); onChange(); }}>{`Familienurlaub · ${fmtDM(vacationCost(g, 'lang'))}`}</button>
          </>}
        </div>
      </DashBox>

      {win === 'rhythm' && <RhythmModal g={g} onClose={() => setWin(null)} onDone={done} />}
      {win === 'plan' && <PlanWeekModal g={g} onClose={() => setWin(null)} onDone={done} />}
      {win === 'hobby' && <HobbyModal g={g} onClose={() => setWin(null)} onDone={done} />}
      {win === 'course' && <CourseModal g={g} onClose={() => setWin(null)} onDone={done} />}
    </DashPage>
  );
}
