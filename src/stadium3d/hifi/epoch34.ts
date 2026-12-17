// =============================================================================
// STADIONTYPEN AB 2022 UND IN DEN 2030ERN IN FOTOQUALITÄT (Wunsch Pascal
// 16.12.2026). Ab 2022: A Terrakotta-Stäbe mit dunklem Ringdach, B gedrehte
// weiße Lamellen, C Rautengitter mit Lichtband und Kissendach (wie die Probe
// „moderne Arena“), D gebänderte Hülle mit Membranring, E Aluminium-Lamellen
// waagerecht. 2030er: A Holzrahmen mit Gründach, B V-Stützen und Gründach als
// Welle, C Faltdach über Rautengitter, D geschwungene Dachkante, E Medienfassade
// mit Leuchtbändern unter einem Solarring.
// =============================================================================
import type { P } from '../acc';
import { RAINBOW_N, type Mat } from '../palette';
import { roofBase, type Ctx } from './epoch0';
import { loft, roofRing, wave } from './epoch2';
import { rect, type Kit } from './kit';

/** Stäbe (Lamellen, Terrakotta) senkrecht vor der Fassade in Tiefe d, Abstand `gap`, Querschnitt w × depth; `twist` dreht sie nach unten. */
function fins(k: Kit, m: Mat, d: number, z0: number, z1: number, gap: number, w: number, depth: number, twist = 0) {
  const L = k.len(d), n = Math.max(2, Math.round(L / (k.hi ? gap : gap * 3)));
  for (let i = 0; i <= n; i++) {
    const t = i / n, a = k.atu(t, 0, d, z0), b = k.atu(t, twist, d, z1);
    if (twist) k.beam(m, a, b, w * 2);
    else k.sweep(m, rect(d, z0, d + depth, z1), Math.max(0, t - w / L), Math.min(1, t + w / L));
  }
}
/** Rautengitter aus Rohren in Tiefe d bis zur Höhe h, Feldbreite `bay`; waagerechte Ringe an den Knoten. */
function diagrid(k: Kit, m: Mat, d0: number, z0: number, h: number, bay = 4.5, r = 0.22, dTop = d0) {
  const dAt = (z: number) => d0 + ((dTop - d0) * (z - z0)) / Math.max(1, h - z0), d = d0;
  const L = k.len(d), n = Math.max(2, Math.round(L / bay)), rows = Math.max(1, Math.round((h - z0) / (bay * 1.1)));
  for (let j = 0; j < rows; j++) {
    const za = z0 + ((h - z0) * j) / rows, zb = z0 + ((h - z0) * (j + 1)) / rows, off = j % 2 ? 0.5 : 0;
    for (let i = 0; i < n + 1; i++) {
      const ta = Math.min(1, Math.max(0, (i + off - 0.5) / n)), tb = Math.min(1, Math.max(0, (i + off) / n)), tc = Math.min(1, Math.max(0, (i + off + 0.5) / n));
      if (ta < tb) k.cyl(m, k.at(ta, dAt(za), za), k.at(tb, dAt(zb), zb), r, 8, false);
      if (tc > tb) k.cyl(m, k.at(tc, dAt(za), za), k.at(tb, dAt(zb), zb), r, 8, false);
    }
    k.sweep(m, rect(dAt(zb) - 0.15, zb - 0.12, dAt(zb) + 0.15, zb + 0.12));
  }
  k.sweep(m, rect(d - 0.2, z0 - 0.15, d + 0.2, z0 + 0.15));
}

