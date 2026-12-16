// =============================================================================
// Club Chronicles — Liga-Engine
// Spielplan-Generierung (34 Spieltage) & Tabellenberechnung.
// =============================================================================

import {
  Club, Match, MatchResult, PointSystem, LeagueTable, LeagueTableRow,
} from '../types';
import type { LeagueKind } from '../data/winterBreaks';
import { seasonSchedule } from './winterBreak';
import { spreadWeekend } from './fixtureRules';

// -----------------------------------------------------------------------------
// Spielplan: Round-Robin (Kreis-Algorithmus / "Berger-Tabellen")
// 18 Vereine -> 17 Spieltage Hinrunde, 17 Rückrunde = 34 Spieltage.
// -----------------------------------------------------------------------------
const BYE = '__spielfrei__';

/**
 * Spielplan einer Liga. Aus `seasonStart` zählt nur das Jahr (Saison-Startjahr);
 * die Termine kommen aus der historischen Winterpause (engine/winterBreak.ts,
 * data/winterBreaks.ts): Samstage, bei Bedarf englische Wochen.
 */
export function generateFixtures(
  clubs: Club[],
  seasonStart = '1975-08-15',
  opts: { tier?: number; kind?: LeagueKind; spread?: boolean } = {},
): Match[] {
  const ids = clubs.map((c) => c.id);
  // Ungerade Vereinszahl: ein Verein ist pro Spieltag spielfrei.
  if (ids.length % 2 !== 0) ids.push(BYE);
  const n = ids.length;

  const rounds = n - 1;         // 17
  const half = n / 2;           // 9
  const arr = [...ids];
  const firstLeg: { home: string; away: string }[][] = [];

  for (let r = 0; r < rounds; r++) {
    const dayMatches: { home: string; away: string }[] = [];
    for (let i = 0; i < half; i++) {
      const a = arr[i];
      const b = arr[n - 1 - i];
      // Heimrecht nach Berger: der feste Verein wechselt je Runde, die übrigen Paarungen nach
      // Tischposition. Damit wechseln sich Heim- und Auswärtsspiele ab (höchstens zwei in Folge);
      // die alte Regel (r + i) % 2 erzeugte ganze Hinrunden nur auswärts bzw. nur zu Hause.
      if (i === 0 ? r % 2 === 0 : i % 2 === 1) dayMatches.push({ home: a, away: b });
      else dayMatches.push({ home: b, away: a });
    }
    firstLeg.push(dayMatches);
    // Rotation (erster Eintrag fix)
    const fixed = arr[0];
    const rest = arr.slice(1);
    rest.unshift(rest.pop() as string);
    arr.splice(0, arr.length, fixed, ...rest);
  }

  // Termine (UTC, passend zu den Kalenderschritten in calendar.ts).
  const y0 = parseInt(seasonStart.slice(0, 4), 10);
  const dates = seasonSchedule(y0, rounds * 2, opts.tier ?? 1, opts.kind ?? 'west').dates;
  const matches: Match[] = [];

  // Hinrunde, dann Rückrunde mit getauschtem Heimrecht.
  firstLeg.forEach((day, idx) => {
    day.forEach((m, j) => {
      if (m.home === BYE || m.away === BYE) return;
      matches.push(makeMatch(idx + 1, dates[idx], m.home, m.away, j));
    });
  });
  firstLeg.forEach((day, idx) => {
    const md = rounds + idx + 1;
    day.forEach((m, j) => {
      if (m.home === BYE || m.away === BYE) return;
      matches.push(makeMatch(md, dates[md - 1], m.away, m.home, j));
    });
  });

  // Spieltag nach der Epoche auf Fr/Sa/So/Mo verteilen (nur die Liga deines Vereins –
  // simulierte Ligen spielen ihren Spieltag geschlossen am Hauptspieltag).
  if (opts.spread) spreadWeekend(matches, y0, opts.tier ?? 1, opts.kind === 'ddr');
  return matches;
}

function makeMatch(matchday: number, date: string, home: string, away: string, idx: number): Match {
  return {
    id: `m_${matchday}_${idx}`,
    matchday, date, homeClubId: home, awayClubId: away,
    status: 'scheduled', result: null, events: [], involvesPlayerClub: false,
  };
}

// -----------------------------------------------------------------------------
// Tabellenberechnung
// -----------------------------------------------------------------------------
export function calculateTable(
  clubs: Club[],
  matches: Match[],
  pointSystem: PointSystem,
  season = '1975/76',
  previous?: LeagueTable,
): LeagueTable {
  const winPoints = pointSystem === '3-point' ? 3 : 2;
  const rowMap: Record<string, LeagueTableRow> = {};

  for (const club of clubs) {
    rowMap[club.id] = {
      clubId: club.id, position: 0, previousPosition: prevPos(previous, club.id),
      played: 0, won: 0, drawn: 0, lost: 0,
      goalsFor: 0, goalsAgainst: 0, goalDifference: 0, points: 0, form: [],
    };
  }

  let lastDate = '';
  for (const match of matches) {
    if (match.status !== 'finished' || !match.result) continue;
    if (match.date > lastDate) lastDate = match.date;
    const r = match.result;
    const home = rowMap[match.homeClubId];
    const away = rowMap[match.awayClubId];
    if (!home || !away) continue;

    home.played++; away.played++;
    home.goalsFor += r.homeGoals; home.goalsAgainst += r.awayGoals;
    away.goalsFor += r.awayGoals; away.goalsAgainst += r.homeGoals;

    if (r.homeGoals > r.awayGoals) {
      home.won++; away.lost++; home.points += winPoints;
      home.form.push('W'); away.form.push('L');
    } else if (r.homeGoals < r.awayGoals) {
      away.won++; home.lost++; away.points += winPoints;
      away.form.push('W'); home.form.push('L');
    } else {
      home.drawn++; away.drawn++; home.points += 1; away.points += 1;
      home.form.push('D'); away.form.push('D');
    }
  }

  const rows = Object.values(rowMap);
  // Punktabzug (Lizenzauflage bei Überschuldung, game/clubBusiness.ts).
  for (const club of clubs) {
    const pd = club.pointDeduction;
    if (pd && pd.season === season && pd.points > 0 && rowMap[club.id]) {
      rowMap[club.id].points -= pd.points;
      rowMap[club.id].deduction = pd.points;
    }
  }
  for (const row of rows) {
    row.goalDifference = row.goalsFor - row.goalsAgainst;
    row.form = row.form.slice(-5);
  }

  rows.sort((a, b) =>
    b.points - a.points ||
    b.goalDifference - a.goalDifference ||
    b.goalsFor - a.goalsFor ||
    a.clubId.localeCompare(b.clubId),
  );
  rows.forEach((row, i) => { row.position = i + 1; });

  return {
    season, pointSystem, rows, lastUpdated: lastDate, // Datum des letzten gewerteten Spiels (nicht die Uhrzeit: Spielstand reproduzierbar)
  };
}

function prevPos(previous: LeagueTable | undefined, clubId: string): number {
  if (!previous) return 0;
  const row = previous.rows.find((r) => r.clubId === clubId);
  return row ? row.position : 0;
}
