// =============================================================================
// STADION IN 3D – PFLANZEN-FORMEN (Wunsch Pascal 15.12.2026, hochwertig statt
// kantiger Ballen). Jede Baumart als Krone aus mehreren weichen, verbeulten
// Laubballen mit nach außen gerichteten Normalen („flauschiges“ Licht) und
// Eigenschatten unten und innen (Ecken-Farben), Stamm mit Ästen und Zweigen
// (im Winter sichtbar). Nadelbäume aus gezackten Kegelstufen, Palmen mit
// gebogenem Stamm und Wedeln. Sträucher und Heckenstücke für die Hecken.
// Alles in three-Koordinaten (y oben), Fuß im Ursprung; Größe = Art in Metern.
// Ohne DOM: läuft auch in den Tests ohne Browser.
// =============================================================================
import { BufferGeometry, CylinderGeometry, Float32BufferAttribute, IcosahedronGeometry, Matrix4, Quaternion, Vector3 } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { SPECIES, type TreeId } from './species';

type V3 = [number, number, number];
const hash = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
/** Glattes Rauschen in 3D (Wertrauschen, fest je Saat), Ergebnis −1…1. */
function noise3(x: number, y: number, z: number, seed: number) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = x - xi, yf = y - yi, zf = z - zi;
  const s = (t: number) => t * t * (3 - 2 * t);
  const h = (a: number, b: number, c: number) => hash(a * 15.31 + b * 47.77 + c * 93.13 + seed * 7.17) * 2 - 1;
  const l = (a: number, b: number, t: number) => a + (b - a) * t;
  const u = s(xf), v = s(yf), w = s(zf);
  return l(l(l(h(xi, yi, zi), h(xi + 1, yi, zi), u), l(h(xi, yi + 1, zi), h(xi + 1, yi + 1, zi), u), v),
    l(l(h(xi, yi, zi + 1), h(xi + 1, yi, zi + 1), u), l(h(xi, yi + 1, zi + 1), h(xi + 1, yi + 1, zi + 1), u), v), w);
}

/** Laubballen: verbeulte Kugel mit Ecken-Farben (Eigenschatten) und Kugel-Texturkoordinaten. */
interface Crown { lo: number; hi: number; c: V3; r: number }
/** Fernform (flora/instances.ts Stufe „f“): Ballen als grobe Zwanzigflächner, Äste dreikantig, keine Blattkarten. */
let TINY = false;
function lump(c: V3, r: V3, detail: number, seed: number, crown: Crown, tint = 1, amp = 0.2, freq = 1.8, cards?: number[]): BufferGeometry {
  const g = new IcosahedronGeometry(1, TINY ? 0 : detail);
  const p = g.getAttribute('position'), n = p.count;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), uv = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    // zwei Rauschlagen: große Beulen und kleine Laubbüschel
    const d = 1 + amp * noise3(x * freq, y * freq, z * freq, seed) + amp * 0.25 * noise3(x * freq * 2.7, y * freq * 2.7, z * freq * 2.7, seed + 9);
    const px = c[0] + x * r[0] * d, py = c[1] + y * r[1] * d, pz = c[2] + z * r[2] * d;
    pos.set([px, py, pz], i * 3);
    // Normale halb vom eigenen Ballen, halb von der ganzen Krone: wirkt wie eine dichte, weiche Laubmasse
    let ox = px - crown.c[0], oy = (py - crown.c[1]) * 0.8, oz = pz - crown.c[2];
    const ol = Math.hypot(ox, oy, oz) || 1; ox /= ol; oy /= ol; oz /= ol;
    let nx = x * 0.45 + ox * 0.55, ny = y * 0.45 + oy * 0.55, nz = z * 0.45 + oz * 0.55;
    const nl = Math.hypot(nx, ny, nz) || 1; nx /= nl; ny /= nl; nz /= nl;
    nor.set([nx, ny, nz], i * 3);
    // Eigenschatten: unten und innen dunkler, oben und außen heller
    const up = Math.max(0, Math.min(1, (py - crown.lo) / Math.max(0.1, crown.hi - crown.lo)));
    const out = Math.max(0, Math.min(1, Math.hypot(px - crown.c[0], pz - crown.c[2]) / Math.max(0.1, crown.r)));
    const k = (0.5 + 0.38 * up + 0.2 * out + 0.1 * (x * 0.3 + y * 0.5 + z * 0.2)) * tint;
    const ky = Math.min(1.15, k);
    col.set([ky * (1.02 - 0.06 * up), ky, ky * (0.92 + 0.08 * up)], i * 3);
    uv.set([(Math.atan2(z, x) / (Math.PI * 2) + 0.5) * Math.max(1, Math.round(r[0] * 1.6)), (Math.acos(Math.max(-1, Math.min(1, y))) / Math.PI) * Math.max(1, Math.round(r[1] * 1.6))], i * 2);
  }
  g.dispose();
  if (cards) cards.push(c[0], c[1], c[2], r[0], r[1], r[2], tint);
  const out = new BufferGeometry();
  out.setAttribute('position', new Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new Float32BufferAttribute(nor, 3));
  out.setAttribute('color', new Float32BufferAttribute(col, 3));
  out.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  return out;
}

