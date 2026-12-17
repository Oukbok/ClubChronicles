// =============================================================================
// STADION IN 3D – NACHBARSCHAFT AUS DER GELÄNDE-KARTE (Plan „Ein Gelände für
// alles“, Etappe 2). Jedes der 28 Grundstücke (engine/landMap.ts) wird nach
// seiner Art gezeichnet: Wald, Brachland, Kleingärten, Wohnhäuser, Gewerbe,
// Wohnblock. Eigene Grundstücke zeigen ihren Zustand: Räumung/Rodung als
// Baustelle (Fortschritt), stehender Wald mit Grenzpfählen, Bauland, bebaut.
// Fest je Grundstück (hash): jedes Öffnen zeigt dasselbe Bild. Keine echten Orte.
// Läuft ohne DOM und ohne engine-Import (die Seite reicht `PlotView` herein).
// =============================================================================
import { Acc, V } from './acc';
import type { Frame } from './layout';
import type { Mat } from './palette';
import { blob, hash, tree } from './plants';
import { carAt, house, tower } from './houses';
import { allotment, blockGreen, flowerBed } from './gardens';
import { buildCampus, CampusSite } from './campus';
import { buildTrade } from './trade';

export type PlotKind = 'wald' | 'brache' | 'garten' | 'haeuser' | 'gewerbe' | 'wohnblock';
export type PlotState = 'foreign' | 'clearing' | 'wood' | 'ready' | 'built' | 'building' | 'rental';
export interface PlotView {
  id: string;
  /** Seite: 0 Süd, 1 Nord, 2 West, 3 Ost (wie land.ts). */
  side: number;
  /** Lage entlang der Seite als Anteil (−1 … 1) und Abstand von der Ringstraße in Metern. */
  u0: number; u1: number; v0: number; v1: number;
  kind: PlotKind;
  state: PlotState;
  /** Fortschritt der Räumung bzw. des Baus 0–1 (`clearing`, `building`, Baustelle der Stadt). */
  progress?: number;
  /** Die Stadt baut hier gerade (engine/landCity.ts): Baustelle statt der heutigen Bebauung, Ziel der Bauarbeiten. */
  works?: PlotKind;
  /** Baujahr eines Neubaus (Stadt oder eigenes Mietobjekt): Häuser, Block, Halle in der Bauart dieses Jahres. */
  built?: number;
  /** Einrichtungen auf dem Grundstück (nur `built`) und seine Größe in Parzellen. */
  sites?: CampusSite[]; size?: number;
}

const world = (f: Frame, u: number, v: number): [number, number] => [f.x + f.nx * v - f.ny * u, f.y + f.ny * v + f.nx * u];
/** Rahmen eines Grundstücks: Ursprung vorn in der Mitte, u ∈ [−w, w], v ∈ [0, d]. */
interface Lot { f: Frame; w: number; d: number; k: number; /** Abstand bis zur Fahrbahn der Hauptstraße vorn/hinten */ front?: number; back?: number; /** Baujahr eines Neubaus */ built?: number }
/** Lage eines Grundstücks im Modell (für Anklicken und Markierung): Rahmen vorn in der Mitte, halbe Breite, Tiefe. */
export interface PlotRect { id: string; f: Frame; w: number; d: number }
/** Grundstück unter einem Punkt (Spiel-Koordinaten). */
export function plotAt(rects: PlotRect[], x: number, y: number): string | null {
  for (const r of rects) {
    const dx = x - r.f.x, dy = y - r.f.y, v = dx * r.f.nx + dy * r.f.ny, u = -dx * r.f.ny + dy * r.f.nx;
    if (Math.abs(u) <= r.w && v >= 0 && v <= r.d) return r.id;
  }
  return null;
}

function fenceRing(acc: Acc, l: Lot, m: Mat, h: number, step = 4) {
  const { f, w, d } = l;
  for (const z of [h * 0.45, h - 0.1]) {
    acc.box(m, f, -w, w, -0.04, 0.04, z, z + 0.1); acc.box(m, f, -w, w, d - 0.04, d + 0.04, z, z + 0.1);
    acc.box(m, f, -w - 0.04, -w + 0.04, 0, d, z, z + 0.1); acc.box(m, f, w - 0.04, w + 0.04, 0, d, z, z + 0.1);
  }
  for (let u = -w; u <= w + 0.01; u += step) for (const v of [0, d]) acc.box('steel', f, u - 0.06, u + 0.06, v - 0.06, v + 0.06, 0, h + 0.1);
  for (let v = step; v < d; v += step) for (const u of [-w, w]) acc.box('steel', f, u - 0.06, u + 0.06, v - 0.06, v + 0.06, 0, h + 0.1);
}

