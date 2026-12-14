// =============================================================================
// STADION IN 3D – AUSSENHÜLLE (Probe 12/2026, Wunsch Pascal: Stadien wie in den
// Entwürfen „Stadion 2030“, aber weiter ausbaubar). Die Hülle ist ein eigener
// Ring außen um alle Tribünen: Sie hängt nur an der Vorderkante (layout.ts) und
// an der größten Tiefe und Höhe der Tribünen – jede Ausbaustufe darunter bleibt
// möglich. Mit Hülle entfallen Fassade und Dach der einzelnen Blöcke; die Hülle
// trägt ein gemeinsames Dach mit offener Mitte.
// Arten: lattice = Glas im weißen Rautengitter mit begrünten Bändern,
// light = Lichtfassade aus Kissen in Vereinsfarben, green = weiße Ringe mit
// begrünten Terrassen und Solardach.
// =============================================================================
import { Acc, P, V } from './acc';
import { Dim, Frame, pointAt } from './layout';
import type { Mat } from './palette';

export type HullKind = 'lattice' | 'light' | 'green';

/** Umlauf um das Stadion: Rahmen an der Stelle s (Meter, gemessen im Abstand D von der Vorderkante). */
export function ringOf(dim: Dim, D: number) {
  const sx = dim.fx - dim.r, sy = dim.fy - dim.r, arc = ((dim.r + D) * Math.PI) / 2;
  type Seg = { len: number; at: (t: number) => Frame };
  const corner = (cx: number, cy: number, a0: number): Seg => ({ len: arc, at: (t) => { const a = a0 + (t * Math.PI) / 2, c = Math.cos(a), s = Math.sin(a); return { x: cx + dim.r * c, y: cy + dim.r * s, nx: c, ny: s }; } });
  const line = (x0: number, y0: number, x1: number, y1: number, nx: number, ny: number): Seg => ({ len: Math.hypot(x1 - x0, y1 - y0), at: (t) => ({ x: x0 + (x1 - x0) * t, y: y0 + (y1 - y0) * t, nx, ny }) });
  const segs = [corner(sx, sy, 0), line(sx, dim.fy, -sx, dim.fy, 0, 1), corner(-sx, sy, Math.PI / 2), line(-dim.fx, sy, -dim.fx, -sy, -1, 0),
    corner(-sx, -sy, Math.PI), line(-sx, -dim.fy, sx, -dim.fy, 0, -1), corner(sx, -sy, Math.PI * 1.5), line(dim.fx, -sy, dim.fx, sy, 1, 0)];
  const total = segs.reduce((n, s) => n + s.len, 0);
  const at = (s: number): Frame => {
    let r = ((s % total) + total) % total;
    for (const g of segs) { if (r <= g.len) return g.at(r / g.len); r -= g.len; }
    return segs[0].at(0);
  };
  return { total, at };
}
/** Richtung eines Rahmens um das Stadion (für Wellen, die rundum stetig sind). */
const angle = (f: Frame) => Math.atan2(f.y + f.ny * 20, f.x + f.nx * 20);

/** Zieht einen Querschnitt, der sich von Rahmen zu Rahmen ändern darf, einmal rundum; `mats[k]` färbt die Kante k → k+1. */
function around(acc: Acc, ring: ReturnType<typeof ringOf>, n: number, mats: (Mat | null)[], prof: (f: Frame, i: number) => P[]) {
  let prev: V[] | null = null;
  for (let i = 0; i <= n; i++) {
    const f = ring.at((ring.total * i) / n), cur = prof(f, i).map((p) => pointAt(f, p[0], p[1]));
    if (prev) for (let k = 0; k + 1 < cur.length; k++) { const m = mats[k]; if (m) acc.quad(m, prev[k], prev[k + 1], cur[k + 1], cur[k]); }
    prev = cur;
  }
}
const box = (d0: number, z0: number, d1: number, z1: number): P[] => [[d0, z0], [d1, z0], [d1, z1], [d0, z1], [d0, z0]];

