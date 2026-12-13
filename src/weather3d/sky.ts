// =============================================================================
// HIMMEL MIT WOLKEN – Kuppel um die Kamera, Farben nach Sonnenstand und Wetter,
// Wolken als Rauschen im Shader (ziehen mit dem Wind, wenn die Szene animiert).
// Kein Nebel auf der Kuppel; sie folgt der Kamera, steht also immer „unendlich“ weit.
// =============================================================================
import { BackSide, Color, Mesh, ShaderMaterial, SphereGeometry, Vector3, type Camera } from 'three';
import type { SceneConditions } from './conditions';

const mix = (a: string, b: string, t: number) => new Color(a).lerp(new Color(b), Math.max(0, Math.min(1, t)));
const smooth = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Himmelsfarben (Zenit, Horizont, Wolken) für einen Zustand – auch für Dunst und Umgebungslicht. */
export function skyColors(c: SceneConditions): { zenith: Color; horizon: Color; cloud: Color; cloudDark: Color; glow: Color } {
  const e = c.sunElevation;
  const day = smooth(-6, 12, e), dusk = Math.max(0, 1 - Math.abs(e - 1) / 9), night = 1 - smooth(-14, -4, e);
  const grey = Math.max(0, (c.cloud - 0.5) * 2); // bedeckt: grau statt blau
  const zenith = mix('#4f89c4', '#8e99a4', grey);
  const horizon = mix('#e2e9ec', '#c4cbd0', grey);
  // Regen/Schnee: dunkler
  zenith.lerp(new Color('#66717b'), c.rain * 0.6 + c.snow * 0.3);
  horizon.lerp(new Color('#a2aab0'), c.rain * 0.5);
  // Nebel: alles weißgrau
  zenith.lerp(new Color('#c9cfd3'), c.fog * 0.8); horizon.lerp(new Color('#d6dadc'), c.fog * 0.9);
  // Dämmerung: Abendrot am Horizont, tiefes Blau oben
  zenith.lerp(new Color('#2b4672'), dusk * (1 - grey * 0.6) * 0.8);
  horizon.lerp(mix('#f0a466', '#7d7a80', grey), dusk * 0.85);
  // Nacht
  zenith.lerp(new Color('#05080f'), night); horizon.lerp(new Color(c.fog > 0.3 ? (c.floodOn ? '#4b5462' : '#2a3240') : '#1b2636'), night);
  const cloud = mix('#ffffff', '#8d969e', grey * 0.8 + c.rain * 0.3).lerp(new Color('#f3b98e'), dusk * 0.5 * (1 - grey)).lerp(new Color('#1a2230'), night);
  const cloudDark = cloud.clone().multiplyScalar(0.62);
  const glow = mix('#fff4dc', '#ffb36b', 1 - smooth(3, 20, e)).multiplyScalar(day * (1 - c.cloud * 0.75));
  void day;
  return { zenith, horizon, cloud, cloudDark, glow };
}

const VERT = /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = normalize(position);
  vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  gl_Position = p.xyww; // ganz hinten
}`;
const FRAG = /* glsl */ `
uniform vec3 uZenith, uHorizon, uCloud, uCloudDark, uGlow, uSun;
uniform float uCover, uTime, uDetail;
uniform vec2 uDrift;
varying vec3 vDir;
float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { if (float(i) >= uDetail) break; s += a * n(p); p *= 2.03; a *= 0.5; } return s; }
void main() {
  vec3 d = normalize(vDir);
  float up = max(d.y, 0.0);
  vec3 col = mix(uHorizon, uZenith, pow(up, 0.55));
  // Lichtschein um die Sonne
  float s = max(dot(d, uSun), 0.0);
  col += uGlow * (pow(s, 600.0) * 3.0 + pow(s, 12.0) * 0.25);
  if (d.y > 0.0 && uCover > 0.01) {
    vec2 uv = d.xz / (d.y + 0.12) * 1.4 + uDrift * uTime;
    float f = fbm(uv);
    float c = smoothstep(1.0 - uCover, 1.0 - uCover + 0.32, f);
    float shade = fbm(uv * 1.7 + 3.1);
    vec3 cc = mix(uCloudDark, uCloud, shade) + uGlow * pow(s, 8.0) * 0.35;
    col = mix(col, cc, c * smoothstep(0.0, 0.18, d.y));
  }
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}`;

export class SkyDome {
  readonly mesh: Mesh<SphereGeometry, ShaderMaterial>;
  private mat: ShaderMaterial;
  constructor(radius = 1800, detail = 5) {
    this.mat = new ShaderMaterial({
      vertexShader: VERT, fragmentShader: FRAG, side: BackSide, depthWrite: false, fog: false,
      uniforms: {
        uZenith: { value: new Color() }, uHorizon: { value: new Color() }, uCloud: { value: new Color() }, uCloudDark: { value: new Color() },
        uGlow: { value: new Color() }, uSun: { value: new Vector3(0, 1, 0) }, uCover: { value: 0 }, uTime: { value: 0 }, uDrift: { value: [0, 0] }, uDetail: { value: detail },
      },
    });
    this.mesh = new Mesh(new SphereGeometry(radius, 32, 16), this.mat);
    this.mesh.frustumCulled = false; this.mesh.renderOrder = -10;
    // folgt der Kamera
    this.mesh.onBeforeRender = (_r, _s, cam: Camera) => { this.mesh.position.copy(cam.position); this.mesh.updateMatrixWorld(); };
  }
  /** Farben, Sonne (Richtung in three-Koordinaten) und Wolken setzen. */
  set(c: SceneConditions, sunDir: Vector3, windTo: Vector3) {
    const k = skyColors(c), u = this.mat.uniforms;
    u.uZenith.value.copy(k.zenith); u.uHorizon.value.copy(k.horizon); u.uCloud.value.copy(k.cloud); u.uCloudDark.value.copy(k.cloudDark);
    u.uGlow.value.copy(k.glow); u.uSun.value.copy(sunDir);
    u.uCover.value = c.fog > 0.6 ? 0 : c.cloud;
    // Wolken ziehen mit dem Wind (Richtung, in die er weht)
    const sp = 0.004 + c.wind * 0.02;
    u.uDrift.value = [-windTo.x * sp, -windTo.z * sp];
  }
  tick(t: number) { this.mat.uniforms.uTime.value = t; }
  dispose() { this.mesh.geometry.dispose(); this.mat.dispose(); }
}
