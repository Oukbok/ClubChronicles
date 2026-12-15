// =============================================================================
// STADION IN FOTOQUALITÄT – GEOMETRIE-BAUSTEINE (Probe 12/2026, Wunsch Pascal:
// „schaffst du es, das Stadion in so einer Qualität darzustellen?“).
// Sammelt Teile je Material und fügt sie zu einem Netz zusammen (ein
// Zeichenaufruf je Material). Alle Teile bekommen Textur-Koordinaten in Metern
// über eine Würfelprojektion (`boxUV`), damit Beton, Blech und Stahl überall
// gleich groß gemustert sind – egal wie lang ein Träger ist.
// Achsen: x entlang der Tribüne, y nach oben, z zum Spielfeld (+z).
// =============================================================================
import { BoxGeometry, BufferGeometry, CylinderGeometry, Float32BufferAttribute, Matrix4, Quaternion, Vector3 } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export type V3 = [number, number, number];

/** Textur-Koordinaten in Metern je nach Hauptrichtung der Fläche (Würfelprojektion). */
export function boxUV(g: BufferGeometry, scale = 1): BufferGeometry {
  const p = g.getAttribute('position'), n = g.getAttribute('normal');
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    let u: number, v: number;
    if (ax >= ay && ax >= az) { u = p.getZ(i); v = p.getY(i); }
    else if (ay >= az) { u = p.getX(i); v = p.getZ(i); }
    else { u = p.getX(i); v = p.getY(i); }
    uv[i * 2] = u * scale; uv[i * 2 + 1] = v * scale;
  }
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  return g;
}

/** Sammelt Teile je Material; `mesh()` setzt sie zusammen. */
export class Parts {
  private by = new Map<string, BufferGeometry[]>();
  tris = 0;
  add(mat: string, g: BufferGeometry) {
    const ng = g.index ? g.toNonIndexed() : g;
    if (ng !== g) g.dispose();
    for (const k of Object.keys(ng.attributes)) if (k !== 'position' && k !== 'normal') ng.deleteAttribute(k);
    const list = this.by.get(mat) ?? [];
    list.push(ng); this.by.set(mat, list);
    this.tris += ng.getAttribute('position').count / 3;
  }
  /** Quader mit Mitte, Größe und Drehung um y. */
  box(mat: string, c: V3, s: V3, rotY = 0) {
    const g = new BoxGeometry(s[0], s[1], s[2]);
    if (rotY) g.rotateY(rotY);
    this.add(mat, g.translate(c[0], c[1], c[2]));
  }
  /** Balken mit Querschnitt w × h von a nach b; `up` legt fest, wohin die Höhe h zeigt. */
  beam(mat: string, a: V3, b: V3, w: number, h: number, up: V3 = [0, 1, 0]) {
    const g = new BoxGeometry(w, h, 1);
    this.add(mat, orient(g, a, b, up));
  }
  /** Doppel-T-Träger (Flansche + Steg) von a nach b – Stahlbau der Dächer. */
  ibeam(mat: string, a: V3, b: V3, h: number, w: number, up: V3 = [0, 1, 0]) {
    const tf = Math.max(0.012, h * 0.07), tw = Math.max(0.008, h * 0.045);
    const parts = [
      new BoxGeometry(w, tf, 1).translate(0, h / 2 - tf / 2, 0),
      new BoxGeometry(w, tf, 1).translate(0, -h / 2 + tf / 2, 0),
      new BoxGeometry(tw, h - 2 * tf, 1),
    ].map((p) => p.toNonIndexed());
    this.add(mat, orient(mergeGeometries(parts)!, a, b, up));
  }
  /** Rohr von a nach b (Geländer, Fachwerkstäbe). */
  tube(mat: string, a: V3, b: V3, r: number, seg = 8) {
    const g = new CylinderGeometry(r, r, 1, seg, 1, true).rotateX(Math.PI / 2);
    this.add(mat, orient(g, a, b, [0, 1, 0]));
  }
  /** Eigene Form (bereits an Ort und Stelle). */
  geo(mat: string, g: BufferGeometry) { this.add(mat, g); }
  /** Je Material ein zusammengesetztes Netz mit Textur-Koordinaten in Metern. */
  merged(): Map<string, BufferGeometry> {
    const out = new Map<string, BufferGeometry>();
    for (const [m, list] of this.by) {
      const g = mergeGeometries(list)!;
      list.forEach((x) => x.dispose());
      out.set(m, boxUV(g));
    }
    this.by.clear();
    return out;
  }
}