/** Wald: dichter Bestand; `keep` = Anteil, der noch steht (Rodung von vorn nach hinten). */
function wood(acc: Acc, l: Lot, keep = 1) {
  const { f, w, d, k } = l;
  // Waldboden ohne gerade Kante: unregelmäßige Flecken statt eines Rechtecks
  for (let i = 0; i < 6; i++) patch(acc, 'bank', f, (i % 3 - 1) * w * 0.62, d * (i < 3 ? 0.3 : 0.72), w * 0.42, d * 0.36, k + i * 19, 0.03 + i * 0.002);
  for (let u = -w + 4, i = 0; u < w - 3; u += 8.5) for (let v = 4; v < d - 3; v += 8.5, i++) {
    const [x, y] = world(f, u + (hash(k + i) - 0.5) * 6, v + (hash(k + i + 0.5) - 0.5) * 6);
    if (v / d >= 1 - keep) tree(acc, x, y, 0.85 + hash(k + i * 1.7) * 0.75);
    else if (hash(k + i * 2.3) < 0.6) acc.beam('trunk', [x, y, 0], [x, y, 0.45], 0.7); // Stumpf
  }
  // Unterholz am Rand
  for (let i = 0; i < 10; i++) {
    const [x, y] = world(f, (hash(k + i * 5.1) * 2 - 1) * (w - 2), hash(k + i * 6.3) < 0.5 ? 1.5 : d - 1.5);
    if (keep > 0.5) blob(acc, 'hedge', [x, y, 0.8], 1.7, 1.1, k + i);
  }
}

/** Unregelmäßiger flacher Fleck (kein Rechteck): Fächer aus 11 Punkten mit zufälligem Radius. */
function patch(acc: Acc, m: Mat, f: Frame, u: number, v: number, ru: number, rv: number, k: number, z: number) {
  const n = 11, c = world3(f, u, v, z), pts: V[] = [];
  for (let i = 0; i < n; i++) { const t = (i / n) * Math.PI * 2, q = 0.62 + hash(k + i * 1.37) * 0.5; pts.push(world3(f, u + Math.cos(t) * ru * q, v + Math.sin(t) * rv * q, z)); }
  for (let i = 0; i < n; i++) { const p0 = pts[i], p1 = pts[(i + 1) % n]; acc.tri(m, c, p0, p1); acc.tri(m, c, p1, p0); }
}

/** Brachland: verwilderte Wiese ohne gerade Kanten – kahle Stellen und Kies in freien Formen, Gestrüpp, Pionierbäume, Steine. */
function waste(acc: Acc, l: Lot) {
  const { f, w, d, k } = l;
  // kein eigener Boden: die Wiese geht ohne Kante in die Umgebung über
  // kahle Stellen in freier Form, darum herum hohes Gras und Kraut (niedrige Büschel statt Flächen)
  for (let i = 0; i < 6; i++) {
    const u = (hash(k + i) * 2 - 1) * (w - 7), v = 5 + hash(k + i + 9) * (d - 10), r = 2 + hash(k + i + 3) * 3;
    if (i % 2 === 0) {
      patch(acc, i === 2 ? 'sand' : 'earth', f, u, v, r, r * 0.65, k + i * 13, 0.05);
      for (let j = 0; j < 3; j++) { const [x, y] = world(f, u + (hash(k + i + j) - 0.5) * r, v + (hash(k + i + j + 4) - 0.5) * r * 0.6); blob(acc, 'concrete', [x, y, 0.08], 0.3 + hash(k + j) * 0.35, 0.2, k + i * 5 + j); }
    }
    for (let j = 0; j < 9; j++) {
      const t = hash(k + i * 3 + j * 1.7) * Math.PI * 2, q = r * (i % 2 ? 0.2 + hash(k + j + i) * 1.3 : 1.05 + hash(k + j + i) * 0.6);
      const [x, y] = world(f, u + Math.cos(t) * q * 1.3, v + Math.sin(t) * q);
      blob(acc, j % 3 ? 'treeLight' : 'hedge', [x, y, 0.15], 0.7 + hash(k + i + j * 2.3) * 0.7, 0.35 + hash(k + j) * 0.25, k + i * 31 + j);
    }
  }
  // Gestrüpp in Gruppen, dazwischen Pionierbäume (Birken, Weiden)
  for (let g = 0; g < 10; g++) {
    const gu = (hash(k + g * 3.3) * 2 - 1) * (w - 4), gv = 3 + hash(k + g * 4.1) * (d - 6);
    for (let j = 0; j < 3 + (g % 3); j++) { const [x, y] = world(f, gu + (hash(k + g * 7 + j) - 0.5) * 6, gv + (hash(k + g * 9 + j) - 0.5) * 5); blob(acc, j % 3 ? 'hedge' : 'treeLight', [x, y, 0.55], 1.1 + hash(k + g + j) * 1.3, 0.8 + hash(k + j) * 0.4, k + g * 11 + j); }
    if (hash(k + g * 5.7) < 0.7) { const [x, y] = world(f, gu + 2, gv + 1); tree(acc, x, y, 0.55 + hash(k + g) * 0.4); }
  }
  // einzelne Grasbüschel über die ganze Fläche
  for (let i = 0; i < 28; i++) { const [x, y] = world(f, (hash(k + i * 2.71) * 2 - 1) * (w - 2), 2 + hash(k + i * 3.19) * (d - 4)); blob(acc, i % 4 ? 'treeLight' : 'hedge', [x, y, 0.12], 0.6 + hash(k + i * 1.9) * 0.6, 0.3 + hash(k + i) * 0.2, k + i * 41); }
  // zur Straße kein Zaun, sondern ein lockerer Saum aus Büschen
  for (let u = -w + 2; u < w - 2; u += 2.4) if (Math.sin(u * 0.21 + k) + hash(k + u * 1.3) * 0.8 > 0.75) { const [x, y] = world(f, u + (hash(k + u) - 0.5) * 2, 1.2 + hash(k + u * 2) * 2.5); blob(acc, hash(k + u * 5) < 0.7 ? 'hedge' : 'treeLight', [x, y, 0.5], 0.8 + hash(k + u * 3) * 1.1, 0.6 + hash(k + u * 4) * 0.5, k + u * 17); }
}

