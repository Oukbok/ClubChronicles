// =============================================================================
// STADION IN 3D – SPIELER DES FINALTAGS ALS FERTIGE FIGUREN (Wunsch Pascal
// 14.12.2026: „die aktuellen Spieler, die zuletzt importiert wurden“). Die
// Tripo-Figuren der 3D-Torszene (drei Feldspieler, Torwart, Schiedsrichter) mit
// aufgenommenen Mixamo-Bewegungen (gehen, stehen, klatschen, winken, jubeln,
// springen, Arme hoch), übertragen mit scripts/stadium3d/ceremony-retarget.mjs
// in images/stadium3d/models/ceremony/. Trikot aus dem Trikot-Baukasten
// (kit3d: kitShirtCanvas + applyKit, flache „kit“-UV auf Kanal 1).
// Solange die Modelle laden (oder ohne sie), zeigt ceremony.ts die einfachen
// Figuren aus ceremonyFigures.ts. Die Haltung kommt rein aus dem Zeitpunkt
// (kein Gedächtnis), so lässt sich der Ablauf an jede Stelle spulen.
// =============================================================================
import { AnimationClip, AnimationMixer, CanvasTexture, Group, Mesh, SRGBColorSpace, Vector3, type AnimationAction, type Material, type MeshStandardMaterial, type Object3D, type SkinnedMesh, type Texture } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
import type { ActorState, CastMember, PoseId } from '../engine/finalCeremony';
import { applyKit } from '../kit3d/applyKit';
import { kitShirtCanvas } from '../kit3d/kitTexture';
import type { FigureLook } from './ceremonyFigures';

const NAMES = ['player', 'player_b', 'player_d', 'keeper', 'referee'] as const;
type ModelName = (typeof NAMES)[number];
/** Größe der Modelle in Metern (Scheitel). */
const MODEL_H = 1.8;
/** Gehtempo der Aufnahme (m/s), danach richtet sich die Abspielgeschwindigkeit. */
const WALK_SPEED = 1.32;

interface Asset { scene: Object3D; clips: Map<string, AnimationClip>; hold: number; lift: number }
let loading: Promise<Map<ModelName, Asset> | null> | null = null;
let loaded: Map<ModelName, Asset> | null = null;

/** Zeitpunkt in einer Aufnahme, an dem die Hände am nächsten beieinander (`near`) bzw. am höchsten sind. */
function measure(scene: Object3D, clip: AnimationClip, mode: 'near' | 'high'): number {
  const m = cloneSkinned(scene), mixer = new AnimationMixer(m), a = mixer.clipAction(clip); a.play();
  let l: Object3D | null = null, r: Object3D | null = null;
  m.traverse((o) => { if (/LeftHand$/.test(o.name)) l = o; else if (/RightHand$/.test(o.name)) r = o; });
  if (!l || !r) return 0;
  const L = l as Object3D, R = r as Object3D, pl = new Vector3(), pr = new Vector3();
  let best = 0, score = Infinity;
  for (let t = 0; t <= clip.duration; t += 1 / 30) {
    mixer.setTime(t); m.updateMatrixWorld(true); L.getWorldPosition(pl); R.getWorldPosition(pr);
    const s = mode === 'near' ? pl.distanceTo(pr) - Math.min(pl.y, pr.y) * 0.05 : -(pl.y + pr.y) + pl.distanceTo(pr) * 0.6;
    if (s < score) { score = s; best = t; }
  }
  return best;
}

/** Alle Figuren laden (einmal); null, wenn sie fehlen. */
export function loadCeremonyModels(base = 'assets/stadium3d/models/ceremony/'): Promise<Map<ModelName, Asset> | null> {
  loading ??= (async () => {
    try {
      const loader = new GLTFLoader();
      const out = new Map<ModelName, Asset>();
      await Promise.all(NAMES.map(async (n) => {
        const g = await loader.loadAsync(`${base}${n}.glb`);
        const clips = new Map(g.animations.map((c) => [c.name, c]));
        out.set(n, { scene: g.scene, clips, hold: 0, lift: 0 });
      }));
      for (const a of out.values()) {
        const clap = a.clips.get('clap'), vic = a.clips.get('victory');
        a.hold = clap ? measure(a.scene, clap, 'near') : 0;
        a.lift = vic ? measure(a.scene, vic, 'high') : 0;
        // Gehen mit dem Pokal: Beine aus dem Gehen, Arme fest in der Haltehaltung
        const walk = a.clips.get('walk');
        if (walk && clap) {
          const arm = /(Shoulder|Arm|Hand)/;
          const tracks = walk.tracks.filter((t) => !arm.test(t.name)).map((t) => t.clone());
          for (const t of clap.tracks) if (arm.test(t.name)) {
            const n = t.getValueSize(), v = new Float32Array(n), f = Math.min(t.times.length - 1, Math.round(a.hold * 30));
            v.set(t.values.slice(f * n, f * n + n));
            const k = t.clone(); k.times = new Float32Array([0]); k.values = v; tracks.push(k);
          }
          a.clips.set('walkHold', new AnimationClip('walkHold', walk.duration, tracks));
        }
      }
      loaded = out;
      return out;
    } catch { return null; }
  })();
  return loading;
}
export const ceremonyModelsReady = () => !!loaded;
/** Geladene Figuren (null, solange sie laden oder fehlen). */
export const ceremonyAssets = () => loaded;

