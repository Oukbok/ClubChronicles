// =============================================================================
// ÜBERSEE-LIGEN (Wunsch Pascal 11/2026: große Ligen außerhalb Europas, die im Weltpokal/
// in der Klub-WM zählen und Starspieler anziehen – je nach Epoche)
// -----------------------------------------------------------------------------
// Auswahl (Begründung docs/research/overseas-leagues.md): Brasilien, Argentinien (Weltpokal-
// Gegner seit jeher, Talentquellen), Mexiko (reichste Liga Nord-/Mittelamerikas), USA (NASL
// 1975–1984, MLS ab 1996), Japan (J.League ab 1993), China (Geldschub 2015–2020), Saudi-Arabien
// (Staatsfonds ab 2023). Jedes Land wird ein schlankes Land der Hintergrund-Welt (`WorldCountry.ovs`):
//   • nur 1. Liga, Vereine = Kontinentalvereine `w_ct_<land>_<kürzel>` (data/world/continents,
//     Reihenfolge nur hinten erweitert) – dieselben IDs wie Kontinentalpokal/Weltpokal/Klub-WM;
//   • Spieltage/Pokal/Statistik/Weltspieler-Kader/Transfers wie jedes Auslandsland
//     (game/worldLeagues.ts, game/worldPool.ts) – keine 2. Liga, kein Auf-/Abstieg, kein Europapokal;
//   • Stärke folgt jede Saison den Stützwerten der Kontinentaldaten (`ctStrength`) plus dem Schub
//     eines Investors (game/worldInvestors.ts); Ansehen = Zielkurve data/leagueReputation.ts
//     plus Ligaprogramm (China/Saudi-Arabien), nicht über die Fünfjahreswertung;
//   • Liga ruht (USA 1985–1995): Land inaktiv, Profis bis 33 wechseln zu passenden Vereinen der Welt.
// Spielstand: neue Spiele legen die Länder in newGame.ts an; ältere Spielstände bekommen sie
// beim nächsten Saisonwechsel (season.ts) – mitten in einer Saison keine halben Ligen.
// =============================================================================
import type { Game } from './state';
import { CT_BY_CC, ctClubActive, ctLeagueActive, ctStrength, type CtClub, type CtCountry } from '../data/world/continents';
import { LEAGUE_BY_KEY, LEAGUE_DEFS, activeLeagueClubs, calendarLeague, leagueDefActive, leagueSizeAt, type LeagueDef } from '../data/world/leagues';
import { hashStr } from '../engine/leagues';
import { expandRep, repTargetAt } from '../data/leagueReputation';
import { makeCountry, softClubStrength, legacyCountryLevel, REP_LEVEL_K, type WorldCountry } from '../engine/world';
import { investorStrengthBonus, leagueProgram } from './worldInvestors';
import { worldClubs, WP_FIELD as W } from './worldPool';

/**
 * Übersee-Länder (Kürzel der Kontinentaldaten) mit der echten Größe der 1. Liga je Zeitraum ([ab Saison, Vereine],
 * Wunsch Pascal 12/2026; ungerade Zahlen werden abgerundet). Vereinfacht: Brasilien bis 1986 mit 24 statt 40+ in
 * Gruppen, Argentinien in einer Tabelle statt Zonen, USA = alle aktiven Profivereine der USA (Vereine Kanadas fehlen).
 */
export const OVERSEAS: { cc: string; size: [number, number][] }[] = [
  { cc: 'bra', size: [[1975, 24], [1987, 16], [1988, 24], [1989, 22], [1990, 20], [1993, 24], [1997, 26], [1998, 24], [1999, 22], [2000, 24], [2001, 28], [2002, 26], [2003, 24], [2005, 22], [2006, 20]] },
  { cc: 'arg', size: [[1975, 20], [2015, 30], [2017, 28], [2018, 26], [2019, 24], [2021, 26], [2022, 28], [2025, 30]] },
  { cc: 'mex', size: [[1975, 20], [2011, 18]] },
  { cc: 'usa', size: [[1975, 30]] },
  { cc: 'jpn', size: [[1975, 10], [1985, 12], [1993, 10], [1994, 12], [1995, 14], [1996, 16], [1998, 18], [1999, 16], [2005, 18], [2024, 20]] },
  { cc: 'chn', size: [[1975, 12], [1998, 14], [2004, 12], [2005, 14], [2008, 16], [2022, 18], [2023, 16]] },
  { cc: 'ksa', size: [[1975, 10], [1980, 12], [2008, 14], [2017, 16], [2023, 18]] },
];
/** Vereine der 1. Liga eines Übersee-Landes im Jahr (Liste `OVERSEAS`). */
export function overseasSizeAt(size: [number, number][], year: number): number {
  let v = size[0][1];
  for (const [y, n] of size) if (year >= y) v = n;
  return v;
}
export const isOverseasKey = (g: Game, key: string): boolean => !!g.world?.countries[key]?.ovs;

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const idOf = (cc: string, cl: CtClub) => `w_ct_${cc}_${cl.key}`;

