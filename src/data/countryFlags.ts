// =============================================================================
// LÄNDER: Anzeigename, Kürzel und vereinfachte Flagge
// -----------------------------------------------------------------------------
// Für Listen, Profile, Auslosung, Ligensystem … Die Flaggen sind vereinfacht und in
// gedämpften Tönen gezeichnet (einheitlich 3:2, Raster 30×20), tragen aber die
// unterscheidenden Zeichen (Stern, Halbmond, Ahornblatt, Wappenschild …), damit keine
// zwei Länder gleich aussehen. Ausnahme DDR: Staatswappen als eigene Zeichnung.
// Flaggen je Zeitraum: `eras` (z. B. Griechenland bis 1978, Zaire bis 1997, Südafrika bis
// 1994); welche gilt, richtet sich nach dem Spieldatum (`setFlagDate`, gesetzt mit
// `setCrestDate` in data/dataset/apply.ts). Schlüssel = Ländername wie in data/worldSeed.ts
// (z. B. „Oesterreich“), dazu Deutschland/DDR.
// =============================================================================

/** Zeichen auf der Flagge im 30×20-Raster (über Streifen/Kreuz/Gösch gezeichnet). */
export type FlagMark =
  | { t: 'star'; x: number; y: number; r: number; fill?: string; n?: number; inner?: number; rot?: number; stroke?: string; sw?: number; pentagram?: boolean }
  | { t: 'circle'; x: number; y: number; r: number; fill?: string; stroke?: string; sw?: number }
  | { t: 'rect'; x: number; y: number; w: number; h: number; fill: string; rot?: number }
  | { t: 'path'; d: string; fill?: string; stroke?: string; sw?: number; rot?: number };

interface Marked { marks?: FlagMark[] }
export type FlagSpec = Marked & (
  | { kind: 'h'; c: string[]; w?: number[]; emblem?: 'gdr'; canton?: Canton } // waagrechte Streifen (oben → unten, `w` = Anteile), optional DDR-Wappen oder Feld oben links (USA, Chile …)
  | { kind: 'diamond'; bg: string; fg: string; globe: string; band?: string } // Raute mit Kugel (Brasilien)
  | { kind: 'v'; c: string[]; w?: number[] }   // senkrechte Streifen (links → rechts, `w` = Anteile)
  | { kind: 'nordic'; bg: string; cross: string; inner?: string }
  | { kind: 'cross'; bg: string; cross: string }   // durchgehendes Kreuz (England, Georgien)
  | { kind: 'saltire'; bg: string; cross: string } // Andreaskreuz (Schottland, Jamaika)
  | { kind: 'plain'; bg: string });               // einfarbig, Zeichen über `marks`

/** Feld oben links über den Streifen (Gösch): Breite in Anteilen der Flagge, Höhe in Streifen;
 *  optional Stern (Chile, Liberia, Togo), Sonne (Uruguay), Kreuz (Griechenland) oder Sternenraster (USA). */
export interface Canton { bg: string; w: number; rows: number; mark?: 'star' | 'sun' | 'cross' | 'dots'; fg?: string }

/** Frühere Flagge: gilt vor dem Datum `until` (ISO, ausschließlich). */
export interface FlagEra { until: string; flag: FlagSpec }
export interface CountryInfo { name: string; code: string; flag: FlagSpec; eras?: FlagEra[] }

import { R, W, B, G, Y, K, NAVY, SKY, ORANGE, star, circle, rect, path, line, crescent, unionJack, EAGLE, shield } from './flagParts';
import { WORLD_COUNTRY_INFO } from './countryFlagsWorld';


/** Schachbrett im kroatischen Wappen (5×5, oben links Rot). */
function checker(x: number, y: number, cell: number): FlagMark[] {
  const out: FlagMark[] = [rect(x, y, cell * 5, cell * 5, W)];
  for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) if ((r + c) % 2 === 0) out.push(rect(x + c * cell, y + r * cell, cell, cell, R));
  return out;
}

/** Trigramm der südkoreanischen Flagge: drei Balken um (cx|cy), quer zur Richtung `deg`. */
function trigram(cx: number, cy: number, deg: number): FlagMark[] {
  const a = (deg * Math.PI) / 180, ux = Math.cos(a), uy = Math.sin(a);
  return [-0.85, 0, 0.85].map((o) => ({ t: 'rect', x: cx + ux * o - 1.6, y: cy + uy * o - 0.25, w: 3.2, h: 0.5, fill: K, rot: deg + 90 }) as FlagMark);
}

