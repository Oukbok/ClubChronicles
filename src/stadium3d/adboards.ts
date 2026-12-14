// =============================================================================
// STADION IN 3D – WERBEBANDEN (Wunsch Pascal 14.12.2026: ordentliche Assets).
// Vier Arten je Epoche (engine/stadiumExtras.ts): bemalte Holztafeln auf Pfosten,
// bedruckte Tafeln im Alurahmen, Prismenwender mit Lamellen, LED-Banden (dunkles
// Gehäuse, leicht nach hinten geneigt, leuchtende Bildfläche). Motive: erfundene
// Werbung aus Farbflächen, Zeichen und Balken – keine Schrift, keine echten Marken.
// Ein Bild mit allen Motiven (je Zeile eines) für alle Banden einer Art.
// three-Koordinaten: x entlang der Seitenlinie, y oben, z quer zum Feld.
// =============================================================================
import { BoxGeometry, CanvasTexture, Color, Group, Mesh, MeshStandardMaterial, SRGBColorSpace, type Material } from 'three';
import { PITCH_X, PITCH_Y } from './layout';

export type AdKind = 'holz' | 'druck' | 'prisma' | 'led';
const ROWS = 12;
const hash = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

/** Farben erfundener Werbepartner; die Vereinsfarbe kommt dazu. */
const PALETTE = ['#f4f2ec', '#1c2a4a', '#d8262e', '#f2c230', '#1f6fb8', '#2f8f4e', '#111316', '#e86a1c', '#6b2d8c', '#c9ced4'];

function contrast(bg: string): string {
  const c = new Color(bg); const l = c.r * 0.3 + c.g * 0.59 + c.b * 0.11;
  return l > 0.55 ? '#16202f' : '#f7f6f2';
}

/** Ein Motiv in das Feld (x, y, w, h): Grund, Zeichen links, „Wortmarke“ aus Balken, je nach Art Muster. */
function motif(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, seed: number, club: string, kind: AdKind) {
  const pick = (k: number) => (hash(seed * 7.3 + k) < 0.16 ? club : PALETTE[Math.floor(hash(seed * 3.1 + k) * PALETTE.length)]);
  let bg = pick(1); let fg = pick(2); if (fg === bg) fg = contrast(bg);
  const ink = contrast(bg);
  if (kind === 'led') { bg = ['#05070c', '#0b1430', '#1a0610', '#04140c'][seed % 4]; fg = ['#ffd23a', '#3ad0ff', '#ff3a5c', '#7dff6a', club][seed % 5]; }
  c.fillStyle = bg; c.fillRect(x, y, w, h);
  const style = Math.floor(hash(seed + 9) * 4);
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
  if (kind === 'led') {
    const g = c.createLinearGradient(x, y, x + w, y); g.addColorStop(0, bg); g.addColorStop(0.5, fg + '55'); g.addColorStop(1, bg);
    c.fillStyle = g; c.fillRect(x, y, w, h);
  } else if (style === 1) { c.fillStyle = fg; c.beginPath(); c.moveTo(x + w * 0.62, y); c.lineTo(x + w, y); c.lineTo(x + w, y + h); c.lineTo(x + w * 0.52, y + h); c.closePath(); c.fill(); }
  else if (style === 2) { c.fillStyle = fg; for (let i = -2; i < 14; i++) { const sx = x + w * 0.7 + i * h * 0.5; c.beginPath(); c.moveTo(sx, y + h); c.lineTo(sx + h * 0.25, y + h); c.lineTo(sx + h * 0.25 + h, y); c.lineTo(sx + h, y); c.closePath(); c.fill(); } }
  else if (style === 3) { c.fillStyle = fg; c.fillRect(x, y + h * 0.78, w, h * 0.22); }
  // Zeichen
  const cx = x + h * 0.75, cy = y + h * 0.5, r = h * 0.3, shape = Math.floor(hash(seed + 4) * 4);
  c.fillStyle = kind === 'led' ? fg : style === 0 ? fg : ink;
  c.beginPath();
  if (shape === 0) c.arc(cx, cy, r, 0, Math.PI * 2);
  else if (shape === 1) { c.moveTo(cx, cy - r); c.lineTo(cx + r, cy + r * 0.8); c.lineTo(cx - r, cy + r * 0.8); c.closePath(); }
  else if (shape === 2) { c.moveTo(cx, cy - r); c.lineTo(cx + r, cy); c.lineTo(cx, cy + r); c.lineTo(cx - r, cy); c.closePath(); }
  else { c.arc(cx, cy, r, 0.3, Math.PI * 1.7); c.lineTo(cx, cy); c.closePath(); }
  c.fill();
  // „Wortmarke“: zwei bis drei Balken mit runden Enden (wirkt wie ein Schriftzug, ist keiner)
  c.fillStyle = kind === 'led' ? '#ffffff' : ink;
  const bx = x + h * 1.35, n = 2 + Math.floor(hash(seed + 5) * 2);
  let px = bx;
  for (let i = 0; i < n; i++) {
    const bw = w * (0.12 + hash(seed + 10 + i) * 0.16), bh = h * (i === 0 ? 0.34 : 0.22);
    c.beginPath(); c.roundRect(px, cy - bh / 2, bw, bh, bh / 2); c.fill();
    px += bw + h * 0.18;
    if (px > x + w * 0.85) break;
  }
  c.restore();
  if (kind === 'holz') { // Pinselstriche und Holzmaserung durchscheinen lassen
    c.globalAlpha = 0.12; c.fillStyle = '#5a3d22';
    for (let i = 0; i < 6; i++) c.fillRect(x, y + (h / 6) * i + 2, w, 1.5);
    c.globalAlpha = 1;
  }
  if (kind === 'prisma') { // Lamellen: feine senkrechte Fugen
    c.fillStyle = 'rgba(0,0,0,0.35)';
    for (let i = 1; i < 48; i++) c.fillRect(x + (w / 48) * i, y, 2, h);
  }
  if (kind === 'led') { // Bildpunkte
    c.fillStyle = 'rgba(0,0,0,0.35)';
    for (let i = 0; i < w; i += 4) c.fillRect(x + i, y, 1, h);
    for (let j = 0; j < h; j += 4) c.fillRect(x, y + j, w, 1);
  }
}