/** Ast/Stamm: verjüngter Zylinder von a nach b. Farbe hell (Rinde kommt über die Instanzfarbe), unten dunkler. */
function limb(a: V3, b: V3, r0: number, r1: number, seg: number): BufferGeometry {
  if (TINY) seg = 3;
  const A = new Vector3(...a), B = new Vector3(...b), d = B.clone().sub(A), len = d.length() || 0.01;
  const g = new CylinderGeometry(r1, r0, len, seg, 1, true);
  g.translate(0, len / 2, 0);
  const q = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), d.normalize());
  g.applyMatrix4(new Matrix4().compose(A, q, new Vector3(1, 1, 1)));
  const n = g.getAttribute('position').count, col = new Float32Array(n * 3), p = g.getAttribute('position');
  for (let i = 0; i < n; i++) { const k = Math.min(1, 0.62 + p.getY(i) * 0.06); col.set([k, k, k], i * 3); }
  g.setAttribute('color', new Float32BufferAttribute(col, 3));
  // Rinden-Texturkoordinaten: u rundum, v entlang (Meter)
  const uv = g.getAttribute('uv') as Float32BufferAttribute;
  for (let i = 0; i < n; i++) uv.setXY(i, uv.getX(i) * Math.max(1, Math.round(r0 * 8)), uv.getY(i) * len * 0.8);
  return g.toNonIndexed();
}
const merge = (list: BufferGeometry[]) => { const ok = list.map((g) => (g.index ? g.toNonIndexed() : g)); const m = mergeGeometries(ok, false)!; ok.forEach((g) => g.dispose()); return m; };

export interface TreeGeo { wood: BufferGeometry; leaves: BufferGeometry; bloom?: BufferGeometry; /** Blattbüschel-Karten (Alphatest) auf den Ballen: lockere, unruhige Kontur */ cards?: BufferGeometry }

/**
 * Blattbüschel als kleine Bildkarten auf der Oberfläche der Ballen (`cl` = je Ballen Mitte, Radien, Ton). Sie brechen
 * die glatte Kontur auf: von weitem eine dichte Krone, von nahem einzelne Blattbüschel. Normalen von der Kronenmitte
 * nach außen (weiches Licht wie die Ballen).
 */
