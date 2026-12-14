// =============================================================================
// REGEN UND SCHNEE – Teilchen in einem Kasten vor der Kamera. Die Lage jedes
// Teilchens rechnet der Shader aus Startwert, Zeit, Fallgeschwindigkeit und Wind;
// der Kasten wandert mit der Kamera, die Teilchen bleiben dabei fest in der Welt
// (kein Mitschwimmen beim Drehen). Regen = kurze Striche, Schnee = weiche Punkte.
// =============================================================================
import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, LineSegments, NormalBlending, Points, ShaderMaterial, Vector3, type Camera, type Object3D } from 'three';

const COMMON = /* glsl */ `
uniform vec3 uCenter, uBox, uFall;
uniform float uTime;
vec3 place(vec3 seed, float t) {
  vec3 p = seed * uBox + uFall * t;
  return uCenter + mod(p - uCenter + uBox * 0.5, uBox) - uBox * 0.5;
}
float edge(vec3 p) { vec3 q = abs(p - uCenter) / (uBox * 0.5); return 1.0 - smoothstep(0.7, 1.0, max(max(q.x, q.y), q.z)); }`;

const RAIN_VERT = /* glsl */ `${COMMON}
attribute vec3 seed; attribute float tail;
uniform float uStreak;
varying float vA;
void main() {
  vec3 p = place(seed, uTime);
  p -= normalize(uFall) * uStreak * tail;
  vA = edge(p) * (0.55 + 0.45 * fract(seed.x * 91.7));
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`;
const RAIN_FRAG = /* glsl */ `
uniform vec3 uColor; uniform float uAlpha;
varying float vA;
void main() { gl_FragColor = vec4(uColor, uAlpha * vA); }`;

const SNOW_VERT = /* glsl */ `${COMMON}
attribute vec3 seed;
uniform float uSize, uScale;
varying float vA;
void main() {
  vec3 p = place(seed, uTime);
  // Flocken taumeln
  float ph = seed.x * 40.0 + seed.z * 17.0;
  p.x += sin(uTime * 1.3 + ph) * 0.35; p.z += cos(uTime * 1.1 + ph * 1.3) * 0.35;
  vA = edge(p);
  vec4 mv = viewMatrix * vec4(p, 1.0);
  gl_PointSize = uSize * (0.6 + fract(seed.y * 53.1)) * uScale / -mv.z;
  gl_Position = projectionMatrix * mv;
}`;
const SNOW_FRAG = /* glsl */ `
uniform vec3 uColor; uniform float uAlpha;
varying float vA;
void main() { vec2 d = gl_PointCoord - 0.5; float r = dot(d, d); if (r > 0.25) discard; gl_FragColor = vec4(uColor, uAlpha * vA * (1.0 - r * 4.0)); }`;

/** Niederschlag als Teilchen. `count` Teilchen bei voller Stärke; `box` = Größe des Kastens in Metern. */
export class Precipitation {
  readonly object: Object3D;
  private mat: ShaderMaterial;
  private geo = new BufferGeometry();
  private ahead: number;
  constructor(readonly kind: 'rain' | 'snow', count: number, private box = 70) {
    this.ahead = box * 0.42;
    const per = kind === 'rain' ? 2 : 1, seeds = new Float32Array(count * per * 3), tail = new Float32Array(count * per);
    for (let i = 0; i < count; i++) {
      // fester Zufall (kein Math.random: gleiche Bilder in Tests)
      const a = fract(Math.sin(i * 12.9898) * 43758.5453), b = fract(Math.sin(i * 78.233) * 12543.123), c = fract(Math.sin(i * 39.425) * 24634.633);
      for (let k = 0; k < per; k++) { seeds.set([a, b, c], (i * per + k) * 3); tail[i * per + k] = k; }
    }
    this.geo.setAttribute('position', new BufferAttribute(new Float32Array(count * per * 3), 3));
    this.geo.setAttribute('seed', new BufferAttribute(seeds, 3));
    if (kind === 'rain') this.geo.setAttribute('tail', new BufferAttribute(tail, 1));
    const uniforms = {
      uCenter: { value: new Vector3() }, uBox: { value: new Vector3(box, box * 0.6, box) }, uFall: { value: new Vector3(0, -8, 0) },
      uTime: { value: 0 }, uColor: { value: new Color('#dfe6ec') }, uAlpha: { value: 0.35 }, uStreak: { value: 0.9 }, uSize: { value: 0.09 }, uScale: { value: 800 },
    };
    this.mat = new ShaderMaterial({
      vertexShader: kind === 'rain' ? RAIN_VERT : SNOW_VERT, fragmentShader: kind === 'rain' ? RAIN_FRAG : SNOW_FRAG,
      uniforms, transparent: true, depthWrite: false, fog: false, blending: kind === 'rain' ? AdditiveBlending : NormalBlending,
    });
    this.object = kind === 'rain' ? new LineSegments(this.geo, this.mat) : new Points(this.geo, this.mat);
    this.object.frustumCulled = false;
    this.object.renderOrder = 5;
  }
  /** Stärke 0 … 1 (zeigt einen Teil der Teilchen), Wind in m/s in three-Koordinaten, Helligkeit der Teilchen. */
  set(strength: number, wind: Vector3, bright: number) {
    const n = this.geo.getAttribute('seed').count, per = this.kind === 'rain' ? 2 : 1;
    this.geo.setDrawRange(0, Math.floor((n / per) * Math.min(1, Math.max(0, strength))) * per);
    this.object.visible = strength > 0.01;
    const u = this.mat.uniforms;
    if (this.kind === 'rain') {
      u.uFall.value.set(wind.x, -9 - strength * 2, wind.z);
      u.uStreak.value = 0.7 + strength * 0.5;
      u.uAlpha.value = (0.16 + 0.2 * strength) * bright;
    } else {
      u.uFall.value.set(wind.x * 0.8, -1.1, wind.z * 0.8);
      u.uAlpha.value = Math.min(1, 0.55 + 0.4 * bright);
    }
    u.uColor.value.set(this.kind === 'rain' ? '#d7e0e8' : '#f5f8fb').multiplyScalar(Math.max(0.25, bright));
  }
  /** Kasten vor die Kamera legen, Zeit setzen. `pxScale` = halbe Bildhöhe in Pixeln (Größe der Flocken). */
  update(t: number, camera: Camera, pxScale = 450) {
    const u = this.mat.uniforms, dir = new Vector3();
    camera.getWorldDirection(dir);
    u.uCenter.value.copy(camera.position).addScaledVector(dir, this.ahead);
    u.uTime.value = t;
    u.uScale.value = pxScale * 2.2;
  }
  dispose() { this.geo.dispose(); this.mat.dispose(); }
}
function fract(x: number) { return x - Math.floor(x); }
