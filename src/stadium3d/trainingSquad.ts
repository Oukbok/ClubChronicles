// =============================================================================
// STADION IN 3D – SPIELER IM TRAINING ALS FERTIGE FIGUREN (Fehler Pascal
// 14.12.2026: auf den Trainingsplätzen liefen noch die alten Kapsel-Figuren).
// Dieselben Tripo-Spieler wie am Finaltag (ceremonyModels.ts), hier pendeln
// sie zwischen zwei Punkten: die Hälfte im Vereinstrikot, die Hälfte im
// Leibchen. Solange die Modelle laden (oder ohne sie), zeigt people.ts die
// einfachen Figuren.
// =============================================================================
import type { Group, MeshStandardMaterial } from 'three';
import type { ActorState, CastMember } from '../engine/finalCeremony';
import type { Actor } from './acc';
import { CeremonyModels, ceremonyAssets } from './ceremonyModels';
import type { Mat } from './palette';
import { sampleFig, type FigFrame } from './drillPlay';

/** Leibchen der zweiten Gruppe. */
const BIB = '#d9e24a';
/** Hin und zurück mit kurzem Halt an beiden Enden: Lage 0–1 und Laufrichtung (+1 hin, −1 zurück, 0 Halt). */
function sway(x: number, pause: number): [number, number] {
  const s = x - Math.floor(x), h = s < 0.5 ? s * 2 : 2 - s * 2, p = Math.min(0.45, pause);
  const u = Math.max(0, Math.min(1, (h - p) / (1 - 2 * p)));
  return [u, u <= 0 || u >= 1 ? 0 : s < 0.5 ? 1 : -1];
}

export class TrainingSquad {
  group: Group;
  private models: CeremonyModels;
  private states: ActorState[];
  /** Beginn der Halt-Haltung je Darsteller (für `rest`). */
  private since: number[];

  /** Nur aufrufen, wenn `ceremonyAssets()` geladen ist. */
  constructor(private list: Actor[], mats: Record<Mat, MeshStandardMaterial>) {
    const club = `#${mats.cladClub.color.getHexString()}`;
    const cast: CastMember[] = list.map((a) => ({ role: a.keeper ? 'keeper' : 'player', team: 0, scale: a.scale ?? 1 }));
    // Torhüter und Trainer im Trainingsanzug tragen ihr eigenes Hemd (drills.ts)
    const looks = list.map((a) => a.shirt ? { shirt: a.shirt, shorts: '#1b1e24', socks: a.shirt } : { shirt: a.player ? BIB : club, shorts: '#1b1e24', socks: a.player ? '#1b1e24' : club });
    this.models = new CeremonyModels(cast, looks, ceremonyAssets()!);
    this.group = this.models.group;
    this.since = list.map(() => 0);
    this.states = list.map(() => ({ x: 0, y: 0, z: 0.11, heading: 0, moving: 0, pose: 'stand', prev: 'stand', blend: 1, since: 0, visible: true }));
  }

  /** Lage der Figur `i` zur Zeit t laut Drehbuch (null ohne Drehbuch). */
  frame(i: number, t: number): FigFrame | null { const a = this.list[i]; return a?.play ? sampleFig(a.play, t, a.scale ?? 1) : null; }
  /** Mitte zwischen den Händen der Figur `i` (Welt), für den Ball in Torwarthänden. */
  hands(i: number, out: import('three').Vector3) { return this.models.handsOf(i, out); }
  indexOf(a: Actor) { return this.list.indexOf(a); }

  update(t: number) {
    this.list.forEach((a, i) => {
      if (a.play) {
        const f = sampleFig(a.play, t, a.scale ?? 1), s = this.states[i];
        s.x = f.x; s.y = f.z; s.heading = f.h; s.moving = f.moving;
        s.clips = f.blend >= 1 ? [[f.clip, f.time, 1]] : [[f.clip, f.time, f.blend], [f.prev, f.prevTime, 1 - f.blend]];
        return;
      }
      const dx = a.b[0] - a.a[0], dy = a.b[1] - a.a[1], len = Math.hypot(dx, dy) || 1;
      const [u, dir] = sway((t * a.speed) / (2 * len) + a.phase, a.pause ?? 0.04);
      const s = this.states[i];
      s.x = a.a[0] + dx * u; s.y = a.a[1] + dy * u;
      s.heading = a.face ? Math.atan2(a.face[0] - s.x, a.face[1] - s.y) : Math.atan2(dx, dy) + (dir < 0 || (dir === 0 && u >= 1) ? Math.PI : 0);
      s.moving = dir ? a.speed : 0;
      const pose = !dir && a.rest && a.speed > 0 ? a.rest : 'stand';
      if (pose !== s.pose) { s.prev = s.pose; s.pose = pose; this.since[i] = t; }
      s.since = pose === 'stand' ? t : t - this.since[i]; s.blend = Math.min(1, (t - this.since[i]) / 0.3);
    });
    this.models.update(this.states, t);
  }

  dispose() { this.models.dispose(); }
}
