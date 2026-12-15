// =============================================================================
// Trikot-Renderer — EIN gemeinsamer WebGL-Kontext für alle Trikots
// =============================================================================
// Browser erlauben nur ~16 WebGL-Kontexte; deshalb rendert ein einziger Offscreen-Kontext jedes
// Trikot (Kit + Wappen) und kopiert das Ergebnis in ein 2D-Canvas. Diese Kopien liegen in einem
// LRU-Zwischenspeicher je Trikot-Schlüssel + Wappen + Pixelgröße (Grenze `CACHE_BYTES`).
// Vorlagen: images/kits/<schnitt>_{shade,mask,mask2}.webp (1024², aus dem Godot-Studio).
// Ohne WebGL liefert `kitCanvas` null → KitImage zeigt das alte Vektor-Trikot (JerseySVG).
// =============================================================================
import type { KitCut } from '../../types';
import { CUT_GEOMETRY, KIT_STYLE_INDEX } from '../../data/kitStudio';
import { hexRgb, kitKey, type KitSpec } from '../../data/kits';
import { KIT_FRAG, KIT_VERT } from './kitShader';
import { bottomShaderGeometry, BOTTOM_CUTS, type BottomCut, type BottomSpec } from '../../data/kitBottoms';
import { kitTemplate, templateGeometry } from '../../data/kitTemplates';

/** Trikot oder Hose/Stutzen (data/kitBottoms.ts) – gleicher Shader, eigene Vorlagen. */
type AnySpec = KitSpec | BottomSpec;
type AnyCut = KitCut | BottomCut;

function isBottom(cut: AnyCut): cut is BottomCut { return (BOTTOM_CUTS as string[]).includes(cut); }

/** Vorlage eines Teils: Hose/Stutzen nach Schnitt, Trikots nach Schnitt + Epoche (data/kitTemplates.ts). */
function templateOf(k: AnySpec, back = false): string {
  return isBottom(k.cut) ? k.cut : kitTemplate(k as KitSpec, back);
}

function geometryOf(tpl: string) {
  return isBottom(tpl as AnyCut) ? { ...bottomShaderGeometry(tpl as BottomCut), crest: [0, 0, 0, 0] as [number, number, number, number] }
    : tpl in CUT_GEOMETRY ? CUT_GEOMETRY[tpl as KitCut] : templateGeometry(tpl);
}

/** Höchstens so viele Bytes an fertigen Trikotbildern im Speicher (RGBA). */
const CACHE_BYTES = 48 * 1024 * 1024;
/** Wappen-Texturen im Grafikspeicher. */
const CREST_MAX = 48;
/** Glanz auf dunklen Stoffen (Standard des Studios). */
const SHEEN = 0.35;

interface CutTex { shade: WebGLTexture; mask: WebGLTexture; mask2: WebGLTexture }
interface CrestTex { tex: WebGLTexture; aspect: number }

let gl: WebGLRenderingContext | null = null;
let glCanvas: HTMLCanvasElement | null = null;
let prog: WebGLProgram | null = null;
let failed = false;
let ctxGen = 0;
const uni = new Map<string, WebGLUniformLocation | null>();
const cutTex = new Map<string, Promise<CutTex>>();
const crestTex = new Map<string, Promise<CrestTex | null>>();

/** Fertige Trikotbilder (Einfügereihenfolge = LRU). */
const cache = new Map<string, HTMLCanvasElement>();
let cacheBytes = 0;

function resetGl(): void {
  gl = null; prog = null; uni.clear(); cutTex.clear(); crestTex.clear(); ctxGen++;
}

