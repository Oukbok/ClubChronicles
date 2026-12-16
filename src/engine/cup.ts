// =============================================================================
// Club Chronicles — Landespokal-Engine (K.-o.-Wettbewerb)
// =============================================================================
// Der Landespokal läuft parallel zur 1. Liga-Saison 1980/81 als reiner
// K.-o.-Wettbewerb mit 32 Teilnehmern (18 Bundesligisten + 14 Amateurvereine).
//
// Format:
//   • 5 Runden: 1. Hauptrunde → Achtelfinale → Viertelfinale → Halbfinale → Finale
//   • Single-Leg: ein Spiel entscheidet, bei Gleichstand Verlängerung, dann Elfmeter
//   • Neuauslosung nach jeder Runde (deterministisch/seedbasiert, reproduzierbar)
//   • Der zuerst gezogene Verein hat Heimrecht
//
// Determinismus: Alle Auslosungen und Spielsimulationen leiten ihren Seed aus
// dem festen Pokal-Seed ab → jeder Spielstart erzeugt denselben Wettbewerb.
// =============================================================================

import { cupFinalDay, cupRoundDays } from '../data/matchCalendarRules';
import { cupReplay } from '../data/euroFormats';
import { findCupSlot, findSlotTiered, wdOf } from './fixtureRules';
import { isIntlBreakDay } from '../data/intlCalendar';
import type { Club, Player, PointSystem, CupState, CupRound, CupTie, Match } from '../types';
import { MatchEngine } from './match';
import { cupWinterBreak } from './winterBreak';

// -----------------------------------------------------------------------------
// KONSTANTEN
// -----------------------------------------------------------------------------

/** Namen der fünf Pokalrunden (Index 0 = 1. Hauptrunde) – Feld mit 32 Vereinen. */
export const ROUND_NAMES = [
  '1. Hauptrunde',
  'Achtelfinale',
  'Viertelfinale',
  'Halbfinale',
  'Finale',
] as const;

/** Preisgeld pro Runde (1975-DM, pro gewonnener Begegnung); Pokalsieger ≈ 230.000 DM (32er-Feld). */
export const PRIZE_BY_ROUND = [7500, 15000, 30000, 60000, 120000];

/** Preisgeld je Runde für `total` Runden: vom Finale rückwärts halbiert (32er-Feld = PRIZE_BY_ROUND). */
export function prizesFor(total: number): number[] {
  return Array.from({ length: total }, (_, i) => {
    const fromFinal = total - 1 - i;
    return fromFinal < PRIZE_BY_ROUND.length ? PRIZE_BY_ROUND[PRIZE_BY_ROUND.length - 1 - fromFinal] : Math.max(2000, Math.round(7500 / 2 ** (fromFinal - 4)));
  });
}

/** Name einer Runde nach ihrem Abstand zum Finale (früh: „n. Hauptrunde“). */
export function cupRoundName(fromFinal: number, index: number): string {
  return ['Finale', 'Halbfinale', 'Viertelfinale', 'Achtelfinale'][fromFinal] ?? `${index + 1}. Hauptrunde`;
}

/**
 * Wunsch-Termine der Runden als Monat-Tag-Vorlage (Mittwoch-nah, Englische
 * Wochen der Ära). Das konkrete Jahr wird pro Saison aus dem Saisonstartjahr
 * abgeleitet (siehe `preferredDatesForYear`) – so passen die Pokaltermine
 * unabhängig vom Startjahr (1975, 1976, …) immer zur laufenden Saison.
 * `yearOffset` = 0 → Startjahr (Hinrunde), 1 → Folgejahr (Rückrunde).
 * Vor dem Finale vom Halbfinale rückwärts; ein 32er-Feld nutzt die letzten vier (wie bisher).
 */
