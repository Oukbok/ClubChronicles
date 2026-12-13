// =============================================================================
// SPIELERPOOL (Transfermarkt › Spielerpool, Wunsch Pascal): alle Spieler der Welt
// -----------------------------------------------------------------------------
// Eine Zeile je Spieler aus drei Quellen: volle Kader (`g.players`), Jugend der
// Vereine mit vollem Kader (`g.youthPlayers`) und Weltspieler (game/worldPool.ts).
//
// BEKANNTHEIT 0..1 – wie gut dein Stab einen Spieler kennt (verdeckt):
//   Grundwert nach Liga: eigene Liga ≈ 0,5, andere Vereine mit vollem Kader 0,38,
//   2. Liga 0,22, Amateure 0,06–0,12, Ausland 1. Liga 0,10–0,18, darunter 0,04.
//   + Medien je Epoche (Fernsehen, Internet, Datenbanken: 1975 0 → heute +0,3, im
//     Ausland voll, im Inland halb), + internationale Präsenz (game/fameIndex.ts:
//     Topklub, Europapokal, Nationalteam, Auszeichnungen, Weltrang; Weltstars genau),
//   + direkte Duelle der letzten drei Jahre (je Spiel +0,07, höchstens +0,3),
//   + Scouting-Abteilung (Qualität der Scouts), + laufende Verhandlung (+0,15, je
//     Gesprächsrunde mit dem Spieler +0,1, höchstens +0,2 dazu).
//   Junge Spieler (bis 21): je nach Alter 30–70 % davon, mehr mit Profieinsätzen/Länderspielen/
//   Stammplatz (game/youngKnowledge.ts). Scouting-Berichte heben den Wert (game/
//   scoutingGame.ts) und veralten mit 0,12 je Jahr.
//   + Software & Abos (game/scoutSoftware.ts, je Region/Ligaebene/Jugend) und
//     Länderwissen der Scouts im Ausland (game/scoutAbroad.ts): zusammen als
//     Anteil der Lücke bis 1 (nach dem Jugend-Abschlag).
// SCHÄTZUNG: Stärke als Spanne, die den wahren Wert immer enthält – an fester Stelle
//   (`spanAround`, Lage je Spieler aus der ID, nicht immer die Mitte); Potenzial und
//   Marktwert um einen fest verschobenen Mittelwert. Je besser bekannt, desto schmaler.
//   Sortierung und Filter nutzen nur die Schätzung (Mitte der Spanne).
// Einzige Zugangsschicht für die Oberfläche: game/knowledge.ts (`knowledgeOf`, `knowledgeView`).
// =============================================================================
import { playerLevel } from './state';
import { landNation } from '../data/nationEras';
import { homeNationality } from '../data/origins';
import { potentialToStars, type Player, type Position } from '../types';
import { OV_EXACT } from '../data/attrKnowledge';
import { scoutRange } from '../engine/scouting';
import { isForeignId } from '../engine/world';
import { unfoldedPotential } from '../engine/talent';
import { staffEffectsOf } from './staffGame';
import type { Game } from './state';
import { ensureWorldPool, worldClubs, worldClubsNow, worldValue, WP_FIELD as W, type WorldClubInfo, type WP } from './worldPool';
import { scoutReport } from './scoutingGame';
import { isWorldYouthId, worldYouthPoolRow, worldYouthPoolRows, worldYouthRev } from './worldYouth';
import { softBoostFor, softProfile, type SoftItem } from './scoutSoftware';
import { areaMap } from './scoutAbroad';
import { regionOfCountry } from '../data/scoutingProducts';
import { homeCountryKey } from './state';
import { fameIndex, intlKnowledge, presenceOf, type FameIndex } from './fameIndex';
import { YOUNG_MAX_AGE, youngFactor } from './youngKnowledge';
import { personOf } from './person';

