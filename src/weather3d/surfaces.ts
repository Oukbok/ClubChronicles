// =============================================================================
// BODEN BEI WETTER – nasser Boden (dunkler, glänzt im Flutlicht), Schnee auf
// Umfeld und Dächern, Schneedecke auf dem Spielfeld mit freigeräumten Linien,
// Lichtkegel der Flutlichtmasten in Nebel und Regen. Die Ausgangswerte der
// Materialien werden gemerkt: jeder Aufruf rechnet vom Original aus (umkehrbar).
// =============================================================================
import {
  AdditiveBlending, CanvasTexture, Color, ConeGeometry, DoubleSide, Group, Mesh, MeshStandardMaterial, PlaneGeometry, SRGBColorSpace, ShaderMaterial, Vector3,
} from 'three';
import type { SceneConditions } from './conditions';

/** Art einer Fläche: Rasen, fester Boden (Beton, Asphalt, Pflaster), Dach, Spielfeld. */
export type SurfaceKind = 'grass' | 'hard' | 'roof' | 'pitch' | 'tree';
const SNOW = new Color('#eef2f6');

interface Orig { color: Color; roughness: number }
/** Materialien an das Wetter anpassen. Spielfeld: nur Nässe (Schnee als eigene Decke, siehe `PitchSnow`). */
export function weatherSurfaces(list: [MeshStandardMaterial, SurfaceKind][], c: SceneConditions) {
  for (const [m, kind] of list) {
    const o = (m.userData.wx0 ??= { color: m.color.clone(), roughness: m.roughness }) as Orig;
    m.color.copy(o.color); m.roughness = o.roughness;
    const wet = c.wet;
    if (wet > 0) {
      const dark = kind === 'hard' ? 0.3 : kind === 'roof' ? 0.15 : 0.16;
      m.color.multiplyScalar(1 - dark * wet);
      const low = kind === 'hard' ? 0.22 : kind === 'roof' ? 0.3 : 0.5;
      m.roughness = o.roughness - (o.roughness - Math.min(o.roughness, low)) * wet * 0.85;
    }
    const snow = kind === 'pitch' ? 0 : c.snowCover * (kind === 'roof' ? 1 : kind === 'grass' ? 0.92 : kind === 'tree' ? 0.4 : 0.7);
    if (snow > 0) { m.color.lerp(SNOW, snow); m.roughness = m.roughness + (0.9 - m.roughness) * snow; }
    m.needsUpdate = false;
  }
}

