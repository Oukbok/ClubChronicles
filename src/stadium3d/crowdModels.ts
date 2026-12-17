// =============================================================================
// STADION IN 3D – ZUSCHAUER ALS FERTIGE MODELLE (Wunsch Pascal 14.12.2026:
// „die Fans müssen durch ordentliche Modelle ersetzt werden“, 20 verschiedene).
// 20 Tripo-Figuren (15 stehend, 5 sitzend) mit Farbtextur; Vereinskleidung ist
// in reinem Signalrot texturiert und wird im Shader gegen die Farbe der Figur
// getauscht (Heim-, Zweit-, Gäste- oder Alltagsfarbe). Weil ein Stadion bis zu
// 130.000 Zuschauer hat, bekommen nur die der Kamera nächsten Figuren ein
// Modell (`NEAR_MAX`); alle übrigen sind Bildkarten derselben Modelle
// (crowdImpostors.ts, seit 14.12.2026 statt der schlichten Figuren aus
// crowd.ts). Bewegt sich die Kamera, wechselt die Auswahl (`CrowdLod.update`).
// =============================================================================
import { BufferGeometry, Color, InstancedBufferAttribute, InstancedMesh, Matrix4, Mesh, MeshStandardMaterial, Object3D, Vector3 } from 'three';
import type { Group, Texture, WebGLRenderer } from 'three';
import type { Fig } from './crowd';
import { FanUniforms, fanMaterial } from './fanShader';
import { bakeCrowdAtlas, bareInstanced, buildImpostors, crowdAtlas } from './crowdImpostors';

/** Art der Figur: normale Zuschauer, Kinder, Trikotträger, vermummte Ultras, VIP in Casual Schick (Wunsch Pascal 14.12.2026). */
export type CrowdKind = 'normal' | 'kid' | 'jersey' | 'ultra' | 'vip';
const def = (n: number, seat: boolean, kind: CrowdKind) => ({ name: `crowd${String(n).padStart(2, '0')}`, seat, kind });
/** Die Figuren: Datei `crowdNN.glb` in images/stadium3d/models/, sitzend ja/nein, Art. 01–20 erste Runde, 21–55 zweite Runde, 56–65 dritte, 66–115 vierte Runde (aus Vorlagebildern). */
export const CROWD_MODELS: { name: string; seat: boolean; kind: CrowdKind }[] = [
  ...Array.from({ length: 15 }, (_, i) => def(i + 1, false, i + 1 === 9 ? 'kid' : 'normal')),
  ...Array.from({ length: 5 }, (_, i) => def(i + 16, true, i + 16 === 19 ? 'kid' : 'normal')),
  // zweite Runde: VIP sitzend (Mantel), VIP stehend (Dame im Mantel), VIP sitzend (Sakko), Ultras stehend, Trikot sitzend, Trikot stehend
  ...Array.from({ length: 4 }, (_, i) => def(21 + i, true, 'vip')),
  ...Array.from({ length: 4 }, (_, i) => def(25 + i, false, 'vip')),
  ...Array.from({ length: 4 }, (_, i) => def(29 + i, true, 'vip')),
  ...Array.from({ length: 8 }, (_, i) => def(33 + i, false, 'ultra')),
  ...Array.from({ length: 3 }, (_, i) => def(41 + i, true, 'jersey')),
  ...Array.from({ length: 12 }, (_, i) => def(44 + i, false, 'jersey')),
  // dritte Runde (Pascal 14.12.2026): VIP im Pullover über dem Hemd, mit Schal
  ...[[56, false], [57, true], [58, true], [59, false], [60, false], [61, false], [62, true], [63, false], [64, true], [65, true]].map(([n, seat]) => def(n as number, seat as boolean, 'vip')),
  // vierte Runde (Pascal 14.12.2026, 50 weitere): Trikot stehend/sitzend, Alltagskleidung stehend/sitzend, Ultras, ältere Fans
  ...Array.from({ length: 14 }, (_, i) => def(66 + i, false, 'jersey')),
  ...Array.from({ length: 6 }, (_, i) => def(80 + i, true, 'jersey')),
  ...Array.from({ length: 10 }, (_, i) => def(86 + i, false, 'normal')),
  ...Array.from({ length: 8 }, (_, i) => def(96 + i, true, 'normal')),
  ...Array.from({ length: 8 }, (_, i) => def(104 + i, false, 'ultra')),
  ...Array.from({ length: 4 }, (_, i) => def(112 + i, false, 'normal')),
];
/** Anteile je Platz: Fanblock (Trikots/Vermummte aus der Fanszene, kaum Kinder), VIP-Plätze (Schick), übrige Plätze. */
export interface CrowdMix { jerseys: number; masked: number }
/** So viele Figuren nahe der Kamera bekommen ein Modell. */
export const NEAR_MAX = 3000;