function initGl(): WebGLRenderingContext | null {
  if (gl) return gl;
  if (failed || typeof document === 'undefined') return null;
  try {
    glCanvas = document.createElement('canvas');
    glCanvas.width = glCanvas.height = 256;
    glCanvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); resetGl(); });
    const c = glCanvas.getContext('webgl', { premultipliedAlpha: true, preserveDrawingBuffer: true, antialias: false, alpha: true });
    if (!c) { failed = true; return null; }
    const sh = (type: number, src: string) => {
      const s = c.createShader(type)!;
      c.shaderSource(s, src); c.compileShader(s);
      if (!c.getShaderParameter(s, c.COMPILE_STATUS)) throw new Error('Trikot-Shader: ' + c.getShaderInfoLog(s));
      return s;
    };
    const p = c.createProgram()!;
    c.attachShader(p, sh(c.VERTEX_SHADER, KIT_VERT));
    c.attachShader(p, sh(c.FRAGMENT_SHADER, KIT_FRAG));
    c.linkProgram(p);
    if (!c.getProgramParameter(p, c.LINK_STATUS)) throw new Error('Trikot-Shader: ' + c.getProgramInfoLog(p));
    c.useProgram(p);
    const buf = c.createBuffer();
    c.bindBuffer(c.ARRAY_BUFFER, buf);
    c.bufferData(c.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), c.STATIC_DRAW);
    const loc = c.getAttribLocation(p, 'a_pos');
    c.enableVertexAttribArray(loc);
    c.vertexAttribPointer(loc, 2, c.FLOAT, false, 0, 0);
    c.pixelStorei(c.UNPACK_COLORSPACE_CONVERSION_WEBGL, c.NONE);
    gl = c; prog = p;
    return c;
  } catch (e) {
    // eslint-disable-next-line no-console
    console.warn('Trikot-Renderer ohne WebGL – Rückfall auf Vektor-Trikots.', e);
    failed = true;
    return null;
  }
}

function u(name: string): WebGLUniformLocation | null {
  if (!uni.has(name)) uni.set(name, gl!.getUniformLocation(prog!, name));
  return uni.get(name)!;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Bild fehlt: ' + src.slice(0, 80)));
    img.src = src;
  });
}

function upload(src: TexImageSource, format: number, premult: boolean): WebGLTexture {
  const c = gl!;
  const t = c.createTexture()!;
  c.bindTexture(c.TEXTURE_2D, t);
  c.pixelStorei(c.UNPACK_PREMULTIPLY_ALPHA_WEBGL, premult);
  c.texImage2D(c.TEXTURE_2D, 0, format, format, c.UNSIGNED_BYTE, src);
  c.generateMipmap(c.TEXTURE_2D);
  c.texParameteri(c.TEXTURE_2D, c.TEXTURE_MIN_FILTER, c.LINEAR_MIPMAP_LINEAR);
  c.texParameteri(c.TEXTURE_2D, c.TEXTURE_MAG_FILTER, c.LINEAR);
  c.texParameteri(c.TEXTURE_2D, c.TEXTURE_WRAP_S, c.CLAMP_TO_EDGE);
  c.texParameteri(c.TEXTURE_2D, c.TEXTURE_WRAP_T, c.CLAMP_TO_EDGE);
  return t;
}

/** Adresse einer Schnitt-Vorlage (für Vorladen/Tests). */
export function kitTemplateUrl(cut: string, part: 'shade' | 'mask' | 'mask2'): string {
  return `assets/kits/${cut}_${part}.webp`;
}

function ensureCut(cut: string): Promise<CutTex> {
  let p = cutTex.get(cut);
  if (!p) {
    const gen = ctxGen;
    p = Promise.all((['shade', 'mask', 'mask2'] as const).map((k) => loadImage(kitTemplateUrl(cut, k)))).then(([s, m, m2]) => {
      if (gen !== ctxGen || !gl) throw new Error('Kontext verloren');
      return { shade: upload(s, gl.LUMINANCE, false), mask: upload(m, gl.RGBA, false), mask2: upload(m2, gl.LUMINANCE, false) };
    });
    p.catch(() => cutTex.delete(cut));
    cutTex.set(cut, p);
  }
  return p;
}

