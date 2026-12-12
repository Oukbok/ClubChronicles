// =============================================================================
// VORSCHAU „NÄCHSTES SPIEL“ – Anzeigedaten (screens/prematch/PrematchScreen.tsx).
// Liest nur aus dem Spielstand: Stärke (engine/match.ts calculateTeamStrength), Tabelle/Form
// (game/clubProfile.ts), Hinspiel, direkter Vergleich (game/clubRecords.ts), Zuschauer
// (engine/seating.ts, gleiche Nachfrage wie die Match-Engine, ohne Zufall), Wetter
// (game/matchWeather.ts – genau dieses Wetter übernimmt der Spielstart), Lage/Distanz
// (data/prematch/cityGeo.ts) und Stadttext (data/prematch/cityTexts*.ts).
// Ausländische Gegner werden – wie beim Spielstart – als voller Verein angelegt.
// =============================================================================
import { ctClub } from '../data/world/continents';
import { attendanceRestriction } from '../data/history';
import { CITY_TEXTS_ABROAD } from '../data/prematch/cityTextsAbroad';
import { CITY_TEXTS_DE } from '../data/prematch/cityTextsDe';
import { canonicalCity, cityGeo, distanceKm, isGermanCity, type LatLon } from '../data/prematch/cityGeo';
import { seasonLabel } from '../engine/calendar';
import { yearOf } from '../engine/economy';
import { calculateTeamStrength } from '../engine/match';
import type { Weather } from '../engine/match/sim';
import { capsFor, demandFor, sellSeats } from '../engine/seating';
import { seasonStartYear } from '../data/timeline';
import type { Club } from '../types';
import { extrasOf } from '../engine/stadiumExtras';
import { mapCountryOf, stadiumKindOf, type StadiumKind } from '../data/prematchImages';
import { buildClubProfile } from './clubProfile';
import { h2hOf } from './clubRecords';
import { clubStrengthFor } from './season';
import { forecastWeather, WEATHER_DE } from './matchWeather';
import { ensureClubs, type OwnMatchInfo } from './ownMatch';
import { coachOfClub } from './worldCoaches';
import { headCoachNow } from './headCoaches';
import { managerName } from './legacy/generations';
import { homeCountryOf, playerLevel, type Game } from './state';
import { kickoffTime, matchTimesAt } from '../data/matchTimes';
import { COUNTRY_BY_KEY } from '../data/world/countries';
import { exactText, isGerman, t, tr } from '../i18n';

export interface PrematchSide {
  id: string;
  name: string;
  short: string;
  club: Club;
  city: string;
  country?: string;
  mine: boolean;
  /** Tabellenplatz + Liga (falls in einer Liga). */
  position?: number;
  division?: string;
  /** Mannschaftsstärke der voraussichtlichen Elf (0–100) und Rang in der eigenen Liga. */
  strength: number;
  strengthRank?: number;
  strengthOf?: number;
  /** Ligabilanz der laufenden Saison. */
  season?: { played: number; won: number; drawn: number; lost: number; points: number; goals: string };
  /** Letzte fünf Pflichtspiele, älteste zuerst. */
  form: ('W' | 'D' | 'L')[];
  geo: LatLon | null;
  /** Cheftrainer (eigener Verein: du; sonst KI-Trainer bzw. Trainer im Pool der Welt, game/worldCoaches.ts). */
  coach?: string;
}

export interface H2HRow { season: string; h: string | null; a: string | null }

