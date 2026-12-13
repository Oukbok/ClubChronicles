// =============================================================================
// Trikot als flache Textur für 3D-Spieler (Wunsch Pascal 12/2026, Trikot-Baukasten)
// =============================================================================
// Die Spielerfiguren (Torszene, src/match3d/ in der 3D-Probe; Puppe in kit3d/mannequin.ts) haben auf
// dem Hemd eine zweite, flache UV „kit“ (scripts/match3d/build_tripo.py):
//   linke Hälfte = Brust von vorn, rechte Hälfte = Rücken von hinten (beide lesbar),
//   waagerecht ±0,27 m um die Körpermitte, senkrecht Kragen (oben, Zeile 0) bis Saum (unten).
//   Ärmel liegen außerhalb und nehmen die Farbe der äußersten Spalte an.
// Das Muster kommt aus demselben Shader wie die 2D-Trikots (components/kit/kitShader.ts), so sehen
// alle 21 Muster gleich aus. Darüber zeichnet ein 2D-Canvas Kragen, Zierde des Ausrüsters, Wappen,
// Ausrüsterzeichen, Brustsponsor, Name und Nummer im Stil der Epoche und eine feine Stoffstruktur.
// =============================================================================
import { CUT_GEOMETRY, KIT_STYLE_INDEX } from '../data/kitStudio';
import { hexRgb, luma, mixHex, type KitSpec } from '../data/kits';
import { nameOnBack, type KitBuild, type OutfitterMark } from '../data/kitEra';
import { KIT_PATTERN_GLSL, KIT_VERT } from '../components/kit/kitShader';

/** Breite der Fläche in Metern (je Hälfte) und gedachte Rumpfbreite – daraus der Maßstab des Musters. */
export const KIT_SPAN_M = 0.54;
const TORSO_M = 0.38;
/** Ab hier (Anteil der halben Breite, 0 = Mitte, 0,5 = Rand) beginnen die Ärmel. */
const SLEEVE_FROM = 0.43;

const FLAT_FRAG = KIT_PATTERN_GLSL + `
uniform float k_span;
uniform float sleeve_from;
void main() {
  vec2 c = v_uv;
  bool back = c.x >= 0.5;
  float q = back ? (c.x - 0.5) * 2.0 : c.x * 2.0;
  float bx = back ? (0.5 - q) : (q - 0.5);
  vec2 uv = vec2(center + bx * k_span, top + c.y * (hem - top));
  vec3 col = pattern_color(uv, false);
  float side = smoothstep(sleeve_from, sleeve_from + 0.02, abs(bx));
  vec3 sl = col;
  if (sleeve_swap) { sl = pattern_color(vec2(center - bx * k_span, uv.y), false); }
  if (sleeve_plain) { sl = c1; }
  if (sleeve_own) { sl = col_sleeve; }
  col = mix(col, sl, side);
  gl_FragColor = vec4(col, 1.0);
}`;

let gl: WebGLRenderingContext | null = null;
let glCanvas: HTMLCanvasElement | null = null;
let prog: WebGLProgram | null = null;
let failed = false;
const uni = new Map<string, WebGLUniformLocation | null>();

