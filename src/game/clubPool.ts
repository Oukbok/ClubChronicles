// =============================================================================
// VEREINS-POOL: Vereine unterhalb der simulierten Ligen (Amateurligen)
// -----------------------------------------------------------------------------
// Frühere Bundesligisten/Zweitligisten (Oberhausen, Neunkirchen, Berlin Neukölln …)
// und Amateur-Spitzenvereine leben als schlanke Sim-Vereine im Pool (simClubs mit
// tier 9 = West bzw. tier 109 = DDR, data/history/historicClubs.ts). Beim
// Saisonwechsel tauschen die Schlechtesten der untersten simulierten West-Liga mit
// den stärksten Pool-Vereinen ihrer Region (2 Staffeln: je 4, eingleisig: 3, ab
// 3 Staffeln: je 2); in der DDR steigen die zwei Letzten der Oberliga ab, die zwei
// Besten der DDR-Liga auf, und die zwei Letzten der DDR-Liga tauschen mit dem DDR-
// Pool. Ligareformen füllen neue Plätze zuerst aus dem Pool, erst dann mit
// fiktiven Platzhaltern; aus der Pyramide fallende Vereine gehen in den Pool.
// Steigt ein Pool-Verein in die Spielerliga auf, erhält er wie jeder Aufsteiger
// einen vollen Kader (data/generate.ts → buildProClub).
// Spielstand: keine neuen Felder außer der Pool-Vereine in `simClubs` – alte Stände
// bekommen sie per migrateLeaguePool (App.tsx) nachgerüstet.
// =============================================================================
import { poolTownId, poolTownList, townKey, townTaken } from '../data/poolTowns';
import { DDR_LIGA_SEEDS, DDR_OBERLIGA_SEEDS } from '../data/ddr';
import { DDR_POOL_TIER, POOL_TIER, ddrPoolSeeds, westPoolSeeds } from '../data/history/historicClubs';
import { homeCountryOf } from './state';
import { HISTORIC_SEASONS, historicDivisions, historicFinal, HIST_RELEGATED } from '../data/history/seasons';
import type { CurrentDivision, TransitionResult } from '../data/reformTransition';
import { fitsGroup } from '../data/regionGeo';
import { seasonStartYear } from '../data/timeline';
import { DivisionMeta, LeagueGroup, SimClub, divisionTitle, hashStr, mulberry32 } from '../engine/leagues';
import { addHistoricSeason, addHistoricTitle } from './clubRecords';
import { ensureArchive, leagueArchive } from './leagueArchive';
import type { Game } from './state';
import { isReserveId, poolPickAllowed } from './reserveIds';
import { amateurPoolBonus } from './amateurLeagues';
import { AMATEUR_SPREAD, lotteryScore } from '../engine/amateurLottery';

export const isPoolClub = (s: SimClub | undefined) => !!s && (s.tier === POOL_TIER || s.tier === DDR_POOL_TIER);

function reunified(g: Game): boolean {
  return g.appliedReforms.includes('reform-1991-reunification') || seasonStartYear(g.season) >= 1991;
}

function poolOf(g: Game, ddr: boolean, withReserves = true): SimClub[] {
  const tier = ddr ? DDR_POOL_TIER : POOL_TIER;
  return Object.values(g.simClubs).filter((s) => s.tier === tier && (withReserves || !isReserveId(s.id)));
}

/** Pool-Kandidaten nach Stärke + Zufall (+ `bonus`), bevorzugt aus der Region der Staffel `group` (unter den Staffeln
 *  `groups` derselben Ebene, data/regionGeo.ts); `allow` filtert (zweite Mannschaften, game/reserveIds.ts). */
function pickFromPool(pool: SimClub[], n: number, group: LeagueGroup, rnd: () => number, taken: Set<string>, allow?: (id: string) => boolean, bonus?: (id: string) => number, groups?: LeagueGroup[], lottery?: boolean): string[] {
  // Anderes Heimatland: Aufstieg aus dem Amateur-Pool per Los gewichtet nach Stärke (engine/amateurLottery.ts,
  // Wunsch Pascal 14.12.2026); Deutschland wie bisher Stärke + Zufall + Vorrang der Amateurmeister.
  const score = new Map(pool.map((s) => [s.id, lottery ? AMATEUR_SPREAD * lotteryScore(s.strength, rnd) + (bonus?.(s.id) ?? 0) : s.strength + rnd() * 6 + (bonus?.(s.id) ?? 0)]));
  const free = pool.filter((s) => !taken.has(s.id) && (!allow || allow(s.id)));
  const sorted = (xs: SimClub[]) => xs.sort((a, b) => score.get(b.id)! - score.get(a.id)!);
  const regional = !!groups && groups.length > 1; // mehrere Staffeln: nur Vereine der Region (Rest legt pickRegional an)
  const near = (s: SimClub) => regional ? fitsGroup(s.city, s.group, group, groups!) : s.group === group;
  const ordered = group ? [...sorted(free.filter(near)), ...(regional ? [] : sorted(free.filter((s) => !near(s))))] : sorted(free);
  const out = ordered.slice(0, n).map((s) => s.id);
  out.forEach((id) => taken.add(id));
  return out;
}

