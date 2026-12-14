// =============================================================================
// STADION IN 3D – EINZELNE SITZE (hohe Grafikstufe). Jeder Sitz ist ein kleines
// Teil aus Sitzfläche und Lehne, alle Sitze eines Blocks und Materials zusammen
// als ein Instanz-Netz. Die einfache Stufe zeichnet stattdessen ein Farbband je
// Reihe (build.ts). Abstand 0,5 m wie bei den Zuschauern (crowd.ts), damit die
// Figuren auf den Sitzen sitzen. Bänke bleiben durchgehende Bohlen.
// =============================================================================
import { BoxGeometry, BufferGeometry, Float32BufferAttribute, InstancedMesh, MeshStandardMaterial, Object3D } from 'three';
import type { StadiumBlock } from '../types';
import { Dim, Profile, TREAD, frameOf, inTunnelMouth, lengthOf, pointAt, sectionsOf } from './layout';
import type { Mat } from './palette';

export const SEAT_PITCH = 0.5;
const KIND: Record<string, { m: Mat; back: number; w: number } | undefined> = {
  schale: { m: 'seat', back: 0.4, w: 0.45 }, komfort: { m: 'seatComfort', back: 0.48, w: 0.46 }, business: { m: 'seatBusiness', back: 0.56, w: 0.47 },
};

/** Sitzfläche (aufgeklappt) und Lehne als ein Netz; Ursprung auf der Stufe, Blick nach +z. */
function seatGeometry(back: number, w: number): BufferGeometry {
  const parts = [
    new BoxGeometry(w, 0.06, 0.4).translate(0, 0.42, 0.02),
    new BoxGeometry(w, back, 0.05).translate(0, 0.42 + back / 2, -0.2),
    new BoxGeometry(0.06, 0.4, 0.06).translate(0, 0.2, -0.16),
  ].map((g) => g.toNonIndexed());
  const pos: number[] = [], nor: number[] = [], uv: number[] = [];
  for (const g of parts) {
    pos.push(...(g.getAttribute('position').array as Float32Array)); nor.push(...(g.getAttribute('normal').array as Float32Array));
    // ohne Muster: alle Punkte auf dieselbe Stelle der Kachel
    for (let i = 0; i < g.getAttribute('position').count; i++) uv.push(0.5, 0.5);
    g.dispose();
  }
  const out = new BufferGeometry();
  out.setAttribute('position', new Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new Float32BufferAttribute(nor, 3));
  out.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  return out;
}

export function buildSeats(dim: Dim, b: StadiumBlock, prof: Profile, mats: Record<Mat, MeshStandardMaterial>): { meshes: InstancedMesh[]; triangles: number } {
  const by = new Map<string, { x: number; y: number; z: number; rot: number }[]>();
  for (const t of prof.tiers) {
    if (!KIND[t.seat]) continue;
    const list = by.get(t.seat) ?? [];
    by.set(t.seat, list);
    for (let r = 0; r < t.rows; r++) {
      const d = t.d0 + r * TREAD + 0.44, z = t.z0 + r * t.rise + 0.02;
      const len = lengthOf(dim, b.id, d);
      for (const [t0, t1] of sectionsOf(len)) {
        const n = Math.floor(((t1 - t0) * len) / SEAT_PITCH);
        for (let k = 0; k < n; k++) {
          const tt = t0 + ((k + 0.5) / n) * (t1 - t0);
          if (inTunnelMouth(dim, b.id, prof, d, tt)) continue;
          const f = frameOf(dim, b.id, tt);
          const p = pointAt(f, d, z);
          list.push({ x: p[0], y: p[1], z: p[2], rot: Math.atan2(-f.nx, -f.ny) });
        }
      }
    }
  }
  const meshes: InstancedMesh[] = [];
  let triangles = 0;
  const o = new Object3D();
  for (const [seat, list] of by) {
    if (!list.length) continue;
    const k = KIND[seat]!;
    const mesh = new InstancedMesh(seatGeometry(k.back, k.w), mats[k.m], list.length);
    list.forEach((s, i) => { o.position.set(s.x, s.z, s.y); o.rotation.set(0, s.rot, 0); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix); });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.userData.mat = k.m;
    mesh.userData.seats = true;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    mesh.raycast = () => { /* Klicks treffen die Stufen dahinter */ };
    meshes.push(mesh);
    triangles += list.length * 36;
  }
  return { meshes, triangles };
}
