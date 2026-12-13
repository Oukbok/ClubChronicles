// Sammelt Dreiecke je Material und macht daraus Netze (gemeinsam für Tribünen, Umfeld und Bäume).
import { BufferGeometry, Float32BufferAttribute, Group, Mesh, ShapeUtils, Vector2 } from 'three';
import type { MeshStandardMaterial } from 'three';
import { Frame, pointAt } from './layout';
import type { Mat } from './palette';

export type P = [number, number];
export type V = [number, number, number];
export interface Edge { a: P; b: P; m: Mat }

/** Sammelt Dreiecke je Material. Spiel-Koordinaten (z oben) → three.js (y oben). */
export class Acc {
  parts = new Map<Mat, number[]>();
  tris = 0;
  tri(m: Mat, a: V, b: V, c: V) {
    let p = this.parts.get(m);
    if (!p) this.parts.set(m, (p = []));
    p.push(a[0], a[2], a[1], b[0], b[2], b[1], c[0], c[2], c[1]);
    this.tris++;
  }
  quad(m: Mat, a: V, b: V, c: V, d: V) { this.tri(m, a, b, c); this.tri(m, a, c, d); }
  /** Zieht Kanten eines Querschnitts an den Rahmen entlang; `cap` schließt beide Enden mit dem Vieleck. */
  sweep(edges: Edge[], frames: Frame[], cap?: { poly: P[]; m: Mat }) {
    for (let i = 0; i + 1 < frames.length; i++) {
      const f0 = frames[i], f1 = frames[i + 1];
      for (const e of edges) this.quad(e.m, pointAt(f0, e.a[0], e.a[1]), pointAt(f0, e.b[0], e.b[1]), pointAt(f1, e.b[0], e.b[1]), pointAt(f1, e.a[0], e.a[1]));
    }
    if (cap) {
      const idx = ShapeUtils.triangulateShape(cap.poly.map((p) => new Vector2(p[0], p[1])), []);
      for (const f of [frames[0], frames[frames.length - 1]])
        for (const [i, j, k] of idx) this.tri(cap.m, pointAt(f, ...cap.poly[i]), pointAt(f, ...cap.poly[j]), pointAt(f, ...cap.poly[k]));
    }
  }
  /** Balken mit quadratischem Querschnitt zwischen zwei Punkten. */
  beam(m: Mat, a: V, b: V, w: number) {
    const dir: V = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const len = Math.hypot(...dir) || 1;
    const up: V = Math.abs(dir[2]) / len > 0.9 ? [1, 0, 0] : [0, 0, 1];
    const cr = (p: V, q: V): V => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
    const nm = (p: V): V => { const l = Math.hypot(...p) || 1; return [(p[0] / l) * w / 2, (p[1] / l) * w / 2, (p[2] / l) * w / 2]; };
    const s = nm(cr(dir, up)), t = nm(cr(dir, s));
    const c = (o: V, i: number): V => { const u = i === 0 || i === 3 ? -1 : 1, v = i < 2 ? -1 : 1; return [o[0] + s[0] * u + t[0] * v, o[1] + s[1] * u + t[1] * v, o[2] + s[2] * u + t[2] * v]; };
    for (let i = 0; i < 4; i++) this.quad(m, c(a, i), c(a, (i + 1) % 4), c(b, (i + 1) % 4), c(b, i));
    this.quad(m, c(a, 0), c(a, 1), c(a, 2), c(a, 3));
    this.quad(m, c(b, 0), c(b, 1), c(b, 2), c(b, 3));
  }
  /** Quader im Rahmen f: u entlang (quer zur Blickrichtung nach außen), v nach außen, z nach oben. */
  box(m: Mat, f: Frame, u0: number, u1: number, v0: number, v1: number, z0: number, z1: number) {
    const p = (u: number, v: number, z: number): V => [f.x + f.nx * v - f.ny * u, f.y + f.ny * v + f.nx * u, z];
    const c = [p(u0, v0, z0), p(u1, v0, z0), p(u1, v1, z0), p(u0, v1, z0), p(u0, v0, z1), p(u1, v0, z1), p(u1, v1, z1), p(u0, v1, z1)];
    for (const [i, j, k, l] of [[0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7], [4, 5, 6, 7]]) this.quad(m, c[i], c[j], c[k], c[l]);
  }
  group(mats: Record<Mat, MeshStandardMaterial>): Group {
    const g = new Group();
    for (const [m, pos] of this.parts) {
      const geo = new BufferGeometry();
      geo.setAttribute('position', new Float32BufferAttribute(pos, 3));
      const mesh = new Mesh(geo, mats[m]);
      mesh.castShadow = m !== 'glass' && m !== 'pad' && m !== 'asphalt';
      mesh.userData.mat = m;
      mesh.receiveShadow = true;
      g.add(mesh);
    }
    return g;
  }
}

