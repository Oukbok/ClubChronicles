// =============================================================================
// JUGEND DER WELTVEREINE (Wunsch Pascal: „ausländische Vereine bekommen echte,
// aber speicherschonende Jugendmannschaften“)
// -----------------------------------------------------------------------------
// Jeder Verein ohne vollen Kader (game/worldPool.ts `worldClubs`: Auslandsvereine
// der Hintergrund-Welt, deutsche Sim-Vereine ab der 2. Liga) hat eine U19 und eine
// U17 (Größen/Regeln data/worldYouthRules.ts). Ersetzt die früheren drei Jugend-
// lichen je Weltkader; alte Jugend-Tupel im Weltpool laufen mit 19 aus.
//
// SPEICHER: je Spieler drei Zahlen im optionalen `g.worldYouth.c[verein]` –
//   laufende Nummer n (ID `wy<n base36>`), Geburtsjahr − 1900, Position·10000 +
//   Stärke·100 + Potenzial. Name, Gesicht, Herkunft, Fuß und Größe entstehen fest
//   aus n, Land und Jahrgang (`identity`), Nation je Jahr wie bei Weltspielern.
//   Feste Identität (Starspieler) nur im kleinen Feld `x`.
// SAISONWECHSEL (`worldYouthSeason` aus worldPoolSeason, Jahrgang 1. Juli):
//   Entwicklung → Abwerbung großer Talente durch die großen Vereine des Landes →
//   19-Jährige rücken in den Profikader auf (neuer Weltspieler `wp…`, Bericht und
//   Beobachtung ziehen mit) oder gehen, Starspieler auch früher → Abgänge →
//   neuer Jahrgang (15-Jährige) nach Jugendqualität (Ruf/Stärke, Land/Epoche,
//   fester Akademie-Ruf je Verein).
// SCHNITTSTELLEN (auch für die Starspieler, game/legendsGame.ts): worldYouthOf,
//   addWorldYouth (feste Identität), moveWorldYouth, promoteWorldYouth,
//   setWorldYouthValues, promotedId, worldYouthTeam.
// =============================================================================
import { POT_CAP, youngTop } from '../engine/talent';
import { ORIGINS, pickOrigin, type Origin } from '../data/origins';
import { isEraNation, landNation, natAt } from '../data/nationEras';
import { nameAndFace } from '../data/ethnicity';
import { youthTeamSizes, youthTradition } from '../data/worldYouthRules';
import { COUNTRY_BY_CC, COUNTRY_BY_KEY } from '../data/world/countries';
import { LEAGUE_DEFS } from '../data/world/leagues';
import type { Position } from '../types';
import type { Game } from './state';
import { foreignOrigin, homeOriginOf, setPoolBirthName, worldValue, WP_FIELD as W, type WorldClubInfo, type WorldPool, type WP } from './worldPool';
import { personOf } from './person';

export interface WorldYouth {
  v: 1;
  /** Saison (Startjahr) des letzten Saisonwechsels. */
  year: number;
  next: number;
  /** Verein → flach je Spieler [n, Geburtsjahr − 1900, Position·10000 + Stärke·100 + Potenzial]. */
  c: Record<string, number[]>;
  /** Feste Identität (Starspieler): n → [Vorname, Nachname, Nation, Gesicht]. */
  x?: Record<string, [string, string, string, string]>;
  /** Aufgerückte Spieler mit fester Identität: alte ID → neue Weltspieler-ID (für game/legendsGame.ts). */
  pm?: Record<string, string>;
  /** Übernommene Jugend eines vollen Kaders (game/youthCarry.ts): n → [Vorname, Nachname, Nation, Gesicht, Fuß, Größe].
   *  Anders als `x` kein Starspieler (darf wie jeder gehen). */
  f?: Record<string, [string, string, string, string, number, number]>;
  /** Unter 15-Jährige eines früheren vollen Kaders (Format wie `c`; nirgends angezeigt, mit 15 in `c`). */
  k?: Record<string, number[]>;
}

export interface YouthEntry { id: string; n: number; club: string; born: number; pos: Position; ov: number; pot: number }
export type YouthTeam = 'U19' | 'U17';

const POS: Position[] = ['TW', 'LIB', 'IV', 'RV', 'LV', 'DM', 'ZM', 'RM', 'LM', 'OM', 'RA', 'LA', 'HS', 'MS'];
const POS_W: [Position, number][] = [['TW', 2], ['IV', 3], ['RV', 1.2], ['LV', 1.2], ['DM', 1.2], ['ZM', 2], ['OM', 1.2], ['RA', 1], ['LA', 1], ['MS', 2]];
const POS_SUM = POS_W.reduce((s, [, w]) => s + w, 0);
const EAST = new Set(['Sowjetunion', 'Polen', 'Ungarn', 'Tschechoslowakei', 'Rumaenien', 'Bulgarien', 'Albanien', 'Jugoslawien', 'DDR']);
const STRIDE = 3;
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const softTop = (v: number) => Math.min(POT_CAP, v > 86 ? 86 + (v - 86) * 0.6 : v);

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

/** Starspieler unter den Jugendlichen (game/legendsGame.ts): rücken mit 19 immer auf, gehen nie vorher. Feste Bindung beim Laden des Moduls. */
let starYouth: ((g: Game, id: string) => boolean) | null = null;
export function setStarYouthCheck(f: (g: Game, id: string) => boolean): void { starYouth = f; }

