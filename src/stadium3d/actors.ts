// =============================================================================
// STADION IN 3D – KLEINE ANIMATIONEN (Plan „Ein Gelände für alles“, Etappe 5;
// Wunsch Pascal: überall kleine Animationen – laufendes Training, Leute zum
// Fanshop, Baustellen, an denen etwas geschieht). Die Bauteile melden ihre
// Darsteller als `Actor` (acc.ts); hier werden daraus Figuren und Fahrzeuge,
// die `update(t)` bewegt. Ohne Bewegung (Zeit 0) stehen alle an ihrem Platz –
// Standbilder und schwache Rechner zeigen dasselbe Bild in Ruhe.
// =============================================================================
import { BoxGeometry, CylinderGeometry, Group, InstancedMesh, Matrix4, Mesh, Quaternion, SphereGeometry, Vector3 } from 'three';
import type { MeshStandardMaterial } from 'three';
import type { Actor } from './acc';
import type { Mat } from './palette';

const UP = new Vector3(0, 1, 0);
/** Hin und zurück mit kurzem Halt an beiden Enden: 0 → 1 → 0, dazu die Laufrichtung (+1 hin, −1 zurück, 0 Halt). */
function sway(x: number, pause: number): [number, number] {
  const s = x - Math.floor(x), h = s < 0.5 ? s * 2 : 2 - s * 2, p = Math.min(0.45, pause);
  const u = Math.max(0, Math.min(1, (h - p) / (1 - 2 * p)));
  return [u, u <= 0 || u >= 1 ? 0 : s < 0.5 ? 1 : -1];
}

export class Actors {
  group = new Group();
  count = 0;
  private people: { mesh: InstancedMesh; head: InstancedMesh; list: Actor[] }[] = [];
  private rigs: { a: Actor; g: Group; arm?: Group }[] = [];
  private m = new Matrix4(); private q = new Quaternion(); private p = new Vector3(); private s = new Vector3();

  constructor(specs: Actor[], mats: Record<Mat, MeshStandardMaterial>) {
    this.count = specs.length;
    const body = new CylinderGeometry(0.2, 0.26, 1.5, 7).translate(0, 0.75, 0), head = new SphereGeometry(0.18, 7, 5).translate(0, 1.68, 0);
    const byTint = new Map<Mat, Actor[]>();
    for (const a of specs) if (a.kind === 'person') byTint.set(a.tint, [...(byTint.get(a.tint) ?? []), a]);
    for (const [tint, list] of byTint) {
      const mesh = new InstancedMesh(body, mats[tint], list.length), hd = new InstancedMesh(head, mats.house, list.length);
      mesh.castShadow = true; mesh.frustumCulled = false; hd.frustumCulled = false;
      mesh.raycast = () => {}; hd.raycast = () => {};
      this.people.push({ mesh, head: hd, list }); this.group.add(mesh, hd);
    }
    const box = (g: Group, m: Mat, w: number, h: number, d: number, x: number, y: number, z: number) => { const b = new Mesh(new BoxGeometry(w, h, d), mats[m]); b.position.set(x, y, z); b.castShadow = true; b.raycast = () => {}; g.add(b); return b; };
    for (const a of specs) {
      if (a.kind === 'person') continue;
      const g = new Group();
      let arm: Group | undefined;
      if (a.kind === 'truck') { // Kipper, Front in +z
        box(g, 'dark', 2.3, 0.8, 7.4, 0, 0.5, 0); box(g, 'car', 2.5, 2.1, 2.4, 0, 1.95, 2.4); box(g, 'glass', 2.3, 0.8, 0.1, 0, 2.3, 3.62); box(g, 'scaffold', 2.5, 1.4, 4.6, 0, 1.6, -1.3);
      } else if (a.kind === 'tram' || a.kind === 'train' || a.kind === 'bus') { // Wagen, Fahrtrichtung +z
        const n = a.kind === 'train' ? 3 : a.kind === 'tram' ? 2 : 1, len = a.kind === 'train' ? 22 : a.kind === 'tram' ? 13 : 11, wd = a.kind === 'train' ? 2.9 : 2.4, ht = a.kind === 'train' ? 3.3 : 2.7;
        for (let i = 0; i < n; i++) { const z = (i - (n - 1) / 2) * (len + 0.8); box(g, 'dark', wd - 0.3, 0.6, len - 1, 0, 0.5, z); box(g, a.tint, wd, ht, len, 0, 0.8 + ht / 2, z); box(g, 'glass', wd + 0.06, ht * 0.32, len - 2.4, 0, 0.8 + ht * 0.62, z); box(g, 'roofDark', wd - 0.4, 0.25, len - 1, 0, 0.9 + ht, z); }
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
    for (const { mesh, head, list } of this.people) {
      list.forEach((a, i) => {
        const dx = a.b[0] - a.a[0], dy = a.b[1] - a.a[1], len = Math.hypot(dx, dy) || 1;
        const [u, dir] = sway((t * a.speed) / (2 * len) + a.phase, a.pause ?? 0.04);
        const sc = a.scale ?? 1, bob = dir ? Math.abs(Math.sin(t * 9 + a.phase * 40)) * 0.07 : 0;
        this.p.set(a.a[0] + dx * u, bob, a.a[1] + dy * u);
        this.q.setFromAxisAngle(UP, Math.atan2(dx, dy) + (dir < 0 ? Math.PI : 0));
        this.s.set(sc, sc, sc);
        this.m.compose(this.p, this.q, this.s);
        mesh.setMatrixAt(i, this.m); head.setMatrixAt(i, this.m);
      });
      mesh.instanceMatrix.needsUpdate = true; head.instanceMatrix.needsUpdate = true;
    }
    for (const { a, g, arm } of this.rigs) {
      const dx = a.b[0] - a.a[0], dy = a.b[1] - a.a[1], len = Math.hypot(dx, dy) || 1, yaw = Math.atan2(dx, dy);
      if (a.kind === 'digger') {
        g.position.set(a.a[0], 0, a.a[1]); g.rotation.y = yaw;
        if (arm) arm.rotation.y = Math.sin(t * 0.45 + a.phase * 6) * 1.1;
        continue;
      }
      const [u, dir] = sway((t * a.speed) / (2 * len) + a.phase, a.pause ?? 0.12);
      g.position.set(a.a[0] + dx * u, a.lift ?? 0, a.a[1] + dy * u);
      // Bahnen fahren vor und zurück ohne zu wenden, Lastwagen wenden am Ende
      g.rotation.y = a.kind === 'truck' || a.kind === 'bus' ? yaw + (dir < 0 || (dir === 0 && u >= 1) ? Math.PI : 0) : yaw;
    }
  }

  dispose() {
    this.group.traverse((o) => { const m = o as Mesh; if (m.geometry) m.geometry.dispose(); });
  }
}
