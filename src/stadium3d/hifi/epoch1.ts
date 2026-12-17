// =============================================================================
// STADIONTYPEN AB 1988 IN FOTOQUALITÄT (Wunsch Pascal 16.12.2026): A weißes
// Raumfachwerk über Ziegelbögen, B schräge Betonrippen mit Kragdach, C Pylonen
// mit Seilabspannung, D Stahlbogen über Putzfassade mit Stufengiebeln,
// E runde Treppentürme aus Beton mit Trägerrost über dem Dach.
// =============================================================================
import type { BlockId } from '../../types';
import { BLOCK_SIDE } from '../../engine/stadiumBlocks';
import type { P, V } from '../acc';
import { frameOf, lengthOf, pointAt } from '../layout';
import type { Mat } from '../palette';
import { roofBase, type Ctx } from './epoch0';
import { rect, type Kit } from './kit';

/** Raumfachwerk unter einer Dachfläche: Obergurt-Raster `mod` m, Untergurt halb versetzt `h` m tiefer, Diagonalen. */
export function spaceFrame(k: Kit, m: Mat, d0: number, d1: number, zTop: (d: number) => number, h = 1.6, mod = 3, r = 0.07) {
  const mm = k.hi ? mod : mod * 2, nd = Math.max(2, Math.round((d1 - d0) / mm)), dm = (d0 + d1) / 2, nt = Math.max(2, Math.round(k.len(dm) / mm));
  const top = (i: number, j: number): V => k.at(i / nt, d0 + ((d1 - d0) * j) / nd, zTop(d0 + ((d1 - d0) * j) / nd));
  const bot = (i: number, j: number): V => { const d = d0 + ((d1 - d0) * (j + 0.5)) / nd; return k.at((i + 0.5) / nt, d, zTop(d) - h); };
  const bar = (a: V, b: V, w = r) => (k.hi ? k.cyl(m, a, b, w, 6, false) : k.beam(m, a, b, w * 2));
  for (let i = 0; i <= nt; i++) for (let j = 0; j <= nd; j++) {
    if (i < nt) bar(top(i, j), top(i + 1, j));
    if (j < nd) bar(top(i, j), top(i, j + 1));
    if (i < nt && j < nd) {
      if (i + 1 < nt) bar(bot(i, j), bot(i + 1, j));
      if (j + 1 < nd) bar(bot(i, j), bot(i, j + 1));
      if (k.hi) for (const [a, b] of [[i, j], [i + 1, j], [i, j + 1], [i + 1, j + 1]]) bar(bot(i, j), top(a, b), r * 0.8);
    }
  }
}

// ----------------------------------------------------------------------------- A: Raumfachwerk, Ziegelbögen
function facadeA(c: Ctx) {
  const { k, prof } = c, db = prof.depth, zb = prof.height, h1 = Math.max(4, zb * 0.78);
  k.sweep('concrete', rect(db - 0.05, 0, db + 0.75, 0.35));
  // Entwurf: hohe Rundbögen aus Backstein über fast die ganze Höhe
  k.arcade('brick', db + 0.65, 0.65, Math.max(2.4, h1 - 2.6), h1, 6, 4);
  k.sweep('shell', rect(db - 0.1, h1, db + 0.85, h1 + 0.45));
  if (zb + 1.1 > h1 + 1) k.glazing(db + 0.2, h1 + 0.45, zb + 1.1, 1.5, 2.2, 0, 1, 'shell');
  k.sweep('shell', rect(db - 0.1, zb + 1.05, db + 0.5, zb + 1.35));
}
function roofSpace(c: Ctx) {
  const { k, prof } = c, { full, dB, zB, dF, standZ } = roofBase(c), m = c.roofMat ?? 'roof';
  const zF = zB + (dB - dF) * 0.06, zAt = (d: number) => zB + ((zF - zB) * (dB - d)) / (dB - dF);
  k.sweep(m, [[dF, zF], [dB, zB], [dB, zB + 0.3], [dF, zF + 0.25]]);
  k.ribs(m, [[dF, zF + 0.25], [dB, zB + 0.3]], 0.3);
  k.sweep('shell', rect(dF - 0.15, zF - 0.4, dF + 0.05, zF + 0.4));
  // Entwurf: weißes Raumfachwerk sichtbar AUF dem Dach
  spaceFrame(k, 'shell', dF + 0.3, dB - 0.2, (d) => zAt(d) + 1.95, 1.7, 3);
  // Stützen: hinten Rundstützen, bei halbem Dach vorn in der Tribüne
  k.bays(full ? 9 : 9, dB, (t) => {
    k.cyl('shell', k.at(t, prof.depth - 0.4, prof.height), k.at(t, prof.depth - 0.4, zAt(prof.depth - 0.4)), 0.28, 12);
    if (!full) k.cyl('shell', k.at(t, dF + 1.5, standZ(dF + 1.5)), k.at(t, dF + 1.5, zAt(dF + 1.5)), 0.22, 12);
  });
}

