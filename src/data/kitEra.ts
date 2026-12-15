// =============================================================================
// Trikot-Baukasten je Jahrzehnt (Wunsch Pascal 12/2026)
// =============================================================================
// Was zu einem Trikot einer Epoche gehört, über Schnitt und Muster (data/kits.ts, Trikot-Studio)
// hinaus: Passform, Stoff, Nummern-Stil, Name auf dem Rücken, erfundener Ausrüster mit Zeichen
// und Zierstil, Hose, Stutzen und Torwarttrikot. Rein kosmetisch und deterministisch aus
// Vereins-ID + Farben + Jahr (kein Spielstand-Feld, keine Migration).
// Genutzt von der 3D-Darstellung (src/kit3d/) und der Seite Verein › Trikots.
// Ausrüster sind erfunden (Regel: keine echten Marken), Prüfung `npm run test:realnames`.
// =============================================================================
import { thirdKit } from './kitLaunchDesign';
import type { Club, Kit, KitStyle } from '../types';
import { defaultKit, getClubKitDisplay, hexRgb, luma, mixHex, resolveKit, type KitSpec } from './kits';
import { kitYear } from './dataset/apply';
import { decadeOf } from './kitTemplates';
import { pickDesign } from './kitDesigns';
import { kitStyleInfo } from './kitStudio';

/** Passform des Hemds (3D: so weit wird der Stoff vom Körper abgehoben). */
export type KitFit = 'eng' | 'normal' | 'weit' | 'schmal';
/** Stoff (3D: Rauheit, feine Struktur). */
export type KitFabric = 'baumwolle' | 'polyester' | 'glanz' | 'mesh' | 'strick';
/** Gestaltung der Rückennummer. */
export type NumberStyle = 'block' | 'kontur' | 'breit' | 'schmal' | 'modern';
/** Zierstil des Ausrüsters. */
export type KitTrim = 'keine' | 'paspel' | 'schulterband' | 'seitenteil';
/** Zeichen des Ausrüsters (schlichte Formen, gezeichnet in kit3d/kitTexture.ts). */
export type OutfitterMark = 'welle' | 'pfeil' | 'ring' | 'blatt' | 'raute' | 'doppelstrich' | 'halbmond' | 'winkel';
/** Struktur im Stoff. */
export type KitWeave = 'glatt' | 'jacquard' | 'mesh' | 'strick' | 'waben';

export interface KitEra {
  /** Erstes Jahr der Epoche. */
  from: number;
  label: string;
  fit: KitFit;
  fabric: KitFabric;
  weave: KitWeave;
  /** Rauheit des Stoffs (0 = Glanz, 1 = stumpf). */
  roughness: number;
  /** Abstand des Hemds bzw. der Hose vom Körper in Metern (Grundmodell = heutiger Schnitt). */
  inflate: number;
  shortsInflate: number;
  /** Hosenlänge in Worten (Anzeige). */
  shorts: string;
  numberStyle: NumberStyle;
  /** Ab diesem Jahr steht der Name über der Nummer. */
  nameFrom: number;
  /** Zierstile der Ausrüster in dieser Epoche (Gewichte). */
  trims: [KitTrim, number][];
  /** Torwartfarben dieser Epoche. */
  keeper: string[];
  /** Kurzbeschreibung (Seite Verein › Trikots). */
  note: string;
}

