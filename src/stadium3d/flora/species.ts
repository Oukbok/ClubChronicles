// =============================================================================
// STADION IN 3D – PFLANZENARTEN (Wunsch Pascal 15.12.2026: passende Vegetation
// im Stadion und Umfeld, je Epoche und Land). Klima aus der Lage der Stadt
// (Breite/Länge), daraus die Baumarten mit ihren Anteilen; Jahreszeit aus dem
// Datum (Herbstlaub, kahle Laubbäume im Winter). Nur Daten, kein three.js.
// =============================================================================

export type Climate = 'temperate' | 'boreal' | 'mediterranean' | 'arid' | 'tropical' | 'subtropical';
export type Season = 'spring' | 'summer' | 'autumn' | 'winter';

/** Baumarten: Kronenform, Größe, Rinde und Laub. Ids englisch (Modder). */
export type TreeId = 'linden' | 'oak' | 'maple' | 'plane' | 'birch' | 'poplar' | 'spruce' | 'pine'
  | 'umbrellaPine' | 'cypress' | 'olive' | 'palm' | 'datePalm' | 'fig' | 'jacaranda' | 'acacia' | 'fruit';

export interface TreeSpecies {
  /** Kronenform (geometry.ts) */
  form: 'round' | 'oval' | 'wide' | 'column' | 'airy' | 'cone' | 'pine' | 'umbrella' | 'palm' | 'fruit';
  /** Gesamthöhe in Metern bei Größe 1 */
  height: number;
  /** Laub (sRGB-Hex) im Sommer, Frühling und Herbst; `evergreen` = behält das Laub im Winter */
  leaf: string; spring?: string; autumn?: string; evergreen?: boolean;
  /** Rinde */
  bark: string;
  /** Blüte im Frühling (Obstbäume, Jacaranda) als Tupfenfarbe */
  bloom?: string;
}

export const SPECIES: Record<TreeId, TreeSpecies> = {
  linden: { form: 'round', height: 15, leaf: '#4f8a3f', spring: '#79ad4c', autumn: '#d4a62a', bark: '#5e554b' },
  oak: { form: 'wide', height: 16, leaf: '#46733a', spring: '#6f9a42', autumn: '#a5642c', bark: '#584b3e' },
  maple: { form: 'oval', height: 13, leaf: '#4c8a3c', spring: '#82b452', autumn: '#c8462a', bark: '#5f5850' },
  plane: { form: 'wide', height: 18, leaf: '#5a8d43', spring: '#86b257', autumn: '#b88d3b', bark: '#a59d86' },
  birch: { form: 'airy', height: 14, leaf: '#6c9d45', spring: '#93bf5a', autumn: '#e2c03c', bark: '#e7e3da' },
  poplar: { form: 'column', height: 22, leaf: '#55883f', spring: '#7eae4f', autumn: '#d9b33a', bark: '#6a6457' },
  spruce: { form: 'cone', height: 18, leaf: '#3b6a43', evergreen: true, bark: '#4f4136' },
  pine: { form: 'pine', height: 17, leaf: '#3d6438', evergreen: true, bark: '#8a5a3c' },
  umbrellaPine: { form: 'umbrella', height: 13, leaf: '#3f6a38', evergreen: true, bark: '#7a5a44' },
  cypress: { form: 'column', height: 15, leaf: '#2f5331', evergreen: true, bark: '#5a4a3c' },
  olive: { form: 'round', height: 6.5, leaf: '#7f9470', evergreen: true, bark: '#6d6656' },
  palm: { form: 'palm', height: 12, leaf: '#4f8d3a', evergreen: true, bark: '#8b7a62' },
  datePalm: { form: 'palm', height: 15, leaf: '#6f8f4f', evergreen: true, bark: '#9a8462' },
  fig: { form: 'wide', height: 13, leaf: '#3f7a35', evergreen: true, bark: '#8f8a7c' },
  jacaranda: { form: 'umbrella', height: 11, leaf: '#4f8a3f', evergreen: true, bark: '#6a5d50', bloom: '#9a7fd1' },
  acacia: { form: 'umbrella', height: 9, leaf: '#7d9447', evergreen: true, bark: '#5d4c3c' },
  fruit: { form: 'fruit', height: 6, leaf: '#5a8f40', spring: '#7aaa4c', autumn: '#c99a36', bark: '#5f4f40', bloom: '#f3e7ea' },
};

