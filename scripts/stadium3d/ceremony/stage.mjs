// node stage.mjs in.glb out.glb [tex=2048]
// Bühne normieren: Bühnenfläche (größte nach oben zeigende Fläche) = x,z in [-0.5,0.5], Oberkante y = 1, Boden y = 0.
// Vorderseite +z. Gibt die gemessenen Maße der übrigen Teile in Bühnen-Einheiten aus.
import { NodeIO, getBounds } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { flatten, transformMesh, textureCompress, prune, dedup } from '@gltf-transform/functions';
import sharp from 'sharp';
const [src, dst, tex = '2048'] = process.argv.slice(2);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read(src); const root = doc.getRoot();
for (const e of root.listExtensionsUsed()) if (e.extensionName === 'FB_ngon_encoding') e.dispose();
await doc.transform(flatten());
for (const n of root.listNodes()) { const m = n.getMesh(); if (m) { transformMesh(m, n.getWorldMatrix()); n.setMatrix([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]); } }
const scene = root.listScenes()[0];
const b = getBounds(scene); const H = b.max[1] - b.min[1];
// nach oben zeigende Dreiecke sammeln
const ups = [];
for (const m of root.listMeshes()) for (const p of m.listPrimitives()) {
  const P = p.getAttribute('POSITION'), I = p.getIndices(); const n = I ? I.getCount() : P.getCount();
  const a = [0,0,0], bb = [0,0,0], c = [0,0,0];
  for (let i = 0; i < n; i += 3) {
    P.getElement(I ? I.getScalar(i) : i, a); P.getElement(I ? I.getScalar(i+1) : i+1, bb); P.getElement(I ? I.getScalar(i+2) : i+2, c);
    const u = [bb[0]-a[0], bb[1]-a[1], bb[2]-a[2]], v = [c[0]-a[0], c[1]-a[1], c[2]-a[2]];
    const nx = u[1]*v[2]-u[2]*v[1], ny = u[2]*v[0]-u[0]*v[2], nz = u[0]*v[1]-u[1]*v[0];
    const len = Math.hypot(nx, ny, nz); if (!len || ny / len < 0.95) continue;
    ups.push({ y: (a[1]+bb[1]+c[1])/3 - b.min[1], area: len/2, x0: Math.min(a[0],bb[0],c[0]), x1: Math.max(a[0],bb[0],c[0]), z0: Math.min(a[2],bb[2],c[2]), z1: Math.max(a[2],bb[2],c[2]) });
  }
}
const bins = new Map(); const bw = H / 200;
for (const u of ups) { if (u.y < H * 0.02) continue; const k = Math.round(u.y / bw); bins.set(k, (bins.get(k) ?? 0) + u.area); }
const levels = [...bins.entries()].sort((p, q) => q[1] - p[1]).slice(0, 6).map(([k, a]) => [+(k * bw / H).toFixed(3), +a.toFixed(4)]);
const deckK = [...bins.entries()].sort((p, q) => q[1] - p[1])[0][0]; const hD = deckK * bw;
const deck = ups.filter((u) => Math.abs(u.y - hD) < bw * 1.5);
const ext = (f) => [Math.min(...deck.map((u) => u[f + '0'])), Math.max(...deck.map((u) => u[f + '1']))];
const [dx0, dx1] = ext('x'), [dz0, dz1] = ext('z');
const W = dx1 - dx0, D = dz1 - dz0, cx = (dx0 + dx1) / 2, cz = (dz0 + dz1) / 2;
const M = [1/W,0,0,0, 0,1/hD,0,0, 0,0,1/D,0, -cx/W, -b.min[1]/hD, -cz/D, 1];
for (const n of root.listNodes()) { const m = n.getMesh(); if (m) transformMesh(m, M); }
await doc.transform(dedup(), prune(), textureCompress({ encoder: sharp, targetFormat: 'jpeg', resize: [+tex, +tex], quality: 90 }));
await io.write(dst, doc);
const nb = getBounds(scene);
console.log(JSON.stringify({ ratio: { d_per_w: +(D/W).toFixed(3), h_per_w: +(hD/W).toFixed(3) }, out: dst.split('/').pop(), levels, deckH: +(hD/H).toFixed(3), min: nb.min.map((v) => +v.toFixed(3)), max: nb.max.map((v) => +v.toFixed(3)) }));
