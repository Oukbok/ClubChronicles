// =============================================================================
// STADION IN 3D – VERKEHR (Plan „Ein Gelände für alles“, Etappe 4, sichtbarer
// Teil; Wunsch Pascal: mit der Straßenbahn fährt eine Bahn, mit dem Bahnhof ein
// Regionalzug). Südlich der Nachbarschaft liegt die Hauptstraße, dahinter der
// Bahndamm. Je Ausbaustufe der Anbindung (Modul `transit`):
//   0  Hauptstraße und Bahndamm, Züge fahren durch
//   1  Sonderbusse: Haltebucht mit Wartehalle, Busse pendeln
//   2  Straßenbahn: Gleise mit Oberleitung, Haltestelle, eine Bahn pendelt
//   3  Kombiticket: zweiter Bahnsteig, zweite Bahn
//   4  Stadion-Bahnhof: Bahnsteig mit Dach und Treppe am Damm, der Zug hält
// Fahrzeuge sind Darsteller (actors.ts). Wo ein Wagen hält, steigen Fahrgäste aus
// und gehen davon (Wunsch Pascal 14.12.2026), am Spieltag mehr und in Vereinsfarbe;
// an jeder Haltestelle warten einige Leute. Die Straßenbahn fährt auf einem
// eigenen Gleisbett in der Straßenmitte, die Bahnsteige liegen zwischen Gleis
// und Fahrspur. Ohne DOM.
// =============================================================================
import { Acc } from './acc';
import type { Frame } from './layout';
import type { Mat } from './palette';
import { hash } from './plants';

/** Spieltag: mehr Fahrgäste, viele im Hemd der Vereinsfarbe. */
export interface TransitDay { busy?: boolean; shirt?: string }
const CLOTHES: Mat[] = ['dark', 'adBlue', 'adRed', 'plaster', 'awning', 'car'];

const world = (f: Frame, u: number, v: number): [number, number] => [f.x + f.nx * v - f.ny * u, f.y + f.ny * v + f.nx * u];

/** `f` = Rahmen der Südseite (Ursprung Seitenmitte an der Grundstücksgrenze), `ext` = halbe Länge der Ringstraße, `v0` = Abstand der Hauptstraße von der Grenze. */
/** Phase, bei der ein Wagen zur Zeit 0 gerade an seinem Halt steht (Standbilder zeigen ihn dort). */
const stopPhase = (stop: number, pause: number) => (1 - pause) * stop + pause / 2;