/** Grobe Klimazone aus der Lage. Ohne Lage: Mitteleuropa. */
export function climateOf(lat?: number, lon?: number): Climate {
  if (lat == null || lon == null) return 'temperate';
  const a = Math.abs(lat);
  if (a < 20) return 'tropical';
  // Nordafrika, Arabien, Iran, Wüstengürtel
  if (lat > 12 && lat < 33 && lon > -18 && lon < 62) return 'arid';
  if (lat > 30 && lat < 45.5 && lon > -10 && lon < 45 && !(lat > 43 && lon < 9 && lon > -2)) return 'mediterranean';
  if (a < 33) return 'subtropical';
  if (lat > 58 || (lat > 54 && lon > 24)) return 'boreal';
  // Südhalbkugel gemäßigt (Argentinien, Chile, Neuseeland): mild, eher subtropische Stadtbäume
  if (lat < 0 && a < 40) return 'subtropical';
  return 'temperate';
}

/** Jahreszeit (Nordhalbkugel; Süden um ein halbes Jahr versetzt). Ohne Datum: Sommer. */
export function seasonOf(date?: string, lat?: number): Season {
  if (!date) return 'summer';
  let m = Number(date.slice(5, 7)) - 1;
  if ((lat ?? 50) < 0) m = (m + 6) % 12;
  return m <= 1 || m === 11 ? 'winter' : m <= 4 ? 'spring' : m <= 8 ? 'summer' : 'autumn';
}

type Mix = [TreeId, number][];
/** Bäume je Klima und Ort: Park/Landschaft, Allee am Vorplatz, Garten. Die Allee ist einheitlich (eine Art je Stadion). */
const MIX: Record<Climate, { park: Mix; avenue: TreeId[]; garden: Mix }> = {
  temperate: {
    park: [['linden', 4], ['oak', 3], ['maple', 3], ['birch', 2], ['spruce', 1.4], ['pine', 1], ['poplar', 0.6]],
    avenue: ['linden', 'plane', 'maple', 'linden'],
    garden: [['fruit', 4], ['birch', 1.5], ['maple', 1.5], ['spruce', 1]],
  },
  boreal: {
    park: [['birch', 4], ['spruce', 4], ['pine', 3], ['maple', 1]],
    avenue: ['birch', 'linden', 'maple'],
    garden: [['fruit', 3], ['birch', 2], ['spruce', 2]],
  },
  mediterranean: {
    park: [['umbrellaPine', 4], ['cypress', 2.5], ['olive', 2.5], ['plane', 2.5], ['palm', 1.2], ['oak', 1]],
    avenue: ['plane', 'plane', 'palm', 'umbrellaPine'],
    garden: [['olive', 3], ['cypress', 2], ['fruit', 2], ['palm', 1]],
  },
  arid: {
    park: [['datePalm', 5], ['acacia', 3], ['olive', 2], ['palm', 1]],
    avenue: ['datePalm', 'palm'],
    garden: [['datePalm', 3], ['olive', 2], ['acacia', 1]],
  },
  subtropical: {
    park: [['fig', 3], ['jacaranda', 2], ['palm', 3], ['plane', 2], ['umbrellaPine', 1]],
    avenue: ['palm', 'jacaranda', 'plane'],
    garden: [['palm', 2], ['fig', 2], ['fruit', 1], ['jacaranda', 1]],
  },
  tropical: {
    park: [['palm', 5], ['fig', 4], ['jacaranda', 1.5], ['acacia', 1]],
    avenue: ['palm', 'palm', 'fig'],
    garden: [['palm', 4], ['fig', 2], ['fruit', 1]],
  },
};

export type Place = 'park' | 'garden';
/** Art für einen Baum; `r` = fester Zufall 0–1. */
export function pickTree(climate: Climate, place: Place, r: number): TreeId {
  const mix = MIX[climate][place], sum = mix.reduce((a, m) => a + m[1], 0);
  let x = r * sum;
  for (const [id, w] of mix) { if (x < w) return id; x -= w; }
  return mix[0][0];
}
/** Alleebaum des Stadions (eine Art je Stadion und Klima); `r` = fester Zufall je Stadion. */
export function avenueTree(climate: Climate, year: number, r: number): TreeId {
  const list = MIX[climate].avenue;
  // in den Siebzigern pflanzte man in Mitteleuropa gern Pappeln als schnelle Windschutzreihen
  if (climate === 'temperate' && year < 1990 && r < 0.3) return 'poplar';
  return list[Math.floor(r * list.length) % list.length];
}
