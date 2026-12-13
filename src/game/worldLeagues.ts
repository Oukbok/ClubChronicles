// =============================================================================
// AUSLANDSLIGEN SPIELTAG FÜR SPIELTAG (Wunsch Pascal: ordentlich simuliert, mit
// ordentlichen Tabellen) – schlanke Fassung für alle Länder der Welt
// -----------------------------------------------------------------------------
// Gleiches Prinzip wie die deutschen Ligen: Hin- und Rückrunde jeder gegen jeden an
// festen Spieltagen, Ergebnis je Spiel aus der Vereinsstärke mit Heimvorteil
// (Poisson-Tore, `worldMatchGoals` – dasselbe Modell wie bisher die Saison in einem
// Zug, damit die Kräfteverhältnisse je Land gleich bleiben), Tabelle nach Punkten
// (2 oder 3 je Sieg nach Land und Jahr), Tordifferenz, Toren.
// Vereinfacht, um Rechenzeit und Spielstand klein zu halten:
//  - keine Kader, keine Spielereignisse, kein gespeicherter Spielplan: die Paarungen
//    eines Spieltags entstehen aus der Vereinsliste (Kreisverfahren), die Termine aus
//    dem Kalender (sonntags von Mitte August bis Ende Mai, bei Bedarf mittwochs);
//  - gespeichert wird je Liga nur eine Zeichenkette mit den Ergebnissen
//    (`LeanDiv.r`, zwei Zeichen je Spiel). Tabellen (gesamt/heim/auswärts/Form, Stand
//    nach jedem Spieltag) und Begegnungen werden daraus bei Bedarf berechnet.
// Am Saisonende übernimmt engine/world.ts die Endtabellen (`FixedCountryResult`) –
// Meister, Auf-/Abstieg, Europapokal-Starter – und die Welt-Historie behält die
// Ligen der letzten Saisons mit allen Ergebnissen (`WorldSeasonRecord.divs`).
// Dazu je Land der Pokal mit echten Runden (game/worldCups.ts) und Torschützenlisten aus dem
// Spielerpool (game/worldScorers.ts).
// Das Heimatland und die DDR (bei Heimat Deutschland) laufen über echte Divisionen;
// die frühere Wahl „Spiel für Spiel / Hintergrund“ je Land ist damit entfallen
// (game/fullCountries.ts räumt ältere Spielstände auf).
// =============================================================================
import { COUNTRY_BY_KEY } from '../data/world/countries';
import { seasonStartYear } from '../data/timeline';
import { hashStr, mulberry32 } from '../engine/leagues';
import { worldMatchGoals, type FixedCountryResult, type LeanCup, type LeanDiv, type WorldLive, type WorldLiveDiv } from '../engine/world';
import type { ResTuple } from './leagueResults';
import { homeCountryOf, type Game } from './state';
import { finishWorldCups, newLeagueCup, newLeanCup, worldCupsDaily } from './worldCups';
import { leanCupStats, leanStats, packScorers, packStats, type PackedStats } from './worldScorers';
import { secondGroups } from '../engine/worldSecond';
import { deepGroupsOf } from '../engine/worldDeep';
import { worldRelDaily } from './relegationWorld';
import { calendarLeague } from '../data/world/leagues';
import { worldGoalFactor, worldHomeRatio } from '../data/worldGoals';
import { leagueCalendarRollover } from './overseasLeagues';
import { ensureWorldPool } from './worldPool';
import { ensureWorldHeads } from './worldCoaches';
import type { RelRecord } from './relegationCore';

/**
 * Ligen eines Landes in der schlanken Simulation: Index 0 = 1. Liga, 1… = Staffeln der 2. Ebene
 * (eingleisig nur Index 1). Schlüssel in `world.live.divs` = `Land|Index`, ebenso die Einträge in
 * `WorldSeasonRecord.divs[Land][Index]` und die Statistik-Schlüssel (`scorers`/`pstats`).
 */
export const leanDivKey = (country: string, idx: number) => `${country}|${idx}`;
/** Index der Staffel `i` der tieferen Ebene `tier` (3/4, engine/worldDeep.ts): 100 + i bzw. 200 + i. */
export const deepIdx = (tier: number, i: number) => 100 * (tier - 2) + i;
/** Ebene (1–4) und Staffel (0-basiert) eines Index. */
export function leanTierOf(idx: number): { tier: number; group: number } {
  if (idx >= 100) return { tier: 2 + Math.floor(idx / 100), group: idx % 100 };
  return idx === 0 ? { tier: 1, group: 0 } : { tier: 2, group: idx - 1 };
}