export interface PrematchData {
  info: OwnMatchInfo;
  home: PrematchSide;
  away: PrematchSide;
  opp: PrematchSide;
  stadium: string;
  capacity: number;
  expected: number;
  weather: Weather;
  weatherLabel: string;
  weatherNote: string;
  distance: number | null;
  /** Kartenausschnitt: Landeskarte (Code aus data/world/countries.ts, z. B. 'ger'), wenn beide Orte im selben Land liegen, sonst 'eu' (Ausschnitt um beide Orte). */
  mapKind: string;
  firstLeg?: { label: string; text: string };
  h2h: H2HRow[];
  /** Welche Spiele der direkte Vergleich zeigt (Anzeige). */
  h2hScope: string;
  about: { city: string; text: string; tags: string; generic: boolean; country?: string };
  /** Orte der Karte „Anreise“: sonst Heim und Gast, auf neutralem Platz eigener Verein → Spielort. */
  route: [PrematchSide, PrematchSide];
  year: number;
  /** Anstoßzeit (nur Anzeige, typische Zeit der Epoche) und ob unter Flutlicht. */
  kickoff: { time: string; flood: boolean; weekday: string };
  /** Stadiontyp für das Bühnenbild (data/prematchImages.ts). */
  stadiumKind: StadiumKind;
}

const short = (c: Club) => c.shortName || c.name.slice(0, 3).toUpperCase();

function sideOf(g: Game, id: string, ranks: Map<string, number>, rankOf: number): PrematchSide {
  const club = g.clubs[id];
  const euro = g.euroClubs?.[id];
  const prof = buildClubProfile(g, id);
  let strength = clubStrengthFor(g, id);
  try { if (club) strength = calculateTeamStrength(club, g.players).overall; } catch { /* Anzeige */ }
  const form = prof.form ?? [];
  const ct = ctClub(id);
  const city = club?.city ?? euro?.city ?? ct?.club.city ?? prof.city ?? '';
  const country = euro?.country ?? ct?.country.key;
  return {
    id, name: prof.name, short: club ? short(club) : prof.shortName, club: club ?? prof.crestClub, city, country,
    mine: id === g.managedClubId,
    position: prof.tablePosition, division: prof.divisionLabel,
    strength: Math.round(strength * 10) / 10,
    strengthRank: ranks.get(id), strengthOf: ranks.has(id) ? rankOf : undefined,
    season: prof.played != null && prof.points != null && prof.played > 0
      ? (() => {
        const row = g.table.rows.find((r) => r.clubId === id)
          ?? g.leagues.otherDivisions.flatMap((d) => d.table.rows).find((r) => r.clubId === id);
        if (row) return { played: row.played, won: row.won, drawn: row.drawn, lost: row.lost, points: row.points, goals: `${row.goalsFor}:${row.goalsAgainst}` };
        // Auslandsverein: laufende Liga Spieltag für Spieltag (game/worldLeagues.ts, auch außerhalb Europas)
        const lean = prof.leagueRows?.find((r) => r.clubId === id);
        return lean && lean.p > 0 ? { played: lean.p, won: lean.w, drawn: lean.d, lost: lean.l, points: lean.pts, goals: `${lean.gf}:${lean.ga}` } : undefined;
      })()
      : undefined,
    form,
    // Eigener Verein: eingestellter Cheftrainer (Trainerteam), sonst du selbst.
    coach: id === g.managedClubId ? headCoachNow(g)?.name ?? managerName(g) : coachOfClub(g, id)?.name,
    geo: cityGeo(city, country ?? (club && !euro ? 'Deutschland' : undefined))?.geo ?? null,
  };
}

/** Rang der Mannschaftsstärke in der Liga des eigenen Vereins (nur volle Vereine). */
function strengthRanks(g: Game): Map<string, number> {
  const vals = g.table.rows.map((r) => {
    const c = g.clubs[r.clubId];
    let s = clubStrengthFor(g, r.clubId);
    try { if (c) s = calculateTeamStrength(c, g.players).overall; } catch { /* Anzeige */ }
    return { id: r.clubId, s };
  }).sort((a, b) => b.s - a.s);
  return new Map(vals.map((v, i) => [v.id, i + 1]));
}

