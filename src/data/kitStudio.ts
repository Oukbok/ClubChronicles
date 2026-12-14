// =============================================================================
// Trikot-Studio — Stammdaten (Schnitte, Muster, Regler, Vorlagen)
// =============================================================================
// Übernommen aus dem Godot-Trikot-Studio (Quelle: tools/trikotstudio/, Wunsch Pascal):
//   • Schnitte = Vorlagen `images/kits/<schnitt>_{shade,mask,mask2}.webp` (aus vorlagen/*.png)
//   • KIT_STYLES = MUSTER aus skripte/trikot_daten.gd, Reihenfolge = Muster-Nummer im Shader
//   • CUT_GEOMETRY = vorlagen/vorlagen.json (Lage von Rumpf und Wappen je Schnitt, Anteile der Bildbreite)
//   • KIT_TEMPLATES = daten/trikots.json (ohne Wappen)
// Gerendert wird in components/kit/kitRenderer.ts, bearbeitet in components/kit/KitDesigner.tsx.
// Vorlagen neu erzeugen (nach Änderungen im Studio), im Repo-Ordner:
//   python3 -c "from PIL import Image; S='tools/trikotstudio/vorlagen/'
//   [Image.open(S+c+'_shade.png').convert('L').save(f'images/kits/{c}_shade.webp',quality=90,method=6) or
//    Image.open(S+c+'_mask.png').convert('RGBA').save(f'images/kits/{c}_mask.webp',lossless=True,method=6) or
//    Image.open(S+c+'_mask2.png').convert('L').save(f'images/kits/{c}_mask2.webp',lossless=True,method=6) for c in ['crew','vneck','polo']]"
// =============================================================================
import type { Kit, KitCut, KitStyle } from '../types';

export const KIT_CUTS: { key: KitCut; label: string }[] = [
  { key: 'crew', label: 'Rundhals' },
  { key: 'vneck', label: 'V-Ausschnitt' },
  { key: 'polo', label: 'Polokragen' },
];

/** Regler des Studios. */
export type KitSlider = 'count' | 'width' | 'angle' | 'offset' | 'wave';

export interface KitStyleInfo {
  key: KitStyle;
  label: string;
  /** Regler, die bei diesem Muster etwas bewirken (Editor zeigt nur diese). */
  sliders: KitSlider[];
  /** Nutzt die Akzentfarbe (Farbe 3). */
  accent?: boolean;
  /** Frühestes Jahr, ab dem automatisch erzeugte Trikots das Muster tragen (Editor: immer frei). */
  from: number;
}

