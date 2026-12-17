// =============================================================================
// STADION IN 3D – FUSSBALL-BEWEGUNGEN FÜRS TRAINING (Pascal 17.12.2026: „die
// Animationen sind krass basic“). Die Figuren des Finaltags können nur gehen,
// stehen, klatschen und jubeln; fürs Training bekommen sie die aufgenommenen
// Bewegungen der 3D-Torszene: Laufen, Pass, Annahme, Schuss, Paraden, Abwurf.
// images/stadium3d/models/training/moves.glb (Feldspieler) und moves-gk.glb
// (Torwart) enthalten nur Skelett und Aufnahmen (scripts/stadium3d/training/).
// Jede Figur hat ihr eigenes Skelett mit gleichen Knochennamen: die Aufnahmen
// werden beim Laden umgerechnet (gleiche Drehung gegenüber der Ruhehaltung im
// Raum), und Aufnahmen mit eigener Wendung verlieren ihre Drehung um die
// Hochachse – die führt das Drehbuch (drillPlay.ts), damit Übergänge nicht
// herumwirbeln.
// =============================================================================
import { AnimationClip, Quaternion, QuaternionKeyframeTrack, Vector3, VectorKeyframeTrack, type KeyframeTrack, type Object3D } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MOVES } from './trainingMoves.data';

interface RestBone { q: Quaternion; pq: Quaternion; pos: Vector3; y: number }
type RestPose = Map<string, RestBone>;
const BONE = /mixamorig/i;

/** Ruhehaltung eines Skeletts (Drehung im Raum je Knochen). */
function restPose(scene: Object3D): RestPose {
  const out: RestPose = new Map();
  scene.updateMatrixWorld(true);
  scene.traverse((o) => {
    if (!BONE.test(o.name) || !o.parent) return;
    out.set(o.name, { q: o.getWorldQuaternion(new Quaternion()), pq: o.parent.getWorldQuaternion(new Quaternion()), pos: o.position.clone(), y: o.getWorldPosition(new Vector3()).y });
  });
  return out;
}

/** Aufnahmen vom Skelett `from` auf das Skelett `to` umrechnen (wie in der Torszene). */
function convert(clips: AnimationClip[], from: RestPose, to: RestPose): AnimationClip[] {
  const hips = [...to.keys()].find((n) => /Hips$/.test(n)) ?? '';
  const size = (to.get(hips)?.y ?? 1) / (from.get(hips)?.y ?? 1);
  const pre = new Map<string, Quaternion>(), post = new Map<string, Quaternion>();
  for (const [n, b] of from) { const t = to.get(n); if (!t) continue; pre.set(n, t.pq.clone().invert().multiply(b.pq)); post.set(n, b.q.clone().invert().multiply(t.q)); }
  const q = new Quaternion(), v = new Vector3();
  return clips.map((clip) => {
    const tracks: KeyframeTrack[] = [];
    for (const tr of clip.tracks) {
      const dot = tr.name.lastIndexOf('.'), bone = tr.name.slice(0, dot), prop = tr.name.slice(dot + 1), a = pre.get(bone), b = post.get(bone);
      if (!a || !b) continue;
      const src = tr.values, val = new Float32Array(src.length);
      if (prop === 'quaternion') {
        for (let i = 0; i < src.length; i += 4) { q.set(src[i], src[i + 1], src[i + 2], src[i + 3]).premultiply(a).multiply(b); val[i] = q.x; val[i + 1] = q.y; val[i + 2] = q.z; val[i + 3] = q.w; }
        tracks.push(new QuaternionKeyframeTrack(tr.name, tr.times, val));
      } else if (prop === 'position') {
        const rb = from.get(bone)!.pos, rt = to.get(bone)!.pos;
        for (let i = 0; i < src.length; i += 3) { v.set(src[i] - rb.x, src[i + 1] - rb.y, src[i + 2] - rb.z).applyQuaternion(a).multiplyScalar(size); val[i] = rt.x + v.x; val[i + 1] = rt.y + v.y; val[i + 2] = rt.z + v.z; }
        tracks.push(new VectorKeyframeTrack(tr.name, tr.times, val));
      }
    }
    return new AnimationClip(clip.name, clip.duration, tracks);
  });
}

