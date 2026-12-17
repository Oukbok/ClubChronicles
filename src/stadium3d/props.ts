// =============================================================================
// STADION IN 3D – FERTIGE MODELLE (12/2026, Wunsch Pascal: realistische
// Strukturen). Fahrzeuge, Flutlichtmast, Trainerbank, Eingang usw. kommen als
// kleine GLB-Dateien aus `images/stadium3d/models/` (im Spiel `assets/…`;
// Herkunft und Aufbereitung: docs/systems/stadium3d/ (look.md), scripts/stadium3d/
// prep_model.py). Die Bauteile melden nur, wo ein Modell steht (`Prop`,
// acc.ts); solange ein Modell nicht geladen ist (`available`), zeichnen sie
// ihre gerechnete Fassung. Jedes Modell: Boden auf Höhe 0, Mitte im Ursprung,
// lange Seite entlang der Spiel-Achse y (three: z).
// =============================================================================
import { Group, InstancedMesh, Matrix4, Mesh, Object3D, Quaternion, Vector3 } from 'three';
import type { Material } from 'three';
import type { MeshStandardMaterial } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { Prop } from './acc';
import { CROWD_MODELS, clubKeyMaterial, registerCrowdModel } from './crowdModels';

export const MODELS = ['train', 'tram', 'bus', 'car', 'gate', 'dugout', 'fanPodium', 'fanDrum', 'fanCapo', 'tunnel', 'house70', 'terrace90', 'cube10', 'flats20', 'kiosk'] as const;
export type ModelName = (typeof MODELS)[number];
/** Geladene Modelle; die Bauteile fragen hier nach, bevor sie ein `Prop` melden. Ohne DOM leer. */
export const available = new Set<string>();
/** Modelle ohne Farbtextur (Tripo-Formen): eigene Grundfarbe. */
const TINT: Partial<Record<ModelName, string>> = { fanPodium: '#8d959c', fanDrum: '#e6e2d8', fanCapo: '#2c3542' };
const templates = new Map<string, Object3D>();
let loading: Promise<boolean> | null = null;
let settled = false;
/** Modelle schon geladen (oder endgültig fehlgeschlagen): dann braucht das Stadion keinen zweiten Aufbau. */
export const modelsSettled = () => settled;

/** Alle Modelle einmal laden. Ergebnis: true, wenn mindestens eines neu dazukam (dann lohnt ein Neuaufbau). */
export function loadModels(base = 'assets/stadium3d/models/'): Promise<boolean> {
  loading ??= (async () => {
    const loader = new GLTFLoader();
    const got = await Promise.all(MODELS.map(async (name) => {
      try {
        const g = await loader.loadAsync(`${base}${name}.glb`);
        g.scene.traverse((o) => {
          const m = o as Mesh;
          if (!m.isMesh) return;
          m.castShadow = true; m.receiveShadow = true; m.raycast = () => {};
          const mat = m.material as MeshStandardMaterial;
          mat.metalness = Math.min(mat.metalness, 0.2); mat.roughness = Math.max(mat.roughness, 0.55);
          const tint = TINT[name];
          if (tint && !mat.map) mat.color.set(tint);
        });
        templates.set(name, g.scene); available.add(name);
        return true;
      } catch { return false; }
    }));
    // Zuschauer-Figuren (crowdModels.ts): eigene Liste, gleicher Ordner
    const crowd = await Promise.all(CROWD_MODELS.map(async ({ name }) => {
      try { const g = await loader.loadAsync(`${base}${name}.glb`); registerCrowdModel(name, g.scene); return true; } catch { return false; }
    }));
    settled = true;
    return got.some(Boolean) || crowd.some(Boolean);
  })();
  return loading;
}
/** Kopie eines geladenen Modells (Geometrie und Material werden geteilt). */
export function cloneModel(name: string): Object3D | null {
  const t = templates.get(name);
  return t ? t.clone(true) : null;
}
/** Rote Vereinsflächen der Tripo-Textur in der Vereinsfarbe (gleicher Farbschlüssel wie die Zuschauer), je Material und Farbe einmal. */
const keyed = new Map<string, Material>();
function keyedMat(mat: MeshStandardMaterial, color: string): Material {
  const key = `${mat.uuid}|${color}`;
  let m = keyed.get(key);
  if (!m) { m = clubKeyMaterial(mat, color); keyed.set(key, m); }
  return m;
}
/** Gemeldete Modelle aufstellen (Spiel-Koordinaten z oben → three y oben): je Modell und Netz ein InstancedMesh. */
export function buildProps(props: Prop[]): Group {
  const g = new Group();
  const by = new Map<string, Prop[]>();
  for (const p of props) { const k = (p.paint ? `${p.model}|${p.paint.join(',')}` : p.model) + (p.stretch ? `|s${p.stretch.toFixed(2)}` : ''); by.set(k, [...(by.get(k) ?? []), p]); }
  const m = new Matrix4(), q = new Quaternion(), pos = new Vector3(), sc = new Vector3(), up = new Vector3(0, 1, 0);
  for (const [key, list] of by) {
    const name = key.split('|')[0], paint = list[0].paint;
    const t = templates.get(name);
    if (!t) continue;
    t.updateMatrixWorld(true);
    t.traverse((o) => {
      const mesh = o as Mesh;
      if (!mesh.isMesh) return;
      const mat = mesh.material as MeshStandardMaterial;
      const im = new InstancedMesh(mesh.geometry, paint && mat.map ? keyedMat(mat, paint[0]) : mat, list.length);
      im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; im.raycast = () => {};
      list.forEach((p, i) => {
        const s = p.scale ?? 1;
        m.compose(pos.set(p.x, p.z ?? 0, p.y), q.setFromAxisAngle(up, p.rot ?? 0), sc.set(s, s, s * (p.stretch ?? 1)));
        im.setMatrixAt(i, m.multiply(mesh.matrixWorld));
      });
      g.add(im);
    });
  }
  return g;
}