export type PoolKind = 'pro' | 'youth' | 'world';
export interface PoolRow {
  id: string;
  kind: PoolKind;
  name: string;
  clubId: string;
  /** Land des Vereins (Schlüssel, 'Deutschland' für deutsche Vereine). */
  country: string;
  level: number;
  nat: string;
  face: string;
  age: number;
  born: number;
  pos: Position;
  ov: number;
  pot: number;
  value: number;
  youth: boolean;
  foot: string;
  height: number;
  /** Vertragsende (nur volle Kader). */
  contractEnd?: string;
  player?: Player;
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** Land und Liga-Ebene eines Vereins mit vollem Kader. */
function clubFormOf(g: Game, id: string): { country: string; level: number } {
  if (g.table?.rows.some((r) => r.clubId === id)) return { country: 'Deutschland', level: playerLevel(g) };
  if (id.startsWith('ddr')) return { country: 'DDR', level: 1 };
  if (/^am\d/.test(id)) return { country: 'Deutschland', level: 5 };
  const e = g.euroClubs?.[id];
  if (e) return { country: e.country, level: 1 };
  const d = g.leagues?.otherDivisions.find((x) => x.clubIds.includes(id));
  return { country: 'Deutschland', level: d ? d.tier % 100 : 1 };
}
/** Fester Zufall 0..1 aus einem Schlüssel (FNV-1a) – auch für die Spannen in game/knowledge.ts. */
export function h01(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0) / 4294967296;
}

let cache: { key: string; rows: PoolRow[]; clubs: Map<string, WorldClubInfo> } | null = null;
/** Zwischenspeicher leeren (game/resetModuleState.ts; der Schlüssel kennt den Spielstand nicht). */
export function clearPoolCache(): void { cache = null; wpIndex = null; }

const poolKey = (g: Game, wp: { p: unknown[]; next: number }) =>
  `${g.calendar.currentDate}|${Object.keys(g.players).length}|${Object.keys(g.youthPlayers ?? {}).length}|${wp.p.length}|${wp.next}|${g.managedClubId}|${worldYouthRev(g)}`;

/** Zeile eines vollen Spielers (Profi oder Jugend); null = steht nicht im Pool. */
function fromPlayer(g: Game, p: Player, kind: PoolKind, year: number): PoolRow | null {
  if (!p.clubId) return null;
  if ((p as Player & { world?: boolean }).world) return null; // steht als Weltspieler im Pool
  if (isForeignId(p.clubId) && p.clubId !== g.managedClubId) return null; // alte Europapokal-Kader: der Weltpool ersetzt sie
  const info = clubFormOf(g, p.clubId);
  return {
    id: p.id, kind, name: p.fullName, clubId: p.clubId, country: info.country, level: info.level, nat: p.nationality || 'GER', face: p.face ?? '',
    age: p.age, born: Number(p.dateOfBirth?.slice(0, 4)) || year - p.age, pos: p.naturalPosition, ov: p.overall,
    pot: Math.max(p.overall, p.development ? unfoldedPotential(p) : p.overall),
    value: p.contract?.transferValue ?? 0, youth: kind === 'youth' || p.age <= 18, foot: p.preferredFoot, height: p.height,
    contractEnd: p.contract?.expiryDate, player: p,
  };
}

/** Zeile eines Weltspielers (Tupel des Weltpools). */
function fromWorld(w: WP, c: WorldClubInfo, year: number, startYear: number): PoolRow {
  return {
    id: w[W.id], kind: 'world', name: `${w[W.first]} ${w[W.last]}`.trim(), clubId: c.id, country: c.country, level: c.level, nat: w[W.nat], face: w[W.face],
    age: startYear - w[W.born], born: w[W.born], pos: w[W.pos], ov: w[W.ov], pot: w[W.pot], value: worldValue(w, year), youth: !!w[W.youth],
    foot: w[W.foot] === 1 ? 'left' : w[W.foot] === 2 ? 'both' : 'right', height: w[W.height],
  };
}

/** Alle Spieler der Welt (Zwischenspeicher je Spieltag und Bestand). */
export function poolRows(g: Game): { rows: PoolRow[]; clubs: Map<string, WorldClubInfo> } {
  const wp = ensureWorldPool(g);
  const key = poolKey(g, wp);
  if (cache?.key === key) return cache;
  const year = Number(g.calendar.currentDate.slice(0, 4));
  const startYear = Number(g.season.slice(0, 4));
  const clubs = worldClubs(g);
  const rows: PoolRow[] = [];
  for (const p of Object.values(g.players)) { const r = fromPlayer(g, p, 'pro', year); if (r) rows.push(r); }
  for (const p of Object.values(g.youthPlayers ?? {})) { const r = fromPlayer(g, p, 'youth', year); if (r) rows.push(r); }
  for (const w of wp.p) {
    const c = clubs.get(w[W.club]);
    if (!c) continue;
    rows.push(fromWorld(w, c, year, startYear));
  }
  worldYouthPoolRows(g, clubs, year, rows); // Jugendmannschaften der Weltvereine (game/worldYouth.ts)
  cache = { key, rows, clubs };
  return cache;
}

