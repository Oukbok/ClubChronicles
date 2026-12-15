// Testseite „Moderne Arena am Abend“ in Fotoqualität (src/stadium3d/hifi/arenaProbe.ts): Dämmerung, Flutlicht,
// Lichtband, Stadt im Hintergrund. Aufruf über tests/arena-probe-shots.mjs.
import {
  ACESFilmicToneMapping, BackSide, BoxGeometry, CanvasTexture, Color, DirectionalLight, FogExp2, HalfFloatType, HemisphereLight,
  InstancedMesh, Mesh, MeshBasicMaterial, MeshStandardMaterial, Object3D, PCFShadowMap, PerspectiveCamera, PlaneGeometry, PointLight,
  RepeatWrapping, Scene, SphereGeometry, SpotLight, SRGBColorSpace, Vector2, WebGLRenderTarget, WebGLRenderer,
} from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { buildArenaProbe, sup } from '../src/stadium3d/hifi/arenaProbe';

const w = window as unknown as Record<string, unknown>;
const canvas = document.getElementById('cv') as HTMLCanvasElement;
const renderer = new WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(innerWidth, innerHeight, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = PCFShadowMap;
renderer.toneMapping = ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
const scene = new Scene();
scene.fog = new FogExp2('#5d6178', 0.0007);
// Himmel: Abendrot am Horizont, oben tiefes Blau
const sky = document.createElement('canvas'); sky.width = 16; sky.height = 512;
const sg = sky.getContext('2d')!, gr = sg.createLinearGradient(0, 0, 0, 512);
gr.addColorStop(0, '#1d2a4a'); gr.addColorStop(0.32, '#3c4a72'); gr.addColorStop(0.44, '#8a7895'); gr.addColorStop(0.49, '#e39a6a'); gr.addColorStop(0.5, '#f2b27a'); gr.addColorStop(0.53, '#4a4652'); gr.addColorStop(1, '#2a2a30');
sg.fillStyle = gr; sg.fillRect(0, 0, 16, 512);
const skyTex = new CanvasTexture(sky); skyTex.colorSpace = SRGBColorSpace;
scene.add(new Mesh(new SphereGeometry(1800, 32, 16), new MeshBasicMaterial({ map: skyTex, side: BackSide, fog: false })));
scene.add(new HemisphereLight('#5d6f9e', '#2b2723', 0.9));
const dusk = new DirectionalLight('#ffb27a', 0.9); dusk.position.set(-300, 60, -500); scene.add(dusk);
// Flutlicht: Strahler vom Innenrand des Dachs aufs Feld (einer mit Schatten)
const arena = buildArenaProbe();
scene.add(arena.group);
arena.floodPoints.forEach((pt, i) => {
  const s = new SpotLight('#fff6e6', 5500, 260, 0.75, 0.6, 2);
  s.position.set(...pt); s.target.position.set(pt[0] * 0.2, 0, pt[2] * 0.2);
  if (i === 0) { s.castShadow = true; s.shadow.mapSize.set(2048, 2048); s.shadow.bias = -0.0005; }
  scene.add(s, s.target);
});
// Licht der Promenade: warme Punktlichter rundum unter der Fassade
for (let k = 0; k < 12; k++) {
  const [x, z] = sup(112, 94, (k / 12) * Math.PI * 2);
  const l = new PointLight('#ffc98a', 120, 50, 2); l.position.set(x, 9, z); scene.add(l);
}
// Boden und Stadt: Straßen dunkel, Häuser mit Fenstern im Umkreis
const ground = new Mesh(new PlaneGeometry(4000, 4000).rotateX(-Math.PI / 2), new MeshStandardMaterial({ color: '#2f3130', roughness: 1 }));
ground.receiveShadow = true; scene.add(ground);
const win = document.createElement('canvas'); win.width = 64; win.height = 64;
const wg = win.getContext('2d')!; wg.fillStyle = '#1c1d22'; wg.fillRect(0, 0, 64, 64);
let seed = 3; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
for (let y = 2; y < 64; y += 8) for (let x = 2; x < 64; x += 8) { wg.fillStyle = rnd() < 0.35 ? `hsl(38,80%,${55 + rnd() * 25}%)` : '#26282e'; wg.fillRect(x, y, 5, 5); }
const winTex = new CanvasTexture(win); winTex.wrapS = winTex.wrapT = RepeatWrapping; winTex.colorSpace = SRGBColorSpace;
const houses = new InstancedMesh(new BoxGeometry(1, 1, 1), new MeshStandardMaterial({ color: '#5a5d66', emissive: new Color('#ffffff'), emissiveMap: winTex, emissiveIntensity: 0.9, map: winTex }), 1400);
const o = new Object3D();
for (let i = 0; i < 1400; i++) {
  const a = rnd() * Math.PI * 2, d = 330 + rnd() ** 0.7 * 1100;
  const h = 6 + rnd() ** 4 * (d > 700 ? 60 : 22);
  o.position.set(Math.cos(a) * d, h / 2, Math.sin(a) * d); o.scale.set(14 + rnd() * 30, h, 12 + rnd() * 20); o.rotation.y = Math.round(rnd() * 4) * (Math.PI / 2) + (rnd() - 0.5) * 0.3; o.updateMatrix();
  houses.setMatrixAt(i, o.matrix);
}
scene.add(houses);
// Straßenlaternen als kleine leuchtende Punkte entlang zweier Straßen
const lampGeo = new SphereGeometry(0.6, 6, 4), lampMat = new MeshBasicMaterial({ color: '#ffd59a' });
const lamps = new InstancedMesh(lampGeo, lampMat, 240);
for (let i = 0; i < 240; i++) { const t = (i % 120) / 120, side = i < 120 ? 1 : -1; o.position.set(-600 + t * 1200, 7, side * 150 + (i % 2) * 18); o.scale.set(1, 1, 1); o.rotation.y = 0; o.updateMatrix(); lamps.setMatrixAt(i, o.matrix); }
scene.add(lamps);

const camera = new PerspectiveCamera(35, innerWidth / innerHeight, 1, 4000);
const composer = new EffectComposer(renderer, new WebGLRenderTarget(innerWidth, innerHeight, { samples: 4, type: HalfFloatType }));
composer.addPass(new RenderPass(scene, camera));
composer.addPass(new UnrealBloomPass(new Vector2(innerWidth, innerHeight), 0.7, 0.6, 0.85));
composer.addPass(new OutputPass());
w.show = (cam: [number, number, number], look: [number, number, number], fov = 35) => {
  camera.fov = fov; camera.position.set(...cam); camera.lookAt(...look); camera.updateProjectionMatrix();
  const t0 = performance.now();
  composer.render();
  renderer.info.reset(); renderer.info.autoReset = false; renderer.render(scene, camera);
  const calls = renderer.info.render.calls, tris = renderer.info.render.triangles; renderer.info.autoReset = true;
  composer.render();
  return { ms: Math.round(performance.now() - t0), calls, tris, arenaTris: arena.triangles };
};
w.ready = true;
