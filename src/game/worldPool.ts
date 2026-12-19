// =============================================================================
// WELTSPIELER (Wunsch Pascal: Spielerpool mit allen Spielern der Welt)
// -----------------------------------------------------------------------------
// Vereine ohne vollen Kader (alle Auslandsvereine der Hintergrund-Welt und die
// deutschen Vereine ab der 2. Liga, die nur als Stärkezahl laufen) bekommen einen
// schlanken Kader: 22 Spieler (Jugend: game/worldYouth.ts) mit Name, Nation, verdeckter Ethnie,
// Geburtsjahr, Position, Stärke, Potenzial, Fuß, Größe. Gespeichert als Tupel
// (`g.worldPool.p`), damit 25 000+ Spieler nur wenig Platz brauchen.
//
// - Stärke um die Vereinsstärke (Top 14 im Schnitt = Vereinsstärke, wie bei vollen
//   Kadern, engine/euroLight.ts `teamStrength`).
// - Saisonwechsel: Entwicklung (jung ↑, alt ↓), Karriereende ab 35 bzw. bei zu
//   geringer Stärke, Nachrücker aus der Jugend, Wechsel herausragender Spieler zu
//   stärkeren Vereinen, sanftes Nachführen an die Vereinsstärke.
// - Steigt ein Verein in die Liga mit vollen Kadern auf, verschwinden seine
//   Weltspieler (der Verein bekommt dort einen echten Kader); neue Vereine bekommen
//   beim nächsten Abgleich einen Kader.
// - Verhandlung über einen Weltspieler: Er wird zum vollwertigen Spieler
//   (`materializeWorldPlayer`), sein Eintrag bleibt bis zum Wechsel bestehen.
// =============================================================================
import { GK_AGE_SHIFT } from '../engine/ageCurve';
import { COUNTRY_ORIGIN } from '../engine/euroLight';
import { isForeignId, softClubStrength } from '../engine/world';
import { POT_CAP, unfoldedPotential, youngTop } from '../engine/talent';
import { createPlayer, type NewPlayerSpec } from '../engine/playerFactory';
import { marketValueFor } from '../engine/clubEconomy';
import { tierWageLevel } from '../engine/economy';
import { wageForOverall, worldClubPay } from '../engine/wageModel';
import { ORIGINS, originOfNat, pickOrigin, type Origin } from '../data/origins';
import { isEraNation, landNation, natAt } from '../data/nationEras';
import { nameAndFace } from '../data/ethnicity';
import { COUNTRY_BY_KEY } from '../data/world/countries';
import type { Player, Position } from '../types';
import type { Game } from './state';
import { rememberWorldPlayers } from './worldAwardsStore';
import { freezeWorldGone } from './formerPlayers';
import { noteWorldRetirees } from './worldCoaches';
import { FIXED_SHIRTS_FROM, numberSquad } from '../engine/shirtNumbers';
import { worldSummerWindow, worldWinterWindow } from './worldTransfers';
import { fallbackClub, isWorldYouthId, removeWorldYouth, syncWorldYouth, worldYouthClub, worldYouthEntry, worldYouthOf, worldYouthRev, worldYouthSeason, youthAsWP } from './worldYouth';
import { isHumanClub } from './humanData';
import { joinName } from '../engine/nickname';

/** [id, Verein, Vorname, Nachname, Nation, Ethnie, Geburtsjahr, Position, Stärke, Potenzial, Fuß 0 r/1 l/2 b, Größe, Jugend 0/1, Rückennummer?] */
export type WP = [string, string, string, string, string, string, number, Position, number, number, number, number, number, number?];

export interface WorldPool {
  /** 2 = Weltspitze nach EA-FC-Maßstab (`migrateWorldScale`). */
  v: 2;
  /** Saison (Startjahr) des letzten Abgleichs. */
  year: number;
  next: number;
  p: WP[];
  /** Bürgerliche Namen der Spieler mit Spitznamen (ID → Name; engine/nickname.ts). Fehlt = keiner. */
  bn?: Record<string, string>;
}

/** Bürgerlichen Namen eines Weltspielers merken (nur bei Spitznamen). */
export function setPoolBirthName(pool: WorldPool, id: string, birthName: string | undefined): void {
  if (birthName) (pool.bn ??= {})[id] = birthName;
  else if (pool.bn?.[id]) delete pool.bn[id];
}

const W = { id: 0, club: 1, first: 2, last: 3, nat: 4, face: 5, born: 6, pos: 7, ov: 8, pot: 9, foot: 10, height: 11, youth: 12, shirt: 13 } as const;
export { W as WP_FIELD };

const SLOTS: Position[] = ['TW', 'TW', 'TW', 'IV', 'IV', 'IV', 'IV', 'RV', 'RV', 'LV', 'LV', 'DM', 'DM', 'ZM', 'ZM', 'OM', 'OM', 'RA', 'LA', 'MS', 'MS', 'MS'];
/** Abweichung von der Vereinsstärke: 14 Stammkräfte (Schnitt 0), 8 Ergänzungsspieler. */
const CORE = [6, 5, 4, 3, 2, 1, 0, 0, -1, -2, -3, -4, -5, -6];
const EAST = new Set(['Sowjetunion', 'Polen', 'Ungarn', 'Tschechoslowakei', 'Rumaenien', 'Bulgarien', 'Albanien', 'Jugoslawien']);
const FOREIGN: [string, number][] = [
  ['bra', 6], ['arg', 4], ['fra', 3], ['fra_af', 3], ['ned', 3], ['por', 2], ['esp', 2], ['ita', 1.5], ['eng', 1.5], ['ger_modern', 2],
  ['nga', 3], ['gha', 2.5], ['cmr', 2], ['mar', 2], ['srb', 2], ['cro', 2], ['den', 1.5], ['swe', 1.5], ['nor', 1], ['bel', 1.5],
  ['pol', 1.5], ['cze', 1.5], ['tur', 1], ['jpn', 1], ['kor', 1], ['usa', 1], ['sui', 1], ['aut', 1],
];

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
/** Weltspitze wie in EA FC (Wunsch Pascal): oberhalb von 86 zählt nur 60 %, Deckel = POT_CAP. */
const softTop = (v: number) => Math.min(POT_CAP, v > 86 ? 86 + (v - 86) * 0.6 : v);
/**
 * Wand der Weltspitze in der Entwicklung: ab 88; nur wer über dem Deckel `POT_CAP` liegt
 * (Jahrhunderttalente), erst ab Potenzial − 3 – wie `eliteBrake` in engine/development.ts.
 */
const wallOf = (ov: number, pot: number) => Math.pow(0.55, Math.max(0, ov - (pot > POT_CAP ? pot - 3 : 88)));

function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

