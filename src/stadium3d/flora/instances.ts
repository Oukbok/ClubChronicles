// =============================================================================
// STADION IN 3D – PFLANZEN ZEICHNEN. Bäume, Sträucher und Heckenstücke werden
// beim Bauen nur gemerkt (plants.ts) und hier je Art als InstancedMesh
// gezeichnet: viele Bäume, wenige Zeichenaufrufe. Laub weich schattiert,
// Eigenschatten aus den Ecken-Farben, Farbe je Pflanze leicht verschieden,
// Jahreszeit (Herbstlaub, kahle Laubbäume), Wind (sanftes Wiegen der Kronen)
// und Schnee auf den Oberseiten. Ohne DOM; Texturen hängt viewer.ts an
// (flora/textures.ts).
// =============================================================================
import { Color, DoubleSide, FrontSide, Group, InstancedMesh, Matrix4, MeshStandardMaterial, Quaternion, Vector3, type BufferGeometry } from 'three';
import { bushGeometry, hedgeGeometry, treeGeometry, type TreeGeo } from './geometry';
import { SPECIES, type Climate, type Season, type TreeId } from './species';

/** Eine Pflanze in Spiel-Koordinaten (x, y Boden, z oben). */
export type PlantInst =
  | { kind: 'tree'; id: TreeId; x: number; y: number; z: number; h: number; rot: number; v: number; tint: number }
  | { kind: 'bush'; x: number; y: number; z: number; r: number; rz: number; rot: number; v: number; color: string }
  | { kind: 'hedge'; x: number; y: number; z: number; len: number; wid: number; hgt: number; rot: number; color: string };

export interface FloraContext { climate: Climate; season: Season; year: number; hi: boolean; /** fester Zufall je Stadt (Alleebaum) */ seed: number }
let ctx: FloraContext = { climate: 'temperate', season: 'summer', year: 2000, hi: true, seed: 0 };
/** Gilt für alles, was danach gebaut wird (build.ts setzt es je Stadion). */
export const setFloraContext = (c: Partial<FloraContext>) => { ctx = { ...ctx, ...c }; };
export const floraContext = () => ctx;

// ---- Materialien (einmal, für alle Ansichten) --------------------------------
const uni = { uTime: { value: 0 }, uWind: { value: 0.6 }, uSnow: { value: 0 } };
/** Wind (0 = still, 1 = stürmisch) und Zeit in Sekunden; viewer.ts stellt sie je Bild. */
export function floraWeather(time: number, wind: number, snow: number) { uni.uTime.value = time; uni.uWind.value = wind; uni.uSnow.value = snow; }

function sway(m: MeshStandardMaterial, snowy: boolean) {
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uni);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime; uniform float uWind;\nvarying float vUp;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
#ifdef USE_INSTANCING
  vec3 ip = instanceMatrix[3].xyz;
  float ph = ip.x * 0.071 + ip.z * 0.053;
  float bend = max(0.0, position.y - 2.0) * 0.004 * (0.35 + uWind);
  transformed.x += sin(uTime * 1.1 + ph) * bend * position.y * 0.15 + sin(uTime * 3.7 + ph * 3.0 + position.y) * bend * 0.25;
  transformed.z += cos(uTime * 0.9 + ph * 1.3) * bend * position.y * 0.1;
#endif`)
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nvUp = objectNormal.y;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uSnow;\nvarying float vUp;')
      .replace('#include <color_fragment>', snowy
        ? '#include <color_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.93, 0.95, 0.98), uSnow * smoothstep(0.25, 0.85, vUp));'
        : '#include <color_fragment>');
  };
  m.customProgramCacheKey = () => (snowy ? 'flora-snow' : 'flora');
}
const make = (rough: number, double: boolean, alphaTest = 0) => {
  const m = new MeshStandardMaterial({ color: '#ffffff', vertexColors: true, roughness: rough, metalness: 0, side: double ? DoubleSide : FrontSide, alphaTest });
  sway(m, true);
  return m;
};
/** Laub, Rinde, Blüten, Hecken – geteilt von allen Stadien (nicht mit dem Modell entsorgen). */
export const FLORA_MATS = { leaves: make(0.82, true), cards: make(0.8, true, 0.45), wood: make(0.9, false), bloom: make(0.7, true), hedge: make(0.86, false) };
for (const m of Object.values(FLORA_MATS)) m.userData.flora = true;

