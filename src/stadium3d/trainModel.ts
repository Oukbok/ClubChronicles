// =============================================================================
// STADION IN 3D – REGIONALZUG, gerechnet (Wunsch Pascal 17.12.2026: „korrigiere alle
// Transportmittel“; das fertige Modell hatte wie die Straßenbahn eine verschmierte Textur).
// Elektrotriebzug aus drei Wagen: heller Wagenkasten mit gerundetem Dach, durchgehendes
// Fensterband, Doppeltüren und Streifen in der Linienfarbe, Drehgestelle mit Rädern,
// Führerstand an beiden Enden mit schräger Frontscheibe, Zielanzeige und Scheinwerfern,
// Dachaufbauten und Stromabnehmer. Klare Farbflächen, keine Textur.
// Fahrtrichtung +z, Ursprung in der Mitte, Unterkante der Räder auf 0 (Schienenoberkante).
// =============================================================================
import { BoxGeometry, CylinderGeometry, ExtrudeGeometry, Group, Mesh, Shape, type BufferGeometry, type MeshStandardMaterial } from 'three';
import type { Mat } from './palette';

const W = 2.9, FLOOR = 1.05, TOP = 4.1, WIN0 = 2.0, WIN1 = 3.05;
/** Wagen: Länge und Führerstand (+1 vorn, −1 hinten, 0 keiner). Gesamtlänge ≈ 56 m. */
const CARS: [number, -1 | 0 | 1][] = [[18.6, -1], [17.4, 0], [18.6, 1]];
const GAP = 0.7;

/** Seitenansicht eines Wagens (z vorwärts, y oben). */
function side(L: number, cab: -1 | 0 | 1): Shape {
  const s = new Shape(), r = 0.45;
  const nose = (sg: 1 | -1, z: number): [number, number][] => [
    [z - sg * 0.2, FLOOR - 0.1], [z + sg * 0.05, FLOOR + 0.5], [z + sg * 0.05, WIN0 - 0.1], [z - sg * 0.7, WIN1 + 0.3], [z - sg * 1.3, TOP - 0.08],
  ];
  const back = cab === -1 ? nose(-1, 0) : [[0, FLOOR - 0.1], [0, TOP]] as [number, number][];
  const front = cab === 1 ? nose(1, L) : [[L, FLOOR - 0.1], [L, TOP]] as [number, number][];
  s.moveTo(back[0][0], back[0][1]);
  s.lineTo(front[0][0], front[0][1]);
  for (const p of front.slice(1, -1)) s.lineTo(p[0], p[1]);
  const fz = front[front.length - 1][0], bz = back[back.length - 1][0];
  if (cab === 1) s.quadraticCurveTo(fz - 0.2, TOP, fz - 0.2 - r, TOP); else s.lineTo(fz, TOP);
  if (cab === -1) { s.lineTo(bz + 0.2 + r, TOP); s.quadraticCurveTo(bz + 0.2, TOP, bz, TOP - 0.08); } else s.lineTo(bz, TOP);
  for (const p of back.slice(1, -1).reverse()) s.lineTo(p[0], p[1]);
  s.closePath();
  return s;
}

