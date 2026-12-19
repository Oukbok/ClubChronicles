// =============================================================================
// STADION IN 3D – ANZEIGE. Szene (Boden, Rasen mit Linien, Licht mit Schatten),
// Kamera zum Drehen mit Grenzen (linke Maustaste dreht, Mausrad zoomt), Anklicken
// von Blöcken und Plätzen, Hervorhebungen, Beschriftungspunkte und Standbild. Gezeichnet wird nur bei Änderungen, nicht dauernd – das schont
// Grafikkarte und Akku. Wird erst beim Öffnen der 3D-Ansicht nachgeladen
// (eigenes Stück im Build), three.js liegt deshalb nicht im Hauptpaket.
// Körper: build.ts.
// =============================================================================
import { applyFloraTextures } from './flora/textures';
import { floraWeather } from './flora/instances';
import {
  AmbientLight, CanvasTexture, Color, Fog, NeutralToneMapping, DirectionalLight, DoubleSide, HemisphereLight, Mesh, MeshStandardMaterial, PCFShadowMap, PerspectiveCamera, SpotLight,
  HalfFloatType, WebGLRenderTarget, PlaneGeometry, Raycaster, SRGBColorSpace, Scene, Path, Texture, DepthTexture, Material, OrthographicCamera, BufferGeometry, Float32BufferAttribute, FrontSide, BackSide, MeshDepthMaterial, Camera, Shape, ShapeGeometry, Vector2, Vector3, WebGLRenderer,
} from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { SMAAPass } from 'three/examples/jsm/postprocessing/SMAAPass.js';
import { StadiumInput, StadiumModel, buildStadiumSteps, detailLod, type PartialBuild } from './build';
import { Dim, PITCH_X, PITCH_Y } from './layout';
import { GROUND, LIGHT, Mat, SKY } from './palette';
import { Surfaces, applyFacades, skyEnvironment } from './look';
import { HifiSurfaces } from './hifi/surfaces';
import { qualitySetting, stadiumQuality, type QualityTier } from '../ui/stadiumQuality';
import { seatLod } from './seats';
import type { BlockId } from '../types';
import type { Object3D, Light, ShaderMaterial } from 'three';
import { plotAt } from './neighbourhood';
import { Acc } from './acc';
import { buildCampus, type CampusSite } from './campus';
import { Actors } from './actors';
import './safeNormals';
import { buildProps, loadModels, modelsSettled } from './props';
import { grassDetail, turfMaterial } from './turf';
import { bakeCrowdCards, bakeCrowdCardsStep } from './crowdModels';
import { CeremonyView, type CeremonyInput, type CeremonyPhase } from './ceremony';
import { loadCeremonyModels } from './ceremonyModels';
import { addTrainingMoves } from './trainingMoves';
import { BoxGeometry, Group } from 'three';
import { CLEAR_DAY, CLEAR_NIGHT, WeatherRig, compass, fogRange, lightingOf, type SceneConditions } from '../weather3d/rig';
import { disposeGroup, lightCones, weatherSurfaces, type SurfaceKind } from '../weather3d/surfaces';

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
export interface Target { block?: BlockId; venue?: string; plot?: string }
/** Hervorhebungen: Auswahl, ganze Tribüne, geplante Blöcke, Blöcke im Bau, gewählter Platz; was anklickbar ist. */
export interface Marks {
  selected?: BlockId | null; group?: BlockId[]; ghost?: BlockId[]; building?: BlockId[]; venue?: string | null;
  blocksActive?: boolean;
  /** Anklickbare Plätze (fehlt = alle). */
  venuesActive?: string[] | null;
  /** Gewähltes Grundstück der Nachbarschaft (Rahmen in Vereinsfarbe) und ob Grundstücke anklickbar sind. */
  plot?: string | null; plotsActive?: boolean;
  /** Grundstücke, die man gerade kaufen kann (gelber Streifen am Rand, solange Grundstücke anklickbar sind). */
  plotsBuyable?: string[];
  /** Blöcke, die beim Überfahren gemeinsam aufleuchten (Planer: die ganze Tribüne statt eines Blocks). */
  link?: BlockId[][];
  /** Planer Vereinsviertel: Gebäude halb durchsichtig auf dem Grundstück (`sites` = Belegung danach, `key` = das geplante) und Grundstücke der Bonus-Partner (gelber Rahmen, kaufbare Grundstücke dann ohne Streifen). */
  plotPreview?: { plot: string; key: string; sites: CampusSite[]; size: number; year?: number; partners: string[] } | null;
}
export interface ViewerOptions {
  year?: number;
  /** In Schritten über mehrere Bilder bauen (Seite Stadion & Gelände); sonst sofort (Tests, Standbilder). */
  steps?: boolean;
  /** Shader übersetzt, Bilder und Formen hochgeladen: das Stadion ist bereit (auch unsichtbar). */
  onWarm?: () => void;
  /** Grafikstufe. `high` (Desktop mit Grafikkarte): einzelne Sitze, rundere Zuschauer, schärfere Oberflächen, weiche Schatten in
   *  Ecken und Fugen, Lichtschein am Abend. `low`: Rückfall für schwache Rechner. Fehlt: nach Grafikkarte und Einstellung. */
  quality?: QualityTier;
  /** Kleine Animationen (Training, Leute, Baustellen). Fehlt: an in der hohen Stufe, aus mit localStorage `fm_stadium_anim` = 0. */
  animate?: boolean;
  onFrame?: () => void;
  onPick?: (t: Target | null, at: { clientX: number; clientY: number; shiftKey?: boolean; ctrlKey?: boolean; metaKey?: boolean }) => void;
  onHover?: (t: Target | null) => void;
  /** Nach jedem Bild: Bildschirmlage der Beschriftungspunkte (CSS-Pixel im Canvas; hinter der Kamera = null). */
  onLabels?: (pos: Record<string, { x: number; y: number } | null>) => void;
}
type State = 'sel' | 'hover' | 'ghost' | 'build' | 'dim';
// Gewählt leuchtet lila wie die Hervorhebung im ganzen Spiel (Wunsch Pascal 15.12.2026: gewählte Tribünen leuchten auf)
const TINT: Record<State, { emissive: string; k: number; opacity?: number }> = {
  sel: { emissive: '#9a6ae0', k: 0.42 }, hover: { emissive: '#ffffff', k: 0.1 }, ghost: { emissive: '#4aa3ff', k: 0.32 }, build: { emissive: '#e0a23a', k: 0.16 }, dim: { emissive: '#000000', k: 0, opacity: 0.35 },
};
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** Drehbare 3D-Ansicht in einem Canvas. `set` tauscht das Stadion, `still` liefert ein Standbild. */
/** Kleinster Zoom: rund 12 m Abstand zum Blickpunkt, also mitten im Stadion. */
const ZOOM_IN = 0.07;
/** Lichtkegel des Flutlichts (Einstellungen › Anzeige › 3D-Grafik): 0 aus, 1 dezent (nur bei Dunst), 2 kräftig (immer). */
function coneLevel(): number { try { const v = localStorage.getItem('fm_stadium_cones'); return v === 'aus' ? 0 : v === 'kraeftig' ? 2 : 1; } catch { return 1; } }
/** Tasten der Kamera: [vor, rechts, drehen]. */
const KEY_MOVE: Record<string, [number, number, number]> = {
  KeyW: [1, 0, 0], ArrowUp: [1, 0, 0], KeyS: [-1, 0, 0], ArrowDown: [-1, 0, 0],
  KeyA: [0, -1, 0], ArrowLeft: [0, -1, 0], KeyD: [0, 1, 0], ArrowRight: [0, 1, 0],
  KeyQ: [0, 0, -1], KeyE: [0, 0, 1],
};