/** Vereine der Liga im Jahr: alle im Spielbetrieb, bei mehr als der Ligagröße die stärksten. */
function leagueClubs(def: CtCountry, year: number, size: [number, number][]): CtClub[] {
  const max = overseasSizeAt(size, year);
  const on = def.clubs.filter((cl) => ctClubActive(cl, year) && ctStrength(cl, year) > 0);
  // Gerade Vereinszahl (Spielplan im Kreisverfahren ohne Freilos, wie alle Ligen der Welt): der Schwächste fällt heraus.
  const n = Math.min(max, on.length) - (Math.min(max, on.length) % 2);
  if (on.length <= n) return on;
  const keep = new Set([...on].sort((a, b) => ctStrength(b, year) - ctStrength(a, year)).slice(0, n));
  return on.filter((cl) => keep.has(cl));
}

/** Stärke eines Übersee-Vereins im Jahr: Stützwerte + Investor (Deckel wie überall). */
export function overseasStrength(g: Game, cc: string, cl: CtClub, year: number): number {
  return Math.round(softClubStrength(ctStrength(cl, year) + investorStrengthBonus(g, idOf(cc, cl), year)));
}

/** Ansehen einer Übersee-Liga im Jahr: Zielkurve + Ligaprogramm (China, Saudi-Arabien). */
export function overseasRep(g: Game, key: string, year: number): number {
  return Math.round(clamp(repTargetAt(key, year) + leagueProgram(g, key, year).rep, 0, 100) * 10) / 10;
}

/** Profis einer ruhenden Liga wechseln zu Vereinen der Welt um ihre Stärke (nichts wird gelöscht außer Älteren). */
function evacuate(g: Game, ids: Set<string>, year: number): void {
  const pool = g.worldPool;
  if (!pool) return;
  const dest = [...worldClubs(g).values()].filter((c) => !ids.has(c.id) && c.level === 1);
  if (!dest.length) return;
  let k = 0;
  for (const w of pool.p) {
    if (!ids.has(w[W.club] as string) || w[W.youth]) continue;
    if (year - (w[W.born] as number) > 33) continue; // Karriereende (ensureWorldPool nimmt sie heraus)
    const ov = w[W.ov] as number;
    const fit = dest.filter((c) => c.strength >= ov - 8 && c.strength <= ov + 2);
    const list = fit.length ? fit : dest;
    const to = list[(k++ * 7919 + ov * 31) % list.length];
    w[W.club] = to.id;
    if (w.length > W.shirt) w.length = W.shirt;
  }
}

/** Ein Übersee-Land auf das Jahr bringen (Vereine, Stärke, Ansehen; ruhende Liga). */
function syncCountry(g: Game, c: WorldCountry, def: CtCountry, size: [number, number][], year: number, season: boolean): void {
  const was = new Set(c.tiers[0]);
  if (!ctLeagueActive(def, year)) {
    if (c.active && was.size) evacuate(g, was, year);
    c.active = false; c.tiers = [[], []]; c.tier1 = 0;
    return;
  }
  applyClubs(g, c, def.cc, def.key, leagueClubs(def, year, size), year, season);
}

