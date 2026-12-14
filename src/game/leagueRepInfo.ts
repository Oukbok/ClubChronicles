// =============================================================================
// LIGAANSEHEN › INFOS ZUR GEWÄHLTEN LIGA (Wunsch Pascal 14.12.2026, Mockup 02 „Reiter in der Box“)
// -----------------------------------------------------------------------------
// Für die rechte Box der Seite Wettbewerbe › Liga › Ligaansehen: Kennzahlen, Verlauf seit 1975 (mit dem
// Heimatland zum Vergleich), „Was das Ansehen bewegt“ je Ursache MIT Saison (wann die Punkte kamen) und die
// Topvereine mit ihrem besten Spieler. Nur Anzeige – liest den Spielstand.
//   Ursachen: mit der Option „Entwicklung der Ligen“ je Saisonwechsel aus `WorldCountry.repWhy`
//   (engine/leagueRep.ts: Europapokal, Titelserie, Lenkung zur Geschichte, Grundgröße, Zufall); ältere Stände
//   ohne `repWhy` zeigen die Veränderung als „Gesamt“. Ohne Option, Übersee und Heimatland folgt das Ansehen
//   der historischen Kurve (data/leagueReputation.ts) – dann „Geschichte“, in Übersee dazu das Ligaprogramm.
//   Untere Ligen (game/leagueRepTiers.ts): Anteil an der 1. Liga und Kaufkraft/Status.
// =============================================================================
import type { Game } from './state';
import { homeCountryKey } from './state';
import { seasonStartYear } from '../data/timeline';
import { repTargetAt } from '../data/leagueReputation';
import { COUNTRY_BY_KEY } from '../data/world/countries';
import { leagueProgram, leaguePower } from './worldInvestors';
import { homeLeagueRep } from './leagueRepGame';
import { lowerTierReps } from './leagueRepTiers';
import { coefBoard } from './coefBoard';
import { worldSquadPreview } from './worldPool';
import type { LeagueRepRow } from './leagueRepTable';

/** Saison-Kürzel zu einem Saisonende (2030 → „29/30“). */
export const seasonShort = (endYear: number) => `${String(endYear - 1).slice(2)}/${String(endYear).slice(2)}`;

export interface RepDriver {
  id: 'eu' | 'dom' | 'hist' | 'base' | 'luck' | 'prog' | 'top' | 'money' | 'total';
  label: string;
  sub: string;
  /** Beitrag je Saison (älteste zuerst), `y` = Jahr des Saisonendes. */
  seasons: { y: number; v: number }[];
  total: number;
}

export interface RepTopClub { id: string; strength: number; titles: number | null; star: { id: string; name: string; ovr: number } | null }

export interface RepInfo {
  /** Ansehen je Jahr seit 1975 (Saisonstart). */
  curve: [number, number][];
  homeCurve: [number, number][] | null;
  coefRank: number | null;
  coefTotal: number | null;
  drivers: RepDriver[];
  clubs: RepTopClub[];
  /** Kurzer Satz zur Lage („stabil“, „steigt“ …) ohne Zahlen der Kennzahlen. */
  trend: 'up' | 'down' | 'flat';
}

const r1 = (v: number) => Math.round(v * 10) / 10;
const WIN = 5;

/** Ansehen der 1. Liga eines Landes im Jahr (Saisonstart) ohne Option bzw. als Kurve. */
function curveRep(g: Game, key: string, year: number, overseas: boolean, home: boolean): number {
  if (home) return homeLeagueRep(g, year);
  return overseas ? Math.min(100, repTargetAt(key, year) + leagueProgram(g, key, year).rep) : repTargetAt(key, year);
}

/** Ansehen der Ebene einer Zeile im Jahr `y` (Saisonstart): echte Werte aus `repHist`, sonst Kurve. */
function repAt(g: Game, row: LeagueRepRow, y: number, now: number): number {
  const c = g.world?.countries[row.country];
  const cc = COUNTRY_BY_KEY[row.country]?.cc;
  let rep1: number;
  const h = c?.rep != null ? c.repHist ?? [] : [];
  const back = now - y; // Saisons zurück
  if (h.length > back && back >= 0) rep1 = h[h.length - 1 - back];
  else rep1 = curveRep(g, row.country, y, row.overseas, row.home);
  if (row.tier === 1) return rep1;
  return lowerTierReps(cc, rep1, leaguePower(g, row.country, y), y, row.tier)[row.tier - 2].rep;
}