export interface WorldClubInfo {
  id: string; name: string; shortName: string; city: string;
  /** Land (Schlüssel der Hintergrund-Welt, z. B. 'England'), 'Deutschland' für deutsche Vereine. */
  country: string;
  /** Liga-Ebene im Land (1 = höchste). */
  level: number;
  strength: number;
  colors: { primary: string; secondary: string };
}

/** Vereine, deren Spieler als Weltspieler laufen (ohne vollen Kader). */
export function worldClubs(g: Game): Map<string, WorldClubInfo> {
  const out = new Map<string, WorldClubInfo>();
  // Volle Kader zählen nur für deutsche (bzw. Heimat-)Vereine; alte Europapokal-Kader von 1975 (`w_*`) ersetzt der Weltpool.
  const real = (id: string) => (g.clubs[id]?.playerIds.length ?? 0) >= 11 && !g.clubs[id]?.guest && (!isForeignId(id) || isHumanClub(g, id)); // Gastvereine (game/worldSquad.ts) behalten ihre Weltspieler
  for (const s of Object.values(g.simClubs ?? {})) {
    if (real(s.id) || s.tier >= 200 || s.tier >= 100 || s.id === `res-${g.managedClubId}`) continue; // deine zweite Mannschaft = deine Spieler // Länder Spiel für Spiel = Auslandsvereine (unten), DDR-Ligen haben volle Kader
    out.set(s.id, { id: s.id, name: s.name, shortName: s.shortName, city: s.city, country: 'Deutschland', level: s.tier, strength: s.strength, colors: s.colors });
  }
  const countries = g.world?.countries ?? {};
  for (const [key, c] of Object.entries(countries)) {
    if (c.active === false) continue;
    c.tiers.forEach((ids, t) => {
      for (const id of ids) {
        const e = g.euroClubs?.[id];
        if (!e || real(id) || out.has(id)) continue;
        out.set(id, { id, name: e.name, shortName: e.shortName, city: e.city, country: key, level: t + 1, strength: e.strength, colors: e.colors });
      }
    });
  }
  return out;
}

/** Anzeigename eines Landes der Hintergrund-Welt. */
export function countryName(key: string): string {
  return key === 'Deutschland' ? 'Deutschland' : COUNTRY_BY_KEY[key]?.name ?? key;
}

/** Herkunft der Einheimischen eines Landes der Hintergrund-Welt. */
export const homeOriginOf = (country: string): Origin => ORIGINS[COUNTRY_ORIGIN[country] ?? COUNTRY_BY_KEY[country]?.origin ?? 'eng'] ?? ORIGINS.eng;

function originFor(club: WorldClubInfo, year: number, r: () => number): Origin {
  if (club.country === 'Deutschland') return pickOrigin(year, r, false);
  const home = homeOriginOf(club.country);
  if (EAST.has(club.country) && year < 1990) return home;
  // Ausländeranteil: 1975 kaum, heute in starken Ligen fast die Hälfte.
  const t = clamp((year - 1975) / 50, 0, 1);
  const share = (0.03 + 0.42 * t * t) * (club.level === 1 ? 1 : 0.5) * (club.strength >= 75 ? 1.15 : 1);
  if (r() >= share) return home;
  return foreignOrigin(home, r);
}

/** Herkunft eines Ausländers (gewichtet, nie die Nationalität von `home`). */
export function foreignOrigin(home: Origin, r: () => number): Origin {
  const list = FOREIGN.filter(([id]) => ORIGINS[id] && ORIGINS[id].nationality !== home.nationality);
  const total = list.reduce((s, [, w]) => s + w, 0);
  let x = r() * total;
  for (const [id, w] of list) { x -= w; if (x <= 0) return ORIGINS[id]; }
  return home;
}

function headroom(age: number, r: () => number): number {
  if (age <= 18) return 6 + r() * 16 + (r() < 0.04 ? 10 : 0);
  if (age <= 21) return 3 + r() * 13 + (r() < 0.03 ? 8 : 0);
  if (age <= 24) return 1 + r() * 7;
  if (age <= 27) return r() * 3;
  return 0;
}

function makeWP(g: Game, pool: WorldPool, club: WorldClubInfo, pos: Position, ov: number, age: number, year: number, youth: boolean, r: () => number): WP {
  const o = originFor(club, year, r);
  const born = year - age;
  const id = `wp${(pool.next++).toString(36)}`;
  const { firstName, lastName, face, birthName } = nameAndFace(o, r, born, id); // Name passt zur Ethnie (data/ethnicity.ts)
  setPoolBirthName(pool, id, birthName); // Spitzname: bürgerlicher Name fürs Profil
  const s = Math.round(clamp(softTop(ov), 25, Math.min(POT_CAP, youngTop(age) - 2)));
  const pot = Math.round(clamp(s + headroom(age, r), s, POT_CAP));
  const foot = r() < 0.72 ? 0 : r() < 0.85 ? 1 : 2;
  const height = pos === 'TW' ? 182 + Math.floor(r() * 14) : 168 + Math.floor(r() * 24);
  const natYear = Math.max(year, Number(g.calendar.currentDate.slice(0, 4))); // Kalenderjahr (Rückrunde: Saisonjahr + 1)
  // Aufgelöste Staaten nur, solange sie bestehen; Einheimische eines Nachfolgestaates tragen dessen Kürzel (data/nationEras.ts).
  const nat = !isEraNation(o.nationality) ? o.nationality : (o === homeOriginOf(club.country) ? landNation(club.country, natYear, o.nationality) : null) ?? natAt(o.nationality, natYear, id);
  return [id, club.id, firstName, lastName, nat, face, born, pos, s, pot, foot, height, youth ? 1 : 0];
}

function squadFor(g: Game, pool: WorldPool, club: WorldClubInfo, year: number): WP[] {
  const r = rng(hash(`${club.id}|${year}|${pool.next}`));
  const S = club.strength;
  const out: WP[] = [];
  const order = [...SLOTS].sort(() => r() - 0.5);
  order.forEach((pos, i) => {
    const core = i < CORE.length;
    const ov = S + (core ? CORE[i] : -7 - (i - CORE.length) * 0.7) + (r() - 0.5) * 4 - (pos === 'TW' && i > 2 ? 4 : 0);
    const age = core ? 20 + Math.floor(r() * 13) : 18 + Math.floor(r() * 16);
    out.push(makeWP(g, pool, club, pos, ov, age, year, false, r));
  });
  // Jugend: eigene Mannschaften U19/U17 (game/worldYouth.ts) statt früher drei Jugendlicher im Kader.
  return out;
}

const startYearOf = (g: Game) => Number((g.season ?? '1975').slice(0, 4)) || Number(g.calendar.currentDate.slice(0, 4));

