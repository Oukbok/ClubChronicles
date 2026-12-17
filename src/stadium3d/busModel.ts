// =============================================================================
// STADION IN 3D – STADTBUS, gerechnet (Wunsch Pascal 17.12.2026: „korrigiere alle
// Transportmittel“; das fertige Busmodell hatte eine verschmierte Textur).
// Niederflur-Solobus, 12 m: Wagenkasten in der Linienfarbe mit hellem Dach, dunkles
// Fensterband mit Säulen, große Frontscheibe, Zielanzeige, drei Doppeltüren auf der
// rechten Seite, Räder mit Radkästen, Scheinwerfer und Rückleuchten, Klimagerät auf dem Dach.
// Fahrtrichtung +z, Ursprung in der Mitte am Boden. Türen rechts = Seite −x (Blick nach +z).
// =============================================================================
import { BoxGeometry, CylinderGeometry, ExtrudeGeometry, Group, Mesh, Shape, type BufferGeometry, type MeshStandardMaterial } from 'three';
import type { Mat } from './palette';

const W = 2.5, L = 12, BASE = 0.3, TOP = 3.05, WIN0 = 1.15, WIN1 = 2.6;

/** Seitenansicht (z vorwärts, y oben): Front leicht geneigt, Dachkanten gerundet. */
function side(): Shape {
  const s = new Shape(), h = L / 2;
  s.moveTo(-h, BASE);
  s.lineTo(h - 0.05, BASE);
  s.lineTo(h, BASE + 0.4);
  s.lineTo(h, WIN0);
  s.lineTo(h - 0.12, TOP - 0.25);
  s.quadraticCurveTo(h - 0.15, TOP, h - 0.45, TOP);
  s.lineTo(-h + 0.35, TOP);
  s.quadraticCurveTo(-h, TOP, -h, TOP - 0.3);
  s.closePath();
  return s;
}

/** Stadtbus als Gruppe; `tint` = Lackfarbe des Wagenkastens. */
export function busRig(mats: Record<Mat, MeshStandardMaterial>, tint: Mat): Group {
  const g = new Group();
  const add = (geo: BufferGeometry, m: Mat, x = 0, y = 0, z = 0, shadow = true) => { const o = new Mesh(geo, mats[m]); o.position.set(x, y, z); o.castShadow = shadow; o.raycast = () => {}; g.add(o); return o; };
  const box = (m: Mat, w: number, h: number, d: number, x: number, y: number, z: number, shadow = false) => add(new BoxGeometry(w, h, d), m, x, y, z, shadow);
  // heller Lack: Schürze und Türen dunkelblau abgesetzt, sonst hell
  const light = tint === 'plaster' || tint === 'adWhite' || tint === 'carWhite';
  const trim: Mat = light ? 'carNavy' : 'carWhite';
  if (tint === 'plaster') tint = 'carWhite'; // Putz hat eine Körnung, Lack nicht
  const geo = new ExtrudeGeometry(side(), { depth: W - 0.1, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 2, curveSegments: 6 });
  geo.rotateY(-Math.PI / 2); geo.translate((W - 0.1) / 2, 0, 0);
  add(geo, tint);
  const h = L / 2;
  // helles Dach und Klimagerät
  box('carWhite', W - 0.2, 0.06, L - 0.9, 0, TOP + 0.03, -0.15);
  box('roof', 1.6, 0.3, 2.4, 0, TOP + 0.18, -1.2, true);
  box('roof', 1.3, 0.22, 1.4, 0, TOP + 0.13, -h + 1.3, true);
  // Türen auf der rechten Seite (−x): vorn, Mitte, hinten
  const doors = [h - 1.35, 0.4, -h + 3.2];
  for (const sx of [-1, 1]) {
    const x = sx * (W / 2 + 0.01);
    // Fensterband dunkel mit Säulen
    box('glass', 0.03, WIN1 - WIN0, L - 1.2, x, (WIN0 + WIN1) / 2, -0.25);
    for (let z = -h + 1.1; z < h - 0.8; z += 1.55) box(tint, 0.04, WIN1 - WIN0, 0.12, x * 1.002, (WIN0 + WIN1) / 2, z);
    // Zierstreifen unten
    box(trim, 0.03, 0.12, L - 0.6, x, BASE + 0.32, 0);
    if (sx < 0) for (const dz of doors) {
      const dw = dz === doors[2] ? 1.0 : 1.25;
      box('glass', 0.04, 2.3, dw, x * 1.004, BASE + 0.05 + 1.15, dz);
      box(trim, 0.045, 2.35, 0.06, x * 1.006, BASE + 1.2, dz);
      box(trim, 0.045, 0.06, dw, x * 1.006, BASE + 2.36, dz);
    }
    // Radkästen und Räder: Vorderachse, Hinterachse
    for (const az of [h - 2.6, -h + 3.4 + 1.2]) {
      box('dark', 0.04, 1.12, 1.4, x * 1.003, 0.56, az); // Radkasten, das Rad steht davor
      const w = add(new CylinderGeometry(0.5, 0.5, 0.32, 14).rotateZ(Math.PI / 2), 'tyre', sx * (W / 2 - 0.1), 0.5, az, false);
      w.castShadow = true;
      add(new CylinderGeometry(0.28, 0.28, 0.02, 12).rotateZ(Math.PI / 2), 'steel', sx * (W / 2 + 0.07), 0.5, az, false);
    }
    // Spiegel vorn
    box('dark', 0.08, 0.35, 0.12, sx * (W / 2 + 0.25), WIN1 - 0.1, h - 0.3);
    box('dark', 0.25, 0.04, 0.04, sx * (W / 2 + 0.12), WIN1 + 0.08, h - 0.3);
  }
  // Front: große Scheibe, Zielanzeige darüber, Scheinwerfer, Stoßfänger
  const pane = box('glass', W - 0.2, TOP - 0.45 - WIN0 + 0.15, 0.05, 0, (WIN0 + TOP - 0.45) / 2, h + 0.01);
  pane.rotation.x = -Math.atan2(0.12, TOP - 0.25 - WIN0);
  box('dark', W - 0.5, 0.26, 0.04, 0, TOP - 0.22, h - 0.1);
  box('lamp', W - 0.9, 0.12, 0.04, 0, TOP - 0.22, h - 0.08);
  for (const x of [-0.85, 0.85]) box('lamp', 0.42, 0.16, 0.05, x, BASE + 0.62, h + 0.04);
  box('dark', W - 0.1, 0.32, 0.06, 0, BASE + 0.18, h + 0.04);
  // Heck: Scheibe, Rückleuchten, Stoßfänger
  box('glass', W - 0.6, 0.8, 0.04, 0, WIN1 - 0.2, -h - 0.04);
  for (const x of [-1.0, 1.0]) box('ledRed', 0.2, 0.55, 0.05, x, BASE + 0.9, -h - 0.04);
  box('dark', W - 0.1, 0.32, 0.06, 0, BASE + 0.18, -h - 0.04);
  return g;
}