/**
 * Kleingartenkolonie (Wunsch Pascal 17.12.2026: „Die Kleingärten müssen schöner aussehen“): keine langen
 * Streifen mehr, sondern echte Parzellen von etwa 12 × 25 m, Rücken an Rücken in Doppelreihen, davor je ein
 * Gartenweg aus Kies. Ein gepflasterter Hauptweg führt vom Tor an der Straße quer durch die Anlage; neben
 * dem Tor liegt der Vereinsplatz mit Vereinsheim, Festwiese, Spielplatz und Fahnenmast. Außen eine hohe Hecke.
 */
function allotments(acc: Acc, l: Lot) {
  const { f, w, d, k } = l;
  acc.box('lawn', f, -w, w, 0, d, 0, 0.05);
  const P = 2.6, D = d - 1.7, n = Math.max(1, Math.round((D - P) / (2 * 25 + P))), G = (D - (n + 1) * P) / (2 * n);
  const pathV = (b: number) => 1 + b * (2 * G + P);
  const mainU = w > 45 ? (hash(k + 3) - 0.5) * w * 0.4 : (hash(k + 3) < 0.5 ? -1 : 1) * (w - 6), MW = 2.2; // halbe Breite des Hauptwegs
  // Außenhecke mit Lücke am Tor
  for (const [a, b] of [[-w, mainU - MW - 1.5], [mainU + MW + 1.5, w]] as const) if (b - a > 0.5) acc.box('hedge', f, a, b, 0.2, 0.9, 0, 1.7);
  acc.box('hedge', f, -w, w, d - 0.7, d, 0, 1.7);
  for (const u of [-w, w - 0.7]) acc.box('hedge', f, u, u + 0.7, 0.2, d, 0, 1.7);
  // Tor: zwei Pfeiler, Bogen mit Schild in Vereinsfarbe
  for (const du of [-MW - 1.2, MW + 0.6]) acc.box('brick', f, mainU + du, mainU + du + 0.6, 0.2, 0.8, 0, 2.4);
  acc.box('bench', f, mainU - MW - 1.2, mainU + MW + 1.2, 0.3, 0.7, 2.4, 2.75);
  acc.box('awning', f, mainU - 1.8, mainU + 1.8, 0.22, 0.3, 2.45, 3.15);
  acc.box('paved', f, mainU - MW, mainU + MW, -(l.front ?? 0), d - 0.7, 0.05, 0.1); // Hauptweg, vorn bis an die Fahrbahn
  // Gartenwege vor jeder Doppelreihe (Kies), die erste läuft innen an der Straßenhecke entlang
  for (let b = 0; b <= n; b++) acc.box('gravel', f, -w + 0.7, w - 0.7, pathV(b), pathV(b) + P, 0.05, 0.08);
  // Parzellen: links und rechts des Hauptwegs, Breite 11–14 m
  const rows: [number, number][] = [[-w + 0.9, mainU - MW - 0.2], [mainU + MW + 0.2, w - 0.9]].filter(([a, b]) => b - a > 9) as [number, number][];
  // Vereinsplatz: vorderste Reihe neben dem Tor (auf der breiteren Seite)
  const club = rows.length > 1 && rows[0][1] - rows[0][0] > rows[1][1] - rows[1][0] ? 0 : rows.length - 1;
  const CW = Math.min(30, (rows[club][1] - rows[club][0]) * 0.45);
  for (let b = 0; b < n; b++) for (const back of [0, 1]) {
    const v0 = pathV(b) + P + (back ? G : 0), v1 = v0 + G;
    rows.forEach(([r0, r1], ri) => {
      let a = r0, b1 = r1;
      if (b === 0 && !back && ri === club) {
        const left = club === 0 ? r1 - CW : r0;
        clubYard(acc, f, left, left + CW, v0, v1, k);
        if (club === 0) b1 = left - 0.3; else a = left + CW + 0.3;
      }
      const cnt = Math.max(1, Math.round((b1 - a) / 12.5)), pw = (b1 - a) / cnt;
      for (let i = 0; i < cnt; i++) {
        const s = k + b * 977 + back * 500 + ri * 233 + i * 11;
        allotment(acc, f, a + i * pw, pw, back ? v1 : v0, back ? v0 : v1, s, i === cnt - 1);
      }
    });
  }
}

