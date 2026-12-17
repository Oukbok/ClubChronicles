// =============================================================================
// STADION IN 3D – UMGEBUNG (Wunsch Pascal 12/2026: das Stadion steht nicht mehr
// auf einer leeren Wiese). Außerhalb der Grundstücksgrenze und der Lagen für
// zugekaufte Grundstücke (land.ts): eine Ringstraße mit Gehwegen und vier
// Zufahrten zu den Toren, dahinter zwei Reihen Wohnhäuser mit Gärten, Hecken und
// einzelnen Wohnblöcken, in den Ecken und dahinter lockerer Baumbestand.
// Fest je Lage (hash): jedes Öffnen zeigt dieselbe Nachbarschaft. Keine echten Orte.
// =============================================================================
import { Acc, V } from './acc';
import type { Dim, Frame } from './layout';
import type { Mat } from './palette';
import { hash, tree } from './plants';
import { buildTransit, TransitDay } from './transit';
import { ringTraffic } from './traffic';
import { eraOf } from './clubBuildings';
import { ROW_DEPTH } from '../engine/landMap';
import { buildNeighbourhoodSteps, PlotKind, PlotRect, PlotView, quarter } from './neighbourhood';

/** Abstand der Ringstraße von der Grundstücksgrenze (dahinter liegen die Grundstücke bis 42 m). */
export const RING = 50;
/** Ende des Torwegs aus dem Park = Innenkante des Eingangstors (land.ts: Tor bei RING − 4,5, 1,9 m tief); dort beginnt die Zufahrt. */
export const GATE_PATH_END = RING - 6.4;
const ROAD = 8;
const WALLS: Mat[] = ['plaster', 'house', 'brick', 'plaster', 'house'];
const ROOFS: Mat[] = ['tile', 'slate', 'tile'];
const world = (f: Frame, u: number, v: number): [number, number] => [f.x + f.nx * v - f.ny * u, f.y + f.ny * v + f.nx * u];

/** Satteldach, First entlang u. */
function gable(acc: Acc, m: Mat, wall: Mat, f: Frame, u0: number, u1: number, v0: number, v1: number, z: number, h: number) {
  const p = (u: number, v: number, zz: number): V => { const [x, y] = world(f, u, v); return [x, y, zz]; };
  const vm = (v0 + v1) / 2, o = 0.4;
  acc.quad(m, p(u0 - o, v0 - o, z - 0.15), p(u1 + o, v0 - o, z - 0.15), p(u1 + o, vm, z + h), p(u0 - o, vm, z + h));
  acc.quad(m, p(u0 - o, v1 + o, z - 0.15), p(u1 + o, v1 + o, z - 0.15), p(u1 + o, vm, z + h), p(u0 - o, vm, z + h));
  acc.tri(wall, p(u0, v0, z), p(u0, v1, z), p(u0, vm, z + h));
  acc.tri(wall, p(u1, v0, z), p(u1, v1, z), p(u1, vm, z + h));
}
/** Fensterbänder je Geschoss an Vorder- und Rückseite. */
function windows(acc: Acc, f: Frame, u0: number, u1: number, v0: number, v1: number, floors: number) {
  for (let k = 0; k < floors; k++) {
    const z = 1 + k * 2.8;
    acc.box('glass', f, u0 + 0.9, u1 - 0.9, v0 - 0.05, v0, z, z + 1.15);
    acc.box('glass', f, u0 + 0.9, u1 - 0.9, v1, v1 + 0.05, z, z + 1.15);
  }
}

function lot(acc: Acc, f: Frame, u: number, w: number, v: number, depth: number, k: number) {
  // Garten mit Hecke zur Straße
  acc.box('lawn', f, u + 0.5, u + w - 0.5, v, v + depth, 0, 0.05);
  acc.box('hedge', f, u + 0.5, u + w - 3, v, v + 0.7, 0, 1.1 + hash(k + 1) * 0.5);
  const big = hash(k + 2) < 0.14;
  if (big) {
    // Wohnblock: drei bis vier Geschosse, Flachdach
    const fl = 3 + Math.floor(hash(k + 3) * 2), h = fl * 2.8 + 0.6, v0 = v + 5, v1 = v0 + 11;
    acc.box(WALLS[Math.floor(hash(k + 4) * 3)], f, u + 1.5, u + w - 1.5, v0, v1, 0, h);
    acc.box('roofDark', f, u + 1.2, u + w - 1.2, v0 - 0.3, v1 + 0.3, h, h + 0.25);
    windows(acc, f, u + 1.5, u + w - 1.5, v0, v1, fl);
    return;
  }
  const hw = 4.2 + hash(k + 5) * 1.6, c = u + w / 2 + (hash(k + 6) - 0.5) * 2, fl = hash(k + 7) < 0.55 ? 2 : 1, h = fl * 2.8 + 0.3;
  const v0 = v + 4 + hash(k + 8) * 3, v1 = v0 + 7.5 + hash(k + 9) * 2;
  const wall = WALLS[Math.floor(hash(k + 10) * WALLS.length)];
  acc.box(wall, f, c - hw, c + hw, v0, v1, 0, h);
  gable(acc, ROOFS[Math.floor(hash(k + 11) * ROOFS.length)], wall, f, c - hw, c + hw, v0, v1, h, 2.4 + hash(k + 12) * 1.2);
  windows(acc, f, c - hw, c + hw, v0, v1, fl);
  acc.box('dark', f, c - 0.5, c + 0.5, v0 - 0.06, v0, 0, 2.1);
  // Weg zur Haustür, Garage oder Baum
  acc.box('curb', f, c - 0.6, c + 0.6, v, v0, 0.05, 0.08);
  if (hash(k + 13) < 0.45) { const [x, y] = world(f, u + 2.5 + hash(k + 14) * 2, v + depth - 4 - hash(k + 15) * 5); tree(acc, x, y, 0.55 + hash(k + 16) * 0.35); }
  if (hash(k + 17) < 0.3) { acc.box('plaster', f, c + hw + 0.4, c + hw + 3.6, v0 + 1, v0 + 6.5, 0, 2.4); acc.box('roofDark', f, c + hw + 0.2, c + hw + 3.8, v0 + 0.8, v0 + 6.7, 2.4, 2.55); }
}