// Zeilen nach ID (je Zwischenspeicher von poolRows einmal gebaut).
const rowIndex = new WeakMap<PoolRow[], Map<string, PoolRow>>();
// Weltspieler nach ID (Leistung: einzelne Zeilen ohne den ganzen Pool). Gilt für genau dieses Array
// in dieser Länge mit diesem Zähler – jede Aufnahme erhöht `next`, jede Entnahme ändert die Länge.
let wpIndex: { arr: WP[]; len: number; next: number; m: Map<string, WP> } | null = null;
function worldTupleOf(wp: { p: WP[]; next: number }, id: string): WP | undefined {
  if (!wpIndex || wpIndex.arr !== wp.p || wpIndex.len !== wp.p.length || wpIndex.next !== wp.next) {
    const m = new Map<string, WP>();
    for (const w of wp.p) m.set(w[W.id], w); // letzte Fundstelle gewinnt wie in der Map über alle Zeilen
    wpIndex = { arr: wp.p, len: wp.p.length, next: wp.next, m };
  }
  const w = wpIndex.m.get(id);
  return w && w[W.id] === id ? w : undefined;
}

/**
 * Zeile des Spielerpools zu einer ID (undefined = nicht im Pool, z. B. vereinslos). Gleiches Ergebnis
 * wie die volle Liste von `poolRows`; liegt sie für den Tag nicht vor, wird nur diese eine Zeile
 * gebaut (Leistung: Vorschau, Newscenter, Profile fragen einzelne fremde Spieler ab – vorher entstand
 * dafür jeden Tag die Liste aller ≈ 50 000 Spieler der Welt). Reihenfolge wie dort: bei gleicher ID
 * gewinnt die später gebaute Zeile (Weltjugend > Weltspieler > Jugend > Profis).
 */
export function poolRowOf(g: Game, id: string): PoolRow | undefined {
  const wp = ensureWorldPool(g);
  if (cache && cache.key === poolKey(g, wp)) {
    const rows = cache.rows;
    let m = rowIndex.get(rows);
    if (!m) { m = new Map(rows.map((r) => [r.id, r])); rowIndex.set(rows, m); }
    return m.get(id);
  }
  const year = Number(g.calendar.currentDate.slice(0, 4));
  let clubs: Map<string, WorldClubInfo> | undefined;
  const clubsOf = () => (clubs ??= worldClubsNow(g));
  if (isWorldYouthId(id)) { const r = worldYouthPoolRow(g, clubsOf(), year, id); if (r) return r; }
  const w = worldTupleOf(wp, id);
  if (w) { const c = clubsOf().get(w[W.club]); if (c) return fromWorld(w, c, year, Number(g.season.slice(0, 4))); }
  const y = g.youthPlayers?.[id];
  if (y) { const r = fromPlayer(g, y, 'youth', year); if (r) return r; }
  const p = g.players[id];
  return p ? fromPlayer(g, p, 'pro', year) ?? undefined : undefined;
}

/** Treffen deines Vereins mit diesem Verein in den letzten drei Jahren. */
function meetings(g: Game, clubId: string): number {
  const book = (g as Game & { clubRecords?: { h2hClub: string; h2h: Record<string, [string, string, string, number, number, number][]> } }).clubRecords;
  if (!book || book.h2hClub !== g.managedClubId) return 0;
  const since = `${Number(g.calendar.currentDate.slice(0, 4)) - 3}${g.calendar.currentDate.slice(4)}`;
  return (book.h2h[clubId] ?? []).filter((m) => m[1] >= since).length;
}

/** Medienpräsenz je Epoche (0 … 0,3). */
export function mediaEra(year: number): number {
  const t = clamp((year - 1975) / 50, 0, 1);
  return 0.3 * t;
}

export interface KnowCtx { /** Vereine der Welt aus poolRows (nur Listen; game/knownMoney.ts trueMoney). */ clubs?: Map<string, WorldClubInfo>; fame?: FameIndex; g: Game; year: number; scout: number; home: string; leagueIds: Set<string>; meet: Map<string, number>; talks: Map<string, number>; soft: SoftItem[]; homeKey: string; areas: Map<string, number> }

