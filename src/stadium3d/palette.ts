// Farben des 3D-Stadions im neutralen Stil (Modelloptik). Die Stillinien (Backstein, Sichtbeton, Stahl …)
// ersetzen diese Tabelle später je Block; die Sitzfarben kommen vom Verein.
/** Fassadenbilder der Häuser (facadeHouses.ts): Dateiname in `images/stadium3d/facades/`, je Bild ein Material `fx_<name>`. */
import type { BlockSide } from '../types';
export const FX = ['block60', 'house70', 'old1900', 'brick60', 'yellow50', 'cream50', 'wood70', 'wood75', 'town1890', 'town1910', 'town1905', 'townBrick', 'townBand', 'block50', 'block55', 'panel70', 'panel75'] as const;
export type FxName = (typeof FX)[number];
export type FxMat = `fx_${FxName}`;
export type Mat = 'concrete' | 'terrace' | 'facade' | 'fascia' | 'soffit' | 'glass' | 'roof' | 'steel' | 'wall'
  | 'seat' | 'seatComfort' | 'seatBusiness' | 'bench' | 'goal'
  // Umfeld: Bauplatz, Asphalt, Putz, Ziegeldach, Markise in Vereinsfarbe, Autos, Bäume
  | 'pad' | 'asphalt' | 'plaster' | 'tile' | 'awning' | 'car' | 'tree' | 'trunk' | 'mark'
  // Ausstattung: Bandenfelder, leuchtende LED-Banden, Tafelgehäuse, Glühlampen, Bildflächen, Flutlicht
  | 'adWhite' | 'adClub' | 'adYellow' | 'adBlue' | 'adRed' | 'adLed' | 'adLedB' | 'adLedC' | 'boardCase' | 'boardLit' | 'screen' | 'screenLed' | 'lamp' | 'glassClear'
  // Stile: Ziegel, dunkle Wand, Blech, Blech in Vereinsfarbe, Rasenböschung, weiße Hülle, Dachhäute
  | 'brick' | 'dark' | 'clad' | 'cladClub' | 'cladDark' | 'bank' | 'shell' | 'roofDark' | 'roofGreen' | 'solar' | 'membrane'
  // Baustelle: Baugrund, Gerüst, Schutznetz, Bauzaun, Kran
  | 'earth' | 'scaffold' | 'siteNet' | 'siteFence' | 'crane'
  // Stufen unter Sitzen (dunkler, damit die Sitzfarbe aus der Ferne nicht ausbleicht); Umgebung und Pflanzen: weitere Grüntöne, Hecke, Straße, Bordstein, Rasen der Gärten, Hauswand, Schieferdach
  // Außenhülle (hull.ts): helles Glas, Pflanzwand, Lichtkissen in Vereinsfarbe, Weiß und dunkler Vereinsfarbe
  | 'hullGlass' | 'hullGreen' | 'hullLedA' | 'hullLedB' | 'hullLedC' | 'ledRed' | 'larch'
  | `rgb${0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 | 16 | 17 | 18 | 19 | 20 | 21 | 22 | 23}`
  // Häuser mit Fassadenbild (facadeHouses.ts): je Bild ein Material, die Farbe kommt aus dem Bild
  | FxMat
  // Gärten (gardens.ts): Blüten, Plattenweg, Sand
  | 'flowerRed' | 'flowerYellow' | 'flowerWhite' | 'flowerPink' | 'flowerViolet' | 'paved' | 'sand'
  | 'deck' | 'treeDark' | 'treeLight' | 'hedge' | 'road' | 'curb' | 'lawn' | 'house' | 'slate'
  // Trainingsplätze (campus.ts): helle und dunkle Mähbahn, ohne eigene Streifen im Bild
  | 'pitchA' | 'pitchB'
  // Autolacke (cars.ts), je Epoche andere Mischung
  // Park ums Stadion (park.ts): gemähter Parkrasen, Kieswege, Teich
  | 'parkLawn' | 'gravel' | 'water'
  // Sitzfarben je Tribüne und Schriftzug in den Sitzen (seatLook.ts), VIP-Sitze, Logen (lounges.ts): Glas, beleuchtete Rückwand, Innenwände
  | 'seatMain' | 'seatOpp' | 'seatNorth' | 'seatSouth' | 'seatCurve' | 'seatTextMain' | 'seatTextOpp' | 'seatVip' | 'loungeGlass' | 'loungeLit' | 'loungeWall'
  | 'carRed' | 'carBlue' | 'carGreen' | 'carBeige' | 'carWhite' | 'carBlack' | 'carOrange' | 'carBrown' | 'carNavy' | 'tyre';

