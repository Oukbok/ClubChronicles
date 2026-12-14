// =============================================================================
// ERSTE LIGEN ALLER LÄNDER – Register und Zugriff (Typen in types.ts, Vereine in fill.ts,
// Ablauf in game/overseasLeagues.ts). Neue Länder: Rahmendaten in einer Regionsdatei
// eintragen und hier in `LEAGUE_DEFS` aufnehmen.
// =============================================================================
import { CT_BY_CC, ctClubActive, ctStrength, setCtClubFallback, type ContinentKey, type CtClub, type CtClubRef, type CtCountry } from '../continents';
import { CONTINENTAL_LEAGUES } from './continental';
import { EUROPE_LEAGUES } from './europe';
import { AMERICAS_LEAGUES } from './americas';
import { AFRICA_LEAGUES } from './africa';
import { ASIA_LEAGUES } from './asia';
import { OCEANIA_LEAGUES } from './oceania';
import { registerLeagueOrigins } from './origins';
import { anchorAt, fillerClubs, levelCurve } from './fill';
import { addClubNameSource, clubName } from '../../clubNames/index';
import type { Anchor4, LeagueDef } from './types';
import { EXTRA_TOWNS } from './extraTowns';

export * from './types';
export { anchorAt, townSlug } from './fill';

export const LEAGUE_DEFS: LeagueDef[] = [...CONTINENTAL_LEAGUES, ...EUROPE_LEAGUES, ...AMERICAS_LEAGUES, ...AFRICA_LEAGUES, ...ASIA_LEAGUES, ...OCEANIA_LEAGUES]
  // Zusätzliche Städte echter Vereine der Kaderspieler (extraTowns.ts), hinten angehängt.
  .map((d) => (EXTRA_TOWNS[d.cc] ? { ...d, towns: [...d.towns, ...EXTRA_TOWNS[d.cc]] } : d));
registerLeagueOrigins(LEAGUE_DEFS); // eigene Herkünfte `n_<cc>` (Namen + Nationalität der Spieler)
export const LEAGUE_BY_CC: Record<string, LeagueDef> = Object.fromEntries(LEAGUE_DEFS.map((d) => [d.cc, d]));
export const LEAGUE_BY_KEY: Record<string, LeagueDef> = Object.fromEntries(LEAGUE_DEFS.map((d) => [d.key, d]));
/** Herkunft der Spielernamen je Länderschlüssel (engine/euroLight.ts `COUNTRY_ORIGIN`). */
export const LEAGUE_ORIGIN_BY_KEY: Record<string, string> = Object.fromEntries(LEAGUE_DEFS.map((d) => [d.key, d.origin]));

const clubCache = new Map<string, CtClub[]>();
const deFillCache = new Map<string, CtClub[]>();
/** Städtevereine mit deutschem Stammnamen (fest je Land). */
function germanFillers(def: LeagueDef): CtClub[] {
  let out = deFillCache.get(def.cc);
  if (!out) { out = fillerClubs(def, CT_BY_CC[def.cc]); deFillCache.set(def.cc, out); }
  return out;
}
// Städtevereine als dritte feste Quelle der Heimatnamen (data/clubNames).
addClubNameSource((cc) => { const d = LEAGUE_BY_CC[cc]; return d ? germanFillers(d).map((cl) => [cl.name, cl.city]) : []; }, 3);
/** Alle Vereine eines Landes: Kontinentalvereine zuerst, dann die Städtevereine (fest, zwischengespeichert; Name in Landessprache). */
export function leagueClubsOf(def: LeagueDef): CtClub[] {
  let out = clubCache.get(def.cc);
  if (!out) {
    const ct: CtCountry | undefined = CT_BY_CC[def.cc];
    out = [...(ct?.clubs ?? []), ...germanFillers(def).map((cl) => ({ ...cl, nameDe: cl.name, name: clubName(def.cc, cl.name, cl.city) }))];
    clubCache.set(def.cc, out);
  }
  return out;
}