const SKIN_TINT = ['#ffffff', '#f3dcc4', '#dcb99c', '#b88a6a', '#8a6048', '#f1d9b4'];
const hash = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

/** Einfarbiges Hemd mit Nummer (Vereine ohne Trikot-Baukasten, Schiedsrichter, Präsident). */
function plainShirt(color: string, ink: string, number: number | null): HTMLCanvasElement {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256;
  const g = c.getContext('2d')!;
  g.fillStyle = color; g.fillRect(0, 0, 512, 256);
  if (number != null) { g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 72px "Arial Narrow", Arial, sans-serif'; g.fillText(String(number), 384, 110); }
  return c;
}
const luma = (hex: string) => { const n = parseInt(hex.replace('#', '').padEnd(6, '0').slice(0, 6), 16); return ((n >> 16) * 0.299 + ((n >> 8) & 255) * 0.587 + (n & 255) * 0.114) / 255; };

interface Fig { root: Group; mixer: AnimationMixer; actions: Map<string, AnimationAction>; asset: Asset; hands: [Object3D, Object3D] | null; scale: number; ph: number }

/** Haltung → Aufnahme und Zeit darin (Sekunden seit Beginn der Haltung bzw. feste Stelle). */
function clipFor(pose: PoseId, moving: number): string {
  if (moving > 0) return pose === 'hold' || pose === 'hand' ? 'walkHold' : 'walk';
  switch (pose) {
    case 'clap': return 'clap';
    case 'wave': return 'wave';
    case 'armsUp': return 'cheer';
    case 'jump': return 'jump';
    case 'hold': case 'hand': return 'hold';
    case 'lift': return 'lift';
    default: return 'idle';
  }
}

export class CeremonyModels {
  group = new Group();
  private figs: Fig[] = [];
  private owned: (Material | Texture)[] = [];
  private undo: (() => void)[] = [];
  private v1 = new Vector3(); private v2 = new Vector3();

  constructor(private cast: CastMember[], looks: FigureLook[], assets: Map<ModelName, Asset>) {
    let num = 0;
    cast.forEach((c, i) => {
      const name: ModelName = c.role === 'ref' || c.role === 'official' ? 'referee' : c.role === 'keeper' ? 'keeper' : (['player', 'player_b', 'player_d'] as const)[Math.floor(hash(i * 3.3) * 3)];
      const asset = assets.get(name)!;
      const model = cloneSkinned(asset.scene);
      const look = looks[i];
      // Rückennummer: Torwart 1, Feldspieler 2–11, Ersatz ab 12 (je Team gezählt)
      const n = c.role === 'keeper' ? 1 : c.role === 'player' ? (num++ % 20) + 2 : null;
      const tone = SKIN_TINT[Math.floor(hash(i * 7.9) * SKIN_TINT.length)];
      if (look.build && (c.role === 'player' || c.role === 'keeper' || c.role === 'kid')) {
        this.undo.push(applyKit(model, look.build, { shirt: kitShirtCanvas(look.build, { number: c.role === 'kid' ? null : n }, 512), channel: 1, keepShading: true }));
      } else {
        const ink = luma(look.shirt) > 0.58 ? '#1b1e24' : '#f4f4f2';
        const tex = new CanvasTexture(plainShirt(look.shirt, ink, c.role === 'player' || c.role === 'keeper' ? n : null));
        tex.colorSpace = SRGBColorSpace; tex.flipY = false; tex.channel = 1; this.owned.push(tex);
        model.traverse((o) => {
          const m = o as Mesh; if (!m.isMesh) return;
          const src = m.material as MeshStandardMaterial;
          if (src.name === 'shirt') { const mat = src.clone(); mat.map = tex; mat.color.set('#ffffff'); this.owned.push(mat); m.material = mat; }
          // ohne Textur: beim Schiedsrichter liegen Teile des Hemds im Material der Hose, die Tripo-Textur hat dort Flecken
          else if (src.name === 'shorts' || src.name === 'socks') { const mat = src.clone(); mat.map = null; mat.color.set(src.name === 'shorts' ? look.shorts : look.socks); this.owned.push(mat); m.material = mat; }
        });
      }
      model.traverse((o) => {
        const m = o as SkinnedMesh; if (!m.isMesh) return;
        m.castShadow = true; m.receiveShadow = false; m.frustumCulled = false; m.raycast = () => {};
        // Kugel für die Sortierung aus der Ruhe-Geometrie (billig): sonst rechnet three sie beim ersten Bild über alle
        // Knochen je Ecke aus – mit 22 Spielern im Training 0,4 s am Stück (Hänger beim Einschalten des Spieltags, 17.12.2026)
        if (m.isSkinnedMesh && !m.boundingSphere) { if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere(); m.boundingSphere = m.geometry.boundingSphere!.clone(); }
        const src = m.material as MeshStandardMaterial;
        if (src.name === 'skin') { const mat = src.clone(); mat.color.set(c.role === 'official' ? '#f3dcc4' : tone); this.owned.push(mat); m.material = mat; }
        else if (src.name === 'hair') { const mat = src.clone(); mat.transparent = false; mat.alphaTest = 0.4; mat.side = 2; if (c.role === 'official') mat.color.set('#c9c6c0'); this.owned.push(mat); m.material = mat; }
      });
      let l: Object3D | null = null, r: Object3D | null = null;
      model.traverse((o) => { if (/LeftHand$/.test(o.name)) l = o; else if (/RightHand$/.test(o.name)) r = o; });
      const root = new Group(); root.add(model);
      const height = c.role === 'kid' ? 1.0 : 1.74 + hash(i * 5.1) * 0.16;
      const scale = (height / MODEL_H) * (c.role === 'kid' ? 1 : c.scale);
      model.scale.setScalar(scale);
      this.group.add(root);
      // Bewegungen werden erst beim ersten Gebrauch angelegt (das Training bringt rund 45 weitere je Figur mit)
      const mixer = new AnimationMixer(model), actions = new Map<string, AnimationAction>();
      this.figs.push({ root, mixer, actions, asset, hands: l && r ? [l, r] : null, scale, ph: hash(i * 1.7) * 10 });
    });
  }

  /** Aktion zu einer Aufnahme (beim ersten Gebrauch angelegt); null, wenn die Figur sie nicht hat. */
  private act(f: Fig, key: string): AnimationAction | null {
    let a = f.actions.get(key);
    if (!a) { const clip = f.asset.clips.get(key); if (!clip) return null; a = f.mixer.clipAction(clip); a.play(); a.setEffectiveWeight(0); f.actions.set(key, a); }
    return a;
  }

  /** Aktion einer Haltung auf ihre Zeit setzen und gewichten. */
  private set(f: Fig, pose: string, a: ActorState, time: number, w: number) {
    const key = pose === 'hold' ? 'clap' : pose === 'lift' ? 'victory' : pose;
    const act = w > 0 ? this.act(f, key) : null; if (!act) return;
    const d = act.getClip().duration;
    let t: number;
    if (pose === 'hold') t = f.asset.hold;
    else if (pose === 'lift') t = f.asset.lift + Math.sin(a.since * 2.2) * 0.04;
    else if (pose === 'walk' || pose === 'walkHold') t = ((time * Math.max(0.6, a.moving / WALK_SPEED) + f.ph) % d + d) % d;
    else if (pose === 'idle') t = (time + f.ph) % d;
    else t = (a.since + f.ph * 0.13) % d;
    act.time = t; act.setEffectiveWeight(act.getEffectiveWeight() + w);
  }

  update(states: ActorState[], time: number) {
    states.forEach((a, i) => {
      const f = this.figs[i];
      f.root.visible = a.visible;
      if (!a.visible) return;
      f.root.position.set(a.x, a.z, a.y);
      f.root.rotation.y = a.heading;
      for (const act of f.actions.values()) act.setEffectiveWeight(0);
      if (a.clips) {
        // Training: Aufnahmen und Gewichte stehen fest (Zeit läuft als Schleife über die Länge der Aufnahme)
        for (const [name, t, w] of a.clips) {
          const act = w > 0 ? this.act(f, name) ?? this.act(f, 'idle') : null; if (!act) continue;
          const d = act.getClip().duration; act.time = Math.min(d - 1e-3, ((t % d) + d) % d); act.setEffectiveWeight(act.getEffectiveWeight() + w);
        }
        f.mixer.update(0);
        return;
      }
      const now = clipFor(a.pose, a.moving), before = clipFor(a.prev, a.moving);
      const k = now === before ? 1 : a.blend;
      this.set(f, now, a, time, k);
      if (k < 1) this.set(f, before, a, time, 1 - k);
      f.mixer.update(0);
    });
  }

  /** Mitte zwischen den Händen einer Figur (Welt), für den Pokal. */
  handsOf(i: number, out: Vector3): Vector3 | null {
    const f = this.figs[i]; if (!f?.hands || !f.root.visible) return null;
    f.root.updateMatrixWorld(true);
    f.hands[0].getWorldPosition(this.v1); f.hands[1].getWorldPosition(this.v2);
    return out.copy(this.v1).add(this.v2).multiplyScalar(0.5);
  }

  dispose() {
    for (const u of this.undo) u();
    for (const o of this.owned) o.dispose();
    for (const f of this.figs) f.mixer.stopAllAction();
  }
}
