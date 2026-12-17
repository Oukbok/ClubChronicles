// =============================================================================
// STADIONTYPEN AB 2003 IN FOTOQUALITÄT (Wunsch Pascal 16.12.2026): A Ziegelbögen
// mit Glasband und dunklem Kragdach auf Rohrfachwerk, B Wellendach über
// Aluminium-Lamellen, C hohe Masten mit Seilen über Glasfassade, D runde weiße
// Hülle mit Membranring, E Reihe weißer Stahlbögen über Glasfassade.
// =============================================================================
import type { P } from '../acc';
import { frameOf, pointAt, type Frame } from '../layout';
import type { Mat } from '../palette';
import { BLOCK_SIDE } from '../../engine/stadiumBlocks';
import { roofBase, type Ctx } from './epoch0';
import { rect, type Kit } from './kit';

/** Welle entlang des Stadions: über den Geraden hoch, hinter den Toren tief (wie styleParts.ts). */
export const wave = (amp: number, f: Frame) => -amp * Math.cos(2 * Math.atan2(f.y, f.x)) * 0.5 + amp * 0.5;
/** Haut aus Querschnitten an n+1 Stellen (Profil darf sich ändern). */
export function loft(k: Kit, m: Mat, n: number, prof: (f: Frame, i: number) => P[], closed = true, t0 = 0, t1 = 1) {
  let prev: [number, number, number][] | null = null;
  for (let i = 0; i <= n; i++) {
    const f = frameOf(k.dim, k.id, t0 + ((t1 - t0) * i) / n), cur = prof(f, i).map((p) => pointAt(f, p[0], p[1]));
    if (prev) for (let j = 0; j < cur.length - (closed ? 0 : 1); j++) { const q = (j + 1) % cur.length; k.acc.quad(m, prev[j], prev[q], cur[q], cur[j]); }
    prev = cur;
  }
}
/** Leichtes Ringdach: Haut steigt zur Innenkante, Druckring vorn (Rohr), Zugring hinten, Speichen auf Wunsch. */
export function roofRing(c: Ctx, m: Mat, spokes: boolean, rise = 0.12) {
  const { k, prof } = c, { full, dB, zB, dF, standZ } = roofBase(c), zF = zB + (dB - dF) * rise, zAt = (d: number) => zB + ((zF - zB) * (dB - d)) / (dB - dF);
  k.sweep(m, [[dF, zF], [dB, zB], [dB, zB + 0.25], [dF, zF + 0.2]]);
  if (m !== 'membrane' && m !== 'solar') k.ribs(m, [[dF, zF + 0.2], [dB, zB + 0.25]], 0.3);
  k.sweep('steel', [[dF - 0.5, zF - 0.1], [dF - 0.1, zF - 0.55], [dF + 0.4, zF - 0.1], [dF - 0.1, zF + 0.4]]);
  k.sweep('steel', rect(dB - 0.3, zB - 0.6, dB + 0.5, zB + 0.4));
  k.bays(spokes ? 6 : 9, dB, (t) => {
    k.sec('steel', t, [prof.depth - 0.3, prof.height], [prof.depth - 0.3, zB - 0.6], 0.45);
    if (!full) { k.sec('steel', t, [dF + 1, standZ(dF + 1)], [dF + 1, zAt(dF + 1)], 0.32); return; }
    k.sec('steel', t, [dB, zB - 0.4], [dF, zF - 0.35], spokes ? 0.2 : 0.42);
    if (spokes) { k.sec('steel', t, [dB, zB], [dB, zB + 3.5], 0.3); k.cyl('steel', k.at(t, dB, zB + 3.5), k.at(t, dF, zF + 0.3), 0.05, 6, false); k.cyl('steel', k.at(t, dB, zB + 3.5), k.at(t, (dB + dF) / 2, zAt((dB + dF) / 2) + 0.3), 0.04, 6, false); }
  });
}

