// =============================================================================
// STADION IN 3D – TORE (Wunsch Pascal 14.12.2026: ordentliche Assets im Stadion).
// Runde weiße Pfosten und Latte, Netzbügel nach hinten und ein echtes Netz
// (Maschenbild mit Durchsicht, hinten leicht durchhängend). Maße nach Regel:
// 7,32 m × 2,44 m, Pfosten 12 cm. Ohne DOM (Tests in Node) nur das Gestänge.
// three-Koordinaten: x entlang der Seitenlinie, y oben, z quer zum Feld.
// =============================================================================
import { BufferGeometry, CanvasTexture, CylinderGeometry, DoubleSide, Float32BufferAttribute, Group, Mesh, MeshStandardMaterial, RepeatWrapping, SRGBColorSpace, SphereGeometry, Vector3 } from 'three';
import { PITCH_X, PITCH_Y } from './layout';

const W = 3.66, H = 2.44, R = 0.06;
/** Netzform: Dach bis TOP hinter der Linie, dann schräg bis DEPTH am Boden. */
const TOP = 0.9, DEPTH = 2.0;
/** Maschenweite des Netzes in Metern. */
const MESH = 0.12;

let netTex: CanvasTexture | null = null;
function netTexture(): CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  if (netTex) return netTex;
  const cv = document.createElement('canvas'); cv.width = cv.height = 128;
  const c = cv.getContext('2d')!;
  c.clearRect(0, 0, 128, 128);
  // Rautenmasche: zwei schräge Fäden je Kachel, Knoten etwas dicker
  c.strokeStyle = 'rgba(245,245,242,1)'; c.lineWidth = 5; c.lineCap = 'round';
  c.beginPath(); c.moveTo(0, 64); c.lineTo(64, 0); c.lineTo(128, 64); c.lineTo(64, 128); c.closePath(); c.stroke();
  c.beginPath(); c.moveTo(-64, 0); c.lineTo(0, -64); c.moveTo(128, 0); c.lineTo(192, 64); c.stroke();
  netTex = new CanvasTexture(cv);
  netTex.wrapS = netTex.wrapT = RepeatWrapping; netTex.colorSpace = SRGBColorSpace; netTex.anisotropy = 8;
  return netTex;
}

/** Gitterfläche über vier Ecken (bilinear), `sag` = Durchhängen in der Mitte nach außen. */
function patch(a: Vector3, b: Vector3, c: Vector3, d: Vector3, sag: Vector3, nu: number, nv: number): BufferGeometry {
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  const lu = a.distanceTo(b), lv = a.distanceTo(d);
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const u = i / nu, v = j / nv;
    const p = a.clone().multiplyScalar((1 - u) * (1 - v)).add(b.clone().multiplyScalar(u * (1 - v))).add(c.clone().multiplyScalar(u * v)).add(d.clone().multiplyScalar((1 - u) * v));
    p.addScaledVector(sag, Math.sin(Math.PI * u) * Math.sin(Math.PI * v));
    pos.push(p.x, p.y, p.z); uv.push((u * lu) / MESH / 2, (v * lv) / MESH / 2);
  }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const k = j * (nu + 1) + i; idx.push(k, k + 1, k + nu + 1, k + 1, k + nu + 2, k + nu + 1); }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}

function bar(mat: MeshStandardMaterial, a: Vector3, b: Vector3, r: number): Mesh {
  const len = a.distanceTo(b);
  const m = new Mesh(new CylinderGeometry(r, r, len, 16), mat);
  m.position.copy(a).add(b).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), b.clone().sub(a).normalize());
  m.castShadow = true; m.receiveShadow = true;
  return m;
}

