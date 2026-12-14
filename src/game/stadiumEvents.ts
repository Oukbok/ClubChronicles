// =============================================================================
// STADION – VERANSTALTUNGEN, Spielablauf (Regeln: engine/stadiumEvents.ts).
// • 1. Mai: Anfragen für die Sommerpause (Termine 20. Mai bis 31. Juli),
//   1. November: Anfragen für die Winterpause (Termine in der Pause der eigenen
//   Liga, sonst nur Weihnachtsfeiern bis 22. Dezember). Nachholen bis zum 20.
// • Jede Anfrage gilt drei Wochen (spätestens eine Woche vor dem Termin); ohne
//   Antwort ist sie abgesagt. Mit „Geschäftsstelle sagt zu“ kommt die Zusage sofort.
// • Am Termin: Miete (Kategorie `stadium_events`, Bilanz „Veranstaltungen im
//   Stadion“), nach dem letzten Termin auf dem Rasen einmal neuer Rollrasen, am
//   Ende des Fensters eine Abrechnung im Postfach. Baustelle im Stadion: der
//   Veranstalter weicht aus, die Anfrage fällt weg.
// =============================================================================
import { CalendarEngine } from '../engine/calendar';
import { formatMoney, yearOf } from '../engine/economy';
import { book } from '../engine/finances';
import { seqId } from '../engine/idSeq';
import { makeMessage, pushMessage } from '../engine/messages';
import { EventQuality, EventWindow, KindOutlook, RETURF_BASE, drawRequests, eventMoney, eventOutlook, eventQuality, kindDef } from '../engine/stadiumEvents';
import { clamp } from '../engine/worldRandom';
import type { Club, StadiumEventRequest, StadiumEventsState } from '../types';
import { ensureEnvironment } from './environmentGame';
import { personOf } from './person';
import type { Game } from './state';
import { competitiveDays, winterWindow } from './winterShared';
import { clubCountry } from './youthScouting';

const KEEP = 40;

/** Zustand der Veranstaltungen (legt ihn an; alte Schalter → „Geschäftsstelle sagt zu“). */
export function eventsState(club: Club): StadiumEventsState {
  const ev = (club.stadium.events ??= {});
  migrateEventsState(ev);
  return ev;
}
/** Alte Schalter Sportfest/Konzerte (bis 12/2026) in die Einstellung übernehmen (idempotent). */
export function migrateEventsState(ev: StadiumEventsState): void {
  if (ev.athletics || ev.concerts) ev.auto = true;
  delete ev.athletics; delete ev.concerts; delete ev.lastYear;
}

export function setEventsAuto(g: Game, on: boolean): void {
  const ev = eventsState(g.clubs[g.managedClubId]);
  ev.auto = on;
  if (on) for (const r of ev.requests ?? []) if (r.status === 'open') r.status = 'yes';
}

export function answerEventRequest(g: Game, id: string, yes: boolean): void {
  const r = eventsState(g.clubs[g.managedClubId]).requests?.find((x) => x.id === id);
  if (r && r.status === 'open') r.status = yes ? 'yes' : 'no';
}

/** Name einer Anfrage (Paket mit Zahl der Termine). */
export const requestName = (r: StadiumEventRequest): string => kindDef(r.kind).name + ((r.count ?? 1) > 1 ? ` (${r.count} Termine)` : '');

const WINDOW_NAME: Record<EventWindow, string> = { summer: 'Sommerpause', winter: 'Winterpause' };
const fmtDay = (d: string) => `${d.slice(8, 10)}.${d.slice(5, 7)}.`;

/** Freie Tage eines Fensters (ohne eigene Pflichtspiele). */
function windowDays(g: Game, window: EventWindow, year: number): { days: string[]; hasBreak: boolean } {
  let from: string, to: string, hasBreak = true;
  if (window === 'summer') { from = `${year}-05-20`; to = `${year}-07-31`; }
  else {
    const w = winterWindow(g);
    const len = w.from <= w.to ? (Date.parse(w.to) - Date.parse(w.from)) / 864e5 : 0;
    if (len >= 10 && w.from >= `${year}-11-15`) { from = w.from; to = w.to; } else { from = `${year}-12-01`; to = `${year}-12-22`; hasBreak = false; }
  }
  const busy = competitiveDays(g);
  const days: string[] = [];
  for (let d = from; d <= to; d = CalendarEngine.addDays(d, 1)) if (!busy.has(d)) days.push(d);
  return { days, hasBreak };
}

