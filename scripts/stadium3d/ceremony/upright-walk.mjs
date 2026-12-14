// node upright.mjs in.glb out.glb
// Rumpf gerade (alle Bewegungen): die Umrechnung übernimmt aus Mixamo das hohle Kreuz (Becken vor, Brust zurück =
// S-Kurve). Je Rumpfknochen eine feste Weltdrehung C, die den mittleren idle-Stand auf die aufrechte Ruhehaltung legt;
// alle übrigen Knochen behalten ihre Weltdrehung (Beine, Arme wie vorher). Danach Gang ruhiger (walk: Beine/Rumpf
// zur mittleren idle-Haltung, Hüftwippen halb).
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
const [src, dst, mode = 'all'] = process.argv.slice(2);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read(src);
const TORSO = /(Hips|Spine\d?|Neck|Head)$/;
const mul = (a, b) => [a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1], a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0], a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3], a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];
const inv = (q) => [-q[0], -q[1], -q[2], q[3]];
const nrm = (q) => { const n = Math.hypot(...q); return q.map((v) => v / n); };
const slerp = (a, b, t) => { let d = a[0]*b[0]+a[1]*b[1]+a[2]*b[2]+a[3]*b[3]; const bb = d < 0 ? b.map(v=>-v) : b; d = Math.abs(d);
  if (d > 0.9995) return nrm(a.map((v,i)=>v+(bb[i]-v)*t));
  const th = Math.acos(d), s = Math.sin(th), wa = Math.sin((1-t)*th)/s, wb = Math.sin(t*th)/s; return a.map((v,i)=>wa*v+wb*bb[i]); };
const avg = (qs) => { const m = [0,0,0,0], f = qs[0]; for (const q of qs) { const s = q[0]*f[0]+q[1]*f[1]+q[2]*f[2]+q[3]*f[3] < 0 ? -1 : 1; for (let c = 0; c < 4; c++) m[c] += s*q[c]; } return nrm(m); };
const parent = new Map();
for (const n of doc.getRoot().listNodes()) for (const c of n.listChildren()) parent.set(c, n);
const bones = doc.getRoot().listSkins()[0].listJoints();
// Lokale Drehungen je Bild für einen Clip
function locals(anim) {
  const ch = new Map(); let frames = 0;
  for (const c of anim.listChannels()) if (c.getTargetPath() === 'rotation') { ch.set(c.getTargetNode(), c); frames = Math.max(frames, c.getSampler().getInput().getCount()); }
  const L = []; for (let f = 0; f < frames; f++) { const m = new Map();
    for (const b of bones) { const c = ch.get(b); if (!c) { m.set(b, b.getRotation()); continue; } const a = c.getSampler().getOutput().getArray(), k = Math.min(f, a.length/4-1); m.set(b, Array.from(a.slice(k*4, k*4+4))); }
    L.push(m); }
  return { ch, L };
}
const worldOf = (m, b, cache) => { if (cache.has(b)) return cache.get(b); const p = parent.get(b);
  const pw = !p ? [0,0,0,1] : (m.has(p) ? worldOf(m, p, cache) : worldOf(m, p, cache)); const lw = m.has(b) ? m.get(b) : b.getRotation();
  const w = mul(pw, lw); cache.set(b, w); return w; };
const restMap = new Map(bones.map((b) => [b, b.getRotation()])); const restW = new Map(); bones.forEach((b) => worldOf(restMap, b, restW));
const anims = doc.getRoot().listAnimations();
const idle = locals(anims.find((a) => a.getName() === 'idle'));
const idleW = idle.L.map((m) => { const c = new Map(); bones.forEach((b) => worldOf(m, b, c)); return c; });
const C = new Map();
if (mode !== 'damp') for (const b of bones) if (TORSO.test(b.getName())) C.set(b, mul(restW.get(b), inv(avg(idleW.map((w) => w.get(b))))));
const idleMeanLocal = new Map(bones.map((b) => [b, avg(idle.L.map((m) => m.get(b)))]));
const F = [[/UpLeg$/, 0.6], [/(Left|Right)Leg$/, 0.6], [/Foot$/, 0.6], [/ToeBase$/, 0.6], [TORSO, 0.5], [/ForeArm$/, 0.3], [/Arm$/, 0.6]];
for (const anim of anims) {
  const { ch, L } = locals(anim);
  const out = new Map([...ch.keys()].map((b) => [b, ch.get(b).getSampler().getOutput().getArray().slice()]));
  L.forEach((m, f) => {
    const W = new Map(); bones.forEach((b) => worldOf(m, b, W));
    const NW = new Map(bones.map((b) => [b, C.has(b) ? mul(C.get(b), W.get(b)) : W.get(b)]));
    for (const b of bones) { if (!out.has(b)) continue; const p = parent.get(b);
      const pw = NW.get(p) ?? (p ? (W.get(p) ?? worldOf(m, p, W)) : [0,0,0,1]);
      let q = nrm(mul(inv(pw), NW.get(b)));
      out.get(b).set(q, f*4); }
  });
  for (const [b, arr] of out) ch.get(b).getSampler().getOutput().setArray(arr);
}
// Gang ruhiger (nach der Rumpfkorrektur, Grundhaltung = mittlerer idle-Stand nach Korrektur)
const idle2 = locals(anims.find((a) => a.getName() === 'idle'));
const base = new Map(bones.map((b) => [b, avg(idle2.L.map((m) => m.get(b)))]));
for (const c of anims.find((a) => a.getName() === 'walk').listChannels()) {
  const b = c.getTargetNode(), name = b.getName(), o = c.getSampler().getOutput();
  if (c.getTargetPath() === 'translation' && /Hips$/.test(name)) { const arr = o.getArray().slice(), mid = [0,0,0];
    for (let i = 0; i < arr.length; i += 3) for (let k = 0; k < 3; k++) mid[k] += arr[i+k]/(arr.length/3);
    for (let i = 0; i < arr.length; i += 3) for (let k = 0; k < 3; k++) arr[i+k] = mid[k] + (arr[i+k]-mid[k])*0.5; o.setArray(arr); continue; }
  if (c.getTargetPath() !== 'rotation') continue; const fr = F.find(([re]) => re.test(name)); if (!fr) continue;
  const arr = o.getArray().slice(); for (let i = 0; i < arr.length; i += 4) arr.set(slerp(base.get(b), Array.from(arr.slice(i, i+4)), fr[1]), i); o.setArray(arr);
}
await io.write(dst, doc); console.log(dst.split('/').pop(), 'ok');
