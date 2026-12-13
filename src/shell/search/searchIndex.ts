// =============================================================================
// SUCHE IN DER KOPFLEISTE – Index aus dem Spielstand (ohne Oberfläche)
// -----------------------------------------------------------------------------
// Einmal je Spieltag/Spielstand gebaut (Zwischenspeicher `searchIndexFor`), danach
// sucht jeder Tastendruck nur noch über die fertigen Schlüssel (searchCore.ts).
// Quellen: volle Spieler + Jugend + Weltspieler, Vereine aller Länder, Mitarbeiter/
// Trainer (eigener Stab, Arbeitsmarkt, Cheftrainer), Ligen/Pokale/Europapokale,
// Länder/Nationalteams, Seiten (MENU_STRUCTURE + einige Reiter), Wiki-Artikel.
// Nur Namen und öffentliche Angaben – keine Stärke/Werte (Wissenssystem: Anzeige der
// Spannen erst in der Ergebnisliste über game/knowledge.ts).
// =============================================================================
import { COUNTRY_INFO } from '../../data/countryFlags';
import { WIKI_ARTICLES, WIKI_CATEGORIES } from '../../data/wiki';
import { roleName, TEAM_ROLE_IDS } from '../../engine/staffSkills';
import { COACH_ID_PREFIX } from '../../engine/staffGen';
import { isLeagueClub } from '../../engine/clubEconomy';
import {
  countryOptions, countrySeasons, pickSeason, statsCountries,
} from '../../game/competitionCountry';
import { foreignCountry } from '../../game/competitionView';
import { homeCountryKey, playerLevel, type Game } from '../../game/state';
import { watchLists } from '../../game/watchlist';
import { countryName, worldClubs, WP_FIELD as W } from '../../game/worldPool';
import { MENU_STRUCTURE, NATIONAL_MENU } from '../navigation';
import { haysOf, keysOf, type SearchEntry } from './searchCore';
import { clubMgmt } from '../../game/clubMgmt';

/** Reiter des dritten Menüs, die man direkt suchen kann (Seite + Reiter). */
const EXTRA_PAGES: { label: string; area: string; screen: string; tab: [string, string]; also?: string }[] = [
  { label: 'Fünfjahreswertung', area: 'Wettbewerbe › International', screen: 'international', tab: ['intl-tab', 'coef'], also: 'Koeffizient Europaverband' },
  { label: 'Welt (Transatlantik-Pokal, Klub-Weltturnier)', area: 'Wettbewerbe › International', screen: 'international', tab: ['intl-tab', 'welt'] },
  { label: 'Ligen der Welt', area: 'Wettbewerbe › Liga', screen: 'table', tab: ['table-tab', 'world'], also: 'Ligaruf' },
  { label: 'Ligaansehen', area: 'Wettbewerbe › Liga', screen: 'table', tab: ['table-tab', 'rep'], also: 'Investoren Kaufkraft' },
  { label: 'Weltrangliste', area: 'Wettbewerbe › Nationalteams', screen: 'nationalteams', tab: ['nationalteams', 'ranking'], also: 'Elo' },
  { label: 'Gipfelpokal', area: 'Wettbewerbe › Nationale Pokale', screen: 'cup', tab: ['cup-tab', 'gipfel'], also: 'Auftaktpokal' },
];

/** Name eines Vereins (voll, simuliert, Ausland). */
function clubNameOf(g: Game, wc: Map<string, { name: string }>, id: string): string {
  return g.clubs[id]?.name ?? g.simClubs?.[id]?.name ?? wc.get(id)?.name ?? g.euroClubs?.[id]?.name ?? '';
}

