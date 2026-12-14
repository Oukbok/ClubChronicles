// =============================================================================
// STADION IN 3D – BILDFLÄCHEN DER ANZEIGETAFELN (Wunsch Pascal 14.12.2026: ordentliche Assets).
// equipment.ts baut Gehäuse und meldet die Flächen (`acc.screens`), hier entsteht der Inhalt je Art:
//   hand    – grüne Holztafel mit Klapp-Zahlen und gemalter Uhr (bis in die 70er)
//   elektro – schwarze Glühbirnen-Matrix, gelb leuchtend (80er)
//   video   – Bild einer Fernsehübertragung mit Spielstand-Leiste (90er/2000er)
//   led     – dasselbe, heller und feiner gerastert (Videowürfel, LED-Tafeln)
// Nur Ziffern und Vereinsfarben, keine Schrift, keine Marken.
// =============================================================================
import { BufferGeometry, CanvasTexture, DoubleSide, Float32BufferAttribute, Group, Mesh, MeshStandardMaterial, SRGBColorSpace, type Texture } from 'three';
import type { Screen } from './acc';

/** Ziffern 0–9 als 5×7-Raster (Glühbirnen, LED-Punkte, Klapp-Zahlen). */
const DIGITS = [
  '01110100011001110101110011000101110', '00100011000010000100001000010001110', '01110100010000100010001000100011111',
  '11111000100010000010000011000101110', '00010001100101010010111110001000010', '11111100001111000001000011000101110',
  '00110010001000011110100011000101110', '11111000010001000100010000100001000', '01110100011000101110100011000101110',
  '01110100011000101111000010001001100',
];

function digit(c: CanvasRenderingContext2D, n: number, x: number, y: number, cell: number, on: string, off: string | null, round: boolean) {
  const bits = DIGITS[n % 10];
  for (let r = 0; r < 7; r++) for (let k = 0; k < 5; k++) {
    const lit = bits[r * 5 + k] === '1';
    if (!lit && !off) continue;
    c.fillStyle = lit ? on : off!;
    if (round) { c.beginPath(); c.arc(x + k * cell + cell / 2, y + r * cell + cell / 2, cell * 0.38, 0, Math.PI * 2); c.fill(); }
    else c.fillRect(x + k * cell + cell * 0.06, y + r * cell + cell * 0.06, cell * 0.88, cell * 0.88);
  }
}

function hand(c: CanvasRenderingContext2D, W: number, H: number, club: string, score: [number, number]) {
  c.fillStyle = '#1f3d2c'; c.fillRect(0, 0, W, H);
  c.fillStyle = club; c.fillRect(0, 0, W, H * 0.12);
  c.fillStyle = '#e9e5da'; c.fillRect(0, H * 0.12, W, H * 0.02);
  // Klapp-Tafeln: Heim, Gast
  const pw = W * 0.16, ph = H * 0.56, py = H * 0.28;
  for (const [i, x] of [[0, W * 0.12], [1, W * 0.40]] as const) {
    c.fillStyle = '#efece3'; c.fillRect(x, py, pw, ph);
    c.fillStyle = 'rgba(0,0,0,0.25)'; c.fillRect(x, py + ph / 2 - 1, pw, 2);
    // gemalte Ziffer (Spielschrift, sonst Systemschrift)
    c.fillStyle = '#14181d'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = `700 ${Math.round(ph * 0.86)}px "Sofia Sans Semi Condensed", "Archivo", sans-serif`;
    c.fillText(String(score[i]), x + pw / 2, py + ph * 0.54);
  }
  c.fillStyle = '#efece3'; c.fillRect(W * 0.33, py + ph * 0.3, W * 0.02, ph * 0.12); c.fillRect(W * 0.33, py + ph * 0.58, W * 0.02, ph * 0.12);
  // gemalte Spieluhr
  const cx = W * 0.79, cy = H * 0.56, r = Math.min(W * 0.13, H * 0.36);
  c.fillStyle = '#efece3'; c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.fill();
  c.strokeStyle = '#14181d'; c.lineWidth = r * 0.04;
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; c.beginPath(); c.moveTo(cx + Math.sin(a) * r * 0.78, cy - Math.cos(a) * r * 0.78); c.lineTo(cx + Math.sin(a) * r * 0.92, cy - Math.cos(a) * r * 0.92); c.stroke(); }
  c.fillStyle = club; c.beginPath(); c.moveTo(cx, cy); c.arc(cx, cy, r * 0.7, -Math.PI / 2, -Math.PI / 2 + Math.PI * 1.25); c.closePath(); c.globalAlpha = 0.35; c.fill(); c.globalAlpha = 1;
  c.lineWidth = r * 0.07; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.sin(Math.PI * 1.25) * r * 0.7, cy - Math.cos(Math.PI * 1.25) * r * 0.7); c.stroke();
}

function elektro(c: CanvasRenderingContext2D, W: number, H: number, club: string, score: [number, number]) {
  c.fillStyle = '#0b0c0e'; c.fillRect(0, 0, W, H);
  const cell = Math.min(W / 30, H / 9.5), on = '#ffc23d', off = '#2a2418';
  const y = (H - cell * 7) / 2 + cell * 0.6;
  // zwei Farbfelder (Heim Vereinsfarbe, Gast neutral) und dazwischen der Stand
  c.fillStyle = club; c.fillRect(cell * 1.2, y, cell * 4, cell * 7);
  c.fillStyle = '#d8dde3'; c.fillRect(W - cell * 5.2, y, cell * 4, cell * 7);
  const mid = W / 2;
  digit(c, score[0], mid - cell * 7.5, y, cell, on, off, true);
  digit(c, score[1], mid + cell * 2.5, y, cell, on, off, true);
  for (const dy of [2, 4]) { c.fillStyle = on; c.beginPath(); c.arc(mid, y + dy * cell + cell / 2, cell * 0.38, 0, Math.PI * 2); c.fill(); }
  // Minutenleiste oben
  for (let i = 0; i < 26; i++) { c.fillStyle = i < 17 ? on : off; c.beginPath(); c.arc(cell * 2 + i * ((W - cell * 4) / 25), cell * 0.9, cell * 0.3, 0, Math.PI * 2); c.fill(); }
}

