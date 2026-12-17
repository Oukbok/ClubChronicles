// =============================================================================
// STADION IN 3D – PARK UMS STADION (Wunsch Pascal 15.12.2026: „Bilder in Gemini
// machen, wie ein schönes Umfeld aussehen könnte, und hochqualitativ nachbauen“,
// Vorlagen project-files vegetation-3d/gemini/). Statt eines großen grauen
// Vorplatzes liegt das Stadion in einem Park:
//   • gemähter Parkrasen mit Mähstreifen bis zur Grundstücksgrenze,
//   • ein schmaler befestigter Umlauf direkt um die Tribünen (viewer.ts),
//   • Wege vom Umlauf zu den vier Toren, ein breiter Rundweg (Promenade) für die
//     Besucher, befestigte Vorplätze an Kassen, Buden, Läden und Museum,
//   • ein Baumgürtel zwischen Tribünen und Promenade (in den Siebzigern dicht, das
//     Stadion steckt im Wald; später lichter mit offenen Rasenflächen),
//   • in den vier großen Ecken geschwungene Parkwege mit Bänken und Laternen,
//     ein Teich mit Schilf, ein Rondell (bis 1989 Rosen mit Buchshecke, danach
//     Stauden und Gräser) und eine Spielwiese mit einem großen Solitärbaum.
// Wege bis 1989 aus Kies und Asphalt, danach aus Platten. Fest je Lage (hash).
// =============================================================================
import type { Acc, V } from './acc';
import type { Dim, Frame } from './layout';
import type { Mat } from './palette';
import { blob, hash, tree } from './plants';
import { floraContext } from './flora/instances';
import { pickTree } from './flora/species';
import { roundRect, type Free } from './flora/grounds';

type P = [number, number];
/** Belegte Flächen des Parks: Kreise (x, y, r) und Wegstücke (Strecke mit halber Breite). */
export interface ParkUse { circles: [number, number, number][]; strips: [number, number, number, number, number][] }

/** Ecken: Ecke c (0 = +x+y, 1 = −x+y, 2 = −x−y, 3 = +x−y). */
const CORNERS: P[] = [[1, 1], [-1, 1], [-1, -1], [1, -1]];

/** Punkte eines abgerundeten Rechtecks im Abstand D vom Spielfeldrand, gegen den Uhrzeigersinn, `k` Schritte je Ecke. */
export function ringAt(dim: Dim, D: number, k = 12): P[] {
  const sx = dim.fx - dim.r, sy = dim.fy - dim.r, R = dim.r + D, out: P[] = [];
  CORNERS.forEach(([cx, cy], c) => {
    for (let i = 0; i <= k; i++) { const a = (c * Math.PI) / 2 + (i / k) * (Math.PI / 2); out.push([cx * sx + Math.cos(a) * R, cy * sy + Math.sin(a) * R]); }
  });
  return out;
}
/** Band zwischen zwei Ringen gleicher Teilung (flach in Höhe z). */
function band(acc: Acc, m: Mat, a: P[], b: P[], z: number) {
  for (let i = 0; i < a.length; i++) {
    const j = (i + 1) % a.length;
    acc.quad(m, [a[i][0], a[i][1], z], [a[j][0], a[j][1], z], [b[j][0], b[j][1], z], [b[i][0], b[i][1], z]);
  }
}
/** Weg entlang einer Linie mit halber Breite w (flach in Höhe z). */
function strip(acc: Acc, m: Mat, pts: P[], w: number, z: number) {
  const L: P[] = [], R: P[] = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
    L.push([pts[i][0] + nx * w, pts[i][1] + ny * w]); R.push([pts[i][0] - nx * w, pts[i][1] - ny * w]);
  }
  for (let i = 0; i + 1 < pts.length; i++) acc.quad(m, [L[i][0], L[i][1], z], [L[i + 1][0], L[i + 1][1], z], [R[i + 1][0], R[i + 1][1], z], [R[i][0], R[i][1], z]);
}
/** Kreisscheibe bzw. Ring (r0 > 0) mit elliptischer Streckung (sx, sy) und Drehung rot. */
function disc(acc: Acc, m: Mat, c: P, r0: number, r1: number, z: number, n = 28, sx = 1, sy = 1, rot = 0, wob = 0, seed = 0) {
  const at = (r: number, i: number): V => {
    const a = (i / n) * Math.PI * 2, q = 1 + wob * (Math.sin(a * 3 + seed) * 0.6 + Math.sin(a * 5 + seed * 2) * 0.4);
    const x = Math.cos(a) * r * sx * q, y = Math.sin(a) * r * sy * q;
    return [c[0] + x * Math.cos(rot) - y * Math.sin(rot), c[1] + x * Math.sin(rot) + y * Math.cos(rot), z];
  };
  for (let i = 0; i < n; i++) {
    if (r0 <= 0) acc.tri(m, [c[0], c[1], z], at(r1, i), at(r1, i + 1));
    else acc.quad(m, at(r0, i), at(r0, i + 1), at(r1, i + 1), at(r1, i));
  }
}
/** Parkbank (Holzlatten auf Stahlfüßen), Sitzfläche quer zur Richtung (dx, dy), Lehne auf der Seite −(dx, dy). */
function bench(acc: Acc, x: number, y: number, dx: number, dy: number) {
  const f: Frame = { x, y, nx: dx, ny: dy };
  acc.box('bench', f, -0.9, 0.9, -0.22, 0.22, 0.42, 0.47);
  acc.box('bench', f, -0.9, 0.9, -0.3, -0.24, 0.5, 0.85);
  for (const u of [-0.75, 0.75]) acc.box('steel', f, u - 0.04, u + 0.04, -0.25, 0.2, 0, 0.42);
}
/** Parklaterne je Epoche: bis 1989 Mast mit Kugel, danach schlanker Mast mit flachem Kopf. */
function lamp(acc: Acc, x: number, y: number, year: number) {
  const f: Frame = { x, y, nx: 0, ny: 1 };
  acc.box('steel', f, -0.06, 0.06, -0.06, 0.06, 0, 3.8);
  if (year < 1990) acc.box('lamp', f, -0.2, 0.2, -0.2, 0.2, 3.8, 4.2);
  else { acc.box('steel', f, -0.25, 0.25, -0.12, 0.12, 3.8, 3.9); acc.box('lamp', f, -0.2, 0.2, -0.09, 0.09, 3.75, 3.8); }
}