/** Vereine der Liga eintragen (Weltverein, Stärke, Größe), Land aktiv, Ansehen fortschreiben. */
function applyClubs(g: Game, c: WorldCountry, cc: string, key: string, clubs: CtClub[], year: number, season: boolean): void {
  const euro = g.euroClubs!, w = g.world!;
  const def = { cc, key };
  const ids = clubs.map((cl) => idOf(def.cc, cl));
  // Aufgelöste Vereine bleiben als Eintrag (Name/Land für Historie und fallbackClub), ihr Kader geht an einen Ersatzverein des Landes.
  clubs.forEach((cl, i) => {
    const id = ids[i];
    const s = overseasStrength(g, def.cc, cl, year);
    const e = euro[id];
    if (e) e.strength = s;
    else euro[id] = { id, name: cl.name, shortName: cl.short, city: cl.city, country: def.key, strength: s, colors: { primary: cl.colors[0], secondary: cl.colors[1] }, comp: 'uefa' };
    const size = clamp((s - 52) / 30, 0.1, 0.95);
    const m = w.meta[id];
    if (m) { m.size = size; m.home = size; } else w.meta[id] = { country: def.key, size, home: size, cycle: 0 };
  });
  c.active = true;
  c.tiers = [ids, []];
  c.tier1 = ids.length; c.tier2 = 0;
  delete c.groups;
  c.lastTable = c.lastTable.filter((id) => ids.includes(id));
  if (c.lastTable.length < ids.length) c.lastTable.push(...ids.filter((id) => !c.lastTable.includes(id)).sort((a, b) => euro[b].strength - euro[a].strength));
  // Ligaruf nur mit Option „Entwicklung der Ligen“ (wie Europa); die Tabelle Ligaansehen rechnet sonst `overseasRep`.
  if (!g.leagueRepMode) return;
  const rep = overseasRep(g, def.key, year);
  if (c.repBase == null) { c.repBase = legacyCountryLevel(c, year) - REP_LEVEL_K * expandRep(rep); c.repStart = rep; c.repHist = []; }
  const prev = c.rep;
  c.rep = rep;
  if (season && prev != null) { (c.repHist ??= []).push(rep); while (c.repHist.length > 10) c.repHist.shift(); }
}

/**
 * Übersee-Ligen anlegen bzw. fortschreiben. `season` = Saisonwechsel (Ansehen in den Verlauf).
 * Aufruf: newGame.ts (vor dem Weltpool), season.ts nach advanceWorldSeason.
 */
export function ensureOverseas(g: Game, year: number, season = false): void {
  const w = g.world, euro = g.euroClubs;
  if (!w || !euro) return;
  for (const { cc, size } of OVERSEAS) {
    const def = CT_BY_CC[cc];
    if (!def) continue;
    let c = w.countries[def.key];
    if (!c) {
      c = makeCountry({ name: def.key, origin: def.origin, base: 60, tier1: 0, tier2: 0, cities: [] });
      c.ovs = cc;
      w.countries[def.key] = c;
    } else if (!c.ovs) continue; // Name schon belegt (nie der Fall) – nichts überschreiben
    syncCountry(g, c, def, size, year, season);
  }
  for (const def of LEAGUE_DEFS) syncLeague(g, def, year, season);
}

/**
 * Saisonwechsel einer Kalenderjahr-Liga im Winter (game/worldLeagues.ts): Auf-/Abstieg nach der Endtabelle `table`,
 * Stärke und Ansehen fürs Jahr `year`. Übersee-Ligen ohne Abstieg (Liste oben) nur Stärke/Vereine des Jahres.
 */
export function leagueCalendarRollover(g: Game, key: string, year: number, table: string[]): void {
  if (!g.world || !g.euroClubs) return;
  const def = LEAGUE_BY_KEY[key];
  if (def) { syncLeague(g, def, year, true, table); return; }
  const o = OVERSEAS.find((x) => CT_BY_CC[x.cc]?.key === key);
  const c = g.world.countries[key];
  if (o && c?.ovs) syncCountry(g, c, CT_BY_CC[o.cc], o.size, year, false);
}

// -----------------------------------------------------------------------------
// Erste Ligen aller übrigen Länder (data/world/leagues): wie oben, aber mit Auf- und Abstieg
// zwischen den Vereinen des Landes (Kontinentalvereine + Städtevereine) statt „die Stärksten“.
// -----------------------------------------------------------------------------
/** Absteiger je Saison nach Ligagröße. */
export const leagueDownCount = (n: number): number => (n <= 10 ? 1 : n <= 16 ? 2 : 3);