/**
 * Wie pickFromPool, aber für Staffeln nach Region: fehlen Pool-Vereine der Region, rückt ein
 * Amateurverein aus einer freien Pool-Stadt der Region nach (data/poolTowns.ts); erst danach
 * ein Pool-Verein aus einer anderen Region.
 */
function pickRegional(
  g: Game, pool: SimClub[], n: number, group: LeagueGroup, groups: LeagueGroup[], rnd: () => number,
  taken: Set<string>, allow: (id: string) => boolean, strength: number, bonus?: (id: string) => number,
): string[] {
  const lottery = homeCountryOf(g) !== 'ger';
  const out = pickFromPool(pool, n, group, rnd, taken, allow, bonus, groups, lottery);
  if (out.length >= n || groups.length <= 1) return out; // eine Staffel: pickFromPool nimmt schon alle
  // Anderes Heimatland: keine deutschen Amateurstädte – gleich ein Pool-Verein aus einer anderen Region.
  if (lottery) return out.concat(pickFromPool(pool, n - out.length, group, rnd, taken, allow, bonus, undefined, true));
  const cities = new Set([...Object.values(g.clubs).map((c) => c.city), ...Object.values(g.simClubs).map((c) => c.city)]);
  const nameKeys = new Set([...Object.values(g.clubs), ...Object.values(g.simClubs)].map((c) => townKey(c.name)));
  for (const { town, group: tg } of poolTownList()) {
    if (out.length >= n) break;
    const id = poolTownId(town);
    if (townTaken(town, cities, nameKeys) || g.simClubs[id] || g.clubs[id] || !fitsGroup(town, tg, group, groups) || !allow(id)) continue;
    const [primary, secondary] = POOL_COLORS[Math.floor(rnd() * POOL_COLORS.length)];
    g.simClubs[id] = { id, name: town, shortName: town.slice(0, 3).toUpperCase(), city: town, strength: Math.round(Math.max(40, strength + (rnd() - 0.5) * 6)), colors: { primary, secondary }, tier: POOL_TIER, group: tg };
    pool.push(g.simClubs[id]); taken.add(id); out.push(id);
  }
  return out.length >= n ? out : out.concat(pickFromPool(pool, n - out.length, group, rnd, taken, allow, bonus));
}

/** Grobe Stärke eines Nachrückers: Schnitt der Staffel minus 6. */
function newcomerStrength(g: Game, ids: string[]): number {
  const known = ids.map((id) => g.simClubs[id]?.strength).filter((x): x is number => x != null);
  return (known.length ? known.reduce((a, b) => a + b, 0) / known.length : 50) - 6;
}

// -----------------------------------------------------------------------------
// Ligareformen: Platzhalter durch Pool-Vereine ersetzen, Absteiger in den Pool
// -----------------------------------------------------------------------------
export function absorbPlaceholders(g: Game, res: TransitionResult, season: string): void {
  if (!res.placeholders.length) return;
  const rnd = mulberry32(hashStr(`pool-ph:${season}`));
  const pool = poolOf(g, false);
  const taken = new Set<string>();
  const keep: SimClub[] = [];
  const bonus = amateurPoolBonus(g); // Meister der Amateurligen zuerst (game/amateurLeagues.ts)
  for (const ph of res.placeholders) {
    const div = res.divisions.find((d) => d.ids.includes(ph.id));
    const single = !!div && res.divisions.filter((d) => d.meta.tier === div.meta.tier).length === 1;
    const groups = div ? res.divisions.filter((d) => d.meta.tier === div.meta.tier).map((d) => d.meta.group) : [];
    const [id] = pickRegional(g, pool, 1, ph.group, groups, rnd, taken, (x) => !!div && poolPickAllowed(g, x, div.meta.tier, div.ids, single), div ? newcomerStrength(g, div.ids) : 50, bonus);
    if (!id || !div) { keep.push(ph); continue; }
    div.ids[div.ids.indexOf(ph.id)] = id;
    // Sofort einordnen, damit Pool-Tausch und zweite Mannschaften ihn nicht ein zweites Mal ziehen.
    g.simClubs[id].tier = div.meta.tier; g.simClubs[id].group = div.meta.group;
  }
  res.placeholders = keep;
}

