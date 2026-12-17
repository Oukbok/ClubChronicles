// =============================================================================
// STADION IN 3D – UMFELD. Die Plätze rund ums Stadion (Kassen, Würstchenbuden,
// Fanshop, Megastore, Parkplätze, Haltestelle, Hospitality, Vereinsheim,
// Fan-Zone, Museum) als kleine Modellbauten auf dem Vorplatz, dazu Bäume am
// Rand. Jeder Platz ist eine Gruppe (`userData.venueKey`) und wächst mit der
// Ausbaustufe; Stufe 0 ist ein leerer Bauplatz. Welche Plätze es gibt und was
// sie können: views/club/stadium/venues.ts, engine/grounds.ts.
// =============================================================================
import type { Group, MeshStandardMaterial } from 'three';
import { plantGrounds, plazaBed } from './flora/grounds';
import { PROMENADE, buildPark, type ApronOffsets } from './park';
import { available } from './props';
import { Acc, V } from './acc';
import type { Dim, Frame } from './layout';
import type { Mat } from './palette';
import type { Prop } from './acc';
import { clubBuilding, footprint } from './clubBuildings';
import { RING } from './surroundings';
import { STOP_SIGN_U } from './transit';

export interface VenueInput { key: string; level: number; max: number }

/**
 * Lage: Seite (oder Ecke), Stelle entlang der Seite, Abstand hinter der größtmöglichen Tribüne. `t` = Anteil der geraden
 * Tribünenseite (nah am Stadion); `at` = Anteil der halben Grundstücksseite (Wunsch Pascal 17.12.2026: Gebäude über den
 * ganzen Raum bis zur Straße verteilt, zwischen Parkweg und Ringstraße).
 */
type Spot = { side: 'main' | 'opposite' | 'north' | 'south' | 'nw' | 'ne' | 'sw' | 'se'; t?: number; at?: number; out: number };
/** Abstand der weit verteilten Gebäude hinter `MAX_DEPTH` (hinter dem Parkweg, 10 m vor der alten Grenze). */
export const FAR_OUT = 64;
const SPOTS: Record<string, Spot> = {
  tickets: { side: 'main', t: 0.05, out: 7 }, transit: { side: 'south', t: 0.1, out: 20 },
  merchandising: { side: 'main', at: 0.55, out: FAR_OUT }, megastore: { side: 'main', at: -0.55, out: FAR_OUT },
  fanZone: { side: 'opposite', at: 0.55, out: FAR_OUT }, museum: { side: 'opposite', at: -0.55, out: FAR_OUT },
  parking: { side: 'north', at: 0.6, out: FAR_OUT }, hospitality: { side: 'north', at: -0.6, out: FAR_OUT },
  vereinsheim: { side: 'south', at: 0.6, out: FAR_OUT }, catering: { side: 'south', at: -0.6, out: FAR_OUT },
};

/** Rahmen eines Platzes: Ursprung auf dem Vorplatz, v zeigt vom Stadion weg. */
function spotFrame(dim: Dim, depth: number, s: Spot): Frame {
  const o = depth + s.out, sx = dim.fx - dim.r, sy = dim.fy - dim.r;
  // Stelle entlang der Seite: nah am Stadion über die Gerade, weit draußen über die halbe Grundstücksseite (Grenze bei depth + 64)
  const ux = s.at != null ? s.at * (dim.fx + depth + 64) : (s.t ?? 0) * sx, uy = s.at != null ? s.at * (dim.fy + depth + 64) : (s.t ?? 0) * sy;
  switch (s.side) {
    case 'main': return { x: ux, y: dim.fy + o, nx: 0, ny: 1 };
    case 'opposite': return { x: ux, y: -dim.fy - o, nx: 0, ny: -1 };
    case 'north': return { x: -dim.fx - o, y: uy, nx: -1, ny: 0 };
    case 'south': return { x: dim.fx + o, y: uy, nx: 1, ny: 0 };
    default: {
      const ex = s.side === 'nw' || s.side === 'ne' ? -1 : 1, ey = s.side === 'nw' || s.side === 'sw' ? 1 : -1, q = Math.SQRT1_2;
      return { x: ex * sx + (dim.r + o) * q * ex, y: ey * sy + (dim.r + o) * q * ey, nx: q * ex, ny: q * ey };
    }
  }
}
const hash = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