interface Loaded { geo: BufferGeometry; map: Texture | null; seat: boolean; kind: CrowdKind }
const loaded = new Map<string, Loaded>();
/** Eine geladene GLB-Szene als Figur übernehmen (props.ts lädt; ein Netz mit Farbtextur, Boden 0, Blick +z). */
export function registerCrowdModel(name: string, scene: Group) {
  const d = CROWD_MODELS.find((m) => m.name === name);
  if (!d) return;
  scene.updateMatrixWorld(true);
  let mesh: Mesh | null = null;
  scene.traverse((o) => { if (!mesh && (o as Mesh).isMesh) mesh = o as Mesh; });
  if (!mesh) return;
  const m = mesh as Mesh;
  const geo = m.geometry.clone().applyMatrix4(m.matrixWorld);
  loaded.set(name, { geo, map: (m.material as MeshStandardMaterial).map ?? null, seat: d.seat, kind: d.kind });
}
export const crowdModelsReady = () => loaded.size >= 2;
/** Bildatlas für die Figuren in der Ferne einmal zeichnen (braucht den Renderer, viewer.ts ruft das vor dem Bau). */
export function bakeCrowdCards(renderer: WebGLRenderer) { if (crowdModelsReady()) bakeCrowdAtlas(renderer, loaded); }
/** Atlas in kleinen Schritten vorbacken (Stadionansicht im Leerlauf); true = fertig oder nichts zu tun. */
export function bakeCrowdCardsStep(renderer: WebGLRenderer, budget: number) { return !crowdModelsReady() || !!bakeCrowdAtlas(renderer, loaded, budget); }

/** Signalrot in der Textur gegen die Farbe der Instanz tauschen; Helligkeit der Textur bleibt als Faltenwurf. */
const SWAP_TO = (target: string) => /* glsl */ `
  {
    vec3 t = diffuseColor.rgb;
    // linear: Signalrot ≈ (0.6, 0.01, 0.01), Haut ≈ (0.75, 0.41, 0.26). Maß ist der Rotanteil; Haut hat deutlich mehr Grün als Blau,
    // Rot und seine Ränder (rosa, dunkelrot) haben Grün ≈ Blau – so greifen auch die Kanten, ohne Gesichter einzufärben
    float sat = (t.r - max(t.g, t.b)) / max(t.r, 0.001);
    float warm = (t.g - t.b) / max(t.r, 0.001);
    float key = smoothstep(0.38, 0.62, sat) * (1.0 - smoothstep(0.07, 0.16, warm)) * smoothstep(0.01, 0.04, t.r);
    float shade = clamp(t.r / 0.5, 0.3, 1.3);
    diffuseColor.rgb = mix(t, ${target} * shade, key);
  }
`;
const SWAP = `
#if defined( USE_COLOR ) || defined( USE_INSTANCING_COLOR )
${SWAP_TO('vColor.rgb')}
#endif
`;
/** Kopie eines Requisiten-Materials (Trommel, Podest, Vorsänger): Signalrot der Textur wird zur festen Vereinsfarbe. */
export function clubKeyMaterial(base: MeshStandardMaterial, color: string) {
  const m = base.clone();
  const c = new Color(color);
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uClub = { value: c };
    sh.fragmentShader = 'uniform vec3 uClub;\n' + sh.fragmentShader.replace('#include <color_fragment>', SWAP_TO('uClub'));
  };
  m.customProgramCacheKey = () => 'club-key';
  return m;
}
function modelMaterial(map: Texture | null, u?: FanUniforms) {
  const m = new MeshStandardMaterial({ map, roughness: 0.85, metalness: 0 });
  if (u) fanMaterial(m, u, 'body');
  const prev = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => {
    prev.call(m, sh, r);
    sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', SWAP);
  };
  m.customProgramCacheKey = () => `crowd-model-${u ? 'anim' : 'still'}`;
  return m;
}

export interface CrowdLod {
  meshes: InstancedMesh[];
  /** Alle übrigen Figuren als Bildkarten der Modelle (fehlt, solange der Atlas nicht gezeichnet ist). */
  far?: Group;
  /** Auswahl für die Kamera neu treffen; true = es hat sich etwas geändert (neu zeichnen). */
  update(cam: Vector3, force?: boolean): boolean;
  dispose(): void;
}

/**
 * Nahe Figuren als Modelle. `hide(i, on)` blendet die schlichte Figur `i` aus crowd.ts aus oder wieder ein.
 * Figuren werden fest einem Modell zugeordnet (Zufall je Platz), stehend/sitzend passend zur Tribüne.
 */
