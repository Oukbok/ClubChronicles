// =============================================================================
// STADION IN 3D – BENGALOS, RAUCH UND PAPIER. Teilchen als `Points` mit eigenem
// kleinen Shader: Die Grafikkarte bewegt sie aus Startort, Phase und Zeit, der
// Prozessor setzt je Bild nur ein paar Werte. Bengalos glühen (am Abend mit
// Lichtschein über die Nachbearbeitung des Viewers), Rauch steigt auf und zieht
// ab (Bengalo-Rauch rötlich, Rauchtöpfe in den Vereinsfarben), Papierschnipsel
// rieseln beim Torjubel aus der Kurve. Hohe Grafikstufe: dazu flackernde
// Punktlichter an den Bengalos und mehr Rauch.
// =============================================================================
import { AdditiveBlending, BufferGeometry, Color, Float32BufferAttribute, Group, NormalBlending, PointLight, Points, ShaderMaterial } from 'three';
import type { FanDisplay } from '../engine/fanDisplay';
import type { Fig } from './crowd';
import type { FanUniforms } from './fanShader';
import { softDot } from './fanTextures';

export interface FxHandle { group: Group; flares: number; triangles: number; tick(t: number, jump: number): void; burst(side: 1 | 2, t: number): void; dispose(): void }

const h1 = (a: number, b: number, c = 0) => { const x = Math.sin(a * 91.3 + b * 47.1 + c * 13.7) * 24634.6345; return x - Math.floor(x); };

const VERT = /* glsl */ `
uniform float uTime; uniform float uAlpha; uniform float uRise; uniform float uLife; uniform float uSpread; uniform float uFall;
attribute vec3 aColor; attribute float aPhase; attribute float aSize;
varying vec3 vColor; varying float vA;
void main() {
  float k = fract(uTime / uLife + aPhase);
  vec3 p = position;
  float drift = k * uSpread;
  p.x += sin(aPhase * 40.0 + uTime * 0.3) * drift;
  p.z += cos(aPhase * 31.0 + uTime * 0.25) * drift;
  p.y += k * uRise - k * k * uFall;
  vColor = aColor;
  vA = uAlpha * (uRise > 0.0 ? smoothstep(0.0, 0.08, k) * (1.0 - k) : 1.0 - smoothstep(0.8, 1.0, k));
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_PointSize = aSize * (1.0 + k * (uRise > 0.0 ? 2.5 : 0.0)) * 1500.0 / max(1.0, -mv.z);
  gl_Position = projectionMatrix * mv;
}`;
const FRAG = /* glsl */ `
uniform sampler2D uMap; varying vec3 vColor; varying float vA;
void main() { vec4 t = texture2D(uMap, gl_PointCoord); gl_FragColor = vec4(vColor, t.a * vA); if (gl_FragColor.a < 0.01) discard; }`;

function cloud(pts: { x: number; y: number; z: number; col: string; size: number }[], o: { rise: number; life: number; spread: number; fall?: number; additive?: boolean; alpha?: number }, u: FanUniforms, map: ReturnType<typeof softDot>) {
  const pos: number[] = [], col: number[] = [], ph: number[] = [], sz: number[] = [], c = new Color();
  pts.forEach((p, i) => { pos.push(p.x, p.z, p.y); c.set(p.col); col.push(c.r, c.g, c.b); ph.push(h1(i, p.x, p.y)); sz.push(p.size); });
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3)); g.setAttribute('aColor', new Float32BufferAttribute(col, 3));
  g.setAttribute('aPhase', new Float32BufferAttribute(ph, 1)); g.setAttribute('aSize', new Float32BufferAttribute(sz, 1));
  const m = new ShaderMaterial({
    uniforms: { uTime: u.uTime, uAlpha: { value: o.alpha ?? 1 }, uRise: { value: o.rise }, uLife: { value: o.life }, uSpread: { value: o.spread }, uFall: { value: o.fall ?? 0 }, uMap: { value: map } },
    vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, blending: o.additive ? AdditiveBlending : NormalBlending,
  });
  const p = new Points(g, m);
  p.frustumCulled = false; p.raycast = () => { /* nicht anklickbar */ };
  return p;
}

