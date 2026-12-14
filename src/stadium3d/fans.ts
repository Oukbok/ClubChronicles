// =============================================================================
// STADION IN 3D – FANS UND CHOREOS (Wunsch Pascal 12/2026). Baut aus den
// Zuschauern (crowd.ts) und der Beschreibung der Kurve (engine/fanDisplay.ts):
//  • hochgehaltene Schals mit Armen, kleine Fähnchen und große Schwenkfahnen,
//  • Zaunfahnen am Zaun vor der Kurve, Doppelhalter über den Köpfen,
//  • Choreos: Papptafel-Mosaik, Blockfahne über den Rang, Folienbahnen,
//  • Bengalos, Rauch und Papierschnipsel (fanFx.ts).
// Alles als Instanz-Netze (wenige Zeichenaufrufe); Hüpfen, Wehen und Schwenken
// rechnet die Grafikkarte (fanShader.ts). `tick(t)` setzt die Zeit, `celebrate`
// löst den Torjubel der Heim- oder Gästefans aus. Auf der einfachen Grafikstufe
// entfallen Arme, Rauch und Lichter, die Zahl der Fahnen ist kleiner.
// Motive sind Farbfelder ohne Schrift (keine echten Gruppen, keine Wappen).
// =============================================================================
import { BoxGeometry, BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Group, InstancedMesh, Mesh, MeshStandardMaterial, Object3D, PlaneGeometry, Texture } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { FanDisplay } from '../engine/fanDisplay';
import type { BlockId, StadiumBlock } from '../types';
import type { Fig } from './crowd';
import { FanUniforms, fanMaterial, fanUniforms, setFanSide } from './fanShader';
import { BANNER_MOTIFS, Motif, bannerAtlas, motifAt, motifTexture, scarfTexture } from './fanTextures';
import { buildFx, FxHandle } from './fanFx';
import { Dim, Profile, TREAD, frameOf, lengthOf, pointAt } from './layout';
import type { Prop } from './acc';
import { available } from './props';

export interface FansInput {
  display: FanDisplay;
  home: string; alt?: string;
  /** Farben der Gäste (Hauptfarbe, Zweitfarbe). */
  away?: string; awayAlt?: string;
  /** Blöcke der Heimkurve und des Gästeblocks in der Reihenfolge entlang der Tribüne. */
  fanBlocks: BlockId[]; awayBlocks?: BlockId[];
}
export interface FansModel {
  group: Group; triangles: number;
  /** Fertige Modelle (props.ts): Vorsänger-Podest mit Vorsänger, Trommeln – nur wenn geladen. */
  props: Prop[];
  /** Zähler für Tests und Anzeige. */
  counts: { scarves: number; flags: number; swing: number; banners: number; doubles: number; cards: number; sheets: number; flares: number; drums: number; capo: number };
  uniforms: FanUniforms;
  tick(t: number): void;
  celebrate(side: 1 | 2, t?: number): void;
  /** Arme und Schal einer Figur aus- oder einblenden (die Figur steht gerade als fertiges Modell da, crowdModels.ts). */
  hideFigs(list: Fig[], on: boolean): void;
  /** Kastenarme der schlichten Figuren zeigen oder ganz ausblenden (die Bildkarten haben eigene Arme). */
  simpleArms(on: boolean): void;
  dispose(): void;
}

/** Drehung der fertigen Modelle (Vorderseite nach Aufbereitung entlang x): Podest mit der Leiter zum Feld, Vorsänger schaut zur Kurve. */
/** Podest (Tripo, 1,4 m breit, Leiter hinten): Deckhöhe, auf der der Vorsänger steht. */
const PODIUM_TURN = Math.PI / 2, CAPO_TURN = -Math.PI / 2, CAPO_DECK = 1.25;
const h1 = (a: number, b: number, c = 0) => { const x = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return x - Math.floor(x); };
const o = new Object3D();
const place = (f: Fig, lift: number, side = 0, fwd = 0) => {
  // Spiel-Koordinaten (x, y, z oben) → three (x, z, y); lokales +z schaut aufs Feld
  const cx = Math.sin(f.rot), cz = Math.cos(f.rot);
  o.position.set(f.x + Math.cos(f.rot) * side + cx * fwd, f.z + f.hgt + lift, f.y - Math.sin(f.rot) * side + cz * fwd);
  o.rotation.set(0, f.rot, 0); o.scale.set(1, 1, 1); o.updateMatrix();
  return o.matrix;
};