export function crowdLod(figs: Fig[], hide: (ids: number[], on: boolean) => void, u?: FanUniforms, mix: CrowdMix = { jerseys: 0.3, masked: 0 }): CrowdLod | null {
  if (!crowdModelsReady() || !figs.length) return null;
  const h = (x: number, y: number) => { const v = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453; return v - Math.floor(v); };
  const entries = [...loaded.entries()], names = [...loaded.keys()];
  const of = (seat: boolean, kind: CrowdKind) => entries.filter(([, l]) => l.seat === seat && l.kind === kind);
  /** Art nach Platz: VIP-Plätze schick, Fanblock nach Fanszene, sonst gemischt; fehlt ein Modell, die nächste passende Art. */
  const kindOf = (f: Fig, r: number): CrowdKind => {
    if (f.vip) return r < 0.6 ? 'vip' : 'normal';
    if (f.side > 0) return r < mix.masked ? 'ultra' : r < mix.masked + mix.jerseys ? 'jersey' : r < mix.masked + mix.jerseys + 0.02 ? 'kid' : 'normal';
    const j = mix.jerseys * 0.35;
    return r < j ? 'jersey' : r < j + 0.06 ? 'kid' : r < j + 0.1 ? 'vip' : 'normal';
  };
  const pool = (f: Fig) => {
    const k = kindOf(f, h(f.y * 1.7, f.x * 0.3)), seat = !f.stand;
    for (const c of [k, k === 'ultra' ? 'jersey' : 'normal', 'normal'] as CrowdKind[]) { const p = of(seat, c); if (p.length) return p; }
    const any = entries.filter(([, l]) => l.seat === seat);
    return any.length ? any : entries;
  };
  const which = figs.map((f) => { const p = pool(f); return names.indexOf(p[Math.floor(h(f.x, f.y) * p.length) % p.length][0]); });
  const meshes = names.map((n) => {
    const l = loaded.get(n)!;
    const im = bareInstanced(l.geo, modelMaterial(l.map, u), Math.min(NEAR_MAX, figs.length));
    im.count = 0; im.frustumCulled = false; im.castShadow = false; im.receiveShadow = true;
    im.raycast = () => { /* nicht anklickbar */ };
    im.instanceColor = new InstancedBufferAttribute(new Float32Array(im.instanceMatrix.count * 3), 3);
    if (u) im.geometry = im.geometry.clone(), im.geometry.setAttribute('aFan', new InstancedBufferAttribute(new Float32Array(im.instanceMatrix.count), 1));
    return im;
  });
  const cards = crowdAtlas() ? buildImpostors(figs, (i) => names[which[i]], SWAP, u) : null;
  const hideAll = (ids: number[], on: boolean) => { hide(ids, on); cards?.hide(ids, on); };
  let shown: number[] = [];
  let lastCam = new Vector3(1e9, 0, 0);
  const o = new Object3D(), col = new Color(), dist = new Float32Array(figs.length), idx = new Uint32Array(figs.length);
  const update = (cam: Vector3, force = false) => {
    if (!force && cam.distanceToSquared(lastCam) < 2.5 * 2.5) return false;
    lastCam = cam.clone();
    for (let i = 0; i < figs.length; i++) { const f = figs[i]; dist[i] = (f.x - cam.x) ** 2 + (f.z - cam.y) ** 2 + (f.y - cam.z) ** 2; idx[i] = i; }
    const pick = Array.from(idx).sort((a, b) => dist[a] - dist[b]).slice(0, Math.min(NEAR_MAX, figs.length));
    hideAll(shown, false);
    shown = pick;
    hideAll(shown, true);
    const n = meshes.map(() => 0);
    for (const i of pick) {
      const f = figs[i], k = which[i], im = meshes[k], j = n[k]++;
      // Modelle blicken nach +z (three), die Figur nach `rot`; sitzende stehen auf dem Sitz (crowd.ts hebt z schon um die Sitzhöhe)
      o.position.set(f.x, f.z - (f.stand ? 0 : 0.42), f.y); o.rotation.set(0, f.rot, 0);
      const s = 0.92 + h(f.y, f.x) * 0.16; o.scale.set(s, s, s); o.updateMatrix();
      im.setMatrixAt(j, o.matrix); im.setColorAt(j, col.set(f.col));
      const a = im.geometry.getAttribute('aFan') as InstancedBufferAttribute | undefined;
      if (a) (a.array as Float32Array)[j] = f.side;
    }
    meshes.forEach((im, k) => {
      im.count = n[k]; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
      const a = im.geometry.getAttribute('aFan'); if (a) a.needsUpdate = true;
    });
    return true;
  };
  return {
    meshes, update, far: cards?.group,
    dispose: () => { cards?.dispose(); meshes.forEach((m) => { (m.material as MeshStandardMaterial).dispose(); if (u) m.geometry.dispose(); }); },
  };
}
/** Leere Matrix (Figur ausgeblendet). */
export const HIDDEN = new Matrix4().makeScale(0, 0, 0);