// Südafrika ab 1994: Y-Band (grün, weiß gesäumt), schwarzes Dreieck gelb gesäumt.
const RSA_Y = 'M-1 -1L12.5 10L31 10M-1 21L12.5 10';
// Nordmazedonien ab 1995: Sonne mit acht breiter werdenden Strahlen.
const MKD_RAYS = ['M15 10L13.3 0H16.7Z', 'M15 10L13.3 20H16.7Z', 'M15 10L0 8.2V11.8Z', 'M15 10L30 8.2V11.8Z',
  'M15 10L0 0H3.2L0 2.2Z', 'M15 10L30 0H26.8L30 2.2Z', 'M15 10L0 20H3.2L0 17.8Z', 'M15 10L30 20H26.8L30 17.8Z']
  .map((d) => path(d, Y));
const MAPLE = 'M15 4.4L16 6.5L17.4 5.8L17 9L18.9 7.3L19.3 8.4L20.7 8.1L20.1 9.8L21.1 10.3L18.2 12.6L18.6 13.5L15.3 13.1V15.6H14.7V13.1L11.4 13.5L11.8 12.6L8.9 10.3L9.9 9.8L9.3 8.1L10.7 8.4L11.1 7.3L13 9L12.6 5.8L14 6.5Z';

export const COUNTRY_INFO: Record<string, CountryInfo> = {
  Deutschland: { name: 'Deutschland', code: 'GER', flag: { kind: 'h', c: [K, R, Y] } },
  DDR: { name: 'DDR', code: 'GDR', flag: { kind: 'h', c: [K, R, Y], emblem: 'gdr' } },
  England: { name: 'England', code: 'ENG', flag: { kind: 'cross', bg: W, cross: R } },
  Schottland: { name: 'Schottland', code: 'SCO', flag: { kind: 'saltire', bg: '#2b5ea8', cross: W } },
  Italien: { name: 'Italien', code: 'ITA', flag: { kind: 'v', c: [G, W, R] } },
  Spanien: { name: 'Spanien', code: 'ESP', flag: { kind: 'h', c: [R, Y, R], w: [1, 2, 1] } },
  Frankreich: { name: 'Frankreich', code: 'FRA', flag: { kind: 'v', c: [B, W, R] } },
  Niederlande: { name: 'Niederlande', code: 'NED', flag: { kind: 'h', c: [R, W, B] } },
  Belgien: { name: 'Belgien', code: 'BEL', flag: { kind: 'v', c: [K, Y, R] } },
  // Grün:Rot = 2:3, Armillarsphäre mit Wappenschild auf der Trennlinie
  Portugal: { name: 'Portugal', code: 'POR', flag: { kind: 'v', c: [G, R], w: [2, 3], marks: [
    { t: 'circle', x: 12, y: 10, r: 3.6, stroke: Y, sw: 1 }, path(shield(10.6, 8, 2.8, 3.6), R), path(shield(11.2, 8.6, 1.6, 2.2), W), circle(12, 9.9, 0.5, B)] } },
  Oesterreich: { name: 'Österreich', code: 'AUT', flag: { kind: 'h', c: [R, W, R] } },
  // Schwebendes Kreuz, berührt den Rand nicht (Arme 1/6 länger als breit)
  Schweiz: { name: 'Schweiz', code: 'SUI', flag: { kind: 'plain', bg: R, marks: [rect(12.9, 3.3, 4.2, 13.4, W), rect(8.3, 7.9, 13.4, 4.2, W)] } },
  Schweden: { name: 'Schweden', code: 'SWE', flag: { kind: 'nordic', bg: '#2d6db0', cross: Y } },
  Daenemark: { name: 'Dänemark', code: 'DEN', flag: { kind: 'nordic', bg: R, cross: W } },
  // Roter Stern, gelb gesäumt, über alle drei Streifen
  Jugoslawien: { name: 'Jugoslawien', code: 'YUG', flag: { kind: 'h', c: [B, W, R], marks: [star(15, 10.4, 6.2, R, { stroke: Y, sw: 0.6 })] } },
  Ungarn: { name: 'Ungarn', code: 'HUN', flag: { kind: 'h', c: [R, W, G] } },
  // Blauer Keil bis zur Mitte
  Tschechoslowakei: { name: 'Tschechoslowakei', code: 'TCH', flag: { kind: 'h', c: [W, R], marks: [path('M0 0L15 10L0 20Z', NAVY)] } },
  Polen: { name: 'Polen', code: 'POL', flag: { kind: 'h', c: [W, R] } },
  // Hammer und Sichel unter einem gold umrandeten Stern, oben am Mast
  Sowjetunion: { name: 'Sowjetunion', code: 'URS', flag: { kind: 'plain', bg: R, marks: [
    star(6.6, 2.6, 1.3, 'none', { stroke: Y, sw: 0.45 }), line('M4.3 5.4A2.9 2.9 0 1 0 8.9 7.4', Y, 0.8), line('M5 8.9L8.1 5.6', Y, 0.75), line('M7.4 5L8.8 6.3', Y, 0.9)] } },
  // Neun Streifen mit Kreuz im Feld (ab 22.12.1978); 7.6.1975–1978 galt die Landflagge (weißes Kreuz auf Blau)
  Griechenland: { name: 'Griechenland', code: 'GRE', flag: { kind: 'h', c: ['#3b6fb6', W, '#3b6fb6', W, '#3b6fb6', W, '#3b6fb6', W, '#3b6fb6'], canton: { bg: '#3b6fb6', w: 0.37, rows: 5, mark: 'cross', fg: W } },
    eras: [{ until: '1978-12-22', flag: { kind: 'cross', bg: '#3b6fb6', cross: W } }] },
  Tuerkei: { name: 'Türkei', code: 'TUR', flag: { kind: 'plain', bg: R, marks: [crescent(10, 10, 5, 11.25, 4, W), star(16.6, 10, 2.5, W, { rot: -90 })] } },
  // Bis zur Revolution 1989 mit Staatswappen (Berge, Ährenkranz, roter Stern) in der Mitte
  Rumaenien: { name: 'Rumänien', code: 'ROU', flag: { kind: 'v', c: [B, Y, R] },
    eras: [{ until: '1989-12-27', flag: { kind: 'v', c: [B, Y, R], marks: [
      circle(15, 10.6, 2.6, '#5a86c8'), path('M12.6 11.6L14 9.6L15.2 11L16.4 9.2L17.6 11.4Q15 14 12.6 11.6Z', G),
      { t: 'circle', x: 15, y: 10.6, r: 2.9, stroke: '#b8962e', sw: 0.6 }, star(15, 7.1, 0.9, R)] } }] },
  // Nach den Staatsteilungen (data/worldSeed.ts COUNTRY_SPLITS)
  Russland: { name: 'Russland', code: 'RUS', flag: { kind: 'h', c: [W, B, R] } },
  Ukraine: { name: 'Ukraine', code: 'UKR', flag: { kind: 'h', c: ['#2d6db0', Y] } },
  // Serbien ab Juni 2006 Rot-Blau-Weiß mit Wappen; 1992–2006 (BR Jugoslawien / Serbien und Montenegro) Blau-Weiß-Rot ohne Stern
  Serbien: { name: 'Serbien', code: 'SRB', flag: { kind: 'h', c: [R, B, W], marks: [path(shield(8.2, 5.2, 4, 5.6), R), path('M9.2 6.6L10.2 7.6L11.2 6.6L11.2 9.2L10.2 10.2L9.2 9.2Z', W), path('M8.4 5L9 3.8L10.2 4.5L11.4 3.8L12 5Z', Y)] },
    eras: [{ until: '2006-06-05', flag: { kind: 'h', c: [B, W, R] } }] },
  // Schachbrett-Schild mit Krone in der Mitte
  Kroatien: { name: 'Kroatien', code: 'CRO', flag: { kind: 'h', c: [R, W, B], marks: [...checker(12.75, 6.7, 0.9), path('M12.7 6.7L13.3 5L14.3 5.6L15 4.8L15.7 5.6L16.7 5L17.3 6.7Z', '#5a86c8')] } },
  Tschechien: { name: 'Tschechien', code: 'CZE', flag: { kind: 'h', c: [W, R], marks: [path('M0 0L15 10L0 20Z', NAVY)] } },
  // Wappen (weißes Doppelkreuz auf Rot über blauen Hügeln, weiß gesäumt) zum Mast hin
  Slowakei: { name: 'Slowakei', code: 'SVK', flag: { kind: 'h', c: [W, B, R], marks: [
    { t: 'path', d: shield(6.6, 4.4, 6, 9.4), fill: R, stroke: W, sw: 0.6 }, path('M7.4 12.4Q9.6 10.4 11.8 12.4Q10.6 13.4 9.6 13.8Q8.4 13.4 7.4 12.4Z', B),
    rect(9.25, 5.6, 0.7, 5.6, W), rect(8.1, 6.9, 3, 0.6, W), rect(7.7, 8.6, 3.8, 0.6, W)] } },
  // Weitere Europapokal-Länder (Weltdaten)
  Norwegen: { name: 'Norwegen', code: 'NOR', flag: { kind: 'nordic', bg: R, cross: W, inner: NAVY } },
  Finnland: { name: 'Finnland', code: 'FIN', flag: { kind: 'nordic', bg: W, cross: NAVY } },
  Island: { name: 'Island', code: 'ISL', flag: { kind: 'nordic', bg: B, cross: W, inner: R } },
  Irland: { name: 'Irland', code: 'IRL', flag: { kind: 'v', c: [G, W, ORANGE] } },
  // Ulster-Banner: Georgskreuz, weißer Sechsstern mit roter Hand, Krone darüber
  Nordirland: { name: 'Nordirland', code: 'NIR', flag: { kind: 'cross', bg: W, cross: R, marks: [
    star(15, 10.6, 3.3, W, { n: 6, inner: 0.58 }), circle(15, 10.6, 1, R), path('M13.4 6.2L13.7 4.6L14.4 5.3L15 4.3L15.6 5.3L16.3 4.6L16.6 6.2Z', Y)] } },
  // Roter Drache auf Weiß über Grün
  Wales: { name: 'Wales', code: 'WAL', flag: { kind: 'h', c: [W, G], marks: [path('M7 13.4C9 9.6 13 9.4 15 11L18 7.8L17.2 5.8L19.8 6.8L22 4.8L21.4 8.8L19.4 11C21.4 11.8 23.2 13 24 15.2L21.2 15L19.2 13.2L16.4 14.2L14.6 16.4L12.6 14.2L9.2 16.2L10.2 13.4Z', R)] } },
  Luxemburg: { name: 'Luxemburg', code: 'LUX', flag: { kind: 'h', c: [R, W, '#5aa6dc'] } },
  // Bis 22.11.1990 mit Staatswappen (Löwe im Ährenkranz) auf Weiß/Grün am Mast
  Bulgarien: { name: 'Bulgarien', code: 'BUL', flag: { kind: 'h', c: [W, G, R] },
    eras: [{ until: '1990-11-22', flag: { kind: 'h', c: [W, G, R], marks: [{ t: 'circle', x: 6.2, y: 7.4, r: 2.6, fill: '#a33a2e', stroke: Y, sw: 0.7 }, star(6.2, 4.1, 0.8, R)] } }] },
  // Schwarzer Doppeladler; bis April 1992 mit rotem, gold umrandetem Stern darüber
  Albanien: { name: 'Albanien', code: 'ALB', flag: { kind: 'plain', bg: R, marks: [path(EAGLE, K)] },
    eras: [{ until: '1992-04-07', flag: { kind: 'plain', bg: R, marks: [path(EAGLE, K), star(15, 3.2, 1.5, R, { stroke: Y, sw: 0.4 })] } }] },
  // Kupferfarbene Insel über zwei Olivenzweigen
  Zypern: { name: 'Zypern', code: 'CYP', flag: { kind: 'plain', bg: W, marks: [
    path('M8.6 10L12.6 8.8L17.6 8.4L21.8 6.6L20.2 8.8L19.6 10.2L16.2 11.2L13.4 11.8L10.4 11.2Z', '#d48a3a'), line('M11 13.6Q13 15 14.6 14.4M19 13.6Q17 15 15.4 14.4', G, 0.8)] } },
  // Georgskreuz (grau, rot gesäumt) oben am Mast
  Malta: { name: 'Malta', code: 'MLT', flag: { kind: 'v', c: [W, R], marks: [rect(2.2, 2.6, 4.4, 1.2, '#a9adb3'), rect(3.8, 1, 1.2, 4.4, '#a9adb3')] } },
  // Nationalitäten außerhalb Europas
  Brasilien: { name: 'Brasilien', code: 'BRA', flag: { kind: 'diamond', bg: G, fg: Y, globe: NAVY, band: W } },
  // Hellblau-Weiß-Hellblau mit Maisonne
  Argentinien: { name: 'Argentinien', code: 'ARG', flag: { kind: 'h', c: [SKY, W, SKY], marks: [star(15, 10, 2.9, Y, { n: 16, inner: 0.55 }), circle(15, 10, 1.4, Y)] } },
  Uruguay: { name: 'Uruguay', code: 'URU', flag: { kind: 'h', c: [W, '#5a86c8', W, '#5a86c8', W, '#5a86c8', W, '#5a86c8', W], canton: { bg: W, w: 0.36, rows: 5, mark: 'sun', fg: Y } } },
  USA: { name: 'USA', code: 'USA', flag: { kind: 'h', c: [R, W, R, W, R, W, R, W, R, W, R, W, R], canton: { bg: NAVY, w: 0.4, rows: 7, mark: 'dots', fg: W } } },
  // Rote Scheibe, Durchmesser 3/5 der Höhe
  Japan: { name: 'Japan', code: 'JPN', flag: { kind: 'plain', bg: W, marks: [circle(15, 10, 6, R)] } },
  // Taegeuk (rot oben, blau unten, schräg) und vier Trigramme
  Suedkorea: { name: 'Südkorea', code: 'KOR', flag: { kind: 'plain', bg: W, marks: [
    circle(15, 10, 5, B), { t: 'path', d: 'M10 10A5 5 0 0 1 20 10A2.5 2.5 0 0 0 15 10A2.5 2.5 0 0 1 10 10Z', fill: R, rot: 33.7 },
    ...trigram(7.6, 5.1, 213.7), ...trigram(22.4, 14.9, 33.7), ...trigram(22.4, 5.1, -33.7), ...trigram(7.6, 14.9, 146.3)] } },
  Ghana: { name: 'Ghana', code: 'GHA', flag: { kind: 'h', c: [R, Y, G], marks: [star(15, 10.3, 3.3, K)] } },
  Nigeria: { name: 'Nigeria', code: 'NGA', flag: { kind: 'v', c: [G, W, G] } },
  Kamerun: { name: 'Kamerun', code: 'CMR', flag: { kind: 'v', c: [G, R, Y], marks: [star(15, 10.3, 2.8, Y)] } },
  // Grünes Pentagramm (verflochtener Stern) auf Rot
  Marokko: { name: 'Marokko', code: 'MAR', flag: { kind: 'plain', bg: R, marks: [star(15, 10.4, 5, 'none', { pentagram: true, stroke: G, sw: 0.8 })] } },
  // Goldener Adler in der Mitte (vorher Falke, beide gold)
  Aegypten: { name: 'Ägypten', code: 'EGY', flag: { kind: 'h', c: [R, W, K], marks: [path('M15 7.4L15.8 8.4L17.6 7.8L16.6 10.4L16 11.8H14L13.4 10.4L12.4 7.8L14.2 8.4Z', '#c9a23a')] } },
  Liberia: { name: 'Liberia', code: 'LBR', flag: { kind: 'h', c: [R, W, R, W, R, W, R, W, R, W, R], canton: { bg: NAVY, w: 0.3, rows: 5, mark: 'star', fg: W } } },
  Elfenbeinkueste: { name: 'Elfenbeinküste', code: 'CIV', flag: { kind: 'v', c: [ORANGE, W, G] } },
  // Zwei blaue Streifen nahe am Rand (15:25:80:25:15), Davidstern in der Mitte
  Israel: { name: 'Israel', code: 'ISR', flag: { kind: 'h', c: [W, B, W, B, W], w: [15, 25, 80, 25, 15], marks: [
    { t: 'path', d: 'M15 5.9L18.55 12.05H11.45ZM15 14.1L18.55 7.95H11.45Z', stroke: B, sw: 0.8 }] } },
  // Weiteres Europa
  Slowenien: { name: 'Slowenien', code: 'SVN', flag: { kind: 'h', c: [W, B, R], marks: [
    { t: 'path', d: shield(6.4, 3.6, 4.6, 6), fill: B, stroke: R, sw: 0.5 }, path('M6.9 8.4L8.1 6.6L8.7 7.4L9.6 6L10.5 8.4Z', W), star(7.9, 4.7, 0.45, Y), star(9.5, 4.7, 0.45, Y), star(8.7, 5.5, 0.45, Y)] } },
  // Ab Februar 1998 Blau mit gelbem Dreieck und Sternenreihe; 1992–1998 Lilienwappen auf Weiß
  'Bosnien-Herzegowina': { name: 'Bosnien-Herzegowina', code: 'BIH', flag: { kind: 'plain', bg: '#2d4fa0', marks: [
    path('M7.5 0H22.5V20Z', Y), ...[0, 1, 2, 3, 4, 5, 6, 7, 8].map((k) => star(5 + (15 * (k + 0.5)) / 9, (20 * (k + 0.5)) / 9, 0.95, W))] },
    eras: [{ until: '1998-02-04', flag: { kind: 'plain', bg: W, marks: [path(shield(11.4, 4.6, 7.2, 10.6), '#2d4fa0'), line('M11.6 5L18.4 13', W, 1),
      circle(13, 9.4, 0.7, Y), circle(14.2, 11.6, 0.7, Y), circle(15.6, 13, 0.7, Y), circle(15.2, 6.2, 0.7, Y), circle(16.6, 7.6, 0.7, Y), circle(17.6, 9.6, 0.7, Y)] } }] },
  // Ab Oktober 1995 Sonne mit acht Strahlen; 1992–1995 Sonne von Vergina
  Nordmazedonien: { name: 'Nordmazedonien', code: 'MKD', flag: { kind: 'plain', bg: R, marks: [...MKD_RAYS, circle(15, 10, 3.5, Y), { t: 'circle', x: 15, y: 10, r: 2.8, stroke: R, sw: 0.55 }] },
    eras: [{ until: '1995-10-05', flag: { kind: 'plain', bg: R, marks: [star(15, 10, 6.4, Y, { n: 16, inner: 0.32 }), circle(15, 10, 1.9, Y)] } }] },
  Kolumbien: { name: 'Kolumbien', code: 'COL', flag: { kind: 'h', c: [Y, B, R], w: [2, 1, 1] } },
  Senegal: { name: 'Senegal', code: 'SEN', flag: { kind: 'v', c: [G, Y, R], marks: [star(15, 10.3, 2.8, G)] } },
  // Ab 14.1.2004 Fünf-Kreuz-Flagge; 1990–2004 Dunkelrot mit schwarz-weißem Feld (2/5 × 2/5)
  Georgien: { name: 'Georgien', code: 'GEO', flag: { kind: 'cross', bg: W, cross: R, marks: [
    ...[[6.5, 4], [23.5, 4], [6.5, 16], [23.5, 16]].flatMap(([x, y]) => [rect(x - 0.5, y - 2, 1, 4, R), rect(x - 2, y - 0.5, 4, 1, R)])] },
    eras: [{ until: '2004-01-14', flag: { kind: 'plain', bg: '#8a1f2e', marks: [rect(0, 0, 12, 4, K), rect(0, 4, 12, 4, W)] } }] },
  // Grün-Weiß mit rotem Halbmond und Stern
  Algerien: { name: 'Algerien', code: 'ALG', flag: { kind: 'v', c: [G, W], marks: [crescent(15, 10, 5, 16.25, 4, R), star(17.6, 10, 2.1, R, { rot: -90 })] } },
  // Weiße Scheibe mit rotem Halbmond und Stern
  Tunesien: { name: 'Tunesien', code: 'TUN', flag: { kind: 'plain', bg: R, marks: [circle(15, 10, 5, W), crescent(14.4, 10, 3.7, 15.4, 3, R), star(16.4, 10, 1.9, R, { rot: -90 })] } },
  // Blaue Flagge: Union Jack, Commonwealth-Stern, Kreuz des Südens
  Australien: { name: 'Australien', code: 'AUS', flag: { kind: 'plain', bg: NAVY, marks: [...unionJack(0, 0, 15, 10),
    star(7.5, 15, 2.6, W, { n: 7 }), star(22.5, 16.6, 1.3, W, { n: 7 }), star(22.5, 3.6, 1.3, W, { n: 7 }), star(18.6, 8.4, 1.2, W, { n: 7 }), star(26.2, 7.2, 1.2, W, { n: 7 }), star(24.2, 10.8, 0.7, W)] } },
  // Großer und vier kleine gelbe Sterne oben am Mast
  China: { name: 'China', code: 'CHN', flag: { kind: 'plain', bg: R, marks: [star(5, 5, 3, Y), star(10, 2, 1, Y, { rot: 23 }), star(12, 4, 1, Y, { rot: 45 }), star(12, 7, 1, Y), star(10, 9, 1, Y, { rot: 20 })] } },
  // Wappen (Adler auf Kaktus, Kranz) – sonst gliche sie Italien
  Mexiko: { name: 'Mexiko', code: 'MEX', flag: { kind: 'v', c: [G, W, R], marks: [circle(15, 9.4, 2.2, '#8a5a2b'), line('M12.2 10.4Q15 14.6 17.8 10.4', G, 0.8)] } },
  // Rot-Weiß-Rot 1:2:1 mit Ahornblatt
  Kanada: { name: 'Kanada', code: 'CAN', flag: { kind: 'v', c: [R, W, R], w: [1, 2, 1], marks: [path(MAPLE, R)] } },
  // Nationalmannschaften
  Chile: { name: 'Chile', code: 'CHI', flag: { kind: 'h', c: [W, R], canton: { bg: NAVY, w: 1 / 3, rows: 1, mark: 'star', fg: W } } },
  Peru: { name: 'Peru', code: 'PER', flag: { kind: 'v', c: [R, W, R] } },
  // Mit Wappen (gelber Stern im Kranz) – sonst gliche sie den Niederlanden
  Paraguay: { name: 'Paraguay', code: 'PAR', flag: { kind: 'h', c: [R, W, B], marks: [{ t: 'circle', x: 15, y: 10, r: 2.2, fill: W, stroke: G, sw: 0.5 }, star(15, 10, 1, Y)] } },
  // Wie Kolumbien, aber mit Wappen (Kondor über ovalem Schild)
  Ecuador: { name: 'Ecuador', code: 'ECU', flag: { kind: 'h', c: [Y, B, R], w: [2, 1, 1], marks: [{ t: 'circle', x: 15, y: 10.4, r: 2.6, fill: '#5a86c8', stroke: '#b8962e', sw: 0.5 }, path('M12.4 7.6Q15 6.4 17.6 7.6L15 8.6Z', K)] } },
  // Ab 27.4.1994 Y-Flagge; vorher Orange-Weiß-Blau mit drei kleinen Flaggen
  Südafrika: { name: 'Südafrika', code: 'RSA', flag: { kind: 'h', c: [R, B], marks: [
    line(RSA_Y, W, 6.6), line(RSA_Y, G, 4), path('M0 2.8L10.4 10L0 17.2Z', Y), path('M0 4.4L8.2 10L0 15.6Z', K)] },
    eras: [{ until: '1994-04-27', flag: { kind: 'h', c: ['#e07a2e', W, '#2c5ea8'], marks: [rect(11.2, 7.9, 2.2, 4.2, R), rect(13.9, 7.9, 2.2, 4.2, '#2c5ea8'), rect(16.6, 7.9, 2.2, 4.2, '#e07a2e')] } }] },
  // Weißes Band am Mast mit neun Zacken, Rest Weinrot
  Katar: { name: 'Katar', code: 'QAT', flag: { kind: 'plain', bg: '#7a1f35', marks: [path(`M0 0H8${Array.from({ length: 9 }, (_, i) => `L10.6 ${((i + 0.5) * 20 / 9).toFixed(2)}L8 ${((i + 1) * 20 / 9).toFixed(2)}`).join('')}H0Z`, W)] } },
  // Glaubensbekenntnis (Schriftzug) über dem Schwert
  'Saudi-Arabien': { name: 'Saudi-Arabien', code: 'KSA', flag: { kind: 'plain', bg: G, marks: [
    line('M8.5 8.2q1 -1.6 2 0t2 0t2 0t2 0t2 0t2 0t2 0', W, 0.8), line('M8 12.6H21.4L22.2 12.1M8.6 12.6V11.7', W, 0.7)] } },
  // Ab 29.7.1980 rotes Wappen; vorher goldener Löwe mit Sonne
  Iran: { name: 'Iran', code: 'IRN', flag: { kind: 'h', c: [G, W, R], marks: [line('M15 7.6V12.4M13.4 8Q12.4 10.4 14.2 12.4M16.6 8Q17.6 10.4 15.8 12.4', R, 0.6)] },
    eras: [{ until: '1980-07-29', flag: { kind: 'h', c: [G, W, R], marks: [star(15, 9.2, 1.8, Y, { n: 12, inner: 0.6 }), path('M12.6 12.4Q13.4 10.6 15 11.2Q16.8 10.6 17.6 12.4Z', '#c9a23a')] } }] },
  // Rot in der Mitte doppelt so breit (1:1:2:1:1)
  'Costa Rica': { name: 'Costa Rica', code: 'CRC', flag: { kind: 'h', c: [B, W, R, W, B], w: [1, 1, 2, 1, 1] } },
  Neuseeland: { name: 'Neuseeland', code: 'NZL', flag: { kind: 'plain', bg: NAVY, marks: [...unionJack(0, 0, 15, 10),
    ...[[22.6, 15.8, 1.5], [22.6, 4.2, 1.4], [19.6, 8.8, 1.3], [25.8, 7.8, 1.2]].map(([x, y, r]) => star(x, y, r, R, { stroke: W, sw: 0.35 }))] } },
  // Zaire (1971–17.5.1997): Fackel in gelber Scheibe auf Grün; 1997–2006 Blau mit großem und sechs kleinen Sternen;
  // ab 18.2.2006 Himmelblau mit gelb gesäumtem roten Schrägband und Stern
  'DR Kongo': { name: 'DR Kongo', code: 'COD', flag: { kind: 'plain', bg: '#3a86c8', marks: [line('M-2 22L32 -2', Y, 6), line('M-2 22L32 -2', R, 4.2), star(5.4, 4.8, 3, Y)] },
    eras: [
      { until: '1997-05-17', flag: { kind: 'plain', bg: '#3d9a4a', marks: [circle(15, 10, 4.8, Y), line('M13.4 13.8L15.2 8.8', '#7a4a2a', 1.2), path('M15.3 9Q14 7.2 15.6 5.4Q16.6 7.4 15.3 9Z', R)] } },
      { until: '2006-02-18', flag: { kind: 'plain', bg: '#2d6db0', marks: [star(15, 10.4, 4.2, Y), ...[0, 1, 2, 3, 4, 5].map((k) => star(2.6, 1.8 + k * 3.3, 1.05, Y))] } },
    ] },
  // Rotes Band am Mast, dann Grün-Weiß-Schwarz
  VAE: { name: 'Vereinigte Arabische Emirate', code: 'UAE', flag: { kind: 'h', c: [G, W, K], marks: [rect(0, 0, 7.5, 20, R)] } },
  // Weitere Herkunftsländer der Legenden (data/legends/types.ts)
  Mali: { name: 'Mali', code: 'MLI', flag: { kind: 'v', c: [G, Y, R] } },
  Gabun: { name: 'Gabun', code: 'GAB', flag: { kind: 'h', c: [G, Y, '#2d6db0'] } },
  Togo: { name: 'Togo', code: 'TOG', flag: { kind: 'h', c: [G, Y, G, Y, G], canton: { bg: R, w: 0.4, rows: 3, mark: 'star', fg: W } } },
  // Grün, unten rechts Rot-Schwarz-Orange, darüber der Adler
  Sambia: { name: 'Sambia', code: 'ZAM', flag: { kind: 'plain', bg: G, marks: [rect(21.6, 8, 2.8, 12, R), rect(24.4, 8, 2.8, 12, K), rect(27.2, 8, 2.8, 12, ORANGE), path('M22.4 4.4Q25.6 2.4 28.8 4.4Q26.8 4.4 25.6 6Q24.4 4.4 22.4 4.4Z', ORANGE)] } },
  // Rot mit Goldrand und goldenem Doppeladler (ab 2004)
  Montenegro: { name: 'Montenegro', code: 'MNE', flag: { kind: 'plain', bg: R, marks: [line('M0.6 0.6H29.4V19.4H0.6Z', '#c9a23a', 1.2), path(EAGLE, '#c9a23a')] } },
  // Goldenes Andreaskreuz, oben/unten Grün, links/rechts Schwarz
  Jamaika: { name: 'Jamaika', code: 'JAM', flag: { kind: 'saltire', bg: G, cross: Y, marks: [path('M0 1.6L12.6 10L0 18.4Z', K), path('M30 1.6L17.4 10L30 18.4Z', K)] } },
};
// Alle übrigen Länder der Welt (Nationalmannschaften ohne eigene Liga im Spiel).
for (const [k, v] of Object.entries(WORLD_COUNTRY_INFO)) if (!COUNTRY_INFO[k]) COUNTRY_INFO[k] = v;

