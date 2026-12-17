// =============================================================================
// STADION IN FOTOQUALITÄT – MATERIALIEN (Probe 12/2026). Physikalisch
// gerechnete Oberflächen ohne Bilddateien: Farbe, Rauheit und Normalen werden
// beim Start aus nahtlosem Rauschen gerechnet (Beton mit Poren, Wolken und
// Schalungsfugen; verzinkter Stahl mit Zinkblumen; Trapezblech mit Rippen;
// Kunststoff-Sitzschalen). Textur-Koordinaten sind Meter (geo.ts `boxUV`):
// `repeat` = 1 / Kachelgröße in Metern.
// =============================================================================
import {
  DataTexture, LinearSRGBColorSpace, MeshPhysicalMaterial, MeshStandardMaterial, RepeatWrapping, RGBAFormat,
  SRGBColorSpace, UnsignedByteType, LinearMipmapLinearFilter, LinearFilter, Color, Vector2, type Material,
} from 'three';

/** Fester Zufall, damit jedes Bild gleich aussieht. */
function rng(seed: number) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

/** Nahtloses Wertrauschen auf einem Gitter der Größe `cells` (wiederholt sich an den Rändern). */
function lattice(cells: number, seed: number) {
  const r = rng(seed), g = new Float32Array(cells * cells);
  for (let i = 0; i < g.length; i++) g[i] = r();
  return (u: number, v: number) => {
    const x = u * cells, y = v * cells, x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0;
    const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    const at = (i: number, j: number) => g[(((j % cells) + cells) % cells) * cells + (((i % cells) + cells) % cells)];
    const a = at(x0, y0), b = at(x0 + 1, y0), c = at(x0, y0 + 1), d = at(x0 + 1, y0 + 1);
    return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
  };
}
/** Mehrere Lagen Rauschen (grob bis fein), Ergebnis 0–1. */
function fbm(base: number, octaves: number, seed: number) {
  const ls = Array.from({ length: octaves }, (_, i) => lattice(base << i, seed + i * 101));
  return (u: number, v: number) => { let s = 0, a = 0.5, n = 0; for (const l of ls) { s += l(u, v) * a; n += a; a *= 0.5; } return s / n; };
}

export interface Maps { color: DataTexture; rough: DataTexture; normal: DataTexture }
/** Drei Bilder aus einer Funktion je Bildpunkt: Farbe (0–1 rgb), Rauheit, Höhe (für die Normalen). */
function bake(size: number, fn: (u: number, v: number) => { c: [number, number, number]; r: number; h: number }, normalStrength: number): Maps {
  const col = new Uint8Array(size * size * 4), rou = new Uint8Array(size * size * 4), nor = new Uint8Array(size * size * 4);
  const hgt = new Float32Array(size * size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const o = fn(x / size, y / size), i = y * size + x;
    col[i * 4] = clamp8(o.c[0]); col[i * 4 + 1] = clamp8(o.c[1]); col[i * 4 + 2] = clamp8(o.c[2]); col[i * 4 + 3] = 255;
    // Rauheit im Grün-Kanal (wie three es liest)
    rou[i * 4] = 255; rou[i * 4 + 1] = clamp8(o.r); rou[i * 4 + 2] = 255; rou[i * 4 + 3] = 255;
    hgt[i] = o.h;
  }
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const h = (dx: number, dy: number) => hgt[((y + dy + size) % size) * size + ((x + dx + size) % size)];
    const nx = (h(-1, 0) - h(1, 0)) * normalStrength, ny = (h(0, -1) - h(0, 1)) * normalStrength;
    const l = Math.hypot(nx, ny, 1), i = (y * size + x) * 4;
    nor[i] = clamp8((nx / l) * 0.5 + 0.5); nor[i + 1] = clamp8((ny / l) * 0.5 + 0.5); nor[i + 2] = clamp8((1 / l) * 0.5 + 0.5); nor[i + 3] = 255;
  }
  return { color: tex(col, size, true), rough: tex(rou, size, false), normal: tex(nor, size, false) };
}
const clamp8 = (v: number) => Math.max(0, Math.min(255, Math.round(v * 255)));
function tex(data: Uint8Array, size: number, srgb: boolean): DataTexture {
  const t = new DataTexture(data, size, size, RGBAFormat, UnsignedByteType);
  t.wrapS = t.wrapT = RepeatWrapping;
  t.colorSpace = srgb ? SRGBColorSpace : LinearSRGBColorSpace;
  t.generateMipmaps = true; t.minFilter = LinearMipmapLinearFilter; t.magFilter = LinearFilter;
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
}
export function setRepeat(m: Maps, metres: number) { for (const t of [m.color, m.rough, m.normal]) t.repeat.set(1 / metres, 1 / metres); }

