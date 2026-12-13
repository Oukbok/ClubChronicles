// =============================================================================
// 3D-Vorschau eines Trikots (Verein › Trikots): Puppe dreht sich langsam, Ziehen dreht von Hand.
// three.js wird mit dieser Datei nachgeladen (views/club/kits/KitStage.tsx).
// =============================================================================
import {
  AmbientLight, DirectionalLight, HemisphereLight, PerspectiveCamera, Scene, SRGBColorSpace, WebGLRenderer, ACESFilmicToneMapping,
} from 'three';
import type { KitBuild } from '../data/kitEra';
import { applyKit } from './applyKit';
import { kitShirtCanvasAsync, type ShirtPrint } from './kitTexture';
import { buildMannequin, type Mannequin } from './mannequin';

export class KitPreview {
  private renderer: WebGLRenderer;
  private scene = new Scene();
  private camera = new PerspectiveCamera(24, 1, 0.1, 50);
  private doll: Mannequin | null = null;
  private undo: (() => void) | null = null;
  private yaw = 0.5;
  private spin = 0.25;
  private drag: { x: number; yaw: number } | null = null;
  private raf = 0;
  private last = 0;
  private ro: ResizeObserver;
  private token = 0;
  private sleeves: boolean | null = null;

  constructor(private host: HTMLElement) {
    this.renderer = new WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
    this.renderer.outputColorSpace = SRGBColorSpace;
    this.renderer.toneMapping = ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    host.appendChild(this.renderer.domElement);
    this.renderer.domElement.style.touchAction = 'none';
    this.scene.add(new HemisphereLight('#eef2f8', '#40444c', 0.9));
    this.scene.add(new AmbientLight('#ffffff', 0.15));
    const key = new DirectionalLight('#fff6ea', 2.2); key.position.set(2.5, 3.5, 4); this.scene.add(key);
    const rim = new DirectionalLight('#dfe8ff', 1.4); rim.position.set(-3, 2.5, -3); this.scene.add(rim);
    this.camera.position.set(0, 1.05, 5.6);
    this.camera.lookAt(0, 0.95, 0);
    const el = this.renderer.domElement;
    el.addEventListener('pointerdown', this.onDown);
    window.addEventListener('pointermove', this.onMove);
    window.addEventListener('pointerup', this.onUp);
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(host);
    this.resize();
    this.raf = requestAnimationFrame(this.tick);
  }

  private onDown = (e: PointerEvent) => { this.drag = { x: e.clientX, yaw: this.yaw }; this.spin = 0; };
  private onMove = (e: PointerEvent) => { if (this.drag) this.yaw = this.drag.yaw + (e.clientX - this.drag.x) * 0.012; };
  private onUp = () => { if (this.drag) { this.drag = null; this.spin = 0.25; } };

  private resize(): void {
    const w = Math.max(1, this.host.clientWidth), h = Math.max(1, this.host.clientHeight);
    this.renderer.setSize(w, h, false);
    this.renderer.domElement.style.width = '100%'; this.renderer.domElement.style.height = '100%';
    this.camera.aspect = w / h;
    // ganze Figur sichtbar, auch in breiten Boxen
    this.camera.fov = w / h < 0.62 ? 24 * (0.62 / (w / h)) : 24;
    this.camera.updateProjectionMatrix();
  }

  private tick = (t: number) => {
    const dt = this.last ? Math.min(0.1, (t - this.last) / 1000) : 0;
    this.last = t;
    this.yaw += this.spin * dt;
    if (this.doll) this.doll.group.rotation.y = this.yaw;
    this.renderer.render(this.scene, this.camera);
    this.raf = requestAnimationFrame(this.tick);
  };

  /** Ansicht von vorn (0) oder hinten (π). */
  face(back: boolean): void { this.yaw = back ? Math.PI : 0; this.spin = 0; }
  /** Langsames Drehen ein/aus. */
  turn(on: boolean): void { this.spin = on ? 0.25 : 0; }

  /** Neue Ausrüstung anlegen (Wappen wird geladen, daher async). */
  async show(b: KitBuild, print: ShirtPrint): Promise<void> {
    const my = ++this.token;
    const canvas = await kitShirtCanvasAsync(b, print, 1024);
    if (my !== this.token) return;
    if (!this.doll || this.sleeves !== b.longSleeves) {
      if (this.doll) { this.scene.remove(this.doll.group); this.undo?.(); this.undo = null; this.doll.dispose(); }
      this.doll = buildMannequin(b.longSleeves);
      this.sleeves = b.longSleeves;
      this.scene.add(this.doll.group);
    }
    this.undo?.();
    this.undo = applyKit(this.doll.group, b, { shirt: canvas, channel: 1, fit: true });
  }

  dispose(): void {
    cancelAnimationFrame(this.raf);
    this.ro.disconnect();
    window.removeEventListener('pointermove', this.onMove);
    window.removeEventListener('pointerup', this.onUp);
    this.undo?.();
    this.doll?.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}
