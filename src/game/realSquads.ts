// =============================================================================
// ECHTE KADER DER TOP-100-VEREINE (Wunsch Pascal 8.12.2026)
// -----------------------------------------------------------------------------
// Für die Vereine aus data/legends/squads/realClubs.ts stehen die echten Kader jeder
// Saison seit 1975 im Datensatz (Kaderspieler mit Laufbahn). Beim Spielstart setzt
// game/legendsGame.ts sie über ihre Laufbahn ein; danach räumt `pruneRealSquads` die
// erzeugten Profis dieser Vereine weg, sobald genug echte Spieler im Kader stehen.
// Je Mannschaftsteil bleibt eine Mindestzahl, falls die Daten dort zu dünn sind
// (dann bleiben die besten erzeugten Spieler dieses Teils). Jugend bleibt unberührt.
// Zufällige Starspieler (ohne Laufbahn) kommen beim Spielstart nicht in diese Vereine.
// =============================================================================
import type { Player } from '../types';
import type { PosGroup } from '../engine/aiManager';
import { GROUP_OF } from '../engine/aiManager';
import type { Game } from './state';
import { REAL_SQUAD_CLUBS, REAL_SQUAD_ERA_IDS, REAL_SQUAD_FROM, REAL_SQUAD_MIN, REAL_SQUAD_TO } from '../data/legends/squads/realClubs';
import { EUROPE_SQUAD_CLUBS, EUROPE_SQUAD_FROM } from '../data/legends/squads/europeClubs';
import { WP_FIELD as W } from './worldPool';
import { autoFillLineup } from '../engine/lineupAI';

/** Mindestzahl je Mannschaftsteil, die notfalls mit erzeugten Spielern gehalten wird. */
const MIN_GROUP: Record<PosGroup, number> = { TW: 2, IV: 3, RV: 1, LV: 1, ZM: 4, RF: 1, LF: 1, ST: 2 };

const TOP_IDS = [...REAL_SQUAD_CLUBS, ...Object.keys(REAL_SQUAD_ERA_IDS)];
const REAL = new Set(TOP_IDS);
/** Ab 2022 zusätzlich alle Vereine der ersten Ligen Europas mit echtem Kader (Wunsch Pascal 12.12.2026). */
const EU = new Set(EUROPE_SQUAD_CLUBS);
const idsFor = (year: number): string[] => (year >= EUROPE_SQUAD_FROM ? [...new Set([...TOP_IDS, ...EUROPE_SQUAD_CLUBS])] : TOP_IDS);
const bare = (id: string) => id.replace(/^w_(?!ct_)/, '');

/** Ist das ein Verein mit echtem Kader in dieser Saison? (Spiel-ID, auch `w_…`.) */
export function isRealSquadClub(id: string, year: number): boolean {
  if (year < REAL_SQUAD_FROM || year > REAL_SQUAD_TO) return false;
  if (REAL.has(id) || REAL.has(bare(id))) return true;
  return year >= EUROPE_SQUAD_FROM && (EU.has(id) || EU.has(bare(id)));
}

/** Welche erzeugten Spieler bleiben (Lücken je Mannschaftsteil), die übrigen gehen. */
function keepFor<T>(real: string[], gen: T[], posOf: (x: T) => string, ovOf: (x: T) => number): Set<T> {
  const cnt: Partial<Record<PosGroup, number>> = {};
  for (const pos of real) { const gr = GROUP_OF[pos as keyof typeof GROUP_OF]; if (gr) cnt[gr] = (cnt[gr] ?? 0) + 1; }
  const keep = new Set<T>();
  for (const x of [...gen].sort((a, b) => ovOf(b) - ovOf(a))) {
    const gr = GROUP_OF[posOf(x) as keyof typeof GROUP_OF];
    if (gr && (cnt[gr] ?? 0) < MIN_GROUP[gr]) { keep.add(x); cnt[gr] = (cnt[gr] ?? 0) + 1; }
  }
  return keep;
}

/**
 * Spielstart: erzeugte Profis der Vereine mit echtem Kader entfernen. `real` = Spieler-IDs der
 * echten Spieler (Starspieler/Kaderspieler mit Laufbahn). Rückgabe: Zahl der entfernten Spieler.
 */
export function pruneRealSquads(g: Game, year: number, real: Set<string>): number {
  if (year < REAL_SQUAD_FROM || year > REAL_SQUAD_TO) return 0;
  let n = 0;
  const pool = g.worldPool;
  for (const id of idsFor(year)) {
    const club = g.clubs[id] ?? g.clubs[`w_${id}`];
    if (club) {
      const pros = club.playerIds.map((pid) => g.players[pid]).filter((p): p is Player => !!p && !p.isYouth);
      const mine = pros.filter((p) => real.has(p.id));
      if (mine.length < REAL_SQUAD_MIN) continue;
      const gen = pros.filter((p) => !real.has(p.id));
      const keep = keepFor(mine.map((p) => p.naturalPosition), gen, (p) => p.naturalPosition, (p) => p.overall);
      const drop = new Set(gen.filter((p) => !keep.has(p)).map((p) => p.id));
      if (!drop.size) continue;
      club.playerIds = club.playerIds.filter((pid) => !drop.has(pid));
      for (const pid of drop) delete g.players[pid];
      // Aufstellung neu besetzen, sonst zeigt die Taktik gelöschte Spieler (Elf vor dem Kaderabgleich gebaut).
      if (club.tactics) club.tactics = autoFillLineup(club, g.players, club.tactics);
      n += drop.size;
      continue;
    }
    if (!pool) continue;
    const cid = pool.p.some((w) => w[W.club] === id) ? id : `w_${id}`;
    const pros = pool.p.filter((w) => w[W.club] === cid && !w[W.youth]);
    const mine = pros.filter((w) => real.has(w[W.id]));
    if (mine.length < REAL_SQUAD_MIN) continue;
    const gen = pros.filter((w) => !real.has(w[W.id]));
    const keep = keepFor(mine.map((w) => w[W.pos]), gen, (w) => w[W.pos], (w) => w[W.ov]);
    const drop = new Set(gen.filter((w) => !keep.has(w)).map((w) => w[W.id]));
    if (!drop.size) continue;
    pool.p = pool.p.filter((w) => !drop.has(w[W.id]));
    n += drop.size;
  }
  return n;
}
