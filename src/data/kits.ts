// =============================================================================
// Kit-Helfer — Heim-/Auswärtstrikot eines Vereins
// =============================================================================
// Rein kosmetisch, ohne Einfluss auf die Simulation. Reihenfolge der Quellen:
//   1) spielweiter Override (Vereins-Editor, data/clubOverrides.ts): Bild oder Design
//   2) save-gebundenes Club.kits (bzw. Datensatz-Trikots beim Anlegen), sonst Datensatz-Trikot des aktiven Datensatzes
//   3) automatisch erzeugtes Trikot aus Vereinsfarben + ID + Epoche (`defaultKit`)
// Alte Trikots (nur primary/secondary/pattern) bleiben gültig: `resolveKit` ergänzt
// alle Studio-Felder (Schnitt, Muster, Farben, Regler) aus dem einfachen Muster.
// =============================================================================
import { Club, Kit, KitCut, KitPattern, KitStyle } from '../types';
import { getClubOverrideForClub } from './clubOverrides';
import { KIT_DEFAULTS, KIT_STYLES, isKitCut, isKitStyle } from './kitStudio';
import { datasetKits, kitYear } from './dataset/apply';

/** Vollständig aufgelöstes Trikot (alle Felder gesetzt) – Eingabe des Renderers. */
export type KitSpec = Required<Kit>;

export const FALLBACK_LIGHT = '#f4f4f2';
export const FALLBACK_DARK = '#1b1e24';

// ---------------------------------------------------------------------------
// Farben
// ---------------------------------------------------------------------------
export function hexRgb(hex: string): [number, number, number] {
  let c = (hex || '').trim().replace('#', '');
  if (c.length === 3) c = c.split('').map((x) => x + x).join('');
  if (!/^[0-9a-f]{6}$/i.test(c)) return [128, 128, 128];
  const n = parseInt(c, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function rgbHex(r: number, g: number, b: number): string {
  const h = (v: number) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
  return `#${h(r)}${h(g)}${h(b)}`;
}
/** Helligkeit 0–1. */
export function luma(hex: string): number {
  const [r, g, b] = hexRgb(hex);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}
/** Mischt zwei Farben (t = 0 → a, 1 → b). */
export function mixHex(a: string, b: string, t: number): string {
  const x = hexRgb(a), y = hexRgb(b);
  return rgbHex(x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t);
}
/** Normalform #rrggbb in Kleinbuchstaben (ungültig → grau). */
export function normHex(hex: string | undefined, fb = '#808080'): string {
  if (!hex) return fb;
  const [r, g, b] = hexRgb(hex);
  const c = (hex || '').trim().replace('#', '');
  return /^([0-9a-f]{3}|[0-9a-f]{6})$/i.test(c) ? rgbHex(r, g, b) : fb;
}
/** Abstand zweier Farben 0–1 (grob, für „sieht gleich aus“). */
export function colorDist(a: string, b: string): number {
  const x = hexRgb(a), y = hexRgb(b);
  return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]) / 441.7;
}
/** Ob sich zwei Farben sichtbar unterscheiden. */
export function differ(a: string, b: string): boolean { return colorDist(a, b) > 0.08; }
/** Kontrastfarbe (hell auf dunkel, dunkel auf hell). */
export function contrastOf(hex: string): string { return luma(hex) > 0.58 ? FALLBACK_DARK : FALLBACK_LIGHT; }

// ---------------------------------------------------------------------------
// Alte Trikots ↔ Studio
// ---------------------------------------------------------------------------
/** Einfaches Muster → Studio-Muster. */
const LEGACY_STYLE: Record<KitPattern, KitStyle> = {
  solid: 'einfarbig', stripes: 'streifen', hoops: 'ringel', sash: 'schaerpe', mittelstreifen: 'mittelstreifen', halves: 'zweigeteilt',
};
/** Studio-Muster → nächstliegendes einfaches Muster (Rückfall JerseySVG, alte Programmstände). */
export function legacyPatternOf(style: KitStyle): KitPattern {
  switch (style) {
    case 'streifen': case 'nadelstreifen': case 'verlaufsstreifen': return 'stripes';
    case 'ringel': case 'wellen': case 'brustring': return 'hoops';
    case 'schaerpe': case 'diagonalstreifen': return 'sash';
    case 'mittelstreifen': case 'kreuz': return 'mittelstreifen';
    case 'zweigeteilt': case 'geviertelt': return 'halves';
    default: return 'solid';
  }
}
/** Regler-Werte, mit denen ein altes einfaches Muster dem früheren Vektor-Trikot ähnelt. */
const LEGACY_PARAMS: Partial<Record<KitPattern, Partial<Kit>>> = {
  stripes: { count: 5, width: 0.5 },
  hoops: { count: 6, width: 0.5 },
  sash: { width: 0.7, angle: 35 },
  mittelstreifen: { width: 0.34 },
};

