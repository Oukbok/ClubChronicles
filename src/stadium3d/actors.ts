// =============================================================================
// STADION IN 3D – KLEINE ANIMATIONEN (Plan „Ein Gelände für alles“, Etappe 5;
// Wunsch Pascal: überall kleine Animationen – laufendes Training, Leute zum
// Fanshop, Baustellen, an denen etwas geschieht). Die Bauteile melden ihre
// Darsteller als `Actor` (acc.ts); hier werden daraus Figuren und Fahrzeuge,
// die `update(t)` bewegt. Ohne Bewegung (Zeit 0) stehen alle an ihrem Platz –
// Standbilder und schwache Rechner zeigen dasselbe Bild in Ruhe.
// =============================================================================
import { tramRig } from './tramModel';
import { BoxGeometry, CanvasTexture, CylinderGeometry, Group, Mesh, MeshStandardMaterial as StdMat, Quaternion, SRGBColorSpace, SphereGeometry, Vector3 } from 'three';
import type { MeshStandardMaterial } from 'three';
import type { Actor } from './acc';
import type { Mat } from './palette';
import { cloneModel } from './props';
import { People } from './people';
import { ceremonyAssets } from './ceremonyModels';
import { TrainingSquad } from './trainingSquad';
import { BALL_R, sampleBall, sampleFig, type V3 } from './drillPlay';
import { trainingMovesReady } from './trainingMoves';

/** Oberkante des Trainingsrasens (campus.ts: Platz 0,08–0,11 m, Figuren stehen auf 0,11 m). */
const PITCH_TOP = 0.11;

/** Trainingsball: weiß mit dunklen Fünfecken (klassisches Muster), einmal je Sitzung gezeichnet. */
let BALL_MAT: StdMat | null = null;
function ballMaterial(): StdMat {
  if (BALL_MAT) return BALL_MAT;
  const c = typeof document !== 'undefined' ? document.createElement('canvas') : null;
  BALL_MAT = new StdMat({ color: '#f4f4f0', roughness: 0.55 });
  if (c) {
    c.width = 256; c.height = 128; const g = c.getContext('2d')!;
    g.fillStyle = '#f4f4f0'; g.fillRect(0, 0, 256, 128); g.fillStyle = '#23262c';
    // Fünfecke auf einer Kugelkarte: zwei Reihen versetzt, Pole dunkel
    const pent = (x: number, y: number, r: number, sx: number) => { g.beginPath(); for (let k = 0; k < 5; k++) { const a = -Math.PI / 2 + (k * 2 * Math.PI) / 5; g.lineTo(x + Math.cos(a) * r * sx, y + Math.sin(a) * r); } g.closePath(); g.fill(); };
    for (let i = 0; i < 5; i++) { pent(i * 51.2 + 12, 44, 11, 1.1); pent(i * 51.2 + 38, 84, 11, 1.1); }
    g.fillRect(0, 0, 256, 8); g.fillRect(0, 120, 256, 8);
    const tex = new CanvasTexture(c); tex.colorSpace = SRGBColorSpace; BALL_MAT.map = tex;
  }
  return BALL_MAT;
}
const UPV = new Vector3(0, 1, 0);

/** Fertige Modelle der Fahrzeuge (props.ts): Datei, Länge eines Wagens und Zahl der Wagen. */
const RIG_MODEL: Partial<Record<Actor['kind'], [string, number, number]>> = { train: ['train', 17.5, 3], bus: ['bus', 9.6, 1] };
// Straßenbahn: gerechnet (tramModel.ts), das fertige Modell hatte eine verschmierte Textur (Pascal 17.12.2026)

/** Hin und zurück mit kurzem Halt an beiden Enden: 0 → 1 → 0, dazu die Laufrichtung (+1 hin, −1 zurück, 0 Halt). */
function sway(x: number, pause: number): [number, number] {
  const s = x - Math.floor(x), h = s < 0.5 ? s * 2 : 2 - s * 2, p = Math.min(0.45, pause);
  const u = Math.max(0, Math.min(1, (h - p) / (1 - 2 * p)));
  return [u, u <= 0 || u >= 1 ? 0 : s < 0.5 ? 1 : -1];
}