/** Paarungen eines Spieltags (Index-Paare [Heim, Gast]) nach dem Kreisverfahren; bei ungerader Zahl setzt einer aus. */
export function leanPairs(n: number, md: number): [number, number][] {
  const m = n % 2 ? n + 1 : n; // gerade Zahl; Index n = spielfrei
  const half = m - 1;
  const second = md > half;
  const r = (md - 1) % half;
  const out: [number, number][] = [];
  for (let i = 0; i < m / 2; i++) {
    const a = i === 0 ? m - 1 : (r + i) % half;
    const b = (r + half - i) % half;
    if (a >= n || b >= n) continue;
    // Heimrecht wechselt je Runde; in der Rückrunde getauscht.
    const swap = (i === 0 ? r % 2 === 1 : i % 2 === 1) !== second;
    out.push(swap ? [b, a] : [a, b]);
  }
  return out;
}
export const leanMatchdays = (n: number) => 2 * ((n % 2 ? n + 1 : n) - 1);
const perDay = (n: number) => Math.floor(n / 2);

const DAY = 86_400_000;
const dateCache = new Map<string, string[]>();
/**
 * Termine der Spieltage einer Saison (Index = Spieltag − 1): gleichmäßig von Mitte August bis
 * Ende Mai, jeweils der nächste Sonntag; fallen zwei Spieltage auf denselben Sonntag (lange
 * Ligen), rückt der frühere auf den Mittwoch davor.
 */
export function leanDates(season: string, total: number): string[] {
  const y = seasonStartYear(season);
  return spreadDates(`${season}|${total}`, Date.UTC(y, 7, 12), Date.UTC(y + 1, 4, 28), total);
}
/** Termine einer Saison im Kalenderjahr `year`: Mitte Februar bis Ende November, sonntags (wie `leanDates`). */
export function calDates(year: number, total: number): string[] {
  return spreadDates(`c${year}|${total}`, Date.UTC(year, 1, 12), Date.UTC(year, 10, 24), total);
}
/** Termine einer Liga: Kalenderjahr-Saison (`d.y`) oder August bis Mai der Saison. */
export const divDates = (d: LeanDiv, season: string, total: number): string[] => (d.y != null ? calDates(d.y, total) : leanDates(season, total));

function spreadDates(ck: string, t0: number, t1: number, total: number): string[] {
  const hit = dateCache.get(ck);
  if (hit) return hit;
  const days = Math.round((t1 - t0) / DAY);
  const sunday = (t: number) => t + ((7 - new Date(t).getUTCDay()) % 7) * DAY;
  const raw = Array.from({ length: total }, (_, i) => sunday(t0 + Math.floor(((i + 1) / total) * days) * DAY));
  for (let i = 0; i < total - 1; i++) if (raw[i] === raw[i + 1]) raw[i] -= 4 * DAY;
  const out = raw.map((t) => new Date(t).toISOString().slice(0, 10));
  if (dateCache.size > 80) dateCache.clear();
  dateCache.set(ck, out);
  return out;
}

/**
 * Tag des Saisonwechsels einer Kalenderjahr-Liga nach der Saison `year`: verteilt je Land auf den 5. Dezember bis
 * 8. Januar (Rechenzeit: nicht alle Länder am selben Tag).
 */
export function calRollDate(key: string, year: number): string {
  return new Date(Date.UTC(year, 11, 5) + (hashStr(`calroll:${key}`) % 35) * DAY).toISOString().slice(0, 10);
}

/** Welche Länder laufen über diese Simulation? Alle außer dem Heimatland und der DDR bei Heimat Deutschland (echte Divisionen). */
function leanCountry(g: Game, key: string): boolean {
  const cc = COUNTRY_BY_KEY[key]?.cc;
  const home = homeCountryOf(g);
  return !cc || !(cc === home || (home === 'ger' && cc === 'gdr'));
}