/** Reihenfolge = Nummer im Shader (`pattern`). */
export const KIT_STYLES: KitStyleInfo[] = [
  { key: 'einfarbig', label: 'Einfarbig', sliders: [], from: 0 },
  { key: 'streifen', label: 'Streifen', sliders: ['count', 'width', 'offset'], from: 0 },
  { key: 'mittelstreifen', label: 'Mittelstreifen', sliders: ['width', 'offset'], from: 0 },
  { key: 'ringel', label: 'Ringel', sliders: ['count', 'width', 'offset'], from: 0 },
  { key: 'wellen', label: 'Wellen', sliders: ['count', 'width', 'offset', 'wave'], accent: true, from: 1990 },
  { key: 'schaerpe', label: 'Schärpe', sliders: ['width', 'angle'], from: 0 },
  { key: 'nadelstreifen', label: 'Nadelstreifen', sliders: ['count', 'width', 'offset'], from: 1980 },
  { key: 'brustring', label: 'Brustring mit Paspel', sliders: ['width', 'offset'], accent: true, from: 0 },
  { key: 'schulterkeile', label: 'Schulterkeile', sliders: ['width', 'angle', 'offset'], from: 1980 },
  { key: 'tannen', label: 'Tannen (Ton in Ton)', sliders: ['count'], from: 1990 },
  { key: 'verlaufsstreifen', label: 'Verlaufsstreifen', sliders: ['count', 'width', 'offset'], accent: true, from: 1990 },
  { key: 'kanten', label: 'Kanten (eckige Grafik)', sliders: ['width'], from: 1990 },
  { key: 'zweigeteilt', label: 'Zweigeteilt', sliders: [], from: 0 },
  { key: 'geviertelt', label: 'Geviertelt', sliders: [], from: 1985 },
  { key: 'karo', label: 'Karo', sliders: ['count'], from: 1985 },
  { key: 'diagonalstreifen', label: 'Diagonalstreifen', sliders: ['count', 'width', 'angle', 'offset'], from: 1980 },
  { key: 'chevron', label: 'Chevron', sliders: ['width', 'angle', 'offset'], accent: true, from: 1980 },
  { key: 'kreuz', label: 'Kreuz', sliders: ['width', 'offset'], from: 1980 },
  { key: 'farbverlauf', label: 'Farbverlauf', sliders: ['width', 'offset'], from: 1995 },
  { key: 'rauten', label: 'Rauten', sliders: ['count', 'width', 'offset'], accent: true, from: 1990 },
  { key: 'abstrakt', label: 'Abstrakt (Pinselstriche)', sliders: ['count', 'width', 'angle', 'offset'], accent: true, from: 1990 },
  // 21–49: nur im Spiel (kitShader.ts), nicht im Godot-Studio
  { key: 'doppelstreifen', label: 'Doppelstreifen', sliders: ['width', 'offset'], from: 0 },
  { key: 'seitenbahnen', label: 'Seitenbahnen', sliders: ['width'], accent: true, from: 1980 },
  { key: 'brustband', label: 'Brustband', sliders: ['width', 'offset'], from: 0 },
  { key: 'schulterjoch', label: 'Schulterjoch', sliders: ['width'], accent: true, from: 0 },
  { key: 'diagonalgeteilt', label: 'Diagonal geteilt', sliders: ['angle', 'offset'], from: 1980 },
  { key: 'bogen', label: 'Bogen', sliders: ['width', 'offset'], from: 1990 },
  { key: 'punkte', label: 'Punkte (Rasterdruck)', sliders: ['count', 'width', 'offset'], from: 1990 },
  { key: 'pixel', label: 'Pixel', sliders: ['count', 'width', 'offset'], from: 2010 },
  { key: 'zickzack', label: 'Zickzack', sliders: ['count', 'width', 'offset'], from: 1990 },
  { key: 'tarnung', label: 'Tarnmuster', sliders: ['count', 'offset'], accent: true, from: 2010 },
  { key: 'marmor', label: 'Marmor (Ton in Ton)', sliders: ['count', 'width', 'offset'], from: 2010 },
  { key: 'splitter', label: 'Splitter', sliders: ['count', 'width', 'offset'], accent: true, from: 1990 },
  { key: 'gitter', label: 'Gitter', sliders: ['count', 'width', 'offset'], from: 1980 },
  { key: 'waben', label: 'Waben (Ton in Ton)', sliders: ['count', 'width'], from: 2000 },
  { key: 'trikolore', label: 'Trikolore', sliders: [], accent: true, from: 0 },
  { key: 'querbahnen', label: 'Drei Querbahnen', sliders: ['offset'], accent: true, from: 1990 },
  { key: 'saum', label: 'Abgesetzter Saum', sliders: ['width', 'offset'], accent: true, from: 2000 },
  { key: 'fischgrat', label: 'Fischgrät (Ton in Ton)', sliders: ['count', 'width', 'offset'], from: 1980 },
  { key: 'feinringel', label: 'Feine Querstreifen', sliders: ['count', 'width', 'offset'], from: 1980 },
  { key: 'pfeil', label: 'Pfeil', sliders: ['width', 'angle', 'offset'], from: 1990 },
  { key: 'strahlen', label: 'Strahlen', sliders: ['count', 'width', 'offset'], from: 1990 },
  { key: 'grossewelle', label: 'Große Welle', sliders: ['count', 'offset'], from: 1990 },
  { key: 'auslaufstreifen', label: 'Auslaufende Streifen', sliders: ['count', 'width', 'offset'], from: 2000 },
  { key: 'kreise', label: 'Kreise', sliders: ['count', 'width', 'offset'], from: 2010 },
  { key: 'quergeteilt', label: 'Waagerecht geteilt', sliders: ['offset'], from: 0 },
  { key: 'schulterbahn', label: 'Schulterbahn', sliders: ['width'], from: 1980 },
  { key: 'seitenstreifen', label: 'Seitlicher Streifen', sliders: ['width', 'offset'], from: 1980 },
  { key: 'vichy', label: 'Vichy-Karo', sliders: ['count'], from: 1980 },
  { key: 'linienraster', label: 'Diagonales Raster', sliders: ['count', 'width', 'offset'], from: 1990 },
];

