// node prep.mjs in.glb out.glb length rotYdeg [tex=1024] [axis=x]
// Längste waagerechte Kante = length m, Boden y=0, Mitte im Ursprung, dann Drehung um y.
import { NodeIO, getBounds } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { flatten, transformMesh, textureCompress, prune, dedup, weld } from '@gltf-transform/functions';
import sharp from 'sharp';
const [src, dst, L, rot = '0', tex = '1024'] = process.argv.slice(2);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read(src); const root = doc.getRoot();
for (const e of root.listExtensionsUsed()) if (e.extensionName === 'FB_ngon_encoding') e.dispose();
await doc.transform(flatten());
const scene = root.listScenes()[0];
// Welt-Matrizen in die Netze backen
for (const n of root.listNodes()) { const m = n.getMesh(); if (m) { transformMesh(m, n.getWorldMatrix()); n.setMatrix([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]); } }
const b = getBounds(scene);
const sx = b.max[0] - b.min[0], sz = b.max[2] - b.min[2];
const s = +L / Math.max(sx, sz);
const cx = (b.max[0] + b.min[0]) / 2, cz = (b.max[2] + b.min[2]) / 2, y0 = b.min[1];
const a = (+rot * Math.PI) / 180, c = Math.cos(a), sn = Math.sin(a);
// M = Ry(a) * S * T(-cx,-y0,-cz)  (spaltenweise)
const M = [c*s,0,-sn*s,0, 0,s,0,0, sn*s,0,c*s,0, 0,0,0,1];
const tx = -cx, ty = -y0, tz = -cz;
M[12] = (c*tx + sn*tz)*s; M[13] = ty*s; M[14] = (-sn*tx + c*tz)*s;
for (const n of root.listNodes()) { const m = n.getMesh(); if (m) transformMesh(m, M); }
await doc.transform(dedup(), prune(), textureCompress({ encoder: sharp, targetFormat: 'jpeg', resize: [+tex, +tex], quality: 88 }));
for (const t of root.listTextures()) { t.setMimeType('image/jpeg'); }
await io.write(dst, doc);
const nb = getBounds(scene); console.log(dst, nb.min.map(v=>v.toFixed(2)), nb.max.map(v=>v.toFixed(2)));