/** Die Epochen, aufsteigend. */
export const KIT_ERAS: KitEra[] = [
  { from: 0, label: '1970er', fit: 'eng', fabric: 'baumwolle', weave: 'glatt', roughness: 0.92, inflate: 0.004, shortsInflate: -0.004, shorts: 'kurz',
    numberStyle: 'block', nameFrom: 9999, trims: [['paspel', 3], ['keine', 2]],
    keeper: ['#2f5d3c', '#3b3f46', '#1c1e23', '#c9a227'],
    note: 'Enge Hemden aus Baumwolle mit Polokragen oder Rundhals, kurze Hosen, schlichte Nummern.' },
  { from: 1980, label: '1980er', fit: 'eng', fabric: 'glanz', weave: 'jacquard', roughness: 0.5, inflate: 0.0, shortsInflate: -0.006, shorts: 'sehr kurz',
    numberStyle: 'kontur', nameFrom: 9999, trims: [['schulterband', 3], ['paspel', 2], ['keine', 1]],
    keeper: ['#2f5d3c', '#5a2d78', '#1c1e23', '#c9a227', '#8a8f98'],
    note: 'Glänzender Kunststoff mit eingewebten Schattenmustern, V-Ausschnitt, Bänder des Ausrüsters über den Schultern.' },
  { from: 1990, label: '1990er', fit: 'weit', fabric: 'polyester', weave: 'jacquard', roughness: 0.58, inflate: 0.02, shortsInflate: 0.026, shorts: 'lang und weit',
    numberStyle: 'breit', nameFrom: 1994, trims: [['schulterband', 2], ['seitenteil', 2], ['keine', 1]],
    keeper: ['#e0641e', '#2a9a58', '#6c3ab0', '#d9b21c', '#2867c8', '#c8327a'],
    note: 'Weite Hemden mit großen Kragen und lauten Mustern, lange Hosen, breite Nummern, ab Mitte des Jahrzehnts Namen.' },
  { from: 2000, label: '2000er', fit: 'normal', fabric: 'mesh', weave: 'mesh', roughness: 0.72, inflate: 0.008, shortsInflate: 0.012, shorts: 'knielang',
    numberStyle: 'schmal', nameFrom: 0, trims: [['seitenteil', 3], ['keine', 2]],
    keeper: ['#d9b21c', '#2a9a58', '#1c1e23', '#e0641e', '#6c3ab0', '#8a8f98'],
    note: 'Luftige Netzstoffe mit Einsätzen an den Seiten, schlichtere Kragen, schmale Nummern mit Kontur.' },
  { from: 2010, label: '2010er', fit: 'schmal', fabric: 'strick', weave: 'strick', roughness: 0.68, inflate: 0.0, shortsInflate: 0.0, shorts: 'kurz und schmal',
    numberStyle: 'modern', nameFrom: 0, trims: [['keine', 3], ['seitenteil', 1]],
    keeper: ['#d9b21c', '#2a9a58', '#1c1e23', '#e0641e', '#6c3ab0', '#c8327a', '#2bb3c0'],
    note: 'Eng geschnittene Hemden aus gestricktem Kunststoff, Rundhals, eigene Schrift je Liga.' },
  { from: 2020, label: '2020er', fit: 'schmal', fabric: 'strick', weave: 'waben', roughness: 0.7, inflate: -0.002, shortsInflate: -0.002, shorts: 'kurz und schmal',
    numberStyle: 'modern', nameFrom: 0, trims: [['keine', 3], ['seitenteil', 1]],
    keeper: ['#d9b21c', '#2a9a58', '#1c1e23', '#e0641e', '#6c3ab0', '#c8327a', '#2bb3c0', '#9cc43a'],
    note: 'Sehr leichte Stoffe mit feinen Wabenmustern, schmale Schnitte, Farbverläufe und Ton-in-Ton-Grafiken.' },
  { from: 2030, label: '2030er', fit: 'schmal', fabric: 'strick', weave: 'waben', roughness: 0.72, inflate: -0.003, shortsInflate: -0.002, shorts: 'kurz und schmal',
    numberStyle: 'modern', nameFrom: 0, trims: [['keine', 4], ['seitenteil', 1]],
    keeper: ['#d9b21c', '#2a9a58', '#1c1e23', '#e0641e', '#6c3ab0', '#c8327a', '#2bb3c0', '#9cc43a', '#e8e4da'],
    note: 'Nahtlos gestrickte Hemden mit gelaserten Luftzonen, fast unsichtbare Kragen, technische Raster und Verläufe.' },
];

export function kitEraOf(year: number): KitEra {
  let e = KIT_ERAS[0];
  for (const x of KIT_ERAS) if (year >= x.from) e = x;
  return e;
}

// ---------------------------------------------------------------------------
// Erfundene Ausrüster
// ---------------------------------------------------------------------------
export interface Outfitter {
  key: string;
  name: string;
  mark: OutfitterMark;
  /** Jahre, in denen es ihn gibt. */
  from: number;
  to: number;
  /** Bevorzugter Zierstil (sonst der der Epoche). */
  trim?: KitTrim;
  /** Anteil am Markt (Gewicht). */
  weight: number;
}