/** Außenrand des Umlaufs je Seite (Abstand vom Spielfeldrand): +x, +y, −x, −y und die vier Ecken (Reihenfolge wie CORNERS). */
export interface ApronOffsets { side: [number, number, number, number]; corner: [number, number, number, number] }
const smooth = (t: number) => t * t * (3 - 2 * t);
/** Abstand des Umlaufrands in Ecke c beim Anteil t (0 = Seite davor, 1 = Seite danach): weich zwischen den Seiten, die Kurve wölbt ihn aus. */
function cornerOffset(o: ApronOffsets, c: number, t: number) {
  const a = o.side[c], b = o.side[(c + 1) % 4], l = a + (b - a) * smooth(t);
  return l + Math.max(0, o.corner[c] - l) * Math.sin(Math.PI * t) ** 0.5;
}
/** Umriss des Umlaufs (gegen den Uhrzeigersinn), `k` Punkte je Ecke. */
export function apronOutline(dim: Dim, o: ApronOffsets, k = 16): P[] {
  const sx = dim.fx - dim.r, sy = dim.fy - dim.r, out: P[] = [];
  CORNERS.forEach(([cx, cy], c) => {
    for (let i = 0; i <= k; i++) { const t = i / k, a = (c * Math.PI) / 2 + t * (Math.PI / 2), R = dim.r + cornerOffset(o, c, t); out.push([cx * sx + Math.cos(a) * R, cy * sy + Math.sin(a) * R]); }
  });
  return out;
}
/** Abstand des Umlaufrands vom Spielfeldrand in Richtung des Punkts (x, y). */
export function apronAt(dim: Dim, o: ApronOffsets, x: number, y: number) {
  const sx = dim.fx - dim.r, sy = dim.fy - dim.r;
  if (Math.abs(x) <= sx) return o.side[y > 0 ? 1 : 3];
  if (Math.abs(y) <= sy) return o.side[x > 0 ? 0 : 2];
  const c = CORNERS.findIndex(([cx, cy]) => Math.sign(x) === cx && Math.sign(y) === cy);
  const a = Math.atan2(y - CORNERS[c][1] * sy, x - CORNERS[c][0] * sx), a0 = (c * Math.PI) / 2;
  const t = Math.max(0, Math.min(1, (((a - a0) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI) / (Math.PI / 2)));
  return cornerOffset(o, c, t);
}

export interface ParkInput {
  dim: Dim;
  /** Außenrand des Umlaufs je Seite und Ecke */
  apron: ApronOffsets;
  /** Bezug der Plätze: Tiefe der größtmöglichen Tribüne */
  base: number;
  /** Grundstücksgrenze (fehlt: Vorschau ohne Grenze) */
  fence: number | null;
  year: number;
  /** Plätze: Rahmen, halbe Breite, Tiefe, Abstand hinter `base`, Schlüssel */
  venues: [Frame, number, number, number, string][];
  free: Free;
}

/** Abstand der Promenade (innen, außen) hinter `base`. Die Besucher laufen auf 29–36 m (build.ts). */
export const PROMENADE: [number, number] = [26, 42];

/**
 * Legt den Parkboden (Rasen, Wege, Vorplätze, Teich, Rondell) und die Bäume des Parks an. Gibt ein `free` zurück,
 * das zusätzlich Wege und Anlagen des Parks freihält (für die Bäume in flora/grounds.ts).
 */
export function buildPark(acc: Acc, p: ParkInput): Free {
  const { dim, apron, base, fence, year, venues } = p;
  const fc = floraContext(), climate = fc.climate, seed = fc.seed;
  const old = year < 1990;
  const walk: Mat = old ? 'gravel' : 'pad', hard: Mat = old ? 'asphalt' : 'pad';
  const use: ParkUse = { circles: [], strips: [] };
  const Z = 0.03;
  // 1) Parkrasen bis zur Grenze (unter allem anderen)
  const H = fence ?? base + 60, hx = dim.fx + H, hy = dim.fy + H;
  acc.quad('parkLawn', [-hx, -hy, -0.02], [-hx, hy, -0.02], [hx, hy, -0.02], [hx, -hy, -0.02]);
  // 2) Promenade: breiter Rundweg, an den Rändern ab 1990 ein Kantenstein
  const [p0, p1] = PROMENADE, rIn = ringAt(dim, base + p0), rOut = ringAt(dim, base + p1);
  band(acc, walk, rIn, rOut, Z);
  if (!old) for (const [a, b] of [[base + p0 - 0.25, base + p0], [base + p1, base + p1 + 0.25]]) band(acc, 'curb', ringAt(dim, a), ringAt(dim, b), 0.08);
  // 3) Wege vom Umlauf zur Promenade und weiter zu den Toren (Mitte jeder Seite)
  for (const [nx, ny] of [[0, 1], [0, -1], [1, 0], [-1, 0]] as P[]) {
    const e = nx ? dim.fx : dim.fy, at = (d: number): P => [nx * (e + d), ny * (e + d)], inner = apronAt(dim, apron, nx * e, ny * e);
    strip(acc, hard, [at(inner - 0.5), at(base + p0 + 0.5)], 4, Z);
    use.strips.push([...at(inner), ...at(base + p0), 4]);
    if (fence != null) { strip(acc, hard, [at(base + p1 - 0.5), at(fence)], 5, Z + 0.01); use.strips.push([...at(base + p1), ...at(fence), 5]); }
  }
  // 4) Vorplätze der Plätze; weit draußen stehende Gebäude bekommen dazu einen Weg vom Eingang zur Promenade
  for (const [f, hw, fd, out, key] of venues) {
    if (key === 'parking' || key === 'transit') { if (out > p1) { const q = (vv: number): P => [f.x + f.nx * vv, f.y + f.ny * vv]; strip(acc, hard, [q(p1 - out - 0.5), q(-1)], 3.5, Z); use.strips.push([...q(p1 - out), ...q(0), 3.5]); } continue; }
    const v0 = -6, v1 = Math.max(fd + 3, p0 + 3 - out), u = hw + 3;
    const q = (uu: number, vv: number): V => [f.x + f.nx * vv - f.ny * uu, f.y + f.ny * vv + f.nx * uu, Z];
    acc.quad(hard, q(-u, v0), q(u, v0), q(u, v1), q(-u, v1));
    if (out > p1) {
      const a = q(0, p1 - out - 0.5), b = q(0, v0 + 0.5);
      strip(acc, hard, [[a[0], a[1]], [b[0], b[1]]], 2.5, Z);
      use.strips.push([a[0], a[1], b[0], b[1], 2.5]);
    }
  }
  // 5) Parkweg: geschwungener Rundweg zwischen Promenade und Grenze, in den großen Ecken weit ausholend,
  //    mit Bänken und Laternen; hinter ihm in jeder Ecke eine Anlage (Teich, Rondell, Spielwiese)
  const D0 = base + p1 + 12, ph = hash(seed + 5) * 6.283;
  const loop: P[] = roundRect(dim.fx + D0, dim.fy + D0, dim.r + D0, 4).map((q, i, all) => {
    const s = i / all.length, diag = Math.abs(q.nx * q.ny) * 2, off = 3.2 * Math.sin(s * Math.PI * 2 * 9 + ph) + 7 * diag ** 1.5;
    return [q.x + q.nx * off, q.y + q.ny * off];
  });
  loop.push(loop[0]);
  strip(acc, walk, loop, 1.4, Z);
  for (let i = 0; i + 1 < loop.length; i += 2) use.strips.push([...loop[i], ...loop[Math.min(loop.length - 1, i + 2)], 1.6]);
  for (let i = 3; i + 1 < loop.length; i += 7) {
    const [a1, b1] = [loop[i], loop[i + 1]], d = Math.hypot(b1[0] - a1[0], b1[1] - a1[1]) || 1, tx = (b1[0] - a1[0]) / d, ty = (b1[1] - a1[1]) / d;
    // abwechselnd Bank (außen, zum Weg gedreht) und Laterne (innen)
    const side = i % 2 ? 1 : -1, x = a1[0] + ty * 2.5 * side, y = a1[1] - tx * 2.5 * side;
    if (!p.free(x, y, 1.5)) continue;
    if ((i / 7) % 3 < 1) { lamp(acc, x, y, year); use.circles.push([x, y, 1]); }
    else { bench(acc, x, y, -ty * side, tx * side); use.circles.push([x, y, 1.5]); }
  }
  const sx = dim.fx - dim.r, sy = dim.fy - dim.r;
  const first = Math.floor(hash(seed + 11) * 4);
  CORNERS.forEach(([cx, cy], c) => {
    const ox = cx * sx, oy = cy * sy, a0 = (c * Math.PI) / 2;
    const kind = (c - first + 4) % 4, R = dim.r + base + 80, m: P = [ox + Math.cos(a0 + Math.PI / 4) * R, oy + Math.sin(a0 + Math.PI / 4) * R];
    const toPath = loop.reduce((bst, q) => (Math.hypot(q[0] - m[0], q[1] - m[1]) < Math.hypot(bst[0] - m[0], bst[1] - m[1]) ? q : bst), loop[0]), k = seed + c * 17;
    if (kind === 0) pond(acc, m, a0 + Math.PI * 0.75, k, year, use);
    else if (kind === 2) rondell(acc, m, toPath, k, year, walk, use);
    else meadowTree(acc, m, k, year, use, kind === 1);
  });
  const parkFree: Free = (x, y, m) => {
    if (!p.free(x, y, m)) return false;
    if (use.circles.some(([cx, cy, r]) => Math.hypot(x - cx, y - cy) < r + m)) return false;
    return !use.strips.some(([x0, y0, x1, y1, w]) => {
      const dx = x1 - x0, dy = y1 - y0, l2 = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((x - x0) * dx + (y - y0) * dy) / l2));
      return Math.hypot(x - x0 - t * dx, y - y0 - t * dy) < w + m;
    });
  };
  // 6) Baumgürtel zwischen Umlauf und Promenade: Gruppen mit Lichtungen, in den Siebzigern dicht
  const dens = old ? 0.64 : 0.44;
  const minIn = Math.min(...apron.side, ...apron.corner);
  for (let D = minIn + 4, ring = 0; D < base + p0 - 3; D += 9, ring++) {
    const hx2 = dim.fx + D, hy2 = dim.fy + D;
    const pts = roundRectPts(hx2, hy2, dim.r + D, 10, ring * 3.1);
    for (const q of pts) {
      if (D < apronAt(dim, apron, q[0], q[1]) + 4) continue;
      const cell = Math.floor(q[0] / 26) * 31.7 + Math.floor(q[1] / 26) * 7.3;
      if (hash(cell + seed) > dens) continue;
      const k = q[0] * 0.37 + q[1] * 1.71, x = q[0] + (hash(k) - 0.5) * 4, y = q[1] + (hash(k + 1) - 0.5) * 4;
      if (!parkFree(x, y, 3)) continue;
      tree(acc, x, y, 0.85 + hash(k + 2) * 0.55, { id: pickTree(climate, 'park', hash(k + 3)) });
      if (year >= 1978 && hash(k + 4) < 0.2 && parkFree(x + 3, y + 3, 2)) for (let i = 0; i < 3; i++) blob(acc, (['hedge', 'treeDark', 'treeLight'] as const)[i], [x + 2 + hash(k + i) * 3, y + 2 + hash(k + i + 9) * 3, 0.7], 1 + hash(k + i * 2) * 0.6, 0.85, k + i * 5);
    }
  }
  return parkFree;
}

