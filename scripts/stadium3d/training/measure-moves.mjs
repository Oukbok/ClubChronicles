import fs from 'fs';
import * as THREE from '/home/user/FM1975/node_modules/three/build/three.module.js';
import { GLTFLoader } from '/home/user/FM1975/node_modules/three/examples/jsm/loaders/GLTFLoader.js';
const [glb, movesJson] = process.argv.slice(2);
const cat = JSON.parse(fs.readFileSync(movesJson, 'utf8'));
const paths = JSON.parse(fs.readFileSync(glb.replace(/\.glb$/, '.paths.json'), 'utf8'));
const buf = fs.readFileSync(glb);
const gltf = await new Promise((res, rej) => new GLTFLoader().parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength), '', res, rej));
const scene = gltf.scene; const by = (re) => { let f = null; scene.traverse((o) => { if (!f && re.test(o.name)) f = o; }); return f; };
const B = { hips: by(/Hips$/), L: by(/LeftToeBase$/), R: by(/RightToeBase$/), lf: by(/LeftFoot$/), rf: by(/RightFoot$/), head: by(/HeadTop_End$/) ?? by(/Head$/), chest: by(/Spine2$/), lh: by(/LeftHand$/), rh: by(/RightHand$/) };
scene.updateMatrixWorld(true);
const pm = new THREE.Matrix3().setFromMatrix4(B.hips.parent.matrixWorld);
const mixer = new THREE.AnimationMixer(scene); const v = new THREE.Vector3(), w = new THREE.Vector3(), q = new THREE.Quaternion();
const out = {};
const pathAt = (pts, t) => { let i = 0; while (i < pts.length - 2 && pts[i + 1][0] < t) i++; const a = pts[i], b = pts[i + 1] ?? a, k = b[0] > a[0] ? Math.min(1, Math.max(0, (t - a[0]) / (b[0] - a[0]))) : 0; const p = new THREE.Vector3(a[1] + (b[1] - a[1]) * k, 0, a[2] + (b[2] - a[2]) * k).applyMatrix3(pm); return [p.x, p.z]; };
for (const clip of gltf.animations) {
  const act = mixer.clipAction(clip); act.play(); mixer.stopAllAction(); act.play();
  const at = (t) => { act.time = Math.min(t, clip.duration - 1e-4); mixer.update(0); scene.updateMatrixWorld(true); };
  const yaw = () => { const f = new THREE.Vector3(0, 0, 1).applyQuaternion(B.hips.getWorldQuaternion(q)); return Math.atan2(f.x, f.z); };
  const pts = paths[clip.name] ?? [[0, 0, 0]];
  at(0); const y0 = yaw(); at(clip.duration); let y1 = yaw() - y0; y1 = Math.atan2(Math.sin(y1), Math.cos(y1));
  // Weg in der Szene, 10 Stützstellen je Sekunde
  const n = Math.max(2, Math.round(clip.duration * 10) + 1), path = [];
  for (let i = 0; i < n; i++) { const p = pathAt(pts, (i / (n - 1)) * clip.duration); path.push(+p[0].toFixed(3), +p[1].toFixed(3)); }
  const yawc = []; { let prev = 0; for (let i = 0; i <= 24; i++) { at((i / 24) * clip.duration); let y = yaw() - y0; while (y - prev > Math.PI) y -= 2 * Math.PI; while (y - prev < -Math.PI) y += 2 * Math.PI; prev = y; yawc.push(+y.toFixed(3)); } }
  const rec = { d: +clip.duration.toFixed(3), turn: yawc[24], path };
  if (Math.abs(yawc[24]) > 0.15 || yawc.some((y) => Math.abs(y) > 0.3)) rec.yaw = yawc;
  const m = cat[clip.name]; const c = m?.contact;
  if (c && ['R', 'L', 'head', 'chest', 'hands'].includes(c.part)) {
    at(c.t);
    if (c.part === 'hands') { B.lh.getWorldPosition(v); B.rh.getWorldPosition(w); v.add(w).multiplyScalar(0.5); }
    else (c.part === 'head' ? B.head : c.part === 'chest' ? B.chest : c.part === 'R' ? B.rf : B.lf).getWorldPosition(v);
    if (c.part === 'R' || c.part === 'L') { (c.part === 'R' ? B.R : B.L).getWorldPosition(w); v.lerp(w, 0.6); }
    const p = pathAt(pts, c.t);
    rec.hit = { t: c.t, part: c.part, p: [+(v.x + p[0]).toFixed(3), +v.y.toFixed(3), +(v.z + p[1]).toFixed(3)] };
  }
  // Laufschritt: Bodentempo des Standfußes (in Aufnahmen ohne eigenen Weg)
  if (/run|jog|sidestep|idle/.test(clip.name) || clip.name === 'md_iddle_stand') {
    const dt = 1 / 120, sm = [];
    for (let t = 0; t < clip.duration - dt; t += dt) { at(t); const a = [B.L.getWorldPosition(new THREE.Vector3()), B.R.getWorldPosition(new THREE.Vector3())]; at(t + dt); const b = [B.L.getWorldPosition(new THREE.Vector3()), B.R.getWorldPosition(new THREE.Vector3())]; const k = a[0].y < a[1].y ? 0 : 1; sm.push([a[k].y, (b[k].z - a[k].z) / dt]); }
    const lo = Math.min(...sm.map((x) => x[0])), st = sm.filter((x) => x[0] < lo + 0.025); let sum = st.reduce((s, x) => s + x[1], 0), cnt = st.length || 1;
    const tr = rec.path.length >= 2 ? Math.hypot(rec.path[rec.path.length - 2], rec.path[rec.path.length - 1]) / clip.duration : 0;
    rec.speed = +(tr - sum / cnt).toFixed(2);
  }
  // Abwurf: Hände am weitesten vorn mit größtem Tempo
  if (/ballthrow|volley/.test(clip.name)) { let best = 0, bt = 0, prev = null; for (let t = 0; t < clip.duration; t += 1 / 30) { at(t); B.rh.getWorldPosition(v); const z = v.z + pathAt(pts, t)[1]; if (prev != null && (z - prev) * 30 > best) { best = (z - prev) * 30; bt = t; } prev = z; } at(bt); B.rh.getWorldPosition(v); const p = pathAt(pts, bt); rec.release = { t: +bt.toFixed(3), p: [+(v.x + p[0]).toFixed(3), +v.y.toFixed(3), +(v.z + p[1]).toFixed(3)] }; }
  out[clip.name] = rec;
}
console.log(JSON.stringify(out));