export function buildFx(home: Fig[], away: Fig[], d: FanDisplay, colors: { home: string; alt: string; away: string }, high: boolean, u: FanUniforms): FxHandle {
  const group = new Group(), map = softDot(), lights: PointLight[] = [];
  const clouds: Points[] = [];
  // Bengalos: in Gruppen nebeneinander (so werden sie gezündet), im Unterrang der Kurve
  const fl: Fig[] = [];
  const pool = home.filter((f) => f.rf < 0.6);
  if (d.flares && pool.length) {
    const groups = Math.max(1, Math.round(d.flares / 6));
    for (let gi = 0; gi < groups; gi++) {
      const c = Math.floor(h1(gi, 7) * pool.length);
      for (let k = 0; k < Math.ceil(d.flares / groups) && fl.length < d.flares; k++) fl.push(pool[Math.min(pool.length - 1, c + k * 3)]);
    }
  }
  if (fl.length) {
    const glow = fl.flatMap((f, i) => [0, 1, 2].map((j) => ({ x: f.x + (j - 1) * 0.05, y: f.y, z: f.z + f.hgt + 0.55 + j * 0.04, col: j === 1 ? '#fff1c4' : '#ff4a1c', size: (0.55 + h1(i, j) * 0.25) * (j === 1 ? 0.6 : 1) })));
    const g = cloud(glow, { rise: 0, life: 0.37, spread: 0.04, additive: true }, u, map);
    group.add(g); clouds.push(g);
    const smokeN = high ? 26 : 8;
    const sm = fl.flatMap((f) => Array.from({ length: smokeN }, (_, j) => ({ x: f.x, y: f.y, z: f.z + f.hgt + 0.6, col: j % 3 ? '#b9a9a2' : '#d07a68', size: 2.4 })));
    const s = cloud(sm, { rise: 16, life: 7, spread: 7, alpha: 0.2 }, u, map);
    group.add(s); clouds.push(s);
    if (high) {
      for (let i = 0; i < Math.min(3, Math.ceil(fl.length / 6)); i++) {
        const f = fl[Math.floor((i * fl.length) / 3)];
        const l = new PointLight('#ff5a26', 18, 26, 1.6); l.position.set(f.x, f.z + f.hgt + 1.2, f.y); lights.push(l); group.add(l);
      }
    }
  }
  // Rauchtöpfe in den Vereinsfarben (Kurve vorne, ohne Bengalos ebenfalls möglich)
  if (d.smoke > 0.2 && home.length) {
    const pots = Math.round(d.smoke * (high ? 8 : 4));
    const pts = Array.from({ length: pots }, (_, i) => home[Math.floor(h1(i, 3) * home.length)]).flatMap((f, i) =>
      Array.from({ length: high ? 34 : 10 }, () => ({ x: f.x, y: f.y, z: f.z + 0.4, col: i % 2 ? colors.home : colors.alt, size: 2.8 })));
    const s = cloud(pts, { rise: 12, life: 9, spread: 9, alpha: 0.2 }, u, map);
    group.add(s); clouds.push(s);
  }
  // Papierschnipsel: unsichtbar, bis ein Tor fällt (oder beim Aufbau kurz, als Einlauf)
  let paper: Points | null = null;
  const src = [...home, ...away];
  if (d.paper > 0.05 && src.length) {
    const n = Math.round((high ? 2600 : 900) * d.paper);
    const P = [colors.home, colors.alt, '#f4f2ec', '#f4f2ec'];
    const pts = Array.from({ length: n }, (_, i) => { const f = src[Math.floor(h1(i, 11) * src.length)]; return { x: f.x, y: f.y, z: f.z + f.hgt + 7 + h1(i, 2) * 6, col: f.side === 2 ? (i % 2 ? colors.away : '#f4f2ec') : P[i % 4], size: 0.4 }; });
    paper = cloud(pts, { rise: 0, life: 6, spread: 2.5, fall: 9, alpha: 0 }, u, map);
    group.add(paper); clouds.push(paper);
  }
  let burstAt = -1e9;
  return {
    group, flares: fl.length, triangles: 0,
    tick(t: number, jump: number) {
      for (const [i, l] of lights.entries()) l.intensity = 14 + Math.sin(t * 23 + i * 2) * 4 + Math.sin(t * 37 + i) * 3;
      if (paper) {
        const dt = t - burstAt;
        (paper.material as ShaderMaterial).uniforms.uAlpha.value = dt >= 0 && dt < 9 ? Math.min(1, dt * 2) * (dt > 6 ? (9 - dt) / 3 : 1) : 0;
      }
      void jump;
    },
    burst(_side: 1 | 2, t: number) { burstAt = t; },
    dispose() { for (const c of clouds) { c.geometry.dispose(); (c.material as ShaderMaterial).dispose(); } map.dispose(); for (const l of lights) l.dispose(); },
  };
}