const BEFORE_FINAL: { md: string; yearOffset: number }[] = [
  { md: '04-01', yearOffset: 1 }, // Halbfinale
  { md: '12-17', yearOffset: 0 }, // Viertelfinale (vor bzw. – in langen Pausen der 80er/90er – in der Winterpause)
  { md: '11-05', yearOffset: 0 }, // Achtelfinale
  { md: '09-24', yearOffset: 0 }, // 1. Hauptrunde (32er-Feld)
  { md: '08-27', yearOffset: 0 },
  { md: '08-06', yearOffset: 0 },
  { md: '07-30', yearOffset: 0 },
];
const FINAL_TEMPLATE = { md: '06-20', yearOffset: 1 }; // Finale (vor Saisonende 30.06.)
/** Zweite Runde eines Hin- und Rückspiel-Pokals: Halbfinale früher, damit beide Spiele Platz haben. */
const TWO_LEG_SHIFT: Record<string, string> = { '04-01': '03-11', '12-17': '12-03', '11-05': '10-22' };

/** Baut die konkreten Wunsch-Termine für ein Saisonstartjahr (z. B. 1975). */
function preferredDatesForYear(startYear: number, total = 5, two: boolean[] = []): string[] {
  const before = BEFORE_FINAL.slice(0, Math.max(0, total - 1)).reverse();
  while (before.length < total - 1) before.unshift({ md: '07-30', yearOffset: 0 });
  const tpl = [...before, FINAL_TEMPLATE];
  return tpl.map((t, i) => `${startYear + t.yearOffset}-${two[i] && i < total - 1 ? TWO_LEG_SHIFT[t.md] ?? t.md : t.md}`);
}

