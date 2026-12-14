// node tunprep.mjs in.glb out.glb – Spielertunnel: 4 m breit, 2,8 m hoch, 1 m lang (z 0…1), Boden y=0; Länge streckt das Spiel (Prop.stretch)
import { NodeIO, getBounds } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { flatten, transformMesh, textureCompress, prune, dedup } from '@gltf-transform/functions';
import sharp from 'sharp';
const [src, dst] = process.argv.slice(2);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read(src); const root = doc.getRoot();
for (const e of root.listExtensionsUsed()) if (e.extensionName === 'FB_ngon_encoding') e.dispose();
await doc.transform(flatten());
for (const n of root.listNodes()) { const m = n.getMesh(); if (m) { transformMesh(m, n.getWorldMatrix()); n.setMatrix([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]); } }
const b = getBounds(root.listScenes()[0]);
const sx = 4.0 / (b.max[0] - b.min[0]), sy = 2.8 / (b.max[1] - b.min[1]), sz = 1 / (b.max[2] - b.min[2]);
const M = [sx,0,0,0, 0,sy,0,0, 0,0,sz,0, -(b.max[0] + b.min[0]) / 2 * sx, -b.min[1] * sy, -b.min[2] * sz, 1];
for (const n of root.listNodes()) { const m = n.getMesh(); if (m) transformMesh(m, M); }
await doc.transform(dedup(), prune(), textureCompress({ encoder: sharp, targetFormat: 'jpeg', resize: [1024, 1024], quality: 88 }));
for (const t of root.listTextures()) t.setMimeType('image/jpeg');
await io.write(dst, doc);
const nb = getBounds(root.listScenes()[0]); console.log(dst, nb.min.map(v=>v.toFixed(2)), nb.max.map(v=>v.toFixed(2)));