/** Datum, nach dem sich die Flaggen richten (ISO, UTC); ohne Datum gilt die heutige Flagge. */
let flagDate: string | null = null;
export function setFlagDate(iso: string | null): void { flagDate = iso; }

/** Flagge eines Landes zum Spieldatum (frühere Flaggen über `eras`). */
export function flagAt(info: CountryInfo, iso: string | null = flagDate): FlagSpec {
  if (iso && info.eras) for (const e of info.eras) if (iso < e.until) return e.flag;
  return info.flag;
}

/** Anzeigedaten eines Landes (unbekannte Länder: neutrale Flagge, Kürzel aus dem Namen); `flag` = Flagge zum Spieldatum. */
export function countryInfo(name: string): CountryInfo {
  const info = COUNTRY_INFO[name] ?? COUNTRY_INFO[flagKeyOf(name) ?? ''];
  if (!info) return { name, code: name.slice(0, 3).toUpperCase(), flag: { kind: 'plain', bg: '#5a636f' } };
  return info.eras ? { ...info, flag: flagAt(info) } : info;
}

/** Schlüssel zu einem Anzeigenamen („Dänemark“ → Daenemark, „DDR (bis 1990)“ → DDR) oder Kürzel
 *  („DEN“); null = unbekannt. Damit findet jede Stelle die Flagge, auch wenn sie den angezeigten
 *  Namen statt des Schlüssels übergibt (Fehler 12/2026: Dänemark im Editor ohne Flagge). */
