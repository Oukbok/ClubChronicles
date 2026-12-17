// =============================================================================
// STADION IN 3D – EINZELNE SITZE (hohe Grafikstufe). Jeder Sitz ist ein kleines
// Teil aus Sitzfläche und Lehne, alle Sitze eines Blocks und Materials zusammen
// als ein Instanz-Netz. Die einfache Stufe zeichnet stattdessen ein Farbband je
// Reihe (build.ts). Abstand 0,5 m wie bei den Zuschauern (crowd.ts), damit die
// Figuren auf den Sitzen sitzen. Bänke bleiben durchgehende Bohlen.
// =============================================================================
import { BufferGeometry, InstancedMesh, MeshStandardMaterial, Object3D } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { SEAT_TRIS, seatLeg, seatShell } from './hifi/seatShell';
import type { StadiumBlock } from '../types';
import { Dim, Profile, TREAD, frameOf, inTunnelMouth, lengthOf, pointAt, sectionsOf } from './layout';
import type { Mat } from './palette';
import { SPACE_FACTOR, spaceOf } from '../engine/stadiumRules';
import { type SeatCtx, seatMatAt } from './seatLook';
import { balconySeats } from './lounges';

export const SEAT_PITCH = 0.5;
/** Sitzabstand je Platzangebot (Wunsch Pascal 17.12.2026: eng/großzügig sichtbar): eng = 10 % mehr Plätze, großzügig 10 % weniger. */
export const seatPitch = (t: Parameters<typeof spaceOf>[0], base = SEAT_PITCH): number => base / SPACE_FACTOR[spaceOf(t)];
/** Form der Schale je Sitzart; die Farbe (Material) bestimmt seatLook.ts je Sitz. VIP- und Logenplätze haben die Business-Schale. */
const KIND: Record<string, { back: number; w: number } | undefined> = {
  schale: { back: 0.4, w: 0.45 }, komfort: { back: 0.48, w: 0.46 }, business: { back: 0.56, w: 0.47 },
};

/** Sitze eines Abschnitts in zwei Stufen: Schale mit Fuß (nah) und schlichte Schale (weiter weg). */
export interface SeatChunk { cx: number; cy: number; cz: number; near: InstancedMesh; mid: InstancedMesh; on: boolean }
/** Bis zu dieser Entfernung (m) zeigt ein Abschnitt die ausgeformte Schale (Hinweis Leistung 15.12.2026: Schalen nur nah). */
export const SEAT_NEAR = 34;
const CELL = 10;
const shapeCache = new Map<string, BufferGeometry>();
/** Schale nach Sitzart: Komfort/Business etwas breiter, mit höherer Lehne. */
function shellOf(level: 0 | 1, back: number, w: number): BufferGeometry {
  const id = `${level}:${back}:${w}`;
  let g = shapeCache.get(id);
  if (!g) {
    const s = seatShell(level).clone().scale(w / 0.45, 1, 1);
    // Lehne strecken: Punkte oberhalb der Sitzfläche (y > 0,5) nach oben ziehen
    const p = s.getAttribute('position');
    const k = back / 0.4;
    for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y > 0.5) p.setY(i, 0.5 + (y - 0.5) * k); }
    s.computeBoundingSphere();
    if (level === 0) {
      const leg = seatLeg();
      g = mergeGeometries([s, leg], true)!;
    } else g = s;
    shapeCache.set(id, g);
  }
  return g;
}