export function buildTransit(acc: Acc, f: Frame, ext: number, v0: number, level: number, back = 130, day: TransitDay = {}) {
  const L = ext + 260, road0 = v0, road1 = v0 + 22, mid = (road0 + road1) / 2;
  const look = (k: number) => ({ tint: CLOTHES[Math.floor(hash(k + 0.3) * CLOTHES.length)], shirt: day.busy && hash(k + 0.6) < 0.65 ? day.shirt : undefined, scale: 0.9 + hash(k + 0.9) * 0.16 });
  /** Fahrgäste eines Wagens: steigen bei `door` aus, sobald er hält, und gehen zu einem Ziel aus `to`. */
  const alight = (veh: { speed: number; len: number; phase: number; stop: number; pause: number }, n: number, door: [number, number], spread: number, to: (k: number) => [number, number], k0: number, lift = 0, delay = 0) => {
    const rate = veh.speed / veh.len, p1 = (1 - veh.pause) * veh.stop;
    for (let i = 0; i < n * (day.busy ? 3 : 1); i++) {
      const k = k0 + i * 7.3, a: [number, number] = [door[0] + (hash(k) - 0.5) * spread, door[1]], b = to(k);
      const sp = 1.25 + hash(k + 1) * 0.4, from = p1 + veh.pause * (0.08 + hash(k + 2) * 0.5) + delay * rate;
      acc.actors.push({ kind: 'person', a: world(f, a[0], a[1]), b: world(f, b[0], b[1]), speed: sp, phase: hash(k + 3), ...look(k), lift, ride: { rate, phase: veh.phase, from, to: Math.min(0.985, from + (Math.hypot(b[0] - a[0], b[1] - a[1]) / sp) * rate) } });
    }
  };
  /** Wartende an einer Haltestelle. */
  const waiting = (n: number, u0: number, u1: number, v: number, k0: number, lift = 0) => {
    for (let i = 0; i < n * (day.busy ? 2 : 1); i++) { const k = k0 + i * 3.7, u = u0 + hash(k) * (u1 - u0), w = v + (hash(k + 1) - 0.5) * 1.2; acc.actors.push({ kind: 'person', a: world(f, u, w), b: world(f, u + (hash(k + 2) - 0.5), w + (v < mid ? 1 : -1)), speed: 0, phase: hash(k + 3), ...look(k), lift }); }
  };
  // Hauptstraße mit Gehwegen und Mittelstreifen
  acc.box('road', f, -L, L, road0, road1, 0.02, 0.07);
  acc.box('curb', f, -L, L, road0 - 2, road0, 0.02, 0.16); acc.box('curb', f, -L, L, road1, road1 + 2, 0.02, 0.16);
  for (let u = -L + 4; u < L - 4; u += 9) for (const v of [road0 + 3.4, road1 - 3.4]) acc.box('mark', f, u, u + 3.4, v - 0.07, v + 0.07, 0.07, 0.09);
  // Zufahrten von der Hauptstraße zur Wohnstraße an beiden Enden der Grundstücksreihe
  for (const s of [-1, 1]) acc.box('road', f, s * (ext + 3) - 2.6, s * (ext + 3) + 2.6, road0 - back, road0 - 2, 0.02, 0.07);
  if (level >= 1) { // Haltebucht, Wartehalle, pendelnde Busse
    acc.box('asphalt', f, 18, 58, road0 - 5, road0 - 2, 0.02, 0.09);
    acc.box('steel', f, 30, 30.12, road0 - 7.4, road0 - 7.28, 0, 2.6); acc.box('steel', f, 44, 44.12, road0 - 7.4, road0 - 7.28, 0, 2.6);
    acc.box('glassClear', f, 30, 44, road0 - 7.5, road0 - 7.4, 0.3, 2.4); acc.box('roofDark', f, 29.5, 44.5, road0 - 8, road0 - 5.6, 2.6, 2.75);
    acc.box('adYellow', f, 46, 46.1, road0 - 6.3, road0 - 5.7, 2, 2.8); acc.box('steel', f, 46, 46.1, road0 - 6.05, road0 - 5.95, 0, 2);
    // Rechtsverkehr (Pascal 14.12.2026: Busse fuhren sichtbar links). Von oben gesehen liegt +v rechts von der Fahrtrichtung −u,
    // also fährt die Spur an der Haltebucht (kleines v) in Richtung +u (mit Halt), die Gegenspur in Richtung −u.
    const n = Math.min(3, level + 1), halt = (L + 40) / (2 * L);
    for (let i = 0; i < n; i++) {
      const phase = stopPhase(halt, 0.1) + i / n;
      acc.actors.push({ kind: 'bus', a: world(f, -L, road0 + 2.6), b: world(f, L, road0 + 2.6), speed: 9, phase, tint: i % 2 ? 'plaster' : 'adBlue', pause: 0.1, oneWay: true, stop: halt });
      alight({ speed: 9, len: 2 * L, phase, stop: halt, pause: 0.1 }, 3, [40, road0 + 1.1], 5, (k) => [40 + (hash(k + 4) < 0.5 ? -1 : 1) * (14 + hash(k + 5) * 30), road0 - 2.6 - hash(k + 6) * 2], 100 + i * 50);
    }
    waiting(3, 31, 43, road0 - 6.4, 300);
    for (let i = 0; i < Math.max(1, n - 1); i++) acc.actors.push({ kind: 'bus', a: world(f, L, road1 - 2.6), b: world(f, -L, road1 - 2.6), speed: 10, phase: 0.3 + i / 2, tint: i % 2 ? 'adBlue' : 'plaster', oneWay: true });
  }
  if (level >= 2) { // Straßenbahn in Straßenmitte
    // eigenes Gleisbett mit Schwellen, darauf die Schienen
    acc.box('pad', f, -L, L, mid - 3.1, mid + 3.1, 0.07, 0.13);
    for (let u = -L + 1; u < L; u += 2.6) for (const v of [mid - 1.5, mid + 1.5]) acc.box('dark', f, u, u + 0.3, v - 1.1, v + 1.1, 0.13, 0.16);
    for (const v of [mid - 2.2, mid - 0.8, mid + 0.8, mid + 2.2]) acc.box('steel', f, -L, L, v - 0.06, v + 0.06, 0.13, 0.24);
    for (let u = -L + 10; u < L; u += 32) { acc.box('steel', f, u - 0.1, u + 0.1, mid - 0.1, mid + 0.1, 0, 6.4); acc.box('steel', f, u - 0.06, u + 0.06, mid - 2.6, mid + 2.6, 6.2, 6.3); }
    for (const v of [mid - 1.5, mid + 1.5]) acc.box('dark', f, -L, L, v - 0.02, v + 0.02, 5.7, 5.74);
    const plat = (v: number) => { acc.box('curb', f, -52, -18, v - 1.3, v + 1.3, 0.07, 0.3); acc.box('glassClear', f, -44, -30, v - 0.05, v + 0.05, 0.4, 2.5); acc.box('roofDark', f, -44.5, -29.5, v - 1.2, v + 1.2, 2.6, 2.75); for (const u of [-44, -30]) acc.box('steel', f, u - 0.06, u + 0.06, v - 0.06, v + 0.06, 0.3, 2.6); };
    plat(mid - 4.5); waiting(3, -44, -30, mid - 4.9, 400);
    // je Gleis eine Richtung, Rechtsverkehr wie die Busse: unteres Gleis +u, oberes −u; Halt am Bahnsteig (u = −35)
    const t1 = { speed: 11, len: 2 * L, phase: stopPhase((L - 35) / (2 * L), 0.12), stop: (L - 35) / (2 * L), pause: 0.12 };
    acc.actors.push({ kind: 'tram', a: world(f, -L, mid - 1.5), b: world(f, L, mid - 1.5), speed: 11, phase: t1.phase, tint: 'adYellow', pause: 0.12, oneWay: true, stop: t1.stop, lift: 0.2 });
    alight(t1, 4, [-35, mid - 3.4], 18, (k) => [-35 + (hash(k + 4) < 0.5 ? -1 : 1) * (20 + hash(k + 5) * 26), road0 - 0.6 - hash(k + 6) * 1.2], 500);
    if (level >= 3) {
      plat(mid + 4.5); waiting(3, -44, -30, mid + 4.9, 450);
      const t2 = { speed: 11, len: 2 * L, phase: stopPhase((L + 35) / (2 * L), 0.12) + 0.45, stop: (L + 35) / (2 * L), pause: 0.12 };
      acc.actors.push({ kind: 'tram', a: world(f, L, mid + 1.5), b: world(f, -L, mid + 1.5), speed: 11, phase: t2.phase, tint: 'adYellow', pause: 0.12, oneWay: true, stop: t2.stop, lift: 0.2 });
      alight(t2, 4, [-35, mid + 3.4], 18, (k) => [-35 + (hash(k + 4) < 0.5 ? -1 : 1) * (20 + hash(k + 5) * 26), road1 + 0.6 + hash(k + 6) * 1.2], 600);
    }
  }
  if (level >= 3) { // U-Bahn (Wunsch Pascal): Treppenabgang am Gehweg mit Glasdach und blauer Säule; alle paar Minuten kommt ein Schwung Leute herauf
    const u0 = 62, u1 = 74, s0 = road0 - 9, s1 = road0 - 2.6; // offen zur Straße hin (s1), Rückwand bei s0
    acc.box('dark', f, u0, u1, s0, s1, 0.03, 0.09);
    for (let i = 0; i < 6; i++) acc.box('concrete', f, u0 + 0.3, u1 - 0.3, s0 + 0.2 + i * 0.75, s0 + 0.9 + i * 0.75, 0.09, 0.2 + i * 0.15); // Stufen, zur Rückwand hin abfallend
    acc.box('concrete', f, u0 - 0.3, u0, s0 - 0.3, s1, 0, 1.05); acc.box('concrete', f, u1, u1 + 0.3, s0 - 0.3, s1, 0, 1.05); acc.box('concrete', f, u0 - 0.3, u1 + 0.3, s0 - 0.3, s0, 0, 1.05);
    for (const u of [u0 - 0.15, u1 + 0.15]) for (const v of [s0 - 0.1, s1 - 0.2]) acc.box('steel', f, u - 0.08, u + 0.08, v - 0.08, v + 0.08, 1.05, 3);
    acc.box('glassClear', f, u0 - 0.6, u1 + 0.6, s0 - 0.6, s1 + 0.4, 3, 3.08); acc.box('steel', f, u0 - 0.6, u1 + 0.6, s1 + 0.25, s1 + 0.4, 2.9, 3.14); acc.box('steel', f, u0 - 0.6, u1 + 0.6, s0 - 0.6, s0 - 0.45, 2.9, 3.14);
    acc.box('adBlue', f, u1 + 1.6, u1 + 2.1, s1 - 0.6, s1 - 0.1, 0, 4.4); acc.box('adWhite', f, u1 + 1.45, u1 + 2.25, s1 - 0.75, s1 + 0.05, 3.3, 4.1);
    const sub = { speed: 12, len: 2 * L, phase: 0.2, stop: 0.5, pause: 0.1 };
    alight(sub, 7, [(u0 + u1) / 2, s1 + 0.3], u1 - u0 - 2, (k) => [(u0 + u1) / 2 + (hash(k + 5) < 0.5 ? -1 : 1) * (18 + hash(k + 6) * 34), road0 - 0.5 - hash(k + 7) * 1.3], 700, 0, 4);
    waiting(2, u0 - 4, u0 - 1.5, s1, 760);
  }
  // Bahndamm mit zwei Gleisen, Böschung und Masten
  const d0 = road1 + 14, d1 = d0 + 14, h = 3, tv = [d0 + 4.2, d0 + 9.8];
  acc.box('bank', f, -L - 200, L + 200, d0 - 5, d1 + 5, 0, h * 0.5); acc.box('bank', f, -L - 200, L + 200, d0, d1, 0, h);
  acc.box('earth', f, -L - 200, L + 200, d0 + 1.5, d1 - 1.5, h, h + 0.12);
  for (const t of tv) for (const o of [-0.72, 0.72]) acc.box('steel', f, -L - 200, L + 200, t + o - 0.04, t + o + 0.04, h + 0.12, h + 0.26);
  for (let u = -L - 180; u < L + 200; u += 45) { acc.box('steel', f, u - 0.12, u + 0.12, d0 + 0.9, d0 + 1.14, h, h + 7.5); acc.box('steel', f, u - 0.07, u + 0.07, d0 + 1, d1 - 1.4, h + 6.9, h + 7); }
  if (level >= 4) { // Stadion-Bahnhof: Bahnsteig mit Dach, Treppe und Vorplatz
    acc.box('concrete', f, -70, 70, d0 - 1, d0 + 3, h - 0.2, h + 0.9);
    acc.box('roof', f, -45, 45, d0 - 1.4, d0 + 3.2, h + 4.4, h + 4.6);
    for (let u = -42; u <= 42; u += 12) acc.box('steel', f, u - 0.1, u + 0.1, d0 + 0.2, d0 + 0.4, h + 0.9, h + 4.4);
    for (let s = 0; s < 8; s++) acc.box('concrete', f, 8, 16, d0 - 1 - (s + 1) * 0.9, d0 - 1 - s * 0.9, 0, h + 0.9 - (s + 1) * 0.45);
    acc.box('plaster', f, -30, 4, d0 - 11, d0 - 2, 0, 4.6); acc.box('roofDark', f, -30.4, 4.4, d0 - 11.4, d0 - 1.6, 4.6, 4.9);
    acc.box('glass', f, -28, 2, d0 - 11.06, d0 - 11, 1, 3.4); acc.box('awning', f, -16, -10, d0 - 12.8, d0 - 11, 3.3, 3.45);
    acc.box('pad', f, -40, 30, road1 + 2, d0 - 11, 0.02, 0.1);
  }
  // Züge: ohne Bahnhof fahren sie durch (lange Strecke, selten), mit Bahnhof hält einer am Bahnsteig
  // je Gleis eine Richtung: Gleis am Bahnsteig −u (hält dort), das andere +u
  const far = L + 560;
  if (level >= 4) {
    const tr = { speed: 24, len: 2 * far, phase: stopPhase(0.5, 0.18), stop: 0.5, pause: 0.18 };
    acc.actors.push({ kind: 'train', a: world(f, far, tv[0]), b: world(f, -far, tv[0]), speed: 24, phase: tr.phase, tint: 'adRed', pause: 0.18, lift: h + 0.26, oneWay: true, stop: 0.5 });
    // vom Zug über den Bahnsteig zur Treppe, unten über den Vorplatz zur Straße
    alight(tr, 6, [0, d0 + 2.2], 50, (k) => [9.5 + hash(k + 4) * 5, d0 - 0.7], 700, h + 0.9);
    alight(tr, 6, [12, d0 - 8.6], 5, (k) => [-34 + hash(k + 4) * 58, road1 + 2.6 + hash(k + 5) * 3], 800, 0, 26);
    waiting(4, -40, 40, d0 + 0.3, 900, h + 0.9);
  }
  acc.actors.push({ kind: 'train', a: world(f, -far, tv[1]), b: world(f, far, tv[1]), speed: 30, phase: 0.6, tint: level >= 4 ? 'plaster' : 'adRed', lift: h + 0.26, oneWay: true });
}
