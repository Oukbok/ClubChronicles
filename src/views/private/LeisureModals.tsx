// =============================================================================
// Privat › Freizeit: Fenster (Wahl Pascal 15.12.2026, Mockups 06-freizeit-popups 02–05)
// Wochenrhythmus wählen · Woche selbst planen · Hobby wechseln · Lehrgang wählen.
// Feste Größe (`modal modal-xl fz-win`), unten feste Knopfleiste mit großen Knöpfen. CSS 28-private-leisure.css.
// =============================================================================
import { useEffect, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { modalHost } from '../../ui/modalHost';
import type { Game } from '../../game/state';
import { CalendarEngine } from '../../engine/calendar';
import { yearOf } from '../../engine/economy';
import { cpi, hobbiesFor, HOBBIES, PLAN_DEF, type PlanKey } from '../../data/privateLife';
import { ensurePrivate, partnerOf } from '../../game/private/privateState';
import { freeUnitsFor, isoWeek, setHobby, weekCore } from '../../game/private/privateGame';
import {
  COURSE_CAP, courseRate, courses, effectivePlan, eveningsOf, modeOf, RHYTHMS, rhythmOf, setMode, setSelfPlan, startCourse, type RhythmKey,
} from '../../game/private/leisurePlan';
import { MGR_TEXT, type MgrSkill } from '../../game/managerSkills/skills';
import { PhotoCard, PhotoFigure, PhotoStage, photoFor } from '../../ui/photo/PhotoKit';
import { fmtDM } from '../../ui/format';
import { decSep } from '../../i18n';

type P = { g: Game; onClose: () => void; onDone: (text: string) => void };
const half = (v: number) => String(v).replace('.', decSep());
const evTxt = (v: number) => (v === 1 ? '1 Abend' : `${half(v)} Abende`);
const nextMonday = (today: string) => CalendarEngine.addDays(today, 7 - ((new Date(`${today}T00:00:00Z`).getUTCDay() + 6) % 7));

function Win({ title, sub, note, main, mainOff, onMain, onClose, small, children }: {
  title: string; sub: string; note?: ReactNode; main: string; mainOff?: boolean; onMain: () => void; onClose: () => void; small?: boolean; children: ReactNode;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); onClose(); } };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onClose]);
  return createPortal(
    <div className="modal-overlay" onClick={onClose}>
      <div className={`modal modal-xl fz-win ${small ? 'small' : ''}`} role="dialog" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <div className="mx-head"><h2>{title}</h2><span className="mx-sub">{sub}</span>
          <button className="modal-close" onClick={onClose} aria-label="Schließen">×</button></div>
        <div className="mx-body fz-body">{children}</div>
        <div className="fz-foot">
          <span className="fz-foot-note">{note}</span>
          <button type="button" className="b3 b3-xl" onClick={onClose}>Abbrechen</button>
          <button type="button" className="b3 b3-xl b3-primary" disabled={mainOff} onClick={onMain}>{main}</button>
        </div>
      </div>
    </div>,
    modalHost(),
  );
}

function Box({ title, right, children }: { title: string; right?: ReactNode; children: ReactNode }) {
  return (
    <section className="card dbox fz-box">
      <div className="dxh"><span className="dxh-title">{title}</span>{right != null && <span className="dxh-right">{right}</span>}</div>
      <div className="dbox-body">{children}</div>
    </section>
  );
}