const clamp = (v: unknown, lo: number, hi: number, fb: number): number => {
  const n = typeof v === 'number' && Number.isFinite(v) ? v : fb;
  return Math.max(lo, Math.min(hi, n));
};

/**
 * Ergänzt ein (altes oder unvollständiges) Trikot zu einem vollständigen KitSpec.
 * Alte Trikots ohne `style`: Muster aus `pattern`, Kragen/Bündchen in der Zweitfarbe.
 */
export function resolveKit(kit: Kit): KitSpec {
  const primary = normHex(kit.primary, '#c8102e');
  const secondary = normHex(kit.secondary, FALLBACK_LIGHT);
  const legacy = !isKitStyle(kit.style);
  const style: KitStyle = legacy ? (LEGACY_STYLE[kit.pattern] ?? 'einfarbig') : kit.style as KitStyle;
  const lp = legacy ? LEGACY_PARAMS[kit.pattern] ?? {} : {};
  const trim = differ(primary, secondary) ? secondary : contrastOf(primary);
  return {
    primary,
    secondary,
    pattern: legacyPatternOf(style),
    cut: isKitCut(kit.cut) ? kit.cut : 'crew',
    style,
    accent: normHex(kit.accent, legacy ? mixHex(secondary, primary, 0.35) : KIT_DEFAULTS.accent),
    collar: normHex(kit.collar, legacy ? trim : KIT_DEFAULTS.collar),
    cuff: normHex(kit.cuff, legacy ? trim : KIT_DEFAULTS.cuff),
    sleeve: normHex(kit.sleeve, primary),
    sleeveOwn: !!kit.sleeveOwn,
    sleevePlain: !!kit.sleevePlain,
    sleeveSwap: !!kit.sleeveSwap,
    flip: !!kit.flip,
    count: Math.round(clamp(kit.count ?? lp.count, 1, 24, KIT_DEFAULTS.count)),
    width: clamp(kit.width ?? lp.width, 0, 1, KIT_DEFAULTS.width),
    angle: clamp(kit.angle ?? lp.angle, -80, 80, KIT_DEFAULTS.angle),
    offset: clamp(kit.offset, 0, 1, KIT_DEFAULTS.offset),
    wave: clamp(kit.wave, 0, 2, KIT_DEFAULTS.wave),
  };
}

/** Schlüssel eines Trikots für Zwischenspeicher (gleiches Aussehen = gleicher Schlüssel). */
export function kitKey(k: KitSpec): string {
  return [k.cut, k.style, k.primary, k.secondary, k.accent, k.collar, k.cuff, k.sleeve,
    +k.sleeveOwn, +k.sleevePlain, +k.sleeveSwap, +k.flip, k.count, k.width.toFixed(3), k.angle.toFixed(1), k.offset.toFixed(3), k.wave.toFixed(3)].join('|');
}

/** Gleiches Aussehen? (alte und neue Form vergleichbar) */
export function kitEquals(a: Kit, b: Kit): boolean {
  return kitKey(resolveKit(a)) === kitKey(resolveKit(b));
}

// ---------------------------------------------------------------------------
// Automatisch erzeugte Trikots (deterministisch aus ID + Farben + Epoche)
// ---------------------------------------------------------------------------
/** Einfacher, stabiler Hash (FNV-1a) → 0…1. */
export function rnd(seed: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < seed.length; i++) { h ^= seed.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
}
export function pick<T>(list: [T, number][], r: number): T {
  const sum = list.reduce((s, [, w]) => s + w, 0);
  let x = r * sum;
  for (const [v, w] of list) { if ((x -= w) < 0) return v; }
  return list[list.length - 1][0];
}

/** Schnitte je Epoche (Gewichte): Polo/Rundhals in den 70ern, V-Ausschnitt ab den 80ern. */
export function cutsFor(year: number): [KitCut, number][] {
  if (year < 1980) return [['polo', 5], ['crew', 5]];
  if (year < 1990) return [['vneck', 4], ['polo', 3], ['crew', 3]];
  if (year < 2000) return [['polo', 4], ['vneck', 3], ['crew', 3]];
  if (year < 2010) return [['crew', 4], ['vneck', 4], ['polo', 2]];
  return [['crew', 5], ['vneck', 4], ['polo', 1]];
}