/** Weg über a → via… → b mit der Länge bis zu jedem Punkt. */
export function routeOf(a: { a: [number, number]; b: [number, number]; via?: [number, number][] }) {
  const pts = [a.a, ...(a.via ?? []), a.b], at = [0];
  for (let i = 1; i < pts.length; i++) at.push(at[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return { pts, at, len: at[at.length - 1] || 1 };
}

/** Einbahn-Fahrt: 0 → 1, dann von vorn; mit `stop` bremst der Wagen dorthin, hält und fährt wieder an. */
export function oneWay(x: number, stop: number | undefined, pause: number): number {
  const s = x - Math.floor(x);
  if (stop == null) return s;
  const p1 = (1 - pause) * stop, p2 = p1 + pause;
  if (s < p1) { const k = 1 - s / p1; return stop * (1 - k * k); }
  if (s < p2) return stop;
  const k = (s - p2) / (1 - p2);
  return stop + (1 - stop) * k * k;
}

export class Actors {
  group = new Group();
  count = 0;
  private people: People | null = null;
  private squad: TrainingSquad | null = null;
  /** Spieler im Training warten noch auf ihre fertigen Figuren (viewer.ts lädt sie nach und baut die Darsteller neu). */
  wantsPlayers = false;
  private balls: { mesh: Mesh; a: Actor; last?: Vector3 }[] = [];
  private v = new Vector3(); private q = new Quaternion(); private ax = new Vector3();
  private rigs: { a: Actor; g: Group; arm?: Group; shared?: boolean }[] = [];
  private routes?: Map<Actor, ReturnType<typeof routeOf>>;

  constructor(specs: Actor[], mats: Record<Mat, MeshStandardMaterial>) {
    this.count = specs.length;
    const squad = specs.filter((a) => a.kind === 'person' && a.player != null);
    this.wantsPlayers = squad.length > 0 && (!ceremonyAssets() || (squad.some((a) => a.play) && !trainingMovesReady(ceremonyAssets()!.get('player'))));
    if (squad.length && !this.wantsPlayers) { this.squad = new TrainingSquad(squad, mats); this.group.add(this.squad.group); }
    const folk = specs.filter((a) => a.kind === 'person' && (a.player == null || this.wantsPlayers));
    if (folk.length) { this.people = new People(folk, mats); this.group.add(this.people.group); }
    const ballGeo = new SphereGeometry(BALL_R, 16, 12);
    for (const a of specs) if (a.kind === 'ball') { const mesh = new Mesh(ballGeo, ballMaterial()); mesh.castShadow = true; mesh.raycast = () => {}; this.balls.push({ mesh, a }); this.group.add(mesh); }
    const wheel = new CylinderGeometry(0.48, 0.48, 0.3, 10).rotateZ(Math.PI / 2);
    const wheels = (g: Group, wd: number, zs: number[]) => { for (const z of zs) for (const x of [-wd / 2, wd / 2]) { const w = new Mesh(wheel, mats.dark); w.position.set(x, 0.48, z); w.raycast = () => {}; g.add(w); } };
    const box = (g: Group, m: Mat, w: number, h: number, d: number, x: number, y: number, z: number) => { const b = new Mesh(new BoxGeometry(w, h, d), mats[m]); b.position.set(x, y, z); b.castShadow = true; b.raycast = () => {}; g.add(b); return b; };
    for (const a of specs) {
      if (a.kind === 'person' || a.kind === 'ball') continue;
      const g = new Group();
      let arm: Group | undefined;
      const rm = RIG_MODEL[a.kind], first = rm && cloneModel(rm[0]);
      if (rm && first) {
        // Wagen dicht gekuppelt (die Enden der Modelle sind rund): Faltenbalg und Kupplung dazwischen
        const train = a.kind === 'train', pitch = rm[1] - (train ? 0.15 : 0.3);
        for (let i = 0; i < rm[2]; i++) {
          const z = (i - (rm[2] - 1) / 2) * pitch, o = i ? cloneModel(rm[0])! : first;
          o.position.z = z; if (a.kind === 'bus') o.rotation.y += Math.PI; // das Busmodell zeigt mit der Front nach −z, es fuhr sonst rückwärts
          g.add(o);
          if (i < rm[2] - 1) { box(g, 'dark', train ? 1.4 : 1.7, train ? 1.8 : 2, 1.1, 0, train ? 1.8 : 1.65, z + pitch / 2).castShadow = false; box(g, 'steel', 0.3, 0.22, 1.4, 0, 0.55, z + pitch / 2); }
        }
        this.rigs.push({ a, g, shared: true }); this.group.add(g);
        continue;
      }
      if (a.kind === 'tram') { g.add(tramRig(mats, a.tint)); this.rigs.push({ a, g }); this.group.add(g); continue; }
      if (a.kind === 'truck') { // Kipper, Front in +z
        box(g, 'dark', 2.3, 0.8, 7.4, 0, 0.5, 0); box(g, 'car', 2.5, 2.1, 2.4, 0, 1.95, 2.4); box(g, 'glass', 2.3, 0.8, 0.1, 0, 2.3, 3.62); box(g, 'scaffold', 2.5, 1.4, 4.6, 0, 1.6, -1.3);
        wheels(g, 2.3, [2.4, -1.2, -2.6]); for (const x of [-0.85, 0.85]) box(g, 'lamp', 0.4, 0.25, 0.06, x, 1.15, 3.62);
      } else if (a.kind === 'train' || a.kind === 'bus') { // Wagen, Fahrtrichtung +z
        const n = a.kind === 'train' ? 3 : 1, len = a.kind === 'train' ? 22 : 11, wd = a.kind === 'train' ? 2.9 : 2.4, ht = a.kind === 'train' ? 3.3 : 2.7;
        for (let i = 0; i < n; i++) { const z = (i - (n - 1) / 2) * (len + 0.8); box(g, 'dark', wd - 0.3, 0.6, len - 1, 0, 0.5, z); box(g, a.tint, wd, ht, len, 0, 0.8 + ht / 2, z); box(g, 'glass', wd + 0.06, ht * 0.32, len - 2.4, 0, 0.8 + ht * 0.62, z); box(g, 'roofDark', wd - 0.4, 0.25, len - 1, 0, 0.9 + ht, z);
          // Türen, Zierstreifen, Räder oder Drehgestelle, Faltenbalg zum nächsten Wagen
          for (const dz of [-len * 0.28, len * 0.28]) box(g, 'dark', wd + 0.08, ht * 0.78, 1.3, 0, 0.9 + ht * 0.41, z + dz);
          box(g, 'plaster', wd + 0.04, 0.16, len, 0, 0.8 + ht * 0.38, z);
          wheels(g, wd - 0.3, [z - len * 0.34, z + len * 0.34]);
          if (i < n - 1) box(g, 'dark', wd - 0.5, ht - 0.4, 0.8, 0, 0.8 + ht / 2, z + len / 2 + 0.4);
        }
        // Scheinwerfer und Frontscheibe an beiden Enden, Stromabnehmer bei Bahnen
        const end = (n * (len + 0.8) - 0.8) / 2;
        for (const sg of [-1, 1]) { for (const x of [-wd * 0.32, wd * 0.32]) box(g, 'lamp', 0.36, 0.22, 0.06, x, 1.25, sg * (end + 0.02)); box(g, 'glass', wd - 0.5, ht * 0.34, 0.06, 0, 0.8 + ht * 0.66, sg * (end + 0.02)); }
        if (a.kind !== 'bus') { box(g, 'steel', 0.08, 1.5, 0.08, 0, 1.7 + ht, 0); box(g, 'steel', 1.5, 0.06, 0.06, 0, 2.45 + ht, 0); }
      } else { // Bagger: Unterwagen fest, Oberwagen mit Ausleger schwenkt
        box(g, 'dark', 3.4, 0.7, 5.2, 0, 0.35, 0);
        arm = new Group(); g.add(arm);
        box(arm, 'crane', 3, 2, 4.4, 0, 1.7, 0); box(arm, 'glass', 1.2, 1, 0.1, -0.8, 2.1, 2.22);
        const b1 = box(arm, 'crane', 0.45, 0.45, 5.4, 0.8, 4, 4.2); b1.rotation.x = -0.55;
        const b2 = box(arm, 'crane', 0.4, 0.4, 4.2, 0.8, 3.6, 7.9); b2.rotation.x = 0.95;
        box(arm, 'dark', 1.1, 0.9, 1, 0.8, 1.6, 9.2);
      }
      this.rigs.push({ a, g, arm }); this.group.add(g);
    }
    this.update(0);
  }

  /** Alle Darsteller auf die Zeit `t` (Sekunden) stellen. */
  update(t: number) {
    this.people?.update(t);
    this.squad?.update(t);
    for (const b of this.balls) {
      const { mesh, a } = b;
      if (a.ball) {
        const hs = a.ball.holders, sq = this.squad;
        const p = sampleBall(a.ball.track, t, (i) => { const h = hs[i]; return h?.play ? sampleFig(h.play, t, h.scale ?? 1) : null; },
          (i) => { const h = hs[i], k = h && sq ? sq.indexOf(h) : -1; if (k < 0 || !sq) return null; const v = sq.hands(k, this.v); return v ? [v.x, v.y - PITCH_TOP, v.z] as V3 : null; });
        // Drehbuch rechnet ab Boden 0, der Trainingsrasen liegt aber auf 0,11 m (campus.ts, Figuren ebenso)
        mesh.position.set(p[0], p[1] + PITCH_TOP, p[2]);
        // rollen: Drehung aus dem Weg seit dem letzten Bild (Achse quer zur Bewegung)
        if (b.last) { this.v.subVectors(mesh.position, b.last); this.v.y = 0; const d = this.v.length(); if (d > 1e-4 && d < 3) { this.ax.crossVectors(UPV, this.v).normalize(); this.q.setFromAxisAngle(this.ax, d / BALL_R); mesh.quaternion.premultiply(this.q); } }
        (b.last ??= new Vector3()).copy(mesh.position);
        continue;
      }
      const dx = a.b[0] - a.a[0], dy = a.b[1] - a.a[1], len = Math.hypot(dx, dy) || 1;
      const [u] = sway((t * a.speed) / (2 * len) + a.phase, a.pause ?? 0.2);
      mesh.position.set(a.a[0] + dx * u, 0.27 + Math.sin(u * Math.PI) * (a.lift ?? 0), a.a[1] + dy * u);
    }
    for (const { a, g, arm } of this.rigs) {
      const dx = a.b[0] - a.a[0], dy = a.b[1] - a.a[1], len = Math.hypot(dx, dy) || 1, yaw = Math.atan2(dx, dy);
      if (a.kind === 'digger') {
        g.position.set(a.a[0], 0, a.a[1]); g.rotation.y = yaw;
        if (arm) arm.rotation.y = Math.sin(t * 0.45 + a.phase * 6) * 1.1;
        continue;
      }
      if (a.oneWay && a.via?.length) { // Fahrt über Zwischenpunkte (transit.ts: Linie biegt zum Stadion ab), Richtung je Abschnitt
        const r = (this.routes ??= new Map()).get(a) ?? routeOf(a); this.routes.set(a, r);
        const d = oneWay((t * a.speed) / r.len + a.phase, a.stop, a.pause ?? 0.1) * r.len;
        let i = 1; while (i < r.at.length - 1 && r.at[i] < d) i++;
        const p0 = r.pts[i - 1], p1 = r.pts[i], seg = r.at[i] - r.at[i - 1] || 1, k = Math.min(1, Math.max(0, (d - r.at[i - 1]) / seg));
        g.position.set(p0[0] + (p1[0] - p0[0]) * k, a.lift ?? 0, p0[1] + (p1[1] - p0[1]) * k);
        g.rotation.y = Math.atan2(p1[0] - p0[0], p1[1] - p0[1]);
        continue;
      }
      if (a.oneWay) {
        const w = oneWay((t * a.speed) / len + a.phase, a.stop, a.pause ?? 0.1);
        g.position.set(a.a[0] + dx * w, a.lift ?? 0, a.a[1] + dy * w); g.rotation.y = yaw;
        continue;
      }
      const [u, dir] = sway((t * a.speed) / (2 * len) + a.phase, a.pause ?? 0.12);
      g.position.set(a.a[0] + dx * u, a.lift ?? 0, a.a[1] + dy * u);
      // Bahnen fahren vor und zurück ohne zu wenden, Lastwagen wenden am Ende
      g.rotation.y = a.kind === 'truck' || a.kind === 'bus' ? yaw + (dir < 0 || (dir === 0 && u >= 1) ? Math.PI : 0) : yaw;
    }
  }

  dispose() {
    // Geometrie der fertigen Modelle gehört allen Kopien (props.ts) und bleibt
    const keep = new Set<unknown>();
    for (const r of this.rigs) if (r.shared) r.g.traverse((o) => keep.add(o));
    this.squad?.group.traverse((o) => keep.add(o));
    this.squad?.dispose();
    this.group.traverse((o) => { const m = o as Mesh; if (m.geometry && !keep.has(o)) m.geometry.dispose(); });
    this.people?.dispose();
  }
}
