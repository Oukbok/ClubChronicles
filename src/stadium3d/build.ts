// =============================================================================
// STADION IN 3D – KÖRPER. Baut aus den Blöcken des Spiels (StadiumBlock) die
// Geometrie: Ränge als Stufenkörper entlang der Vorderkante, Sitzreihen als
// Farbbänder zwischen den Treppen, Logenband, Dach auf Stützen oder Kragträgern,
// Tore. Je Block eine Gruppe (`userData.blockId`), je Material ein Netz.
// Kein Zugriff auf DOM oder WebGL – läuft auch im Test unter Node.
// Maße und Querschnitte: layout.ts. Anzeige: viewer.ts.
// =============================================================================
import { DoubleSide, Group, Mesh, MeshStandardMaterial } from 'three';
import { Acc, Edge, P, V } from './acc';
import { VenueInput, buildVenues } from './venues';
import { EquipmentInput, buildEquipment } from './equipment';
import type { BlockId, BlockSide, StadiumBlock } from '../types';
import { BLOCK_SIDE } from '../engine/stadiumBlocks';
import { loungeBand } from '../engine/stadiumRules';
import { Dim, Frame, MAX_DEPTH, PITCH_X, Profile, SLAB, TREAD, TierProfile, dimOf, frameOf, lengthOf, pointAt, profileOf, sectionsOf } from './layout';
import { Mat, Palette, paletteOf } from './palette';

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
  if (!prof.tiers.length) {
    // Kein Rang (offene Ecke, fehlende Tribüne): flacher Bauplatz – so bleibt der Block anklickbar
    const pad: P[] = [[0.6, 0], [0.6, 0.12], [9, 0.12], [9, 0]];
    acc.sweep([{ a: pad[0], b: pad[1], m: 'pad' }, { a: pad[1], b: pad[2], m: 'pad' }, { a: pad[2], b: pad[3], m: 'pad' }], framesOf(dim, b.id, 0.02, 0.98));
    return;
  }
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

export interface StadiumInput { blocks: StadiumBlock[]; track?: boolean; primary?: string; venues?: VenueInput[]; equipment?: EquipmentInput }
export interface StadiumModel {
  /** Alles zusammen; Kinder mit `userData.blockId` sind die Blöcke. */
  group: Group;
  dim: Dim;
  /** Bezugsradius der Kamera (fest je Feldgröße), größte Höhe und größte Tiefe der Tribünen. */
  radius: number; height: number; depth: number;
  /** Abstand des Vorplatzrands von der Vorderkante. */
  plaza: number;
  /** Punkte für Beschriftungen (Spiel-Koordinaten, z oben): Blöcke und Plätze im Umfeld. */
  anchors: Record<string, V>;
  /** Grundmaterialien (für die Hervorhebungen in viewer.ts). */
  mats: Record<Mat, MeshStandardMaterial>;
  triangles: number;
  dispose: () => void;
}

export function materialsOf(pal: Palette): Record<Mat, MeshStandardMaterial> {
  const out = {} as Record<Mat, MeshStandardMaterial>;
  for (const m of Object.keys(pal.color) as Mat[])
    out[m] = new MeshStandardMaterial({ color: pal.color[m], roughness: pal.rough[m] ?? 0.9, metalness: pal.metal[m] ?? 0, flatShading: true, side: DoubleSide,
      emissive: pal.glow[m] ? pal.color[m] : '#000000', emissiveIntensity: pal.glow[m] ?? 0 });
  return out;
}

export function buildStadium(input: StadiumInput): StadiumModel {
  const dim = dimOf(!!input.track);
  const mats = materialsOf(paletteOf(input.primary));
  const group = new Group();
  let depth = 0, height = 0, triangles = 0;
  const band = new Map<BlockSide, boolean>();
  const anchors: Record<string, V> = {};
  const profiles: Record<string, Profile> = {};
  for (const b of input.blocks) {
    const side = BLOCK_SIDE[b.id];
    // Logenband gilt je Tribüne; Ecken richten sich nach den eigenen Logen
    if (!band.has(side)) band.set(side, side !== 'curve' && loungeBand(input.blocks, side));
    const prof = profileOf(b, side === 'curve' ? b.lounges > 0 || b.vip : band.get(side)!);
    profiles[b.id] = prof;
    const acc = new Acc();
    buildBlock(acc, dim, b, prof);
    const g = acc.group(mats);
    g.userData.blockId = b.id;
    group.add(g);
    anchors[b.id] = pointAt(frameOf(dim, b.id, 0.5), Math.max(4, prof.depth * 0.5), prof.height + (b.roof !== 'none' ? 9 : 3));
    depth = Math.max(depth, prof.depth); height = Math.max(height, prof.height + (b.roof !== 'none' ? 12 : 0));
    triangles += acc.tris;
  }
  const extra = new Acc();
  buildGoals(extra);
  group.add(extra.group(mats));
  triangles += extra.tris;
  const eq = buildEquipment(dim, input.blocks, profiles, input.equipment ?? {});
  group.add(eq.group(mats));
  triangles += eq.tris;
  const plaza = MAX_DEPTH + 42;
  const env = buildVenues(dim, MAX_DEPTH, input.venues ?? [], mats);
  for (const g of env.groups) group.add(g);
  Object.assign(anchors, env.anchors);
  triangles += env.triangles;
  return {
    group, dim, height, depth, triangles, plaza, anchors, mats,
    // fester Bezug für die Kamera: Feld plus mittlere Tribünen – unabhängig vom Ausbau
    radius: Math.hypot(dim.fx + 45, dim.fy + 45),
    dispose: () => {
      group.traverse((o) => { if ((o as Mesh).isMesh) (o as Mesh).geometry.dispose(); });
      for (const m of Object.values(mats)) m.dispose();
    },
  };
}
