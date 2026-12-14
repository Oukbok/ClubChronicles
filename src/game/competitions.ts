import { euroCompLabel } from '../data/euroFormats';
import { EURO_FOREIGN_COUNT, EuroClub, EuroCompId } from '../data/europe';
import { CalendarEngine } from '../engine/calendar';
import { createEuroCup } from '../engine/euro';
import { cupWinnersCupActive } from '../data/history';
import { makeMessage } from '../engine/messages';
import { Club, CupState, GameCalendar, InboxMessage, Match } from '../types';
import { hashSeed } from './state';
import { scheduleDraws } from './cupDraw';
import { enableCupReplays } from './cupReplay';
import { buildEuroCupsV2, EURO_COMPS } from './euroSetup';
import { matchdayBaseDates } from '../engine/fixtureRules';

/** Fügt für jede Pokalrunde ein Kalender-Event ein (chronologisch einsortiert). */
export function addCupCalendarEvents(calendar: GameCalendar, cup: CupState, avoid?: Set<string>, euroWeeks?: Set<string>): void {
  let cnt = 0;
  for (const round of cup.rounds) {
    calendar.events.push({
      id: `cupev_${round.index}`,
      date: round.date,
      type: 'cup_matchday',
      title: `Landespokal: ${round.name}`,
      description: `${round.name} im Landespokal ${cup.season}.`,
      cupRoundIndex: round.index,
      processed: false,
      requiresAction: false,
    });
    cnt++;
  }
  calendar.events.sort((a, b) => a.date.localeCompare(b.date));
  void cnt;
  // Neuer Pokal: Wiederholungsspiele nach historischer Regel (game/cupReplay.ts).
  enableCupReplays(cup, calendar, avoid, euroWeeks);
}

/**
 * Menge der Liga-Hauptspieltage (je Spieltag das häufigste Datum, verlegte Spiele mit
 * Ursprungstermin) – Grundlage für kollisionsfreie Pokal-/Europapokaltermine. Spiele, die
 * nach der Epoche freitags/sonntags/montags liegen, rückt game/fixtureWatch.ts bei Bedarf
 * an den Hauptspieltag (`harmonizeSeason`).
 */
export function leagueDateSet(fixtures: Match[], others: { tier: number; fixtures: Match[] }[] = []): Set<string> {
  const s = new Set(matchdayBaseDates(fixtures).values());
  // Weitere West-Ligen (Europapokal-Starter können in einer anderen Liga spielen
  // als dein Verein); DDR-Ligen (tier ≥ 100) spielen keinen West-Europapokal.
  for (const d of others) if (d.tier < 100) for (const x of matchdayBaseDates(d.fixtures).values()) s.add(x);
  return s;
}

// -----------------------------------------------------------------------------
// EUROPAPOKAL — Hilfsfunktionen für Kalender, Aufbau & Nachrichten
// -----------------------------------------------------------------------------

/** Menge aller Landespokal-Termine (zur Kollisionsvermeidung der Euro-Termine). */
export function cupDateSet(cup: CupState | null | undefined): Set<string> {
  const s = new Set<string>();
  if (cup) for (const r of cup.rounds) for (const d of r.dates ?? [r.date]) s.add(d);
  return s;
}

/** Fügt für jede Runde eines Europapokals ein Kalender-Event ein. */
export function addEuroCalendarEvents(calendar: GameCalendar, comp: EuroCompId, cup: CupState): void {
  for (const round of cup.rounds) {
    calendar.events.push({
      id: `euroev_${comp}_${round.index}`,
      date: round.date,
      type: 'euro_matchday',
      title: `${euroCompLabel(comp)}: ${round.name}`,
      description: `${round.name} im ${euroCompLabel(comp)} ${cup.season}.`,
      cupRoundIndex: round.index,
      euroComp: comp,
      processed: false,
      requiresAction: false,
    });
  }
  calendar.events.sort((a, b) => a.date.localeCompare(b.date));
}

/**
 * Erstellt die drei Europapokal-Wettbewerbe für eine Saison, ergänzt die
 * Kalendereinträge und liefert sie als `euroCups`-Objekt zurück. Deutsche
 * Starter kommen aus `quals`; auslaendische fix aus europe.ts (getrennt je comp).
 */
