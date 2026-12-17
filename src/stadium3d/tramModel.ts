// =============================================================================
// STADION IN 3D – STRASSENBAHN, gerechnet (Wunsch Pascal 17.12.2026: das fertige
// Modell „sieht ganz schlecht aus“, verschmierte Textur). Moderne Niederflurbahn
// aus drei Teilen mit Gelenken: weißer Wagenkasten mit gerundetem Dach, Fensterband
// mit Säulen, Doppeltüren, Schürze in der Linienfarbe, Führerstand an beiden Enden
// mit schräger Frontscheibe, Zielanzeige und Scheinwerfern, Dachaufbauten und
// Stromabnehmer. Klare Farbflächen, keine Textur. Fahrtrichtung +z, Ursprung in der Mitte.
// =============================================================================
import { BoxGeometry, ExtrudeGeometry, Group, Mesh, Shape, type BufferGeometry, type MeshStandardMaterial } from 'three';
import type { Mat } from './palette';

const W = 2.5, FLOOR = 0.38, TOP = 3.25, WIN0 = 1.3, WIN1 = 2.6;
/** Teile: Länge und ob ein Führerstand vorn (+z) oder hinten (−z) sitzt. Gesamtlänge ≈ 28 m. */
const PARTS: [number, -1 | 0 | 1][] = [[10.2, -1], [6.4, 0], [10.2, 1]];
const JOINT = 0.6;

/** Seitenansicht eines Teils (z vorwärts, y oben), Führerstand an `cab` (+1 vorn, −1 hinten, 0 keiner). */
function side(L: number, cab: -1 | 0 | 1): Shape {
  const s = new Shape(), r = 0.32;
  const nose = (sg: 1 | -1, z: number): [number, number][] => [ // von unten nach oben über die Front
    [z, FLOOR], [z + sg * 0.12, FLOOR + 0.35], [z + sg * 0.12, WIN0 - 0.05], [z - sg * 0.38, WIN1 + 0.25], [z - sg * 0.75, TOP - 0.05],
  ];
  const back = cab === -1 ? nose(-1, 0).map(([z, y]) => [z, y] as [number, number]) : [[0, FLOOR], [0, TOP]] as [number, number][];
  const front = cab === 1 ? nose(1, L) : [[L, FLOOR], [L, TOP]] as [number, number][];
  s.moveTo(back[0][0], back[0][1]);
  s.lineTo(front[0][0], front[0][1]);
  for (const p of front.slice(1, -1)) s.lineTo(p[0], p[1]);
  const fz = front[front.length - 1][0], bz = back[back.length - 1][0];
  if (cab === 1) s.quadraticCurveTo(fz - 0.15, TOP, fz - 0.15 - r, TOP); else s.lineTo(fz, TOP);
  if (cab === -1) { s.lineTo(bz + 0.15 + r, TOP); s.quadraticCurveTo(bz + 0.15, TOP, bz, TOP - 0.05); } else s.lineTo(bz, TOP);
  for (const p of back.slice(1, -1).reverse()) s.lineTo(p[0], p[1]);
  s.closePath();
  return s;
}

