// =============================================================================
// STADION IN 3D – BAUFAHRZEUGE, gerechnet (Pascal 17.12.2026: „setze deine Ideen um“ –
// Kipper und Bagger waren noch einfache Kästen). Dreiachs-Kipper mit Fahrerhaus
// (schräge Frontscheibe, Kühlergrill, Spiegel), Rahmen, Kippmulde mit Bordwänden und
// sechs Rädern; Kettenbagger mit Laufwerk (Ketten, Rollen), drehendem Oberwagen
// (Kabine mit Glas, Motorhaube, Gegengewicht) und Ausleger aus Stiel und Löffel.
// Fahrtrichtung +z, Ursprung in der Mitte am Boden. Ohne Textur.
// =============================================================================
import { BoxGeometry, CylinderGeometry, Group, Mesh, type BufferGeometry, type MeshStandardMaterial } from 'three';
import type { Mat } from './palette';

type Mats = Record<Mat, MeshStandardMaterial>;
function maker(mats: Mats, g: Group) {
  const add = (geo: BufferGeometry, m: Mat, x: number, y: number, z: number, shadow = true) => { const o = new Mesh(geo, mats[m]); o.position.set(x, y, z); o.castShadow = shadow; o.raycast = () => {}; g.add(o); return o; };
  const box = (m: Mat, w: number, h: number, d: number, x: number, y: number, z: number, shadow = true) => add(new BoxGeometry(w, h, d), m, x, y, z, shadow);
  return { add, box };
}

/** Kipper; `tint` = Farbe des Fahrerhauses. */
export function truckRig(mats: Mats, tint: Mat): Group {
  const g = new Group(), { add, box } = maker(mats, g);
  const cab: Mat = tint === 'car' ? 'carWhite' : tint;
  // Rahmen und Stoßfänger
  box('dark', 1.0, 0.35, 7.6, 0, 0.85, -0.1);
  box('dark', 2.45, 0.3, 0.25, 0, 0.75, 3.55);
  // Fahrerhaus: unten Lack, oben schmaler mit Frontscheibe, Dachspoiler
  box(cab, 2.45, 1.2, 2.1, 0, 1.6, 2.55);
  box(cab, 2.35, 1.1, 1.9, 0, 2.75, 2.45);
  box('glass', 2.2, 0.85, 0.05, 0, 2.75, 3.41).rotation.x = -0.08;
  for (const sx of [-1, 1]) {
    box('glass', 0.05, 0.75, 1.1, sx * 1.18, 2.8, 2.7);
    box('dark', 0.08, 0.5, 0.08, sx * 1.42, 2.6, 3.3); box('dark', 0.25, 0.05, 0.05, sx * 1.3, 2.85, 3.3);
    box('lamp', 0.38, 0.18, 0.05, sx * 0.85, 1.25, 3.62);
  }
  box('dark', 1.5, 0.55, 0.05, 0, 1.55, 3.61); // Kühlergrill
  for (const sx of [-1, 1]) box('ledRed', 0.25, 0.15, 0.05, sx * 1.05, 0.95, -3.82); // Rücklichter
  box('roof', 2.0, 0.35, 1.2, 0, 3.47, 2.3);
  // Kippmulde mit Bordwänden, Stirnwand mit Schutzdach über dem Fahrerhaus
  box('crane', 2.45, 0.2, 4.8, 0, 1.25, -1.35);
  for (const sx of [-1, 1]) box('crane', 0.12, 1.15, 4.8, sx * 1.17, 1.9, -1.35);
  box('crane', 2.45, 1.15, 0.12, 0, 1.9, -3.7);
  box('crane', 2.45, 1.5, 0.15, 0, 2.05, 1.0);
  box('crane', 2.45, 0.1, 0.6, 0, 2.85, 1.3);
  box('earth', 2.2, 0.5, 4.5, 0, 1.75, -1.35, false); // Ladung
  // Räder: Vorderachse einzeln, zwei Hinterachsen
  const tyre = new CylinderGeometry(0.52, 0.52, 0.4, 14).rotateZ(Math.PI / 2), hub = new CylinderGeometry(0.26, 0.26, 0.42, 10).rotateZ(Math.PI / 2);
  for (const z of [2.45, -1.1, -2.5]) for (const sx of [-1, 1]) { add(tyre, 'tyre', sx * 1.0, 0.52, z); add(hub, 'steel', sx * 1.02, 0.52, z, false); }
  for (const z of [2.45, -1.8]) for (const sx of [-1, 1]) box('dark', 0.5, 0.12, z > 0 ? 1.3 : 2.6, sx * 1.0, 1.12, z, false); // Kotflügel
  return g;
}

/** Kettenbagger: gibt das Laufwerk und den schwenkenden Oberwagen zurück (der Oberwagen dreht in actors.ts). */
export function diggerRig(mats: Mats): { g: Group; arm: Group } {
  const g = new Group(), { add, box } = maker(mats, g);
  // Laufwerk: zwei Ketten mit Rollen, Mittelstück
  for (const sx of [-1, 1]) {
    box('dark', 0.75, 0.8, 4.6, sx * 1.35, 0.4, 0);
    for (const z of [-2.3, 2.3]) add(new CylinderGeometry(0.4, 0.4, 0.78, 12).rotateZ(Math.PI / 2), 'dark', sx * 1.35, 0.4, z);
    for (let z = -1.5; z <= 1.5; z += 1) add(new CylinderGeometry(0.16, 0.16, 0.8, 8).rotateZ(Math.PI / 2), 'steel', sx * 1.35, 0.25, z, false);
  }
  box('dark', 1.9, 0.5, 2.2, 0, 0.6, 0);
  box('steel', 1.4, 0.25, 1.4, 0, 0.95, 0);
  // Oberwagen: Plattform, Kabine links vorn, Motorhaube und Gegengewicht hinten, Ausleger rechts der Kabine
  const arm = new Group(); g.add(arm);
  const A = maker(mats, arm);
  A.box('crane', 2.6, 0.5, 3.6, 0, 1.35, -0.2);
  A.box('crane', 2.5, 0.9, 1.6, 0, 2.05, -1.2);
  A.box('dark', 2.6, 1.1, 0.5, 0, 1.75, -2.2);
  A.box('crane', 1.05, 1.6, 1.5, -0.7, 2.4, 0.75);
  A.box('glass', 0.95, 1.0, 0.05, -0.7, 2.6, 1.51); A.box('glass', 0.05, 0.9, 1.2, -1.23, 2.55, 0.75); A.box('glass', 0.05, 0.9, 1.2, -0.17, 2.55, 0.75);
  A.box('roof', 1.15, 0.08, 1.6, -0.7, 3.24, 0.75);
  // Ausleger (zwei Teile) mit Zylinder, Stiel, Löffel
  const b1 = A.box('crane', 0.45, 0.55, 3.8, 0.55, 2.8, 2.3); b1.rotation.x = -0.55;
  const cyl = A.box('steel', 0.14, 0.14, 2.2, 0.55, 2.2, 1.6); cyl.rotation.x = -0.75;
  const b2 = A.box('crane', 0.38, 0.45, 3.2, 0.55, 3.3, 5.0); b2.rotation.x = 0.85;
  A.box('dark', 0.9, 0.7, 0.8, 0.55, 1.95, 6.15);
  for (const z of [5.85, 6.15, 6.45]) A.box('steel', 0.08, 0.2, 0.08, 0.55, 1.5, z);
  return { g, arm };
}