// ----------------------------------------------------------------------------- ab 2022
function facadeA3(c: Ctx) {
  const { k, prof } = c, db = prof.depth, zb = prof.height;
  k.sweep('dark', rect(db, 0, db + 0.3, zb + 1.1));
  k.glazing(db + 0.3, 0.3, zb + 1.1, 1.8, 3.4);
  fins(k, 'brick', db + 0.7, 0, zb + 1.5, 0.6, 0.09, 0.35);
  k.sweep('brick', rect(db + 0.6, zb + 1.3, db + 1.15, zb + 1.7));
}
function facadeB3(c: Ctx) {
  const { k, prof } = c, db = prof.depth, zb = prof.height;
  k.sweep('dark', rect(db, 0, db + 0.3, zb + 1.1));
  k.glazing(db + 0.3, 0.3, zb + 1.1, 1.5, 3.4);
  // gedrehte Lamellen: unten schräg, oben gerade – wirken wie ein Vorhang
  fins(k, 'shell', db + 1.4, 0.4, zb + 2.2, 1.1, 0.16, 0, 1.6);
  k.sweep('shell', rect(db + 0.9, zb + 2.1, db + 1.9, zb + 2.5));
}
/** Farbe des Regenbogen-Lichtbands an einem Punkt: Winkel um die Spielfeldmitte, 24 Töne (palette.ts RAINBOW). */
export function rainbowAt(x: number, y: number): Mat {
  const a = (Math.atan2(y, x) / (Math.PI * 2) + 1) % 1;
  return `rgb${Math.floor(a * RAINBOW_N) % RAINBOW_N}` as Mat;
}
/**
 * Arena mit Regenbogen-Lichtband (Probe „moderne Arena“ im Spiel, Wunsch Pascal 17.12.2026): dunkle Glashaut mit
 * waagerechten Leuchtstreifen, deren Farbe rund um das Stadion durch den Regenbogen läuft; davor ein nach oben
 * ausgestelltes Rautengitter aus weißen Rohren, oben ein Druckring als Fachwerk.
 */