/** Punkte (x, y) entlang eines abgerundeten Rechtecks im Abstand `step`. */
function roundRectPts(hx: number, hy: number, rr: number, step: number, shift: number): P[] {
  const sx = hx - rr, sy = hy - rr, n = Math.max(2, Math.round(((Math.PI / 2) * rr) / step)), out: P[] = [];
  CORNERS.forEach(([cx, cy], c) => {
    for (let i = 0; i < n; i++) { const a = (c * Math.PI) / 2 + (i / n) * (Math.PI / 2); out.push([cx * sx + Math.cos(a) * rr, cy * sy + Math.sin(a) * rr]); }
    // gerade Seite bis zur nächsten Ecke
    const [nx2, ny2] = CORNERS[(c + 1) % 4], a1 = ((c + 1) * Math.PI) / 2;
    const s0: P = [cx * sx + Math.cos(a1) * rr, cy * sy + Math.sin(a1) * rr], s1: P = [nx2 * sx + Math.cos(a1) * rr, ny2 * sy + Math.sin(a1) * rr];
    const len = Math.hypot(s1[0] - s0[0], s1[1] - s0[1]), m = Math.floor(len / step);
    for (let i = 0; i < m; i++) { const t = (i + ((shift % step) / step)) / Math.max(1, m); out.push([s0[0] + (s1[0] - s0[0]) * t, s0[1] + (s1[1] - s0[1]) * t]); }
  });
  return out;
}