export interface Palette { color: Record<Mat, string>; rough: Partial<Record<Mat, number>>; metal: Partial<Record<Mat, number>>; /** Eigenleuchten (0–1) in der eigenen Farbe. */ glow: Partial<Record<Mat, number>> }

const dark = (hex: string, f: number) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * f).toString(16).padStart(2, '0')).join('');
const valid = (hex: string | undefined, fb: string) => (hex && /^#[0-9a-f]{6}$/i.test(hex) ? hex : fb);

/** Sitzfarben je Tribüne und Schriftzüge (Farben fertig aufgelöst, engine/stadiumLook.ts). */
export interface SeatLook {
  sides?: Partial<Record<BlockSide, string>>;
  text?: Partial<Record<'main' | 'opposite', { text: string; color: string }>>;
}
/** Material der Sitze einer Tribüne. */
export const SIDE_SEAT: Record<BlockSide, Mat> = { main: 'seatMain', opposite: 'seatOpp', north: 'seatNorth', south: 'seatSouth', curve: 'seatCurve' };

/**
 * Regenbogen-Lichtband der Arena (Typ C ab 2022, Wunsch Pascal 17.12.2026 „die modernen Stadien mit Regenbogenfarben“):
 * 24 Farbtöne rund um das Stadion, `rgb0` … `rgb23` nach dem Winkel um die Spielfeldmitte (epoch34.ts `rainbowAt`).
 */
export const RAINBOW_N = 24;
type RainbowMat = `rgb${0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 | 16 | 17 | 18 | 19 | 20 | 21 | 22 | 23}`;
const RAINBOW = Object.fromEntries(Array.from({ length: RAINBOW_N }, (_, i) => {
  const h = (i / RAINBOW_N) * 360, f = (n: number) => { const k = (n + h / 30) % 12, a = 0.9 * Math.min(0.56, 1 - 0.56); return 0.56 - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)); };
  const hex = (v: number) => Math.round(v * 255).toString(16).padStart(2, '0');
  return [`rgb${i}`, `#${hex(f(0))}${hex(f(8))}${hex(f(4))}`];
})) as Record<RainbowMat, string>;
const RAINBOW_GLOW = Object.fromEntries(Array.from({ length: RAINBOW_N }, (_, i) => [`rgb${i}`, 0.85])) as Record<RainbowMat, number>;

