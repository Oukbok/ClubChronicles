// =============================================================================
// STADIONTYPEN BIS 1987 IN FOTOQUALITÄT (Wunsch Pascal 16.12.2026). Fünf Typen,
// je Stillinie einer (engine/stadiumStyles.ts): A Backstein & Giebel,
// B Betonschüssel mit Kragdach, C Stahlfachwerk über dem Dach, D Erdwall mit
// Ziegeldach, E Tonnendach aus Blech. Fassade und Dach je Block; die Ränge
// selbst baut build.ts. Maße und Dachkanten wie bisher (styleParts.ts), damit
// Anzeigen und Flutlicht am Dach weiter passen.
// =============================================================================
import type { BlockId, StadiumBlock } from '../../types';
import { TREAD, type Profile } from '../layout';
import type { Mat } from '../palette';
import type { P } from '../acc';
import { Kit, rect } from './kit';

export interface Ctx { k: Kit; b: StadiumBlock; prof: Profile; roofMat?: Mat; skin?: Mat; /** zusammenhängende Blöcke der Seite (Tragwerk über alle). */ run?: BlockId[] }
/** Grundmaße des Dachs wie in styleParts.ts: Traufe hinten (dB, zB), Vorderkante dF; Höhe der Tribüne an d. */
export function roofBase(c: Ctx) {
  const { prof, b } = c, top = prof.tiers[prof.tiers.length - 1], full = b.roof === 'full';
  const dB = prof.depth + 0.8, zB = prof.height + 5.2, dF = full ? -2.5 : top.d0 + (prof.depth - top.d0) * 0.45;
  const standZ = (d: number) => { let z = 0; for (const t of prof.tiers) if (d >= t.d0) z = t.z0 + Math.min(t.rows, Math.floor((d - t.d0) / TREAD)) * t.rise; return z; };
  return { top, full, dB, zB, dF, standZ };
}