/** Wappen: sichtbaren Bereich ausschneiden, in ein 256²-Bild strecken (Mipmaps), Seitenverhältnis merken. */
function ensureCrest(src: string): Promise<CrestTex | null> {
  let p = crestTex.get(src);
  if (!p) {
    const gen = ctxGen;
    p = loadImage(src).then((img) => {
      if (gen !== ctxGen || !gl) return null;
      const w = img.naturalWidth || 256, h = img.naturalHeight || 256;
      const sc = Math.min(1, 512 / Math.max(w, h));
      const cw = Math.max(1, Math.round(w * sc)), ch = Math.max(1, Math.round(h * sc));
      const a = document.createElement('canvas'); a.width = cw; a.height = ch;
      const ax = a.getContext('2d', { willReadFrequently: true })!;
      ax.drawImage(img, 0, 0, cw, ch);
      let l = 0, t = 0, r = cw - 1, b = ch - 1;
      try {
        const d = ax.getImageData(0, 0, cw, ch).data;
        l = cw; t = ch; r = -1; b = -1;
        for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
          if (d[(y * cw + x) * 4 + 3] > 12) { if (x < l) l = x; if (x > r) r = x; if (y < t) t = y; if (y > b) b = y; }
        }
        if (r < 0) return null;
      } catch { /* fremde Herkunft: ganzes Bild */ }
      const bw = r - l + 1, bh = b - t + 1;
      const o = document.createElement('canvas'); o.width = o.height = 256;
      const ox = o.getContext('2d')!;
      ox.imageSmoothingQuality = 'high';
      ox.drawImage(a, l, t, bw, bh, 0, 0, 256, 256);
      return { tex: upload(o, gl.RGBA, true), aspect: bw / bh };
    }).catch(() => null);
    crestTex.set(src, p);
    if (crestTex.size > CREST_MAX) {
      const [old, op] = crestTex.entries().next().value as [string, Promise<CrestTex | null>];
      crestTex.delete(old);
      const g0 = ctxGen;
      op.then((c) => { if (c && gl && g0 === ctxGen) gl.deleteTexture(c.tex); });
    }
  } else {
    crestTex.delete(src); crestTex.set(src, p);
  }
  return p;
}

function setRgb(name: string, hex: string): void {
  const [r, g, b] = hexRgb(hex);
  gl!.uniform3f(u(name), r / 255, g / 255, b / 255);
}

function draw(k: AnySpec, tpl: string, cut: CutTex, crest: CrestTex | null, px: number): HTMLCanvasElement {
  const c = gl!;
  const geo = geometryOf(tpl);
  if (glCanvas!.width !== px) { glCanvas!.width = px; glCanvas!.height = px; }
  c.viewport(0, 0, px, px);
  c.clearColor(0, 0, 0, 0);
  c.clear(c.COLOR_BUFFER_BIT);
  const bind = (unit: number, t: WebGLTexture, name: string) => {
    c.activeTexture(c.TEXTURE0 + unit); c.bindTexture(c.TEXTURE_2D, t); c.uniform1i(u(name), unit);
  };
  bind(0, cut.shade, 'shade_tex'); bind(1, cut.mask, 'mask_tex'); bind(2, cut.mask2, 'mask2_tex');
  c.uniform1i(u('has_crest'), crest ? 1 : 0);
  if (crest) {
    bind(3, crest.tex, 'crest_tex');
    let [x, y, w, h] = geo.crest;
    if (crest.aspect > w / h) { const nh = w / crest.aspect; y += (h - nh) / 2; h = nh; } else { const nw = h * crest.aspect; x += (w - nw) / 2; w = nw; }
    c.uniform4f(u('crest_rect'), x, y, w, h);
  }
  c.uniform1f(u('center'), geo.center);
  c.uniform1f(u('body_half'), geo.bodyHalf);
  c.uniform1f(u('top'), geo.top);
  c.uniform1f(u('hem'), geo.hem);
  setRgb('c1', k.primary); setRgb('c2', k.secondary); setRgb('c3', k.accent);
  setRgb('col_collar', k.collar); setRgb('col_cuff', k.cuff); setRgb('col_sleeve', k.sleeve);
  c.uniform1i(u('sleeve_own'), k.sleeveOwn ? 1 : 0);
  c.uniform1i(u('sleeve_plain'), k.sleevePlain ? 1 : 0);
  c.uniform1i(u('sleeve_swap'), k.sleeveSwap ? 1 : 0);
  c.uniform1i(u('u_pattern'), KIT_STYLE_INDEX[k.style] ?? 0);
  c.uniform1f(u('p_count'), k.count);
  c.uniform1f(u('p_width'), k.width);
  c.uniform1f(u('p_angle'), k.angle);
  c.uniform1f(u('p_offset'), k.offset);
  c.uniform1f(u('p_amp'), k.wave);
  c.uniform1i(u('p_flip'), k.flip ? 1 : 0);
  c.uniform1f(u('sheen'), SHEEN);
  c.drawArrays(c.TRIANGLE_STRIP, 0, 4);
  const out = document.createElement('canvas');
  out.width = out.height = px;
  out.getContext('2d')!.drawImage(glCanvas!, 0, 0);
  return out;
}

