import { useState } from 'react';
import { CampDestination, campDestination } from '../../data/campDestinations';
import { campLodging, defaultLodging } from '../../data/campLodgings';
import { campEffectBars } from '../../engine/campPlan';
import { economyScale, yearOf } from '../../engine/economy';
import { campOutlook, campYear, destinationsFor } from '../../engine/trainingCamp';
import { campGroup } from '../../game/campResult';
import { Game } from '../../game/state';
import { LinkedText } from '../../ui/LinkedText';
import { CountryName } from '../../components/competition/CountryFlag';
import { campFocusLabel, campObligation, campObligationPenalty, campWindow, cancelCamp, ownBooking } from '../../game/trainingCampGame';
import { CampBooking, CampSeason, campState, daysBetween } from '../../game/winterShared';
import { DashBox, DashPage, Empty, KV } from '../../ui/DashPage';
import { fmtDM, fmtDay } from '../../ui/format';
import { CampPlanner, planBlocked } from './camp/CampPlanner';
import { HistoryDetail, HistoryList } from './camp/CampHistory';
import { EffectBars } from './camp/EffectBars';
import { campMilestones } from './campParts';
import { CampDestCards } from './camp/CampDestCards';
import { t as tt } from '../../i18n';

// =============================================================================
// TRAININGSLAGER — Übersicht: geplante/laufende Lager mit erwarteter Wirkung,
// Knopf „Trainingslager planen“ (Planer-Popup views/squad/camp/CampPlanner.tsx),
// vergangene Lager mit gemessener Wirkung (Archiv), Ziele der Liga.
// Ist ein Fenster noch offen, zeigt die große Box die buchbaren Ziele als Fotokarten
// (Wahl Pascal 12.12.2026, Mockup „Ziele als Fotos“, camp/CampDestCards.tsx).
// Spielablauf: game/trainingCampGame.ts · Messung: game/campResult.ts
// =============================================================================
const SEASONS: CampSeason[] = ['summer', 'winter'];

function BookingCard({ g, s, b, onCancel, onPlan, blocked }: {
  g: Game; s: CampSeason; b?: CampBooking; onCancel: (id: string) => void; onPlan: (s: CampSeason) => void; blocked: string | null;
}) {
  const today = g.calendar.currentDate;
  const w = campWindow(g, s);
  const title = s === 'summer' ? 'Sommervorbereitung' : 'Winterpause';
  if (!b) {
    const past = today > w.to;
    return (
      <div className="cp-card free">
        <div className="cp-card-head"><span className="cp-kicker">{title}</span><span className="cp-pill">{past ? 'vorbei' : 'frei'}</span></div>
        <div className="cp-card-empty">{past ? 'In diesem Fenster gab es kein Lager.' : `Noch kein Lager geplant. Fenster ${fmtDay(w.from)} – ${fmtDay(w.to)}.`}</div>
        {!past && (
          <div className="dbtnrow mt8">
            <button className="b3 b3-xl b3-wide cp-card-plan" data-season={s} disabled={!!blocked} title={blocked ?? undefined} onClick={() => onPlan(s)}>
              {s === 'summer' ? 'Sommerlager planen' : 'Winterlager planen'}
            </button>
          </div>
        )}
      </div>
    );
  }
  const club = g.clubs[g.managedClubId];
  const d = campDestination(b.destId);
  const year = campYear(g.season, s);
  const l = campLodging(b.destId, b.lodgingId) ?? defaultLodging(b.destId, year);
  const state = b.done ? 'zurück' : b.start <= today ? 'läuft' : 'geplant';
  const grp = campGroup(g, b);
  const o = d && l ? campOutlook({ d, l, focus: b.focus ?? 'ausgewogen', season: s, days: daysBetween(b.start, b.end).length, tests: b.tests, year, rep: club.reputation, start: b.start, program: b.program }) : null;
  const scale = economyScale(yearOf(b.start));
  const bars = o ? campEffectBars({
    o, travelers: grp.pros.filter((p) => !p.injury).length, youth: grp.youth.length, stayed: grp.stayed.filter((p) => !p.injury && p.age > 21).length,
    injuredAlong: grp.pros.filter((p) => p.injury).length, cost: b.cost, income: Math.round((o.testIncome + o.sponsorBase) * scale), balance: club.finances.balance,
  }) : [];
  return (
    <div className={`cp-card ${state}`}>
      <div className="cp-card-head"><span className="cp-kicker">{title}</span><span className={`cp-pill ${state === 'läuft' ? 'live' : ''}`}>{state}</span></div>
      <div className="cp-card-name">{d?.name ?? b.destId}</div>
      <div className="cp-card-sub">{d?.place} · {fmtDay(b.start)} – {fmtDay(b.end)}</div>
      <div className="cp-card-kv">
        <span><em>Unterkunft</em>{l?.name ?? 'Standard'}</span>
        <span><em>Schwerpunkt · Tests</em>{campFocusLabel(b)} · {b.tests}</span>
        <span><em>Reisegruppe</em>{grp.pros.length} Profis{grp.youth.length ? ` + ${grp.youth.length} Jugend` : ''}</span>
        <span><em>Kosten</em>{fmtDM(b.cost)}</span>
      </div>
      {b.done && b.result ? <KV k="Ergebnis" v={`${b.result.score} von 100`} strong />
        : o ? <><div className="cp-sec">Erwartete Wirkung</div><EffectBars bars={bars} /></> : null}
      {state === 'geplant' && <div className="dbtnrow mt8"><button className="b3 b3-s" onClick={() => onCancel(b.id)}>Stornieren (50 % zurück)</button></div>}
    </div>
  );
}

