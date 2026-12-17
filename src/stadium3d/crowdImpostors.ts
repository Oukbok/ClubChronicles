// =============================================================================
// STADION IN 3D – ZUSCHAUER IN DER FERNE ALS BILDKARTEN (Wunsch Pascal
// 14.12.2026: „es sind noch alte Modelle drin – die sollen bitte ganz raus“).
// Jedes Tripo-Modell (crowdModels.ts) wird einmal von vorn in einen Bildatlas
// gezeichnet; jede Figur außerhalb der nahen Modelle ist dann eine flache
// Karte mit diesem Bild (zwei Dreiecke), zum Feld gedreht wie die Figur. Die
// Vereinsfarbe tauscht derselbe Farbschlüssel wie bei den Modellen. So zeigt
// das ganze Stadion dieselben Menschen, ohne 130.000 volle Modelle zu zeichnen.
// =============================================================================
import {
  Color, DoubleSide, Group, InstancedBufferAttribute, InstancedMesh, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  Object3D, OrthographicCamera, PlaneGeometry, Scene, WebGLRenderTarget, WebGLRenderer,
} from 'three';
import type { BufferGeometry, Texture } from 'three';
import type { Fig } from './crowd';
import { FanUniforms, fanMaterial } from './fanShader';

/** Ausschnitt je Modell: 1,2 m breit, 2,4 m hoch (Boden bis über erhobene Hände). */
const CW = 128, CH = 256, COLS = 16, W_M = 1.2, H_M = 2.4;

export interface CrowdAtlas { tex: Texture; cell: Map<string, [number, number]>; du: number; dv: number }
let atlas: CrowdAtlas | null = null;
export const crowdAtlas = () => atlas;

/** Alle geladenen Modelle einmal von vorn (Blick +z) in den Atlas zeichnen; reine Texturfarben, ohne Licht.
 *  `budget` (ms): höchstens so lange je Aufruf zeichnen – die Stadionansicht backt den Atlas schon nach dem Öffnen in
 *  kleinen Schritten vor (sonst 0,45 s Hänger beim Einschalten des Spieltags); ohne Angabe wird alles fertig gezeichnet.
 *  Gibt den Atlas zurück, sobald er fertig ist, sonst null. */
let baking: { rt: WebGLRenderTarget; scene: Scene; cam: OrthographicCamera; names: string[]; k: number; W: number; H: number; cell: Map<string, [number, number]>; ready: boolean } | null = null;
export function bakeCrowdAtlas(renderer: WebGLRenderer, models: Map<string, { geo: BufferGeometry; map: Texture | null }>, budget = Infinity): CrowdAtlas | null {
  if (atlas || !models.size) return atlas;
  if (!baking) {
    const names = [...models.keys()], rows = Math.ceil(names.length / COLS);
    const W = CW * COLS, H = CH * rows;
    const rt = new WebGLRenderTarget(W, H, { generateMipmaps: true, depthBuffer: true });
    const cam = new OrthographicCamera(-W_M / 2, W_M / 2, H_M, 0, 0.1, 10);
    cam.position.set(0, 0, 5); cam.lookAt(0, 0, 0); cam.updateProjectionMatrix();
    baking = { rt, scene: new Scene(), cam, names, k: 0, W, H, cell: new Map(), ready: !Number.isFinite(budget) };
    // In Schritten: erst die beiden Shader (mit/ohne Bild) parallel übersetzen – sonst wartet das erste Zeichnen
    // 0,25–0,5 s auf das Programm (Desktop-Fassung, 17.12.2026)
    if (!baking.ready) {
      const b0 = baking, probe: Mesh[] = [];
      for (const n of names.slice(0, 1)) { const m = models.get(n)!; probe.push(new Mesh(m.geo, new MeshBasicMaterial({ map: m.map, color: m.map ? 0xffffff : 0x8899aa }))); }
      probe.push(new Mesh(models.get(names[0])!.geo, new MeshBasicMaterial({ color: 0x8899aa })));
      for (const p of probe) b0.scene.add(p);
      const fin = () => { for (const p of probe) { b0.scene.remove(p); (p.material as MeshBasicMaterial).dispose(); } b0.ready = true; };
      renderer.compileAsync(b0.scene, cam).then(fin, fin);
    }
  }
  const b = baking, t0 = performance.now();
  if (!b.ready && Number.isFinite(budget)) return null;
  const prevTarget = renderer.getRenderTarget(), prevColor = new Color(), prevAlpha = renderer.getClearAlpha(), prevAuto = renderer.autoClear;
  renderer.getClearColor(prevColor);
  renderer.setRenderTarget(b.rt); renderer.setClearColor(0x000000, 0); renderer.autoClear = false;
  if (b.k === 0) { b.rt.scissorTest = false; b.rt.viewport.set(0, 0, b.W, b.H); renderer.setRenderTarget(b.rt); renderer.clear(); }
  // Modelle, die erst nach Beginn geladen wurden, kommen nicht mehr in den Atlas (Liste steht fest)
  let did = 0;
  while (b.k < b.names.length && (did++ === 0 || performance.now() - t0 < budget)) {
    const n = b.names[b.k], m = models.get(n)!, col = b.k % COLS, row = Math.floor(b.k / COLS);
    const mesh = new Mesh(m.geo, new MeshBasicMaterial({ map: m.map, color: m.map ? 0xffffff : 0x8899aa }));
    b.scene.add(mesh);
    b.rt.viewport.set(col * CW, row * CH, CW, CH); b.rt.scissor.set(col * CW, row * CH, CW, CH); b.rt.scissorTest = true;
    renderer.setRenderTarget(b.rt);
    renderer.render(b.scene, b.cam);
    b.scene.remove(mesh); (mesh.material as MeshBasicMaterial).dispose();
    b.cell.set(n, [(col * CW) / b.W, (row * CH) / b.H]);
    b.k++;
  }
  b.rt.scissorTest = false; b.rt.viewport.set(0, 0, b.W, b.H);
  renderer.setRenderTarget(prevTarget); renderer.setClearColor(prevColor, prevAlpha); renderer.autoClear = prevAuto;
  if (b.k < b.names.length) return null;
  atlas = { tex: b.rt.texture, cell: b.cell, du: CW / b.W, dv: CH / b.H };
  baking = null;
  return atlas;
}