function remember(key: string, cv: HTMLCanvasElement): void {
  cache.set(key, cv);
  cacheBytes += cv.width * cv.height * 4;
  while (cacheBytes > CACHE_BYTES && cache.size > 1) {
    const [k0, c0] = cache.entries().next().value as [string, HTMLCanvasElement];
    cache.delete(k0);
    cacheBytes -= c0.width * c0.height * 4;
  }
}

/** Pixelgröße (Stufen, damit gleiche Trikots in ähnlicher Größe denselben Speicher nutzen). */
export function kitPixels(cssSize: number, scale = 1.3): number {
  const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
  const want = cssSize * dpr * scale;
  for (const s of [48, 64, 96, 128, 192, 256, 384, 512, 768]) if (s >= want) return s;
  return 1024;
}

/** Bereits fertiges Bild (ohne Warten), sonst undefined. */
export function cachedKit(k: AnySpec, crest: string | null, px: number, back = false): HTMLCanvasElement | undefined {
  const key = `${kitKey(k as KitSpec)}|${templateOf(k, back)}|${px}|${crest ?? ''}`;
  const hit = cache.get(key);
  if (hit) { cache.delete(key); cache.set(key, hit); }
  return hit;
}

/**
 * Trikot als Bild (2D-Canvas px × px). `live` = nicht zwischenspeichern (Editor beim Ziehen).
 * null = kein WebGL (Rückfall auf JerseySVG).
 */
export async function kitCanvas(k: AnySpec, crest: string | null, px: number, live = false, back = false): Promise<HTMLCanvasElement | null> {
  const tpl = templateOf(k, back);
  const key = `${kitKey(k as KitSpec)}|${tpl}|${px}|${crest ?? ''}`;
  const hit = cachedKit(k, crest, px, back);
  if (hit) return hit;
  if (!initGl()) return null;
  try {
    const [ct, cr] = await Promise.all([ensureCut(tpl), crest ? ensureCrest(crest) : Promise.resolve(null)]);
    if (!gl) return null;
    const cv = draw(k, tpl, ct, cr, px);
    if (!live) remember(key, cv);
    return cv;
  } catch (e) {
    // eslint-disable-next-line no-console
    console.warn('Trikot konnte nicht gerendert werden.', e);
    return null;
  }
}

/** Vorlagen aller Schnitte im Leerlauf laden (Spielstart, shell/warmImages.ts) – das erste Trikot erscheint dann sofort. */
export function preloadKitTemplates(): void {
  if (!initGl()) return;
  for (const c of ['crew', 'vneck', 'polo'] as const) ensureCut(kitTemplate({ cut: c })).catch(() => undefined);
  for (const c of BOTTOM_CUTS) ensureCut(c).catch(() => undefined);
}

/** Ob WebGL verfügbar ist (nach dem ersten Versuch). */
export function kitWebglOk(): boolean { return !!initGl(); }

/** Speicher leeren (Tests/Messung). */
export function clearKitCache(): void { cache.clear(); cacheBytes = 0; }