function initGl(): WebGLRenderingContext | null {
  if (gl) return gl;
  if (failed || typeof document === 'undefined') return null;
  try {
    glCanvas = document.createElement('canvas');
    glCanvas.width = 1024; glCanvas.height = 512;
    glCanvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); gl = null; prog = null; uni.clear(); });
    const c = glCanvas.getContext('webgl', { preserveDrawingBuffer: true, antialias: false, alpha: false });
    if (!c) { failed = true; return null; }
    const sh = (type: number, src: string) => {
      const s = c.createShader(type)!;
      c.shaderSource(s, src); c.compileShader(s);
      if (!c.getShaderParameter(s, c.COMPILE_STATUS)) throw new Error('Trikot-Fläche: ' + c.getShaderInfoLog(s));
      return s;
    };
    const p = c.createProgram()!;
    c.attachShader(p, sh(c.VERTEX_SHADER, KIT_VERT));
    c.attachShader(p, sh(c.FRAGMENT_SHADER, FLAT_FRAG));
    c.linkProgram(p);
    if (!c.getProgramParameter(p, c.LINK_STATUS)) throw new Error('Trikot-Fläche: ' + c.getProgramInfoLog(p));
    c.useProgram(p);
    const buf = c.createBuffer();
    c.bindBuffer(c.ARRAY_BUFFER, buf);
    c.bufferData(c.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), c.STATIC_DRAW);
    const loc = c.getAttribLocation(p, 'a_pos');
    c.enableVertexAttribArray(loc);
    c.vertexAttribPointer(loc, 2, c.FLOAT, false, 0, 0);
    gl = c; prog = p;
    return c;
  } catch (e) {
    // eslint-disable-next-line no-console
    console.warn('Trikot-Fläche ohne WebGL – nur Grundfarbe.', e);
    failed = true;
    return null;
  }
}

function u(name: string): WebGLUniformLocation | null {
  if (!uni.has(name)) uni.set(name, gl!.getUniformLocation(prog!, name));
  return uni.get(name)!;
}
function setRgb(name: string, hex: string): void {
  const [r, g, b] = hexRgb(hex);
  gl!.uniform3f(u(name), r / 255, g / 255, b / 255);
}

/** Muster auf die flache Fläche (WebGL); ohne WebGL nur die Grundfarbe. */
function paintPattern(x: CanvasRenderingContext2D, k: KitSpec, W: number, H: number): void {
  const c = initGl();
  if (!c) { x.fillStyle = k.primary; x.fillRect(0, 0, W, H); return; }
  const geo = CUT_GEOMETRY[k.cut];
  if (glCanvas!.width !== W || glCanvas!.height !== H) { glCanvas!.width = W; glCanvas!.height = H; }
  c.viewport(0, 0, W, H);
  c.uniform1f(u('center'), geo.center);
  c.uniform1f(u('body_half'), geo.bodyHalf);
  c.uniform1f(u('top'), geo.top);
  c.uniform1f(u('hem'), geo.hem);
  c.uniform1f(u('k_span'), geo.bodyHalf * 2 * (KIT_SPAN_M / TORSO_M));
  c.uniform1f(u('sleeve_from'), SLEEVE_FROM);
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
  c.drawArrays(c.TRIANGLE_STRIP, 0, 4);
  x.drawImage(glCanvas!, 0, 0, W, H);
}

// ---------------------------------------------------------------------------
// Zeichnen auf der Fläche (Koordinaten je Hälfte: bx −0,5…0,5 quer, y 0…1 Kragen → Saum)
// ---------------------------------------------------------------------------
interface Half { x: CanvasRenderingContext2D; ox: number; w: number; h: number }
const px = (s: Half, bx: number) => s.ox + (bx + 0.5) * s.w;
const py = (s: Half, y: number) => y * s.h;

/** Halsausschnitt (Mitte oben): halbe Breite und Tiefe in Flächenanteilen. */
const NECK_HALF = 0.14;

