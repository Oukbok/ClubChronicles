// =============================================================================
// GRUNDLAGE DER 3D-ANSICHT „Stadion & Gelände“ ohne Planer: Blöcke mit
// Baustellen, Farben, Zuschauer am Spieltag, Gelände, Einrichtungen, Ausstattung.
// StadiumView und das unsichtbare Vorladen (StadiumPreload.tsx) rechnen sie
// gleich – nur dann findet die Seite das vorgeladene Stadion wieder (gleicher
// Schlüssel) und muss beim Öffnen nichts bauen (Wunsch Pascal 17.12.2026).
// =============================================================================
import { cityGeo } from '../../../data/prematch/cityGeo';
import { yearOf } from '../../../engine/economy';
import { migrateBlocks } from '../../../engine/stadiumBlocks';
import { siteView } from '../../../engine/stadiumSites';
import { awayStands, boardsOf, extrasOf, fansOf, homeStands } from '../../../engine/stadiumExtras';
import { levelOf } from '../../../engine/grounds';
import { landMapOf } from '../../../engine/landMap';
import { STANDS } from '../../../data/seatingCatalog';
import { ensureClubGrounds } from '../../../game/groundsGame';
import { ensureLand } from '../../../game/landGame';
import { ensureStadiumBlocks } from '../../../game/stadiumGame';
import { matchdayFans } from '../../../game/stadiumFans';
import { homeCountryOf, type Game } from '../../../game/state';
import { resolveLook, stadiumLookOf } from '../../../engine/stadiumLook';
import type { StandId } from '../../../types';
import { plotViews } from './plotViews';
import { venuesOf } from './venues';
import { stadiumWeather, winterWeather, type TimeChoice, type WeatherChoice } from './matchWeather';

const lum = (hex: string) => { const n = parseInt((hex || '#888888').slice(1), 16); return (0.3 * ((n >> 16) & 255) + 0.59 * ((n >> 8) & 255) + 0.11 * (n & 255)) / 255; };

/** Spieltagsansicht eingeschaltet (Knopf „Spieltag“, gemerkt im Browser). */
export const matchdayStored = () => { try { return localStorage.getItem('fm_stadium_matchday') === '1'; } catch { return false; } };

export function sceneBase(g: Game, matchday: boolean, pick: { weather: WeatherChoice; time: TimeChoice } = { weather: 'auto', time: 'auto' }) {
  ensureStadiumBlocks(g);
  const club = g.clubs[g.managedClubId];
  const st = club.stadium;
  const today = g.calendar.currentDate;
  const year = yearOf(today);
  const blocks = st.blocks?.length ? st.blocks : migrateBlocks(club, year);
  const site = siteView(blocks, st.blockProject, today);
  const primary = lum(club.colors?.primary ?? '') < 0.18 ? (club.colors?.secondary ?? '#c0392b') : (club.colors?.primary ?? '#c0392b');
  const secondary = club.colors?.secondary ?? '#ffffff';
  const fanSt = fansOf(club);
  const standBlocks = (ids: StandId[]) => STANDS.filter((s) => ids.includes(s.id)).flatMap((s) => s.blocks);
  const mdRate = Math.max(0.3, Math.min(1, st.averageAttendanceRate ?? 0.6));
  const mdFans = matchday ? matchdayFans(g, mdRate) : null;
  const standRows = (id: StandId) => standBlocks([id]).reduce((a, bid) => a + (site.blocks.find((b) => b.id === bid)?.tiers ?? []).reduce((x, t) => x + (t.seat === 'steh' ? t.rows * 2 : t.rows), 0), 0);
  const fanHomes: StandId[] = homeStands(fanSt).length ? homeStands(fanSt) : ([(['tor1', 'tor2', 'gegen'] as StandId[]).filter((id) => standRows(id) > 0).sort((a, b) => standRows(b) - standRows(a))[0]].filter(Boolean) as StandId[]);
  const crowd = matchday ? { rate: mdRate, home: primary, alt: secondary, away: mdFans?.away, fanBlocks: standBlocks(fanHomes), awayBlocks: standBlocks(awayStands(fanSt)) } : undefined;
  const fans = matchday && !!mdFans && fanHomes.length > 0 ? { display: mdFans.display, awayAlt: mdFans.awayAlt } : undefined;
  const gr = ensureClubGrounds(club, today);
  const land = ensureLand(club, gr, today);
  const hood = plotViews(landMapOf(club.id, gr.location), land, today, { ...(club.infrastructure as unknown as Record<string, number>), ...Object.fromEntries(Object.entries(gr.modules).map(([k, m]) => [k, m?.level ?? 0])) });
  const venues = venuesOf(club, year);
  const extras = extrasOf(club, year);
  const flood = levelOf(club.grounds, 'floodlight');
  const seatLook = resolveLook(stadiumLookOf(st, homeCountryOf(g), club.id), { primary: club.colors?.primary ?? primary, secondary });
  const wx = matchday ? stadiumWeather(g, club, flood > 0, pick) : null;
  return {
    club, st, seatLook, today, year, blocks, site, primary, secondary, mdRate, mdFans, crowd, fans, gr, land, hood, venues, extras, wx,
    weather: wx?.cond ?? (matchday ? null : winterWeather(g, club)),
    /** Eigenschaften für Stadium3D ohne Planer und ohne Auswahl. */
    view: {
      blocks: site.blocks, primary, seatLook, year, geo: cityGeo(club.city)?.geo, date: `${today.slice(0, 7)}-15`, built: st.built, sites: site.sites,
      crowd, fans, land: gr.plots?.length ?? 0, plots: hood, track: extras?.track,
      equipment: { boards: extras ? boardsOf(extras) : undefined, ads: extras?.ads, floodlight: flood },
      venues: venues.filter((v) => !land.sites[v.key]),
    },
  };
}
