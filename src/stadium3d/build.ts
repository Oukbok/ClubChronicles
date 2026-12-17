// =============================================================================
// STADION IN 3D – KÖRPER. Baut aus den Blöcken des Spiels (StadiumBlock) die
// Geometrie: Ränge als Stufenkörper entlang der Vorderkante, Sitzreihen als
// Farbbänder zwischen den Treppen, Logenband, Dach auf Stützen oder Kragträgern,
// Tore. Je Block eine Gruppe (`userData.blockId`), je Material ein Netz.
// Kein Zugriff auf DOM oder WebGL – läuft auch im Test unter Node.
// Maße und Querschnitte: layout.ts. Anzeige: viewer.ts.
// =============================================================================
import { setFloraContext } from './flora/instances';
import { climateOf, seasonOf } from './flora/species';
import { promenade } from './paths';
import { Box3, DoubleSide, Group, Mesh, MeshStandardMaterial, Sphere, Vector3, type Object3D } from 'three';
import { Acc, Actor, Edge, P, Prop, V } from './acc';
import { hash } from './plants';
import { VenueInput, buildVenues } from './venues';
import { EquipmentInput, buildEquipment } from './equipment';
import type { BlockSite } from '../engine/stadiumSites';
import { CrowdInput, buildCrowd } from './crowd';
import { CrowdLod, crowdLod, crowdModelsReady } from './crowdModels';
import { FansInput, FansModel, buildFans } from './fans';
import { fanUniforms } from './fanShader';
import { FENCE_OUT, buildLand } from './land';
import { apronOutline, type ApronOffsets } from './park';
import { buildBlockDetails, buildPitchDetails } from './details';
import { buildCornerFlags, buildGoalModels } from './goals';
import { buildAdBoards } from './adboards';
import { buildScreens } from './scoreboards';
import { buildSurroundingsSteps } from './surroundings';
import type { PlotRect, PlotView } from './neighbourhood';
import { buildColumns, buildCrane, buildGround, buildScaffold } from './sites';
import { StyleSpec, buildFacade, buildRoof, framesOf, roofEdge, specOf } from './styleParts';
import type { BlockId, BlockSide, StadiumBlock } from '../types';
import { BLOCK_SIDE } from '../engine/stadiumBlocks';
import { loungeBand } from '../engine/stadiumRules';
import { Dim, Frame, MAX_DEPTH, PITCH_X, Profile, SLAB, TREAD, TierProfile, dimOf, frameOf, lengthOf, pointAt, profileOf, sectionsOf } from './layout';
import { Mat, Palette, paletteOf, type SeatLook } from './palette';
import { type SeatCtx, seatCtxOf, seatMatAt } from './seatLook';
import { type LoungeSlot, buildLounges, loungeSlots } from './lounges';
import { HullKind, buildHull } from './hull';
import { buildSeats, type SeatChunk } from './seats';
import { buildTyped } from './hifi/types';


/** Stufenkörper eines Rangs: Kanten mit Material und Umriss für die Stirnseiten. */
function tierSolid(t: TierProfile, first: boolean): { edges: Edge[]; poly: P[] } {
  const edges: Edge[] = [], poly: P[] = [];
  const step: Mat = t.seat === 'steh' ? 'terrace' : t.seat === 'bank' ? 'concrete' : 'deck';
  const add = (p: P, m?: Mat) => { if (m && poly.length) edges.push({ a: poly[poly.length - 1], b: p, m }); poly.push(p); };
  if (first) { add([0, 0]); add([0, t.z0], 'wall'); }
  else { add([t.d0, t.z0 - SLAB]); add([t.d0, t.z0], 'fascia'); }
  for (let r = 0; r < t.rows; r++) {
    const d = t.d0 + (r + 1) * TREAD, z = t.z0 + r * t.rise;
    add([d, z], step); add([d, z + t.rise], step);
  }
  add([t.d1, t.z1], step);
  add([t.d1, 0], 'facade');
  if (!first) {
    add([t.backD, 0]);
    add([t.backD, t.backZ]);
    // Logenband: die Front zeichnet lounges.ts (Logen, Business-Club, dunkles Glas dazwischen)
    add([t.backD, t.z0 - SLAB], t.lounge ? undefined : 'soffit');
    edges.push({ a: [t.backD, t.z0 - SLAB], b: [t.d0, t.z0 - SLAB], m: 'soffit' });
  }
  return { edges, poly };
}