export const YOUTH_ID = 'wy';
export const isWorldYouthId = (id: string | null | undefined): boolean => !!id && id.startsWith(YOUTH_ID);
export const youthIdOf = (n: number) => `${YOUTH_ID}${n.toString(36)}`;
const nOf = (id: string) => parseInt(id.slice(YOUTH_ID.length), 36);
const pack = (pos: Position, ov: number, pot: number) => Math.max(0, POS.indexOf(pos)) * 10000 + clamp(Math.round(ov), 1, 99) * 100 + clamp(Math.round(pot), 1, 99);

/** Mannschaft nach Alter (Saisonjahr − Geburtsjahr). */
export const worldYouthTeam = (age: number): YouthTeam => (age >= 17 ? 'U19' : 'U17');

// Änderungszähler je Bestand (Schlüssel für Zwischenspeicher; WeakMap = kein Modul-Zustand zum Zurücksetzen).
const revs = new WeakMap<WorldYouth, number>();
const bump = (ys: WorldYouth) => revs.set(ys, (revs.get(ys) ?? 0) + 1);
export const worldYouthRev = (g: Game): string => (g.worldYouth ? `${g.worldYouth.year}.${g.worldYouth.next}.${revs.get(g.worldYouth) ?? 0}` : '-');

// -----------------------------------------------------------------------------
// Identität (fest aus Nummer, Land, Jahrgang)
// -----------------------------------------------------------------------------
interface Ident { o: Origin | null; nat0: string; foot: number; height: number; country: string; born: number; nm?: { first: string; last: string; face: string; bn?: string }; /** Nation folgt den Staaten der Zeit (übernommene Jugend) */ era?: boolean }
const idents = new WeakMap<WorldYouth, Map<number, Ident>>();

function youthOrigin(country: string, born: number, r: () => number): Origin {
  const y = born + 15;
  if (country === 'Deutschland') return pickOrigin(y, r, false);
  const home = homeOriginOf(country);
  if (EAST.has(country) && y < 1990) return home;
  const t = clamp((y - 1975) / 50, 0, 1);
  return r() < 0.02 + 0.16 * t * t ? foreignOrigin(home, r) : home;
}

// Herkunft/Fuß/Größe sofort (billig), Name und Gesicht erst bei Bedarf (`namesOf`): der Spielerpool
// legt Zeilen für alle Jugendspieler an, zeigt aber nur wenige Namen.
function identity(ys: WorldYouth, country: string, n: number, born: number, pos: Position): Ident {
  let m = idents.get(ys);
  if (!m) { m = new Map(); idents.set(ys, m); }
  const hit = m.get(n);
  if (hit) return hit;
  const b = rng(hash(`wyb|${n}`));
  const foot = b() < 0.72 ? 0 : b() < 0.85 ? 1 : 2;
  const height = pos === 'TW' ? 180 + Math.floor(b() * 14) : 165 + Math.floor(b() * 24);
  const fixed = ys.x?.[n], kept = ys.f?.[n];
  const id: Ident = kept
    ? { o: null, nat0: kept[2], foot: kept[4], height: kept[5], country, born, era: true, nm: { first: kept[0], last: kept[1], face: kept[3] } }
    : fixed
    ? { o: null, nat0: fixed[2], foot, height, country, born, nm: { first: fixed[0], last: fixed[1], face: fixed[3] } }
    : (() => { const o = youthOrigin(country, born, rng(hash(`wy|${n}|${country}|${born}`))); return { o, nat0: o.nationality, foot, height, country, born }; })();
  m.set(n, id);
  return id;
}

function namesOf(id: Ident, n: number): { first: string; last: string; face: string; bn?: string } {
  if (id.nm) return id.nm;
  const r = rng(hash(`wy|${n}|${id.country}|${id.born}`));
  const o = youthOrigin(id.country, id.born, r); // gleiche Zufallsfolge wie in `identity`
  const nf = nameAndFace(o, r, id.born, youthIdOf(n));
  return (id.nm = { first: nf.firstName, last: nf.lastName, face: nf.face, ...(nf.birthName ? { bn: nf.birthName } : {}) });
}

function natOf(id: Ident, country: string, year: number, key: string): string {
  if (!id.o) return id.era && isEraNation(id.nat0) ? natAt(id.nat0, year, key) : id.nat0;
  const o = id.o;
  if (!isEraNation(o.nationality)) return o.nationality;
  return (o === homeOriginOf(country) ? landNation(country, year, o.nationality) : null) ?? natAt(o.nationality, year, key);
}

// -----------------------------------------------------------------------------
// Lesen
// -----------------------------------------------------------------------------
function decode(club: string, a: number[], i: number): YouthEntry {
  const n = a[i], born = a[i + 1] + 1900, p = a[i + 2];
  return { id: youthIdOf(n), n, club, born, pos: POS[Math.floor(p / 10000)] ?? 'ZM', ov: Math.floor(p / 100) % 100, pot: p % 100 };
}

/** Alle Jugendspieler eines Weltvereins (neu erzeugte Objekte – Änderungen über setWorldYouthValues). */
export function worldYouthOf(g: Game, clubId: string): YouthEntry[] {
  const a = g.worldYouth?.c[clubId];
  if (!a) return [];
  const out: YouthEntry[] = [];
  for (let i = 0; i < a.length; i += STRIDE) out.push(decode(clubId, a, i));
  return out;
}