function leafCards(cl: number[], crown: Crown, per: number, seed: number, size = 0.62): BufferGeometry {
  const pos: number[] = [], nor: number[] = [], col: number[] = [], uv: number[] = [];
  let q = 0;
  for (let i = 0; i + 6 < cl.length; i += 7) {
    const c: V3 = [cl[i], cl[i + 1], cl[i + 2]], r: V3 = [cl[i + 3], cl[i + 4], cl[i + 5]], tint = cl[i + 6], rm = (r[0] + r[1] + r[2]) / 3;
    for (let j = 0; j < per; j++, q++) {
      // Richtung auf dem Ballen (unten weniger Karten)
      const u = hash(seed + q * 3.1) * 2 - 1, a = hash(seed + q * 5.7) * Math.PI * 2, y = u < -0.55 ? -u * 0.6 : u, rx = Math.sqrt(Math.max(0, 1 - y * y));
      const d: V3 = [Math.cos(a) * rx, y, Math.sin(a) * rx], k = 0.88 + hash(seed + q * 7.3) * 0.22;
      const p: V3 = [c[0] + d[0] * r[0] * k, c[1] + d[1] * r[1] * k, c[2] + d[2] * r[2] * k];
      // Kartenebene: etwa zur Außenseite gedreht, mit Zufallsneigung und Drehung in der Ebene
      let n = new Vector3(d[0] + (hash(seed + q) - 0.5) * 0.9, d[1] + 0.35 + (hash(seed + q * 2) - 0.5) * 0.9, d[2] + (hash(seed + q * 4) - 0.5) * 0.9).normalize();
      if (!isFinite(n.x)) n = new Vector3(0, 1, 0);
      const t1 = new Vector3().crossVectors(n, Math.abs(n.y) > 0.9 ? new Vector3(1, 0, 0) : new Vector3(0, 1, 0)).normalize(), t2 = new Vector3().crossVectors(n, t1);
      const rot = hash(seed + q * 9.9) * Math.PI * 2, s = rm * size * (0.75 + hash(seed + q * 11.1) * 0.5);
      const e1 = t1.clone().multiplyScalar(Math.cos(rot) * s).addScaledVector(t2, Math.sin(rot) * s), e2 = t1.clone().multiplyScalar(-Math.sin(rot) * s).addScaledVector(t2, Math.cos(rot) * s);
      const corner = (sx: number, sy: number): V3 => [p[0] + e1.x * sx + e2.x * sy, p[1] + e1.y * sx + e2.y * sy, p[2] + e1.z * sx + e2.z * sy];
      const cs = [corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)], uvs = [[0, 0], [1, 0], [1, 1], [0, 1]];
      let ox = p[0] - crown.c[0], oy = (p[1] - crown.c[1]) * 0.8 + 0.2 * rm, oz = p[2] - crown.c[2];
      const ol = Math.hypot(ox, oy, oz) || 1; ox /= ol; oy /= ol; oz /= ol;
      const up = Math.max(0, Math.min(1, (p[1] - crown.lo) / Math.max(0.1, crown.hi - crown.lo)));
      const kk = Math.min(1.15, (0.6 + 0.38 * up + 0.12 * d[1]) * tint);
      for (const v of [0, 1, 2, 0, 2, 3]) { pos.push(...cs[v]); nor.push(ox, oy, oz); col.push(kk * (1.02 - 0.06 * up), kk, kk * (0.92 + 0.08 * up)); uv.push(uvs[v][0], uvs[v][1]); }
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new Float32BufferAttribute(col, 3)); g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  return g;
}