// ----------------------------------------------------------------------------- A: Ziegelbögen, Glasband
function facadeA(c: Ctx) {
  const { k, prof } = c, db = prof.depth, zb = prof.height, h1 = Math.max(4, zb * 0.5);
  k.sweep('concrete', rect(db - 0.05, 0, db + 0.8, 0.4));
  k.arcade('brick', db + 0.7, 0.7, Math.max(2, h1 - 2.6), h1, 6, 4);
  k.sweep('steel', rect(db - 0.1, h1, db + 0.9, h1 + 0.35));
  if (zb + 1.1 > h1 + 1) k.glazing(db + 0.25, h1 + 0.35, zb + 1.1, 1.5, 3);
}
function roofTubeTruss(c: Ctx) {
  const { k, prof } = c, { full, dB, zB, dF, standZ } = roofBase(c), m = c.roofMat ?? 'roofDark';
  const zF = zB + (dB - dF) * 0.06, zAt = (d: number) => zB + ((zF - zB) * (dB - d)) / (dB - dF);
  k.sweep(m, [[dF, zF], [dB, zB], [dB, zB + 0.3], [dF, zF + 0.22]]);
  k.ribs(m, [[dF, zF + 0.22], [dB, zB + 0.3]], 0.3);
  k.sweep('steel', rect(dF - 0.2, zF - 0.6, dF + 0.08, zF + 0.35));
  // Lichtband aus Glas zwischen Tribüne und Dach hinten
  k.sweep('glassClear', rect(prof.depth - 0.2, prof.height + 1.1, prof.depth - 0.14, zB - 1.2));
  // Entwurf: weißes Rohrfachwerk längs über der Dachvorderkante
  k.trussAlong('shell', dF + 2.2, zAt(dF + 2.2) + 3.2, zAt(dF + 2.2) + 0.35, 3.2, 0.32, 0.14);
  // Kragfachwerke aus Rohr unter dem Dach alle 7,5 m, dreieckiger Querschnitt nach hinten tiefer
  k.bays(7.5, dB, (t) => {
    const n = Math.max(5, Math.round((dB - dF) / 2.6)), tb: [P, P] = [[dB + 0.2, zB - 0.15], [dF + 0.4, zAt(dF + 0.4) - 0.15]], bb: [P, P] = [[dB + 0.2, zB - 3.2], [dF + 0.4, zAt(dF + 0.4) - 0.6]];
    const lp = (q: [P, P], s: number): P => [q[0][0] + (q[1][0] - q[0][0]) * s, q[0][1] + (q[1][1] - q[0][1]) * s];
    const P3 = (p: P) => k.at(t, p[0], p[1]);
    k.cyl('steel', P3(tb[0]), P3(tb[1]), 0.16, 8, false); k.cyl('steel', P3(bb[0]), P3(bb[1]), 0.2, 8, false);
    for (let i = 0; i < n; i++) k.cyl('steel', P3(lp(i % 2 ? tb : bb, i / n)), P3(lp(i % 2 ? bb : tb, (i + 1) / n)), 0.08, 6, false);
    k.sec('steel', t, [prof.depth - 0.3, prof.height], [prof.depth - 0.3, zB - 3.2], 0.5);
    k.sec('steel', t, [prof.depth - 0.3, zB - 3.2], [dB + 0.2, zB - 0.15], 0.3);
    if (!full) k.sec('steel', t, [dF + 1, standZ(dF + 1)], [dF + 1, zAt(dF + 1) - 0.6], 0.32);
  });
}

// ----------------------------------------------------------------------------- B: Wellendach, Lamellen
function facadeB(c: Ctx) {
  const { k, prof } = c, db = prof.depth, zb = prof.height;
  k.sweep('dark', rect(db, 0, db + 0.3, zb + 1.1));
  k.glazing(db + 0.3, 0.4, zb + 0.6, 1.5, 3.4);
  // Lamellen: schmale, tiefe Aluminiumschwerter vor der Glasfassade, Abstand 0,9 m
  const L = k.len(db + 1.2), n = Math.max(2, Math.round(L / (k.hi ? 0.9 : 1.8)));
  for (let i = 0; i <= n; i++) { const t = i / n, w = 0.05 / L; k.sweep('shell', rect(db + 0.9, 0.5, db + 1.6, zb + 1.5), Math.max(0, t - w), Math.min(1, t + w)); }
  k.sweep('shell', rect(db + 0.8, zb + 1.4, db + 1.7, zb + 1.75));
  k.sweep('shell', rect(db + 0.8, 0.3, db + 1.7, 0.55));
}
function roofWave(c: Ctx, amp: number, m: Mat) {
  const { k, prof } = c, { full, dB, zB, dF, standZ } = roofBase(c), rise = (dB - dF) * 0.1;
  const n = Math.max(8, Math.round(k.len(dB) / (k.hi ? 3 : 8)));
  loft(k, m, n, (f) => { const o = wave(amp, f); return [[dF, zB + rise + o], [dB, zB + o], [dB, zB + o + 0.45], [dF, zB + rise + o + 0.3]]; });
  loft(k, 'shell', n, (f) => { const o = wave(amp, f); return rect(dF - 0.35, zB + rise + o - 0.35, dF + 0.4, zB + rise + o + 0.55); });
  // gebogene Träger unter der Welle alle 8 m und Stützen hinten
  k.bays(8, dB, (t) => {
    const f = k.f(t), o = wave(amp, f);
    k.sec('steel', t, [prof.depth - 0.3, prof.height], [prof.depth - 0.3, zB + o - 0.2], 0.45);
    k.sec('steel', t, [dB, zB + o - 0.1], [dF + 0.3, zB + rise + o - 0.1], 0.5);
    if (!full) k.sec('steel', t, [dF + 1, standZ(dF + 1)], [dF + 1, zB + rise + o - 0.1], 0.32);
  });
  // Rippen der Haut: Pfetten quer (nur nah)
  if (k.hi) k.bays(1.2, dB, (t) => { const o = wave(amp, k.f(t)); (k.acc.detail ?? k.acc).beam('steel', k.at(t, dB - 0.1, zB + o - 0.05), k.at(t, dF + 0.2, zB + rise + o - 0.05), 0.06); }, false);
}

