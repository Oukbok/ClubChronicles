// =============================================================================
// EUROPA IM HINTERGRUND — Ligen der Welt auf Detailstufe 3 („Profil“)
// -----------------------------------------------------------------------------
// Mehrere Staffeln der 2. Ebene: engine/worldSecond.ts.
// Jeder ausländische Verein ist nur ein schlanker Eintrag (EuroClub: Name, Land,
// Stärke, Farben) plus Meta (Größe, Liga-Ebene). Eine Saison wird am Saisonende
// in einem Rutsch per Poisson-Ergebnissen durchgerechnet (doppelte Runde, Auf-/
// Abstieg, Pokalsieger). Kosten: ~20 Länder × 2 Ligen × ~300 Spiele ≈ wenige
// Millisekunden pro Saison, Speicher < 100 KB – bleibt über Jahrzehnte schlank.
//
// Stärke entwickelt sich über eine dauerhafte „Größe“ (Stadt, Tradition, Geld)
// plus Landesniveau (verschiebt sich über die Jahrzehnte) plus Zufall. Erfolge
// vergrößern einen Verein langsam, Abstiege lassen ihn schrumpfen. Keine
// künstlichen Ausgleiche: wer groß ist, bleibt meist oben – aber nicht immer.
//
// Aus den Ergebnissen ergeben sich Landesmeister, Pokalsieger, Koeffizienten
// (5-Jahres-Wertung) und daraus die Europapokal-Starter der nächsten Saison.
// =============================================================================

import { allEuroClubs, EuroClub, EuroCompId } from '../data/europe';
import { COUNTRY_SEEDS } from '../data/worldSeed';
import { CupState } from '../types';
import { WorldSeasonRecord, WorldState, WORLD_DEEP_KEEP, WORLD_TABLES_KEEP } from './worldTypes';
import { clamp, gauss, hash, poisson, rng } from './worldRandom';
import { applySplits, countryLevel, ensureCountryPool, fillCountry, makeCountry, softClubStrength, targetStrength } from './worldCountries';
import { euroParticipants, pushCoef, seasonEuroPoints } from './worldEuro';
import { seedCoefficients } from './coefSeed';
import { seasonCoefPoints } from './coefPoints';
import { HOME_TITLE_KEY, recordEuroTitles } from './leagueRepTitles';
import { noteDeepPlaces, notePlaces } from './worldPlaces';
import { cupField, enforceWorldReserves } from './worldReserves';
import { nationalCup } from '../data/nationalCups';
import { exchangeSecond, secondGroups } from './worldSecond';
import { historicPromotion } from './worldHistoryPromo';
import { deepGroupsOf, deepStrength, exchangeDeep, poolShift } from './worldDeep';

// Aufgeteilt (Dateien < 600 Zeilen): Typen in worldTypes.ts, Länder/Vereine/Teilungen in
// worldCountries.ts, Koeffizienten/Rangliste/Starter in worldEuro.ts – hier weitergereicht.
export * from './worldTypes';
export { REP_LEVEL_K, legacyCountryLevel, countryLevel, softClubStrength, makeCountry, fillCountry, ensureCountryPools, ensureCountryPool, applySplits } from './worldCountries';
export { seasonEuroPoints, coefSum, countryRanking, germanRank, euroParticipants } from './worldEuro';

