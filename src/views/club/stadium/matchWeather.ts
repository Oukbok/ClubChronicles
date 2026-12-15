// =============================================================================
// WETTER IM 3D-STADION (Spieltagsansicht): Zustand der Szene aus dem nächsten
// Heimspiel – Wetter wie in der Vorschau (game/matchWeather.ts), Anstoßzeit aus
// Spieltagen & Anstoßzeiten (game/prematch.ts `kickoffOf`), Lage der Vereinsstadt
// (Sonnenstand), Flutlicht des Stadions, Rasenheizung (Schnee bleibt nicht liegen).
// Zum Ansehen lassen sich Wetter und Uhrzeit von Hand wählen (WeatherPick.tsx).
// =============================================================================
import type { Club } from '../../../types';
import { homeCountryOf, playerLevel, type Game } from '../../../game/state';
import { forecastWeather } from '../../../game/matchWeather';
import { kickoffOf } from '../../../game/prematch';
import { cityGeo } from '../../../data/prematch/cityGeo';
import { hasHeating } from '../../../engine/fixtureRules';
import { climateOf, seasonOf } from '../../../stadium3d/flora/species';
import { sceneConditions, type SceneConditions, type WeatherKind } from '../../../weather3d/conditions';

export type WeatherChoice = 'auto' | WeatherKind;
export type TimeChoice = 'auto' | '13:30' | '15:30' | '18:30' | '20:45';

export interface StadiumWeather { cond: SceneConditions; date: string; time: string; /** Datum stammt aus einem echten Heimspiel. */ fixture: boolean }

/** Nächstes Heimspiel (Liga) ab heute: Datum und Spiel-ID. */
function nextHome(g: Game, clubId: string): { date: string; id: string } | null {
  const today = g.calendar.currentDate;
  let best: { date: string; id: string } | null = null;
  for (const m of g.fixtures) {
    if (m.result || m.date < today || m.homeClubId !== clubId) continue;
    if (!best || m.date < best.date) best = { date: m.date, id: m.id };
  }
  return best;
}

export function stadiumWeather(g: Game, club: Club, floodlight: boolean, pick: { weather: WeatherChoice; time: TimeChoice }): StadiumWeather {
  const next = nextHome(g, club.id);
  const date = (next?.date ?? g.calendar.currentDate).slice(0, 10);
  let time = '15:30';
  if (next) {
    try { time = kickoffOf(date, `league:${g.ddrHome ? 'gdr' : homeCountryOf(g)}:${Math.min(playerLevel(g), 3)}`, next.id).time; } catch { /* ohne Anstoßzeiten */ }
  }
  if (pick.time !== 'auto') time = pick.time;
  const weather = pick.weather === 'auto' ? forecastWeather(date, club.id) : pick.weather;
  const geo = cityGeo(club.city)?.geo;
  const year = Number(date.slice(0, 4));
  const cond = sceneConditions({
    weather, date, time, lat: geo?.[0], lon: geo?.[1], floodlight, seed: club.id,
    heated: hasHeating(club.id, Math.max(1, playerLevel(g)), year),
  });
  return { cond, date, time, fixture: !!next };
}

/**
 * Winter ohne Spieltag (Wunsch Pascal 15.12.2026: „Lass im Winter noch Schnee fallen“): in Dezember bis Februar fällt
 * in gemäßigten und nördlichen Städten Schnee und bleibt liegen, sonst bleibt es beim klaren Nachmittag (null).
 */
export function winterWeather(g: Game, club: Club): SceneConditions | null {
  const date = g.calendar.currentDate.slice(0, 10), geo = cityGeo(club.city)?.geo;
  if (seasonOf(date, geo?.[0]) !== 'winter') return null;
  const cl = climateOf(geo?.[0], geo?.[1]);
  if (cl !== 'temperate' && cl !== 'boreal') return null;
  return sceneConditions({
    weather: 'schnee', date, time: '13:30', lat: geo?.[0], lon: geo?.[1], floodlight: false, seed: club.id,
    heated: hasHeating(club.id, Math.max(1, playerLevel(g)), Number(date.slice(0, 4))),
  });
}

export const WEATHER_NAME: Record<WeatherKind, string> = {
  sonnig: 'Sonnig', bewoelkt: 'Bewölkt', regen: 'Regen', schnee: 'Schnee', hitze: 'Hitze', wind: 'Windig', nebel: 'Nebel',
};