// ---- Formen (zwischengespeichert je Art, Variante und Stufe) -----------------
const geoCache = new Map<string, TreeGeo | BufferGeometry>();
function cached<T extends TreeGeo | BufferGeometry>(key: string, make: () => T): T {
  let g = geoCache.get(key) as T | undefined;
  if (!g) { g = make(); geoCache.set(key, g); }
  return g;
}
const treeGeo = (id: TreeId, v: number, hi: boolean, tiny = false) => cached(`t:${id}:${v}:${hi}:${tiny}`, () => treeGeometry(id, v, hi, tiny));
const bushGeo = (v: number, hi: boolean, far = false) => cached(`b:${v}:${hi}:${far}`, () => bushGeometry(v, hi, far));
const hedgeGeo = (hi: boolean) => cached(`h:${hi}`, () => hedgeGeometry(hi));

/** Laubfarbe einer Art in der Jahreszeit; `null` = kahl (Winter). */
export function leafColor(id: TreeId, season: Season): string | null {
  const sp = SPECIES[id];
  if (season === 'winter' && !sp.evergreen) return null;
  if (season === 'autumn' && sp.autumn) return sp.autumn;
  if (season === 'spring' && sp.spring) return sp.spring;
  return sp.leaf;
}

const tmp = { m: new Matrix4(), q: new Quaternion(), p: new Vector3(), s: new Vector3(), c: new Color(), up: new Vector3(0, 1, 0) };
function batch(geo: BufferGeometry, mat: MeshStandardMaterial, n: number, set: (i: number, m: Matrix4, c: Color) => void, shadow = true): InstancedMesh {
  const mesh = new InstancedMesh(geo, mat, n);
  for (let i = 0; i < n; i++) { set(i, tmp.m, tmp.c); mesh.setMatrixAt(i, tmp.m); mesh.setColorAt(i, tmp.c); }
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.castShadow = shadow; mesh.receiveShadow = true;
  mesh.userData.flora = true;
  // Pflanzen fangen keine Klicks ab (Grundstücke und Plätze bleiben anklickbar, Strahltest bleibt schnell)
  mesh.raycast = () => {};
  // Hülle über alle Instanzen (three rechnet sie aus den Matrizen): Kamera und Sonnenschatten lassen weg, was sie nicht sehen
  mesh.computeBoundingSphere();
  return mesh;
}
/** Ton je Pflanze: kleine Unterschiede in Helligkeit und Gelb-Grün. */
function vary(c: Color, base: string, t: number) {
  c.set(base);
  const k = 0.88 + t * 0.24;
  c.r *= k * (0.96 + t * 0.08); c.g *= k; c.b *= k * (1.04 - t * 0.08);
  // etwas Richtung Grau: echtes Laub ist weniger satt als die Grundfarbe, sonst wirkt es wie Plastik
  const l = (c.r + c.g + c.b) / 3;
  c.r += (l - c.r) * 0.18; c.g += (l - c.g) * 0.18; c.b += (l - c.b) * 0.18;
  return c;
}

/**
 * Entfernungsstufen ab der Stadionmitte (Ruckeln 15.12.2026: die Gärten der Nachbarschaft brachten 18.000 Sträucher und
 * Heckenstücke, 30 Mio. Dreiecke je Bild). Bis NEAR volle Form mit Schatten, bis FAR einfache Form ohne Schatten, dahinter
 * die einfachste (ein Ballen, ein Kasten). Auf den Vorplatz und ins Stadionumfeld kommt man nah heran, auf die Gärten nicht.
 */
export const NEAR = 190, FAR = 330;
const tier = (x: number, y: number) => { const d = Math.hypot(x, y); return d < NEAR ? 'n' : d < FAR ? 'm' : 'f'; };
/** Zeichnet die gemerkten Pflanzen eines Bauteils (eine Gruppe mit wenigen InstancedMeshes). */
export function buildFlora(list: PlantInst[], c: FloraContext = ctx): Group {
  const it = buildFloraSteps(list, c);
  let r = it.next();
  while (!r.done) r = it.next();
  return r.value;
}

/** Wie `buildFlora`, hält aber nach jeder Baumart, Strauch- und Heckenstufe an (`yield`), damit der Aufbau in Etappen
 *  (build.ts `buildStadiumSteps`) kein Einzelstück von mehreren hundert Millisekunden hat. Der Pflanzen-Kontext wird
 *  vorher festgehalten (`c`), dazwischen gebaute andere Modelle ändern ihn nicht. */
