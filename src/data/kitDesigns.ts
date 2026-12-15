// =============================================================================
// Trikot-Muster je Epoche (Wunsch Pascal 15.12.2026): 50 Feldspieler- und 10 Torwartmuster je Jahrzehnt
// =============================================================================
// Ein Design = Muster des Shaders (KIT_STYLES) + feste Regler. Die Farben kommen immer vom Verein
// (bzw. vom Editor), das Design legt nur Form und Aufteilung fest. Die Auswahl je Epoche folgt dem,
// was es damals gab: 1970er schlicht (Streifen, Ringel, Brustring, Schärpe), 1980er Nadelstreifen,
// Schulterkeile und Schattenmuster, 1990er laute Grafiken, 2000er Seitenbahnen und Netz-Einsätze,
// 2010er ruhige Klassiker und Ton-in-Ton, 2020er Verläufe und feine Grafiken, 2030er erwartete
// Weiterentwicklung (Raster, Verläufe, technische Strukturen).
// Genutzt von: automatisch erzeugten Trikots (data/kits.ts, data/kitLaunchDesign.ts), Torwarttrikots
// (data/kitEra.ts) und dem Trikot-Editor (components/kit/KitDesigner.tsx).
// =============================================================================
import type { Kit, KitStyle } from '../types';
import { KIT_DECADES, type KitDecade } from './kitTemplates';
import { KIT_STYLES } from './kitStudio';

export type DesignParams = Partial<Pick<Kit, 'count' | 'width' | 'angle' | 'offset' | 'wave' | 'flip' | 'sleevePlain'>>;

export interface KitDesign {
  /** Eindeutig, z. B. `1980-12` bzw. `1980-tw-3`. */
  id: string;
  decade: KitDecade;
  style: KitStyle;
  keeper: boolean;
  /** Laufende Nummer innerhalb des Musters dieser Epoche (Anzeige „Streifen 3“). */
  n: number;
  params: DesignParams;
}