// ----------------------------------------------------------------------------- A: Backstein & Giebel
function facadeA(c: Ctx) {
  const { k, prof } = c, db = prof.depth, zb = prof.height;
  k.sweep('concrete', rect(db - 0.05, 0, db + 0.62, 0.7));
  k.sweep('brick', rect(db, 0.7, db + 0.5, zb + 0.85));
  // Gesims oben, Band unter den Fenstern
  k.sweep('plaster', rect(db - 0.1, zb + 0.8, db + 0.78, zb + 1.25));
  const zW = Math.max(1.6, zb * 0.45), hW = Math.min(2.2, zb - zW - 0.4);
  if (hW > 0.8) k.sweep('plaster', rect(db + 0.45, zW - 0.16, db + 0.66, zW));
  // Pfeilervorlagen alle 4,5 m, dazwischen hohe Fenster mit weißem Rahmen
  k.bays(4.5, db, (t, i, n) => {
    k.sec('brick', t, [db + 0.62, 0.7], [db + 0.62, zb + 0.8], 0.6);
    if (i === n || hW <= 0.8) return;
    const L = k.len(db), tm = t + 0.5 / n, w = 0.7 / L;
    k.sweep('glass', rect(db + 0.5, zW, db + 0.54, zW + hW), tm - w, tm + w);
    if (k.hi) { k.sweep('shell', rect(db + 0.5, zW + hW, db + 0.6, zW + hW + 0.12), tm - w - 0.08 / L, tm + w + 0.08 / L); k.sec('shell', tm, [db + 0.56, zW], [db + 0.56, zW + hW], 0.06); }
  });
}
function roofGable(c: Ctx, m: Mat, timber = false) {
  const { k, prof } = c, { top, full, dB, zB, dF, standZ } = roofBase(c);
  const f0 = full ? Math.max(1.5, top.d0 * 0.25) : dF, dM = (f0 + dB) / 2, zR = zB + Math.min(4, (dB - f0) * 0.22);
  const e0: P = [f0 - 0.6, zB - 0.15], e1: P = [dB + 0.6, zB - 0.15], r: P = [dM, zR];
  // Dachhaut mit Dicke, Rippen auf beiden Seiten (Ziegel tragen ihr Muster selbst)
  k.sweep(m, [[e0[0], e0[1] - 0.12], [dM, zR - 0.12], [e1[0], e1[1] - 0.12], e1, r, e0]);
  if (m !== 'tile') k.ribs(m, [e0, r, e1], 0.3);
  else if (k.hi) k.sweep('roofDark', rect(dM - 0.18, zR - 0.02, dM + 0.18, zR + 0.12), 0, 1, false);
  // Traufbretter und Rinnen
  const fas: Mat = timber ? 'bench' : 'shell';
  k.sweep(fas, rect(e0[0] - 0.05, e0[1] - 0.45, e0[0] + 0.03, e0[1] + 0.02)); k.sweep(fas, rect(e1[0] - 0.03, e1[1] - 0.45, e1[0] + 0.05, e1[1] + 0.02));
  if (k.hi) { k.gutter(e0[0] - 0.05, e0[1] - 0.1, -1); k.gutter(e1[0] + 0.05, e1[1] - 0.1, 1); }
  // Binder alle 6 m: Zugband, Sparren, Hängesäule, Streben; Pfosten vorn in der Tribüne und hinten
  const fm: Mat = timber ? 'bench' : 'steel', zT = zB - 0.45;
  let prev = -1;
  k.bays(6, dM, (t) => {
    k.sec(fm, t, [f0 - 0.3, zT], [dB + 0.3, zT], timber ? 0.22 : 0.2);
    k.sec(fm, t, [f0 - 0.3, zB - 0.3], [dM, zR - 0.28], 0.2); k.sec(fm, t, [dM, zR - 0.28], [dB + 0.3, zB - 0.3], 0.2);
    k.sec(fm, t, [dM, zT], [dM, zR - 0.3], 0.14);
    for (const s of [0.25, 0.75]) { const d = f0 + (dB - f0) * s, zr = zB + (zR - zB) * (1 - Math.abs(s - 0.5) * 2) - 0.3; k.sec(fm, t, [dM, zT], [d, zr], 0.12); k.sec(fm, t, [d, zT], [d, zr], 0.1); }
    k.sec(fm, t, [f0 + 0.4, standZ(f0 + 0.4)], [f0 + 0.4, zT], 0.3);
    k.sec(fm, t, [prof.depth - 0.3, prof.height], [prof.depth - 0.3, zT], 0.32);
    if (k.hi) { k.sec(fm, t, [f0 + 0.4, zT - 1.4], [f0 + 1.8, zT], 0.1); k.sec(fm, t, [prof.depth - 0.3, zT - 1.4], [prof.depth - 1.7, zT], 0.1); }
    // Pfetten zwischen den Bindern
    if (prev >= 0 && k.hi) for (const s of [0.08, 0.3, 0.5, 0.7, 0.92]) {
      const d = f0 + (dB - f0) * s, z = zB + (zR - zB) * (1 - Math.abs(s - 0.5) * 2) - 0.24;
      k.beam(fm, k.at(prev, d, z), k.at(t, d, z), 0.13);
    }
    prev = t;
  });
}

