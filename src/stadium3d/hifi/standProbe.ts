// =============================================================================
// STADION IN FOTOQUALITÄT – PROBE-TRIBÜNE (Wunsch Pascal 15.12.2026, Vorlage:
// eine Tribüne in drei Ausbaustufen). Eine gerade Tribüne mit 12 Reihen aus
// Betonfertigteilen auf Schrägbalken und Stützen, Rückwand, Treppe mit
// Zwischenstufen an der linken Seite, Geländer, Seitenwange mit Stabgeländer,
// einzelne Sitzschalen und je nach Stufe:
//   0 = ohne Dach, 1 = kleines Kragdach (Stahl-Doppel-T, Trapezblech),
//   2 = großes Fachwerkdach über alle Reihen mit ausgekreuzter Rückwand.
// Sitze mit Entfernungsstufen (seatShell.ts): `setSeatLod(abstand)`.
// Achsen: x entlang der Tribüne, y oben, z zum Spielfeld; vorderste Reihe bei z = 0.
// =============================================================================
import { BufferGeometry, Float32BufferAttribute, Group, InstancedMesh, Mesh, Object3D, type Material } from 'three';
import { Parts, extrudeX, type V3 } from './geo';
import type { HiMat } from './pbr';
import { seatLeg, seatShell } from './seatShell';

export const ROWS = 12, TREAD = 0.8, RISE = 0.42, HALF = 9, BASE = 0.6;
const zf = (i: number) => -i * TREAD; // Vorderkante der Reihe i
const yt = (i: number) => BASE + 0.4 + i * RISE; // Oberkante der Reihe i
const Z_BACK = zf(ROWS), Y_TOP = yt(ROWS - 1);
const AISLE = [-HALF, -HALF + 1.25] as const; // Treppe links

export interface StandProbe { group: Group; triangles: number; drawCalls: number; setSeatLod: (dist: number) => void; seats: number }