/** Straßenbahn als Gruppe; `tint` = Linienfarbe für Schürze, Türrahmen und Dachkante. */
export function tramRig(mats: Record<Mat, MeshStandardMaterial>, tint: Mat): Group {
  const g = new Group();
  const add = (geo: BufferGeometry, m: Mat, x = 0, y = 0, z = 0, shadow = true) => { const o = new Mesh(geo, mats[m]); o.position.set(x, y, z); o.castShadow = shadow; o.raycast = () => {}; g.add(o); return o; };
  const box = (m: Mat, w: number, h: number, d: number, x: number, y: number, z: number, shadow = false) => add(new BoxGeometry(w, h, d), m, x, y, z, shadow);
  const total = PARTS.reduce((a, [l]) => a + l, 0) + JOINT * (PARTS.length - 1);
  let z0 = -total / 2;
  PARTS.forEach(([L, cab], i) => {
    // Wagenkasten: Seitenansicht über die Breite gezogen, Kanten leicht gebrochen
    const geo = new ExtrudeGeometry(side(L, cab), { depth: W - 0.12, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.06, bevelSegments: 2, curveSegments: 6 });
    geo.rotateY(-Math.PI / 2); geo.translate((W - 0.12) / 2, 0, 0);
    add(geo, 'carWhite', 0, 0, z0);
    const zc = z0 + L / 2, fz = cab === 1 ? 0.9 : 0, bz = cab === -1 ? 0.9 : 0, a0 = z0 + bz + 0.25, a1 = z0 + L - fz - 0.25;
    for (const sx of [-1, 1]) {
      const x = sx * (W / 2 + 0.005);
      // Schürze in der Linienfarbe und dunkler Sockel über den verkleideten Drehgestellen
      box(tint, 0.03, 0.5, a1 - a0 + 0.3, x, FLOOR + 0.3, (a0 + a1) / 2);
      box('dark', 0.03, 0.06, a1 - a0 + 0.3, x, FLOOR + 0.58, (a0 + a1) / 2);
      // Fensterband mit Säulen
      box('glass', 0.03, WIN1 - WIN0, a1 - a0, x, (WIN0 + WIN1) / 2, (a0 + a1) / 2);
      const n = Math.max(2, Math.round((a1 - a0) / 1.7));
      for (let k = 1; k < n; k++) box('carWhite', 0.04, WIN1 - WIN0, 0.16, x * 1.002, (WIN0 + WIN1) / 2, a0 + ((a1 - a0) * k) / n);
      // Doppeltür mit Rahmen in Linienfarbe (je Teil eine, an den Endteilen hinter dem Führerstand)
      const dz = cab === 0 ? zc : cab === 1 ? z0 + L * 0.38 : z0 + L * 0.62;
      box(tint, 0.035, 2.35, 1.6, x * 1.004, FLOOR + 1.2, dz);
      box('glass', 0.04, 2.15, 1.36, x * 1.006, FLOOR + 1.18, dz);
      box('carWhite', 0.045, 2.15, 0.05, x * 1.008, FLOOR + 1.18, dz);
      box('carWhite', 0.045, 0.55, 1.36, x * 1.007, FLOOR + 0.42, dz);
      // Dachkante in Linienfarbe
      box(tint, 0.03, 0.09, a1 - a0, x, TOP - 0.2, (a0 + a1) / 2);
    }
    // Führerstand: Frontscheibe, Zielanzeige, Scheinwerfer, Schürze vorn
    if (cab) {
      const zf = cab === 1 ? z0 + L : z0, sg = cab;
      const pane = box('glass', W - 0.32, 1.62, 0.05, 0, (WIN0 + WIN1 + 0.2) / 2, zf - sg * 0.02);
      pane.rotation.x = -sg * Math.atan2(0.5, WIN1 + 0.25 - WIN0 + 0.05);
      box('dark', W - 0.8, 0.28, 0.05, 0, WIN1 + 0.42, zf - sg * 0.38).rotation.x = -sg * 0.5;
      box('lamp', W - 1.4, 0.12, 0.05, 0, WIN1 + 0.42, zf - sg * 0.35).rotation.x = -sg * 0.5;
      box(tint, W - 0.1, 0.62, 0.05, 0, FLOOR + 0.5, zf + sg * 0.2);
      for (const x of [-0.82, 0.82]) box(sg > 0 ? 'lamp' : 'ledRed', 0.34, 0.15, 0.05, x, FLOOR + 0.62, zf + sg * 0.23);
      box('dark', 0.5, 0.18, 0.2, 0, FLOOR + 0.12, zf + sg * 0.12); // Kupplungsklappe
    }
    // Dach: Klimageräte, am Mittelteil der Stromabnehmer
    box('roof', 1.5, 0.32, Math.min(2.6, L * 0.3), 0, TOP + 0.16, zc - (cab ? cab * L * 0.18 : 0), true);
    box('roof', 1.3, 0.22, 1.2, 0, TOP + 0.11, zc + (cab ? cab * L * 0.12 : 1.8), true);
    if (!cab) {
      box('dark', 1.2, 0.12, 1.4, 0, TOP + 0.06, zc - 1.2);
      const a = box('steel', 0.06, 0.06, 1.7, 0, TOP + 0.6, zc - 1.6); a.rotation.x = 0.75;
      const b = box('steel', 0.06, 0.06, 1.7, 0, TOP + 0.6, zc - 0.8); b.rotation.x = -0.75;
      box('steel', 1.6, 0.05, 0.12, 0, TOP + 1.18, zc - 1.2);
    }
    // Sockel unter dem Wagenkasten (Drehgestelle verkleidet)
    box('dark', W - 0.4, 0.3, L - 0.6, 0, FLOOR - 0.12, zc);
    if (i < PARTS.length - 1) { // Gelenk mit Faltenbalg
      box('dark', W - 0.35, TOP - FLOOR - 0.3, JOINT + 0.1, 0, (FLOOR + TOP) / 2, z0 + L + JOINT / 2);
      for (let k = 0; k < 3; k++) box('cladDark', W - 0.3, TOP - FLOOR - 0.25, 0.06, 0, (FLOOR + TOP) / 2, z0 + L + 0.12 + k * 0.18);
    }
    z0 += L + JOINT;
  });
  return g;
}