/** Laufende Saison anlegen (idempotent je Saison). */
export function ensureWorldLive(g: Game): WorldLive | null {
  const w = g.world;
  if (!w || !g.euroClubs) return null;
  // Landespokale (game/worldCups.ts): auch für laufende Saisons älterer Spielstände nachrüsten.
  // Im Modus des Landes (data/nationalCups); Länder ohne Pokal in der Zeit fehlen. Ligapokale nur, wo es sie gab.
  const cups = (league = false) => {
    const out: NonNullable<WorldLive['cups']> = {};
    for (const c of Object.values(w.countries)) {
      if (!c.active || !leanCountry(g, c.name)) continue;
      const cup = league ? newLeagueCup(g, c) : newLeanCup(g, c);
      if (cup) out[c.name] = cup;
    }
    return out;
  };
  if (w.live?.season === g.season) {
    if (!w.live.cups) {
      // Mitten in der Saison nachgerüstet: fällige Runden sofort nachholen (Ergebnisse hängen nur an Land/Saison/Runde).
      w.live.cups = cups();
      worldCupsDaily(g, g.season, w.live.cups, g.calendar.currentDate);
    }
    if (!w.live.lcups) {
      w.live.lcups = cups(true);
      worldCupsDaily(g, g.season, w.live.lcups, g.calendar.currentDate);
    }
    return w.live;
  }
  // Kalenderjahr-Ligen laufen über den Sommer weiter (vom Saisonwechsel übrig gelassen, `calendarCarry`).
  const carry = w.live && w.live.season !== g.season ? w.live.divs : {};
  const live: WorldLive = { season: g.season, divs: {}, cups: cups(), lcups: cups(true) };
  const year = seasonStartYear(g.season);
  for (const c of Object.values(w.countries)) {
    if (!c.active || !leanCountry(g, c.name)) continue;
    if (c.ovs && calendarLeague(c.name, year)) {
      const k = leanDivKey(c.name, 0);
      const ids = c.tiers[0].filter((id) => g.euroClubs![id]);
      // Übrig vom Saisonwechsel; sonst (neues Spiel, Wechsel zum Kalenderjahr) das laufende Jahr – bisherige Spieltage holt worldLiveDaily nach.
      if (carry[k]?.y != null) live.divs[k] = carry[k];
      else if (ids.length >= 4) live.divs[k] = { ids, md: 0, n: leanMatchdays(ids.length), r: '', y: Number(g.calendar.currentDate.slice(0, 4)) };
      continue;
    }
    [c.tiers[0] ?? [], ...secondGroups(c)].forEach((ids0, t) => {
      const ids = ids0.filter((id) => g.euroClubs![id]);
      if (ids.length < 4) return;
      live.divs[leanDivKey(c.name, t)] = { ids, md: 0, n: leanMatchdays(ids.length), r: '' };
    });
    // Tiefere Ebenen (engine/worldDeep.ts): jede Staffel eine eigene Liga.
    (c.deep ?? []).forEach((_, k) => deepGroupsOf(c, k).forEach((ids0, i) => {
      const ids = ids0.filter((id) => g.euroClubs![id]);
      if (ids.length >= 4) live.divs[leanDivKey(c.name, deepIdx(k + 3, i))] = { ids, md: 0, n: leanMatchdays(ids.length), r: '' };
    }));
  }
  w.live = live;
  return live;
}

const G36 = (n: number) => Math.min(35, Math.max(0, n)).toString(36);
function playMatchday(g: Game, key: string, d: WorldLiveDiv): void {
  const md = d.md + 1;
  const rnd = mulberry32(hashStr(d.y != null ? `wl:${key}:c${d.y}:md${md}` : `wl:${key}:${g.season}:md${md}`));
  // Torniveau des Landes und Jahrzehnts (Serie A der 80er ≈ 2,1 Tore, Eredivisie ≈ 3,1; data/worldGoals.ts)
  const country = key.split('|')[0], yr = d.y ?? seasonStartYear(g.season);
  const gf = worldGoalFactor(country, yr);
  // Heimvorteil des Landes und Jahrzehnts (Spanien der 70er 2,3 : 1 Heim-/Auswärtstore, heute ≈ 1,2–1,3)
  const hr = worldHomeRatio(country, yr);
  let out = '';
  for (const [h, a] of leanPairs(d.ids.length, md)) {
    const [hg, ag] = worldMatchGoals(g.euroClubs![d.ids[h]]?.strength ?? 50, g.euroClubs![d.ids[a]]?.strength ?? 50, rnd, gf, hr);
    out += G36(hg) + G36(ag);
  }
  d.r += out;
  d.md = md;
}

