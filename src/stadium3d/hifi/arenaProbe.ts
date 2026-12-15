// =============================================================================
// STADION IN FOTOQUALITÄT – PROBE „MODERNE ARENA AM ABEND“ (Wunsch Pascal
// 15.12.2026, Vorlage: Luftbild eines Stadions mit Rautengitter aus Stahl,
// Membrandach in Kissenform und Lichtband hinter dem Gitter).
// Grundriss = Superellipse (abgerundetes Rechteck). Teile:
//   Schüssel mit zwei Rängen und Logenband (Ränge als Reihen-Textur mit Publikum),
//   Glasfassade mit Lichtband (leuchtend, Farbverlauf rundum), Rautengitter aus
//   Rohren davor (nach oben ausgestellt), Druckring als Dreiecks-Fachwerk oben,
//   Kissendach zwischen Rippen mit offener Mitte, Promenade auf Stelzen mit
//   Geländer und Treppen, Platz und Straßen.
// Achsen: x Längsachse des Spielfelds, y oben, z quer.
// =============================================================================
import {
  BufferGeometry, CanvasTexture, Color, DoubleSide, Float32BufferAttribute, Group, Mesh, MeshStandardMaterial,
  MeshPhysicalMaterial, RepeatWrapping, SRGBColorSpace, type Material,
} from 'three';
import { Parts, type V3 } from './geo';

const N_EXP = 4.2; // Rundung der Superellipse
/** Punkt auf der Superellipse mit Halbachsen a/b beim Winkel t. */
export function sup(a: number, b: number, t: number): [number, number] {
  const c = Math.cos(t), s = Math.sin(t);
  return [a * Math.sign(c) * Math.abs(c) ** (2 / N_EXP), b * Math.sign(s) * Math.abs(s) ** (2 / N_EXP)];
}