export function buildStandProbe(stage: 0 | 1 | 2, mats: Record<HiMat, Material>): StandProbe {
  const p = new Parts();
  // --- Sockel: Bodenplatte mit Fase, Gehweg vorn
  p.geo('concrete', extrudeX([[2.6, 0], [2.6, BASE - 0.06], [2.54, BASE], [Z_BACK - 1.2, BASE], [Z_BACK - 1.2, 0]], -HALF - 0.9, HALF + 0.9));
  // --- Stufen: ein Sägezahn-Körper aus Fertigteilen, Unterseite schräg (sichtbar unter der offenen Seite)
  const saw: [number, number][] = [[zf(0), BASE]];
  for (let i = 0; i < ROWS; i++) { saw.push([zf(i), yt(i)], [zf(i + 1), yt(i)]); }
  saw.push([Z_BACK, Y_TOP - 0.55], [zf(0) - 1.0, BASE]);
  for (const [a, b] of [[-HALF, -2.95], [-2.95, 2.95], [2.95, HALF]] as const) p.geo('precast', extrudeX(saw, a + 0.004, b - 0.004));
  // Fugen der Fertigteile (dünne dunkle Kerben an den Stößen)
  for (const x of [-2.95, 2.95]) for (let i = 0; i < ROWS; i++) p.box('concreteDark', [x, yt(i) - 0.002, zf(i) - TREAD / 2], [0.012, 0.004, TREAD]);
  // Stoßkante (Abtropfnase) vorn an jeder Stufe
  for (let i = 0; i < ROWS; i++) p.box('precast', [0, yt(i) - 0.04, zf(i) + 0.02], [HALF * 2, 0.08, 0.04]);
  // --- Schrägbalken und Stützen unter den Stufen
  const soffit = (z: number) => BASE + ((Y_TOP - 0.55 - BASE) * (zf(0) - 1.0 - z)) / (zf(0) - 1.0 - Z_BACK);
  for (const x of [-HALF + 0.25, -2.95, 2.95, HALF - 0.25]) {
    p.beam('concrete', [x, soffit(zf(0) - 1.2) - 0.35, zf(0) - 1.2], [x, soffit(Z_BACK + 0.1) - 0.35, Z_BACK + 0.1], 0.38, 0.7);
    for (const z of [-4.2, Z_BACK + 0.35]) p.box('concrete', [x, (BASE + soffit(z) - 0.5) / 2, z], [0.42, soffit(z) - 0.5 - BASE, 0.42]);
  }
  // --- Rückwand mit Abdeckung
  const wallTop = Y_TOP + 1.1;
  p.box('concrete', [0, (BASE + wallTop) / 2, Z_BACK - 0.15], [HALF * 2 + 0.3, wallTop - BASE, 0.3]);
  p.box('precast', [0, wallTop + 0.04, Z_BACK - 0.12], [HALF * 2 + 0.42, 0.08, 0.42]);
  // --- Rechte Seitenwange (schräg, über den Stufen) mit Stabgeländer
  const cheek: [number, number][] = [[zf(0) + 0.3, BASE], [zf(0) + 0.3, yt(0) + 0.35], [Z_BACK, Y_TOP + 0.35], [Z_BACK, BASE]];
  p.geo('concrete', extrudeX(cheek, HALF, HALF + 0.28));
  rail(p, [HALF + 0.14, yt(0) + 0.35, zf(0) + 0.2], [HALF + 0.14, Y_TOP + 0.35, Z_BACK + 0.1], 1.0, true);
  // --- Treppe links: je Reihe eine Zwischenstufe, Geländer an beiden Seiten
  for (let i = 1; i < ROWS; i++) p.box('precast', [(AISLE[0] + AISLE[1]) / 2, yt(i - 1) + RISE / 4, zf(i) + TREAD / 4], [AISLE[1] - AISLE[0], RISE / 2, TREAD / 2]);
  // Zugang vom Gehweg: zwei Stufen vor der ersten Reihe
  for (let k = 0; k < 2; k++) p.box('precast', [(AISLE[0] + AISLE[1]) / 2, BASE + (k + 0.5) * 0.2, zf(0) + 0.6 - k * 0.3], [AISLE[1] - AISLE[0], 0.2 * (k + 1), 0.3]);
  rail(p, [AISLE[0] + 0.06, yt(0) + 0.0, zf(0) + 0.4], [AISLE[0] + 0.06, Y_TOP, Z_BACK + 0.2], 1.0, false);
  rail(p, [AISLE[1] + 0.05, yt(0) + 0.0, zf(0) + 0.1], [AISLE[1] + 0.05, Y_TOP, Z_BACK + 0.2], 0.95, false);
  // Kante zur offenen Seite: Abschlussbalken unter der Treppe (sichtbare Wange)
  p.beam('concrete', [-HALF - 0.12, BASE + 0.2, zf(0) + 0.2], [-HALF - 0.12, Y_TOP - 0.35, Z_BACK + 0.05], 0.24, 0.75);
  // Bordstein vorn
  p.box('concrete', [0, BASE + 0.12, zf(0) + 0.9], [HALF * 2, 0.24, 0.18]);

  if (stage === 1) smallRoof(p);
  if (stage === 2) trussRoof(p);

  // --- Netze je Material
  const group = new Group();
  let drawCalls = 0;
  for (const [m, g] of p.merged()) {
    const mesh = new Mesh(g, mats[m as HiMat]);
    mesh.castShadow = true; mesh.receiveShadow = true;
    group.add(mesh); drawCalls++;
  }
  // --- Sitze (Instanzen), Entfernungsstufen nah/mittel/fern
  const spots: V3[] = [];
  for (let i = 0; i < ROWS; i++) {
    const n = Math.floor((HALF - 0.2 - (AISLE[1] + 0.2)) / 0.5);
    for (let k = 0; k < n; k++) spots.push([AISLE[1] + 0.45 + k * 0.5, yt(i), zf(i) - 0.48]);
  }
  const o = new Object3D();
  const inst = (geo: ReturnType<typeof seatShell>, mat: Material) => {
    const im = new InstancedMesh(geo, mat, spots.length);
    spots.forEach((s, i) => { o.position.set(...s); o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
    im.castShadow = true; im.receiveShadow = true;
    group.add(im);
    return im;
  };
  const near = [inst(seatShell(0), mats.seat), inst(seatLeg(), mats.seatLeg)];
  const mid = [inst(seatShell(1), mats.seat)];
  // fern: Farbband je Reihe
  const band = new Parts();
  for (let i = 0; i < ROWS; i++) band.box('seat', [(AISLE[1] + HALF) / 2, yt(i) + 0.32, zf(i) - 0.5], [HALF - AISLE[1] - 0.3, 0.5, 0.4]);
  const far = [...band.merged()].map(([, g]) => { const m = new Mesh(g, mats.seat); m.castShadow = true; group.add(m); return m; });
  const seatTri = { near: near.reduce((s, m) => s + (m.geometry.getAttribute('position').count / 3) * spots.length, 0), mid: (mid[0].geometry.getAttribute('position').count / 3) * spots.length };
  const setSeatLod = (dist: number) => {
    const lv = dist < 45 ? 0 : dist < 140 ? 1 : 2;
    near.forEach((m) => (m.visible = lv === 0)); mid.forEach((m) => (m.visible = lv === 1)); far.forEach((m) => (m.visible = lv === 2));
  };
  setSeatLod(0);
  return { group, triangles: p.tris + seatTri.near, drawCalls: drawCalls + 2, setSeatLod, seats: spots.length };
}

/** Geländer von a nach b: Pfosten etwa alle 1,6 m, Handlauf, Knieleiste; `bars` = senkrechte Stäbe alle 12 cm. */
function rail(p: Parts, a: V3, b: V3, h: number, bars: boolean) {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.max(2, Math.round(len / 1.6));
  const at = (t: number, dy: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + dy, a[2] + (b[2] - a[2]) * t];
  for (let k = 0; k <= n; k++) { const t = k / n; p.tube('steel', at(t, 0), at(t, h), 0.024); p.box('steel', at(t, 0.005), [0.1, 0.01, 0.1]); }
  p.tube('steel', at(0, h), at(1, h), 0.024, 10);
  p.tube('steel', at(0, h * 0.5), at(1, h * 0.5), 0.016);
  if (bars) {
    p.tube('steel', at(0, 0.1), at(1, 0.1), 0.012);
    const m = Math.round(len / 0.12);
    for (let k = 1; k < m; k++) { const t = k / m; p.tube('steel', at(t, 0.1), at(t, h), 0.007, 5); }
  }
}

/** Kleines Kragdach: drei Rahmen aus Doppel-T, Kopfbänder, Pfetten, Trapezblech, Blende, verkleidete Rückwand. */
function smallRoof(p: Parts) {
  const xs = [-HALF + 0.2, 0, HALF - 0.2], zc = Z_BACK - 0.5, top = Y_TOP + 4.2, reach = 6.2;
  for (const x of xs) {
    p.ibeam('steel', [x, BASE, zc], [x, top, zc], 0.36, 0.22, [0, 0, 1]);
    p.box('steelDark', [x, BASE + 0.015, zc], [0.5, 0.03, 0.5]);
    p.ibeam('steel', [x, top, zc - 0.2], [x, top + 0.18, zc + reach], 0.42, 0.2);
    p.ibeam('steel', [x, top - 1.6, zc + 0.15], [x, top - 0.2, zc + 1.9], 0.22, 0.14); // Kopfband
  }
  roofDeck(p, zc - 0.3, zc + reach + 0.15, top + 0.21, top + 0.39);
  backCladding(p, zc - 0.2, Y_TOP + 1.2, top - 0.1, xs, false);
  // Längsträger hinten und Blende vorn
  p.ibeam('steel', [-HALF, top, zc + 0.1], [HALF, top, zc + 0.1], 0.3, 0.16, [0, 1, 0]);
  p.box('steel', [0, top + 0.12, zc + reach + 0.2], [HALF * 2 + 0.4, 0.42, 0.05]);
}

/** Großes Fachwerkdach über alle Reihen: vier Binder (Gurte Doppel-T, Füllstäbe Rohre), ausgekreuzte Rückwand. */
function trussRoof(p: Parts) {
  const xs = [-HALF + 0.2, -2.95, 2.95, HALF - 0.2], zc = Z_BACK - 0.5, top = Y_TOP + 5.6, reach = ROWS * TREAD + 2.4;
  const tip = zc + reach;
  for (const x of xs) {
    p.ibeam('steel', [x, BASE, zc], [x, top + 0.4, zc], 0.48, 0.3, [0, 0, 1]);
    p.box('steelDark', [x, BASE + 0.02, zc], [0.65, 0.04, 0.65]);
    // Obergurt steigt leicht zur Spitze, Untergurt läuft von tief hinten zur Spitze
    const tTop = (t: number): V3 => [x, top + 0.4 + t * 0.9, zc + t * reach];
    const tBot = (t: number): V3 => [x, top - 1.9 + t * 2.95, zc + t * reach];
    p.ibeam('steel', tTop(0), tTop(1), 0.3, 0.2);
    p.ibeam('steel', tBot(0), tBot(0.97), 0.26, 0.18);
    const n = 9;
    for (let k = 0; k < n; k++) {
      const a = k / n, b = (k + 1) / n;
      p.tube('steel', tBot(a), tTop(a), 0.055, 8);
      p.tube('steel', tBot(a), tTop(b), 0.045, 8);
    }
  }
  // Längsverbände in der Dachebene: Kreuze zwischen den Bindern (von unten sichtbar)
  for (let b = 0; b < xs.length - 1; b++) for (const t of [0.25, 0.6]) {
    const y0 = top + 0.4 + t * 0.9, y1 = top + 0.4 + (t + 0.3) * 0.9, z0 = zc + t * reach, z1 = zc + (t + 0.3) * reach;
    p.tube('steel', [xs[b], y0, z0], [xs[b + 1], y1, z1], 0.025, 6);
    p.tube('steel', [xs[b + 1], y0, z0], [xs[b], y1, z1], 0.025, 6);
  }
  roofDeck(p, zc - 0.3, tip + 0.1, top + 0.55, top + 1.45);
  backCladding(p, zc - 0.25, Y_TOP + 1.2, top + 0.3, xs, true);
  p.ibeam('steel', [-HALF, top + 0.4, zc + 0.15], [HALF, top + 0.4, zc + 0.15], 0.36, 0.18);
  p.ibeam('steel', [-HALF, top - 1.9, zc + 0.15], [HALF, top - 1.9, zc + 0.15], 0.3, 0.16);
  // Randträger an der Spitze
  p.box('steel', [0, top + 1.4, tip + 0.12], [HALF * 2 + 0.5, 0.5, 0.06]);
  p.beam('steel', [-HALF - 0.2, top + 1.25, tip], [HALF + 0.2, top + 1.25, tip], 0.16, 0.3);
}

/** Pfetten (alle 1,25 m) und Trapezblech mit Kantblech. */
function roofDeck(p: Parts, z0: number, z1: number, y0: number, y1: number) {
  const n = Math.round((z1 - z0) / 1.25);
  for (let k = 0; k <= n; k++) {
    const t = k / n, z = z0 + (z1 - z0) * t, y = y0 + (y1 - y0) * t;
    p.beam('steelDark', [-HALF - 0.25, y + 0.09, z], [HALF + 0.25, y + 0.09, z], 0.08, 0.16, [0, 1, 0]);
  }
  // Trapezblech als echte Rippen (Teilung 0,25 m, Höhe 4 cm), in Dachneigung gekippt
  const len = Math.hypot(z1 - z0, y1 - y0), ang = Math.atan2(y1 - y0, z1 - z0);
  p.geo('sheet', corrugated(-HALF - 0.35, HALF + 0.35, len).rotateX(-ang).translate(0, y0 + 0.19, z0));
}

/** Trapezblech von x0 bis x1, Länge `len` entlang +z, Oberseite bei y = 0…0,04. */
function corrugated(x0: number, x1: number, len: number): BufferGeometry {
  const pos: number[] = [], P = 0.25, H = 0.04, n = Math.round((x1 - x0) / P);
  // Profil je Rippe: Untergurt, Flanke hoch, Obergurt, Flanke runter
  const prof: [number, number][] = [];
  for (let k = 0; k < n; k++) { const x = x0 + k * P; prof.push([x, 0], [x + P * 0.35, 0], [x + P * 0.45, H], [x + P * 0.8, H], [x + P * 0.9, 0]); }
  prof.push([x0 + n * P, 0]);
  for (let i = 0; i < prof.length - 1; i++) {
    const [ax, ay] = prof[i], [bx, by] = prof[i + 1];
    pos.push(ax, ay, 0, bx, by, len, bx, by, 0, ax, ay, 0, ax, ay, len, bx, by, len);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

/** Verkleidete Rückwand oberhalb der Betonwand: Riegel, Trapezblech senkrecht, optional Kreuzverbände davor. */
function backCladding(p: Parts, z: number, y0: number, y1: number, xs: number[], cross: boolean) {
  p.box('cladding', [0, (y0 + y1) / 2, z - 0.06], [HALF * 2 + 0.2, y1 - y0, 0.05]);
  for (const y of [y0 + 0.1, (y0 + y1) / 2, y1 - 0.1]) p.beam('steelDark', [-HALF, y, z + 0.02], [HALF, y, z + 0.02], 0.1, 0.16, [0, 0, 1]);
  if (!cross) return;
  for (let b = 0; b < xs.length - 1; b++) {
    const xa = xs[b] + 0.2, xb = xs[b + 1] - 0.2, ym = (y0 + y1) / 2;
    for (const [ya, yb] of [[y0 + 0.1, ym], [ym, y1 - 0.1]]) {
      p.tube('steel', [xa, ya, z + 0.12], [xb, yb, z + 0.12], 0.03, 6);
      p.tube('steel', [xb, ya, z + 0.12], [xa, yb, z + 0.12], 0.03, 6);
    }
  }
}
