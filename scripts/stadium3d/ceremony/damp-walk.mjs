// node damp.mjs in.glb out.glb – Gehbewegung ruhiger: Bein-/Rumpfdrehungen je Bild zur Ruhehaltung hin abschwächen
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
const [src, dst] = process.argv.slice(2);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read(src);
const F = [[/UpLeg$/, 0.6], [/(Left|Right)Leg$/, 0.6], [/Foot$/, 0.6], [/ToeBase$/, 0.6], [/Spine\d?$/, 0.4], [/Hips$/, 0.4], [/Neck$|Head$/, 0.5]];
const slerp = (a, b, t) => { let d = a[0]*b[0]+a[1]*b[1]+a[2]*b[2]+a[3]*b[3]; const bb = d < 0 ? b.map(v=>-v) : b; d = Math.abs(d);
  if (d > 0.9995) { const r = a.map((v,i)=>v+(bb[i]-v)*t); const n = Math.hypot(...r); return r.map(v=>v/n); }
  const th = Math.acos(d), s = Math.sin(th), wa = Math.sin((1-t)*th)/s, wb = Math.sin(t*th)/s; return a.map((v,i)=>wa*v+wb*bb[i]); };
let n = 0;
for (const anim of doc.getRoot().listAnimations()) {
  if (anim.getName() !== 'walk') continue;
  for (const ch of anim.listChannels()) {
    const node = ch.getTargetNode(), name = node.getName(), path = ch.getTargetPath();
    const s = ch.getSampler(), out = s.getOutput();
    if (path === 'translation' && /Hips$/.test(name)) { // Höhenschwankung halbieren
      const arr = out.getArray().slice(); const rest = [0, 0, 0]; for (let i = 0; i < arr.length; i += 3) for (let c = 0; c < 3; c++) rest[c] += arr[i+c] / (arr.length / 3);
      for (let i = 0; i < arr.length; i += 3) for (let c = 0; c < 3; c++) arr[i+c] = rest[c] + (arr[i+c]-rest[c])*0.5;
      out.setArray(arr); n++; continue; }
    if (path !== 'rotation') continue;
    const f = F.find(([re]) => re.test(name)); if (!f) continue;
        // zur Ruhehaltung (gerade Beine) hin: der Mixamo-Gang hat stark gehobene Knie und ständig gebeugte Beine
    const arr = out.getArray().slice(); const rest = node.getRotation();
    for (let i = 0; i < arr.length; i += 4) { const q = slerp(rest, Array.from(arr.slice(i, i+4)), f[1]); arr.set(q, i); }
    out.setArray(arr); n++;
  }
}
await io.write(dst, doc); console.log(dst.split('/').pop(), 'Spuren', n);
