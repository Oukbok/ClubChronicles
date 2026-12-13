// =============================================================================
// STADION IN 3D – KÖRPER. Baut aus den Blöcken des Spiels (StadiumBlock) die
// Geometrie: Ränge als Stufenkörper entlang der Vorderkante, Sitzreihen als
// Farbbänder zwischen den Treppen, Logenband, Dach auf Stützen oder Kragträgern,
// Tore. Je Block eine Gruppe (`userData.blockId`), je Material ein Netz.
// Kein Zugriff auf DOM oder WebGL – läuft auch im Test unter Node.
// Maße und Querschnitte: layout.ts. Anzeige: viewer.ts.
// =============================================================================
import { BufferGeometry, DoubleSide, Float32BufferAttribute, Group, Mesh, MeshStandardMaterial, ShapeUtils, Vector2 } from 'three';
import type { BlockId, BlockSide, StadiumBlock } from '../types';
import { BLOCK_SIDE } from '../engine/stadiumBlocks';
import { loungeBand } from '../engine/stadiumRules';
import { Dim, Frame, PITCH_X, Profile, SLAB, TREAD, TierProfile, dimOf, frameOf, lengthOf, pointAt, profileOf, sectionsOf } from './layout';
import { Mat, Palette, paletteOf } from './palette';

type P = [number, number];
type V = [number, number, number];
interface Edge { a: P; b: P; m: Mat }

/** Sammelt Dreiecke je Material. Spiel-Koordinaten (z oben) → three.js (y oben). */
class Acc {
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
  group(mats: Record<Mat, MeshStandardMaterial>): Group {
    const g = new Group();
    for (const [m, pos] of this.parts) {
      const geo = new BufferGeometry();
      geo.setAttribute('position', new Float32BufferAttribute(pos, 3));
      const mesh = new Mesh(geo, mats[m]);
      mesh.castShadow = m !== 'glass';
      mesh.receiveShadow = true;
      g.add(mesh);
    }
    return g;
  }
}

const SEAT_MAT: Record<string, Mat | null> = { steh: null, bank: 'bench', schale: 'seat', komfort: 'seatComfort', business: 'seatBusiness' };

/** Rahmen eines Blocks zwischen t0 und t1: gerade Blöcke zwei, Ecken in Bogenstücken. */
function framesOf(dim: Dim, id: BlockId, t0 = 0, t1 = 1): Frame[] {
  const n = BLOCK_SIDE[id] === 'curve' ? Math.max(2, Math.ceil(12 * (t1 - t0))) : 1;
  return Array.from({ length: n + 1 }, (_, i) => frameOf(dim, id, t0 + ((t1 - t0) * i) / n));
}

/** Stufenkörper eines Rangs: Kanten mit Material und Umriss für die Stirnseiten. */
function tierSolid(t: TierProfile, first: boolean): { edges: Edge[]; poly: P[] } {
  const edges: Edge[] = [], poly: P[] = [];
  const step: Mat = t.seat === 'steh' ? 'terrace' : 'concrete';
  const add = (p: P, m?: Mat) => { if (m && poly.length) edges.push({ a: poly[poly.length - 1], b: p, m }); poly.push(p); };
  if (first) { add([0, 0]); add([0, t.z0], 'wall'); }
  else { add([t.d0, t.z0 - SLAB]); add([t.d0, t.z0], 'fascia'); }
  for (let r = 0; r < t.rows; r++) {
    const d = t.d0 + (r + 1) * TREAD, z = t.z0 + r * t.rise;
    add([d, z], step); add([d, z + t.rise], step);
  }
  add([t.d1, t.z1], step);
  add([t.d1, 0], 'facade');
  if (!first) {
    add([t.backD, 0]);
    add([t.backD, t.backZ]);
    add([t.backD, t.z0 - SLAB], t.lounge ? 'glass' : 'soffit');
    edges.push({ a: [t.backD, t.z0 - SLAB], b: [t.d0, t.z0 - SLAB], m: 'soffit' });
  }
  return { edges, poly };
}