export const OUTFITTERS: Outfitter[] = [
  { key: 'velmar', name: 'Velmar', mark: 'doppelstrich', from: 0, to: 9999, trim: 'schulterband', weight: 5 },
  { key: 'korvex', name: 'Korvex', mark: 'pfeil', from: 0, to: 9999, weight: 4 },
  { key: 'tannhold', name: 'Tannhold', mark: 'blatt', from: 0, to: 1998, trim: 'paspel', weight: 3 },
  { key: 'arvio', name: 'Arvio', mark: 'ring', from: 1978, to: 9999, weight: 3 },
  { key: 'lumbra', name: 'Lumbra', mark: 'welle', from: 1985, to: 9999, weight: 3 },
  { key: 'quintra', name: 'Quintra', mark: 'raute', from: 1990, to: 2014, trim: 'seitenteil', weight: 2 },
  { key: 'fennek', name: 'Fennek', mark: 'winkel', from: 1996, to: 9999, weight: 2 },
  { key: 'solvanto', name: 'Solvanto', mark: 'halbmond', from: 2004, to: 9999, weight: 2 },
];

// ---------------------------------------------------------------------------
// Zufall (stabil) – gleich wie data/kits.ts
// ---------------------------------------------------------------------------
function rnd(seed: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < seed.length; i++) { h ^= seed.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
}
function pick<T>(list: [T, number][], r: number): T {
  const sum = list.reduce((s, [, w]) => s + w, 0);
  let x = r * sum;
  for (const [v, w] of list) { if ((x -= w) < 0) return v; }
  return list[list.length - 1][0];
}
function dist(a: string, b: string): number {
  const x = hexRgb(a), y = hexRgb(b);
  return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]) / 441.7;
}

/** Ausrüster eines Vereins in einem Jahr (wechselt alle 4–6 Jahre, je Verein versetzt). */
export function outfitterOf(clubId: string, year: number): Outfitter {
  const len = 4 + Math.floor(rnd(clubId + '|ausr-len') * 3);
  const bucket = Math.floor((year + Math.floor(rnd(clubId + '|ausr-ph') * len)) / len);
  const open = OUTFITTERS.filter((o) => year >= o.from && year <= o.to);
  return pick(open.map((o) => [o, o.weight] as [Outfitter, number]), rnd(`${clubId}|ausr|${bucket}`));
}

// ---------------------------------------------------------------------------
// Ganze Ausrüstung eines Vereins
// ---------------------------------------------------------------------------
export type KitWhich = 'home' | 'away' | 'third' | 'keeper';

export interface KitBuild {
  which: KitWhich;
  year: number;
  kit: KitSpec;
  era: KitEra;
  outfitter: Outfitter;
  trim: KitTrim;
  shorts: string;
  socks: string;
  /** Farbe von Nummer und Name. */
  ink: string;
  /** Kontur der Nummer (Epochen mit Kontur). */
  inkEdge: string;
  /** Hemd mit langen Ärmeln (Torwart). */
  longSleeves: boolean;
}

const LIGHT = '#f4f4f2';
const DARK = '#1b1e24';

/** Lesbare Schriftfarbe auf einem Hemd (Zweitfarbe, wenn sie sich abhebt, sonst Weiß/Schwarz). */
function inkFor(k: KitSpec): string {
  if (Math.abs(luma(k.secondary) - luma(k.primary)) > 0.35 && k.style === 'einfarbig') return k.secondary;
  return luma(k.primary) > 0.58 ? DARK : LIGHT;
}

/** Torwarttrikot: Epochenfarbe mit größtem Abstand zu beiden Vereinsfarben (mit etwas Zufall). */
export function keeperKit(club: Club, year: number): Kit {
  const era = kitEraOf(year);
  const id = club.id || club.name || 'x';
  const p = club.colors?.primary ?? '#c8102e', s = club.colors?.secondary ?? LIGHT;
  // jede Saison ein neues Torwarttrikot (Wunsch Pascal 15.12.2026): Farbe und Muster je Jahr
  const r = (k: string) => rnd(`${id}|tw|${year}|${k}`);
  const scored = era.keeper.map((c) => [c, Math.min(dist(c, p), dist(c, s)) + r(c) * 0.35] as [string, number]);
  scored.sort((a, b) => b[1] - a[1]);
  const base = scored[0][0];
  const design = pickDesign(decadeOf(year), r('design'), true, (d) => (kitStyleInfo(d.style).from ?? 0) <= year);
  const second = mixHex(base, luma(base) > 0.5 ? '#000000' : '#ffffff', TONAL_KEEPER.includes(design.style) ? 0.18 : 0.38);
  const trim = luma(base) > 0.55 ? DARK : LIGHT;
  return { primary: base, secondary: second, accent: trim, collar: trim, cuff: trim, pattern: 'solid', style: design.style,
    cut: decadeOf(year) === 1980 ? 'vneck' : decadeOf(year) === 1990 ? 'polo' : 'crew', // wie die Torwartvorlagen je Epoche count: 5, width: 0.6, angle: 30, offset: 0.4,
    ...design.params, era: decadeOf(year), long: true };
}

