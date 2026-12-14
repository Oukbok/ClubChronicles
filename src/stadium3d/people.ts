// =============================================================================
// STADION IN 3D – LEUTE (Wunsch Pascal 14.12.2026: die Personen auf dem Gelände
// sollen besser aussehen und sich bewegen, ohne die Grafikkarte zu belasten).
// Jede Figur besteht aus runden Teilen: Rumpf, Kopf, Haare, Ober- und
// Unterschenkel, Arme. Beim Gehen schwingen Beine und Arme gegengleich, das
// Knie beugt sich im Vorschwung, der Körper wippt leicht. Alle Figuren des
// Modells teilen sich sechs Netze (InstancedMesh) und ein Material; Hemd, Hose,
// Haut und Haar kommen als Farbe je Figur – die Zahl der Zeichenaufrufe bleibt
// gleich, egal wie viele Leute unterwegs sind.
// Fahrgäste (`ride`) sind nur in ihrem Zeitfenster zu sehen: Sie steigen aus,
// wenn ihr Wagen hält, gehen ihren Weg und verschwinden am Ziel.
// =============================================================================
import { CapsuleGeometry, Color, Group, InstancedMesh, Matrix4, MeshStandardMaterial, Quaternion, SphereGeometry, Vector3 } from 'three';
import type { BufferGeometry } from 'three';
import type { Actor } from './acc';
import type { Mat } from './palette';

const TROUSERS = ['#2b3140', '#3d3a36', '#4a5568', '#1f2a37', '#5b5346', '#6b7280', '#23303f'];
const SKIN = ['#e6c3a5', '#d9ad8c', '#c4936f', '#9c6b4c', '#f0d2b8'];
const HAIR = ['#2a2019', '#4a3526', '#8a6a43', '#b9b3aa', '#141414', '#6b4a2e'];
const hash = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const UP = new Vector3(0, 1, 0);
const HIP = 0.9, THIGH = 0.44, SHOULDER = 1.42;

export class People {
  group = new Group();
  private mat = new MeshStandardMaterial({ color: '#ffffff', roughness: 0.85, metalness: 0 });
  private torso: InstancedMesh; private head: InstancedMesh; private hair: InstancedMesh;
  private thigh: InstancedMesh; private shin: InstancedMesh; private arm: InstancedMesh;
  private m = new Matrix4(); private l = new Matrix4(); private q = new Quaternion(); private p = new Vector3(); private s = new Vector3();

  constructor(private list: Actor[], mats: Record<Mat, MeshStandardMaterial>) {
    const n = list.length;
    const mk = (geo: BufferGeometry, count: number, shadow = false) => {
      const im = new InstancedMesh(geo, this.mat, count);
      im.castShadow = shadow; im.frustumCulled = false; im.raycast = () => {};
      this.group.add(im);
      return im;
    };
    this.torso = mk(new CapsuleGeometry(0.17, 0.3, 2, 8).scale(1.22, 1, 0.78).translate(0, 1.17, 0), n, true);
    this.head = mk(new SphereGeometry(0.135, 10, 8).translate(0, 1.63, 0.01), n);
    this.hair = mk(new SphereGeometry(0.146, 10, 5, 0, Math.PI * 2, 0, Math.PI * 0.56).translate(0, 1.645, -0.012), n);
    this.thigh = mk(new CapsuleGeometry(0.085, THIGH - 0.14, 2, 6).translate(0, -THIGH / 2, 0), n * 2);
    // Unterschenkel mit angedeutetem Schuh (nach vorn gezogen)
    this.shin = mk(new CapsuleGeometry(0.068, 0.3, 2, 6).translate(0, -0.2, 0).scale(1, 1, 1.25).translate(0, 0, 0.015), n * 2);
    this.arm = mk(new CapsuleGeometry(0.052, 0.44, 2, 6).translate(0, -0.26, 0), n * 2);
    const c = new Color();
    list.forEach((a, i) => {
      const k = a.a[0] * 0.371 + a.a[1] * 0.113 + a.phase * 17 + i * 0.37;
      c.set(a.shirt ?? `#${mats[a.tint].color.getHexString()}`);
      this.torso.setColorAt(i, c); this.arm.setColorAt(i * 2, c); this.arm.setColorAt(i * 2 + 1, c);
      c.set(TROUSERS[Math.floor(hash(k + 1) * TROUSERS.length)]);
      for (const im of [this.thigh, this.shin]) { im.setColorAt(i * 2, c); im.setColorAt(i * 2 + 1, c); }
      c.set(SKIN[Math.floor(hash(k + 2) * SKIN.length)]); this.head.setColorAt(i, c);
      c.set(HAIR[Math.floor(hash(k + 3) * HAIR.length)]); this.hair.setColorAt(i, c);
    });
  }