// ----------------------------------------------------------------------------- B: schräge Betonrippen
function facadeB(c: Ctx) {
  const { k, prof } = c, db = prof.depth, zb = prof.height, L = k.len(db);
  k.sweep('concrete', rect(db, 0, db + 0.4, zb + 1.1));
  // Entwurf: waagerechte Fensterbänder in der Sichtbetonfassade, runde Rampentürme an den Blockenden
  for (let z = 2.2; z < zb; z += 3.2) k.sweep('glass', rect(db + 0.38, z, db + 0.44, z + 1.1));
  if (BLOCK_SIDE[c.b.id] === 'curve') { const p = pointAt(k.f(0.5), db + 4, 0), r = 3.6; k.cyl('concrete', p, [p[0], p[1], zb + 1.4], r, 24); for (let z = 1.6; z < zb + 1; z += 1.6) k.cyl('shell', [p[0], p[1], z], [p[0], p[1], z + 0.35], r + 0.5, 24); }
  k.sweep('concrete', rect(db - 0.2, zb + 0.5, db + 0.9, zb + 1.3));
  // Rippen als Klingen: breiter Fuß außen, schmale Krone an der Wand
  k.bays(3.2, db, (t) => {
    const w = 0.2 / L, f = Math.min(4.2, 1 + zb * 0.16);
    k.sweep('concrete', [[db + 0.35, 0], [db + f, 0], [db + 0.95, zb + 1.3], [db + 0.35, zb + 1.3]], Math.max(0, t - w), Math.min(1, t + w));
  });
}
function roofRibs(c: Ctx) {
  const { k, prof } = c, { full, dB, zB, dF, standZ } = roofBase(c), L = k.len(dB);
  const zF = zB + (dB - dF) * 0.08, zU = (d: number) => zB + ((zF - zB) * (dB - d)) / (dB - dF);
  k.sweep('concrete', [[dF, zF], [dB + 0.6, zB - 0.5], [dB + 0.6, zB + 0.45], [dF, zF + 0.25]]);
  k.sweep('concrete', rect(dF - 0.12, zF - 0.15, dF + 0.06, zF + 0.45));
  // jede zweite Rippe steigt über das Dach und hält es an einem Zugstab; darunter Unterzüge
  k.bays(9, dB, (t) => {
    const w = 0.3 / L, t0 = Math.max(0, t - w), t1 = Math.min(1, t + w), top: P = [dB + 4.5, zB + 11];
    // Entwurf: hohe, nach außen geneigte Betonklingen hinter der Tribüne, Fuß am Boden
    k.sweep('concrete', [[prof.depth + 1.2, 0], [prof.depth + 4.2, 0], [top[0] + 0.6, top[1]], [top[0] - 0.6, top[1]]], t0, t1);
    k.sweep('concrete', [[dF + 0.6, zU(dF + 0.6) - 0.2], [dB + 0.6, zB - 1.4], [dB + 0.6, zB - 0.4], [dF + 0.6, zU(dF + 0.6) + 0.05]], t0, t1);
    k.sec('steel', t, top, [dF + 2, zU(dF + 2) + 0.3], 0.14);
    k.sec('steel', t, top, [(dF + dB) / 2, zU((dF + dB) / 2) + 0.4], 0.14);
    if (!full) k.sec('concrete', t, [dF + 1, standZ(dF + 1)], [dF + 1, zU(dF + 1)], 0.45);
  });
}