/** Kleine Karte je Fenster in der Box „Planen“: vorbei / frei / gebucht; das gewählte Fenster Navy.
 *  Offene Fenster sind wählbar (Wunsch Pascal 13.12.2026: auch die Winterpause schon im Sommer planen). */
function WindowCard({ g, s, b, on, onPick }: { g: Game; s: CampSeason; b?: CampBooking; on: boolean; onPick?: () => void }) {
  const w = campWindow(g, s);
  const past = g.calendar.currentDate > w.to;
  const d = b ? campDestination(b.destId) : undefined;
  const head = b ? (b.done ? 'Zurück' : 'Gebucht') : past ? 'Vorbei' : `${fmtDay(w.from)} – ${fmtDay(w.to)}`;
  const sub = b ? `${d?.name ?? b.destId} · ${fmtDay(b.start)} – ${fmtDay(b.end)}` : past ? 'In diesem Fenster gab es kein Lager.' : 'frei · noch kein Lager geplant';
  const cls = `cpw-card ${on ? 'on' : ''} ${past && !b ? 'off' : ''} ${onPick ? 'pick' : ''}`;
  const inner = (
    <>
      <span className="cp-kicker">{s === 'summer' ? 'Sommervorbereitung' : 'Winterpause'}</span>
      <span className="cpw-head">{head}</span>
      <span className="cpw-sub">{sub}</span>
    </>
  );
  return onPick
    ? <button type="button" className={cls} data-season={s} aria-pressed={on} onClick={onPick}>{inner}</button>
    : <div className={cls} data-season={s}>{inner}</div>;
}

/** Reihenfolge der Fotokarten: im Winter zuerst der Süden, im Sommer zuerst die Berge. */
const REGION_ORDER: Record<CampSeason, CampDestination['region'][]> = {
  winter: ['sueden', 'fern', 'alpen', 'mittelgebirge', 'kueste', 'inland'],
  summer: ['alpen', 'mittelgebirge', 'kueste', 'inland', 'sueden', 'fern'],
};

const BRINGS: [string, string][] = [
  ['Fitness', 'Grundlage für die Saison, je nach Klima und Plätzen'],
  ['Teamgeist', 'gemeinsame Tage, Ausflüge, Abende'],
  ['Taktik', 'Zeit für neue Abläufe und Formationen'],
  ['Einnahmen', 'Testspiele vor Ort, Marketing im Ausland'],
];