  /** Hin und zurück mit kurzem Halt an beiden Enden: Lage 0–1 und Laufrichtung (+1 hin, −1 zurück, 0 Halt). */
  private sway(x: number, pause: number): [number, number] {
    const s = x - Math.floor(x), h = s < 0.5 ? s * 2 : 2 - s * 2, p = Math.min(0.45, pause);
    const u = Math.max(0, Math.min(1, (h - p) / (1 - 2 * p)));
    return [u, u <= 0 || u >= 1 ? 0 : s < 0.5 ? 1 : -1];
  }

  update(t: number) {
    const { m, l, q, p, s } = this;
    this.list.forEach((a, i) => {
      const dx = a.b[0] - a.a[0], dy = a.b[1] - a.a[1], len = Math.hypot(dx, dy) || 1;
      let u: number, dir: number, sc = a.scale ?? 1;
      if (a.ride) {
        const c = t * a.ride.rate + a.ride.phase, x = c - Math.floor(c), w = (x - a.ride.from) / (a.ride.to - a.ride.from);
        if (w <= 0 || w >= 1) { sc = 0; u = 0; dir = 0; } else { u = w; dir = 1; sc *= Math.min(1, w * 14, (1 - w) * 14); }
      } else [u, dir] = this.sway((t * a.speed) / (2 * len) + a.phase, a.pause ?? 0.04);
      if (!a.speed) dir = 0;
      const w = t * (3.2 + a.speed * 2.4) + a.phase * 40, walk = dir ? 1 : 0;
      const amp = walk * Math.min(0.75, 0.3 + a.speed * 0.14), idle = Math.sin(t * 0.9 + a.phase * 30) * 0.04 * (1 - walk);
      p.set(a.a[0] + dx * u, (a.lift ?? 0) + walk * Math.abs(Math.sin(w)) * 0.035 * sc, a.a[1] + dy * u);
      q.setFromAxisAngle(UP, Math.atan2(dx, dy) + (dir < 0 ? Math.PI : 0) + idle * 4);
      s.set(sc, sc, sc);
      m.compose(p, q, s);
      this.torso.setMatrixAt(i, m); this.head.setMatrixAt(i, m); this.hair.setMatrixAt(i, m);
      for (let side = 0; side < 2; side++) {
        const sg = side ? 1 : -1, ph = w + side * Math.PI, th = Math.sin(ph) * amp;
        // Oberschenkel am Hüftgelenk, Unterschenkel am Knie; im Vorschwung beugt sich das Knie
        l.makeRotationX(th).setPosition(sg * 0.095, HIP, 0);
        this.thigh.setMatrixAt(i * 2 + side, l.premultiply(m));
        const bend = th + Math.max(0, -Math.cos(ph)) * amp * 1.5;
        l.makeRotationX(bend).setPosition(sg * 0.095, HIP - Math.cos(th) * THIGH, -Math.sin(th) * THIGH);
        this.shin.setMatrixAt(i * 2 + side, l.premultiply(m));
        l.makeRotationX(-th * 0.85 + idle).setPosition(sg * 0.262, SHOULDER, 0);
        this.arm.setMatrixAt(i * 2 + side, l.premultiply(m));
      }
    });
    for (const im of [this.torso, this.head, this.hair, this.thigh, this.shin, this.arm]) im.instanceMatrix.needsUpdate = true;
  }

  dispose() { this.mat.dispose(); }
}
