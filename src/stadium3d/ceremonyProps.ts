// =============================================================================
// STADION IN 3D – FINALTAG: BÜHNE UND PODEST AUS TRIPO (Wunsch Pascal 14.12.2026:
// „lass dir die Tribünen von Tripo in guter Qualität generieren“). Je Epoche ein
// Modell `stage-<epoche>.glb` und `podium-<epoche>.glb` in
// images/stadium3d/models/ceremony/ (Herkunft, Vorlagebilder und Aufbereitung:
// scripts/stadium3d/ceremony/README.md). Die Dateien sind normiert: Bühnenfläche
// x, z in [−0,5; 0,5], Oberkante y = 1, Front +z; Podest Höhe 1 bei gleichem
// Seitenverhältnis – hier werden sie auf die Maße aus engine/finalCeremony.ts
// gebracht.
// Rote Flächen der Textur (Lichtbänder) nehmen die Vereinsfarbe des Siegers an
// (gleicher Farbschlüssel wie die Zuschauer, crowdModels.ts).
// `CeremonyGround` merkt sich die Höhe der begehbaren Flächen (Treppenstufen,
// Bühne, Podest), damit die Spieler auf den Stufen des Modells stehen.
// =============================================================================
import { Group, Mesh, Vector3, type MeshStandardMaterial, type Object3D } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clubKeyMaterial } from './crowdModels';

export interface PropFit { w: number; d: number; h: number; x?: number; y: number; /** Vereinsfarbe für die roten Flächen (null = Textur wie sie ist). */ club: string | null }

/** Höhenraster der begehbaren Oberfläche (Spiel-Koordinaten x, y; Raster 10 cm). */
export class CeremonyGround {
  constructor(private x0: number, private y0: number, private step: number, private nx: number, private ny: number, private h: Float32Array) {}
  /** Höhe unter (x, y), null außerhalb des Rasters. */
  heightAt(x: number, y: number): number | null {
    const i = Math.round((x - this.x0) / this.step), j = Math.round((y - this.y0) / this.step);
    if (i < 0 || j < 0 || i >= this.nx || j >= this.ny) return null;
    return this.h[j * this.nx + i];
  }
}

const cache = new Map<string, Promise<Object3D | null>>();
let propBase = 'assets/stadium3d/models/ceremony/';
/** Ordner der Modelle ändern (Testseite liefert sie unter `models/ceremony/`). */
export function setCeremonyPropBase(base: string) { propBase = base; }
function loadRaw(name: string, base: string): Promise<Object3D | null> {
  let p = cache.get(name);
  if (!p) { p = new GLTFLoader().loadAsync(`${base}${name}.glb`).then((g) => g.scene, () => null); cache.set(name, p); }
  return p;
}

/**
 * Modell laden, auf Maße bringen und das Höhenraster rechnen. `maxStep` begrenzt die Höhe, auf die jemand steigen kann
 * (Rückwand, Tisch und Geländer zählen nicht als Boden).
 */
export async function loadCeremonyProp(name: string, fit: PropFit, base = propBase, maxStep = 0.7): Promise<{ object: Object3D; ground: CeremonyGround } | null> {
  const raw = await loadRaw(name, base);
  if (!raw) return null;
  const obj = raw.clone(true);
  obj.scale.set(fit.w, fit.h, fit.d); obj.position.set(fit.x ?? 0, 0, fit.y);
  obj.updateMatrixWorld(true);
  const keyed = new Map<string, MeshStandardMaterial>();
  // Höhenraster: nach oben zeigende Dreiecke auf ein 10-cm-Raster legen (je Zelle die höchste begehbare Fläche)
  const step = 0.1, box = { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity };
  const tris: number[] = [];
  const a = new Vector3(), b = new Vector3(), c = new Vector3(), u = new Vector3(), v = new Vector3();
  obj.traverse((o) => {
    const m = o as Mesh;
    if (!m.isMesh) return;
    m.castShadow = true; m.receiveShadow = true; m.raycast = () => {};
    const mat = m.material as MeshStandardMaterial;
    mat.metalness = Math.min(mat.metalness, 0.3); mat.roughness = Math.max(mat.roughness, 0.45);
    if (fit.club) {
      let k = keyed.get(mat.uuid);
      if (!k) { k = clubKeyMaterial(mat, fit.club) as MeshStandardMaterial; keyed.set(mat.uuid, k); }
      m.material = k;
    }
    const pos = m.geometry.getAttribute('position'), idx = m.geometry.getIndex();
    const n = idx ? idx.count : pos.count;
    for (let i = 0; i < n; i += 3) {
      const ia = idx ? idx.getX(i) : i, ib = idx ? idx.getX(i + 1) : i + 1, ic = idx ? idx.getX(i + 2) : i + 2;
      a.fromBufferAttribute(pos, ia).applyMatrix4(m.matrixWorld); b.fromBufferAttribute(pos, ib).applyMatrix4(m.matrixWorld); c.fromBufferAttribute(pos, ic).applyMatrix4(m.matrixWorld);
      u.subVectors(b, a); v.subVectors(c, a); u.cross(v);
      if (u.y <= 0 || u.y / u.length() < 0.8) continue;
      tris.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
      box.x0 = Math.min(box.x0, a.x, b.x, c.x); box.x1 = Math.max(box.x1, a.x, b.x, c.x);
      box.y0 = Math.min(box.y0, a.z, b.z, c.z); box.y1 = Math.max(box.y1, a.z, b.z, c.z);
    }
  });
  const limit = fit.h + maxStep;
  const nx = Math.max(1, Math.ceil((box.x1 - box.x0) / step) + 1), ny = Math.max(1, Math.ceil((box.y1 - box.y0) / step) + 1);
  const h = new Float32Array(nx * ny);
  for (let t = 0; t < tris.length; t += 9) {
    const ax = tris[t], ay = tris[t + 1], az = tris[t + 2], bx = tris[t + 3], by = tris[t + 4], bz = tris[t + 5], cx = tris[t + 6], cy = tris[t + 7], cz = tris[t + 8];
    if (Math.max(ay, by, cy) > limit) continue;
    const i0 = Math.floor((Math.min(ax, bx, cx) - box.x0) / step), i1 = Math.ceil((Math.max(ax, bx, cx) - box.x0) / step);
    const j0 = Math.floor((Math.min(az, bz, cz) - box.y0) / step), j1 = Math.ceil((Math.max(az, bz, cz) - box.y0) / step);
    const den = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz);
    if (Math.abs(den) < 1e-9) continue;
    for (let j = Math.max(0, j0); j <= Math.min(ny - 1, j1); j++) for (let i = Math.max(0, i0); i <= Math.min(nx - 1, i1); i++) {
      const px = box.x0 + i * step, pz = box.y0 + j * step;
      const l1 = ((bz - cz) * (px - cx) + (cx - bx) * (pz - cz)) / den, l2 = ((cz - az) * (px - cx) + (ax - cx) * (pz - cz)) / den, l3 = 1 - l1 - l2;
      // etwas Rand mitnehmen (halbe Zelle), damit keine Lücken zwischen Dreiecken bleiben
      if (l1 < -0.05 || l2 < -0.05 || l3 < -0.05) continue;
      const hy = l1 * ay + l2 * by + l3 * cy;
      const k = j * nx + i;
      if (hy > h[k]) h[k] = hy;
    }
  }
  const g = new Group(); g.add(obj);
  return { object: g, ground: new CeremonyGround(box.x0, box.y0, step, nx, ny, h) };
}
