// =============================================================================
// STADION IN 3D – VERKEHR (Plan „Ein Gelände für alles“, Etappe 4, sichtbarer
// Teil; Wunsch Pascal: mit der Straßenbahn fährt eine Bahn, mit dem Bahnhof ein
// Regionalzug). Südlich der Nachbarschaft liegt die Hauptstraße, dahinter der
// Bahndamm. Seit 17.12.2026 (Pascal: „die öffentlichen Verkehrsmittel scheinen
// nicht mehr integriert zu sein“) biegt die Linie von der Hauptstraße über zwei
// Zubringer an den Ecken auf die Ringstraße ab und hält direkt vor dem
// Haupttor; dort liegt der Haltestellenplatz (Zaun eingerückt, land.ts).
// Je Ausbaustufe der Anbindung (Modul `transit`):
//   0  Hauptstraße und Bahndamm, Züge fahren durch
//   1  Sonderbusse: Haltestelle vor dem Tor mit Wartehalle, Busse fahren die Schleife
//   2  Straßenbahn: Gleise mit Oberleitung über Zubringer und Ringstraße, eine Bahn hält am Tor
//   3  Kombiticket: Bahnsteig gegenüber, zweite Bahn, U-Bahn-Abgang am Platz
//   4  Stadion-Bahnhof: Bahnsteig mit Dach und Treppe am Damm, der Zug hält
// Fahrzeuge sind Darsteller (actors.ts, Weg über `via`). Wo ein Wagen hält,
// steigen Fahrgäste aus und gehen durchs Tor (Wunsch Pascal 14.12.2026), am
// Spieltag mehr und in Vereinsfarbe; an jeder Haltestelle warten einige Leute.
// Rechtsverkehr: +v liegt rechts von der Fahrtrichtung −u. Ohne DOM.
// =============================================================================
import { Acc, type P } from './acc';
import type { Frame } from './layout';
import type { Mat } from './palette';
import { hash, tree } from './plants';
import { letters } from './lettering';
import { routeOf } from './actors';
import { freePhase, onRing, pointAt, schedule, type Pt, type Ring } from './traffic';

/** Spieltag: mehr Fahrgäste, viele im Hemd der Vereinsfarbe. */
export interface TransitDay { busy?: boolean; shirt?: string }
const CLOTHES: Mat[] = ['dark', 'adBlue', 'adRed', 'plaster', 'awning', 'car'];

const world = (f: Frame, u: number, v: number): P => [f.x + f.nx * v - f.ny * u, f.y + f.ny * v + f.nx * u];

/** Haltestellenplatz vor dem Haupttor (Rahmen der Südseite): u von … bis, Tiefe hinter der Ringstraße. land.ts rückt dort den Zaun ein. */
export const STOP_PLAZA = { u0: -74, u1: -9.9, depth: 7.5 };
/** Mitte der Haltestelle (u), dort hält jeder Wagen. */
const STOP_U = -26;
/** Haltestellen-Stele (venues.ts zeichnet sie als Klickziel des Platzes „ÖPNV“). */
export const STOP_SIGN_U = STOP_U + 12;

/** Phase, bei der ein Wagen zur Zeit 0 gerade an seinem Halt steht (Standbilder zeigen ihn dort). */
const stopPhase = (stop: number, pause: number) => (1 - pause) * stop + pause / 2;

/** Ecken eines Linienzugs mit Radius r abrunden (Fahrzeuge biegen im Bogen ab). */
function rounded(pts: P[], r = 6, n = 6): P[] {
  const out: P[] = [pts[0]];
  for (let i = 1; i < pts.length - 1; i++) {
    const [a, b, c] = [pts[i - 1], pts[i], pts[i + 1]];
    const l1 = Math.hypot(b[0] - a[0], b[1] - a[1]), l2 = Math.hypot(c[0] - b[0], c[1] - b[1]), rr = Math.min(r, l1 / 2, l2 / 2);
    const p0: P = [b[0] + ((a[0] - b[0]) / l1) * rr, b[1] + ((a[1] - b[1]) / l1) * rr], p2: P = [b[0] + ((c[0] - b[0]) / l2) * rr, b[1] + ((c[1] - b[1]) / l2) * rr];
    for (let k = 0; k <= n; k++) { const t = k / n, s = 1 - t; out.push([s * s * p0[0] + 2 * s * t * b[0] + t * t * p2[0], s * s * p0[1] + 2 * s * t * b[1] + t * t * p2[1]]); }
  }
  out.push(pts[pts.length - 1]);
  return out;
}
/** Linienzug seitlich versetzt (positiv = links der Fahrtrichtung). */
function offset(pts: P[], d: number): P[] {
  return pts.map((p, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
    return [p[0] - (dy / l) * d, p[1] + (dx / l) * d];
  });
}
/** Flaches Band entlang eines Linienzugs. */
function band(acc: Acc, m: Mat, pts: P[], w: number, z: number) {
  const L = offset(pts, w), R = offset(pts, -w);
  for (let i = 0; i + 1 < pts.length; i++) acc.quad(m, [L[i][0], L[i][1], z], [L[i + 1][0], L[i + 1][1], z], [R[i + 1][0], R[i + 1][1], z], [R[i][0], R[i][1], z]);
}
/** Anteil der Strecke, an dem der Weg dem Punkt am nächsten kommt. */
function shareAt(route: ReturnType<typeof routeOf>, p: P) {
  let best = 0, dist = Infinity;
  for (let i = 1; i < route.pts.length; i++) {
    const a = route.pts[i - 1], b = route.pts[i], dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy || 1;
    const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2)), d = Math.hypot(a[0] + dx * t - p[0], a[1] + dy * t - p[1]);
    if (d < dist) { dist = d; best = route.at[i - 1] + t * Math.sqrt(l2); }
  }
  return best / route.len;
}

