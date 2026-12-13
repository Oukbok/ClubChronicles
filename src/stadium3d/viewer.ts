// =============================================================================
// STADION IN 3D – ANZEIGE. Szene (Boden, Rasen mit Linien, Licht mit Schatten),
// Kamera zum Drehen mit Grenzen (linke Maustaste dreht, Mausrad zoomt), Anklicken
// von Blöcken und Plätzen, Hervorhebungen, Beschriftungspunkte und Standbild. Gezeichnet wird nur bei Änderungen, nicht dauernd – das schont
// Grafikkarte und Akku. Wird erst beim Öffnen der 3D-Ansicht nachgeladen
// (eigenes Stück im Build), three.js liegt deshalb nicht im Hauptpaket.
// Körper: build.ts.
// =============================================================================
import {
  AmbientLight, CanvasTexture, Color, DirectionalLight, DoubleSide, HemisphereLight, Mesh, MeshStandardMaterial, PCFSoftShadowMap, PerspectiveCamera, SpotLight,
  PlaneGeometry, Raycaster, SRGBColorSpace, Scene, Shape, ShapeGeometry, Vector2, Vector3, WebGLRenderer,
} from 'three';
import { StadiumInput, StadiumModel, buildStadium } from './build';
import { Dim, PITCH_X, PITCH_Y } from './layout';
import { GROUND, Mat } from './palette';
import type { BlockId } from '../types';
import type { Object3D } from 'three';

export type { StadiumInput } from './build';

/** Rasen, Linien und Umlauf (Gras oder Laufbahn) als Bild auf einer Fläche in Größe der Vorderkante. */
function pitchTexture(dim: Dim, year: number): CanvasTexture {
  const S = 12; // Bildpunkte je Meter
  const cv = document.createElement('canvas');
  cv.width = Math.round(dim.fx * 2 * S); cv.height = Math.round(dim.fy * 2 * S);
  const c = cv.getContext('2d')!;
  const X = (x: number) => (x + dim.fx) * S, Y = (y: number) => (y + dim.fy) * S;
  const round = (hx: number, hy: number, r: number) => { c.beginPath(); c.roundRect(X(-hx), Y(-hy), hx * 2 * S, hy * 2 * S, r * S); };
  round(dim.fx, dim.fy, dim.r); c.clip();
  c.fillStyle = dim.track ? (year < 1972 ? GROUND.trackOld : GROUND.track) : GROUND.apron;
  c.fillRect(0, 0, cv.width, cv.height);
  if (dim.track) {
    // Bahnlinien und Innenraum der Laufbahn
    c.strokeStyle = GROUND.line; c.globalAlpha = 0.6; c.lineWidth = 0.08 * S;
    for (let i = 1; i < 8; i++) { round(dim.fx - i * 1.22, dim.fy - i * 1.22, Math.max(1, dim.r - i * 1.22)); c.stroke(); }
    c.globalAlpha = 1;
    round(dim.fx - 10, dim.fy - 10, dim.r - 10); c.fillStyle = GROUND.apron; c.fill();
  }
  // Rasen mit Mähstreifen
  const hx = PITCH_X / 2, hy = PITCH_Y / 2, n = 14;
  for (let i = 0; i < n; i++) { c.fillStyle = i % 2 ? GROUND.grassA : GROUND.grassB; c.fillRect(X(-hx - 2 + ((PITCH_X + 4) / n) * i), Y(-hy - 2), ((PITCH_X + 4) / n) * S + 1, (PITCH_Y + 4) * S); }
  c.strokeStyle = GROUND.line; c.fillStyle = GROUND.line; c.lineWidth = 0.14 * S; c.lineJoin = 'round';
  c.strokeRect(X(-hx), Y(-hy), PITCH_X * S, PITCH_Y * S);
  c.beginPath(); c.moveTo(X(0), Y(-hy)); c.lineTo(X(0), Y(hy)); c.stroke();
  c.beginPath(); c.arc(X(0), Y(0), 9.15 * S, 0, Math.PI * 2); c.stroke();
  c.beginPath(); c.arc(X(0), Y(0), 0.25 * S, 0, Math.PI * 2); c.fill();
  for (const s of [-1, 1]) {
    const gx = s * hx;
    c.strokeRect(X(Math.min(gx, gx - s * 16.5)), Y(-20.16), 16.5 * S, 40.32 * S);
    c.strokeRect(X(Math.min(gx, gx - s * 5.5)), Y(-9.16), 5.5 * S, 18.32 * S);
    c.beginPath(); c.arc(X(gx - s * 11), Y(0), 0.25 * S, 0, Math.PI * 2); c.fill();
    const a = Math.acos(5.5 / 9.15);
    c.beginPath(); c.arc(X(gx - s * 11), Y(0), 9.15 * S, s > 0 ? Math.PI - a : -a, s > 0 ? Math.PI + a : a); c.stroke();
    for (const t of [-1, 1]) { c.beginPath(); c.arc(X(gx), Y(t * hy), 1 * S, 0, Math.PI * 2); c.save(); c.beginPath(); c.rect(X(-hx), Y(-hy), PITCH_X * S, PITCH_Y * S); c.clip(); c.beginPath(); c.arc(X(gx), Y(t * hy), 1 * S, 0, Math.PI * 2); c.stroke(); c.restore(); }
  }
  const tex = new CanvasTexture(cv);
  tex.colorSpace = SRGBColorSpace;
  return tex;
}