/** Kleine feste Würze je Verein und Saison, damit nicht immer der Stärkste aufsteigt (±1,5). */
const jitter = (id: string, year: number) => ((hashStr(`lg:${id}:${year}`) % 1000) / 1000 - 0.5) * 3;

/**
 * Teilnehmer der Saison: neu = die Stärksten; Saisonwechsel = Endtabelle ohne die Letzten,
 * aufgefüllt mit den Stärksten außerhalb (die gerade Abgestiegenen nur, wenn sonst niemand da ist);
 * sonst die bisherigen (aufgelöste raus, auf Sollgröße gebracht).
 */
function pickMembers(c: WorldCountry, def: LeagueDef, year: number, season: boolean, table?: string[]): CtClub[] {
  const act = activeLeagueClubs(def, year);
  const byId = new Map(act.map((cl) => [idOf(def.cc, cl), cl]));
  const size = Math.min(leagueSizeAt(def, year), act.length - (act.length % 2));
  const score = (cl: CtClub) => ctStrength(cl, year) + jitter(idOf(def.cc, cl), year);
  const best = (list: CtClub[]) => [...list].sort((a, b) => score(b) - score(a));
  const cur = c.tiers[0].filter((id) => byId.has(id));
  if (def.closed || !cur.length || c.lg == null) return best(act).slice(0, size);
  let stay = cur;
  const down = new Set<string>();
  if (season && c.lg < year) {
    const last = table ?? c.lastTable;
    const order = [...last.filter((id) => cur.includes(id)), ...cur.filter((id) => !last.includes(id))];
    const k = Math.min(leagueDownCount(order.length), Math.max(0, act.length - order.length));
    stay = order.slice(0, order.length - k);
    order.slice(order.length - k).forEach((id) => down.add(id));
  }
  let keep = stay.map((id) => byId.get(id)!);
  if (keep.length > size) keep = best(keep).slice(0, size);
  const out = new Set(keep.map((cl) => idOf(def.cc, cl)));
  const rest = best(act.filter((cl) => !out.has(idOf(def.cc, cl))));
  const up = [...rest.filter((cl) => !down.has(idOf(def.cc, cl))), ...rest.filter((cl) => down.has(idOf(def.cc, cl)))];
  return [...keep, ...up.slice(0, size - keep.length)];
}

function syncLeague(g: Game, def: LeagueDef, year: number, season: boolean, table?: string[]): void {
  const w = g.world!;
  let c = w.countries[def.key];
  if (!c) {
    if (!leagueDefActive(def, year)) return; // Land entsteht erst mit seiner Liga
    c = makeCountry({ name: def.key, origin: def.origin, base: 60, tier1: 0, tier2: 0, cities: [] });
    c.ovs = def.cc;
    w.countries[def.key] = c;
  } else if (c.ovs !== def.cc) return; // Land der europäischen Weltdaten – nicht anfassen
  if (!leagueDefActive(def, year)) {
    if (c.active && c.tiers[0].length) evacuate(g, new Set(c.tiers[0]), year);
    c.active = false; c.tiers = [[], []]; c.tier1 = 0;
    delete c.lg;
    return;
  }
  // Kalenderjahr-Liga: Auf-/Abstieg beim eigenen Saisonwechsel im Winter (`table`), nicht im Sommer.
  const exchange = season && (table != null || !calendarLeague(def.key, year - 1));
  const clubs = pickMembers(c, def, year, exchange, table);
  if (clubs.length < 4) return;
  applyClubs(g, c, def.cc, def.key, clubs, year, season);
  if (c.lg == null || season) c.lg = year;
}

/** Platzierung (Index in den Kontinentaldaten, die ersten vier) einer Übersee-Liga aus der Welt-Historie; null = keine. */
export function overseasNational(g: Game, cc: string, year: number): number[] | null {
  const def = CT_BY_CC[cc];
  const c = def && g.world?.countries[def.key];
  if (!c?.ovs) return null;
  const label = `${year}/${String((year + 1) % 100).padStart(2, '0')}`;
  const t = g.world!.history.find((r) => r.season === label)?.tables?.[def.key];
  if (!t?.length) return null;
  const out = t.map((id) => def.clubs.findIndex((cl) => idOf(cc, cl) === id)).filter((i) => i >= 0).slice(0, 4);
  return out.length ? out : null;
}