function buildBlock(acc: Acc, dim: Dim, b: StadiumBlock, prof: Profile, st: StyleSpec | null, ctx: SeatCtx, high = false, top = 0, hull = false, run?: BlockId[]) {
  if (!prof.tiers.length) {
    // Kein Rang (offene Ecke, fehlende Tribüne): flacher Bauplatz – so bleibt der Block anklickbar
    const pad: P[] = [[0.6, 0], [0.6, 0.12], [9, 0.12], [9, 0]];
    acc.sweep([{ a: pad[0], b: pad[1], m: 'pad' }, { a: pad[1], b: pad[2], m: 'pad' }, { a: pad[2], b: pad[3], m: 'pad' }], framesOf(dim, b.id, 0.02, 0.98));
    return;
  }
  const all = framesOf(dim, b.id);
  prof.tiers.forEach((t, i) => {
    const s = tierSolid(t, i === 0);
    acc.sweep(s.edges, all, { poly: s.poly, m: 'facade' });
    // Sitzreihen: Farbband je Reihe, unterbrochen von den Treppen; Farbe je Sitz (seatLook.ts: VIP, Logen, Schriftzug, Tribünenfarbe)
    // hohe Grafikstufe: einzelne Sitze (seats.ts) statt der Bänder; Bänke bleiben Bohlen
    if (t.seat === 'steh' || (high && t.seat !== 'bank')) return;
    const h = t.seat === 'bank' ? 0.2 : 0.42;
    for (let r = 0; r < t.rows; r++) {
      const d = t.d0 + r * TREAD, z = t.z0 + r * t.rise + 0.02;
      const p: P[] = [[d + 0.22, z], [d + 0.22, z + h], [d + 0.66, z + h], [d + 0.66, z]];
      const len = lengthOf(dim, b.id, d + 0.44);
      for (const [t0, t1] of sectionsOf(len)) {
        const n = Math.max(1, Math.floor(((t1 - t0) * len) / 0.5));
        let k0 = 0, cur: Mat | null = null;
        const flush = (k: number) => { if (cur && k > k0) acc.sweep([{ a: p[0], b: p[1], m: cur }, { a: p[1], b: p[2], m: cur }, { a: p[2], b: p[3], m: cur }], framesOf(dim, b.id, t0 + (k0 / n) * (t1 - t0), t0 + (k / n) * (t1 - t0))); };
        for (let k = 0; k < n; k++) {
          const tt = t0 + ((k + 0.5) / n) * (t1 - t0);
          const m = seatMatAt(ctx, b, prof, i, t, r, tt, frameOf(dim, b.id, tt).x);
          if (m !== cur) { flush(k); k0 = k; cur = m; }
        }
        flush(n);
      }
    }
  });
  // Rohbau (st = null): ohne Fassade und Dach
  if (!st) return;
  buildBlockDetails(acc, dim, b, prof);
  buildLounges(acc, dim, b, prof, ctx.slots[b.id] ?? [], high);
  // unter einer Außenhülle (hull.ts) entfallen Fassade und Dach des Blocks
  if (hull) return;
  // Ring aus einem Guss: Fassade und Dach auf der Höhe der höchsten Tribüne (Stehränge sind flacher als Sitzränge)
  const outer = top > prof.height ? { ...prof, height: top } : prof;
  if (buildTyped(acc, dim, b, outer, st, run)) return;
  buildFacade(acc, dim, b, outer, st);
  if (b.roof !== 'none') buildRoof(acc, dim, b, outer, st, run);
}