/** Regionalzug als Gruppe; `tint` = Linienfarbe für Streifen, Türen und Front. */
export function trainRig(mats: Record<Mat, MeshStandardMaterial>, tint: Mat): Group {
  const g = new Group();
  const add = (geo: BufferGeometry, m: Mat, x = 0, y = 0, z = 0, shadow = true) => { const o = new Mesh(geo, mats[m]); o.position.set(x, y, z); o.castShadow = shadow; o.raycast = () => {}; g.add(o); return o; };
  const box = (m: Mat, w: number, h: number, d: number, x: number, y: number, z: number, shadow = false) => add(new BoxGeometry(w, h, d), m, x, y, z, shadow);
  const wheel = new CylinderGeometry(0.46, 0.46, 0.14, 12).rotateZ(Math.PI / 2);
  // Wagenkasten hell; ist die Linienfarbe selbst hell, werden Streifen und Türen dunkelblau
  const body: Mat = 'carWhite', band: Mat = tint === 'plaster' || tint === 'adWhite' ? 'carNavy' : tint;
  const total = CARS.reduce((a, [l]) => a + l, 0) + GAP * (CARS.length - 1);
  let z0 = -total / 2;
  CARS.forEach(([L, cab], i) => {
    const geo = new ExtrudeGeometry(side(L, cab), { depth: W - 0.14, bevelEnabled: true, bevelThickness: 0.07, bevelSize: 0.07, bevelSegments: 2, curveSegments: 6 });
    geo.rotateY(-Math.PI / 2); geo.translate((W - 0.14) / 2, 0, 0);
    add(geo, body, 0, 0, z0);
    const zc = z0 + L / 2, fz = cab === 1 ? 1.4 : 0.2, bz = cab === -1 ? 1.4 : 0.2, a0 = z0 + bz + 0.3, a1 = z0 + L - fz - 0.3;
    // Türen: zwei je Wagen, an den Endwagen hinter dem Führerstand und vor dem Übergang
    const doors = cab === 0 ? [z0 + L * 0.2, z0 + L * 0.8] : cab === 1 ? [z0 + L * 0.18, z0 + L * 0.62] : [z0 + L * 0.38, z0 + L * 0.82];
    for (const sx of [-1, 1]) {
      const x = sx * (W / 2 + 0.005);
      // Streifen in der Linienfarbe unter dem Fensterband und unten am Wagenkasten
      box(band, 0.03, 0.34, a1 - a0, x, WIN0 - 0.3, (a0 + a1) / 2);
      box(band, 0.03, 0.18, a1 - a0 + 0.4, x, FLOOR + 0.12, (a0 + a1) / 2);
      // Fensterband mit schmalen Säulen
      box('glass', 0.03, WIN1 - WIN0, a1 - a0, x, (WIN0 + WIN1) / 2, (a0 + a1) / 2);
      const n = Math.max(2, Math.round((a1 - a0) / 2.2));
      for (let k = 1; k < n; k++) box(body, 0.04, WIN1 - WIN0, 0.18, x * 1.002, (WIN0 + WIN1) / 2, a0 + ((a1 - a0) * k) / n);
      // Doppeltüren in der Linienfarbe mit Fenstern, Trittstufe
      for (const dz of doors) {
        box(band, 0.035, 2.35, 1.7, x * 1.004, FLOOR + 1.18, dz);
        box('glass', 0.04, 1.15, 0.6, x * 1.006, FLOOR + 1.55, dz - 0.38); box('glass', 0.04, 1.15, 0.6, x * 1.006, FLOOR + 1.55, dz + 0.38);
        box('dark', 0.045, 2.3, 0.05, x * 1.008, FLOOR + 1.18, dz);
        box('steel', 0.25, 0.06, 1.6, sx * (W / 2 - 0.05), FLOOR - 0.15, dz);
      }
    }
    // Führerstand: Frontscheibe, Zielanzeige, Scheinwerfer und Front in der Linienfarbe
    if (cab) {
      const zf = cab === 1 ? z0 + L : z0, sg = cab;
      const pane = box('glass', W - 0.4, 1.32, 0.05, 0, WIN0 + 0.62, zf - sg * 0.38);
      pane.rotation.x = -sg * Math.atan2(0.75, WIN1 + 0.3 - WIN0 + 0.1);
      box('dark', W - 1, 0.3, 0.05, 0, WIN1 + 0.62, zf - sg * 0.98).rotation.x = -sg * 0.45;
      box('lamp', W - 1.5, 0.14, 0.05, 0, WIN1 + 0.62, zf - sg * 0.95).rotation.x = -sg * 0.45;
      box(band, W - 0.12, 0.95, 0.05, 0, FLOOR + 0.55, zf + sg * 0.09);
      for (const x of [-0.95, 0.95]) box(sg > 0 ? 'lamp' : 'ledRed', 0.38, 0.16, 0.05, x, FLOOR + 0.78, zf + sg * 0.12);
      box('dark', 0.7, 0.4, 0.4, 0, FLOOR - 0.25, zf + sg * 0.05); // Kupplung
      box('dark', W - 0.3, 0.45, 0.3, 0, FLOOR - 0.35, zf - sg * 0.05); // Schneepflug
    }
    // Dach: Klima und Geräte, am Mittelwagen der Stromabnehmer
    box('roof', 1.7, 0.36, 3.2, 0, TOP + 0.18, zc - L * 0.22, true);
    box('roof', 1.7, 0.36, 3.2, 0, TOP + 0.18, zc + L * 0.22, true);
    if (!cab) {
      box('dark', 1.4, 0.14, 1.8, 0, TOP + 0.07, zc);
      const a = box('steel', 0.07, 0.07, 1.9, 0, TOP + 0.68, zc - 0.45); a.rotation.x = 0.8;
      const b = box('steel', 0.07, 0.07, 1.9, 0, TOP + 0.68, zc + 0.45); b.rotation.x = -0.8;
      box('steel', 1.8, 0.05, 0.14, 0, TOP + 1.32, zc);
    }
    // Unterboden mit Geräten, zwei Drehgestelle mit je zwei Achsen
    box('dark', W - 0.5, 0.5, L - 4.5, 0, FLOOR - 0.3, zc);
    for (const bz2 of [z0 + 2.6, z0 + L - 2.6]) {
      box('dark', W - 0.6, 0.35, 2.9, 0, 0.6, bz2);
      for (const az of [bz2 - 1.2, bz2 + 1.2]) for (const sx of [-1, 1]) add(wheel, 'steel', sx * 0.78, 0.46, az, false);
    }
    if (i < CARS.length - 1) { // Übergang mit Faltenbalg
      box('dark', W - 0.6, TOP - FLOOR - 0.4, GAP + 0.15, 0, (FLOOR + TOP) / 2, z0 + L + GAP / 2);
      box('steel', 0.3, 0.22, GAP + 0.6, 0, FLOOR - 0.2, z0 + L + GAP / 2);
    }
    z0 += L + GAP;
  });
  return g;
}