/** Vereinsplatz der Kolonie: Vereinsheim mit Terrasse und Bierbänken, Festwiese, Spielplatz, Fahnenmast, Schaukasten. */
function clubYard(acc: Acc, f: Frame, u0: number, u1: number, v0: number, v1: number, k: number) {
  const um = (u0 + u1) / 2, hv0 = v0 + 9, hv1 = Math.min(v1 - 2, hv0 + 7), hw = Math.min(6, (u1 - u0) / 2 - 2);
  acc.box('house', f, um - hw, um + hw, hv0, hv1, 0, 3.1);
  gableRoof(acc, 'tile', 'house', f, um - hw, um + hw, hv0, hv1, 3.1, 1.6);
  for (const du of [-hw * 0.55, hw * 0.55]) { acc.box('glass', f, um + du - 0.7, um + du + 0.7, hv0 - 0.05, hv0, 1, 2.2); acc.box('curb', f, um + du - 0.8, um + du + 0.8, hv0 - 0.12, hv0 - 0.05, 0.95, 1.02); }
  acc.box('dark', f, um - 0.55, um + 0.55, hv0 - 0.05, hv0, 0, 2.1);
  // Terrasse mit Bierbänken und Schirmen
  acc.box('paved', f, um - hw, um + hw, hv0 - 6, hv0, 0.05, 0.1);
  for (let i = 0; i < 2; i++) {
    const tu = um - hw * 0.5 + i * hw, tv = hv0 - 3.2;
    acc.box('bench', f, tu - 1.1, tu + 1.1, tv - 0.3, tv + 0.3, 0.72, 0.78);
    for (const dv of [-0.65, 0.65]) acc.box('bench', f, tu - 1.1, tu + 1.1, tv + dv - 0.13, tv + dv + 0.13, 0.42, 0.47);
    const [x, y] = world(f, tu, tv); acc.beam('trunk', [x, y, 0.1], [x, y, 2.4], 0.05);
    for (let j = 0; j < 8; j++) { const a = (j / 8) * 6.283, c = ((j + 1) / 8) * 6.283; acc.tri('awning', [x + Math.cos(a) * 1.4, y + Math.sin(a) * 1.4, 2.05], [x + Math.cos(c) * 1.4, y + Math.sin(c) * 1.4, 2.05], [x, y, 2.5]); }
  }
  // Spielplatz: Sandkasten, Schaukel
  const pu = u0 + 3, pv = v0 + 2.5;
  acc.box('bench', f, pu, pu + 4, pv, pv + 4, 0.04, 0.3); acc.box('sand', f, pu + 0.15, pu + 3.85, pv + 0.15, pv + 3.85, 0.2, 0.32);
  const su = u1 - 6;
  for (const du of [0, 3.4]) { acc.box('trunk', f, su + du, su + du + 0.15, pv + 0.6, pv + 0.75, 0, 2.3); acc.box('trunk', f, su + du, su + du + 0.15, pv + 2.6, pv + 2.75, 0, 2.3); }
  acc.box('trunk', f, su, su + 3.55, pv + 0.6, pv + 2.75, 2.3, 2.42);
  acc.box('dark', f, su + 1.3, su + 2.2, pv + 1.4, pv + 1.95, 0.45, 0.52);
  // Fahnenmast und Schaukasten am Weg, Rosenbeet vor dem Haus, Bäume am Rand
  const [fx, fy] = world(f, u0 + 1.5, v0 + 1.2); acc.beam('steel', [fx, fy, 0], [fx, fy, 7], 0.07); acc.box('awning', f, u0 + 1.55, u0 + 2.9, v0 + 1.17, v0 + 1.23, 5.9, 6.8);
  acc.box('trunk', f, um + hw + 0.5, um + hw + 2.3, v0 + 1, v0 + 1.15, 0, 1.9); acc.box('glass', f, um + hw + 0.6, um + hw + 2.2, v0 + 0.97, v0 + 1, 1, 1.8);
  flowerBed(acc, f, um - hw, um + hw, hv0 - 6.9, hv0 - 6.2, k + 5);
  for (let i = 0; i < 3; i++) { const [x, y] = world(f, u0 + 2 + i * ((u1 - u0 - 4) / 2), v1 - 2); tree(acc, x, y, 0.5 + hash(k + i) * 0.2, { id: 'linden' }); }
}
const P3 = (f: Frame, u: number, v: number, z: number): V => { const [x, y] = world(f, u, v); return [x, y, z]; };
/** Satteldach mit First entlang u. */
function gableRoof(acc: Acc, m: Mat, wall: Mat, f: Frame, u0: number, u1: number, v0: number, v1: number, z: number, h: number, o = 0.4) {
  const vm = (v0 + v1) / 2;
  acc.quad(m, P3(f, u0 - o, v0 - o, z - 0.15), P3(f, u1 + o, v0 - o, z - 0.15), P3(f, u1 + o, vm, z + h), P3(f, u0 - o, vm, z + h));
  acc.quad(m, P3(f, u0 - o, v1 + o, z - 0.15), P3(f, u1 + o, v1 + o, z - 0.15), P3(f, u1 + o, vm, z + h), P3(f, u0 - o, vm, z + h));
  acc.tri(wall, P3(f, u0, v0, z), P3(f, u0, v1, z), P3(f, u0, vm, z + h));
  acc.tri(wall, P3(f, u1, v0, z), P3(f, u1, v1, z), P3(f, u1, vm, z + h));
}