export const KIT_STYLE_INDEX: Record<KitStyle, number> = Object.fromEntries(KIT_STYLES.map((s, i) => [s.key, i])) as Record<KitStyle, number>;
export function kitStyleInfo(k: KitStyle): KitStyleInfo { return KIT_STYLES[KIT_STYLE_INDEX[k] ?? 0]; }
export function isKitStyle(v: unknown): v is KitStyle { return typeof v === 'string' && v in KIT_STYLE_INDEX; }
export function isKitCut(v: unknown): v is KitCut { return v === 'crew' || v === 'vneck' || v === 'polo'; }

/** Regler: Beschriftung und Bereich (wie im Studio; Winkel auch negativ, Vorlage „Löwen Glutstadt“ nutzt −35). */
export const KIT_SLIDERS: { key: KitSlider; label: string; min: number; max: number; step: number }[] = [
  { key: 'count', label: 'Anzahl', min: 1, max: 24, step: 1 },
  { key: 'width', label: 'Breite', min: 0, max: 1, step: 0.01 },
  { key: 'angle', label: 'Winkel', min: -80, max: 80, step: 1 },
  { key: 'offset', label: 'Versatz / Höhe', min: 0, max: 1, step: 0.01 },
  { key: 'wave', label: 'Welle', min: 0, max: 2, step: 0.01 },
];

/** Standardwerte des Studios (skripte/trikot_ansicht.gd). */
export const KIT_DEFAULTS = {
  accent: '#1b1e24', collar: '#ffffff', cuff: '#ffffff',
  count: 6, width: 0.5, angle: 35, offset: 0, wave: 1,
};

/** Lage des Rumpfs und des Wappens je Schnitt (Anteile der quadratischen Vorlage). */
export interface CutGeometry {
  center: number;
  bodyHalf: number;
  top: number;
  hem: number;
  /** Wappen-Rechteck x, y, Breite, Höhe. */
  crest: [number, number, number, number];
}
export const CUT_GEOMETRY: Record<KitCut, CutGeometry> = {
  vneck: { center: 0.4849, bodyHalf: 0.23, top: 0.0076, hem: 0.9924, crest: [0.5597, 0.213, 0.1414, 0.1652] },
  polo: { center: 0.5034, bodyHalf: 0.229, top: 0.0077, hem: 0.9923, crest: [0.6129, 0.2113, 0.1124, 0.1537] },
  crew: { center: 0.4951, bodyHalf: 0.2373, top: 0.0077, hem: 0.9923, crest: [0.5817, 0.2077, 0.1212, 0.1683] },
};

/** Brustsponsor-Fläche je Schnitt (wie `sponsor_rect` im Studio-Shader, mittig auf dem Rumpf unter dem Wappen). */
export function sponsorRect(cut: KitCut): [number, number, number, number] {
  const g = CUT_GEOMETRY[cut];
  const w = 0.3;
  return [g.center - w / 2, 0.395, w, 0.11];
}

