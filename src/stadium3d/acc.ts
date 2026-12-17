// Sammelt Dreiecke je Material und macht daraus Netze (gemeinsam für Tribünen, Umfeld und Bäume).
import type { BallTrack, FigTrack } from './drillPlay';
import { BufferGeometry, Float32BufferAttribute, Group, Mesh, ShapeUtils, Vector2 } from 'three';
import type { MeshStandardMaterial } from 'three';
import { Frame, pointAt } from './layout';
import { buildFloraSteps, NEAR, type PlantInst } from './flora/instances';
import type { Mat } from './palette';

export type P = [number, number];
export type V = [number, number, number];
export interface Edge { a: P; b: P; m: Mat }
/**
 * Darsteller einer kleinen Animation (actors.ts): pendelt zwischen `a` und `b` (three-Koordinaten x, z in Metern)
 * mit `speed` m/s; `phase` 0–1 versetzt den Start, `pause` = Anteil des Halts an den Enden. Ein Bagger bleibt bei `a`
 * stehen, blickt nach `b` und schwenkt.
 */
/** Fertiges Modell an einem Ort (props.ts): Spiel-Koordinaten, `rot` = Drehung um die Hochachse (0 = lange Seite entlang y). */
export interface Prop { model: string; x: number; y: number; z?: number; rot?: number; scale?: number;
  /** Streckung entlang der Modell-Länge (three z), z. B. Spielertunnel je Abstand Tribüne–Seitenlinie. */
  stretch?: number;
  /** Vereinsfarben [Haupt, Zweit] für Modelle ohne Farbtextur (props.ts `PAINT`): Vorsänger-Hemd, Trommelkessel. */
  paint?: [string, string] }
/** Bildfläche einer Anzeigetafel (scoreboards.ts). */
export interface Screen { kind: 'hand' | 'elektro' | 'video' | 'led'; pts: [V, V, V, V] }
export interface Actor { kind: 'person' | 'truck' | 'digger' | 'tram' | 'train' | 'bus' | 'car' | 'ball'; a: P; b: P; speed: number; phase: number; tint: Mat; scale?: number; pause?: number;
  /** Einbahn-Fahrt (Wunsch Pascal 13.12.2026: je Fahrbahn und Gleis nur eine Richtung): von a nach b, dann wieder bei a. `stop` = Halt bei diesem Anteil der Strecke (Dauer `pause` als Anteil des Umlaufs). */
  oneWay?: boolean; stop?: number;
  /** Fahrgast (people.ts): nur im Fenster `from`–`to` des Umlaufs `t · rate + phase` zu sehen, geht in dieser Zeit von a nach b. */
  ride?: { rate: number; phase: number; from: number; to: number };
  /** Zwischenpunkte des Wegs (people.ts): die Figur geht a → via… → b und biegt an jedem Punkt ab, statt quer über den Platz zu laufen. */
  via?: P[];
  /** Hemdfarbe als Hex (Vereinsfarbe am Spieltag); fehlt = Farbe von `tint`. */
  shirt?: string; /** Höhe über dem Boden (Züge auf dem Damm). */ lift?: number;
  /** Auto (cars.ts): Schlüssel für Form und Lack, Epoche 0–3. */
  car?: [number, number];
  /** Spieler im Training (trainingSquad.ts): 0 = Vereinstrikot, 1 = Leibchen. Mit geladenen Spielermodellen ersetzt die fertige Figur die einfache. */
  player?: 0 | 1;
  /** Torwart im Training (Torwartfigur, Hemd aus `shirt`); `rest` = Haltung beim Halt an den Enden (Sprung). */
  keeper?: boolean; rest?: 'jump' | 'clap'; /** schaut immer zu diesem Punkt (Torwart zum Schützen) */ face?: P;
  /** Drehbuch der Trainingsübung (drillPlay.ts): ersetzt das Pendeln zwischen a und b. */
  play?: FigTrack;
  /** Ball im Drehbuch; `holders` = Figuren, deren Hände oder Füße ihn führen (BallSeg.fig). */
  ball?: { track: BallTrack; holders: Actor[] } }

/** Sammelt Dreiecke je Material. Spiel-Koordinaten (z oben) → three.js (y oben). */
/** Stahl-Materialien, die in der hohen Grafikstufe als Profil gezeichnet werden. */
const STEEL = new Set<Mat>(['steel', 'scaffold', 'crane']);