/** Sichtbeton: Kachel 4 m, Wolken vom Wetter, Poren, Schalungsfugen alle 2 m (waagerecht) bzw. 1 m (senkrecht leicht). */
export function concrete(size: number, seed: number, tone: number): Maps {
  const big = fbm(3, 3, seed), mid = fbm(12, 3, seed + 7), fine = fbm(64, 3, seed + 13), pores = lattice(256, seed + 29);
  return bake(size, (u, v) => {
    const b = big(u, v), m = mid(u, v), f = fine(u, v), p = pores(u, v);
    const pore = p > 0.93 ? (p - 0.93) * 5 : 0;
    // Fuge der Schalung: dünne, leicht dunklere Linie
    const jv = Math.abs(((v * 2) % 1) - 0.5) > 0.497 ? 1 : 0, ju = Math.abs(((u * 4) % 1) - 0.5) > 0.4985 ? 0.5 : 0;
    const k = tone * (0.86 + (b - 0.5) * 0.22 + (m - 0.5) * 0.1 + (f - 0.5) * 0.08 - pore * 0.25 - (jv + ju) * 0.07);
    return { c: [k * 0.985, k, k * 1.01], r: 0.82 + (f - 0.5) * 0.18 + pore * 0.1, h: f * 0.6 + m * 0.4 - pore * 1.2 - (jv + ju) * 0.6 };
  }, 1.1);
}
/** Verzinkter Stahl: hell, metallisch, Zinkblumen als Flecken in der Rauheit. */
export function galvanized(size: number, seed: number): Maps {
  const sp = fbm(24, 2, seed), fine = fbm(96, 2, seed + 3), streak = fbm(4, 3, seed + 9);
  return bake(size, (u, v) => {
    const s = sp(u, v), f = fine(u, v), st = streak(u * 0.2, v);
    const k = 0.72 + (s - 0.5) * 0.05 + (f - 0.5) * 0.03 - (st - 0.5) * 0.03;
    return { c: [k * 0.98, k, k * 1.02], r: 0.42 + (s - 0.5) * 0.14 + (f - 0.5) * 0.05, h: f * 0.3 };
  }, 0.8);
}
/** Trapezblech: Rippen in u (Teilung 0,25 m bei Kachel 1 m), feine Walzspuren. */
export function sheet(size: number, seed: number): Maps {
  const fine = fbm(64, 2, seed), dirt = fbm(4, 3, seed + 5);
  return bake(size, (u, v) => {
    const ph = (u * 4) % 1;
    // trapezförmiges Profil: Obergurt, Flanke, Untergurt
    const h = ph < 0.3 ? 1 : ph < 0.45 ? 1 - (ph - 0.3) / 0.15 : ph < 0.8 ? 0 : (ph - 0.8) / 0.2;
    const d = dirt(u, v), f = fine(u, v);
    const k = 0.74 + (d - 0.5) * 0.08 + (f - 0.5) * 0.03;
    return { c: [k * 0.98, k, k * 1.02], r: 0.42 + (d - 0.5) * 0.15, h: h * 6 + f * 0.2 };
  }, 1.4);
}
/** Gründach (Wunsch Pascal 17.12.2026: „Gras, nicht nur grüne Fläche“): Wiese mit Flecken aus
 *  hellem und dunklem Gras, trockenen Halmen, Sedum und Blüten; Relief aus Grasbüscheln. Kachel ≈ 12 m. */
