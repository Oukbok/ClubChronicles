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

  /** Nur aufrufen, wenn `ceremonyAssets()` geladen ist. */
  constructor(private list: Actor[], mats: Record<Mat, MeshStandardMaterial>) {
    const club = `#${mats.cladClub.color.getHexString()}`;
    const cast: CastMember[] = list.map((a) => ({ role: 'player', team: 0, scale: a.scale ?? 1 }));
    const looks = list.map((a) => ({ shirt: a.player ? BIB : club, shorts: '#1b1e24', socks: a.player ? '#1b1e24' : club }));
    this.models = new CeremonyModels(cast, looks, ceremonyAssets()!);
    this.group = this.models.group;
    this.states = list.map(() => ({ x: 0, y: 0, z: 0.11, heading: 0, moving: 0, pose: 'stand', prev: 'stand', blend: 1, since: 0, visible: true }));
  }

  update(t: number) {
    this.list.forEach((a, i) => {
      const dx = a.b[0] - a.a[0], dy = a.b[1] - a.a[1], len = Math.hypot(dx, dy) || 1;
      const [u, dir] = sway((t * a.speed) / (2 * len) + a.phase, a.pause ?? 0.04);
      const s = this.states[i];
      s.x = a.a[0] + dx * u; s.y = a.a[1] + dy * u;
      s.heading = Math.atan2(dx, dy) + (dir < 0 || (dir === 0 && u >= 1) ? Math.PI : 0);
      s.moving = dir ? a.speed : 0; s.since = t;
    });
    this.models.update(this.states, t);
  }

  dispose() { this.models.dispose(); }
}