function drivers(g: Game, row: LeagueRepRow, year: number): RepDriver[] {
  const c = g.world?.countries[row.country];
  const ys = Array.from({ length: WIN }, (_, i) => year - WIN + 1 + i); // Saisonenden (= Startjahr der Folgesaison)
  const mk = (id: RepDriver['id'], label: string, sub: string, f: (y: number) => number): RepDriver => {
    const seasons = ys.map((y) => ({ y, v: r1(f(y)) }));
    return { id, label, sub, seasons, total: r1(seasons.reduce((a, b) => a + b.v, 0)) };
  };
  if (row.tier > 1) {
    const top = { ...row, tier: 1 };
    return [
      mk('top', 'Ansehen der 1. Liga', 'Die Liga erbt einen Anteil am Ansehen der Liga darüber', (y) => {
        const share = repAt(g, row, y, year) / Math.max(1, repAt(g, top, y, year));
        return share * (repAt(g, top, y, year) - repAt(g, top, y - 1, year));
      }),
      mk('money', 'Kaufkraft und Status', 'Mehr Geld im Land hebt den Anteil, Halbprofis und Amateure senken ihn', (y) => {
        const total = repAt(g, row, y, year) - repAt(g, row, y - 1, year);
        const share = repAt(g, row, y, year) / Math.max(1, repAt(g, top, y, year));
        return total - share * (repAt(g, top, y, year) - repAt(g, top, y - 1, year));
      }),
    ];
  }
  if (c?.rep != null && !row.overseas && !row.home) {
    const why = new Map((c.repWhy ?? []).map((w) => [w[0], w]));
    if (why.size) {
      const col = (i: number) => (y: number) => why.get(y)?.[i] ?? 0;
      return [
        mk('eu', 'Europapokal', 'Platz in der Fünfjahreswertung zieht das Ansehen hin zu „verdientem“ Ruf', col(1)),
        mk('dom', 'Titelserie', 'Zuschlag nur bei mehreren Jahren mit fast allen Europapokalen', col(2)),
        mk('hist', 'Geschichte', 'Lenkung Richtung echtem Ruf je nach Realismus', col(3)),
        mk('base', 'Größe des Landes', 'Zug zurück zur Grundgröße beim Spielstart', col(4)),
        mk('luck', 'Wirtschaft und Generationen', 'Kleiner Zufall je Saison', col(5)),
      ];
    }
    const h = c.repHist ?? [];
    return [mk('total', 'Gesamt', 'Ursachen werden erst ab dem nächsten Saisonwechsel einzeln festgehalten', (y) => {
      const back = year - y;
      return h.length > back + 1 ? h[h.length - 1 - back] - h[h.length - 2 - back] : 0;
    })];
  }
  const out = [mk('hist', 'Geschichte', row.home ? 'Dein Land folgt dem echten Ruf, dazu kommt eine Titelserie' : 'Die Liga folgt dem echten Ruf ihres Landes', (y) => repTargetAt(row.country, y) - repTargetAt(row.country, y - 1))];
  if (row.overseas) out.push(mk('prog', 'Ligaprogramm', 'Geld vom Staat oder von Investoren für die ganze Liga', (y) => leagueProgram(g, row.country, y).rep - leagueProgram(g, row.country, y - 1).rep));
  return out;
}

function topClubs(g: Game, row: LeagueRepRow): RepTopClub[] {
  const c = g.world?.countries[row.country];
  let ids: string[] = [];
  if (row.home) {
    const lg = g.leagues;
    const divs = lg ? [{ tier: lg.playerDivision.tier, ids: g.table.rows.map((r) => r.clubId) }, ...lg.otherDivisions.map((d) => ({ tier: d.tier, ids: d.table.rows.map((r) => r.clubId) }))] : [];
    ids = divs.filter((d) => d.tier === row.tier).flatMap((d) => d.ids);
  } else if (c) ids = row.tier === 1 ? c.tiers[0] ?? [] : row.tier === 2 ? c.tiers[1] ?? [] : c.deep?.[row.tier - 3]?.ids ?? [];
  const strengthOf = (id: string): number => {
    const full = g.clubs[id];
    if (full) {
      const top = full.playerIds.map((p) => g.players[p]?.overall ?? 0).sort((a, b) => b - a).slice(0, 14);
      return top.reduce((a, b) => a + b, 0) / Math.max(1, top.length);
    }
    return g.simClubs[id]?.strength ?? g.euroClubs?.[id]?.strength ?? 0;
  };
  return ids.map((id) => ({ id, s: strengthOf(id) })).sort((a, b) => b.s - a.s).slice(0, 5).map(({ id, s }) => {
    const squad = g.clubs[id] ? g.clubs[id].playerIds.map((p) => g.players[p]).filter(Boolean) : worldSquadPreview(g, id);
    const best = squad.reduce<(typeof squad)[number] | null>((b, p) => (!b || p.overall > b.overall ? p : b), null);
    return { id, strength: Math.round(s), titles: row.tier === 1 && !row.home ? c?.titles?.[id] ?? 0 : null, star: best ? { id: best.id, name: best.fullName, ovr: best.overall } : null };
  });
}

export function leagueRepInfo2(g: Game, row: LeagueRepRow): RepInfo {
  const year = seasonStartYear(g.season);
  const years = Array.from({ length: year - 1975 + 1 }, (_, i) => 1975 + i);
  const curve = years.map((y) => [y, r1(repAt(g, row, y, year))] as [number, number]);
  const homeKey = homeCountryKey(g);
  const homeRow: LeagueRepRow = { ...row, key: homeKey, country: homeKey, tier: 1, home: true, overseas: false };
  const homeCurve = row.home && row.tier === 1 ? null : years.map((y) => [y, r1(repAt(g, homeRow, y, year))] as [number, number]);
  const board = row.tier === 1 && !row.overseas ? coefBoard(g) : null;
  const br = board?.rows.find((r) => (row.home ? r.home : r.key === row.country));
  const d5 = row.d5 ?? 0;
  return {
    curve, homeCurve,
    coefRank: br?.rank ?? null, coefTotal: br ? r1(br.total) : null,
    drivers: drivers(g, row, year),
    clubs: topClubs(g, row),
    trend: d5 > 1 ? 'up' : d5 < -1 ? 'down' : 'flat',
  };
}
