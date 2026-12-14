// =============================================================================
// STADION IN 3D – SPIELER FÜR EINLAUFEN UND SIEGEREHRUNG. Figuren wie in
// people.ts (runde Teile, alle zusammen wenige InstancedMesh), aber mit Trikot,
// Hose, Stutzen und Schuhen und mit Haltungen aus engine/finalCeremony.ts:
// stehen, gehen, klatschen, winken, Arme hoch, springen, Pokal vor der Brust
// halten, Pokal recken, Hand geben. Die Arme zeigen je Haltung in eine Richtung
// im Körper (außen/oben/vorn); Übergänge werden gemischt.
// =============================================================================
import { CapsuleGeometry, Color, Group, InstancedMesh, Matrix4, MeshStandardMaterial, Quaternion, SphereGeometry, Vector3 } from 'three';
import type { BufferGeometry } from 'three';
import type { ActorState, CastMember, PoseId } from '../engine/finalCeremony';
import type { KitBuild } from '../data/kitEra';

/** Trikot einer Figur; `build` = ganze Ausrüstung aus dem Trikot-Baukasten (für die fertigen Figuren). */
export interface FigureLook { shirt: string; shorts: string; socks: string; build?: KitBuild }
const SKIN = ['#e6c3a5', '#d9ad8c', '#c4936f', '#9c6b4c', '#f0d2b8', '#7a5038'];
const HAIR = ['#2a2019', '#4a3526', '#8a6a43', '#141414', '#6b4a2e', '#b58a52'];
const hash = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const UP = new Vector3(0, 1, 0), DOWN = new Vector3(0, -1, 0);
const HIP = 0.9, THIGH = 0.44, SHOULDER = 1.42;

/** Armrichtung je Haltung im Körper (x = nach außen, y = oben, z = vorn); t = Zeit seit Beginn der Haltung. */
function armDir(pose: PoseId, side: 0 | 1, t: number, ph: number, out: Vector3) {
  const right = side === 1;
  switch (pose) {
    case 'clap': { const c = Math.sin(t * 15 + ph) * 0.12; return out.set(-0.3 + c, -0.5, 1); }
    case 'wave': return right ? out.set(0.45 + Math.sin(t * 7 + ph) * 0.28, 0.9, 0.15) : out.set(0.06, -1, 0);
    case 'armsUp': return out.set(0.5, 1, 0.12);
    case 'jump': { const k = Math.sin(t * 9 + ph) * 0.12; return out.set(0.42 + k, 1, 0.1); }
    case 'hold': return out.set(-0.42, -0.3, 1);
    case 'lift': return out.set(-0.12, 1, 0.12);
    case 'hand': return right ? out.set(-0.05, -0.55, 1) : out.set(0.06, -1, 0);
    default: return out.set(0.07, -1, 0);
  }
}

export class CeremonyFigures {
  group = new Group();
  private mat = new MeshStandardMaterial({ color: '#ffffff', roughness: 0.78, metalness: 0 });
  private parts: Record<'torso' | 'head' | 'hair' | 'thigh' | 'shin' | 'boot' | 'sleeve' | 'fore', InstancedMesh>;
  private m = new Matrix4(); private l = new Matrix4(); private q = new Quaternion(); private p = new Vector3(); private s = new Vector3();
  private d = new Vector3(); private d2 = new Vector3(); private qa = new Quaternion();