/** Gruppe feiner Teile mit Hüllkugel (three-Koordinaten). */
export interface DetailLod { g: Group; c: Vector3; r: number; on: boolean }
/** Bis zu diesem Abstand vom Rand der Hüllkugel sind die feinen Teile zu sehen (m). */
export const DETAIL_NEAR = 70;
export function detailLod(list: DetailLod[], cam: Vector3) { for (const d of list) { const on = cam.distanceTo(d.c) - d.r < DETAIL_NEAR; if (on !== d.on) { d.on = on; d.g.visible = on; } } }

export interface StadiumInput { blocks: StadiumBlock[]; track?: boolean; primary?: string; venues?: VenueInput[]; equipment?: EquipmentInput;
  /** Zugekaufte Nachbargrundstücke (Anzahl); `undefined` = ohne Grundstücksgrenze (Standbilder, Vorschauen). */
  land?: number;
  /** Gelände-Karte (engine/landMap.ts): die 28 Grundstücke der Nachbarschaft mit Art und Zustand; fehlt = namenlose Häuserreihen. */
  plots?: PlotView[];
  /** Zuschauer (Spieltagsansicht): Auslastung und Farben; fehlt = leeres Stadion. */
  crowd?: CrowdInput;
  /** Fans und Choreos in der Kurve (nur mit `crowd`): Schals, Fahnen, Choreo, Pyro – stadium3d/fans.ts. */
  fans?: Omit<FansInput, 'fanBlocks' | 'awayBlocks' | 'home' | 'alt' | 'away'>;
  /** Baustellen je Block (engine/stadiumSites.ts): Gerüst am Bestand oder wachsender Rohbau. */
  sites?: Partial<Record<BlockId, BlockSite>>;
  /** Stil je Block als Kurzform Linie + Epoche, z. B. „C3“ (engine/stadiumStyles.ts styleKey); fehlt = schlichter Sichtbeton. */
  styles?: Partial<Record<BlockId, string>>;
  /** Sitzfarben je Tribüne und Schriftzüge in den Sitzen (fertige Farben, engine/stadiumLook.ts); fehlt = alle Sitze in Vereinsfarbe. */
  seatLook?: SeatLook;
  /** Grafikstufe: `high` = einzelne Sitze und feinere Zuschauer (Desktop mit Grafikkarte); fehlt = einfache Stufe. */
  detail?: 'high' | 'low';
  /** Jahr im Spiel: bestimmt die Häuser der Nachbarschaft (houses.ts); fehlt = gerechnete Häuser. */
  year?: number;
  /** Außenhülle um das ganze Stadion (hull.ts, Probe): nur wenn alle Blöcke stehen und keiner im Bau ist. */
  hull?: HullKind;
  /** Lage der Stadt [Breite, Länge]: bestimmt das Klima und damit die Baumarten (flora/species.ts); fehlt = Mitteleuropa. */
  geo?: [number, number];
  /** Datum im Spiel (YYYY-MM-DD): Jahreszeit der Bäume (Frühlingsgrün, Herbstlaub, kahl im Winter); fehlt = Sommer. */
  date?: string }