/** Laubbaum mit Krone aus Ballen. `spread` = Krone breit/schmal, `lift` = Kronenansatz (Anteil der Höhe). */
function broadleaf(H: number, seed: number, hi: boolean, o: { width: number; tall: number; lift: number; lumps: number; trunk: number; airy?: boolean; flat?: boolean; bloom?: boolean }): TreeGeo {
  const det = hi ? 3 : 1, seg = hi ? 7 : 5;
  const base = H * o.lift, top = H, cy = base + (top - base) * (o.flat ? 0.62 : 0.5);
  const R = H * o.width * 0.5, Ry = (top - base) * 0.5 * o.tall;
  const crown: Crown = { lo: cy - Ry, hi: cy + Ry, c: [0, cy, 0], r: R };
  const wood: BufferGeometry[] = [], leaves: BufferGeometry[] = [], bloom: BufferGeometry[] = [], cl: number[] = [];
  const tr = H * o.trunk;
  const lean: V3 = [(hash(seed + 1) - 0.5) * H * 0.04, 0, (hash(seed + 2) - 0.5) * H * 0.04];
  wood.push(limb([0, -0.3, 0], [lean[0], cy, lean[2]], tr, tr * 0.45, seg));
  // Ballen rund um die Mitte, dazu ein großer Kern
  // hohe Stufe: mehr, kleinere Ballen – unruhige, natürliche Kontur
  const n = hi ? Math.round(o.lumps * 1.7) : o.lumps;
  if (!o.airy) leaves.push(lump([lean[0], cy, lean[2]], [R * 0.74, Ry * 0.8, R * 0.74], det, seed, crown, 0.8));
  for (let i = 0; i < n; i++) {
    // gleichmäßig über die Kugel verteilt (Goldener Winkel), etwas zufällig versetzt
    const t = (i + 0.5) / n, el = Math.asin(Math.max(-0.85, Math.min(0.95, 1 - 2 * t * 0.92))) + (hash(seed + i * 5) - 0.5) * 0.3;
    const a = i * 2.39996 + hash(seed + i * 3) * 0.6;
    const d = 0.6 + hash(seed + i * 7) * 0.22;
    const c: V3 = [lean[0] + Math.cos(a) * Math.cos(el) * R * d, cy + Math.sin(el) * Ry * d * 0.85, lean[2] + Math.sin(a) * Math.cos(el) * R * d];
    const rr = (hi ? 0.36 : 0.46) * (o.airy ? 0.8 : 1) + hash(seed + i * 11) * 0.14;
    leaves.push(lump(c, [R * rr, Ry * rr * (o.flat ? 0.75 : 1.02), R * rr], hi ? 2 : 1, seed + i * 13, crown, 0.86 + hash(seed + i) * 0.26, 0.18, 2, cl));
    // Ast zum Ballen, an seinem Ende zwei Zweige innerhalb der Krone (im Winter das Bild der kahlen Krone)
    if (i % (hi ? 2 : 1)) continue;
    const from: V3 = [lean[0] * 0.6, base + (cy - base) * (0.25 + hash(seed + i * 17) * 0.5), lean[2] * 0.6];
    const end: V3 = [lean[0] + (c[0] - lean[0]) * 0.92, c[1], lean[2] + (c[2] - lean[2]) * 0.92];
    wood.push(limb(from, end, tr * 0.42, tr * 0.12, hi ? 5 : 4));
    if (hi) for (let j = 0; j < 2; j++) {
      const b = a + (j - 0.5) * 0.9, q: V3 = [end[0] + Math.cos(b) * R * rr * 0.6, end[1] + Ry * rr * (0.25 + hash(seed + i + j) * 0.3), end[2] + Math.sin(b) * R * rr * 0.6];
      wood.push(limb(end, q, tr * 0.11, tr * 0.03, 3));
    }
    if (o.bloom) bloom.push(lump([c[0] * 1.08, c[1] + Ry * rr * 0.45, c[2] * 1.08], [R * rr * 0.55, Ry * rr * 0.3, R * rr * 0.55], hi ? 2 : 1, seed + i * 19, crown, 1.05, 0.45, 3.5));
  }
  if (o.airy) for (let i = 0; i < 4; i++) {
    const c: V3 = [lean[0] + (hash(seed + i * 23) - 0.5) * R * 0.6, base + (top - base) * (0.35 + i * 0.17), lean[2] + (hash(seed + i * 29) - 0.5) * R * 0.6];
    leaves.push(lump(c, [R * 0.38, Ry * 0.3, R * 0.38], hi ? 2 : 1, seed + i * 31, crown, 1.02, 0.18, 2, cl));
  }
  return { wood: merge(wood), leaves: merge(leaves), bloom: bloom.length ? merge(bloom) : undefined, cards: leafCards(cl, crown, hi ? (o.airy ? 16 : 11) : 4, seed + 77, o.airy ? 0.5 : 0.62) };
}

/** Säulenform (Pappel, Zypresse): Stapel schmaler Ballen. */
function column(H: number, seed: number, hi: boolean, slim: number): TreeGeo {
  const R = H * slim, base = H * 0.08;
  const crown: Crown = { lo: base, hi: H, c: [0, H * 0.55, 0], r: R };
  const leaves: BufferGeometry[] = [], cl: number[] = [];
  const n = hi ? 7 : 4;
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n, w = Math.sin(Math.PI * (0.15 + t * 0.85)) * 0.75 + 0.25;
    const c: V3 = [(hash(seed + i) - 0.5) * R * 0.25, base + (H - base) * t, (hash(seed + i * 3) - 0.5) * R * 0.25];
    leaves.push(lump(c, [R * w, (H - base) / n * 0.95, R * w], hi ? 2 : 1, seed + i * 7, crown, 0.95 + t * 0.12, 0.16, 2.2, cl));
  }
  // steile Äste am Stamm entlang (im Winter sichtbar: Pappeln sind dann Besen, keine Stangen)
  const wood: BufferGeometry[] = [limb([0, -0.3, 0], [0, H * 0.92, 0], H * 0.022, H * 0.005, hi ? 6 : 4)];
  const nb = hi ? 14 : 6;
  for (let i = 0; i < nb; i++) {
    const t = (i + 0.5) / nb, y = base + (H * 0.8 - base) * t, a = i * 2.4 + hash(seed + i * 5) * 0.6, w = R * (Math.sin(Math.PI * (0.15 + t * 0.85)) * 0.75 + 0.25) * 0.85;
    wood.push(limb([0, y, 0], [Math.cos(a) * w, y + H * (0.16 + 0.06 * hash(seed + i)), Math.sin(a) * w], H * 0.007, H * 0.0025, 4));
  }
  return { wood: merge(wood), leaves: merge(leaves), cards: leafCards(cl, crown, hi ? 14 : 5, seed + 77, 0.5) };
}