let byDisplay: Record<string, string> | null = null;
/** Ältere Ländernamen aus Spielständen (Starspieler vor 12/2026). */
const OLD_NAMES: Record<string, string> = { Zentralafrika: 'Zentralafrikanische Republik' };

export function flagKeyOf(name: string): string | null {
  if (!name) return null;
  if (COUNTRY_INFO[name]) return name;
  if (OLD_NAMES[name]) return OLD_NAMES[name];
  if (!byDisplay) {
    byDisplay = {};
    for (const [k, v] of Object.entries(COUNTRY_INFO)) if (!byDisplay[v.name]) byDisplay[v.name] = k;
  }
  const base = name.replace(/\s*\(.*\)$/, '').trim();
  return byDisplay[name] ?? (COUNTRY_INFO[base] ? base : byDisplay[base]) ?? countryOfNat(name.toUpperCase());
}

/** Land (Schlüssel) zu einem Nationalitätskürzel (GER, ENG, BRA …); null = unbekannt. */
let byCode: Record<string, string> | null = null;
export function countryOfNat(code: string): string | null {
  if (!byCode) {
    byCode = {};
    for (const [k, v] of Object.entries(COUNTRY_INFO)) if (!byCode[v.code]) byCode[v.code] = k;
    byCode.GDR = 'DDR';
  }
  return byCode[code] ?? null;
}

/** Nationalitäten zur Auswahl im Managerprofil (Anzeigenamen, Deutschland zuerst). */
export const NATIONALITIES: string[] = [
  'Deutschland', 'Österreich', 'Schweiz', 'Niederlande', 'Belgien', 'Dänemark', 'Schweden', 'Norwegen', 'Finnland',
  'England', 'Schottland', 'Wales', 'Irland', 'Nordirland', 'Frankreich', 'Luxemburg', 'Italien', 'Spanien', 'Portugal',
  'Polen', 'Tschechoslowakei', 'Ungarn', 'Jugoslawien', 'Rumänien', 'Bulgarien', 'Griechenland', 'Türkei', 'Sowjetunion',
  'Brasilien', 'Argentinien', 'Uruguay', 'Chile', 'USA', 'Kanada', 'Australien', 'Japan', 'Südkorea', 'Ghana', 'Nigeria',
  'Kamerun', 'Marokko', 'Tunesien', 'Ägypten', 'Iran',
];
