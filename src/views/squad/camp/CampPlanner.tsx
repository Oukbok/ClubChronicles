// =============================================================================
// TRAININGSLAGER-PLANER – großes Popup in vier Reitern: (1) Zeitraum, (2) Ziel auf
// der Karte + Unterkunft, (3) Trainingsprogramm (Punkteverteilung, Taktik-Inhalte, Ort
// groß mit Länderkarte und Anlagen-Skizze – Vorbild EA FM), (4) Reisegruppe. Rechts durchgehend die
// Wirkungsbalken (wie in der Taktik), die sich bei jeder Wahl ändern. „Buchen“ legt
// die Buchung an (game/trainingCampGame.ts `bookCamp`). Der Planer gilt genau einem
// Fenster (Sommer oder Winter) – gewählt über den Knopf je Fenster auf der Seite.
// Ein Klick auf einen Anreisetag springt direkt zu den buchbaren Zielen.
// =============================================================================
import { useEffect, useMemo, useState } from 'react';
import { campDestination } from '../../../data/campDestinations';
import { lodgingsFor } from '../../../data/campLodgings';
import { CampMapViewId, campEffectBars, destinationProsCons, homeView } from '../../../engine/campPlan';
import { CampProgram, presetProgram, programError, programFocus, programLabel } from '../../../engine/campProgram';
import { cityGeo } from '../../../data/prematch/cityGeo';
import { CalendarEngine } from '../../../engine/calendar';
import { economyScale, yearOf } from '../../../engine/economy';
import { campMonth, campOutlook, campYear, destinationsFor } from '../../../engine/trainingCamp';
import { defaultCampSquad, invitableYouth } from '../../../game/campResult';
import type { Game } from '../../../game/state';
import { CAMP_MIN_GROUP, bookCamp, campObligation, campObligationPenalty, campWindow, checkCampDates, quoteCamp } from '../../../game/trainingCampGame';
import { CampSeason, campState, daysBetween } from '../../../game/winterShared';
import { KV } from '../../../ui/DashPage';
import { fmtDM, fmtDay } from '../../../ui/format';
import { CampMap } from './CampMap';
import { DestPanel } from './DestPanel';
import { EffectBars } from './EffectBars';
import { PlanDates } from './PlanDates';
import { PlanSquad } from './PlanSquad';
import { CampShowcase } from './CampShowcase';
import { PlanProgram } from './PlanProgram';
import { firstOpen, readyItems, stepState } from './planReady';

const STEPS = ['Zeitraum', 'Ziel & Unterkunft', 'Trainingsprogramm', 'Reisegruppe'];
const LAST = STEPS.length - 1;

/** Kann für dieses Fenster noch geplant werden? Liefert null oder den Grund. */
export function planBlocked(g: Game, s: CampSeason, booked: boolean): string | null {
  if (booked) return 'schon gebucht';
  const w = campWindow(g, s);
  if (g.calendar.currentDate > w.to) return 'Fenster vorbei';
  const ok = daysBetween(w.from, w.to).some((d) => !checkCampDates(g, s, d, 5).error);
  return ok ? null : 'kein freier Zeitraum mehr';
}