export function knowCtx(g: Game): KnowCtx {
  const fx = staffEffectsOf(g);
  return {
    g, year: Number(g.calendar.currentDate.slice(0, 4)), scout: fx.scouting ?? 0, home: landNation(homeCountryKey(g), Number(g.calendar.currentDate.slice(0, 4)), homeNationality()) ?? homeNationality(),
    leagueIds: new Set((g.table?.rows ?? []).map((r) => r.clubId)), meet: new Map(),
    talks: new Map((personOf(g).transferTalks ?? []).filter((t) => t.phase === 'club' || t.phase === 'player' || t.phase === 'agreed').map((t) => [t.playerId, t.pRound ?? 0] as [string, number])),
    soft: softProfile(g), homeKey: homeCountryKey(g), areas: areaMap(g),
  };
}

/** Bekanntheit 0..1 (1 = eigener Spieler). */
export function knowledge(ctx: KnowCtx, r: PoolRow): number {
  const g = ctx.g;
  if (r.clubId === g.managedClubId || r.player?.loan?.fromClubId === g.managedClubId) return 1; // eigener (auch verliehener) Spieler
  const domestic = r.country === 'Deutschland';
  let k: number;
  if (ctx.leagueIds.has(r.clubId)) k = 0.5;
  else if (r.kind !== 'world' && domestic) k = 0.38;
  else if (domestic) k = r.level <= 2 ? 0.22 : r.level === 3 ? 0.12 : 0.06;
  else k = r.level === 1 ? 0.1 : 0.04;
  const media = mediaEra(ctx.year) * (domestic ? 0.5 : 1);
  k += media;
  // Internationale Präsenz (game/fameIndex.ts): Topklub, Europapokal, Nationalteam, Auszeichnungen,
  // Stärke im Weltvergleich – ein Weltstar eines Topklubs ist ab etwa 1985 genau bekannt.
  const ki = intlKnowledge(presenceOf(ctx.fame ??= fameIndex(g), r.id, r.clubId, r.ov), ctx.year);
  k = 1 - (1 - k) * (1 - ki);
  let m = ctx.meet.get(r.clubId);
  if (m == null) { m = meetings(g, r.clubId); ctx.meet.set(r.clubId, m); }
  k += Math.min(0.3, m * 0.07);
  if (r.nat === ctx.home && !domestic) k += 0.04;
  k += ctx.scout * 1.2;
  // Junge Spieler (bis 21, Jugend): nur ein Teil der öffentlichen Bekanntheit – bekannt wird man
  // erst durch Profieinsätze, Länderspiele oder einen Stammplatz (game/youngKnowledge.ts).
  const yf = youngFactor(ctx, r);
  k *= yf;
  // Software/Abos und Scouts im Ausland: Anteil der Lücke bis „genau bekannt“ (Länderwissen der
  // Scouts erfasst unbewährte Talente nur halb – die muss man gezielt beobachten lassen).
  const sb = ctx.soft.length ? softBoostFor(ctx.soft, domestic ? 'heimat' : regionOfCountry(r.country, ctx.homeKey), r.level, r.youth) : 0;
  const ab = (ctx.areas.get(r.country) ?? 0) * (yf < 1 ? 0.5 + 0.5 * yf : 1);
  if (sb > 0 || ab > 0) k += (1 - (1 - sb) * (1 - ab)) * (1 - k);
  const talk = ctx.talks.get(r.id);
  if (talk != null) k += 0.15 + Math.min(0.2, talk * 0.1);
  const rep = scoutReport(g, r.id);
  if (rep) k = Math.max(k, rep);
  return clamp(k, 0.03, 0.97);
}

export interface Estimate {
  k: number;
  /** Stärke: Mitte und Spanne. */
  ov: number; ovLo: number; ovHi: number;
  /** Potenzial in Sternen. */
  st: number; stLo: number; stHi: number;
  value: number;
  /** genau (Spanne ≤ 1) */
  exact: boolean;
}

const q2 = (x: number) => Math.round(x * 2) / 2;

/** Geschätzter Wert als Spanne: `mid` = Mitte (Sortierung, Farbe), wahrer Wert liegt immer in [lo, hi]. */
export interface Span { lo: number; hi: number; mid: number; exact: boolean }

/** Breite einer Spanne bei Kenntnis k (k ≥ `thr` = genau, Standard 0,97; `scale` = Breite bei k 0,03). */
export const spanWidth = (k: number, scale = 20, thr = 0.97): number => scale * clamp((thr - k) / (thr - 0.03), 0, 1);