/** Spielarten je Muster (werden der Reihe nach vergeben, danach leicht abgewandelt). */
const VARIANTS: Partial<Record<KitStyle, DesignParams[]>> = {
  einfarbig: [{}],
  streifen: [{ count: 5, width: 0.5 }, { count: 7, width: 0.5 }, { count: 4, width: 0.42 }, { count: 9, width: 0.45 }, { count: 6, width: 0.3 }, { count: 3, width: 0.55 }, { count: 11, width: 0.4 }, { count: 5, width: 0.5, sleevePlain: true }],
  ringel: [{ count: 5, width: 0.5, offset: 0.08 }, { count: 4, width: 0.45, offset: 0.08 }, { count: 7, width: 0.42, offset: 0.05 }, { count: 3, width: 0.5, offset: 0.12 }, { count: 6, width: 0.3, offset: 0.06 }],
  mittelstreifen: [{ width: 0.3 }, { width: 0.4 }, { width: 0.22 }, { width: 0.5 }],
  brustring: [{ width: 0.38, offset: 0.22 }, { width: 0.3, offset: 0.16 }, { width: 0.45, offset: 0.28 }, { width: 0.25, offset: 0.2 }],
  schaerpe: [{ width: 0.7, angle: 36 }, { width: 0.55, angle: 34 }, { width: 0.85, angle: 40 }, { width: 0.7, angle: 36, flip: true }],
  zweigeteilt: [{}, { flip: true }, { sleevePlain: true }],
  doppelstreifen: [{ width: 0.4, offset: 0.35 }, { width: 0.3, offset: 0.25 }, { width: 0.5, offset: 0.45 }],
  brustband: [{ width: 0.4, offset: 0.18 }, { width: 0.3, offset: 0.12 }, { width: 0.5, offset: 0.22 }, { width: 0.22, offset: 0.15 }],
  schulterjoch: [{ width: 0.45 }, { width: 0.35 }, { width: 0.6 }],
  quergeteilt: [{ offset: 0.25 }, { offset: 0.35 }, { offset: 0.15 }],
  trikolore: [{}, { flip: true }, { sleevePlain: true }],
  nadelstreifen: [{ count: 14, width: 0.2 }, { count: 18, width: 0.15 }, { count: 12, width: 0.28 }, { count: 22, width: 0.12 }],
  schulterkeile: [{ width: 0.5, angle: 38, offset: 0.8 }, { width: 0.5, angle: 44, offset: 1 }, { width: 0.4, angle: 34, offset: 0.65 }, { width: 0.6, angle: 40, offset: 0.9 }],
  diagonalstreifen: [{ count: 6, width: 0.45, angle: 35 }, { count: 8, width: 0.35, angle: 30 }, { count: 4, width: 0.5, angle: 42 }, { count: 6, width: 0.45, angle: -35 }],
  chevron: [{ width: 0.42, angle: 36, offset: 0.28, sleevePlain: true }, { width: 0.35, angle: 30, offset: 0.22, sleevePlain: true }, { width: 0.5, angle: 42, offset: 0.34, sleevePlain: true }],
  karo: [{ count: 5 }, { count: 4 }, { count: 6 }],
  geviertelt: [{}, { flip: true }, { sleevePlain: true }],
  kreuz: [{ width: 0.45, sleevePlain: true }, { width: 0.35, sleevePlain: true }],
  seitenbahnen: [{ width: 0.55 }, { width: 0.4 }, { width: 0.7 }],
  diagonalgeteilt: [{ angle: 35, offset: 0.5 }, { angle: 28, offset: 0.4 }, { angle: 42, offset: 0.6 }, { angle: 35, offset: 0.5, flip: true }],
  gitter: [{ count: 8, width: 0.3 }, { count: 6, width: 0.22 }, { count: 10, width: 0.35 }],
  fischgrat: [{ count: 10, width: 0.5 }, { count: 8, width: 0.5 }, { count: 12, width: 0.45 }],
  feinringel: [{ count: 8, width: 0.3 }, { count: 6, width: 0.25 }, { count: 10, width: 0.35 }, { count: 14, width: 0.2 }],
  schulterbahn: [{ width: 0.45 }, { width: 0.32 }, { width: 0.6 }],
  seitenstreifen: [{ width: 0.4, offset: 0.4 }, { width: 0.3, offset: 0.3 }, { width: 0.5, offset: 0.55 }],
  vichy: [{ count: 7 }, { count: 9 }, { count: 6 }],
  wellen: [{ count: 4, width: 0.34, offset: 0.5, wave: 1.3, sleevePlain: true }, { count: 3, width: 0.4, offset: 0.4, wave: 1.6, sleevePlain: true }, { count: 5, width: 0.28, offset: 0.6, wave: 1 }],
  tannen: [{ count: 3 }, { count: 4 }, { count: 2 }],
  verlaufsstreifen: [{ count: 8, width: 0.45 }, { count: 10, width: 0.45 }, { count: 7, width: 0.5 }],
  kanten: [{ width: 0.5 }, { width: 0.4 }, { width: 0.6 }],
  farbverlauf: [{ width: 0.55 }, { width: 0.4 }, { width: 0.7 }, { width: 0.55, offset: 0.3 }],
  rauten: [{ count: 4, width: 0.2 }, { count: 5, width: 0.25 }, { count: 3, width: 0.18 }, { count: 6, width: 0.3 }],
  abstrakt: [{ count: 5, width: 0.6, angle: 20, offset: 0.3 }, { count: 4, width: 0.7, angle: -30, offset: 0.6 }, { count: 6, width: 0.5, angle: 35, offset: 0.1 }, { count: 5, width: 0.75, angle: -10, offset: 0.85 }],
  bogen: [{ width: 0.4, offset: 0.35, sleevePlain: true }, { width: 0.3, offset: 0.25, sleevePlain: true }, { width: 0.5, offset: 0.45, sleevePlain: true }],
  punkte: [{ count: 16, width: 0.45, offset: 0.2 }, { count: 20, width: 0.35, offset: 0.25 }, { count: 14, width: 0.55, offset: 0.15 }],
  pixel: [{ count: 16, width: 0.45, offset: 0.3 }, { count: 20, width: 0.35, offset: 0.25 }, { count: 14, width: 0.55, offset: 0.4 }],
  zickzack: [{ count: 5, width: 0.38 }, { count: 4, width: 0.42 }, { count: 6, width: 0.32 }],
  tarnung: [{ count: 3, offset: 0.4 }, { count: 4, offset: 0.7 }, { count: 2, offset: 0.2 }],
  marmor: [{ count: 3, width: 0.35, offset: 0.4 }, { count: 2, width: 0.25, offset: 0.7 }, { count: 4, width: 0.45, offset: 0.15 }],
  splitter: [{ count: 5, width: 0.55, offset: 0.4 }, { count: 4, width: 0.65, offset: 0.8 }, { count: 6, width: 0.45, offset: 0.2 }],
  waben: [{ count: 10, width: 0.3 }, { count: 8, width: 0.25 }, { count: 12, width: 0.35 }],
  querbahnen: [{ offset: 0.35, sleevePlain: true }, { offset: 0.25, sleevePlain: true }, { offset: 0.45, sleevePlain: true }],
  saum: [{ width: 0.35, offset: 0.45 }, { width: 0.25, offset: 0.35 }, { width: 0.45, offset: 0.55 }],
  pfeil: [{ width: 0.4, angle: 32, offset: 0.3, sleevePlain: true }, { width: 0.32, angle: 26, offset: 0.24, sleevePlain: true }, { width: 0.48, angle: 38, offset: 0.36, sleevePlain: true }],
  strahlen: [{ count: 4, width: 0.42 }, { count: 3, width: 0.5 }, { count: 5, width: 0.36 }],
  grossewelle: [{ count: 3, offset: 0.2 }, { count: 2, offset: 0.1 }, { count: 4, offset: 0.35 }],
  auslaufstreifen: [{ count: 5, width: 0.48 }, { count: 7, width: 0.42 }, { count: 4, width: 0.55 }],
  kreise: [{ count: 8, width: 0.4, offset: 0.4 }, { count: 6, width: 0.45, offset: 0.7 }, { count: 10, width: 0.3, offset: 0.2 }],
  linienraster: [{ count: 8, width: 0.3 }, { count: 6, width: 0.22 }, { count: 10, width: 0.35 }],
};