/** Klassische Muster, die ein Verein über Jahrzehnte trägt (Identität). */
export const CLASSIC: [KitStyle, number][] = [
  ['einfarbig', 46], ['streifen', 16], ['ringel', 8], ['mittelstreifen', 6], ['brustring', 6], ['schaerpe', 5], ['zweigeteilt', 4],
];
/** Zeitgeist-Muster je Epoche (nur Muster, deren `from` erreicht ist). */
export function eraStylesFor(year: number): [KitStyle, number][] {
  const w: Partial<Record<KitStyle, number>> = year < 1980
    ? { einfarbig: 4, brustring: 2, mittelstreifen: 1, ringel: 1, brustband: 2, doppelstreifen: 1, schulterjoch: 1, quergeteilt: 1 }
    : year < 1990
      ? { nadelstreifen: 3, schulterkeile: 3, diagonalstreifen: 2, chevron: 2, karo: 1, geviertelt: 1, brustring: 1,
        seitenbahnen: 2, feinringel: 2, schulterbahn: 2, seitenstreifen: 1, gitter: 1, vichy: 1, fischgrat: 1, diagonalgeteilt: 1 }
      : year < 2000
        ? { abstrakt: 3, kanten: 2, wellen: 2, schulterkeile: 2, rauten: 1, verlaufsstreifen: 1, tannen: 1, geviertelt: 1, chevron: 1,
          zickzack: 2, splitter: 2, pfeil: 1, strahlen: 1, grossewelle: 2, punkte: 1, bogen: 1, querbahnen: 1, linienraster: 1 }
        : year < 2010
          ? { einfarbig: 3, farbverlauf: 2, verlaufsstreifen: 2, kanten: 1, chevron: 1, nadelstreifen: 2, tannen: 1,
            seitenbahnen: 2, saum: 1, auslaufstreifen: 1, doppelstreifen: 1, bogen: 1, brustband: 1, waben: 1 }
          : { einfarbig: 3, farbverlauf: 2, wellen: 1, tannen: 2, nadelstreifen: 2, verlaufsstreifen: 1, kanten: 1, rauten: 1,
            waben: 2, pixel: 1, punkte: 2, marmor: 1, kreise: 1, linienraster: 1, fischgrat: 1, schulterjoch: 1, auslaufstreifen: 1, tarnung: 0.5 };
  return KIT_STYLES.filter((s) => (w[s.key] ?? 0) > 0 && s.from <= year).map((s) => [s.key, w[s.key]!] as [KitStyle, number]);
}

