// =============================================================================
// STADION IN 3D – FINALTAG (Wunsch Pascal 14.12.2026). Podest mit dem Pokal
// zwischen Spielertunnel und Seitenlinie, Einlaufen daran vorbei, Bühne vor der
// Haupttribüne für die Siegerehrung, Konfetti und Funken beim Recken.
// Ablauf und Lage: engine/finalCeremony.ts; Figuren: ceremonyFigures.ts; der
// Pokal ist das 3D-Modell aus den Pokalfotos (trophy3d, data/trophyModels.ts).
// Je Epoche: bis 1989 Tisch mit weißem Tuch und Holzpodest, bis 2005 Sockel und
// Fernsehbühne mit Rückwand und Konfetti, danach Glassockel, große Bühne mit
// Lichtwand, Konfettikanonen und Funkenfontänen.
// =============================================================================
import {
  AdditiveBlending, BoxGeometry, BufferGeometry, Color, CylinderGeometry, Float32BufferAttribute, Group, Mesh, MeshStandardMaterial,
  NormalBlending, Points, ShaderMaterial, Vector3, type Object3D,
} from 'three';
import { awardScript, ceremonyLayout, walkoutScript, type CastMember, type CeremonyLayout, type CeremonyScript } from '../engine/finalCeremony';
import type { TrophyDesignId } from '../trophy3d/designs';
import { CeremonyFigures, type FigureLook } from './ceremonyFigures';
import { CeremonyModels, loadCeremonyModels } from './ceremonyModels';
import { CeremonyGround, loadCeremonyProp } from './ceremonyProps';

export interface CeremonyInput {
  year: number;
  trophy: TrophyDesignId;
  /** Trikots: 0 = Heim bzw. Sieger, 1 = Gäste bzw. Verlierer; `keeper` = Torwart je Seite. */
  kits: [FigureLook, FigureLook]; keepers: [FigureLook, FigureLook];
  /** Wer gewinnt die Siegerehrung (0 = Heim, 1 = Gäste). */
  winner: 0 | 1;
  /** Farben für Konfetti und Lichtwand (Sieger). */
  colors: [string, string];
}
export type CeremonyPhase = 'idle' | 'walkout' | 'award';

/** Höhe des echten Pokals (m): Henkelpott ≈ 74 cm, die anderen etwas kleiner. */
const TROPHY_H: Partial<Record<TrophyDesignId, number>> = { henkel: 0.74, uefa: 0.66, cwc: 0.6, konferenz: 0.6, pokal: 0.58, welt: 0.52, ddr: 0.6, schale: 0.5 };

const REF: Record<string, FigureLook> = { classic: { shirt: '#17181b', shorts: '#17181b', socks: '#17181b' }, tv: { shirt: '#22262d', shorts: '#1a1c20', socks: '#1a1c20' }, show: { shirt: '#1d2230', shorts: '#1a1c20', socks: '#1a1c20' } };
// Schiedsrichter-Figur: Teile des Hemds liegen im Material der Hose (dunkel) – deshalb immer dunkle Kleidung.
const SUIT: FigureLook = { shirt: '#2a2f3a', shorts: '#2a2f3a', socks: '#2a2f3a' };