/** Fichte: gezackte Kegelstufen mit hängenden Rändern. */
function spruce(H: number, seed: number, hi: boolean): TreeGeo {
  const leaves: BufferGeometry[] = [], n = hi ? 9 : 5, R = H * 0.22, seg = hi ? 16 : 9;
  for (let i = 0; i < n; i++) {
    const t = i / n, y0 = H * (0.12 + t * 0.78), r = R * (1 - t * 0.85) * (0.92 + hash(seed + i) * 0.16), h = H * 0.28 * (1 - t * 0.35);
    const pos: number[] = [], nor: number[] = [], col: number[] = [], uv: number[] = [];
    const ring = (a: number, j: number): V3 => { const jag = 1 + (j % 2 ? -0.16 : 0.1) + (hash(seed + i * 31 + j) - 0.5) * 0.12; return [Math.cos(a) * r * jag, y0 - (j % 2 ? h * 0.04 : h * 0.12), Math.sin(a) * r * jag]; };
    const tip: V3 = [0, y0 + h, 0];
    for (let j = 0; j < seg; j++) {
      const a0 = (j / seg) * Math.PI * 2, a1 = ((j + 1) / seg) * Math.PI * 2, p0 = ring(a0, j), p1 = ring(a1, j + 1);
      for (const [p, sh] of [[p0, 0.62], [p1, 0.62], [tip, 1.05]] as [V3, number][]) {
        pos.push(...p);
        const dx = p[0], dz = p[2], l = Math.hypot(dx, dz) || 1;
        nor.push((dx / l) * 0.8, 0.6, (dz / l) * 0.8);
        const k = sh * (0.85 + t * 0.25); col.push(k * 0.95, k, k * 0.95);
        uv.push((Math.atan2(p[2], p[0]) / Math.PI + 1) * 2, (p[1] - y0) * 0.8);
      }
      // Unterseite der Stufe (dunkel), damit man von unten nicht hineinsieht
      for (const p of [p1, p0, [0, y0 + h * 0.15, 0] as V3]) { pos.push(...p); nor.push(0, -1, 0); col.push(0.3, 0.32, 0.3); uv.push(0, 0); }
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new Float32BufferAttribute(nor, 3));
    g.setAttribute('color', new Float32BufferAttribute(col, 3)); g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
    leaves.push(g);
  }
  return { wood: limb([0, -0.3, 0], [0, H * 0.95, 0], H * 0.028, H * 0.006, hi ? 6 : 4), leaves: merge(leaves) };
}

/** Kiefer: langer, rötlicher Stamm, oben wenige flache Ballen. */
function pine(H: number, seed: number, hi: boolean): TreeGeo {
  const wood: BufferGeometry[] = [], leaves: BufferGeometry[] = [], cl: number[] = [];
  const lean: V3 = [(hash(seed) - 0.5) * H * 0.08, H * 0.78, (hash(seed + 1) - 0.5) * H * 0.08];
  wood.push(limb([0, -0.3, 0], lean, H * 0.03, H * 0.012, hi ? 7 : 5));
  const crown: Crown = { lo: H * 0.55, hi: H, c: [lean[0], H * 0.8, lean[2]], r: H * 0.2 };
  const n = hi ? 5 : 3;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + hash(seed + i) * 1.2, d = H * (0.06 + hash(seed + i * 3) * 0.1);
    const c: V3 = [lean[0] + Math.cos(a) * d, H * (0.66 + hash(seed + i * 5) * 0.28), lean[2] + Math.sin(a) * d];
    leaves.push(lump(c, [H * 0.13, H * 0.06, H * 0.13], hi ? 2 : 1, seed + i * 7, crown, 0.95, 0.22, 2.4, cl));
    wood.push(limb([lean[0] * 0.8, c[1] - H * 0.08, lean[2] * 0.8], c, H * 0.012, H * 0.005, 4));
  }
  return { wood: merge(wood), leaves: merge(leaves), cards: leafCards(cl, crown, hi ? 12 : 4, seed + 77, 0.55) };
}