export interface StadiumModel {
  /** Alles zusammen; Kinder mit `userData.blockId` sind die Blöcke. */
  group: Group;
  dim: Dim;
  /** Bezugsradius der Kamera (fest je Feldgröße), größte Höhe und größte Tiefe der Tribünen. */
  radius: number; height: number; depth: number;
  /** Abstand des Vorplatzrands von der Vorderkante. */
  plaza: number;
  /** Umriss des befestigten Umlaufs um die Tribünen (Spiel-Koordinaten, park.ts) */
  apron: [number, number][];
  /** Punkte für Beschriftungen (Spiel-Koordinaten, z oben): Blöcke und Plätze im Umfeld. */
  anchors: Record<string, V>;
  /** Grundmaterialien (für die Hervorhebungen in viewer.ts). */
  mats: Record<Mat, MeshStandardMaterial>;
  pal: Palette;
  /** Grundstücke der Nachbarschaft mit ihrer Lage (leer ohne Gelände-Karte). */
  plots: PlotRect[];
  /** Darsteller der kleinen Animationen (actors.ts baut daraus Figuren und Fahrzeuge). */
  actors: Actor[];
  /** Fertige Modelle an ihren Orten (props.ts stellt sie auf). */
  props: Prop[];
  triangles: number;
  /** Gezeichnete Zuschauer. */
  crowd: number;
  /** Fans und Choreos (fehlt ohne `input.fans`): `tick(t)` bewegt, `celebrate` löst den Torjubel aus. */
  fans?: FansModel;
  /** Zuschauer nahe der Kamera als fertige Modelle (crowdModels.ts, nur hohe Stufe mit geladenen Modellen); `update(kamera)` je Bild. */
  crowdLod?: CrowdLod;
  /** Sitzabschnitte mit Entfernungsstufen (hohe Grafikstufe, seats.ts). */
  seatChunks: SeatChunk[];
  /** Feine Teile je Block (Rippen), nur nah sichtbar. */
  detailLods: DetailLod[];
  /** Querschnitte je Block (für Flutlicht und Tests). */
  profiles: Record<string, Profile>;
  dispose: () => void;
}

export function materialsOf(pal: Palette): Record<Mat, MeshStandardMaterial> {
  const out = {} as Record<Mat, MeshStandardMaterial>;
  for (const m of Object.keys(pal.color) as Mat[])
    { out[m] = new MeshStandardMaterial({ color: pal.color[m], roughness: pal.rough[m] ?? 0.9, metalness: pal.metal[m] ?? 0, flatShading: true, side: DoubleSide,
      emissive: pal.glow[m] ? pal.color[m] : '#000000', emissiveIntensity: pal.glow[m] ?? 0 });
    if (m === 'hullGlass') { out[m].transparent = true; out[m].opacity = 0.5; out[m].depthWrite = false; }
    if (m === 'loungeGlass') { out[m].transparent = true; out[m].opacity = 0.32; out[m].depthWrite = false; } }
  return out;
}

/** Stadion auf einmal bauen (Tests, Standbilder). */
export function buildStadium(input: StadiumInput): StadiumModel {
  const it = buildStadiumSteps(input);
  for (;;) { const r = it.next(); if (r.done) return r.value; }
}

/** Teilaufbau, der beim Abbruch freigegeben werden kann (viewer.ts verwirft ihn, wenn schon die nächste Fassung kommt). */
export interface PartialBuild { group?: Group; mats?: Record<Mat, MeshStandardMaterial> }

/** Stadion in Schritten bauen: nach jeder Tribüne und jedem großen Teil hält der Aufbau an (`yield`), damit die Ansicht
 *  ihn über mehrere Bilder verteilen kann – sonst stand die Seite beim Öffnen und bei „Spieltag an“ 0,4 s still
 *  (Leistung Runde 3, Wunsch Pascal 17.12.2026). Gemeinsame Zustände (Acc.hifi, Pflanzen-Kontext) werden nach jedem
 *  Halt neu gesetzt, falls dazwischen etwas anderes gebaut wurde. */