/** Regler je Muster für erzeugte Trikots (ruhige, gut lesbare Werte). */
function paramsFor(style: KitStyle, r: (s: string) => number): Partial<Kit> {
  const j = (s: string, lo: number, hi: number) => lo + (hi - lo) * r(s);
  switch (style) {
    case 'streifen': return { count: Math.round(j('n', 3, 6)), width: j('w', 0.42, 0.55) };
    case 'ringel': return { count: Math.round(j('n', 4, 6)), width: j('w', 0.42, 0.52), offset: 0.08 };
    case 'mittelstreifen': return { width: j('w', 0.26, 0.4) };
    case 'brustring': return { width: j('w', 0.3, 0.45), offset: j('o', 0.15, 0.28) };
    case 'schaerpe': return { width: j('w', 0.55, 0.85), angle: Math.round(j('a', 30, 40)) };
    case 'nadelstreifen': return { count: Math.round(j('n', 12, 18)), width: j('w', 0.15, 0.3) };
    case 'schulterkeile': return { width: 0.5, angle: Math.round(j('a', 34, 44)), offset: j('o', 0.6, 1) };
    case 'diagonalstreifen': return { count: Math.round(j('n', 4, 8)), width: j('w', 0.35, 0.5), angle: Math.round(j('a', 25, 45)) };
    case 'chevron': return { width: j('w', 0.35, 0.5), angle: Math.round(j('a', 30, 42)), offset: j('o', 0.2, 0.35), sleevePlain: true };
    case 'karo': return { count: Math.round(j('n', 4, 6)) };
    case 'wellen': return { count: Math.round(j('n', 3, 5)), width: j('w', 0.28, 0.4), offset: j('o', 0.3, 0.7), wave: j('v', 1, 1.6), sleevePlain: true };
    case 'abstrakt': return { count: Math.round(j('n', 4, 6)), width: j('w', 0.45, 0.75), angle: Math.round(j('a', -40, 40)), offset: r('o') };
    case 'kanten': return { width: 0.5 };
    case 'verlaufsstreifen': return { count: Math.round(j('n', 7, 10)), width: 0.45 };
    case 'tannen': return { count: 3 };
    case 'rauten': return { count: 4, width: 0.2 };
    case 'farbverlauf': return { width: j('w', 0.4, 0.7) };
    case 'kreuz': return { width: 0.45, sleevePlain: true };
    case 'doppelstreifen': return { width: j('w', 0.3, 0.5), offset: j('o', 0.2, 0.5) };
    case 'seitenbahnen': return { width: j('w', 0.4, 0.7) };
    case 'brustband': return { width: j('w', 0.3, 0.5), offset: j('o', 0.1, 0.25) };
    case 'schulterjoch': return { width: j('w', 0.35, 0.6) };
    case 'diagonalgeteilt': return { angle: Math.round(j('a', 25, 45)), offset: r('o') };
    case 'bogen': return { width: j('w', 0.3, 0.5), offset: j('o', 0.2, 0.5), sleevePlain: true };
    case 'punkte': return { count: Math.round(j('n', 14, 20)), width: j('w', 0.3, 0.6), offset: 0.2 };
    case 'pixel': return { count: Math.round(j('n', 14, 20)), width: j('w', 0.3, 0.6), offset: 0.3 };
    case 'zickzack': return { count: Math.round(j('n', 4, 6)), width: j('w', 0.3, 0.45) };
    case 'tarnung': return { count: Math.round(j('n', 2, 5)), offset: r('o') };
    case 'marmor': return { count: Math.round(j('n', 2, 4)), width: j('w', 0.2, 0.5), offset: r('o') };
    case 'splitter': return { count: Math.round(j('n', 4, 6)), width: j('w', 0.4, 0.7), offset: r('o') };
    case 'gitter': return { count: Math.round(j('n', 6, 10)), width: j('w', 0.2, 0.4) };
    case 'waben': return { count: Math.round(j('n', 8, 12)), width: j('w', 0.2, 0.4) };
    case 'querbahnen': return { offset: j('o', 0.2, 0.5), sleevePlain: true };
    case 'saum': return { width: j('w', 0.2, 0.5), offset: j('o', 0.3, 0.6) };
    case 'fischgrat': return { count: Math.round(j('n', 8, 12)), width: 0.5 };
    case 'feinringel': return { count: Math.round(j('n', 6, 10)), width: j('w', 0.2, 0.4) };
    case 'pfeil': return { width: j('w', 0.3, 0.5), angle: Math.round(j('a', 25, 40)), offset: j('o', 0.2, 0.4), sleevePlain: true };
    case 'strahlen': return { count: Math.round(j('n', 3, 5)), width: j('w', 0.35, 0.5) };
    case 'grossewelle': return { count: Math.round(j('n', 2, 5)), offset: j('o', 0.0, 0.4) };
    case 'auslaufstreifen': return { count: Math.round(j('n', 4, 7)), width: j('w', 0.4, 0.55) };
    case 'kreise': return { count: Math.round(j('n', 6, 10)), width: j('w', 0.3, 0.5), offset: r('o') };
    case 'quergeteilt': return { offset: j('o', 0.1, 0.4) };
    case 'schulterbahn': return { width: j('w', 0.3, 0.6) };
    case 'seitenstreifen': return { width: j('w', 0.3, 0.5), offset: j('o', 0.2, 0.6) };
    case 'vichy': return { count: Math.round(j('n', 6, 9)) };
    case 'linienraster': return { count: Math.round(j('n', 6, 10)), width: j('w', 0.2, 0.4) };
    default: return {};
  }
}

/** Ton-in-Ton-Muster brauchen eine nahe Zweitfarbe statt eines Kontrasts. */
export const TONAL: KitStyle[] = ['tannen', 'verlaufsstreifen', 'farbverlauf', 'waben', 'fischgrat', 'marmor'];

export function buildKit(base: string, second: string, style: KitStyle, cut: KitCut, r: (s: string) => number): Kit {
  let sec = second;
  if (style === 'tannen' || style === 'waben' || style === 'fischgrat' || style === 'marmor') sec = mixHex(base, luma(base) > 0.5 ? '#000000' : '#ffffff', 0.1);
  else if (style === 'verlaufsstreifen') sec = mixHex(base, '#000000', 0.12);
  const trim = differ(base, second) ? second : contrastOf(base);
  const accent = TONAL.includes(style) ? mixHex(base, '#000000', 0.35) : mixHex(second, base, 0.4);
  const collar = r('collar') < 0.8 ? trim : base;
  return {
    primary: base, secondary: sec, pattern: legacyPatternOf(style), cut, style,
    accent, collar, cuff: r('cuff') < 0.85 ? collar : trim,
    ...paramsFor(style, r),
  };
}