/** Drehung des Kiosk-Modells, damit die Theke zum Vorplatz zeigt. */
const KIOSK_TURN = Math.PI / 2;
/** Satteldach über einem Rechteck (First entlang u). */
function gable(acc: Acc, m: Mat, f: Frame, u0: number, u1: number, v0: number, v1: number, z: number, h: number) {
  const p = (u: number, v: number, zz: number): V => [f.x + f.nx * v - f.ny * u, f.y + f.ny * v + f.nx * u, zz];
  const vm = (v0 + v1) / 2;
  acc.quad(m, p(u0, v0, z), p(u1, v0, z), p(u1, vm, z + h), p(u0, vm, z + h));
  acc.quad(m, p(u0, v1, z), p(u1, v1, z), p(u1, vm, z + h), p(u0, vm, z + h));
  acc.tri('plaster', p(u0, v0, z), p(u0, v1, z), p(u0, vm, z + h));
  acc.tri('plaster', p(u1, v0, z), p(u1, v1, z), p(u1, vm, z + h));
}
/** Ein Platz des Umfelds in seinem Rahmen (auch für Anlagen, die auf einem Grundstück stehen: campus.ts). Gibt die Höhe zurück. */
export function venue(acc: Acc, key: string, lv: number, f: Frame, year?: number): number {
  // Leerer Bauplatz
  // Leerer Bauplatz: Schotterfläche mit weißem Rand und Absteckpfählen in Vereinsfarbe – man sieht, wo gebaut werden kann (17.12.2026)
  if (lv <= 0) {
    acc.box('pad', f, -7, 7, 0, 10, 0, 0.12);
    for (const [u0, u1, v0, v1] of [[-7, 7, 0, 0.3], [-7, 7, 9.7, 10], [-7, -6.7, 0, 10], [6.7, 7, 0, 10]]) acc.box('mark', f, u0, u1, v0, v1, 0.12, 0.15);
    for (const [u, v] of [[-7, 0], [7, 0], [-7, 10], [7, 10]]) { acc.box('trunk', f, u - 0.08, u + 0.08, v - 0.08, v + 0.08, 0, 1.1); acc.box('awning', f, u - 0.11, u + 0.11, v - 0.11, v + 0.11, 0.85, 1.1); }
    return 3;
  }
  const n = Math.max(1, lv);
  // Vereinsbauten mit Fenstern, Türen, Schildern je Epoche (clubBuildings.ts); Buden und Haltestelle bleiben hier
  const built = clubBuilding(acc, key, n, f, year);
  if (built != null) return built;
  switch (key) {
    case 'tickets': // Kassenhäuschen in einer Reihe
      for (let i = -1; i <= 1; i++) { acc.box('plaster', f, i * 4.5 - 1.4, i * 4.5 + 1.4, 0, 2.6, 0, 2.6); acc.box('awning', f, i * 4.5 - 1.7, i * 4.5 + 1.7, -0.8, 2.9, 2.6, 2.9); }
      return 5;
    case 'catering': { // Buden mit Markise, je Stufe eine mehr
      const k = n + 1;
      for (let i = 0; i < k; i++) { const u = (i - (k - 1) / 2) * 5;
        if (available.has('kiosk')) { acc.props.push({ model: 'kiosk', x: f.x + f.nx * 1.5 - f.ny * u, y: f.y + f.ny * 1.5 + f.nx * u, rot: Math.atan2(f.nx, f.ny) + KIOSK_TURN, scale: 1.05 }); continue; }
        acc.box('plaster', f, u - 1.8, u + 1.8, 0, 3, 0, 2.5); acc.box('awning', f, u - 2.1, u + 2.1, -1.2, 3.2, 2.5, 2.8); }
      return 5;
    }
    case 'merchandising': { // Fanshop: flacher Laden mit Schaufenster
      const w = 5 + n * 1.6;
      acc.box('plaster', f, -w, w, 0, 7, 0, 3.6); acc.box('glass', f, -w + 0.8, w - 0.8, -0.05, 0, 0.5, 2.8); acc.box('awning', f, -w, w, -0.4, 7, 3.6, 4.3);
      return 7;
    }
    case 'megastore': { // zweigeschossig, Glasfront
      const w = 8 + n * 2, h = 6 + n * 1.5;
      acc.box('wall', f, -w, w, 0, 12, 0, h); acc.box('glass', f, -w + 1, w - 1, -0.05, 0, 0.6, h - 1.2); acc.box('awning', f, -w, w, -0.3, 12, h, h + 0.9);
      return h + 3;
    }
    case 'parking': { // Stellflächen mit Autos, je Stufe eine Reihe
      const w = 16 + n * 4, d = 8 + n * 5;
      acc.box('asphalt', f, -w, w, 0, d, 0, 0.1);
      for (let r = 0; r < n; r++) for (let i = 0; i < Math.floor(w / 1.6); i++) {
        const u = -w + 1.6 + i * 3.2, v = 2 + r * 5;
        acc.box('mark', f, u - 1.55, u - 1.45, v - 0.4, v + 4, 0.1, 0.13);
        if (hash(i * 7.3 + r * 13.1 + lv) > 0.4) acc.box('car', f, u - 0.9, u + 0.9, v, v + 3.8, 0.12, 1.4);
      }
      return 4;
    }
    case 'transit': { // Haltestelle: Bahnsteig mit Wartehalle, ab Stufe 3 ein Bahnhofsgebäude
      const w = 10 + n * 5;
      acc.box('pad', f, -w, w, 0, 4, 0, 0.5); acc.box('asphalt', f, -w - 4, w + 4, 4.5, 8, 0, 0.08);
      for (let i = -1; i <= 1; i++) { acc.box('steel', f, i * w * 0.6 - 0.15, i * w * 0.6 + 0.15, 0.6, 0.9, 0.5, 3.4); }
      acc.box('roof', f, -w * 0.75, w * 0.75, -0.2, 2.6, 3.4, 3.7);
      if (n >= 3) acc.box('plaster', f, -6, 6, -7, -1, 0, 5);
      return n >= 3 ? 7 : 5;
    }
    case 'hospitality': { // Glaspavillon
      const w = 6 + n * 2, h = 4 + n;
      acc.box('glass', f, -w, w, 0, 9, 0, h); acc.box('roof', f, -w - 0.8, w + 0.8, -0.8, 9.8, h, h + 0.5);
      for (const u of [-w, w]) acc.box('steel', f, u - 0.2, u + 0.2, -0.2, 0.2, 0, h);
      return h + 3;
    }
    case 'vereinsheim': { // Haus mit Satteldach, wächst mit der Stufe
      const w = 6 + n * 1.5;
      acc.box('plaster', f, -w, w, 0, 8, 0, 3.4 + n * 0.4); gable(acc, 'tile', f, -w - 0.4, w + 0.4, -0.4, 8.4, 3.4 + n * 0.4, 3);
      return 8;
    }
    case 'fanZone': { // Bühne und Stände auf einem eigenen Platz
      const w = 10 + n * 4;
      acc.box('pad', f, -w, w, 0, 14, 0, 0.1);
      acc.box('steel', f, -4, 4, 9, 13, 0.1, 1.2); acc.box('roof', f, -4.5, 4.5, 9, 13.5, 4.6, 5); for (const u of [-4.3, 4.3]) acc.box('steel', f, u - 0.15, u + 0.15, 12.7, 13, 1.2, 4.6);
      for (let i = 0; i < n * 2; i++) { const u = -w + 2.5 + i * ((2 * w - 5) / Math.max(1, n * 2 - 1)); acc.box('awning', f, u - 1.4, u + 1.4, 1, 3.6, 2.2, 2.5); acc.box('plaster', f, u - 1.1, u + 1.1, 1.3, 3.3, 0.1, 2.2); }
      return 7;
    }
    case 'museum': { // Kubus mit Säulenhalle
      const w = 7 + n * 2, h = 6 + n;
      acc.box('wall', f, -w, w, 2, 12, 0, h); acc.box('roof', f, -w - 0.6, w + 0.6, -0.6, 12.6, h, h + 0.7);
      for (let i = 0; i <= 5; i++) { const u = -w + 0.5 + i * ((2 * w - 1) / 5); acc.box('plaster', f, u - 0.35, u + 0.35, -0.2, 0.5, 0, h); }
      return h + 3;
    }
    default: acc.box('plaster', f, -5, 5, 0, 7, 0, 4); return 6;
  }
}

