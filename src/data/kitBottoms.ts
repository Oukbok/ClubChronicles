// =============================================================================
// Hose und Stutzen als Studio-Vorlagen (Wunsch Pascal 14.12.2026)
// =============================================================================
// Saubere, freigestellte Vorlagen wie bei den Trikots (images/kits/<schnitt>_{shade,mask,mask2}.webp,
// erzeugt mit scripts/kits-bottoms-templates.py aus Gemini-Bildern): fünf Hosenschnitte je Epoche,
// zwei Stutzen (klassisch mit Umschlag, modern). Gezeichnet vom Trikot-Renderer (gleicher Shader,
// gleiche 50 Muster). Maskenkanäle: Hose r Bund, g Saum, b Seitenbahnen; Stutzen r Umschlag,
// g Ringel, b Fuß; mask2 = sichtbare Innenseite (einfarbig).
// `bottomSpecs` leitet aus dem Trikot passende Hose und Stutzen ab.
// =============================================================================
import type { KitSpec } from './kits';
import type { KitStyle } from '../types';
import type { KitBuild } from './kitEra';
import { luma, resolveKit } from './kits';

export type BottomCut = 'shorts1975' | 'shorts1980' | 'shorts1990' | 'shorts2000' | 'shorts2010' | 'socksclassic' | 'socksmodern';

/** Lage des Teils im Vorlagenbild (Anteile der Bildgröße); band = Unterkante von Bund/Umschlag. */
export interface BottomGeometry { top: number; bottom: number; left: number; right: number; band: number }

/** Aus scripts/kits-bottoms-templates.py (Ausgabe am Ende). */
export const BOTTOM_GEOMETRY: Record<BottomCut, BottomGeometry> = {
  shorts1975: { top: 0.1387, bottom: 0.7373, left: 0.1592, right: 0.8403, band: 0.2158 },
  shorts1980: { top: 0.1387, bottom: 0.7461, left: 0.1597, right: 0.8398, band: 0.2158 },
  shorts1990: { top: 0.1387, bottom: 0.8657, left: 0.145, right: 0.8545, band: 0.2144 },
  shorts2000: { top: 0.1387, bottom: 0.8647, left: 0.1479, right: 0.8516, band: 0.2148 },
  shorts2010: { top: 0.1387, bottom: 0.8613, left: 0.1621, right: 0.8374, band: 0.2158 },
  socksclassic: { top: 0.0986, bottom: 0.8999, left: 0.2603, right: 0.7393, band: 0.2607 },
  socksmodern: { top: 0.1011, bottom: 0.8994, left: 0.2622, right: 0.7373, band: 0.251 },
};

/** Alle Vorlagen (Vorladen, Tests). */
export const BOTTOM_CUTS = Object.keys(BOTTOM_GEOMETRY) as BottomCut[];

/** Schnitt-Geometrie für den Shader (Musterraum = Umriss des Teils). */
export function bottomShaderGeometry(cut: BottomCut): { center: number; bodyHalf: number; top: number; hem: number } {
  const g = BOTTOM_GEOMETRY[cut];
  return { center: 0.5, bodyHalf: (g.right - g.left) / 2, top: g.top, hem: g.bottom };
}

/** Hosenschnitt je Epoche (KitEra.shorts). */
export function shortsCut(b: KitBuild): BottomCut {
  switch (b.era.shorts) {
    case 'sehr kurz': return 'shorts1975';
    case 'kurz': return 'shorts1980';
    case 'lang und weit': return 'shorts1990';
    case 'knielang': return 'shorts2000';
    default: return 'shorts2010';
  }
}

export function socksCut(b: KitBuild): BottomCut {
  return b.era.from < 1990 ? 'socksclassic' : 'socksmodern';
}

/** Hose/Stutzen im Format des Renderers (KitSpec mit anderem Schnitt). */
export type BottomSpec = Omit<KitSpec, 'cut'> & { cut: BottomCut };