export function buildSeats(dim: Dim, b: StadiumBlock, prof: Profile, mats: Record<Mat, MeshStandardMaterial>, ctx: SeatCtx): { meshes: InstancedMesh[]; chunks: SeatChunk[]; triangles: number } {
  const by = new Map<string, { x: number; y: number; z: number; rot: number }[]>();
  for (const [ti, t] of prof.tiers.entries()) {
    if (!KIND[t.seat]) continue;
    const pitch = seatPitch(b.tiers[ti] ?? {});
    for (let r = 0; r < t.rows; r++) {
      const d = t.d0 + r * TREAD + 0.44, z = t.z0 + r * t.rise + 0.02;
      const len = lengthOf(dim, b.id, d);
      for (const [t0, t1] of sectionsOf(len)) {
        const n = Math.floor(((t1 - t0) * len) / pitch);
        for (let k = 0; k < n; k++) {
          const tt = t0 + ((k + 0.5) / n) * (t1 - t0);
          if (inTunnelMouth(dim, b.id, prof, d, tt)) continue;
          const f = frameOf(dim, b.id, tt);
          const p = pointAt(f, d, z);
          const m = seatMatAt(ctx, b, prof, ti, t, r, tt, f.x);
          if (!m) continue;
          const kind = m === 'seatVip' ? 'business' : t.seat;
          // Abschnitte von 10 × 10 m Grundfläche: jeder wechselt für sich die Stufe
          const key = `${kind}|${m}|${Math.floor(p[0] / CELL)}|${Math.floor(p[1] / CELL)}`;
          const list = by.get(key) ?? [];
          by.set(key, list);
          list.push({ x: p[0], y: p[1], z: p[2], rot: Math.atan2(-f.nx, -f.ny) });
        }
      }
    }
  }
  // Logenbalkon (lounges.ts): breite Ledersessel
  for (const s of balconySeats(dim, b, prof)) {
    const p = pointAt(s.f, s.d, s.z);
    const key = `business|seatVip|${Math.floor(p[0] / CELL)}|${Math.floor(p[1] / CELL)}`;
    const list = by.get(key) ?? [];
    by.set(key, list);
    list.push({ x: p[0], y: p[1], z: p[2], rot: Math.atan2(-s.f.nx, -s.f.ny) });
  }
  const meshes: InstancedMesh[] = [], chunks: SeatChunk[] = [];
  let triangles = 0;
  const o = new Object3D();
  const make = (g: BufferGeometry, mat: MeshStandardMaterial | MeshStandardMaterial[], list: { x: number; y: number; z: number; rot: number }[], m: Mat) => {
    const mesh = new InstancedMesh(g, mat, list.length);
    list.forEach((s, i) => { o.position.set(s.x, s.z, s.y); o.rotation.set(0, s.rot, 0); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix); });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.userData.mat = m;
    mesh.userData.seats = true;
    mesh.userData.noPick = true;
    mesh.receiveShadow = true;
    mesh.computeBoundingSphere();
    mesh.raycast = () => { /* Klicks treffen die Stufen dahinter */ };
    return mesh;
  };
  for (const [key, list] of by) {
    if (!list.length) continue;
    const [kind, mk] = key.split('|') as [string, Mat];
    const k = KIND[kind]!;
    const near = make(shellOf(0, k.back, k.w), [mats[mk], mats.steel], list, mk);
    const mid = make(shellOf(1, k.back, k.w), mats[mk], list, mk);
    near.visible = false;
    let cx = 0, cy = 0, cz = 0;
    for (const s of list) { cx += s.x; cy += s.z; cz += s.y; }
    chunks.push({ cx: cx / list.length, cy: cy / list.length, cz: cz / list.length, near, mid, on: false });
    meshes.push(near, mid);
    triangles += list.length * SEAT_TRIS.mid;
  }
  return { meshes, chunks, triangles };
}

/** Schaltet die Abschnitte nach der Entfernung zur Kamera (three-Koordinaten); true = etwas hat sich geändert. */
export function seatLod(chunks: SeatChunk[], cam: { x: number; y: number; z: number }): boolean {
  let changed = false;
  for (const c of chunks) {
    // Abschnitt reicht bis ~7 m um seine Mitte: Entfernung zum nächsten Sitz grob abschätzen
    const on = Math.hypot(c.cx - cam.x, c.cy - cam.y, c.cz - cam.z) - 7 < SEAT_NEAR;
    if (on !== c.on) { c.on = on; c.near.visible = on; c.mid.visible = !on; changed = true; }
  }
  return changed;
}
