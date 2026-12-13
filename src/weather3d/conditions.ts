// =============================================================================
// WETTER UND TAGESZEIT FÜR 3D-SZENEN – reine Rechnung ohne three.js.
// Aus den Spieldaten (Wetter des Spieltags wie engine/match/sim `Weather`, Datum,
// Anstoßzeit, Lage des Spielorts) wird ein Zustand der Szene: Sonnenstand (Höhe,
// Richtung), Tageszeit (Tag, Dämmerung, Nacht), Bewölkung, Regen, Schnee, Nebel,
// Wind, nasser bzw. verschneiter Boden, Temperatur (Atemwolken) und ob das Flutlicht
// brennt. Genutzt von Stadion (stadium3d/viewer.ts) und 3D-Torszene; die Darstellung
// liegt in weather3d/rig.ts. Deterministisch: gleiche Eingabe = gleiches Bild.
// =============================================================================

/** Wetter des Spieltags (gleiche Werte wie `Weather` in engine/match/sim.ts). */
export type WeatherKind = 'sonnig' | 'bewoelkt' | 'regen' | 'schnee' | 'hitze' | 'wind' | 'nebel';
export type DayPhase = 'day' | 'dusk' | 'night';

export interface ConditionsInput {
  weather: WeatherKind;
  /** Spieltag `YYYY-MM-DD` (UTC-Datum = Ortsdatum). */
  date: string;
  /** Anstoßzeit Ortszeit `HH:MM` (game/prematch.ts `kickoffOf`). Fehlt: 15:30. */
  time?: string;
  /** Spielminute (0–120): die Szene liegt so viel nach dem Anstoß (Halbzeitpause eingerechnet). */
  minute?: number;
  /** Lage des Spielorts in Grad (data/prematch/cityGeo.ts). Fehlt: Mitte Deutschlands. */
  lat?: number; lon?: number;
  /** Stadion hat Flutlicht (Geländemodul `floodlight`). Fehlt: ja. */
  floodlight?: boolean;
  /** Rasenheizung: Schnee bleibt auf dem Feld nicht liegen. */
  heated?: boolean;
  /** Streuwert für Windrichtung und Stärke des Niederschlags (z. B. Datum + Heimverein). */
  seed?: string;
}

export interface SceneConditions {
  weather: WeatherKind;
  phase: DayPhase;
  /** Sonnenhöhe über dem Horizont in Grad (negativ = unter dem Horizont). */
  sunElevation: number;
  /** Sonnenrichtung in Grad, im Uhrzeigersinn ab Nord (90 = Ost). */
  sunAzimuth: number;
  /** Bewölkung 0 (klar) … 1 (geschlossen). */
  cloud: number;
  /** Regen und Schnee 0 … 1 (Stärke). */
  rain: number; snow: number;
  /** Nebel 0 … 1 (1 = Sicht rund 120 m). */
  fog: number;
  /** Wind: Richtung, aus der er weht (Grad ab Nord), Stärke 0 … 1. */
  windFrom: number; wind: number;
  /** Nasser Boden 0 … 1, Schneedecke 0 … 1 (Umfeld, Dächer) und auf dem Spielfeld. */
  wet: number; snowCover: number; snowPitch: number;
  /** Lufttemperatur in °C (grobe Schätzung aus Breite, Jahreszeit, Tageszeit, Wetter). */
  temp: number;
  /** Atemwolken sichtbar (kalt). */
  breath: boolean;
  /** Flutlicht an (Dämmerung, Nacht, dichter Nebel oder dunkler Regenhimmel – nur mit Flutlicht). */
  floodOn: boolean;
  /** Ortszeit der Szene in Stunden (z. B. 20.75). */
  hour: number;
}

const DEG = Math.PI / 180;
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** Fester Zufall 0 … 1 aus einem Text (FNV-1a). */
export function hash01(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return ((h >>> 0) % 100000) / 100000;
}

