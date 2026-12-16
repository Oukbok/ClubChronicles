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

/** Höchstzahl gezeigter Grundstücke (so viele Lagen gibt es). */
export const LAND_SLOTS = 12;
/** Lage je Grundstück: Seite (0 Süd, 1 Nord, 2 West, 3 Ost) und Platz entlang der Seite (−1 … 1). */
const SLOTS: [number, number][] = [[0, -0.33], [0, 0.33], [1, -0.33], [1, 0.33], [2, -0.4], [3, 0.4], [0, -1], [1, 1], [0, 1], [1, -1], [2, 0.4], [3, -0.4]];

function fence(acc: Acc, f: Frame, u0: number, u1: number, v: number, h = 1.6) {
  acc.box('siteFence', f, u0, u1, v - 0.04, v + 0.04, h - 0.12, h);
  acc.box('siteFence', f, u0, u1, v - 0.04, v + 0.04, 0.5, 0.6);
  for (let u = u0; u <= u1 + 0.01; u += Math.max(3, (u1 - u0) / Math.max(1, Math.round((u1 - u0) / 3)))) acc.box('steel', f, u - 0.06, u + 0.06, v - 0.06, v + 0.06, 0, h + 0.1);
}

/** Zaun an der Grundstücksgrenze und die zugekauften Grundstücke. `o` = Abstand der Grenze vom Spielfeldrand. */
export function buildLand(acc: Acc, dim: Dim, o: number, plots: number, year?: number) {
  const hx = dim.fx + o, hy = dim.fy + o;
  // Frames der vier Seiten: Ursprung in der Seitenmitte auf der Grenze, Normale nach außen
  const sides: [Frame, number][] = [
    [{ x: 0, y: hy, nx: 0, ny: 1 }, hx], [{ x: 0, y: -hy, nx: 0, ny: -1 }, hx],
    [{ x: -hx, y: 0, nx: -1, ny: 0 }, hy], [{ x: hx, y: 0, nx: 1, ny: 0 }, hy],
  ];
  // Grenze: Zaun mit einem Tor in der Mitte jeder Seite
  for (const [f, half] of sides) {
    fence(acc, f, -half, -9.9, 0); fence(acc, f, 9.9, half, 0);
    // Eingangstor je Epoche (entryGate.ts): Kassenhäuschen, Drehkreuze, freie Zufahrt in der Mitte
    entryGate(acc, f, year);
  }
  const n = Math.max(0, Math.min(LAND_SLOTS, Math.floor(plots)));
  const taken: [number, number, number, number, number][] = [];
  for (let i = 0; i < n; i++) {
    const [s, t] = SLOTS[i], [f, half] = sides[s];
    const w = Math.min(34, half * 0.3), c = t * (half - w - 4), v0 = 6, v1 = 42;
    taken.push([s, c, w, 0, v1]);
    acc.box('pad', f, c - w, c + w, v0, v1, 0, 0.12);
    fence(acc, f, c - w, c + w, v0); fence(acc, f, c - w, c + w, v1);
    for (const u of [c - w, c + w]) {
      for (const z of [0.5, 1.48]) acc.box('siteFence', f, u - 0.04, u + 0.04, v0, v1, z, z + 0.12);
      for (let v = v0; v <= v1 + 0.01; v += 3) acc.box('steel', f, u - 0.06, u + 0.06, v - 0.06, v + 0.06, 0, 1.7);
    }
    // Zufahrt zur Grenze und Markierung als Stellfläche
    acc.box('asphalt', f, c - 3, c + 3, 0.5, v0, 0, 0.1);
    for (let k = -2; k <= 2; k++) acc.box('mark', f, c + k * (w / 3) - 0.08, c + k * (w / 3) + 0.08, v0 + 6, v1 - 6, 0.12, 0.14);
    // ein paar abgestellte Wagen auf der Stellfläche
    if (available.has('car')) for (let k = 0; k < 6; k++) {
      const u = c - w + 3 + ((k * 7 + i * 3) % 11) * ((2 * w - 6) / 11), v = v0 + 9 + (k % 3) * 9;
      acc.props.push({ model: 'car', x: f.x + f.nx * v - f.ny * u, y: f.y + f.ny * v + f.nx * u, rot: f.ny ? 0 : Math.PI / 2 });
    }
  }
  // Grün bis zur Ringstraße (park.ts), zugekaufte Grundstücke bleiben frei
  outerPark(acc, dim, o, RING, taken, year);
}
