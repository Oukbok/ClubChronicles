// Laub- und Rindenbild der Pflanzen (Canvas, keine Bilddateien): viele kleine Blätter in Grautönen, die mit der
// Laubfarbe je Pflanze multipliziert werden, dazu als Relief – die Kronen wirken belaubt statt glatt.
import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from 'three';
import { FLORA_MATS } from './instances';

function rng(seed: number) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
function tex(w: number, h: number, draw: (g: CanvasRenderingContext2D, r: () => number) => void, aniso: number) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  draw(cv.getContext('2d')!, rng(w * 31 + h));
  const t = new CanvasTexture(cv); t.wrapS = t.wrapT = RepeatWrapping; t.colorSpace = SRGBColorSpace; t.anisotropy = aniso;
  return t;
}
/** Blätter: Ellipsen mit Mittelrippe, über die Kanten hinaus wiederholt (nahtlos). */
function leaves(g: CanvasRenderingContext2D, r: () => number, w: number, h: number, n: number, size: number, lo: number, hi: number) {
  for (let i = 0; i < n; i++) {
    const x = r() * w, y = r() * h, a = r() * Math.PI * 2, s = size * (0.6 + r() * 0.8), v = Math.round(lo + r() * (hi - lo));
    for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) {
      g.save(); g.translate(x + dx, y + dy); g.rotate(a);
      g.fillStyle = `rgb(${v},${v},${v})`; g.beginPath(); g.ellipse(0, 0, s, s * 0.45, 0, 0, Math.PI * 2); g.fill();
      g.strokeStyle = `rgba(${v - 40},${v - 40},${v - 40},0.5)`; g.lineWidth = 0.6; g.beginPath(); g.moveTo(-s, 0); g.lineTo(s, 0); g.stroke();
      g.restore();
    }
  }
}
let done = false;
/** Hängt die Bilder einmal an die gemeinsamen Pflanzen-Materialien. */
export function applyFloraTextures(aniso: number) {
  if (done) return;
  done = true;
  const leaf = tex(256, 256, (g, r) => { g.fillStyle = 'rgb(120,120,120)'; g.fillRect(0, 0, 256, 256); leaves(g, r, 256, 256, 520, 13, 175, 255); leaves(g, r, 256, 256, 300, 9, 205, 255); }, aniso);
  const hedge = tex(256, 256, (g, r) => { g.fillStyle = 'rgb(140,140,140)'; g.fillRect(0, 0, 256, 256); leaves(g, r, 256, 256, 1600, 5, 165, 255); }, aniso);
  const bark = tex(128, 256, (g, r) => {
    g.fillStyle = 'rgb(215,215,215)'; g.fillRect(0, 0, 128, 256);
    // senkrechte Furchen und Querrisse
    for (let i = 0; i < 70; i++) { const x = r() * 128, v = Math.round(120 + r() * 70); g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x, r() * 256, 1 + r() * 2.5, 20 + r() * 90); }
    for (let i = 0; i < 120; i++) { const v = Math.round(150 + r() * 90); g.fillStyle = `rgba(${v},${v},${v},0.6)`; g.fillRect(r() * 128, r() * 256, 4 + r() * 10, 1); }
  }, aniso);
  const bloom = tex(128, 128, (g, r) => { g.fillStyle = 'rgb(200,200,200)'; g.fillRect(0, 0, 128, 128); leaves(g, r, 128, 128, 500, 3.5, 210, 255); }, aniso);
  // Blattbüschel mit durchsichtigem Grund (Karten am Kronenrand)
  const cards = tex(256, 256, (g, r) => {
    g.clearRect(0, 0, 256, 256);
    for (let i = 0; i < 170; i++) {
      // Blätter in einer ausgefransten Rundung, innen dichter
      const a = r() * Math.PI * 2, d = Math.pow(r(), 0.7) * 108, x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d, s = 9 + r() * 9, v = Math.round(165 + r() * 90 - d * 0.25);
      g.save(); g.translate(x, y); g.rotate(a + (r() - 0.5) * 1.2);
      g.fillStyle = `rgb(${v},${v},${v})`; g.beginPath(); g.ellipse(0, 0, s, s * 0.48, 0, 0, Math.PI * 2); g.fill();
      g.strokeStyle = `rgba(${v - 50},${v - 50},${v - 50},0.6)`; g.lineWidth = 1; g.beginPath(); g.moveTo(-s, 0); g.lineTo(s, 0); g.stroke();
      g.restore();
    }
  }, aniso);
  cards.wrapS = cards.wrapT = 1001; // ClampToEdge
  FLORA_MATS.cards.map = cards;
  FLORA_MATS.leaves.map = leaf; FLORA_MATS.leaves.bumpMap = leaf; FLORA_MATS.leaves.bumpScale = 0.6;
  FLORA_MATS.hedge.map = hedge; FLORA_MATS.hedge.bumpMap = hedge; FLORA_MATS.hedge.bumpScale = 1;
  FLORA_MATS.wood.map = bark; FLORA_MATS.wood.bumpMap = bark; FLORA_MATS.wood.bumpScale = 1.4;
  FLORA_MATS.bloom.map = bloom;
  for (const m of Object.values(FLORA_MATS)) m.needsUpdate = true;
}