/** Straße wie die Hauptstraßen: 6 m Fahrbahn mit Mittelstrichen, Gehwege 1,8 m. Läuft entlang u (along=true) oder v. */
function street(acc: Acc, f: Frame, along: boolean, a0: number, a1: number, c: number, gaps: [number, number][] = []) {
  const box = (m: Mat, p0: number, p1: number, q0: number, q1: number, z0: number, z1: number) => along ? acc.box(m, f, p0, p1, q0, q1, z0, z1) : acc.box(m, f, q0, q1, p0, p1, z0, z1);
  box('curb', a0, a1, c - 4.8, c - 3, 0.02, 0.16); box('curb', a0, a1, c + 3, c + 4.8, 0.02, 0.16);
  box('road', a0, a1, c - 3, c + 3, 0.02, 0.17);
  for (let p = a0 + 2; p < a1 - 3.2; p += 8) if (gaps.every(([g0, g1]) => p + 3.2 < g0 || p > g1)) box('mark', p, p + 3.2, c - 0.08, c + 0.08, 0.17, 0.19);
}

function homes(acc: Acc, l: Lot, year?: number) {
  const { f, w, d, k } = l;
  acc.box('lawn', f, -w, w, 0, d, 0, 0.05);
  // Wunsch Pascal 15.12.2026: keine Schlauchgärten. Die Tiefe wird in Blöcke aus zwei Hausreihen (Rücken an
  // Rücken, Gärten je ≈ 25 m) geteilt, dazwischen Wohnstraßen; die äußeren Reihen schauen zur Ringstraße bzw. zur
  // hinteren Straße. Parzellen 13–20 m breit, ab und zu eine Lücke mit Bäumen.
  // Wunsch Pascal: die Wohnstraßen sehen aus wie die Hauptstraßen und sind angebunden – eine Querstraße am Rand
  // (bei breiten Grundstücken auch in der Mitte) läuft von der vorderen bis zur hinteren Hauptstraße.
  const ST = 9.6, n = Math.max(1, Math.round((d + ST) / (2 * 25 + ST))), G = (d - ST * (n - 1)) / (2 * n);
  const side = hash(k + 61) < 0.5 ? -1 : 1, cross: number[] = [side * (w - 4.8)];
  if (w > 75) cross.push(0);
  const free = cross.map((c): [number, number] => [c - 5.4, c + 5.4]);
  const rows: [number, number][] = []; // Bauland zwischen den Querstraßen
  { let u = -w + 1; for (const [g0, g1] of [...free].sort((p, q) => p[0] - q[0])) { if (g0 > u) rows.push([u, g0]); u = Math.max(u, g1); } if (w - 1 > u) rows.push([u, w - 1]); }
  for (let b = 0; b < n; b++) {
    const base = b * (2 * G + ST);
    for (const back of [0, 1]) {
      const v = back ? base + 2 * G : base, dir = back ? -1 : 1, s = k + b * 977 + back * 500;
      let i = 0;
      for (const [r0, r1] of rows) {
        let u = r0;
        while (u < r1 - 12) {
          let lw = Math.min(13 + Math.floor(hash(s + i * 7) * 4) * 2.2, r1 - u);
          if (r1 - u - lw < 12) lw = r1 - u; // Rest dem letzten Haus geben
          if (lw > 24) lw = Math.min(lw, 20);
          if (hash(s + i * 3.7) < 0.07) { // Lücke: Wiese mit zwei Bäumen
            for (const q of [0.3, 0.7]) { const [x, y] = world(f, u + lw * q, v + dir * G * (0.3 + q * 0.4)); tree(acc, x, y, 0.7 + hash(s + i + q) * 0.3); }
          } else house(acc, f, u, lw, v, dir, G - 0.6, s + i * 23, year, l.built);
          u += lw; i++;
        }
      }
    }
    if (b < n - 1) { // Wohnstraße mit Gehwegen und Straßenbäumen, endet an den Querstraßen
      const c = base + 2 * G + ST / 2;
      street(acc, f, true, -w, w, c, free);
      for (let u = -w + 6; u < w - 4; u += 16) { const tu = u + (b % 2) * 8; if (free.some(([g0, g1]) => tu > g0 - 2 && tu < g1 + 2)) continue; const [x, y] = world(f, tu, c - 4.2); tree(acc, x, y, 0.55, { place: 'park' }); }
    }
  }
  // Querstraßen bis an die Hauptstraßen vorn und hinten
  const inner: [number, number][] = [];
  for (let b = 0; b < n - 1; b++) { const c = b * (2 * G + ST) + 2 * G + ST / 2; inner.push([c - 3.5, c + 3.5]); }
  for (const c of cross) street(acc, f, false, -(l.front ?? 0), d + (l.back ?? 0), c, inner);
}

function trade(acc: Acc, l: Lot, year?: number) { buildTrade(acc, l, year); }