/** Ringfläche: Querschnitt aus Punkten (a, b, h); jeder Punkt läuft einmal rundum. `vScale` = Textur je Meter quer. */
function ring(prof: [number, number, number][], seg: number, uMetres = true): BufferGeometry {
  const pos: number[] = [], uv: number[] = [];
  // Abstand entlang des Querschnitts für v
  const vAt: number[] = [0];
  for (let i = 1; i < prof.length; i++) {
    const [a0, , h0] = prof[i - 1], [a1, , h1] = prof[i];
    vAt.push(vAt[i - 1] + Math.hypot(a1 - a0, h1 - h0));
  }
  let len = 0;
  const uAt: number[] = [0];
  for (let k = 1; k <= seg; k++) {
    const [x0, z0] = sup(prof[0][0], prof[0][1], ((k - 1) / seg) * Math.PI * 2), [x1, z1] = sup(prof[0][0], prof[0][1], (k / seg) * Math.PI * 2);
    len += Math.hypot(x1 - x0, z1 - z0); uAt.push(len);
  }
  const P = (i: number, k: number): V3 => { const [a, b, h] = prof[i]; const [x, z] = sup(a, b, (k / seg) * Math.PI * 2); return [x, h, z]; };
  for (let i = 0; i < prof.length - 1; i++) for (let k = 0; k < seg; k++) {
    const A = P(i, k), B = P(i, k + 1), C = P(i + 1, k + 1), D = P(i + 1, k);
    pos.push(...A, ...C, ...B, ...A, ...D, ...C);
    const u0 = uMetres ? uAt[k] : k / seg, u1 = uMetres ? uAt[k + 1] : (k + 1) / seg;
    uv.push(u0, vAt[i], u1, vAt[i + 1], u1, vAt[i], u0, vAt[i], u0, vAt[i + 1], u1, vAt[i + 1]);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}

function canvas(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, repeat: [number, number]): CanvasTexture {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d')!);
  const t = new CanvasTexture(c);
  t.wrapS = t.wrapT = RepeatWrapping; t.colorSpace = SRGBColorSpace; t.anisotropy = 8;
  t.repeat.set(...repeat);
  return t;
}
function rng(seed: number) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

/** Ränge mit Publikum: Reihen 0,8 m, Zuschauer als kleine farbige Flecken (Kachel 16 m × 8 m). */
function crowdTexture(fill: number): CanvasTexture {
  const r = rng(7);
  return canvas(1024, 512, (g) => {
    g.fillStyle = '#23272d'; g.fillRect(0, 0, 1024, 512);
    const rows = 10, rh = 512 / rows;
    for (let j = 0; j < rows; j++) {
      g.fillStyle = '#3a3f47'; g.fillRect(0, j * rh + rh * 0.78, 1024, rh * 0.22);
      for (let x = 0; x < 1024; x += 32) {
        if (r() > fill) { g.fillStyle = '#2d4a86'; g.fillRect(x + 6, j * rh + rh * 0.35, 20, rh * 0.4); continue; }
        const shirt = r() < 0.55 ? `hsl(${355 + r() * 10},${55 + r() * 25}%,${32 + r() * 20}%)` : `hsl(${r() * 360},${10 + r() * 30}%,${18 + r() * 55}%)`;
        g.fillStyle = shirt; g.fillRect(x + 7 + r() * 4, j * rh + rh * 0.28, 18, rh * 0.5);
        g.fillStyle = `hsl(25,${30 + r() * 30}%,${35 + r() * 35}%)`; g.beginPath(); g.arc(x + 16 + r() * 4, j * rh + rh * 0.2, 6, 0, 7); g.fill();
      }
    }
  }, [1 / 16, 1 / 8]);
}
/** Lichtband: schräge LED-Leisten, Farbe läuft rundum durch alle Töne (u = 0…1 rundum). */
function ledTexture(): CanvasTexture {
  return canvas(2048, 256, (g) => {
    g.fillStyle = '#05060a'; g.fillRect(0, 0, 2048, 256);
    for (let x = -256; x < 2048 + 256; x += 9) {
      const hue = (((x / 2048) * 360 * 2) + 200) % 360;
      const grd = g.createLinearGradient(0, 0, 0, 256);
      grd.addColorStop(0, `hsla(${hue},90%,62%,0)`); grd.addColorStop(0.25, `hsla(${hue},95%,66%,0.95)`);
      grd.addColorStop(0.75, `hsla(${(hue + 40) % 360},95%,64%,0.95)`); grd.addColorStop(1, `hsla(${hue},90%,60%,0)`);
      g.strokeStyle = grd; g.lineWidth = 4;
      g.beginPath(); g.moveTo(x, 256); g.lineTo(x + 170, 0); g.stroke();
    }
  }, [1, 1]);
}
/** Spielfeld: Mähstreifen und Linien (105 × 68 m auf 1024 × 664). */
function pitchTexture(): CanvasTexture {
  return canvas(1050, 680, (g) => {
    for (let i = 0; i < 18; i++) { g.fillStyle = i % 2 ? '#3f8f34' : '#4aa13c'; g.fillRect((i * 1050) / 18, 0, 1050 / 18 + 1, 680); }
    g.strokeStyle = '#f2f5ee'; g.lineWidth = 2.4;
    g.strokeRect(10, 10, 1030, 660); g.beginPath(); g.moveTo(525, 10); g.lineTo(525, 670); g.stroke();
    g.beginPath(); g.arc(525, 340, 91.5, 0, 7); g.stroke();
    for (const s of [0, 1]) {
      const x = s ? 1040 : 10, d = s ? -1 : 1;
      g.strokeRect(Math.min(x, x + d * 165), 340 - 201.5, 165, 403); g.strokeRect(Math.min(x, x + d * 55), 340 - 91.5, 55, 183);
    }
  }, [1, 1]);
}

export interface ArenaProbe { group: Group; triangles: number; drawCalls: number; floodPoints: V3[] }

export function buildArenaProbe(): ArenaProbe {
  const group = new Group();
  // Ringflächen haben je nach Querschnitt verschiedene Umlaufrichtung: beidseitig zeichnen (three dreht die Normale der Rückseite)
  const add = (g: BufferGeometry, m: Material, shadow = true) => { m.side = DoubleSide; const mesh = new Mesh(g, m); mesh.castShadow = shadow; mesh.receiveShadow = true; group.add(mesh); return mesh; };
  const concrete = new MeshStandardMaterial({ color: '#b9b8b4', roughness: 0.9 });
  const steel = new MeshStandardMaterial({ color: '#d9dde2', roughness: 0.35, metalness: 0.6 });
  // --- Spielfeld und Umlauf innen
  const pitchMat = new MeshStandardMaterial({ map: pitchTexture(), roughness: 0.9 });
  const pitch = new BufferGeometry();
  const pw = 52.5, ph = 34;
  pitch.setAttribute('position', new Float32BufferAttribute([-pw, 0.06, -ph, pw, 0.06, ph, pw, 0.06, -ph, -pw, 0.06, -ph, -pw, 0.06, ph, pw, 0.06, ph], 3));
  pitch.setAttribute('uv', new Float32BufferAttribute([0, 1, 1, 0, 1, 1, 0, 1, 0, 0, 1, 0], 2));
  pitch.computeVertexNormals();
  add(pitch, pitchMat, false);
  add(ring([[0.1, 0.1, 0.04], [64, 46, 0.04]], 192), new MeshStandardMaterial({ color: '#3f8a35', roughness: 0.95 }), false);
  // --- Schüssel: unterer Rang, Logenband, oberer Rang (a, b, Höhe)
  const crowdMap = crowdTexture(0.93);
  const crowd = new MeshStandardMaterial({ map: crowdMap, emissiveMap: crowdMap, emissive: new Color('#ffffff'), emissiveIntensity: 0.35, roughness: 0.85 });
  const lower: [number, number, number][] = [[63, 45, 1.2], [80, 62, 11.5]];
  const upper: [number, number, number][] = [[81.5, 63.5, 16], [99, 81, 30]];
  add(ring(lower, 256), crowd);
  add(ring(upper, 256), crowd);
  const glassDark = new MeshPhysicalMaterial({ color: '#1b2430', roughness: 0.08, metalness: 0.2, emissive: new Color('#ffd9a0'), emissiveIntensity: 0.08 });
  add(ring([[80, 62, 11.5], [80, 62, 13], [81, 63, 13], [81, 63, 15.2], [81.5, 63.5, 16]], 256), glassDark);
  add(ring([[62.8, 44.8, 0], [62.8, 44.8, 1.2], [63, 45, 1.2]], 256), concrete);
  // Rückwand oben
  add(ring([[99, 81, 30], [100, 82, 31.5], [101, 83, 31.5]], 256), concrete);
  // --- Fassade: dunkle Glaswand mit hellen Geschossbändern, Lichtband davor
  const facadeGlass = new MeshPhysicalMaterial({ color: '#2a3340', roughness: 0.12, metalness: 0.3, emissive: new Color('#ffe2b0'), emissiveIntensity: 0.0 });
  add(ring([[100, 82, 0], [100, 82, 31.5]], 256), facadeGlass);
  const floorLit = new MeshStandardMaterial({ color: '#fff1d6', emissive: new Color('#ffdca6'), emissiveIntensity: 0.7, roughness: 0.5 });
  for (const h of [2.2, 4.6]) add(ring([[100.3, 82.3, h], [100.3, 82.3, h + 1.6]], 256), floorLit, false);
  const led = new MeshStandardMaterial({ map: ledTexture(), emissiveMap: null, emissive: new Color('#ffffff'), emissiveIntensity: 3.2, color: '#000000', roughness: 0.6 });
  led.emissiveMap = led.map;
  add(ring([[101.2, 83.2, 8], [102.4, 84.4, 25]], 384, false), led, false);
  // --- Rautengitter: zwei Scharen Rohre auf einer nach oben ausgestellten Hülle
  const p = new Parts();
  const H = 38, base = (h: number): [number, number] => [104 + h * 0.22, 86 + h * 0.22];
  const hullPt = (t: number, h: number): V3 => { const [a, b] = base(h); const [x, z] = sup(a, b, t); return [x, h, z]; };
  const M = 48, segs = 12, SPAN = 3;
  for (let k = 0; k < M; k++) for (const dir of [1, -1]) for (let s = 0; s < segs; s++) {
    const t0 = ((k + (dir * SPAN * s) / segs) / M) * Math.PI * 2, t1 = ((k + (dir * SPAN * (s + 1)) / segs) / M) * Math.PI * 2;
    const h0 = 7 + ((H - 7) * s) / segs, h1 = 7 + ((H - 7) * (s + 1)) / segs;
    p.tube('lattice', hullPt(t0, h0), hullPt(t1, h1), 0.6, 8);
  }
  // Fußpunkte auf der Promenade: Stützen in V-Form
  for (let k = 0; k < M; k++) {
    const t = (k / M) * Math.PI * 2;
    p.tube('lattice', hullPt(t, 7), [...(() => { const [x, z] = sup(103, 85, t); return [x, 0, z] as V3; })()], 0.55, 8);
  }
  // Druckring oben: Dreiecks-Fachwerk aus drei Gurten
  const rings: [number, number, number][] = [[base(H)[0], base(H)[1], H], [base(H)[0] - 3, base(H)[1] - 3, H + 3.5], [base(H)[0] - 5, base(H)[1] - 5, H - 0.5]];
  const RM = 128;
  for (let k = 0; k < RM; k++) {
    const t0 = (k / RM) * Math.PI * 2, t1 = ((k + 1) / RM) * Math.PI * 2;
    const at = (r: [number, number, number], t: number): V3 => { const [x, z] = sup(r[0], r[1], t); return [x, r[2], z]; };
    for (const r of rings) p.tube('lattice', at(r, t0), at(r, t1), 0.5, 8);
    p.tube('lattice', at(rings[0], t0), at(rings[1], t1), 0.22, 6); p.tube('lattice', at(rings[1], t0), at(rings[2], t1), 0.22, 6);
    p.tube('lattice', at(rings[0], t0), at(rings[2], t0), 0.22, 6);
  }
  // --- Dach: Rippen von der Hülle zum Innenrand, Kissen dazwischen
  const inner = [74, 56, 33.5] as const, outer = [base(H)[0] - 4, base(H)[1] - 4, H - 0.3] as const;
  const RIBS = 96, CELLS = 6;
  const rp = (t: number, u: number, lift = 0): V3 => {
    const a = outer[0] + (inner[0] - outer[0]) * u, b = outer[1] + (inner[1] - outer[1]) * u, h = outer[2] + (inner[2] - outer[2]) * u + lift;
    const [x, z] = sup(a, b, t); return [x, h, z];
  };
  for (let k = 0; k < RIBS; k++) {
    const t = (k / RIBS) * Math.PI * 2;
    p.beam('lattice', rp(t, 0, -0.4), rp(t, 1, -0.4), 0.35, 0.8, [0, 1, 0]);
  }
  for (let c = 0; c <= CELLS; c++) {
    for (let k = 0; k < RIBS; k++) {
      const t0 = (k / RIBS) * Math.PI * 2, t1 = ((k + 1) / RIBS) * Math.PI * 2;
      p.tube('lattice', rp(t0, c / CELLS, -0.1), rp(t1, c / CELLS, -0.1), 0.14, 6);
    }
  }
  const latticeGeo = p.merged().get('lattice')!;
  add(latticeGeo, steel);
  // Kissen: je Feld eine gewölbte Fläche (4 × 4 Punkte, Mitte angehoben)
  const pos: number[] = [];
  const Q = 4;
  for (let k = 0; k < RIBS; k++) for (let c = 0; c < CELLS; c++) {
    const P = (i: number, j: number): V3 => {
      const t = ((k + i / Q) / RIBS) * Math.PI * 2, u = (c + j / Q) / CELLS;
      const bulge = Math.sin((i / Q) * Math.PI) * Math.sin((j / Q) * Math.PI) * 0.9;
      return rp(t, u, bulge);
    };
    for (let i = 0; i < Q; i++) for (let j = 0; j < Q; j++) {
      const A = P(i, j), B = P(i + 1, j), C = P(i + 1, j + 1), D = P(i, j + 1);
      pos.push(...A, ...B, ...C, ...A, ...C, ...D);
    }
  }
  const cushion = new BufferGeometry();
  cushion.setAttribute('position', new Float32BufferAttribute(pos, 3));
  cushion.computeVertexNormals();
  const membrane = new MeshPhysicalMaterial({ color: '#eef1f4', roughness: 0.45, metalness: 0, sheen: 0.4, sheenColor: new Color('#ffffff'), emissive: new Color('#fff3df'), emissiveIntensity: 0.22, side: DoubleSide, clearcoat: 0.6, clearcoatRoughness: 0.25 });
  add(cushion, membrane);
  // Strahlerband am Innenrand
  const floodPoints: V3[] = [];
  const lamp = new MeshStandardMaterial({ color: '#ffffff', emissive: new Color('#fff8ea'), emissiveIntensity: 9 });
  const lp = new Parts();
  for (let k = 0; k < 160; k++) {
    const t = (k / 160) * Math.PI * 2, [x, z] = sup(inner[0] + 0.6, inner[1] + 0.6, t);
    lp.box('lamp', [x, inner[2] - 0.9, z], [0.9, 0.5, 0.9]);
    if (k % 20 === 0) floodPoints.push([x, inner[2] - 1, z]);
  }
  add(lp.merged().get('lamp')!, lamp, false);
  // --- Promenade auf 6 m mit Geländer, Treppen, Platz
  add(ring([[103, 85, 6], [124, 106, 6], [124, 106, 5.2], [103, 85, 5.2]], 256), new MeshStandardMaterial({ color: '#c9c6bf', roughness: 0.8 }));
  const rail = new Parts();
  for (let k = 0; k < 360; k++) {
    const t0 = (k / 360) * Math.PI * 2, t1 = ((k + 1) / 360) * Math.PI * 2;
    const [x0, z0] = sup(124, 106, t0), [x1, z1] = sup(124, 106, t1);
    rail.tube('rail', [x0, 7.1, z0], [x1, 7.1, z1], 0.06, 5);
    rail.box('rail', [x0, 6.55, z0], [0.08, 1.1, 0.08]);
  }
  // Promenadenstützen
  for (let k = 0; k < 96; k++) { const [x, z] = sup(118, 100, (k / 96) * Math.PI * 2); rail.box('pier', [x, 2.6, z], [0.9, 5.2, 0.9]); }
  const rm = rail.merged();
  add(rm.get('rail')!, steel, false); add(rm.get('pier')!, concrete);
  // Treppen (vier breite Läufe zum Platz)
  const stairs = new Parts();
  for (const [t, w] of [[0.35, 14], [Math.PI - 0.35, 14], [Math.PI + 0.9, 10], [-0.9, 10]] as const) {
    const [x, z] = sup(124, 106, t), nx = Math.cos(t), nz = Math.sin(t), len = Math.hypot(nx, nz);
    const ox = nx / len, oz = nz / len, steps = 30;
    for (let s = 0; s < steps; s++) {
      const d = s * 0.6;
      stairs.box('stairs', [x + ox * (d + 0.3), 6 - (s + 0.5) * 0.2, z + oz * (d + 0.3)], [w, 0.2, 0.6], -Math.atan2(oz, ox) + Math.PI / 2);
    }
  }
  add(stairs.merged().get('stairs')!, concrete);
  // Platz rundum
  const plaza = new MeshStandardMaterial({ color: '#8d8a84', roughness: 0.85 });
  add(ring([[60, 42, 0.02], [190, 170, 0.02]], 128), plaza, false);
  const tris = group.children.reduce((s, m) => s + ((m as Mesh).geometry.getAttribute('position').count / 3), 0);
  return { group, triangles: Math.round(tris), drawCalls: group.children.length, floodPoints };
}