/** Schirmform (Pinie, Akazie, Jacaranda): Stamm teilt sich, oben ein breites, flaches Dach. */
function umbrella(H: number, seed: number, hi: boolean, bloom: boolean): TreeGeo {
  const wood: BufferGeometry[] = [], leaves: BufferGeometry[] = [], bl: BufferGeometry[] = [], cl: number[] = [];
  const fork: V3 = [(hash(seed) - 0.5) * H * 0.06, H * 0.48, (hash(seed + 1) - 0.5) * H * 0.06];
  wood.push(limb([0, -0.3, 0], fork, H * 0.035, H * 0.022, hi ? 7 : 5));
  const R = H * 0.5, top = H * 0.86;
  const crown: Crown = { lo: top - H * 0.12, hi: H, c: [0, top, 0], r: R };
  leaves.push(lump([0, top, 0], [R * 0.7, H * 0.1, R * 0.7], hi ? 3 : 1, seed, crown, 0.92, 0.25, 2.4));
  const n = hi ? 7 : 4;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + hash(seed + i * 3) * 0.8, d = R * (0.45 + hash(seed + i * 5) * 0.25);
    const c: V3 = [Math.cos(a) * d, top + (hash(seed + i * 7) - 0.4) * H * 0.06, Math.sin(a) * d];
    leaves.push(lump(c, [R * 0.38, H * 0.085, R * 0.38], hi ? 2 : 1, seed + i * 11, crown, 1, 0.2, 2.2, cl));
    if (i % 2 === 0 || hi) wood.push(limb(fork, [c[0] * 0.7, top - H * 0.05, c[2] * 0.7], H * 0.02, H * 0.008, 4));
    if (bloom) bl.push(lump([c[0], c[1] + H * 0.05, c[2]], [R * 0.3, H * 0.04, R * 0.3], hi ? 2 : 1, seed + i * 13, crown, 1.05, 0.45, 3.2));
  }
  return { wood: merge(wood), leaves: merge(leaves), bloom: bl.length ? merge(bl) : undefined, cards: leafCards(cl, crown, hi ? 12 : 4, seed + 77, 0.55) };
}

/** Palme: gebogener, geringelter Stamm, Wedel als gebogene Bänder mit gezacktem Rand. */
function palm(H: number, seed: number, hi: boolean, date: boolean): TreeGeo {
  const wood: BufferGeometry[] = [], seg = hi ? 10 : 6;
  const bend = (hash(seed) - 0.5) * 0.5, dir = hash(seed + 1) * Math.PI * 2;
  const at = (t: number): V3 => { const b = bend * H * t * t; return [Math.cos(dir) * b, t * H, Math.sin(dir) * b]; };
  for (let i = 0; i < seg; i++) {
    const a = at(i / seg), b = at((i + 1) / seg), r = H * (date ? 0.03 : 0.022) * (1.15 - i / seg * 0.35);
    wood.push(limb(a, b, r * 1.08, r * 0.92, hi ? 8 : 5)); // Ringe: jedes Stück unten etwas dicker
  }
  const top = at(1), n = hi ? (date ? 18 : 13) : 8;
  const pos: number[] = [], nor: number[] = [], col: number[] = [], uv: number[] = [];
  for (let f = 0; f < n; f++) {
    const a = (f / n) * Math.PI * 2 + hash(seed + f) * 0.4, rise = (date ? 0.55 : 0.35) - hash(seed + f * 3) * 0.8, L = H * (date ? 0.36 : 0.42) * (0.8 + hash(seed + f * 5) * 0.3);
    const ca = Math.cos(a), sa = Math.sin(a), steps = hi ? 9 : 5;
    let prev: [V3, V3, V3] | null = null;
    for (let s = 0; s <= steps; s++) {
      const t = s / steps, droop = t * t * 0.9, ex = t * L * Math.cos(rise - droop), ey = t * L * Math.sin(rise - droop);
      const c: V3 = [top[0] + ca * ex, top[1] + ey, top[2] + sa * ex];
      const w = L * 0.12 * Math.sin(Math.PI * Math.min(1, t * 1.1 + 0.05)) * (s % 2 ? 1.25 : 0.9);
      const side: V3 = [-sa * w, -w * 0.25, ca * w], l: V3 = [c[0] + side[0], c[1] + side[1], c[2] + side[2]], r: V3 = [c[0] - side[0], c[1] + side[1], c[2] - side[2]];
      if (prev) {
        const quad = [prev[1], prev[0], c, prev[1], c, l, prev[0], prev[2], r, prev[0], r, c];
        for (let q = 0; q < quad.length; q++) { const p = quad[q]; pos.push(...p); nor.push(ca * 0.3, 0.9, sa * 0.3); const k = 0.7 + t * 0.35; col.push(k, k, k * 0.95); uv.push(t * 3, q % 3 === 2 ? 1 : 0); }
      }
      prev = [c, l, r];
    }
  }
  const leaves = new BufferGeometry();
  leaves.setAttribute('position', new Float32BufferAttribute(pos, 3)); leaves.setAttribute('normal', new Float32BufferAttribute(nor, 3));
  leaves.setAttribute('color', new Float32BufferAttribute(col, 3)); leaves.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  // Knospe/Fruchtstand unter den Wedeln
  const crown: Crown = { lo: top[1] - 1, hi: top[1] + 1, c: top, r: 1 };
  wood.push(lump([top[0], top[1] - H * 0.015, top[2]], [H * 0.045, H * 0.05, H * 0.045], 1, seed + 3, crown, 0.8, 0.2, 2));
  return { wood: merge(wood), leaves };
}