// -----------------------------------------------------------------------------
// Aufbau 1975
// -----------------------------------------------------------------------------
export function initWorld(euroClubs: Record<string, EuroClub>, year = 1975, opts?: WorldInitOpts): WorldState {
  const w: WorldState = {
    version: 1, countries: {}, meta: {}, germanCoef: [], participants: null, history: [], nextId: 1, repV: 2,
  };
  const r = rng(hash('world-init'));
  for (const seed of COUNTRY_SEEDS) w.countries[seed.name] = makeCountry(seed);
  // Bekannte Europapokal-Vereine als Spitzenclubs ihres Landes übernehmen.
  const known = Object.values(allEuroClubs()).filter((c) => euroClubs[c.id]);
  for (const ec of known) {
    const c = w.countries[ec.country];
    if (!c) continue;
    const level = countryLevel(c, year);
    const size = clamp((ec.strength - level + 5) / 16, 0.3, 0.95);
    w.meta[ec.id] = { country: c.name, size, home: size, cycle: 0 };
    c.tiers[0].push(ec.id);
    c.spareCities = c.spareCities.filter((x) => x !== ec.city);
  }
  for (const c of Object.values(w.countries)) {
    // Zu viele bekannte Vereine? Schwächste in die 2. Liga.
    c.tiers[0].sort((a, b) => euroClubs[b].strength - euroClubs[a].strength);
    while (c.tiers[0].length > c.tier1) c.tiers[1].push(c.tiers[0].pop()!);
    fillCountry(w, euroClubs, c, year, r);
    c.lastTable = [...c.tiers[0]].sort((a, b) => euroClubs[b].strength - euroClubs[a].strength);
  }
  // Start in einem späteren Jahr / mit Weltdaten / anderem Heimatland (engine/worldData.ts).
  if (opts?.overlay) opts.overlay(w, euroClubs, year, r);
  // Ohne Overlay (Start 1975 in Deutschland, Vorschau): echte Fünfjahreswertung der Vorsaisons;
  // mit Overlay setzt sie engine/worldData.ts vor der Wahl der Starter.
  else seedCoefficients(w, year, 'Deutschland');
  return w;
}

/** Erweiterung des Aufbaus (Startjahr, Weltdaten, Heimatland) – siehe engine/worldData.ts. */
export interface WorldInitOpts {
  overlay?: (w: WorldState, euroClubs: Record<string, EuroClub>, year: number, r: () => number) => void;
}

/** Schlüssel des Heimatlandes in der Koeffizienten-Rechnung (früher fest „Deutschland“). */
const HOME_KEY = '__home__';

/** Länder, deren Ligen das Spiel selbst Spiel für Spiel rechnet (voll simulierte Länder). */
/** `next` = fertige Ligen der Folgesaison (Länder „Spiel für Spiel“); fehlt es, regelt die Welt Auf- und Abstieg selbst. */
export interface FixedCountryResult { t1: string[]; t2: string[]; /** Endtabellen je Staffel der 2. Ebene (mehrgleisig; `t2` = alle hintereinander). */ t2g?: string[][]; next?: string[][]; /** Pokalsieger aus dem ausgespielten Landespokal (game/worldCups.ts). */ cup?: string; /** Endtabellen der tieferen Ebenen: [Ebene 3, Ebene 4] → Staffeln (engine/worldDeep.ts). */ deep?: string[][][] }

// -----------------------------------------------------------------------------
// Eine Liga durchrechnen
// -----------------------------------------------------------------------------
interface Row { id: string; pts: number; gd: number; gf: number }

/**
 * Ergebnis eines Ligaspiels der Welt: Poisson-Tore aus dem Stärkeunterschied mit Heimvorteil.
 * `goalF` = Torniveau je Land und Jahrzehnt (data/worldGoals.ts, nur die Ligen; 1 = unverändert).
 * Dasselbe Modell für die Saison in einem Zug (`playLeague`) und die Spieltag-Simulation
 * der Auslandsligen (game/worldLeagues.ts) – so bleibt die Dominanz der Großen je Land gleich.
 */
export function worldMatchGoals(homeStr: number, awayStr: number, r: () => number, goalF = 1, homeR = 1.45 / 1.1): [number, number] {
  const diff = (homeStr - awayStr) / 10;
  // `homeR` = Heimtore / Auswärtstore bei gleicher Stärke (data/worldGoals.ts `worldHomeRatio`, je Land und
  // Jahrzehnt); die Summe 2,55 bleibt, damit das Torniveau `goalF` unverändert gilt. Ohne Angabe 1,45 / 1,10.
  const h0 = 2.55 * homeR / (1 + homeR), a0 = 2.55 / (1 + homeR);
  const lh = clamp(h0 * Math.exp(diff * 0.55), 0.25, 4) * goalF;
  const la = clamp(a0 * Math.exp(-diff * 0.55), 0.2, 3.5) * goalF;
  return [poisson(lh, r), poisson(la, r)];
}