/** Teich: unregelmäßige Wasserfläche mit Uferstreifen, Schilf, ab 1990 Steg und Steinkante. */
function pond(acc: Acc, c: P, rot: number, k: number, year: number, use: ParkUse) {
  const a = 17 + hash(k) * 4, b = 10 + hash(k + 1) * 3;
  disc(acc, 'earth', c, 0, 1.12, 0.0, 36, a, b, rot, 0.08, k);
  disc(acc, 'water', c, 0, 1, 0.05, 36, a, b, rot, 0.08, k);
  if (year >= 1990) disc(acc, 'curb', c, 1, 1.05, 0.1, 36, a, b, rot, 0.08, k);
  use.circles.push([c[0], c[1], a + 3]);
  // Schilf und Gräser in Büscheln am Ufer
  for (let i = 0; i < 16; i++) {
    const t = (i / 16) * Math.PI * 2 + hash(k + i) * 0.3;
    if (hash(k + i * 3) < 0.35) continue;
    const q = 1 + 0.08 * (Math.sin(t * 3 + k) * 0.6 + Math.sin(t * 5 + k * 2) * 0.4), x = Math.cos(t) * a * q * 1.04, y = Math.sin(t) * b * q * 1.04;
    blob(acc, 'treeLight', [c[0] + x * Math.cos(rot) - y * Math.sin(rot), c[1] + x * Math.sin(rot) + y * Math.cos(rot), 0.6], 0.9, 0.8, k + i * 7);
    const p = acc.plants[acc.plants.length - 1]; if (p && p.kind === 'bush') p.color = ['#8f9a5a', '#a7a26a', '#6f8a4a'][i % 3];
  }
  // Steg ins Wasser
  if (year >= 1990) {
    const f: Frame = { x: c[0] - Math.cos(rot) * a * 0.95, y: c[1] - Math.sin(rot) * a * 0.95, nx: Math.cos(rot), ny: Math.sin(rot) };
    acc.box('bench', f, -0.9, 0.9, -1, 4.5, 0.25, 0.35);
    for (const u of [-0.8, 0.8]) for (const v of [0.5, 4]) acc.box('trunk', f, u - 0.08, u + 0.08, v - 0.08, v + 0.08, 0, 0.3);
  }
  // zwei Weiden/Parkbäume am Ufer
  for (const t of [2.2, 4.1]) { const r = 1.25; const x = Math.cos(t + rot) * a * r, y = Math.sin(t + rot) * b * r; tree(acc, c[0] + x, c[1] + y, 1.1, { place: 'park' }); }
}