const indexCache = new WeakMap<WorldYouth, { rev: number; map: Map<string, string> }>();
/** Verein eines Jugendspielers (schnell, je Änderung neu aufgebaut). */
export function worldYouthClub(g: Game, id: string): string | undefined {
  const ys = g.worldYouth;
  if (!ys || !isWorldYouthId(id)) return undefined;
  const rev = revs.get(ys) ?? 0;
  let c = indexCache.get(ys);
  if (!c || c.rev !== rev) {
    const map = new Map<string, string>();
    for (const [club, a] of Object.entries(ys.c)) for (let i = 0; i < a.length; i += STRIDE) map.set(youthIdOf(a[i]), club);
    c = { rev, map }; indexCache.set(ys, c);
  }
  return c.map.get(id);
}

export function worldYouthEntry(g: Game, id: string): YouthEntry | undefined {
  const club = worldYouthClub(g, id);
  const a = club ? g.worldYouth!.c[club] : undefined;
  if (!a) return undefined;
  const n = nOf(id);
  for (let i = 0; i < a.length; i += STRIDE) if (a[i] === n) return decode(club!, a, i);
  return undefined;
}

/**
 * Jugendspieler als Weltspieler-Tupel (nur Ansicht; Jugend-Feld 1 = U19, 2 = U17). Damit funktionieren
 * Profil, Verhandlung (`materializeWorldPlayer`) und Kenntnis wie bei jedem Weltspieler.
 */
export function youthAsWP(g: Game, e: YouthEntry, country: string, year = Number(g.calendar.currentDate.slice(0, 4))): WP {
  const ys = g.worldYouth!;
  const id = identity(ys, country, e.n, e.born, e.pos);
  const season = Number((g.season ?? '1975').slice(0, 4)) || year;
  const nm = namesOf(id, e.n);
  if (nm.bn && g.worldPool) setPoolBirthName(g.worldPool, e.id, nm.bn); // Spitzname: bürgerlicher Name fürs Profil
  return [e.id, e.club, nm.first, nm.last, natOf(id, country, Math.max(year, season), e.id), nm.face, e.born, e.pos, e.ov, e.pot, id.foot, id.height, worldYouthTeam(season - e.born) === 'U19' ? 1 : 2];
}

// -----------------------------------------------------------------------------
// Erzeugen
// -----------------------------------------------------------------------------
function pickPos(r: () => number): Position {
  let x = r() * POS_SUM;
  for (const [p, w] of POS_W) { x -= w; if (x <= 0) return p; }
  return 'ZM';
}

/** Jugendqualität des Vereins (−1 … 1,2): Stärke/Ruf, Land/Epoche, fester Akademie-Ruf. */
export function youthQuality(club: WorldClubInfo, year: number): number {
  const fame = hash(`${club.id}|akademie`) / 4294967296;
  const acad = fame > 0.86 ? 0.6 : fame < 0.14 ? -0.4 : 0;
  return clamp(youthTradition(club.country, year) * 0.6 + acad + (club.strength - 70) / 40, -1, 1.2);
}

function makeEntry(ys: WorldYouth, club: WorldClubInfo, age: number, year: number, r: () => number): number[] {
  const q = youthQuality(club, year);
  const S = club.strength;
  const ov = clamp(Math.round(S - 17 - (18 - age) * 4 + q * 3 + (r() - 0.5) * 9), 20, youngTop(age) - 2);
  let head = age <= 15 ? 14 + r() * 14 : age === 16 ? 12 + r() * 12 : age === 17 ? 9 + r() * 11 : 6 + r() * 9;
  head += q * 3;
  if (r() < 0.05 + 0.05 * Math.max(0, q)) head += 8 + r() * 8; // großes Talent
  const pot = Math.round(clamp(softTop(ov + head), ov, POT_CAP));
  const n = ys.next++;
  return [n, year - age - 1900, pack(pickPos(r), ov, pot)];
}

/** Mannschaften eines Vereins auf Sollgröße bringen (`fresh` = neuer Verein: alle Jahrgänge). */
function fillClub(ys: WorldYouth, club: WorldClubInfo, year: number, fresh: boolean): void {
  const r = rng(hash(`${club.id}|wy|${year}|${ys.next}`));
  const a = (ys.c[club.id] ??= []);
  const size = youthTeamSizes(club.level);
  let u19 = 0, u17 = 0;
  for (let i = 0; i < a.length; i += STRIDE) { const age = year - (a[i + 1] + 1900); if (age >= 17) u19++; else u17++; }
  while (u17 < size.u17) { a.push(...makeEntry(ys, club, fresh ? 15 + (u17 % 2) : 15, year, r)); u17++; }
  while (u19 < size.u19) { a.push(...makeEntry(ys, club, fresh || !size.u17 ? 17 + (u19 % 2) : 17, year, r)); u19++; }
}

/**
 * Ersatzverein für einen Verein, der aus der Welt fällt (Abstieg unter die simulierten Ebenen):
 * ein Verein desselben Landes auf der untersten simulierten Ebene mit den wenigsten Spielern
 * (Wunsch Pascal: niemand wird gelöscht). Land unbekannt = keiner.
 */