/** `prof`: Bauzeit je Teil in ms (Test). */
export function buildSearchIndex(g: Game, prof?: Record<string, number>): SearchEntry[] {
  const out: SearchEntry[] = [];
  let tp = performance.now();
  const lap = (k: string) => { if (prof) { const t = performance.now(); prof[k] = (prof[k] ?? 0) + t - tp; tp = t; } };
  const startYear = Number(g.season.slice(0, 4));
  const own = g.managedClubId;
  const wc = worldClubs(g);
  const homeKey = homeCountryKey(g);
  const watched = new Set(watchLists(g).flatMap((l) => l.ids));
  const leagueIds = new Set(Object.values(g.clubs).filter((c) => isLeagueClub(c)).map((c) => c.id));

  // ---- Spieler: volle Kader + Jugend + Weltspieler ---------------------------
  const seen = new Set<string>();
  const pBoost = (id: string, clubId: string) => (clubId === own ? 9 : watched.has(id) ? 7 : leagueIds.has(clubId) ? 5 : g.simClubs?.[clubId] ? 3 : (wc.get(clubId)?.level ?? 3) <= 1 ? 2 : 1);
  const addFull = (p: Game['players'][string], youth: boolean) => {
    if (seen.has(p.id) || (p as { world?: boolean }).world) return;
    seen.add(p.id);
    const club = p.clubId ? clubNameOf(g, wc, p.clubId) : '';
    out.push({
      kind: 'player', id: p.id, name: p.fullName, sub: club || 'vereinslos', boost: pBoost(p.id, p.clubId),
      keys: keysOf(p.fullName, `${p.firstName} ${p.lastName}`.trim(), p.birthName), clubId: p.clubId || undefined,
      pos: p.naturalPosition, age: p.age, tag: youth || p.isYouth ? 'Jugend' : undefined, target: { t: 'player' },
    });
  };
  for (const p of Object.values(g.players)) addFull(p, false);
  for (const p of Object.values(g.youthPlayers ?? {})) addFull(p, true);
  for (const w of g.worldPool?.p ?? []) { // nur lesen (ensureWorldPool würde den Stand ändern)
    const id = w[W.id];
    if (seen.has(id)) continue;
    const c = wc.get(w[W.club]);
    if (!c) continue;
    seen.add(id);
    const name = `${w[W.first]} ${w[W.last]}`.trim();
    out.push({
      kind: 'player', id, name, sub: c.name, boost: watched.has(id) ? 7 : c.country === 'Deutschland' ? 3 : c.level <= 1 ? 2 : 1,
      keys: keysOf(name), clubId: c.id, face: [w[W.face], w[W.born]], pos: w[W.pos], age: startYear - w[W.born],
      tag: w[W.youth] ? 'Jugend' : undefined, target: { t: 'player' },
    });
  }

  lap('players');
  // ---- Vereine aller Länder ---------------------------------------------------
  const clubSeen = new Set<string>();
  const addClub = (id: string, name: string, extra: (string | undefined)[], sub: string, boost: number, flag?: string) => {
    if (clubSeen.has(id) || !name) return;
    clubSeen.add(id);
    out.push({ kind: 'club', id, name, sub, boost, keys: keysOf(name, ...extra), clubId: id, flag, target: { t: 'club' } });
  };
  const lvl = playerLevel(g);
  for (const c of Object.values(g.clubs)) {
    if (c.guest) continue;
    const league = leagueIds.has(c.id);
    addClub(c.id, c.name, [c.shortName, c.city], league ? `${countryName(homeKey)} · ${lvl}. Liga` : countryName(homeKey), c.id === own ? 9 : league ? 6 : 3, homeKey);
  }
  for (const s of Object.values(g.simClubs ?? {})) {
    if (s.tier >= 200) continue;
    const ddr = s.tier >= 100;
    addClub(s.id, s.name, [s.shortName, s.city], ddr ? `DDR · ${s.tier - 100}. Liga` : `${countryName(homeKey)} · ${s.tier % 100}. Liga`, ddr ? 3 : 4, ddr ? 'DDR' : homeKey);
  }
  for (const c of wc.values()) addClub(c.id, c.name, [c.shortName, c.city], `${countryName(c.country)} · ${c.level}. Liga`, c.level <= 1 ? 3 : 2, c.country);
  for (const e of Object.values(g.euroClubs ?? {})) {
    const land = foreignCountry(g, e.id) ?? e.country;
    addClub(e.id, e.name, [e.shortName, e.city], land ? countryName(land) : 'Ausland', 1, land);
  }

  lap('clubs');
  // ---- Trainer & Mitarbeiter --------------------------------------------------
  const staffSeen = new Set<string>();
  const addStaff = (id: string, name: string, roleId: string, clubId: string | undefined, boost: number, ownStaff: boolean) => {
    if (staffSeen.has(id) || !name) return;
    staffSeen.add(id);
    const club = clubId ? clubNameOf(g, wc, clubId) : '';
    out.push({
      kind: 'staff', id, name, sub: `${roleName(roleId)} · ${club || 'vereinslos'}`, boost, keys: keysOf(name), clubId, tag: ownStaff ? 'Dein Stab' : undefined,
      target: { t: 'staff', own: ownStaff, team: TEAM_ROLE_IDS.has(roleId) },
    });
  };
  for (const m of clubMgmt(g).staff ?? []) addStaff(m.id, m.name, m.roleId, own, 8, true);
  for (const m of g.staffWorld?.people ?? []) addStaff(m.id, m.name, m.roleId, m.clubId, m.clubId ? 3 : 2, false);
  for (const c of Object.values(g.clubs)) if (c.coach && c.id !== own && isLeagueClub(c)) addStaff(COACH_ID_PREFIX + c.coach.id, c.coach.name, 'cheftrainer', c.id, 4, false);
  for (const c of g.coachPool ?? []) addStaff(COACH_ID_PREFIX + c.id, c.name, 'cheftrainer', undefined, 2, false);

  lap('staff');
  // ---- Ligen & Wettbewerbe ---------------------------------------------------
  const ownDiv = g.leagues?.playerDivision?.id;
  for (const c of statsCountries(g)) {
    const seasons = countrySeasons(g, c);
    if (!seasons.length) continue;
    const season = pickSeason(seasons, g.season);
    const src = seasons.find((s) => s.season === season)?.source ?? 'live';
    let opts;
    try { opts = countryOptions(g, c, season, src); } catch { continue; }
    const home = c.mode === 'home';
    for (const o of opts) {
      const euro = o.section === 'Europa';
      if (euro && !home) continue;
      const mine = home && o.key === ownDiv;
      const label = o.label;
      out.push({
        kind: 'comp', id: `${c.cc}|${o.key}`, name: euro ? label : `${label}`, sub: euro ? 'Europapokal' : `${c.name}${o.kind === 'cup' ? ' · Pokal' : o.tier ? ` · ${o.tier % 100}. Ebene` : ''}`,
        boost: mine ? 9 : home ? 6 : euro ? 5 : (o.tier ?? 9) <= 1 ? 4 : 2,
        keys: keysOf(label, `${label} ${c.name}`, o.kind === 'cup' ? `Pokal ${c.name}` : undefined), flag: euro ? undefined : c.flag,
        target: euro ? { t: 'page', screen: 'international', tab: ['intl-tab', o.key] }
          : { t: 'comp', season, key: o.key, cc: c.cc, start: o.kind === 'cup' ? 'cup' : 'league' },
      });
    }
  }

  lap('comps');
  // ---- Länder & Nationalteams -------------------------------------------------
  for (const [key, info] of Object.entries(COUNTRY_INFO)) {
    out.push({
      kind: 'country', id: key, name: info.name, sub: `Land · Nationalteam ${info.code}`, boost: key === homeKey ? 8 : 3,
      keys: keysOf(info.name, info.code), flag: key, target: { t: 'country', key },
    });
  }

  // ---- Seiten ------------------------------------------------------------------
  const pageSeen = new Set<string>();
  for (const cat of [...MENU_STRUCTURE, ...NATIONAL_MENU]) {
    for (const s of cat.subs) {
      if (pageSeen.has(s.screen)) continue;
      pageSeen.add(s.screen);
      out.push({
        kind: 'page', id: s.screen, name: s.label, sub: s.label === cat.label ? 'Bereich' : cat.label, boost: 7,
        keys: keysOf(s.label, `${cat.label} ${s.label}`), icon: s.icon, target: { t: 'page', screen: s.screen },
      });
    }
  }
  for (const x of EXTRA_PAGES) {
    out.push({ kind: 'page', id: `${x.screen}#${x.tab[1]}`, name: x.label, sub: x.area, boost: 6, keys: keysOf(x.label, x.also), target: { t: 'page', screen: x.screen, tab: x.tab } });
  }

  lap('pages');
  // ---- Wiki ---------------------------------------------------------------------
  const catTitle = new Map(WIKI_CATEGORIES.map((c) => [c.id, c.title]));
  const wikiSeen = new Set<string>();
  for (const a of WIKI_ARTICLES) {
    if (wikiSeen.has(a.id)) continue;
    wikiSeen.add(a.id);
    out.push({ kind: 'wiki', id: a.id, name: a.title, sub: `Wiki · ${catTitle.get(a.category) ?? ''}`.replace(/ · $/, ''), boost: 2, keys: keysOf(a.title, ...(a.keywords ?? [])), target: { t: 'wiki' } });
  }
  lap('wiki');
  return out;
}

// Zwischenspeicher: ein Index je Spielstand und Spieltag (WeakMap → kein Modul-Zustand über Spielstände hinweg).
const cache = new WeakMap<Game, { key: string; entries: SearchEntry[]; ms: number }>();

/** Index des Spielstands (einmal je Tag gebaut); `ms` = Bauzeit. */
export function searchIndexFor(g: Game): { entries: SearchEntry[]; ms: number } {
  const key = `${g.calendar.currentDate}|${g.managedClubId}|${Object.keys(g.players).length}|${g.worldPool?.p.length ?? 0}|${g.staffWorld?.people.length ?? 0}`;
  const hit = cache.get(g);
  if (hit && hit.key === key) return hit;
  const t0 = performance.now();
  const entries = buildSearchIndex(g);
  haysOf(entries);
  const v = { key, entries, ms: performance.now() - t0 };
  cache.set(g, v);
  return v;
}