/** Angeklicktes oder überfahrenes Ziel: Block oder Platz im Umfeld. */
export interface Target { block?: BlockId; venue?: string }
/** Hervorhebungen: Auswahl, ganze Tribüne, geplante Blöcke, Blöcke im Bau, gewählter Platz; was anklickbar ist. */
export interface Marks {
  selected?: BlockId | null; group?: BlockId[]; ghost?: BlockId[]; building?: BlockId[]; venue?: string | null;
  blocksActive?: boolean;
  /** Anklickbare Plätze (fehlt = alle). */
  venuesActive?: string[] | null;
}
export interface ViewerOptions {
  year?: number;
  onFrame?: () => void;
  onPick?: (t: Target | null, at: { clientX: number; clientY: number }) => void;
  onHover?: (t: Target | null) => void;
  /** Nach jedem Bild: Bildschirmlage der Beschriftungspunkte (CSS-Pixel im Canvas; hinter der Kamera = null). */
  onLabels?: (pos: Record<string, { x: number; y: number } | null>) => void;
}
type State = 'sel' | 'hover' | 'ghost' | 'build' | 'dim';
const TINT: Record<State, { emissive: string; k: number; opacity?: number }> = {
  sel: { emissive: '#ffffff', k: 0.2 }, hover: { emissive: '#ffffff', k: 0.1 }, ghost: { emissive: '#4aa3ff', k: 0.32 }, build: { emissive: '#e0a23a', k: 0.16 }, dim: { emissive: '#000000', k: 0, opacity: 0.35 },
};
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** Drehbare 3D-Ansicht in einem Canvas. `set` tauscht das Stadion, `still` liefert ein Standbild. */
export class StadiumViewer {
  private renderer: WebGLRenderer;
  private scene = new Scene();
  private camera = new PerspectiveCamera(32, 1, 1, 4000);
  private sun = new DirectionalLight('#fff6e6', 2.6);
  private hemi = new HemisphereLight('#e9f1f7', '#8d8a80', 1.5);
  private ambient = new AmbientLight('#ffffff', 0.35);
  /** Flutlicht der Abendansicht: vier Strahler aus den Ecken auf das Feld. */
  private floods: SpotLight[] = [];
  private night = false;
  private model: StadiumModel | null = null;
  private field: Mesh | null = null;
  private ground: Mesh;
  private plaza: Mesh | null = null;
  private raf = 0;
  private drag: { x: number; y: number; moved: number } | null = null;
  private marks: Marks = {};
  private hover: Target | null = null;
  private variants = new Map<string, MeshStandardMaterial>();
  private ray = new Raycaster();
  private off: (() => void)[] = [];
  /** Kamera: Drehwinkel um das Stadion, Höhenwinkel, Abstand (als Vielfaches des Stadionradius). */
  az = 0.5; el = 0.7; zoom = 3.3;
  frames = 0;