function blocks(acc: Acc, l: Lot, year?: number) {
  const { f, w, d, k } = l;
  acc.box('lawn', f, -w, w, 0, d, 0, 0.05);
  const n = w > 40 ? 3 : 2, bw = (2 * w - 10) / n, doors: number[] = [];
  for (let i = 0; i < n; i++) {
    const u0 = -w + 5 + i * bw + 3, fl = 4 + Math.floor(hash(k + i * 3) * 4);
    tower(acc, f, u0, u0 + bw - 8, d * 0.38, d * 0.38 + 12.5, fl, k + i * 17, year, l.built);
    doors.push(u0 + (bw - 8) / 2);
  }
  // Stellplätze hinten, Bäume und Wäschestangen auf der Wiese
  acc.box('asphalt', f, -w + 4, w - 4, d - 13, d - 3, 0.05, 0.08);
  for (let u = -w + 6; u < w - 7; u += 3) if (hash(k + u) < 0.6) carAt(acc, f, u, d - 9, k + u, false);
  blockGreen(acc, f, w, d * 0.38, doors, k);
  for (let i = 0; i < 6; i++) { const tu = (hash(k + i * 2.9) * 2 - 1) * (w - 4), [x, y] = world(f, tu, 4 + hash(k + i * 3.7) * (d * 0.3 - 6)); if (doors.every((c) => Math.abs(tu - c) > 3)) tree(acc, x, y, 0.6 + hash(k + i) * 0.4); }
}

/** Räumung: was vorher dort stand, verschwindet mit dem Fortschritt; Bauzaun, Bagger, Schutt, Stämme. */
function clearing(acc: Acc, l: Lot, kind: PlotKind, t: number) {
  const { f, w, d, k } = l;
  if (kind === 'wald') wood(acc, l, 1 - t); else acc.box('earth', f, -w, w, 0, d, 0, 0.05);
  const piles = kind === 'wald' ? 'trunk' : kind === 'garten' || kind === 'brache' ? 'earth' : 'concrete';
  for (let i = 0; i < 6; i++) {
    if (hash(k + i * 1.3) > 1.15 - t && kind !== 'wald') continue; // Schutt wird abgefahren
    const u = (hash(k + i * 4.7) * 2 - 1) * (w - 8), v = 6 + hash(k + i * 5.9) * (d * (kind === 'wald' ? t : 1) - 10);
    if (kind === 'wald') { for (let j = 0; j < 4; j++) acc.beam('trunk', world3(f, u - 4, v + j * 0.7, 0.4 + (j % 2) * 0.5), world3(f, u + 4, v + j * 0.7, 0.4 + (j % 2) * 0.5), 0.6); } else {
      const [x, y] = world(f, u, v); blob(acc, piles, [x, y, 0.5], 3 + hash(k + i) * 2, 1.6, k + i * 3);
    }
  }
  // Reste der Bebauung, solange die Räumung jung ist
  if (kind === 'haeuser' || kind === 'gewerbe' || kind === 'wohnblock') {
    const left = Math.ceil((1 - t) * 3);
    for (let i = 0; i < left; i++) { const u = -w + 8 + i * ((2 * w - 30) / 3), hgt = (kind === 'wohnblock' ? 11 : 5) * (1 - t * 0.7); acc.box(kind === 'gewerbe' ? 'clad' : 'plaster', f, u, u + 11, d * 0.5, d * 0.5 + 9, 0, hgt); acc.box('siteNet', f, u - 0.3, u + 11.3, d * 0.5 - 0.3, d * 0.5 - 0.2, 0, hgt + 0.8); }
  }
  // Bagger schwenkt, ein Kipper pendelt zur Straße, zwei Arbeiter (actors.ts)
  const bu = (hash(k + 77) * 2 - 1) * (w - 14), bv = d * (kind === 'wald' ? Math.min(0.85, t + 0.08) : 0.3);
  acc.actors.push({ kind: 'digger', a: world(f, bu, bv), b: world(f, bu, bv + 10), speed: 0, phase: hash(k + 78), tint: 'crane' });
  acc.actors.push({ kind: 'truck', a: world(f, bu + 7, bv + 2), b: world(f, bu + 7, -5), speed: 3.2, phase: hash(k + 79), tint: 'car', pause: 0.22 });
  for (let i = 0; i < 2; i++) acc.actors.push({ kind: 'person', a: world(f, bu - 6 - i * 3, bv - 4), b: world(f, bu - 12 + i * 9, bv + 9), speed: 1.1, phase: hash(k + 80 + i), tint: 'siteFence', pause: 0.3 });
  fenceRing(acc, l, 'siteFence', 2);
}
const world3 = (f: Frame, u: number, v: number, z: number): V => { const [x, y] = world(f, u, v); return [x, y, z]; };

/**
 * Neubau (Stadt oder eigenes Mietobjekt): Baugrube, Rohbau, der mit dem Fortschritt `t` Geschoss für Geschoss
 * wächst, Gerüst mit Netz, Turmdrehkran, Bauzaun. Wohnblock: zwei bis drei Blöcke, Wohnhäuser: eine Hauszeile,
 * Gewerbe: Stahlskelett einer Halle, deren Dach sich schließt.
 */
