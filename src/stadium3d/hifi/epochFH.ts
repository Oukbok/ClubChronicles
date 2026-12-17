// =============================================================================
// STADIONTYPEN DER LINIEN F–H AB 2022 UND IN DEN 2030ERN (Pascal 15.12.2026: je
// acht Stadien für „ab 2022“ und die 2030er; neue Optik nach Gemini-Entwürfen
// 17.12.2026, project-files stadium-types/gemini/26–31). F Holzbau, G Faltwerk,
// H Raumfachwerk & Glas. Vor 2022 bauen F/G/H die Typen von A/C/E (hifi/types.ts).
// =============================================================================
import type { P } from '../acc';
import type { Mat } from '../palette';
import { roofBase, type Ctx } from './epoch0';
import { spaceFrame } from './epoch1';
import { loft, roofRing, wave } from './epoch2';
import { rect, type Kit } from './kit';

/** Senkrechte Lamellen (Holz) vor der Fassade, leicht nach außen geneigt; Lücken für Eingänge in der Mitte gerader Blöcke. */
function louvres(k: Kit, m: Mat, d: number, top: number, gap: number, lean: number, gates: boolean) {
  const L = k.len(d), n = Math.max(2, Math.round(L / (k.hi ? gap : gap * 2.5)));
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    if (gates && L > 30 && Math.abs(t - 0.5) * L < 3) continue;
    k.beam(m, k.at(t, d, 0.2), k.at(t, d + lean, top), 0.14);
  }
}
/**
 * Gefaltetes Dach aus großen Platten im Wechsel zweier Materialien (Faltwerk, Kristall, Solar-Sägezahn).
 * `rows` = 1: Grate radial von innen nach außen; 2: zwei Reihen Dreiecke über die Tiefe (Rauten).
 */
function facets(c: Ctx, m1: Mat, m2: Mat, pitch: number, amp: number, rows: 1 | 2) {
  const { k, prof } = c, { full, dB, zB, dF, standZ } = roofBase(c), rise = (dB - dF) * 0.06, dm = (dF + dB) / 2;
  const zAt = (d: number) => zB + (rise * (dB - d)) / (dB - dF);
  const n = Math.max(3, Math.round(k.len(dB) / pitch)) * 2;
  const up = (i: number, row: number) => ((i + row) % 2 ? 0 : amp);
  const pts = (i: number): P[] => rows === 1
    ? [[dF + 0.3, zAt(dF) + up(i, 0)], [dB, zB + up(i, 0) * 0.35], [dB, zB + up(i, 0) * 0.35 + 0.25], [dF + 0.3, zAt(dF) + up(i, 0) + 0.25]]
    : [[dF + 0.3, zAt(dF) + up(i, 0)], [dm, zAt(dm) + up(i, 1)], [dB, zB + up(i, 0) * 0.5], [dB, zB + up(i, 0) * 0.5 + 0.25], [dm, zAt(dm) + up(i, 1) + 0.25], [dF + 0.3, zAt(dF) + up(i, 0) + 0.25]];
  for (let i = 0; i < n; i++) loft(k, i % 2 ? m2 : m1, 1, (_f, j) => pts(i + j), true, i / n, (i + 1) / n);
  // Kanten: vorn ein heller Ring, hinten ein Randträger
  k.sweep('shell', rect(dF - 0.3, zAt(dF) - 0.35, dF + 0.5, zAt(dF) + 0.35));
  k.sweep('shell', rect(dB - 0.2, zB - 0.5, dB + 0.6, zB + 0.4));
  for (let i = 0; i <= n; i += 2) {
    const t = i / n;
    k.sec('steel', t, [prof.depth - 0.3, prof.height], [prof.depth - 0.3, zB - 0.4], 0.5);
    if (!full) k.sec('steel', t, [dF + 1, standZ(dF + 1)], [dF + 1, zAt(dF + 1) - 0.3], 0.32);
  }
}