/** Sockel mit verglastem Umgang und auskragender Platte (Eingangsebene). */
function podium(acc: Acc, ring: ReturnType<typeof ringOf>, D: number, zP: number, out: number) {
  const n = Math.round(ring.total / 6);
  around(acc, ring, n, ['glass'], () => [[D + 0.6, 0], [D + 0.6, zP - 0.7]]);
  around(acc, ring, n, ['shell', 'shell', 'shell', 'soffit'], () => box(D - 1, zP - 0.7, D + out, zP));
  around(acc, ring, n, ['concrete', 'concrete'], () => [[D + out + 1.5, 0], [D + out + 1.5, 0.45], [D + 0.6, 0.45]]);
  // Stützen als V unter der Platte, dazwischen Eingänge mit dunklem Rahmen
  const cols = Math.round(ring.total / 14);
  for (let k = 0; k < cols; k++) {
    const s = (ring.total * k) / cols, f = ring.at(s);
    for (const ds of [-2.6, 2.6]) acc.beam('shell', pointAt(f, D + out - 1.6, 0.45), pointAt(ring.at(s + ds), D + out - 0.9, zP - 0.7), 0.55);
    const g = ring.at(s + ring.total / cols / 2);
    acc.box('dark', g, -3, 3, D + 0.5, D + 0.9, 0.45, 3.6);
    acc.box('glassClear', g, -2.7, 2.7, D + 0.85, D + 1, 0.6, 3.3);
  }
}

/** Gemeinsames Dach: von der Hüllen-Oberkante nach innen bis zur offenen Mitte; `parts` = Anteile von außen nach innen. */
function roof(acc: Acc, ring: ReturnType<typeof ringOf>, outer: (f: Frame) => P, zIn: number, parts: [number, Mat][], rib: Mat, screen: boolean) {
  const n = Math.round(ring.total / 5), dIn = -3.5;
  const line = (f: Frame): P[] => { const o = outer(f); let u = 0; const pts: P[] = [o]; for (const [w] of parts) { u += w; const e = 1 - (1 - u) * (1 - u); pts.push([o[0] + (dIn - o[0]) * u, o[1] + (zIn - o[1]) * e]); } return pts; };
  around(acc, ring, n, parts.map((p) => p[1]), line);
  // Druckring innen, Rand außen, Sparren
  around(acc, ring, n, ['steel', 'steel', 'steel', 'steel'], () => box(dIn - 0.5, zIn - 0.9, dIn + 0.5, zIn + 0.3));
  around(acc, ring, n, [rib, rib, rib, rib], (f) => { const o = outer(f); return box(o[0] - 0.5, o[1] - 0.6, o[0] + 0.6, o[1] + 0.5); });
  const ribs = Math.round(ring.total / 9);
  for (let k = 0; k < ribs; k++) { const f = ring.at((ring.total * k) / ribs), o = outer(f); acc.beam(rib, pointAt(f, o[0], o[1] + 0.25), pointAt(f, dIn, zIn + 0.25), 0.32); }
  if (screen) around(acc, ring, n, ['boardCase', 'screenLed', 'boardCase'], () => [[dIn - 0.6, zIn - 0.9], [dIn - 0.9, zIn - 1.2], [dIn - 0.9, zIn - 4.6], [dIn - 0.6, zIn - 4.9]]);
}