/** Straßen, Häuser und Bäume rund um das Grundstück. `o` = Abstand der Grundstücksgrenze vom Spielfeldrand. */
export function buildSurroundings(acc: Acc, dim: Dim, o: number, plots?: PlotView[], transit = 0, day: TransitDay = {}, year?: number): PlotRect[] {
  const it = buildSurroundingsSteps(acc, dim, o, plots, transit, day, year);
  let r = it.next();
  while (!r.done) r = it.next();
  return r.value;
}

/** Wie `buildSurroundings`, hält nach jeder Seite an (`yield`, Aufbau in Etappen, build.ts). */
export function* buildSurroundingsSteps(acc: Acc, dim: Dim, o: number, plots?: PlotView[], transit = 0, day: TransitDay = {}, year?: number): Generator<void, PlotRect[], void> {
  const hx = dim.fx + o, hy = dim.fy + o;
  const sides: [Frame, number][] = [
    [{ x: 0, y: hy, nx: 0, ny: 1 }, hx], [{ x: 0, y: -hy, nx: 0, ny: -1 }, hx],
    [{ x: -hx, y: 0, nx: -1, ny: 0 }, hy], [{ x: hx, y: 0, nx: 1, ny: 0 }, hy],
  ];
  // Art der Lage aus der Karte: viele Blöcke und Gewerbe = Stadt, viel Wald und Brache = Rand
  const share = (kinds: PlotKind[]) => (plots?.length ? plots.filter((p) => kinds.includes(p.kind)).length / plots.length : 0);
  const urban = share(['wohnblock', 'gewerbe']), green = share(['wald', 'brache', 'garten']);
  for (let s = 0; s < sides.length; s++) {
    if (s) yield;
    const [f, half] = sides[s];
    const ext = half + RING + ROAD;
    // Zufahrt nur vom Tor zur Ringstraße; innen beginnt am Tor der Parkweg (park.ts outerPark, Wunsch Pascal 17.12.2026:
    // Straße endet sauber, wo der Weg beginnt)
    acc.box('road', f, -3.5, 3.5, GATE_PATH_END, RING, 0.02, 0.07);
    // Ringstraße mit Gehwegen und Mittelstrichen
    acc.box('road', f, -ext, ext, RING, RING + ROAD, 0.02, 0.07);
    acc.box('curb', f, -ext - 1.8, ext + 1.8, RING + ROAD, RING + ROAD + 1.8, 0.02, 0.16);
    acc.box('curb', f, -half - RING + 1.8, -3.5, RING - 1.8, RING, 0.02, 0.16);
    acc.box('curb', f, 3.5, half + RING - 1.8, RING - 1.8, RING, 0.02, 0.16);
    for (let u = -ext + 4; u < ext - 4; u += 8) acc.box('mark', f, u, u + 3.2, RING + ROAD / 2 - 0.08, RING + ROAD / 2 + 0.08, 0.07, 0.09);
    // Straßenlaternen
    for (let u = -half - RING + 10; u < half + RING; u += 34) {
      acc.box('steel', f, u - 0.08, u + 0.08, RING + ROAD + 0.6, RING + ROAD + 0.76, 0, 7);
      acc.box('steel', f, u - 0.08, u + 0.08, RING + ROAD - 1.4, RING + ROAD + 0.76, 6.9, 7);
      acc.box('lamp', f, u - 0.25, u + 0.25, RING + ROAD - 1.7, RING + ROAD - 1.0, 6.78, 6.9);
    }
    if (plots) {
      // Gelände-Karte: Wohnstraße zwischen erster und zweiter Reihe, Bäume dahinter und in den Ecken
      const b = RING + ROAD + 1.8, R = ROW_DEPTH;
      acc.box('road', f, -ext - 260, ext + 260, b + R + 5, b + R + 11, 0.02, 0.07);
      for (let u = -ext - 256; u < ext + 256; u += 8) acc.box('mark', f, u, u + 3.2, b + R + 7.92, b + R + 8.08, 0.07, 0.09);
      // Südseite: Hauptstraße und Bahndamm hinter der zweiten Reihe (transit.ts)
      if (s === 0) buildTransit(acc, f, ext, b + 2 * R + 20, transit, R + 9, day, RING, ROAD);
      // Außen herum Stadt und Landschaft, die nicht zu kaufen sind (Wunsch Pascal 14.12.2026): hinter einer
      // Außenstraße (im Süden hinter dem Bahndamm) ein Streifen aus Vierteln nach Art der Lage
      const q0 = b + 2 * R + (s === 0 ? 84 : 24), qd = 104;
      if (s !== 0) { acc.box('road', f, -ext - 260, ext + 260, q0 - 8, q0 - 2, 0.02, 0.07); for (let u = -ext - 256; u < ext + 256; u += 8) acc.box('mark', f, u, u + 3.2, q0 - 5.08, q0 - 4.92, 0.07, 0.09); }
      for (let u = -ext - 1, i = 0; u < ext - 30; i++) {
        const k = 9000 + s * 500 + i * 37.3, w = Math.min(70 + Math.floor(hash(k) * 3) * 15, ext - u), r = hash(k + 1);
        const kind: PlotKind = r < urban * 1.3 ? (hash(k + 2) < 0.3 ? 'gewerbe' : 'wohnblock') : r > 1 - green * 0.9 ? (hash(k + 3) < 0.6 ? 'wald' : 'garten') : 'haeuser';
        const [ox, oy] = world(f, u + w / 2, q0);
        quarter(acc, { x: ox, y: oy, nx: f.nx, ny: f.ny }, w / 2 - 1.5, qd, k, kind, year);
        u += w;
      }
      for (let i = 0; i < 120; i++) {
        const k = s * 77 + i * 3.1, corner = i % 2 === 0;
        const u = corner ? (hash(k) < 0.5 ? -1 : 1) * (ext + 6 + hash(k + 4) * (2 * R + 6)) : (hash(k) * 2 - 1) * (ext + 2 * R);
        const v = corner ? b + 2 + hash(k + 1) * (R - 4) + (hash(k + 5) < 0.5 ? R + 12 : 0) : q0 + qd + 8 + hash(k + 1) * 110;
        const [x, y] = world(f, u, v);
        // nicht auf die Zubringer der Linie (transit.ts) an den Ecken der Südseite
        const u0 = -x, v0 = y - hy, e0 = hx + RING + ROAD;
        if (Math.abs(u0) > e0 - 2 && Math.abs(u0) < e0 + 9 && v0 > RING - 2 && v0 < b + 2 * R + 22) continue;
        tree(acc, x, y, 0.8 + hash(k + 2) * 0.8);
      }
      continue;
    }
    // Zwei Häuserreihen mit einer Wohnstraße dazwischen
    const v1 = RING + ROAD + 2.4, depth = 24, v2 = v1 + depth + 7.6;
    acc.box('road', f, -ext - depth, ext + depth, v1 + depth + 0.8, v1 + depth + 6.8, 0.02, 0.07);
    for (let row = 0; row < 2; row++) {
      let u = -ext - (row ? depth : 0) + 2, k = s * 1000 + row * 400;
      const end = ext + (row ? depth : 0) - 2;
      while (u < end - 14) {
        const w = 15 + Math.floor(hash(k) * 3) * 3;
        // Lücke für die Zufahrt bleibt frei (dort trifft die Straße auf die Ringstraße)
        if (!(row === 0 && u < 9 && u + w > -9)) lot(acc, f, u, Math.min(w, end - u), row ? v2 : v1, depth - 2, k);
        u += w; k += 23;
      }
    }
    // Baumbestand hinter den Häusern und in den Ecken
    for (let i = 0; i < 46; i++) {
      const k = s * 77 + i * 3.1, u = (hash(k) * 2 - 1) * (ext + 120), v = v2 + depth + 6 + hash(k + 1) * 150;
      const [x, y] = world(f, u, v);
      tree(acc, x, y, 0.8 + hash(k + 2) * 0.8);
    }
  }
  // Autos auf der Ringstraße, im Takt um Bahn, Bus und Fußgänger herum (traffic.ts)
  ringTraffic(acc, { hx, hy, ring: RING, road: ROAD }, eraOf(year), day.busy);
  yield;
  return plots ? yield* buildNeighbourhoodSteps(acc, sides, RING + ROAD + 1.8, (half) => half + RING + ROAD, plots, year) : [];
}