export function paletteOf(primary?: string, look?: SeatLook): Palette {
  const seat = valid(primary, '#b8352c');
  const sideCol = (s: BlockSide) => valid(look?.sides?.[s], seat);
  return {
    color: {
      concrete: '#aeaba3', terrace: '#a3a098', facade: '#cbc6ba', fascia: '#e8e5de', soffit: '#807e79', glass: '#31495a',
      roof: '#dcdcd7', steel: '#6c7278', wall: '#dedbd4', seat, seatComfort: dark(seat, 0.78), seatBusiness: '#2f3338', bench: '#c1a57a', goal: '#f4f4f1',
      pad: '#c9c7bf', asphalt: '#6f7377', plaster: '#e9e4d8', tile: '#a5553f', awning: seat, car: '#b9bec4', carRed: '#a8322b', carBlue: '#3f6f9e', carGreen: '#4f6b46', carBeige: '#d2c3a0', carWhite: '#eceae5', carBlack: '#1f2226', carOrange: '#c9702c', carBrown: '#6e4a32', carNavy: '#25344f', tyre: '#1c1d1f', tree: '#4c8448', trunk: '#6b5a48', mark: '#f1f1ec',
      adWhite: '#f2f1ec', adClub: seat, adYellow: '#e8cf6a', adBlue: '#3f6fa8', adRed: '#c2473d', adLed: seat, adLedB: '#e9eef5', adLedC: '#3f8fd0',
      boardCase: '#23272c', boardLit: '#f0a63a', screen: '#4f86b8', screenLed: '#6fb2e8', lamp: '#fff4d6', glassClear: '#9fc4d6',
      brick: '#8d4f3d', dark: '#2d3136', clad: '#b4bac0', cladClub: seat, cladDark: '#474e56', bank: '#739b5c', shell: '#f1f0eb', roofDark: '#454a50', roofGreen: '#6e8f4a', solar: '#2a3a52', membrane: '#f6f5f0',
      deck: '#84827c', treeDark: '#3b6b43', treeLight: '#6c9c52', hedge: '#4a7847', road: '#63676b', curb: '#cfccc3', lawn: '#68905a', house: '#d9cdb6', slate: '#565b63', pitchA: '#568d46', pitchB: '#487c3b',
      hullGlass: '#a9c8da', hullGreen: '#5c8c47', ...RAINBOW, hullLedA: seat, hullLedB: '#f3f2ee', hullLedC: dark(seat, 0.55), ledRed: '#d0362f', larch: '#a8754a',
      ...(Object.fromEntries(FX.map((n) => [`fx_${n}`, '#ffffff'])) as Record<FxMat, string>),
      flowerRed: '#c8473f', flowerYellow: '#e6c84a', flowerWhite: '#f2f0e8', flowerPink: '#dc8fae', flowerViolet: '#8a6cb8', paved: '#c6c1b6', sand: '#dccb9a',
      seatMain: sideCol('main'), seatOpp: sideCol('opposite'), seatNorth: sideCol('north'), seatSouth: sideCol('south'), seatCurve: sideCol('curve'),
      seatTextMain: valid(look?.text?.main?.color, '#f2f1ec'), seatTextOpp: valid(look?.text?.opposite?.color, '#f2f1ec'),
      seatVip: '#202327', loungeGlass: '#b9d0dc', loungeLit: '#d9b88c', loungeWall: '#e8e2d6',
      earth: '#8c7660', parkLawn: '#5e8a4c', gravel: '#cbbd9f', water: '#3d5c66', scaffold: '#8b9198', siteNet: '#7fa79a', siteFence: '#d67c3c', crane: '#e3b53c',
    },
    rough: { water: 0.06, hullGlass: 0.08, hullLedA: 0.35, hullLedB: 0.35, hullLedC: 0.35, ledRed: 0.35, larch: 0.75, glass: 0.12, glassClear: 0.1, roof: 0.6, steel: 0.45, clad: 0.55, cladClub: 0.55, cladDark: 0.5, roofDark: 0.6, solar: 0.25, seat: 0.6, seatComfort: 0.6, seatBusiness: 0.55, seatMain: 0.6, seatOpp: 0.6, seatNorth: 0.6, seatSouth: 0.6, seatCurve: 0.6, seatTextMain: 0.6, seatTextOpp: 0.6, seatVip: 0.5, loungeGlass: 0.05, car: 0.3, carRed: 0.3, carBlue: 0.3, carGreen: 0.35, carBeige: 0.4, carWhite: 0.3, carBlack: 0.25, carOrange: 0.35, carBrown: 0.4, carNavy: 0.3, tyre: 0.9, slate: 0.7, goal: 0.5 },
    metal: { loungeGlass: 0.2, water: 0.3, hullGlass: 0.55, glass: 0.5, glassClear: 0.4, steel: 0.6, clad: 0.5, cladClub: 0.35, cladDark: 0.45, solar: 0.6, car: 0.45, carRed: 0.3, carBlue: 0.35, carGreen: 0.2, carBlack: 0.3, carNavy: 0.35, carWhite: 0.1 },
    glow: { ...RAINBOW_GLOW, loungeLit: 0.42, loungeWall: 0.12, hullLedA: 0.3, hullLedB: 0.22, hullLedC: 0.3, ledRed: 0.45, adLed: 0.55, adLedB: 0.5, adLedC: 0.55, boardLit: 0.6, screen: 0.45, screenLed: 0.7, lamp: 0.9 },
  };
}
export const GROUND = { night: '#0f1826', sky: '#cfdbe4', land: '#869f6e', plaza: '#b4b1a8', apronOld: '#8e8f8c', apron: '#5d8f4e', grassA: '#3d6a34', grassB: '#4a7b3e', line: '#f3f6ef', track: '#b5523d', trackOld: '#8b6f5a' };
/** Himmel: Zenit, Mitte, Dunst am Horizont (Tag und Nacht), dazu das vom Boden zurückgeworfene Licht. */
export const SKY = { day: ['#4f89c4', '#a3c6e3', '#e2e9ec'], night: ['#05080f', '#0d1522', '#1b2636'], bounce: '#b4ad9c', haze: '#dde5e8', hazeNight: '#18212f' };
/** Licht: Farben und Stärken für Tag und Abend (viewer.ts). Mit dem Himmel als Umgebungslicht braucht es weniger Fülllicht. */
export const LIGHT = { flood: '#fff8ea', sun: '#fff1dc', moon: '#9db4d8', skyFill: '#dfeaf5', groundFill: '#8f8a7c', ambient: '#ffffff',
  day: { sun: 2.9, hemi: 0.4, ambient: 0.08, env: 0.6 }, night: { sun: 0.12, hemi: 0.2, ambient: 0.08, env: 0.06 } };
