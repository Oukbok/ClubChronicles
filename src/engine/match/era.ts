// =============================================================================
// Epochen-Regeln der Spiel-Engine: was sich im Fußball über die Jahrzehnte
// ändert (Torflut, Heimvorteil, Karten, Wechsel, Statistiken im Fernsehen).
// Startwerte zum Ausbalancieren – gemessen mit `npm run sim`.
// =============================================================================

import { ruleChangesAt } from '../../data/timeline';

export interface EraRules {
  year: number;
  /** Multiplikator auf die Chancenqualität (steuert den Torschnitt). */
  goalFactor: number;
  /** Bedrohungs-Multiplikator für die Heimmannschaft. */
  homeAdvantage: number;
  /** Gelbe Karten pro Foul (Wahrscheinlichkeit). */
  yellowPerFoul: number;
  /** Faktor auf die Fouls im Spielaufbau (Zählweise/Spielweise der Epoche). */
  foulRate: number;
  /** Rote Karten (direkt) pro Foul. */
  redPerFoul: number;
  /** Erlaubte Auswechslungen. */
  maxSubs: number;
  /** Plätze auf der Ersatzbank. */
  benchSize: number;
  /** Videobeweis aktiv (Tor-Überprüfungen als Spannungsmoment). */
  var: boolean;
  /** Rückpassregel (Torwart darf Rückpässe nicht aufnehmen). */
  backPassRule: boolean;
  /** Gelb-Rote Karte (ab 1991/92); vorher bleibt es bei der zweiten Gelben ohne Platzverweis. */
  yellowRed: boolean;
  /** Gelbsperre nach jeder fünften Gelben in der Liga (Bundesliga ab 1979/80). */
  yellowBan: boolean;
  /** Anteil der Gelben Karten als Zeitstrafe, 10 Minuten draußen (Chronik, fiktiv „Blaue Karte“); 0 = keine. */
  sinBin: number;
  /** Zusätzliche Nachspielzeit in Minuten je Spiel (Chronik: genaue Erfassung ab 2023/24). */
  stoppageExtra: number;
  /** Wechsel bei Kopfverletzung zählt nicht zum Kontingent (Chronik, fiktiv ab 2028/29). */
  concussionSub: boolean;
  /** Welche Statistiken es in dieser Zeit gab. */
  stats: StatAvailability;
}

export interface StatAvailability {
  shotsOnTarget: boolean;
  possession: boolean;
  duels: boolean;
  passes: boolean;
  distance: boolean;
  bigChances: boolean;
  xg: boolean;
}

/** Saison-Startjahr aus einem ISO-Datum: Regeln wechseln zum 1. Juli, nicht zum Jahreswechsel. */
export function seasonYearOf(date: string): number {
  const y = Number(date.slice(0, 4));
  return Number(date.slice(5, 7)) >= 7 ? y : y - 1;
}

/** Regeln der Saison, die im Jahr `year` beginnt (z. B. 2017 = 2017/18: Videobeweis). */
/** Höchstens so viele Spieler kommen in einem Spiel von der Bank – auch mit Kopfverletzungs-Wechseln
 *  (Wunsch Pascal 8.12.2026: „mehr als 5 Auswechselspieler zu keinem Zeitpunkt“). */
export const MAX_SUB_ENTRIES = 5;

export function eraRules(year: number): EraRules {
  // Epochen wie die Soll-Werte (data/matchStats.ts, echte Bundesliga-Daten je Jahrzehnt)
  // 1975–84: 1,12 statt 1,13, seit die Harmonie eingespielte Mannschaften leicht stärkt (engine/harmony.ts; Tore/Spiel wieder ≈ 3,5).
  // 12/2026 nach der ganzen Saison-Simulation (GOALS=1 node scripts/sim.mjs 51, tests/simGoals.ts) statt des Startkaders:
  // 1975–84 1,12 → 1,09 (Mittel aus vier Seeds 3,59 statt echt 3,41 Tore), 1985–94 0,95 → 0,97 (2,77 → 2,89, echt 2,93),
  // 1995–2004 0,92 → 0,94 (2,70 → 2,86, echt 2,87). Ein einzelner Lauf schwankt je Jahrzehnt um ±0,1–0,2 Tore.
  const goalFactor =
    year < 1985 ? 1.09 : year < 1995 ? 0.97 : year < 2005 ? 0.94 : year < 2015 ? 0.9 : year < 2024 ? 0.95 : 1.0;
  // Heimvorteil 12/2026 gegen alle echten Bundesligaspiele angehoben (vorher 2,05/1,76/1,50/1,28/1,26/1,18 – Heimsiege
  // in ganzen Saisons 2–5 Punkte zu niedrig): Heim-/Auswärtstore 1,74/1,57/1,45/1,29/1,30 je Epoche, tests/leaguebench.ts,
  // Bericht docs/research/match-stats-2026-12.md.
  const homeAdvantage =
    year < 1985 ? 2.55 : year < 1995 ? 2.05 : year < 2005 ? 1.62 : year < 2015 ? 1.55 : year < 2020 ? 1.5 : 1.32;
  // Regeländerungen aus der Chronik (data/timeline.ts `effect.rules`): echte ab 2023, fiktive nur mit
  // der Option „Zukünftige Regeländerungen“. Ohne Einträge bleibt alles wie in den Epochenwerten.
  const rc = ruleChangesAt(year);
  return {
    year,
    goalFactor: goalFactor * (rc.goalFactor ?? 1),
    homeAdvantage,
    // Fouls je Spiel nach den Daten (35–41 bis etwa 2010, 21 heute, `foulRate`) – Karten je Foul entsprechend
    yellowPerFoul: year < 1985 ? 0.04 : year < 1995 ? 0.058 : year < 2005 ? 0.085 : year < 2015 ? 0.1 : year < 2020 ? 0.13 : 0.168,
    foulRate: year < 1985 ? 1.95 : year < 1995 ? 1.95 : year < 2005 ? 2.05 : year < 2015 ? 1.85 : year < 2020 ? 1.25 : 1.0,
    redPerFoul: year < 1995 ? 0.0016 : year < 2005 ? 0.001 : year < 2015 ? 0.00085 : year < 2020 ? 0.00082 : 0.0012,
    // Nie mehr als fünf Wechsel (Wunsch Pascal 8.12.2026), auch nicht über Chronik/Datensatz.
    maxSubs: Math.min(MAX_SUB_ENTRIES, rc.maxSubs ?? (year < 1995 ? 2 : year < 2020 ? 3 : 5)),
    benchSize: year < 1995 ? 5 : year < 2008 ? 7 : year < 2020 ? 7 : 9,
    var: year >= 2017,
    backPassRule: year >= 1992,
    yellowRed: year >= 1991,
    yellowBan: year >= 1979,
    sinBin: rc.sinBin ?? 0,
    stoppageExtra: rc.stoppageExtra ?? 0,
    concussionSub: !!rc.concussionSub,
    stats: {
      shotsOnTarget: year >= 1985,
      possession: year >= 1992,
      duels: year >= 1998,
      passes: year >= 2003,
      distance: year >= 2003,
      bigChances: year >= 2013,
      xg: year >= 2020, // 1. Liga live ab 2019/20, breit ab 2020/21
    },
  };
}
