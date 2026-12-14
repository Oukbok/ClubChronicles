// node tunfix.mjs in.glb out.glb – Innenseiten des Tunnels (Tripo-Textur dort verschmiert): UV auf saubere Stellen der Außenhaut
// (untere Wand rot = Vereinsfarbe, Dach weiß), Boden bleibt.
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
const [src, dst] = process.argv.slice(2);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read(src);
for (const mesh of doc.getRoot().listMeshes()) for (const p of mesh.listPrimitives()) {
  const P = p.getAttribute('POSITION').getArray(), uvA = p.getAttribute('TEXCOORD_0'), UV = uvA.getArray(), I = p.getIndices().getArray();
  let ymax = -1e9, xmax = -1e9; for (let i = 0; i < P.length; i += 3) { ymax = Math.max(ymax, P[i+1]); xmax = Math.max(xmax, P[i]); }
  const tri = (t) => { const a = I[t*3], b = I[t*3+1], c = I[t*3+2]; const v = (k) => [P[k*3], P[k*3+1], P[k*3+2]];
    const A = v(a), B = v(b), C = v(c); const u = B.map((x, i) => x - A[i]), w = C.map((x, i) => x - A[i]);
    const n = [u[1]*w[2]-u[2]*w[1], u[2]*w[0]-u[0]*w[2], u[0]*w[1]-u[1]*w[0]]; const l = Math.hypot(...n) || 1;
    return { idx: [a, b, c], c: [0, 1, 2].map((i) => (A[i] + B[i] + C[i]) / 3), n: n.map((x) => x / l) }; };
  const T = I.length / 3, tris = Array.from({ length: T }, (_, t) => tri(t));
  // saubere Stellen: Außenwand (+x) auf 20 % Höhe, Dachscheitel
  const pick = (f) => { let best = null, bd = 1e9; for (const t of tris) { const d = f(t); if (d < bd) { bd = d; best = t; } } return best.idx.reduce((s, k) => [s[0] + UV[k*2] / 3, s[1] + UV[k*2+1] / 3], [0, 0]); };
  const red = pick((t) => t.n[0] < 0.8 ? 1e9 : Math.hypot(t.c[0] - xmax, t.c[1] - ymax * 0.2, t.c[2]));
  const white = pick((t) => t.n[1] < 0.8 ? 1e9 : Math.hypot(t.c[0], t.c[1] - ymax, t.c[2] - 0.1));
  // Grenze rot/weiß an der Außenwand: höchster Punkt, an dem die Außenwand noch steil ist und rot
  const split = ymax * 0.42;
  const uv = UV.slice(); const extra = []; let n = UV.length / 2, moved = 0;
  const outIdx = I.slice();
  for (let t = 0; t < T; t++) {
    const { c, n: nn, idx } = tris[t];
    // innen: Normale zeigt zur Mitte (Wand) oder nach unten (Dach); Boden (Normale nach oben, ganz unten) bleibt
    const inner = (Math.abs(c[0]) > 0.02 && nn[0] * Math.sign(c[0]) < -0.3) || (nn[1] < -0.3 && c[1] > ymax * 0.3);
    if (!inner) continue;
    const at = c[1] < split ? red : white;
    for (let k = 0; k < 3; k++) { extra.push(idx[k]); outIdx[t*3+k] = n++; }
    moved++;
    void at;
  }
  // neue Ecken für die Innenflächen (gleiche Lage/Normale, UV fest)
  for (const s of p.listSemantics()) {
    const a = p.getAttribute(s), sz = a.getElementSize(), arr = a.getArray(), out = new arr.constructor(arr.length + extra.length * sz);
    out.set(arr);
    extra.forEach((v, k) => { for (let c = 0; c < sz; c++) out[arr.length + k*sz + c] = arr[v*sz + c]; });
    if (s === 'TEXCOORD_0') { let k = 0; for (let t = 0; t < T; t++) { if (outIdx[t*3] < UV.length / 2) continue; const at = tris[t].c[1] < split ? red : white; for (let j = 0; j < 3; j++) { out[outIdx[t*3+j]*2] = at[0]; out[outIdx[t*3+j]*2+1] = at[1]; } } }
    a.setArray(out);
  }
  p.getIndices().setArray(new Uint32Array(outIdx));
  console.log('Innenflächen', moved, 'von', T, 'rot', red.map((v) => v.toFixed(3)), 'weiß', white.map((v) => v.toFixed(3)));
}
await io.write(dst, doc);