function playLeague(ids: string[], euroClubs: Record<string, EuroClub>, winPts: number, r: () => number): string[] {
  const rows: Record<string, Row> = {};
  for (const id of ids) rows[id] = { id, pts: 0, gd: 0, gf: 0 };
  for (const h of ids) {
    for (const a of ids) {
      if (h === a) continue;
      const [gh, ga] = worldMatchGoals(euroClubs[h].strength, euroClubs[a].strength, r);
      const rh = rows[h], ra = rows[a];
      rh.gf += gh; ra.gf += ga; rh.gd += gh - ga; ra.gd += ga - gh;
      if (gh > ga) rh.pts += winPts; else if (ga > gh) ra.pts += winPts; else { rh.pts++; ra.pts++; }
    }
  }
  return Object.values(rows)
    .sort((x, y) => y.pts - x.pts || y.gd - x.gd || y.gf - x.gf || x.id.localeCompare(y.id))
    .map((x) => x.id);
}

/** Pokalsieger: K.-o.-Lotterie mit Stärke-Gewichtung (Außenseiter gewinnen manchmal). */
function playCup(ids: string[], euroClubs: Record<string, EuroClub>, r: () => number): string {
  let field = [...ids].sort(() => r() - 0.5);
  while (field.length > 1) {
    const next: string[] = [];
    for (let i = 0; i < field.length; i += 2) {
      const a = field[i], b = field[i + 1];
      if (!b) { next.push(a); continue; }
      const d = euroClubs[a].strength - euroClubs[b].strength;
      const pA = 1 / (1 + Math.exp(-d / 5));
      next.push(r() < pA ? a : b);
    }
    field = next;
  }
  return field[0];
}

// -----------------------------------------------------------------------------
// Saisonwechsel
// -----------------------------------------------------------------------------
export interface WorldSeasonResult {
  notes: string[];
  participants: Record<EuroCompId, string[]>;
}

/**
 * Rechnet die abgelaufene Saison aller ausländischen Ligen durch, wertet den
 * Europapokal aus und bestimmt die ausländischen Starter der neuen Saison.
 * @param endYear      Kalenderjahr des Saisonendes (z. B. 1976 für 1975/76)
 * @param winPts       Punkte pro Sieg (2 bzw. 3 ab 1995)
 * @param germanIds    IDs der deutschen Vereine (für den deutschen Koeffizienten)
 */