// -----------------------------------------------------------------------------
// Regulärer Tausch: unterste West-Liga ↔ Pool
// -----------------------------------------------------------------------------
/**
 * Tauscht die Schlechtesten der untersten West-Liga gegen Pool-Vereine. Gibt die
 * IDs zurück, die in den Pool wechseln (Ebene wird nach dem Kader-Abgleich gesetzt,
 * settlePool). Nicht in Reform-Saisons (die Reform regelt die Besetzung selbst).
 */
/** Tauschpaare je Staffel der untersten West-Ebene: 2 Staffeln je 4, eingleisig 3, ab 3 Staffeln je 2 (bzw. `swaps`). */
export const poolSwapCount = (groups: number, swaps?: number) => swaps ?? (groups >= 3 ? 2 : groups === 2 ? 4 : 3);

/** Absteiger einer Staffel der untersten Ebene in den Unterbau: die Letzten der Abschlusstabelle, die noch in der Staffel stehen. */
export function poolDownIds(ids: string[], orderedIds: string[], k: number, protectedId?: string): string[] {
  return [...orderedIds].reverse().filter((id) => ids.includes(id) && id !== protectedId).slice(0, k);
}

export function poolExchange(
  g: Game, membership: Record<string, { ids: string[]; meta: DivisionMeta }>, current: CurrentDivision[], season: string, protectedId: string,
  /** Tauschpaare je Staffel (anderes Heimatland: historische Zahl, game/homeStructure.ts); fehlt = 2/4/3 nach Staffelzahl. */
  swaps?: number,
): string[] {
  const west = Object.values(membership).filter((m) => m.meta.tier < 100);
  if (!west.length) return [];
  const lowest = Math.max(...west.map((m) => m.meta.tier));
  const divs = west.filter((m) => m.meta.tier === lowest);
  const k = poolSwapCount(divs.length, swaps);
  if (k <= 0) return [];
  const rnd = mulberry32(hashStr(`pool:${season}`));
  const pool = poolOf(g, false);
  const taken = new Set<string>();
  const out: string[] = [];
  const bonus = amateurPoolBonus(g); // Meister der Amateurligen zuerst (game/amateurLeagues.ts)
  for (const m of divs) {
    const cur = current.find((c) => c.id === m.meta.id);
    if (!cur) continue;
    const down = poolDownIds(m.ids, cur.orderedIds, k, protectedId);
    const up = pickRegional(g, pool, down.length, m.meta.group, divs.map((d) => d.meta.group), rnd, taken, (x) => poolPickAllowed(g, x, m.meta.tier, m.ids, divs.length === 1), newcomerStrength(g, m.ids), bonus);
    const n = Math.min(down.length, up.length);
    for (let i = 0; i < n; i++) {
      m.ids[m.ids.indexOf(down[i])] = up[i];
      out.push(down[i]);
    }
  }
  return out;
}

/** In den Pool gewechselte Vereine einordnen (nach dem Kader-Abgleich in startNextSeason). */
export function settlePool(g: Game, ids: string[]): void {
  const ddrOpen = !reunified(g);
  for (const id of ids) {
    const s = g.simClubs[id];
    if (!s) continue;
    s.tier = s.ddr && ddrOpen ? DDR_POOL_TIER : POOL_TIER;
    if (s.tier === POOL_TIER && s.ddr) s.group = 'nordost';
    s.strength = Math.max(40, s.strength - 2);
  }
}

// -----------------------------------------------------------------------------
// Nachschub für den Pool (Wunsch Pascal): Reformen (3. Liga, Regionalligen) holen
// viele Pool-Vereine in die Pyramide – ohne Nachschub war der Pool irgendwann leer und
// niemand konnte mehr nachrücken. Fehlen Vereine, rücken Amateurvereine aus Städten
// nach, die noch keinen Verein im Spiel haben (Name = Stadt, nur Spielnamen).
// -----------------------------------------------------------------------------
const POOL_MIN = 24;
// Städte für den Nachschub: data/poolTowns.ts (im Editor unter „Amateur-Pool“ änderbar).
export const POOL_COLORS: [string, string][] = [['#1F4E9E', '#FFFFFF'], ['#B71C1C', '#FFFFFF'], ['#1B5E20', '#FFFFFF'], ['#F2C200', '#1A1A1A'], ['#4A148C', '#FFFFFF'], ['#0D47A1', '#F2C200'], ['#263238', '#FFFFFF'], ['#C62828', '#1A1A1A']];