// ----------------------------------------------------------------------------- F: Holzbau
function facadeF3(c: Ctx) {
  const { k, prof } = c, db = prof.depth, zb = prof.height;
  // Entwurf 26: dichter Schirm aus Lärchenholz-Lamellen vor Glas, nach außen geneigt, hohe Öffnungen an den Eingängen
  k.sweep('dark', rect(db, 0, db + 0.3, zb + 1.1));
  k.glazing(db + 0.3, 0.3, zb + 1.1, 1.8, 3.4);
  louvres(k, 'larch', db + 0.9, zb + 1.4, 0.55, 0.9, true);
  k.sweep('larch', rect(db + 0.6, zb + 1.3, db + 2.1, zb + 1.7));
}
function roofF3(c: Ctx) {
  const { k } = c, { dB, zB, dF } = roofBase(c), rise = 0.08, zF = zB + (dB - dF) * rise, zAt = (d: number) => zB + ((zF - zB) * (dB - d)) / (dB - dF);
  // dunkles Stehfalzdach, Brettschichtholz-Rippen darunter, heller Rand innen und Holzkante außen
  roofRing(c, 'roofDark', false, rise);
  k.bays(3.5, dB, (t) => { const dm = (dF + dB) / 2; k.sec('larch', t, [dB, zB - 0.45], [dm, zAt(dm) - 0.8], 0.38); k.sec('larch', t, [dm, zAt(dm) - 0.8], [dF + 0.4, zF - 0.2], 0.3); });
  k.sweep('roof', rect(dF - 0.5, zF - 0.35, dF + 1.6, zF + 0.4));
  k.sweep('larch', rect(dB - 0.1, zB - 0.6, dB + 1.3, zB + 0.45));
}
function facadeF4(c: Ctx) {
  const { k, prof } = c, db = prof.depth, zb = prof.height, top = zb + 1.3;
  // Entwurf 27: Brettschichtholz-Rahmen (Stützen, Riegel je Geschoss, Streben oben) vor Glas mit Holzlamellen
  k.sweep('dark', rect(db, 0, db + 0.3, zb + 1.1));
  k.glazing(db + 0.3, 0.3, zb + 1.1, 1.5, 3.4, 0, 1, 'larch');
  louvres(k, 'larch', db + 0.55, top - 0.4, 0.9, 0, false);
  k.bays(4, db + 1, (t, i, n) => {
    k.sec('larch', t, [db + 1.1, 0], [db + 1.1, top], 0.45);
    if (i < n) { const t2 = (i + 1) / n, tm = (t + t2) / 2; k.beam('larch', k.at(t, db + 1.12, top - 3.2), k.at(tm, db + 1.12, top - 0.2), 0.26); k.beam('larch', k.at(t2, db + 1.12, top - 3.2), k.at(tm, db + 1.12, top - 0.2), 0.26); }
  });
  for (let z = 3.4; z < top - 1; z += 3.4) k.sweep('larch', rect(db + 0.8, z - 0.25, db + 1.4, z + 0.15));
  k.sweep('larch', rect(db + 0.7, top - 0.2, db + 1.5, top + 0.4));
}
function roofF4(c: Ctx) {
  const { k, prof } = c, { full, dB, zB, dF, standZ } = roofBase(c), rise = (dB - dF) * 0.08, amp = 2.4;
  // Entwurf 27: Solardach als sanfte Welle auf gekrümmten Holzträgern, helle Holzkante innen und außen
  const n = Math.max(10, Math.round(k.len(dB) / (k.hi ? 3 : 8)));
  loft(k, 'solar', n, (f) => { const o = wave(amp, f); return [[dF, zB + rise + o], [dB, zB + o], [dB, zB + o + 0.35], [dF, zB + rise + o + 0.3]]; });
  loft(k, 'larch', n, (f) => { const o = wave(amp, f); return rect(dF - 0.5, zB + rise + o - 0.3, dF + 0.5, zB + rise + o + 0.5); });
  loft(k, 'larch', n, (f) => { const o = wave(amp, f); return rect(dB - 0.2, zB + o - 0.5, dB + 0.7, zB + o + 0.5); });
  // Modulfugen: helle Linien quer alle 3 m
  k.bays(3, dB, (t) => { const o = wave(amp, k.f(t)); k.sec('roof', t, [dB, zB + o + 0.38], [dF, zB + rise + o + 0.33], 0.08); });
  k.bays(6, dB, (t) => {
    const o = wave(amp, k.f(t));
    k.sec('larch', t, [prof.depth - 0.3, prof.height], [prof.depth - 0.3, zB + o - 0.4], 0.5);
    k.sec('larch', t, [dB, zB + o - 0.5], [dF + 0.5, zB + rise + o - 0.4], 0.4);
    if (!full) k.sec('larch', t, [dF + 1, standZ(dF + 1)], [dF + 1, zB + rise + o - 0.5], 0.32);
  });
}