/**
 * Einmalig für ältere Spielstände (Wunsch Pascal: zu viele Weltklassespieler): Weltspieler
 * und Vereinsstärken der Hintergrund-Welt auf den neuen Maßstab stauchen. Volle Spieler
 * bleiben unverändert.
 */
function migrateWorldScale(g: Game, pool: { v: number; p: WP[] }): void {
  // Stärker als `softTop`: alte Pools waren über Jahrzehnte nach oben gelaufen (Weltspitze 95–97).
  const year = Number(g.calendar.currentDate.slice(0, 4));
  const squeeze = (v: number) => Math.min(POT_CAP, v > 85 ? 85 + (v - 85) * 0.55 : v);
  for (const w of pool.p) {
    w[W.ov] = Math.round(Math.min(squeeze(w[W.ov]), youngTop(year - w[W.born]) - 1));
    w[W.pot] = Math.max(w[W.ov], Math.round(squeeze(w[W.pot])));
  }
  for (const e of Object.values(g.euroClubs ?? {})) e.strength = Math.round(softClubStrength(e.strength));
  pool.v = 2;
}

/**
 * Weltspitze beim späten Spielstart (Wunsch Pascal 11/2026: „Start 2026 realistisch wie beim Football
 * Manager“): Erzeugte Kader stauchen alles über 86 (`softTop`) – zum Start 2026 lag die Weltspitze
 * deshalb bei höchstens 88, nach drei Saisons Entwicklung aber bei 89–92 (und mit ihr die Gehälter).
 * Beim ersten Aufbau heben wir deshalb die Besten der Welt auf das Niveau, das die Welt nach dem Start
 * ohnehin erreicht: Rang k unter den erwachsenen Weltspielern bekommt
 * round(B × (1 − k / K)) Punkte (B = 0 bis 1995, 2 ab 2020; K = 100; Ü28 weniger), Potenzial mindestens so hoch. Mit B = 1/K = 40
 * stieg die Weltspitze in den ersten drei Saisons noch deutlich (≥ 88: 17 → 30, ≥ 85: 85 → 100); der
 * Langlauf ab 1975 liegt 2025 bei ≥ 88 ≈ 25–35, ≥ 85 ≈ 105–130 (Messung world-economy-2026.md). Zusammen mit
 * game/worldStartSettle.ts (Vereinsstärken im Gleichgewicht).
 * Messung: docs/research/world-economy-2026.md.
 */
export const START_TOP_K = 100;
export function startTopBump(year: number): number { return 2 * clamp((year - 1995) / 25, 0, 1); }
function startTopCalibration(pool: WorldPool, year: number): void {
  const B = startTopBump(year);
  if (B <= 0) return;
  const top = pool.p.filter((w) => !w[W.youth] && year - w[W.born] >= 20).sort((a, b) => b[W.ov] - a[W.ov] || (a[W.id] < b[W.id] ? -1 : 1)).slice(0, START_TOP_K);
  top.forEach((w, k) => {
    // Ü28 bauen in worldPoolSeason jede Saison ab (Ø −2 bis −4): sie bekommen weniger (bis 29 die
    // Hälfte, ab 30 nichts), sonst bricht die Spitze nach der ersten Saison ein (≥ 88: 34 → 17).
    const age = year - w[W.born];
    const up = Math.round(B * (1 - k / START_TOP_K) * (age <= 27 ? 1 : age <= 29 ? 0.5 : 0));
    w[W.ov] = Math.min(POT_CAP, w[W.ov] + Math.max(0, up));
    // Wer am Potenzial klebt, kann nur fallen; im Gleichgewicht ersetzen junge Spieler mit Luft nach oben
    // die abbauenden Ü28. Luft: bis 23 sechs Punkte, bis 25 drei, bis 27 zwei, bis 29 einer.
    const room = age <= 23 ? 6 : age <= 25 ? 3 : age <= 27 ? 2 : age <= 29 ? 1 : 0;
    w[W.pot] = Math.max(w[W.pot], Math.min(POT_CAP, w[W.ov] + room));
  });
}

/** Abgänge aus dem Pool: Namen der Geehrten im Archiv der Auslandsligen festhalten (game/worldAwardsStore.ts). */
function noteGone(g: Game, gone: WP[]): void {
  freezeWorldGone(g, gone, startYearOf(g)); // Geehrte bleiben mit Profil (game/formerPlayers.ts)
  if (gone.length) rememberWorldPlayers(g, gone.map((w) => [w[W.id], `${w[W.first]} ${w[W.last]}`.trim(), w[W.born], w[W.pos]]));
}

// Lese-Durchgang (`readWorldPool`): Innerhalb eines Laufs, der den Spielstand nicht ändert (z. B. die
// Spielersuche über alle Spieler), reicht ein Abgleich – sonst lief er für jeden Spieler erneut
// (Spielersuche öffnete erst nach Sekunden).
let readDepth = 0;
let readPool: { g: Game; pool: WorldPool } | null = null;
/** `fn` liest nur: der Weltpool wird darin höchstens einmal abgeglichen. */
export function readWorldPool<T>(fn: () => T): T {
  readDepth++;
  try { return fn(); } finally { if (--readDepth === 0) readPool = null; }
}

// Abgleich je Aufgabe (Leistung, 12/2026): Die Oberfläche fragt beim Zeichnen einer Seite oft hunderte
// Spieler ab (Kenntnis, Spannen, Marktwerte), jede Abfrage glich den ganzen Weltpool ab (≈ 10 ms).
// Innerhalb derselben synchronen Aufgabe genügt ein Abgleich, solange sich der Pool nicht sichtbar
// geändert hat (gleiches Array, Länge, Zähler, Weltjugend-Stand) und kein Spielablauf läuft
// (`worldPoolBusy`: Tagesablauf, Saisonwechsel, Laden, Spielstart gleichen wie bisher jedes Mal ab).
// Zurückgesetzt wird am Ende der Aufgabe (Microtask).
let busy = 0;
let tick: { g: Game; pool: WorldPool; arr: WP[]; len: number; next: number; yrev: string; clubs: Map<string, WorldClubInfo> } | null = null;
let lastSyncClubs: Map<string, WorldClubInfo> | null = null;
let tickReset = false;
/** `fn` ändert den Spielstand (Tagesablauf u. ä.): darin wird der Weltpool bei jeder Abfrage abgeglichen. */
export function worldPoolBusy<T>(fn: () => T): T {
  busy++; tick = null;
  try { return fn(); } finally { busy--; tick = null; }
}