/** Alte und neue Ortsnamen gleichsetzen (Wilna = Vilnius, Alma-Ata = Almaty, Titograd = Podgorica …). */
const CITY_ALIAS: Record<string, string> = { 'Wilna': 'Vilnius', 'Alma-Ata': 'Almaty', 'Titograd': 'Podgorica', 'Kosovska Mitrovica': 'Mitrovica', 'Priština': 'Pristina' };
const cityKey = (c: string | undefined) => (c ? CITY_ALIAS[c] ?? c : '');

export function fallbackClub(g: Game, clubs: Map<string, WorldClubInfo>, cid: string, load: (id: string) => number): WorldClubInfo | undefined {
  // Volle Kader des Heimatlandes (Aufsteiger in die Spielerliga ohne Übernahme seiner Weltspieler) zählen wie Heimat-Sim-Vereine.
  const full = !!g.clubs[cid] && !g.euroClubs?.[cid];
  const sim = g.simClubs?.[cid];
  const country = sim ? (sim.tier >= 100 ? undefined : 'Deutschland') : full ? 'Deutschland' : g.euroClubs?.[cid]?.country;
  if (!country) return undefined;
  // Aufgelöster Staat (Sowjetunion, Jugoslawien, Tschechoslowakei): Vereine der Nachfolgestaaten – aus den Weltdaten
  // und den 1. Ligen aller Länder (data/world/leagues `prev`, z. B. Georgien, Belarus, Slowenien).
  const heirs = (COUNTRY_BY_KEY[country]?.successors ?? []).map((cc) => COUNTRY_BY_CC[cc]?.key).filter((k): k is string => !!k);
  if (COUNTRY_BY_KEY[country]?.to != null) for (const d of LEAGUE_DEFS) if (d.prev === country) heirs.push(d.key);
  const lands = new Set([country, ...heirs]);
  // Zuerst ein Verein derselben Stadt in einem Nachfolgestaat (Tiflis → Georgien, Kiew → Ukraine), höchste Ebene, stärkster.
  if (heirs.length) {
    const city = cityKey(g.euroClubs?.[cid]?.city);
    let same: WorldClubInfo | undefined;
    if (city) for (const c of clubs.values()) {
      if (!heirs.includes(c.country) || cityKey(c.city) !== city) continue;
      if (!same || c.level < same.level || (c.level === same.level && c.strength > same.strength)) same = c;
    }
    if (same) return same;
  }
  let best: WorldClubInfo | undefined;
  for (const c of clubs.values()) {
    if (!lands.has(c.country) || (country === 'Deutschland' && !!g.simClubs?.[c.id] !== !!(sim || full))) continue;
    if (!best || c.level > best.level || (c.level === best.level && load(c.id) < load(best.id))) best = c;
  }
  return best;
}

/** Bestand anlegen bzw. mit den Vereinen abgleichen (neue Vereine bekommen Mannschaften, weggefallene geben sie an einen Ersatzverein ab). */
export function syncWorldYouth(g: Game, clubs: Map<string, WorldClubInfo>, year: number): WorldYouth {
  let ys = g.worldYouth;
  if (!ys || ys.v !== 1) ys = g.worldYouth = { v: 1, year, next: 1, c: {} };
  let changed = false;
  // Weg nur, wenn der Verein weder Weltverein noch Sim-Verein ohne vollen Kader ist (DDR-Ligen/-Pool ohne
  // Weltspieler: die Jugend wartet dort, bis der Verein wieder einen vollen Kader hat – game/youthCarry.ts).
  const parked = (id: string) => clubs.has(id) || (!!g.simClubs?.[id] && !g.clubs?.[id]);
  const drop = (m: Record<string, number[]>, id: string) => { for (let i = 0; i < m[id].length; i += STRIDE) if (ys!.f?.[m[id][i]]) delete ys!.f[m[id][i]]; delete m[id]; changed = true; };
  for (const id of Object.keys(ys.c)) {
    if (parked(id)) continue;
    // Feste Identitäten (Starspieler `x`, Jugend abgestiegener Vereine `f`) ziehen zu einem Ersatzverein des Landes (Wunsch Pascal: niemand wird gelöscht).
    const a = ys.c[id], keep: number[] = [];
    const fixed = (n: number) => !!ys!.x?.[n] || !!ys!.f?.[n] || !!starYouth?.(g, youthIdOf(n));
    for (let i = 0; i < a.length; i += STRIDE) if (fixed(a[i])) keep.push(a[i], a[i + 1], a[i + 2]);
    const to = keep.length ? fallbackClub(g, clubs, id, (c) => (ys!.c[c]?.length ?? 0) / STRIDE) : undefined;
    if (to) { (ys.c[to.id] ??= []).push(...keep); ys.c[id] = a.filter((_, j) => !fixed(a[j - (j % STRIDE)])); }
    drop(ys.c, id);
  }
  for (const id of Object.keys(ys.k ?? {})) if (!parked(id)) drop(ys.k!, id);
  for (const c of clubs.values()) if (!ys.c[c.id]) { fillClub(ys, c, year, true); changed = true; }
  if (changed) bump(ys);
  return ys;
}

// -----------------------------------------------------------------------------
// Ändern (Schnittstellen)
// -----------------------------------------------------------------------------
function locate(g: Game, id: string): { a: number[]; i: number; club: string } | null {
  const club = worldYouthClub(g, id);
  const a = club ? g.worldYouth!.c[club] : undefined;
  if (!a) return null;
  const n = nOf(id);
  for (let i = 0; i < a.length; i += STRIDE) if (a[i] === n) return { a, i, club: club! };
  return null;
}