// ----------------------------------------------------------------------------- C: hohe Masten
function facadeC(c: Ctx) {
  const { k, prof } = c, db = prof.depth, zb = prof.height;
  k.sweep('concrete', rect(db, 0, db + 0.6, Math.min(4.5, zb * 0.4)));
  k.joints(db + 0.6, 0, Math.min(4.5, zb * 0.4), 2.4, 1.5);
  k.glazing(db + 0.1, Math.min(4.5, zb * 0.4), zb + 1.1, 1.5, 3);
  k.sweep('steel', rect(db - 0.1, zb + 0.95, db + 0.6, zb + 1.3));
}
function roofMasts(c: Ctx) {
  const { k, prof } = c, { full, dB, zB, dF, standZ } = roofBase(c), m = c.roofMat ?? 'roof';
  const zF = zB + (dB - dF) * 0.06, zAt = (d: number) => zB + ((zF - zB) * (dB - d)) / (dB - dF), h = zB + 18;
  k.sweep(m, [[dF, zF], [dB, zB], [dB, zB + 0.3], [dF, zF + 0.22]]);
  k.ribs(m, [[dF, zF + 0.22], [dB, zB + 0.3]], 0.3);
  k.sweep('steel', rect(dF - 0.2, zF - 0.5, dF + 0.1, zF + 0.4));
  k.bays(7.5, dB, (t) => {
    k.sec('steel', t, [dB, zB - 0.4], [dF + 0.2, zAt(dF + 0.2) - 0.3], 0.45);
    k.sec('steel', t, [prof.depth - 0.3, prof.height], [prof.depth - 0.3, zB - 0.4], 0.4);
    if (!full) k.sec('steel', t, [dF + 1, standZ(dF + 1)], [dF + 1, zAt(dF + 1) - 0.4], 0.32);
  });
  // zwei bis drei große Masten je Seite: Rohr, nach oben schlanker, Seilfächer zur Vorderkante
  // Entwurf: weiße Masten, je Block einer, Seilfächer zur Dachkante
  if (BLOCK_SIDE[c.b.id] === 'curve') return;
  for (const t of [0.5]) {
    const d = dB + 3, a = k.at(t, d, 0);
    k.cyl('shell', a, k.at(t, d, h * 0.6), 0.75, 16); k.cyl('shell', k.at(t, d, h * 0.6), k.at(t, d, h), 0.5, 16);
    k.cyl('shell', k.at(t, d, h), k.at(t, d, h + 1.2), 0.25, 10);
    for (const dt of [-0.4, -0.2, 0, 0.2, 0.4]) { const t2 = Math.min(1, Math.max(0, t + dt)); for (const u of [0.45, 0.95]) { const dd = dB + (dF - dB) * u; k.cyl('steel', k.at(t, d, h - 0.6), k.at(t2, dd, zAt(dd) + 0.3), 0.05, 6, false); } }
    k.cyl('steel', k.at(t, d, h - 0.6), k.at(t, d + 16, 0.6), 0.08, 6, false);
    k.acc.box('concrete', { ...k.f(t), x: k.at(t, d + 16, 0)[0], y: k.at(t, d + 16, 0)[1] }, -1, 1, -1, 1, 0, 0.7);
  }
}

