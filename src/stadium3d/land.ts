// =============================================================================
// STADION IN 3D – GRUNDSTÜCK. Die Grundstücksgrenze ist ein Zaun am Rand des
// Vorplatzes. Jedes zugekaufte Nachbargrundstück (Verein › Stadion & Gelände,
// engine/groundsPlots.ts) liegt als eingezäunte, befestigte Fläche außerhalb
// der Baumreihe – zwölf feste Lagen rund um das Stadion, in fester Reihenfolge.
// =============================================================================
import { Acc } from './acc';
import { available } from './props';
import type { Dim, Frame } from './layout';
import { entryGate } from './entryGate';
import { outerPark } from './park';
import { RING } from './surroundings';
import { STOP_PLAZA } from './transit';

/** Höchstzahl gezeigter Grundstücke (so viele Lagen gibt es). */
export const LAND_SLOTS = 12;
/** Lage je Grundstück: Seite (0 Süd, 1 Nord, 2 West, 3 Ost) und Platz entlang der Seite (−1 … 1). */
const SLOTS: [number, number][] = [[0, -0.33], [0, 0.33], [1, -0.33], [1, 0.33], [2, -0.4], [3, 0.4], [0, -1], [1, 1], [0, 1], [1, -1], [2, 0.4], [3, -0.4]];

function fence(acc: Acc, f: Frame, u0: number, u1: number, v: number, h = 1.6) {
  acc.box('siteFence', f, u0, u1, v - 0.04, v + 0.04, h - 0.12, h);
  acc.box('siteFence', f, u0, u1, v - 0.04, v + 0.04, 0.5, 0.6);
  for (let u = u0; u <= u1 + 0.01; u += Math.max(3, (u1 - u0) / Math.max(1, Math.round((u1 - u0) / 3)))) acc.box('steel', f, u - 0.06, u + 0.06, v - 0.06, v + 0.06, 0, h + 0.1);
}

/** Eingangstore an der Grundstücksgrenze und die zugekauften Grundstücke. `o` = Abstand der Grenze vom Spielfeldrand. */
/** Belegte Fläche in Weltkoordinaten (Mitte, halbe Ausdehnung in x und y): Gebäude des Umfelds (venues.ts). */
export interface Block { x: number; y: number; ax: number; ay: number }
/** Abstand des Zauns und der Tore von der Grundstücksgrenze: direkt vor dem Gehweg der Ringstraße (Wunsch Pascal 17.12.2026). */
export const FENCE_OUT = RING - 3;