function buildBlock(acc: Acc, dim: Dim, b: StadiumBlock, prof: Profile) {
  if (!prof.tiers.length) return;
  const all = framesOf(dim, b.id);
  prof.tiers.forEach((t, i) => {
    const s = tierSolid(t, i === 0);
    acc.sweep(s.edges, all, { poly: s.poly, m: 'facade' });
    // Sitzreihen: Farbband je Reihe, unterbrochen von den Treppen
    const m = SEAT_MAT[t.seat];
    if (!m) return;
    const h = t.seat === 'bank' ? 0.2 : 0.42;
    for (const [t0, t1] of sectionsOf(lengthOf(dim, b.id, (t.d0 + t.d1) / 2))) {
      const fr = framesOf(dim, b.id, t0, t1);
      const edges: Edge[] = [];
      for (let r = 0; r < t.rows; r++) {
        const d = t.d0 + r * TREAD, z = t.z0 + r * t.rise + 0.02;
        const p: P[] = [[d + 0.22, z], [d + 0.22, z + h], [d + 0.66, z + h], [d + 0.66, z]];
        edges.push({ a: p[0], b: p[1], m }, { a: p[1], b: p[2], m }, { a: p[2], b: p[3], m });
      }
      acc.sweep(edges, fr);
    }
  });
  // Außenwand: Pfeiler im Raster, Sockelband und Mauerkrone geben der Fassade Maßstab
  const np = Math.max(1, Math.round(lengthOf(dim, b.id, prof.depth) / 8));
  for (let k = 0; k <= np; k++) { const f = frameOf(dim, b.id, k / np); acc.beam('wall', pointAt(f, prof.depth + 0.15, 0), pointAt(f, prof.depth + 0.15, prof.height), 0.7); }
  const bh = Math.min(3, prof.height * 0.4);
  acc.sweep([{ a: [prof.depth + 0.3, 0], b: [prof.depth + 0.3, bh], m: 'soffit' }, { a: [prof.depth + 0.3, bh], b: [prof.depth, bh], m: 'soffit' }], all);
  const rim: P[] = [[prof.depth - 0.2, prof.height], [prof.depth + 0.45, prof.height], [prof.depth + 0.45, prof.height + 1.1], [prof.depth - 0.2, prof.height + 1.1]];
  acc.sweep(rim.map((p, i) => ({ a: p, b: rim[(i + 1) % 4], m: 'wall' as Mat })), all, { poly: rim, m: 'wall' });
  if (b.roof !== 'none') buildRoof(acc, dim, b, prof);
}

/** Dach im neutralen Stil: Platte mit leichtem Gefälle nach hinten, hinten auf Stützen; Teildach mit vorderen Pfosten, volles Dach an Kragträgern. */
function buildRoof(acc: Acc, dim: Dim, b: StadiumBlock, prof: Profile) {
  const top = prof.tiers[prof.tiers.length - 1];
  const full = b.roof === 'full';
  const dB = prof.depth + 0.8, zB = prof.height + 5.2;
  const dF = full ? -2.5 : top.d0 + (prof.depth - top.d0) * 0.45;
  const zF = zB + (dB - dF) * 0.06;
  const slab: P[] = [[dF, zF], [dB, zB], [dB, zB + 0.45], [dF, zF + 0.3]];
  acc.sweep(slab.map((p, i) => ({ a: p, b: slab[(i + 1) % 4], m: 'roof' as Mat })), framesOf(dim, b.id), { poly: slab, m: 'roof' });
  // Abstand der Träger nach der Mitte des Dachs, damit sie in den Ecken vorn nicht zusammenlaufen
  const n = Math.max(1, Math.round(lengthOf(dim, b.id, (dF + dB) / 2) / 9));
  // Höhe der Tribüne an der Stelle d (für die vorderen Pfosten)
  const standZ = (d: number) => { let z = 0; for (const t of prof.tiers) if (d >= t.d0) z = t.z0 + Math.min(t.rows, Math.floor((d - t.d0) / TREAD)) * t.rise; return z; };
  for (let k = 0; k <= n; k++) {
    const f = frameOf(dim, b.id, k / n);
    acc.beam('steel', pointAt(f, prof.depth - 0.3, prof.height), pointAt(f, prof.depth - 0.3, zB), 0.5);
    if (full) acc.beam('steel', pointAt(f, dB, zB + 0.45), pointAt(f, dF + 0.6, zF + 0.5), 0.7);
    else acc.beam('steel', pointAt(f, dF + 1, standZ(dF + 1)), pointAt(f, dF + 1, zF), 0.35);
  }
}