/** Pool anlegen bzw. mit den aktuellen Vereinen abgleichen (fehlende Kader erzeugen, veraltete entfernen). */
export function ensureWorldPool(g: Game): WorldPool {
  if (readDepth && readPool?.g === g && g.worldPool === readPool.pool) return readPool.pool;
  const t = tick;
  if (!busy && t && t.g === g && g.worldPool === t.pool && t.pool.p === t.arr && t.arr.length === t.len && t.pool.next === t.next && worldYouthRev(g) === t.yrev) return t.pool;
  const pool = syncWorldPool(g);
  if (readDepth) readPool = { g, pool };
  if (!busy) {
    tick = { g, pool, arr: pool.p, len: pool.p.length, next: pool.next, yrev: worldYouthRev(g), clubs: lastSyncClubs! };
    if (!tickReset) { tickReset = true; queueMicrotask(() => { tick = null; tickReset = false; }); }
  }
  return pool;
}

function syncWorldPool(g: Game): WorldPool {
  const year = startYearOf(g);
  let pool = g.worldPool;
  if (pool && (pool.v as number) === 1) migrateWorldScale(g, pool);
  if (!pool || pool.v !== 2) { if (pool?.p) noteGone(g, pool.p); pool = g.worldPool = { v: 2, year, next: 1, p: [] }; }
  const clubs = worldClubs(g);
  const fresh = !pool.p.length; // erster Aufbau beim Spielstart
  const have = new Set<string>();
  const gone: WP[] = [];
  // Montags für alle Weltspieler: erst nur prüfen (Kader liegen am Stück → Verein nur beim Wechsel
  // nachschlagen), neu aufbauen nur, wenn jemand ohne Verein in der Welt ist. Ergebnis wie vorher.
  let lastClub: string | undefined, lastOk = false, anyGone = false;
  for (const w of pool.p) {
    if (w[W.club] !== lastClub) { lastClub = w[W.club]; lastOk = clubs.has(lastClub); if (lastOk) have.add(lastClub); }
    if (!lastOk) anyGone = true;
  }
  if (anyGone) {
    // Verein fällt aus der Welt (Abstieg unter die simulierten Ebenen): Profis bis 32 wechseln zu einem Ersatzverein des Landes.
    // Leistung (Runde 3): Kader liegen meist am Stück – gezählt und nachgeschlagen wird je Lauf gleicher Vereine (gleiche Zahlen).
    const load = new Map<string, number>();
    let run: string | undefined, cnt = 0;
    for (const w of pool.p) {
      const c = w[W.club];
      if (c === run) { cnt++; continue; }
      if (run !== undefined) load.set(run, (load.get(run) ?? 0) + cnt);
      run = c; cnt = 1;
    }
    if (run !== undefined) load.set(run, (load.get(run) ?? 0) + cnt);
    const dest = new Map<string, WorldClubInfo | undefined>();
    let lc: string | undefined, lin = false;
    pool.p = pool.p.filter((w) => {
      const cid = w[W.club];
      if (cid !== lc) { lc = cid; lin = clubs.has(cid); }
      if (lin) return true;
      if (!dest.has(cid)) dest.set(cid, fallbackClub(g, clubs, cid, (c) => load.get(c) ?? 0));
      const to = dest.get(cid);
      if (to && year - w[W.born] <= 32 && !w[W.youth]) { w[W.club] = to.id; clearShirt(w); load.set(to.id, (load.get(to.id) ?? 0) + 1); return true; }
      gone.push(w); return false;
    });
  }
  noteGone(g, gone);
  for (const c of clubs.values()) if (!have.has(c.id)) pool.p.push(...squadFor(g, pool, c, year));
  if (fresh) startTopCalibration(pool, year);
  numberWorldPool(pool, year);
  syncWorldYouth(g, clubs, year); // Jugendmannschaften der Weltvereine
  lastSyncClubs = clubs;
  return pool;
}

/**
 * Vereine der Welt wie `worldClubs`, innerhalb derselben Aufgabe aus dem letzten Abgleich (Leistung:
 * Einzelabfragen im Spielerpool, game/playerPool.ts `poolRowOf`). Gleiche Gültigkeit wie der Abgleich
 * je Aufgabe in `ensureWorldPool`; im Tagesablauf immer frisch.
 */
export function worldClubsNow(g: Game): Map<string, WorldClubInfo> {
  ensureWorldPool(g);
  const t = tick;
  return !busy && t && t.g === g ? t.clubs : worldClubs(g);
}

/** Nummer entfernen (Wechsel, neue klassische Saison): `numberWorldPool` vergibt dann eine neue. */
const clearShirt = (w: WP) => { if (w.length > W.shirt) w.length = W.shirt; };

/**
 * Rückennummern der Weltspieler (Wunsch Pascal; Regeln engine/shirtNumbers.ts), kompakt als
 * 14. Feld des Tupels: Vereine, in denen jemand ohne Nummer ist, werden nachgezogen – ganz
 * ohne Nummern neu vergeben, sonst behalten alle ihre Nummer und nur Neue bekommen eine freie.
 * Nur auf `club`-Vereine beschränkt, wenn angegeben. Idempotent.
 */
export function numberWorldPool(pool: WorldPool, year: number, club?: string): void {
  // Leistung (Runde 3): erst die Vereine mit fehlender Nummer sammeln, dann nur deren Kader gruppieren –
  // gleiche Vereine in gleicher Reihenfolge (erstes Auftreten im Pool), gleiche Listen wie vorher.
  let need: Set<string> | null = null;
  for (const w of pool.p) if (w[W.shirt] == null && (!club || w[W.club] === club)) (need ??= new Set()).add(w[W.club]);
  if (!need) return;
  const byClub = new Map<string, WP[]>();
  for (const w of pool.p) {
    const c = w[W.club];
    if (!need.has(c)) continue;
    const l = byClub.get(c); if (l) l.push(w); else byClub.set(c, [w]);
  }
  for (const list of byClub.values()) {
    const fresh = list.every((w) => w[W.shirt] == null);
    const nums = numberSquad(list.map((w) => ({ id: w[W.id], pos: w[W.pos], ov: w[W.ov], youth: !!w[W.youth], cur: w[W.shirt] ?? 0 })), year, fresh);
    for (const w of list) w[W.shirt] = nums.get(w[W.id]) ?? 0;
  }
}