/** Erwartete Zuschauer wie in der Match-Engine (engine/seating.ts), nur ohne Zufall. */
function expectedCrowd(home: Club, away: Club | undefined, info: OwnMatchInfo, weather: Weather): number {
  try {
    const year = yearOf(info.date);
    const euro = info.competition === 'Europapokal';
    const ci = capsFor(home, year, { euro, date: info.date });
    const derby = !!home.city && home.city === away?.city;
    const month = Number(info.date.slice(5, 7));
    const d = demandFor(home, { year, away: away ?? null, derby, weather, month, euro }, ci.stehCover);
    return Math.round(sellSeats(ci.caps, d, undefined, attendanceRestriction(info.date)).attendance / 100) * 100;
  } catch {
    return Math.round(home.stadium.capacity * (home.stadium.averageAttendanceRate || 0.5) / 100) * 100;
  }
}

function prevSeasons(current: string, n: number): string[] {
  const y = seasonStartYear(current);
  return Array.from({ length: n }, (_, i) => seasonLabel(y - i));
}

/** Welche Wettbewerbe der direkte Vergleich zeigt: Liga, im Pokal Liga + Pokal, im Europapokal Europapokal. */
const H2H_SCOPE: Record<OwnMatchInfo['kind'], { comps: string; label: string }> = {
  liga: { comps: 'L', label: 'Ligaspiele' }, pokal: { comps: 'LP', label: 'Liga- und Pokalspiele' }, euro: { comps: 'E', label: 'Europapokalspiele' },
};

/** Direkter Vergleich der letzten 10 Saisons: H = beim heutigen Heimverein, A = beim heutigen Gast. */
function h2hRows(g: Game, info: OwnMatchInfo, oppId: string): H2HRow[] {
  const games = h2hOf(g, oppId).filter((t) => H2H_SCOPE[info.kind].comps.includes(t[2]));
  const iAmHome = info.side === 'home';
  return prevSeasons(g.season, 10).map((season) => {
    const row: H2HRow = { season, h: null, a: null };
    for (const [s, , , myHome, gf, ga] of games) {
      if (s !== season) continue;
      const score = myHome ? `${gf}:${ga}` : `${ga}:${gf}`;
      if ((myHome === 1) === iAmHome) row.h ??= score; else row.a ??= score;
    }
    return row;
  });
}

function firstLegOf(g: Game, info: OwnMatchInfo): PrematchData['firstLeg'] {
  const name = (id: string) => g.clubs[id]?.name ?? g.euroClubs?.[id]?.name ?? id;
  if (info.firstLeg) {
    const f = info.firstLeg;
    const meHome = f.home === g.managedClubId;
    const mine = meHome ? f.hg : f.ag, theirs = meHome ? f.ag : f.hg;
    const verdict = mine > theirs ? 'Vorsprung aus dem Hinspiel' : mine < theirs ? 'Rückstand aus dem Hinspiel' : 'Unentschieden im Hinspiel';
    return { label: 'Hinspiel', text: `${name(f.home)} – ${name(f.away)} ${f.hg}:${f.ag} · ${verdict}${f.awayGoals ? ' · Auswärtstore zählen doppelt' : ''}` };
  }
  if (info.kind === 'liga') {
    const m = g.fixtures.find((x) => x.homeClubId === info.awayId && x.awayClubId === info.homeId && x.status === 'finished' && x.result);
    if (m?.result) return { label: 'Hinspiel', text: `${name(m.homeClubId)} – ${name(m.awayClubId)} ${m.result.homeGoals}:${m.result.awayGoals}` };
    const later = g.fixtures.find((x) => x.homeClubId === info.awayId && x.awayClubId === info.homeId);
    return { label: later ? 'Hinspiel' : 'Rückspiel', text: later ? 'Dies ist das Hinspiel – das Rückspiel folgt später in der Saison.' : '–' };
  }
  if (info.stageNote) return { label: 'Modus', text: info.stageNote };
  return { label: 'Modus', text: info.knockout ? 'K.-o.-Spiel – bei Gleichstand Verlängerung und Elfmeterschießen' : '–' };
}

