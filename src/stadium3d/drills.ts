// =============================================================================
// STADION IN 3D – TRAINING AUF DEN PLÄTZEN (Wunsch Pascal 15.12.2026: auf jedem
// Trainingsplatz ein anderes Training, jeder zweite mit deutlich weniger
// Spielern oder nur Torwarttraining). Sechs Übungen; große (gemischte Übung,
// Spielform, Torschuss) und kleine (Torwarttraining, Athletik, Rondo) wechseln
// sich ab, die Reihenfolge ist je Standort fest. Spieler sind Darsteller mit
// `player` (trainingSquad.ts zeigt sie als fertige Spielerfiguren), Torhüter
// mit `keeper`, Bälle fliegen nur zwischen zwei Füßen bzw. aufs Tor.
// Ohne DOM, fest je Standort.
// =============================================================================
import type { Acc } from './acc';
import type { Frame } from './layout';
import type { Mat } from './palette';
import { hash } from './plants';
import { goalFrame } from './campus';

type Kind = 'mixed' | 'game' | 'shoot' | 'keeper' | 'sprint' | 'rondo';
const BIG: Kind[] = ['mixed', 'game', 'shoot'], SMALL: Kind[] = ['keeper', 'sprint', 'rondo'];
/** Torwarttrikots und Trainer im Trainingsanzug. */
const KEEPER = ['#2f8f5b', '#e0892a', '#3c6fb8'], COACH = '#2a2f3a';

const USED = new WeakMap<Acc, Set<Kind>>();
const world = (f: Frame, u: number, v: number): [number, number] => [f.x + f.nx * v - f.ny * u, f.y + f.ny * v + f.nx * u];

/**
 * Training auf einem Platz: `u0`–`u1` Länge (Tore an beiden Enden), `v0`–`v1` Breite. `slot` = Nummer des Platzes im
 * Zentrum (gerade = große Übung, ungerade = kleine), `n` = Spieler für eine große Übung.
 */
export function session(acc: Acc, f: Frame, u0: number, u1: number, v0: number, v1: number, slot: number, n: number, seed: number, scale = 1) {
  // über alle Plätze des Geländes verschieden: schon vergebene Übungen (je Bau des Modells) werden übersprungen
  const used = (USED.get(acc) ?? USED.set(acc, new Set()).get(acc))!;
  const list = slot % 2 ? SMALL : BIG, r = slot % 2 ? 0 : Math.floor(hash(seed + 7.7) * 3); // kleine: zuerst Torwarttraining
  const order = [0, 1, 2].map((j) => list[(Math.floor(slot / 2) + r + j) % 3]), kind = order.find((x) => !used.has(x)) ?? order[0];
  used.add(kind);
  const d = new Drill(acc, f, u0, u1, v0, v1, seed, scale);
  ({ mixed: () => d.mixed(n), game: () => d.game(n), shoot: () => d.shoot(n), keeper: () => d.keeper(), sprint: () => d.sprint(4 + Math.floor(hash(seed + 3) * 3)), rondo: () => d.rondo() })[kind]();
}