const CONFETTI_VERT = /* glsl */ `
uniform float uAge; attribute vec3 aVel; attribute vec3 aColor; attribute float aPhase;
varying vec3 vColor; varying float vA;
void main() {
  float a = max(0.0, uAge - aPhase * 0.6);
  // Schuss mit Luftwiderstand, danach langsames Flattern nach unten
  float tau = 0.55;
  vec3 p = position + aVel * tau * (1.0 - exp(-a / tau));
  p.y -= a * 0.75;
  p.x += sin(a * 2.3 + aPhase * 40.0) * 0.45 * min(1.0, a * 0.4);
  p.z += cos(a * 1.9 + aPhase * 31.0) * 0.45 * min(1.0, a * 0.4);
  p.y = max(p.y, 0.03);
  float flip = 0.55 + 0.45 * abs(sin(a * 7.0 + aPhase * 50.0));
  vColor = aColor * (p.y < 0.05 ? 0.8 : flip);
  vA = uAge > aPhase * 0.6 && uAge < 40.0 ? 1.0 - smoothstep(30.0, 40.0, uAge) : 0.0;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_PointSize = 0.09 * 1500.0 / max(1.0, -mv.z);
  gl_Position = projectionMatrix * mv;
}`;
const SPARK_VERT = /* glsl */ `
uniform float uTime; uniform float uOn; attribute float aPhase; attribute vec2 aDir;
varying float vA;
void main() {
  float k = fract(uTime / 1.1 + aPhase);
  vec3 p = position;
  p.y += k * 6.5 - k * k * 4.2;
  p.x += aDir.x * k * 1.2; p.z += aDir.y * k * 1.2;
  vA = uOn * (1.0 - k);
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_PointSize = 0.12 * 1500.0 / max(1.0, -mv.z);
  gl_Position = projectionMatrix * mv;
}`;
const FRAG_SQUARE = /* glsl */ `varying vec3 vColor; varying float vA; void main() { if (vA < 0.01) discard; gl_FragColor = vec4(vColor, vA); }`;
const FRAG_SPARK = /* glsl */ `varying float vA; void main() { vec2 c = gl_PointCoord - 0.5; float r = dot(c, c); if (r > 0.25 || vA < 0.01) discard; gl_FragColor = vec4(vec3(1.0, 0.78, 0.42) * (1.4 - r * 3.0), vA * (1.0 - r * 4.0)); }`;

const hash = (n: number) => { const x = Math.sin(n * 91.7 + 13.3) * 24634.6345; return x - Math.floor(x); };

export class CeremonyView {
  group = new Group();
  readonly layout: CeremonyLayout;
  phase: CeremonyPhase = 'idle';
  private start = 0;
  private script: CeremonyScript | null = null;
  private figures: CeremonyFigures | null = null;
  /** Fertige Figuren (nur in hoher Qualität, sobald geladen); sonst die einfachen Figuren. */
  private models: CeremonyModels | null = null;
  private modelsMap: Awaited<ReturnType<typeof loadCeremonyModels>> = null;
  private hv = new Vector3();
  private lastNow = 0;
  private trophy = new Group();
  /** Pokalmodell geladen (Tests warten darauf). */
  trophyReady: Promise<void> = Promise.resolve();
  private podium: Group; private stage: Group;
  /** Gezeichnete Bühne bzw. Podest – weichen dem Tripo-Modell, sobald es geladen ist. */
  private stageBody = new Group(); private podiumBody = new Group();
  /** Höhe der Bühnenoberfläche unter jedem Punkt (aus dem Tripo-Modell): Treppen, Bühne, Podest. */
  private ground: CeremonyGround | null = null;
  private mats: MeshStandardMaterial[] = [];
  private confetti: Points | null = null; private sparks: Points | null = null;
  private onLift: (() => void) | null = null; private lifted = false;
  private gone = false;

  constructor(private input: CeremonyInput, frontY: number, private high: boolean) {
    this.layout = ceremonyLayout(input.year, frontY);
    this.podium = this.buildPodium(); this.stage = this.buildStage();
    this.stage.visible = false;
    this.group.add(this.podium, this.stage, this.trophy);
    this.placeTrophyOnPodium();
    this.trophyReady = import('../trophy3d/viewer').then(({ trophyObject }) => trophyObject(input.trophy, input.year)).then((t) => {
      if (this.gone) return;
      const h = TROPHY_H[input.trophy] ?? 0.6;
      t.scale.setScalar(h);
      t.traverse((o) => { if ((o as Mesh).isMesh) { o.castShadow = true; o.raycast = () => {}; } });
      this.trophy.add(t);
      this.onReady?.();
    }).catch(() => { /* ohne Pokal weiter */ });
    this.propsReady = high ? this.loadProps() : Promise.resolve();
    if (high) void loadCeremonyModels().then((m) => {
      if (!m || this.gone) return;
      this.modelsMap = m;
      // läuft schon ein Ablauf mit den einfachen Figuren: auf die fertigen umstellen
      if (this.script && this.figures) { this.makeFigures(); this.tick(this.lastNow); this.onReady?.(); }
    });
  }
  /** Tripo-Modelle für Bühne und Podest der Epoche; die gezeichneten Teile bleiben als Ersatz. */
  private async loadProps() {
    const era = this.layout.era, S = this.layout.stage, P = this.layout.podium, [c1] = this.input.colors;
    const [stage, podium] = await Promise.all([
      loadCeremonyProp(`stage-${era}`, { w: S.w, d: S.d, h: S.h, y: S.y, club: era === 'classic' ? null : c1 }),
      loadCeremonyProp(`podium-${era}`, { w: P.h, d: P.h, h: P.h, x: P.x, y: P.y, club: null }),
    ]);
    if (this.gone) return;
    if (stage) {
      this.stageBody.visible = false; this.stage.add(stage.object);
      this.ground = stage.ground;
    }
    if (podium) { this.podiumBody.visible = false; this.podium.add(podium.object); }
    if (stage || podium) { if (this.script) this.tick(this.lastNow); this.onReady?.(); }
  }
  /** Bühne und Podest aus Tripo geladen (oder nicht vorhanden). */
  propsReady: Promise<void>;
  /** Nach dem Laden des Pokals neu zeichnen. */
  onReady: (() => void) | null = null;