/** Saisonwechsel: Entwicklung, Karriereende, Nachrücker, Wechsel, Nachführen an die Vereinsstärke. */
export function worldPoolSeason(g: Game): void {
  const pool = g.worldPool;
  if (!pool) return;
  const year = startYearOf(g);
  if (pool.year >= year) { ensureWorldPool(g); return; }
  const steps = Math.min(3, year - pool.year);
  pool.year = year;
  const clubs = worldClubs(g);
  const r = rng(hash(`world|${year}`));
  const stars = starIds?.(g);
  for (let s = 0; s < steps; s++) {
    for (const w of pool.p) {
      // Torhüter altern zwei Jahre später (wie im Vereinsspiel, engine/ageCurve.ts GK_AGE_SHIFT)
      const age = year - w[W.born] - (w[W.pos] === 'TW' && year - w[W.born] > 28 ? GK_AGE_SHIFT : 0);
      const gap = w[W.pot] - w[W.ov];
      let d: number;
      if (age <= 23) d = gap * (0.25 + r() * 0.3) + (r() - 0.4) * 2;
      else if (age <= 28) d = gap * 0.5 + (r() - 0.5) * 2;
      else if (age <= 31) d = -r() * 1.5;
      else d = -1 - r() * 3;
      if (d > 0) d *= wallOf(w[W.ov], w[W.pot]);
      // Junge Weltspieler höchstens so stark wie die größten Talente ihres Alters (youngTop); Deckel POT_CAP,
      // nur Starspieler mit Potenzial darüber (Wunsch Pascal: 5 Sterne = 96–99) bis knapp unter ihr Potenzial.
      const top = w[W.pot] > POT_CAP && stars?.has(w[W.id]) ? w[W.pot] - 1 : POT_CAP;
      w[W.ov] = Math.round(clamp(w[W.ov] + d, 25, Math.max(Math.min(top, youngTop(age + 1) - 1), d > 0 ? 0 : w[W.ov])));
      if (w[W.ov] > w[W.pot]) w[W.pot] = w[W.ov];
      if (w[W.youth] && age >= 19) w[W.youth] = 0;
    }
  }
  // Karriereende und Nachrücker (gleiche Position, aus der eigenen Jugend)
  const byClub = new Map<string, WP[]>();
  for (const w of pool.p) { const l = byClub.get(w[W.club]); if (l) l.push(w); else byClub.set(w[W.club], [w]); }
  const keep: WP[] = [];
  const left: WP[] = [];
  const retirees: Parameters<typeof noteWorldRetirees>[1] = [];
  const load = (c: string) => byClub.get(c)?.length ?? 0;
  for (const [cid, list] of byClub) {
    let club = clubs.get(cid);
    if (!club) {
      // Verein nicht mehr in der Welt (Abstieg unter die simulierten Ebenen, Aufstieg in die Spielerliga): Profis bis 32 wechseln zum Ersatzverein.
      const to = fallbackClub(g, clubs, cid, load);
      if (!to) { left.push(...list); continue; }
      for (const w of list) { if (year - w[W.born] <= 32 && !w[W.youth]) { w[W.club] = to.id; clearShirt(w); } else left.push(w); }
      club = to;
      const moved = list.filter((w) => w[W.club] === to.id);
      for (const w of moved) keep.push(w);
      continue;
    }
    for (const w of list) {
      const age = year - w[W.born] - (w[W.pos] === 'TW' ? GK_AGE_SHIFT : 0); // Torhüter spielen länger
      const retire = age >= 36 || (age >= 33 && (w[W.ov] < club.strength - 14 || r() < 0.35)) || (age >= 30 && w[W.ov] < club.strength - 20);
      if (!retire) { keep.push(w); continue; }
      left.push(w);
      if (age >= 30) retirees.push({ id: w[W.id], name: `${w[W.first]} ${w[W.last]}`.trim(), nat: w[W.nat], born: w[W.born], ov: w[W.ov] });
    }
  }
  pool.p = keep;
  // Nachrücker aus den eigenen Jugendmannschaften (game/worldYouth.ts): Entwicklung, Abwerbung, Aufrücken, neuer Jahrgang.
  worldYouthSeason(g, pool, clubs, year);
  noteWorldRetirees(g, retirees); // Ex-Profis werden Trainer (game/worldCoaches.ts)
  // Bis 1992/93 tragen die Stammkräfte zur neuen Saison wieder 1–11 nach Position.
  if (year < FIXED_SHIRTS_FROM) for (const w of pool.p) clearShirt(w);
  // Transferfenster der Welt (game/worldTransfers.ts): Leih-Rückkehrer, Wechsel zu stärkeren Vereinen mit
  // Ersatzkauf, Routiniers eine Stufe tiefer, Leihen junger Spieler – alles mit Datum/Ablöse protokolliert.
  worldSummerWindow(g, pool.p, clubs, year, r);
  // Nachführen an die Vereinsstärke (Median-Abstand der Stammkräfte, höchstens ±3 je Saison)
  byClub.clear();
  for (const w of pool.p) { const l = byClub.get(w[W.club]); if (l) l.push(w); else byClub.set(w[W.club], [w]); }
  // Überzählige aller Vereine erst am Ende herausnehmen (einmal statt je Verein durch den ganzen Pool;
  // Nachrücker sind neue IDs – Reihenfolge wie vorher).
  const surplus = new Set<string>();
  const young: [WP, WorldClubInfo][] = [];
  const need = new Map<string, number>();
  // Profis je Verein nach dem Kürzen (für die Aufnahme Überzähliger: höchstens 24 – vorher ohne Grenze, im langen Spiel
  // sammelten Zweitligisten 50–165 Spieler, Kontrolllauf 11/2026).
  const size = new Map<string, number>();
  for (const [cid, l] of byClub) {
    const club = clubs.get(cid);
    if (!club) continue;
    const core = l.filter((w) => !w[W.youth]).map((w) => w[W.ov]).sort((a, b) => b - a).slice(0, 14);
    if (!core.length) continue;
    const avg = core.reduce((a, b) => a + b, 0) / core.length;
    const shift = Math.round(clamp((club.strength - avg) * 0.6, -3, 3));
    // Jahrhunderttalente (Potenzial über dem Deckel `POT_CAP`) zieht das Nachführen nicht herunter – sonst
    // erreichte in der Welt keines seine Klasse; alle übrigen folgen weiter der Vereinsstärke (keine Inflation).
    // Realismus 12/2026: auch herausragende Spieler eines schwächeren Vereins (mind. 6 über dem Kern, bis 31) bleiben
    // stehen – vorher zog das Nachführen Starspieler wie den Stürmer eines Mittelklassevereins Saison für Saison
    // auf das Vereinsmittel (Potenzial 92, mit 31 nur 76). Sie wechseln stattdessen über den Weltmarkt nach oben.
    const standout = avg + 6;
    if (shift) for (const w of l) { if (shift < 0 && ((w[W.pot] > POT_CAP && w[W.ov] >= 88) || (w[W.ov] >= standout && year - w[W.born] <= 31))) continue; w[W.ov] = Math.round(clamp(w[W.ov] + shift, 25, Math.max(POT_CAP, shift > 0 ? 0 : w[W.ov]))); if (w[W.pot] < w[W.ov]) w[W.pot] = w[W.ov]; }
    // Kadergröße halten: zu viele → schwächste Ergänzungsspieler gehen (Karriereende/unterklassig), zu wenige → auffüllen
    // Wer bleibt: Stärke, bei jungen Spielern auch das, was noch kommt (Talente aus der eigenen Jugend nicht gleich abgeben).
    const keepVal = (w: WP) => w[W.ov] + (year - w[W.born] <= 23 ? Math.max(0, w[W.pot] - w[W.ov]) * 0.6 : 0);
    const prosList = l.filter((w) => !w[W.youth]).sort((a, b) => keepVal(b) - keepVal(a) || b[W.ov] - a[W.ov]);
    if (prosList.length > 24) {
      // Bis 32 wechselt ein Überzähliger zu einem anderen Verein des Landes (Wunsch Pascal: niemand wird gelöscht), Ältere hören auf.
      for (const w of prosList.slice(24)) { if (year - w[W.born] <= 32) young.push([w, club]); else { left.push(w); surplus.add(w[W.id]); } }
    }
    const pros = Math.min(24, prosList.length);
    size.set(cid, pros);
    if (pros < 20) need.set(cid, 20 - pros);
  }
  // Überzählige Spieler bis 32 wechseln zu einem schwächeren Verein des Landes mit Lücken im Kader
  // (statt zu verschwinden – so bleiben Talente aus den Jugendmannschaften in der Welt).
  const needBy = new Map<string, WorldClubInfo[]>();
  for (const cid of need.keys()) { const c = clubs.get(cid)!; const l = needBy.get(c.country); if (l) l.push(c); else needBy.set(c.country, [c]); }
  for (const l of needBy.values()) l.sort((a, b) => b.strength - a.strength || a.id.localeCompare(b.id));
  const byLand = new Map<string, WorldClubInfo[]>();
  for (const c of clubs.values()) { const l = byLand.get(c.country); if (l) l.push(c); else byLand.set(c.country, [c]); }
  // Junge zuerst (wie früher), danach die Älteren bis 32, die früher gelöscht wurden.
  young.sort((a, b) => b[0][W.born] - a[0][W.born]);
  for (const [w, from] of young) {
    let to = (needBy.get(from.country) ?? []).find((c) => (need.get(c.id) ?? 0) > 0 && c.strength <= from.strength);
    if (to) need.set(to.id, need.get(to.id)! - 1);
    else {
      // sonst ein schwächerer Verein, bei dem er Stammspieler wäre (dessen Schwächster geht im nächsten Jahr) – mit Platz im Kader
      const fit = (byLand.get(from.country) ?? []).filter((c) => c.strength < from.strength - 2 && w[W.ov] >= c.strength - 6 && (size.get(c.id) ?? 0) < 24);
      to = fit.length ? fit[Math.floor(r() * fit.length)] : undefined;
    }
    if (!to) { left.push(w); surplus.add(w[W.id]); continue; }
    size.set(to.id, (size.get(to.id) ?? 0) + 1);
    w[W.club] = to.id; clearShirt(w);
  }
  for (const [cid, n] of need) {
    const club = clubs.get(cid)!;
    for (let i = 0; i < n; i++) pool.p.push(makeWP(g, pool, club, SLOTS[Math.floor(r() * SLOTS.length)], club.strength - 4 - r() * 8, 19 + Math.floor(r() * 10), year, false, r));
  }
  // Jeder Verein behält mindestens zwei Torhüter: Abgänge und Kürzungen achten nicht auf Positionen, und ein
  // Weltkader ohne Torwart war beim Aufstieg in die Spielerliga nicht spielbar (dann neu erzeugter Kader).
  const gk = new Map<string, number>();
  for (const w of pool.p) if (!w[W.youth] && w[W.pos] === 'TW' && !surplus.has(w[W.id])) gk.set(w[W.club], (gk.get(w[W.club]) ?? 0) + 1);
  for (const cid of byClub.keys()) {
    const club = clubs.get(cid);
    if (!club) continue;
    for (let i = gk.get(cid) ?? 0; i < 2; i++) pool.p.push(makeWP(g, pool, club, 'TW', club.strength - 4 - r() * 8, 19 + Math.floor(r() * 10), year, false, r));
  }
  if (surplus.size) pool.p = pool.p.filter((w) => !surplus.has(w[W.id]));
  noteGone(g, left);
  ensureWorldPool(g);
}