/** Beide Tore mit Netz. */
export function buildGoalModels(): Group {
  const g = new Group(); g.name = 'goals';
  const frame = new MeshStandardMaterial({ color: '#f6f6f3', roughness: 0.35, metalness: 0.1 });
  const support = new MeshStandardMaterial({ color: '#d9dcdf', roughness: 0.45, metalness: 0.3 });
  const tex = netTexture();
  const net = tex ? new MeshStandardMaterial({ map: tex, alphaMap: null, transparent: true, alphaTest: 0.08, side: DoubleSide, roughness: 0.9, depthWrite: false }) : null;
  for (const s of [-1, 1]) {
    const x = (s * PITCH_X) / 2, o = s; // o: nach hinten (weg vom Feld)
    const P = (dx: number, y: number, z: number) => new Vector3(x + o * dx, y, z);
    // Pfosten und Latte (Pfostenmitte auf der Torlinie, Innenkante 7,32 m)
    const pl = P(0, 0, -W - R), pr = P(0, 0, W + R), tl = P(0, H + R, -W - R), tr = P(0, H + R, W + R);
    g.add(bar(frame, pl, tl, R), bar(frame, pr, tr, R), bar(frame, tl.clone().setZ(-W - 2 * R), tr.clone().setZ(W + 2 * R), R));
    for (const c of [tl, tr]) { const k = new Mesh(new SphereGeometry(R, 12, 8), frame); k.position.copy(c); g.add(k); }
    // Netzbügel: oben nach hinten, schräg zum Boden, Bodenrohr
    for (const z of [-W - R, W + R]) {
      g.add(bar(support, P(0, H, z), P(TOP, H - 0.1, z), 0.025), bar(support, P(TOP, H - 0.1, z), P(DEPTH, 0.02, z), 0.025), bar(support, P(0, 0.02, z), P(DEPTH, 0.02, z), 0.025));
    }
    g.add(bar(support, P(DEPTH, 0.02, -W - R), P(DEPTH, 0.02, W + R), 0.025));
    if (!net) continue;
    const Z = W + R;
    const roof = patch(P(0, H, -Z), P(0, H, Z), P(TOP, H - 0.1, Z), P(TOP, H - 0.1, -Z), new Vector3(0, -0.12, 0), 24, 4);
    const back = patch(P(TOP, H - 0.1, -Z), P(TOP, H - 0.1, Z), P(DEPTH, 0.02, Z), P(DEPTH, 0.02, -Z), new Vector3(o * 0.22, -0.06, 0), 24, 10);
    for (const geo of [roof, back]) { const m = new Mesh(geo, net); m.renderOrder = 2; g.add(m); }
    // Seitennetze: Viereck vom Pfosten bis zum Bügel (unten zum Boden)
    for (const z of [-Z, Z]) {
      const side = patch(P(0, H, z), P(TOP, H - 0.1, z), P(DEPTH, 0.02, z), P(0, 0.02, z), new Vector3(0, 0, Math.sign(z) * 0.1), 8, 8);
      const m = new Mesh(side, net); m.renderOrder = 2; g.add(m);
    }
  }
  // Zierde: nicht anklickbar (Blöcke und Plätze dahinter bleiben treffbar)
  g.traverse((o) => { o.raycast = () => {}; });
  return g;
}

/** Eckfahnen: biegsame Stange (1,5 m) mit leicht wehender Fahne in Vereinsfarbe. */
export function buildCornerFlags(color: string): Group {
  const g = new Group(); g.name = 'cornerFlags';
  const pole = new MeshStandardMaterial({ color: '#f3f3ef', roughness: 0.4 });
  const cloth = new MeshStandardMaterial({ color, roughness: 0.8, side: DoubleSide });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = (sx * PITCH_X) / 2, z = (sz * PITCH_Y) / 2;
    g.add(bar(pole, new Vector3(x, 0, z), new Vector3(x, 1.5, z), 0.018));
    // Fahne 45 × 35 cm, weht nach außen, mit sanfter Welle
    const a = new Vector3(x, 1.5, z), d = new Vector3(x, 1.15, z), dir = new Vector3(sx * 0.32, 0, sz * 0.32);
    const geo = patch(a, a.clone().add(dir), d.clone().add(dir).add(new Vector3(0, -0.04, 0)), d, new Vector3(-sz * 0.05, 0, sx * 0.05), 6, 3);
    const m = new Mesh(geo, cloth); m.castShadow = true; g.add(m);
  }
  g.traverse((o) => { o.raycast = () => {}; });
  return g;
}