// ----------------------------------------------------------------------------- C: Pylonen mit Abspannung
function facadeC(c: Ctx) {
  const { k, prof } = c, db = prof.depth, zb = prof.height, skin = c.skin ?? 'cladClub', zp = Math.min(3, zb * 0.3);
  k.sweep('wall', rect(db, 0, db + 0.45, zp));
  k.joints(db + 0.45, 0, zp, 3, 0, 0, 1, 'soffit');
  k.sweep(skin, rect(db, zp, db + 0.55, zb - 0.6));
  k.wallRibs(skin, db + 0.55, zp + 0.1, zb - 0.7);
  k.glazing(db + 0.35, zb - 0.6, zb + 1.1, 1.8, 9);
  k.sweep('steel', rect(db - 0.05, zb + 1.05, db + 0.62, zb + 1.3));
}
function roofPylon(c: Ctx) {
  const { k, prof } = c, { full, dB, zB, dF, standZ } = roofBase(c), m = c.roofMat ?? 'roof';
  const zF = zB + (dB - dF) * 0.06, zAt = (d: number) => zB + ((zF - zB) * (dB - d)) / (dB - dF), h = zB + 14;
  k.sweep(m, [[dF, zF], [dB, zB], [dB, zB + 0.3], [dF, zF + 0.22]]);
  k.ribs(m, [[dF, zF + 0.22], [dB, zB + 0.3]], 0.3);
  k.sweep('steel', rect(dF - 0.15, zF - 0.5, dF + 0.1, zF + 0.4));
  if (k.hi) k.gutter(dB + 0.02, zB + 0.25, 1);
  // Binder unter dem Dach alle 7,5 m, Pylonen etwa alle 20 m mit Seilen nach vorn und zur Verankerung
  k.bays(7.5, dB, (t) => {
    k.sec('steel', t, [dB, zB - 0.4], [dF + 0.2, zAt(dF + 0.2) - 0.35], 0.45);
    k.sec('steel', t, [prof.depth - 0.3, prof.height], [prof.depth - 0.3, zB - 0.4], 0.4);
    if (!full) k.sec('steel', t, [dF + 1, standZ(dF + 1)], [dF + 1, zAt(dF + 1) - 0.4], 0.32);
  });
  // Entwurf: A-Böcke (zwei Beine längs der Tribüne) in Vereinsfarbe über dem Dach, Seile zur Dachkante und nach hinten
  const L = k.len(dB), spread = 4 / L, legM: Mat = c.skin ?? 'cladClub';
  if (BLOCK_SIDE[c.b.id] === 'curve') return;
  for (const t of [0.5]) {
    const d = dB + 1.2, top = k.at(t, d, h);
    for (const o of [-spread, spread]) k.cyl(legM, k.at(Math.min(1, Math.max(0, t + o)), d, 0), top, 0.38, 12);
    k.cyl(legM, k.at(t - spread * 0.55, d, h * 0.55), k.at(t + spread * 0.55, d, h * 0.55), 0.22, 8);
    k.cyl(legM, top, k.at(t, d, h + 1.2), 0.25, 10);
    for (const u of [0.35, 0.7, 0.98]) { const dd = dB + (dF - dB) * u; for (const o of [-1.5, 1.5]) k.cyl('steel', k.at(t, d, h - 0.4), k.at(t + o / L, dd, zAt(dd) + 0.3), 0.045, 6, false); }
    k.cyl('steel', k.at(t, d, h - 0.4), k.at(t, d + 10, 0.6), 0.06, 6, false);
    k.acc.box('concrete', { ...k.f(t), x: k.at(t, d + 10, 0)[0], y: k.at(t, d + 10, 0)[1] }, -0.8, 0.8, -0.8, 0.8, 0, 0.6);
  }
}