/** Winterfenster der Weltspieler (täglich aus day.ts, wirkt nur am 5.1.; game/worldTransfers.ts). */
export function worldPoolWinter(g: Game, today: string): void {
  const pool = g.worldPool;
  if (!pool || today.slice(5) !== '01-05') return;
  if (worldWinterWindow(g, pool.p, worldClubs(g), today)) numberWorldPool(pool, startYearOf(g));
}

/** Eintrag nach ID (linear; nur für Einzelzugriffe). */
export function worldEntry(g: Game, id: string): WP | undefined {
  if (isWorldYouthId(id)) return youthTuple(g, id);
  const p = g.worldPool?.p;
  if (!p) return undefined;
  for (let i = 0; i < p.length; i++) if (p[i][W.id] === id) return p[i];
  return undefined;
}

/** Weltspieler (`wp…`) oder Jugendspieler eines Weltvereins (`wy…`, game/worldYouth.ts). */
export const isWorldId = (id: string) => id.startsWith('wp') || isWorldYouthId(id);

/** Jugendspieler eines Weltvereins als (nur gelesenes) Tupel. */
function youthTuple(g: Game, id: string): WP | undefined {
  const e = worldYouthEntry(g, id);
  return e ? youthAsWP(g, e, worldClubInfo(g, e.club)?.country ?? 'Deutschland') : undefined;
}

// Schneller Zugriff für Anzeigen (Klick auf Namen, Gesichter in Ehrungen): Zuordnung ID → Tupel,
// neu aufgebaut, wenn sich der Pool ändert (WeakMap am Tupel-Feld – kein Modul-Zustand zum Zurücksetzen).
const idCache = new WeakMap<WP[], { n: number; y: number; map: Map<string, WP> }>();
export function worldEntryFast(g: Game, id: string | null | undefined): WP | undefined {
  const pool = g.worldPool;
  if (!pool || !id || !isWorldId(id)) return undefined;
  if (isWorldYouthId(id)) return youthTuple(g, id);
  let c = idCache.get(pool.p);
  if (!c || c.n !== pool.p.length || c.y !== pool.year) {
    c = { n: pool.p.length, y: pool.year, map: new Map(pool.p.map((w) => [w[W.id], w])) };
    idCache.set(pool.p, c);
  }
  return c.map.get(id);
}