export function refillPool(g: Game, season: string): void {
  if (homeCountryOf(g) !== 'ger') return;
  const pool = poolOf(g, false, false); // zweite Mannschaften zählen nicht als Amateurvereine
  if (pool.length >= POOL_MIN) return;
  const cities = new Set([...Object.values(g.clubs).map((c) => c.city), ...Object.values(g.simClubs).map((c) => c.city)]);
  const nameKeys = new Set([...Object.values(g.clubs), ...Object.values(g.simClubs)].map((c) => townKey(c.name)));
  const west = g.leagues.otherDivisions.filter((d) => d.tier < 100);
  const lowest = west.length ? Math.max(...west.map((d) => d.tier)) : 2;
  const lowIds = west.filter((d) => d.tier === lowest).flatMap((d) => d.clubIds);
  const base = (lowIds.length ? lowIds.reduce((a, id) => a + (g.simClubs[id]?.strength ?? 55), 0) / lowIds.length : 55) - 6;
  const rnd = mulberry32(hashStr(`pool-refill:${season}`));
  let need = POOL_MIN - pool.length;
  for (const { town, group } of poolTownList()) {
    if (need <= 0) break;
    const id = poolTownId(town);
    if (townTaken(town, cities, nameKeys) || g.simClubs[id] || g.clubs[id]) continue;
    const [primary, secondary] = POOL_COLORS[Math.floor(rnd() * POOL_COLORS.length)];
    g.simClubs[id] = { id, name: town, shortName: town.slice(0, 3).toUpperCase(), city: town, strength: Math.round(Math.max(40, base + (rnd() - 0.5) * 8)), colors: { primary, secondary }, tier: POOL_TIER, group };
    need--;
  }
}

/** Pool-Vereine entwickeln sich langsam auf ein Amateur-Niveau unterhalb der untersten Liga. */
export function poolDrift(g: Game, season: string): void {
  const avg = (ids: string[]) => ids.length ? ids.reduce((s, id) => s + (g.simClubs[id]?.strength ?? 55), 0) / ids.length : 55;
  const west = g.leagues.otherDivisions.filter((d) => d.tier < 100);
  const lowest = west.length ? Math.max(...west.map((d) => d.tier)) : 2;
  const baseW = avg(west.filter((d) => d.tier === lowest).flatMap((d) => d.clubIds)) - 6;
  const ddrLiga = g.leagues.otherDivisions.find((d) => d.tier === 102);
  const baseD = ddrLiga ? avg(ddrLiga.clubIds) - 4 : baseW;
  for (const s of Object.values(g.simClubs)) {
    if (!isPoolClub(s) || isReserveId(s.id)) continue; // zweite Mannschaften: Stärke aus dem Stammverein (game/reservePyramid.ts)
    const rnd = mulberry32(hashStr(`drift:${season}:${s.id}`));
    const base = s.tier === DDR_POOL_TIER ? baseD : baseW;
    s.strength = Math.round(Math.max(38, Math.min(72, s.strength + (base - s.strength) * 0.25 + (rnd() - 0.5) * 5)));
  }
}

// -----------------------------------------------------------------------------
// DDR: Auf-/Abstieg Oberliga ↔ DDR-Liga ↔ DDR-Pool (bis 1990/91)
// -----------------------------------------------------------------------------
/** DDR-Liga: die zwei Letzten (ohne die Aufsteiger) tauschen mit den Bezirksligen. */
export function ddrDownIds(ligaOrder: string[], protectedId?: string): string[] {
  const up = ligaOrder.filter((id) => !isReserveId(id)).slice(0, 2);
  return ligaOrder.filter((id) => !up.includes(id) && id !== protectedId).slice(-2);
}