export function buildLand(acc: Acc, dim: Dim, o: number, plots: number, year?: number, blocks: Block[] = [], stop = false) {
  const hx = dim.fx + o, hy = dim.fy + o;
  // Haltestellenplatz vor dem Haupttor (transit.ts): Zaun dort eingerückt, Park und Grundstücke halten ihn frei
  const { u0: su0, u1: su1, depth: sd } = STOP_PLAZA, sv = RING - sd;
  if (stop) blocks = [...blocks, { x: -(su0 + su1) / 2, y: hy + (sv + RING) / 2, ax: (su1 - su0) / 2 + 2, ay: sd / 2 + 1 }];
  // Frames der vier Seiten: Ursprung in der Seitenmitte auf der Grenze, Normale nach außen
  const sides: [Frame, number][] = [
    [{ x: 0, y: hy, nx: 0, ny: 1 }, hx], [{ x: 0, y: -hy, nx: 0, ny: -1 }, hx],
    [{ x: -hx, y: 0, nx: -1, ny: 0 }, hy], [{ x: hx, y: 0, nx: 1, ny: 0 }, hy],
  ];
  // Zaun an der Ringstraße (Wunsch Pascal 17.12.2026: Park ohne Trennung, Zaun bis an die Straße), Tor in der Mitte jeder Seite
  sides.forEach(([f, half], s) => {
    const ext = half + FENCE_OUT * (s < 2 ? 1 : 1);
    if (stop && s === 0) {
      fence(acc, f, -ext, su0, FENCE_OUT); fence(acc, f, su0, -9.9, sv);
      for (const u of [su0, -9.9]) { // Querstücke zwischen eingerücktem und normalem Zaun
        for (const z of [0.5, 1.48]) acc.box('siteFence', f, u - 0.04, u + 0.04, sv, FENCE_OUT - (u > su0 ? 1.6 : 0), z, z + 0.12);
      }
    } else fence(acc, f, -ext, -9.9, FENCE_OUT);
    fence(acc, f, 9.9, ext, FENCE_OUT);
    // Eingangstor je Epoche (entryGate.ts): Kassenhäuschen, Drehkreuze, freie Zufahrt in der Mitte
    entryGate(acc, { x: f.x + f.nx * (FENCE_OUT - 1.5), y: f.y + f.ny * (FENCE_OUT - 1.5), nx: f.nx, ny: f.ny }, year);
  });
  const n = Math.max(0, Math.min(LAND_SLOTS, Math.floor(plots)));
  const taken: [number, number, number, number, number][] = [];
  // Grundstück auf Seite s bei c (halbe Breite w) frei? Nicht auf einem Gebäude, der Torzufahrt oder einem anderen Grundstück
  const box = (s: number, c: number, w: number): Block => { const [f] = sides[s]; return { x: f.x + f.nx * 24 - f.ny * c, y: f.y + f.ny * 24 + f.nx * c, ax: f.nx ? 19 : w, ay: f.nx ? w : 19 }; };
  const hit = (a: Block, b: Block, m: number) => Math.abs(a.x - b.x) < a.ax + b.ax + m && Math.abs(a.y - b.y) < a.ay + b.ay + m;
  const placed: Block[] = [];
  for (let i = 0; i < n; i++) {
    const [s0, t] = SLOTS[i];
    // Wunschlage aus der festen Reihenfolge; steht dort ein Gebäude, rückt das Grundstück zur nächsten freien Stelle (notfalls auf eine andere Seite)
    let s = s0, c = 0, w = 0, ok = false;
    for (const side of [s0, ...[0, 1, 2, 3].filter((k) => k !== s0)]) {
      const half = sides[side][1]; w = Math.min(34, half * 0.3);
      const lim = half - w - 4, want = side === s0 ? t * lim : 0;
      const cands = Array.from({ length: Math.floor(lim / 2) * 2 + 1 }, (_, k) => -lim + k * 2).sort((a, b) => Math.abs(a - want) - Math.abs(b - want));
      const got = cands.find((cc) => Math.abs(cc) > w + 12 && !blocks.some((b) => hit(box(side, cc, w), b, 3)) && !placed.some((b) => hit(box(side, cc, w), b, 2)));
      if (got != null) { s = side; c = got; ok = true; break; }
    }
    if (!ok) continue;
    placed.push(box(s, c, w));
    const [f] = sides[s], v0 = 6, v1 = 42;
    taken.push([s, c, w, 0, v1]);
    acc.box('pad', f, c - w, c + w, v0, v1, 0, 0.12);
    fence(acc, f, c - w, c + w, v0); fence(acc, f, c - w, c + w, v1);
    for (const u of [c - w, c + w]) {
      for (const z of [0.5, 1.48]) acc.box('siteFence', f, u - 0.04, u + 0.04, v0, v1, z, z + 0.12);
      for (let v = v0; v <= v1 + 0.01; v += 3) acc.box('steel', f, u - 0.06, u + 0.06, v - 0.06, v + 0.06, 0, 1.7);
    }
    // Zufahrt von der Ringstraße und Markierung als Stellfläche
    acc.box('asphalt', f, c - 3, c + 3, v1, RING, 0, 0.1);
    for (let k = -2; k <= 2; k++) acc.box('mark', f, c + k * (w / 3) - 0.08, c + k * (w / 3) + 0.08, v0 + 6, v1 - 6, 0.12, 0.14);
    // ein paar abgestellte Wagen auf der Stellfläche
    if (available.has('car')) for (let k = 0; k < 6; k++) {
      const u = c - w + 3 + ((k * 7 + i * 3) % 11) * ((2 * w - 6) / 11), v = v0 + 9 + (k % 3) * 9;
      acc.props.push({ model: 'car', x: f.x + f.nx * v - f.ny * u, y: f.y + f.ny * v + f.nx * u, rot: f.ny ? 0 : Math.PI / 2 });
    }
  }
  // Grün bis zur Ringstraße (park.ts), zugekaufte Grundstücke bleiben frei
  outerPark(acc, dim, o, RING, taken, year, blocks);
}