export function* buildFloraSteps(list: PlantInst[], c: FloraContext = ctx): Generator<void, Group, void> {
  c = { ...c };
  const g = new Group();
  g.userData.flora = true;
  const trees = new Map<string, Extract<PlantInst, { kind: 'tree' }>[]>(), bushes = new Map<string, Extract<PlantInst, { kind: 'bush' }>[]>(), hedges = new Map<string, Extract<PlantInst, { kind: 'hedge' }>[]>();
  for (const p of list) {
    if (p.kind === 'tree') { const k = `${p.id}:${p.v}:${tier(p.x, p.y)}`; let a = trees.get(k); if (!a) trees.set(k, (a = [])); a.push(p); }
    else if (p.kind === 'bush') { const k = `${p.v}:${tier(p.x, p.y)}`; let a = bushes.get(k); if (!a) bushes.set(k, (a = [])); a.push(p); }
    else { const k = tier(p.x, p.y); let a = hedges.get(k); if (!a) hedges.set(k, (a = [])); a.push(p); }
  }
  for (const [k, ps] of trees) {
    const n0 = g.children.length;
    const [id, v, t] = k.split(':') as [TreeId, string, string], sp = SPECIES[id], geo = treeGeo(id, Number(v), c.hi && t === 'n', t === 'f'), sh = t === 'n';
    const place = (p: (typeof ps)[number], m: Matrix4) => {
      const s = p.h / sp.height;
      tmp.q.setFromAxisAngle(tmp.up, p.rot); tmp.p.set(p.x, p.z, p.y); tmp.s.set(s, s, s);
      m.compose(tmp.p, tmp.q, tmp.s);
    };
    g.add(batch(geo.wood, FLORA_MATS.wood, ps.length, (i, m, col) => { place(ps[i], m); vary(col, sp.bark, ps[i].tint * 0.6 + 0.2); }, sh));
    const leaf = leafColor(id, c.season);
    if (leaf) g.add(batch(geo.leaves, FLORA_MATS.leaves, ps.length, (i, m, col) => {
      place(ps[i], m);
      // im Herbst färbt sich nicht jeder Baum gleich schnell
      if (c.season === 'autumn' && sp.autumn && ps[i].tint < 0.35) vary(col, sp.leaf, ps[i].tint * 2.5).lerp(new Color(sp.autumn), 0.45); else vary(col, leaf, ps[i].tint);
    }, sh));
    if (leaf && geo.cards) g.add(batch(geo.cards, FLORA_MATS.cards, ps.length, (i, m, col) => {
      place(ps[i], m);
      if (c.season === 'autumn' && sp.autumn && ps[i].tint < 0.35) vary(col, sp.leaf, ps[i].tint * 2.5).lerp(new Color(sp.autumn), 0.45); else vary(col, leaf, ps[i].tint);
    }, false));
    if (geo.bloom && sp.bloom && (c.season === 'spring' || (id === 'jacaranda' && c.season !== 'winter'))) g.add(batch(geo.bloom, FLORA_MATS.bloom, ps.length, (i, m, col) => { place(ps[i], m); vary(col, sp.bloom!, ps[i].tint); }, false));
    for (let i = n0; i < g.children.length; i++) g.children[i].name = `tree:${k}:${i - n0}`;
    yield;
  }
  for (const [k, ps] of bushes) { const [v, t] = k.split(':'); g.add(batch(bushGeo(Number(v), c.hi && t === 'n', t === 'f'), FLORA_MATS.leaves, ps.length, (i, m, col) => {
    const p = ps[i];
    tmp.q.setFromAxisAngle(tmp.up, p.rot); tmp.p.set(p.x, p.z, p.y); tmp.s.set(p.r, p.rz, p.r);
    m.compose(tmp.p, tmp.q, tmp.s); vary(col, p.color, ((p.x * 0.37 + p.y * 0.71) % 1 + 1) % 1);
  }, t === 'n')); yield; }
  for (const [t, hs] of hedges) g.add(batch(hedgeGeo(c.hi && t === 'n'), FLORA_MATS.hedge, hs.length, (i, m, col) => {
    const p = hs[i];
    tmp.q.setFromAxisAngle(tmp.up, p.rot); tmp.p.set(p.x, p.z, p.y); tmp.s.set(p.len, p.hgt, p.wid);
    m.compose(tmp.p, tmp.q, tmp.s); vary(col, p.color, ((p.x * 0.13 + p.y * 0.29) % 1 + 1) % 1 * 0.5 + 0.25);
  }, t !== 'f'));
  return g;
}

/** Dreiecke der gemerkten Pflanzen (für die Zählung in build.ts). */
export function floraTriangles(list: PlantInst[], c: FloraContext = ctx): number {
  let n = 0;
  const tri = (geo: BufferGeometry) => geo.getAttribute('position').count / 3;
  for (const p of list) {
    const t = tier(p.x, p.y);
    if (p.kind === 'tree') { const geo = treeGeo(p.id, p.v, c.hi && t === 'n', t === 'f'); n += tri(geo.wood) + (leafColor(p.id, c.season) ? tri(geo.leaves) + (geo.cards ? tri(geo.cards) : 0) : 0); }
    else if (p.kind === 'bush') n += tri(bushGeo(p.v, c.hi && t === 'n', t === 'f'));
    else n += tri(hedgeGeo(c.hi && t === 'n'));
  }
  return n;
}