/** Die 20 Vorlagen des Studios (daten/trikots.json, ohne Wappen). */
export const KIT_TEMPLATES: { name: string; kit: Kit }[] = [
  { name: "FC Nordhafen", kit: { cut: 'crew', style: 'wellen', pattern: 'hoops', primary: '#1b2a55', secondary: '#5f97cf', accent: '#a9d0f0', collar: '#eadfbf', cuff: '#eadfbf', sleevePlain: true, count: 4, width: 0.32, offset: 0.62, wave: 1.5 } },
  { name: "Rotstern Berlin", kit: { cut: 'polo', style: 'mittelstreifen', pattern: 'mittelstreifen', primary: '#a60f18', secondary: '#f3f3f1', collar: '#960d16', cuff: '#a60f18', width: 0.36 } },
  { name: "SV Waldtal", kit: { cut: 'vneck', style: 'tannen', pattern: 'solid', primary: '#1d5a31', secondary: '#23673a', collar: '#efe6cf', cuff: '#efe6cf', count: 3 } },
  { name: "Borussia Weststadt", kit: { cut: 'crew', style: 'schulterkeile', pattern: 'solid', primary: '#f2c010', secondary: '#151515', collar: '#151515', cuff: '#f2c010', width: 0.5, angle: 40, offset: 1.0 } },
  { name: "AC Violett", kit: { cut: 'vneck', style: 'nadelstreifen', pattern: 'stripes', primary: '#56288a', secondary: '#c9a64a', collar: '#c9a64a', cuff: '#c9a64a', count: 14, width: 0.2 } },
  { name: "Union Küstenstadt", kit: { cut: 'vneck', style: 'schaerpe', pattern: 'sash', primary: '#f4f4f2', secondary: '#23b5b0', collar: '#172a5a', cuff: '#172a5a', width: 0.85, angle: 34 } },
  { name: "Dynamo Eisenberg", kit: { cut: 'polo', style: 'kanten', pattern: 'solid', primary: '#262626', secondary: '#b4653a', collar: '#b4653a', cuff: '#b4653a', width: 0.5 } },
  { name: "Blau-Weiß Adler", kit: { cut: 'vneck', style: 'streifen', pattern: 'stripes', primary: '#f4f4f2', secondary: '#1f4fc8', collar: '#1f4fc8', cuff: '#1f4fc8', count: 4, width: 0.5, offset: 0.0 } },
  { name: "Sporting Sonnenfels", kit: { cut: 'polo', style: 'verlaufsstreifen', pattern: 'solid', primary: '#e8761c', secondary: '#d25519', accent: '#a8301b', collar: '#6b1a26', cuff: '#6b1a26', count: 9, width: 0.45 } },
  { name: "FC Alpenkrone", kit: { cut: 'crew', style: 'brustring', pattern: 'hoops', primary: '#f1ead6', secondary: '#1f6b3a', accent: '#c9a64a', collar: '#1f6b3a', cuff: '#1f6b3a', width: 0.38, offset: 0.2 } },
  { name: "Grün-Weiß Moorbach", kit: { cut: 'crew', style: 'ringel', pattern: 'hoops', primary: '#ffffff', secondary: '#1f6b35', collar: '#1f6b35', cuff: '#1f6b35', count: 5, width: 0.45, offset: 0.08 } },
  { name: "HNK Klippenstadt", kit: { cut: 'vneck', style: 'karo', pattern: 'solid', primary: '#ffffff', secondary: '#d81e2a', collar: '#d81e2a', cuff: '#d81e2a', count: 5 } },
  { name: "Hafenstadt United", kit: { cut: 'polo', style: 'zweigeteilt', pattern: 'halves', primary: '#5cb8e6', secondary: '#7a1a32', collar: '#7a1a32', cuff: '#7a1a32', sleeveSwap: true } },
  { name: "Königsblau Gelbstein", kit: { cut: 'crew', style: 'geviertelt', pattern: 'halves', primary: '#1a2a5a', secondary: '#f2b51c', collar: '#f2b51c', cuff: '#1a2a5a', sleeveSwap: true } },
  { name: "Racing Seehafen", kit: { cut: 'vneck', style: 'chevron', pattern: 'solid', primary: '#f4f4f2', secondary: '#d42630', accent: '#1f3fb4', collar: '#1f3fb4', cuff: '#1f3fb4', sleevePlain: true, width: 0.45, angle: 38, offset: 0.3 } },
  { name: "Georgsberg 08", kit: { cut: 'crew', style: 'kreuz', pattern: 'mittelstreifen', primary: '#f4f4f2', secondary: '#d0202c', collar: '#151515', cuff: '#f4f4f2', sleevePlain: true, width: 0.45 } },
  { name: "Sporting Nachtfalke", kit: { cut: 'crew', style: 'nadelstreifen', pattern: 'stripes', primary: '#141414', secondary: '#e8e8e8', collar: '#f2f2f2', cuff: '#f2f2f2', count: 16, width: 0.25 } },
  { name: "Fortuna Abendrot", kit: { cut: 'crew', style: 'farbverlauf', pattern: 'solid', primary: '#d9157a', secondary: '#2a2a78', collar: '#1c2350', cuff: '#d9157a', sleeve: '#1c2350', sleeveOwn: true, width: 0.6 } },
  { name: "Smaragd Uferstadt", kit: { cut: 'polo', style: 'rauten', pattern: 'solid', primary: '#8fe0b0', secondary: '#1d6a4c', accent: '#e8f4ec', collar: '#1d6a4c', cuff: '#1d6a4c', count: 4, width: 0.2 } },
  { name: "Löwen Glutstadt", kit: { cut: 'crew', style: 'abstrakt', pattern: 'solid', primary: '#efe7da', secondary: '#f07a12', accent: '#151515', collar: '#151515', cuff: '#151515', count: 5, width: 0.75, angle: -35 } },
];