export function ddrExchange(g: Game, orders: { id: string; tier: number; orderedIds: string[] }[], season: string, protectedId?: string): Record<string, string[]> {
  const ober = orders.find((d) => d.tier === 101);
  const liga = orders.find((d) => d.tier === 102);
  const out: Record<string, string[]> = {};
  if (!ober || !liga) return out;
  const down = ober.orderedIds.slice(-2);
  // Zweite Mannschaften der Oberligisten haben kein Aufstiegsrecht (game/ddrReserves.ts) – der Nächste rückt nach.
  const up = liga.orderedIds.filter((id) => !isReserveId(id)).slice(0, 2);
  const newOber = ober.orderedIds.filter((id) => !down.includes(id)).concat(up);
  let newLiga = liga.orderedIds.filter((id) => !up.includes(id)).concat(down);
  const rnd = mulberry32(hashStr(`ddrpool:${season}`));
  // Eigener Verein (DDR-Start, game/ddrHome.ts) steigt nie in den Pool ab – der Nächste davor geht.
  const toPool = ddrDownIds(liga.orderedIds, protectedId);
  const fromPool = pickFromPool(poolOf(g, true), toPool.length, 'nordost', rnd, new Set());
  for (let i = 0; i < Math.min(toPool.length, fromPool.length); i++) {
    newLiga = newLiga.map((id) => (id === toPool[i] ? fromPool[i] : id));
    const s = g.simClubs[toPool[i]];
    if (s) { s.tier = DDR_POOL_TIER; s.strength = Math.max(40, s.strength - 2); }
  }
  for (const id of newOber) if (g.simClubs[id]) g.simClubs[id].tier = 101;
  for (const id of newLiga) if (g.simClubs[id]) g.simClubs[id].tier = 102;
  out[ober.id] = newOber; out[liga.id] = newLiga;
  return out;
}

/** Wiedervereinigung: DDR-Pool wird Teil des West-Pools (Region Nordost). */
export function mergeDdrPool(g: Game): void {
  for (const s of Object.values(g.simClubs)) if (s.tier === DDR_POOL_TIER) { s.tier = POOL_TIER; s.group = 'nordost'; }
}

// -----------------------------------------------------------------------------
// Neues Spiel / alte Spielstände
// -----------------------------------------------------------------------------
/** Pool-Vereine ergänzen, die der Spielstand noch nicht kennt (idempotent). */
export function ensurePool(g: Game): void {
  const known = (id: string) => !!g.clubs[id] || !!g.simClubs[id];
  const ddrOpen = !reunified(g);
  for (const s of westPoolSeeds()) if (!known(s.id)) g.simClubs[s.id] = s;
  // DDR: frühere Oberligisten + Oberligisten 1975/76, die alte Spielstände nicht kennen.
  const ddrExtra = [...ddrPoolSeeds(), ...DDR_OBERLIGA_SEEDS, ...DDR_LIGA_SEEDS].filter((s) => !s.id.startsWith('ddr-li-ph'));
  for (const s0 of ddrExtra) {
    if (known(s0.id)) continue;
    const s: SimClub = { ...s0, colors: { ...s0.colors }, tier: ddrOpen ? DDR_POOL_TIER : POOL_TIER, group: 'nordost', strength: Math.min(s0.strength, 60) };
    g.simClubs[s.id] = s;
  }
}

/** Historie 1963/64–1974/75 in die Vereins-Historie (Endplätze, Titel) übernehmen. */
export function seedHistoricRecords(g: Game): void {
  const arch = ensureArchive(g);
  if (arch.histSeeded) return;
  for (const season of HISTORIC_SEASONS) {
    for (const d of historicDivisions(season)) {
      const ids = d.rows.map((r) => r[0]);
      const label = d.tier === 101 ? 'DDR-Oberliga' : divisionTitle(d);
      addHistoricSeason(g, season, label, d.tier, ids);
      if (d.tier === 1) addHistoricTitle(g, ids[0], 'meister', season);
      if (d.tier === 101) addHistoricTitle(g, ids[0], 'ddr', season);
    }
    const cup = historicFinal(season, 'cup');
    if (cup) addHistoricTitle(g, cup.winner, 'pokal', season);
    for (const k of ['ec', 'cwc', 'uefa'] as const) {
      const f = historicFinal(season, k);
      // Messepokal (bis 1970/71) zählt nicht als UEFA-Titel; deutsche/DDR-Sieger eintragen.
      if (f && !f.winner.startsWith('eu_') && !f.winner.startsWith('x_') && !(k === 'uefa' && f.note)) addHistoricTitle(g, f.winner, k, season);
    }
  }
  arch.histSeeded = true;
}

/** Aufruf beim Laden (App.tsx) und beim neuen Spiel (newGame.ts). */
export function migrateLeaguePool(g: Game): void {
  if (!g.simClubs || !g.leagues) return;
  // Anderes Heimatland (Weltdaten): kein deutscher Unterbau, keine deutsche Historie.
  if (g.homeCountry && g.homeCountry !== 'ger') return;
  ensurePool(g);
  refillPool(g, g.season);
  seedHistoricRecords(g);
}

/** Absteiger der Historie (für die Tabellenzonen der historischen Saisons). */
export const historicRelegated = HIST_RELEGATED;
export const hasArchive = (g: Game) => !!leagueArchive(g)?.seasons.length;