/** Text „Über die Stadt“ – eigene Texte, sonst generisch aus den Daten. */
export function cityAbout(city: string, country: string | undefined, stadium: string, dist: number | null, ownCity: string, venue?: string): PrematchData['about'] {
  const key = canonicalCity(city);
  const hit = CITY_TEXTS_DE[key] ?? CITY_TEXTS_ABROAD[key];
  const at = venue ? ` Gespielt wird auf neutralem Platz im ${venue}.` : '';
  if (hit) return { city: key, tags: hit[0], text: hit[1] + at, generic: false, country };
  const land = country ? countryDe(country) : isGermanCity(city) ? 'Deutschland' : '';
  if (!isGerman()) {
    // Andere Sprachen: Präposition/Artikel je Land aus dem Wörterbuch („Frankreich@in“ = „en France“),
    // sonst das Land in Klammern – so stimmt das Genus („au Portugal“, „na França“).
    const name = country ? COUNTRY_BY_KEY[country]?.name ?? country : land;
    const inLand = name ? exactText(`${name}@in`) : null;
    const head = inLand ? t('{0} liegt {1}', key, inLand) : name ? `${key} (${tr(name)})` : key;
    const far = dist != null && dist > 5 ? t(', rund {0} km Luftlinie von {1} entfernt', Math.round(dist / 10) * 10, ownCity) : '';
    const rest = venue ? ' ' + t('Gespielt wird auf neutralem Platz im {0}.', venue) : stadium ? ' ' + t('Der Verein trägt seine Heimspiele im {0} aus.', stadium) : '';
    return { city: key, tags: country ? 'dm' : 'f', text: `${head}${far}.${rest}`, generic: true, country };
  }
  const parts = [`${key}${land ? ` liegt in ${land}` : ''}${dist != null && dist > 5 ? `, rund ${Math.round(dist / 10) * 10} km Luftlinie von ${ownCity} entfernt` : ''}.`];
  if (venue) parts.push(at.trim());
  else if (stadium) parts.push(`Der Verein trägt seine Heimspiele im ${stadium} aus.`);
  return { city: key, tags: country ? 'dm' : 'f', text: parts.join(' '), generic: true, country };
}

const COUNTRY_DE: Record<string, string> = {
  Oesterreich: 'Österreich', Daenemark: 'Dänemark', Tuerkei: 'der Türkei', Rumaenien: 'Rumänien', Schweiz: 'der Schweiz',
  Niederlande: 'den Niederlanden', Tschechoslowakei: 'der Tschechoslowakei', Sowjetunion: 'der Sowjetunion', Slowakei: 'der Slowakei',
  Ukraine: 'der Ukraine',
};
const countryDe = (c: string) => COUNTRY_DE[c] ?? c;

const WEEKDAYS = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];

/** Wettbewerb eines eigenen Spiels für Spieltage/Anstoßzeiten (data/matchTimes). */
export function matchCompId(g: Game, info: OwnMatchInfo): string {
  if (info.compId) return info.compId;
  if (info.kind === 'euro') return info.euroComp ?? 'ec';
  if (info.kind === 'liga' || info.xp === 'Relegation') return `league:${g.ddrHome ? 'gdr' : homeCountryOf(g)}:${Math.min(playerLevel(g), 3)}`;
  return 'cup';
}

/**
 * Anstoßzeit zur Anzeige (keine Spielwirkung): Spieltage & Anstoßzeiten des Wettbewerbs in der
 * Saison (data/matchTimes, im Editor je Periode änderbar) – Ortszeit des Spielorts, zentrale
 * Europapokal-Zeiten (MEZ) umgerechnet, vor den zentralen Zeiten die Abendzeit des Gastgebers.
 */