class Drill {
  L: number; B: number; vm: number;
  /** am hinteren Tor (u = L) statt am vorderen üben: dort verdecken Kabinenhaus und Ballfangzaun nichts */
  mir = false;
  private m(u: number) { return this.u0 + (this.mir ? this.L - u : u); }
  constructor(private acc: Acc, private f: Frame, private u0: number, private u1: number, private v0: number, private v1: number, private seed: number, private scale: number) {
    this.L = u1 - u0; this.B = v1 - v0; this.vm = (v0 + v1) / 2;
  }
  private w(u: number, v: number) { return world(this.f, this.m(u), v); }
  /** Spieler, der zwischen zwei Punkten läuft (oder bei `speed` 0 steht und nach b schaut). */
  private man(au: number, av: number, bu: number, bv: number, speed: number, phase: number, pause: number, o: { bib?: boolean; keeper?: number; coach?: boolean; rest?: 'jump' | 'clap'; face?: [number, number] } = {}) {
    this.acc.actors.push({ kind: 'person', player: o.bib ? 1 : 0, a: this.w(au, av), b: this.w(bu, bv), speed: speed * this.scale, phase, pause, tint: o.bib ? 'adYellow' : 'awning', scale: this.scale,
      shirt: o.keeper != null ? KEEPER[o.keeper % KEEPER.length] : o.coach ? COACH : undefined, keeper: o.keeper != null, rest: o.rest, face: o.face ? this.w(o.face[0], o.face[1]) : undefined });
  }
  /** Steht bei (u, v) und schaut nach (fu, fv). */
  private stand(u: number, v: number, fu: number, fv: number, o: Parameters<Drill['man']>[7] = {}) {
    const l = Math.hypot(fu - u, fv - v) || 1;
    this.man(u, v, u + ((fu - u) / l) * 0.01, v + ((fv - v) / l) * 0.01, 0, 0, 0.45, o);
  }
  private ball(au: number, av: number, bu: number, bv: number, speed: number, phase: number, lift = 0, pause = 0.22) {
    this.acc.actors.push({ kind: 'ball', a: this.w(au, av), b: this.w(bu, bv), speed, phase, tint: 'goal', pause, lift });
  }
  private cone(u: number, v: number, m: Mat = 'adYellow') { this.acc.box(m, this.f, this.m(u) - 0.14, this.m(u) + 0.14, v - 0.14, v + 0.14, 0.11, 0.42); }
  private bag(u: number, v: number) { this.acc.box('siteNet', this.f, this.m(u) - 0.5, this.m(u) + 0.5, v - 0.5, v + 0.5, 0, 0.5); }
  /** Ball liegt still (am Fuß des Trainers, im Netz). */
  private rest(u: number, v: number) { this.ball(u, v, u, v + 0.001, 0, 0, 0, 0.45); }
  /** Trainer am Rand: einfache Figur, die an der Seitenlinie auf und ab geht. */
  private sideline(u: number) { const [a, b] = [this.w(u - 6, this.v0 - 1.5), this.w(u + 6, this.v0 - 1.5)]; this.acc.actors.push({ kind: 'person', a, b, speed: 0.8, phase: hash(this.seed), tint: 'dark', pause: 0.3 }); }

