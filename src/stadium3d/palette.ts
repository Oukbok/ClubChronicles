// Farben des 3D-Stadions im neutralen Stil (Modelloptik). Die Stillinien (Backstein, Sichtbeton, Stahl …)
// ersetzen diese Tabelle später je Block; die Sitzfarben kommen vom Verein.
export type Mat = 'concrete' | 'terrace' | 'facade' | 'fascia' | 'soffit' | 'glass' | 'roof' | 'steel' | 'wall'
  | 'seat' | 'seatComfort' | 'seatBusiness' | 'bench' | 'goal'
  // Umfeld: Bauplatz, Asphalt, Putz, Ziegeldach, Markise in Vereinsfarbe, Autos, Bäume
  | 'pad' | 'asphalt' | 'plaster' | 'tile' | 'awning' | 'car' | 'tree' | 'trunk' | 'mark';

export interface Palette { color: Record<Mat, string>; rough: Partial<Record<Mat, number>>; metal: Partial<Record<Mat, number>> }

const dark = (hex: string, f: number) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * f).toString(16).padStart(2, '0')).join('');
const valid = (hex: string | undefined, fb: string) => (hex && /^#[0-9a-f]{6}$/i.test(hex) ? hex : fb);

export function paletteOf(primary?: string): Palette {
  const seat = valid(primary, '#b8352c');
  return {
    color: {
      concrete: '#bcb9b1', terrace: '#aaa79f', facade: '#cbc6ba', fascia: '#e8e5de', soffit: '#807e79', glass: '#31495a',
      roof: '#dcdcd7', steel: '#6c7278', wall: '#dedbd4', seat, seatComfort: dark(seat, 0.78), seatBusiness: '#2f3338', bench: '#c1a57a', goal: '#f4f4f1',
      pad: '#c9c7bf', asphalt: '#6f7377', plaster: '#e9e4d8', tile: '#a5553f', awning: seat, car: '#c9ced3', tree: '#4c8448', trunk: '#6b5a48', mark: '#f1f1ec',
    },
    rough: { glass: 0.15, roof: 0.6, steel: 0.5 },
    metal: { glass: 0.35, steel: 0.6 },
  };
}
export const GROUND = { sky: '#cfdbe4', land: '#93a487', plaza: '#b7b5ae', apron: '#5d8f4e', grassA: '#4f9a45', grassB: '#57a54c', line: '#f3f6ef', track: '#b5523d', trackOld: '#8b6f5a' };