// ----------------------------------------------------------------------------- D: Stahlbogen, Putz mit Stufengiebeln
function facadeD(c: Ctx) {
  const { k, prof } = c, db = prof.depth, zb = prof.height, L = k.len(db), w = 3.4 / L;
  // Entwurf: ganz weißer Baukörper (kein farbiger Sockel)
  k.sweep('shell', rect(db, 0, db + 0.6, zb + 1.1));
  k.sweep('concrete', rect(db + 0.55, 0, db + 0.7, 0.4));
  k.sweep('shell', rect(db - 0.1, zb + 0.9, db + 0.8, zb + 1.3));
  k.bays(11, db, (t, i) => {
    if (i % 2 === 0) for (let q = 0; q < 5; q++) k.sweep('shell', rect(db, zb + 1.3 + q * 0.7, db + 0.6, zb + 2 + q * 0.7), Math.max(0, t - w * (1 - q / 5)), Math.min(1, t + w * (1 - q / 5)));
    for (const z of zb > 9 ? [zb * 0.45, zb * 0.75] : [zb * 0.6]) for (const o of [-1.9, 0, 1.9]) {
      const a = Math.max(0, t + (o - 0.65) / L), b = Math.min(1, t + (o + 0.65) / L);
      k.sweep('glass', rect(db + 0.6, z, db + 0.64, z + 1.3), a, b);
      if (k.hi) { k.sweep('shell', rect(db + 0.58, z - 0.12, db + 0.72, z), a - 0.1 / L, b + 0.1 / L, true); k.sec('shell', (a + b) / 2, [db + 0.66, z], [db + 0.66, z + 1.3], 0.05); }
    }
  }, false);
}
function roofArch(c: Ctx) {
  const { k, prof, b, run } = c, { full, dB, zB, dF, standZ } = roofBase(c), m = c.roofMat ?? 'roof', dim = k.dim;
  const zF = zB + (dB - dF) * 0.06, zAt = (d: number) => zB + ((zF - zB) * (dB - d)) / (dB - dF), dm = (dF + dB) / 2;
  k.sweep(m, [[dF, zF], [dB, zB], [dB, zB + 0.3], [dF, zF + 0.22]]);
  k.ribs(m, [[dF, zF + 0.22], [dB, zB + 0.3]], 0.3);
  k.sweep('steel', rect(dF - 0.15, zF - 0.45, dF + 0.1, zF + 0.35));
  k.bays(9, dB, (t) => {
    k.sec('steel', t, [dB, zB - 0.4], [dF + 0.2, zAt(dF + 0.2) - 0.3], 0.4);
    k.sec('steel', t, [prof.depth - 0.3, prof.height], [prof.depth - 0.3, zB - 0.4], 0.4);
    if (!full) k.sec('steel', t, [dF + 1, standZ(dF + 1)], [dF + 1, zAt(dF + 1) - 0.4], 0.32);
  });
  // Bogen über alle zusammenhängenden Blöcke der Seite (der erste Block zeichnet ihn): Dreigurt-Fachwerk aus Rohren
  let ids: BlockId[] = run?.includes(b.id) ? run : [b.id];
  if (BLOCK_SIDE[b.id] === 'curve') ids = [b.id];
  const end = (id: BlockId, t: number) => pointAt(frameOf(dim, id, t), dm, 0), gap = (p: number[], q: number[]) => Math.hypot(p[0] - q[0], p[1] - q[1]);
  if (ids.length > 1 && gap(end(ids[0], 1), end(ids[1], 0)) > gap(end(ids[0], 0), end(ids[1], 1))) ids = [...ids].reverse();
  if (ids[0] !== b.id) return;
  const Ls = ids.reduce((a, id) => a + lengthOf(dim, id, dm), 0), H = Math.min(30, 8 + Ls * 0.13);
  const at = (s: number, d: number, z: number) => { const x = Math.min(ids.length - 1e-6, Math.max(0, s * ids.length)), j = Math.floor(x); return pointAt(frameOf(dim, ids[j], x - j), d, z); };
  const zA = (s: number) => zAt(dm) - 1.5 + H * 4 * s * (1 - s), n = Math.max(12, Math.round(Ls / 4));
  const chord = (s: number, o: number): V => { const p = at(s, dm + o, zA(s)); return o ? p : [p[0], p[1], p[2] + 1.6]; };
  for (let i = 0; i < n; i++) {
    const s0 = i / n, s1 = (i + 1) / n;
    for (const o of [-0.9, 0.9, 0]) k.cyl('shell', chord(s0, o), chord(s1, o), 0.3, 10, false);
    if (k.hi) for (const [o1, o2] of [[-0.9, 0.9], [-0.9, 0], [0.9, 0]]) k.cyl('shell', chord(s0, o1), chord(s1, o2), 0.09, 6, false);
    // Hänger zur Dachkante vorn und zur Mitte
    if (i > 0 && i % 2 === 0) for (const d of [dF + 1.5, dB - 1]) k.cyl('steel', chord(s0, 0), at(s0, d, zAt(d) + 0.3), 0.04, 5, false);
  }
  for (const s of [0, 1]) k.acc.box('concrete', { ...frameOf(dim, ids[s ? ids.length - 1 : 0], s), x: at(s, dm, 0)[0], y: at(s, dm, 0)[1] }, -1.5, 1.5, -2, 2, 0, zA(s) - 0.5);
}