/** Rondell: runde Anlage mit Kiesring, Kreuzwegen, Hecke und Beeten; Zuweg zum Parkweg. */
function rondell(acc: Acc, c: P, to: P, k: number, year: number, walk: Mat, use: ParkUse) {
  const old = year < 1990;
  disc(acc, walk, c, 9, 11, 0.03, 40);
  const d = Math.hypot(to[0] - c[0], to[1] - c[1]) || 1, ux = (to[0] - c[0]) / d, uy = (to[1] - c[1]) / d;
  strip(acc, walk, [[c[0] + ux * 10, c[1] + uy * 10], [to[0] - ux * 1, to[1] - uy * 1]], 1.2, 0.03);
  use.circles.push([c[0], c[1], 12]);
  use.strips.push([c[0], c[1], to[0], to[1], 1.4]);
  // Kreuzwege durch die Mitte
  const rot = Math.atan2(uy, ux);
  for (const a of [rot, rot + Math.PI / 2]) strip(acc, walk, [[c[0] - Math.cos(a) * 9.2, c[1] - Math.sin(a) * 9.2], [c[0] + Math.cos(a) * 9.2, c[1] + Math.sin(a) * 9.2]], 0.8, 0.03);
  // niedrige Hecke innen am Kiesring, Lücken an den Kreuzwegen
  for (let i = 0; i < 4; i++) {
    const a0 = rot + (i * Math.PI) / 2 + 0.14, a1 = rot + ((i + 1) * Math.PI) / 2 - 0.14;
    for (let s = 0; s < 4; s++) {
      const am = a0 + ((s + 0.5) / 4) * (a1 - a0), f: Frame = { x: c[0] + Math.cos(am) * 8.5, y: c[1] + Math.sin(am) * 8.5, nx: Math.cos(am), ny: Math.sin(am) };
      acc.box('hedge', f, -1.25, 1.25, -0.3, 0.3, 0, old ? 0.7 : 0.55);
    }
    // Beet im Viertel: bis 1989 Rosen in Reihen, danach Stauden und Gräser locker
    const am = rot + (i * Math.PI) / 2 + Math.PI / 4;
    for (let j = 0; j < 7; j++) {
      const r = 3 + (j % 3) * 1.6, a = am + ((j / 7) - 0.5) * (old ? 0.9 : 1.1) + hash(k + i * 9 + j) * 0.1;
      const x = c[0] + Math.cos(a) * r, y = c[1] + Math.sin(a) * r;
      blob(acc, old ? 'hedge' : 'treeLight', [x, y, 0.45], old ? 0.55 : 0.7, 0.45, k + i * 13 + j);
      const p = acc.plants[acc.plants.length - 1];
      if (p && p.kind === 'bush') p.color = old ? ['#b8323a', '#d8909e', '#f0e8e0', '#c0485a'][(i + j) % 4] : ['#b9b072', '#a3b48a', '#8f84b8', '#c9b97a', '#b06a8a'][(i * 3 + j) % 5];
    }
  }
  // Mitte: bis 1989 rundes Blumenbeet mit Rasenrand, danach ein Baum mit Rundbank
  if (old) { disc(acc, 'lawn', c, 0, 1.9, 0.06, 20); for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; blob(acc, 'flowerRed', [c[0] + Math.cos(a) * 1.1, c[1] + Math.sin(a) * 1.1, 0.45], 0.5, 0.35, k + i * 3); } }
  else {
    tree(acc, c[0], c[1], 0.9, { place: 'park' });
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; bench(acc, c[0] + Math.cos(a) * 2.1, c[1] + Math.sin(a) * 2.1, -Math.cos(a), -Math.sin(a)); }
  }
}