/** Ein Stück der Länge 1 entlang z (Mitte im Ursprung) zwischen a und b strecken und drehen. */
function orient(g: BufferGeometry, a: V3, b: V3, up: V3): BufferGeometry {
  const A = new Vector3(...a), B = new Vector3(...b), d = B.clone().sub(A), len = d.length();
  g.scale(1, 1, len);
  const z = d.normalize();
  let y = new Vector3(...up);
  if (Math.abs(y.dot(z)) > 0.98) y = Math.abs(z.y) < 0.9 ? new Vector3(0, 1, 0) : new Vector3(1, 0, 0);
  const x = new Vector3().crossVectors(y, z).normalize();
  y = new Vector3().crossVectors(z, x).normalize();
  const m = new Matrix4().makeBasis(x, y, z).setPosition(A.clone().add(B).multiplyScalar(0.5));
  g.applyMatrix4(m);
  return g;
}

/** Körper aus einem Querschnitt (Polygon in z/y), entlang x von x0 bis x1 gezogen, mit Deckeln; Normalen nach außen. */
export function extrudeX(poly: [number, number][], x0: number, x1: number): BufferGeometry {
  let area = 0;
  for (let i = 0; i < poly.length; i++) { const [a0, b0] = poly[i], [a1, b1] = poly[(i + 1) % poly.length]; area += a0 * b1 - a1 * b0; }
  const P = area < 0 ? [...poly].reverse() : poly; // gegen den Uhrzeigersinn in (z, y)
  const pos: number[] = [];
  const tri = (a: V3, b: V3, c: V3, want: V3) => {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    if (nx * want[0] + ny * want[1] + nz * want[2] < 0) pos.push(...a, ...c, ...b); else pos.push(...a, ...b, ...c);
  };
  const n = P.length;
  for (let i = 0; i < n; i++) {
    const [z0, y0] = P[i], [z1, y1] = P[(i + 1) % n];
    const out: V3 = [0, -(z1 - z0), y1 - y0]; // außen bei Umlauf gegen den Uhrzeigersinn
    tri([x0, y0, z0], [x1, y0, z0], [x1, y1, z1], out);
    tri([x0, y0, z0], [x1, y1, z1], [x0, y1, z1], out);
  }
  for (const [a, b, c] of earcut(P)) {
    tri([x0, P[a][1], P[a][0]], [x0, P[b][1], P[b][0]], [x0, P[c][1], P[c][0]], [-1, 0, 0]);
    tri([x1, P[a][1], P[a][0]], [x1, P[b][1], P[b][0]], [x1, P[c][1], P[c][0]], [1, 0, 0]);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

/** Dreiecke eines einfachen Polygons gegen den Uhrzeigersinn (Ohr-Abschneiden, reicht für Querschnitte). */
function earcut(poly: [number, number][]): [number, number, number][] {
  const idx = poly.map((_, i) => i);
  const out: [number, number, number][] = [];
  const cross = (a: number, b: number, c: number) => (poly[b][0] - poly[a][0]) * (poly[c][1] - poly[a][1]) - (poly[b][1] - poly[a][1]) * (poly[c][0] - poly[a][0]);
  const inside = (p: number, a: number, b: number, c: number) => cross(a, b, p) >= 0 && cross(b, c, p) >= 0 && cross(c, a, p) >= 0;
  let guard = 0;
  while (idx.length > 3 && guard++ < 10000) {
    let cut = false;
    for (let i = 0; i < idx.length; i++) {
      const a = idx[(i + idx.length - 1) % idx.length], b = idx[i], c = idx[(i + 1) % idx.length];
      if (cross(a, b, c) <= 1e-9) continue;
      if (idx.some((p) => p !== a && p !== b && p !== c && inside(p, a, b, c))) continue;
      out.push([a, b, c]); idx.splice(i, 1); cut = true; break;
    }
    if (!cut) break;
  }
  if (idx.length === 3) out.push([idx[0], idx[1], idx[2]]);
  return out;
}

/** Drehung um y als Quaternion (für Instanzen). */
export const yaw = (a: number) => new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), a);