/** Jugendspieler aus dem Bestand nehmen (Wechsel, Abgang). */
export function removeWorldYouth(g: Game, id: string): boolean {
  const l = locate(g, id);
  if (!l) return false;
  const [n] = l.a.splice(l.i, STRIDE);
  if (g.worldYouth!.f?.[n]) delete g.worldYouth!.f[n];
  bump(g.worldYouth!);
  return true;
}

/** Stärke/Potenzial setzen (z. B. Starspieler). */
export function setWorldYouthValues(g: Game, id: string, v: { ov?: number; pot?: number }): boolean {
  const l = locate(g, id);
  if (!l) return false;
  const e = decode(l.club, l.a, l.i);
  const ov = v.ov ?? e.ov, pot = Math.max(ov, v.pot ?? e.pot);
  l.a[l.i + 2] = pack(e.pos, ov, pot);
  bump(g.worldYouth!);
  return true;
}

/** Jugendspieler zu einem anderen Weltverein (Abwerbung). */
export function moveWorldYouth(g: Game, id: string, toClub: string): boolean {
  const ys = g.worldYouth;
  const l = locate(g, id);
  if (!ys || !l || l.club === toClub) return false;
  const row = l.a.splice(l.i, STRIDE);
  (ys.c[toClub] ??= []).push(...row);
  bump(ys);
  return true;
}

export interface YouthSpec { born: number; pos: Position; ov: number; pot: number; first?: string; last?: string; nat?: string; face?: string }
/** Jugendspieler anlegen (Starspieler mit fester Identität: Vorname, Nachname, Nation, Gesicht). Rückgabe: ID. */
export function addWorldYouth(g: Game, clubId: string, s: YouthSpec): string | null {
  const ys = g.worldYouth;
  if (!ys) return null;
  const n = ys.next++;
  (ys.c[clubId] ??= []).push(n, s.born - 1900, pack(s.pos, s.ov, Math.max(s.ov, s.pot)));
  if (s.first && s.last) (ys.x ??= {})[n] = [s.first, s.last, s.nat ?? 'GER', s.face ?? 'mitteleuropa'];
  bump(ys);
  return youthIdOf(n);
}

// --- Übergang Sim-Verein ↔ voller Kader (game/youthCarry.ts) ---
/** Unter 15-Jährige eines Vereins (nur aus einem früheren vollen Kader). */
export function worldYouthKids(g: Game, clubId: string): YouthEntry[] {
  const a = g.worldYouth?.k?.[clubId];
  const out: YouthEntry[] = [];
  if (a) for (let i = 0; i < a.length; i += STRIDE) out.push(decode(clubId, a, i));
  return out;
}

export interface CarriedYouth { e: YouthEntry; w: WP; star: boolean }
/** Ganze Jugend eines Vereins (U19/U17 + unter 15) herausnehmen – als Tupel mit Name/Gesicht/Nation. */
export function detachClubYouth(g: Game, clubId: string, country: string): CarriedYouth[] {
  const ys = g.worldYouth;
  if (!ys) return [];
  const out: CarriedYouth[] = [];
  for (const e of [...worldYouthOf(g, clubId), ...worldYouthKids(g, clubId)]) {
    out.push({ e, w: youthAsWP(g, e, country), star: !!ys.x?.[e.n] || !!starYouth?.(g, e.id) });
    if (ys.f?.[e.n]) delete ys.f[e.n];
  }
  delete ys.c[clubId];
  if (ys.k) delete ys.k[clubId];
  if (out.length) bump(ys);
  return out;
}

export interface KeptYouth { born: number; pos: Position; ov: number; pot: number; first: string; last: string; nat: string; face: string; foot: number; height: number }
/** Jugendspieler eines vollen Kaders übernehmen (Identität fest in `f`; unter 15 in `k`). Rückgabe: neue ID. */
export function addKeptYouth(g: Game, clubId: string, s: KeptYouth): string | null {
  const ys = g.worldYouth;
  if (!ys) return null;
  const n = ys.next++;
  const kid = ys.year - s.born < 15;
  const m = kid ? (ys.k ??= {}) : ys.c;
  (m[clubId] ??= []).push(n, s.born - 1900, pack(s.pos, s.ov, Math.max(s.ov, s.pot)));
  (ys.f ??= {})[n] = [s.first, s.last, s.nat, s.face, s.foot, s.height];
  bump(ys);
  return youthIdOf(n);
}

/** Saisonwechsel der unter 15-Jährigen: Wachstum (wie in der Akademie gut 3–4 Punkte im Jahr), mit 15 in die U17. */
function kidsSeason(ys: WorldYouth, year: number, steps: number, r: () => number): void {
  for (const [cid, a] of Object.entries(ys.k ?? {})) {
    const stay: number[] = [];
    for (let i = 0; i < a.length; i += STRIDE) {
      const born = a[i + 1] + 1900, p = a[i + 2];
      let ov = Math.floor(p / 100) % 100;
      const pot = p % 100;
      for (let s = steps - 1; s >= 0; s--) ov = Math.round(clamp(ov + 3 + r() * 1.5, 1, Math.min(pot, youngTop(year - born - s) - 1)));
      const row = [a[i], a[i + 1], Math.floor(p / 10000) * 10000 + ov * 100 + Math.max(ov, pot)];
      if (year - born >= 15) (ys.c[cid] ??= []).push(...row); else stay.push(...row);
    }
    if (stay.length) ys.k![cid] = stay; else delete ys.k![cid];
  }
}