function dayOfYear(date: string): number {
  const t = Date.UTC(Number(date.slice(0, 4)), Number(date.slice(5, 7)) - 1, Number(date.slice(8, 10)));
  return Math.floor((t - Date.UTC(Number(date.slice(0, 4)), 0, 1)) / 86400000) + 1;
}

/** Sommerzeit (Europa, ab 1980 überall; vorher nicht): letzter Sonntag März bis letzter Sonntag Oktober. Südhalbkugel ohne. */
export function summerTime(date: string, lat: number, lon: number): boolean {
  const y = Number(date.slice(0, 4));
  if (y < 1980 || lat < 30 || lon < -25 || lon > 45) return false;
  const lastSun = (m: number) => { const d = new Date(Date.UTC(y, m + 1, 0)); return d.getUTCDate() - d.getUTCDay(); };
  const m = Number(date.slice(5, 7)), d = Number(date.slice(8, 10));
  if (m > 3 && m < 10) return true;
  if (m === 3) return d >= lastSun(2);
  if (m === 10) return d < lastSun(9);
  return false;
}

/**
 * Sonnenstand (Höhe und Richtung in Grad) für ein Datum, eine Ortszeit in Stunden und einen Ort.
 * Näherung (Deklination, Stundenwinkel, Zeitgleichung); Zeitzone aus der Länge, Mitteleuropa = MEZ.
 */
export function sunPosition(date: string, hour: number, lat: number, lon: number): { elevation: number; azimuth: number } {
  const n = dayOfYear(date);
  const decl = 23.44 * Math.sin((360 / 365) * (n - 81) * DEG);
  const b = (360 / 365) * (n - 81) * DEG;
  const eot = 9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b); // Minuten
  // Zeitzone: Europa westlich von 7,5° Ost außer Großbritannien/Portugal/Irland ebenfalls MEZ
  const zone = lon > -7.5 && lon < 22.5 && lat > 35 && !(lon < 2 && lat > 49.5) ? 15 : Math.round(lon / 15) * 15;
  const clock = hour - (summerTime(date, lat, lon) ? 1 : 0);
  const solar = clock + (4 * (lon - zone) + eot) / 60;
  const H = (solar - 12) * 15 * DEG, phi = lat * DEG, d = decl * DEG;
  const sinE = Math.sin(phi) * Math.sin(d) + Math.cos(phi) * Math.cos(d) * Math.cos(H);
  const elevation = Math.asin(clamp(sinE, -1, 1)) / DEG;
  const az = Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(phi) - Math.tan(d) * Math.cos(phi)) / DEG + 180;
  return { elevation, azimuth: (az + 360) % 360 };
}

/** Grobe Lufttemperatur: Jahresmittel und Spanne aus der Breite, Tagesgang, Wetter. */
export function airTemp(date: string, hour: number, lat: number, weather: WeatherKind): number {
  const a = Math.abs(lat), n = dayOfYear(date);
  const mean = 27 - 0.45 * Math.max(0, a - 10), amp = Math.max(1, 0.22 * a - 1.5);
  const season = -Math.cos((2 * Math.PI * (n - 15)) / 365) * (lat < 0 ? -1 : 1);
  let t = mean + amp * season;
  t += 3.5 * Math.cos(((hour - 15) / 24) * 2 * Math.PI) - 1; // wärmster Zeitpunkt am Nachmittag
  if (weather === 'schnee') t = Math.min(t, 0.5);
  if (weather === 'hitze') t = Math.max(t, 29);
  if (weather === 'regen' || weather === 'nebel') t -= 1.5;
  return Math.round(t * 10) / 10;
}

const CLOUD: Record<WeatherKind, number> = { sonnig: 0.12, hitze: 0.02, bewoelkt: 0.78, wind: 0.45, regen: 0.96, schnee: 0.92, nebel: 0.7 };