function buildGoals(acc: Acc) {
  for (const s of [-1, 1]) {
    const x = (s * PITCH_X) / 2, w = 3.66, h = 2.44;
    acc.beam('goal', [x, -w, 0], [x, -w, h], 0.14);
    acc.beam('goal', [x, w, 0], [x, w, h], 0.14);
    acc.beam('goal', [x, -w, h], [x, w, h], 0.14);
    for (const y of [-w, w]) { acc.beam('goal', [x, y, h], [x + s * 2, y, 0], 0.07); }
    acc.beam('goal', [x + s * 2, -w, 0], [x + s * 2, w, 0], 0.07);
  }
}

export interface StadiumInput { blocks: StadiumBlock[]; track?: boolean; primary?: string }
export interface StadiumModel {
  /** Alles zusammen; Kinder mit `userData.blockId` sind die Blöcke. */
  group: Group;
  dim: Dim;
  /** Größter Abstand vom Mittelpunkt (für die Kamera) und größte Höhe. */
  radius: number; height: number; depth: number;
  triangles: number;
  dispose: () => void;
}

export function materialsOf(pal: Palette): Record<Mat, MeshStandardMaterial> {
  const out = {} as Record<Mat, MeshStandardMaterial>;
  for (const m of Object.keys(pal.color) as Mat[])
    out[m] = new MeshStandardMaterial({ color: pal.color[m], roughness: pal.rough[m] ?? 0.9, metalness: pal.metal[m] ?? 0, flatShading: true, side: DoubleSide });
  return out;
}

export function buildStadium(input: StadiumInput): StadiumModel {
  const dim = dimOf(!!input.track);
  const mats = materialsOf(paletteOf(input.primary));
  const group = new Group();
  let depth = 0, height = 0, triangles = 0;
  const band = new Map<BlockSide, boolean>();
  for (const b of input.blocks) {
    const side = BLOCK_SIDE[b.id];
    // Logenband gilt je Tribüne; Ecken richten sich nach den eigenen Logen
    if (!band.has(side)) band.set(side, side !== 'curve' && loungeBand(input.blocks, side));
    const prof = profileOf(b, side === 'curve' ? b.lounges > 0 || b.vip : band.get(side)!);
    const acc = new Acc();
    buildBlock(acc, dim, b, prof);
    const g = acc.group(mats);
    g.userData.blockId = b.id;
    group.add(g);
    depth = Math.max(depth, prof.depth); height = Math.max(height, prof.height + (b.roof !== 'none' ? 12 : 0));
    triangles += acc.tris;
  }
  const extra = new Acc();
  buildGoals(extra);
  group.add(extra.group(mats));
  triangles += extra.tris;
  return {
    group, dim, height, depth, triangles,
    radius: Math.hypot(dim.fx + depth, dim.fy + depth),
    dispose: () => {
      group.traverse((o) => { if ((o as Mesh).isMesh) (o as Mesh).geometry.dispose(); });
      for (const m of Object.values(mats)) m.dispose();
    },
  };
}
