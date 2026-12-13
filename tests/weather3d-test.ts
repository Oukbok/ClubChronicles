// Wetter und Tageszeit für 3D-Szenen (src/weather3d/conditions.ts) ohne Browser:
// Sonnenstand gegen bekannte Werte, Tageszeit, Flutlicht, Schnee/Nässe, Temperatur, Determinismus.
//   npm run test:weather3d
import { airTemp, sceneConditions, sunPosition, summerTime } from '../src/weather3d/conditions';

const errors: string[] = [];
const near = (name: string, got: number, want: number, tol: number) => { if (Math.abs(got - want) > tol) errors.push(`${name}: ${got.toFixed(1)} statt ≈ ${want} (±${tol})`); };
const FRA = { lat: 50.11, lon: 8.68 };
// Sonnenstand: Frankfurt Sommeranfang 13:30 MESZ ≈ 63°, Süd; Wintermitte 12:30 MEZ ≈ 16,5°; Sonnenuntergang Juni ≈ 21:40 MESZ
let s = sunPosition('2020-06-21', 13.5, FRA.lat, FRA.lon); near('Juni Mittag Höhe', s.elevation, 63, 1.5); near('Juni Mittag Richtung', s.azimuth, 180, 8);
s = sunPosition('2020-12-21', 12.5, FRA.lat, FRA.lon); near('Dezember Mittag Höhe', s.elevation, 16.5, 1.5);
s = sunPosition('2020-06-21', 21.65, FRA.lat, FRA.lon); near('Juni Untergang', s.elevation, 0, 1.5); if (s.azimuth < 290 || s.azimuth > 320) errors.push(`Juni Untergang Richtung ${s.azimuth.toFixed(0)}° (erwartet Nordwest)`);
// vor 1980 keine Sommerzeit
if (summerTime('1975-07-01', FRA.lat, FRA.lon)) errors.push('1975 ohne Sommerzeit');
if (!summerTime('1990-07-01', FRA.lat, FRA.lon) || summerTime('1990-12-01', FRA.lat, FRA.lon)) errors.push('Sommerzeit 1990 falsch');
// Südhalbkugel: Buenos Aires im Juli kälter als im Januar
if (airTemp('2000-07-10', 15, -34.6, 'sonnig') >= airTemp('2000-01-10', 15, -34.6, 'sonnig')) errors.push('Südhalbkugel: Jahreszeiten vertauscht');
// Tageszeiten und Flutlicht
const at = (weather: Parameters<typeof sceneConditions>[0]['weather'], date: string, time: string, extra = {}) => sceneConditions({ weather, date, time, ...FRA, seed: 'x', ...extra });
let c = at('sonnig', '1990-08-18', '15:30'); if (c.phase !== 'day' || c.floodOn) errors.push(`Sommernachmittag: ${c.phase}, Flutlicht ${c.floodOn}`);
c = at('bewoelkt', '1990-12-08', '20:30'); if (c.phase !== 'night' || !c.floodOn) errors.push(`Dezemberabend: ${c.phase}, Flutlicht ${c.floodOn}`);
c = at('bewoelkt', '1990-12-08', '20:30', { floodlight: false }); if (c.phase === 'night' || c.floodOn) errors.push('Ohne Flutlicht kein Nachtspiel');
c = at('sonnig', '1990-08-18', '20:30'); if (c.phase !== 'dusk') errors.push(`Augustabend 20:30 sollte Dämmerung sein (${c.phase}, ${c.sunElevation.toFixed(1)}°)`);
// Spielminute: Anstoß 18:30 im November → zweite Halbzeit dunkel
if (at('bewoelkt', '1990-11-10', '15:30', { minute: 85 }).phase === 'day') errors.push('November 15:30 + 85 Minuten: schon Dämmerung erwartet');
// Wetter → Szene
c = at('regen', '1990-10-20', '15:30'); if (c.rain <= 0.4 || c.wet < 0.7 || c.snow) errors.push('Regen: zu schwach oder trocken');
c = at('schnee', '1991-01-26', '15:30'); if (!c.snow || c.snowCover < 0.5 || !c.snowPitch || !c.breath || c.temp > 1) errors.push('Schnee: Decke, Feld, Atem oder Temperatur falsch');
if (at('schnee', '1991-01-26', '15:30', { heated: true }).snowPitch) errors.push('Rasenheizung: kein Schnee auf dem Feld');
c = at('nebel', '1990-11-24', '15:30'); if (c.fog < 0.6) errors.push('Nebel zu dünn');
if (at('hitze', '1990-07-14', '15:30').breath) errors.push('Hitze: keine Atemwolken');
// Determinismus
if (JSON.stringify(at('regen', '1990-10-20', '15:30')) !== JSON.stringify(at('regen', '1990-10-20', '15:30'))) errors.push('Nicht deterministisch');
console.log(errors.length ? 'FEHLER:\n' + errors.join('\n') : 'ok – Wetter und Tageszeit');
process.exit(errors.length ? 1 : 0);