/** Ton-in-Ton-Muster brauchen eine nahe Zweitfarbe. */
const TONAL_KEEPER: KitStyle[] = ['tannen', 'verlaufsstreifen', 'farbverlauf', 'waben', 'fischgrat', 'marmor'];

/**
 * Ganze Ausrüstung (Hemd, Hose, Stutzen, Nummer, Ausrüster) eines Vereins für ein Jahr.
 * Heim/Auswärts im laufenden Jahr nehmen das gezeigte Trikot (Editor/Spielstand/Datensatz),
 * andere Jahre das erzeugte Trikot der Epoche.
 */
export function kitBuild(club: Club, which: KitWhich, year = kitYear()): KitBuild {
  const id = club.id || club.name || 'x';
  const era = kitEraOf(year);
  const kit0 = which === 'keeper' ? resolveKit(keeperKit(club, year))
    : which === 'third' ? resolveKit((year === kitYear() ? club.kits?.third : undefined) ?? thirdKit(club, year))
      : year === kitYear() ? getClubKitDisplay(club, which).kit
        : resolveKit(defaultKit(club, which, year));
  const kit: KitSpec = { ...kit0, era: decadeOf(year), long: which === 'keeper' };
  const outfitter = outfitterOf(id, year);
  const r = (k: string) => rnd(`${id}|${Math.floor(year / 3)}|${which}|${k}`);
  const trim = outfitter.trim && era.trims.some(([t]) => t === outfitter.trim) ? outfitter.trim : pick(era.trims, r('trim'));
  // Hose: Zweit- oder Kragenfarbe (klassisch), sonst wie das Hemd; Torwart dunkel
  const trimColor = dist(kit.collar, kit.primary) > 0.15 ? kit.collar : kit.secondary;
  let shorts = which === 'keeper' ? (luma(kit.primary) > 0.5 ? DARK : kit.primary)
    : r('shorts') < (era.from < 1990 ? 0.65 : 0.45) ? trimColor : kit.primary;
  if (dist(shorts, kit.primary) < 0.08 && r('mono') < 0.4) shorts = kit.primary;
  const socks = r('socks') < 0.6 ? kit.primary : shorts;
  const ink = inkFor(kit);
  return {
    which, year, kit, era, outfitter, trim, shorts, socks, ink,
    inkEdge: luma(ink) > 0.5 ? DARK : LIGHT,
    longSleeves: which === 'keeper',
  };
}

/** Name auf dem Rücken in diesem Jahr? */
export function nameOnBack(b: KitBuild): boolean { return b.year >= b.era.nameFrom; }

/** Beschriftungen für die Anzeige (Seite Verein › Trikots). */
export const FIT_LABEL: Record<KitFit, string> = { eng: 'Eng', normal: 'Normal', weit: 'Weit', schmal: 'Schmal geschnitten' };
export const FABRIC_LABEL: Record<KitFabric, string> = { baumwolle: 'Baumwolle', polyester: 'Polyester', glanz: 'Glänzender Kunststoff', mesh: 'Netzstoff', strick: 'Gestrickter Kunststoff' };
export const TRIM_LABEL: Record<KitTrim, string> = { keine: 'Ohne Zierde', paspel: 'Paspeln an Kragen und Ärmeln', schulterband: 'Band über den Schultern', seitenteil: 'Einsätze an den Seiten' };
export const NUMBER_LABEL: Record<NumberStyle, string> = { block: 'Schlichte Blockziffern', kontur: 'Ziffern mit Kontur', breit: 'Breite Ziffern mit Schatten', schmal: 'Schmale Ziffern mit Kontur', modern: 'Schmale Ligaschrift' };