// ----------------------------------------------------------------------------- E: Treppentürme, Trägerrost
function facadeE(c: Ctx) {
  const { k, prof, b } = c, db = prof.depth, zb = prof.height;
  k.sweep('concrete', rect(db, 0, db + 0.5, zb + 1.1));
  for (let z = 3.2; z < zb; z += 3.2) { k.sweep('shell', rect(db + 0.5, z, db + 0.75, z + 0.45)); if (k.hi) k.sweep('glass', rect(db + 0.48, z - 1.6, db + 0.52, z - 0.6), 0.02, 0.98); }
  if (BLOCK_SIDE[b.id] === 'curve') return;
  // runder Treppenturm am Blockanfang: Betonzylinder, umlaufende Rampenbänder, Schlitzfenster
  const f = k.f(0), p = pointAt(f, db + 2.6, 0), r = 2.4, top = zb + 3.2;
  k.cyl('concrete', p, [p[0], p[1], top], r, 20);
  for (let z = 2.4; z < top - 0.5; z += 3.2) k.cyl('shell', [p[0], p[1], z], [p[0], p[1], z + 0.5], r + 0.18, 20);
  k.cyl('shell', [p[0], p[1], top], [p[0], p[1], top + 0.35], r + 0.25, 20);
  if (k.hi) for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2, x = p[0] + Math.cos(a) * (r + 0.02), y = p[1] + Math.sin(a) * (r + 0.02); k.beam('glass', [x, y, 3.2], [x, y, top - 1], 0.18); }
}
function roofGrid(c: Ctx) {
  const { k, prof } = c, { full, dB, zB, dF, standZ } = roofBase(c), m = c.roofMat ?? 'roof';
  const zF = zB + (dB - dF) * 0.06, zAt = (d: number) => zB + ((zF - zB) * (dB - d)) / (dB - dF), hk = 2.4, ds = [dF + 0.8, (dF + dB) / 2, dB - 0.6];
  k.sweep(m, [[dF, zF], [dB, zB], [dB, zB + 0.3], [dF, zF + 0.22]]);
  k.ribs(m, [[dF, zF + 0.22], [dB, zB + 0.3]], 0.3);
  k.sweep('steel', rect(dF - 0.15, zF - 0.4, dF + 0.1, zF + 0.35));
  // Trägerrost über dem Dach: Längsfachwerke an drei Linien, Querträger alle 9 m, hinten Stützen
  for (const d of ds) k.trussAlong('steel', d, zAt(d) + hk, zAt(d) + 0.4, 3, 0.36, 0.14);
  k.bays(9, dB, (t) => {
    k.truss('steel', t, [[ds[0], zAt(ds[0]) + hk], [ds[2], zAt(ds[2]) + hk]], [[ds[0], zAt(ds[0]) + 0.4], [ds[2], zAt(ds[2]) + 0.4]], 6, 0.36, 0.14);
    k.sec('steel', t, [prof.depth - 0.3, 0], [prof.depth - 0.3, zAt(prof.depth) + hk], 0.55);
    if (!full) k.sec('steel', t, [dF + 1, standZ(dF + 1)], [dF + 1, zAt(dF + 1)], 0.35);
  });
}

export const EPOCH1: Record<string, { facade: (c: Ctx) => void; roof: (c: Ctx) => void }> = {
  A: { facade: facadeA, roof: roofSpace },
  B: { facade: facadeB, roof: roofRibs },
  C: { facade: facadeC, roof: roofPylon },
  D: { facade: facadeD, roof: roofArch },
  E: { facade: facadeE, roof: roofGrid },
};