/** Anzahl Designs je Muster und Epoche (Summe 50) – was damals getragen wurde. */
const FIELD: Record<KitDecade, [KitStyle, number][]> = {
  1970: [['einfarbig', 1], ['streifen', 9], ['ringel', 7], ['mittelstreifen', 5], ['brustring', 4], ['schaerpe', 4], ['zweigeteilt', 3],
    ['doppelstreifen', 4], ['brustband', 5], ['schulterjoch', 3], ['quergeteilt', 3], ['trikolore', 2]],
  1980: [['einfarbig', 1], ['streifen', 5], ['nadelstreifen', 4], ['schulterkeile', 4], ['diagonalstreifen', 4], ['chevron', 3], ['karo', 3],
    ['geviertelt', 2], ['seitenbahnen', 3], ['diagonalgeteilt', 3], ['gitter', 3], ['fischgrat', 3], ['feinringel', 4], ['schulterbahn', 3],
    ['seitenstreifen', 3], ['vichy', 2]],
  1990: [['abstrakt', 4], ['kanten', 3], ['wellen', 3], ['schulterkeile', 2], ['rauten', 4], ['verlaufsstreifen', 3], ['tannen', 3],
    ['zickzack', 3], ['splitter', 3], ['pfeil', 3], ['strahlen', 3], ['grossewelle', 3], ['punkte', 2], ['bogen', 3], ['querbahnen', 2],
    ['linienraster', 2], ['chevron', 2], ['streifen', 2]],
  2000: [['einfarbig', 1], ['streifen', 5], ['farbverlauf', 4], ['verlaufsstreifen', 3], ['kanten', 2], ['nadelstreifen', 3], ['seitenbahnen', 4],
    ['saum', 3], ['auslaufstreifen', 3], ['doppelstreifen', 3], ['bogen', 3], ['brustband', 3], ['waben', 3], ['schulterjoch', 3],
    ['seitenstreifen', 3], ['ringel', 2], ['tannen', 2]],
  2010: [['einfarbig', 1], ['streifen', 6], ['ringel', 4], ['brustband', 3], ['schaerpe', 3], ['farbverlauf', 3], ['tannen', 3],
    ['nadelstreifen', 3], ['waben', 3], ['pixel', 3], ['punkte', 3], ['marmor', 3], ['kreise', 2], ['linienraster', 3], ['fischgrat', 3],
    ['quergeteilt', 2], ['auslaufstreifen', 2]],
  2020: [['einfarbig', 1], ['streifen', 5], ['farbverlauf', 4], ['waben', 3], ['marmor', 3], ['pixel', 3], ['punkte', 3], ['linienraster', 3],
    ['strahlen', 3], ['kreise', 3], ['tarnung', 2], ['auslaufstreifen', 3], ['diagonalgeteilt', 2], ['schaerpe', 2], ['ringel', 2],
    ['fischgrat', 2], ['grossewelle', 3], ['tannen', 3]],
  2030: [['einfarbig', 1], ['farbverlauf', 5], ['linienraster', 4], ['pixel', 4], ['waben', 4], ['punkte', 4], ['kreise', 4], ['strahlen', 4],
    ['diagonalgeteilt', 3], ['splitter', 3], ['marmor', 3], ['auslaufstreifen', 3], ['tarnung', 2], ['grossewelle', 2], ['streifen', 2], ['schaerpe', 2]],
};

