// =============================================================================
// FANS IM 3D-STADION – DATEN AUS DEM SPIEL. Liest für die Spieltagsansicht
// (Verein › Stadion › Spieltag) und später die 3D-Torszene: nächstes Heimspiel
// (Gegner, Farben, Rivalität), Fanszene des eigenen Vereins, Land und Jahr, und
// macht daraus die Beschreibung der Kurve (engine/fanDisplay.ts).
// Nur lesen – nichts wird im Spielstand abgelegt.
// =============================================================================
import { yearOf } from '../engine/economy';
import { FanDisplay, fanDisplay } from '../engine/fanDisplay';
import type { FanGroupKind } from '../engine/fanScene';
import { clubMgmt } from './clubMgmt';
import { feudHeat } from './rivalryGame';
import { Game, homeCountryOf } from './state';

export interface MatchdayFans {
  display: FanDisplay;
  /** Gegner des nächsten Heimspiels (fehlt: kein Heimspiel mehr in der Saison). */
  opponentId?: string; opponentName?: string;
  away?: string; awayAlt?: string;
  /** Rivalität mit dem Gegner (0–100); fester Derbygegner zählt mindestens 55. */
  heat: number;
}

/** Nächstes Heimspiel des eigenen Vereins ab heute (auch heute). */
export function nextHomeMatch(g: Game) {
  const me = g.managedClubId, today = g.calendar.currentDate;
  return g.fixtures.filter((m) => m.homeClubId === me && m.status !== 'finished' && m.date >= today).sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0))[0];
}

export function matchdayFans(g: Game, rate: number): MatchdayFans {
  const club = g.clubs[g.managedClubId];
  const env = clubMgmt(g).environment;
  const m = nextHomeMatch(g);
  const oppId = m?.awayClubId;
  const opp = oppId ? g.clubs[oppId] ?? g.simClubs?.[oppId] : undefined;
  const derby = !!(oppId && env?.rivals.includes(oppId));
  const heat = oppId ? Math.max(derby ? 55 : 0, feudHeat(g, oppId)) : 0;
  const scene: Partial<Record<FanGroupKind, number>> | undefined = env?.scene?.groups.length ? Object.fromEntries(env.scene.groups.map((x) => [x.kind, x.share])) : undefined;
  const colors = (opp as { colors?: { primary: string; secondary: string } } | undefined)?.colors;
  const display = fanDisplay({
    year: yearOf(g.calendar.currentDate), cc: homeCountryOf(g), scene, rivalHeat: heat, rate,
    seed: m?.id ?? club.id,
  });
  return { display, opponentId: oppId, opponentName: opp?.name, away: colors?.primary, awayAlt: colors?.secondary, heat };
}