  get active() { return this.phase !== 'idle'; }
  /** Fans des Siegers (1 = Heimkurve, 2 = Gästeblock) für den Jubel beim Recken. */
  get winnerSide(): 1 | 2 { return this.input.winner === 0 ? 1 : 2; }

  private mat(color: string, o: { rough?: number; metal?: number; glow?: number } = {}) {
    const m = new MeshStandardMaterial({ color, roughness: o.rough ?? 0.7, metalness: o.metal ?? 0, emissive: o.glow ? color : '#000000', emissiveIntensity: o.glow ?? 0 });
    this.mats.push(m);
    return m;
  }
  private box(g: Group, m: MeshStandardMaterial, w: number, h: number, d: number, x: number, y: number, z: number, shadow = true) {
    const b = new Mesh(new BoxGeometry(w, h, d), m);
    b.position.set(x, z + h / 2, y); b.castShadow = shadow; b.receiveShadow = true; b.raycast = () => {};
    g.add(b); return b;
  }

  /** Podest neben dem Tunnelmund; Oberkante = layout.podium.h. */
  private buildPodium(): Group {
    const root = new Group(), g = this.podiumBody, P = this.layout.podium, era = this.layout.era;
    root.add(g);
    if (era === 'classic') {
      // Tisch mit weißem Tuch bis zum Boden
      this.box(g, this.mat('#efeee9', { rough: 0.95 }), 0.95, P.h, 0.95, P.x, P.y, 0);
      this.box(g, this.mat('#2b3a63', { rough: 0.9 }), 0.97, 0.12, 0.97, P.x, P.y, P.h - 0.3);
    } else if (era === 'tv') {
      const cyl = new Mesh(new CylinderGeometry(0.42, 0.48, P.h, 32), this.mat('#1d2a4a', { rough: 0.35, metal: 0.2 }));
      cyl.position.set(P.x, P.h / 2, P.y); cyl.castShadow = true; g.add(cyl);
      const ring = new Mesh(new CylinderGeometry(0.47, 0.47, 0.05, 32), this.mat('#c9ccd2', { rough: 0.25, metal: 0.9 }));
      ring.position.set(P.x, P.h - 0.03, P.y); g.add(ring);
    } else {
      // Glassockel mit leuchtender Oberkante
      const base = new Mesh(new CylinderGeometry(0.5, 0.56, 0.18, 48), this.mat('#20242b', { rough: 0.3, metal: 0.5 }));
      base.position.set(P.x, 0.09, P.y); g.add(base);
      const glass = new Mesh(new CylinderGeometry(0.36, 0.36, P.h - 0.26, 48), new MeshStandardMaterial({ color: '#d9e6f2', roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.45 }));
      this.mats.push(glass.material as MeshStandardMaterial);
      glass.position.set(P.x, 0.18 + (P.h - 0.26) / 2, P.y); g.add(glass);
      const top = new Mesh(new CylinderGeometry(0.42, 0.42, 0.08, 48), this.mat('#f4f6fb', { glow: 0.9 }));
      top.position.set(P.x, P.h - 0.04, P.y); g.add(top);
    }
    return root;
  }