export class Acc {
  /** Fotoqualität: Stahl als Profil (build.ts setzt es je Aufbau nach der Grafikstufe). */
  static hifi = false;
  parts = new Map<Mat, number[]>();
  /** Feine Teile (Rippen), die nur aus der Nähe gezeigt werden (hifi/kit.ts); build.ts fasst sie als eigene Gruppe. */
  detail?: Acc;
  /** Textur-Koordinaten in Metern (zwei je Ecke); die Texturen wiederholen sich über `repeat` (look.ts). */
  uvs = new Map<Mat, number[]>();
  tris = 0;
  /** Darsteller, die die Bauteile melden (Spiel-Koordinaten x, y; `group()` lässt sie unberührt). */
  actors: Actor[] = [];
  /** Fertige Modelle, die die Bauteile melden (props.ts). */
  props: Prop[] = [];
  /** Bildflächen der Anzeigetafeln (scoreboards.ts): Ecken unten links, unten rechts, oben rechts, oben links – vom Feld aus gesehen. */
  screens: Screen[] = [];
  /** Bäume, Sträucher, Heckenstücke (plants.ts): `group()` zeichnet sie je Art als InstancedMesh (flora/instances.ts). */
  plants: PlantInst[] = [];
  /** Dreieck; ohne `uv` wird die Fläche eben abgewickelt (u waagerecht entlang der Fläche, v die Falllinie). */
  tri(m: Mat, a: V, b: V, c: V, uv?: [P, P, P]) {
    let p = this.parts.get(m), t = this.uvs.get(m);
    if (!p) this.parts.set(m, (p = []));
    if (!t) this.uvs.set(m, (t = []));
    p.push(a[0], a[2], a[1], b[0], b[2], b[1], c[0], c[2], c[1]);
    if (uv) t.push(uv[0][0], uv[0][1], uv[1][0], uv[1][1], uv[2][0], uv[2][1]);
    else {
      // Flächennormale (Spiel-Koordinaten, z oben)
      const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
      let nx = e1[1] * e2[2] - e1[2] * e2[1], ny = e1[2] * e2[0] - e1[0] * e2[2], nz = e1[0] * e2[1] - e1[1] * e2[0];
      const nl = Math.hypot(nx, ny, nz) || 1; nx /= nl; ny /= nl; nz /= nl;
      // u: waagerechte Richtung in der Fläche (bei liegenden Flächen die x-Achse), v: senkrecht dazu in der Fläche
      const hl = Math.hypot(nx, ny);
      const tx = hl > 0.05 ? -ny / hl : 1, ty = hl > 0.05 ? nx / hl : 0;
      const bx = ny * 0 - nz * ty, by = nz * tx - nx * 0, bz = nx * ty - ny * tx;
      for (const q of [a, b, c]) t.push(q[0] * tx + q[1] * ty, q[0] * bx + q[1] * by + q[2] * bz);
    }
    this.tris++;
  }
  quad(m: Mat, a: V, b: V, c: V, d: V, uv?: [P, P, P, P]) {
    this.tri(m, a, b, c, uv && [uv[0], uv[1], uv[2]]); this.tri(m, a, c, d, uv && [uv[0], uv[2], uv[3]]);
  }
  /** Zieht Kanten eines Querschnitts an den Rahmen entlang; `cap` schließt beide Enden mit dem Vieleck. */
  sweep(edges: Edge[], frames: Frame[], cap?: { poly: P[]; m: Mat }) {
    // u läuft entlang der Rahmen (Meter, je Kante an ihrer eigenen Tiefe gemessen), v über die Kante des Querschnitts
    const along = edges.map(() => 0);
    for (let i = 0; i + 1 < frames.length; i++) {
      const f0 = frames[i], f1 = frames[i + 1];
      edges.forEach((e, k) => {
        const a0 = pointAt(f0, e.a[0], e.a[1]), b0 = pointAt(f0, e.b[0], e.b[1]), b1 = pointAt(f1, e.b[0], e.b[1]), a1 = pointAt(f1, e.a[0], e.a[1]);
        const u0 = along[k], u1 = u0 + Math.hypot(a1[0] - a0[0], a1[1] - a0[1], a1[2] - a0[2]);
        const v = Math.hypot(e.b[0] - e.a[0], e.b[1] - e.a[1]);
        // v beginnt bei senkrechten Kanten auf der wahren Höhe: Fugen und Ziegellagen laufen über Ränge hinweg durch
        const v0 = Math.abs(e.b[0] - e.a[0]) < 1e-6 ? Math.min(e.a[1], e.b[1]) : 0, up = e.b[1] >= e.a[1];
        const va = Math.abs(e.b[0] - e.a[0]) < 1e-6 ? (up ? v0 : v0 + v) : 0, vb = Math.abs(e.b[0] - e.a[0]) < 1e-6 ? (up ? v0 + v : v0) : v;
        this.quad(e.m, a0, b0, b1, a1, [[u0, va], [u0, vb], [u1, vb], [u1, va]]);
        along[k] = u1;
      });
    }
    if (cap) {
      const idx = ShapeUtils.triangulateShape(cap.poly.map((p) => new Vector2(p[0], p[1])), []);
      for (const f of [frames[0], frames[frames.length - 1]])
        for (const [i, j, k] of idx) this.tri(cap.m, pointAt(f, ...cap.poly[i]), pointAt(f, ...cap.poly[j]), pointAt(f, ...cap.poly[k]));
    }
  }
  /** Balken mit quadratischem Querschnitt zwischen zwei Punkten. */
  beam(m: Mat, a: V, b: V, w: number) {
    const dir: V = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const len = Math.hypot(...dir) || 1;
    const up: V = Math.abs(dir[2]) / len > 0.9 ? [1, 0, 0] : [0, 0, 1];
    const cr = (p: V, q: V): V => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
    const nm = (p: V): V => { const l = Math.hypot(...p) || 1; return [(p[0] / l) * w / 2, (p[1] / l) * w / 2, (p[2] / l) * w / 2]; };
    const s = nm(cr(dir, up)), t = nm(cr(dir, s));
    // Fotoqualität (hohe Grafikstufe): Stahl als echtes Profil – Stützen und Masten rund, Träger als Doppel-T
    if (Acc.hifi && STEEL.has(m) && w >= 0.12) {
      const at = (o: V, u: number, v: number): V => [o[0] + s[0] * u + t[0] * v, o[1] + s[1] * u + t[1] * v, o[2] + s[2] * u + t[2] * v];
      if (Math.abs(dir[2]) / len > 0.7 || w >= 0.7) {
        const n = w >= 0.7 ? 14 : 10, ring = (o: V) => Array.from({ length: n }, (_, i) => at(o, Math.cos((i / n) * Math.PI * 2), Math.sin((i / n) * Math.PI * 2)));
        const ra = ring(a), rb = ring(b);
        for (let i = 0; i < n; i++) { const j = (i + 1) % n; this.quad(m, ra[i], ra[j], rb[j], rb[i]); }
        for (let i = 1; i + 1 < n; i++) { this.tri(m, ra[0], ra[i + 1], ra[i]); this.tri(m, rb[0], rb[i], rb[i + 1]); }
        return;
      }
      // Doppel-T: Gurte oben und unten (in t), Steg dazwischen
      const box = (u0: number, u1: number, v0: number, v1: number) => {
        const c = (o: V, i: number): V => at(o, i === 0 || i === 3 ? u0 : u1, i < 2 ? v0 : v1);
        for (let i = 0; i < 4; i++) this.quad(m, c(a, i), c(a, (i + 1) % 4), c(b, (i + 1) % 4), c(b, i));
        this.quad(m, c(a, 0), c(a, 1), c(a, 2), c(a, 3)); this.quad(m, c(b, 0), c(b, 1), c(b, 2), c(b, 3));
      };
      box(-1, 1, -1, -0.8); box(-1, 1, 0.8, 1); box(-0.12, 0.12, -0.8, 0.8);
      return;
    }
    const c = (o: V, i: number): V => { const u = i === 0 || i === 3 ? -1 : 1, v = i < 2 ? -1 : 1; return [o[0] + s[0] * u + t[0] * v, o[1] + s[1] * u + t[1] * v, o[2] + s[2] * u + t[2] * v]; };
    for (let i = 0; i < 4; i++) this.quad(m, c(a, i), c(a, (i + 1) % 4), c(b, (i + 1) % 4), c(b, i));
    this.quad(m, c(a, 0), c(a, 1), c(a, 2), c(a, 3));
    this.quad(m, c(b, 0), c(b, 1), c(b, 2), c(b, 3));
  }
  /** Quader im Rahmen f: u entlang (quer zur Blickrichtung nach außen), v nach außen, z nach oben. */
  box(m: Mat, f: Frame, u0: number, u1: number, v0: number, v1: number, z0: number, z1: number) {
    // Geschnittene Hecke: belaubte Stücke von höchstens 2,5 m mit gerundeter Kante statt eines glatten Quaders
    if ((m === 'hedge' || m === 'treeDark') && z1 - z0 > 0.3 && z1 - z0 < 4.5) {
      const len = Math.abs(u1 - u0), wid = Math.abs(v1 - v0), along = len >= wid, L = along ? len : wid;
      // nah 2,5 m je Stück (Beulen sichtbar), in den Gärten weiter draußen bis 8 m (gleich aussehend, ein Drittel der Stücke)
      const n = Math.max(1, Math.round(L / (Math.hypot(f.x + f.nx * (v0 + v1) / 2 - f.ny * (u0 + u1) / 2, f.y + f.ny * (v0 + v1) / 2 + f.nx * (u0 + u1) / 2) < NEAR ? 2.5 : 8)));
      const rot = along ? Math.atan2(-f.nx, -f.ny) : Math.atan2(-f.nx, -f.ny) + Math.PI / 2;
      for (let i = 0; i < n; i++) {
        const t = (i + 0.5) / n, u = along ? Math.min(u0, u1) + len * t : (u0 + u1) / 2, v = along ? (v0 + v1) / 2 : Math.min(v0, v1) + wid * t;
        this.plants.push({ kind: 'hedge', x: f.x + f.nx * v - f.ny * u, y: f.y + f.ny * v + f.nx * u, z: z0, len: L / n + 0.05, wid: along ? wid : len, hgt: z1 - z0, rot, color: m });
      }
      return;
    }
    const p = (u: number, v: number, z: number): V => [f.x + f.nx * v - f.ny * u, f.y + f.ny * v + f.nx * u, z];
    const c = [p(u0, v0, z0), p(u1, v0, z0), p(u1, v1, z0), p(u0, v1, z0), p(u0, v0, z1), p(u1, v0, z1), p(u1, v1, z1), p(u0, v1, z1)];
    for (const [i, j, k, l] of [[0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7], [4, 5, 6, 7]]) this.quad(m, c[i], c[j], c[k], c[l]);
  }
  /** `tile` (m): große Teile in Kacheln dieser Kantenlänge aufteilen, damit die Kamera Kacheln außerhalb des Bildes
   *  gar nicht erst zeichnet (Nachbarschaft: ein Netz je Material über das ganze Gelände wäre nie aus dem Bild). */
  group(mats: Record<Mat, MeshStandardMaterial>, tile = 0): Group {
    const it = this.groupSteps(mats, tile);
    let r = it.next();
    while (!r.done) r = it.next();
    return r.value;
  }
  /** Wie `group`, hält aber zwischendurch an (`yield`): nach den Kacheln eines großen Materials und je Pflanzenart. */
  *groupSteps(mats: Record<Mat, MeshStandardMaterial>, tile = 0): Generator<void, Group, void> {
    const g = new Group();
    const pieces: [Mat, number[], number[]][] = [];
    for (const [m, pos] of this.parts) {
      const uv = this.uvs.get(m)!;
      if (!tile || pos.length < 9 * 1500) { pieces.push([m, pos, uv]); continue; }
      const cells = new Map<string, [number[], number[]]>();
      for (let i = 0, t = 0; i < pos.length; i += 9, t += 6) {
        const cx = Math.floor((pos[i] + pos[i + 3] + pos[i + 6]) / 3 / tile), cz = Math.floor((pos[i + 2] + pos[i + 5] + pos[i + 8]) / 3 / tile);
        const k = cx + ':' + cz; let c = cells.get(k);
        if (!c) cells.set(k, (c = [[], []]));
        for (let j = 0; j < 9; j++) c[0].push(pos[i + j]);
        for (let j = 0; j < 6; j++) c[1].push(uv[t + j]);
      }
      // kleine Kacheln wieder zusammen (sonst viele Zeichenaufrufe für wenige Dreiecke)
      const rest: [number[], number[]] = [[], []];
      for (const [p, u] of cells.values()) {
        if (p.length >= 9 * 600) pieces.push([m, p, u]);
        else { for (const x of p) rest[0].push(x); for (const x of u) rest[1].push(x); }
      }
      if (rest[0].length) pieces.push([m, rest[0], rest[1]]);
      yield;
    }
    for (const [m, pos, uv] of pieces) {
      const geo = new BufferGeometry();
      geo.setAttribute('position', new Float32BufferAttribute(pos, 3));
      geo.setAttribute('uv', new Float32BufferAttribute(uv, 2));
      // Sitzfarben tragen glatte Schalen (hifi/surfaces.ts schaltet die Facetten ab): Flächennormalen mitgeben
      if (m.startsWith('seat')) geo.computeVertexNormals();
      const mesh = new Mesh(geo, mats[m]);
      mesh.castShadow = m !== 'glass' && m !== 'pad' && m !== 'asphalt' && m !== 'parkLawn' && m !== 'gravel' && m !== 'water';
      mesh.userData.mat = m;
      mesh.receiveShadow = true;
      g.add(mesh);
      if (g.children.length % 12 === 0) yield;
    }
    if (this.plants.length) {
      // Farben der Sträucher und Hecken aus der Palette (Materialname → Farbe)
      const list = this.plants.map((p) => (p.kind !== 'tree' && mats[p.color as Mat] ? { ...p, color: '#' + mats[p.color as Mat].color.getHexString() } : p));
      g.add(yield* buildFloraSteps(list));
    }
    return g;
  }
}