function facadeC3(c: Ctx) {
  const { k, prof } = c, db = prof.depth, zb = prof.height, top = zb + 2.4;
  k.sweep('concrete', rect(db, 0, db + 0.5, 0.6));
  k.sweep('dark', rect(db, 0.6, db + 0.2, top));
  // Leuchtstreifen: Abschnitte von 3 m, Farbe nach dem Winkel des Abschnitts
  const L = k.len(db + 0.3), n = Math.max(3, Math.round(L / (k.hi ? 3 : 6))), gap = k.hi ? 0.55 : 1.1;
  for (let i = 0; i < n; i++) {
    const t0 = i / n, t1 = (i + 1) / n, p = k.at((t0 + t1) / 2, db, 0), m = rainbowAt(p[0], p[1]);
    for (let z = 1.2; z < top - 0.4; z += gap) k.sweep(m, rect(db + 0.2, z, db + 0.32, z + 0.14), t0, t1);
  }
  diagrid(k, 'shell', db + 1.4, 0.4, top, 5.5, 0.26, db + 3.2);
  // Druckring: Ober- und Untergurt mit Diagonalen
  k.sweep('shell', rect(db + 2.9, top - 0.2, db + 3.6, top + 0.25));
  k.sweep('shell', rect(db + 1.6, top - 1.9, db + 2.1, top - 1.5));
  k.bays(5.5, db + 2.6, (t, j) => k.sec('shell', t, [db + 1.85, top - 1.7], [db + 3.25, top], 0.18));
}
function roofCushion(c: Ctx, m: Mat = 'membrane') {
  const { k, prof } = c, { full, dB, zB, dF, standZ } = roofBase(c), zF = zB + (dB - dF) * 0.1, zAt = (d: number) => zB + ((zF - zB) * (dB - d)) / (dB - dF);
  // Kissen quer zum Block, je 3 m: Haut aus Querschnitten, die zwischen den Rippen anschwellen
  const L = k.len(dB), nb = Math.max(4, Math.round(L / 3)), sub = k.hi ? 4 : 2, n = nb * sub, ds = [0, 0.25, 0.5, 0.75, 1].map((s) => dF + (dB - dF) * s);
  loft(k, m, n, (_f, i) => { const bump = 0.45 * Math.sin((Math.PI * (i % sub)) / sub); return ds.map((d, j) => [d, zAt(d) + 0.2 + bump * Math.sin((Math.PI * j) / 4)] as P).concat(ds.slice().reverse().map((d) => [d, zAt(d)] as P)); });
  k.bays(3, dB, (t) => k.sec('steel', t, [dB, zB + 0.15], [dF, zF + 0.15], 0.22));
  k.sweep('steel', [[dF - 0.6, zF], [dF - 0.1, zF - 0.6], [dF + 0.4, zF], [dF - 0.1, zF + 0.5]]);
  k.sweep('steel', rect(dB - 0.3, zB - 0.6, dB + 0.5, zB + 0.5));
  k.bays(9, dB, (t) => {
    k.sec('steel', t, [prof.depth - 0.3, prof.height], [prof.depth - 0.3, zB - 0.6], 0.45);
    k.truss('steel', t, [[dB, zB - 0.1], [dF, zF - 0.1]], [[dB, zB - 2.8], [dF + 0.2, zF - 0.8]], Math.max(5, Math.round((dB - dF) / 3)), 0.24, 0.12);
    if (!full) k.sec('steel', t, [dF + 1, standZ(dF + 1)], [dF + 1, zAt(dF + 1) - 0.8], 0.32);
  });
}
function facadeD3(c: Ctx) {
  const { k, prof, b } = c, db = prof.depth, zb = prof.height, top = zb + (b.roof !== 'none' ? 5.2 : 1.1), bulge = Math.min(6, 2 + top * 0.15);
  k.sweep('dark', rect(db, 0, db + 0.3, top));
  k.glazing(db + 0.3, 0.3, Math.min(top, zb + 1.1), 1.5, 3.4);
  // waagerechte weiße Bänder mit Luft dazwischen, nach außen gewölbt
  const n = Math.max(6, Math.round(k.len(db) / (k.hi ? 4 : 8))), rows = Math.max(3, Math.round(top / 1.6));
  for (let j = 0; j < rows; j++) {
    const u = (j + 0.5) / rows, dd = db + 0.6 + bulge * Math.sin(Math.PI * Math.min(1, u * 1.05)) * (1 - u * 0.3), z = top * u;
    // Entwurf: Bänder weben auf und ab (gegenläufig je Reihe)
    loft(k, 'shell', n, (f) => { const o = wave(1.6, f) * (j % 2 ? 1 : -1); return [[dd, z + o - 0.5], [dd + 0.3, z + o - 0.5], [dd + 0.3, z + o + 0.5], [dd, z + o + 0.5]]; });
  }
}
function facadeE3(c: Ctx) {
  const { k, prof } = c, db = prof.depth, zb = prof.height;
  k.sweep('dark', rect(db, 0, db + 0.3, zb + 1.1));
  k.glazing(db + 0.3, 0.3, zb + 1.1, 1.8, 3.4);
  // waagerechte Aluminium-Lamellen alle 0,45 m (einfache Stufe: 1,35 m), leicht schräg
  const step = k.hi ? 0.5 : 1;
  for (let z = 0.6; z < zb + 1.6; z += step) { const fl = (z / (zb + 1.6)) * 0.9; k.sweep('shell', [[db + 0.8 + fl, z], [db + 1.7 + fl, z - 0.1], [db + 1.7 + fl, z - 0.02], [db + 0.8 + fl, z + 0.08]]); }
  k.bays(6, db, (t) => k.sec('steel', t, [db + 1.1, 0], [db + 1.1, zb + 1.5], 0.16));
}