/** Täglich: alle Auslandsligen bis zum Kalenderstand spielen (auch Nachholen nach dem Laden älterer Spielstände). */
export function worldLiveDaily(g: Game, today: string): void {
  if (!g.world) return;
  const live = ensureWorldLive(g);
  if (!live) return;
  let rolled = false;
  for (const [key, d] of Object.entries(live.divs)) {
    if (d.md < d.n) {
      const dates = divDates(d, live.season, d.n);
      while (d.md < d.n && dates[d.md] <= today) playMatchday(g, key, d);
    }
    if (d.y != null && d.md >= d.n && today >= calRollDate(key, d.y)) { calendarRollover(g, live, key, d); rolled = true; }
  }
  // Auf-/Absteiger einer Kalenderjahr-Liga: Kader sofort umziehen bzw. anlegen (Wechselfenster im Januar braucht sie).
  if (rolled && g.worldPool) ensureWorldPool(g);
  if (rolled) ensureWorldHeads(g); // Trainer: Aufsteiger bekommen einen, Absteiger geben ihn frei (wie beim Laden)
  if (live.cups) worldCupsDaily(g, live.season, live.cups, today);
  if (live.lcups) worldCupsDaily(g, live.season, live.lcups, today);
  worldRelDaily(g, live); // Relegation/Play-offs nach dem letzten Spieltag (game/relegationWorld.ts)
}

/**
 * Saisonwechsel einer Kalenderjahr-Liga (verteilt auf Dezember/Januar, `calRollDate`): Saison als beendet merken
 * (`world.calDone`, Endtabelle für den Saisonwechsel im Sommer), Auf-/Abstieg und Stärke fürs neue Jahr
 * (game/overseasLeagues.ts), neue Saison anlegen – außer das Land spielt ab der nächsten Saison wieder August bis Mai.
 */
function calendarRollover(g: Game, live: WorldLive, k: string, d: WorldLiveDiv): void {
  const w = g.world!;
  const key = k.split('|')[0];
  const order = leanTable(d, key, live.season).map((r) => r.clubId);
  (w.calDone ??= {})[key] = { ids: d.ids, r: d.r, y: d.y };
  delete live.divs[k];
  const next = d.y! + 1;
  const c = w.countries[key];
  if (!c?.active) return;
  leagueCalendarRollover(g, key, next, order);
  if (!calendarLeague(key, next)) return; // ab der nächsten Saison wieder August bis Mai: Pause bis zum Sommer
  const ids = c.tiers[0].filter((id) => g.euroClubs![id]);
  if (c.active && ids.length >= 4) live.divs[k] = { ids, md: 0, n: leanMatchdays(ids.length), r: '', y: next };
}

/** Nach dem Saisonwechsel im Sommer: nur die laufenden Kalenderjahr-Ligen bleiben (für `ensureWorldLive`). */
export function calendarCarry(live: WorldLive | undefined): WorldLive | undefined {
  if (!live) return undefined;
  const divs = Object.fromEntries(Object.entries(live.divs).filter(([, d]) => d.y != null && d.md < d.n));
  return Object.keys(divs).length ? { season: live.season, divs } : undefined;
}

/** Punkte je Sieg im Land in der Saison (data/world/countries.ts `points3From`). */
export const leanWinPts = (key: string, season: string): number => {
  const c = COUNTRY_BY_KEY[key];
  // Länder außerhalb der Weltdaten (erste Ligen aller Länder): 3 Punkte ab 1995 wie fast überall.
  return seasonStartYear(season) >= (c ? c.points3From : 1995) ? 3 : 2;
};

