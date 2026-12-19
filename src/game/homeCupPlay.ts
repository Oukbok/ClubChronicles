// =============================================================================
// Ein Spiel des Heimatpokals (game/cupReplay.ts `cupMatchdayV2`): zwei volle Vereine spielen über
// die Match-Engine; ist einer ein Sim-Verein (2. Liga, tiefere Ligen, Vereins-Pool – game/homeCup.ts),
// läuft das Spiel im Schnellmodell aus der Vereinsstärke (`simMatchGoals`, Verlängerung ein Drittel
// der Torerwartung, Elfmeterschießen nach Stärke). Gegen den eigenen Verein wird der Gegner vorher
// als Gastverein angelegt (game/worldSquad.ts), damit dein Spiel immer die volle Engine hat.
// =============================================================================
import { MatchEngine, type KoRule } from '../engine/match';
import { mulberry32, simMatchGoals } from '../engine/leagues';
import type { CupState, CupTie, Match, MatchResult } from '../types';
import { clubStrength } from './cupDraw';
import { hashSeed, type Game } from './state';
import { ownAmrId, withOwnReserveCup } from './reserveCup';
import { ensureGuestClub } from './worldSquad';

export interface CupGame {
  result: MatchResult;
  decision: 'regular' | 'aet' | 'penalties';
  penalties: { home: number; away: number } | null;
  match: Match;
}

const synth = (hg: number, ag: number): MatchResult => ({
  homeGoals: hg, awayGoals: ag, homePossession: 50, homeShots: 0, awayShots: 0, homeShotsOnTarget: 0, awayShotsOnTarget: 0,
  homeCorners: 0, awayCorners: 0, homeFouls: 0, awayFouls: 0, homeYellowCards: 0, awayYellowCards: 0,
  homeRedCards: 0, awayRedCards: 0, attendance: 0,
});

/** Eigene Begegnung gegen einen Sim-Verein: Gegner als Gastverein anlegen (nach der Ziehung). */
export function guestOwnCupOpponents(g: Game, cup: CupState | null | undefined): void {
  const mid = g.managedClubId;
  for (const r of cup?.rounds ?? []) for (const t of r.ties) {
    if (t.played || (t.homeClubId !== mid && t.awayClubId !== mid)) continue;
    for (const id of [t.homeClubId, t.awayClubId]) if (!g.clubs[id]) ensureGuestClub(g, id);
  }
}

/**
 * Ein Spiel austragen. `ko` = Regel für Verlängerung/Elfmeter (Rückspiel mit Gesamtstand `prev`);
 * `null` = Hinspiel bzw. Spiel ohne Entscheidung.
 */
export function playCupGame(g: Game, cup: CupState, tie: CupTie, home: string, away: string, date: string, id: string, ko: KoRule | null): CupGame {
  const mid = g.managedClubId;
  // Eigene Profis und eigene Amateure spielen mit echtem Spielbericht: Sim-Gegner als Gast anlegen.
  const amr = ownAmrId(g);
  if (home === mid || away === mid || home === amr || away === amr) for (const x of [home, away]) if (!g.clubs[x]) ensureGuestClub(g, x);
  const mk = (result: MatchResult, events: Match['events']): Match => ({
    id, matchday: tie.round + 1, date, homeClubId: home, awayClubId: away, status: 'finished',
    result, events, involvesPlayerClub: tie.involvesPlayerClub,
  });
  if (g.clubs[home] && g.clubs[away]) {
    // Deine Amateure spielen mit ihrem echten Kader (game/reserveCup.ts).
    const o = withOwnReserveCup(g, home, away, date, (logClubIds) => {
      const e = new MatchEngine(g.clubs[home], g.clubs[away], g.players, g.pointSystem, {
        seed: hashSeed(`${cup.seed}:${id}`), date, competition: 'Pokal', logClubIds,
        applyInjuries: g.injuriesEnabled, ...(ko ? { ko } : {}),
      });
      return ko ? e.simulateCup() : { ...e.simulate(), decision: 'regular' as const, penalties: null };
    });
    return { result: o.result, decision: o.decision, penalties: o.penalties, match: mk(o.result, o.events) };
  }
  // Schnellmodell (mindestens ein Sim-Verein).
  const r = mulberry32(hashSeed(`${cup.seed}:q:${id}`));
  const sh = clubStrength(g, home), sa = clubStrength(g, away);
  const x = simMatchGoals(sh, sa, r);
  let hg = x.home, ag = x.away;
  let decision: CupGame['decision'] = 'regular';
  let penalties: CupGame['penalties'] = null;
  const level = () => {
    if (!ko?.prev) return hg === ag;
    // Rückspiel: Gesamtstand aus Sicht des Gastgebers (prev = [Tore Gastgeber, Tore Gast] im Hinspiel).
    const th = hg + ko.prev[0], ta = ag + ko.prev[1];
    if (th !== ta) return false;
    return ko.awayGoals ? ag === ko.prev[0] : true;
  };
  if (ko && level() && ko.extraTime !== false) {
    const e = simMatchGoals(sh, sa, r);
    hg += Array.from({ length: e.home }).filter(() => r() < 1 / 3).length;
    ag += Array.from({ length: e.away }).filter(() => r() < 1 / 3).length;
    decision = 'aet';
  }
  if (ko && level() && ko.shootout !== false) {
    const pH = Math.max(0.3, Math.min(0.7, 0.5 + (sh - sa) / 120));
    const lose = 2 + Math.floor(r() * 3);
    penalties = r() < pH ? { home: lose + 1, away: lose } : { home: lose, away: lose + 1 };
    decision = 'penalties';
  }
  const result = synth(hg, ag);
  return { result, decision, penalties, match: mk(result, []) };
}