// ----------------------------------------------------------------------------- B: Betonschüssel mit Kragdach
function facadeB(c: Ctx) {
  const { k, prof } = c, db = prof.depth, zb = prof.height, L = k.len(db);
  // zurückliegende Ausfachung, davor Rahmen aus Stützen und Geschossbändern
  k.sweep('wall', rect(db, 0, db + 0.35, zb + 1.1));
  for (let z = 3.4; z < zb - 0.5; z += 3.4) { k.sweep('concrete', rect(db + 0.3, z - 0.25, db + 0.75, z + 0.25)); if (k.hi) k.sweep('glass', rect(db + 0.35, z - 1.6, db + 0.4, z - 0.6)); }
  k.sweep('concrete', rect(db - 0.15, zb + 0.4, db + 0.8, zb + 1.2));
  k.bays(6, db, (t) => { const w = 0.38 / L; k.sweep('concrete', rect(db + 0.3, 0, db + 0.85, zb + 0.4), Math.max(0, t - w), Math.min(1, t + w)); });
  if (k.hi) k.joints(db + 0.35, 0.3, zb + 0.4, 1.5, 0, 0, 1, 'soffit');
}
function roofCantilever(c: Ctx) {
  const { k, prof } = c, { full, dB, zB, dF, standZ } = roofBase(c), L = k.len(dB);
  const zF = zB + (dB - dF) * 0.1;
  // Platte, nach vorn dünner, Stirnkante als Attika
  k.sweep('concrete', [[dF, zF], [dB + 1, zB - 0.9], [dB + 1, zB + 0.5], [dF, zF + 0.22]]);
  k.sweep('concrete', rect(dF - 0.12, zF - 0.1, dF + 0.08, zF + 0.4));
  // Rippen unter der Platte alle 6 m: hinten tief, vorn flach; schräge Rückstütze bis zum Boden
  k.bays(6, dB, (t) => {
    const w = 0.24 / L, t0 = Math.max(0, t - w), t1 = Math.min(1, t + w);
    const zu = (d: number) => zB - 0.9 + ((zF - zB + 0.9) * (dB + 1 - d)) / (dB + 1 - dF);
    k.sweep('concrete', [[dF + 0.4, zu(dF + 0.4) - 0.25], [dB + 1, zB - 2.3], [dB + 1, zu(dB + 1) + 0.05], [dF + 0.4, zu(dF + 0.4) + 0.05]], t0, t1);
    k.sweep('concrete', [[prof.depth + 0.3, prof.height - 0.6], [prof.depth + 0.3, zB - 2.3], [dB + 1, zB - 2.3], [dB + 1, prof.height - 0.6]], t0, t1);
    k.sweep('concrete', [[prof.depth + 3.6, 0], [prof.depth + 4.5, 0], [dB + 1.3, zB - 1.2], [dB + 0.5, zB - 1.6]], t0, t1);
    if (!full) k.sec('concrete', t, [dF + 1, standZ(dF + 1)], [dF + 1, zu(dF + 1)], 0.45);
  });
  k.rail(dB + 0.95, zB + 0.5, 0, 1, 0.5);
  // Entwurf: tiefe, sich nach vorn verjüngende Betonrippen ÜBER der Platte (Sägezahn-Silhouette), alle 7,5 m
  k.bays(7.5, dB, (t) => {
    const w = 0.45 / L, zTop = (d: number) => zB + 0.5 + ((zF + 0.22 - zB - 0.5) * (dB + 1 - d)) / (dB + 1 - dF);
    k.sweep('concrete', [[dF + 0.6, zTop(dF + 0.6)], [dB + 1, zB + 0.5], [dB + 1, zB + 3.4], [dB - 1.5, zB + 3.4], [dF + 0.6, zTop(dF + 0.6) + 0.35]], Math.max(0, t - w), Math.min(1, t + w));
  });
}

