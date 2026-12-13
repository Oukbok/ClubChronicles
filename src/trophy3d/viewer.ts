// =============================================================================
// POKALE IN 3D – ANZEIGE. Ein Pokal auf durchsichtigem Grund: Spiegelungen aus einer
// Studio-Umgebung (RoomEnvironment), weiches Licht von links oben, Schattenfleck am Fuß.
// Ziehen mit der Maus dreht, sonst dreht er sich langsam von selbst. Gezeichnet wird nur,
// solange er sichtbar ist. Standbilder (Museum) kommen aus einem gemeinsamen Zeichner.
// Wird erst beim ersten Pokal nachgeladen (eigenes Stück im Build, wie stadium3d).
// =============================================================================
import {
  Box3, BufferAttribute, BufferGeometry, CanvasTexture, DirectionalLight, Group, HemisphereLight, Mesh, MeshBasicMaterial, NeutralToneMapping,
  PerspectiveCamera, PlaneGeometry, PMREMGenerator, Scene, SRGBColorSpace, Vector3, WebGLRenderer, type Material, type Object3D,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { TROPHY_MODELS, trophyModelUrl, type TrophyModelFile } from '../data/trophyModels';
import { eraOf, type TrophyDesignId, type TrophyEra } from './designs';
import { buildTrophy } from './models';
import { mat } from './parts';

export interface TrophyViewerOpts { spin?: boolean; /** Neigung der Kamera (Grad) */ tilt?: number }

const files = new Map<string, Promise<Group | null>>();

/** GLB einmal laden (geteilt zwischen allen Anzeigen); null = Datei fehlt oder ist kaputt. */
function loadFile(m: TrophyModelFile): Promise<Group | null> {
  const url = trophyModelUrl(m);
  let p = files.get(url);
  if (!p) {
    p = new GLTFLoader().loadAsync(url).then((gl) => gl.scene as unknown as Group).catch(() => null);
    files.set(url, p);
  }
  return p;
}

/** Dreiecke eines Netzes nach Höhe auf zwei Werkstoffe verteilen (Sockel unten, Metall oben). */
function splitByHeight(src: Mesh, cut: number, low: Material, high: Material): Object3D {
  const geo = (src.geometry.index ? src.geometry.toNonIndexed() : src.geometry.clone()) as BufferGeometry;
  geo.applyMatrix4(src.matrixWorld);
  const pos = geo.getAttribute('position');
  const nrm = geo.getAttribute('normal');
  const parts: [number[], number[]][] = [[[], []], [[], []]];
  for (let t = 0; t < pos.count; t += 3) {
    const y = (pos.getY(t) + pos.getY(t + 1) + pos.getY(t + 2)) / 3;
    const [p, n] = parts[y < cut ? 0 : 1];
    for (let k = 0; k < 3; k++) {
      p.push(pos.getX(t + k), pos.getY(t + k), pos.getZ(t + k));
      if (nrm) n.push(nrm.getX(t + k), nrm.getY(t + k), nrm.getZ(t + k));
    }
  }
  const out = new Group();
  parts.forEach(([p, n], i) => {
    if (!p.length) return;
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(p), 3));
    if (n.length) g.setAttribute('normal', new BufferAttribute(new Float32Array(n), 3)); else g.computeVertexNormals();
    const m = new Mesh(g, i ? high : low);
    m.castShadow = true;
    out.add(m);
  });
  return out;
}

const PLINTH_MAT: Record<TrophyEra, Parameters<typeof mat>[0]> = { classic: 'wood', tv: 'lacquer', modern: 'marbleDark' };

/** Modell aus der Datei mit den Werkstoffen des Spiels (falls die Datei keine eigenen behalten soll). */
function dress(file: Group, m: TrophyModelFile, era: TrophyEra): Group {
  const g = new Group();
  const copy = file.clone(true);
  copy.updateMatrixWorld(true);
  const box = new Box3().setFromObject(copy);
  if (m.keepMaterials) { g.add(copy); return g; }
  const cut = box.min.y + (box.max.y - box.min.y) * (m.base ?? 0);
  copy.traverse((o) => {
    if ((o as Mesh).isMesh) g.add(splitByHeight(o as Mesh, cut, mat(PLINTH_MAT[era], era), mat(m.metal ?? 'silver', era)));
  });
  return g;
}

