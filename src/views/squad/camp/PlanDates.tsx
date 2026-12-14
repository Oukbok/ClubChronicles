// =============================================================================
// TRAININGSLAGER-PLANER – Schritt 1: Zeitraum. Kalender mit zwei Monaten nebeneinander,
// Vor/Zurück schaltet monatsweise (vom heutigen Monat bis einen Monat nach dem Fenster).
// Jeder Tag zeigt die vorhandenen Termine in eigener Farbe (Liga, Pokal, Europapokal,
// Länderspiele, Halle, Testspiel – campCalendar.ts); der Lagerzeitraum liegt als Band
// darüber, Konflikte im Zeitraum sind schraffiert, Hinweise markiert. Alle freien Tage im
// Fenster sehen gleich aus, egal ob ein Lager dort beginnen kann (früher „leuchteten“ beim
// Verkürzen einzelne Tage auf). Wo ein Lager beginnen kann, zeigt die Vorschau beim
// Überfahren; ein Klick wählt den Anreisetag und springt zu den passenden Zielen (onStart).
// =============================================================================
import { useMemo, useState } from 'react';
import { CalendarEngine } from '../../../engine/calendar';
import { CAMP_LEAD_DAYS, CAMP_MAX_DAYS, CAMP_MIN_DAYS, CAMP_SHORT_NOTICE_DAYS } from '../../../engine/trainingCamp';
import type { Game } from '../../../game/state';
import { checkCampDates } from '../../../game/trainingCampGame';
import { CampSeason, daysBetween } from '../../../game/winterShared';
import { MON_FULL, WD_SHORT, fmtDay } from '../../../ui/format';
import { CAMP_DAY_CATS, campDayMap, rangeReport, spanText } from './campCalendar';
import { t as tt, tr } from '../../../i18n';

const dow = (iso: string) => new Date(iso + 'T00:00:00Z').getUTCDay();
const monthOf = (iso: string) => iso.slice(0, 7);
function addMonth(m: string, n: number): string {
  const [y, mo] = m.split('-').map(Number);
  const t = y * 12 + (mo - 1) + n;
  return `${Math.floor(t / 12)}-${String((t % 12) + 1).padStart(2, '0')}`;
}
const monthName = (m: string) => `${MON_FULL[Number(m.slice(5, 7)) - 1]} ${m.slice(0, 4)}`;

