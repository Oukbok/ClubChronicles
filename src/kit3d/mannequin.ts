// =============================================================================
// Schneiderpuppe für die Trikot-Vorschau (Verein › Trikots)
// =============================================================================
// Gezeichnet aus einfachen Körpern (kein Modell nötig, das Repo ist öffentlich und die Tripo-Figuren
// liegen nur lokal). Teile heißen wie bei den Spielerfiguren (shirt, shorts, socks), das Hemd bekommt
// dieselbe flache UV „kit“ (Kanal 1) wie build_tripo.py: Brust links, Rücken rechts, ±0,27 m quer.
// Blickrichtung +z, y nach oben, Füße bei y = 0, Größe 1,80 m.
// =============================================================================
import {
  BufferAttribute, BufferGeometry, CylinderGeometry, Group, LatheGeometry, Mesh, MeshStandardMaterial, SphereGeometry, Vector2,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { KIT_SPAN_M } from './kitTexture';

/** Flache UV „kit“ für das Hemd (je Dreieck vorn/hinten nach der Flächennormalen, daher ohne Index). */
function addKitUv(geo: BufferGeometry, top: number, bottom: number): BufferGeometry {
  const g = geo.index ? geo.toNonIndexed() : geo;
  g.computeVertexNormals();
  const pos = g.getAttribute('position'), n = pos.count;
  const uv = new Float32Array(n * 2), half = KIT_SPAN_M / 2;
  for (let i = 0; i < n; i += 3) {
    // Flächennormale aus den drei Ecken
    const ax = pos.getX(i), ay = pos.getY(i), az = pos.getZ(i);
    const bx = pos.getX(i + 1) - ax, by = pos.getY(i + 1) - ay, bz = pos.getZ(i + 1) - az;
    const cx = pos.getX(i + 2) - ax, cy = pos.getY(i + 2) - ay, cz = pos.getZ(i + 2) - az;
    const nz = bx * cy - by * cx;
    void bz; void cz;
    const front = nz >= 0;
    for (let k = 0; k < 3; k++) {
      const x = pos.getX(i + k), y = pos.getY(i + k);
      const u = Math.min(1, Math.max(0, (x + half) / (2 * half)));
      uv[(i + k) * 2] = front ? u * 0.5 : 1 - u * 0.5;
      uv[(i + k) * 2 + 1] = (top - y) / (top - bottom);
    }
  }
  g.setAttribute('uv1', new BufferAttribute(uv, 2));
  return g;
}

function lathe(profile: [number, number][], depth: number, seg = 48): BufferGeometry {
  const g = new LatheGeometry(profile.map(([r, y]) => new Vector2(r, y)), seg);
  g.scale(1, 1, depth);
  return g;
}

/** Ärmel/Glied: Zylinder vom Punkt a nach b (x, y in der Ebene z = 0). */
function limb(ax: number, ay: number, bx: number, by: number, r0: number, r1: number): BufferGeometry {
  const len = Math.hypot(bx - ax, by - ay);
  const g = new CylinderGeometry(r1, r0, len, 24, 1, true);
  g.rotateZ(Math.atan2(by - ay, bx - ax) - Math.PI / 2);
  g.translate((ax + bx) / 2, (ay + by) / 2, 0);
  return g;
}

export interface Mannequin { group: Group; dispose(): void }

/** Puppe mit Hemd (kurze oder lange Ärmel), Hose, Stutzen. Farben setzt kit3d/applyKit.ts. */
export function buildMannequin(longSleeves = false): Mannequin {
  const mats: MeshStandardMaterial[] = [];
  const geos: BufferGeometry[] = [];
  const mat = (name: string, color: string, rough: number) => {
    const m = new MeshStandardMaterial({ name, color, roughness: rough, metalness: 0 }); mats.push(m); return m;
  };
  const body = mat('body', '#c3c8cf', 0.55);
  const boot = mat('boots', '#22252b', 0.45);
  const group = new Group();
  const add = (g: BufferGeometry, m: MeshStandardMaterial, name: string) => {
    geos.push(g); const o = new Mesh(g, m); o.name = name; o.castShadow = true; group.add(o); return o;
  };

  // Hemd: Rumpf + Ärmel (A-Haltung)
  const SH_TOP = 1.5, SH_BOTTOM = 0.86;
  const torso = lathe([[0.152, 0.86], [0.158, 0.9], [0.155, 1.0], [0.158, 1.1], [0.172, 1.22], [0.19, 1.33], [0.195, 1.39], [0.17, 1.45], [0.1, 1.49], [0.065, 1.5]], 0.64);
  const sleeveLen = longSleeves ? 0.56 : 0.24;
  const sx = 0.18, sy = 1.405, ang = (50 * Math.PI) / 180;
  const ex = (s: number) => sx * s + Math.sin(ang) * sleeveLen * s, ey = sy - Math.cos(ang) * sleeveLen;
  const sleeves = [-1, 1].map((s) => limb(sx * s, sy, ex(s), ey, 0.064, longSleeves ? 0.045 : 0.056));
  const shirtGeo = addKitUv(mergeGeometries([torso.toNonIndexed(), ...sleeves.map((g) => g.toNonIndexed())]), SH_TOP, SH_BOTTOM);
  torso.dispose(); sleeves.forEach((g) => g.dispose());
  add(shirtGeo, mat('shirt', '#ffffff', 0.8), 'shirt').material.side = 2;

  // Arme ab dem Ärmelende
  const armLen = 0.56 - (longSleeves ? 0.32 : 0);
  for (const s of [-1, 1]) {
    const hx = ex(s) + Math.sin(ang) * armLen * s * 0.55, hy = ey - armLen;
    add(limb(ex(s), ey + 0.01, hx, hy, 0.048, 0.036), body, 'arm');
  }
  // Hals und Kopf
  add(limb(0, 1.47, 0, 1.6, 0.055, 0.05), body, 'neck');
  const head = new SphereGeometry(0.105, 32, 20); head.scale(0.88, 1.15, 0.98); head.translate(0, 1.7, 0.01);
  add(head, body, 'head');

  // Hose: Becken + Hosenbeine
  add(lathe([[0.15, 0.93], [0.158, 0.86], [0.162, 0.78], [0.12, 0.74], [0.02, 0.73]], 0.66), mat('shorts', '#ffffff', 0.8), 'shorts');
  const shortsMat = group.children[group.children.length - 1] as Mesh;
  for (const s of [-1, 1]) add(limb(0.085 * s, 0.8, 0.095 * s, 0.6, 0.088, 0.084), shortsMat.material as MeshStandardMaterial, 'shorts');

  // Beine, Stutzen, Schuhe
  const socksMat = mat('socks', '#ffffff', 0.9);
  for (const s of [-1, 1]) {
    add(limb(0.095 * s, 0.62, 0.1 * s, 0.07, 0.06, 0.042), body, 'leg');
    add(limb(0.1 * s, 0.5, 0.1 * s, 0.07, 0.064, 0.05), socksMat, 'socks');
    const b = new SphereGeometry(0.06, 20, 12); b.scale(0.85, 0.55, 1.9); b.translate(0.1 * s, 0.045, 0.04);
    add(b, boot, 'boots');
  }
  return { group, dispose: () => { geos.forEach((g) => g.dispose()); mats.forEach((m) => m.dispose()); } };
}