// ----------------------------------------------------------------------------- C: Stahlfachwerk über dem Dach
function facadeC(c: Ctx) {
  const { k, prof } = c, db = prof.depth, zb = prof.height, zp = Math.min(2.8, zb * 0.35), skin = c.skin ?? 'cladClub';
  k.sweep('wall', rect(db, 0, db + 0.45, zp));
  k.joints(db + 0.45, 0, zp, 3, 0, 0, 1, 'soffit');
  k.sweep(skin, rect(db, zp, db + 0.55, zb + 1.1));
  k.wallRibs(skin, db + 0.55, zp + 0.1, zb + 1.0);
  k.sweep('steel', rect(db - 0.05, zb + 1.0, db + 0.68, zb + 1.25));
  k.sweep('steel', rect(db + 0.4, zp - 0.05, db + 0.62, zp + 0.1));
  k.bays(6, db, (t) => k.sec('shell', t, [db + 0.8, 0], [db + 0.8, zb + 1.1], 0.3));
  // Entwurf: weiße Kreuzverbände vor dem blauen Blech
  let prev = -1;
  k.bays(6, db, (t) => {
    if (prev >= 0) { const a = k.at(prev, db + 0.75, zp), b = k.at(t, db + 0.75, zb + 0.9), c2 = k.at(t, db + 0.75, zp), d2 = k.at(prev, db + 0.75, zb + 0.9); k.beam('shell', a, b, 0.14); k.beam('shell', c2, d2, 0.14); }
    prev = t;
  });
}
function roofTruss(c: Ctx) {
  const { k, prof } = c, { full, dB, zB, dF, standZ } = roofBase(c), m = c.roofMat ?? 'roof';
  const zF = zB + (dB - dF) * 0.06, hk = Math.min(9, 4.2 + (dB - dF) * 0.14);
  k.sweep(m, [[dF, zF], [dB, zB], [dB, zB + 0.3], [dF, zF + 0.22]]);
  k.ribs(m, [[dF, zF + 0.22], [dB, zB + 0.3]], 0.3);
  k.sweep('steel', rect(dF - 0.1, zF - 0.35, dF + 0.05, zF + 0.35));
  if (k.hi) k.gutter(dB + 0.02, zB + 0.25, 1);
  let prev = -1;
  k.bays(7.5, dB, (t) => {
    // Stütze hinten durchgehend bis über das Dach, Kragfachwerk darüber, Rückverankerung
    k.sec('shell', t, [dB + 0.4, 0], [dB + 0.4, zB + hk], 0.55);
    if (full) {
      k.truss('shell', t, [[dB + 0.4, zB + hk], [dF + 0.8, zF + 0.9]], [[dB + 0.4, zB + 0.45], [dF + 0.8, zF + 0.4]], Math.max(4, Math.round((dB - dF) / 3)), 0.34, 0.16);
      k.sec('steel', t, [dB + 0.4, zB + hk], [dB + 7, 0.3], 0.12);
    } else {
      k.truss('shell', t, [[dB + 0.4, zB + hk * 0.7], [dF + 0.8, zF + 0.7]], [[dB + 0.4, zB + 0.45], [dF + 0.8, zF + 0.4]], 4, 0.3, 0.14);
      k.sec('steel', t, [dF + 1, standZ(dF + 1)], [dF + 1, zF], 0.35);
    }
    if (prev >= 0) {
      // Längsverband: Obergurt verbunden, Kreuz im Dachfeld
      k.beam('shell', k.at(prev, dB + 0.4, zB + (full ? hk : hk * 0.7)), k.at(t, dB + 0.4, zB + (full ? hk : hk * 0.7)), 0.3);
      if (k.hi) { k.beam('steel', k.at(prev, dB, zB + 0.45), k.at(t, (dB + dF) / 2, zB + 0.45 + (zF - zB) / 2), 0.06); k.beam('steel', k.at(t, dB, zB + 0.45), k.at(prev, (dB + dF) / 2, zB + 0.45 + (zF - zB) / 2), 0.06); }
    }
    prev = t;
  });
  k.sec('steel', 0, [prof.depth - 0.3, prof.height], [prof.depth - 0.3, zB], 0.4);
}

// ----------------------------------------------------------------------------- D: Erdwall, Tribüne mit Ziegeldach
function facadeD(c: Ctx) {
  const { k, prof } = c, db = prof.depth, zb = prof.height, hb = Math.min(zb, 11), foot = db + hb * 1.7 + 1, L = k.len(db);
  k.sweep('bank', [[db, 0], [foot, 0], [db + 0.8, hb], [db, hb]]);
  k.sweep('plaster', rect(db - 0.2, hb - 0.4, db + 0.9, zb + 1.1));
  k.rail(db + 0.85, zb + 1.1, 0, 1, 1);
  // Treppen den Wall hinauf alle ~22 m: Stufen mit Wangen
  if (k.hi) k.bays(22, db, (t, i, n) => {
    if (i === n) return;
    const tm = t + 0.5 / n, w = 1.2 / L, steps = Math.max(3, Math.round(hb / 0.32));
    for (let s = 0; s < steps; s++) {
      const z = (hb * s) / steps, d = foot - ((foot - db - 0.8) * s) / steps, d2 = foot - ((foot - db - 0.8) * (s + 1)) / steps;
      k.sweep('concrete', rect(d2, Math.max(0, z - 0.3), d + 0.02, z + hb / steps), tm - w, tm + w);
    }
    for (const o of [-1, 1]) k.sweep('concrete', [[foot, 0], [foot, 0.4], [db + 0.8, hb + 0.4], [db + 0.8, hb - 0.3]], tm + o * w, tm + o * (w + 0.25 / L));
  }, true);
}