  /** Bühne vor der Haupttribüne: Fläche, Podest hinten, Treppen links und rechts, Rückwand, Fahnen. */
  private buildStage(): Group {
    const g = new Group(), body = this.stageBody, S = this.layout.stage, era = this.layout.era, [c1, c2] = this.input.colors;
    g.add(body);
    const deck = this.mat(era === 'classic' ? '#8a6a48' : '#2a2f38', { rough: 0.8 });
    const skirt = this.mat(era === 'classic' ? '#26365e' : '#151922', { rough: 0.95 });
    const back = S.y - S.d / 2;
    this.box(body, skirt, S.w, S.h - 0.06, S.d, 0, S.y, 0);
    this.box(body, deck, S.w + 0.1, 0.06, S.d + 0.1, 0, S.y, S.h - 0.06);
    // Podest für die hintere Reihe (bis an die Rückwand)
    if (S.riser > 0) { const d = (S.backY - back) * 2 + 0.4; this.box(body, deck, S.riserHalf * 2, S.riser, d, 0, back + d / 2, S.h); }
    // Treppen dort, wo die Spieler hinaufgehen (zur Seite oder nach vorn)
    const stepN = Math.max(3, Math.round(S.h / 0.2));
    for (const st of S.stairs) {
      const [fx, fy] = st.foot, [tx, ty] = st.top, side = Math.abs(fx - tx) > Math.abs(fy - ty);
      const ex = side ? fx - Math.sign(fx - tx) * 0.4 : tx, ey = side ? ty : fy - Math.sign(fy - ty) * 0.4;
      const sx = side ? tx + Math.sign(fx - tx) * 0.4 : tx, sy2 = side ? ty : ty + Math.sign(fy - ty) * 0.4;
      for (let k = 0; k < stepN; k++) {
        const f0 = k / stepN, f1 = (k + 1) / stepN, hgt = S.h * (1 - f0);
        const x0 = sx + (ex - sx) * f0, x1 = sx + (ex - sx) * f1, y0 = sy2 + (ey - sy2) * f0, y1 = sy2 + (ey - sy2) * f1;
        this.box(body, deck, side ? Math.abs(x1 - x0) + 0.02 : 2.2, hgt, side ? 2.2 : Math.abs(y1 - y0) + 0.02, (x0 + x1) / 2, (y0 + y1) / 2, 0);
      }
    }
    if (era !== 'classic') {
      const wall = this.mat(era === 'show' ? '#0c0f16' : '#1f2b4d', { rough: 0.6 });
      this.box(body, wall, S.w, S.back, 0.3, 0, back - 0.2, S.h);
      if (era === 'show') {
        // Lichtwand: Bänder in den Vereinsfarben des Siegers, Sterne als leuchtende Punkte
        this.box(body, this.mat(c1, { glow: 1.2 }), S.w - 0.6, 0.35, 0.05, 0, back - 0.02, S.h + S.back - 0.7, false);
        this.box(body, this.mat(c2, { glow: 1.0 }), S.w - 0.6, 0.2, 0.05, 0, back - 0.02, S.h + 0.35, false);
        const star = this.mat('#f3f1e6', { glow: 1.6 });
        for (let i = 0; i < 14; i++) this.box(body, star, 0.22, 0.22, 0.04, (i - 6.5) * ((S.w - 2) / 14), back - 0.01, S.h + S.back * 0.45 + Math.sin(i * 1.3) * 0.9, false);
      } else this.box(body, this.mat('#e9e6dc', { rough: 0.9 }), S.w - 1, 0.5, 0.05, 0, back - 0.02, S.h + S.back - 0.9, false);
    }
    // Fahnenmasten an den Ecken: Vereinsfarben des Siegers
    for (const s of [-1, 1]) {
      const x = s * (S.w / 2 + 0.4);
      this.box(g, this.mat('#c8ccd3', { metal: 0.8, rough: 0.3 }), 0.07, 6.5, 0.07, x, back + 0.2, 0);
      this.box(g, this.mat(s < 0 ? c1 : c2, { rough: 0.9 }), 1.5, 1, 0.03, x - s * 0.78, back + 0.2, 5.3);
    }
    if (this.layout.confetti > 0) this.confetti = this.buildConfetti(g);
    if (this.layout.sparks) this.sparks = this.buildSparks(g);
    return g;
  }