  constructor(private cast: CastMember[], looks: FigureLook[]) {
    const n = cast.length;
    const mk = (geo: BufferGeometry, count: number, shadow = false) => {
      const im = new InstancedMesh(geo, this.mat, count);
      im.castShadow = shadow; im.frustumCulled = false; im.raycast = () => {};
      this.group.add(im);
      return im;
    };
    this.parts = {
      torso: mk(new CapsuleGeometry(0.18, 0.3, 3, 10).scale(1.2, 1, 0.74).translate(0, 1.17, 0), n, true),
      head: mk(new SphereGeometry(0.125, 12, 10).scale(0.92, 1.08, 1).translate(0, 1.66, 0.01), n, true),
      hair: mk(new SphereGeometry(0.134, 12, 6, 0, Math.PI * 2, 0, Math.PI * 0.5).scale(0.94, 1, 1).translate(0, 1.685, -0.012), n),
      thigh: mk(new CapsuleGeometry(0.09, THIGH - 0.16, 2, 8).translate(0, -THIGH / 2, 0), n * 2, true),
      shin: mk(new CapsuleGeometry(0.066, 0.3, 2, 8).translate(0, -0.21, 0), n * 2),
      boot: mk(new CapsuleGeometry(0.055, 0.14, 2, 6).rotateX(Math.PI / 2).translate(0, -0.41, 0.05), n * 2),
      sleeve: mk(new CapsuleGeometry(0.062, 0.14, 2, 8).translate(0, -0.1, 0), n * 2),
      fore: mk(new CapsuleGeometry(0.048, 0.3, 2, 6).translate(0, -0.34, 0), n * 2),
    };
    const c = new Color();
    cast.forEach((a, i) => {
      const look = looks[i];
      const set = (k: keyof CeremonyFigures['parts'], col: string, both = false) => { c.set(col); if (both) { this.parts[k].setColorAt(i * 2, c); this.parts[k].setColorAt(i * 2 + 1, c); } else this.parts[k].setColorAt(i, c); };
      const skin = SKIN[Math.floor(hash(i + 2.3) * SKIN.length)];
      set('torso', look.shirt); set('sleeve', look.shirt, true);
      set('thigh', look.shorts, true); set('shin', look.socks, true);
      set('boot', a.role === 'official' ? '#1c1c1c' : '#202326', true);
      // Anzug des Präsidenten: lange Ärmel
      set('fore', a.role === 'official' ? look.shirt : skin, true);
      set('head', skin);
      set('hair', a.role === 'official' ? '#9d9a94' : HAIR[Math.floor(hash(i + 7.1) * HAIR.length)]);
    });
    for (const im of Object.values(this.parts)) if (im.instanceColor) im.instanceColor.needsUpdate = true;
  }

  update(states: ActorState[], time: number) {
    const { m, l, q, p, s, d, d2, qa } = this;
    const P = this.parts;
    states.forEach((a, i) => {
      const c = this.cast[i], sc = a.visible ? c.scale : 0, ph = hash(i * 1.7) * 6.28;
      const walk = a.moving > 0 ? 1 : 0;
      const w = time * (3 + a.moving * 2.6) + ph * 6, amp = walk * Math.min(0.8, 0.34 + a.moving * 0.17);
      // Springen beim Jubel, im Stehen leichtes Wiegen
      const jump = a.pose === 'jump' ? Math.max(0, Math.sin(a.since * 5.2 + ph)) * 0.32 * a.blend : 0;
      p.set(a.x, a.z + jump + walk * Math.abs(Math.sin(w)) * 0.03, a.y).multiplyScalar(1);
      q.setFromAxisAngle(UP, a.heading + (walk ? 0 : Math.sin(time * 0.8 + ph) * 0.05));
      s.set(sc, sc, sc);
      m.compose(p, q, s);
      P.torso.setMatrixAt(i, m); P.head.setMatrixAt(i, m); P.hair.setMatrixAt(i, m);
      const tuck = jump > 0.05 ? 0.5 : 0;
      for (let side = 0; side < 2; side++) {
        const sg = side ? 1 : -1, phase = w + side * Math.PI, th = Math.sin(phase) * amp + tuck;
        l.makeRotationX(th).setPosition(sg * 0.1, HIP, 0);
        P.thigh.setMatrixAt(i * 2 + side, l.premultiply(m));
        const bend = th + Math.max(0, -Math.cos(phase)) * amp * 1.5 - tuck * 1.6;
        l.makeRotationX(bend).setPosition(sg * 0.1, HIP - Math.cos(th) * THIGH, -Math.sin(th) * THIGH);
        P.shin.setMatrixAt(i * 2 + side, l.clone().premultiply(m));
        P.boot.setMatrixAt(i * 2 + side, l.premultiply(m));
        // Arme: beim Gehen pendeln, sonst Richtung der Haltung (gemischt mit der vorigen)
        if (walk && (a.pose === 'stand' || a.pose === 'hold' && c.role !== 'official')) {
          const sw = -Math.sin(phase) * amp * 0.85;
          d.set(0.07, -Math.cos(sw), -Math.sin(sw));
          if (a.pose === 'hold') armDir('hold', side as 0 | 1, a.since, ph, d);
        } else {
          armDir(a.pose, side as 0 | 1, a.since, ph, d); armDir(a.prev, side as 0 | 1, a.since, ph, d2);
          d.normalize(); d2.normalize(); d.lerp(d2, 1 - a.blend);
        }
        d.x *= sg; d.normalize();
        qa.setFromUnitVectors(DOWN, d);
        l.makeRotationFromQuaternion(qa).setPosition(sg * 0.255, SHOULDER, 0);
        l.premultiply(m);
        P.sleeve.setMatrixAt(i * 2 + side, l); P.fore.setMatrixAt(i * 2 + side, l);
      }
    });
    for (const im of Object.values(P)) im.instanceMatrix.needsUpdate = true;
  }

  dispose() { for (const im of Object.values(this.parts)) im.geometry.dispose(); this.mat.dispose(); }
}