/** Alle Spiele einer schlanken Liga: gespielte mit Ergebnis, kommende mit `null` (bis Spieltag `played`). */
export interface LeanGame { md: number; date: string; home: string; away: string; hg: number | null; ag: number | null; hh: number; ha: number }
export function leanGames(d: LeanDiv, season: string, played?: number): LeanGame[] {
  const n = d.ids.length, total = leanMatchdays(n), per = perDay(n);
  const done = Math.min(total, played ?? Math.floor(d.r.length / (2 * per || 1)));
  const dates = divDates(d, season, total);
  const out: LeanGame[] = [];
  for (let md = 1; md <= total; md++) {
    const pairs = leanPairs(n, md);
    for (let j = 0; j < pairs.length; j++) {
      const o = ((md - 1) * per + j) * 2;
      const ok = md <= done && o + 1 < d.r.length;
      out.push({ md, date: dates[md - 1], home: d.ids[pairs[j][0]], away: d.ids[pairs[j][1]], hg: ok ? parseInt(d.r[o], 36) : null, ag: ok ? parseInt(d.r[o + 1], 36) : null, hh: -1, ha: -1 });
    }
  }
  return out;
}
/** Gespielte Spiele als Ergebnis-Tupel (wie game/leagueResults.ts – für Tabellen nach Spieltag, Heim/Auswärts, Form). */
export const leanResTuples = (games: LeanGame[]): ResTuple[] =>
  games.filter((x) => x.hg != null).map((x) => [x.md, x.date, x.home, x.away, x.hg!, x.ag!, -1, -1]);

export interface LeanTableRow { clubId: string; pos: number; p: number; w: number; d: number; l: number; gf: number; ga: number; pts: number; cs: number; form: ('W' | 'D' | 'L')[] }
/** Tabelle einer schlanken Liga (Punkte nach der Regel des Landes; Reihenfolge Punkte, Tordifferenz, Tore). */
export function leanTable(d: LeanDiv, key: string, season: string): LeanTableRow[] {
  const wp = leanWinPts(key, d.y != null ? String(d.y) : season);
  const rows = new Map<string, LeanTableRow>(d.ids.map((id) => [id, { clubId: id, pos: 0, p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0, cs: 0, form: [] }]));
  const put = (id: string, gf: number, ga: number) => {
    const r = rows.get(id)!;
    r.p++; r.gf += gf; r.ga += ga;
    if (ga === 0) r.cs++;
    if (gf > ga) { r.w++; r.pts += wp; r.form.push('W'); } else if (gf === ga) { r.d++; r.pts++; r.form.push('D'); } else { r.l++; r.form.push('L'); }
  };
  for (const x of leanGames(d, season)) if (x.hg != null) { put(x.home, x.hg, x.ag!); put(x.away, x.ag!, x.hg); }
  return [...rows.values()]
    .sort((a, b) => b.pts - a.pts || (b.gf - b.ga) - (a.gf - a.ga) || b.gf - a.gf || a.clubId.localeCompare(b.clubId))
    .map((r, i) => ({ ...r, pos: i + 1, form: r.form.slice(-5) }));
}

/** Laufende Liga eines Landes (Index wie `leanDivKey`; null: Land läuft nicht schlank bzw. hat die Liga nicht). */
export function worldLiveDiv(g: Game, key: string, idx: number): WorldLiveDiv | null {
  return ensureWorldLive(g)?.divs[leanDivKey(key, idx)] ?? null;
}

/** Zahl der laufenden Ligen eines Landes in der schlanken Simulation (1. Liga + Staffeln). */
export function worldLiveDivCount(g: Game, key: string): number {
  const live = ensureWorldLive(g);
  let n = 0;
  while (live?.divs[leanDivKey(key, n)]) n++;
  return n;
}