/** Land einer Liga als Kontinentaldaten-Land (für Länder ohne Kontinentalvereine nachgebildet; Kontinentalpokal, Anzeige). */
const pseudo = new Map<string, CtCountry>();
export function leagueCtCountry(def: LeagueDef): CtCountry | undefined {
  if (CT_BY_CC[def.cc]) return CT_BY_CC[def.cc];
  if (def.conf === 'eu') return undefined;
  let c = pseudo.get(def.cc);
  if (!c) {
    c = { cc: def.cc, key: def.key, origin: def.origin, conf: [[0, def.conf as ContinentKey]], league: def.league, slots: [[0, 1]], geo: {}, center: [0, 0], clubs: leagueClubsOf(def) };
    pseudo.set(def.cc, c);
  }
  return c;
}
// Städtevereine außerhalb Europas über `ctClub` erreichbar (Namen, Stärke, Land in Kontinentalpokal, Weltpokal, Anzeige).
const refCache = new Map<string, CtClubRef | undefined>();
setCtClubFallback((id) => {
  if (refCache.has(id)) return refCache.get(id);
  let out: CtClubRef | undefined;
  const m = /^w_ct_([a-z0-9]+)_(t_[a-z0-9]+)$/.exec(id);
  const def = m ? LEAGUE_BY_CC[m[1]] : undefined;
  const country = def && leagueCtCountry(def);
  const club = country && leagueClubsOf(def!).find((cl) => cl.key === m![2]);
  if (club) out = { id, cc: def!.cc, idx: -1, club, country: country! };
  refCache.set(id, out);
  return out;
});

/** Städteverein einer Liga ohne Weltdaten (`w_ct_<land>_t_<stadt>`), auch in Europa (dort ohne Kontinentaldaten;
 *  Editor: Laufbahnen der echten Kader 2022–2026). undefined = unbekannt. */
export function leagueTownClub(id: string): { def: LeagueDef; club: CtClub } | undefined {
  const m = /^w_ct_([a-z0-9]+)_(t_[a-z0-9]+)$/.exec(id);
  const def = m ? LEAGUE_BY_CC[m[1]] : undefined;
  const club = def && leagueClubsOf(def).find((cl) => cl.key === m![2]);
  return club ? { def: def!, club } : undefined;
}

const inSpan = (spans: [number, number][] | undefined, y: number) => !spans || spans.some(([a, b]) => y >= a && y <= b);

/** Spielbetrieb der Liga im Jahr (Saison-Startjahr). */
export const leagueDefActive = (def: LeagueDef, year: number): boolean =>
  inSpan(def.league ?? CT_BY_CC[def.cc]?.league, year) && year >= def.size[0][0];

/** Sollgröße der 1. Liga im Jahr (gerade). */
export function leagueSizeAt(def: LeagueDef, year: number): number {
  let v = def.size[0][1];
  for (const [y, s] of def.size) if (year >= y) v = s;
  return v - (v % 2);
}

/** Aktive Vereine des Landes im Jahr mit Stärke > 0. */
export const activeLeagueClubs = (def: LeagueDef, year: number): CtClub[] =>
  leagueClubsOf(def).filter((cl) => ctClubActive(cl, year) && ctStrength(cl, year) > 0);

/**
 * Rohwert des Ligaansehens (Skala data/leagueReputation.ts, beste Liga der Zeit = 100): `rep` oder
 * aus dem Landesniveau (Stärke 78 ≈ 77, 60 ≈ 34 wie Japan 1990). null = kein Land hier.
 */
export function leagueDefRepRaw(key: string, year: number): number | null {
  const def = LEAGUE_BY_KEY[key];
  if (!def) return null;
  if (def.rep) return anchorAt(def.rep, year);
  const lv = anchorAt(levelCurve(def, CT_BY_CC[def.cc]) as Anchor4, year);
  return Math.max(5, Math.min(80, 2.4 * (lv - 50) + 10));
}

/**
 * Übersee-Ligen der Liste `OVERSEAS` (game/overseasLeagues.ts) mit Saison im Kalenderjahr: Brasilien, USA, Japan
 * (1985–1992 Herbst bis Frühjahr), China, Argentinien bis 1984 und wieder ab 2021 (Metropolitano/Nacional bzw. Liga 2021–).
 */
const OVERSEAS_CAL: Record<string, [number, boolean][]> = {
  Brasilien: [[1975, true]], USA: [[1975, true]], Japan: [[1975, true], [1985, false], [1993, true]], China: [[1975, true]],
  Argentinien: [[1975, true], [1985, false], [2021, true]],
};

/** Spielt das Land (Länderschlüssel) in der Saison mit Startjahr `year` im Kalenderjahr? */
export function calendarLeague(key: string, year: number): boolean {
  const steps = LEAGUE_BY_KEY[key]?.cal ?? OVERSEAS_CAL[key];
  if (!steps) return false;
  let v = false;
  for (const [y, on] of steps) if (year >= y) v = on;
  return v;
}