/** Zustand der Szene aus den Spieldaten. */
export function sceneConditions(i: ConditionsInput): SceneConditions {
  const lat = i.lat ?? 50.6, lon = i.lon ?? 9.9;
  const [hh, mm] = (i.time ?? '15:30').split(':').map(Number);
  const min = clamp(i.minute ?? 0, 0, 130);
  const hour = (hh || 0) + (mm || 0) / 60 + (min + (min > 45 ? 15 : 0)) / 60;
  const sun = sunPosition(i.date, hour, lat, lon);
  const r = hash01(`${i.seed ?? ''}:${i.date}`), r2 = hash01(`${i.seed ?? ''}:${i.date}:w`);
  const w = i.weather;
  const cloud = CLOUD[w];
  const rain = w === 'regen' ? 0.45 + 0.55 * r : 0;
  const snow = w === 'schnee' ? 0.4 + 0.6 * r : 0;
  const fog = w === 'nebel' ? 0.6 + 0.4 * r : w === 'regen' ? 0.18 * rain : w === 'schnee' ? 0.3 * snow : w === 'bewoelkt' ? 0.05 : 0;
  const wind = w === 'wind' ? 0.65 + 0.35 * r2 : w === 'regen' ? 0.2 + 0.3 * r2 : w === 'schnee' ? 0.15 + 0.25 * r2 : 0.05 + 0.15 * r2;
  const temp = airTemp(i.date, hour, lat, w);
  const month = Number(i.date.slice(5, 7));
  const winter = lat >= 0 ? month === 12 || month <= 2 : month >= 6 && month <= 8;
  // nasser Boden: Regen; Schnee taut am Rand; Nebel und Winterabende geben Feuchte
  const wet = clamp(w === 'regen' ? 0.55 + 0.45 * rain : w === 'schnee' ? 0.35 : w === 'nebel' ? 0.4 : winter && sun.elevation < 5 ? 0.2 : 0, 0, 1);
  const snowCover = w === 'schnee' ? clamp(0.35 + 0.65 * snow, 0, 1) : winter && temp < -2 ? 0.25 : 0;
  // auf dem Feld: geräumt und mit freien Linien, mit Rasenheizung nur nass
  const snowPitch = i.heated ? 0 : snowCover * 0.7;
  const elev = sun.elevation;
  let phase: DayPhase = elev > 5 ? 'day' : elev > -5 ? 'dusk' : 'night';
  const lit = i.floodlight !== false;
  // ohne Flutlicht wird nicht bei Dunkelheit gespielt: höchstens Dämmerung zeigen
  if (phase === 'night' && !lit) phase = 'dusk';
  const dark = elev < 12 || (cloud > 0.9 && elev < 22) || fog > 0.75;
  return {
    weather: w, phase, sunElevation: phase === 'dusk' && !lit ? Math.max(elev, -3) : elev, sunAzimuth: sun.azimuth,
    cloud, rain, snow, fog, windFrom: Math.round(r2 * 360), wind, wet, snowCover, snowPitch, temp,
    breath: temp < 7, floodOn: lit && dark, hour,
  };
}

/** Klarer Nachmittag (Planungsansicht, Standbilder): wie das bisherige Tageslicht. */
export const CLEAR_DAY: SceneConditions = {
  weather: 'sonnig', phase: 'day', sunElevation: 42, sunAzimuth: 215, cloud: 0.1, rain: 0, snow: 0, fog: 0, windFrom: 250, wind: 0.1,
  wet: 0, snowCover: 0, snowPitch: 0, temp: 16, breath: false, floodOn: false, hour: 15.5,
};
/** Abendspiel unter Flutlicht ohne besonderes Wetter. */
export const CLEAR_NIGHT: SceneConditions = { ...CLEAR_DAY, phase: 'night', sunElevation: -25, sunAzimuth: 300, floodOn: true, hour: 20.75, temp: 11 };