export function advanceWorldSeason(
  w: WorldState, euroClubs: Record<string, EuroClub>, season: string, endYear: number,
  winPts: number, cups: Record<EuroCompId, CupState | null> | undefined,
  isGerman: (id: string) => boolean,
  fixed?: Record<string, FixedCountryResult>,
  /** Ligaruf fortschreiben (engine/leagueRep.ts) – nach Koeffizienten und Teilungen, vor der Stärkeentwicklung. */
  beforeStrength?: (endYear: number) => void,
): WorldSeasonResult {
  const r = rng(hash(`world:${season}`));
  const notes: string[] = [];
  const rec: WorldSeasonRecord = { season, champions: {}, cupWinners: {} };

  // 1) Koeffizienten aus dem abgelaufenen Europapokal
  // Punkte nach dem UEFA-Modell der Epoche (engine/coefPoints.ts); `pts` (alte Erfolgsformel) nur für die Vereinsgröße unten.
  const pts = seasonEuroPoints(cups);
  const cpts = seasonCoefPoints(cups);
  const byCountry: Record<string, { p: number; n: number }> = {};
  const add = (country: string, id: string) => {
    const e = (byCountry[country] ??= { p: 0, n: 0 });
    e.p += cpts[id]; e.n++;
  };
  for (const id of Object.keys(cpts)) {
    if (isGerman(id)) add(HOME_KEY, id);
    else if (euroClubs[id]) add(euroClubs[id].country, id);
  }
  for (const c of Object.values(w.countries)) {
    if (!c.active) continue;
    const e = byCountry[c.name];
    pushCoef(c.coef, e ? e.p / e.n : 0);
  }
  const de = byCountry[HOME_KEY];
  pushCoef(w.germanCoef, de ? de.p / de.n : 0);
  // Titelanteile für die Dominanz im Ligaruf (engine/leagueRepTitles.ts)
  recordEuroTitles(w, endYear, cups as never, (id) => (isGerman(id) ? HOME_TITLE_KEY : euroClubs[id]?.country ?? null));
  // Europapokal-Erfolg vergrößert Vereine leicht (Geld, Ruf).
  for (const [id, p] of Object.entries(pts)) {
    const m = w.meta[id];
    if (m) m.size = clamp(m.size + (p - 3) * 0.004, 0, 1);
  }

  // 2) Ligen spielen
  for (const c of Object.values(w.countries)) {
    if (!c.active) continue;
    const fx = fixed?.[c.name];
    // Vorgegebene Endtabelle (Spiel für Spiel bzw. schlanke Spieltag-Simulation); fehlende Vereine hinten anfügen,
    // eine nicht vorgegebene 2. Liga rechnet die Welt selbst.
    const given = (ids: string[], tier: string[]) => { const got = ids.filter((id) => w.meta[id]); return fx?.next ? got : [...got, ...tier.filter((id) => !got.includes(id))]; };
    const t1 = fx ? given(fx.t1, c.tiers[0]) : playLeague(c.tiers[0], euroClubs, winPts, r);
    // 2. Ebene Staffel für Staffel (engine/worldSecond.ts); eine nicht vorgegebene Staffel rechnet die Welt selbst.
    const groups = secondGroups(c);
    const t2g = groups.map((g, i) => {
      const fg = fx?.t2g?.[i] ?? (groups.length === 1 ? fx?.t2 : fx?.t2.filter((id) => g.includes(id)));
      return fx && (fg?.length || fx.next) ? given(fg ?? [], g) : playLeague(g, euroClubs, winPts, r);
    });
    const t2 = t2g.flat();
    // Tiefere Ebenen (engine/worldDeep.ts) Staffel für Staffel; nicht vorgegebene rechnet die Welt selbst.
    const deepT = (c.deep ?? []).map((_, k) => deepGroupsOf(c, k).map((g, i) => {
      const fg = fx?.deep?.[k]?.[i];
      return fg?.length ? given(fg, g) : playLeague(g, euroClubs, winPts, r);
    }));
    const champ = t1[0];
    // Landespokal nur, wenn das Land in der Saison einen hatte (data/nationalCups, z. B. Brasilien erst ab 1989).
    const cupHeld = nationalCup(c.name, endYear - 1).held;
    const cupWinner = fx?.cup && w.meta[fx.cup] ? fx.cup
      : cupHeld ? playCup(cupField(c.name, endYear - 1, [...c.tiers[0], ...(c.tiers[1] ?? [])]), euroClubs, r) : undefined;
    c.lastTable = t1;
    c.lastChampion = champ;
    c.lastCupWinner = cupWinner;
    c.titles[champ] = (c.titles[champ] ?? 0) + 1;
    rec.champions[c.name] = champ;
    if (cupWinner) rec.cupWinners[c.name] = cupWinner;
    (rec.tables ??= {})[c.name] = [...t1];
    notePlaces(w, endYear - 1, t1, t2g); // komplette Platzierungs-Historie je Verein (engine/worldPlaces.ts)
    deepT.forEach((gs, k) => noteDeepPlaces(w, endYear - 1, k + 3, gs));

    // Größe: Meister/Spitzenplätze wachsen, Absteiger schrumpfen.
    t1.forEach((id, i) => {
      const m = w.meta[id];
      const rel = 1 - i / Math.max(1, t1.length - 1);
      m.size = clamp(m.size + (rel - 0.55) * 0.012 + (i === 0 ? 0.006 : 0), 0, 1);
    });
    for (const g of t2g) g.forEach((id, i) => {
      const m = w.meta[id];
      m.size = clamp(m.size + (i < 3 ? 0.01 : -0.004), 0, 1);
    });

    // Auf-/Abstieg in historischer Zahl hin zur Struktur der NEUEN Saison (data/world/structure.ts):
    // wächst eine Liga, steigen mehr auf als ab, schrumpft sie, umgekehrt; mehrere Staffeln der 2. Ebene
    // werden neu verteilt (zusammengelegt/aufgeteilt). Ohne Weltdaten wie bisher 3 bzw. 2, Unterbau 2 je Staffel.
    if (fx?.next) { c.tiers = [fx.next[0].filter((id) => w.meta[id]), fx.next[1].filter((id) => w.meta[id])]; delete c.groups; continue; }
    if (!t2.length) { enforceWorldReserves(c, endYear, (id) => euroClubs[id]?.strength ?? 0); continue; }
    const moved = exchangeSecond(w, euroClubs, c, t1, t2g, endYear, r, deepT[0]);
    if (c.deep?.length) exchangeDeep(w, euroClubs, c, deepT, moved.out, moved.inn, endYear, r);
    // Aufsteiger in historischer Reihenfolge (Länder mit Weltdaten bis 2025/26, engine/worldHistoryPromo.ts);
    // die Staffelmeister der 2. Ebene steigen immer sportlich auf.
    historicPromotion(w, euroClubs, c, t1, endYear, t2g.map((g) => g[0]).filter(Boolean));
    // Zweite Mannschaften (B-Teams) nach den Regeln des Landes (engine/worldReserves.ts).
    enforceWorldReserves(c, endYear, (id) => euroClubs[id]?.strength ?? 0);
  }

  // 3) Staatenteilungen (vor der Stärkeentwicklung, damit neue Ligen mitlaufen)
  notes.push(...applySplits(w, euroClubs, endYear, r));
  beforeStrength?.(endYear);

  // 4) Stärke für die neue Saison: Zug zur Zielstärke + Zufall
  for (const c of Object.values(w.countries)) {
    if (!c.active) continue;
    const level = countryLevel(c, endYear);
    c.tiers.forEach((ids, t) => {
      for (const id of ids) {
        const club = euroClubs[id];
        const m = w.meta[id];
        // Natürliche Größe driftet über Jahrzehnte (Stadtentwicklung, Investoren, Niedergang):
        // ohne Drift gewann derselbe Verein oft 30+ von 50 Titeln (z. B. England).
        // Realismus 12/2026: vorher reiner Zufallsweg (nach 50 Jahren ±0,14) – große Vereine wie die aus Amsterdam
        // oder Madrid fielen in manchen Spielständen ins Mittelmaß, kleine wurden Serienmeister. Jetzt kehrt die
        // natürliche Größe langsam zu ihrem Ausgangswert zurück (dauerhafte Streuung ≈ ±0,06; Abstürze bleiben
        // über Zyklus und Größe möglich).
        m.home0 ??= m.home;
        m.home = clamp(m.home + (m.home0 - m.home) * 0.05 + gauss(r) * 0.02, 0.1, 0.95);
        m.size = clamp(m.size + (m.home - m.size) * 0.06 + gauss(r) * 0.01, 0, 1);
        m.cycle = m.cycle * 0.85 + gauss(r) * 2.6;
        const target = softClubStrength(targetStrength(level, m.size, t) + m.cycle);
        club.strength = Math.round(clamp(club.strength + (target - club.strength) * 0.4 + gauss(r) * 1.5, 40, 86));
      }
    });
    deepStrength(w, euroClubs, c, endYear, r);
  }

  // 4b) Unterbau: Amateurniveau unterhalb der 2. Liga
  for (const c of Object.values(w.countries)) {
    if (!c.active || !c.pool?.length) continue;
    const level = countryLevel(c, endYear);
    for (const id of c.pool) {
      const club = euroClubs[id], m = w.meta[id];
      if (!club || !m) continue;
      m.size = clamp(m.size + gauss(r) * 0.01, 0.02, 0.3);
      const target = targetStrength(level, m.size, 1) - 4 - poolShift(c);
      club.strength = Math.round(clamp(club.strength + (target - club.strength) * 0.4 + gauss(r) * 1.5, 35, 80));
    }
  }

  // 5) Starter der neuen Saison
  const participants = euroParticipants(w, euroClubs, endYear);
  w.participants = participants;
  w.history.push(rec);
  if (w.history.length > 60) w.history.shift();
  for (let i = 0; i < w.history.length - WORLD_DEEP_KEEP; i++) {
    delete w.history[i].deep;
    // Bestenlisten der schlanken 1.-Liga-Länder (`ovs`, ~170 Länder) nur WORLD_DEEP_KEEP Saisons (Spielstand-Größe);
    // ältere Saisons rechnet die Anzeige aus den Ergebnissen nach (competitionCountry.ts archivedStats).
    const ps = w.history[i].pstats;
    if (ps) for (const k of Object.keys(ps)) if (w.countries[k.slice(0, k.lastIndexOf('|'))]?.ovs) delete ps[k];
  }
  for (let i = 0; i < w.history.length - WORLD_TABLES_KEEP; i++) { delete w.history[i].tables; delete w.history[i].divs; delete w.history[i].cups; delete w.history[i].lcups; delete w.history[i].scorers; delete w.history[i].pstats; delete w.history[i].rel; }
  return { notes, participants };
}