/**
 * `f` = Rahmen der Südseite (Ursprung Seitenmitte an der Grundstücksgrenze), `ext` = halbe Länge der Ringstraße,
 * `v0` = Abstand der Hauptstraße von der Grenze, `ring`/`road` = Lage und Breite der Ringstraße.
 */
export function buildTransit(acc: Acc, f: Frame, ext: number, v0: number, level: number, _back = 130, day: TransitDay = {}, ring = 50, road = 8) {
  const L = ext + 260, road0 = v0, road1 = v0 + 22, mid = (road0 + road1) / 2, W = (u: number, v: number) => world(f, u, v);
  const RN = ring + 2.2, RF = ring + road - 2.2, c = ext + 3, gate = ring - 3;
  const look = (k: number) => ({ tint: CLOTHES[Math.floor(hash(k + 0.3) * CLOTHES.length)], shirt: day.busy && hash(k + 0.6) < 0.65 ? day.shirt : undefined, scale: 0.9 + hash(k + 0.9) * 0.16 });
  /** Fahrgäste eines Wagens: steigen bei `door` aus, sobald er hält, und gehen über `via` zu einem Ziel aus `to`. */
  const alight = (veh: { speed: number; len: number; phase: number; stop: number; pause: number }, n: number, door: P, spread: number, to: (k: number) => P, k0: number, lift = 0, delay = 0, via?: (k: number) => P[]) => {
    const rate = veh.speed / veh.len, p1 = (1 - veh.pause) * veh.stop;
    for (let i = 0; i < n * (day.busy ? 3 : 1); i++) {
      const k = k0 + i * 7.3, a: P = [door[0] + (hash(k) - 0.5) * spread, door[1]], b = to(k), mids = via?.(k) ?? [];
      const sp = 1.25 + hash(k + 1) * 0.4, from = p1 + veh.pause * (0.08 + hash(k + 2) * 0.5) + delay * rate;
      const way = [a, ...mids, b].reduce((s, p, j, all) => s + (j ? Math.hypot(p[0] - all[j - 1][0], p[1] - all[j - 1][1]) : 0), 0);
      acc.actors.push({ kind: 'person', a: W(a[0], a[1]), b: W(b[0], b[1]), via: mids.length ? mids.map(([u, v]) => W(u, v)) : undefined, speed: sp, phase: hash(k + 3), ...look(k), lift, ride: { rate, phase: veh.phase, from, to: Math.min(0.985, from + (way / sp) * rate) } });
    }
  };
  /** Wartende an einer Haltestelle; `face` = Seite, zu der sie schauen (+1 / −1 in v). */
  const waiting = (n: number, u0: number, u1: number, v: number, k0: number, lift = 0, face = 1) => {
    for (let i = 0; i < n * (day.busy ? 2 : 1); i++) { const k = k0 + i * 3.7, u = u0 + hash(k) * (u1 - u0), w = v + (hash(k + 1) - 0.5) * 1.2; acc.actors.push({ kind: 'person', a: W(u, w), b: W(u + (hash(k + 2) - 0.5), w + face), speed: 0, phase: hash(k + 3), ...look(k), lift }); }
  };
  /** Ziel der Fahrgäste: durchs Haupttor auf den Torweg. */
  const toGate = (k: number): P => [(hash(k + 4) - 0.5) * 4, gate - 9 - hash(k + 5) * 6];
  const viaGate = (k: number): P[] => [[(hash(k + 4) - 0.5) * 5, gate - 0.4]];
  /** Fußgängerüberweg über die Ringstraße bei u: Mittelstrich dort überdeckt, Balken in Fahrtrichtung. */
  const zebra = (u: number) => {
    acc.box('road', f, u - 2.2, u + 2.2, ring + 0.2, ring + road - 0.2, 0.06, 0.092);
    for (let k = 0; k < 6; k++) acc.box('adWhite', f, u - 2, u + 2, ring + 0.6 + k * 1.2, ring + 1.2 + k * 1.2, 0.092, 0.1);
  };

  // Hauptstraße mit Gehwegen und Mittelstreifen
  acc.box('road', f, -L, L, road0, road1, 0.02, 0.07);
  acc.box('curb', f, -L, -c - 2.6, road0 - 2, road0, 0.02, 0.16); acc.box('curb', f, -c + 2.6, c - 2.6, road0 - 2, road0, 0.02, 0.16); acc.box('curb', f, c + 2.6, L, road0 - 2, road0, 0.02, 0.16);
  acc.box('curb', f, -L, L, road1, road1 + 2, 0.02, 0.16);
  for (let u = -L + 4; u < L - 4; u += 9) for (const v of [road0 + 3.4, road1 - 3.4]) acc.box('mark', f, u, u + 3.4, v - 0.07, v + 0.07, 0.07, 0.09);
  // Zubringer an beiden Enden: von der Hauptstraße bis auf die Ringstraße (dort ein Stück Fahrbahn bis in die Ecke)
  for (const s of [-1, 1]) {
    acc.box('road', f, s * c - 2.6, s * c + 2.6, ring, road0 + 0.5, 0.02, 0.17);
    acc.box('road', f, s > 0 ? ext - 1 : -c - 2.6, s > 0 ? c + 2.6 : -ext + 1, ring, ring + road, 0.02, 0.17);
    for (let v = ring + road + 6; v < road0 - 4; v += 8) acc.box('mark', f, s * c - 0.08, s * c + 0.08, v, v + 3.2, 0.17, 0.19);
  }

  // Haltestellenplatz vor dem Haupttor: Pflaster zwischen eingerücktem Zaun und Ringstraße, Bahnsteigkante an der Fahrbahn
  if (level >= 1) {
    const { u0, u1, depth } = STOP_PLAZA, p0 = ring - depth + 0.1;
    acc.box('pad', f, u0, u1, p0, ring - 0.02, 0, 0.12);
    acc.box('curb', f, STOP_U - 15, STOP_U + 15, ring - 3, ring, 0.02, 0.3); // erhöhter Bahnsteig (Kap)
    acc.box('adWhite', f, STOP_U - 15, STOP_U + 15, ring - 0.45, ring - 0.15, 0.3, 0.32); // Sicherheitslinie
    // Wartehalle: Glasrückwand zum Platz, Dach, Fahrplanvitrine, Haltestellenmast mit gelber Tafel
    const sh = (a: number, b: number) => {
      for (const u of [a, b]) acc.box('steel', f, u - 0.06, u + 0.06, ring - 2.75, ring - 2.63, 0.3, 2.7);
      acc.box('glassClear', f, a, b, ring - 2.75, ring - 2.65, 0.45, 2.5); acc.box('roofDark', f, a - 0.4, b + 0.4, ring - 3.1, ring - 0.9, 2.7, 2.84);
      acc.box('adWhite', f, a + 0.2, a + 1.4, ring - 2.62, ring - 2.56, 0.9, 2.2);
      for (let u = a + 2; u < b - 1.5; u += 3) acc.box('steel', f, u, u + 1.6, ring - 2.4, ring - 2.0, 0.72, 0.78); // Sitzbänke
    };
    sh(STOP_U - 7, STOP_U + 5);
    // Baumreihe und Bänke am Zaun, Fahrradständer
    for (let u = u0 + 3; u < u1 - 2; u += 9) if (Math.abs(u - (STOP_U - 1)) > 9 && !(level >= 3 && u < u0 + 14)) {
      acc.box('curb', f, u - 0.9, u + 0.9, p0 + 0.6, p0 + 2.4, 0.12, 0.2);
      const [x, y] = W(u, p0 + 1.5); tree(acc, x, y, 0.55 + hash(u) * 0.15);
    }
    for (let i = 0; i < 5; i++) { const u = u1 - 9 + i * 1.2; acc.box('steel', f, u - 0.04, u + 0.04, p0 + 0.6, p0 + 2.2, 0.12, 0.9); }
  }

  // Busse (Stufe 1) bzw. Straßenbahnen (ab Stufe 2) über die Schleife am Stadion
  const tram = level >= 2;
  const in1 = tram ? mid - 1.5 : road0 + 2.6, in2 = tram ? mid + 1.5 : road1 - 2.6;
  // Richtung +u: Hauptstraße → Zubringer West hinauf → Ringstraße (Halt am Tor) → Zubringer Ost hinunter → Hauptstraße
  const way1 = rounded([[-L, in1], [-c - 1.3, in1], [-c - 1.3, RN], [c + 1.3, RN], [c + 1.3, in1], [L, in1]]);
  // Richtung −u auf der anderen Seite der Fahrbahn
  const way2 = rounded([[L, in2], [c - 1.3, in2], [c - 1.3, RF], [-c + 1.3, RF], [-c + 1.3, in2], [-L, in2]]);
  const w1 = way1.map(([u, v]) => W(u, v)), w2 = way2.map(([u, v]) => W(u, v));
  const r1 = routeOf({ a: w1[0], b: w1[w1.length - 1], via: w1.slice(1, -1) }), r2 = routeOf({ a: w2[0], b: w2[w2.length - 1], via: w2.slice(1, -1) });
  const s1 = shareAt(r1, W(STOP_U, RN)), s2 = shareAt(r2, W(STOP_U, RF));
  // Gegenrichtung im selben Umlauf wie die Hinrichtung (traffic.ts plant die Autos über einen gemeinsamen Takt)
  const same = (v: number) => (v * r2.len) / r1.len;
  const vehicle = (kind: 'bus' | 'tram', w: P[], speed: number, phase: number, tint: Mat, stop?: number, pause = 0.1) =>
    acc.actors.push({ kind, a: w[0], b: w[w.length - 1], via: w.slice(1, -1), speed, phase, tint, pause, oneWay: true, stop, lift: kind === 'tram' ? 0.1 : 0 });
  if (tram) {
    // Gleise: auf der Hauptstraße im Gleisbett in der Mitte (außerhalb der Zubringer), auf Zubringern und Ringstraße in der Fahrbahn
    // Gleisbett und Schwellen nur, solange die Gleise gerade laufen; die Kurven zum Zubringer beginnen 6 m vor dem Knick
    // (in1 knickt bei ±(c + 1,3), in2 bei ±(c − 1,3)), dort trägt das dunkle Band unter den Schienen das Gleis
    for (const s of [-1, 1]) {
      const end = (k: number) => c + k * 1.3 + 6.4, a = s < 0 ? -L : end(1), b = s < 0 ? -end(1) : L;
      acc.box('pad', f, a, b, mid - 3.1, mid + 3.1, 0.07, 0.13);
      for (const [v, k] of [[mid - 1.5, 1], [mid + 1.5, -1]] as const) {
        const ua = s < 0 ? -L : end(k), ub = s < 0 ? -end(k) : L;
        for (let u = ua + 1; u < ub - 0.3; u += 2.6) acc.box('dark', f, u, u + 0.3, v - 1.1, v + 1.1, 0.13, 0.16);
      }
    }
    for (const w of [w1, w2]) { band(acc, 'dark', w, 1.05, 0.175); for (const o of [-0.72, 0.72]) band(acc, 'steel', offset(w, o), 0.06, 0.2); }
    // Oberleitung: Masten neben der Fahrbahn mit Auslegern, Fahrdraht über jedem Gleis
    for (let u = -ext + 6; u < ext - 6; u += 30) if (Math.abs(u) > 12 && Math.abs(u - STOP_U) > 16) {
      acc.box('steel', f, u - 0.1, u + 0.1, ring - 1.1, ring - 0.9, 0, 6.5); acc.box('steel', f, u - 0.06, u + 0.06, ring - 1, RF + 0.4, 6.2, 6.3);
    }
    for (const s of [-1, 1]) for (let v = ring + road + 8; v < road0 - 3; v += 28) {
      const uo = s * (c + 3.1); acc.box('steel', f, uo - 0.1, uo + 0.1, v - 0.1, v + 0.1, 0, 6.5);
      acc.box('steel', f, Math.min(uo, s * (c - 1.7)), Math.max(uo, s * (c - 1.7)), v - 0.05, v + 0.05, 6.2, 6.3);
    }
    for (let u = -L + 10; u < L; u += 32) if (Math.abs(u) > c + 4) { acc.box('steel', f, u - 0.1, u + 0.1, mid - 0.1, mid + 0.1, 0, 6.4); acc.box('steel', f, u - 0.06, u + 0.06, mid - 2.6, mid + 2.6, 6.2, 6.3); }
    for (const w of [w1, w2]) band(acc, 'dark', w, 0.025, 5.72);
    // Kurven zum Zubringer: Querverspannung (Wunsch Pascal 19.12.2026: der Fahrdraht schwebte über den Kurven frei und
    // wirkte von schräg oben wie eine Linie neben den Gleisen). Masten an den Gehwegecken, Spanndrähte zu den Kurvenpunkten.
    for (const s of [-1, 1]) {
      const poles: P[] = [[s * (c + 4.2), road0 - 0.5], [s * (c - 4.2), road0 - 0.5], [s * (c + 9), road1 + 1], [s * (c - 3), road1 + 1]];
      for (const [u, v] of poles) { acc.box('steel', f, u - 0.11, u + 0.11, v - 0.11, v + 0.11, 0, 7); acc.box('steel', f, u - 0.16, u + 0.16, v - 0.16, v + 0.16, 6.9, 7.05); }
      for (const way of [way1, way2]) {
        const bend = way.filter((p, i) => i > 0 && i < way.length - 1 && Math.abs(p[0] - s * c) < 12 && p[1] > road0 && p[1] < road1 && (() => {
          const a = way[i - 1], b = way[i + 1], t1 = Math.atan2(p[1] - a[1], p[0] - a[0]), t2 = Math.atan2(b[1] - p[1], b[0] - p[0]);
          return Math.abs(Math.atan2(Math.sin(t2 - t1), Math.cos(t2 - t1))) > 0.02;
        })());
        for (let i = 0; i < bend.length; i += 2) {
          const q = bend[i], near = poles.reduce((m, p) => Math.hypot(p[0] - q[0], p[1] - q[1]) < Math.hypot(m[0] - q[0], m[1] - q[1]) ? p : m);
          const A = W(near[0], near[1]), B = W(q[0], q[1]), l = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, nx = ((B[1] - A[1]) / l) * 0.025, ny = (-(B[0] - A[0]) / l) * 0.025;
          acc.quad('dark', [A[0] + nx, A[1] + ny, 6.8], [B[0] + nx, B[1] + ny, 5.74], [B[0] - nx, B[1] - ny, 5.74], [A[0] - nx, A[1] - ny, 6.8]); // Spanndraht, leicht fallend
        }
      }
    }
    // Bahnsteig-Dach über dem Halt: zweite Wartehalle auf dem Kap
    acc.box('roofDark', f, STOP_U - 15, STOP_U - 8, ring - 3.1, ring - 0.9, 2.7, 2.84);
    for (const u of [STOP_U - 14.6, STOP_U - 8.4]) acc.box('steel', f, u - 0.06, u + 0.06, ring - 2.8, ring - 2.68, 0.3, 2.7);
    // Richtung +u mit Halt vor dem Tor
    const t1 = { speed: 11, len: r1.len, phase: stopPhase(s1, 0.12), stop: s1, pause: 0.12 };
    vehicle('tram', w1, 11, t1.phase, 'adYellow', s1, 0.12);
    alight(t1, 5, [STOP_U, ring - 1.4], 22, toGate, 500, 0, 0, viaGate);
    waiting(4, STOP_U - 13, STOP_U + 10, ring - 1.6, 400, 0.3, 1);
    // Richtung −u: ohne Kombiticket fährt sie durch, ab Stufe 3 hält sie am Bahnsteig gegenüber
    if (level >= 3) {
      acc.box('curb', f, STOP_U - 15, STOP_U + 15, ring + road, ring + road + 3, 0.02, 0.3);
      acc.box('adWhite', f, STOP_U - 15, STOP_U + 15, ring + road + 0.15, ring + road + 0.45, 0.3, 0.32);
      acc.box('glassClear', f, STOP_U - 6, STOP_U + 6, ring + road + 2.65, ring + road + 2.75, 0.45, 2.5); acc.box('roofDark', f, STOP_U - 6.4, STOP_U + 6.4, ring + road + 0.9, ring + road + 3.1, 2.7, 2.84);
      for (const u of [STOP_U - 6, STOP_U + 6]) acc.box('steel', f, u - 0.06, u + 0.06, ring + road + 2.63, ring + road + 2.75, 0.3, 2.7);
      // Fußgängerüberweg zum Tor
      zebra(-7);
      const t2 = { speed: same(11), len: r2.len, phase: stopPhase(s2, 0.12) + 0.45, stop: s2, pause: 0.12 };
      vehicle('tram', w2, t2.speed, t2.phase, 'adYellow', s2, 0.12);
      alight(t2, 4, [STOP_U, ring + road + 1.4], 22, toGate, 600, 0, 0, (k) => [[-7, ring + road + 1.2], [-7, ring - 0.6], ...viaGate(k)]);
      waiting(3, STOP_U - 6, STOP_U + 6, ring + road + 1.6, 450, 0.3, -1);
    } else vehicle('tram', w2, same(11), 0.55, 'adYellow');
  } else if (level >= 1) {
    // Sonderbusse: halten auf der Fahrbahn vor dem Tor, Gegenrichtung fährt durch
    const n = Math.min(2, level + 1);
    for (let i = 0; i < n; i++) {
      const ph = stopPhase(s1, 0.1) + i / n, bv = { speed: 9, len: r1.len, phase: ph, stop: s1, pause: 0.1 };
      vehicle('bus', w1, 9, ph, i % 2 ? 'plaster' : 'adBlue', s1, 0.1);
      alight(bv, 4, [STOP_U, ring - 1.4], 8, toGate, 100 + i * 50, 0, 0, viaGate);
    }
    waiting(3, STOP_U - 6, STOP_U + 4, ring - 1.6, 300, 0.3, 1);
    vehicle('bus', w2, same(9), 0.3, 'adBlue');
  }

  if (level >= 3) { // U-Bahn (Wunsch Pascal): Treppenabgang am Haltestellenplatz mit Glasdach und blauer Säule; alle paar Minuten kommt ein Schwung Leute herauf
    const u0 = STOP_PLAZA.u0 + 2, u1 = u0 + 7, s0 = ring - STOP_PLAZA.depth + 0.6, s1 = ring - 1.2; // Treppe fällt zum Zaun hin ab, offen zur Straße
    acc.box('dark', f, u0, u1, s0, s1, 0.03, 0.13);
    for (let i = 0; i < 6; i++) acc.box('concrete', f, u0 + 0.3, u1 - 0.3, s0 + 0.2 + i * 0.75, s0 + 0.9 + i * 0.75, 0.09, 0.2 + i * 0.15);
    acc.box('concrete', f, u0 - 0.3, u0, s0 - 0.3, s1, 0, 1.05); acc.box('concrete', f, u1, u1 + 0.3, s0 - 0.3, s1, 0, 1.05); acc.box('concrete', f, u0 - 0.3, u1 + 0.3, s0 - 0.3, s0, 0, 1.05);
    for (const u of [u0 - 0.15, u1 + 0.15]) for (const v of [s0 - 0.1, s1 - 0.2]) acc.box('steel', f, u - 0.08, u + 0.08, v - 0.08, v + 0.08, 1.05, 3);
    acc.box('glassClear', f, u0 - 0.6, u1 + 0.6, s0 - 0.5, s1 + 0.3, 3, 3.08); acc.box('steel', f, u0 - 0.6, u1 + 0.6, s1 + 0.15, s1 + 0.3, 2.9, 3.14);
    acc.box('adBlue', f, u1 + 1.4, u1 + 1.9, s1 - 0.5, s1, 0, 4.4); acc.box('adWhite', f, u1 + 1.25, u1 + 2.05, s1 - 0.65, s1 + 0.15, 3.3, 4.1);
    const sub = { speed: 12, len: 2 * L, phase: 0.2, stop: 0.5, pause: 0.1 };
    alight(sub, 7, [(u0 + u1) / 2, s1 + 0.3], u1 - u0 - 2, toGate, 700, 0, 4, (k) => [[(u0 + u1) / 2 + 4, ring - 1.8 - hash(k + 8) * 1.5], ...viaGate(k)]);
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
    // Empfangsgebäude vor dem Damm (stand früher halb im Damm): zwei Geschosse, Glashalle in der Mitte mit Vordach,
    // Fensterband oben, Schriftzug; dahinter Platz bis zum Böschungsfuß. Vorplatz zwischen Gehweg und Gebäude.
    const b0 = road1 + 4, b1 = road1 + 8.8, H = 6.4;
    acc.box('pad', f, -40, 30, road1 + 2, b0, 0.02, 0.1); acc.box('pad', f, 6.5, 17.5, b0, d0 - 7.6, 0.02, 0.1); // Vorplatz, Weg zur Treppe
    acc.box('plaster', f, -32, -20, b0, b1, 0, H); acc.box('plaster', f, -8, 2, b0, b1, 0, H);
    acc.box('concrete', f, -32.3, 2.3, b0 - 0.3, b1 + 0.3, H, H + 0.35);
    acc.box('glass', f, -20, -8, b0 + 0.4, b1, 0, H - 0.4); acc.box('steel', f, -20, -8, b0 + 0.3, b0 + 0.45, H - 0.45, H);
    for (let u = -18; u < -8; u += 2.4) acc.box('steel', f, u - 0.06, u + 0.06, b0 + 0.3, b0 + 0.42, 0, H - 0.4);
    acc.box('roofDark', f, -21, -7, b0 - 2.4, b0, 3.1, 3.3);
    for (const u of [-20.6, -7.4]) acc.box('steel', f, u - 0.08, u + 0.08, b0 - 2.2, b0 - 2.04, 0, 3.1);
    for (const [a, b] of [[-31, -21], [-7, 1]] as const) {
      for (let u = a + 0.4; u < b - 1; u += 2.2) { acc.box('glass', f, u, u + 1.5, b0 - 0.05, b0, 3.7, 5.4); if (u + 1.5 < -6.6 || u > -4.5) acc.box('glass', f, u, u + 1.5, b0 - 0.05, b0, 0.9, 2.6); } // unten nicht über der Seitentür
    }
    acc.box('dark', f, -6.4, -4.6, b0 - 0.06, b0, 0, 2.4); // Seitentür
    acc.box('adBlue', f, -19.5, -8.5, b0 - 0.12, b0 - 0.02, H - 1.25, H - 0.45);
    letters(acc, { x: f.x + f.nx * b0, y: f.y + f.ny * b0, nx: f.nx, ny: f.ny }, 'BAHNHOF', -14, H - 1.1, 0.5, 0.14, 'adWhite', 10);
    // Uhr am Pfosten neben dem Eingang
    acc.box('steel', f, -23.1, -22.9, b0 - 1.5, b0 - 1.3, 0, 3.4); acc.box('adWhite', f, -23.5, -22.5, b0 - 1.62, b0 - 1.18, 3.0, 3.8);
  }
  // Züge: ohne Bahnhof fahren sie durch (lange Strecke, selten), mit Bahnhof hält einer am Bahnsteig
  // je Gleis eine Richtung: Gleis am Bahnsteig −u (hält dort), das andere +u
  const far = L + 560;
  if (level >= 4) {
    const tr = { speed: 24, len: 2 * far, phase: stopPhase(0.5, 0.18), stop: 0.5, pause: 0.18 };
    acc.actors.push({ kind: 'train', a: W(far, tv[0]), b: W(-far, tv[0]), speed: 24, phase: tr.phase, tint: 'adRed', pause: 0.18, lift: h + 0.26, oneWay: true, stop: 0.5 });
    // vom Zug über den Bahnsteig zur Treppe, unten über den Vorplatz zur Straße
    alight(tr, 6, [0, d0 + 2.2], 50, (k) => [9.5 + hash(k + 4) * 5, d0 - 0.7], 700, h + 0.9);
    alight(tr, 6, [12, d0 - 8.6], 5, (k) => [-34 + hash(k + 4) * 58, road1 + 2.4 + hash(k + 5) * 1.2], 800, 0, 26, (k) => [[11 + hash(k + 6) * 2, road1 + 3]]);
    waiting(4, -40, 40, d0 + 0.3, 900, h + 0.9, 1);
  }
  acc.actors.push({ kind: 'train', a: W(-far, tv[1]), b: W(far, tv[1]), speed: 30, phase: 0.6, tint: level >= 4 ? 'plaster' : 'adRed', lift: h + 0.26, oneWay: true });

  // Fußweg vom Stadion-Bahnhof zum Tor (Pascal 17.12.2026): Unterführung unter der Hauptstraße am westlichen Zubringer,
  // Gehweg am Zubringer hinauf, an der Ringstraße entlang bis zum Überweg vor dem Platz, Schilder an jeder Abzweigung
  if (level >= 4) {
    const ZU = -44, sw = -c + 3.5, sv = road1 + 3.7, nv = road0 - 3.7;
    // Wege: Pflaster vom Bahnhof zur Unterführung, Gehweg am Zubringer (stadionseitig), Überweg über die Ringstraße
    acc.box('pad', f, -c + 18, 16, road1 + 2, road1 + 3.2, 0.02, 0.1);
    acc.box('curb', f, -c + 2.6, -c + 4.4, ring + road, road0 - 2, 0.02, 0.16);
    zebra(ZU);
    // Treppenhäuser der Unterführung: Betonwände, Glasdach, blaues Band; offen zum Weg, die Treppe liegt im Haus
    const house = (uOpen: number, uBack: number, vc: number) => {
      const a = Math.min(uOpen, uBack), b = Math.max(uOpen, uBack), back = uBack > uOpen ? b : a;
      acc.box('dark', f, a, b, vc - 1.6, vc + 1.6, 0.02, 0.1);
      for (const v of [vc - 1.8, vc + 1.6]) acc.box('concrete', f, a, b, v, v + 0.2, 0, 2.5);
      acc.box('concrete', f, back - 0.2, back + 0.2, vc - 1.8, vc + 1.8, 0, 2.5);
      for (let i = 0; i < 6; i++) { const u = uOpen + Math.sign(uBack - uOpen) * (1.4 + i * 0.9); acc.box('steel', f, u - 0.05, u + 0.05, vc - 1.5, vc + 1.5, 0.1, 0.12); } // Stufenkanten
      acc.box('glassClear', f, a - 0.4, b + 0.4, vc - 2.1, vc + 2.1, 2.5, 2.6);
      acc.box('adBlue', f, a - 0.4, b + 0.4, vc - 2.15, vc - 2.05, 2.2, 2.6); acc.box('adBlue', f, a - 0.4, b + 0.4, vc + 2.05, vc + 2.15, 2.2, 2.6);
      acc.box('adWhite', f, uOpen - 0.06, uOpen + 0.06, vc - 1.2, vc + 1.2, 2.25, 2.45);
    };
    house(-c + 18.5, -c + 11.5, sv);
    house(-c + 4.8, -c + 11.8, nv);
    // Wegweiser: blaue Tafel mit weißem Pfeil am Mast; `along` = Tafel quer zu u (Weg entlang u) oder quer zu v, `dir` = Pfeil in ±Richtung
    const sign = (u: number, v: number, alongU: boolean, dir: 1 | -1) => {
      acc.box('steel', f, u - 0.05, u + 0.05, v - 0.05, v + 0.05, 0, 2.85);
      if (alongU) acc.box('adBlue', f, u - 0.7, u + 0.7, v - 0.04, v + 0.04, 2.3, 2.8); else acc.box('adBlue', f, u - 0.04, u + 0.04, v - 0.7, v + 0.7, 2.3, 2.8);
      for (const o of [-0.05, 0.05]) {
        const Q = (s: number, z: number): [number, number, number] => { const [x, y] = alongU ? W(u + dir * s, v + o) : W(u + o, v + dir * s); return [x, y, z]; };
        acc.quad('adWhite', Q(-0.5, 2.5), Q(0.15, 2.5), Q(0.15, 2.6), Q(-0.5, 2.6));
        acc.tri('adWhite', Q(0.1, 2.38), Q(0.5, 2.55), Q(0.1, 2.72));
        acc.tri('adWhite', Q(0.1, 2.72), Q(0.5, 2.55), Q(0.1, 2.38));
        acc.quad('adWhite', Q(-0.5, 2.5), Q(-0.5, 2.6), Q(0.15, 2.6), Q(0.15, 2.5));
      }
    };
    sign(14.5, road1 + 2.7, true, -1);
    sign(-c + 20.5, road1 + 2.4, true, -1);
    sign(-c + 2.9, road0 - 6.5, false, -1);
    sign(-c + 6, ring + road + 1.4, true, 1);
    sign(ZU - 2.8, ring + road + 1.4, false, -1);
    // Fußgänger: Gruppe vom Bahnhof zur Unterführung (A), aus dem nördlichen Treppenhaus über den Überweg zum Tor (B).
    // Alle im Umlauf der Bahn (n · P); der Zeitpunkt der Gruppe wird so gewählt, dass auf dem Überweg nie eine Bahn fährt.
    const P = r1.len / 11, n = day.busy ? 12 : 6;
    const crew = Array.from({ length: n }, (_, j) => {
      const k = 1200 + j * 5.3, sp = 1.3 + hash(k + 1) * 0.2, lane = (hash(k + 2) - 0.5) * 1.2;
      const A: P[] = [[12 + (hash(k) - 0.5) * 3, d0 - 8.6], [12, road1 + 2.6 + lane * 0.3], [-c + 20, road1 + 2.6 + lane * 0.3], [-c + 18.5, sv + lane], [-c + 13, sv + lane]];
      const B: P[] = [[-c + 10.5, nv + lane], [-c + 4.8, nv + lane], [sw, road0 - 5.4], [sw + lane * 0.4, ring + road + 0.9], [ZU, ring + road + 0.9 + lane * 0.3], [ZU + lane, ring - 1.2], [-9, ring - 1.2 - lane * 0.3], ...viaGate(k), toGate(k)];
      const rA = routeOf({ a: W(...A[0]), b: W(...A[A.length - 1]), via: A.slice(1, -1).map((p) => W(...p)) });
      const rB = routeOf({ a: W(...B[0]), b: W(...B[B.length - 1]), via: B.slice(1, -1).map((p) => W(...p)) });
      return { k, sp, A, B, rA, rB, delay: j * 2.2 + hash(k + 3) * 1.5, tA: rA.len / sp, tB: rB.len / sp };
    });
    const T = P * Math.ceil(Math.max(...crew.map((w) => Math.max(w.tA, w.tB))) / (0.9 * P));
    const R: Ring = { hx: ext - ring - road, hy: f.y, ring, road };
    const dt = 0.25, plan = schedule(acc.actors, R, T, dt);
    const tunnel = 16, phis = Array.from({ length: 120 }, (_, i) => i / 120);
    const phi = freePhase(plan, dt, phis, (t, ph) => {
      const out: Pt[] = [];
      for (const w of crew) {
        const local = (((t - ph * T - w.delay - w.tA - tunnel) % T) + T) % T;
        if (local < w.tB) { const p = pointAt(w.rB, local * w.sp); if (onRing(R, p[0], p[1])) out.push([p[0], p[1], 0.5]); }
      }
      return out;
    }, 1.2) ?? 0;
    const frac = (x: number) => x - Math.floor(x);
    for (const w of crew) {
      const sA = phi * T + w.delay, sB = sA + w.tA + tunnel;
      const person = (pts: P[], start: number, dur: number) => acc.actors.push({ kind: 'person', a: W(...pts[0]), b: W(...pts[pts.length - 1]), via: pts.slice(1, -1).map((p) => W(...p)), speed: w.sp, phase: hash(w.k + 3), ...look(w.k),
        ride: { rate: 1 / T, phase: frac(0.02 - start / T), from: 0.02, to: 0.02 + dur / T } });
      person(w.A, sA, w.tA); person(w.B, sB, w.tB);
    }
  }
}