  /** Gemischte Übung: Läufer, Hütchen-Reihe, Viereck mit kleinen Toren, Slalom, drei Passpaare. */
  mixed(n: number) {
    const { L, B, v0, seed } = this;
    const pt = (k: number): [number, number] => [3 + hash(k) * (L - 6), v0 + 3 + hash(k + 0.37) * (B - 6)];
    for (let i = 0; i < n; i++) { const k = seed + i * 7.3, [au, av] = pt(k), [bu, bv] = pt(k + 3.1); this.man(au, av, bu, bv, 1.25 + hash(k + 1) * 0.9, hash(k + 2), 0.03 + hash(k + 4) * 0.1, { bib: i % 2 === 0 }); }
    for (let i = 0; i < 8; i++) this.cone(L * 0.12 + i * 2, v0 + B * 0.2, i % 2 ? 'adRed' : 'adYellow');
    const sq = Math.min(20, L * 0.2), sv = Math.min(15, B * 0.25);
    for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1], [0.5, 0], [0.5, 1], [0, 0.5], [1, 0.5]]) this.cone(L * 0.58 + a * sq, v0 + B * 0.55 + b * sv);
    for (let i = 0; i < 6; i++) { const u = this.u0 + L * 0.2 + i * 1.8, v = v0 + B * 0.72 + (i % 2 ? 0.5 : -0.5); this.acc.box('adRed', this.f, u - 0.03, u + 0.03, v - 0.03, v + 0.03, 0.11, 1.7); }
    [L * 0.58 - 2, L * 0.58 + sq + 2].forEach((u, i) => goalFrame(this.acc, this.f, this.u0 + u, i ? 1 : -1, v0 + B * 0.55 + sv / 2, 1, 1.1, 0.8, 0.08));
    this.bag(L / 2 + 8, v0 - 1.7);
    // Bälle nur zwischen zwei Spielern (Wunsch Pascal 13.12.2026): zwei flache Pässe, ein hoher Ball
    for (let i = 0; i < 3; i++) {
      const k = seed + 90 + i * 4.1, dd = i === 2 ? 28 : 12 + i * 4, ang = hash(k + 5) * 6.28;
      const ua = 4 + dd / 2 + hash(k) * Math.max(0, L - 8 - dd), va = v0 + 4 + dd / 2 + hash(k + 0.37) * Math.max(0, B - 8 - dd);
      const p = (s: number): [number, number] => [ua + Math.cos(ang) * s, va + Math.sin(ang) * s];
      const [a, b, pa, pb] = [p(-dd / 2), p(dd / 2), p(-dd / 2 - 0.6), p(dd / 2 + 0.6)];
      this.stand(pa[0], pa[1], pb[0], pb[1], { bib: i % 2 === 0 }); this.stand(pb[0], pb[1], pa[0], pa[1], { bib: i % 2 === 0 });
      this.ball(a[0], a[1], b[0], b[1], i === 2 ? 16 : 11, hash(k + 2), i === 2 ? 4 : 0);
    }
    this.sideline(L / 2);
  }

  /** Spielform auf einer Hälfte: zwei Mannschaften in kurzen Läufen, Torwart im großen Tor, Abschluss vom Strafraum. */
  game(n: number) {
    const { L, B, vm, seed } = this, a = L * 0.5 + 2, b = L - 3, h = B / 2 - 7;
    for (const [u, v] of [[a, vm - h], [a, vm + h], [b, vm - h], [b, vm + h], [(a + b) / 2, vm - h], [(a + b) / 2, vm + h]]) this.cone(u, v, 'adRed');
    for (let i = 0; i < n - 2; i++) {
      const k = seed + i * 5.9, cu = a + 4 + hash(k) * (b - a - 14), cv = vm + (hash(k + 1) * 2 - 1) * (h - 3), ang = hash(k + 2) * 6.28, run = 5 + hash(k + 3) * 7;
      this.man(cu, cv, Math.min(b - 6, cu + Math.cos(ang) * run), vm + Math.max(-h, Math.min(h, cv - vm + Math.sin(ang) * run)), 1.4 + hash(k + 4) * 0.9, hash(k + 5), 0.12 + hash(k + 6) * 0.15, { bib: i % 2 === 0 });
    }
    this.man(L - 1.3, vm - 1.6, L - 1.3, vm + 1.6, 1.1, hash(seed + 9), 0.3, { keeper: 0, face: [L - 17, vm] });
    const sv = vm + (hash(seed + 11) * 2 - 1) * 6;
    this.stand(L - 17.2, sv, L, vm);
    this.ball(L - 16.6, sv, L + 0.6, vm + (hash(seed + 12) < 0.5 ? -2.6 : 2.4), 17, hash(seed + 13), 1.1, 0.35);
    // Anspiel von außen auf den Schützen
    this.stand(L - 24, vm + 14, L - 17.2, sv, { coach: true });
    this.bag(L - 25, vm + 15.5);
    this.sideline(L * 0.72);
  }

  /** Torschuss: Schlange am Strafraum, Läufer nehmen das Zuspiel an und schießen, Torwart im Tor, Trainer passt. */
  shoot(n: number) {
    this.mir = true;
    const { vm, seed } = this, q = Math.min(Math.max(3, n - 5), 8);
    this.man(1.2, vm - 1.6, 1.2, vm + 1.6, 1.1, hash(seed + 1), 0.32, { keeper: 1, face: [14, vm] });
    for (let i = 0; i < q; i++) this.stand(25 + i * 1.3, vm - 11, 0, vm, { bib: i % 2 === 0 });
    for (let j = 0; j < 2; j++) {
      const ph = (hash(seed + 2) + j * 0.5) % 1, eu = 13 + j * 1.5, ev = vm - 2.5 + j * 4;
      this.man(23, vm - 9.5, eu, ev, 2.2, ph, 0.3, { bib: j === 0 });
      this.ball(eu - 0.6, ev, -0.5, vm + (j ? -2.4 : 2.6), 18, (ph + 0.25) % 1, 0.9, 0.4);
    }
    this.stand(17, vm + 9, 13, vm, { coach: true });
    this.ball(16.4, vm + 8.4, 13.6, vm - 1.5, 9, hash(seed + 4), 0, 0.3);
    this.bag(18.5, vm + 10.5); for (let i = 0; i < 4; i++) this.rest(18 + i * 0.5, vm + 11.6);
    for (let i = 0; i < 5; i++) this.cone(16 + i * 2.5, vm - 8, i % 2 ? 'adRed' : 'adYellow');
    this.sideline(this.L / 2);
  }

  /** Nur Torwarttraining: ein Torwart im Tor mit Sprüngen, ein Trainer schießt, der zweite Torwart arbeitet am Hütchen-Parcours. */
  keeper() {
    this.mir = true;
    const { vm, seed } = this;
    this.man(1.1, vm - 2.2, 1.1, vm + 2.2, 1.6, hash(seed + 1), 0.4, { keeper: 0, rest: 'jump', face: [11.5, vm] });
    this.stand(11.5, vm, 0, vm, { coach: true });
    this.ball(10.9, vm, -0.4, vm + (hash(seed + 2) < 0.5 ? -2.4 : 2.4), 13, hash(seed + 3), 1.5, 0.3);
    this.bag(12.5, vm + 2.2); for (let i = 0; i < 5; i++) this.rest(12 + (i % 3) * 0.4, vm + 3.2 + Math.floor(i / 3) * 0.4);
    // Parcours: vier Hütchen seitlich, der zweite Torwart geht sie ab; Trainer wirft ihm zu
    for (let i = 0; i < 4; i++) this.cone(7, vm + 8 + i * 2, i % 2 ? 'adRed' : 'adYellow');
    this.man(6.2, vm + 8, 6.2, vm + 14, 1.7, hash(seed + 4), 0.25, { keeper: 2, face: [12, vm + 11] });
    this.stand(12, vm + 11, 6, vm + 11, { coach: true });
    this.sideline(this.L * 0.3);
  }

  /** Athletik: wenige Spieler laufen gemeinsam Steigerungen auf Bahnen, Koordinationsleiter und Hürden daneben. */
  sprint(n: number) {
    const { L, vm, seed } = this, s0 = L * 0.35, len = 25, ph = hash(seed + 1);
    for (let j = 0; j < n; j++) {
      const v = vm - 9 + j * 3;
      this.cone(s0 - 0.8, v - 0.9); this.cone(s0 + len + 0.8, v - 0.9, 'adRed');
      this.man(s0, v, s0 + len, v, 2.3, ph + j * 0.01, 0.32, { bib: j % 2 === 1 });
    }
    // Koordinationsleiter und Hürden
    const lv = vm + 10;
    for (let i = 0; i <= 10; i++) this.acc.box('adYellow', this.f, this.u0 + s0 + i * 0.5 - 0.03, this.u0 + s0 + i * 0.5 + 0.03, lv - 0.4, lv + 0.4, 0.11, 0.14);
    for (const dv of [-0.4, 0.4]) this.acc.box('adYellow', this.f, this.u0 + s0, this.u0 + s0 + 5, lv + dv - 0.03, lv + dv + 0.03, 0.11, 0.14);
    for (let i = 0; i < 5; i++) { const u = this.u0 + s0 + 9 + i * 1.6; this.acc.box('adRed', this.f, u - 0.03, u + 0.03, lv - 0.5, lv + 0.5, 0.42, 0.48); for (const dv of [-0.5, 0.5]) this.acc.box('adRed', this.f, u - 0.03, u + 0.03, lv + dv - 0.03, lv + dv + 0.03, 0.11, 0.48); }
    this.stand(s0 + len + 4, vm - 12, s0 + len, vm, { coach: true });
  }

  /** Rondo: sieben Spieler im Kreis passen, zwei in der Mitte jagen den Ball. */
  rondo() {
    const { L, vm, seed } = this, cu = L * 0.6, R = 6, m = 7;
    const at = (i: number): [number, number] => { const a = (i / m) * 6.283 + hash(seed) * 6.283; return [cu + Math.cos(a) * R, vm + Math.sin(a) * R]; };
    for (let i = 0; i < m; i++) { const [u, v] = at(i); this.stand(u, v, cu, vm); const [cu2, cv2] = [cu + (u - cu) * 1.25, vm + (v - vm) * 1.25]; this.cone(cu2, cv2); }
    for (let j = 0; j < 2; j++) this.man(cu - 2 + j * 4, vm - 2, cu + 2 - j * 4, vm + 2, 2.0, hash(seed + j), 0.18, { bib: true });
    for (const [i, k] of [[0, 3], [2, 5]]) { const [a, b] = [at(i), at(k)]; this.ball(a[0] + (b[0] - a[0]) * 0.06, a[1] + (b[1] - a[1]) * 0.06, b[0] + (a[0] - b[0]) * 0.06, b[1] + (a[1] - b[1]) * 0.06, 9, hash(seed + i + 4), 0, 0.25); }
    this.bag(cu, vm - R - 4);
  }
}