// -----------------------------------------------------------------------------
// DETERMINISTISCHER PRNG (inline, um keine geteilte Util einzuführen)
// -----------------------------------------------------------------------------

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashString(s: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Deterministische Fisher-Yates-Mischung anhand eines Seeds. */
export function seededShuffle<T>(arr: T[], seed: number): T[] {
  const rng = mulberry32(seed >>> 0);
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// -----------------------------------------------------------------------------
// TERMIN-PLANUNG (Rahmenterminkalender, engine/fixtureRules.ts)
// -----------------------------------------------------------------------------

function addDays(dateISO: string, days: number): string {
  const d = new Date(dateISO + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/**
 * Bestimmt die Termine der fünf Runden nach dem Rahmenterminkalender
 * (data/matchCalendarRules.ts): Runden dienstags/mittwochs (bis 1985 mittwochs) mit
 * mindestens drei Tagen Abstand zu allen Liga-Hauptspieltagen und Europapokal-Wochen
 * (`leagueDates`), notfalls zwei Tage; Endspiel samstags frühestens eine Woche nach dem
 * letzten Spieltag (bis 30.6.). Abstand zwischen zwei Runden mindestens zehn Tage.
 */
function scheduleRoundDates(
  earliest: string,
  leagueDates: Set<string>,
  preferred: string[],
  soft: Set<string> = new Set(),
  two: boolean[] = [],
): string[] {
  const out: string[] = [];
  const y0 = Number(preferred[0].slice(0, 4));
  // Der 30.6. wird vom Tagesablauf nicht mehr verarbeitet (Saisonende): letzter Spieltermin 29.6.
  const seasonEnd = `${y0 + 1}-06-29`;
  const lastLeague = [...leagueDates].filter((d) => d <= seasonEnd).sort().pop() ?? preferred[preferred.length - 1];
  // Winterpause: keine Pokalrunde zwischen dem letzten Spieltag davor und dem ersten danach.
  const br = cupWinterBreak(y0);
  // Länderspielfenster (data/intlCalendar.ts): keine Pokalrunde, solange Nationalspieler weg sind.
  const inBreak = (d: string) => d > br.last && d < br.first;
  const skip = (d: string) => inBreak(d) || isIntlBreakDay(d);
  let prev = earliest;
  for (let i = 0; i < preferred.length; i++) {
    const isFinal = i === preferred.length - 1;
    // Nach einer Runde mit Hin- und Rückspiel: Platz für das Rückspiel (eine Woche später).
    const minDate = addDays(prev, i === 0 ? 3 : two[i - 1] ? 17 : 10);
    let pref = isFinal ? addDays(lastLeague, 7 + ((6 - wdOf(addDays(lastLeague, 7)) + 7) % 7)) : preferred[i];
    if (pref < minDate) pref = minDate;
    // Wunschtermin in der Pause (z. B. Viertelfinale Mitte Dezember): erste Pokalwoche danach.
    if (inBreak(pref)) pref = addDays(br.first, 4);
    const days = isFinal ? [cupFinalDay(y0)] : cupRoundDays(y0);
    // Finale mit möglichem Wiederholungsspiel (bis 1976/77) zwei Tage früher fertig.
    const q = { preferred: pref, from: minDate, to: isFinal ? (two[i] ? addDays(seasonEnd, -7) : cupReplay(y0, true) ? addDays(seasonEnd, -2) : seasonEnd) : undefined, maxShift: 21, skip };
    const league = [...leagueDates], euro = [...soft];
    let d = findCupSlot(q, days, league, euro)
      ?? findSlotTiered({ ...q, maxShift: 30, preferEarlier: true, busy: league });
    if (!d) {
      // Letzter Rückfall (sehr volle Saison): alte Regel, Tag für Tag weiter.
      d = pref;
      while (leagueDates.has(d) || d <= prev || skip(d)) d = addDays(d, 1);
    }
    out.push(d);
    prev = d;
  }
  return out;
}

// -----------------------------------------------------------------------------
// AUSLOSUNG
// -----------------------------------------------------------------------------

/**
 * Lost eine Runde aus: mischt die Teilnehmer deterministisch und paart sie
 * fortlaufend (0 vs 1, 2 vs 3, ...). Der zuerst gezogene Verein hat Heimrecht.
 * Mutiert die betreffende Runde in `cup`.
 */
export function drawRound(
  cup: CupState,
  roundIndex: number,
  participantIds: string[],
  managedClubId: string,
): void {
  const round = cup.rounds[roundIndex];
  if (!round) return;
  const drawSeed = hashString(`${cup.seed}:draw:${roundIndex}`);
  const shuffled = seededShuffle(participantIds, drawSeed);

  const ties: CupTie[] = [];
  for (let i = 0; i + 1 < shuffled.length; i += 2) {
    const homeClubId = shuffled[i];
    const awayClubId = shuffled[i + 1];
    ties.push({
      id: `cup_r${roundIndex}_t${i / 2}`,
      round: roundIndex,
      homeClubId,
      awayClubId,
      date: round.date,
      played: false,
      involvesPlayerClub: homeClubId === managedClubId || awayClubId === managedClubId,
      match: null,
      homeGoals: null,
      awayGoals: null,
      decision: null,
      penalties: null,
      winnerClubId: null,
    });
  }
  round.ties = ties;
  round.drawn = true;
}

// -----------------------------------------------------------------------------
// POKAL ANLEGEN
// -----------------------------------------------------------------------------

/**
 * Legt den kompletten Landespokal an: Teilnehmerfeld, Rundentermine und die
 * bereits ausgeloste 1. Hauptrunde.
 *
 * @param blClubIds       IDs der 18 Bundesligisten
 * @param amateurClubIds  IDs der generierten Amateurvereine (für 32er-Feld)
 * @param leagueDates     Menge aller Liga-Spieltag-Daten (Kollisionsvermeidung)
 * @param seed            fester Seed für Reproduzierbarkeit
 * @param earliest        frühestes zulässiges Datum (Saisonstart bzw. akt. Datum)
 * @param managedClubId   Verein des Nutzers (für involvesPlayerClub-Markierung)
 * @param deferDraw       true = 1. Hauptrunde NICHT sofort losen (Ziehung am
 *                        Auslosungstag, game/cupDraw.ts)
 * @param euroWeeks       Europapokal-Termine der Saison (Pokal meidet sie, game/euroSetup.ts `euroFrameDates`)
 */
export interface CupOptions {
  /** Gesetzte Vereine (Teil von `blClubIds`), die erst in Runde `seedRound` (ab Finale gezählt) einsteigen. */
  seeded?: string[];
  seedRound?: number;
  /** Runde `ri` von `total` mit Hin- und Rückspiel (data/nationalCups `isTwoLegged`). */
  twoLegs?: (ri: number, total: number) => boolean;
}

/** Zahl der Runden: ohne Gesetzte log2 des Feldes, sonst Vorrunden bis zum Einstieg + Runden danach. */
export function cupRoundCount(field: number, seeded = 0, seedRound?: number): number {
  if (!seeded || seedRound == null) return Math.max(1, Math.ceil(Math.log2(Math.max(2, field))));
  const unseeded = field - seeded;
  const m = 2 ** (seedRound + 1) - seeded; // ungesetzte Sieger, die beim Einstieg der Gesetzten übrig sind
  const k = Math.max(0, Math.round(Math.log2(Math.max(1, unseeded / Math.max(1, m)))));
  return k + seedRound + 1;
}

export function createCup(
  blClubIds: string[],
  amateurClubIds: string[],
  leagueDates: Set<string>,
  seed: number,
  earliest: string,
  managedClubId: string,
  deferDraw = false,
  euroWeeks?: Set<string>,
  opts: CupOptions = {},
): CupState {
  const participantIds = [...blClubIds, ...amateurClubIds];
  const seeded = (opts.seeded ?? []).filter((id) => participantIds.includes(id));
  const total = cupRoundCount(participantIds.length, seeded.length, seeded.length ? opts.seedRound : undefined);
  const entryIndex = seeded.length ? total - 1 - (opts.seedRound ?? 0) : -1;
  const two = Array.from({ length: total }, (_, i) => !!opts.twoLegs?.(i, total));

  // Saison-Startjahr aus `earliest` ableiten: Jul–Dez → laufendes Jahr,
  // Jan–Jun → Vorjahr (die Saison begann im Herbst davor). Daraus werden die
  // ära-gerechten Rundentermine gebaut, damit der Pokal unabhängig vom
  // Startjahr (1975, 1976, …) immer zur aktuellen Saison passt.
  const earliestYear = Number(earliest.slice(0, 4));
  const seasonStartYear =
    Number(earliest.slice(5, 7)) >= 7 ? earliestYear : earliestYear - 1;

  const dates = scheduleRoundDates(
    earliest,
    leagueDates,
    preferredDatesForYear(seasonStartYear, total, two),
    euroWeeks,
    two,
  );

  // Teilnehmer je Runde: ungesetzte Sieger, beim Einstieg zusätzlich die Gesetzten.
  let inRound = participantIds.length - seeded.length;
  const rounds: CupRound[] = dates.map((date, index) => {
    if (index === entryIndex) inRound += seeded.length;
    const need = inRound;
    inRound = Math.ceil(inRound / 2);
    const r: CupRound = { index, name: cupRoundName(total - 1 - index, index), date, drawn: false, ties: [], need };
    if (index === entryIndex && index > 0) r.entrants = [...seeded];
    if (two[index]) r.legs = 2;
    return r;
  });

  const season = `${seasonStartYear}/${String((seasonStartYear + 1) % 100).padStart(2, '0')}`;

  const cup: CupState = {
    season,
    seed,
    participantIds,
    amateurClubIds,
    rounds,
    currentRoundIndex: 0,
    prizeByRound: prizesFor(total),
    winnerClubId: null,
  };

  if (!deferDraw) drawRound(cup, 0, firstRoundIds(cup), managedClubId);
  return cup;
}

/** Teilnehmer der ersten Runde: alle ohne die später einsteigenden Gesetzten. */
export function firstRoundIds(cup: CupState): string[] {
  const late = new Set(cup.rounds.slice(1).flatMap((r) => r.entrants ?? []));
  return cup.participantIds.filter((id) => !late.has(id));
}

/** Teilnehmer der Folgerunde: Sieger der Runde + dort einsteigende Gesetzte. */
export function nextRoundIds(cup: CupState, ri: number): string[] {
  return [...roundWinners(cup.rounds[ri]), ...(cup.rounds[ri + 1]?.entrants ?? [])];
}

// -----------------------------------------------------------------------------
// SPIEL-SIMULATION EINER BEGEGNUNG
// -----------------------------------------------------------------------------

/**
 * Simuliert eine einzelne Pokalbegegnung (inkl. evtl. Verlängerung/Elfmeter),
 * schreibt Ergebnis, Entscheidung, Match-Objekt und Sieger in die Begegnung.
 * Die Spieler-Statistiken werden von der Match-Engine automatisch fortgeschrieben.
 */
export function simulateCupTie(
  tie: CupTie,
  clubs: Record<string, Club>,
  players: Record<string, Player>,
  pointSystem: PointSystem,
  cupSeed: number,
  ctx: { logClubIds?: string[]; applyInjuries?: boolean; competition?: 'Pokal' | 'Europapokal' } = {},
): void {
  const home = clubs[tie.homeClubId];
  const away = clubs[tie.awayClubId];
  if (!home || !away) return;

  const engine = new MatchEngine(home, away, players, pointSystem, {
    seed: hashString(`${cupSeed}:${tie.id}`),
    date: tie.date, competition: ctx.competition ?? 'Pokal', logClubIds: ctx.logClubIds, applyInjuries: ctx.applyInjuries,
  });
  const { result, events, decision, penalties, homeWins } = engine.simulateCup();

  const match: Match = {
    id: tie.id,
    matchday: tie.round + 1,
    date: tie.date,
    homeClubId: tie.homeClubId,
    awayClubId: tie.awayClubId,
    status: 'finished',
    result,
    events,
    involvesPlayerClub: tie.involvesPlayerClub,
  };

  tie.match = match;
  tie.homeGoals = result.homeGoals;
  tie.awayGoals = result.awayGoals;
  tie.decision = decision;
  tie.penalties = penalties;
  tie.winnerClubId = homeWins ? tie.homeClubId : tie.awayClubId;
  tie.played = true;
}

// -----------------------------------------------------------------------------
// HILFSFUNKTIONEN FÜR DIE UI / STEUERUNG
// -----------------------------------------------------------------------------

/** Kurzbezeichnung der Entscheidung für die Anzeige (n. V. / i. E.). */
export function decisionBadge(tie: CupTie): string {
  if (tie.decision === 'penalties') return 'i. E.';
  if (tie.decision === 'aet') return 'n. V.';
  return '';
}

/** Liefert die Sieger-IDs einer bereits gespielten Runde (für die Neuauslosung). */
export function roundWinners(round: CupRound): string[] {
  return round.ties.map((t) => t.winnerClubId).filter((id): id is string => !!id);
}

/** Findet eine Begegnung anhand ihrer ID über alle Runden. */
export function findTie(cup: CupState, tieId: string): CupTie | null {
  for (const round of cup.rounds) {
    const t = round.ties.find((x) => x.id === tieId);
    if (t) return t;
  }
  return null;
}

/** Findet die aktuelle/nächste Begegnung des Nutzervereins (ungespielt). */
export function nextPlayerTie(cup: CupState, managedClubId: string): CupTie | null {
  for (const round of cup.rounds) {
    for (const t of round.ties) {
      if (!t.played && (t.homeClubId === managedClubId || t.awayClubId === managedClubId)) {
        return t;
      }
    }
  }
  return null;
}