export function meadow(size: number, seed: number): Maps {
  const big = fbm(2, 3, seed), mid = fbm(8, 3, seed + 3), tuft = fbm(48, 2, seed + 5), blade = lattice(256, seed + 9), dry = fbm(5, 3, seed + 17), fl = lattice(320, seed + 23);
  return bake(size, (u, v) => {
    const b = big(u, v), m = mid(u, v), t = tuft(u, v), bl = blade(u, v), d = dry(u, v), f = fl(u, v);
    // Grundton: sattes Gras ↔ helles Gelbgrün ↔ trockene Halme
    const lush = Math.max(0, Math.min(1, (b - 0.35) * 2.2)), straw = Math.max(0, Math.min(1, (d - 0.66) * 4));
    let r = 0.37 + lush * 0.02 + straw * 0.22, g = 0.46 + lush * 0.06 + straw * 0.06, bb = 0.27 + straw * 0.06;
    const shade = 0.8 + (m - 0.5) * 0.25 + (t - 0.5) * 0.35 + (bl - 0.5) * 0.2;
    r *= shade; g *= shade; bb *= shade;
    // vereinzelte Blüten (weiß, gelb, violett)
    if (f > 0.985) { const k = (f - 0.985) * 66; [r, g, bb] = k < 0.33 ? [0.95, 0.94, 0.9] : k < 0.66 ? [0.92, 0.8, 0.3] : [0.62, 0.5, 0.78]; }
    return { c: [r * 1.15, g * 1.15, bb * 1.15], r: 0.9, h: t * 0.9 + bl * 0.5 + m * 0.3 };
  }, 2.2);
}
/** Kunststoff der Sitzschalen: kaum Muster, leichte Rauheitswolken. */
export function plastic(size: number, seed: number): Maps {
  const f = fbm(16, 3, seed);
  return bake(size, (u, v) => { const n = f(u, v); return { c: [1, 1, 1], r: 0.38 + (n - 0.5) * 0.12, h: n * 0.2 }; }, 0.5);
}

export type HiMat = 'concrete' | 'concreteDark' | 'precast' | 'steel' | 'steelDark' | 'sheet' | 'cladding' | 'seat' | 'seatLeg' | 'floor';

/** Alle Materialien der Probe; `seatColor` = Vereinsfarbe der Sitze. */
export function makeMaterials(seatColor = '#24417a', size = 512): Record<HiMat, Material> {
  const con = concrete(size * 2, 11, 0.6), conD = concrete(size, 17, 0.45), pre = concrete(size, 23, 0.66);
  setRepeat(con, 4); setRepeat(conD, 4); setRepeat(pre, 3);
  const gal = galvanized(size, 31); setRepeat(gal, 2);
  const sh = sheet(size, 37); setRepeat(sh, 1);
  const cl = sheet(size, 41); setRepeat(cl, 1.6);
  const pl = plastic(256, 43); setRepeat(pl, 0.5);
  const std = (m: Maps, extra: Partial<MeshStandardMaterial> = {}) => {
    const mat = new MeshStandardMaterial({ map: m.color, roughnessMap: m.rough, normalMap: m.normal, roughness: 1, metalness: 0 });
    Object.assign(mat, extra);
    return mat;
  };
  const seat = new MeshPhysicalMaterial({
    color: new Color(seatColor), roughnessMap: pl.rough, normalMap: pl.normal, roughness: 1, metalness: 0,
    clearcoat: 0.35, clearcoatRoughness: 0.35, sheen: 0.2, sheenColor: new Color('#9fb4e0'),
  });
  seat.normalScale = new Vector2(0.4, 0.4);
  return {
    concrete: std(con),
    concreteDark: std(conD),
    precast: std(pre),
    steel: std(gal, { metalness: 0.55, color: new Color('#e2e5e8') } as Partial<MeshStandardMaterial>),
    steelDark: std(gal, { metalness: 0.5, color: new Color('#b4b9be') } as Partial<MeshStandardMaterial>),
    sheet: std(gal, { metalness: 0.5, color: new Color('#d9dde1'), side: 2 } as Partial<MeshStandardMaterial>),
    cladding: std(cl, { metalness: 0.55, color: new Color('#c9cdd1') } as Partial<MeshStandardMaterial>),
    seat,
    seatLeg: new MeshStandardMaterial({ color: '#5b6066', metalness: 0.8, roughness: 0.4 }),
    floor: new MeshStandardMaterial({ color: '#e6e7e8', roughness: 0.95, metalness: 0 }),
  };
}