function drawCollar(s: Half, b: KitBuild, back: boolean): void {
  const { x } = s, k = b.kit;
  const col = k.collar, lw = s.h * (k.cut === 'polo' ? 0.034 : 0.02);
  x.save();
  x.strokeStyle = col; x.fillStyle = col; x.lineCap = 'round'; x.lineJoin = 'round';
  if (back) {
    // Kragen hinten: flacher Bogen, Polokragen breiter
    x.lineWidth = lw * (k.cut === 'polo' ? 1.6 : 1);
    x.beginPath(); x.moveTo(px(s, -NECK_HALF), py(s, 0.005));
    x.quadraticCurveTo(px(s, 0), py(s, 0.04), px(s, NECK_HALF), py(s, 0.005)); x.stroke();
  } else if (k.cut === 'vneck') {
    x.lineWidth = lw;
    x.beginPath(); x.moveTo(px(s, -NECK_HALF), py(s, 0.0)); x.lineTo(px(s, 0), py(s, 0.16)); x.lineTo(px(s, NECK_HALF), py(s, 0.0)); x.stroke();
  } else if (k.cut === 'polo') {
    // Polokragen: zwei Spitzen + Knopfleiste
    x.lineWidth = lw * 0.6;
    x.beginPath();
    x.moveTo(px(s, -NECK_HALF), py(s, 0.0)); x.lineTo(px(s, -0.015), py(s, 0.1)); x.lineTo(px(s, -0.09), py(s, 0.12)); x.closePath(); x.fill();
    x.beginPath();
    x.moveTo(px(s, NECK_HALF), py(s, 0.0)); x.lineTo(px(s, 0.015), py(s, 0.1)); x.lineTo(px(s, 0.09), py(s, 0.12)); x.closePath(); x.fill();
    x.fillRect(px(s, -0.022), py(s, 0.06), s.w * 0.044, s.h * 0.14);
    x.fillStyle = mixHex(col, luma(col) > 0.5 ? '#000000' : '#ffffff', 0.35);
    for (const yy of [0.1, 0.16]) { x.beginPath(); x.arc(px(s, 0), py(s, yy), s.w * 0.008, 0, Math.PI * 2); x.fill(); }
  } else {
    x.lineWidth = lw;
    x.beginPath(); x.moveTo(px(s, -NECK_HALF), py(s, 0.0));
    x.quadraticCurveTo(px(s, 0), py(s, 0.13), px(s, NECK_HALF), py(s, 0.0)); x.stroke();
  }
  x.restore();
}

function drawTrim(s: Half, b: KitBuild): void {
  const { x } = s, k = b.kit;
  const t = mixHex(k.collar, k.secondary, 0.25);
  x.save(); x.fillStyle = t; x.strokeStyle = t;
  if (b.trim === 'schulterband') {
    // Band über beide Schultern bis in die Ärmel (drei schmale Streifen)
    for (let i = 0; i < 3; i++) {
      const y = 0.035 + i * 0.022;
      x.fillRect(px(s, -0.5), py(s, y), s.w * (0.5 - NECK_HALF - 0.02), s.h * 0.011);
      x.fillRect(px(s, NECK_HALF + 0.02), py(s, y), s.w * (0.5 - NECK_HALF - 0.02), s.h * 0.011);
    }
  } else if (b.trim === 'seitenteil') {
    for (const sg of [-1, 1]) x.fillRect(px(s, sg > 0 ? 0.31 : -0.35), py(s, 0.18), s.w * 0.04, s.h * 0.82);
  } else if (b.trim === 'paspel') {
    // dünne Linie an den Ärmelkanten (äußerste Spalten) und unter dem Kragen
    x.fillRect(px(s, -0.5), py(s, 0.02), s.w * 0.012, s.h * 0.2);
    x.fillRect(px(s, 0.5) - s.w * 0.012, py(s, 0.02), s.w * 0.012, s.h * 0.2);
  }
  x.restore();
}

/** Zeichen des Ausrüsters (schlichte Linienformen). */
export function drawOutfitterMark(x: CanvasRenderingContext2D, mark: OutfitterMark, cx: number, cy: number, r: number, color: string): void {
  x.save();
  x.translate(cx, cy);
  x.strokeStyle = color; x.fillStyle = color; x.lineWidth = r * 0.28; x.lineCap = 'round'; x.lineJoin = 'round';
  x.beginPath();
  switch (mark) {
    case 'welle': x.moveTo(-r, 0); x.bezierCurveTo(-r * 0.5, -r, 0, r, r * 0.5, -r * 0.2); x.lineTo(r, -r * 0.5); x.stroke(); break;
    case 'pfeil': x.moveTo(-r, r * 0.5); x.lineTo(0, -r * 0.5); x.lineTo(r, r * 0.5); x.stroke(); break;
    case 'ring': x.arc(0, 0, r * 0.75, 0, Math.PI * 2); x.stroke(); break;
    case 'blatt': x.moveTo(0, r); x.quadraticCurveTo(-r, 0, 0, -r); x.quadraticCurveTo(r, 0, 0, r); x.fill(); break;
    case 'raute': x.moveTo(0, -r); x.lineTo(r * 0.7, 0); x.lineTo(0, r); x.lineTo(-r * 0.7, 0); x.closePath(); x.stroke(); break;
    case 'doppelstrich': x.moveTo(-r * 0.7, r); x.lineTo(-r * 0.1, -r); x.moveTo(r * 0.1, r); x.lineTo(r * 0.7, -r); x.stroke(); break;
    case 'halbmond': x.arc(0, 0, r * 0.8, Math.PI * 0.25, Math.PI * 1.75); x.stroke(); break;
    case 'winkel': x.moveTo(-r, -r * 0.6); x.lineTo(r * 0.2, -r * 0.6); x.lineTo(r * 0.2, r * 0.8); x.stroke(); break;
  }
  x.restore();
}