/** Neue ID eines aufgerückten Spielers mit fester Identität (sonst undefined). */
export const promotedId = (g: Game, id: string): string | undefined => g.worldYouth?.pm?.[id];

/** Verweise (Scouting-Bericht, Beobachtungslisten, laufende/wartende Scouting-Aufträge, Sichtungs-Protokoll)
 *  von einer alten auf die neue Spieler-ID übertragen. */
export function carryRefs(g: Game, from: string, to: string): void {
  const s = personOf(g).scouting;
  const rep = s?.reports[from];
  if (rep) { s!.reports[to] = rep; delete s!.reports[from]; }
  for (const j of s?.jobs ?? []) if (j.id === from) j.id = to;
  for (const q of s?.queue ?? []) if (q.id === from) q.id = to;
  for (const d of s?.youthLog ?? []) { const i = d.top.indexOf(from); if (i >= 0) d.top[i] = to; }
  for (const l of personOf(g).watchLists ?? []) { const i = l.ids.indexOf(from); if (i >= 0) l.ids[i] = to; }
}

/** Jugendspieler in den Profikader seines Vereins (neuer Weltspieler im Pool). Rückgabe: neue ID. */
export function promoteWorldYouth(g: Game, pool: WorldPool, id: string, country: string): string | null {
  const e = worldYouthEntry(g, id);
  if (!e) return null;
  const w = youthAsWP(g, e, country);
  const nid = `wp${(pool.next++).toString(36)}`;
  w[W.id] = nid; w[W.youth] = 0;
  pool.p.push(w);
  carryRefs(g, id, nid);
  const ys = g.worldYouth!;
  if (ys.x?.[e.n]) { (ys.pm ??= {})[id] = nid; delete ys.x[e.n]; }
  removeWorldYouth(g, id);
  return nid;
}

// -----------------------------------------------------------------------------
// Saisonwechsel
// -----------------------------------------------------------------------------
/**
 * Jugend eines Saisonwechsels (aus worldPoolSeason nach den Karriereenden): Entwicklung, Abwerbung,
 * Aufrücken/Abgang der 19-Jährigen, Abgänge, neuer Jahrgang. Rückgabe: Zahl der Aufgerückten.
 */
