// =============================================================================
// STADION IN 3D – FERTIGE MODELLE (12/2026, Wunsch Pascal: realistische
// Strukturen). Fahrzeuge, Flutlichtmast, Trainerbank, Eingang usw. kommen als
// kleine GLB-Dateien aus `images/stadium3d/models/` (im Spiel `assets/…`;
// Herkunft und Aufbereitung: docs/systems/stadium3d.md, scripts/stadium3d/
// prep_model.py). Die Bauteile melden nur, wo ein Modell steht (`Prop`,
// acc.ts); solange ein Modell nicht geladen ist (`available`), zeichnen sie
// ihre gerechnete Fassung. Jedes Modell: Boden auf Höhe 0, Mitte im Ursprung,
// lange Seite entlang der Spiel-Achse y (three: z).
// =============================================================================
import { BufferGeometry, Color, Float32BufferAttribute, Group, InstancedMesh, Matrix4, Mesh, Object3D, Quaternion, Vector3 } from 'three';
import type { Material } from 'three';
import type { MeshStandardMaterial } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { Prop } from './acc';

export const MODELS = ['train', 'tram', 'bus', 'car', 'floodlight', 'gate', 'dugout', 'fanPodium', 'fanDrum', 'fanCapo', 'house70', 'terrace90', 'cube10', 'flats20', 'kiosk'] as const;
export type ModelName = (typeof MODELS)[number];
/** Geladene Modelle; die Bauteile fragen hier nach, bevor sie ein `Prop` melden. Ohne DOM leer. */
export const available = new Set<string>();
/** Modelle ohne Farbtextur (Tripo-Formen): eigene Grundfarbe. */
const TINT: Partial<Record<ModelName, string>> = { fanPodium: '#8d959c', fanDrum: '#e6e2d8', fanCapo: '#2c3542' };
const templates = new Map<string, Object3D>();
let loading: Promise<boolean> | null = null;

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
    return got.some(Boolean);
  })();
  return loading;
}
/** Kopie eines geladenen Modells (Geometrie und Material werden geteilt). */
export function cloneModel(name: string): Object3D | null {
  const t = templates.get(name);
  return t ? t.clone(true) : null;
}
/** Farbzonen je Fläche für Modelle ohne Farbtextur (Wunsch Pascal 14.12.2026: „sollte schon eingefärbt sein“).
 *  Rechnet aus der Lage der Fläche (Modell-Koordinaten, y oben, Boden 0) eine Farbe: `home`/`alt` = Vereinsfarben. */
type Painter = (c: Vector3, n: Vector3, home: string, alt: string) => string;
const PAINT: Partial<Record<ModelName, Painter>> = {
  // Vorsänger (1,78 m, Vorderseite +x, hält den Schal mit beiden Händen über dem Kopf; Arme zu den Seiten ±z):
  // Schuhe, Jeans, Hemd in Vereinsfarbe, Kopf mit Haaren, Hände, Schal gestreift in beiden Farben
  fanCapo: (c, _n, home, alt) => {
    const az = Math.abs(c.z);
    if (c.y < 0.09) return '#1c1e22';
    if (c.y < 0.88) return '#33425a';
    if (c.y > 1.6 && c.x > 0.05 && az < 0.3) return Math.floor((c.z + 0.3) / 0.075) % 2 ? alt : home;
    if (c.y > 1.52 && az > 0.26) return '#d9a982';
    if (c.y > 1.43 && az < 0.12) return c.y > 1.52 && c.x < -0.02 ? '#2a211b' : '#d9a982';
    return home;
  },
  // Trommel: Felle hell, Reifen oben/unten in Zweitfarbe, Kessel in Vereinsfarbe
  fanDrum: (c, n, home, alt) => {
    if (Math.abs(n.y) > 0.8 && (c.y > 0.34 || c.y < 0.03)) return '#ece6d6';
    if (c.y > 0.33 || c.y < 0.05) return alt;
    return home;
  },
  // Podest: Gerüst grau, Brüstung vorne in Vereinsfarbe
  fanPodium: (c, n, home) => (c.y > 0.95 && Math.abs(n.y) < 0.5 ? home : '#8d959c'),
};
const painted = new Map<string, { geo: BufferGeometry; mat: Material }>();
/** Eingefärbte Kopie eines Netzes (Flächen einzeln, Farbe je Fläche als Vertex-Farbe), je Modell und Farbpaar einmal. */
function paintedMesh(name: string, mesh: Mesh, colors: [string, string]): { geo: BufferGeometry; mat: Material } | null {
  const fn = PAINT[name as ModelName];
  if (!fn) return null;
  const key = `${name}|${mesh.uuid}|${colors.join(',')}`;
  const hit = painted.get(key);
  if (hit) return hit;
  const geo = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
  geo.computeVertexNormals();
  const pos = geo.getAttribute('position'), cols = new Float32Array(pos.count * 3);
  const a = new Vector3(), b = new Vector3(), c = new Vector3(), ctr = new Vector3(), nrm = new Vector3(), col = new Color();
  for (let i = 0; i < pos.count; i += 3) {
    a.fromBufferAttribute(pos, i); b.fromBufferAttribute(pos, i + 1); c.fromBufferAttribute(pos, i + 2);
    ctr.copy(a).add(b).add(c).multiplyScalar(1 / 3);
    nrm.copy(c).sub(b).cross(a.clone().sub(b)).normalize();
    col.set(fn(ctr, nrm, colors[0], colors[1])).convertSRGBToLinear();
    for (let k = 0; k < 3; k++) cols.set([col.r, col.g, col.b], (i + k) * 3);
  }
  geo.setAttribute('color', new Float32BufferAttribute(cols, 3));
  const mat = (mesh.material as MeshStandardMaterial).clone();
  mat.vertexColors = true; mat.color.set('#ffffff');
  const out = { geo, mat };
  painted.set(key, out);
  return out;
}
/** Gemeldete Modelle aufstellen (Spiel-Koordinaten z oben → three y oben): je Modell und Netz ein InstancedMesh. */
export function buildProps(props: Prop[]): Group {
  const g = new Group();
  const by = new Map<string, Prop[]>();
  for (const p of props) { const k = p.paint ? `${p.model}|${p.paint.join(',')}` : p.model; by.set(k, [...(by.get(k) ?? []), p]); }
  const m = new Matrix4(), q = new Quaternion(), pos = new Vector3(), sc = new Vector3(), up = new Vector3(0, 1, 0);
  for (const [key, list] of by) {
    const name = key.split('|')[0], paint = list[0].paint;
    const t = templates.get(name);
    if (!t) continue;
    t.updateMatrixWorld(true);
    t.traverse((o) => {
      const mesh = o as Mesh;
      if (!mesh.isMesh) return;
      const pm = paint && !(mesh.material as MeshStandardMaterial).map ? paintedMesh(name, mesh, paint) : null;
      const im = new InstancedMesh(pm?.geo ?? mesh.geometry, pm?.mat ?? mesh.material, list.length);
      im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; im.raycast = () => {};
      list.forEach((p, i) => {
        const s = p.scale ?? 1;
        m.compose(pos.set(p.x, p.z ?? 0, p.y), q.setFromAxisAngle(up, p.rot ?? 0), sc.set(s, s, s));
        im.setMatrixAt(i, m.multiply(mesh.matrixWorld));
      });
      g.add(im);
    });
  }
  return g;
}