const DISPLAY = "'Sofia Sans Semi Condensed', 'Arial Narrow', sans-serif";
const UI = "Archivo, Arial, sans-serif";

/** Schrift und Kontur der Rückennummer je Stil. */
function numberFont(style: KitBuild['era']['numberStyle'], size: number): { font: string; edge: number; shadow: boolean; scaleX: number } {
  switch (style) {
    case 'block': return { font: `700 ${size}px ${UI}`, edge: 0, shadow: false, scaleX: 1 };
    case 'kontur': return { font: `700 ${size}px ${UI}`, edge: 0.05, shadow: false, scaleX: 1 };
    case 'breit': return { font: `800 ${size}px ${UI}`, edge: 0.035, shadow: true, scaleX: 1.22 };
    case 'schmal': return { font: `700 ${size * 1.08}px ${DISPLAY}`, edge: 0.04, shadow: false, scaleX: 1 };
    default: return { font: `600 ${size * 1.1}px ${DISPLAY}`, edge: 0.018, shadow: false, scaleX: 0.95 };
  }
}

function drawText(x: CanvasRenderingContext2D, text: string, cx: number, cy: number, size: number, b: KitBuild, num: boolean): void {
  const f = num ? numberFont(b.era.numberStyle, size) : { font: `600 ${size}px ${b.era.from >= 2000 ? DISPLAY : UI}`, edge: 0, shadow: false, scaleX: 1 };
  x.save();
  x.translate(cx, cy); x.scale(f.scaleX, 1);
  x.font = f.font; x.textAlign = 'center'; x.textBaseline = 'middle';
  if (f.shadow) { x.fillStyle = b.inkEdge; x.fillText(text, size * 0.04, size * 0.04); }
  if (f.edge > 0) { x.lineWidth = size * f.edge * 2; x.strokeStyle = b.inkEdge; x.lineJoin = 'round'; x.strokeText(text, 0, 0); }
  x.fillStyle = b.ink; x.fillText(text, 0, 0);
  x.restore();
}

/** Feine Stoffstruktur (sehr schwach, nur Helligkeit). */
function drawWeave(x: CanvasRenderingContext2D, b: KitBuild, W: number, H: number): void {
  const dark = luma(b.kit.primary) < 0.35;
  const ink = dark ? 'rgba(255,255,255,' : 'rgba(0,0,0,';
  x.save();
  switch (b.era.weave) {
    case 'jacquard': // eingewebte Schattenstreifen, schräg
      x.strokeStyle = ink + '0.06)'; x.lineWidth = H * 0.012;
      for (let i = -H; i < W; i += H * 0.05) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + H, H); x.stroke(); }
      break;
    case 'mesh':
      x.fillStyle = ink + '0.07)';
      for (let yy = 0; yy < H; yy += 4) for (let xx = (yy / 4) % 2 ? 2 : 0; xx < W; xx += 4) x.fillRect(xx, yy, 1.5, 1.5);
      break;
    case 'strick':
      x.fillStyle = ink + '0.05)';
      for (let yy = 0; yy < H; yy += 3) x.fillRect(0, yy, W, 1);
      break;
    case 'waben':
      x.strokeStyle = ink + '0.05)'; x.lineWidth = 1;
      for (let yy = 0; yy < H; yy += 7) for (let xx = (yy / 7) % 2 ? 4 : 0; xx < W; xx += 8) { x.beginPath(); x.arc(xx, yy, 3, 0, Math.PI * 2); x.stroke(); }
      break;
    default: break;
  }
  x.restore();
}