export function* buildStadiumSteps(input: StadiumInput, part: PartialBuild = {}): Generator<void, StadiumModel, void> {
  const dim = dimOf(!!input.track);
  const high = input.detail === 'high';
  const flora = { climate: climateOf(input.geo?.[0], input.geo?.[1]), season: seasonOf(input.date, input.geo?.[0]), year: input.year ?? 2000, hi: high, seed: (input.geo?.[0] ?? 0) * 3.7 + (input.geo?.[1] ?? 0) * 1.3 };
  const resume = () => { Acc.hifi = high; setFloraContext(flora); };
  resume();
  const pal = paletteOf(input.primary, input.seatLook);
  const mats = materialsOf(pal);
  const group = new Group();
  part.group = group; part.mats = mats;
  let depth = 0, height = 0, triangles = 0;
  // Tiefe je Seite inklusive Baustellen (Gerüst bis zur Zieltiefe): bis hierhin reicht der befestigte Umlauf, dahinter beginnt der Park
  const reach: Record<string, number> = {};
  const band = new Map<BlockSide, boolean>();
  const anchors: Record<string, V> = {};
  const seatChunks: SeatChunk[] = [];
  const detailLods: DetailLod[] = [];
  const profiles: Record<string, Profile> = {};
  // Sitzmaterialien: Logen je Block (im Lauf gefüllt), Schriftzüge auf den Geraden (seatLook.ts)
  const slots: Record<string, LoungeSlot[]> = {};
  const seatCtx = seatCtxOf(dim, input.blocks, profiles, slots, input.seatLook);
  // Ring aus einem Guss (rundum dieselben Ränge, z. B. Neubau): hat eine Tribüne ein Logenband, läuft es als Umgang
  // rundum – sonst stünden Geraden und Kurven verschieden hoch und die Dächer passten nicht zusammen.
  const rowKey = (b: StadiumBlock) => b.tiers.map((t) => t.rows).join('/');
  const ring = input.blocks.length > 1 && !!input.blocks[0].tiers.length && input.blocks.every((b) => rowKey(b) === rowKey(input.blocks[0]) && !input.sites?.[b.id]);
  const ringBand = ring && input.blocks.some((b) => b.lounges > 0 || b.vip);
  const ringTop = ring ? Math.max(...input.blocks.map((b) => profileOf(b, ringBand).height)) : 0;
  const hull = input.hull && input.blocks.every((b) => b.tiers.length && !input.sites?.[b.id]) ? input.hull : undefined;
  let top = 0;
  for (const b of input.blocks) {
    const side = BLOCK_SIDE[b.id];
    // Logenband gilt je Tribüne; Ecken richten sich nach den eigenen Logen
    if (!band.has(side)) band.set(side, side !== 'curve' && loungeBand(input.blocks, side));
    const withBand = ringBand || (side === 'curve' ? b.lounges > 0 || b.vip : band.get(side)!);
    const site = input.sites?.[b.id];
    let shown = b, bare = false;
    if (site?.kind === 'rising') {
      // Abgeräumt: vom Ziel stehen so viele Ränge, wie der Fortschritt hergibt – ohne Dach und Fassade
      const n = site.target.tiers.length;
      shown = { ...site.target, tiers: site.target.tiers.slice(0, Math.min(n, Math.floor(site.progress * (n + 1)))), roof: 'none' };
      bare = true;
    }
    const prof = profileOf(shown, withBand);
    profiles[b.id] = prof;
    slots[b.id] = bare ? [] : loungeSlots(dim, shown, prof);
    const acc = new Acc();
    if (high) acc.detail = new Acc();
    if (bare) {
      const goal = profileOf(site!.target, withBand);
      buildGround(acc, dim, b.id, goal.depth);
      if (shown.tiers.length) buildBlock(acc, dim, shown, prof, null, seatCtx, high);
      if (shown.tiers.length < site!.target.tiers.length) buildColumns(acc, dim, b.id, prof.depth, goal.tiers[shown.tiers.length].d1, goal.tiers[shown.tiers.length].z1 * Math.min(1, 0.3 + site!.progress));
    } else {
      // zusammenhängende überdachte Blöcke derselben Seite im selben Stil (für Tragwerke über mehrere Blöcke)
      const same = (o: StadiumBlock) => BLOCK_SIDE[o.id] === BLOCK_SIDE[b.id] && o.roof === b.roof && o.tiers.length > 0 && input.styles?.[o.id] === input.styles?.[b.id] && !input.sites?.[o.id];
      const side = input.blocks.filter((o) => BLOCK_SIDE[o.id] === BLOCK_SIDE[b.id]), k = side.indexOf(b);
      let i0 = k, i1 = k;
      while (i0 > 0 && same(side[i0 - 1])) i0--;
      while (i1 < side.length - 1 && same(side[i1 + 1])) i1++;
      buildBlock(acc, dim, b, prof, specOf(input.styles?.[b.id]), seatCtx, high, ringTop, !!hull, side.slice(i0, i1 + 1).map((o) => o.id));
    }
    top = Math.max(top, prof.height);
    if (site) {
      const goal = profileOf(site.target, withBand);
      buildScaffold(acc, dim, b.id, Math.max(prof.depth, bare ? 0 : goal.depth), Math.max(prof.height, bare ? 0 : goal.height));
      // ein Kran je Tribünenmitte und Ecke – nicht an jedem Block
      if (/_m$|_w$|^curve/.test(b.id) || Object.keys(input.sites!).length < 3) buildCrane(acc, dim, b.id, Math.max(prof.depth, goal.depth), Math.max(prof.height, goal.height), (b.id.length % 3 - 1) * 0.5 + site.progress * 1.2);
    }
    const g = acc.group(mats);
    g.userData.blockId = b.id;
    // Rippen und feine Teile: eigene Gruppe, nur aus der Nähe (sonst Moiré und unnötige Dreiecke)
    if (acc.detail?.tris) {
      const dg = acc.detail.group(mats), box = new Box3().setFromObject(dg), sph = box.getBoundingSphere(new Sphere());
      for (const c of dg.children) { c.userData.noPick = true; (c as Mesh).castShadow = false; }
      g.add(dg); detailLods.push({ g: dg, c: sph.center, r: sph.radius, on: true }); triangles += acc.detail.tris;
    }
    if (high) { const s = buildSeats(dim, shown, prof, mats, seatCtx); for (const m of s.meshes) g.add(m); seatChunks.push(...s.chunks); triangles += s.triangles; }
    group.add(g);
    anchors[b.id] = pointAt(frameOf(dim, b.id, 0.5), Math.max(4, prof.depth * 0.5), prof.height + (b.roof !== 'none' ? 9 : 3));
    { const key = side === 'curve' ? b.id : side; reach[key] = Math.max(reach[key] ?? 0, prof.depth, site ? profileOf(site.target, withBand).depth : 0); }
    depth = Math.max(depth, prof.depth); height = Math.max(height, prof.height + (shown.roof !== 'none' ? 12 : 0));
    triangles += acc.tris;
    yield; resume();
  }
  const extra = new Acc();
  if (hull) height = buildHull(extra, dim, hull, depth, top);
  buildPitchDetails(extra, dim, input.blocks, input.primary);
  group.add(extra.group(mats));
  // Tore mit Netz (goals.ts): runde Pfosten, Netzbügel, Maschennetz
  const tri = (o: Object3D) => { o.traverse((x) => { const g = (x as Mesh).geometry; if (g) triangles += (g.index ? g.index.count : g.getAttribute('position').count) / 3; }); return o; };
  group.add(tri(buildGoalModels()), tri(buildCornerFlags(input.primary ?? '#c8102e')));
  triangles += extra.tris;
  // Ausstattung hängt an Dach und Rückwand: im Ring aus einem Guss liegen beide auf der Höhe der höchsten Tribüne
  const outerOf = (id: string): Profile => (ringTop > profiles[id].height && profiles[id].tiers.length ? { ...profiles[id], height: ringTop } : profiles[id]);
  const outers = Object.fromEntries(input.blocks.map((b) => [b.id, outerOf(b.id)]));
  const edges = Object.fromEntries(input.blocks.filter((b) => b.tiers.length).map((b) => [b.id, roofEdge(outers[b.id], specOf(input.styles?.[b.id]))]));
  const eq = buildEquipment(dim, input.blocks, outers, input.equipment ?? {}, edges);
  group.add(eq.group(mats), tri(buildScreens(eq.screens, input.primary ?? '#c8102e')));
  if (input.equipment?.ads) group.add(tri(buildAdBoards(input.equipment.ads, dim.track, input.primary ?? '#c8102e')));
  triangles += eq.tris;
  yield; resume();
  const props: Prop[] = [...extra.props, ...eq.props];
  let crowd = 0;
  let fans: FansModel | undefined;
  let lod: CrowdLod | undefined;
  if (input.crowd) {
    const c = input.crowd, u = input.fans ? fanUniforms() : undefined;
    const cr = buildCrowd(dim, input.blocks, profiles, c, (id) => !!input.sites?.[id], high, u);
    cr.group.userData.noPick = true;
    group.add(cr.group); triangles += cr.triangles; crowd = cr.count;
    yield; resume();
    if (input.fans) {
      fans = buildFans(dim, input.blocks.filter((b) => !input.sites?.[b.id]), profiles, cr.figs, { ...input.fans, home: c.home, alt: c.alt, away: c.away, fanBlocks: c.fanBlocks ?? [], awayBlocks: c.awayBlocks }, high, u);
      fans.group.userData.noPick = true;
      group.add(fans.group); triangles += fans.triangles; props.push(...fans.props);
      yield; resume();
    }
    if (high && crowdModelsReady()) {
      const f = fans;
      lod = crowdLod(cr.figs, (ids, on) => { cr.hide(ids, on); f?.hideFigs(ids.map((i) => cr.figs[i]), on); }, u, input.fans ? { jerseys: input.fans.display.jerseys, masked: input.fans.display.masked } : undefined) ?? undefined;
      if (lod) { const g = new Group(); g.userData.crowd = true; g.userData.noPick = true; lod.meshes.forEach((m) => g.add(m)); group.add(g); }
      // Bildkarten der Modelle ersetzen die schlichten Figuren samt ihrer Kastenarme ganz (Pascal 14.12.2026)
      if (lod?.far) { lod.far.userData.noPick = true; group.add(lod.far); cr.group.visible = false; f?.simpleArms(false); triangles += cr.count * 2 - cr.triangles; }
    }
  }
  yield; resume();
  const plaza = MAX_DEPTH + 42;
  // Umlauf: 10 m hinter der tiefsten Tribüne (park.ts legt den Park dahinter an)
  const ap = (k: string) => Math.min(MAX_DEPTH + 20, Math.max(reach[k] ?? 0, hull ? depth + 4 : 0) + 10);
  // Reihenfolge wie park.ts: Seiten +x (Süd), +y (Haupt), −x (Nord), −y (Gegen); Ecken +x+y, −x+y, −x−y, +x−y
  const apronOff: ApronOffsets = { side: [ap('south'), ap('main'), ap('north'), ap('opposite')], corner: [ap('curve_sw'), ap('curve_nw'), ap('curve_ne'), ap('curve_se')] };
  const apron = apronOutline(dim, apronOff);
  const env = buildVenues(dim, MAX_DEPTH, input.venues ?? [], mats, input.year, input.land != null ? MAX_DEPTH + 64 : null, apronOff);
  for (const g of env.groups) group.add(g);
  Object.assign(anchors, env.anchors);
  props.push(...env.props);
  triangles += env.triangles;
  yield; resume();
  let plotRects: PlotRect[] = [];
  const actors: Actor[] = [];
  if (input.land != null) {
    const la = new Acc();
    buildLand(la, dim, MAX_DEPTH + 64, input.land, input.year, env.blocks, !!input.plots && ((input.venues ?? []).find((v) => v.key === 'transit')?.level ?? 0) >= 1);
    yield; resume();
    anchors['gate:0'] = [0, dim.fy + MAX_DEPTH + 64 + FENCE_OUT, 4];
    plotRects = yield* buildSurroundingsSteps(la, dim, MAX_DEPTH + 64, input.plots, (input.venues ?? []).find((v) => v.key === 'transit')?.level ?? 0, input.crowd ? { busy: true, shirt: input.crowd.home } : {}, input.year);
    // Nachbarschaft (Häuser, Pflanzen, Straßen): kein Klickziel – Grundstücke trifft der Strahl am Boden (viewer.ts pick)
    yield; resume();
    const lg = yield* la.groupSteps(mats, 200); lg.userData.noPick = true;
    resume();
    group.add(lg); triangles += la.tris;
    actors.push(...la.actors); props.push(...la.props);
    // Leute zwischen den Toren und den Läden, Buden und dem Museum auf dem Vorplatz
    const hx = dim.fx + MAX_DEPTH + 64 + FENCE_OUT, hy = dim.fy + MAX_DEPTH + 64 + FENCE_OUT, gates: [number, number][] = [[0, hy], [0, -hy], [-hx, 0], [hx, 0]];
    const TINTS: Mat[] = ['dark', 'adBlue', 'adRed', 'plaster', 'awning', 'car'];
    for (const v of input.venues ?? []) {
      const at = anchors[`venue:${v.key}`];
      if (!at || v.level < 1 || !['merchandising', 'megastore', 'catering', 'museum', 'vereinsheim', 'fanZone'].includes(v.key)) continue;
      const gate = [...gates].sort((p, q) => Math.hypot(p[0] - at[0], p[1] - at[1]) - Math.hypot(q[0] - at[0], q[1] - at[1]))[0];
      for (let i = 0; i < 2 + v.level; i++) {
        const k = at[0] * 0.37 + at[1] * 0.11 + i * 5.3, off = (hash(k) - 0.5) * 9, lane = 31 + hash(k + 8) * 5;
        // Weg: vom Tor auf den Rundweg des Vorplatzes, dort entlang bis vor die Einrichtung (nicht quer durch Stadion und Buden)
        const ring = promenade(dim, MAX_DEPTH + lane), near = promenade(dim, MAX_DEPTH + 29);
        const from: [number, number] = [gate[0] + off, gate[1] + (hash(k + 1) - 0.5) * 9];
        // Ziel: Eingang des Gebäudes; über die Promenade bis auf Höhe des Eingangs, dann auf dem Zuweg hin
        const door = anchors[`front:${v.key}`] ?? at, goal = near.at(near.of([door[0], door[1]]) + (hash(k + 2) - 0.5) * 3);
        const end: [number, number] = [door[0] + (hash(k + 3) - 0.5) * 3, door[1] + (hash(k + 9) - 0.5) * 3];
        actors.push({ kind: 'person', a: from, via: [...ring.route(from, goal), goal], b: end, speed: 1.1 + hash(k + 4) * 0.5, phase: hash(k + 5), tint: TINTS[Math.floor(hash(k + 6) * TINTS.length)], scale: 0.9 + hash(k + 7) * 0.15, pause: 0.12 });
      }
    }
  }
  return {
    group, dim, height, depth, triangles, plaza, apron, anchors, mats, pal, crowd, fans, crowdLod: lod, seatChunks, detailLods, profiles, plots: plotRects, actors, props,
    // fester Bezug für die Kamera: Feld plus mittlere Tribünen – unabhängig vom Ausbau
    radius: Math.hypot(dim.fx + 45, dim.fy + 45),
    dispose: () => {
      group.traverse((o) => { if ((o as Mesh).isMesh) { (o as Mesh).geometry.dispose(); if (o.parent?.userData.crowd) ((o as Mesh).material as MeshStandardMaterial).dispose(); } });
      for (const m of Object.values(mats)) m.dispose();
      fans?.dispose();
    },
  };
}