// --- Wochenrhythmus ----------------------------------------------------------
export function RhythmModal({ g, onClose, onDone }: P) {
  const st = ensurePrivate(g);
  const year = yearOf(g.calendar.currentDate);
  const cur = modeOf(st) === 'rhythm' ? st.rhythm ?? 'ausgewogen' : undefined;
  const [pick, setPick] = useState<RhythmKey>(cur ?? 'ausgewogen');
  const r = rhythmOf(pick);
  const nu = eveningsOf(r.plan, 6);
  const old = eveningsOf(effectivePlan(g, st, 1), 6);
  const kw = isoWeek(nextMonday(g.calendar.currentDate));
  return (
    <Win title="Wochenrhythmus wählen" sub="gilt bis du es änderst" note={`Wirkt ab Montag, KW ${kw}`} main={`${r.label} übernehmen`} onClose={onClose}
      onMain={() => { setMode(g, 'rhythm', pick); onDone(`Wochenrhythmus: ${r.label}.`); }}>
      <div className="fz-two">
        <div className="pk-cards fz-cards" style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}>
          {RHYTHMS.map((x) => (
            <PhotoCard key={x.k} src={photoFor(year, { news: [x.k === 'arbeit' ? 'office' : 'private'] }, `rhythm|${x.k}`, null)} title={x.label} lines={[x.text]}
              on={x.k === pick} tag={x.k === pick ? 'gewählt' : x.k === cur ? 'bisher' : ''} onClick={() => setPick(x.k)}>
              <span className="fz-fx">{x.fx.map((f) => <i key={f}>{f}</i>)}</span>
            </PhotoCard>
          ))}
        </div>
        <Box title="So sieht deine Woche aus" right={`${r.label} · 6 Abende`}>
          <table className="dtable rl-sm fz-table">
            <thead><tr><th>Bereich</th><th>neu · grau = bisher</th><th className="rl-num" /></tr></thead>
            <tbody>
              {PLAN_DEF.map((d) => (
                <tr key={d.k}><td>{d.label}</td>
                  <td className="fz-barcell"><span className="fz-bar"><i className="ghost" style={{ width: `${Math.min(100, old[d.k] / 3 * 100)}%` }} /><i style={{ width: `${Math.min(100, nu[d.k] / 3 * 100)}%` }} /></span></td>
                  <td className="rl-num">{evTxt(nu[d.k])}</td></tr>
              ))}
            </tbody>
          </table>
          <div className="dnote">In englischen Wochen nimmt der Plan zuerst bei Kontakten und Weiterbildung weg.</div>
        </Box>
      </div>
    </Win>
  );
}