/** Geometrie einer Baumart in Variante `v` (0–2); `hi` = hohe Grafikstufe. */
export function treeGeometry(id: TreeId, v: number, hi: boolean, tiny = false): TreeGeo {
  if (!tiny) return treeForm(id, v, hi);
  TINY = true;
  try { const g = treeForm(id, v, false); g.cards = undefined; return g; } finally { TINY = false; }
}
function treeForm(id: TreeId, v: number, hi: boolean): TreeGeo {
  const sp = SPECIES[id], H = sp.height, seed = v * 101 + id.length * 13 + id.charCodeAt(0);
  switch (id) {
    case 'linden': return broadleaf(H, seed, hi, { width: 0.62, tall: 1.05, lift: 0.3, lumps: 7, trunk: 0.03 });
    case 'oak': return broadleaf(H, seed, hi, { width: 0.85, tall: 0.95, lift: 0.28, lumps: 8, trunk: 0.038, flat: true });
    case 'maple': return broadleaf(H, seed, hi, { width: 0.6, tall: 1.12, lift: 0.27, lumps: 7, trunk: 0.03 });
    case 'plane': return broadleaf(H, seed, hi, { width: 0.72, tall: 1, lift: 0.32, lumps: 8, trunk: 0.032 });
    case 'fig': return broadleaf(H, seed, hi, { width: 0.95, tall: 0.9, lift: 0.25, lumps: 9, trunk: 0.045, flat: true });
    case 'olive': return broadleaf(H, seed, hi, { width: 0.85, tall: 0.95, lift: 0.33, lumps: 6, trunk: 0.055, flat: true });
    case 'birch': return broadleaf(H, seed, hi, { width: 0.42, tall: 1.15, lift: 0.3, lumps: 5, trunk: 0.02, airy: true });
    case 'fruit': return broadleaf(H, seed, hi, { width: 0.8, tall: 1, lift: 0.3, lumps: 6, trunk: 0.04, bloom: true });
    case 'poplar': return column(H, seed, hi, 0.1);
    case 'cypress': return column(H, seed, hi, 0.075);
    case 'spruce': return spruce(H, seed, hi);
    case 'pine': return pine(H, seed, hi);
    case 'umbrellaPine': return umbrella(H, seed, hi, false);
    case 'acacia': return umbrella(H, seed, hi, false);
    case 'jacaranda': return umbrella(H, seed, hi, true);
    case 'palm': return palm(H, seed, hi, false);
    case 'datePalm': return palm(H, seed, hi, true);
  }
}

