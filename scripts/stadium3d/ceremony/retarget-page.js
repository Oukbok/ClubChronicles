// läuft in der Seite: Mixamo-FBX auf eine Tripo-Figur übertragen (wie retarget_clips.py, nur in three.js)
window.retarget = async (glbUrl, fbxList, fps = 30) => {
  const { T } = window;
  const g = await new window.GLTFLoader().loadAsync(glbUrl);
  const root = g.scene; root.updateMatrixWorld(true);
  const FING = /(Index|Middle|Pinky|Ring|Thumb)/;
  const tb = {}; root.traverse((o) => { if (o.isBone) tb[o.name] = o; });
  const order = []; root.traverse((o) => { if (o.isBone && !FING.test(o.name)) order.push(o.name); });
  const wq = (o) => o.getWorldQuaternion(new T.Quaternion());
  const wp = (o) => o.getWorldPosition(new T.Vector3());
  const dirOf = (o) => { const c = o.children.find((k) => k.isBone && !FING.test(k.name)) || o.children.find((k) => k.isBone); return c ? wp(c).sub(wp(o)).normalize() : null; };
  const tRest = {}, tDir = {};
  for (const n of order) { tRest[n] = wq(tb[n]); tDir[n] = dirOf(tb[n]); }
  const H = 'mixamorigHips', tHipsRest = wp(tb[H]);
  const hipsParentInv = tb[H].parent.matrixWorld.clone().invert();
  const hipsParentWq = wq(tb[H].parent);
  const out = [];
  for (const [name, url] of fbxList) {
    const fbx = await new window.FBXLoader().loadAsync(url);
    const sb = {}; fbx.traverse((o) => { if (o.isBone) sb[o.name.replace(/^mixamorig\d*/, 'mixamorig')] = o; });
    fbx.updateMatrixWorld(true);
    const sRest = {}, sDir = {}, corr = {};
    for (const n of order) if (sb[n]) { sRest[n] = wq(sb[n]); sDir[n] = dirOf(sb[n]); corr[n] = tDir[n] && sDir[n] ? new T.Quaternion().setFromUnitVectors(tDir[n], sDir[n]) : new T.Quaternion(); }
    const sHipsRest = wp(sb[H]); const k = tHipsRest.y / sHipsRest.y;
    const clip = fbx.animations[0]; const mixer = new T.AnimationMixer(fbx);
    // Spurnamen der FBX auf unsere Knochennamen bringen
    for (const tr of clip.tracks) tr.name = tr.name.replace(/^mixamorig\d*/, 'mixamorig');
    for (const n of Object.keys(sb)) sb[n].name = n;
    const act = mixer.clipAction(clip); act.play();
    const frames = Math.max(2, Math.round(clip.duration * fps) + 1);
    const tracks = {}; for (const n of order) tracks[n] = new Float32Array(frames * 4);
    const hip = new Float32Array(frames * 3); const times = new Float32Array(frames);
    let start = null;
    for (let f = 0; f < frames; f++) {
      const t = Math.min(clip.duration, f / fps); times[f] = t;
      mixer.setTime(t); fbx.updateMatrixWorld(true);
      const world = {};
      for (const n of order) {
        if (!sb[n]) continue;
        world[n] = wq(sb[n]).multiply(sRest[n].clone().invert()).multiply(corr[n]).multiply(tRest[n]);
      }
      for (const n of order) {
        if (!world[n]) { tracks[n].set(tb[n].quaternion.toArray(), f * 4); continue; }
        const p = tb[n].parent; const pw = world[p.name] || (p.isBone ? wq(p) : (n === H ? hipsParentWq : wq(p)));
        const q = pw.clone().invert().multiply(world[n]);
        tracks[n].set(q.toArray(), f * 4);
      }
      const d = wp(sb[H]).sub(sHipsRest).multiplyScalar(k);
      if (!start) start = d.clone();
      // auf der Stelle: waagerechte Bewegung weg, Höhe bleibt
      const pos = tHipsRest.clone().add(new T.Vector3(0, d.y, 0)).applyMatrix4(hipsParentInv);
      hip.set(pos.toArray(), f * 3);
    }
    // Quaternionen stetig halten
    for (const n of order) { const a = tracks[n]; for (let f = 1; f < frames; f++) { const i = f * 4, j = i - 4; if (a[i] * a[j] + a[i + 1] * a[j + 1] + a[i + 2] * a[j + 2] + a[i + 3] * a[j + 3] < 0) for (let c = 0; c < 4; c++) a[i + c] = -a[i + c]; } }
    out.push({ name, duration: clip.duration, times: Array.from(times), hip: Array.from(hip), q: Object.fromEntries(order.map((n) => [n, Array.from(tracks[n])])) });
  }
  return out;
};