function rising(acc: Acc, l: Lot, kind: PlotKind, t: number) {
  const { f, w, d, k } = l;
  acc.box('earth', f, -w, w, 0, d, 0, 0.05);
  const shell = (u0: number, u1: number, v0: number, v1: number, floors: number, fh: number) => {
    acc.box('concrete', f, u0 - 1, u1 + 1, v0 - 1, v1 + 1, 0.05, 0.35); // Bodenplatte
    const n = Math.max(0, Math.floor(floors * Math.min(1, t * 1.25)));
    for (let i = 1; i <= n; i++) {
      const z = i * fh;
      acc.box('concrete', f, u0, u1, v0, v1, z - 0.25, z); // Decke
      for (let u = u0; u <= u1 + 0.01; u += (u1 - u0) / Math.max(2, Math.round((u1 - u0) / 5))) for (const v of [v0, v1]) acc.box('concrete', f, u - 0.2, u + 0.2, v - 0.2, v + 0.2, z - fh, z - 0.25);
    }
    if (n > 0 && t < 0.92) { // Gerüst mit Netz an der Straßenseite
      const top = n * fh + 1;
      acc.box('siteNet', f, u0 - 1.2, u1 + 1.2, v0 - 1.3, v0 - 1.2, 0.3, top);
      for (let u = u0 - 1.2; u <= u1 + 1.3; u += 3) acc.box('scaffold', f, u - 0.05, u + 0.05, v0 - 1.35, v0 - 1.25, 0, top);
    }
    if (t >= 0.85) { acc.box('plaster', f, u0, u1, v0, v1, 0.35, floors * fh); acc.box('concrete', f, u0 - 0.2, u1 + 0.2, v0 - 0.2, v1 + 0.2, floors * fh, floors * fh + 0.5); }
  };
  let cu = 0, cv = d * 0.6, ch = 24;
  if (kind === 'wohnblock') {
    const n = w > 40 ? 3 : 2, bw = (2 * w - 10) / n;
    for (let i = 0; i < n; i++) { const u0 = -w + 5 + i * bw + 3; shell(u0, u0 + bw - 8, d * 0.38, d * 0.38 + 12.5, 5, 2.9); }
    cu = -w + 5 + bw - 2; cv = d * 0.38 + 20; ch = 24;
  } else if (kind === 'haeuser') {
    for (let u = -w + 6, i = 0; u < w - 12; u += 13, i++) if (hash(k + i * 3.3) < 0.85) shell(u, u + 9, 10, 19, 2, 2.9);
    for (let u = -w + 6, i = 0; u < w - 12; u += 13, i++) if (hash(k + i * 5.1) < 0.7 && d > 70) shell(u, u + 9, d - 30, d - 21, 2, 2.9);
    cu = 0; cv = d * 0.5; ch = 16;
  } else { // Halle: Stützen und Binder, das Dach schließt sich von vorn nach hinten
    const u0 = -w + 8, u1 = w - 24, v0 = Math.min(31, d * 0.28), v1 = d - Math.max(15, d * 0.14), hh = 8.5;
    acc.box('concrete', f, u0 - 1, u1 + 1, v0 - 1, v1 + 1, 0.05, 0.35);
    const rows = Math.round((v1 - v0) / 7);
    for (let i = 0; i <= rows; i++) {
      const v = v0 + (i / rows) * (v1 - v0);
      if (i / rows > t * 1.4) break;
      for (let u = u0; u <= u1 + 0.01; u += (u1 - u0) / 4) acc.box('steel', f, u - 0.25, u + 0.25, v - 0.25, v + 0.25, 0, hh);
      acc.box('steel', f, u0, u1, v - 0.2, v + 0.2, hh - 0.6, hh);
      if (i / rows < t * 1.1 - 0.25 && i < rows) acc.box('clad', f, u0, u1, v, v + (v1 - v0) / rows, hh, hh + 0.15);
    }
    cu = u1 + 8; cv = (v0 + v1) / 2; ch = 22;
  }
  // Turmdrehkran: Mast, Ausleger, Gegengewicht
  if (t < 0.9) {
    acc.box('crane', f, cu - 0.8, cu + 0.8, cv - 0.8, cv + 0.8, 0, ch);
    acc.box('crane', f, cu - 6, cu + 26, cv - 0.5, cv + 0.5, ch, ch + 1.2);
    acc.box('concrete', f, cu - 6, cu - 2.5, cv - 1, cv + 1, ch - 1.2, ch);
    acc.box('glass', f, cu + 0.8, cu + 2.4, cv - 0.8, cv + 0.8, ch - 2, ch);
  }
  acc.actors.push({ kind: 'truck', a: world(f, -w + 10, 8), b: world(f, -w + 10, -5), speed: 3.2, phase: hash(k + 79), tint: 'car', pause: 0.3 });
  fenceRing(acc, l, 'siteFence', 2);
}