export function buildEuroCupsForSeason(
  quals: Record<EuroCompId, string[]>,
  euroClubs: Record<string, EuroClub>,
  leagueDates: Set<string>,
  cupDates: Set<string>,
  seedBase: string,
  earliest: string,
  managedClubId: string,
  calendar: GameCalendar,
  foreign?: Record<EuroCompId, string[]> | null,
  deferDraw = false,
): { ec: CupState | null; cwc: CupState | null; uefa: CupState | null } {
  // Neuer Modus (neues Spiel, Saisonwechsel): Format je Saison (game/euroSetup.ts).
  if (deferDraw) {
    const startYear = Number(earliest.slice(0, 4)) - (Number(earliest.slice(5, 7)) >= 7 ? 0 : 1);
    const avoid = new Set<string>([...leagueDates, ...cupDates]);
    const cups = buildEuroCupsV2(quals, euroClubs, avoid, (comp) => hashSeed(`${seedBase}:euro:${comp}`), startYear, earliest, calendar, foreign ?? null, cupDates);
    for (const comp of EURO_COMPS) if (cups[comp]) scheduleDraws(cups[comp]!, comp, calendar);
    return cups;
  }
  // Ausländische Starter: aus der Europa-Simulation (engine/world.ts) oder – in der
  // ersten Saison/alten Spielständen – der historische Satz aus data/europe.ts.
  const foreignByComp: Record<EuroCompId, string[]> = foreign
    ? { ec: [...foreign.ec], cwc: [...foreign.cwc], uefa: [...foreign.uefa] }
    : { ec: [], cwc: [], uefa: [] };
  if (!foreign) {
    for (const c of Object.values(euroClubs)) if (c.id.startsWith('eu_')) foreignByComp[c.comp].push(c.id);
    // Weltdaten ersetzen die bekannten Starter einzelner Länder (engine/worldData.ts): Lücken
    // mit den stärksten übrigen Auslandsvereinen füllen, damit die Felder voll bleiben.
    const used = new Set(Object.values(foreignByComp).flat());
    const rest = Object.values(euroClubs).filter((c) => !used.has(c.id) && !c.id.startsWith('eu_')).sort((a, b) => b.strength - a.strength || a.id.localeCompare(b.id));
    for (const comp of ['ec', 'cwc', 'uefa'] as EuroCompId[]) {
      while (foreignByComp[comp].length < EURO_FOREIGN_COUNT[comp] && rest.length) foreignByComp[comp].push(rest.shift()!.id);
    }
  }

  const comps: EuroCompId[] = ['ec', 'cwc', 'uefa'];
  const out: { ec: CupState | null; cwc: CupState | null; uefa: CupState | null } = {
    ec: null, cwc: null, uefa: null,
  };
  // Ab 1999/2000 gibt es den Pokal der Pokalsieger nicht mehr: Der Pokalsieger
  // spielt im Europa-Pokal (historisch: Zusammenlegung mit dem UEFA-Pokal).
  const startYear = Number(earliest.slice(0, 4)) - (Number(earliest.slice(5, 7)) >= 7 ? 0 : 1);
  if (!cupWinnersCupActive(startYear)) {
    quals = { ...quals, uefa: [...(quals.cwc ?? []), ...(quals.uefa ?? [])], cwc: [] };
  }
  const FIELD: Record<EuroCompId, number> = { ec: 16, cwc: 16, uefa: 32 };
  for (const comp of comps) {
    const germanIds = (quals[comp] ?? []).filter(Boolean);
    if (germanIds.length === 0) continue;
    const cup = createEuroCup(
      comp,
      germanIds,
      foreignByComp[comp].slice(0, Math.max(0, FIELD[comp] - germanIds.length)),
      leagueDates,
      cupDates,
      hashSeed(`${seedBase}:euro:${comp}`),
      earliest,
      managedClubId,
      deferDraw,
    );
    addEuroCalendarEvents(calendar, comp, cup);
    if (deferDraw) scheduleDraws(cup, comp, calendar);
    out[comp] = cup;
  }
  return out;
}

/** Baut die Auslosungs-Info-Nachricht des Europapokals (nur wenn Spieler dabei). */
export function euroDrawMessage(
  comp: EuroCompId, cup: CupState, clubs: Record<string, Club>,
  euroClubs: Record<string, EuroClub>, managedClubId: string,
  roundIndex: number, date: string,
): InboxMessage | null {
  const round = cup.rounds[roundIndex];
  if (!round) return null;
  const myTie = round.ties.find((t) => t.involvesPlayerClub);
  if (!myTie) return null; // Nachrichten nur, wenn der Spielerverein beteiligt ist.
  const name = (id: string) => clubs[id]?.name ?? euroClubs[id]?.name ?? id;
  const heim = myTie.homeClubId === managedClubId;
  const gegner = heim ? name(myTie.awayClubId) : name(myTie.homeClubId);
  const compName = euroCompLabel(comp);
  return makeMessage({
    date,
    category: 'cup',
    from: 'Europapokal-Kommission',
    subject: `Auslosung ${round.name} — ${compName} ${cup.season}`,
    shortText: `Dein Los: ${gegner}`,
    bodyText: `Ausgelost: ${round.name} im ${compName} ${cup.season}.\n\n`
      + `Deine Begegnung: ${heim ? 'Heimspiel gegen' : 'Auswärts bei'} ${gegner} (${CalendarEngine.formatDateDe(round.date)}).\n\nViel Erfolg in Europa!`,
    actionRequired: false,
  });
}