export function CampPlanner({ g, season, initialDest, onClose, onBooked }: {
  g: Game; season: CampSeason; onClose: () => void; onBooked: (msg: string) => void;
  /** Vorauswahl aus den Fotokarten der Seite (sonst das Sponsor-Pflichtziel). */
  initialDest?: string;
}) {
  const club = g.clubs[g.managedClubId];
  const [step, setStep] = useState(0);
  const [days, setDays] = useState(season === 'summer' ? 9 : 7);
  const [start, setStart] = useState('');
  const [destId, setDestId] = useState<string | undefined>(() => initialDest ?? campObligation(g, club, season));
  const [lodgingId, setLodgingId] = useState<string | undefined>();
  const [view, setView] = useState<CampMapViewId>(() => homeView(campDestination(initialDest ?? campObligation(g, club, season) ?? '')));
  const [program, setProgram] = useState<CampProgram>(() => presetProgram('ausgewogen'));
  const [tests, setTests] = useState(2);
  const [squad, setSquad] = useState<Set<string>>(() => new Set(defaultCampSquad(g)));
  const [invited, setInvited] = useState<Set<string>>(() => new Set());
  const [err, setErr] = useState<string | null>(null);

  const w = campWindow(g, season);
  const year = campYear(g.season, season);
  const obligation = campObligation(g, club, season);
  // Sponsor-Pflicht sperrt keine Ziele mehr: der Verein plant selbst, ein anderes Ziel kostet Vertragsstrafe.
  const opts = useMemo(() => destinationsFor(season, year, club.reputation).map((x) => (x.d.id === obligation ? { ...x, status: { ok: true } } : x)),
    [season, year, club.reputation, obligation]);
  const penalty = obligation ? campObligationPenalty(g, club, season) : 0;
  // Startvorschlag: erster Tag ohne Aufschlag (Winter: spät in der Pause), sonst der erste mögliche.
  useEffect(() => {
    if (start && !checkCampDates(g, season, start, days).error) return;
    const all = daysBetween(w.from, w.to).filter((d) => !checkCampDates(g, season, d, days).error);
    // Winter: wie üblich in den letzten vier Wochen vor dem Rückrundenstart (Dezember = Urlaub/Halle).
    const late = season === 'winter' ? CalendarEngine.addDays(w.to, -28) : '';
    const pool = all.filter((d) => d >= late);
    setStart(pool.find((d) => !checkCampDates(g, season, d, days).surcharge) ?? pool[0] ?? all[0] ?? '');
  }, [season, days]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const aiCount = new Map<string, number>();
  for (const a of campState(g).ai) if (a.clubId && a.season === season) aiCount.set(a.destId, (aiCount.get(a.destId) ?? 0) + 1);
  const dest = destId ? campDestination(destId) : undefined;
  const status = opts.find((o) => o.d.id === destId)?.status;
  const lodgings = dest ? lodgingsFor(dest.id, year) : [];
  const lodging = lodgings.find((l) => l.id === lodgingId) ?? lodgings[0];
  const pros = club.playerIds.map((id) => g.players[id]).filter(Boolean);
  const youth = invitableYouth(g);
  const squadIds = pros.filter((p) => squad.has(p.id)).map((p) => p.id);
  const youthIds = youth.filter((p) => invited.has(p.id)).map((p) => p.id);
  const focus = programFocus(program);
  const choice = { lodgingId: lodging?.id, focus, program, squad: squadIds, youth: youthIds };
  const scale = economyScale(yearOf(start || w.from));
  const month = campMonth(start || undefined, season);
  const quote = dest && lodging ? quoteCamp(g, dest.id, season, start || w.from, days, choice) : null;
  const costOf = (l: typeof lodging) => (dest && l ? quoteCamp(g, dest.id, season, start || w.from, days, { ...choice, lodgingId: l.id }).cost : 0);
  const o = dest && lodging && status?.ok ? campOutlook({ d: dest, l: lodging, focus, season, days, tests, year, rep: club.reputation, start: start || undefined, program }) : null;
  const income = o ? Math.round((o.testIncome + o.sponsorBase) * scale) : 0;
  const healthyAlong = pros.filter((p) => squad.has(p.id) && !p.injury).length;
  const stayed = pros.filter((p) => !squad.has(p.id) && !p.injury && p.age > 21).length;
  const bars = campEffectBars({
    o: o ?? ({ fitness: 0, altitudeFitness: 0, dev: 0, form: 0, formLo: 0, formHi: 0, morale: 0.3, satisfaction: 0, starGrumble: 0, discipline: 0, campFrische: 0, travelFrische: 0, heal: 0, injury: 0, weatherRisk: 0 } as never),
    travelers: healthyAlong, youth: youthIds.length, stayed, injuredAlong: squadIds.length - healthyAlong,
    cost: quote?.cost ?? 0, income, balance: club.finances.balance,
  });
  const pc0 = dest ? destinationProsCons({ d: dest, l: status?.ok ? lodging : undefined, season, month, year, cost: quote?.cost, balance: club.finances.balance, obligation, aiCount: aiCount.get(dest.id) }) : undefined;
  const pc = pc0 && obligation && dest && dest.id !== obligation
    ? { ...pc0, cons: [`Bricht den Sponsor-Vertrag${penalty ? `: ${fmtDM(penalty)} Vertragsstrafe` : ''}`, ...pc0.cons] } : pc0;

  const dateErr = start ? checkCampDates(g, season, start, days).error : 'Anreisetag im Kalender wählen';
  const items = readyItems({
    dateErr, dateText: start ? `${fmtDay(start)} – ${fmtDay(CalendarEngine.addDays(start, days - 1))}` : '–',
    destName: dest?.name, destOk: !!dest && !!status?.ok, destReason: status && !status.ok ? status.reason : undefined,
    lodgingName: lodging?.name,
    programErr: programError(program), programText: `${programLabel(program)}${program.drills.length ? ` + ${program.drills.length} Inhalte` : ''} · ${tests} Tests`,
    pros: squadIds.length, youth: youthIds.length, minGroup: CAMP_MIN_GROUP,
    cost: quote && !quote.error ? quote.cost : undefined, balance: club.finances.balance,
  });
  const open = firstOpen(items);
  // Fehler der Buchung, die keine Zeile der Prüfliste erklärt (Sponsor-Pflicht, Unterkunft im Jahr …).
  const quoteErr = !open && quote?.error ? quote.error : undefined;
  const canBook = !open && !!quote && !quote.error;

  const home = cityGeo(club.city, 'Deutschland')?.geo ?? null;
  const okCount = opts.filter((x) => x.status.ok).length;
  const pickDate = (d: string) => { setStart(d); setErr(null); setStep(1); };
  const pick = (id: string) => { setDestId(id); setLodgingId(undefined); setErr(null); };
  const doBook = () => {
    if (!dest || !start) return;
    const e = bookCamp(g, dest.id, season, start, days, tests, choice);
    if (e) { setErr(e); return; }
    onBooked(`${dest.name} gebucht: ${fmtDay(start)} – ${fmtDay(quote!.end)}.`);
  };

  return (
    <div className="modal-overlay cp-overlay" onClick={onClose}>
      <div className="modal modal-xl cp-modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Trainingslager planen">
        <header className="mx-head cp-head">
          <div>
            <div className="mx-sub">Trainingslager planen · {season === 'summer' ? `Sommervorbereitung ${year}` : `Winterpause ${g.season}`}</div>
            <h2>{dest && status?.ok ? dest.name : 'Neues Trainingslager'}</h2>
          </div>
          <nav className="cp-steps">
            {STEPS.map((s, i) => (
              <button key={s} className={`cp-step ${i === step ? 'on' : ''} st-${stepState(items, i)}`} onClick={() => setStep(i)}
                title={stepState(items, i) === 'open' ? `Noch offen: ${items.filter((x) => x.step === i && !x.ok).map((x) => x.todo).join(' · ')}` : undefined}>
                <span className="cp-step-n">{i + 1}</span>{s}
                <i className="cp-step-mark" aria-label={stepState(items, i) === 'open' ? 'offen' : 'erledigt'} />
              </button>
            ))}
          </nav>
          <button className="modal-close" onClick={onClose} aria-label="Schließen">×</button>
        </header>
        <div className="cp-body">
          <main className="cp-main">
            {step === 0 && <PlanDates g={g} season={season} window={w} start={start} days={days} onStart={pickDate} onDays={setDays} okCount={okCount} />}
            {step === 1 && (
              <div className="cp-where">
                {obligation && <div className="camp-oblig cp-oblig">Sponsor-Vertrag: Pflicht-Trainingslager in {campDestination(obligation)?.name}. Ein anderes Ziel ist möglich, kostet aber {penalty ? `${fmtDM(penalty)} ` : ''}Vertragsstrafe.</div>}
                <CampMap dests={opts.map((x) => ({ ...x, aiCount: aiCount.get(x.d.id) ?? 0 }))} view={view} onView={setView} selected={destId} onSelect={pick} obligation={obligation}
                  season={season} month={month} />
                <DestPanel d={dest} status={status} season={season} month={month} year={year} lodgings={lodgings} lodgingId={lodging?.id}
                  onLodging={setLodgingId} pc={pc} costOf={costOf} aiCount={dest ? aiCount.get(dest.id) ?? 0 : 0} />
              </div>
            )}
            {step === 2 && (
              <div className="cp-prog">
                <PlanProgram program={program} setProgram={setProgram} tests={tests} setTests={setTests} days={days}
                  travelers={[...pros.filter((p) => squad.has(p.id) && !p.injury), ...youth.filter((p) => invited.has(p.id))]} />
                <CampShowcase d={dest} l={lodging} locked={status && !status.ok ? status.reason : undefined} year={year} month={month}
                  home={home} homeName={club.city || club.name} onPickDest={() => setStep(1)} />
              </div>
            )}
            {step === 3 && <PlanSquad pros={pros} youth={youth} squad={squad} invited={invited} setSquad={setSquad} setInvited={setInvited} />}
          </main>
          <aside className="cp-side">
            <div className="cp-sec">Erwartete Wirkung</div>
            <EffectBars bars={bars} empty={!o} />
            {!o && <div className="cp-hint">Wähle Zeitraum und Ziel – dann zeigen die Balken, was das Lager bringt.</div>}
            <div className="cp-sec">Bereit zum Buchen <b className={open ? 'open' : 'ok'}>{items.filter((x) => x.ok).length} / {items.length}</b></div>
            <div className="cp-checks">
              {items.map((c) => (
                <button key={c.key} type="button" className={`cp-check ${c.ok ? 'ok' : 'open'} ${c.step === step ? 'here' : ''}`} onClick={() => setStep(c.step)}
                  title={c.ok ? `${c.label}: ${c.value}` : c.todo}>
                  <i className="cp-check-mark" aria-hidden />
                  <span className="cp-check-k">{c.label}</span>
                  <b className="cp-check-v">{c.ok ? c.value : c.todo}</b>
                </button>
              ))}
            </div>
            <div className="cp-sec">Kosten</div>
            <KV k="Lager gesamt" v={quote ? `${fmtDM(quote.cost)}${quote.surcharge ? ' (+20 %)' : ''}` : '–'} />
            <KV k="Erlöse vor Ort (erwartet)" v={o ? `+${fmtDM(income)}` : '–'} />
            <KV k="Kontostand danach" v={quote ? fmtDM(club.finances.balance - quote.cost) : fmtDM(club.finances.balance)} strong />
          </aside>
        </div>
        <footer className="mx-foot cp-foot">
          {err || quoteErr ? <span className="cp-foot-msg bad">{err ?? quoteErr}</span>
            : open ? (
              <span className="cp-foot-msg open">
                <span className="cp-foot-k">Noch offen</span>{open.todo}
                {open.step !== step && <button type="button" className="b3 b3-s cp-foot-jump" onClick={() => setStep(open.step)}>Zu Schritt {open.step + 1}: {STEPS[open.step]}</button>}
              </span>
            ) : (
              <span className="cp-foot-msg ready"><span className="cp-foot-k">Bereit</span>{quote ? `${fmtDM(quote.cost)} werden bei der Buchung abgebucht.` : ''}</span>
            )}
          {step > 0 && <button className="b3" onClick={() => setStep(step - 1)}>Zurück</button>}
          {step < LAST && <button className="b3" onClick={() => setStep(step + 1)}>Weiter</button>}
          <button className="b3 b3-primary cp-book" disabled={!canBook} onClick={doBook} title={open ? `Noch offen: ${open.todo}` : quoteErr}>Trainingslager buchen</button>
        </footer>
      </div>
    </div>
  );
}
