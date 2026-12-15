// =============================================================================
// TRAININGSWOCHE IM SPIELABLAUF — Vorlage + echte Spiele, täglicher Einstieg
// (game/day.ts), Wirkung des Trainerteams, Verletzungen aus der Belastung.
// =============================================================================
import { noteHallDrill } from './indoorRecords';
import { Game } from './state';
import { Club, DaySlots, Player } from '../types';
import { yearOf } from '../engine/economy';
import { applyDailyTraining, dayLoad } from '../engine/weeklyTraining';
import { folgetagDay } from '../engine/attrTraining';
import { recordInjury } from '../engine/history';
import { rollInjury, trainingRisk } from '../engine/injuries';
import { makeMessage, pushMessage } from '../engine/messages';
import {
  DayInfo, OwnFixture, addDaysISO, dailyInjuryRisk, effectiveDay, locksFor, mondayOf, sanitizePlan, weekEffect, WeekEffect, weekdayIdx,
} from '../engine/trainingPlan';
import { blockFactorFn, trainingInjuryReduction } from './trainerTeam';
import { staffEffectsOf } from './staffGame';
import { clubMgmt } from './clubMgmt';
import { groupAdjFn } from './trainingGroups';

/** Eigene Pflichtspiele (Liga, Pokal, Europapokal) im Zeitraum [from, to]. */
export function ownFixtures(g: Game, from: string, to: string): Map<string, OwnFixture> {
  const out = new Map<string, OwnFixture>();
  const me = g.managedClubId;
  const add = (date: string, home: string, away: string, comp: string) => {
    if (date < from || date > to || (home !== me && away !== me)) return;
    out.set(date, { date, home: home === me, oppId: home === me ? away : home, comp });
  };
  for (const m of g.fixtures) if (m.involvesPlayerClub) add(m.date, m.homeClubId, m.awayClubId, 'Liga');
  for (const r of g.cup?.rounds ?? []) for (const t of r.ties ?? []) add(t.date, t.homeClubId, t.awayClubId, 'Pokal');
  for (const cup of Object.values(g.euroCups ?? {})) {
    for (const r of cup?.rounds ?? []) for (const t of r.ties ?? []) add(t.date, t.homeClubId, t.awayClubId, 'Europapokal');
  }
  return out;
}

/** Tagesinfos der Woche ab Montag. */
export function weekInfos(g: Game, monday: string): DayInfo[] {
  const fx = ownFixtures(g, addDaysISO(monday, -1), addDaysISO(monday, 8));
  return Array.from({ length: 7 }, (_, i) => locksFor(addDaysISO(monday, i), fx));
}

export function effectiveWeek(g: Game, monday: string): { infos: DayInfo[]; days: DaySlots[] } {
  const infos = weekInfos(g, monday);
  return { infos, days: infos.map((inf, i) => effectiveDay(clubMgmt(g).trainingPlan.days[i], inf)) };
}

/** Wochenwirkung der laufenden Woche (inkl. Trainerteam). */
export function currentWeekEffect(g: Game, monday = mondayOf(g.calendar.currentDate)): WeekEffect {
  const { infos, days } = effectiveWeek(g, monday);
  return weekEffect(days, infos, blockFactorFn(g));
}

/** Entwicklungsfaktor aus dem Trainingsumfang der laufenden Woche (für devContextFor). */
export function planDevFactor(g: Game): number {
  try { return currentWeekEffect(g).devFactor; } catch { return 1; }
}

/** Alte Spielstände: Plan bereinigen (unbekannte/zu neue Bausteine ersetzen). */
export function migrateTrainingPlan(g: Game): void {
  clubMgmt(g).trainingPlan = sanitizePlan(clubMgmt(g).trainingPlan, yearOf(g.calendar.currentDate));
}

/**
 * Trainingstag des eigenen Vereins (statt des reinen Wochenplans): Sperren durch
 * Spiele, Lernfaktor des Trainerteams, Verletzungsrisiko aus der Belastung.
 */
export function ownTrainingDay(g: Game, club: Club, today: string): void {
  const fx = ownFixtures(g, addDaysISO(today, -1), addDaysISO(today, 1));
  // Bausteine außerhalb ihrer Epoche (z. B. Hallentraining nach 2004) ersetzen.
  clubMgmt(g).trainingPlan = sanitizePlan(clubMgmt(g).trainingPlan, yearOf(today));
  const day = effectiveDay(clubMgmt(g).trainingPlan.days[weekdayIdx(today)], locksFor(today, fx));
  // Folgetag (Konzept Entwicklung 12/2026): wer gestern unter 30 Minuten spielte,
  // trainiert Spielform + Kondition; alle anderen regenerieren (Tagessperre).
  const yesterday = addDaysISO(today, -1);
  const afterMatch = fx.has(yesterday);
  const dayFor = afterMatch
    ? (p: Player) => {
        const m = p.history?.matches?.find((e) => e.date === yesterday);
        return (m?.minutes ?? 0) < 30 ? folgetagDay() : null;
      }
    : undefined;
  // Trainingsgruppen: Leitung, Härte, Schwerpunkt je Mannschaftsteil (game/trainingGroups.ts).
  const adj = groupAdjFn(g, club.playerIds.map((id) => g.players[id]).filter((p): p is Player => !!p));
  applyDailyTraining(club, g.players, day, false, blockFactorFn(g), dayFor, adj);
  noteHallDrill(g, today, [day.slot1, day.slot2, day.extra].filter((id) => id === 'halle').length);
  if (!g.injuriesEnabled) return;
  const load = dayLoad(day);
  if (load <= 0) return;
  const red = trainingInjuryReduction(g) + staffEffectsOf(g).injuryReduction * 0.5;
  for (const id of club.playerIds) {
    const p = g.players[id];
    if (!p || p.injury) continue;
    // Diagnose aus dem Verletzungskatalog; gemeldet wird gesammelt (game/injuryDaily.ts).
    if (Math.random() >= trainingRisk(p, dailyInjuryRisk(load, p.attributes.fitness, red) * (adj(p)?.risk ?? 1))) continue;
    const inj = rollInjury('training', today, p);
    p.injury = inj;
    p.availability = 'injured';
    recordInjury(p, inj);
  }
}
