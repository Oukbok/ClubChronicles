// Bewegungen fürs Training aus den Figuren der Torszene: nur Skelett + ausgewählte Aufnahmen,
// Hüftweg in der Ebene herausgenommen (die Szene führt die Figur), Verlauf als JSON.
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { prune } from '@gltf-transform/functions';
import fs from 'fs';
const [src, out, list] = process.argv.slice(2);
const want = list.split(',');
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read(src); const root = doc.getRoot();
const names = new Set(root.listAnimations().map((a) => a.getName()));
const pick = new Map(); // gewünschter Name -> Quelle (überarbeitete _v2 bevorzugt)
for (const w of want) { const s = names.has(w + '_v2') ? w + '_v2' : names.has(w) ? w : null; if (!s) console.log('FEHLT', w); else pick.set(s, w); }
const paths = {};
for (const a of root.listAnimations()) {
  const n = a.getName(); if (!pick.has(n)) { for (const s of a.listSamplers()) s.dispose(); for (const c of a.listChannels()) c.dispose(); a.dispose(); continue; }
  a.setName(pick.get(n));
  for (const c of a.listChannels()) {
    const node = c.getTargetNode(), p = c.getTargetPath(), hips = /Hips$/.test(node.getName());
    if (p === 'scale' || (p === 'translation' && !hips)) { const s = c.getSampler(); c.dispose(); s.dispose(); continue; }
    if (p === 'translation' && hips) {
      const s = c.getSampler(), t = s.getInput().getArray(), v = s.getOutput().getArray().slice(), x0 = v[0], z0 = v[2], pts = [];
      for (let i = 0; i < t.length; i++) { pts.push([+t[i].toFixed(4), +(v[3 * i] - x0).toFixed(4), +(v[3 * i + 2] - z0).toFixed(4)]); v[3 * i] = x0; v[3 * i + 2] = z0; }
      const acc = doc.createAccessor().setType('VEC3').setArray(v).setBuffer(root.listBuffers()[0]); s.setOutput(acc);
      paths[pick.get(n)] = pts;
    }
  }
}
for (const m of root.listMeshes()) m.dispose();
for (const s of root.listSkins()) s.dispose();
for (const m of root.listMaterials()) m.dispose();
for (const t of root.listTextures()) t.dispose();
await doc.transform(prune({ keepLeaves: true }));
await io.write(out, doc);
fs.writeFileSync(out.replace(/\.glb$/, '.paths.json'), JSON.stringify(paths));
console.log(out, fs.statSync(out).size, [...pick.values()].join(' '));
