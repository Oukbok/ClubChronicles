// =============================================================================
// STADION IN FOTOQUALITÄT – SITZSCHALE (Probe 12/2026). Eine geformte Schale aus
// Kunststoff: Sitzfläche mit Mulde, gewölbte Lehne, Wandstärke 2 cm mit Rand,
// darunter ein Stahlfuß. Drei Entfernungsstufen:
//   0 = nah (rund 600 Dreiecke), 1 = mittel (rund 40), 2 = fern (gar keine Sitze,
//   nur das Farbband auf der Stufe – das zeichnet standProbe.ts).
// Ursprung auf der Stufe, Blick nach +z (zum Spielfeld).
// =============================================================================
import { BoxGeometry, BufferGeometry, Float32BufferAttribute } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const W = 0.45;

/** Punkt der Schalen-Mittelfläche: s = −1…1 quer, t = 0 (Vorderkante) … 1 (Oberkante Lehne). */
function surf(s: number, t: number): [number, number, number] {
  const x = s * (W / 2) * (t < 0.45 ? 1 : 1 - (t - 0.45) * 0.12);
  const dish = s * s; // Mulde: Ränder höher
  let y: number, z: number;
  if (t < 0.45) {
    // Sitzfläche: von der Vorderkante (z = +0.2) nach hinten (z = −0.13), vorn leicht abgerundet
    const k = t / 0.45;
    z = 0.2 - k * 0.33;
    y = 0.43 - Math.sin(k * Math.PI) * 0.025 + (k < 0.12 ? -(0.12 - k) * 0.35 : 0) + dish * 0.035;
  } else if (t < 0.6) {
    // Übergang: Viertelkreis nach oben
    const a = ((t - 0.45) / 0.15) * (Math.PI / 2), r = 0.08;
    z = -0.13 - Math.sin(a) * r;
    y = 0.43 + r - Math.cos(a) * r + dish * 0.035;
  } else {
    // Lehne: leicht nach hinten geneigt und quer gewölbt
    const k = (t - 0.6) / 0.4;
    y = 0.51 + k * 0.36;
    z = -0.21 - k * 0.08 + dish * 0.04;
  }
  return [x, y, z];
}

function shell(nu: number, nv: number, thick: number): BufferGeometry {
  const P = (i: number, j: number, off: number): [number, number, number] => {
    const s = -1 + (2 * i) / nu, t = j / nv;
    const p = surf(s, t);
    if (!off) return p;
    // Normale der Fläche aus Nachbarpunkten
    const a = surf(Math.min(1, s + 0.01), t), b = surf(Math.max(-1, s - 0.01), t), c = surf(s, Math.min(1, t + 0.01)), d = surf(s, Math.max(0, t - 0.01));
    const ux = a[0] - b[0], uy = a[1] - b[1], uz = a[2] - b[2], vx = c[0] - d[0], vy = c[1] - d[1], vz = c[2] - d[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    return [p[0] - nx * off, p[1] - ny * off, p[2] - nz * off];
  };
  // Ober- und Unterseite als gemeinsame Punkte mit Index: glatte Normalen (keine Facetten)
  const grid = (off: number, flip: boolean) => {
    const pos: number[] = [], idx: number[] = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) pos.push(...P(i, j, off));
    const at = (i: number, j: number) => j * (nu + 1) + i;
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      const a = at(i, j), b = at(i + 1, j), c = at(i + 1, j + 1), d = at(i, j + 1);
      if (flip) idx.push(a, c, b, a, d, c); else idx.push(a, b, c, a, c, d);
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(pos, 3));
    g.setIndex(idx); g.computeVertexNormals();
    return g.toNonIndexed();
  };
  const parts = [grid(0, false)];
  if (thick) {
    parts.push(grid(thick, true));
    const pos: number[] = [];
    const quad = (a: number[], b: number[], c: number[], d: number[]) => pos.push(...a, ...b, ...c, ...a, ...c, ...d);
    for (let i = 0; i < nu; i++) {
      quad(P(i, 0, 0), P(i, 0, thick), P(i + 1, 0, thick), P(i + 1, 0, 0));
      quad(P(i, nv, 0), P(i + 1, nv, 0), P(i + 1, nv, thick), P(i, nv, thick));
    }
    for (let j = 0; j < nv; j++) {
      quad(P(0, j, 0), P(0, j + 1, 0), P(0, j + 1, thick), P(0, j, thick));
      quad(P(nu, j, 0), P(nu, j, thick), P(nu, j + 1, thick), P(nu, j + 1, 0));
    }
    const rim = new BufferGeometry();
    rim.setAttribute('position', new Float32BufferAttribute(pos, 3));
    rim.computeVertexNormals();
    parts.push(rim);
  }
  return mergeGeometries(parts)!;
}

/** Schale der Stufe 0 (nah) oder 1 (mittel). */
export function seatShell(level: 0 | 1): BufferGeometry {
  const g = level === 0 ? shell(10, 18, 0.02) : shell(2, 5, 0);
  g.setAttribute('uv', new Float32BufferAttribute(new Float32Array(g.getAttribute('position').count * 2), 2));
  return g;
}

/** Stahlfuß unter der Schale (nur Stufe 0): Säule mit Fußplatte und Träger unter der Sitzfläche. */
export function seatLeg(): BufferGeometry {
  const parts = [
    new BoxGeometry(0.05, 0.36, 0.05).translate(0, 0.19, -0.06),
    new BoxGeometry(0.14, 0.012, 0.14).translate(0, 0.006, -0.06),
    new BoxGeometry(0.3, 0.03, 0.04).translate(0, 0.385, -0.03),
  ].map((p) => p.toNonIndexed());
  for (const p of parts) p.deleteAttribute('uv');
  const g = mergeGeometries(parts)!;
  g.setAttribute('uv', new Float32BufferAttribute(new Float32Array(g.getAttribute('position').count * 2), 2));
  return g;
}

export const SEAT_TRIS = { near: shell(10, 18, 0.02).getAttribute('position').count / 3 + 36, mid: shell(2, 5, 0).getAttribute('position').count / 3 };
