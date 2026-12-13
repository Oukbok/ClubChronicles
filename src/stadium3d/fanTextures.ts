// =============================================================================
// STADION IN 3D – MOTIVE DER FANS. Schals, Fahnen, Zaunfahnen, Doppelhalter und
// Choreos sind Farbfelder in den Vereinsfarben, ohne Schrift und ohne Wappen
// (keine echten Gruppen, keine Marken). Als kleine Pixelbilder (`DataTexture`)
// gerechnet, damit der Bau auch ohne DOM läuft (Tests unter Node).
// =============================================================================
import { DataTexture, LinearFilter, NearestFilter, RGBAFormat, SRGBColorSpace, Texture } from 'three';

export type Motif = 'stripes' | 'diagonal' | 'ring' | 'halves' | 'chevron' | 'bars' | 'cross' | 'quarters' | 'border';
type Rgb = [number, number, number];
const rgb = (hex: string): Rgb => { const n = parseInt((hex || '#888888').replace('#', '').padEnd(6, '8').slice(0, 6), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const WHITE: Rgb = [242, 240, 234];

/** Welche Farbe an der Stelle (u, v), beide 0–1: 0 = Vereinsfarbe, 1 = Zweitfarbe, 2 = Weiß. */
export function motifAt(m: Motif, u: number, v: number): 0 | 1 | 2 {
  switch (m) {
    case 'stripes': return Math.floor(u * 7) % 2 ? 1 : 0;
    case 'bars': return Math.floor(v * 3) === 1 ? 1 : 0;
    case 'diagonal': return Math.floor((u + v) * 4) % 2 ? 1 : 0;
    case 'halves': return v > 0.5 ? 0 : 1;
    case 'chevron': return Math.floor((Math.abs(u - 0.5) * 1.4 + v) * 5) % 2 ? 1 : 0;
    case 'cross': return Math.abs(u - 0.38) < 0.08 || Math.abs(v - 0.5) < 0.12 ? 1 : 0;
    case 'quarters': return (u < 0.5) !== (v < 0.5) ? 1 : 0;
    case 'border': return u < 0.08 || u > 0.92 || v < 0.14 || v > 0.86 ? 1 : Math.abs(v - 0.5) < 0.09 ? 2 : 0;
    case 'ring': {
      const d = Math.hypot((u - 0.5) * 2, (v - 0.5) * 1.2);
      // Rundes Feld, senkrecht geteilt, mit weißem Rand – kein Abbild einer Landesflagge
      return d < 0.36 ? (u < 0.5 ? 1 : 0) : d < 0.46 ? 2 : 0;
    }
  }
}

function make(w: number, h: number, px: (x: number, y: number) => Rgb | null, smooth = false): Texture {
  const d = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const c = px(x, y), i = (y * w + x) * 4;
    if (c) { d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255; }
  }
  const t = new DataTexture(d, w, h, RGBAFormat);
  t.colorSpace = SRGBColorSpace;
  t.magFilter = smooth ? LinearFilter : NearestFilter; t.minFilter = LinearFilter;
  t.needsUpdate = true;
  return t;
}
const pal = (home: string, alt: string): Rgb[] => [rgb(home), rgb(alt), WHITE];

/** Motiv als Bild (v = 0 unten). Mit `gaps` bleiben Streifen frei (Folienbahnen). */
export function motifTexture(m: Motif, home: string, alt: string, w = 64, h = 32, gaps = false): Texture {
  const p = pal(home, alt);
  return make(w, h, (x, y) => {
    if (gaps && Math.floor((x / w) * 14) % 2) return null;
    return p[motifAt(m, (x + 0.5) / w, (y + 0.5) / h)];
  });
}

/** Schal: Strickschal in Blockstreifen mit Fransen-Enden, oder bedruckt (Mittelfeld mit Rand). */
export function scarfTexture(kind: 'knit' | 'printed', home: string, alt: string): Texture {
  const p = pal(home, alt);
  return make(32, 4, (x, y) => {
    if (kind === 'knit') return p[Math.floor(x / 4) % 2];
    return x < 3 || x > 28 ? p[1] : y === 0 || y === 3 ? p[1] : x > 12 && x < 19 ? p[2] : p[0];
  });
}

/** Zaunfahnen: mehrere Motive übereinander in einem Bild (Zeile k = Motiv k), Rand in Zweitfarbe. */
export const BANNER_MOTIFS: Motif[] = ['border', 'bars', 'stripes', 'diagonal', 'quarters', 'ring'];
export function bannerAtlas(home: string, alt: string): Texture {
  const p = pal(home, alt), w = 64, rows = BANNER_MOTIFS.length, rh = 16;
  return make(w, rows * rh, (x, y) => {
    const k = Math.floor(y / rh), v = (y % rh + 0.5) / rh;
    return p[motifAt(BANNER_MOTIFS[k], (x + 0.5) / w, v)];
  });
}

/** Weicher runder Fleck (Rauch, Glut, Papier). */
export function softDot(): Texture {
  const t = make(32, 32, () => [255, 255, 255], true);
  const d = (t as DataTexture).image.data as Uint8Array;
  for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
    const r = Math.hypot(x - 15.5, y - 15.5) / 16;
    d[(y * 32 + x) * 4 + 3] = Math.round(Math.max(0, 1 - r) ** 1.6 * 255);
  }
  t.needsUpdate = true;
  return t;
}