export function worldYouthSeason(g: Game, pool: WorldPool, clubs: Map<string, WorldClubInfo>, year: number): number {
  const ys = syncWorldYouth(g, clubs, year);
  if (ys.year >= year) return 0;
  const steps = Math.min(3, year - ys.year);
  ys.year = year;
  const r = rng(hash(`wyouth|${year}`));
  // 1. Entwicklung
  for (const a of Object.values(ys.c)) {
    // Die zwei größten Talente ab 15 trainieren bei den Profis mit (game/youthProTrainingAi.ts):
    // etwas schnellere Entwicklung, gleiche Grenzen. Keine zusätzlichen Zufallszahlen.
    const pro = proTrainingPicks(a, year);
    for (let i = 0; i < a.length; i += STRIDE) {
      const age0 = year - (a[i + 1] + 1900);
      let p = a[i + 2];
      const pos = Math.floor(p / 10000);
      let ov = Math.floor(p / 100) % 100, pot = p % 100;
      for (let s = steps - 1; s >= 0; s--) {
        const age = age0 - s;
        const d0 = (pot - ov) * (0.22 + r() * 0.28) + (r() - 0.4) * 2.5;
        const d = d0 > 0 && pro.has(i) ? d0 * WORLD_PRO_TRAINING : d0;
        ov = Math.round(clamp(ov + d, Math.min(20, ov), Math.min(pot, youngTop(age) - 1)));
        if (r() < 0.1) pot = Math.round(clamp(pot + (r() - 0.5) * 6, ov, Math.max(POT_CAP, pot))); // Spätstarter/Stillstand (Starspieler über dem Deckel behalten ihn)
      }
      p = pos * 10000 + ov * 100 + Math.max(ov, pot);
      a[i + 2] = p;
    }
  }
  // 1b. Unter 15-Jährige eines früheren vollen Kaders (game/youthCarry.ts): wachsen, mit 15 in die U17.
  kidsSeason(ys, year, steps, r);
  // 1c. Vereine ohne Weltkader (DDR-Ligen/-Pool): kein Profikader zum Aufrücken – mit 19 gehen sie.
  for (const [cid, a] of Object.entries(ys.c)) {
    if (clubs.has(cid)) continue;
    const keep: number[] = [];
    for (let i = 0; i < a.length; i += STRIDE) if (year - (a[i + 1] + 1900) < 19) keep.push(a[i], a[i + 1], a[i + 2]);
    if (keep.length !== a.length) ys.c[cid] = keep;
  }
  // 2. Abwerbung: die großen Vereine eines Landes holen die größten Talente kleinerer Vereine
  const byCountry = new Map<string, WorldClubInfo[]>();
  for (const c of clubs.values()) { const l = byCountry.get(c.country); if (l) l.push(c); else byCountry.set(c.country, [c]); }
  for (const list of byCountry.values()) {
    const big = list.filter((c) => c.level === 1).sort((a, b) => b.strength - a.strength).slice(0, 3);
    if (!big.length) continue;
    const top = big[big.length - 1].strength;
    for (const c of list) {
      const a = ys.c[c.id];
      if (!a || big.includes(c) || c.strength > top - 6) continue;
      const keep: number[] = [];
      for (let i = 0; i < a.length; i += STRIDE) {
        const pot = a[i + 2] % 100;
        const to = pot >= top - 2 && r() < 0.3 ? big[Math.floor(r() * big.length)] : undefined;
        const dest = to ? (ys.c[to.id] ??= []) : undefined;
        // Großer Verein nimmt nur, wo noch Platz für ein weiteres Ausnahmetalent ist (höchstens drei je Jugend).
        let gems = 0;
        if (dest) for (let j = 0; j < dest.length; j += STRIDE) if (dest[j + 2] % 100 >= top - 2) gems++;
        if (dest && gems < 3 && dest.length / STRIDE < youthTeamSizes(1).u19 + youthTeamSizes(1).u17 + 4) dest.push(a[i], a[i + 1], a[i + 2]);
        else keep.push(a[i], a[i + 1], a[i + 2]);
      }
      if (keep.length !== a.length) ys.c[c.id] = keep;
    }
  }
  // 3. Aufrücken / Abgang (je Verein direkt auf dem Feld – keine Suche über alle Vereine)
  const pros = new Map<string, number>();
  for (const w of pool.p) if (!w[W.youth]) pros.set(w[W.club], (pros.get(w[W.club]) ?? 0) + 1);
  let promoted = 0;
  for (const c of clubs.values()) {
    const a = ys.c[c.id];
    if (!a) continue;
    const list: { e: YouthEntry; age: number }[] = [];
    for (let i = 0; i < a.length; i += STRIDE) { const e = decode(c.id, a, i); list.push({ e, age: year - e.born }); }
    const S = c.strength;
    const ready = list.filter((x) => x.age >= 19 || (x.age === 18 && x.e.ov >= S - 8) || (x.age === 17 && x.e.ov >= S - 4))
      .sort((x, y) => (y.e.ov + y.e.pot) - (x.e.ov + x.e.pot) || x.e.n - y.e.n);
    // Platz im Kader (nach den Karriereenden, Soll 23); große Talente immer.
    let room = Math.max(1, 23 - (pros.get(c.id) ?? 0));
    const out = new Set<number>();
    for (const x of ready) {
      const good = x.e.ov >= S - 16 || (x.e.pot >= S - 4 && x.e.ov >= S - 24);
      const star = x.e.ov >= S - 8 || x.e.pot >= S + 2;
      // Starspieler (feste Identität bzw. von game/legendsGame.ts gemeldet): rückt mit 19 immer auf, verschwindet nie.
      const keep = !!ys.x?.[x.e.n] || !!starYouth?.(g, x.e.id);
      const fixed = keep && x.age >= 19;
      if ((good && (room > 0 || star)) || fixed) {
        const w = youthAsWP(g, x.e, c.country);
        const nid = `wp${(pool.next++).toString(36)}`;
        w[W.id] = nid; w[W.youth] = 0;
        pool.p.push(w);
        carryRefs(g, x.e.id, nid);
        if (keep) (ys.pm ??= {})[x.e.id] = nid;
        if (ys.x?.[x.e.n]) delete ys.x[x.e.n];
        out.add(x.e.n); room--; promoted++;
      } else if (x.age >= 19) out.add(x.e.n);
    }
    // 4. Abgänge (Schule, Beruf, anderer Verein) – nie Spieler mit fester Identität
    for (const x of list) if (x.age < 19 && !out.has(x.e.n) && r() < 0.05 && !ys.x?.[x.e.n] && !starYouth?.(g, x.e.id)) out.add(x.e.n);
    if (out.size) {
      for (const n of out) if (ys.f?.[n]) delete ys.f[n];
      const keep: number[] = [];
      for (let i = 0; i < a.length; i += STRIDE) if (!out.has(a[i])) keep.push(a[i], a[i + 1], a[i + 2]);
      ys.c[c.id] = keep;
    }
    // 5. Neuer Jahrgang
    fillClub(ys, c, year, false);
  }
  bump(ys);
  return promoted;
}

/** Zuschlag auf den Jahresschritt der Mittrainierenden (Weltvereine, vereinfacht). */
export const WORLD_PRO_TRAINING = 1.08;
/** Feldindex der zwei größten Talente (Potenzial, dann Stärke) ab 15 Jahren. */
function proTrainingPicks(a: number[], year: number): Set<number> {
  const c: [number, number][] = [];
  for (let i = 0; i < a.length; i += STRIDE) if (year - (a[i + 1] + 1900) >= 15) c.push([i, (a[i + 2] % 100) * 100 + Math.floor(a[i + 2] / 100) % 100]);
  c.sort((x, y) => y[1] - x[1] || x[0] - y[0]);
  return new Set(c.slice(0, 2).map((x) => x[0]));
}