/** Saisonende: alle Ligen zu Ende spielen; Endtabellen für engine/world.ts und die Ligen für die Historie. */
export interface WorldLiveEnd {
  fixed: Record<string, FixedCountryResult>;
  divs: Record<string, (LeanDiv | null)[]>;
  /** Landespokale mit allen Runden und die Torschützenlisten (`Land|Ebene`, Pokal `Land|cup`) für die Historie. */
  cups: Record<string, LeanCup>;
  /** Ligapokale (nur Länder mit Ligapokal) und ihre Sieger. */
  lcups: Record<string, LeanCup>;
  lcupWinners: Record<string, string>;
  scorers: Record<string, [string, string, string, number][]>;
  pstats: Record<string, PackedStats>;
  /** Tiefere Ebenen je Land: [Ebene 3, Ebene 4] → Staffeln (für `WorldSeasonRecord.deep`). */
  deep: Record<string, LeanDiv[][]>;
  /** Relegation/Play-offs je Land (game/relegationWorld.ts) – Platztausch nach advanceWorldSeason, dann Historie. */
  rel: Record<string, RelRecord[]>;
}
export function worldLiveResults(g: Game): WorldLiveEnd {
  const fixed: Record<string, FixedCountryResult> = {}, divs: Record<string, (LeanDiv | null)[]> = {};
  const scorers: WorldLiveEnd['scorers'] = {};
  const pstats: WorldLiveEnd['pstats'] = {};
  const deep: WorldLiveEnd['deep'] = {};
  const live = ensureWorldLive(g);
  if (!live) return { fixed, divs, cups: {}, lcups: {}, lcupWinners: {}, scorers, pstats, deep, rel: {} };
  // Kalenderjahr-Ligen: Endtabelle = zuletzt beendete Saison (`calDone`); die laufende spielt über den Sommer weiter.
  const all: [string, LeanDiv & { md?: number; n?: number }][] = Object.entries(live.divs).filter(([, d]) => d.y == null);
  for (const [key, d] of Object.entries(g.world!.calDone ?? {})) all.push([leanDivKey(key, 0), d]);
  if (g.world!.calDone) delete g.world!.calDone;
  for (const [k, d] of all) {
    if (d.md != null) while (d.md < d.n!) playMatchday(g, k, d as WorldLiveDiv);
    const [key, t] = k.split('|');
    const order = leanTable(d, key, live.season).map((r) => r.clubId);
    const fx = (fixed[key] ??= { t1: [], t2: [] });
    const idx = Number(t);
    if (idx >= 100) {
      // Tiefere Ebene: Endtabelle an die Welt, Ergebnisse in die (kurze) Historie; keine Kader → keine Einzelstatistik.
      const { tier, group } = leanTierOf(idx);
      const lv = ((fx.deep ??= [])[tier - 3] ??= []);
      lv[group] = order;
      const dl = ((deep[key] ??= [])[tier - 3] ??= []);
      dl[group] = { ids: d.ids, r: d.r };
      continue;
    }
    if (idx === 0) fx.t1 = order; else (fx.t2g ??= [])[idx - 1] = order;
    const list = (divs[key] ??= [null, null]);
    while (list.length <= idx) list.push(null);
    list[idx] = d.y != null ? { ids: d.ids, r: d.r, y: d.y } : { ids: d.ids, r: d.r };
    const st = leanStats(g, d, live.season, 10);
    if (st.goals.length) { scorers[k] = packScorers(st.goals); pstats[k] = packStats(st); }
  }
  worldRelDaily(g, live, true); // Relegation aller Länder entscheiden (Ligen sind jetzt fertig)
  // Länder ohne 1. Liga in der schlanken Rechnung (zu wenige Vereine) rechnet die Welt wie bisher.
  for (const key of Object.keys(fixed)) if (!fixed[key].t1.length) { delete fixed[key]; delete divs[key]; }
  // 2. Ebene: alle Staffeln hintereinander (`t2`), einzeln in `t2g` (fehlende Staffel = leer → Welt rechnet sie).
  for (const fx of Object.values(fixed)) if (fx.t2g) { fx.t2g = Array.from(fx.t2g, (x) => x ?? []); fx.t2 = fx.t2g.flat(); }
  // Landespokale zu Ende spielen: der Sieger geht an die Welt.
  const cupEnd = finishWorldCups(g, live.season, live.cups ?? {});
  const cups: WorldLiveEnd['cups'] = {};
  for (const [key, id] of Object.entries(cupEnd.winners)) {
    if (!fixed[key]) continue;
    fixed[key].cup = id;
    cups[key] = cupEnd.cups[key];
    const st = leanCupStats(g, key, live.season, cups[key], 10);
    if (st.goals.length) { scorers[`${key}|cup`] = packScorers(st.goals); pstats[`${key}|cup`] = packStats(st); }
  }
  const lcupEnd = finishWorldCups(g, live.season, live.lcups ?? {});
  // Lücken (Staffel ohne Liga) als leere Tabellen: die Welt rechnet sie selbst.
  for (const fx of Object.values(fixed)) if (fx.deep) fx.deep = Array.from(fx.deep, (lv) => Array.from(lv ?? [], (x) => x ?? []));
  for (const [key, lv] of Object.entries(deep)) deep[key] = Array.from(lv, (x) => Array.from(x ?? [], (d) => d ?? { ids: [], r: '' }));
  const rel = Object.fromEntries(Object.entries(live.rel ?? {}).filter(([, v]) => v.length));
  return { fixed, divs, cups, lcups: lcupEnd.cups, lcupWinners: lcupEnd.winners, scorers, pstats, deep, rel };
}