export function PlanDates({ g, season, window: w, start, days, onStart, onDays, okCount }: {
  g: Game; season: CampSeason; window: { from: string; to: string };
  start: string; days: number; onStart: (d: string) => void; onDays: (n: number) => void;
  /** Zahl der buchbaren Ziele (Hinweis unter dem Kalender). */
  okCount?: number;
}) {
  const today = g.calendar.currentDate;
  const map = useMemo(() => campDayMap(g), [g, today]); // eslint-disable-line react-hooks/exhaustive-deps
  const lead = CalendarEngine.addDays(today, CAMP_LEAD_DAYS);
  const cheap = CalendarEngine.addDays(today, CAMP_SHORT_NOTICE_DAYS);
  const end = start ? CalendarEngine.addDays(start, days - 1) : '';
  const check = start ? checkCampDates(g, season, start, days) : null;
  const validStarts = useMemo(() => new Set(daysBetween(w.from, w.to).filter((d) => !checkCampDates(g, season, d, days).error)),
    [g, season, w.from, w.to, days, today]); // eslint-disable-line react-hooks/exhaustive-deps
  const rep = rangeReport(map, start, end);

  // Blättern: vom heutigen Monat bis einen Monat nach dem Fenster, zwei Monate sichtbar.
  const minM = monthOf(today < w.from ? today : w.from);
  const maxM = addMonth(monthOf(w.to), 1);
  const [m0, setM0] = useState(() => {
    let m = monthOf(w.from);
    if (start && monthOf(start) > addMonth(m, 1)) m = addMonth(monthOf(start), -1);
    return m > addMonth(maxM, -1) ? addMonth(maxM, -1) : m;
  });
  const months = [m0, addMonth(m0, 1)];
  const [hov, setHov] = useState<string | null>(null);
  const hovEnd = hov ? CalendarEngine.addDays(hov, days - 1) : '';
  const showRange = (m: string) => setM0(m < minM ? minM : m > addMonth(maxM, -1) ? addMonth(maxM, -1) : m);

  return (
    <div className="cp-dates">
      <div className="cp-dates-head">
        <div className="cp-dates-title">
          <div className="cp-kicker">{season === 'summer' ? 'Sommervorbereitung' : 'Winterpause'} · freies Fenster</div>
          <div className="cp-dates-win">{fmtDay(w.from)} – {fmtDay(w.to)}</div>
        </div>
        <div className="cp-dur" role="group" aria-label="Dauer des Lagers">
          <span className="cp-dur-k">Dauer</span>
          <button type="button" className="cp-dur-btn" aria-label="Kürzer" disabled={days <= CAMP_MIN_DAYS} onClick={() => onDays(days - 1)}>−</button>
          <span className="cp-dur-v"><b>{days}</b> Tage</span>
          <button type="button" className="cp-dur-btn" aria-label="Länger" disabled={days >= CAMP_MAX_DAYS} onClick={() => onDays(days + 1)}>+</button>
        </div>
      </div>

      <div className="cp-cal">
        <div className="cp-cal-nav">
          <button type="button" className="cp-nav-btn" aria-label="Vorheriger Monat" disabled={m0 <= minM} onClick={() => showRange(addMonth(m0, -1))}><i className="cp-chev l" /></button>
          <div className="cp-cal-title">{monthName(months[0])} <span>–</span> {monthName(months[1])}</div>
          <button type="button" className="cp-nav-btn" aria-label="Nächster Monat" disabled={addMonth(m0, 1) >= maxM} onClick={() => showRange(addMonth(m0, 1))}><i className="cp-chev r" /></button>
          {start && !months.includes(monthOf(start)) && (
            <button type="button" className="b3 b3-s cp-cal-jump" onClick={() => showRange(monthOf(start))}>Zum Lagerzeitraum</button>
          )}
        </div>
        <div className="cp-months">
          {months.map((m) => {
            const first = `${m}-01`;
            const [y, mo] = m.split('-').map(Number);
            const nDays = new Date(Date.UTC(y, mo, 0)).getUTCDate();
            const pad = (dow(first) + 6) % 7; // Montag zuerst
            return (
              <div key={m} className="cp-month">
                <div className="cp-month-name">{monthName(m)}</div>
                <div className="cp-wd">{[1, 2, 3, 4, 5, 6, 0].map((i) => <span key={i}>{WD_SHORT[i]}</span>)}</div>
                <div className="cp-grid" onMouseLeave={() => setHov(null)}>
                  {Array.from({ length: pad }, (_, i) => <span key={`p${i}`} className="cp-day blank" />)}
                  {Array.from({ length: nDays }, (_, i) => {
                    const d = `${m}-${String(i + 1).padStart(2, '0')}`;
                    const inWin = d >= w.from && d <= w.to;
                    const info = map.get(d);
                    const ev = info?.events.find((e) => e.cat !== 'info');
                    const hasInfo = !!info?.events.some((e) => e.cat === 'info');
                    const isMatch = !!info?.blocked && ev?.cat !== 'halle';
                    const inRange = !!start && d >= start && d <= end;
                    const can = validStarts.has(d);
                    const cls = [
                      'cp-day', inWin ? 'win' : 'out', d < today ? 'past' : '', isMatch ? 'match' : '',
                      ev?.cat === 'halle' ? (info?.blocked ? 'hall' : 'hall-open') : '',
                      inWin && d < lead ? 'lead' : '', inWin && d >= lead && d < cheap ? 'short' : '',
                      inRange ? 'range' : '', inRange && info?.blocked ? 'conflict' : '', inRange && !info?.blocked && info?.hint ? 'hint' : '',
                      inRange && check?.error ? 'bad' : '', d === start ? 'start' : '', d === end ? 'end' : '',
                      can ? 'can' : '', d === today ? 'today' : '',
                      hov && d >= hov && d <= hovEnd ? 'preview' : '', d === hov ? 'preview-start' : '',
                    ].filter(Boolean).join(' ');
                    const lines = info?.events.map((e) => e.line) ?? [];
                    const state = !inWin ? 'außerhalb des Fensters' : d < lead ? `Vorlauf: Buchung mindestens ${CAMP_LEAD_DAYS} Tage vorher`
                      : can ? `Anreise ${fmtDay(d)} möglich` : info?.blocked ? 'gesperrt' : 'Kein Lager ab diesem Tag möglich';
                    const title = [fmtDay(d), ...lines, info?.hint, state].filter(Boolean).join('\n');
                    return (
                      <button key={d} type="button" className={cls} title={title} aria-disabled={!can} tabIndex={can ? 0 : -1}
                        onClick={() => can && onStart(d)}
                        // Vorschau nur auf möglichen Anreisetagen wechseln; gelöscht erst beim Verlassen des Kalenders.
                        onMouseEnter={() => { if (can) setHov(d); }}>
                        <span className="cp-dnum">{i + 1}</span>
                        {ev && <span className={`cp-ev ev-${ev.cat}`}>{ev.short}</span>}
                        {hasInfo && <i className="cp-info-dot" aria-hidden />}
                        {inRange && info?.blocked && <span className="cp-flag">Konflikt</span>}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="cp-legend">
        <span><i className="sw range" />Lagerzeitraum</span>
        {CAMP_DAY_CATS.map((c) => <span key={c.cat}><i className={`sw ev-${c.cat}`} />{c.label}</span>)}
        <span><i className="sw conflict" />Konflikt</span>
        <span><i className="sw short" />kurzfristig (+20 %)</span>
        <span><i className="sw lead" />Vorlauf zu kurz</span>
        <span><i className="sw out" />außerhalb der Pause</span>
      </div>

      <div className={`cp-dates-sum ${check?.error ? 'bad' : ''}`}>
        <div className="cp-sum-main">
          {!start ? 'Wähle im Kalender den Anreisetag.' : check?.error ? check.error
            : <>Anreise <b>{fmtDay(start)}</b>, Rückkehr <b>{fmtDay(end)}</b> · {days} Tage{check?.surcharge ? ' · kurzfristig: 20 % Aufschlag' : ''}</>}
        </div>
        {start && (
          <ul className="cp-sum-list">
            {rep.conflicts.map((c) => <li key={c.date} className="bad">Konflikt {fmtDay(c.date)}: {c.line}</li>)}
            {rep.hints.map((h) => <li key={h.from} className="warn">{spanText(h.from, h.to)}: {h.text}</li>)}
            {!rep.conflicts.length && !rep.hints.length && <li className="ok">Keine Termine im Lagerzeitraum.</li>}
            {rep.next && <li>{tt(rep.next.rest === 1 ? 'Nächstes Pflichtspiel {0} ({1}) – {2} Tag nach der Rückkehr.' : 'Nächstes Pflichtspiel {0} ({1}) – {2} Tage nach der Rückkehr.', fmtDay(rep.next.date), tr(rep.next.line), rep.next.rest)}</li>}
          </ul>
        )}
        {start && !check?.error && okCount != null && <span className="cp-dates-next">{okCount} {okCount === 1 ? 'Ziel kommt' : 'Ziele kommen'} in Frage – ein Klick auf einen Anreisetag zeigt sie direkt.</span>}
      </div>
    </div>
  );
}