// -----------------------------------------------------------------------------
// Spielerpool (game/playerPool.ts `poolRows`)
// -----------------------------------------------------------------------------
/** Zeilen aller Jugendspieler der Weltvereine an `rows` anhängen (Art 'world', Jugend). */
type Row = import('./playerPool').PoolRow;
const rowCache = new WeakMap<WorldYouth, { key: string; rows: Row[] }>();
export function worldYouthPoolRows(g: Game, clubs: Map<string, WorldClubInfo>, year: number, rows: Row[]): void {
  for (const r of youthRowsCached(g, clubs, year)) rows.push(r);
}

function youthRowsCached(g: Game, clubs: Map<string, WorldClubInfo>, year: number): Row[] {
  const ys = g.worldYouth;
  if (!ys) return [];
  const season = Number(g.season.slice(0, 4)) || year;
  // Zeilen ändern sich nur mit dem Bestand bzw. dem Jahr (Nation, Marktwert) – nicht täglich neu bauen.
  const key = `${worldYouthRev(g)}|${year}|${season}|${clubs.size}`;
  const hit = rowCache.get(ys);
  if (hit?.key === key) return hit.rows;
  const out: Row[] = [];
  rowCache.set(ys, { key, rows: out });
  for (const [cid, a] of Object.entries(ys.c)) {
    const c = clubs.get(cid);
    if (!c) continue;
    for (let i = 0; i < a.length; i += STRIDE) out.push(youthRow(ys, cid, c, a, i, year, season));
  }
  return out;
}

function youthRow(ys: WorldYouth, cid: string, c: WorldClubInfo, a: number[], i: number, year: number, season: number): Row {
  const e = decode(cid, a, i);
  const id = identity(ys, c.country, e.n, e.born, e.pos);
  const n = e.n;
  const value = worldValue([e.id, cid, '', '', '', '', e.born, e.pos, e.ov, e.pot, 0, 0, 1], year);
  return new YouthPoolRow(e.id, cid, c.country, c.level, natOf(id, c.country, Math.max(year, season), e.id), season - e.born, e.born, e.pos, e.ov, e.pot, value,
    id.foot === 1 ? 'left' : id.foot === 2 ? 'both' : 'right', id.height, id, n);
}

/**
 * Zeile eines Weltjugendspielers. Name und Gesicht entstehen erst beim Anzeigen (Getter auf dem Prototyp –
 * Leistung 12/2026: vorher zwei eigene Getter-Funktionen je Zeile, bei ≈ 100 000 Zeilen viel Speicher).
 */
class YouthPoolRow {
  readonly kind = 'world' as const;
  readonly youth = true;
  constructor(
    readonly id: string, readonly clubId: string, readonly country: string, readonly level: number, readonly nat: string,
    readonly age: number, readonly born: number, readonly pos: Position, readonly ov: number, readonly pot: number, readonly value: number,
    readonly foot: string, readonly height: number, private readonly _ident: Ident, private readonly _n: number,
  ) {}
  get name(): string { const m = namesOf(this._ident, this._n); return `${m.first} ${m.last}`.trim(); }
  get face(): string { return namesOf(this._ident, this._n).face; }
}

const youthRowIndex = new WeakMap<Row[], Map<string, Row>>();
// Nummern, die mehrfach im Bestand stehen (sollte nie vorkommen) – dort entscheidet die volle Liste.
const dupCache = new WeakMap<WorldYouth, { rev: number; dup: Set<number> }>();
function dupNumbers(ys: WorldYouth): Set<number> {
  const rev = revs.get(ys) ?? 0;
  const hit = dupCache.get(ys);
  if (hit && hit.rev === rev) return hit.dup;
  const seen = new Set<number>(), dup = new Set<number>();
  for (const arr of Object.values(ys.c)) for (let i = 0; i < arr.length; i += STRIDE) { if (seen.has(arr[i])) dup.add(arr[i]); else seen.add(arr[i]); }
  dupCache.set(ys, { rev, dup });
  return dup;
}
/**
 * Eine Zeile wie in `worldYouthPoolRows` (gleiche Werte), ohne alle Jugendspieler der Welt zu bauen
 * (Leistung: Profil/Vorschau fragen einzelne Spieler ab). Liegt der Zwischenspeicher aktuell vor,
 * kommt die Zeile von dort; in Zweifelsfällen (Nummer doppelt) über die volle Liste.
 */
export function worldYouthPoolRow(g: Game, clubs: Map<string, WorldClubInfo>, year: number, pid: string): Row | undefined {
  const ys = g.worldYouth;
  if (!ys || !isWorldYouthId(pid)) return undefined;
  const season = Number(g.season.slice(0, 4)) || year;
  const key = `${worldYouthRev(g)}|${year}|${season}|${clubs.size}`;
  const full = (): Row | undefined => {
    const rows = youthRowsCached(g, clubs, year);
    let m = youthRowIndex.get(rows);
    if (!m) { m = new Map(rows.map((r) => [r.id, r])); youthRowIndex.set(rows, m); }
    return m.get(pid);
  };
  if (rowCache.get(ys)?.key === key) return full();
  const cid = worldYouthClub(g, pid);
  const c = cid ? clubs.get(cid) : undefined;
  const a = cid ? ys.c[cid] : undefined;
  if (!cid || !c || !a) return full();
  const n = nOf(pid);
  if (dupNumbers(ys).has(n)) return full();
  let at = -1;
  for (let i = 0; i < a.length; i += STRIDE) if (a[i] === n) { at = i; break; }
  if (at < 0) return full();
  return youthRow(ys, cid, c, a, at, year, season);
}