/**
 * Automatisch erzeugtes Trikot eines Vereins (Heim/Auswärts) für ein Jahr.
 * Deterministisch: gleiche ID, Farben und Epoche → gleiches Trikot. Ein Verein behält meist sein
 * klassisches Muster, wechselt aber alle paar Jahre Schnitt und gelegentlich zu einem Muster der Zeit.
 * Auswärts: helle bzw. dunkle Gegenfarbe, meist einfarbig, gleicher Schnitt.
 */
export function defaultKit(club: Club, which: 'home' | 'away', year = kitYear()): Kit {
  const id = club.id || club.name || 'x';
  const p = normHex(club.colors?.primary, '#c8102e');
  let s = normHex(club.colors?.secondary, FALLBACK_LIGHT);
  if (!differ(p, s)) s = contrastOf(p);
  // Ausstatter-Zyklus: alle 3–4 Jahre neue Trikots, je Verein versetzt
  const cycle = 3 + Math.floor(rnd(id + '|len') * 2);
  const phase = Math.floor(rnd(id + '|ph') * cycle);
  const bucket = Math.floor((year + phase) / cycle);
  const r = (k: string) => rnd(`${id}|${bucket}|${which}|${k}`);
  const cut = pick(cutsFor(year), rnd(`${id}|${bucket}|cut`));
  const identity = pick(CLASSIC, rnd(id + '|style'));
  const era = eraStylesFor(year);

  if (which === 'home') {
    const style = r('era') < 0.3 && era.length ? pick(era, r('es')) : identity;
    return buildKit(p, s, style, cut, r);
  }
  // Auswärts: Grundfarbe mit klarem Abstand zum Heimtrikot
  const homeDark = luma(p) < 0.55;
  let base = homeDark ? (luma(s) > 0.6 ? s : FALLBACK_LIGHT) : (luma(s) < 0.45 ? s : FALLBACK_DARK);
  if (r('inv') < 0.25 && Math.abs(luma(s) - luma(p)) > 0.3) base = s;
  if (Math.abs(luma(base) - luma(p)) < 0.3) base = homeDark ? FALLBACK_LIGHT : FALLBACK_DARK;
  const accentColor = differ(base, p) ? p : s;
  const awayStyles: [KitStyle, number][] = [['einfarbig', 6], ['brustring', 1], ['schaerpe', 1], ['mittelstreifen', 1],
    ...eraStylesFor(year).filter(([k]) => !TONAL.includes(k)).map(([k, w]) => [k, w * 0.4] as [KitStyle, number])];
  const style = pick(awayStyles, r('style'));
  return buildKit(base, accentColor, style, cut, r);
}

/** Liefert Heim- und Auswärtstrikot eines Vereins (Save-Trikots oder erzeugt). */
export function getClubKits(club: Club): { home: Kit; away: Kit } {
  const ds = datasetKits(club.id);
  return { home: club.kits?.home ?? ds?.home ?? defaultKit(club, 'home'), away: club.kits?.away ?? ds?.away ?? defaultKit(club, 'away') };
}

/** Wie ein Trikot gezeigt wird: hochgeladenes Bild (Vorrang) oder Design. */
export interface KitDisplay {
  image?: string;
  kit: KitSpec;
  /** Aus Vereinsfarben erzeugt (weder Editor noch Spielstand). */
  generated: boolean;
}

/**
 * Effektives Trikot eines Vereins (Heim/Auswärts).
 *   1) spielweites Override-Bild  2) spielweites Override-Design  3) Club.kits  4) Datensatz-Trikot
 *   (auch für Vereine ohne eigenes `kits`, z. B. Auslandsvereine `w_…`)  5) defaultKit
 */
export function getClubKitDisplay(club: Club, which: 'home' | 'away'): KitDisplay {
  const ov = getClubOverrideForClub(club)?.[which];
  const own = ov?.design ?? club.kits?.[which] ?? datasetKits(club.id)?.[which];
  const kit = resolveKit(own ?? defaultKit(club, which));
  return { image: ov?.image, kit, generated: !own && !ov?.image };
}
