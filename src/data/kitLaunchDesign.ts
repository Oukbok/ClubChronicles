// =============================================================================
// Trikot-Entwurf des Ausrüsters (Wunsch Pascal 14.12.2026): jedes Jahr ein neuer Satz
// Heim / Auswärts / Ausweich für den eigenen Verein, die Vereinsfarben gewinnen.
// Ausweichtrikot: auch Sonderfarben (Gold, Silber, Schwarz …), je Epoche freigeschaltet.
// Bewertung der Fans: game/kitLaunch.ts. Rein kosmetisch.
// =============================================================================
import type { Club, Kit, KitStyle } from '../types';
import {
  CLASSIC, FALLBACK_DARK, FALLBACK_LIGHT, TONAL, buildKit, colorDist, contrastOf, cutsFor, differ, eraStylesFor,
  luma, normHex, pick, rnd,
} from './kits';

export type KitSlot = 'home' | 'away' | 'third';

/** Sonderfarben für Ausweichtrikots (Name für die Fan-Meinung, ab Jahr, Gewicht). */
export const SPECIAL_COLORS: { key: string; name: string; hex: string; from: number; w: number; noble?: boolean }[] = [
  { key: 'gold', name: 'Gold', hex: '#c9a227', from: 1990, w: 3, noble: true },
  { key: 'silber', name: 'Silber', hex: '#b9bec5', from: 1993, w: 2, noble: true },
  { key: 'schwarz', name: 'Schwarz', hex: '#16181d', from: 1988, w: 4 },
  { key: 'anthrazit', name: 'Anthrazit', hex: '#3a3f47', from: 2000, w: 3 },
  { key: 'mint', name: 'Mint', hex: '#9fd8c4', from: 2005, w: 2 },
  { key: 'lila', name: 'Lila', hex: '#5b2a86', from: 1990, w: 2 },
  { key: 'bordeaux', name: 'Bordeaux', hex: '#6d1a2b', from: 1985, w: 2 },
  { key: 'petrol', name: 'Petrol', hex: '#0f5560', from: 1995, w: 2 },
  { key: 'sand', name: 'Sand', hex: '#d8c9a3', from: 1990, w: 1 },
  { key: 'neongelb', name: 'Neongelb', hex: '#d8f03c', from: 2010, w: 2 },
  { key: 'rosa', name: 'Rosa', hex: '#e8a5c0', from: 2015, w: 1 },
  { key: 'orange', name: 'Orange', hex: '#f07f1e', from: 1994, w: 1 },
  { key: 'himmelblau', name: 'Himmelblau', hex: '#8ec5ea', from: 1980, w: 2 },
];

/** Ab wann Vereine ein drittes Trikot haben (vorher nur Heim/Auswärts). */
export const THIRD_FROM = 1993;

/** Muster, die Traditionsfans eher abschrecken (laute Zeitgeist-Grafiken). */
export const LOUD: KitStyle[] = ['abstrakt', 'splitter', 'tarnung', 'pixel', 'kreise', 'strahlen', 'zickzack', 'marmor', 'kanten', 'wellen'];

function clubColors(club: Club): [string, string] {
  const p = normHex(club.colors?.primary, '#c8102e');
  let s = normHex(club.colors?.secondary, FALLBACK_LIGHT);
  if (!differ(p, s)) s = contrastOf(p);
  return [p, s];
}

/** Klassisches Muster des Vereins (gleich wie bei den erzeugten Trikots, data/kits.ts). */
export function identityStyle(club: Club): KitStyle {
  return pick(CLASSIC, rnd((club.id || club.name || 'x') + '|style'));
}

export interface KitDesign { kit: Kit; style: KitStyle; special?: string }

/**
 * Entwurf eines Trikots für ein Jahr. `seed` unterscheidet Jahre und Neuentwürfe.
 * Heim: immer Vereinsgrundfarbe + Zweitfarbe; meist das klassische Muster, manchmal eines der Zeit.
 */
export function designKit(club: Club, slot: KitSlot, year: number, seed = ''): KitDesign {
  const id = club.id || club.name || 'x';
  const r = (k: string) => rnd(`${id}|launch|${year}|${slot}|${seed}|${k}`);
  const [p, s] = clubColors(club);
  const cut = pick(cutsFor(year), r('cut'));
  const era = eraStylesFor(year);
  if (slot === 'home') {
    const x = r('mode');
    const style = x < 0.55 || !era.length ? identityStyle(club) : pick(era, r('es'));
    return { kit: buildKit(p, s, style, cut, r, year), style };
  }
  if (slot === 'away') {
    const homeDark = luma(p) < 0.55;
    let base = homeDark ? (luma(s) > 0.6 ? s : FALLBACK_LIGHT) : (luma(s) < 0.45 ? s : FALLBACK_DARK);
    if (r('inv') < 0.3 && Math.abs(luma(s) - luma(p)) > 0.3) base = s;
    if (Math.abs(luma(base) - luma(p)) < 0.3) base = homeDark ? FALLBACK_LIGHT : FALLBACK_DARK;
    const accent = differ(base, p) ? p : s;
    const pool: [KitStyle, number][] = [['einfarbig', 5], ['brustring', 1], ['schaerpe', 1], ['mittelstreifen', 1], ['brustband', 1],
      ...era.filter(([k]) => !TONAL.includes(k)).map(([k, w]) => [k, w * 0.5] as [KitStyle, number])];
    const style = pick(pool, r('style'));
    return { kit: buildKit(base, accent, style, cut, r, year), style };
  }
  // Ausweich: Sonderfarbe mit Abstand zu Heim und Auswärts, Vereinsfarbe als Akzent
  const away = designKit(club, 'away', year, seed).kit;
  const cands = SPECIAL_COLORS.filter((c) => c.from <= year && colorDist(c.hex, p) > 0.22 && colorDist(c.hex, away.primary) > 0.22);
  const sc = cands.length ? pick(cands.map((c) => [c, c.w] as [typeof c, number]), r('sp')) : SPECIAL_COLORS[2];
  const accent = colorDist(p, sc.hex) > 0.3 ? p : colorDist(s, sc.hex) > 0.3 ? s : contrastOf(sc.hex);
  const pool: [KitStyle, number][] = [['einfarbig', 4], ...era.map(([k, w]) => [k, w] as [KitStyle, number])];
  const style = pick(pool, r('style'));
  return { kit: buildKit(sc.hex, accent, style, cut, r, year), style, special: sc.key };
}

/** Erzeugtes Ausweichtrikot (ohne Vorstellung, z. B. frühere Jahre auf der Trikotseite). */
export function thirdKit(club: Club, year: number): Kit {
  return designKit(club, 'third', year).kit;
}