  constructor(private canvas: HTMLCanvasElement, private opts: ViewerOptions = {}) {
    this.renderer = new WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = PCFSoftShadowMap;
    this.scene.background = new Color(GROUND.sky);
    this.scene.add(this.hemi, this.ambient);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.bias = -0.0015;
    this.sun.shadow.normalBias = 1.2;
    this.scene.add(this.sun, this.sun.target);
    this.ground = new Mesh(new PlaneGeometry(3000, 3000), new MeshStandardMaterial({ color: GROUND.land, roughness: 1 }));
    this.ground.rotation.x = -Math.PI / 2;
    this.ground.position.y = -0.05;
    this.ground.receiveShadow = true;
    this.scene.add(this.ground);
    this.bind();
  }

  private bind() {
    const cv = this.canvas;
    const on = <K extends keyof HTMLElementEventMap>(el: HTMLElement | Window, k: K, f: (e: HTMLElementEventMap[K]) => void, o?: AddEventListenerOptions) => {
      el.addEventListener(k, f as EventListener, o); this.off.push(() => el.removeEventListener(k, f as EventListener, o));
    };
    on(cv, 'pointerdown', (e) => { if (e.button !== 0) return; this.drag = { x: e.clientX, y: e.clientY, moved: 0 }; cv.setPointerCapture(e.pointerId); });
    on(cv, 'pointermove', (e) => {
      if (!this.drag) { this.setHover(this.pick(e.clientX, e.clientY)); return; }
      this.drag.moved += Math.abs(e.clientX - this.drag.x) + Math.abs(e.clientY - this.drag.y);
      if (this.drag.moved < 5) return;
      this.az -= (e.clientX - this.drag.x) * 0.006;
      this.el = clamp(this.el + (e.clientY - this.drag.y) * 0.005, 0.2, 1.4);
      this.drag = { x: e.clientX, y: e.clientY, moved: this.drag.moved };
      this.render();
    });
    const up = (e: PointerEvent) => {
      // Klick (kaum bewegt) wählt aus, Ziehen dreht nur
      if (this.drag && this.drag.moved < 5 && e.type === 'pointerup') this.opts.onPick?.(this.pick(e.clientX, e.clientY), { clientX: e.clientX, clientY: e.clientY });
      this.drag = null; try { cv.releasePointerCapture(e.pointerId); } catch { /* schon gelöst */ } };
    on(cv, 'pointerup', up); on(cv, 'pointercancel', up);
    on(cv, 'pointerleave', () => { if (!this.drag) this.setHover(null); });
    on(cv, 'wheel', (e) => { e.preventDefault(); this.zoom = clamp(this.zoom * Math.exp(e.deltaY * 0.0012), 0.7, 5.5); this.render(); }, { passive: false });
  }