function generate(g: Game, club: Club, ev: StadiumEventsState, today: string, window: EventWindow, year: number): void {
  const { days, hasBreak } = windowDays(g, window, year);
  const firstOk = CalendarEngine.addDays(today, 10);
  const drawn = drawRequests(club, year, clubCountry(g, club.id), window, days.filter((d) => d >= firstOk), hasBreak);
  if (!drawn.length) return;
  const list = (ev.requests ??= []);
  for (const d of drawn) {
    const until = [CalendarEngine.addDays(today, 21), CalendarEngine.addDays(d.date, -7)].sort()[0];
    list.push({
      id: seqId('sev-'), kind: d.kind, window, year, date: d.date, until, fee: eventMoney(d.feeBase, year),
      ...(d.count > 1 ? { count: d.count } : {}), status: ev.auto ? 'yes' : 'open',
    });
  }
  if (list.length > KEEP) list.splice(0, list.length - KEEP);
  const total = drawn.reduce((s, d) => s + eventMoney(d.feeBase, year), 0);
  const lines = list.filter((r) => r.window === window && r.year === year).map((r) => `${requestName(r)} (${fmtDay(r.date)}): ${formatMoney(r.fee, year)} Miete`);
  pushMessage(personOf(g).messages, makeMessage({
    date: today, category: 'board', from: 'Geschäftsstelle', subject: `Anfragen für die ${WINDOW_NAME[window]}`,
    shortText: drawn.length === 1 ? `Ein Veranstalter fragt nach dem Stadion, Miete ${formatMoney(total, year)}.` : `${drawn.length} Veranstalter fragen nach dem Stadion, zusammen ${formatMoney(total, year)}.`,
    bodyText: `Für die ${WINDOW_NAME[window]} liegen Anfragen für unser Stadion vor:\n\n${lines.join('\n')}\n\n`
      + (ev.auto ? 'Wie besprochen haben wir allen zugesagt.' : 'Zusagen oder absagen kannst du unter Verein › Stadion & Gelände › Veranstaltungen. Ohne Antwort innerhalb von drei Wochen sagen wir ab.')
      + ' Je moderner und größer das Stadion, desto mehr Veranstalter melden sich.',
    actionRequired: !ev.auto,
  }));
}

/** Täglich (billig, nur eigener Verein): Anfragen erzeugen, Fristen, Termine, Abrechnung. */
export function stadiumEventsDaily(g: Game, today: string): void {
  const club = g.clubs[g.managedClubId];
  if (!club) return;
  const ev = eventsState(club);
  const year = yearOf(today), md = today.slice(5);
  const busy = !!club.stadium.blockProject || !!club.stadiumProject;
  for (const [w, start] of [['summer', '05-01'], ['winter', '11-01']] as [EventWindow, string][]) {
    const key = `${year}-${w}`;
    if (md >= start && md <= start.slice(0, 3) + '20' && !(ev.gen ??= []).includes(key)) {
      ev.gen.push(key);
      if (ev.gen.length > 8) ev.gen.shift();
      if (!busy) generate(g, club, ev, today, w, year);
    }
  }
  const list = ev.requests;
  if (!list?.length) return;
  for (const r of list) {
    if (r.status === 'open' && today > r.until) r.status = 'lapsed';
    if (r.status !== 'yes' || r.date > today) continue;
    if (busy) { r.status = 'cancelled'; continue; }
    r.status = 'done';
    book(club.finances, today, r.fee, 'stadium_events', `Stadionmiete: ${requestName(r)}`, true);
    const def = kindDef(r.kind);
    if (def.mood) { const env = ensureEnvironment(g); env.fanMood = clamp(env.fanMood + def.mood, 0, 100); }
  }
  // Fenster abgeschlossen (keine offenen/zugesagten Termine mehr): Rasen und Abrechnung.
  for (const key of new Set(list.map((r) => `${r.year}-${r.window}`))) {
    const mine = list.filter((r) => `${r.year}-${r.window}` === key);
    if (mine.some((r) => r.status === 'open' || r.status === 'yes') || (ev.closed ??= []).includes(key)) continue;
    const done = mine.filter((r) => r.status === 'done');
    ev.closed.push(key);
    if (ev.closed.length > 8) ev.closed.shift();
    if (!done.length) continue;
    const y = mine[0].year;
    const pitch = done.some((r) => kindDef(r.kind).pitch);
    const cost = pitch ? eventMoney(RETURF_BASE, y) : 0;
    if (cost) book(club.finances, today, -cost, 'stadium_maintenance', 'Neuer Rollrasen nach den Veranstaltungen', true);
    const sum = done.reduce((s, r) => s + r.fee, 0);
    const moodHit = done.some((r) => kindDef(r.kind).mood);
    const lines = done.map((r) => `${requestName(r)} (${fmtDay(r.date)}): ${formatMoney(r.fee, y)}`);
    pushMessage(personOf(g).messages, makeMessage({
      date: today, category: 'board', from: 'Geschäftsstelle', subject: `Veranstaltungen der ${WINDOW_NAME[mine[0].window]} abgerechnet`,
      shortText: `Die Veranstaltungen im Stadion bringen ${formatMoney(sum - cost, y)}.`,
      bodyText: `Abgerechnet:\n\n${lines.join('\n')}\n\nMiete zusammen ${formatMoney(sum, y)}.${cost ? ` Davon gehen ${formatMoney(cost, y)} für neuen Rollrasen ab.` : ''} Unter dem Strich bleiben ${formatMoney(sum - cost, y)}.`
        + (moodHit ? ' Einige Fans murren über den Zustand des Rasens.' : ''),
    }));
  }
}

/** Erwartung für Sommer- und Winterpause des laufenden Jahres (Anzeige im Fenster „Veranstaltungen“). */
export function eventsOutlook(g: Game): { summer: KindOutlook[]; winter: KindOutlook[]; q: EventQuality; year: number } {
  const club = g.clubs[g.managedClubId];
  const year = yearOf(g.calendar.currentDate);
  const q = eventQuality(club, year);
  const cc = clubCountry(g, club.id);
  const hasBreak = windowDays(g, 'winter', year).hasBreak;
  return { summer: eventOutlook(club, year, cc, 'summer', true, q), winter: eventOutlook(club, year, cc, 'winter', hasBreak, q), q, year };
}