/**
 * Spanne um den wahren Wert `v` (Wunsch Pascal: die wahre Zahl liegt nicht immer in der Mitte).
 * Die Lage f ∈ [0, 1) ist fest je Spieler + Wert (`key`, gleichverteilt aus der ID): lo = v − f·B,
 * hi = v + (1 − f)·B. Steigt die Kenntnis, schrumpft B – beide Enden wandern monoton auf den wahren
 * Wert zu, er bleibt immer drin, nichts springt. Bei Kenntnis ≥ `thr` (Standard 0,97) genau –
 * je Attribut eigene Schwelle (game/knowledge.ts, data/attrKnowledge.ts).
 */
export function spanAround(id: string, key: string, v: number, k: number, scale = 20, min = 1, max = 99, thr = 0.97): Span {
  const t = Math.round(v);
  const w = spanWidth(k, scale, thr);
  const f = h01(`${id}|${key}`);
  let lo = t - Math.round(f * w), hi = t + Math.round((1 - f) * w);
  // Am Rand der Skala (z. B. Fitness 100) wandert die Spanne nach innen, statt zu schrumpfen –
  // sonst stünde ein Randwert früher genau da als die Gesamtstärke.
  if (hi > max) { lo -= hi - max; hi = max; }
  if (lo < min) { hi += min - lo; lo = min; }
  lo = clamp(lo, min, max); hi = clamp(hi, min, max);
  return { lo: Math.min(lo, t), hi: Math.max(hi, t), mid: Math.round((Math.min(lo, t) + Math.max(hi, t)) / 2), exact: lo === hi };
}

/** Geschätzte Werte nach Bekanntheit (fester Schätzfehler je Spieler). */
export function estimate(r: PoolRow, k: number): Estimate {
  const u = 1 - k;
  const b2 = h01(`${r.id}|pt`) * 2 - 1, b3 = h01(`${r.id}|mw`) * 2 - 1;
  // Stärke: Spanne um den wahren Wert mit fester Lage (Sortierung/Filter nach der Mitte).
  // Gesamtstärke ist als erstes genau (data/attrKnowledge.ts OV_EXACT), die Einzelwerte später.
  const so = spanAround(r.id, 'ov', r.ov, k, 20, 20, 99, OV_EXACT);
  const stars = potentialToStars(r.pot);
  const st = clamp(q2(stars + b2 * u * 1.4), 0.5, 5);
  const sh = Math.max(0, q2(u * 1.5));
  const value = Math.max(5000, Math.round((r.value * (1 + b3 * u * 0.6)) / 5000) * 5000);
  let stLo = clamp(st - sh, 0.5, 5), stHi = clamp(st + sh, 0.5, 5), stMid = st;
  // Potenzial bleibt auch bei bekannten Spielern eine Einschätzung: volle Kader nutzen die
  // Scout-Spanne des Spiels (engine/scouting.ts), sonst mindestens ±0,25 Sterne.
  // Eigener Kader (k = 1): dieselbe Spanne wie überall sonst (Trainerteam + Jahre im Verein, game/potentialKnowledge.ts).
  // Junge fremde Spieler (bis 21, Jugend): nie die Spanne ihres Vereins – deren Akademie kennt das
  // Talent (engine/youthWeekly.ts), dein Stab nicht. Schätzung wie bei Weltspielern (game/youngKnowledge.ts).
  const young = k < 0.999 && (r.youth || r.age <= YOUNG_MAX_AGE);
  if (r.player && k >= 0.999) {
    const [a, b] = scoutRange(r.player);
    stLo = a; stHi = b; stMid = (a + b) / 2;
  } else if (r.player && !young) {
    const [a, b] = scoutRange(r.player);
    if (k >= 0.75 && b - a > 0.5) { stMid = q2((a + b) / 2); stLo = clamp(stMid - 0.25, 0.5, 5); stHi = clamp(stMid + 0.25, 0.5, 5); }
    else { stLo = a; stHi = b; stMid = q2((a + b) / 2); }
  } else if (k < 0.999 && stLo === stHi) { stLo = clamp(st - 0.25, 0.5, 5); stHi = clamp(st + 0.25, 0.5, 5); }
  return { k, ov: so.mid, ovLo: so.lo, ovHi: so.hi, st: stMid, stLo, stHi, value, exact: so.hi - so.lo <= 1 };
}

/** Bekanntheit in Worten. */
export function knowWord(k: number): string {
  return k >= 0.9 ? 'genau bekannt' : k >= 0.7 ? 'gut bekannt' : k >= 0.45 ? 'bekannt' : k >= 0.2 ? 'vage bekannt' : 'unbekannt';
}