  private buildConfetti(g: Group): Points {
    const S = this.layout.stage, n = Math.round((this.high ? 5200 : 1800) * this.layout.confetti);
    const [c1, c2] = this.input.colors, cols = [c1, c2, '#e8c35a', '#e0e3e8', '#e8c35a', c1];
    const pos: number[] = [], vel: number[] = [], col: number[] = [], ph: number[] = [], c = new Color();
    const back = S.y - S.d / 2, top = S.h + Math.max(2, S.back);
    for (let i = 0; i < n; i++) {
      // Kanonen hinten links und rechts und über der Rückwand
      const k = i % 3, sx = k === 0 ? -1 : k === 1 ? 1 : (hash(i) - 0.5) * 1.6;
      pos.push(sx * (S.w / 2 - 0.5), top, back + 0.3);
      vel.push(-sx * (1.5 + hash(i * 3) * 6) + (hash(i * 7) - 0.5) * 6, 7 + hash(i * 5) * 9, 3 + hash(i * 11) * 9);
      c.set(cols[i % cols.length]); col.push(c.r, c.g, c.b);
      ph.push(hash(i * 13) * 0.6);
    }
    const geo = new BufferGeometry();
    geo.setAttribute('position', new Float32BufferAttribute(pos, 3)); geo.setAttribute('aVel', new Float32BufferAttribute(vel, 3));
    geo.setAttribute('aColor', new Float32BufferAttribute(col, 3)); geo.setAttribute('aPhase', new Float32BufferAttribute(ph, 1));
    const m = new ShaderMaterial({ uniforms: { uAge: { value: -1 } }, vertexShader: CONFETTI_VERT, fragmentShader: FRAG_SQUARE, transparent: true, depthWrite: false, blending: NormalBlending });
    const p = new Points(geo, m); p.frustumCulled = false; p.raycast = () => {};
    g.add(p);
    return p;
  }
  private buildSparks(g: Group): Points {
    const S = this.layout.stage, per = this.high ? 260 : 80, spots = 6;
    const pos: number[] = [], ph: number[] = [], dir: number[] = [];
    for (let s = 0; s < spots; s++) for (let i = 0; i < per; i++) {
      pos.push(((s + 0.5) / spots - 0.5) * (S.w - 1), S.h + 0.05, S.y + S.d / 2 - 0.25);
      ph.push(hash(s * 1000 + i)); const a = hash(i * 1.37 + s) * 6.28, r = hash(i * 2.9) * 0.5;
      dir.push(Math.cos(a) * r, Math.sin(a) * r);
    }
    const geo = new BufferGeometry();
    geo.setAttribute('position', new Float32BufferAttribute(pos, 3)); geo.setAttribute('aPhase', new Float32BufferAttribute(ph, 1)); geo.setAttribute('aDir', new Float32BufferAttribute(dir, 2));
    const m = new ShaderMaterial({ uniforms: { uTime: { value: 0 }, uOn: { value: 0 } }, vertexShader: SPARK_VERT, fragmentShader: FRAG_SPARK, transparent: true, depthWrite: false, blending: AdditiveBlending });
    const p = new Points(geo, m); p.frustumCulled = false; p.raycast = () => {};
    g.add(p);
    return p;
  }

  private placeTrophyOnPodium() {
    const P = this.layout.podium;
    this.trophy.position.set(P.x, P.h, P.y); this.trophy.rotation.set(0, 0, 0);
  }

  private looksOf(cast: CastMember[], award: boolean): FigureLook[] {
    const era = this.layout.era, I = this.input;
    // Siegerehrung: Team 0 = Sieger
    const side = (t: 0 | 1) => (award ? (t === 0 ? I.winner : (1 - I.winner) as 0 | 1) : t);
    return cast.map((c) => c.role === 'ref' ? REF[era] : c.role === 'official' ? SUIT
      : c.role === 'keeper' ? I.keepers[side(c.team as 0 | 1)]
        : c.role === 'kid' ? { ...I.kits[side(c.team as 0 | 1)], socks: '#f1f1ee' } : I.kits[side(c.team as 0 | 1)]);
  }