/** Angaben fürs Gesicht eines Weltspielers (Gesichtsgruppe, Geburtsjahr) wie bei vollen Spielern. */
export function worldFacePerson(g: Game, id: string | null | undefined): Pick<Player, 'id' | 'face' | 'dateOfBirth' | 'age' | 'fullName'> | undefined {
  const w = worldEntryFast(g, id);
  if (!w) return undefined;
  const year = Number(g.calendar.currentDate.slice(0, 4));
  return { id: w[W.id], face: w[W.face], dateOfBirth: `${w[W.born]}-07-01`, age: year - w[W.born], fullName: `${w[W.first]} ${w[W.last]}`.trim() };
}

/** Marktwert eines Weltspielers (1975-Basis, wie Player.contract.transferValue). */
export function worldValue(w: WP, year: number): number {
  const age = year - w[W.born];
  return marketValueFor({ age, overall: w[W.ov], development: { basePotential: w[W.pot] } } as unknown as Player, year);
}

/**
 * Gehalt eines Weltspielers (Woche, 1975-Basis): Marktgehalt der Epoche (engine/wageModel.ts) ×
 * Gehaltsniveau des Vereins – Spitzenvereine der Welt zahlen deutlich mehr, unterklassige das Niveau
 * ihrer Ebene. Spielerpool/Transfermarkt (Spalte Gehalt) und angelegte Weltspieler (Verhandlung).
 */
export function worldPlayerWage(g: Game, clubId: string, ov: number, year: number): number {
  return worldWageOf(worldClubInfo(g, clubId), ov, year);
}
/** Wie `worldPlayerWage`, aber mit schon nachgeschlagenem Verein (Listen: spart je Zeile `worldClubInfo`). */
export function worldWageOf(c: WorldClubInfo | undefined, ov: number, year: number): number {
  const pay = c ? worldClubPay(c.strength, c.level, tierWageLevel(c.level, year)) : 1;
  return Math.max(5, Math.round(wageForOverall(ov, year) * pay));
}

/**
 * Weltspieler als vollwertigen Spieler anlegen (Verhandlung): liegt danach in
 * `g.players` mit seinem Auslands- bzw. Amateurverein als `clubId`, aber in keinem
 * Kader. Platzt die Verhandlung, entfernt `dropWorldPlayer` ihn wieder.
 */
export function materializeWorldPlayer(g: Game, id: string): Player | null {
  if (g.players[id]) return g.players[id];
  const w = worldEntry(g, id);
  if (!w) return null;
  const p = buildWorldPlayer(g, w);
  g.players[id] = p;
  return p;
}

type Decorator = (g: Game, p: Player, ov: number, pot: number) => void;
let decorator: Decorator | null = null;
/** Starspieler (game/legendsGame.ts): Merkmale des Eintrags übernehmen, wenn ein Weltspieler voll wird. Feste Bindung beim Laden des Moduls. */
export function setWorldPlayerDecorator(f: Decorator): void { decorator = f; }
type Hooks = (g: Game, id: string) => Pick<NewPlayerSpec, 'prepare' | 'lift'> | undefined;
let hooks: Hooks | null = null;
/** Starspieler (game/legendsGame.ts): Charakter und Spielertyp schon für den Laufbahn-Vorlauf (engine/careerShape.ts). Feste Bindung beim Laden. */
export function setWorldPlayerHooks(f: Hooks): void { hooks = f; }
let backstory: ((g: Game, p: Player) => void) | null = null;
/** Erzeugte Vorgeschichte (game/backstory.ts `seedWorldBackstory`): frühere Vereine eines Weltspielers. Feste Bindung beim Laden. */
export function setWorldBackstory(f: (g: Game, p: Player) => void): void { backstory = f; }
let starIds: ((g: Game) => Set<string>) | null = null;
/** Starspieler (game/legendsGame.ts): Kennungen erschienener Stars – nur sie wachsen über `POT_CAP` hinaus. Feste Bindung beim Laden. */
export function setWorldStarIds(f: (g: Game) => Set<string>): void { starIds = f; }

/** Vollwertiges Spielerobjekt aus einem Weltspieler-Tupel, ohne es zu speichern. */
export function buildWorldPlayer(g: Game, w: WP): Player {
  const id = w[W.id];
  const date = g.calendar.currentDate;
  const year = Number(date.slice(0, 4));
  const o = originOfNat(w[W.nat]) ?? ORIGINS.eng;
  const age = startYearOf(g) - w[W.born];
  const p = createPlayer({ id, clubId: w[W.club], pos: w[W.pos], age, strength: w[W.ov], year, date, rng: rng(hash(id)), origin: o, ...hooks?.(g, id), potential: w[W.pot] });
  p.firstName = w[W.first]; p.lastName = w[W.last]; p.fullName = joinName(w[W.first], w[W.last]);
  const bn = g.worldPool?.bn?.[id];
  if (bn) p.birthName = bn; else delete p.birthName;
  p.nationality = w[W.nat]; p.face = w[W.face]; p.origin = o.id;
  p.dateOfBirth = `${w[W.born]}-${String(1 + (hash(id) % 12)).padStart(2, '0')}-${String(1 + (hash(id + 'd') % 28)).padStart(2, '0')}`;
  p.preferredFoot = w[W.foot] === 1 ? 'left' : w[W.foot] === 2 ? 'both' : 'right';
  p.height = w[W.height];
  p.development.basePotential = w[W.pot];
  p.development.potentialAbility = w[W.pot];
  p.contract.transferValue = worldValue(w, year);
  p.contract.weeklyWage = worldPlayerWage(g, w[W.club], w[W.ov], year);
  p.contract.expiryDate = `${year + 2}-06-30`;
  p.contract.satisfaction = 70;
  p.shirtNumber = w[W.shirt] ?? 0;
  (p as Player & { world?: boolean }).world = true;
  decorator?.(g, p, w[W.ov], w[W.pot]);
  if (!w[W.youth] && !starIds?.(g).has(id)) backstory?.(g, p); // Starspieler haben ihre eigene Laufbahn
  return p;
}

// Ansicht für das Vereinsprofil (Wunsch Pascal: jeder Verein mit Kader): Weltspieler als
// Spielerobjekte, nur gelesen – gespeichert wird erst bei einer Verhandlung (materialize).
const previewCache = new WeakMap<Game, { key: string; map: Map<string, Player> }>();
/** Vorschau-Spieler (Profil ohne vollen Datensatz) für einen Weltspieler; volle Spieler direkt. */
export function worldPreviewPlayer(g: Game, id: string): Player | undefined {
  if (g.players[id]) return g.players[id];
  const yc = worldYouthClub(g, id);
  if (yc) return worldSquadPreview(g, yc, true).find((p) => p.id === id);
  const w = g.worldPool?.p.find((x) => x[W.id] === id);
  if (!w) return undefined;
  return worldSquadPreview(g, w[W.club], !!w[W.youth]).find((p) => p.id === id);
}