function video(c: CanvasRenderingContext2D, W: number, H: number, club: string, score: [number, number], led: boolean) {
  // Übertragungsbild: Rasen in Bahnen, Strafraum, kleine Spieler
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#2c6b34'); g.addColorStop(1, '#3f8f44');
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  for (let i = 0; i < 9; i++) if (i % 2) { c.fillStyle = 'rgba(255,255,255,0.05)'; c.fillRect((i / 9) * W, 0, W / 9, H); }
  c.strokeStyle = 'rgba(255,255,255,0.8)'; c.lineWidth = Math.max(2, H * 0.012);
  c.beginPath(); c.moveTo(W * 0.62, H * 0.18); c.lineTo(W * 0.98, H * 0.3); c.lineTo(W * 0.92, H * 0.98); c.lineTo(W * 0.5, H * 0.75); c.closePath(); c.stroke();
  const pr = H * 0.035;
  const SPOTS = [[0.3, 0.42], [0.42, 0.7], [0.48, 0.38], [0.55, 0.55], [0.66, 0.45], [0.7, 0.8], [0.78, 0.6], [0.86, 0.48], [0.36, 0.86]];
  for (let i = 0; i < SPOTS.length; i++) {
    const x = W * SPOTS[i][0], y = H * SPOTS[i][1];
    c.fillStyle = 'rgba(0,0,0,0.25)'; c.beginPath(); c.ellipse(x + pr, y + pr * 2.4, pr * 1.3, pr * 0.5, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = i % 2 ? club : '#f2f2ee'; c.fillRect(x - pr * 0.8, y - pr, pr * 1.6, pr * 2.4);
    c.fillStyle = '#d9b08c'; c.beginPath(); c.arc(x, y - pr * 1.5, pr * 0.6, 0, Math.PI * 2); c.fill();
  }
  c.fillStyle = '#ffffff'; c.beginPath(); c.arc(W * 0.6, H * 0.6, pr * 0.6, 0, Math.PI * 2); c.fill();
  // Spielstand-Leiste oben links
  const bh = H * 0.16, cell = bh / 9, x0 = W * 0.04, y0 = H * 0.06;
  c.fillStyle = 'rgba(12,16,28,0.88)'; c.fillRect(x0, y0, cell * 34, bh);
  c.fillStyle = club; c.fillRect(x0, y0, cell * 3, bh);
  c.fillStyle = '#d8dde3'; c.fillRect(x0 + cell * 31, y0, cell * 3, bh);
  digit(c, score[0], x0 + cell * 8, y0 + cell, cell, '#ffffff', null, false);
  digit(c, score[1], x0 + cell * 21, y0 + cell, cell, '#ffffff', null, false);
  c.fillStyle = '#ffffff'; c.fillRect(x0 + cell * 16, y0 + cell * 4, cell * 2, cell * 1);
  // Bildpunkt-Raster
  const step = led ? 3 : 4;
  c.fillStyle = led ? 'rgba(0,0,0,0.18)' : 'rgba(0,0,0,0.28)';
  for (let x = 0; x < W; x += step) c.fillRect(x, 0, 1, H);
  for (let y = 0; y < H; y += step) c.fillRect(0, y, W, 1);
}

export function buildScreens(screens: Screen[], club: string, score: [number, number] = [1, 0]): Group {
  const g = new Group(); g.name = 'screens';
  if (!screens.length) return g;
  const web = typeof document !== 'undefined'; // Tests ohne Browser: nur die Flächen
  const cache = new Map<string, MeshStandardMaterial>();
  for (const s of screens) {
    const [a, b, , d] = s.pts;
    const w = Math.hypot(b[0] - a[0], b[1] - a[1]), h = d[2] - a[2];
    const W = 1024, H = Math.max(128, Math.min(1024, Math.round((W * h) / w / 8) * 8));
    const key = `${s.kind}:${W}x${H}`;
    let mat = cache.get(key);
    if (!mat && !web) { mat = new MeshStandardMaterial({ color: '#202020' }); cache.set(key, mat); }
    if (!mat) {
      const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
      const c = cv.getContext('2d')!;
      if (s.kind === 'hand') hand(c, W, H, club, score);
      else if (s.kind === 'elektro') elektro(c, W, H, club, score);
      else video(c, W, H, club, score, s.kind === 'led');
      const t: Texture = new CanvasTexture(cv); t.colorSpace = SRGBColorSpace; t.anisotropy = 8;
      mat = s.kind === 'hand'
        ? new MeshStandardMaterial({ map: t, roughness: 0.85, side: DoubleSide })
        : new MeshStandardMaterial({ map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: s.kind === 'elektro' ? 1 : 0.8, roughness: 0.4, color: '#202020', side: DoubleSide });
      cache.set(key, mat);
    }
    // Spiel (x, y, z) → three (x, z, y)
    const pos = s.pts.flatMap((p) => [p[0], p[2], p[1]]);
    const geo = new BufferGeometry();
    geo.setAttribute('position', new Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
    geo.setIndex([0, 1, 2, 0, 2, 3]);
    geo.computeVertexNormals();
    const m = new Mesh(geo, mat);
    m.raycast = () => {};
    g.add(m);
  }
  return g;
}