/** Karten für alle Figuren; `name(i)` = Modell der Figur i (dasselbe wie in der Nähe). `swap` = Farbschlüssel-GLSL. */
/** InstancedMesh ohne die Einheitsmatrizen, die three im Konstruktor in jede Zeile schreibt – alle Zeilen werden gleich
 *  danach gesetzt bzw. stehen bei count = 0 (bei 50.000 Figuren und 30 Modellen 0,26 s, Desktop 17.12.2026). */
export function bareInstanced(geo: BufferGeometry, mat: MeshStandardMaterial, n: number): InstancedMesh {
  const im = new InstancedMesh(geo, mat, 0);
  im.instanceMatrix = new InstancedBufferAttribute(new Float32Array(n * 16), 16);
  im.count = n;
  return im;
}

export function buildImpostors(figs: Fig[], name: (i: number) => string, swap: string, u?: FanUniforms) {
  const a = atlas!;
  const geo = new PlaneGeometry(W_M, H_M); geo.translate(0, H_M / 2, 0);
  const mat = new MeshStandardMaterial({ map: a.tex, alphaTest: 0.5, roughness: 0.9, metalness: 0, side: DoubleSide });
  if (u) fanMaterial(mat, u, 'body');
  const prev = mat.onBeforeCompile;
  mat.onBeforeCompile = (sh, r) => {
    prev.call(mat, sh, r);
    sh.uniforms.uCell = { value: [a.du, a.dv] };
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec2 aCell;\nuniform vec2 uCell;')
      .replace('#include <uv_vertex>', '#include <uv_vertex>\n#ifdef USE_MAP\nvMapUv = uv * uCell + aCell;\n#endif');
    sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', swap);
  };
  mat.customProgramCacheKey = () => `crowd-card-${u ? 'anim' : 'still'}`;
  const im = bareInstanced(geo, mat, figs.length);
  const cells = new Float32Array(figs.length * 2), sides = new Float32Array(figs.length);
  const o = new Object3D(), col = new Color();
  const h = (x: number, y: number) => { const v = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453; return v - Math.floor(v); };
  figs.forEach((f, i) => {
    o.position.set(f.x, f.z - (f.stand ? 0 : 0.42), f.y); o.rotation.set(0, f.rot, 0);
    const s = 0.92 + h(f.y, f.x) * 0.16; o.scale.set(s, s, s); o.updateMatrix();
    im.setMatrixAt(i, o.matrix); im.setColorAt(i, col.set(f.col));
    const c = a.cell.get(name(i)) ?? [0, 0]; cells[i * 2] = c[0]; cells[i * 2 + 1] = c[1]; sides[i] = f.side;
  });
  geo.setAttribute('aCell', new InstancedBufferAttribute(cells, 2));
  geo.setAttribute('aFan', new InstancedBufferAttribute(sides, 1));
  im.frustumCulled = false; im.castShadow = false; im.receiveShadow = true;
  im.raycast = () => { /* nicht anklickbar */ };
  const kept = (im.instanceMatrix.array as Float32Array).slice();
  const group = new Group(); group.userData.crowd = true; group.add(im);
  return {
    group,
    /** Karten der Figuren ausblenden, solange sie als volles Modell dastehen. */
    hide(ids: number[], on: boolean) {
      const arr = im.instanceMatrix.array as Float32Array;
      for (const i of ids) { if (on) arr.fill(0, i * 16, i * 16 + 16); else arr.set(kept.subarray(i * 16, i * 16 + 16), i * 16); }
      im.instanceMatrix.needsUpdate = true;
    },
    dispose() { geo.dispose(); mat.dispose(); },
  };
}