  /** Ablauf starten (`now` in Sekunden); `onLift` beim ersten Recken (Jubel der Fans). */
  play(phase: CeremonyPhase, now: number, onLift?: () => void) {
    this.clearFigures();
    this.phase = phase; this.start = now; this.onLift = onLift ?? null; this.lifted = false;
    this.script = phase === 'walkout' ? walkoutScript(this.layout) : phase === 'award' ? awardScript(this.layout) : null;
    this.stage.visible = phase === 'award';
    this.podium.visible = phase !== 'award';
    if (this.confetti) (this.confetti.material as ShaderMaterial).uniforms.uAge.value = -1;
    if (!this.script) { this.placeTrophyOnPodium(); return; }
    this.makeFigures();
    this.tick(now);
  }

  private clearFigures() {
    if (this.figures) { this.group.remove(this.figures.group); this.figures.dispose(); this.figures = null; }
    if (this.models) { this.group.remove(this.models.group); this.models.dispose(); this.models = null; }
  }
  private makeFigures() {
    if (!this.script) return;
    this.clearFigures();
    const looks = this.looksOf(this.script.cast, this.phase === 'award');
    if (this.modelsMap) { this.models = new CeremonyModels(this.script.cast, looks, this.modelsMap); this.group.add(this.models.group); return; }
    this.figures = new CeremonyFigures(this.script.cast, looks);
    this.group.add(this.figures.group);
  }

  /** Zeitpunkt eines guten Standbilds (ohne Animation): Spieler am Podest bzw. Pokal hoch. */
  get stillTime() { return this.script ? (this.script.liftAt >= 0 ? this.script.liftAt + 1.6 : 11) : 0; }

  tick(now: number) {
    const s = this.script;
    if (!s || (!this.figures && !this.models)) return;
    const t = now - this.start;
    this.lastNow = now;
    const f = s.at(t);
    // auf den Stufen und Flächen des Bühnenmodells stehen (die Rechnung kennt nur Rampe und Bühnenhöhe)
    if (this.ground) for (const a of f.actors) { const h = this.ground.heightAt(a.x, a.y); if (h !== null) a.z = h; }
    this.figures?.update(f.actors, now);
    this.models?.update(f.actors, now);
    const tr = f.trophy;
    this.trophy.position.set(tr.x, tr.z, tr.y); this.trophy.rotation.y = tr.heading;
    // fertige Figuren: der Pokal sitzt zwischen den Händen des Trägers (Fuß etwas unter den Händen, beim Recken darüber)
    if (this.models && tr.carrier >= 0) {
      const h = this.models.handsOf(tr.carrier, this.hv);
      if (h) {
        const lift = f.actors[tr.carrier].pose === 'lift', H = TROPHY_H[this.input.trophy] ?? 0.6;
        this.trophy.position.set(h.x, h.y - H * (lift ? 0.12 : 0.42), h.z);
      }
    }
    if (f.burst >= 0 && !this.lifted) { this.lifted = true; this.onLift?.(); }
    if (this.confetti) (this.confetti.material as ShaderMaterial).uniforms.uAge.value = f.burst;
    if (this.sparks) {
      const u = (this.sparks.material as ShaderMaterial).uniforms;
      u.uTime.value = now; u.uOn.value = f.burst >= 0 && f.burst < 7 ? Math.min(1, f.burst * 3) * (f.burst > 5.5 ? (7 - f.burst) / 1.5 : 1) : 0;
    }
  }

  dispose() {
    this.gone = true;
    this.figures?.dispose(); this.models?.dispose();
    for (const g of [this.podium, this.stage]) g.traverse((o: Object3D) => { const m = o as Mesh; if (m.isMesh || (o as Points).isPoints) { m.geometry.dispose(); if (m.material instanceof ShaderMaterial) m.material.dispose(); } });
    for (const m of this.mats) m.dispose();
  }
}