const crestCache = new Map<string, Promise<HTMLImageElement | null>>();
function loadCrest(src: string): Promise<HTMLImageElement | null> {
  let p = crestCache.get(src);
  if (!p) {
    p = new Promise((resolve) => {
      const img = new Image(); img.decoding = 'async';
      img.onload = () => resolve(img); img.onerror = () => resolve(null); img.src = src;
    });
    crestCache.set(src, p);
    if (crestCache.size > 64) crestCache.delete(crestCache.keys().next().value as string);
  }
  return p;
}

/** Was auf das Hemd gedruckt wird. */
export interface ShirtPrint {
  number?: number | null;
  name?: string | null;
  /** Wappen-Adresse (KitImage.crestSrcOf), null = ohne. */
  crest?: string | null;
  /** Brustsponsor als Schriftzug, null = ohne. */
  sponsor?: string | null;
}

/**
 * Hemd als flache Textur (2:1, Standard 1024 × 512). Sofort nutzbar; das Wappen wird nachgeladen –
 * wer es mit Wappen braucht, wartet auf `kitShirtCanvasAsync`.
 */
export function kitShirtCanvas(b: KitBuild, print: ShirtPrint = {}, W = 1024, crestImg?: HTMLImageElement | null): HTMLCanvasElement {
  const H = W / 2;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const x = cv.getContext('2d')!;
  paintPattern(x, b.kit, W, H);
  drawWeave(x, b, W, H);
  const front: Half = { x, ox: 0, w: W / 2, h: H };
  const back: Half = { x, ox: W / 2, w: W / 2, h: H };
  for (const s of [front, back]) drawTrim(s, b);
  drawCollar(front, b, false);
  drawCollar(back, b, true);
  // Brust: Wappen links auf dem Herzen (vom Betrachter rechts), Ausrüster gegenüber
  const crestSize = front.h * 0.13;
  if (crestImg) {
    const a = crestImg.naturalWidth / Math.max(1, crestImg.naturalHeight);
    const w = a >= 1 ? crestSize : crestSize * a, h = a >= 1 ? crestSize / a : crestSize;
    x.drawImage(crestImg, px(front, 0.2) - w / 2, py(front, 0.2) - h / 2, w, h);
  }
  drawOutfitterMark(x, b.outfitter.mark, px(front, -0.2), py(front, 0.19), front.h * 0.03, b.ink);
  if (print.sponsor) {
    const size = front.h * 0.075;
    x.save(); x.font = `700 ${size}px ${DISPLAY}`; x.textAlign = 'center'; x.textBaseline = 'middle';
    const maxW = front.w * 0.6, tw = x.measureText(print.sponsor).width;
    x.translate(px(front, 0), py(front, 0.38)); if (tw > maxW) x.scale(maxW / tw, 1);
    x.fillStyle = b.ink; x.fillText(print.sponsor, 0, 0); x.restore();
  }
  // Rücken: Name (ab Epoche) und Nummer
  if (print.number != null) {
    drawText(x, String(print.number), px(back, 0), py(back, 0.45), back.h * 0.28, b, true);
  }
  if (print.name && nameOnBack(b)) drawText(x, print.name.toLocaleUpperCase(), px(back, 0), py(back, 0.22), back.h * 0.075, b, false);
  return cv;
}

/** Wie `kitShirtCanvas`, wartet aber auf das Wappen. */
export async function kitShirtCanvasAsync(b: KitBuild, print: ShirtPrint = {}, W = 1024): Promise<HTMLCanvasElement> {
  const img = print.crest ? await loadCrest(print.crest) : null;
  return kitShirtCanvas(b, print, W, img);
}