/** Bauland: eingeebnet, eingezäunt, Schild des Vereins an der Straße. */
function ready(acc: Acc, l: Lot, built: boolean) {
  const { f, w, d } = l;
  acc.box(built ? 'pad' : 'lawn', f, -w, w, 0, d, 0, built ? 0.12 : 0.05);
  if (!built) for (let v = 6; v < d - 4; v += 12) acc.box('bank', f, -w + 3, w - 3, v, v + 5, 0.05, 0.07); // Mähstreifen
  fenceRing(acc, l, 'steel', 1.6);
  acc.box('steel', f, -w + 4, -w + 4.15, 1, 1.15, 0, 3.2); acc.box('steel', f, -w + 8, -w + 8.15, 1, 1.15, 0, 3.2);
  acc.box('awning', f, -w + 3.8, -w + 8.4, 0.95, 1.05, 1.9, 3.3);
}

/** Ein Stück Stadt oder Landschaft, das nicht zu kaufen ist (surroundings.ts): gezeichnet wie ein fremdes Grundstück seiner Art. */
export function quarter(acc: Acc, f: Frame, w: number, d: number, k: number, kind: PlotKind, year?: number, front = 2, back = 0, built?: number) {
  ({ wald: wood, brache: waste, garten: allotments, haeuser: homes, gewerbe: trade, wohnblock: blocks })[kind](acc, { f, w, d, k, front, back, built }, year);
}

/** Schild des Vereins an der Straße vor einem eigenen Mietobjekt: zwei Pfosten, Tafel in Vereinsfarbe. */
function rentSign(acc: Acc, l: Lot) {
  const { f, w } = l, u = w - 9;
  acc.box('steel', f, u, u + 0.12, 0.6, 0.72, 0, 2.6); acc.box('steel', f, u + 3.4, u + 3.52, 0.6, 0.72, 0, 2.6);
  acc.box('awning', f, u - 0.2, u + 3.72, 0.55, 0.65, 1.4, 2.7);
}

/** Alle Grundstücke zeichnen. `sides` = Rahmen der vier Seiten (Ursprung Seitenmitte auf der Grundstücksgrenze) mit halber Länge, `ring` = Abstand der Außenkante der Ringstraße. */
export function buildNeighbourhood(acc: Acc, sides: [Frame, number][], ring: number, ext: (half: number) => number, plots: PlotView[], year?: number): PlotRect[] {
  const it = buildNeighbourhoodSteps(acc, sides, ring, ext, plots, year);
  let r = it.next();
  while (!r.done) r = it.next();
  return r.value;
}

/** Wie `buildNeighbourhood`, hält nach je sieben Grundstücken an (`yield`, Aufbau in Etappen, build.ts). */
export function* buildNeighbourhoodSteps(acc: Acc, sides: [Frame, number][], ring: number, ext: (half: number) => number, plots: PlotView[], year?: number): Generator<void, PlotRect[], void> {
  const rects: PlotRect[] = [];
  for (const p of plots) {
    if (rects.length && rects.length % 7 === 0) yield;
    const [sf, half] = sides[p.side] ?? sides[0];
    const e = ext(half), ua = p.u0 * e + 1.5, ub = p.u1 * e - 1.5, va = ring + p.v0, vb = ring + p.v1;
    const [ox, oy] = world(sf, (ua + ub) / 2, va);
    const l: Lot = { f: { x: ox, y: oy, nx: sf.nx, ny: sf.ny }, w: (ub - ua) / 2, d: vb - va, k: p.side * 1000 + Math.round((p.u0 + 1) * 50) * 13 + p.v0 * 3.1 };
    rects.push({ id: p.id, f: l.f, w: l.w, d: l.d });
    if (p.works && p.works !== 'brache') rising(acc, l, p.works, p.progress ?? 0);
    else if (p.state === 'clearing' || p.works) clearing(acc, l, p.kind, p.progress ?? 0);
    else if (p.state === 'building') rising(acc, l, p.kind, p.progress ?? 0);
    else if (p.state === 'built' && p.sites?.length) { buildCampus(acc, l.f, l.w, l.d, p.size ?? 4, p.sites, year); fenceRing(acc, l, 'steel', 1.6); }
    else if (p.state === 'ready' || p.state === 'built') ready(acc, l, p.state === 'built');
    else {
      // Abstand zu den Fahrbahnen (surroundings.ts): vorn Ringstraße bzw. Straße zwischen den Reihen, hinten
      // diese Straße, die Außenstraße oder im Süden die Hauptstraße am Bahndamm
      quarter(acc, l.f, l.w, l.d, l.k, p.kind, year, p.v0 > 50 ? 1 : 5.8, p.v0 > 50 ? (p.side === 0 ? 8 : 4) : 1, p.built);
      if (p.state === 'rental') rentSign(acc, l);
      if (p.state === 'wood') { // eigener Wald: Grenzpfähle in Vereinsfarbe
        for (let u = -l.w; u <= l.w + 0.01; u += l.w / 2) for (const v of [0, l.d]) { acc.box('trunk', l.f, u - 0.1, u + 0.1, v - 0.1, v + 0.1, 0, 1.6); acc.box('awning', l.f, u - 0.14, u + 0.14, v - 0.14, v + 0.14, 1.3, 1.6); }
      }
    }
  }
  return rects;
}
