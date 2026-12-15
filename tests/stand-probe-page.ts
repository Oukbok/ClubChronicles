// Testseite der Probe-Tribüne in Fotoqualität (src/stadium3d/hifi): eine Tribüne je Ausbaustufe im Studio-Licht
// wie auf Pascals Vorlage. Aufruf über tests/stand-probe-shots.mjs.
import {
  ACESFilmicToneMapping, Color, DirectionalLight, HalfFloatType, Mesh, PCFShadowMap, PerspectiveCamera, PlaneGeometry,
  PMREMGenerator, Scene, ShadowMaterial, Vector2, WebGLRenderTarget, WebGLRenderer, HemisphereLight,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { makeMaterials } from '../src/stadium3d/hifi/pbr';
import { buildStandProbe, type StandProbe } from '../src/stadium3d/hifi/standProbe';
import { SEAT_TRIS } from '../src/stadium3d/hifi/seatShell';

const w = window as unknown as Record<string, unknown>;
const canvas = document.getElementById('cv') as HTMLCanvasElement;
const renderer = new WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.setSize(innerWidth, innerHeight, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = PCFShadowMap;
renderer.toneMapping = ACESFilmicToneMapping; renderer.toneMappingExposure = 0.82;
const scene = new Scene();
scene.background = new Color('#e9eaeb');
const pm = new PMREMGenerator(renderer);
scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.42;
scene.add(new HemisphereLight('#f4f6fa', '#9a9c9e', 0.35));
const sun = new DirectionalLight('#fff4e6', 3.6);
sun.position.set(-16, 26, 5); sun.target.position.set(0, 2, -4);
sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.radius = 6; sun.shadow.blurSamples = 16;
Object.assign(sun.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, near: 1, far: 80 });
sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02;
scene.add(sun, sun.target);
const ground = new Mesh(new PlaneGeometry(200, 200).rotateX(-Math.PI / 2), new ShadowMaterial({ opacity: 0.28 }));
ground.receiveShadow = true; scene.add(ground);
const camera = new PerspectiveCamera(30, innerWidth / innerHeight, 0.1, 500);
const composer = new EffectComposer(renderer, new WebGLRenderTarget(innerWidth, innerHeight, { samples: 4, type: HalfFloatType }));
composer.addPass(new RenderPass(scene, camera));
const ao = new GTAOPass(scene, camera, innerWidth, innerHeight);
ao.updateGtaoMaterial({ radius: 1.6, distanceExponent: 1.4, thickness: 1.0, scale: 1.0, samples: 16 });
ao.blendIntensity = 1.0;
composer.addPass(ao);
composer.addPass(new OutputPass());
void Vector2;

const mats = makeMaterials('#1b3470');
let current: StandProbe | null = null;
w.show = (stage: 0 | 1 | 2, cam: [number, number, number], look: [number, number, number], fov = 30) => {
  if (current) scene.remove(current.group);
  current = buildStandProbe(stage, mats);
  scene.add(current.group);
  camera.fov = fov; camera.position.set(...cam); camera.lookAt(...look); camera.updateProjectionMatrix();
  current.setSeatLod(camera.position.distanceTo(current.group.position));
  const t0 = performance.now();
  composer.render();
  renderer.info.reset();
  renderer.info.autoReset = false;
  renderer.render(scene, camera);
  const calls = renderer.info.render.calls, tris = renderer.info.render.triangles;
  renderer.info.autoReset = true;
  composer.render();
  return { ms: Math.round(performance.now() - t0), calls, tris, seats: current.seats, built: current.triangles, seatTris: SEAT_TRIS };
};
w.ready = true;