/** Arme nach oben (Schulter = Ursprung) und ein Querbalken darüber (Schal oder Tafel). */
function armsGeometry(): BufferGeometry {
  const a = new BoxGeometry(0.08, 0.58, 0.08); a.translate(0, 0.27, 0);
  const l = a.clone().rotateZ(0.32).translate(-0.17, -0.05, 0.02), r = a.rotateZ(-0.32).translate(0.17, -0.05, 0.02);
  return mergeGeometries([l, r])!;
}

/** Schal über dem Kopf: schmales Band zwischen den Händen, an beiden Händen hängen die Enden herab
 *  (vorher ein breiter Kasten, sah von Weitem aus wie eine Tafel – Pascal 14.12.2026). */
function scarfGeometry(): BufferGeometry {
  const band = new PlaneGeometry(0.86, 0.1); band.translate(0, 0.52, 0.04);
  const end = (x: number) => { const g = new PlaneGeometry(0.42, 0.1); g.rotateZ(Math.PI / 2); g.translate(x, 0.31, 0.05); return g; };
  return mergeGeometries([band, end(-0.4), end(0.4)])!;
}

function instanced(geo: BufferGeometry, mat: MeshStandardMaterial, mats: number[][], sides: number[], colors?: string[]): InstancedMesh {
  const m = new InstancedMesh(geo, mat, mats.length);
  const c = new Color();
  mats.forEach((e, i) => { m.instanceMatrix.array.set(e, i * 16); if (colors) m.setColorAt(i, c.set(colors[i])); });
  m.instanceMatrix.needsUpdate = true;
  if (m.instanceColor) m.instanceColor.needsUpdate = true;
  setFanSide(m, sides);
  m.frustumCulled = false; m.raycast = () => { /* nicht anklickbar */ };
  return m;
}

