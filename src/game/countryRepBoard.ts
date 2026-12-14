// =============================================================================
// RUF ALLER LÄNDER (Wunsch Pascal 12/2026: Wettbewerbe › International › Ruf)
// -----------------------------------------------------------------------------
// Alle Länder der Welt mit eigener Liga, sortiert nach Ligaruf (dieselben Werte wie die Tabelle
// „Ansehen der Ligen“, game/leagueRepTable.ts, und der Kopf des Länderprofils). Je Land dazu:
// Kontinent, Platz der Vorsaison (Ruf minus Veränderung), Veränderung zur Vorsaison und über fünf
// Saisons, Platz in der Fünfjahreswertung (nur Europa, game/coefBoard.ts), Stärke und Platz der
// Nationalmannschaft (game/national/pool.ts, ranking.ts). Nur Anzeige – liest den Spielstand.
// =============================================================================
import { countryInfo } from '../data/countryFlags';
import { CT_BY_KEY, type ContinentKey } from '../data/world/continents/index';
import { COUNTRY_BY_KEY } from '../data/world/countries';
import { NATION_BY_CODE, confOf, type Conf } from '../data/nationalTeams';
import { seasonStartYear } from '../data/timeline';
import { coefBoard } from './coefBoard';
import { leagueRepRows } from './leagueRepTable';
import { allStrengths } from './national/pool';
import { worldRank } from './national/ranking';
import type { Game } from './state';

/** Kontinent-Schlüssel für den Filter (gleiche Reihenfolge wie im Spiel üblich). */
export type RepConf = Conf;
export const REP_CONFS: { v: RepConf; label: string }[] = [
  { v: 'UEFA', label: 'Europa' }, { v: 'CONMEBOL', label: 'Südamerika' }, { v: 'CONCACAF', label: 'Nord-/Mittelamerika' },
  { v: 'CAF', label: 'Afrika' }, { v: 'AFC', label: 'Asien' }, { v: 'OFC', label: 'Ozeanien' },
];
const CT_CONF: Record<ContinentKey, Conf> = { sa: 'CONMEBOL', na: 'CONCACAF', af: 'CAF', as: 'AFC', oc: 'OFC' };

export interface CountryRepRow {
  key: string;
  name: string;
  league: string;
  conf: RepConf;
  rep: number;
  /** Platz nach Ruf (weltweit). */
  rank: number;
  /** Platz nach dem Ruf der Vorsaison (null = Veränderung unbekannt). */
  prev: number | null;
  d1: number | null;
  d5: number | null;
  /** Platz in der Fünfjahreswertung (null = nicht in der Wertung, z. B. außerhalb Europas). */
  coefRank: number | null;
  /** Stärke der Nationalmannschaft (null = keine im Spiel). */
  nat: number | null;
  /** Platz in der Weltrangliste der Nationalteams. */
  natRank: number | null;
  home: boolean;
}

function confOfKey(key: string, year: number): RepConf {
  const n = NATION_BY_CODE[countryInfo(key).code];
  if (n) return confOf(n, year);
  const ct = CT_BY_KEY[key];
  if (ct) {
    let k = ct.conf[0]?.[1];
    for (const [from, c] of ct.conf) if (year >= from) k = c;
    if (k && CT_CONF[k]) return CT_CONF[k];
  }
  return 'UEFA';
}

export function countryRepBoard(g: Game): CountryRepRow[] {
  const year = seasonStartYear(g.season);
  const rows = leagueRepRows(g).filter((r) => r.tier === 1);
  const coef = g.world ? coefBoard(g) : null;
  const coefRank = new Map((coef?.rows ?? []).map((r) => [r.home ? '__home' : r.key, r.rank]));
  const strengths = allStrengths(g);
  const prevRep = (r: (typeof rows)[number]) => (r.d1 == null ? null : r.rep - r.d1);
  const prevOrder = rows.filter((r) => prevRep(r) != null).sort((a, b) => prevRep(b)! - prevRep(a)! || a.land.localeCompare(b.land, 'de'));
  const prevRank = new Map(prevOrder.map((r, i) => [r.key, i + 1]));
  return rows.map((r, i) => {
    const code = countryInfo(r.key).code;
    const wr = NATION_BY_CODE[code] ? worldRank(g, code) : null;
    return {
      key: r.key,
      name: COUNTRY_BY_KEY[r.key]?.name ?? countryInfo(r.key).name,
      league: r.league,
      conf: confOfKey(r.key, year),
      rep: r.rep,
      rank: i + 1,
      prev: prevRank.get(r.key) ?? null,
      d1: r.d1,
      d5: r.d5,
      coefRank: (r.home ? coefRank.get('__home') : coefRank.get(r.key)) ?? null,
      nat: strengths.get(code) ?? null,
      natRank: wr?.rank ?? null,
      home: r.home,
    };
  });
}

/** Ligaruf eines Landes wie in der Tabelle (für den Kopf des Länderprofils); null = keine Liga im Spiel. */
export function countryRepValue(g: Game, key: string): number | null {
  return leagueRepRows(g).find((r) => r.key === key)?.rep ?? null;
}
