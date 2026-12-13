// =============================================================================
// STADION IN 3D – BAUSTELLEN. Gerüst hinter und über einem Block, Bauzaun zum
// Feld, Turmdrehkran, abgeräumter Baugrund mit Stützen des nächsten Rangs.
// Welche Blöcke Baustelle sind und wie weit: engine/stadiumSites.ts.
// =============================================================================
import type { BlockId } from '../types';
import { Acc, Edge, P } from './acc';
import { Dim, frameOf, lengthOf, pointAt } from './layout';
import type { Mat } from './palette';
import { framesOf } from './styleParts';

const rect = (d0: number, z0: number, d1: number, z1: number): P[] => [[d0, z0], [d1, z0], [d1, z1], [d0, z1]];
const loop = (p: P[], m: Mat): Edge[] => p.map((a, i) => ({ a, b: p[(i + 1) % p.length], m }));

/** Abgeräumter Baugrund über die Tiefe des künftigen Blocks. */
export function buildGround(acc: Acc, dim: Dim, id: BlockId, depth: number) {
  acc.sweep(loop(rect(0.6, 0, Math.max(9, depth), 0.14), 'earth'), framesOf(dim, id, 0.01, 0.99));
}

/** Stützen für den nächsten Rang: Raster hinter dem schon Gebauten bis zur künftigen Tiefe. */
export function buildColumns(acc: Acc, dim: Dim, id: BlockId, d0: number, d1: number, height: number) {
  if (d1 - d0 < 2 || height < 2) return;
  const n = Math.max(1, Math.round(lengthOf(dim, id, (d0 + d1) / 2) / 8));
  for (let k = 0; k <= n; k++) {
    const f = frameOf(dim, id, k / n);
    for (let d = d0 + 1.5; d < d1; d += 6) acc.beam('concrete', pointAt(f, d, 0), pointAt(f, d, height * (0.45 + 0.55 * ((d - d0) / (d1 - d0)))), 0.6);
  }
}

/** Gerüst an der Rückseite (Ständer und Lagen), Bauzaun zum Feld. */
export function buildScaffold(acc: Acc, dim: Dim, id: BlockId, depth: number, height: number) {
  const all = framesOf(dim, id), h = Math.max(4, height + 2);
  const d0 = Math.max(9, depth) + 1.0, d1 = d0 + 1.2;
  const n = Math.max(1, Math.round(lengthOf(dim, id, d0) / 2.6));
  for (let k = 0; k <= n; k++) {
    const f = frameOf(dim, id, k / n);
    for (const d of [d0, d1]) acc.beam('scaffold', pointAt(f, d, 0), pointAt(f, d, h), 0.09);
  }
  for (let z = 2; z <= h; z += 2) {
    acc.sweep(loop(rect(d0 - 0.05, z, d1 + 0.05, z + 0.07), 'scaffold'), all);
    acc.sweep([{ a: [d1, z + 0.07], b: [d1, z + 1.05], m: 'siteNet' }], all);
  }
  // Bauzaun zum Feld: Felder mit Pfosten
  acc.sweep(loop(rect(-0.75, 0, -0.65, 1.9), 'siteFence'), framesOf(dim, id, 0.02, 0.98));
}

/** Turmdrehkran hinter dem Block: Turm, Ausleger zum Feld, Gegenausleger mit Gewicht, Seil mit Last. */
export function buildCrane(acc: Acc, dim: Dim, id: BlockId, depth: number, height: number, turn: number) {
  const d = Math.max(9, depth) + 7, H = Math.max(30, height + 16);
  const f = frameOf(dim, id, 0.5);
  const base = pointAt(f, d, 0), top = pointAt(f, d, H);
  for (const [du, dv] of [[-0.8, -0.8], [0.8, -0.8], [0.8, 0.8], [-0.8, 0.8]]) acc.beam('crane', [base[0] + du, base[1] + dv, 0], [top[0] + du, top[1] + dv, H], 0.22);
  for (let z = 3; z < H; z += 3) acc.beam('crane', [base[0] - 0.8, base[1] - 0.8, z], [base[0] + 0.8, base[1] + 0.8, z + 3 > H ? H : z + 3], 0.12);
  acc.box('concrete', { ...f, x: base[0], y: base[1] }, -2.2, 2.2, -2.2, 2.2, 0, 0.7);
  // Ausleger: Richtung zum Feld, um `turn` verdreht
  const a = Math.atan2(-f.ny, -f.nx) + turn, ux = Math.cos(a), uy = Math.sin(a);
  const jib = 34, back = 10;
  const tip: [number, number, number] = [top[0] + ux * jib, top[1] + uy * jib, H + 0.6], tail: [number, number, number] = [top[0] - ux * back, top[1] - uy * back, H + 0.6];
  acc.beam('crane', tail, tip, 0.7);
  acc.beam('crane', [top[0], top[1], H], [top[0], top[1], H + 6], 0.6);
  acc.beam('crane', [top[0], top[1], H + 6], [top[0] + ux * jib * 0.7, top[1] + uy * jib * 0.7, H + 1], 0.12);
  acc.beam('crane', [top[0], top[1], H + 6], tail, 0.12);
  acc.beam('concrete', [tail[0], tail[1], H - 2], [tail[0] + ux * 2.4, tail[1] + uy * 2.4, H - 2], 1.8);
  acc.beam('boardCase', [top[0] + ux * 1.4, top[1] + uy * 1.4, H - 2.4], [top[0] + ux * 1.4, top[1] + uy * 1.4, H - 0.2], 1.6);
  const hx = top[0] + ux * jib * 0.55, hy = top[1] + uy * jib * 0.55, hz = Math.max(4, height * 0.6);
  acc.beam('steel', [hx, hy, H + 0.2], [hx, hy, hz + 1.2], 0.06);
  acc.beam('concrete', [hx - 1.6, hy, hz], [hx + 1.6, hy, hz], 0.9);
}
