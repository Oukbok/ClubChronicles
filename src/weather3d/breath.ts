// =============================================================================
// ATEMWOLKEN – kleine weiße Wölkchen vor dem Mund, wenn es kalt ist. Für Szenen
// mit Figuren aus der Nähe (3D-Torszene, Spieler am Spielfeldrand). Jede Figur
// atmet in eigenem Takt (schneller, wenn sie läuft); ein Wölkchen lebt gut eine
// Sekunde, wächst, treibt mit dem Wind und verblasst. Ein Zeichenaufruf für alle.
// =============================================================================
import { BufferAttribute, BufferGeometry, Color, NormalBlending, Points, ShaderMaterial, Vector3 } from 'three';

/** Mund einer Figur in Weltkoordinaten, Blickrichtung (waagerecht, Länge egal), Tempo in m/s. */
export interface Breather { at: Vector3; facing: Vector3; speed?: number }

const VERT = /* glsl */ `
attribute float age; attribute float size;
uniform float uScale;
varying float vA;
void main() {
  vA = age < 0.0 ? 0.0 : (1.0 - age) * smoothstep(0.0, 0.15, age);
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_PointSize = size * uScale / -mv.z;
  gl_Position = projectionMatrix * mv;
}`;
const FRAG = /* glsl */ `
uniform vec3 uColor; uniform float uAlpha;
varying float vA;
void main() { vec2 d = gl_PointCoord - 0.5; float r = dot(d, d) * 4.0; if (r > 1.0) discard; gl_FragColor = vec4(uColor, uAlpha * vA * (1.0 - r) * (1.0 - r)); }`;

const LIFE = 1.3, PUFFS = 2;

export class BreathPuffs {
  readonly points: Points;
  private geo = new BufferGeometry();
  private mat: ShaderMaterial;
  private pos: Float32Array; private age: Float32Array; private size: Float32Array;
  private wind = new Vector3();
  private on = true;
  constructor(private max = 40) {
    const n = max * PUFFS;
    this.pos = new Float32Array(n * 3); this.age = new Float32Array(n).fill(-1); this.size = new Float32Array(n);
    this.geo.setAttribute('position', new BufferAttribute(this.pos, 3));
    this.geo.setAttribute('age', new BufferAttribute(this.age, 1));
    this.geo.setAttribute('size', new BufferAttribute(this.size, 1));
    this.mat = new ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, blending: NormalBlending,
      uniforms: { uColor: { value: new Color('#f4f6f8') }, uAlpha: { value: 0.32 }, uScale: { value: 900 } } });
    this.points = new Points(this.geo, this.mat);
    this.points.frustumCulled = false;
    this.points.renderOrder = 4;
  }
  /** An/aus (Temperatur), Wind in m/s (three-Koordinaten), Helligkeit (Nacht dunkler, Flutlicht hell). */
  set(on: boolean, wind: Vector3, bright = 1) {
    this.on = on; this.points.visible = on; this.wind.copy(wind);
    this.mat.uniforms.uColor.value.set('#f4f6f8').multiplyScalar(Math.max(0.3, bright));
  }
  /** Für Zeit `t` (Sekunden) die Wölkchen der Figuren setzen. `pxScale` = halbe Bildhöhe in Pixeln. */
  update(t: number, who: Breather[], pxScale = 450) {
    if (!this.on) return;
    this.mat.uniforms.uScale.value = pxScale * 2.2;
    const n = Math.min(who.length, this.max), f = new Vector3();
    this.age.fill(-1);
    for (let i = 0; i < n; i++) {
      const b = who[i], period = (b.speed ?? 0) > 3 ? 1.1 : 2.6; // läuft: schneller atmen
      f.copy(b.facing).setY(0); if (f.lengthSq() < 1e-6) f.set(1, 0, 0); f.normalize();
      for (let k = 0; k < PUFFS; k++) {
        const tt = (t + i * 0.37) / period, s = ((tt % 1) + k) * period, a = s / LIFE;
        const j = i * PUFFS + k;
        if (a > 1 || tt - k < 0) continue;
        this.pos[j * 3] = b.at.x + f.x * (0.12 + s * 0.45) + this.wind.x * s * 0.6;
        this.pos[j * 3 + 1] = b.at.y - 0.03 + s * 0.12;
        this.pos[j * 3 + 2] = b.at.z + f.z * (0.12 + s * 0.45) + this.wind.z * s * 0.6;
        this.age[j] = a; this.size[j] = 0.12 + a * 0.4;
      }
    }
    for (const k of ['position', 'age', 'size']) this.geo.getAttribute(k).needsUpdate = true;
  }
  dispose() { this.geo.dispose(); this.mat.dispose(); }
}