/** Spielwiese mit einem großen Solitärbaum (Eiche/Linde), ab 1990 mit Rundbank; `bloom` = Blumenwiese daneben (ab 2010). */
function meadowTree(acc: Acc, c: P, k: number, year: number, use: ParkUse, bloom: boolean) {
  const { climate } = floraContext();
  const id = climate === 'temperate' || climate === 'boreal' ? (hash(k) < 0.5 ? 'oak' : 'linden') : pickTree(climate, 'park', hash(k));
  tree(acc, c[0], c[1], 1.6, { id });
  use.circles.push([c[0], c[1], 10]);
  if (year >= 1990) for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; bench(acc, c[0] + Math.cos(a) * 2.4, c[1] + Math.sin(a) * 2.4, -Math.cos(a), -Math.sin(a)); }
  if (bloom && year >= 2010) {
    // Blumenwiese: viele kleine Tupfer in Wildblumenfarben
    for (let i = 0; i < 40; i++) {
      const a = hash(k + i) * Math.PI * 2, r = 12 + hash(k + i * 2) * 8, x = c[0] + Math.cos(a) * r, y = c[1] + Math.sin(a) * r;
      blob(acc, 'flowerYellow', [x, y, 0.25], 0.45, 0.25, k + i * 3);
      const p = acc.plants[acc.plants.length - 1]; if (p && p.kind === 'bush') p.color = ['#e6c84a', '#f2f0e8', '#8a6cb8', '#c8473f', '#a3b48a', '#a3b48a'][i % 6];
    }
    use.circles.push([c[0], c[1], 13]);
  }
}