/** Dezente Chronik-Notiz zum Europapokalsieger (auch wenn nicht der Spieler). */
export function euroWinnerChronicle(
  comp: EuroCompId, cup: CupState, clubs: Record<string, Club>,
  euroClubs: Record<string, EuroClub>, date: string,
): InboxMessage {
  const winner = cup.winnerClubId;
  const wname = winner ? (clubs[winner]?.name ?? euroClubs[winner]?.name ?? winner) : '';
  const compName = euroCompLabel(comp);
  return makeMessage({
    date, category: 'media', from: 'Europapokal-Chronik',
    subject: `${compName} ${cup.season}: ${wname}`,
    shortText: `${wname} gewinnt den ${compName}.`,
    bodyText: `Das Finale des ${compGen(compName)} ${cup.season} ist entschieden. ${wname} sichert sich den Titel.`,
    actionRequired: false,
  });
}

/** Genitiv eines Wettbewerbsnamens: „des Pokals der Landesmeister“, „des Europa-Pokals“. */
const compGen = (n: string) => n.replace(/^((?:Europa-)?Pokal)\b/, '$1s');

/** Baut die erste Pokal-Auslosungs-Nachricht (1. Hauptrunde). */
export function cupDrawMessage(cup: CupState, clubs: Record<string, Club>, managedClubId: string, date: string): InboxMessage {
  const round = cup.rounds[cup.currentRoundIndex];
  const myTie = round.ties.find((t) => t.involvesPlayerClub);
  const name = (id: string) => clubs[id]?.name ?? id;
  let body = `Ausgelost: ${round.name} im Landespokal ${cup.season}. ${round.ties.length * 2} Mannschaften kämpfen um den Pokal.\n\n`;
  if (myTie) {
    const heim = myTie.homeClubId === managedClubId;
    const gegner = heim ? name(myTie.awayClubId) : name(myTie.homeClubId);
    body += `Deine Begegnung: ${heim ? 'Heimspiel gegen' : 'Auswärts bei'} ${gegner} (${CalendarEngine.formatDateDe(round.date)}).\n\nViel Erfolg im Pokal!`;
  } else {
    body += 'Dein Verein ist in dieser Saison nicht für den Pokal gesetzt.';
  }
  return makeMessage({
    date,
    category: 'cup',
    from: 'Landespokal-Kommission',
    subject: `Auslosung ${round.name} — Landespokal ${cup.season}`,
    shortText: myTie
      ? `Dein Los: ${myTie.homeClubId === managedClubId ? name(myTie.awayClubId) : name(myTie.homeClubId)}`
      : 'Die 1. Hauptrunde ist ausgelost.',
    bodyText: body,
    actionRequired: false,
  });
}

/** Baut die Auslosungs-Nachricht einer Folgerunde (Achtelfinale … Finale). */
export function cupNextDrawMessage(cup: CupState, clubs: Record<string, Club>, managedClubId: string, roundIndex: number, date: string): InboxMessage {
  const round = cup.rounds[roundIndex];
  const myTie = round.ties.find((t) => t.involvesPlayerClub);
  const name = (id: string) => clubs[id]?.name ?? id;
  let body = `Ausgelost: ${round.name} im Landespokal ${cup.season}. Noch ${round.ties.length * 2} Mannschaften sind im Wettbewerb.\n\n`;
  if (myTie) {
    const heim = myTie.homeClubId === managedClubId;
    const gegner = heim ? name(myTie.awayClubId) : name(myTie.homeClubId);
    body += `Deine Begegnung: ${heim ? 'Heimspiel gegen' : 'Auswärts bei'} ${gegner} (${CalendarEngine.formatDateDe(round.date)}).\n\nWeiter geht's im Pokal!`;
  } else {
    body += 'Dein Verein ist im Pokal bereits ausgeschieden.';
  }
  return makeMessage({
    date,
    category: 'cup',
    from: 'Landespokal-Kommission',
    subject: `Auslosung ${round.name} — Landespokal ${cup.season}`,
    shortText: myTie
      ? `Dein Los: ${myTie.homeClubId === managedClubId ? name(myTie.awayClubId) : name(myTie.homeClubId)}`
      : `${round.name} ausgelost.`,
    bodyText: body,
    actionRequired: false,
  });
}