/** Baut die Hülle; `depth`/`top` = größte Tiefe und Höhe der Tribünen. Rückgabe: Gesamthöhe. */
export function buildHull(acc: Acc, dim: Dim, kind: HullKind, depth: number, top: number): number {
  const D = depth + 1.5, ring = ringOf(dim, D + 5), Hr = top + 6.5, zIn = Hr + 5 + (D + 3) * 0.05;
  if (kind === 'green') {
    // Weiße Ringe, je Geschoss eine begrünte Terrasse; die Breite schwingt von Ring zu Ring
    const lv = Math.max(3, Math.round(Hr / 5.2)), n = Math.round(ring.total / 5);
    const ext = (k: number, f: Frame) => 3 + (lv - k) * 1.1 + 1.5 * Math.sin(k * 2.4 + 2 * angle(f));
    for (let k = 0; k <= lv; k++) {
      const z = (Hr * k) / lv;
      if (k > 0) {
        // Platte mit hoher weißer Brüstung; dahinter ein Pflanzstreifen, der nur knapp darüber schaut
        around(acc, ring, n, ['shell', 'roofGreen', 'shell', 'shell', 'shell', 'soffit'], (f) => { const e = D + ext(k, f); return [[D - 0.6, z], [D + 0.4, z], [e - 0.5, z + 0.05], [e - 0.5, z + 0.75], [e, z + 0.75], [e, z - 1.1], [D - 0.6, z - 0.6]]; });
        for (let q = 0; q < Math.round(ring.total / 16); q++) { const f = ring.at(q * 16 + k * 5), e = D + ext(k, f); if ((q + k) % 3) acc.box('hedge', f, -5.5, 5.5, e - 1.9, e - 0.6, z, z + 1.15); }
      }
      if (k < lv) around(acc, ring, n, [k === 0 ? 'glassClear' : 'glass'], () => [[D + 0.3, z], [D + 0.3, z + Hr / lv - 0.75]]);
    }
    for (let k = 0; k < Math.round(ring.total / 11); k++) { const f = ring.at(k * 11 + 3); acc.beam('shell', pointAt(f, D + 0.5, 0), pointAt(f, D + 0.5, Hr), 0.6); }
    roof(acc, ring, (f) => [D + ext(lv, f) - 0.4, Hr + 0.4], zIn, [[0.1, 'roofGreen'], [0.03, 'shell'], [0.17, 'solar'], [0.02, 'shell'], [0.17, 'solar'], [0.02, 'shell'], [0.17, 'solar'], [0.03, 'shell'], [0.29, 'hullGlass']], 'shell', false);
    return zIn + 1;
  }
  const light = kind === 'light', zP = 6.2, out = light ? 6.5 : 8;
  podium(acc, ring, D, zP, out);
  // Bauchige Schale über dem Sockel: Dreiecksnetz, je Reihe um eine halbe Masche versetzt
  const rows = light ? 9 : 6, cells = light ? Math.round(ring.total / 4.6 / 7) * 7 : Math.round(ring.total / 6.4 / 11) * 11, w = ring.total / cells;
  const wave = (f: Frame) => (light ? 2.6 + 2.6 * Math.cos(2 * angle(f)) + 1.2 * Math.sin(5 * angle(f)) : 0);
  const sect = (f: Frame, u: number): P => [D + 1.8 + (light ? 4.5 : 5.5) * Math.sin(Math.PI * (0.1 + 0.8 * u)), zP + (Hr + wave(f) - zP) * u];
  const node = (i: number, j: number): V => { const f = ring.at((i + j / 2) * w), p = sect(f, j / rows); return pointAt(f, p[0], p[1]); };
  // beide Dreiecke einer Masche tragen dieselbe Farbe: saubere schräge Bänder (Pflanzwand bzw. Vereinsfarbe und Weiß)
  const tone = (i: number): Mat => (light ? (i % 7 < 4 ? 'hullLedA' : 'hullLedB') : i % 11 < 2 ? 'hullGreen' : 'hullGlass');
  for (let j = 0; j < rows; j++) for (let i = 0; i < cells; i++) {
    const a = node(i, j), b = node(i + 1, j), c = node(i, j + 1), d = node(i + 1, j + 1);
    acc.tri(tone(i), a, b, c); acc.tri(tone(i), b, d, c);
    const t = light ? 0.14 : 0.36, m: Mat = light ? 'steel' : 'shell';
    acc.beam(m, a, c, t); acc.beam(m, b, c, t);
    if (light) acc.beam(m, a, b, t);
  }
  const n = Math.round(ring.total / 5);
  around(acc, ring, n, ['shell', 'shell', 'shell', 'shell'], (f) => { const p = sect(f, 0); return box(p[0] - 0.4, p[1] - 0.2, p[0] + 0.5, p[1] + 0.5); });
  roof(acc, ring, (f) => sect(f, 1), zIn + (light ? 2 : 0), light ? [[0.72, 'roofDark'], [0.28, 'hullGlass']] : [[0.5, 'membrane'], [0.5, 'hullGlass']], light ? 'steel' : 'shell', true);
  return zIn + 3;
}