/** Strauch: drei bis fünf Ballen, Fuß im Ursprung, passt in eine Kugel mit Radius 1 um (0, 0, 0). */
export function bushGeometry(v: number, hi: boolean, far = false): BufferGeometry {
  const seed = 500 + v * 37, crown: Crown = { lo: -1, hi: 1, c: [0, 0, 0], r: 1 };
  // weit weg: ein einziger Ballen (Gärten der Nachbarschaft haben Tausende Sträucher)
  if (far) return lump([0, 0, 0], [0.95, 0.85, 0.95], 0, seed, crown, 0.95, 0.25, 2);
  const list = [lump([0, 0, 0], [0.8, 0.75, 0.8], hi ? 2 : 1, seed, crown, 0.92, 0.3, 2.2)];
  const n = 3 + (v % 2);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + hash(seed + i) * 0.8;
    list.push(lump([Math.cos(a) * 0.42, (hash(seed + i * 3) - 0.3) * 0.35, Math.sin(a) * 0.42], [0.5, 0.48, 0.5], hi ? 1 : 0, seed + i * 7, crown, 1, 0.32, 2.6));
  }
  return merge(list);
}

/** Heckenstück: Quader 1 × 1 × 1 (x/z −0,5…0,5, y 0…1) mit gerundeter Oberkante und kleinen Beulen (geschnittene Hecke). */
export function hedgeGeometry(hi: boolean): BufferGeometry {
  const nx = hi ? 6 : 2, ny = hi ? 3 : 1, nz = hi ? 3 : 2;
  const pos: number[] = [], nor: number[] = [], col: number[] = [], uv: number[] = [];
  // Hülle aus Feldern je Seite; jede Ecke wird auf die abgerundete Form gezogen und leicht verbeult
  const shape = (x: number, y: number, z: number): [V3, V3] => {
    const r = 0.18, cx = Math.max(-0.5 + r, Math.min(0.5 - r, x)), cy = Math.min(1 - r, y), cz = Math.max(-0.5 + r, Math.min(0.5 - r, z));
    let dx = x - cx, dy = Math.max(0, y - cy), dz = z - cz;
    const l = Math.hypot(dx, dy, dz);
    let px = x, py = y, pz = z, n: V3 = [Math.sign(x) * (Math.abs(x) >= 0.5 ? 1 : 0), y >= 1 ? 1 : 0, Math.sign(z) * (Math.abs(z) >= 0.5 ? 1 : 0)];
    if (l > 1e-6) { dx /= l; dy /= l; dz /= l; px = cx + dx * r; py = cy + dy * r; pz = cz + dz * r; n = [dx, dy, dz]; }
    const b = 1 + 0.06 * noise3(x * 9, y * 9, z * 9, 3) + 0.03 * noise3(x * 23, y * 23, z * 23, 5);
    return [[px * b, py * (y > 0.05 ? b : 1), pz * b], n];
  };
  const face = (o: V3, du: V3, dv: V3, nu: number, nv: number) => {
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
      const P = (a: number, b: number): V3 => [o[0] + du[0] * a + dv[0] * b, o[1] + du[1] * a + dv[1] * b, o[2] + du[2] * a + dv[2] * b];
      const q = [P(i / nu, j / nv), P((i + 1) / nu, j / nv), P((i + 1) / nu, (j + 1) / nv), P(i / nu, (j + 1) / nv)];
      for (const k of [0, 1, 2, 0, 2, 3]) {
        const [p, n] = shape(...q[k]);
        pos.push(...p); nor.push(...n);
        const c = 0.6 + 0.4 * Math.min(1, p[1]); col.push(c * 0.97, c, c * 0.95);
        uv.push((p[0] + p[2]) * 2.2, p[1] * 2.2);
      }
    }
  };
  face([-0.5, 0, 0.5], [1, 0, 0], [0, 1, 0], nx, ny); // vorn
  face([0.5, 0, -0.5], [-1, 0, 0], [0, 1, 0], nx, ny); // hinten
  face([0.5, 0, 0.5], [0, 0, -1], [0, 1, 0], nz, ny); // rechts
  face([-0.5, 0, -0.5], [0, 0, 1], [0, 1, 0], nz, ny); // links
  face([-0.5, 1, 0.5], [1, 0, 0], [0, 0, -1], nx, nz); // oben
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new Float32BufferAttribute(col, 3)); g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  return g;
}