// ----------------------------------------------------------------------------- D: runde weiße Hülle
function facadeD(c: Ctx) {
  const { k, prof, b } = c, db = prof.depth, zb = prof.height, top = zb + (b.roof !== 'none' ? 5.2 : 1.1), bulge = Math.min(7, 2 + top * 0.18);
  const us = k.hi ? [0, 0.1, 0.2, 0.32, 0.45, 0.58, 0.7, 0.8, 0.9, 0.96, 1] : [0, 0.2, 0.45, 0.7, 0.9, 1];
  const pt = (u: number): P => [db + 0.3 + bulge * Math.sin(Math.PI * Math.min(1, u * 1.08)) * (1 - u * 0.25), top * u];
  const n = Math.max(6, Math.round(k.len(db) / (k.hi ? 4 : 8)));
  loft(k, 'shell', n, () => us.map(pt).concat([[db, top], [db, 0]]));
  // Fugenbänder der Paneele (leicht außen), Eingänge als dunkle Schlitze unten
  for (const u of [0.15, 0.3, 0.45, 0.6, 0.75]) { const p = pt(u), q = pt(u + 0.012); loft(k, 'dark', n, () => [[p[0] + 0.03, p[1]], [q[0] + 0.03, q[1]]], false); }
  k.bays(18, db, (t, i, nn) => { if (i === nn) return; const tm = t + 0.5 / nn, w = 2 / k.len(db); k.sweep('dark', rect(pt(0.02)[0] + 0.05, 0, pt(0.02)[0] + 0.1, 2.6), tm - w, tm + w); });
}

// ----------------------------------------------------------------------------- E: Stahlbögen über Glas
function facadeE(c: Ctx) {
  const { k, prof } = c, db = prof.depth, zb = prof.height;
  k.sweep('concrete', rect(db, 0, db + 0.5, 0.6));
  k.glazing(db + 0.15, 0.6, zb + 1.1, 1.5, 2.6);
  k.sweep('shell', rect(db - 0.1, zb + 1.0, db + 0.6, zb + 1.35));
  // Vordach über den Eingängen
  if (k.hi) k.sweep('shell', rect(db + 0.2, 3.2, db + 3.2, 3.45), 0.1, 0.9);
}
function roofHoops(c: Ctx) {
  const { k, prof } = c, { full, dB, zB, dF, standZ } = roofBase(c), m = c.roofMat ?? 'roof';
  const zF = zB + (dB - dF) * 0.05, zAt = (d: number) => zB + ((zF - zB) * (dB - d)) / (dB - dF);
  k.sweep(m, [[dF, zF], [dB, zB], [dB, zB + 0.3], [dF, zF + 0.22]]);
  k.ribs(m, [[dF, zF + 0.22], [dB, zB + 0.3]], 0.3);
  k.sweep('shell', rect(dF - 0.2, zF - 0.4, dF + 0.08, zF + 0.4));
  // Entwurf: hohe weiße Stahlbögen vor der Glasfassade, vom Boden nach außen gewölbt bis zur Dachkante, alle 7,5 m
  const db = prof.depth, segs = k.hi ? 14 : 7, out = Math.min(5, 1.5 + zB * 0.12);
  const arcP = (s: number): P => [db + 0.6 + out * Math.sin(Math.PI * s * 0.9) + (dB - db) * s * s, 0.32 + (zB - 0.02) * s];
  k.bays(7.5, db, (t) => {
    for (let i = 0; i < segs; i++) k.cyl('shell', k.at(t, ...arcP(i / segs)), k.at(t, ...arcP((i + 1) / segs)), 0.32, 12, false);
    k.sec('steel', t, [dB, zB - 0.4], [dF + 0.2, zAt(dF + 0.2) - 0.3], 0.4);
    if (!full) k.sec('steel', t, [dF + 1, standZ(dF + 1)], [dF + 1, zAt(dF + 1) - 0.4], 0.32);
  });
}

export const EPOCH2: Record<string, { facade: (c: Ctx) => void; roof: (c: Ctx) => void }> = {
  A: { facade: facadeA, roof: roofTubeTruss },
  B: { facade: facadeB, roof: (c) => roofWave(c, 3, c.roofMat ?? 'roof') },
  C: { facade: facadeC, roof: roofMasts },
  // Entwurf: Membranring mit weißem Druckring-Fachwerk an der Innenkante
  D: { facade: facadeD, roof: (c) => { roofRing(c, c.roofMat ?? 'membrane', false); const { dF, zB, dB } = roofBase(c), zF = zB + (dB - dF) * 0.12; c.k.trussAlong('shell', dF + 1.2, zF + 2.4, zF + 0.3, 3, 0.3, 0.12); } },
  E: { facade: facadeE, roof: (c) => roofHoops({ ...c, roofMat: 'roofDark' }) },
};
