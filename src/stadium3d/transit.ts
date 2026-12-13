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
// Fahrzeuge sind Darsteller (actors.ts). Ohne DOM.
// =============================================================================
import { Acc } from './acc';
import type { Frame } from './layout';

const world = (f: Frame, u: number, v: number): [number, number] => [f.x + f.nx * v - f.ny * u, f.y + f.ny * v + f.nx * u];

/** `f` = Rahmen der Südseite (Ursprung Seitenmitte an der Grundstücksgrenze), `ext` = halbe Länge der Ringstraße, `v0` = Abstand der Hauptstraße von der Grenze. */
/** Phase, bei der ein Wagen zur Zeit 0 gerade an seinem Halt steht (Standbilder zeigen ihn dort). */
const stopPhase = (stop: number, pause: number) => (1 - pause) * stop + pause / 2;

export function buildTransit(acc: Acc, f: Frame, ext: number, v0: number, level: number, back = 130) {
  const L = ext + 260, road0 = v0, road1 = v0 + 16, mid = (road0 + road1) / 2;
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
    // Rechtsverkehr: auf der Spur an der Haltebucht in Richtung −u (mit Halt), auf der Gegenspur in Richtung +u
    const n = Math.min(3, level + 1), halt = (L - 40) / (2 * L);
    for (let i = 0; i < n; i++) acc.actors.push({ kind: 'bus', a: world(f, L, road0 + 2.6), b: world(f, -L, road0 + 2.6), speed: 9, phase: stopPhase(halt, 0.1) + i / n, tint: i % 2 ? 'plaster' : 'adBlue', pause: 0.1, oneWay: true, stop: halt });
    for (let i = 0; i < Math.max(1, n - 1); i++) acc.actors.push({ kind: 'bus', a: world(f, -L, road1 - 2.6), b: world(f, L, road1 - 2.6), speed: 10, phase: 0.3 + i / 2, tint: i % 2 ? 'adBlue' : 'plaster', oneWay: true });
  }
  if (level >= 2) { // Straßenbahn in Straßenmitte
    for (const v of [mid - 2.2, mid - 0.8, mid + 0.8, mid + 2.2]) acc.box('steel', f, -L, L, v - 0.05, v + 0.05, 0.07, 0.1);
    for (let u = -L + 10; u < L; u += 32) { acc.box('steel', f, u - 0.1, u + 0.1, mid - 0.1, mid + 0.1, 0, 6.4); acc.box('steel', f, u - 0.06, u + 0.06, mid - 2.6, mid + 2.6, 6.2, 6.3); }
    for (const v of [mid - 1.5, mid + 1.5]) acc.box('dark', f, -L, L, v - 0.02, v + 0.02, 5.7, 5.74);
    const plat = (v: number) => { acc.box('curb', f, -52, -18, v - 1.3, v + 1.3, 0.07, 0.3); acc.box('glassClear', f, -44, -30, v - 0.05, v + 0.05, 0.4, 2.5); acc.box('roofDark', f, -44.5, -29.5, v - 1.2, v + 1.2, 2.6, 2.75); for (const u of [-44, -30]) acc.box('steel', f, u - 0.06, u + 0.06, v - 0.06, v + 0.06, 0.3, 2.6); };
    plat(mid - 4.2);
    // je Gleis eine Richtung: unteres Gleis −u, oberes +u; Halt am Bahnsteig (u = −35)
    acc.actors.push({ kind: 'tram', a: world(f, L, mid - 1.5), b: world(f, -L, mid - 1.5), speed: 11, phase: stopPhase((L + 35) / (2 * L), 0.12), tint: 'adYellow', pause: 0.12, oneWay: true, stop: (L + 35) / (2 * L) });
    if (level >= 3) { plat(mid + 4.2); acc.actors.push({ kind: 'tram', a: world(f, -L, mid + 1.5), b: world(f, L, mid + 1.5), speed: 11, phase: stopPhase((L - 35) / (2 * L), 0.12) + 0.45, tint: 'adYellow', pause: 0.12, oneWay: true, stop: (L - 35) / (2 * L) }); }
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
  if (level >= 4) acc.actors.push({ kind: 'train', a: world(f, far, tv[0]), b: world(f, -far, tv[0]), speed: 24, phase: stopPhase(0.5, 0.18), tint: 'adRed', pause: 0.18, lift: h + 0.26, oneWay: true, stop: 0.5 });
  acc.actors.push({ kind: 'train', a: world(f, -far, tv[1]), b: world(f, far, tv[1]), speed: 30, phase: 0.6, tint: level >= 4 ? 'plaster' : 'adRed', lift: h + 0.26, oneWay: true });
}