export function buildFans(dim: Dim, blocks: StadiumBlock[], profiles: Record<string, Profile>, figs: Fig[], inp: FansInput, high: boolean, u: FanUniforms = fanUniforms()): FansModel {
  const d = inp.display, group = new Group(), textures: Texture[] = [], mats: MeshStandardMaterial[] = [];
  group.userData.crowd = true;
  const alt = inp.alt ?? '#f1f1ec', away = inp.away ?? '#2f6fb5', awayAlt = inp.awayAlt ?? '#f1f1ec';
  const counts = { scarves: 0, flags: 0, swing: 0, banners: 0, doubles: 0, cards: 0, sheets: 0, flares: 0, drums: 0, capo: 0 };
  let triangles = 0;
  const mat = (o: ConstructorParameters<typeof MeshStandardMaterial>[0], kind: 'body' | 'cloth' | 'swing' = 'body', anim = true) => {
    const m = new MeshStandardMaterial({ roughness: 0.85, ...o }); mats.push(m); if (o?.map) textures.push(o.map);
    return anim ? fanMaterial(m, u, kind) : m;
  };
  const fanIdx = (b: BlockId) => inp.fanBlocks.indexOf(b);
  const uOf = (f: Fig) => (fanIdx(f.block) + f.t) / Math.max(1, inp.fanBlocks.length);
  const homeFans = figs.filter((f) => f.side === 1), awayFans = figs.filter((f) => f.side === 2);
  const sheet = d.tifo === 'sheet' || d.tifo === 'streamers';

  // --- Choreo: Papptafel-Mosaik (jeder in der Kurve hält eine Tafel in der Farbe seines Platzes) ----------------
  const holders: { f: Fig; kind: 'scarf' | 'card' }[] = [];
  let armsMesh: InstancedMesh | null = null;
  if (d.tifo === 'mosaic') for (const f of homeFans) holders.push({ f, kind: 'card' });
  // --- Schals (nicht unter einer Blockfahne; Gäste nach `away`, übrige Ränge selten) ------------------------------
  for (const f of figs) {
    if (f.side === 1 && (d.tifo === 'mosaic' || sheet)) continue;
    const share = f.side === 1 ? d.scarves : f.side === 2 ? d.scarves * d.away : d.scarves * 0.12;
    if (h1(f.x, f.y, 3) < share) holders.push({ f, kind: 'scarf' });
  }
  // Arme/Schal je Figur merken, damit fertige Modelle sie ausblenden können
  const slots = new Map<Fig, [InstancedMesh, number][]>(), kept = new Map<InstancedMesh, Float32Array>();
  const reg = (m: InstancedMesh, list: Fig[]) => { kept.set(m, (m.instanceMatrix.array as Float32Array).slice()); list.forEach((f, i) => { const e = slots.get(f); if (e) e.push([m, i]); else slots.set(f, [[m, i]]); }); };
  if (holders.length) {
    const arms = instanced(armsGeometry(), mat({ roughness: 0.9 }), holders.map((h) => place(h.f, -0.08).toArray()), holders.map((h) => h.f.side), holders.map((h) => h.f.col));
    if (high) { group.add(arms); triangles += holders.length * 24; reg(arms, holders.map((h) => h.f)); armsMesh = arms; }
    else arms.dispose();
    const scarves = holders.filter((h) => h.kind === 'scarf');
    for (const [side, home, sec] of [[1, inp.home, alt], [2, away, awayAlt], [0, inp.home, alt]] as const) {
      const list = scarves.filter((h) => h.f.side === side);
      if (!list.length) continue;
      const sm = instanced(scarfGeometry(), mat({ map: scarfTexture(d.scarfKind, home, sec), side: DoubleSide }), list.map((h) => place(h.f, 0).toArray()), list.map((h) => h.f.side));
      group.add(sm); reg(sm, list.map((h) => h.f));
      counts.scarves += list.length; triangles += list.length * 6;
    }
    const cards = holders.filter((h) => h.kind === 'card');
    if (cards.length) {
      const geo = new PlaneGeometry(0.62, 0.48); geo.translate(0, 0.5, 0.05);
      const P = [inp.home, alt, '#f2f0ea'];
      const motif = d.tifoPattern as Motif;
      group.add(instanced(geo, mat({ side: DoubleSide, roughness: 0.7 }), cards.map((h) => place(h.f, 0).toArray()), cards.map(() => 1), cards.map((h) => P[motifAt(motif, uOf(h.f), h.f.rf)])));
      counts.cards = cards.length; triangles += cards.length * 2;
    }
  }

  // --- Fahnen: Stange + wehendes Tuch; große Schwenkfahnen und kleine Fähnchen ---------------------------------------
  const flagSet = (list: Fig[], big: boolean, home: string, sec: string, sideNo: number) => {
    if (!list.length) return;
    const L = big ? d.poleLength : 0.9, W = big ? 2.3 : 0.6, H = big ? 1.5 : 0.4;
    const pole = new BoxGeometry(big ? 0.045 : 0.02, L, big ? 0.045 : 0.02); pole.translate(0, L / 2, 0);
    const motifs: Motif[] = big ? ['halves', 'diagonal', 'stripes', 'quarters'] : ['halves', 'bars'];
    const at = (f: Fig) => place(f, big ? 0.05 : 0.35, 0.22, 0.05).toArray();
    group.add(instanced(pole, mat({ color: '#d9d4c8', roughness: 0.6 }, 'swing'), list.map(at), list.map(() => sideNo)));
    motifs.forEach((m, k) => {
      const sub = list.filter((_, i) => i % motifs.length === k);
      if (!sub.length) return;
      const cloth = new PlaneGeometry(W, H, big ? 10 : 4, 2); cloth.translate(W / 2 + 0.02, L - H / 2, 0);
      group.add(instanced(cloth, mat({ map: motifTexture(m, home, sec, 32, 16), side: DoubleSide, roughness: 0.95 }, 'swing'), sub.map(at), sub.map(() => sideNo)));
      triangles += sub.length * (big ? 40 : 16);
    });
    triangles += list.length * 12;
  };
  const freeHome = sheet || d.tifo === 'mosaic' ? [] : homeFans;
  const spread = (list: Fig[], n: number, salt: number) => { const out: Fig[] = []; if (n <= 0 || !list.length) return out; const step = list.length / n; for (let i = 0; i < n; i++) out.push(list[Math.min(list.length - 1, Math.floor((i + h1(i, salt)) * step))]); return out; };
  const lowK = high ? 1 : 0.5;
  const swing = spread(freeHome.filter((f) => f.rf > 0.15), Math.round(d.swingFlags * lowK), 1);
  const hand = spread(freeHome, Math.round((freeHome.length * d.flags) / 100 * lowK), 2);
  flagSet(swing, true, inp.home, alt, 1); flagSet(hand, false, inp.home, alt, 1);
  const awaySwing = spread(awayFans, Math.round(d.swingFlags * 0.3 * d.away * lowK), 3);
  flagSet(awaySwing, true, away, awayAlt, 2);
  counts.swing = swing.length + awaySwing.length; counts.flags = hand.length;

  // --- Doppelhalter: zwei Stangen, Tuch dazwischen, über den Köpfen -------------------------------------------------
  const dh = spread(freeHome.filter((f) => f.rf < 0.8), d.doubles, 4);
  if (dh.length) {
    const st = new BoxGeometry(0.035, 2.3, 0.035); st.translate(0, 1.15, 0);
    const poles = mergeGeometries([st.clone().translate(-0.75, 0, 0), st.translate(0.75, 0, 0)])!;
    group.add(instanced(poles, mat({ color: '#d9d4c8' }), dh.map((f) => place(f, 0.1, 0, 0.1).toArray()), dh.map(() => 1)));
    ['ring', 'diagonal'].forEach((m, k) => {
      const sub = dh.filter((_, i) => i % 2 === k);
      if (!sub.length) return;
      const cl = new PlaneGeometry(1.5, 1.1, 3, 2); cl.translate(0, 1.75, 0.01);
      group.add(instanced(cl, mat({ map: motifTexture(m as Motif, inp.home, alt, 32, 24), side: DoubleSide }), sub.map((f) => place(f, 0.1, 0, 0.1).toArray()), sub.map(() => 1)));
    });
    counts.doubles = dh.length; triangles += dh.length * 40;
  }

  // --- Zaunfahnen am Zaun vor dem Unterrang (Heimkurve; Gäste ein paar) -----------------------------------------------
  const banners = (ids: BlockId[], n: number, home: string, sec: string) => {
    const pos: number[] = [], uv: number[] = [], idx: number[] = [];
    let made = 0;
    ids.forEach((id, bi) => {
      const prof = profiles[id], t0 = prof?.tiers[0];
      if (!t0) return;
      const len = lengthOf(dim, id, 0), per = Math.ceil(n / ids.length);
      let s = 0.02;
      for (let k = 0; k < per && s < 0.96; k++) {
        const w = Math.min(0.96 - s, (2.6 + h1(bi, k, 7) * 3.2) / len), row = Math.floor(h1(bi, k, 9) * BANNER_MOTIFS.length);
        const zt = t0.z0 + 0.02, zb = Math.max(0.15, zt - 0.85 - h1(k, bi) * 0.3), seg = 4;
        const base = pos.length / 3;
        for (let j = 0; j <= seg; j++) {
          const tt = s + (w * j) / seg, f = frameOf(dim, id, tt);
          for (const [z, v] of [[zb, 0], [zt, 1]] as const) {
            const p = pointAt(f, -0.06, z); pos.push(p[0], p[2], p[1]); uv.push(j / seg, (row + 0.06 + v * 0.88) / BANNER_MOTIFS.length);
          }
          if (j) { const a = base + (j - 1) * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
        }
        s += w + 0.4 / len + h1(k, bi, 3) * 0.04; made++;
      }
    });
    if (!made) return 0;
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const m = new Mesh(g, mat({ map: bannerAtlas(home, sec), side: DoubleSide, roughness: 0.9 }, 'body', false));
    m.raycast = () => { /* nicht anklickbar */ };
    group.add(m); triangles += idx.length / 3;
    return made;
  };
  counts.banners = banners(inp.fanBlocks, d.banners, inp.home, alt) + banners(inp.awayBlocks ?? [], Math.round(2 + d.away * 2), away, awayAlt);

  // --- Blockfahne / Folienbahnen über den Unterrang der Kurve --------------------------------------------------------
  if (sheet) {
    inp.fanBlocks.forEach((id, bi) => {
      const prof = profiles[id], t0 = prof?.tiers[0];
      if (!t0 || !blocks.some((b) => b.id === id)) return;
      const pos: number[] = [], uv: number[] = [], idx: number[] = [];
      const NU = 18, rows = t0.rows, NV = Math.max(2, Math.min(24, rows));
      const lift = (t0.seat === 'steh' ? 1.35 : 0.62) + 0.55;
      for (let i = 0; i <= NU; i++) {
        const tt = 0.01 + (0.98 * i) / NU, f = frameOf(dim, id, tt);
        for (let j = 0; j <= NV; j++) {
          const r = (rows * j) / NV, dd = t0.d0 + r * TREAD + 0.44, z = t0.z0 + r * t0.rise + lift + Math.sin(i * 1.7 + j) * 0.08;
          const p = pointAt(f, dd, z); pos.push(p[0], p[2], p[1]);
          uv.push((bi + tt) / inp.fanBlocks.length, j / NV);
          if (i && j) { const a = (i - 1) * (NV + 1) + j - 1, b = i * (NV + 1) + j - 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
        }
      }
      const g = new BufferGeometry();
      g.setAttribute('position', new Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
      const streamers = d.tifo === 'streamers';
      const tex = motifTexture(streamers ? 'stripes' : (d.tifoPattern as Motif), inp.home, alt, 128, 64, streamers);
      const m = new Mesh(g, mat({ map: tex, side: DoubleSide, roughness: streamers ? 0.35 : 0.9, metalness: streamers ? 0.25 : 0, alphaTest: 0.5, transparent: false }, 'body', false));
      m.raycast = () => { /* nicht anklickbar */ };
      group.add(m); triangles += idx.length / 3; counts.sheets++;
    });
  }

  // --- Vorsänger auf dem Podest vor der Kurve, Trommeln vorne (fertige Modelle, nur wenn geladen) ------------------
  const props: Prop[] = [];
  const used = inp.fanBlocks.filter((id) => profiles[id]?.tiers.length);
  if (d.capo && used.length && available.has('fanPodium')) {
    // Mitte der Kurve (Durchschnitt der Blockmitten), 2,2 m vor dem Zaun; Blick zur Kurve (vom Feld weg)
    const fr = used.map((id) => frameOf(dim, id, 0.5)), n = fr.length;
    const f = { x: fr.reduce((a, q) => a + q.x, 0) / n, y: fr.reduce((a, q) => a + q.y, 0) / n, nx: fr.reduce((a, q) => a + q.nx, 0) / n, ny: fr.reduce((a, q) => a + q.ny, 0) / n };
    const len = Math.hypot(f.nx, f.ny) || 1; f.nx /= len; f.ny /= len;
    const rot = Math.atan2(f.nx, f.ny), p = pointAt(f, -2.2, 0);
    props.push({ model: 'fanPodium', x: p[0], y: p[1], z: 0, rot: rot + PODIUM_TURN, paint: [inp.home, alt] });
    if (available.has('fanCapo')) props.push({ model: 'fanCapo', x: p[0], y: p[1], z: CAPO_DECK, rot: rot + CAPO_TURN, paint: [inp.home, alt] });
    counts.capo = 1;
  }
  if (d.drums && available.has('fanDrum')) {
    const front = homeFans.filter((f) => f.rf < 0.12);
    for (const f of spread(front, d.drums, 5)) {
      const cx = Math.cos(f.rot), cz = Math.sin(f.rot);
      props.push({ model: 'fanDrum', x: f.x + cx * 0.55, y: f.y - cz * 0.55, z: f.z, rot: f.rot + Math.PI / 2, paint: [inp.home, alt] });
      counts.drums++;
    }
  }

  // --- Bengalos, Rauch, Papier ---------------------------------------------------------------------------------------
  const fx: FxHandle = buildFx(homeFans, awayFans, d, { home: inp.home, alt, away }, high, u);
  group.add(fx.group); counts.flares = fx.flares; triangles += fx.triangles;

  const jumpAt: [number, number] = [-1e9, -1e9];
  let now = 0;
  const decay = (t0: number) => { const dt = now - t0; return dt < 0 ? 0 : dt < 7 ? 1 : Math.max(0, 1 - (dt - 7) / 5); };
  return {
    group, triangles, counts, props, uniforms: u,
    tick(t: number) {
      now = t; u.uTime.value = t;
      u.uJumpHome.value = decay(jumpAt[0]); u.uJumpAway.value = decay(jumpAt[1]);
      u.uSing.value = Math.min(1, d.passion * 0.8 + Math.max(u.uJumpHome.value, u.uJumpAway.value) * 0.5);
      fx.tick(t, Math.max(u.uJumpHome.value, u.uJumpAway.value));
    },
    celebrate(side: 1 | 2, t?: number) { jumpAt[side - 1] = t ?? now; fx.burst(side, t ?? now); },
    simpleArms(on: boolean) { if (armsMesh) armsMesh.visible = on; },
    hideFigs(list: Fig[], on: boolean) {
      const touched = new Set<InstancedMesh>();
      for (const f of list) for (const [m, i] of slots.get(f) ?? []) {
        const a = m.instanceMatrix.array as Float32Array;
        if (on) a.fill(0, i * 16, i * 16 + 16); else a.set(kept.get(m)!.subarray(i * 16, i * 16 + 16), i * 16);
        touched.add(m);
      }
      touched.forEach((m) => { m.instanceMatrix.needsUpdate = true; });
    },
    dispose() { group.traverse((x) => { if ((x as Mesh).isMesh || (x as Mesh).geometry) (x as Mesh).geometry?.dispose(); }); for (const m of mats) m.dispose(); for (const t of textures) t.dispose(); fx.dispose(); },
  };
}