  /** Neues Stadion anzeigen (das alte wird freigegeben). */
  set(input: StadiumInput) {
    if (this.model) { this.scene.remove(this.model.group); this.model.dispose(); }
    const trackChanged = !this.field || this.model?.dim.track !== !!input.track;
    this.model = buildStadium(input);
    this.scene.add(this.model.group);
    for (const m of this.variants.values()) m.dispose();
    this.variants.clear();
    this.applyMarks();
    if (trackChanged) {
      if (this.field) { this.scene.remove(this.field); this.field.geometry.dispose(); const m = this.field.material as MeshStandardMaterial; m.map?.dispose(); m.dispose(); }
      const d = this.model.dim;
      const tex = pitchTexture(d, this.opts.year ?? 2000);
      tex.anisotropy = this.renderer.capabilities.getMaxAnisotropy();
      this.field = new Mesh(new PlaneGeometry(d.fx * 2, d.fy * 2), new MeshStandardMaterial({ map: tex, roughness: 1, transparent: true, alphaTest: 0.5 }));
      this.field.rotation.x = -Math.PI / 2;
      this.field.receiveShadow = true;
      this.scene.add(this.field);
    }
    // Befestigter Vorplatz rund um die Tribünen
    if (this.plaza) { this.scene.remove(this.plaza); this.plaza.geometry.dispose(); (this.plaza.material as MeshStandardMaterial).dispose(); }
    {
      const d = this.model.dim, o = this.model.plaza, hx = d.fx + o, hy = d.fy + o, rr = d.r + o;
      const s = new Shape();
      s.moveTo(-hx + rr, -hy); s.lineTo(hx - rr, -hy); s.absarc(hx - rr, -hy + rr, rr, -Math.PI / 2, 0, false); s.lineTo(hx, hy - rr); s.absarc(hx - rr, hy - rr, rr, 0, Math.PI / 2, false);
      s.lineTo(-hx + rr, hy); s.absarc(-hx + rr, hy - rr, rr, Math.PI / 2, Math.PI, false); s.lineTo(-hx, -hy + rr); s.absarc(-hx + rr, -hy + rr, rr, Math.PI, Math.PI * 1.5, false);
      this.plaza = new Mesh(new ShapeGeometry(s, 24), new MeshStandardMaterial({ color: GROUND.plaza, roughness: 1, side: DoubleSide }));
      this.plaza.rotation.x = -Math.PI / 2; this.plaza.position.y = -0.03; this.plaza.receiveShadow = true;
      this.scene.add(this.plaza);
    }
    this.applyLight();
    // Sonne von vorne links oben; der Schattenbereich deckt das ganze Stadion ab
    const r = Math.hypot(this.model.dim.fx + this.model.plaza, this.model.dim.fy + this.model.plaza) + 30;
    this.sun.position.set(-r * 0.7, r * 1.25, r * 0.8);
    const sc = this.sun.shadow.camera;
    sc.left = -r; sc.right = r; sc.top = r; sc.bottom = -r; sc.near = 1; sc.far = r * 4;
    sc.updateProjectionMatrix();
    this.render();
  }