// --- Woche selbst planen -----------------------------------------------------
export function PlanWeekModal({ g, onClose, onDone }: P) {
  const st = ensurePrivate(g);
  const mon = nextMonday(g.calendar.currentDate);
  const wk = freeUnitsFor(g, mon);
  const [plan, setPlan] = useState<Record<PlanKey, number>>(() => {
    const e = eveningsOf(effectivePlan(g, st, wk.matches), wk.units);
    const p = Object.fromEntries(PLAN_DEF.map((d) => [d.k, Math.floor(e[d.k])])) as Record<PlanKey, number>;
    let left = wk.units - Object.values(p).reduce((a, b) => a + b, 0);
    for (const d of PLAN_DEF) if (left > 0 && e[d.k] > p[d.k]) { p[d.k]++; left--; }
    return p;
  });
  const used = Object.values(plan).reduce((a, b) => a + b, 0);
  const u = (k: PlanKey) => plan[k];
  const after = weekCore(g, st, u, wk.matches, { w: 0, l: 0 }, false);
  const hobby = HOBBIES.find((h) => h.id === st.hobby) ?? HOBBIES[0];
  const partner = partnerOf(st);
  const fx: Record<PlanKey, string> = {
    erholung: 'Energie', partner: partner ? 'Beziehung' : 'Leute kennenlernen', familie: 'Kinder', hobby: `Laune · ${hobby.label}`, netzwerk: 'Kontakte', bildung: 'Lehrgang',
  };
  const set = (k: PlanKey, d: number) => setPlan((p) => ({ ...p, [k]: Math.max(0, p[k] + d) }));
  const games = wk.matches === 0 ? 'kein Pflichtspiel' : wk.matches === 1 ? 'ein Pflichtspiel' : `${wk.matches} Pflichtspiele`;
  const rows: [string, number, number][] = [['Energie', st.energy, after.energy], ['Laune', st.mood, after.mood], ['Gesundheit', st.health, after.health], ['Kontakte', st.net, after.net]];
  if (partner) rows.push(['Beziehung', st.rel, after.rel]);
  return (
    <Win small title="Woche selbst planen" sub={`KW ${isoWeek(mon)} · ${games}`} note="Gilt jede Woche, bis du es änderst. Mehr oder weniger Abende werden anteilig verteilt."
      main="Plan übernehmen" mainOff={used === 0} onClose={onClose} onMain={() => { setSelfPlan(g, plan); onDone('Dein Wochenplan gilt ab Montag.'); }}>
      <div className="fz-plan">
        <Box title="Deine Abende" right={`${used} von ${wk.units} verteilt`}>
          <table className="dtable rl-sm fz-table fz-plan-t">
            <thead><tr><th>Bereich</th><th>Abende</th><th className="rl-num">Wirkt auf</th></tr></thead>
            <tbody>
              {PLAN_DEF.map((d) => (
                <tr key={d.k}>
                  <td className="rl-main">{d.label}<div className="pv-sub">{d.text}</div></td>
                  <td><span className="fz-step">
                    <button type="button" disabled={plan[d.k] <= 0} onClick={() => set(d.k, -1)} aria-label={`${d.label} weniger`}>−</button>
                    <b>{plan[d.k]}</b>
                    <button type="button" disabled={used >= wk.units} onClick={() => set(d.k, 1)} aria-label={`${d.label} mehr`}>+</button>
                  </span></td>
                  <td className="rl-num">{plan[d.k] ? fx[d.k] : '–'}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="dnote">{`Diese Woche ${wk.units} Abende: jedes weitere Pflichtspiel kostet einen, in Sommer- und Winterpause sind es vier mehr.`}</div>
        </Box>
        <Box title="Nach der Woche" right="Vorschau">
          <table className="dtable rl-sm fz-table">
            <tbody>
              {rows.map(([k, a, b]) => (
                <tr key={k}><td>{k}</td><td className="rl-num fz-from">{Math.round(a)}</td><td className="rl-num fz-to">→ {Math.round(b)}</td></tr>
              ))}
            </tbody>
          </table>
          <div className="dnote">Ohne die Ergebnisse der Woche: Niederlagen kosten etwas mehr Energie und Laune, Siege heben die Laune.</div>
        </Box>
      </div>
    </Win>
  );
}

// --- Hobby wechseln ----------------------------------------------------------
export function HobbyModal({ g, onClose, onDone }: P) {
  const st = ensurePrivate(g);
  const year = yearOf(g.calendar.currentDate);
  const list = hobbiesFor(year);
  const [pick, setPick] = useState(list.find((h) => h.id !== st.hobby)?.id ?? st.hobby);
  const h = list.find((x) => x.id === pick) ?? list[0];
  const cost = (m: number) => (m ? fmtDM(Math.round(m * cpi(year))) : 'kostenlos');
  const fx = (x: typeof h) => [`Erholung ${x.energy}`, x.net ? `Kontakte ${x.net}` : '', x.health ? `Fitness ${x.health}` : ''].filter(Boolean).join(' · ');
  const curLabel = HOBBIES.find((x) => x.id === st.hobby)?.label;
  return (
    <Win title="Hobby wechseln" sub="ein Hobby zur Zeit · Wechsel kostenlos" main={`${h.label} wählen`} mainOff={h.id === st.hobby} onClose={onClose}
      note={h.id === st.hobby ? 'Das ist schon dein Hobby.' : curLabel ? `${curLabel} endet sofort, seine Kosten fallen ab dem nächsten Monat weg.` : ''}
      onMain={() => { setHobby(g, h.id); onDone(`Neues Hobby: ${h.label}.`); }}>
      <div className="fz-pick">
        <div className="fz-stage">
          <PhotoStage src={photoFor(year, { news: ['private'] }, `hobby|${h.id}`, null)} cap="Dein neues Hobby" title={h.label} sub={h.text}>
            <div className="pk-figs">
              <PhotoFigure label="Erholung" value={`+${h.energy}`} />
              <PhotoFigure label="Laune" value={`+${h.mood}`} />
              {h.net > 0 && <PhotoFigure label="Kontakte" value={`+${h.net}`} />}
              {h.health > 0 && <PhotoFigure label="Fitness" value={`+${h.health}`} />}
              <PhotoFigure label="Im Monat" value={cost(h.monthly)} />
            </div>
          </PhotoStage>
        </div>
        <Box title="Alle Hobbys" right="je Abend · Kosten im Monat">
          <table className="dtable rl-sm fz-table fz-list">
            <thead><tr><th>Hobby</th><th className="rl-num">Monat</th><th className="rl-num">Wirkung je Abend</th></tr></thead>
            <tbody>
              {list.map((x) => (
                <tr key={x.id} className={x.id === pick ? 'msel' : ''} onClick={() => setPick(x.id)}>
                  <td className="rl-main">{x.label}{x.id === st.hobby && <span className="fz-cur">jetzt</span>}</td>
                  <td className="rl-num">{cost(x.monthly)}</td>
                  <td className="rl-num">{fx(x)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Box>
      </div>
    </Win>
  );
}

// --- Lehrgang wählen ---------------------------------------------------------
export function CourseModal({ g, onClose, onDone }: P) {
  const st = ensurePrivate(g);
  const year = yearOf(g.calendar.currentDate);
  const list = courses(g);
  const [pick, setPick] = useState<MgrSkill>(() => (list.find((c) => c.running) ?? list.find((c) => c.open) ?? list[0]).k);
  const c = list.find((x) => x.k === pick)!;
  const bild = eveningsOf(effectivePlan(g, st, 1), 6).bildung;
  const weeks = Math.ceil(Math.max(0, c.need - c.prog) / courseRate(bild));
  const running = list.find((x) => x.running);
  const stand = (x: typeof c) => (!x.open ? 'nur über Titel' : x.running ? `läuft · ${Math.round((x.prog / x.need) * 100)} %` : x.paid ? `pausiert · ${Math.round((x.prog / x.need) * 100)} %` : fmtDM(x.cost));
  const main = !c.open ? 'Nicht möglich' : c.running ? 'Läuft schon' : c.paid ? 'Fortsetzen' : `Buchen · ${fmtDM(c.cost)}`;
  return (
    <Win title="Lehrgang wählen" sub={`ein Lehrgang zur Zeit · bringt eine Stufe, bis Stufe ${COURSE_CAP}`} main={main}
      mainOff={!c.open || c.running || (!c.paid && c.cost > st.money)} onClose={onClose}
      note={!c.open ? 'Ab Stufe 6 steigt diese Fähigkeit nur noch über Erfolge.' : !c.paid && c.cost > st.money ? `Dafür fehlen ${fmtDM(c.cost - st.money)}.`
        : running && !c.running ? `${running.label} pausiert bei ${Math.round((running.prog / running.need) * 100)} %` : ''}
      onMain={() => { const t = startCourse(g, c.k); onDone(t); }}>
      <div className="fz-pick">
        <div className="fz-stage">
          <PhotoStage src={photoFor(year, { news: ['academy', 'office'] }, `kurs|${c.k}`, null)} cap="Lehrgang" title={c.label} sub={MGR_TEXT[c.k]}>
            <div className="pk-figs">
              <PhotoFigure label="Stufe" value={c.open ? `${c.lv} → ${c.lv + 1}` : String(c.lv)} />
              {c.open && <PhotoFigure label="Dauer" value={`≈ ${weeks} Wochen`} sub={`bei ${evTxt(bild)} Weiterbildung`} />}
              {c.open && <PhotoFigure label="Kosten" value={c.paid ? 'bezahlt' : fmtDM(c.cost)} />}
            </div>
          </PhotoStage>
        </div>
        <Box title="Alle Lehrgänge" right={`je höher die Stufe, desto länger und teurer`}>
          <table className="dtable rl-sm fz-table fz-list">
            <thead><tr><th>Fähigkeit</th><th className="rl-num">Stufe</th><th className="rl-num">Stand · Kosten</th></tr></thead>
            <tbody>
              {list.map((x) => (
                <tr key={x.k} className={`${x.k === pick ? 'msel' : ''} ${x.open ? '' : 'fz-off'}`} onClick={() => setPick(x.k)}>
                  <td className="rl-main">{x.label}{x.running && <span className="fz-cur">läuft</span>}</td>
                  <td className="rl-num">{x.lv}</td>
                  <td className="rl-num">{stand(x)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="dnote">Am Ende steigt die Fähigkeit direkt um eine Stufe. Weiterbildungs-Abende machen den Lehrgang schneller, ein pausierter behält seinen Stand.</div>
        </Box>
      </div>
    </Win>
  );
}