// ----------------------------------------------------------------------------- 2030er
/** Pflanzen in einem Pflanztrog in Tiefe d, Höhe z: Büsche als kleine Kugeln, dazu herabhängende Ranken (Wunsch Pascal 17.12.2026: echte Pflanzen statt grüner Streifen). */
function plants(k: Kit, d: number, z: number, gap: number, hang: number, seed = 1) {
  const L = k.len(d), n = Math.max(2, Math.round(L / (k.hi ? gap : gap * 2.5)));
  let s = seed * 7919;
  const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  const mats: Mat[] = ['hedge', 'treeLight', 'treeDark'];
  for (let i = 0; i < n; i++) {
    const t = (i + rnd() * 0.8) / n, r = 0.45 + rnd() * 0.45, m = mats[Math.floor(rnd() * 3)], dd = d + rnd() * 0.3;
    const c = k.at(t, dd, z + r * 0.6), f = k.f(t), j = () => 0.75 + rnd() * 0.5;
    // unregelmäßiges Oktaeder als Busch
    const tx = -f.ny, ty = f.nx, pts: [number, number, number][] = [
      [c[0] + tx * r * j(), c[1] + ty * r * j(), c[2]], [c[0] - tx * r * j(), c[1] - ty * r * j(), c[2]],
      [c[0] + f.nx * r * j(), c[1] + f.ny * r * j(), c[2]], [c[0] - f.nx * r * j(), c[1] - f.ny * r * j(), c[2]],
      [c[0], c[1], c[2] + r * 1.1 * j()], [c[0], c[1], c[2] - r * 0.6],
    ];
    for (const [a, b] of [[0, 2], [2, 1], [1, 3], [3, 0]]) { k.acc.tri(m, pts[a], pts[b], pts[4]); k.acc.tri(m, pts[b], pts[a], pts[5]); }
    // Ranke hängt über die Kante nach außen und unten
    if (hang > 0 && rnd() < 0.45) {
      const h = hang * (0.4 + rnd() * 0.6), w = 0.18 + rnd() * 0.15, o = d + 0.75;
      const a = k.atu(t, -w, o, z + 0.1), b = k.atu(t, w, o, z + 0.1), cc = k.atu(t, w * 0.4, o + 0.15, z - h), dq = k.atu(t, -w * 0.6, o + 0.1, z - h * 0.8);
      k.acc.quad(rnd() < 0.5 ? 'hedge' : 'treeLight', a, b, cc, dq);
    }
  }
}
function facadeA4(c: Ctx) {
  const { k, prof } = c, db = prof.depth, zb = prof.height;
  k.sweep('dark', rect(db, 0, db + 0.3, zb + 1.1));
  k.glazing(db + 0.3, 0.3, zb + 1.1, 1.5, 3.4, 0, 1, 'bench');
  // Entwurf: Raster aus Brettschichtholz-Stützen und -Riegeln, Andreaskreuze in jedem dritten Feld, Pflanzen auf jedem Geschossbalkon
  k.bays(4.5, db + 1, (t, i, n) => {
    k.sec('bench', t, [db + 1.1, 0], [db + 1.1, zb + 1.3], 0.5);
    if (i % 3 === 1 && i < n) { const t2 = (i + 1) / n; for (let z = 0; z < zb - 1; z += 3.4) { const z2 = Math.min(zb + 1.2, z + 3.4); k.beam('bench', k.at(t, db + 1.15, z), k.at(t2, db + 1.15, z2), 0.26); k.beam('bench', k.at(t2, db + 1.15, z), k.at(t, db + 1.15, z2), 0.26); } }
  });
  let j = 0;
  for (let z = 3.4; z < zb + 0.5; z += 3.4) { k.sweep('bench', rect(db + 0.8, z - 0.3, db + 1.5, z + 0.1)); k.sweep('earth', rect(db + 0.95, z + 0.1, db + 1.4, z + 0.3)); plants(k, db + 1, z + 0.25, 0.9, 2.6, ++j); }
  k.sweep('bench', rect(db + 0.7, zb + 1.2, db + 1.5, zb + 1.8));
  if (k.hi) plants(k, db + 0.9, zb + 1.8, 1.6, 0, 99);
}
function roofTimber(c: Ctx) {
  const { k, prof } = c, { full, dB, zB, dF, standZ } = roofBase(c), zF = zB + (dB - dF) * 0.1, zAt = (d: number) => zB + ((zF - zB) * (dB - d)) / (dB - dF);
  k.sweep('roofGreen', [[dF + 1.5, zF + 0.35], [dB, zB + 0.35], [dB, zB + 0.55], [dF + 1.5, zAt(dF + 1.5) + 0.55]]);
  k.sweep('bench', [[dF, zF], [dB, zB], [dB, zB + 0.35], [dF, zF + 0.3]]);
  k.sweep('glassClear', [[dF, zF + 0.3], [dF + 1.5, zAt(dF + 1.5) + 0.3], [dF + 1.5, zAt(dF + 1.5) + 0.35], [dF, zF + 0.35]]);
  // Holzrippen unter dem Dach alle 3 m (gekrümmt: zwei Abschnitte), Stahlstützen hinten
  k.bays(3, dB, (t) => { const dm = (dF + dB) / 2; k.sec('bench', t, [dB, zB - 0.4], [dm, zAt(dm) - 0.9], 0.4); k.sec('bench', t, [dm, zAt(dm) - 0.9], [dF + 0.3, zF - 0.15], 0.34); });
  k.bays(9, dB, (t) => {
    k.sec('bench', t, [prof.depth - 0.3, prof.height], [prof.depth - 0.3, zB - 0.4], 0.6);
    if (!full) k.sec('bench', t, [dF + 1, standZ(dF + 1)], [dF + 1, zAt(dF + 1) - 0.5], 0.4);
  });
}
function facadeB4(c: Ctx) {
  const { k, prof } = c, db = prof.depth, zb = prof.height;
  k.sweep('dark', rect(db, 0, db + 0.4, zb + 1.1));
  k.glazing(db + 0.4, 0.3, zb - 1.3, 1.5, 3.4);
  k.bays(9, db, (t, i, n) => { if (i === n) return; const tm = t + 0.5 / n; for (const t2 of [t, (i + 1) / n]) k.cyl('shell', k.at(tm, db + 3.2, 0.3), k.at(t2, db + 0.9, zb - 1.2), 0.42, 14); k.cyl('concrete', k.at(tm, db + 3.2, 0), k.at(tm, db + 3.2, 0.4), 0.9, 14); });
  k.sweep('shell', rect(db - 0.2, zb - 1.3, db + 1.2, zb + 1.2));
  if (k.hi) k.sweep('roofGreen', rect(db + 0.2, zb + 1.2, db + 1.1, zb + 1.5));
}
function roofWave4(c: Ctx, amp: number, m: Mat, edge: Mat = 'shell') {
  const { k, prof } = c, { full, dB, zB, dF, standZ } = roofBase(c), rise = (dB - dF) * 0.1;
  const n = Math.max(10, Math.round(k.len(dB) / (k.hi ? 3 : 8)));
  loft(k, m, n, (f) => { const o = wave(amp, f); return [[dF, zB + rise + o], [dB, zB + o], [dB, zB + o + 0.45], [dF, zB + rise + o + 0.3]]; });
  loft(k, edge, n, (f) => { const o = wave(amp, f); return [[dF - 0.6, zB + rise + o - 0.1], [dF + 0.4, zB + rise + o - 0.55], [dF + 0.6, zB + rise + o + 0.5], [dF - 0.4, zB + rise + o + 0.6]]; });
  k.bays(8, dB, (t) => {
    const o = wave(amp, k.f(t));
    k.sec('steel', t, [prof.depth - 0.3, prof.height], [prof.depth - 0.3, zB + o - 0.2], 0.45);
    k.truss('steel', t, [[dB, zB + o - 0.05], [dF + 0.3, zB + rise + o - 0.05]], [[dB, zB + o - 2.4], [dF + 0.6, zB + rise + o - 0.7]], 6, 0.22, 0.1);
    if (!full) k.sec('steel', t, [dF + 1, standZ(dF + 1)], [dF + 1, zB + rise + o - 0.6], 0.32);
  });
}
function facadeC4(c: Ctx) {
  const { k, prof } = c, db = prof.depth, zb = prof.height;
  k.sweep('concrete', rect(db, 0, db + 0.4, 0.5));
  k.glazing(db + 0.1, 0.5, zb + 1.1, 1.5, 3);
  diagrid(k, 'shell', db + 1.4, 0.4, zb + 1.6, 5, 0.32);
}
function roofFold(c: Ctx) {
  const { k, prof } = c, { full, dB, zB, dF, standZ } = roofBase(c), m = c.roofMat ?? 'roof', rise = (dB - dF) * 0.05;
  // Entwurf (Pascal 17.12.2026: Dach war falsch): große dreieckige Faltplatten, Grate im Zickzack von innen nach außen,
  // zwei Reihen Dreiecke über die Dachtiefe, Kante vorn als glatter Ring
  const n = Math.max(6, Math.round(k.len(dB) / 11)) * 2, amp = Math.min(2.6, (dB - dF) * 0.12), dm = (dF + dB) / 2;
  const zAt = (d: number) => zB + ((rise) * (dB - d)) / (dB - dF);
  const up = (i: number, row: number) => ((i + row) % 2 ? amp : 0);
  loft(k, m, n, (_f, i) => [[dF + 0.4, zAt(dF + 0.4) + up(i, 0)], [dm, zAt(dm) + up(i, 1)], [dB, zB + up(i, 0) * 0.5], [dB, zB + up(i, 0) * 0.5 + 0.3], [dm, zAt(dm) + up(i, 1) + 0.3], [dF + 0.4, zAt(dF + 0.4) + up(i, 0) + 0.3]]);
  k.sweep('shell', rect(dF - 0.3, zAt(dF) - 0.3, dF + 0.6, zAt(dF) + amp * 0.5 + 0.4));
  k.sweep('shell', rect(dB - 0.2, zB - 0.4, dB + 0.6, zB + amp * 0.5 + 0.5));
  for (let i = 0; i <= n; i += 2) {
    const t = i / n;
    k.sec('steel', t, [prof.depth - 0.3, prof.height], [prof.depth - 0.3, zB], 0.5);
    if (!full) k.sec('steel', t, [dF + 1, standZ(dF + 1)], [dF + 1, zAt(dF + 1) - 0.3], 0.32);
  }
}
function facadeD4(c: Ctx) {
  const { k, prof, b } = c, db = prof.depth, zb = prof.height, top = b.roof !== 'none' ? roofBase(c).zB - 0.4 : zb + 1.1;
  // Entwurf (Pascal 17.12.2026: „komplett andere Form“): dunkles Glas über die ganze Höhe, davor schräg geneigte,
  // leicht nach außen gewölbte weiße Rippen bis unter den dicken weißen Dachrand
  k.sweep('dark', rect(db, 0, db + 0.3, top));
  k.glazing(db + 0.3, 0.3, top, 2.2, 99);
  const bow = (u: number) => 0.7 + 1.1 * Math.sin(Math.PI * u);
  k.bays(5.5, db, (t, i, nn) => {
    if (i === nn) return;
    const t2 = Math.min(1, t + 1.3 / nn), seg = 6;
    for (let q = 0; q < seg; q++) {
      const u0 = q / seg, u1 = (q + 1) / seg;
      k.beam('shell', k.at(t + (t2 - t) * u0, db + bow(u0), top * u0), k.at(t + (t2 - t) * u1, db + bow(u1), top * u1), 0.55);
    }
  });
  k.sweep('shell', rect(db - 0.2, -0.05, db + 1.2, 0.35));
}
function roofD4(c: Ctx) {
  const { k } = c, { dB, zB, dF } = roofBase(c);
  roofRing(c, 'membrane', false, 0.05);
  // dicker, gerundeter weißer Rand, der über die Fassade auskragt; heller Grauring an der Innenkante
  k.sweep('shell', [[dB - 0.5, zB - 1.6], [dB + 1.6, zB - 1.4], [dB + 2.5, zB - 0.6], [dB + 2.6, zB + 0.2], [dB + 2, zB + 0.8], [dB - 0.5, zB + 0.9]]);
  const zF = zB + (dB - dF) * 0.05;
  k.sweep('roof', rect(dF - 0.4, zF - 0.5, dF + 2.4, zF + 0.45));
}
function facadeE4(c: Ctx) {
  const { k, prof } = c, db = prof.depth, zb = prof.height;
  k.sweep('dark', rect(db, 0, db + 0.5, zb + 1.1));
  k.glazing(db + 0.45, 0.3, zb + 1.1, 3, 99);
  // Entwurf (Pascal 17.12.2026: Farben passten nicht): breite rote Leuchtbänder, dazwischen schmale weiße Lichtlinien,
  // im untersten Geschoss Glas frei
  const rows = Math.max(4, Math.round((zb - 2.6) / 1.5));
  for (let j = 0; j < rows; j++) {
    const z0 = 3 + ((zb - 1.8) * j) / rows, z1 = 3 + ((zb - 1.8) * (j + 1)) / rows;
    k.sweep('ledRed', rect(db + 0.5, z0 + 0.12, db + 0.62, z1 - 0.12));
    k.sweep('hullLedB', rect(db + 0.5, z1 - 0.07, db + 0.66, z1 + 0.07));
  }
  k.sweep('hullLedB', rect(db + 0.5, 2.85, db + 0.66, 3));
  k.sweep('steel', rect(db - 0.1, zb + 1.05, db + 0.7, zb + 1.35));
}
function roofE4(c: Ctx) {
  const { k } = c, { dB, zB, dF } = roofBase(c), rise = 0.12, zF = zB + (dB - dF) * rise, zAt = (d: number) => zB + ((zF - zB) * (dB - d)) / (dB - dF);
  roofRing(c, 'solar', true, rise);
  // Solarmodule als Feld: weiße Stege quer alle 4,5 m und drei Längsfugen, weiß leuchtende Dachkante
  k.bays(4.5, dB, (t) => k.sec('shell', t, [dB, zB + 0.3], [dF, zF + 0.25], 0.12));
  for (const u of [0.25, 0.5, 0.75]) { const d = dF + (dB - dF) * u, z = zAt(d) + 0.27; k.sweep('shell', rect(d - 0.07, z - 0.02, d + 0.07, z + 0.04)); }
  k.sweep('hullLedB', rect(dB - 0.1, zB - 0.5, dB + 0.6, zB + 0.35));
  k.sweep('hullLedB', rect(dF - 0.6, zF - 0.35, dF + 0.1, zF + 0.3));
}

export const EPOCH3: Record<string, { facade: (c: Ctx) => void; roof: (c: Ctx) => void }> = {
  A: { facade: facadeA3, roof: (c) => roofRing(c, c.roofMat ?? 'roofDark', true) },
  B: { facade: facadeB3, roof: (c) => roofRing(c, 'membrane', false, 0.1) },
  C: { facade: facadeC3, roof: (c) => roofCushion(c) },
  D: { facade: facadeD3, roof: (c) => roofRing(c, 'membrane', true) },
  E: { facade: facadeE3, roof: (c) => roofRing(c, 'roof', false) },
};
export const EPOCH4: Record<string, { facade: (c: Ctx) => void; roof: (c: Ctx) => void }> = {
  A: { facade: facadeA4, roof: roofTimber },
  B: { facade: facadeB4, roof: (c) => roofWave4(c, 4, 'roofGreen', 'concrete') },
  C: { facade: facadeC4, roof: roofFold },
  D: { facade: facadeD4, roof: roofD4 },
  E: { facade: facadeE4, roof: roofE4 },
};