// ----------------------------------------------------------------------------- E: Tonnendach aus Blech
function facadeE(c: Ctx) {
  const { k, prof } = c, db = prof.depth, zb = prof.height, skin = c.skin ?? 'cladClub';
  k.sweep('concrete', rect(db - 0.05, 0, db + 0.55, 0.9));
  k.sweep(skin, rect(db, 0.9, db + 0.5, zb + 1.1));
  // Sandwichplatten: waagerechte Fugen alle 1 m, Stöße alle 6 m; Fensterband auf halber Höhe
  k.joints(db + 0.5, 0.9, zb + 1.1, 6, 1, 0, 1, 'dark');
  // Entwurf: breite weiße Bänder im Wechsel mit der Vereinsfarbe
  for (let z = 0.9 + 1.4; z < zb + 0.4; z += 2.8) k.sweep('shell', rect(db + 0.48, z, db + 0.53, Math.min(zb + 1.1, z + 1.4)));
  const zW = Math.max(2, zb * 0.5);
  if (zb > 5) k.glazing(db + 0.5, zW, zW + 1.2, 1.5, 9, 0.02, 0.98);
  k.sweep('steel', rect(db - 0.05, zb + 1.05, db + 0.62, zb + 1.3));
  k.bays(6, db, (t) => k.sec('steel', t, [db + 0.7, 0.9], [db + 0.7, zb + 1.2], 0.26));
}
function roofBarrel(c: Ctx, mat?: Mat, frame: Mat = 'steel', riseK = 0.26, glassEnds = false) {
  const { k, prof } = c, { top, full, dB, zB, dF, standZ } = roofBase(c), m = mat ?? c.roofMat ?? 'roof';
  const f0 = full ? Math.max(1.5, top.d0 * 0.25) : dF, rise = Math.min(6.5, (dB - f0) * riseK), n = k.hi ? 16 : 8;
  const arc = (o: number): P[] => Array.from({ length: n + 1 }, (_, i) => [f0 - 0.6 + ((dB - f0 + 1.2) * i) / n, zB - 0.2 + o + rise * Math.sin((Math.PI * i) / n)] as P);
  k.sweep(m, [...arc(0), ...arc(0.12).reverse()]);
  if (m !== 'tile') k.ribs(m, arc(0.12), 0.3);
  // Entwurf: verglaste Giebel an den Enden der Tonne
  if (glassEnds) for (const [a, b] of [[0, 0.004], [0.996, 1]]) k.sweep('glass', [...arc(-0.05), [dB + 0.6, zB - 0.2], [f0 - 0.6, zB - 0.2]], a, b);
  if (k.hi) { k.gutter(f0 - 0.6, zB - 0.12, -1); k.gutter(dB + 0.6, zB - 0.12, 1); }
  // gebogene Binder (Doppel-T als Bogen) alle 6 m mit Zugband, Stützen vorn und hinten
  const ribArc = arc(-0.3);
  k.bays(6, (f0 + dB) / 2, (t) => {
    for (let i = 0; i + 1 < ribArc.length; i++) k.sec(frame, t, ribArc[i], ribArc[i + 1], 0.32);
    if (k.hi) k.sec('steel', t, [f0 - 0.2, zB - 0.5], [dB + 0.2, zB - 0.5], 0.05);
    k.sec('steel', t, [f0 + 0.4, standZ(f0 + 0.4)], [f0 + 0.4, zB - 0.45], 0.3);
    k.sec('steel', t, [prof.depth - 0.3, prof.height], [prof.depth - 0.3, zB - 0.45], 0.32);
  });
}

/** Fassade und Dach je Linie der ersten Epoche. */
export const EPOCH0: Record<string, { facade: (c: Ctx) => void; roof: (c: Ctx) => void }> = {
  // Gemini-Entwurf 17.12.2026: helles Wellblech auf sichtbaren Stahlbindern über Backstein
  A: { facade: facadeA, roof: (c) => roofGable(c, 'roof') },
  B: { facade: facadeB, roof: roofCantilever },
  C: { facade: facadeC, roof: roofTruss },
  // Entwurf: geschwungene Ziegelschale auf Holzbögen
  D: { facade: facadeD, roof: (c) => roofBarrel(c, 'tile', 'bench', 0.32) },
  // Entwurf: hohe Tonne aus Aluminium mit verglasten Giebeln, Wände in rot-weißen Bändern
  E: { facade: facadeE, roof: (c) => roofBarrel(c, 'roof', 'steel', 0.3, true) },
};