/** Schneedecke auf dem Spielfeld (Länge × Breite in Metern, Feld liegt in der x-z-Ebene, Länge entlang x). Linien freigeräumt. */
export class PitchSnow {
  readonly mesh: Mesh<PlaneGeometry, MeshStandardMaterial>;
  private tex: CanvasTexture | null = null;
  constructor(private len = 105, private wid = 68, private margin = 4) {
    this.mesh = new Mesh(new PlaneGeometry(len + margin * 2, wid + margin * 2), new MeshStandardMaterial({ transparent: true, roughness: 0.92, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
    this.mesh.rotation.x = -Math.PI / 2; this.mesh.position.y = 0.03; this.mesh.receiveShadow = true;
    this.mesh.renderOrder = 1; this.mesh.visible = false;
  }
  /** Schneebild erst beim ersten Schnee zeichnen (kostet rund 0,2 s – vorher bei jedem Öffnen der Stadionseite). */
  private paint() {
    const len = this.len, wid = this.wid, margin = this.margin;
    const S = 8, cv = document.createElement('canvas');
    cv.width = Math.round((len + margin * 2) * S); cv.height = Math.round((wid + margin * 2) * S);
    const g = cv.getContext('2d')!;
    // fleckige Decke: dichte Grundfläche mit festem Rauschen, an den Rändern dünner
    const img = g.createImageData(cv.width, cv.height);
    for (let y = 0; y < cv.height; y++) for (let x = 0; x < cv.width; x++) {
      const n = noise(x / 40, y / 40) * 0.55 + noise(x / 9, y / 9) * 0.3 + noise(x / 2.5, y / 2.5) * 0.15;
      const a = Math.max(0, Math.min(1, 0.45 + (n - 0.3) * 2.4));
      const i = (y * cv.width + x) * 4;
      img.data[i] = 244; img.data[i + 1] = 247; img.data[i + 2] = 250; img.data[i + 3] = Math.round(a * 255);
    }
    g.putImageData(img, 0, 0);
    // Linien freigeräumt (breiter als die Linie selbst)
    g.globalCompositeOperation = 'destination-out';
    g.strokeStyle = '#000'; g.lineWidth = 0.9 * S; g.lineJoin = 'round';
    const X = (x: number) => (x + len / 2 + margin) * S, Y = (y: number) => (y + wid / 2 + margin) * S;
    const hx = len / 2, hy = wid / 2;
    g.strokeRect(X(-hx), Y(-hy), len * S, wid * S);
    g.beginPath(); g.moveTo(X(0), Y(-hy)); g.lineTo(X(0), Y(hy)); g.stroke();
    g.beginPath(); g.arc(X(0), Y(0), 9.15 * S, 0, Math.PI * 2); g.stroke();
    for (const s of [-1, 1]) {
      const gx = s * hx;
      g.strokeRect(X(Math.min(gx, gx - s * 16.5)), Y(-20.16), 16.5 * S, 40.32 * S);
      g.strokeRect(X(Math.min(gx, gx - s * 5.5)), Y(-9.16), 5.5 * S, 18.32 * S);
      // Torraum ausgetreten
      g.globalAlpha = 0.7; g.fillRect(X(Math.min(gx, gx - s * 6)), Y(-5), 6 * S, 10 * S); g.globalAlpha = 1;
    }
    this.tex = new CanvasTexture(cv); this.tex.colorSpace = SRGBColorSpace;
    this.mesh.material.map = this.tex; this.mesh.material.needsUpdate = true;
  }
  set(c: SceneConditions) { this.mesh.visible = c.snowPitch > 0.01; if (this.mesh.visible && !this.tex) this.paint(); this.mesh.material.opacity = Math.min(1, c.snowPitch * 1.25); }
  dispose() { this.mesh.geometry.dispose(); this.mesh.material.dispose(); this.tex?.dispose(); }
  get size() { return [this.len, this.wid]; }
}

const CONE_VERT = /* glsl */ `
varying float vAlong; varying vec3 vN; varying vec3 vView;
void main() {
  vAlong = uv.y; // 1 = Spitze am Strahler
  vec4 w = modelMatrix * vec4(position, 1.0);
  vN = mat3(modelMatrix) * normal;
  vView = cameraPosition - w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
const CONE_FRAG = /* glsl */ `
uniform vec3 uColor; uniform float uAlpha;
varying float vAlong; varying vec3 vN; varying vec3 vView;
void main() {
  // Mitte des Kegels (Blick quer) heller als der Rand, zum Feld hin verblassend
  // Schutz vor NaN (Hinweis 16.12.2026): an der Spitze ist die Normale ~0 und pow() mit negativer Basis ist undefiniert –
  // unter Windows (ANGLE/D3D11) wurde das NaN und die Nachbearbeitung verteilte es übers ganze Bild (Leinwand durchsichtig)
  float lv = max(length(vView), 1e-6), ln = max(length(vN), 1e-6);
  float core = pow(clamp(abs(dot(vN / ln, vView / lv)), 0.0, 1.0), 2.0);
  float a = uAlpha * core * pow(clamp(vAlong, 0.0, 1.0), 1.6);
  gl_FragColor = vec4(uColor * a, 1.0);
}`;

/** Sichtbare Lichtkegel von Strahlern (Nebel, Regen, Schnee). `strength` 0 … 1. */
export function lightCones(from: Vector3[], to: Vector3[], strength: number, color = '#fff6e0'): Group {
  const g = new Group();
  if (strength <= 0.01) return g;
  const mat = new ShaderMaterial({
    vertexShader: CONE_VERT, fragmentShader: CONE_FRAG, transparent: true, blending: AdditiveBlending, depthWrite: false, side: DoubleSide, fog: false,
    uniforms: { uColor: { value: new Color(color) }, uAlpha: { value: 0.05 + 0.13 * strength } },
  });
  for (let i = 0; i < from.length; i++) {
    const a = from[i], b = to[i], len = a.distanceTo(b);
    const cone = new Mesh(new ConeGeometry(len * 0.26, len, 32, 1, true), mat);
    // Spitze am Strahler, offen zum Feld
    cone.position.copy(a).lerp(b, 0.5);
    cone.lookAt(b); cone.rotateX(Math.PI / 2);
    cone.renderOrder = 6;
    g.add(cone);
  }
  return g;
}
export function disposeGroup(g: Group) {
  const mats = new Set<{ dispose(): void }>();
  g.traverse((o) => { const m = o as Mesh; if (m.geometry) m.geometry.dispose(); if (m.material) mats.add(m.material as ShaderMaterial); });
  mats.forEach((m) => m.dispose());
}

function hash(x: number, y: number) { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }
function noise(x: number, y: number) {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  const a = hash(ix, iy), b = hash(ix + 1, iy), c = hash(ix, iy + 1), d = hash(ix + 1, iy + 1);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}