/** Torwartmuster je Epoche (10): eigene Farbe, früher schlicht, ab 1990 laut, später technisch. */
const KEEPER: Record<KitDecade, [KitStyle, number][]> = {
  1970: [['einfarbig', 1], ['brustring', 3], ['brustband', 2], ['schulterjoch', 2], ['mittelstreifen', 1], ['quergeteilt', 1]],
  1980: [['einfarbig', 1], ['schulterkeile', 2], ['nadelstreifen', 2], ['feinringel', 1], ['seitenbahnen', 2], ['schulterbahn', 1], ['gitter', 1]],
  1990: [['abstrakt', 2], ['splitter', 2], ['zickzack', 1], ['kanten', 1], ['rauten', 1], ['strahlen', 1], ['grossewelle', 1], ['pfeil', 1]],
  2000: [['einfarbig', 1], ['farbverlauf', 2], ['seitenbahnen', 2], ['auslaufstreifen', 1], ['saum', 1], ['waben', 1], ['kanten', 1], ['schulterjoch', 1]],
  2010: [['einfarbig', 1], ['farbverlauf', 2], ['waben', 1], ['pixel', 2], ['tarnung', 1], ['marmor', 1], ['linienraster', 1], ['kreise', 1]],
  2020: [['einfarbig', 1], ['farbverlauf', 2], ['marmor', 1], ['pixel', 1], ['strahlen', 1], ['linienraster', 1], ['tarnung', 1], ['punkte', 1], ['grossewelle', 1]],
  2030: [['farbverlauf', 2], ['linienraster', 2], ['pixel', 1], ['waben', 1], ['splitter', 1], ['kreise', 1], ['punkte', 1], ['diagonalgeteilt', 1]],
};

/** i-te Spielart eines Musters (nach der Liste leicht abgewandelt, damit nichts doppelt ist). */
function variant(style: KitStyle, i: number): DesignParams {
  const list = VARIANTS[style] ?? [{}];
  const base = { ...list[i % list.length] };
  const round = Math.floor(i / list.length);
  if (round > 0) {
    if (base.width !== undefined) base.width = Math.max(0.1, Math.min(0.9, base.width + (round % 2 ? -0.08 : 0.08)));
    if (base.count !== undefined) base.count = Math.max(1, base.count + (round % 2 ? 1 : -1));
    base.flip = !base.flip;
  }
  return base;
}

function build(decade: KitDecade, plan: [KitStyle, number][], keeper: boolean): KitDesign[] {
  const out: KitDesign[] = [];
  for (const [style, n] of plan) {
    for (let i = 0; i < n; i++) {
      out.push({ id: `${decade}-${keeper ? 'tw-' : ''}${out.length + 1}`, decade, style, keeper, n: i + 1, params: variant(style, i) });
    }
  }
  return out;
}

/** Alle Designs: je Epoche 50 Feldspieler- und 10 Torwartmuster. */
export const KIT_DESIGNS: KitDesign[] = KIT_DECADES.flatMap((d) => [...build(d, FIELD[d], false), ...build(d, KEEPER[d], true)]);

const BY_ID = new Map(KIT_DESIGNS.map((d) => [d.id, d]));
export function kitDesign(id: string): KitDesign | undefined { return BY_ID.get(id); }

/** Feldspieler- bzw. Torwartmuster einer Epoche. */
export function designsOf(decade: KitDecade, keeper = false): KitDesign[] {
  return KIT_DESIGNS.filter((d) => d.decade === decade && d.keeper === keeper);
}

/** Anzeigename (Muster + laufende Nummer, wenn es mehrere gibt). */
export function designLabel(d: KitDesign, tr: (s: string) => string = (s) => s): string {
  const info = KIT_STYLES.find((s) => s.key === d.style);
  const many = KIT_DESIGNS.some((x) => x !== d && x.decade === d.decade && x.keeper === d.keeper && x.style === d.style);
  return tr(info?.label ?? d.style) + (many ? ` ${d.n}` : '');
}

/** Design auf ein Trikot legen (Farben bleiben). */
export function applyDesign(k: Kit, d: KitDesign): Kit {
  return { ...k, style: d.style, flip: false, sleevePlain: false, ...d.params };
}

/** Muster und Gewichte einer Epoche für erzeugte Trikots (Design = ein Eintrag). */
export function pickDesign(decade: KitDecade, x: number, keeper = false, filter?: (d: KitDesign) => boolean): KitDesign {
  const list = designsOf(decade, keeper).filter((d) => !filter || filter(d));
  const all = list.length ? list : designsOf(decade, keeper);
  return all[Math.min(all.length - 1, Math.floor(x * all.length))];
}