/** Muster, die moderne Sets auf Hose und Stutzen fortsetzen (Vollflächendruck). */
const ALLOVER: KitStyle[] = ['tarnung', 'splitter', 'pixel', 'punkte', 'waben', 'marmor', 'zickzack', 'kanten', 'abstrakt',
  'fischgrat', 'linienraster', 'gitter', 'kreise', 'strahlen', 'tannen', 'rauten', 'karo', 'vichy', 'wellen'];
/** Senkrechte Muster: auf der Hose als Seitenbahn. */
const VERTICAL: KitStyle[] = ['streifen', 'nadelstreifen', 'mittelstreifen', 'doppelstreifen', 'seitenbahnen', 'seitenstreifen',
  'verlaufsstreifen', 'auslaufstreifen', 'zweigeteilt', 'trikolore'];

function far(a: string, b: string): boolean { return Math.abs(luma(a) - luma(b)) > 0.18 || a.toLowerCase() !== b.toLowerCase() && Math.abs(luma(a) - luma(b)) > 0.08; }

/** Absetzfarbe zur Grundfarbe eines Teils: Zweitfarbe, Kragen, Akzent oder Schriftfarbe. */
function trimFor(base: string, b: KitBuild): string {
  for (const c of [b.kit.secondary, b.kit.primary, b.kit.collar, b.kit.accent, b.ink]) if (c && far(c, base)) return c;
  return b.ink;
}

function plain(cut: BottomCut, base: string, b: KitBuild): BottomSpec {
  return {
    ...b.kit, cut, style: 'einfarbig', primary: base, secondary: trimFor(base, b), accent: b.kit.accent,
    collar: base, cuff: base, sleeve: base, sleeveOwn: false, sleevePlain: false, sleeveSwap: false, flip: false,
  } as BottomSpec;
}

/** Passende Hose und Stutzen zum Trikot. */
export function bottomSpecs(build: KitBuild): { shorts: BottomSpec; socks: BottomSpec } {
  const b = { ...build, kit: resolveKit(build.kit) };
  const k = b.kit;
  const modern = b.year >= 1990;
  // ---- Hose
  const sc = shortsCut(b);
  const shorts = plain(sc, b.shorts, b);
  const sTrim = trimFor(b.shorts, b);
  const sameAsShirt = b.shorts.toLowerCase() === k.primary.toLowerCase();
  if (sameAsShirt && modern && ALLOVER.includes(k.style)) {
    Object.assign(shorts, { style: k.style, secondary: k.secondary, accent: k.accent, count: k.count, width: k.width, angle: k.angle, offset: k.offset, wave: k.wave, flip: k.flip });
    shorts.sleeveOwn = true; shorts.sleeve = b.shorts; // Seitenbahn ruhig
  } else if (b.trim === 'seitenteil' || b.era.from === 1980 || VERTICAL.includes(k.style) || b.trim === 'schulterband') {
    shorts.sleeveOwn = true; shorts.sleeve = sTrim;
  }
  if (b.trim === 'paspel' || b.year < 1980) shorts.cuff = sTrim;
  if (b.year >= 2000) shorts.collar = far(k.collar, b.shorts) ? k.collar : b.shorts;
  // ---- Stutzen
  const kc = socksCut(b);
  const socks = plain(kc, b.socks, b);
  const kTrim = trimFor(b.socks, b);
  const hooped = k.style === 'ringel' && b.socks.toLowerCase() === k.primary.toLowerCase();
  if (hooped) {
    Object.assign(socks, { style: 'ringel', secondary: k.secondary, count: Math.max(3, Math.round(k.count * 0.8)), width: k.width, offset: k.offset });
    socks.sleeveOwn = true; socks.sleeve = b.socks; // Fuß einfarbig
    socks.collar = k.secondary;
  } else {
    // Ringel unter dem Umschlag: 70er bis 90er, danach Umschlag in Absetzfarbe
    if (b.year < 2000) socks.cuff = kTrim;
    else socks.collar = kTrim;
  }
  return { shorts, socks };
}
