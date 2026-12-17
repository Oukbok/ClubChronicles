import { chromium } from '/home/user/FM1975/node_modules/playwright/index.mjs';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { prune } from '@gltf-transform/functions';
import fs from 'fs';
const D = '/up/Downloads/';
const CLIPS = { walk: 'Unarmed Walk Forward.fbx', idle: 'Happy.fbx', clap: 'Clapping.fbx', wave: 'Waving.fbx', cheer: 'Cheering.fbx', jump: 'Excited.fbx', victory: 'Victory.fbx' };
const MODELS = { player: 'tripo', player_b: 'tripo_b', player_d: 'tripo_d', keeper: 'tripo_gk', referee: 'tripo_ref' };
const OUT = '/home/user/FM1975/images/stadium3d/models/ceremony/';
fs.mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader'] });
const p = await b.newPage();
await p.goto('http://localhost:8765/rt/page.html'); await p.waitForFunction(() => window.ready && window.retarget);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
for (const [out, src] of Object.entries(MODELS)) {
  const file = `/mnt/user-data/uploads/Club Chronicles/FM1975-3d/public/match3d/${src}/player.glb`;
  const data = await p.evaluate(([u, l]) => window.retarget(u, l), [`/up/Club Chronicles/FM1975-3d/public/match3d/${src}/player.glb`, Object.entries(CLIPS).map(([n, f]) => [n, D + f])]);
  const doc = await io.read(file); const root = doc.getRoot(); const buf = root.listBuffers()[0];
  for (const a of root.listAnimations()) { for (const s of a.listSamplers()) { s.getInput()?.dispose(); s.getOutput()?.dispose(); s.dispose(); } for (const c of a.listChannels()) c.dispose(); a.dispose(); }
  const nodes = new Map(root.listNodes().map((n) => [n.getName().replace(/[\[\]\.:\/]/g, '').replace(/\s/g, '_'), n]));
  for (const d of data) {
    const anim = doc.createAnimation(d.name);
    const input = doc.createAccessor().setType('SCALAR').setArray(new Float32Array(d.times)).setBuffer(buf);
    const add = (node, path, type, arr) => {
      const out = doc.createAccessor().setType(type).setArray(new Float32Array(arr)).setBuffer(buf);
      const s = doc.createAnimationSampler().setInput(input).setOutput(out).setInterpolation('LINEAR');
      anim.addSampler(s).addChannel(doc.createAnimationChannel().setTargetNode(node).setTargetPath(path).setSampler(s));
    };
    for (const [n, q] of Object.entries(d.q)) { const node = nodes.get(n); if (node) add(node, 'rotation', 'VEC4', q); else console.log('missing', n); }
    add(nodes.get('mixamorigHips'), 'translation', 'VEC3', d.hip);
  }
  for (const x of root.listAccessors()) if (x.listParents().every((q) => q.propertyType === 'Root')) x.dispose();
  await doc.transform(prune());
  await io.write(OUT + out + '.glb', doc);
  console.log(out, fs.statSync(OUT + out + '.glb').size, data.map((d) => d.name + ':' + d.duration.toFixed(1)).join(' '));
}
await b.close();