export class StadiumViewer {
  private renderer: WebGLRenderer;
  private scene = new Scene();
  private camera = new PerspectiveCamera(32, 1, 0.5, 4000);
  private sun = new DirectionalLight(LIGHT.sun, LIGHT.day.sun);
  private hemi = new HemisphereLight(LIGHT.skyFill, LIGHT.groundFill, LIGHT.day.hemi);
  private ambient = new AmbientLight(LIGHT.ambient, LIGHT.day.ambient);
  /** Oberflächen-Kacheln und Dunst – siehe look.ts. */
  private surfaces: Surfaces;
  /** Gerechnete Oberflächen der hohen Grafikstufe (hifi/surfaces.ts). */
  private hifi: HifiSurfaces | null = null;
  /** Wetter und Tageszeit: Himmel mit Wolken, Regen/Schnee, Schneedecke (src/weather3d). */
  private rig: WeatherRig;
  private cond: SceneConditions = CLEAR_DAY;
  /** Sichtbare Lichtkegel des Flutlichts bei Nebel und Niederschlag. */
  private cones: Group | null = null;
  private sunR = 200;
  private fog = new Fog(SKY.haze, 600, 2200);
  /** Nachbearbeitung: Schatten in Ecken und Fugen (Umgebungsverdeckung). Beim Drehen aus, im Stand an. */
  private composer: EffectComposer | null = null;
  private idle = 0;
  private bloom: UnrealBloomPass | null = null;
  private ao: GTAOPass | null = null;
  readonly high: boolean;
  /** Flutlicht der Abendansicht: vier Strahler aus den Ecken auf das Feld. */
  private floods: SpotLight[] = [];
  private model: StadiumModel | null = null;
  private field: Mesh | null = null;
  private ground: Mesh;
  private plaza: Mesh | null = null;
  /** Belag des Umlaufs: [Platten, Asphalt bis 1989] */
  private plazaMats: (MeshStandardMaterial | undefined)[] = [];
  private raf = 0;
  private drag: { x: number; y: number; moved: number; pan?: boolean } | null = null;
  /** Blickpunkt auf dem Boden (three-Koordinaten): linke Maustaste verschiebt, rechte Maustaste (oder Umschalt + Ziehen) dreht die Ansicht über das Gelände. */
  px = 0; pz = 0;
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
    // Shader-Fehlerprüfung aus: three fragt sonst beim ersten Gebrauch jedes Programms das Protokoll ab, und das wartet unter
    // Windows (ANGLE) auf die fertige Übersetzung – 0,1 s und mehr am Stück, obwohl parallel übersetzt wird
    this.renderer.debug.checkShaderErrors = (() => { try { return localStorage.getItem('fm_debug_shaders') === '1'; } catch { return false; } })();
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = PCFShadowMap;
    // Sonne und Schattenbereich stehen fest: beim Drehen und Zoomen bleibt die Schattenkarte gleich (spart einen ganzen Durchgang je Bild)
    this.renderer.shadowMap.autoUpdate = false;
    // Farbtreue Tonwertkurve: Vereinsfarben bleiben, helle Dächer brennen nicht aus
    this.renderer.toneMapping = NeutralToneMapping;
    this.renderer.toneMappingExposure = 0.98;
    // Grafikstufe (ui/stadiumQuality.ts): Einstellung oder Messung je Grafikkarte; ohne Grafikkarte automatisch niedrig
    this.gpu = this.gpuName();
    const soft = /swiftshader|llvmpipe|software|basic render/i.test(this.gpu);
    this.tier = this.opts.quality ?? (soft && qualitySetting() === 'auto' ? 'low' : stadiumQuality(this.gpu));
    this.high = this.tier !== 'low';
    this.canvas.dataset.quality = this.tier;
    if (this.tier === 'medium') this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1));
    let animOn = true;
    try { animOn = localStorage.getItem('fm_stadium_anim') !== '0'; } catch { /* ohne Speicher */ }
    this.animate = this.opts.animate ?? (this.high && animOn);
    this.surfaces = new Surfaces(this.renderer.capabilities.getMaxAnisotropy(), this.high ? 2 : 1, this.high ? ['seat', 'seatComfort', 'seatBusiness', 'seatMain', 'seatOpp', 'seatNorth', 'seatSouth', 'seatCurve', 'seatTextMain', 'seatTextOpp', 'seatVip'] : []);
    if (this.high) this.hifi = new HifiSurfaces(this.renderer.capabilities.getMaxAnisotropy());
    this.rig = new WeatherRig({ quality: this.high ? 'high' : 'low', pitch: [PITCH_X, PITCH_Y] });
    this.scene.add(this.rig.group);
    this.scene.fog = this.fog;
    this.scene.environment = skyEnvironment(this.renderer);
    this.scene.environmentIntensity = LIGHT.day.env;
    this.scene.add(this.hemi, this.ambient);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.setScalar(this.tier === 'high' ? 4096 : 2048);
    this.sun.shadow.bias = -0.0008;
    this.sun.shadow.normalBias = 0.6;
    this.sun.shadow.radius = 2.5;
    this.scene.add(this.sun, this.sun.target);
    this.ground = new Mesh(new PlaneGeometry(3000, 3000), new MeshStandardMaterial({ color: GROUND.land, roughness: 1, map: this.surfaces.tile('meadow', 3000) }));
    this.ground.rotation.x = -Math.PI / 2;
    this.ground.position.y = -0.05;
    this.ground.receiveShadow = true;
    grassDetail(this.ground.material as MeshStandardMaterial, this.renderer.capabilities.getMaxAnisotropy(), () => { if (!this.gone) this.render(); });
    this.scene.add(this.ground);
    if (this.high) this.initPost(this.tier === 'high');
    this.bind();
  }

  private bind() {
    const cv = this.canvas;
    const on = <K extends keyof HTMLElementEventMap>(el: HTMLElement | Window, k: K, f: (e: HTMLElementEventMap[K]) => void, o?: AddEventListenerOptions) => {
      el.addEventListener(k, f as EventListener, o); this.off.push(() => el.removeEventListener(k, f as EventListener, o));
    };
    on(cv, 'pointerdown', (e) => { if (e.button !== 0 && e.button !== 2) return; this.drag = { x: e.clientX, y: e.clientY, moved: 0, pan: e.button === 0 && !e.shiftKey }; cv.setPointerCapture(e.pointerId); });
    on(cv, 'contextmenu', (e) => e.preventDefault());
    on(cv, 'pointermove', (e) => {
      if (!this.drag) {
        // Überfahren: höchstens ein Treffertest je Bild (pointermove kommt oft schneller als die Bildrate)
        this.hoverAt = [e.clientX, e.clientY];
        if (!this.hoverRaf) this.hoverRaf = requestAnimationFrame(() => { this.hoverRaf = 0; const q = this.hoverAt; if (q && !this.drag && !this.gone) this.setHover(this.pick(q[0], q[1])); });
        return;
      }
      this.drag.moved += Math.abs(e.clientX - this.drag.x) + Math.abs(e.clientY - this.drag.y);
      if (this.drag.moved < 5) return;
      if (this.drag.pan) {
        const k = ((this.model?.radius ?? 120) * this.zoom * 1.1) / Math.max(300, cv.clientHeight), dx = (e.clientX - this.drag.x) * k, dy = ((e.clientY - this.drag.y) * k) / Math.max(0.35, Math.sin(this.el));
        this.px = clamp(this.px - Math.cos(this.az) * dx - Math.sin(this.az) * dy, -480, 480);
        this.pz = clamp(this.pz + Math.sin(this.az) * dx - Math.cos(this.az) * dy, -480, 480);
      } else {
        this.az -= (e.clientX - this.drag.x) * 0.006;
        this.el = clamp(this.el + (e.clientY - this.drag.y) * 0.005, 0.03, 1.4);
      }
      this.drag = { ...this.drag, x: e.clientX, y: e.clientY };
      this.render(true, true);
    });
    const up = (e: PointerEvent) => {
      // Klick (kaum bewegt) wählt aus; Ziehen mit links verschiebt, mit rechts (oder Umschalt) dreht (Wunsch Pascal 13.12.2026)
      if (this.drag && this.drag.moved < 5 && e.type === 'pointerup' && e.button === 0) this.opts.onPick?.(this.pick(e.clientX, e.clientY), { clientX: e.clientX, clientY: e.clientY, shiftKey: e.shiftKey, ctrlKey: e.ctrlKey, metaKey: e.metaKey });
      this.drag = null; try { cv.releasePointerCapture(e.pointerId); } catch { /* schon gelöst */ } };
    on(cv, 'pointerup', up); on(cv, 'pointercancel', up);
    on(cv, 'pointerleave', () => { this.hoverAt = null; if (!this.drag) this.setHover(null); });
    on(cv, 'wheel', (e) => { e.preventDefault(); this.zoom = clamp(this.zoom * Math.exp(e.deltaY * 0.0012), ZOOM_IN, 5.5); this.render(true, true); }, { passive: false });
    // Tastatur (Wunsch Pascal 17.12.2026): W/A/S/D bzw. Pfeiltasten verschieben, Q/E drehen.
    // Nur solange die Zeichenfläche sichtbar ist und kein Eingabefeld den Fokus hat.
    on(window, 'keydown', (e) => {
      const k = KEY_MOVE[e.code];
      if (!k || e.ctrlKey || e.metaKey || e.altKey || !this.keysOk(e.target)) return;
      e.preventDefault();
      this.keys.add(e.code); this.keyFast = e.shiftKey;
      if (!this.keyRaf) { this.keyLast = performance.now(); this.keyRaf = requestAnimationFrame(this.keyStep); }
    });
    on(window, 'keyup', (e) => { this.keys.delete(e.code); this.keyFast = e.shiftKey; });
    on(window, 'blur', () => this.keys.clear());
  }

  /** Gedrückte Bewegungstasten (KeyboardEvent.code). */
  private keys = new Set<string>(); private keyRaf = 0; private keyLast = 0; private keyFast = false;
  private keysOk(t: EventTarget | null): boolean {
    if (this.gone || !this.canvas.isConnected || !this.canvas.offsetParent) return false;
    const el = t as HTMLElement | null;
    if (el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))) return false;
    // ein offenes Fenster über der Seite hat Vorrang
    return !document.querySelector('.modal-overlay, [aria-modal="true"], .pcm-layer');
  }
  private keyStep = (now: number) => {
    this.keyRaf = 0;
    if (this.gone || !this.keys.size) return;
    const dt = Math.min(0.05, (now - this.keyLast) / 1000); this.keyLast = now;
    let f = 0, r = 0, turn = 0;
    for (const c of this.keys) { const m = KEY_MOVE[c]; if (m) { f += m[0]; r += m[1]; turn += m[2]; } }
    // Tempo wächst mit dem Abstand: nah fein, weit weg schnell (wie beim Ziehen); Umschalt = doppelt
    const speed = (this.model?.radius ?? 120) * this.zoom * 0.55 * (this.keyFast ? 2 : 1) * dt, len = Math.hypot(f, r) || 1;
    if (f || r) {
      const df = (f / len) * speed, dr = (r / len) * speed;
      this.px = clamp(this.px - Math.sin(this.az) * df + Math.cos(this.az) * dr, -480, 480);
      this.pz = clamp(this.pz - Math.cos(this.az) * df - Math.sin(this.az) * dr, -480, 480);
    }
    if (turn) this.az += turn * 1.4 * dt;
    if (f || r || turn) { this.flight = null; this.render(true, true); }
    this.keyRaf = requestAnimationFrame(this.keyStep);
  };

  /** Neues Stadion anzeigen (das alte wird freigegeben). Mit Grafikkarte baut der Betrachter in Schritten über mehrere
   *  Bilder (das alte Stadion bleibt so lange stehen); `now` baut sofort (Standbilder, Vorher/Nachher). Die zwei zuletzt
   *  gebauten Stadien bleiben im Speicher: „Spieltag“ an und aus wechselt danach ohne Neuaufbau. */
  set(input: StadiumInput, now = false) {
    this.input = input;
    // fertige Modelle (nur hohe Grafikstufe): einmal laden, danach das Stadion mit ihnen neu aufbauen
    // (sind sie schon da, etwa beim zweiten Öffnen der Seite, entfällt der zweite Aufbau – Ruckeln beim Erscheinen, Pascal 15.12.2026)
    if (this.high && !this.modelsAsked) { this.modelsAsked = true; if (!modelsSettled()) void loadModels().then((got) => { if (got && this.input && !this.gone) { for (const m of this.models.values()) if (m !== this.model) m.dispose(); this.models.clear(); this.modelKey = ''; this.set(this.input); this.render(); } }); }
    const full: StadiumInput = { ...input, year: input.year ?? this.opts.year, detail: this.high ? 'high' : 'low' };
    const key = JSON.stringify(full);
    this.job?.cancel(); this.job = null;
    if (key === this.modelKey && this.model) return;
    this.pre?.cancel();
    const T = (window as unknown as { __s3dSet?: Record<string, number>[] }).__s3dSet, t0 = performance.now();
    const kept = this.models.get(key);
    if (kept) { if (T) T.push({ at: Math.round(t0), atlas: 0, build: 0, set: 0, kept: 1 }); this.show(kept, key, input, false); return; }
    // Bildatlas der Zuschauer nur, wenn Zuschauer zu sehen sind (wird nach dem Öffnen im Leerlauf vorgebacken)
    const stepped = !(now || !this.high || !this.opts.steps);
    // am Stück nur ohne Schritte; in Schritten backt tick den Atlas in kleinen Stücken vor dem ersten Bauschritt (0,5 s, Desktop 17.12.2026)
    if (this.high && input.crowd && !stepped) bakeCrowdCards(this.renderer);
    let atlasDone = !(this.high && input.crowd && stepped);
    const t1 = performance.now();
    const part: PartialBuild = {}, steps = buildStadiumSteps(full, part);
    if (!stepped) {
      let r = steps.next(); while (!r.done) r = steps.next();
      this.lastBuild = performance.now() - t1;
      if (T) T.push({ at: Math.round(t0), atlas: Math.round(t1 - t0), build: Math.round(this.lastBuild), set: 0 });
      this.show(r.value, key, input, true);
      if (T) T[T.length - 1].set = Math.round(performance.now() - t0);
      return;
    }
    // In Schritten: höchstens ~8 ms je Bild, mindestens ein Schritt
    let dead = false, longest = 0, work = 0;
    const tick = () => {
      if (dead || this.gone) return;
      if (!atlasDone) { atlasDone = bakeCrowdCardsStep(this.renderer, 4); if (!atlasDone) { this.job!.raf = requestAnimationFrame(tick); return; } }
      const s0 = performance.now();
      let r = steps.next();
      while (!r.done && performance.now() - s0 < 8) r = steps.next();
      const d = performance.now() - s0; longest = Math.max(longest, d); work += d;
      if (!r.done) { this.job!.raf = requestAnimationFrame(tick); return; }
      this.job = null;
      this.lastBuild = work;
      if (T) T.push({ at: Math.round(t0), atlas: Math.round(t1 - t0), build: Math.round(work), slice: Math.round(longest), wall: Math.round(performance.now() - t1), set: 0 });
      const f0 = performance.now();
      this.show(r.value, key, input, true);
      if (T) T[T.length - 1].set = Math.round(performance.now() - f0);
    };
    this.job = { raf: requestAnimationFrame(tick), cancel: () => {
      dead = true; cancelAnimationFrame(this.job?.raf ?? 0); steps.return(undefined as never);
      // halb gebautes Stadion freigeben
      part.group?.traverse((o) => { const g = (o as Mesh).geometry; if (g) g.dispose(); });
      for (const m of Object.values(part.mats ?? {})) m.dispose();
    } };
  }
  /** Unsichtbar (vorgeladen oder Seite verlassen, Stadium3D.tsx): nichts zeichnen, keine Animation; Aufbau und Shader laufen weiter. */
  private paused = false;
  setPaused(on: boolean) {
    if (on === this.paused) return;
    this.paused = on;
    if (on) { cancelAnimationFrame(this.anim); this.looping = false; clearTimeout(this.idle); }
    else { this.loop(); this.render(); }
  }
  /** Stadion in den Zwischenspeicher legen (höchstens zwei); gibt die verdrängten zurück (nie das gezeigte oder `spare`). */
  private keep(key: string, model: StadiumModel, spare: StadiumModel | null = null): StadiumModel[] {
    this.models.delete(key); this.models.set(key, model);
    const drop: StadiumModel[] = [];
    for (const [k, m] of [...this.models]) {
      if (this.models.size <= 2) break;
      if (m === model || m === this.model) continue;
      this.models.delete(k); if (m !== spare) drop.push(m);
    }
    return drop;
  }
  /** Im Voraus gebaute, noch nie gezeigte Stadien (Oberflächen werden erst beim Zeigen gelegt). */
  private unprepared = new Set<StadiumModel>();
  private pre: { key: string; cancel: () => void } | null = null;
  /** Eine zweite Fassung im Leerlauf vorbauen (StadiumPreload: mit bzw. ohne Zuschauer), damit der Wechsel sofort geht. */
  prebuild(input: StadiumInput) {
    if (!this.high || !this.opts.steps || this.gone) return;
    const full: StadiumInput = { ...input, year: input.year ?? this.opts.year, detail: 'high' };
    const key = JSON.stringify(full);
    if (key === this.modelKey || this.models.has(key) || this.pre?.key === key) return;
    this.pre?.cancel();
    let dead = false, raf = 0, steps: Generator<void, StadiumModel, void> | null = null;
    const part: PartialBuild = {};
    const tick = () => {
      if (dead || this.gone) return;
      // erst wenn das gezeigte Stadion fertig ist
      if (this.job || this.warming || !this.model) { raf = requestAnimationFrame(tick); return; }
      // Zuschauer-Atlas vorher in kleinen Schritten backen (am Stück 0,5 s, Desktop 17.12.2026)
      if (!steps && full.crowd && !bakeCrowdCardsStep(this.renderer, 4)) { raf = requestAnimationFrame(tick); return; }
      if (!steps) steps = buildStadiumSteps(full, part);
      const s0 = performance.now();
      let r = steps.next();
      while (!r.done && performance.now() - s0 < 6) r = steps.next();
      if (!r.done) { raf = requestAnimationFrame(tick); return; }
      this.pre = null;
      this.unprepared.add(r.value);
      for (const m of this.keep(key, r.value)) { this.unprepared.delete(m); m.dispose(); }
    };
    raf = requestAnimationFrame(tick);
    this.pre = { key, cancel: () => {
      dead = true; cancelAnimationFrame(raf); this.pre = null;
      if (steps) { steps.return(undefined as never); part.group?.traverse((o) => { const g = (o as Mesh).geometry; if (g) g.dispose(); }); for (const m of Object.values(part.mats ?? {})) m.dispose(); }
    } };
  }
  /** Laufender Aufbau in Schritten. */
  private job: { raf: number; cancel: () => void } | null = null;
  /** Zuletzt gebaute Stadien (Schlüssel = Eingabe), höchstens zwei; `modelKey` = gezeigtes. */
  private models = new Map<string, StadiumModel>(); private modelKey = '';
  /** Gebautes Stadion in die Szene setzen (Rasen, Umlauf, Licht, Darsteller, Shader vorab). */
  private show(model: StadiumModel, key: string, input: StadiumInput, fresh: boolean) {
    // Das alte Modell erst nach dem ersten Bild des neuen freigeben: solange seine Materialien leben, behält three.js
    // die Shader-Programme im Zwischenspeicher und das neue Modell nutzt sie wieder. Vorher wurde jedes Programm
    // nach einer Änderung im Planer neu übersetzt – das Spiel hing danach kurz (Hinweis Pascal 15.12.2026).
    const oldModel = this.model, oldActors = this.actors, oldVariants = [...this.variants.values()];
    if (oldModel) this.scene.remove(oldModel.group);
    if (oldActors) { this.scene.remove(oldActors.group); this.actors = null; }
    if (this.props) { this.scene.remove(this.props); this.props = null; }
    const trackChanged = !this.field || this.model?.dim.track !== !!input.track;
    // Zwischenspeicher: das neue vorn, höchstens zwei; ein verdrängtes, nicht mehr gezeigtes Stadion wird freigegeben
    const drop = this.keep(key, model, oldModel);
    const oldKept = !!oldModel && [...this.models.values()].includes(oldModel);
    this.model = model; this.modelKey = key;
    if (fresh || this.unprepared.delete(model)) {
      this.surfaces.apply(this.model.mats);
      this.hifi?.apply(this.model.mats);
      { const an = this.renderer.capabilities.getMaxAnisotropy(), re = () => { if (!this.gone) this.render(); }; grassDetail(this.model.mats.bank, an, re); grassDetail(this.model.mats.lawn, an, re, false); grassDetail(this.model.mats.pitchA, an, re, false); grassDetail(this.model.mats.pitchB, an, re, false); grassDetail(this.model.mats.parkLawn, an, re, false, 4); grassDetail(this.model.mats.roofGreen, an, re); }
      applyFloraTextures(this.renderer.capabilities.getMaxAnisotropy());
      applyFacades(this.model.mats, this.renderer.capabilities.getMaxAnisotropy(), () => { if (!this.gone) this.render(); });
    }
    for (const m of drop) m.dispose();
    this.scene.add(this.model.group);
    this.pickables = this.model.group.children.filter((c) => !c.userData.noPick);
    if (this.model.actors.length) { this.actors = new Actors(this.model.actors, this.model.mats); this.scene.add(this.actors.group); }
    // Spieler im Training: fertige Figuren einmal nachladen, dann nur die Darsteller neu aufbauen
    if (this.high && this.actors?.wantsPlayers) void loadCeremonyModels().then(async (got) => {
      if (got) await addTrainingMoves(got);
      if (!got || this.gone || !this.model || !this.actors?.wantsPlayers) return;
      this.scene.remove(this.actors.group); this.actors.dispose();
      this.actors = new Actors(this.model.actors, this.model.mats); this.scene.add(this.actors.group);
      this.actors.update(performance.now() / 1000); this.warm();
    });
    if (this.model.props.length) { this.props = buildProps(this.model.props); this.scene.add(this.props); }
    this.canvas.dataset.builds = String(Number(this.canvas.dataset.builds ?? 0) + 1);
    this.canvas.dataset.actors = String(this.model.actors.length);
    this.canvas.dataset.props = String(this.model.props.length);
    this.loop();
    this.variants.clear();
    this.applyMarks();
    if (trackChanged) {
      if (this.field) { this.scene.remove(this.field); this.field.geometry.dispose(); const m = this.field.material as MeshStandardMaterial; m.map?.dispose(); m.normalMap?.dispose(); m.dispose(); }
      const d = this.model.dim;
      const tex = pitchTexture(d, this.opts.year ?? 2000);
      tex.anisotropy = this.renderer.capabilities.getMaxAnisotropy();
      this.field = new Mesh(new PlaneGeometry(d.fx * 2, d.fy * 2), turfMaterial(tex, d.fx * 2, d.fy * 2, this.renderer.capabilities.getMaxAnisotropy(), () => { if (!this.gone) this.render(); }));
      this.field.rotation.x = -Math.PI / 2;
      this.field.receiveShadow = true;
      this.scene.add(this.field);
    }
    // Befestigter Umlauf direkt um die Tribünen (dahinter der Park, park.ts): bis 1989 Asphalt, danach Platten.
    // Material je Belag behalten: ein neues hieße, sein Shader-Programm nach jeder Änderung neu zu übersetzen
    const oldGround = (input.year ?? this.opts.year ?? 2000) < 1990;
    const plazaMat = this.plazaMats[oldGround ? 1 : 0] ??= new MeshStandardMaterial({ color: oldGround ? GROUND.apronOld : GROUND.plaza, roughness: 0.95, side: DoubleSide, map: this.surfaces.tile(oldGround ? 'asphalt' : 'paving') });
    if (this.plaza) { this.scene.remove(this.plaza); this.plaza.geometry.dispose(); }
    {
      const d = this.model.dim, pts = this.model.apron;
      const s = new Shape();
      pts.forEach(([x, y], i) => (i ? s.lineTo(x, -y) : s.moveTo(x, -y)));
      // Loch unter dem Spielfeld: der Umlauf liegt über dem Parkrasen, das Feld bleibt frei
      const hole = new Path(); hole.moveTo(-d.fx, -d.fy); hole.lineTo(-d.fx, d.fy); hole.lineTo(d.fx, d.fy); hole.lineTo(d.fx, -d.fy); hole.lineTo(-d.fx, -d.fy);
      s.holes.push(hole);
      this.plaza = new Mesh(new ShapeGeometry(s, 24), plazaMat);
      this.plaza.rotation.x = -Math.PI / 2; this.plaza.position.y = 0.012; this.plaza.receiveShadow = true;
      this.scene.add(this.plaza);
    }
    if (this.ceremony && this.ceremony.layout.tunnelY !== this.model.dim.fy) { const k = this.ceremonyKey; this.ceremonyKey = ''; this.setCeremony(JSON.parse(k)[0]); }
    this.applyLight();
    // Sonne nach Tageszeit (applyLight); der Schattenbereich deckt das ganze Stadion ab
    const r = Math.hypot(this.model.dim.fx + this.model.plaza, this.model.dim.fy + this.model.plaza) + 30;
    this.sunR = r; this.placeSun();
    const sc = this.sun.shadow.camera;
    sc.left = -r; sc.right = r; sc.top = r; sc.bottom = -r; sc.near = 1; sc.far = r * 4;
    sc.updateProjectionMatrix();
    this.trash.push(() => { if (!oldKept) oldModel?.dispose(); oldActors?.dispose(); for (const m of oldVariants) m.dispose(); });
    this.warm();
  }
  private lastBuild = 0;
  /** Nach jedem Aufbau: neue Shader parallel übersetzen (KHR_parallel_shader_compile), statt beim ersten Zeichnen die Seite
   *  anzuhalten. Bis dahin bleibt das letzte Bild stehen (beim ersten Öffnen: leeres Canvas mit Ladehinweis). */
  private warm() {
    this.warming = true;
    this.place();
    const w0 = performance.now(), gen = ++this.warmGen;
    // nur der letzte Aufruf gibt das Zeichnen frei (Aufbau und gleich danach neues Licht übersetzen parallel)
    const done = () => { if (gen !== this.warmGen) return; this.warming = false; const T = (window as unknown as { __s3dSet?: Record<string, number>[] }).__s3dSet; if (T?.length) T[T.length - 1].compile = Math.round(performance.now() - w0); this.canvas.dataset.warmPrograms = String(this.renderer.info.programs?.length ?? 0); (window as unknown as { __warmKeys?: string[] }).__warmKeys = (this.renderer.info.programs ?? []).map((p) => (p as unknown as { cacheKey: string }).cacheKey); if (!this.gone) { this.render(); this.prebake(); this.opts.onWarm?.(); } };
    // ohne Grafikkarte (Tests mit Software-Grafik) gleich zeichnen
    if (!this.high) { done(); return; }
    // Rückfall nach 15 s; bis dahin bleibt das letzte Bild stehen (Spieltag mit Zuschauern braucht auf Windows mehrere Sekunden)
    const t = window.setTimeout(done, 15000);
    // Mit Nachbearbeitung zeichnet die Szene in ein Zwischenbild (linearer Farbraum): sonst übersetzt compileAsync die
    // falsche Fassung jedes Shaders und das erste Bild übersetzt alle noch einmal – mitten im Öffnen
    // Die Übersetzungsaufträge laufen je einer pro Bild: compileAsync legt alle Programme sofort an und das kostet auf
    // Windows (ANGLE) auch ohne Warten 0,1–0,5 s je Auftrag – zusammen hätte das einen Hänger von ~1 s ergeben
    // Die Szene in Teilen übersetzen (je Teil ein Bild): in der Desktop-Fassung legte ein Auftrag für alles 0,33 s lang
    // Programme an (17.12.2026). Teile mit der Szene als Ziel, damit Licht und Nebel im Programmschlüssel stimmen.
    const parts: Object3D[] = [];
    for (const c of this.scene.children) { if (this.model && c === this.model.group) parts.push(...c.children); else parts.push(c); }
    const per = Math.max(1, Math.ceil(parts.length / 8));
    const stages: (() => Promise<unknown>)[] = [];
    for (let i = 0; i < parts.length; i += per) {
      const batch = parts.slice(i, i + per);
      stages.push(() => Promise.all(batch.map((o) => this.renderer.compileAsync(o, this.camera, this.scene))));
    }
    stages.push(() => this.renderer.compileAsync(this.scene, this.camera));
    // Abgedimmte Blöcke und Plätze (Planer, Tribüne gewählt) sind durchsichtig und brauchen eigene Shader: gleich mit
    // übersetzen, sonst hängt der erste Klick auf eine Tribüne (Hinweis Pascal 15.12.2026). compileAsync legt die
    // Programme sofort an, deshalb reicht der Tausch der Materialien für die Dauer des Aufrufs.
    stages.push(() => {
      const swaps: [Mesh, Mesh['material']][] = [];
      if (this.model) for (const g of this.model.group.children) {
        if (!g.userData.blockId && !g.userData.venueKey) continue;
        for (const c of g.children) { const mesh = c as Mesh; if (mesh.userData.mat) { swaps.push([mesh, mesh.material]); mesh.material = this.variant('dim', mesh.userData.mat); } }
      }
      const dimJob = swaps.length ? this.renderer.compileAsync(this.scene, this.camera) : Promise.resolve();
      for (const [mesh, m] of swaps) mesh.material = m;
      return dimJob;
    });
    this.warmPasses(stages);
    const jobs: Promise<unknown>[] = [];
    let k = 0, longest = 0;
    const run = () => {
      if (this.gone || gen !== this.warmGen) return;
      const t0 = performance.now(), prev = this.renderer.getRenderTarget();
      // Mit Nachbearbeitung zeichnet die Szene in ein Zwischenbild (linearer Farbraum): sonst übersetzt compileAsync die
      // falsche Fassung jedes Shaders und das erste Bild übersetzt alle noch einmal – mitten im Öffnen
      if (this.composer) this.renderer.setRenderTarget(this.composer.readBuffer);
      jobs.push(stages[k++]().catch(() => undefined));
      this.renderer.setRenderTarget(prev);
      longest = Math.max(longest, performance.now() - t0);
      if (k < stages.length) { requestAnimationFrame(run); return; }
      const T = (window as unknown as { __s3dSet?: Record<string, number>[] }).__s3dSet; if (T?.length) T[T.length - 1].stage = Math.round(longest);
      // danach die Bilder vorab hochladen, verteilt auf mehrere Bilder – sonst hängt das erste Bild beim Erscheinen 1–2 s
      Promise.all(jobs).then(() => this.uploadTextures(() => { clearTimeout(t); if (this.warming && gen === this.warmGen) done(); }));
    };
    run();
  }
  /** Zuschauer-Atlas schon nach dem Öffnen im Leerlauf vorbacken (≈ 3 ms je Bild), damit „Spieltag“ ihn fertig vorfindet
   *  (vorher 0,45 s Hänger beim Einschalten). Erst wenn alle Modelle geladen sind: die Liste des Atlas steht danach fest. */
  private baked = false;
  private prebake() {
    if (this.baked || !this.high || !modelsSettled()) return;
    this.baked = true;
    const step = () => { if (this.gone) return; if (this.warming || !bakeCrowdCardsStep(this.renderer, 3)) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }
  /** Schattenkarte und Umgebungsverdeckung zeichnen jedes Teil mit eigenen Materialien (Tiefe bzw. Normalen), deren Shader
   *  compileAsync nicht kennt: beim ersten Bild nach dem Aufbau entstanden so 16 (Öffnen) bis 41 (Spieltag mit Zuschauern)
   *  Programme auf einmal, 0,9 bzw. 3,5 s Hänger auf Pascals PC. Hier dieselben Materialien wie three sie wählt kurz
   *  einsetzen und parallel übersetzen (gleiche Parameter = gleicher Programmschlüssel). */
  private warmMats: Material[] = []; private passScene: Scene | null = null; private warmGen = 0;
  private warmPasses(stages: (() => Promise<unknown>)[]) {
    const meshes: Mesh[] = [];
    this.scene.traverse((o) => { if ((o as Mesh).isMesh && (o as Mesh).material) meshes.push(o as Mesh); });
    const swapCompile = (pick: (m: Mesh, mat: Material) => Material | null, cam: Camera, noFog = false, after?: () => void) => stages.push(() => {
      let job: Promise<unknown> = Promise.resolve();
      const back: [Mesh, Mesh['material']][] = [];
      for (const m of meshes) {
        const mat = Array.isArray(m.material) ? m.material[0] : m.material; if (!mat) continue;
        const r = pick(m, mat); if (r) { back.push([m, m.material]); m.material = r; }
      }
      // die Schattenkarte zeichnet ohne Nebel (three: leere Szene), der Nebel steht im Programmschlüssel
      const fog = this.scene.fog; if (noFog) this.scene.fog = null;
      if (back.length) job = this.renderer.compileAsync(this.scene, cam);
      this.scene.fog = fog;
      for (const [m, mat] of back) m.material = mat;
      after?.();
      return job;
    });
    // Umgebungsverdeckung: Normalen-Bild der ganzen Szene über scene.overrideMaterial
    const nm = (this.ao as unknown as { normalMaterial?: Material } | null)?.normalMaterial;
    if (nm && (this.ao as unknown as { _renderGBuffer?: boolean })._renderGBuffer) swapCompile((_, mat) => (mat.allowOverride !== false ? nm : null), this.camera);
    // Nachbearbeitung (GTAO, Leuchten am Abend): Vollbild-Materialien der Durchgänge in einer leeren Szene übersetzen –
    // das Leuchten ist erst mit Flutlicht an und hätte beim Einschalten des Spieltags sechs Shader auf einmal gebraucht.
    // OutputPass setzt seine Defines erst beim Zeichnen und bleibt außen vor (ein Programm, beim Öffnen).
    if (this.composer && !this.passScene) {
      // Geometrie wie three's FullScreenQuad (nur Lage + uv, ohne Normalen – die gehören zum Programmschlüssel)
      const sc = new Scene(), quad = new BufferGeometry(), seen = new Set<Material>();
      quad.setAttribute('position', new Float32BufferAttribute([-1, 3, 0, -1, -1, 0, 3, -1, 0], 3)); quad.setAttribute('uv', new Float32BufferAttribute([0, 2, 0, 0, 2, 0], 2));
      const add = (v: unknown) => { const m = v as Material; if (m && m.isMaterial && !seen.has(m) && m !== nm) { seen.add(m); sc.add(new Mesh(quad, m)); } };
      for (const pass of this.composer.passes) {
        if (pass instanceof OutputPass) continue;
        for (const v of Object.values(pass)) { if (Array.isArray(v)) v.forEach(add); else add(v); }
      }
      this.passScene = sc;
    }
    const ps = this.passScene;
    if (ps) stages.push(() => this.renderer.compileAsync(ps, new OrthographicCamera(-1, 1, 1, -1, 0, 1)));
    // Schattenkarte: wie WebGLShadowMap.getDepthMaterial (eigenes Tiefenmaterial oder MeshDepthMaterial mit Bild/alphaTest)
    if (this.renderer.shadowMap.enabled) {
      // Vorderseiten werfen Schatten mit der Rückseite (three: shadowSide); die Seite gehört zum Programmschlüssel
      const flip = (m: Material) => (m.shadowSide ?? (m.side === FrontSide ? BackSide : m.side === BackSide ? FrontSide : DoubleSide));
      const cache = new Map<Material, Material>();
      swapCompile((m, mat) => {
        if (!m.castShadow || !mat.visible) return null;
        if (m.customDepthMaterial) return m.customDepthMaterial;
        const sm = mat as MeshStandardMaterial;
        // three setzt Bild/alphaTest/Verschiebung des Materials auch auf das gemeinsame Tiefenmaterial: je Material ein eigenes
        let d = cache.get(mat);
        if (!d) {
          const x = new MeshDepthMaterial();
          x.map = sm.map ?? null; x.alphaMap = sm.alphaMap ?? null; x.alphaTest = mat.alphaToCoverage ? 0.5 : mat.alphaTest;
          x.displacementMap = sm.displacementMap ?? null; x.displacementScale = sm.displacementScale ?? 1; x.side = flip(mat) as typeof x.side; x.wireframe = sm.wireframe ?? false;
          cache.set(mat, d = x);
        }
        return d;
      // alte erst beim nächsten Aufbau freigeben: sonst löscht three die eben übersetzten Programme gleich wieder
      }, this.sun.shadow.camera, true, () => { for (const x of this.warmMats) x.dispose(); this.warmMats = [...cache.values()]; });
    }
  }
  /** Bilder (Fassaden, Häuser, Bäume, Zuschauer-Atlas) lädt three erst beim ersten Sichtbarwerden auf die Grafikkarte:
   *  beim ersten Zoomen oder Verschieben hing deshalb jedes neue Bild die Seite an (Hinweis Pascal 15.12.2026). Nach dem
   *  Übersetzen der Shader werden alle noch fehlenden Bilder vorab hochgeladen, wenige je Bild, damit nichts ruckelt. */
  private uploadTextures(then: () => void) {
    const props = (this.renderer as unknown as { properties: { get(o: object): { __webglInit?: boolean } } }).properties;
    const seen = new Set<Texture>(); const todo: Texture[] = [];
    this.scene.traverse((o) => {
      const m = (o as Mesh).material; if (!m) return;
      for (const mat of Array.isArray(m) ? m : [m]) for (const v of Object.values(mat)) {
        const t = v as Texture;
        if (t && t.isTexture && !seen.has(t)) { seen.add(t); if (t.image && !props.get(t).__webglInit) todo.push(t); }
      }
      // eigene Shader (Wind, Schnee, Zuschauerkarten) tragen ihre Bilder in den Uniforms
      for (const mat of Array.isArray(m) ? m : [m]) for (const u of Object.values((mat as { uniforms?: Record<string, { value: unknown }> }).uniforms ?? {})) {
        const t = u?.value as Texture;
        if (t && t.isTexture && !seen.has(t)) { seen.add(t); if (t.image && !props.get(t).__webglInit) todo.push(t); }
      }
    });
    const T0 = performance.now();
    const step = () => {
      if (this.gone) return;
      const t0 = performance.now();
      while (todo.length && performance.now() - t0 < 6) { const t = todo.pop()!; if (!props.get(t).__webglInit) this.renderer.initTexture(t); }
      if (todo.length) { requestAnimationFrame(step); return; }
      (window as unknown as { __s3dTex?: number[] }).__s3dTex = [seen.size, Math.round(performance.now() - T0)];
      this.uploadGeometry(then);
    };
    step();
  }
  /** Geometrien (5 Mio. Dreiecke) lädt three ebenfalls erst beim ersten Zeichnen hoch – beim Öffnen und beim Einschalten
   *  des Spieltags ~0,7 s in einem Bild. Deshalb vorab in Häppchen zeichnen: je Schritt ein Teil der Teile auf eine eigene
   *  Ebene (31), die Kamera sieht nur diese Ebene, Ziel ist das Zwischenbild des Composers (gleiche Shader). */
  private uploadGeometry(then: () => void) {
    const meshes: Mesh[] = [], lights: Object3D[] = [];
    this.scene.traverse((o) => { if ((o as Mesh).isMesh && o.visible) meshes.push(o as Mesh); else if ((o as Light).isLight) lights.push(o); });
    if (!this.composer || !meshes.length) { then(); return; }
    const cam = this.camera, mask = cam.layers.mask, prev = this.renderer.getRenderTarget(), G0 = performance.now();
    let i = 0;
    const step = () => {
      if (this.gone) return;
      const t0 = performance.now();
      this.renderer.setRenderTarget(this.composer!.readBuffer);
      // Lichter auf derselben Ebene, sonst zählt three sie nicht und braucht andere Shader
      const lit = lights.filter((l) => l.layers.test(cam.layers)); for (const l of lit) l.layers.enable(31);
      while (i < meshes.length && performance.now() - t0 < 8) {
        const part = meshes.slice(i, i + 120); i += part.length;
        for (const m of part) m.layers.enable(31);
        cam.layers.set(31);
        this.renderer.render(this.scene, cam);
        cam.layers.mask = mask;
        for (const m of part) m.layers.disable(31);
      }
      for (const l of lit) l.layers.disable(31);
      this.renderer.setRenderTarget(prev);
      if (i < meshes.length) { requestAnimationFrame(step); return; }
      (window as unknown as { __s3dGeo?: number[] }).__s3dGeo = [meshes.length, Math.round(performance.now() - G0)];
      then();
    };
    step();
  }
  /** Nach einem Neuaufbau freizugebende alte Teile; `draw` leert die Liste nach dem ersten Bild des neuen Modells. */
  private trash: (() => void)[] = [];
  private emptyTrash() { const t = this.trash; this.trash = []; for (const f of t) f(); }

  /** Gezeichnete Zuschauer (für Tests). */
  get crowdCount() { return this.model?.crowd ?? 0; }
  /** Abendansicht mit Flutlicht ein- oder ausschalten (Spieltagsansicht ohne Wetter). */
  setNight(on: boolean) { this.setConditions(on ? CLEAR_NIGHT : CLEAR_DAY); }
  /** Wetter und Tageszeit (weather3d/conditions.ts `sceneConditions`); ohne Angabe klarer Nachmittag. */
  setConditions(c: SceneConditions | null) {
    const next = c ?? CLEAR_DAY;
    if (JSON.stringify(next) === JSON.stringify(this.cond)) return;
    this.cond = next; this.canvas.dataset.weather = `${next.weather}:${next.phase}`;
    // Flutlicht an/aus ändert die Zahl der Lichter und damit den Shader jedes Materials: neu übersetzen, solange das
    // letzte Bild stehen bleibt (sonst 4 s Hänger beim Einschalten des Spieltags auf Pascals PC, 41 Programme)
    const before = this.floods.length + (this.bloom?.enabled ? 100 : 0);
    this.applyLight(); this.loop();
    if (this.model && before !== this.floods.length + (this.bloom?.enabled ? 100 : 0)) this.warm(); else this.render();
  }
  /** Sonne (am Abend Mond) nach Richtung; für Schatten nie ganz flach. */
  private placeSun() {
    const c = this.cond, low = c.sunElevation < -2;
    const d = compass(low ? c.sunAzimuth + 180 : c.sunAzimuth, low ? 40 : Math.max(9, c.sunElevation));
    this.sun.position.copy(d).multiplyScalar(this.sunR * 1.6);
  }
  private applyLight() {
    const c = this.cond, L = lightingOf(c), n = L.night;
    this.rig.set(c);
    this.scene.background = L.background;
    this.fog.color.copy(L.fogColor);
    this.scene.environmentIntensity = L.env;
    this.hemi.intensity = L.hemi; this.hemi.color.copy(L.hemiSky); this.ambient.intensity = L.ambient;
    this.sun.intensity = L.sunIntensity; this.sun.color.copy(L.sunColor); this.sun.shadow.intensity = L.shadow;
    this.placeSun();
    if (this.bloom) this.bloom.enabled = n || c.floodOn;
    // am Abend leuchten Lampen, Tafeln und Banden kräftiger (hohe Stufe: mit Lichtschein)
    const g = this.high ? L.glow : 1;
    if (this.model) for (const [k, v] of Object.entries(this.model.pal.glow) as [Mat, number][]) this.model.mats[k].emissiveIntensity = v * (k === 'lamp' && g > 1 ? g * 3.5 : g);
    // nasser Boden, Schnee auf Umfeld und Dächern
    if (this.model) {
      const M = this.model.mats, list: [MeshStandardMaterial, SurfaceKind][] = [];
      const add = (k: SurfaceKind, ...ms: Mat[]) => { for (const m of ms) if (M[m]) list.push([M[m], k]); };
      add('grass', 'lawn', 'bank', 'parkLawn'); add('tree', 'tree', 'treeDark', 'treeLight', 'hedge'); add('hard', 'asphalt', 'road', 'pad', 'curb', 'earth', 'gravel', 'water'); add('roof', 'roof', 'roofDark', 'roofGreen', 'membrane', 'tile', 'slate', 'solar');
      list.push([this.ground.material as MeshStandardMaterial, 'grass']);
      if (this.plaza) list.push([this.plaza.material as MeshStandardMaterial, 'hard']);
      if (this.field) list.push([this.field.material as MeshStandardMaterial, 'pitch']);
      weatherSurfaces(list, c);
      floraWeather(performance.now() / 1000, c.wind, c.snowCover);
    }
    for (const f of this.floods) { this.scene.remove(f, f.target); f.dispose(); }
    this.floods = [];
    if (this.cones) { this.scene.remove(this.cones); disposeGroup(this.cones); this.cones = null; }
    if (!c.floodOn || !this.model) return;
    const d = this.model.dim, h = Math.max(38, this.model.height + 10);
    for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      // ohne Abnahme mit der Entfernung: das Feld und die Ränge sind gleichmäßig hell, das Umfeld bleibt dunkel
      // Reichweite begrenzt: die Nachbarschaft hinter dem Stadion bleibt dunkel
      const s = new SpotLight(LIGHT.flood, 1.7, 3.2 * Math.hypot(d.fx + this.model.depth, d.fy + this.model.depth), 1.02, 0.55, 0);
      s.position.set(sx * (d.fx + this.model.depth * 0.9), h, sz * (d.fy + this.model.depth * 0.9));
      s.target.position.set(-sx * d.fx * 0.25, 0, -sz * d.fy * 0.25);
      this.scene.add(s, s.target); this.floods.push(s);
    }
    // in Nebel, Regen und Schnee werden die Lichtkegel sichtbar; „kräftig“ zeigt sie immer, „aus“ nie (Wunsch Pascal 17.12.2026)
    const lv = coneLevel(), haze = Math.max(c.fog, c.rain * 0.8, c.snow * 0.7, lv === 2 ? 0.35 : 0);
    if (this.high && lv > 0 && haze > 0.1) {
      this.cones = lightCones(this.floods.map((f) => f.position.clone()), this.floods.map((f) => f.target.position.clone().lerp(f.position, 0.25)), Math.min(1, haze * (n ? 1 : 0.65) * lv));
      this.scene.add(this.cones);
    }
  }

  /** Größe an das Canvas anpassen (nach Layout-Änderungen aufrufen). */
  resize() {
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight;
    if (!w || !h) return;
    this.setSize(w, h);
    this.render();
  }
  /** Bildgröße setzen (auch ohne Layout, für Standbilder). */
  setSize(w: number, h: number, ratio?: number) {
    if (ratio) this.renderer.setPixelRatio(ratio);
    this.renderer.setSize(w, h, false);
    this.composer?.setPixelRatio(this.renderer.getPixelRatio());
    this.composer?.setSize(w, h);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }
  /** Name der Grafikkarte (Software-Renderer brauchen für die hohe Stufe Sekunden je Bild). */
  private gpuName(): string {
    try {
      const gl = this.renderer.getContext(), ext = gl.getExtension('WEBGL_debug_renderer_info');
      return String(ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
    } catch { return 'software'; }
  }
  /** Grafikstufe dieses Betrachters und Name der Grafikkarte (Automatik, Stadium3D.tsx). */
  readonly tier: QualityTier; readonly gpu: string;
  /** Automatik: einige volle Bilder messen (Mittel in ms, mit Warten auf die Grafikkarte). Unsichtbar beim Vorladen. */
  bench(n = 9): number {
    const gl = this.renderer.getContext(), times: number[] = [];
    const was = this.paused; this.paused = false; this.warming = false;
    for (let i = 0; i < n; i++) { this.shadowDirty = true; const t0 = performance.now(); this.draw(false); gl.finish(); times.push(performance.now() - t0); }
    this.paused = was;
    times.sort((a, b) => a - b);
    return times[times.length >> 1];
  }
  /** Wie bench, aber ein Bild je Animationsschritt: am Stück hielt die Messung die Seite 0,4 s an (Desktop 17.12.2026). */
  benchAsync(n = 9): Promise<number> {
    const gl = this.renderer.getContext(), times: number[] = [];
    return new Promise((res) => {
      const one = () => {
        if (this.gone) { res(Infinity); return; }
        // nur ein fertig übersetztes Stadion messen: während eines Aufbaus oder Übersetzens warten
        if (this.warming || this.job || !this.model) { requestAnimationFrame(one); return; }
        const was = this.paused; this.paused = false;
        this.shadowDirty = true; const t0 = performance.now(); this.draw(false); gl.finish(); times.push(performance.now() - t0);
        this.paused = was;
        if (times.length < n) { requestAnimationFrame(one); return; }
        times.sort((a, b) => a - b); res(times[times.length >> 1]);
      };
      requestAnimationFrame(one);
    });
  }
  private initPost(ao = true) {
    try {
      // Tiefe des Szenenbilds behalten: die Umgebungsverdeckung liest sie direkt, statt die ganze Szene (5 Mio. Dreiecke,
      // vertex-lastig) ein zweites Mal für Normalen zu zeichnen – die Normalen rechnet sie aus der Tiefe (die Flächen sind
      // ohnehin flach schattiert). Spart je Bild etwa die Hälfte (Leistung Runde 3, Wunsch Pascal 17.12.2026).
      const rt = new WebGLRenderTarget(4, 4, { samples: 4, type: HalfFloatType });
      rt.depthTexture = new DepthTexture(4, 4);
      const composer = new EffectComposer(this.renderer, rt);
      // die Zweitfläche des Composers ist eine Kopie, braucht aber eine eigene Tiefe
      composer.renderTarget2.depthTexture = new DepthTexture(4, 4);
      composer.addPass(new RenderPass(this.scene, this.camera));
if (ao) {
      const pass = new GTAOPass(this.scene, this.camera, 4, 4, { depthTexture: rt.depthTexture });
      // Verdeckung in halber Auflösung: weich ist sie ohnehin, kostet so ein Viertel der Pixel
      const aoSize = pass.setSize.bind(pass);
      pass.setSize = (w: number, h: number) => aoSize(Math.max(1, Math.ceil(w / 2)), Math.max(1, Math.ceil(h / 2)));
      // Radius in Metern: Stufen, Dachunterseiten, Fassadenfüße und Fugen bekommen weiche Schatten
      pass.updateGtaoMaterial({ radius: 3.4, distanceExponent: 1.3, thickness: 1.4, scale: 1.15, samples: 16 });
      pass.blendIntensity = 0.9;
      // Die Netze haben keine Normalen und beliebige Umlaufrichtung: flach und beidseitig rechnen
      pass.normalMaterial.flatShading = true; pass.normalMaterial.side = DoubleSide;
      composer.addPass(pass); this.ao = pass;
      }
      // Lichtschein um alles, was heller als weißes Papier im Flutlicht ist (Lampen, Tafeln, LED-Banden) – nur am Abend
      this.bloom = new UnrealBloomPass(new Vector2(4, 4), 0.55, 0.7, 1.9);
      this.bloom.enabled = false;
      composer.addPass(this.bloom);
      composer.addPass(new OutputPass());
      // Kantenglättung nach allem anderen (Wunsch Pascal 19.12.2026: weiße Ränder flackern beim Bewegen der Kamera):
      // die 4-fache Mehrfachabtastung glättet nur das Szenenbild, Verdeckung und Lichtschein danach rauen dünne
      // helle Kanten (Stützen, Dachkanten) wieder auf; SMAA glättet das fertige Bild
      composer.addPass(new SMAAPass());
      this.composer = composer;
    } catch { this.composer = null; /* ohne Nachbearbeitung weiter */ }
  }

  /** Animationen laufen mit rund 25 Bildern je Sekunde, solange die Seite sichtbar ist und es Darsteller gibt. */
  private loop() {
    cancelAnimationFrame(this.anim); this.looping = false;
    if (this.paused) return;
    if (!this.animate || (!this.actors && !this.rig.animated && !this.model?.fans && !this.ceremony?.active && !this.flight)) return;
    let last = 0;
    this.looping = true;
    const step = (now: number) => {
      this.anim = requestAnimationFrame(step);
      // läuft auch beim Ziehen und Zoomen weiter (Fehler Pascal 14.12.2026: beim Verschieben hielt alles an).
      // Ziehen und Zoomen zeichnen hier mit (render() merkt nur vor) – vorher kamen zwei Bilder je Anzeigebild.
      if (now - last < 38) { if (this.pending) { this.pending = false; this.draw(this.pendingFast); } return; }
      last = now; this.pending = false;
      this.actors?.update(now / 1000);
      this.model?.fans?.tick(now / 1000);
      this.ceremony?.tick(now / 1000);
      this.fly(now);
      this.shadowDirty = true;
      this.draw(true);
    };
    this.anim = requestAnimationFrame(step);
  }
  private hoverAt: [number, number] | null = null; private hoverRaf = 0;
  /** Schattenkarte neu zeichnen (Szene geändert); reine Kamerabewegungen lassen sie stehen. */
  private shadowDirty = true;
  /** Animationsschleife läuft: render() merkt nur vor, die Schleife zeichnet. */
  private looping = false; private pending = false; private pendingFast = false;
  /** Teile des Modells, die der Treffertest prüft (ohne Nachbarschaft, Zuschauer, Fans – build.ts `noPick`). */
  private pickables: Object3D[] = [];
  /** Shader werden vor dem ersten Bild im Hintergrund übersetzt; bis dahin bleibt das Canvas leer statt die Seite anzuhalten. */
  private warming = false;
  private anim = 0; private actors: Actors | null = null; private animate = false;
  private props: Group | null = null; private input: StadiumInput | null = null; private modelsAsked = false; private gone = false;
  /** Darsteller auf eine feste Zeit stellen und ein Bild zeichnen (Tests, Standbilder). */
  poseAt(t: number) { this.actors?.update(t); this.model?.fans?.tick(t); this.ceremony?.tick(t); this.render(); }

  // ---- Finaltag (stadium3d/ceremony.ts): Podest mit Pokal, Einlaufen, Siegerehrung ----
  private ceremony: CeremonyView | null = null;
  private ceremonyKey = '';
  /** Finaltag zeigen (Podest mit Pokal am Tunnel) oder entfernen (null). */
  setCeremony(input: CeremonyInput | null) {
    const key = input ? JSON.stringify([input, this.model?.dim.fy]) : '';
    if (key === this.ceremonyKey) return;
    this.ceremonyKey = key;
    if (this.ceremony) { this.scene.remove(this.ceremony.group); this.ceremony.dispose(); this.ceremony = null; }
    if (input && this.model) {
      this.ceremony = new CeremonyView(input, this.model.dim.fy, this.high);
      this.ceremony.onReady = () => this.render();
      this.scene.add(this.ceremony.group);
    }
    this.canvas.dataset.ceremony = this.ceremony ? 'idle' : '';
    this.render();
  }
  /** Einlaufen oder Siegerehrung abspielen; die Kamera fliegt an einen guten Platz. Ohne Animation: Standbild des Höhepunkts. */
  playCeremony(phase: CeremonyPhase, now = performance.now() / 1000) {
    const c = this.ceremony;
    if (!c) return;
    c.play(phase, now, () => { const f = this.model?.fans; if (f) f.celebrate(c.winnerSide, performance.now() / 1000); });
    this.canvas.dataset.ceremony = phase;
    const L = c.layout;
    if (phase === 'walkout') this.flyTo({ az: Math.PI - 0.35, el: 0.15, zoom: 0.13, px: 1, pz: L.podium.y - 7 });
    else if (phase === 'award') this.flyTo({ az: 0.18, el: 0.15, zoom: 0.12, px: 0, pz: L.stage.y + 2 });
    if (!this.animate) { c.tick(now + c.stillTime); this.render(); } else this.loop();
  }
  /** Kamera gleitet in 1,6 s an einen Platz. */
  private flight: { from: number[]; to: number[]; t0: number } | null = null;
  private flyTo(to: { az: number; el: number; zoom: number; px: number; pz: number }) {
    const target = [to.az, to.el, to.zoom, to.px, to.pz];
    if (!this.animate) { [this.az, this.el, this.zoom, this.px, this.pz] = target; return; }
    // kürzester Weg beim Drehwinkel
    let az = this.az; while (target[0] - az > Math.PI) az += Math.PI * 2; while (az - target[0] > Math.PI) az -= Math.PI * 2;
    this.flight = { from: [az, this.el, this.zoom, this.px, this.pz], to: target, t0: performance.now() };
  }
  private fly(now: number) {
    const f = this.flight;
    if (!f) return;
    if (this.drag) { this.flight = null; return; }
    const k = Math.min(1, (now - f.t0) / 1600), e = k * k * (3 - 2 * k);
    [this.az, this.el, this.zoom, this.px, this.pz] = f.from.map((v, i) => v + (f.to[i] - v) * e);
    if (k >= 1) this.flight = null;
  }
  /** Torjubel in der Heimkurve (1) oder im Gästeblock (2): Springen, Fahnen schwenken, Papier (stadium3d/fans.ts). */
  celebrate(side: 1 | 2 = 1) { const f = this.model?.fans; if (!f) return; f.celebrate(side, performance.now() / 1000); if (!this.animate) this.render(); }
  /** Was die Fans zeigen (Tests, Anzeige). */
  get fanCounts() { return this.model?.fans?.counts ?? null; }
  private place() {
    const r = this.model?.radius ?? 120, dist = r * this.zoom;
    // Nah herangezoomt (Blick von innen, Wunsch Pascal): Blickpunkt sinkt auf Augenhöhe, die Kamera bleibt über dem Boden
    const near = clamp((this.zoom - ZOOM_IN) / (0.7 - ZOOM_IN), 0, 1);
    const ty = 1.7 + ((this.model?.height ?? 10) * 0.25 - 1.7) * near;
    this.camera.position.set(this.px + Math.sin(this.az) * Math.cos(this.el) * dist, Math.max(1.7, ty + Math.sin(this.el) * dist), this.pz + Math.cos(this.az) * Math.cos(this.el) * dist);
    this.camera.lookAt(this.px, ty, this.pz);
    // Herausgezoomt flimmerten flach übereinander liegende Flächen (Vorplatz über Wiese) gestreift – Meldung Pascal
    // 14.12.2026: die vordere Schnittebene wandert mit der Entfernung, so bleibt die Tiefe genau genug
    const cn = Math.max(0.5, dist * 0.04);
    if (Math.abs(this.camera.near - cn) > cn * 0.05) { this.camera.near = cn; this.camera.far = Math.max(4000, dist * 4); this.camera.updateProjectionMatrix(); }
    // Dunst beginnt hinter dem Stadion und schluckt den Rand der Landschaft (bei Nebel und Niederschlag näher)
    [this.fog.near, this.fog.far] = fogRange(this.cond, dist, r);
    this.camera.updateMatrixWorld();
    this.model?.crowdLod?.update(this.camera.position);
    if (this.model?.seatChunks.length) seatLod(this.model.seatChunks, this.camera.position);
    if (this.model?.detailLods.length) detailLod(this.model.detailLods, this.camera.position);
    this.rig.update(performance.now() / 1000, this.camera, (this.canvas.height || 900) / 2);
  }
  private draw(fast = false) {
    if (this.warming || this.paused) return;
    // Messung: was das erste Bild nach einem Aufbau noch anlegt (Shader, Geometrien, Bilder) und wie lange es dauert
    const T = (window as unknown as { __s3dSet?: Record<string, number>[] }).__s3dSet, first = T?.length && T[T.length - 1].first === undefined ? T[T.length - 1] : null;
    const inf = this.renderer.info, c0 = first ? [inf.programs?.length ?? 0, inf.memory.geometries, inf.memory.textures, performance.now()] : null;
    this.place();
    clearTimeout(this.idle);
    const now = performance.now();
    // Beim Drehen, Zoomen und Verschieben immer ohne Umgebungsverdeckung (GTAO zeichnet die ganze Szene ein zweites Mal):
    // 30–45 → ~60 Bilder je Sekunde; 140 ms nach der letzten Bewegung kommt das volle Bild
    const quick = fast && !!this.ao;
    floraWeather(now / 1000, this.cond.wind, this.cond.snowCover);
    const sh = this.shadowDirty ? 1 : 0;
    this.renderer.shadowMap.needsUpdate = this.shadowDirty; this.shadowDirty = false;
    // Messung (tests/stadium-page-perf.mjs): window.__s3dProf = [] sammelt Zeiten je Bild, mit Warten auf die Grafikkarte
    const prof = (window as unknown as { __s3dProf?: number[][] }).__s3dProf, p0 = prof ? performance.now() : 0;
    // Schnell (beim Drehen auf langsamer Grafik): ohne Umgebungsverdeckung, aber weiter über das Zwischenbild –
    // so brauchen alle Bilder dieselben (vorübersetzten) Shader und der Wechsel löst kein neues Übersetzen aus
    // Der Composer tauscht seine beiden Flächen: die Verdeckung liest die Tiefe der Fläche, in die die Szene gerade gezeichnet wird
    if (this.ao && this.composer) { const dt = this.composer.readBuffer.depthTexture, a = this.ao as unknown as { gtaoMaterial: ShaderMaterial; pdMaterial: ShaderMaterial; depthTexture: unknown }; if (a.depthTexture !== dt) { a.depthTexture = dt; a.gtaoMaterial.uniforms.tDepth.value = dt; a.pdMaterial.uniforms.tDepth.value = dt; } }
    if (!this.composer) this.renderer.render(this.scene, this.camera);
    else if (quick && this.ao) { this.ao.enabled = false; this.composer.render(); this.ao.enabled = true; }
    else this.composer.render();
    const p1 = prof ? (this.renderer.getContext().finish(), performance.now()) : 0;
    if (first && c0) { this.renderer.getContext().finish(); (window as unknown as { __s3dNewKeys?: string[] }).__s3dNewKeys = (inf.programs ?? []).slice(c0[0]).map((p) => `${p.name}|${(p as unknown as { cacheKey: string }).cacheKey}`); Object.assign(first, { first: Math.round(performance.now() - c0[3]), newProgs: (inf.programs?.length ?? 0) - c0[0], newGeo: inf.memory.geometries - c0[1], newTex: inf.memory.textures - c0[2], geo: inf.memory.geometries, shadow: sh }); }
    if (this.trash.length) this.emptyTrash();
    // nach dem Drehen oder Zoomen einmal in voller Güte nachzeichnen
    if (quick && this.composer) this.idle = window.setTimeout(() => this.render(false, true), 140); this.frames++; this.canvas.dataset.frames = String(this.frames);
    if (this.opts.onLabels && this.model) {
      const out: Record<string, { x: number; y: number } | null> = {};
      for (const [k, a] of Object.entries(this.model.anchors)) out[k] = this.project(a);
      this.opts.onLabels(out);
    }
    this.opts.onFrame?.();
    if (prof) prof.push([Math.round(now), +(p0 - now).toFixed(1), +(p1 - p0).toFixed(1), +(performance.now() - p1).toFixed(1), quick || !this.composer ? 0 : 1, fast ? 1 : 0]);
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
    // nur Stadion, Einrichtungen und Ausstattung prüfen: die Nachbarschaft mit Millionen Dreiecken kostete je Mausbewegung 15–35 ms
    const hit = this.ray.intersectObjects(this.pickables, true)[0];
    const t = hit ? this.targetOf(hit.object) : null;
    if (t || !this.marks.plotsActive || !this.model.plots.length) return t;
    // Grundstück der Nachbarschaft: Treffpunkt im Modell, sonst Schnitt des Strahls mit dem Boden
    const o = this.ray.ray.origin, d = this.ray.ray.direction;
    const pt = hit ? hit.point : d.y < -1e-4 ? o.clone().addScaledVector(d, -o.y / d.y) : null;
    const id = pt ? plotAt(this.model.plots, pt.x, pt.z) : null;
    return id ? { plot: id } : null;
  }
  private setHover(t: Target | null) {
    if ((t?.block ?? null) === (this.hover?.block ?? null) && (t?.venue ?? null) === (this.hover?.venue ?? null) && (t?.plot ?? null) === (this.hover?.plot ?? null)) return;
    this.hover = t;
    this.canvas.style.cursor = t ? 'pointer' : '';
    this.applyMarks();
    this.opts.onHover?.(t);
    // nur Farben und Rahmen (ohne Schatten) ändern sich: Schattenkarte bleibt
    this.render(false, true);
  }
  /** Hervorhebungen setzen (Auswahl, Entwurf, Bau, anklickbare Teile). */
  setMarks(m: Marks) { this.marks = m; this.canvas.dataset.ghost = String(m.ghost?.length ?? 0); this.applyMarks(); this.render(false, true); }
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
  /** Rahmen um das gewählte bzw. überfahrene Grundstück; kaufbare Grundstücke: gelber Streifen am Rand, damit man sieht, wo man wachsen kann. */
  private plotFrame() {
    if (this.frame) { this.scene.remove(this.frame); this.frame.traverse((o) => (o as Mesh).geometry?.dispose()); this.frame = null; }
    const ids = [this.marks.plot, this.hover?.plot].filter((x, i, a): x is string => !!x && a.indexOf(x) === i);
    const buy = this.marks.plotsActive && !this.marks.plotPreview ? (this.marks.plotsBuyable ?? []).filter((id) => !ids.includes(id)) : []; // im Planer nur die Partner (gelb)
    if (!this.model || (!ids.length && !buy.length)) return;
    const g = new Group();
    for (const id of [...ids, ...buy]) {
      const r = this.model.plots.find((x) => x.id === id);
      if (!r) continue;
      const light = !ids.includes(id), mat = light ? this.model.mats.adYellow : this.model.mats.awning;
      // kaufbar: breiter flacher Streifen wie eine Markierung auf dem Boden, auch weit herausgezoomt zu sehen
      const t = id === this.marks.plot ? 1.4 : light ? 2.4 : 0.7, h = id === this.marks.plot ? 0.9 : light ? 0.1 : 0.5;
      const at = (u: number, v: number): [number, number] => [r.f.x + r.f.nx * v - r.f.ny * u, r.f.y + r.f.ny * v + r.f.nx * u];
      // su/sv = Maße entlang der Seite und in die Tiefe; die Seiten liegen achsparallel
      const bar = (u: number, v: number, su: number, sv: number) => {
        const m = new Mesh(Math.abs(r.f.ny) > 0.5 ? new BoxGeometry(su, h, sv) : new BoxGeometry(sv, h, su), mat);
        const [x, y] = at(u, v); m.position.set(x, h / 2 + (light ? 0.06 : 0.2), y); g.add(m);
      };
      bar(0, 0, r.w * 2 + t, t); bar(0, r.d, r.w * 2 + t, t); bar(-r.w, r.d / 2, t, r.d); bar(r.w, r.d / 2, t, r.d);
    }
    this.frame = g; this.scene.add(g);
  }
  /** Planer: geplantes Gebäude als Geist (dieselbe Tönung wie geplante Blöcke) und gelbe Rahmen um die Partner-Grundstücke. */
  private plotGhost() {
    if (this.ghostSite) { this.scene.remove(this.ghostSite); this.ghostSite.traverse((o) => (o as Mesh).geometry?.dispose()); this.ghostSite = null; }
    const pv = this.marks.plotPreview, r = pv && this.model?.plots.find((x) => x.id === pv.plot);
    if (!pv || !r || !this.model) return;
    const acc = new Acc(), g = new Group();
    buildCampus(acc, r.f, r.w, r.d, pv.size, pv.sites, pv.year, pv.key);
    for (const [m, pos] of acc.parts) {
      if (!pos.length || !this.model.mats[m]) continue;
      const geo = new BufferGeometry();
      geo.setAttribute('position', new Float32BufferAttribute(pos, 3));
      geo.computeVertexNormals();
      const mesh = new Mesh(geo, this.variant('ghost', m)); mesh.position.y = 0.15; g.add(mesh);
    }
    for (const id of pv.partners) {
      const q = this.model.plots.find((x) => x.id === id);
      if (!q) continue;
      const at = (u: number, v: number): [number, number] => [q.f.x + q.f.nx * v - q.f.ny * u, q.f.y + q.f.ny * v + q.f.nx * u];
      const bar = (u: number, v: number, su: number, sv: number) => {
        const m = new Mesh(Math.abs(q.f.ny) > 0.5 ? new BoxGeometry(su, 1.2, sv) : new BoxGeometry(sv, 1.2, su), this.model!.mats.adYellow);
        const [x, y] = at(u, v); m.position.set(x, 0.7, y); g.add(m);
      };
      bar(0, 0, q.w * 2 + 3, 3); bar(0, q.d, q.w * 2 + 3, 3); bar(-q.w, q.d / 2, 3, q.d); bar(q.w, q.d / 2, 3, q.d);
    }
    this.ghostSite = g; this.scene.add(g);
  }
  private ghostSite: Group | null = null;
  private frame: Group | null = null;
  private applyMarks() {
    if (!this.model) return;
    this.plotFrame();
    this.plotGhost();
    const m = this.marks;
    for (const g of this.model.group.children) {
      const b = g.userData.blockId as BlockId | undefined, vk = g.userData.venueKey as string | undefined;
      if (!b && !vk) continue;
      let st: State | null = null;
      if (b) st = m.selected === b || m.group?.includes(b) ? 'sel' : m.building?.includes(b) ? 'build' : m.ghost?.includes(b) ? 'ghost' : (this.hover?.block === b || (!!this.hover?.block && !!m.link?.some((l) => l.includes(this.hover!.block!) && l.includes(b)))) ? 'hover' : m.blocksActive === false ? 'dim' : null;
      else st = m.venue === vk ? 'sel' : m.venuesActive && !m.venuesActive.includes(vk!) ? 'dim' : this.hover?.venue === vk ? 'hover' : null;
      for (const c of g.children) { const mesh = c as Mesh; if (!mesh.userData.mat) continue; mesh.material = st ? this.variant(st, mesh.userData.mat) : this.model.mats[mesh.userData.mat as Mat]; }
    }
  }
  /** Für Tests: ein sichtbarer, anklickbarer Bildschirmpunkt (Fensterkoordinaten) eines Blocks oder Platzes. */
  screenOf(t: Target): { x: number; y: number } | null {
    if (!this.model) return null;
    if (t.plot) {
      const rc = this.model.plots.find((x) => x.id === t.plot), cr = this.canvas.getBoundingClientRect();
      if (!rc) return null;
      this.place(); this.camera.updateMatrixWorld();
      for (const fu of [0, -0.5, 0.5, -0.8, 0.8]) for (const fv of [0.5, 0.2, 0.8]) {
        const u = fu * rc.w, vv = fv * rc.d;
        const v = new Vector3(rc.f.x + rc.f.nx * vv - rc.f.ny * u, 0.3, rc.f.y + rc.f.ny * vv + rc.f.nx * u).project(this.camera);
        if (v.z > 1 || Math.abs(v.x) > 0.96 || Math.abs(v.y) > 0.8) continue;
        const x = cr.left + ((v.x + 1) / 2) * cr.width, y = cr.top + ((1 - v.y) / 2) * cr.height;
        if (this.pick(x, y)?.plot === t.plot) return { x, y };
      }
      return null;
    }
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
  render(fast = false, cameraOnly = false) {
    if (!cameraOnly) this.shadowDirty = true;
    if (this.looping) { this.pendingFast = this.pending ? this.pendingFast && fast : fast; this.pending = true; return; }
    if (this.raf) { if (!fast) this.rafFast = false; return; }
    this.rafFast = fast;
    this.raf = requestAnimationFrame(() => { this.raf = 0; this.draw(this.rafFast); });
  }
  private rafFast = false;
  /** Standbild der aktuellen Ansicht. */
  /** Standbild als Daten-URL. Nur für Bilder rufen: das Auslesen der Zeichenfläche ist teuer (zum Neuzeichnen `render()`). */
  still(type = 'image/jpeg', quality = 0.9): string { this.warming = false; this.shadowDirty = true; this.draw(); return this.canvas.toDataURL(type, quality); }

  dispose() {
    for (const x of this.warmMats) x.dispose();
    this.gone = true;
    cancelAnimationFrame(this.raf); cancelAnimationFrame(this.anim); cancelAnimationFrame(this.keyRaf); cancelAnimationFrame(this.hoverRaf); clearTimeout(this.idle);
    this.emptyTrash();
    this.actors?.dispose();
    this.ceremony?.dispose();
    this.composer?.dispose();
    this.off.forEach((f) => f());
    this.job?.cancel(); this.job = null; this.pre?.cancel();
    for (const m of new Set([...this.models.values(), ...(this.model ? [this.model] : [])])) m.dispose();
    this.models.clear();
    for (const m of this.variants.values()) m.dispose();
    if (this.field) { this.field.geometry.dispose(); const m = this.field.material as MeshStandardMaterial; m.map?.dispose(); m.normalMap?.dispose(); m.dispose(); }
    if (this.plaza) this.plaza.geometry.dispose();
    for (const m of this.plazaMats) m?.dispose();
    this.ground.geometry.dispose(); (this.ground.material as MeshStandardMaterial).dispose();
    this.surfaces.dispose(); this.hifi?.dispose(); this.rig.dispose(); if (this.cones) disposeGroup(this.cones); this.scene.environment?.dispose();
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
  v.setSize(width, height, 1);
  if (view?.az != null) v.az = view.az;
  if (view?.el != null) v.el = view.el;
  if (view?.zoom != null) v.zoom = view.zoom;
  v.set(input);
  const url = v.still();
  v.dispose();
  return url;
}