  /** Gezeichnete Zuschauer (für Tests). */
  get crowdCount() { return this.model?.crowd ?? 0; }
  /** Abendansicht mit Flutlicht ein- oder ausschalten (Spieltagsansicht). */
  setNight(on: boolean) { if (this.night === on) return; this.night = on; this.applyLight(); this.render(); }
  private applyLight() {
    const n = this.night;
    this.scene.background = new Color(n ? GROUND.night : GROUND.sky);
    this.hemi.intensity = n ? 0.22 : 1.5; this.ambient.intensity = n ? 0.1 : 0.35;
    this.sun.intensity = n ? 0.12 : 2.6; this.sun.color.set(n ? '#9db4d8' : '#fff6e6');
    for (const f of this.floods) { this.scene.remove(f, f.target); f.dispose(); }
    this.floods = [];
    if (!n || !this.model) return;
    const d = this.model.dim, h = Math.max(38, this.model.height + 10);
    for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      // ohne Abnahme mit der Entfernung: das Feld und die Ränge sind gleichmäßig hell, das Umfeld bleibt dunkel
      const s = new SpotLight('#fff8ea', 1.5, 0, 1.02, 0.55, 0);
      s.position.set(sx * (d.fx + this.model.depth * 0.9), h, sz * (d.fy + this.model.depth * 0.9));
      s.target.position.set(-sx * d.fx * 0.25, 0, -sz * d.fy * 0.25);
      this.scene.add(s, s.target); this.floods.push(s);
    }
  }

  /** Größe an das Canvas anpassen (nach Layout-Änderungen aufrufen). */
  resize() {
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.render();
  }

  private place() {
    const r = this.model?.radius ?? 120, dist = r * this.zoom;
    const ty = (this.model?.height ?? 10) * 0.25;
    this.camera.position.set(Math.sin(this.az) * Math.cos(this.el) * dist, ty + Math.sin(this.el) * dist, Math.cos(this.az) * Math.cos(this.el) * dist);
    this.camera.lookAt(0, ty, 0);
  }
  private draw() {
    this.place(); this.renderer.render(this.scene, this.camera); this.frames++; this.canvas.dataset.frames = String(this.frames);
    if (this.opts.onLabels && this.model) {
      const out: Record<string, { x: number; y: number } | null> = {};
      for (const [k, a] of Object.entries(this.model.anchors)) out[k] = this.project(a);
      this.opts.onLabels(out);
    }
    this.opts.onFrame?.();
  }
  /** Spiel-Koordinaten (z oben) → CSS-Pixel im Canvas. */
  private project(a: [number, number, number]): { x: number; y: number } | null {
    const v = new Vector3(a[0], a[2], a[1]).project(this.camera);
    if (v.z > 1) return null;
    return { x: ((v.x + 1) / 2) * this.canvas.clientWidth, y: ((1 - v.y) / 2) * this.canvas.clientHeight };
  }

  private targetOf(o: Object3D | null): Target | null {
    for (let x = o; x; x = x.parent) {
      if (x.userData.blockId) return this.marks.blocksActive === false ? null : { block: x.userData.blockId };
      if (x.userData.venueKey) return this.marks.venuesActive && !this.marks.venuesActive.includes(x.userData.venueKey) ? null : { venue: x.userData.venueKey };
    }
    return null;
  }
  /** Ziel unter einem Bildschirmpunkt (Fensterkoordinaten). Nicht anklickbare Teile verdecken dahinter Liegendes trotzdem. */
  pick(clientX: number, clientY: number): Target | null {
    if (!this.model) return null;
    const r = this.canvas.getBoundingClientRect();
    this.place(); this.camera.updateMatrixWorld();
    this.ray.setFromCamera(new Vector2(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1), this.camera);
    const hit = this.ray.intersectObject(this.model.group, true)[0];
    return hit ? this.targetOf(hit.object) : null;
  }
  private setHover(t: Target | null) {
    if ((t?.block ?? null) === (this.hover?.block ?? null) && (t?.venue ?? null) === (this.hover?.venue ?? null)) return;
    this.hover = t;
    this.canvas.style.cursor = t ? 'pointer' : '';
    this.applyMarks();
    this.opts.onHover?.(t);
    this.render();
  }
  /** Hervorhebungen setzen (Auswahl, Entwurf, Bau, anklickbare Teile). */
  setMarks(m: Marks) { this.marks = m; this.canvas.dataset.ghost = String(m.ghost?.length ?? 0); this.applyMarks(); this.render(); }
  private variant(state: State, key: Mat): MeshStandardMaterial {
    const id = state + ':' + key;
    let v = this.variants.get(id);
    if (!v) {
      const t = TINT[state];
      v = this.model!.mats[key].clone();
      v.emissive = new Color(t.emissive); v.emissiveIntensity = t.k;
      if (t.opacity != null) { v.transparent = true; v.opacity = t.opacity; v.depthWrite = false; }
      this.variants.set(id, v);
    }
    return v;
  }
  private applyMarks() {
    if (!this.model) return;
    const m = this.marks;
    for (const g of this.model.group.children) {
      const b = g.userData.blockId as BlockId | undefined, vk = g.userData.venueKey as string | undefined;
      if (!b && !vk) continue;
      let st: State | null = null;
      if (b) st = m.selected === b || m.group?.includes(b) ? 'sel' : m.building?.includes(b) ? 'build' : m.ghost?.includes(b) ? 'ghost' : this.hover?.block === b ? 'hover' : m.blocksActive === false ? 'dim' : null;
      else st = m.venue === vk ? 'sel' : m.venuesActive && !m.venuesActive.includes(vk!) ? 'dim' : this.hover?.venue === vk ? 'hover' : null;
      for (const c of g.children) { const mesh = c as Mesh; if (!mesh.userData.mat) continue; mesh.material = st ? this.variant(st, mesh.userData.mat) : this.model.mats[mesh.userData.mat as Mat]; }
    }
  }
  /** Für Tests: ein sichtbarer, anklickbarer Bildschirmpunkt (Fensterkoordinaten) eines Blocks oder Platzes. */
  screenOf(t: Target): { x: number; y: number } | null {
    if (!this.model) return null;
    const g = this.model.group.children.find((c) => (t.block && c.userData.blockId === t.block) || (t.venue && c.userData.venueKey === t.venue));
    if (!g) return null;
    const r = this.canvas.getBoundingClientRect();
    this.place(); this.camera.updateMatrixWorld();
    for (const c of g.children) {
      const p = (c as Mesh).geometry.getAttribute('position');
      const step = Math.max(3, Math.floor(p.count / 40 / 3) * 3);
      for (let i = 0; i + 2 < p.count; i += step) {
        // Mitte eines Dreiecks, damit der Strahl sicher die Fläche trifft
        const v = new Vector3((p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3, (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3).project(this.camera);
        if (v.z > 1 || Math.abs(v.x) > 0.96 || Math.abs(v.y) > 0.9) continue;
        const x = r.left + ((v.x + 1) / 2) * r.width, y = r.top + ((1 - v.y) / 2) * r.height;
        const hit = this.pick(x, y);
        if (hit && (hit.block ?? null) === (t.block ?? null) && (hit.venue ?? null) === (t.venue ?? null)) return { x, y };
      }
    }
    return null;
  }
  /** Neu zeichnen beim nächsten Bild. */
  render() { if (this.raf) return; this.raf = requestAnimationFrame(() => { this.raf = 0; this.draw(); }); }
  /** Standbild der aktuellen Ansicht. */
  still(type = 'image/jpeg', quality = 0.9): string { this.draw(); return this.canvas.toDataURL(type, quality); }

  dispose() {
    cancelAnimationFrame(this.raf);
    this.off.forEach((f) => f());
    this.model?.dispose();
    for (const m of this.variants.values()) m.dispose();
    if (this.field) { this.field.geometry.dispose(); const m = this.field.material as MeshStandardMaterial; m.map?.dispose(); m.dispose(); }
    if (this.plaza) { this.plaza.geometry.dispose(); (this.plaza.material as MeshStandardMaterial).dispose(); }
    this.ground.geometry.dispose(); (this.ground.material as MeshStandardMaterial).dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }
}

/** Standbild eines Stadions ohne sichtbares Canvas (Übersichtsbild, Ausweichstadion …). */
export function stadiumStill(input: StadiumInput, width = 960, height = 540, view?: { az?: number; el?: number; zoom?: number; year?: number }): string {
  const cv = document.createElement('canvas');
  cv.width = width; cv.height = height;
  Object.assign(cv.style, { width: `${width}px`, height: `${height}px` });
  const v = new StadiumViewer(cv, { year: view?.year });
  // ohne Layout hat das Canvas keine clientWidth – Größe direkt setzen
  (v as unknown as { renderer: WebGLRenderer }).renderer.setPixelRatio(1);
  (v as unknown as { renderer: WebGLRenderer }).renderer.setSize(width, height, false);
  (v as unknown as { camera: PerspectiveCamera }).camera.aspect = width / height;
  (v as unknown as { camera: PerspectiveCamera }).camera.updateProjectionMatrix();
  if (view?.az != null) v.az = view.az;
  if (view?.el != null) v.el = view.el;
  if (view?.zoom != null) v.zoom = view.zoom;
  v.set(input);
  const url = v.still();
  v.dispose();
  return url;
}