export function worldSquadPreview(g: Game, clubId: string, youth = false): Player[] {
  const pool = g.worldPool;
  if (!pool) return [];
  const key = `${pool.year}|${pool.p.length}|${g.calendar.currentDate.slice(0, 7)}`;
  let c = previewCache.get(g);
  if (!c || c.key !== key) { c = { key, map: new Map() }; previewCache.set(g, c); }
  const out: Player[] = [];
  for (const w of pool.p) {
    if (w[W.club] !== clubId || (!!w[W.youth]) !== youth) continue;
    const id = w[W.id];
    let p = g.players[id] ?? c.map.get(id);
    if (!p) { p = buildWorldPlayer(g, w); c.map.set(id, p); }
    out.push(p);
  }
  // Leihspieler der Spielerliga bei diesem Verein (game/aiLoansWorld.ts): volle Spieler ohne Kader.
  if (!youth && !g.clubs[clubId]) for (const p of Object.values(g.players)) if (p.loan && p.clubId === clubId) out.push(p);
  if (youth) {
    const country = worldClubInfo(g, clubId)?.country ?? 'Deutschland';
    for (const e of worldYouthOf(g, clubId)) {
      let p = g.players[e.id] ?? c.map.get(e.id);
      if (!p) { p = buildWorldPlayer(g, youthAsWP(g, e, country)); c.map.set(e.id, p); }
      out.push(p);
    }
  }
  return out.sort((a, b) => b.overall - a.overall);
}

const clubCache = new WeakMap<Game, { key: string; map: Map<string, WorldClubInfo> }>();
/** worldClubs mit Zwischenspeicher je Tag (für Profil-Prüfungen bei jedem Klick). */
export function worldClubInfo(g: Game, id: string): WorldClubInfo | undefined {
  const key = `${g.calendar.currentDate}|${Object.keys(g.euroClubs ?? {}).length}|${Object.keys(g.simClubs).length}`;
  let c = clubCache.get(g);
  if (!c || c.key !== key) { c = { key, map: worldClubs(g) }; clubCache.set(g, c); }
  return c.map.get(id);
}

/** Vollwertigen Weltspieler wieder entfernen (Verhandlung beendet, kein Wechsel). */
export function dropWorldPlayer(g: Game, id: string): void {
  const p = g.players[id] as (Player & { world?: boolean }) | undefined;
  if (p?.world && !isHumanClub(g, p.clubId) && !g.clubs[p.clubId]?.playerIds.includes(id)) delete g.players[id];
}

/** Wechsel vollzogen: Eintrag aus dem Weltpool nehmen. */
export function removeWorldEntry(g: Game, id: string): void {
  if (isWorldYouthId(id)) removeWorldYouth(g, id);
  else if (g.worldPool) {
    // Leistung (Runde 3): ein Durchgang statt zwei Filter; ohne Treffer bleibt die Liste, wie sie ist (gleicher Inhalt).
    const p = g.worldPool.p;
    let i = 0;
    while (i < p.length && p[i][W.id] !== id) i++;
    const gone: WP[] = [];
    let rest: WP[] | null = null;
    if (i < p.length) {
      rest = p.slice(0, i);
      for (; i < p.length; i++) { const w = p[i]; if (w[W.id] === id) gone.push(w); else rest.push(w); }
    }
    noteGone(g, gone);
    if (rest) g.worldPool.p = rest;
  }
  const p = g.players[id] as (Player & { world?: boolean }) | undefined;
  if (p) delete p.world;
}

/**
 * Weltspieler eines Vereins aus dem Pool nehmen (Verein bekommt einen vollen Kader, game/worldSquad.ts).
 * `kept` = als volle Spieler übernommen. Nicht übernommene Profis bis 33 wechseln zu einem Verein
 * desselben Landes mit dem kleinsten Kader (Wunsch Pascal: niemand wird gelöscht), Ältere beenden die Karriere.
 */
export function takeWorldSquad(g: Game, clubId: string, kept: Set<string>): void {
  const pool = g.worldPool;
  if (!pool) return;
  const clubs = worldClubs(g);
  const from = clubs.get(clubId);
  const size = new Map<string, number>();
  for (const w of pool.p) if (!w[W.youth]) size.set(w[W.club], (size.get(w[W.club]) ?? 0) + 1);
  const year = startYearOf(g);
  // Der Aufsteiger ist schon ein voller Verein (nicht mehr in `worldClubs`): Land aus den Stammdaten bzw. Heimat-Sim-Verein.
  const fromCountry = from?.country ?? g.euroClubs?.[clubId]?.country ?? (g.simClubs?.[clubId] || g.clubs[clubId] ? 'Deutschland' : undefined);
  const same = fromCountry ? [...clubs.values()].filter((c) => c.id !== clubId && c.country === fromCountry && !g.clubs[c.id]) : [];
  const gone: WP[] = [];
  const keep: WP[] = [];
  for (const w of pool.p) {
    if (w[W.club] !== clubId) { keep.push(w); continue; }
    if (kept.has(w[W.id])) continue;
    const cost = (c: WorldClubInfo) => (size.get(c.id) ?? 0) + Math.abs(c.level - (from?.level ?? 1)) * 6;
    const to = !w[W.youth] && year - w[W.born] <= 33 && same.length ? same.reduce((a, b) => (cost(b) < cost(a) ? b : a)) : undefined;
    if (!to) { gone.push(w); continue; }
    w[W.club] = to.id; clearShirt(w);
    size.set(to.id, (size.get(to.id) ?? 0) + 1);
    keep.push(w);
  }
  noteGone(g, gone);
  pool.p = keep;
  if (pool.bn) for (const w of gone) delete pool.bn[w[W.id]];
}

/** Spieler, der ins Ausland verkauft wird, bleibt als Weltspieler erhalten (Rückkauf möglich). Rückgabe: neue ID. */
export function addSoldAbroad(g: Game, p: Player, clubId: string): string | null {
  const pool = g.worldPool;
  if (!pool || !worldClubs(g).has(clubId)) return null;
  const id = `wp${(pool.next++).toString(36)}`;
  const born = Number(p.dateOfBirth.slice(0, 4)) || startYearOf(g) - p.age;
  const pot = Math.max(p.overall, p.development ? unfoldedPotential(p) : p.overall);
  pool.p.push([id, clubId, p.firstName, p.lastName, p.nationality || 'GER', p.face ?? 'mitteleuropa', born,
    p.naturalPosition, p.overall, pot, p.preferredFoot === 'left' ? 1 : p.preferredFoot === 'both' ? 2 : 0, p.height, 0]);
  setPoolBirthName(pool, id, p.birthName);
  numberWorldPool(pool, startYearOf(g), clubId);
  return id;
}