/**
 * Grün zwischen Grundstücksgrenze und Ringstraße (Wunsch Pascal 16.12.2026: „den restlichen Bereich bis zur Straße
 * auch auffüllen“): Parkrasen, ein Spazierweg mit Bänken und Laternen parallel zum Zaun, Baumgruppen mit Lichtungen.
 * Zugekaufte Grundstücke (`taken`: Seite, Mitte u, halbe Breite, v0, v1) und die Torzufahrt bleiben frei.
 * `o` = Abstand der Grenze vom Spielfeldrand, `ring` = Abstand der Ringstraße von der Grenze.
 */
export function outerPark(acc: Acc, dim: Dim, o: number, ring: number, taken: [number, number, number, number, number][], year = 2000, blocks: { x: number; y: number; ax: number; ay: number }[] = []) {
  const { climate, seed } = floraContext(), old = year < 1990, walk: Mat = old ? 'gravel' : 'pad';
  const hx = dim.fx + o, hy = dim.fy + o, edge = ring - 1.8;
  const sides: [Frame, number][] = [
    [{ x: 0, y: hy, nx: 0, ny: 1 }, hx], [{ x: 0, y: -hy, nx: 0, ny: -1 }, hx],
    [{ x: -hx, y: 0, nx: -1, ny: 0 }, hy], [{ x: hx, y: 0, nx: 1, ny: 0 }, hy],
  ];
  // Zugekaufte Grundstücke in Weltkoordinaten (Mitte, halbe Ausdehnung x/y)
  const plots = taken.map(([s, c, hw, v0, v1]) => {
    const [f] = sides[s], vm = (v0 + v1) / 2, hv = (v1 - v0) / 2;
    return { x: f.x + f.nx * vm - f.ny * c, y: f.y + f.ny * vm + f.nx * c, ax: f.nx ? hv : hw, ay: f.nx ? hw : hv };
  }).concat(blocks);
  const inPlotW = (x: number, y: number, m: number) => plots.some((p) => Math.abs(x - p.x) < p.ax + m && Math.abs(y - p.y) < p.ay + m);
  // Spazierweg als geschlossener Rundweg in der Mitte des Streifens, leichte Wellen; an zugekauften Grundstücken weicht er
  // zwischen Grundstück und Straße aus. Er kreuzt die vier Torzufahrten, so hängen alle Wege zusammen.
  const vm = edge * 0.5, R = 14, hxw = hx + vm, hyw = hy + vm;
  const loop: P[] = [];
  const offAt = (x: number, y: number, nx: number, ny: number, wave: number) => {
    let d = wave;
    // an einem Grundstück oder Gebäude: dahinter (Richtung Straße) ausweichen, weich übergehend
    for (const p of plots) {
      const across = nx ? Math.abs(x - p.x) - p.ax : Math.abs(y - p.y) - p.ay;
      if (across > 6 || Math.sign(nx ? x : y) !== Math.sign(nx ? p.x : p.y)) continue;
      const along = nx ? Math.abs(y - p.y) - p.ay : Math.abs(x - p.x) - p.ax;
      if (along < 10) { const t = along <= 0 ? 1 : 1 - along / 10, want = edge - 4.5 - vm; d = d + (want - d) * (t * t * (3 - 2 * t)); }
    }
    return d;
  };
  for (const q of roundRect(hxw, hyw, R, 3)) {
    const len = Math.abs(q.nx) > 0.99 ? hyw - R : Math.abs(q.ny) > 0.99 ? hxw - R : 0;
    const along = Math.abs(q.nx) > 0.99 ? q.y : q.x;
    // Wellen nur auf den Geraden, zu den Ecken hin auslaufend
    const wave = len ? 4 * Math.sin(along / 23 + q.nx * 1.3 + q.ny * 2.1) * Math.sin(Math.PI * Math.min(1, Math.max(0, (along + len) / (2 * len)))) : 0;
    const d = offAt(q.x, q.y, Math.abs(q.nx) > 0.5 ? 1 : 0, 0, wave);
    loop.push([q.x + q.nx * d, q.y + q.ny * d]);
  }
  loop.push(loop[0]);
  strip(acc, walk, loop, 1.3, 0.03);
  // Ecken: Verbindungsweg vom inneren Parkweg (10 m vor der Grenze, buildPark) über die Anlage der Ecke zum Rundweg
  const base = o - 64, sx = dim.fx - dim.r, sy = dim.fy - dim.r, first = Math.floor(hash(seed + 11) * 4), links: P[] = [];
  CORNERS.forEach(([cx, cy], c) => {
    const q = Math.SQRT1_2, ox = cx * sx, oy = cy * sy, at = (r: number): P => [ox + cx * q * r, oy + cy * q * r];
    const r0 = dim.r + o - 10 + 4, mid = dim.r + base + 80, kind = (c - first + 4) % 4, cut = kind === 0 ? 16 : kind === 2 ? 11 : year >= 1990 ? 3.6 : 2;
    const end: P = [cx * (hxw - R + R * q), cy * (hyw - R + R * q)], r1 = Math.hypot(end[0] - ox, end[1] - oy);
    for (const [a, b] of [[r0 - 3, mid - cut], [mid + cut, r1 + 1]]) if (b > a) {
      const n = Math.max(2, Math.ceil((b - a) / 4)), pts: P[] = Array.from({ length: n + 1 }, (_, i): P => at(a + ((b - a) * i) / n));
      strip(acc, walk, pts, 1.2, 0.035); links.push(...pts);
    }
  });
  const nearWalk = (x: number, y: number, m: number) => loop.some((p) => Math.hypot(p[0] - x, p[1] - y) < m) || links.some((p) => Math.hypot(p[0] - x, p[1] - y) < m);
  for (let i = 4; i + 1 < loop.length; i += 6) {
    const [a1, b1] = [loop[i], loop[i + 1]], d = Math.hypot(b1[0] - a1[0], b1[1] - a1[1]) || 1, tx = (b1[0] - a1[0]) / d, ty = (b1[1] - a1[1]) / d;
    const side = i % 2 ? 2.6 : -2.6, x = a1[0] + ty * side, y = a1[1] - tx * side;
    if (Math.min(Math.abs(x), Math.abs(y)) < 9 || inPlotW(x, y, 2)) continue;
    if ((i / 6) % 3 < 1) lamp(acc, x, y, year);
    else { const sg = Math.sign(side); bench(acc, x, y, -ty * sg, tx * sg); }
  }
  sides.forEach(([f, half], s) => {
    const w = (u: number, v: number): P => [f.x + f.nx * v - f.ny * u, f.y + f.ny * v + f.nx * u];
    // die beiden Längsseiten reichen bis in die Ecken des Straßenrings
    const ext = s < 2 ? half + edge : half;
    const q = (u: number, v: number): V => [...w(u, v), -0.02] as V;
    acc.quad('parkLawn', q(-ext, 0), q(ext, 0), q(ext, edge), q(-ext, edge));
    // Torweg: setzt den Weg von der Promenade (buildPark) bis zur Innenkante des Tors fort, dort beginnt die Zufahrt (surroundings.ts)
    strip(acc, old ? 'asphalt' : 'pad', [w(0, -0.5), w(0, ring - 6.4)], 5, 0.04); // liegt über den kreuzenden Spazierwegen
    // Baumgruppen mit kleinen Lichtungen (keine großen kahlen Flächen), Abstand zu Straße, Weg, Torzufahrt und Grundstücken;
    // in den Lichtungen einzelne Bäume oder Sträucher
    for (let u = -ext + 5; u < ext - 5; u += 9) for (let v = 2; v < edge - 4; v += 8) {
      const k = s * 1000 + u * 0.37 + v * 1.71;
      const clear = hash(Math.floor(u / 22) * 31.7 + Math.floor(v / 16) * 7.3 + s * 13 + seed) > (old ? 0.8 : 0.72);
      if (clear && hash(k + 6) > 0.3) continue;
      const uu = u + (hash(k) - 0.5) * 5, vv = v + (hash(k + 1) - 0.5) * 4;
      const [x, y] = w(uu, vv);
      if (Math.abs(uu) < 9 || nearWalk(x, y, 4.5) || inPlotW(x, y, 4)) continue;
      if (clear && hash(k + 7) < 0.5) { for (let i = 0; i < 3; i++) blob(acc, (['hedge', 'treeDark', 'treeLight'] as const)[i], [x + (hash(k + i) - 0.5) * 3, y + (hash(k + i + 9) - 0.5) * 3, 0.7], 1 + hash(k + i * 2) * 0.6, 0.85, k + i * 5); continue; }
      tree(acc, x, y, 0.85 + hash(k + 2) * 0.55, { id: pickTree(climate, 'park', hash(k + 3)) });
      if (year >= 1978 && hash(k + 4) < 0.15) blob(acc, 'hedge', [x + 2.5, y + 1.5, 0.7], 1.2, 0.85, k + 5);
    }
  });
}