/** Baut die Plätze und die Bäume. `depth` = Tiefe der größtmöglichen Tribüne (dahinter beginnt das Umfeld). */
export function buildVenues(dim: Dim, depth: number, venues: VenueInput[], mats: Record<Mat, MeshStandardMaterial>, year?: number, fence: number | null = null, apron: ApronOffsets = { side: [depth, depth, depth, depth], corner: [depth, depth, depth, depth] }): { groups: Group[]; anchors: Record<string, V>; triangles: number; props: Prop[]; blocks: { x: number; y: number; ax: number; ay: number }[] } {
  const groups: Group[] = [], anchors: Record<string, V> = {};
  let triangles = 0;
  // belegte Rechtecke der Plätze (Frame, halbe Breite, Tiefe): Beete und Bäume halten Abstand zur ganzen Grundfläche
  const taken: [Frame, number, number][] = [];
  const placed: [Frame, number, number, number, string][] = [];
  const props: Prop[] = [];
  for (const v of venues) {
    const spot = SPOTS[v.key];
    if (!spot) continue;
    if (v.key === 'transit' && fence != null) {
      // Mit Gelände hält die Linie an der Ringstraße vor dem Haupttor (transit.ts): dort steht die Haltestellen-Stele als Klickziel
      const f: Frame = { x: -STOP_SIGN_U, y: dim.fy + fence + RING - 1.4, nx: 0, ny: 1 }, acc = new Acc();
      acc.box('steel', f, -0.07, 0.07, -0.07, 0.07, 0, 3.4);
      acc.box('adYellow', f, -0.42, 0.42, -0.06, 0.06, 2.5, 3.4); acc.box('adWhite', f, -0.3, 0.3, -0.08, 0.08, 2.62, 3.28);
      acc.box('dark', f, -0.28, 0.28, -0.1, 0.1, 0.6, 1.8); // Fahrplanvitrine
      const g = acc.group(mats); g.userData.venueKey = v.key; groups.push(g);
      anchors['venue:transit'] = [f.x, f.y, 5.4]; anchors['front:transit'] = [f.x, f.y - 2, 0];
      triangles += acc.tris;
      continue;
    }
    const f = spotFrame(dim, depth, spot);
    const acc = new Acc();
    const top = venue(acc, v.key, v.level, f, year);
    const g = acc.group(mats);
    g.userData.venueKey = v.key;
    groups.push(g);
    anchors[`venue:${v.key}`] = [f.x + f.nx * 4, f.y + f.ny * 4, top + 2];
    // Eingang vor dem Gebäude (Ziel der Besucher, build.ts)
    anchors[`front:${v.key}`] = [f.x - f.nx * 5, f.y - f.ny * 5, 0];
    const [hw, fd] = footprint(v.key, v.level);
    taken.push([f, hw, fd]);
    placed.push([f, hw, fd, spot.out, v.key]);
    triangles += acc.tris;
    props.push(...acc.props);
  }
  // Punkt (x, y) mit Abstand m frei? Nicht auf einem Platz und nicht auf der Zufahrt von den vier Toren (Mitte jeder Seite) zum Vorplatz
  const gx = dim.fx + depth + 20, gy = dim.fy + depth + 20;
  const free = (x: number, y: number, m: number) => {
    if ((Math.abs(x) < 7 + m && Math.abs(y) > gy) || (Math.abs(y) < 7 + m && Math.abs(x) > gx)) return false;
    return !placed.some(([f, hw, fd, out]) => {
      const dx = x - f.x, dy = y - f.y, v = dx * f.nx + dy * f.ny, u = -dx * f.ny + dy * f.nx;
      // Gebäude mit Vorplatz, dazu der Weg vom Eingang zur Promenade
      return (Math.abs(u) < hw + 3 + m && v > -6 - m && v < fd + 3 + m) || (Math.abs(u) < 3 + m && v < 0 && v > PROMENADE[1] - out - m);
    });
  };
  // Gebäude als achsparallele Rechtecke (für Grundstücke und den äußeren Weg, land.ts)
  const blocks = placed.map(([f, hw, fd]) => {
    const pts = [[-hw - 3, -6], [hw + 3, -6], [hw + 3, fd + 3], [-hw - 3, fd + 3]].map(([u, v]) => [f.x + f.nx * v - f.ny * u, f.y + f.ny * v + f.nx * u]);
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
    return { x: (Math.min(...xs) + Math.max(...xs)) / 2, y: (Math.min(...ys) + Math.max(...ys)) / 2, ax: (Math.max(...xs) - Math.min(...xs)) / 2, ay: (Math.max(...ys) - Math.min(...ys)) / 2 };
  });
  // Park ums Stadion (park.ts): Rasen, Wege, Vorplätze, Teich, Rondell, Baumgürtel; dann das Grün aus flora/grounds.ts:
  // Allee außen an der Promenade, Baumgruppen und Haine bis zur Grenze, Hecke am Zaun, Beete am Rand der Promenade je Epoche
  const trees = new Acc();
  const parkFree = buildPark(trees, { dim, apron, base: depth, fence, year: year ?? 2000, venues: placed, free });
  plantGrounds(trees, dim, depth + PROMENADE[1], fence, parkFree, year);
  const bo = depth + PROMENADE[1] - 3, bx = dim.fx + bo, by = dim.fy + bo;
  let k = 0;
  const bed = (f: Frame, u: number) => { k++; plazaBed(trees, f, u, 6 + hash(k * 2.3) * 4, k, parkFree, year); };
  for (let u = -bx + 22; u <= bx - 22; u += 27) { bed({ x: 0, y: by, nx: 0, ny: 1 }, u); bed({ x: 0, y: -by, nx: 0, ny: -1 }, u); }
  for (let u = -by + 22; u <= by - 22; u += 27) { bed({ x: -bx, y: 0, nx: -1, ny: 0 }, u); bed({ x: bx, y: 0, nx: 1, ny: 0 }, u); }
  groups.push(trees.group(mats));
  triangles += trees.tris;
  return { groups, anchors, triangles, props, blocks };
}