/** Höhe 1, Fuß auf y = 0, mittig. */
function normalize(o: Object3D): Group {
  const wrap = new Group();
  wrap.add(o);
  o.updateMatrixWorld(true);
  const box = new Box3().setFromObject(o);
  const size = box.getSize(new Vector3());
  const s = 1 / Math.max(size.y, 1e-6);
  o.scale.multiplyScalar(s);
  const c = box.getCenter(new Vector3());
  o.position.set(-c.x * s, -box.min.y * s, -c.z * s);
  return wrap;
}

/** Fertiger Pokal: Datei (falls freigeschaltet und ladbar), sonst das gebaute Modell. */
export async function trophyObject(id: TrophyDesignId, year: number): Promise<Group> {
  const era = eraOf(year);
  const m = TROPHY_MODELS[id];
  if (m) {
    const file = await loadFile(m);
    if (file) return normalize(dress(file, m, era));
  }
  return normalize(buildTrophy(id, era));
}

/** Weicher Schattenfleck unter dem Fuß. */
function shadowDisc(): Mesh {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 128;
  const c = cv.getContext('2d')!;
  const gr = c.createRadialGradient(64, 64, 4, 64, 64, 62);
  gr.addColorStop(0, 'rgba(0,0,0,0.45)');
  gr.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = gr; c.fillRect(0, 0, 128, 128);
  const m = new Mesh(new PlaneGeometry(0.9, 0.9), new MeshBasicMaterial({ map: new CanvasTexture(cv), transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.001;
  return m;
}

/** Bühne: Szene, Licht, Kamera – gemeinsam für Live-Anzeige und Standbild. */
class Stage {
  scene = new Scene();
  camera = new PerspectiveCamera(28, 1, 0.05, 20);
  holder = new Group();
  constructor(renderer: WebGLRenderer, tilt = 8) {
    const pm = new PMREMGenerator(renderer);
    this.scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    pm.dispose();
    this.scene.add(new HemisphereLight(0xffffff, 0x404650, 0.6));
    const key = new DirectionalLight(0xffffff, 2.2);
    key.position.set(-2, 3, 2.5);
    this.scene.add(key);
    const rim = new DirectionalLight(0xdfe8ff, 1.2);
    rim.position.set(2.5, 1.5, -2);
    this.scene.add(rim);
    this.scene.add(this.holder, shadowDisc());
    const a = (tilt * Math.PI) / 180;
    const d = 3.1;
    this.camera.position.set(0, 0.5 + Math.sin(a) * d, Math.cos(a) * d);
    this.camera.lookAt(0, 0.5, 0);
  }
  set(o: Object3D) {
    for (const c of [...this.holder.children]) this.holder.remove(c);
    this.holder.add(o);
    // breite Pokale (Henkel, Teller von der Seite) kleiner, damit sie beim Drehen nicht anstoßen
    const box = new Box3().setFromObject(o);
    const reach = Math.max(Math.hypot(box.max.x, box.max.z), Math.hypot(box.min.x, box.min.z), Math.hypot(box.max.x, box.min.z), Math.hypot(box.min.x, box.max.z));
    const k = Math.min(1, 0.42 / Math.max(reach, 1e-3));
    this.holder.scale.setScalar(k);
    this.holder.position.y = (1 - k) * 0.5;
  }
}

function makeRenderer(canvas?: HTMLCanvasElement): WebGLRenderer {
  const r = new WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: !canvas });
  r.outputColorSpace = SRGBColorSpace;
  r.toneMapping = NeutralToneMapping;
  r.toneMappingExposure = 1.05;
  r.setClearColor(0x000000, 0);
  return r;
}

/** Live-Anzeige auf einer Leinwand: dreht sich, Ziehen dreht von Hand. */
export class TrophyViewer {
  private r: WebGLRenderer;
  private stage: Stage;
  private raf = 0;
  private visible = true;
  private angle = -0.5;
  private drag: { x: number; a: number } | null = null;
  private idleSince = 0;
  private io: IntersectionObserver;
  private last = 0;
  private spin: boolean;
  private token = 0;
  constructor(private canvas: HTMLCanvasElement, opts: TrophyViewerOpts = {}) {
    this.r = makeRenderer(canvas);
    this.r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.stage = new Stage(this.r, opts.tilt);
    this.spin = opts.spin !== false && !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    canvas.addEventListener('pointerdown', this.down);
    window.addEventListener('pointermove', this.move);
    window.addEventListener('pointerup', this.up);
    this.io = new IntersectionObserver((e) => { this.visible = e.some((x) => x.isIntersecting); this.kick(); });
    this.io.observe(canvas);
  }
  async show(id: TrophyDesignId, year: number): Promise<void> {
    const t = ++this.token;
    const o = await trophyObject(id, year);
    if (t !== this.token) return;
    this.stage.set(o);
    this.resize();
    this.kick();
  }
  resize() {
    const w = this.canvas.clientWidth || 1, h = this.canvas.clientHeight || 1;
    this.r.setSize(w, h, false);
    this.stage.camera.aspect = w / h;
    // schmale Flächen: weiter weg, damit der Pokal ganz hineinpasst
    this.stage.camera.zoom = Math.min(1, (w / h) * 1.45);
    this.stage.camera.updateProjectionMatrix();
    this.draw();
  }
  private down = (e: PointerEvent) => { this.drag = { x: e.clientX, a: this.angle }; this.canvas.setPointerCapture?.(e.pointerId); this.kick(); };
  private move = (e: PointerEvent) => { if (!this.drag) return; this.angle = this.drag.a + (e.clientX - this.drag.x) * 0.012; this.draw(); };
  private up = () => { if (!this.drag) return; this.drag = null; this.idleSince = performance.now(); this.kick(); };
  private kick() { if (!this.raf && this.visible && !document.hidden) { this.last = performance.now(); this.raf = requestAnimationFrame(this.tick); } }
  private tick = (now: number) => {
    this.raf = 0;
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    const resting = !this.drag && now - this.idleSince > 1500;
    if (this.spin && resting) this.angle += dt * 0.45;
    this.draw();
    if (this.visible && !document.hidden && (this.spin || this.drag)) this.raf = requestAnimationFrame(this.tick);
  };
  draw() { this.stage.holder.rotation.y = this.angle; this.r.render(this.stage.scene, this.stage.camera); }
  dispose() {
    cancelAnimationFrame(this.raf);
    this.io.disconnect();
    this.canvas.removeEventListener('pointerdown', this.down);
    window.removeEventListener('pointermove', this.move);
    window.removeEventListener('pointerup', this.up);
    this.r.dispose();
  }
}

let shared: { r: WebGLRenderer; stage: Stage } | null = null;
const stills = new Map<string, Promise<string>>();

/** Standbild eines Pokals (PNG als data-URL), ein Zeichner für alle; je Form/Epoche/Größe einmal. */
export function trophyStill(id: TrophyDesignId, year: number, w = 240, h = 300, angle = -0.5): Promise<string> {
  const key = `${id}|${eraOf(year)}|${w}x${h}|${angle}`;
  let p = stills.get(key);
  if (!p) {
    p = trophyObject(id, year).then((o) => {
      if (!shared) { const r = makeRenderer(); shared = { r, stage: new Stage(r) }; }
      const { r, stage } = shared;
      r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      r.setSize(w, h, false);
      stage.camera.aspect = w / h;
      stage.camera.zoom = Math.min(1, (w / h) * 1.45);
      stage.camera.updateProjectionMatrix();
      stage.set(o);
      stage.holder.rotation.y = angle;
      r.render(stage.scene, stage.camera);
      return r.domElement.toDataURL('image/png');
    });
    stills.set(key, p);
  }
  return p;
}
