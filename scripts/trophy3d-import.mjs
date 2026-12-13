// Pokal-Modell aus Tripo3D (GLB) fürs Spiel aufbereiten: Netz vereinfachen, Texturen auf WebP
// verkleinern, Ergebnis nach images/trophies3d/<form>.glb.
// Nutzung: node scripts/trophy3d-import.mjs <eingang.glb> <ausgabename> [dreiecke=60000] [textur=1024]
// Braucht @gltf-transform/core, /functions, /extensions, meshoptimizer und sharp (nicht im Spiel,
// nur Werkzeug: npm i --no-save … oder global).
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, prune, simplify, weld, textureCompress, flatten, join } from '@gltf-transform/functions';
import { MeshoptSimplifier } from 'meshoptimizer';
import sharp from 'sharp';
import { statSync, mkdirSync } from 'node:fs';

const [src, name, tri = '60000', tex = '1024'] = process.argv.slice(2);
if (!src || !name) { console.log('node scripts/trophy3d-import.mjs <eingang.glb> <name> [dreiecke] [textur]'); process.exit(1); }
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read(src);
const count = () => doc.getRoot().listMeshes().reduce((n, m) => n + m.listPrimitives().reduce((k, p) => k + (p.getIndices()?.getCount() ?? p.getAttribute('POSITION').getCount()) / 3, 0), 0);
const before = count();
await MeshoptSimplifier.ready;
const ratio = Math.min(1, Number(tri) / before);
await doc.transform(
  dedup(), flatten(), join(), weld(),
  simplify({ simplifier: MeshoptSimplifier, ratio, error: 0.0005 }),
  textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [Number(tex), Number(tex)], quality: 88 }),
  prune(),
);
mkdirSync('images/trophies3d', { recursive: true });
const out = `images/trophies3d/${name}.glb`;
await io.write(out, doc);
console.log(`${name}: ${Math.round(before)} → ${Math.round(count())} Dreiecke, ${(statSync(out).size / 1048576).toFixed(1)} MB`);