// ----------------------------------------------------------------------------- G: Faltwerk
function facadeG3(c: Ctx) {
  const { k, prof } = c, db = prof.depth, zb = prof.height;
  // Entwurf 28: schwarzes Stahl-Rautengitter vor hellgrauem Glas
  k.sweep('concrete', rect(db, 0, db + 0.4, 0.5));
  k.sweep('glassClear', rect(db + 0.1, 0.5, db + 0.16, zb + 1.1));
  for (let z = 3.4; z < zb + 1; z += 3.4) k.sweep('roof', rect(db + 0.1, z - 0.3, db + 0.5, z + 0.1));
  diagridDark(k, db + 1.2, 0.4, zb + 1.5);
}
/** Rautengitter aus dunklem Stahl (Feldbreite 5 m), zwei Stäbe je Feld. */
function diagridDark(k: Kit, d: number, z0: number, h: number) {
  const L = k.len(d), n = Math.max(2, Math.round(L / 5)), rows = Math.max(2, Math.round(h / 5));
  for (let i = 0; i < n; i++) for (let j = 0; j < rows; j++) {
    const ta = i / n, tb = (i + 1) / n, za = z0 + (h * j) / rows, zb = z0 + (h * (j + 1)) / rows;
    k.beam('dark', k.at(ta, d, za), k.at(tb, d, zb), 0.42);
    k.beam('dark', k.at(tb, d, za), k.at(ta, d, zb), 0.42);
  }
  k.sweep('dark', rect(d - 0.2, z0 + h - 0.1, d + 0.3, z0 + h + 0.3));
}
function facadeG4(c: Ctx) {
  const { k, prof } = c, db = prof.depth, zb = prof.height;
  // Entwurf 29: breite warmweiße Leuchtbänder im Wechsel mit dunklem Glas, weiße Gesimse
  k.sweep('dark', rect(db, 0, db + 0.4, zb + 1.1));
  k.glazing(db + 0.4, 0.3, zb + 1.1, 2.4, 99);
  const rows = Math.max(3, Math.round(zb / 3.4));
  for (let j = 0; j < rows; j++) {
    const z = 1.2 + ((zb - 0.4) * (j + 1)) / rows;
    k.sweep('shell', rect(db + 0.4, z - 0.25, db + 1.1, z + 0.1));
    k.sweep('lamp', rect(db + 0.45, z - 0.45, db + 0.55, z - 0.25));
  }
  k.sweep('shell', rect(db + 0.3, zb + 1.0, db + 1.2, zb + 1.5));
}

// ----------------------------------------------------------------------------- H: Raumfachwerk & Glas
function facadeH3(c: Ctx) {
  const { k, prof } = c, db = prof.depth, zb = prof.height;
  // Entwurf 30: ganz verglaste, klare Fassade mit schlanken weißen Pfosten
  k.sweep('concrete', rect(db, 0, db + 0.4, 0.4));
  k.glazing(db + 0.6, 0.4, zb + 1.1, 1.8, 3.4, 0, 1, 'shell');
  k.sweep('shell', rect(db + 0.4, zb + 1.0, db + 0.9, zb + 1.3));
}
function roofH3(c: Ctx) {
  const { k } = c, { dB, zB, dF } = roofBase(c), rise = 0.08, zF = zB + (dB - dF) * rise, zAt = (d: number) => zB + ((zF - zB) * (dB - d)) / (dB - dF);
  // Entwurf 30: tiefes weißes Raumfachwerk, oben helle durchscheinende Platten, Fachwerk-Rand außen sichtbar
  roofRing(c, 'membrane', false, rise);
  spaceFrame(k, 'shell', dF + 0.3, dB + 1.2, (d) => zAt(d) + 2.4, 2.2, 3, 0.08);
  k.trussAlong('shell', dB + 1.2, zB + 2.4, zB + 0.2, 3, 0.16, 0.08);
}
function facadeH4(c: Ctx) {
  const { k, prof } = c, db = prof.depth, zb = prof.height, top = zb + 1.1;
  // Entwurf 31: hohe Glasfassade mit dünnen dunklen senkrechten Finnen, Rampen dahinter
  k.sweep('concrete', rect(db, 0, db + 0.4, 0.4));
  k.glazing(db + 0.3, 0.4, top, 1.5, 99, 0, 1, 'dark');
  const L = k.len(db), n = Math.max(2, Math.round(L / (k.hi ? 1.2 : 3)));
  for (let i = 0; i <= n; i++) k.sec('dark', i / n, [db + 0.7, 0.4], [db + 0.7, top], 0.14);
  // Rampen hinter dem Glas (schräge Bänder)
  k.bays(16, db, (t, i, nn) => { if (i === nn) return; const t2 = Math.min(1, t + 8 / k.len(db)); for (const z of [2.5, 6]) if (z + 3 < top) k.beam('concrete', k.at(t, db + 0.15, z), k.at(t2, db + 0.15, z + 3), 0.35); });
  k.sweep('shell', rect(db + 0.2, top - 0.1, db + 1, top + 0.3));
}

export const EPOCH3_FH: Record<string, { facade: (c: Ctx) => void; roof: (c: Ctx) => void }> = {
  F: { facade: facadeF3, roof: roofF3 },
  G: { facade: facadeG3, roof: (c) => facets(c, 'membrane', 'membrane', 8, 2.6, 1) },
  H: { facade: facadeH3, roof: roofH3 },
};
export const EPOCH4_FH: Record<string, { facade: (c: Ctx) => void; roof: (c: Ctx) => void }> = {
  F: { facade: facadeF4, roof: roofF4 },
  G: { facade: facadeG4, roof: (c) => facets(c, 'shell', 'glassClear', 7, 2.2, 2) },
  H: { facade: facadeH4, roof: (c) => facets(c, 'solar', 'roof', 5, 1.6, 1) },
};