function atlas(kind: AdKind, club: string): CanvasTexture | null {
  if (typeof document === 'undefined') return null; // Tests ohne Browser: nur die Form
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = ROWS * 128;
  const c = cv.getContext('2d')!;
  for (let r = 0; r < ROWS; r++) motif(c, 0, r * 128, 1024, 128, r + (kind === 'led' ? 50 : kind === 'prisma' ? 30 : kind === 'druck' ? 10 : 0), club, kind);
  const t = new CanvasTexture(cv); t.colorSpace = SRGBColorSpace; t.anisotropy = 8;
  return t;
}

/** Banden rund ums Feld (wie bisher: Gegengerade und Hintertor-Seiten ganz, an der Haupttribüne die Mitte frei). */
export function buildAdBoards(kind: AdKind, track: boolean, club: string): Group {
  const g = new Group(); g.name = 'adBoards';
  const h = kind === 'led' ? 0.9 : kind === 'prisma' ? 0.95 : 0.8, len = kind === 'holz' ? 4 : kind === 'led' ? 8 : 6;
  const off = track ? 2.5 : 4;
  const tex = atlas(kind, club);
  const face = new MeshStandardMaterial(kind === 'led'
    ? { map: tex, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 0.85, roughness: 0.35 }
    : { map: tex, roughness: kind === 'holz' ? 0.85 : 0.5, metalness: 0 });
  const back = new MeshStandardMaterial({ color: kind === 'holz' ? '#8a6a48' : kind === 'led' ? '#20242b' : '#b8bdc3', roughness: kind === 'holz' ? 0.9 : 0.5, metalness: kind === 'holz' ? 0 : 0.4 });
  const post = new MeshStandardMaterial({ color: kind === 'holz' ? '#6e5234' : '#9aa1a8', roughness: 0.6, metalness: kind === 'holz' ? 0 : 0.5 });
  const mats: Material[] = [back, back, back, back, face, back];
  let n = 0;
  // Bande: Mitte (x, z) in three, Blick zum Feld (dx, dz)
  const one = (x: number, z: number, dx: number, dz: number, w: number, row: number) => {
    const d = kind === 'led' ? 0.32 : kind === 'prisma' ? 0.18 : 0.06;
    const geo = new BoxGeometry(w, h, d);
    const uv = geo.getAttribute('uv');
    const v0 = 1 - (row + 1) / ROWS, v1 = 1 - row / ROWS;
    for (let i = 16; i < 20; i++) uv.setY(i, uv.getY(i) > 0.5 ? v1 - 0.002 : v0 + 0.002);
    const m = new Mesh(geo, mats); m.castShadow = true; m.receiveShadow = true;
    const holder = new Group(); holder.position.set(x, 0, z); holder.rotation.y = Math.atan2(dx, dz);
    m.position.set(0, (kind === 'led' ? 0.08 : 0.12) + h / 2, 0);
    if (kind === 'led') m.rotation.x = -0.2; // leicht nach hinten geneigt
    holder.add(m);
    if (kind !== 'led') for (const px of [-w / 2 + 0.05, w / 2 - 0.05]) { const p = new Mesh(new BoxGeometry(0.07, h + 0.16, 0.07), post); p.position.set(px, (h + 0.16) / 2, -d / 2 - 0.04); p.castShadow = true; holder.add(p); }
    else { const s = new Mesh(new BoxGeometry(w * 0.96, 0.08, 0.5), back); s.position.set(0, 0.04, -0.12); holder.add(s); }
    g.add(holder); n++;
  };
  // Lauf entlang einer Linie: Startpunkt, Richtung entlang, Blickrichtung
  const run = (cx: number, cz: number, ax: number, az: number, dx: number, dz: number, half: number, seed: number) => {
    const k = Math.floor((2 * half) / len), gap = kind === 'led' ? 0.02 : 0.12, start = -half + (2 * half - k * len) / 2;
    for (let i = 0; i < k; i++) {
      const u = start + i * len + len / 2;
      one(cx + ax * u, cz + az * u, dx, dz, len - gap, Math.floor(hash(seed * 13 + i * 3.7) * ROWS));
    }
  };
  // Spiel-y → three z
  const sy = PITCH_Y / 2 + off, sx = PITCH_X / 2 + off + 1;
  run(0, -sy, 1, 0, 0, 1, PITCH_X / 2 - 2, 1);
  run(-sx, 0, 0, 1, 1, 0, PITCH_Y / 2 - 1, 2);
  run(sx, 0, 0, 1, -1, 0, PITCH_Y / 2 - 1, 3);
  for (const s of [-1, 1]) run(s * (PITCH_X / 4 + 9), sy, 1, 0, 0, -1, PITCH_X / 4 - 11, 4 + s);
  g.userData.count = n;
  g.traverse((o) => { o.raycast = () => {}; });
  return g;
}