export function kickoffOf(date: string, compId: string, key: string, opts: { final?: boolean; hostCc?: string } = {}): PrematchData['kickoff'] {
  const dow = new Date(`${date.slice(0, 10)}T00:00:00Z`).getUTCDay();
  const month = Number(date.slice(5, 7));
  const y = Number(date.slice(0, 4)), sy = month >= 7 ? y : y - 1;
  const seasonY = compId.startsWith('nat:') ? y : sy;
  const time = kickoffTime(matchTimesAt(compId, seasonY), { date, key, final: opts.final, hostCc: opts.hostCc }, sy);
  const hour = Number(time.slice(0, 2));
  const winter = month >= 11 || month <= 2;
  return { time, flood: hour >= 19 || (winter && hour >= 17), weekday: WEEKDAYS[dow] };
}

export function buildPrematch(g: Game, info: OwnMatchInfo): PrematchData {
  ensureClubs(g, info);
  const ranks = strengthRanks(g);
  const home = sideOf(g, info.homeId, ranks, g.table.rows.length);
  const away = sideOf(g, info.awayId, ranks, g.table.rows.length);
  const opp = home.mine ? away : home;
  const own = home.mine ? home : away;
  const homeClub = g.clubs[info.homeId];
  const weather = forecastWeather(info.date, info.homeId);
  const capacity = homeClub?.stadium.capacity ?? 0;
  const expected = homeClub ? Math.min(capacity, expectedCrowd(homeClub, g.clubs[info.awayId], info, weather)) : 0;
  // Neutraler Platz (Weltpokal, Klub-WM): Anreise und Stadt = Spielort, nicht der Heimatort des Gegners.
  const vp = info.venuePlace;
  const vGeo = vp ? cityGeo(vp.city, vp.country)?.geo ?? null : null;
  const route: [PrematchSide, PrematchSide] = vp && vGeo
    ? [own, { ...opp, id: `venue:${vp.city}`, city: vp.city, country: vp.country, geo: vGeo, mine: false }]
    : [home, away];
  const [ra, rb] = route;
  const distance = ra.geo && rb.geo ? distanceKm(ra.geo, rb.geo) : null;
  // Landeskarte, wenn beide Orte im selben Land liegen (Inlandsvereine ohne Länderschlüssel: deutsche Städte)
  const landOf = (s: PrematchSide) => mapCountryOf(s.country ?? (isGermanCity(s.city) ? 'Deutschland' : undefined), info.date);
  const hLand = landOf(ra), aLand = landOf(rb);
  const mapKind = ra.geo && rb.geo && hLand && hLand === aLand ? hLand : 'eu';
  const stadium = info.venue ?? homeClub?.stadium.name ?? '';
  const oppStadium = g.clubs[opp.id]?.stadium.name ?? '';
  return {
    info, home, away, opp, stadium, capacity, expected, weather,
    weatherLabel: WEATHER_DE[weather].label, weatherNote: WEATHER_DE[weather].note,
    distance, mapKind,
    firstLeg: firstLegOf(g, info),
    h2h: h2hRows(g, info, opp.id),
    h2hScope: H2H_SCOPE[info.kind].label,
    about: vp && vGeo
      ? cityAbout(vp.city, vp.country, '', distance, own.city, stadium)
      : cityAbout(opp.city, opp.country, oppStadium, distance, own.city),
    route,
    year: yearOf(info.date),
    kickoff: kickoffOf(info.date, matchCompId(g, info), info.matchId, {
      final: /\bFinale\b|Endspiel/.test(info.label) && !info.firstLeg && !/Hinspiel/.test(info.stageNote ?? ''),
      hostCc: info.venue ? undefined : COUNTRY_BY_KEY[home.country ?? '']?.cc ?? (home.country ? undefined : homeCountryOf(g)),
    }),
    stadiumKind: stadiumKindOf(info.venue ? 0 : capacity, homeClub ? extrasOf(homeClub, yearOf(info.date)).track : false, yearOf(info.date)),
  };
}