/** Drehung um die Hochachse aus der Hüfte nehmen (Verlauf aus trainingMoves.data.ts). */
function stripYaw(scene: Object3D, clip: AnimationClip, yaw: number[]) {
  let hips: Object3D | null = null; scene.traverse((o) => { if (!hips && /Hips$/.test(o.name)) hips = o; });
  const tr = clip.tracks.find((x) => /Hips\.quaternion$/.test(x.name)); if (!hips || !tr) return;
  scene.updateMatrixWorld(true);
  const P = new Quaternion(); ((hips as Object3D).parent ?? scene).getWorldQuaternion(P); const Pi = P.clone().invert();
  const R = new Quaternion(), q = new Quaternion(), up = new Vector3(0, 1, 0), v = tr.values, last = yaw.length - 1;
  for (let i = 0; i < tr.times.length; i++) {
    const u = Math.max(0, Math.min(1, tr.times[i] / Math.max(1e-6, clip.duration))) * last, a = Math.min(last - 1, Math.floor(u)), y = yaw[a] + (yaw[a + 1] - yaw[a]) * (u - a);
    R.setFromAxisAngle(up, -y); q.set(v[i * 4], v[i * 4 + 1], v[i * 4 + 2], v[i * 4 + 3]).premultiply(P).premultiply(R).premultiply(Pi);
    v[i * 4] = q.x; v[i * 4 + 1] = q.y; v[i * 4 + 2] = q.z; v[i * 4 + 3] = q.w;
  }
}

interface Source { rest: RestPose; clips: AnimationClip[] }
let loading: Promise<{ field: Source; gk: Source } | null> | null = null;

/** Beide Dateien laden (einmal je Sitzung); null, wenn sie fehlen. */
function loadSources(base: string) {
  loading ??= (async () => {
    try {
      const loader = new GLTFLoader();
      const [f, g] = await Promise.all([loader.loadAsync(`${base}moves.glb`), loader.loadAsync(`${base}moves-gk.glb`)]);
      return { field: { rest: restPose(f.scene), clips: f.animations }, gk: { rest: restPose(g.scene), clips: g.animations } };
    } catch { return null; }
  })();
  return loading;
}

const DONE = new WeakSet<object>();
/**
 * Die Trainingsbewegungen in die Figuren des Finaltags einhängen (`clips` je Figur). Feldspieler und Trainer bekommen
 * die Feldspieler-Aufnahmen, der Torwart zusätzlich seine eigenen. Bereits versorgte Figuren werden übersprungen.
 */
export async function addTrainingMoves(assets: Map<string, { scene: Object3D; clips: Map<string, AnimationClip> }>, base = 'assets/stadium3d/models/training/'): Promise<boolean> {
  const src = await loadSources(base); if (!src) return false;
  for (const [name, a] of assets) {
    if (DONE.has(a) || name === 'referee') continue;
    DONE.add(a);
    const rest = restPose(a.scene), keeper = name === 'keeper';
    const sets: Source[] = keeper ? [src.field, src.gk] : [src.field];
    for (const s of sets) for (const c of convert(s.clips, s.rest, rest)) {
      const m = MOVES[c.name]; if (!m || (!!m.gk !== (s === src.gk))) continue;
      if (m.yaw) stripYaw(a.scene, c, m.yaw);
      a.clips.set(c.name, c);
    }
  }
  return true;
}
/** Sind die Trainingsbewegungen schon da (für die Ersatz-Figuren)? */
export const trainingMovesReady = (a: { clips: Map<string, AnimationClip> } | undefined) => !!a?.clips.has('jog_forward');