export function TrainingCampView({ g, onChange }: { g: Game; onChange: () => void }) {
  const club = g.clubs[g.managedClubId];
  const st = campState(g);
  const [planner, setPlanner] = useState<CampSeason | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [planDest, setPlanDest] = useState<string | undefined>();
  const [showBooked, setShowBooked] = useState(false);
  const history = [...st.history].reverse();
  const [sel, setSel] = useState(0);
  const bookings = { summer: ownBooking(g, 'summer'), winter: ownBooking(g, 'winter') };
  const blocked = { summer: planBlocked(g, 'summer', !!bookings.summer), winter: planBlocked(g, 'winter', !!bookings.winter) };
  const open = SEASONS.filter((s) => !blocked[s]);
  const aiCount = new Map<string, number>();
  const [want, setWant] = useState<CampSeason | null>(null);
  const target = want && open.includes(want) ? want : open[0];
  // „Wo die Liga hinfährt“ folgt dem gewählten Fenster.
  const aiSeason: CampSeason = target ?? (g.calendar.currentDate > campWindow(g, 'summer').to ? 'winter' : 'summer');
  for (const a of st.ai) if (a.clubId && a.season === aiSeason) aiCount.set(a.destId, (aiCount.get(a.destId) ?? 0) + 1);
  const year = campYear(g.season, open[0] ?? aiSeason);
  const cancel = (id: string) => { setMsg(cancelCamp(g, id)); onChange(); };

  // Fotokarten für das gewählte offene Fenster ohne Buchung. Die Sponsor-Pflicht sperrt nichts
  // (Wunsch Pascal 13.12.2026: der Verein plant selbst) – das Pflichtziel steht vorn, andere kosten Vertragsstrafe.
  const targetYear = target ? campYear(g.season, target) : year;
  const ob = target ? campObligation(g, club, target) : undefined;
  const all = target ? destinationsFor(target, targetYear, club.reputation) : [];
  const rank = (d: CampDestination) => (d.id === ob ? -1 : REGION_ORDER[target ?? 'summer'].indexOf(d.region));
  const dests = all.filter((x) => x.status.ok || x.d.id === ob).map((x) => x.d).sort((a, b) => rank(a) - rank(b));
  const locked = all.filter((x) => !x.status.ok && x.d.id !== ob).map((x) => ({ d: x.d, reason: x.status.reason ?? 'gesperrt' }));
  const penalty = target && ob ? campObligationPenalty(g, club, target) : 0;
  const note = [
    ob ? `Sponsor-Vertrag: ${campDestination(ob)?.name ?? ob} ist Pflicht. Ein anderes Ziel geht auch, kostet aber ${penalty ? `${fmtDM(penalty)} ` : ''}Vertragsstrafe.` : '',
    locked.length ? tt(locked.length === 1 ? '{0} weiteres Ziel ist noch gesperrt (Ansehen oder Jahr).' : '{0} weitere Ziele sind noch gesperrt (Ansehen oder Jahr).', locked.length) : '',
  ].filter(Boolean).join(' ');
  const [pick, setPick] = useState<string | undefined>();
  const picked = pick && dests.some((d) => d.id === pick) ? pick : undefined;
  const plan = (dest?: string) => { if (!target) return; setMsg(null); setPlanDest(dest); setPlanner(target); };
  const seasonWord = target === 'winter' ? 'Winter' : 'Sommer';

  return (
    <DashPage>
      {target && dests.length && !showBooked ? (
        <DashBox title={`Wohin im ${seasonWord}?`} span={2} right={`${seasonWord === 'Winter' ? 'Winterpause' : 'Vorbereitung'} ${fmtDay(campWindow(g, target).from)} – ${fmtDay(campWindow(g, target).to)} · ${dests.length} ${dests.length === 1 ? 'Ziel' : 'Ziele'} offen`}>
          <CampDestCards list={dests} locked={locked} obligation={ob} note={note || undefined} season={target} year={targetYear} rep={club.reputation} sel={picked} onSel={setPick} onPlan={plan} />
          {msg && <div className="dnote mt8">{msg}</div>}
        </DashBox>
      ) : (
        <DashBox title="Geplante Lager" span={2} right={`Saison ${g.season}`}>
          <div className="cp-cards">
            {SEASONS.map((s) => <BookingCard key={s} g={g} s={s} b={bookings[s]} onCancel={cancel} blocked={blocked[s]} onPlan={(x) => { setMsg(null); setPlanDest(undefined); setPlanner(x); }} />)}
          </div>
          {msg && <div className="dnote mt8">{msg}</div>}
        </DashBox>
      )}

      <DashBox title="Planen" info="trainingslager">
        <div className="cpw-cards">
          {SEASONS.map((s) => <WindowCard key={s} g={g} s={s} b={bookings[s]} on={s === target}
            onPick={open.includes(s) ? () => { setWant(s); setPick(undefined); setShowBooked(false); } : undefined} />)}
        </div>
        <div className="cp-plan-box">
          <button className="b3 b3-xl b3-primary cp-plan-btn" disabled={!target} onClick={() => plan(picked)}>
            {picked ? `${campDestination(picked)?.name ?? picked} planen` : target === 'winter' ? 'Winterlager planen' : target === 'summer' ? 'Sommerlager planen' : 'Kein Fenster mehr frei'}
          </button>
          {/* Sponsor-Pflicht gilt nur für ihr Fenster: Zeile fest stehen lassen (kein Versatz beim Wechsel), gedimmt für das andere Fenster */}
          {SEASONS.map((s) => {
            const ob = campObligation(g, club, s);
            return ob ? <div key={s} className={`camp-oblig ${s === target ? '' : 'idle'}`}>{`Sponsor-Vertrag: ${s === 'summer' ? 'Sommerlager' : 'Winterlager'} in ${campDestination(ob)?.name ?? ob}.`}</div> : null;
          })}
          {target && bookings[target === 'winter' ? 'summer' : 'winter'] && (
            <button className="b3 b3-s mt8" onClick={() => setShowBooked((v) => !v)}>{showBooked ? 'Ziele zeigen' : 'Gebuchtes Lager zeigen'}</button>
          )}
        </div>
        <div className="dsec">Wo die Liga hinfährt ({aiSeason === 'summer' ? 'Sommer' : 'Winter'})</div>
        {aiCount.size ? [...aiCount.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([id, n]) => (
          <div key={id} className="dlist-row"><span className="grow"><CountryName country={campDestination(id)?.name}>{campDestination(id)?.name ?? id}</CountryName></span><b>{n}</b></div>
        )) : <div className="dnote">Die anderen Vereine planen noch.</div>}
        {/* Überschrift nur, wenn noch etwas kommt (sonst leerer Abschnitt, test:audit) */}
        {campMilestones().some((m) => m.year > year) && <div className="dsec">Demnächst neu</div>}
        {campMilestones().filter((m) => m.year > year).slice(0, 3).map((m, i) => (
          <div key={i} className="dlist-row win-locked"><span className="meta" style={{ minWidth: 40 }}>{m.year}</span><span className="grow"><LinkedText g={g} text={m.text} /></span></div>
        ))}
      </DashBox>

      {history.length ? (
        <>
          <DashBox title="Vergangene Lager" right={`${history.length}`}>
            <HistoryList list={history} sel={sel} onSel={setSel} />
          </DashBox>
          <DashBox title="Gemessene Wirkung" span={2}>
            <HistoryDetail h={history[sel]} />
          </DashBox>
        </>
      ) : (
        <>
          <DashBox title="Was ein Lager bringt">
            <div className="cpb-grid">
              {BRINGS.map(([k, t]) => <div key={k} className="cpb-item"><b>{k}</b><span>{t}</span></div>)}
            </div>
          </DashBox>
          <DashBox title="Vergangene Lager" span={2}>
            <Empty icon="weather" className="cpb-empty">
              <span className="cpb-empty-head">Noch kein Lager</span>
              Nach dem ersten Lager stehen hier Ziel, Kosten, Testspiele und die gemessene Wirkung auf Fitness und Teamgeist.
            </Empty>
          </DashBox>
        </>
      )}

      {planner && (
        <CampPlanner g={g} season={planner} initialDest={planDest} onClose={() => setPlanner(null)}
          onBooked={(m) => { setPlanner(null); setMsg(m); onChange(); }} />
      )}
    </DashPage>
  );
}
