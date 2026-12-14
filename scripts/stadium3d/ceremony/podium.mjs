// node podium.mjs in.glb out.glb [tex=1024]  – Höhe 1, Mitte im Ursprung, Boden y=0, Maße im gleichen Verhältnis
import { NodeIO, getBounds } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { flatten, transformMesh, textureCompress, prune, dedup } from '@gltf-transform/functions';
import sharp from 'sharp';
const [src, dst, tex = '1024'] = process.argv.slice(2);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read(src); const root = doc.getRoot();
for (const e of root.listExtensionsUsed()) if (e.extensionName === 'FB_ngon_encoding') e.dispose();
await doc.transform(flatten());
for (const n of root.listNodes()) { const m = n.getMesh(); if (m) { transformMesh(m, n.getWorldMatrix()); n.setMatrix([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]); } }
const b = getBounds(root.listScenes()[0]); const s = 1 / (b.max[1] - b.min[1]);
const cx = (b.max[0] + b.min[0]) / 2, cz = (b.max[2] + b.min[2]) / 2;
const M = [s,0,0,0, 0,s,0,0, 0,0,s,0, -cx*s, -b.min[1]*s, -cz*s, 1];
for (const n of root.listNodes()) { const m = n.getMesh(); if (m) transformMesh(m, M); }
await doc.transform(dedup(), prune(), textureCompress({ encoder: sharp, targetFormat: 'jpeg', resize: [+tex, +tex], quality: 90 }));
await io.write(dst, doc);
const nb = getBounds(root.listScenes()[0]); console.log(dst.split('/').pop(), nb.min.map((v) => +v.toFixed(3)), nb.max.map((v) => +v.toFixed(3)));
