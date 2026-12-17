// =============================================================================
// STADION IN 3D – TRAINING AUF DEN PLÄTZEN (Wunsch Pascal 15.12.2026: auf jedem
// Trainingsplatz ein anderes Training, jeder zweite mit deutlich weniger
// Spielern oder nur Torwarttraining). Sechs Übungen; große (gemischte Übung,
// Spielform, Torschuss) und kleine (Torwarttraining, Athletik, Rondo) wechseln
// sich ab, die Reihenfolge ist je Standort fest. Spieler sind Darsteller mit
// `player` (trainingSquad.ts zeigt sie als fertige Spielerfiguren), Torhüter
// mit `keeper`. Seit 17.12.2026 (Pascal: „die Bälle warpen nur herum“, „krass
// basic“) ist jede Übung ein Drehbuch (drillPlay.ts): Pass, Annahme, Schuss,
// Parade, Abwurf mit aufgenommenen Bewegungen, der Ball bewegt sich nur durch
// einen Fuß- oder Handkontakt. Ohne DOM, fest je Standort.
// =============================================================================
import type { Acc, Actor } from './acc';
import type { Frame } from './layout';
import type { Mat } from './palette';
import { hash } from './plants';
import { goalFrame } from './campus';
import { BALL_R, Ball, Fig, footBall, heading, sampleFig, hitTime, local, passTime, sampleBall, settle, type BallTrack, type V2, type V3 } from './drillPlay';
import { MOVES } from './trainingMoves.data';

/** Torwart geht mit dem Ball in beiden Händen (eigene Aufnahme statt Gehen mit schwingenden Armen). */
const CARRY = 'md_goalkeeper_ballwalkf';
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

interface Who { bib?: boolean; keeper?: number; coach?: boolean }

class Drill {
  L: number; B: number; vm: number;
  /** am hinteren Tor (u = L) statt am vorderen üben: dort verdecken Kabinenhaus und Ballfangzaun nichts */
  mir = false;
  private figs: { f: Fig; who: Who; period: number; shift: number; actor?: Actor }[] = [];
  private m(u: number) { return this.u0 + (this.mir ? this.L - u : u); }
  constructor(private acc: Acc, private f: Frame, private u0: number, private u1: number, private v0: number, private v1: number, private seed: number, private scale: number) {
    this.L = u1 - u0; this.B = v1 - v0; this.vm = (v0 + v1) / 2;
  }
  private w(u: number, v: number): V2 { return world(this.f, this.m(u), v); }
  private cone(u: number, v: number, m: Mat = 'adYellow') { this.acc.box(m, this.f, this.m(u) - 0.14, this.m(u) + 0.14, v - 0.14, v + 0.14, 0.11, 0.42); }
  private bag(u: number, v: number) { this.acc.box('siteNet', this.f, this.m(u) - 0.5, this.m(u) + 0.5, v - 0.5, v + 0.5, 0, 0.5); }
  /** Ball liegt still (im Sack, am Rand). */
  private rest(u: number, v: number) { const p = this.w(u, v); this.balls([new Ball([p[0], BALL_R, p[1]]).track(10)], []); }

  /** Neue Figur bei (u, v) mit Blick zu (fu, fv). */
  private cast(u: number, v: number, fu: number, fv: number, who: Who = {}): Fig {
    const p = this.w(u, v), idle = who.keeper != null ? 'goalkeeper_idle' : who.coach ? 'md_iddle_stand' : 'offensive_idle';
    const f = new Fig(p[0], p[1], heading(p, this.w(fu, fv)), this.scale * (0.97 + hash(this.seed + this.figs.length * 3.7) * 0.06), idle);
    this.figs.push({ f, who, period: 0, shift: 0 });
    return f;
  }
  /** Ablauf der Figur festschreiben (Schleife `period`, um `shift` Sekunden versetzt). */
  private done(f: Fig, period: number, shift = 0) { const e = this.figs.find((x) => x.f === f)!; e.period = period; e.shift = shift; }
  /** Bälle mit ihren Abläufen anmelden; `who` = Figuren, die den Ball halten oder führen (Index in BallSeg.fig). */
  private balls(tracks: BallTrack[], who: Fig[], shifts: number[] = []) {
    tracks.forEach((tr, i) => { const p = tr.segs[0].a; this.acc.actors.push({ kind: 'ball', a: [p[0], p[2]], b: [p[0], p[2]], speed: 0, phase: 0, tint: 'goal', ball: { track: { ...tr, shift: shifts[i] ?? 0 }, holders: who.map((f) => this.actorOf(f)) } }); });
  }
  private actorOf(f: Fig): Actor {
    const e = this.figs.find((x) => x.f === f)!;
    if (e.actor) return e.actor;
    const tr = f.track(e.period || f.t), o = e.who;
    e.actor = { kind: 'person', player: o.bib ? 1 : 0, a: [tr.segs[0].x, tr.segs[0].z], b: [tr.segs[0].x, tr.segs[0].z], speed: 1, phase: 0, pause: 0, tint: o.bib ? 'adYellow' : 'awning', scale: f.scale,
      shirt: o.keeper != null ? KEEPER[o.keeper % KEEPER.length] : o.coach ? COACH : undefined, keeper: o.keeper != null, play: { ...tr, shift: e.shift } };
    return e.actor;
  }
  /** Alle Figuren als Darsteller anmelden (nach den Bällen, die sie schon kennen). */
  private flush() { for (const e of this.figs) this.acc.actors.push(this.actorOf(e.f)); this.figs = []; }

  // ---------------------------------------------------------------------------
  // Bausteine
  // ---------------------------------------------------------------------------

  /**
   * Passpaar: A und B passen sich den Ball zu, jeder nimmt erst an und spielt dann zurück. Beginnt und endet mit dem
   * Ball vor A (Lage aus einer Probe-Annahme), damit die Schleife ohne Sprung schließt. Liefert die Dauer der Schleife.
   */
  private pair(a: V2, b: V2, t0: number, o: { bibA?: boolean; bibB?: boolean; fast?: number; gap?: number } = {}): number {
    const [pa, pb] = [this.w(a[0], a[1]), this.w(b[0], b[1])], hAB = heading(pa, pb), hBA = heading(pb, pa);
    const A = this.cast(a[0], a[1], b[0], b[1], { bib: o.bibA }), Bf = this.cast(b[0], b[1], a[0], a[1], { bib: o.bibB });
    const gap = o.gap ?? 1.5, fast = o.fast ?? 1, trap = 'md_trapping_back';
    // Annahmepunkte: etwas vor der Grundposition, Ball kommt von vorn
    const cA = local(pa[0], pa[1], hAB, 0.1, 0.9), cB = local(pb[0], pb[1], hBA, -0.1, 0.9);
    // Probe-Annahme bei A: wo liegt der Ball danach, wo steht A?
    const probe = new Fig(pa[0], pa[1], hAB, A.scale); probe.touch(trap, 5, cA, heading(cA, pb)); const sA = settle(probe);
    A.x = probe.x; A.z = probe.z; A.h = probe.h;
    const ball = new Ball(sA);
    // A spielt zu B
    const k1 = t0, d1 = Math.hypot(cB[0] - sA[0], cB[1] - sA[2]), T1 = passTime(d1, fast);
    A.hold(k1 - 0.6, heading([sA[0], sA[2]], cB)); A.touch(hash(this.seed + t0) < 0.5 ? 'md_short_passr' : 'md_short_passl', k1, [sA[0], sA[2]], heading([sA[0], sA[2]], cB));
    ball.rest(k1).roll(cB, k1 + T1);
    Bf.touch(trap, k1 + T1, cB, heading(cB, [sA[0], sA[2]]));
    const sB = settle(Bf); ball.roll([sB[0], sB[2]], k1 + T1 + 0.35, 0.75);
    // B spielt zurück
    const k2 = k1 + T1 + gap, d2 = Math.hypot(cA[0] - sB[0], cA[1] - sB[2]), T2 = passTime(d2, fast);
    Bf.hold(k2 - 0.6, heading([sB[0], sB[2]], cA)); Bf.touch(hash(this.seed + t0 + 1) < 0.5 ? 'md_short_passl' : 'md_short_passr', k2, [sB[0], sB[2]], heading([sB[0], sB[2]], cA));
    ball.rest(k2).roll(cA, k2 + T2);
    A.touch(trap, k2 + T2, cA, heading(cA, [sB[0], sB[2]]));
    ball.roll([sA[0], sA[2]], k2 + T2 + 0.35, 0.75);
    const period = k2 + T2 + gap + (k1 > 0 ? 0 : 0.4);
    A.close(period, [probe.x, probe.z], probe.h); Bf.close(period, pb, hBA);
    this.done(A, period); this.done(Bf, period);
    this.balls([ball.rest(period).track(period)], []);
    return period;
  }

  /** Trainer am Rand: geht ein Stück, bleibt stehen und schaut der Übung zu, geht zurück. */
  private sideline(u: number, look: V2) {
    const c = this.cast(u - 5, this.v0 - 1.6, look[0], look[1], { coach: true }), p0 = c.pos, p1 = this.w(u + 5, this.v0 - 1.6), lk = this.w(look[0], look[1]);
    const P = 30 + hash(this.seed + 4) * 8;
    c.hold(4, heading(p0, lk)).go(p1, 4 + 10 / 1.32, { pace: 'walk' }).hold(P / 2 + 6, heading(p1, lk)).go(p0, P / 2 + 6 + 10 / 1.32, { pace: 'walk' }).hold(P, heading(p0, lk));
    this.done(c, P);
  }

  // ---------------------------------------------------------------------------
  // Übungen
  // ---------------------------------------------------------------------------

  /** Gemischte Übung: drei Passpaare, Slalom mit Ball, eine Laufgruppe um das Viereck mit kleinen Toren. */
  mixed(n: number) {
    const { L, B, v0, seed } = this;
    // Hütchenreihe, Viereck mit kleinen Toren, Slalomstangen
    for (let i = 0; i < 8; i++) this.cone(L * 0.12 + i * 2, v0 + B * 0.2, i % 2 ? 'adRed' : 'adYellow');
    const sq = Math.min(20, L * 0.2), sv = Math.min(15, B * 0.25), su = L * 0.58, svv = v0 + B * 0.55;
    for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1], [0.5, 0], [0.5, 1], [0, 0.5], [1, 0.5]]) this.cone(su + a * sq, svv + b * sv);
    const poles: V2[] = [];
    for (let i = 0; i < 6; i++) { const u = L * 0.2 + i * 1.8, v = v0 + B * 0.72 + (i % 2 ? 0.5 : -0.5); poles.push([u, v]); this.acc.box('adRed', this.f, this.m(u) - 0.03, this.m(u) + 0.03, v - 0.03, v + 0.03, 0.11, 1.7); }
    [su - 2, su + sq + 2].forEach((u, i) => goalFrame(this.acc, this.f, this.u0 + u, i ? 1 : -1, svv + sv / 2, 1, 1.1, 0.8, 0.08));
    this.bag(L / 2 + 8, v0 - 1.7); for (let i = 0; i < 3; i++) this.rest(L / 2 + 7.6 + i * 0.35, v0 - 0.9);
    // drei Passpaare auf freien Flächen (12 bis 20 m)
    const lanes: [V2, V2][] = [[[L * 0.12, v0 + B * 0.32], [L * 0.12 + 14, v0 + B * 0.32]], [[L * 0.3, v0 + B * 0.42], [L * 0.3 + 12, v0 + B * 0.42 + 4]], [[L * 0.82 - 18, v0 + B * 0.3], [L * 0.82, v0 + B * 0.3]]];
    lanes.forEach(([a, b], i) => this.pair(a, b, 0.6 + hash(seed + i) * 1.5, { bibA: i % 2 === 0, bibB: i % 2 === 0, fast: 0.9 + hash(seed + i * 2) * 0.3 }));
    // Slalom: Ball am Fuß durch die Stangen, außen zurück
    const dr = this.cast(poles[0][0] - 3, poles[0][1], poles[0][0], poles[0][1], { bib: false }), ball = new Ball([0, 0, 0]);
    const way: V2[] = [[poles[0][0] - 3, poles[0][1]], ...poles.map(([u, v], i) => [u + 0.9, v + (i % 2 ? -0.8 : 0.8)] as V2), [poles[5][0] + 3, poles[5][1]], [poles[5][0] + 3, poles[5][1] + 3], [poles[0][0] - 3, poles[0][1] + 3]];
    let t = 1.5; dr.hold(t);
    for (const [u, v] of way.slice(1)) { const p = this.w(u, v); t += Math.hypot(p[0] - dr.x, p[1] - dr.z) / 2.4; dr.go(p, t); }
    const st = this.w(way[0][0], way[0][1]); t += Math.hypot(st[0] - dr.x, st[1] - dr.z) / 2.4; dr.go(st, t); dr.hold(t + 1.2, heading(st, this.w(poles[0][0], poles[0][1])));
    const Pd = t + 1.2; this.done(dr, Pd);
    const dtr = dr.track(Pd);
    ball.p = footBall(sampleFig(dtr, 1.5, dr.scale), 1.5); ball.rest(1.5).foot(0, Pd - 0.05, footBall(sampleFig(dtr, Pd - 0.05, dr.scale), Pd - 0.05)).rest(Pd);
    this.balls([ball.track(Pd)], [dr]);
    // Laufgruppe: in Zweierreihe um das Viereck
    const runners = Math.max(2, Math.min(6, n - 8)), ring: V2[] = [[su - 3, svv - 3], [su + sq + 3, svv - 3], [su + sq + 3, svv + sv + 3], [su - 3, svv + sv + 3]];
    const lap = ring.reduce((s, p, i) => { const q = ring[(i + 1) % 4], a = this.w(p[0], p[1]), b = this.w(q[0], q[1]); return s + Math.hypot(b[0] - a[0], b[1] - a[1]); }, 0), Pr = lap / 2.6;
    for (let j = 0; j < runners; j++) {
      const off = (Math.floor(j / 2) * 1.6) / 2.6, side = j % 2 ? 0.9 : -0.9, sh = (j % 2 ? 0.07 : 0) + off;
      const pts = ring.map(([u, v], i) => { const c = [[0, -1], [1, 0], [0, 1], [-1, 0]][i]; return this.w(u + c[0] * side, v + c[1] * side); });
      const r = new Fig(pts[0][0], pts[0][1], heading(pts[0], pts[1]), this.scale * (0.97 + hash(seed + j) * 0.06));
      this.figs.push({ f: r, who: { bib: j % 2 === 1 }, period: 0, shift: 0 });
      let tt = 0; for (let i = 1; i <= 4; i++) { const p = pts[i % 4]; tt += Math.hypot(p[0] - r.x, p[1] - r.z) / 2.6; r.go(p, tt); }
      this.done(r, tt, -sh);
    }
    this.sideline(L / 2, [L / 2, v0 + B / 2]);
    this.flush();
  }

  /** Spielzug: vier Spieler spielen sich über die Seite bis in den Strafraum, Abschluss, Torwart hält und schlägt ab. */
  game(n: number) {
    const { L, B, vm, seed } = this, a = L * 0.5 + 2, b = L - 3, h = B / 2 - 7;
    for (const [u, v] of [[a, vm - h], [a, vm + h], [b, vm - h], [b, vm + h], [(a + b) / 2, vm - h], [(a + b) / 2, vm + h]]) this.cone(u, v, 'adRed');
    const sd = hash(seed + 2) < 0.5 ? 1 : -1;
    const A1 = this.cast(L - 38, vm, L, vm), A2 = this.cast(L - 30, vm + sd * 13, L, vm), A3 = this.cast(L - 24, vm - sd * 2, L, vm), A4 = this.cast(L - 30, vm - sd * 8, L, vm);
    const K = this.cast(L - 1.4, vm, L - 20, vm, { keeper: 0 });
    const D = [this.cast(L - 22, vm + sd * 6, L - 30, vm, { bib: true }), this.cast(L - 18, vm - sd * 3, L - 30, vm, { bib: true }), this.cast(L - 27, vm - sd * 1, L - 30, vm, { bib: true })];
    // Annahme A1 am Anfang (Ball kommt vom Torwart)
    const pA1 = A1.pos, cA1 = local(pA1[0], pA1[1], A1.h, 0, 1.0), kPos = K.pos;
    const probe = new Fig(pA1[0], pA1[1], A1.h, A1.scale); probe.touch('md_trapping_back', 5, cA1, heading(cA1, kPos)); const s0 = settle(probe);
    A1.x = probe.x; A1.z = probe.z; A1.h = probe.h;
    const ball = new Ball(s0);
    const goalP = this.w(L, vm);
    const pass = (from: Fig, sb: V3, to: Fig, c: V2, tk: number, trap = 'md_trapping_back', fast = 1): [V3, number] => {
      const p0: V2 = [sb[0], sb[2]], d = Math.hypot(c[0] - p0[0], c[1] - p0[1]), T = passTime(d, fast);
      from.touch(d > 18 ? 'md_long_passf' : 'md_short_passr', tk, p0, heading(p0, c), { pace: 'jog' });
      ball.rest(tk).roll(c, tk + T);
      to.touch(trap, tk + T, c, trap === 'md_trapping_runf' ? heading(c, goalP) : heading(c, p0), { pace: 'jog' });
      const run = trap === 'md_trapping_runf', s: V3 = run ? (() => { const q = local(c[0], c[1], heading(c, goalP), 0, 4.6); return [q[0], BALL_R, q[1]] as V3; })() : settle(to);
      ball.roll([s[0], s[2]], tk + T + (run ? 0.95 : 0.35), run ? 0.62 : 0.75);
      return [s, tk + T];
    };
    // A1 → A2 (Flügel) → A3 (klatscht) → A4 läuft in den Strafraum, nimmt im Lauf an und schießt
    const c2 = this.w(L - 27, vm + sd * 12), c3 = this.w(L - 21, vm - sd * 1);
    let [s, tc] = pass(A1, s0, A2, c2, 1.2);
    A2.h = heading(A2.pos, c2);
    [s, tc] = pass(A2, s, A3, c3, tc + 1.4);
    A4.go(this.w(L - 24, vm - sd * 9), tc + 0.2, { pace: 'jog' });
    const c4 = this.w(L - 17, vm - sd * 6);
    A4.h = heading(A4.pos, c4);
    [s, tc] = pass(A3, s, A4, c4, tc + 1.1, 'md_trapping_runf', 1.1);
    // Schuss: Torwart pariert (Hände-Treffpunkt aus der Aufnahme), hält den Ball, steht auf und schlägt ab
    const side = sd, save = side > 0 ? 'md_goalkeeper_savemediuml' : 'md_goalkeeper_savemediumr';
    const ts = tc + 1.25, kp = K.pos, kh = heading(kp, [s[0], s[2]]);
    const hit = (MOVES[save].hit!.p), g = local(kp[0], kp[1], kh, hit[0] * K.scale, hit[2] * K.scale), gy = hit[1] * K.scale + 0.05;
    A4.touch('md_shoot_strongr', ts, [s[0], s[2]], heading([s[0], s[2]], g), { pace: 'jog' });
    const T = Math.hypot(g[0] - s[0], g[1] - s[2]) / 19, tsave = ts + T;
    ball.rest(ts).fly([g[0], gy, g[1]], tsave);
    K.hold(tsave - hitTime(save) - 0.2, kh); K.touch(save, tsave, g, kh, { start: true });
    // Abschlag mit dem Spann aus der Hand weit zu A1
    const kick = 'md_goalkeeper_volleyr', km = MOVES[kick];
    K.hold(K.t + 0.6); K.go(kp, K.t + 2.2, { pace: 'walk' }); K.hold(K.t + 0.8, heading(kp, cA1));
    const tv = K.t + hitTime(kick), vball = K.hitAt(kick)!;
    ball.hand(this.figIndex(K), tv - 0.05, vball);
    K.play(kick);
    const flyT = 2.6; ball.fly([cA1[0], BALL_R, cA1[1]], tv + flyT);
    void km;
    const period = tv + flyT + 0.01;
    // A1 nimmt den Abschlag an (wie die Probe am Anfang)
    A1.touch('md_trapping_back', period, cA1, heading(cA1, kPos), { pace: 'jog' });
    ball.at(period);
    for (const f of [A2, A3, A4]) f.close(period + 4, f === A2 ? this.w(L - 30, vm + sd * 13) : f === A3 ? this.w(L - 24, vm - sd * 2) : this.w(L - 30, vm - sd * 8), heading(f.pos, this.w(L, vm)), 'jog');
    K.close(period + 4, kp, heading(kp, this.w(L - 20, vm)), 'walk');
    // A1 startet die nächste Runde aus der Annahme: Schleife = period + 4 s, der Ball liegt die 4 s bei A1
    const P = period + 4;
    A1.hold(P);
    ball.roll([s0[0], s0[2]], period + 0.35, 0.75).rest(P);
    this.done(A1, P); this.done(A2, P); this.done(A3, P); this.done(A4, P); this.done(K, P);
    // Gegner verschieben zum Ball
    const bt = ball.track(P);
    D.forEach((d, i) => { this.shadow(d, bt, P, [A1, A2, A3, A4, K], 0.35 + i * 0.15, i); });
    this.balls([bt], this.figs.map((e) => e.f));
    // weitere Spieler: Passpaare auf der anderen Hälfte
    for (let i = 0; i < Math.min(3, Math.floor((n - 8) / 2)); i++) this.pair([L * 0.12 + i * 4, this.v0 + 6 + i * 7], [L * 0.12 + i * 4 + 13, this.v0 + 8 + i * 7], 0.5 + i * 0.9, { bibA: i % 2 === 1, bibB: i % 2 === 1 });
    this.sideline(L * 0.72, [L - 20, vm]);
    this.flush();
  }

  /** Index der Figur in der Liste, die `balls` als Halter bekommt (alle Figuren der Übung bis hierhin). */
  private figIndex(f: Fig) { return this.figs.findIndex((e) => e.f === f); }

  /** Gegenspieler verschiebt mit dem Ball: alle 1,2 s ein Stück auf die Linie Ball–Tor, mit Verzögerung. */
  private shadow(d: Fig, bt: BallTrack, P: number, _figs: Fig[], k: number, i: number) {
    const home = d.pos, goal = this.w(this.L, this.vm);
    const figAt = () => null;
    for (let t = 0.8 + i * 0.3; t < P - 1.2; t += 1.2) {
      const b = sampleBall(bt, t - 0.5, figAt), tx = home[0] + (b[0] - home[0]) * k + (goal[0] - b[0]) * 0.12, tz = home[1] + (b[2] - home[1]) * k + (goal[1] - b[2]) * 0.12;
      d.go([tx, tz], t + 1.1); d.h = heading(d.pos, [b[0], b[2]]);
    }
    d.close(P, home, heading(home, this.w(this.L - 30, this.vm)));
    this.done(d, P);
  }

  /** Torschuss: Schlange am Strafraum, Trainer spielt in den Lauf, Annahme, Schuss, Torwart pariert und rollt den Ball zum Trainer. */
  shoot(n: number) {
    this.mir = true;
    const { vm, seed } = this, q = 4, C = 10;
    const Q: V2[] = [0, 1, 2].map((i) => this.w(25 + i * 1.4, vm - 11)), goalC = this.w(0, vm);
    const kp = this.w(1.5, vm), coachP = this.w(14, vm + 9);
    const K = this.cast(1.5, vm, 14, vm, { keeper: 1 }), coach = this.cast(14, vm + 9, 17, vm - 3, { coach: true });
    const spot = (k: number): V2 => this.w(13.2 + k * 0.8, vm + 8.1);
    const balls: BallTrack[] = [];
    // ein Ablauf je Seite (gerade Runden links, ungerade rechts)
    for (let c = 0; c < 2; c++) {
      const s0 = c * C, save = c ? 'md_goalkeeper_savemediumr' : 'md_goalkeeper_savemediuml', ball = new Ball([spot(c)[0], BALL_R, spot(c)[1]]);
      // Schütze dieser Runde (nur zum Rechnen; die echten Schützen sind je Runde versetzt)
      const sh = new Fig(Q[0][0], Q[0][1], heading(Q[0], goalC), this.scale);
      const c1 = this.w(17.5, vm - 3.5 + c * 0.6), tp = s0 + 1.2, d = Math.hypot(c1[0] - spot(c)[0], c1[1] - spot(c)[1]), T = passTime(d, 1.15);
      coach.touch('md_short_passr', tp, spot(c), heading(spot(c), c1));
      ball.rest(tp).roll(c1, tp + T);
      sh.hold(s0 + 0.2); sh.touch('md_trapping_runf', tp + T, c1, heading(c1, goalC), { pace: 'jog' });
      const sb = local(c1[0], c1[1], heading(c1, goalC), 0, 4.6); ball.roll(sb, tp + T + 0.95, 0.62);
      const ts = tp + T + 1.25, kh = heading(kp, sb), hit = MOVES[save].hit!.p, g = local(kp[0], kp[1], kh, hit[0] * K.scale, hit[2] * K.scale);
      sh.touch('md_shoot_strongr', ts, sb, heading(sb, g), { pace: 'jog' });
      const tsave = ts + Math.hypot(g[0] - sb[0], g[1] - sb[1]) / 18;
      ball.rest(ts).fly([g[0], hit[1] * K.scale + 0.05, g[1]], tsave);
      K.hold(tsave - hitTime(save) - 0.1, kh); K.touch(save, tsave, g, kh, { start: true });
      // Torwart steht auf, rollt den Ball zum Trainer zurück
      const thr = 'md_goalkeeper_ballthrow', rel = MOVES[thr].release!;
      K.hold(K.t + 0.3); const back: V2 = [(K.x + kp[0]) / 2, (K.z + kp[1]) / 2]; K.go(back, K.t + 1.2, { gait: CARRY });
      K.hold(K.t + 0.5, heading(K.pos, spot(c)));
      const tr = K.t + rel.t, rp = local(K.x, K.z, K.h, rel.p[0] * K.scale, rel.p[2] * K.scale);
      ball.hand(this.figIndex(K), tr, [rp[0], BALL_R, rp[1]]);
      K.play(thr);
      ball.p = [rp[0], BALL_R, rp[1]]; ball.roll(spot(c), tr + 3.0, 0.75);
      K.go(kp, K.t + 2.0, { pace: 'walk' }); K.hold(K.t + 0.6, heading(kp, this.w(14, vm)));
      ball.rest(2 * C);
      balls.push(ball.track(2 * C));
      // echte Schützen: Schütze j schießt in Runde j (Seite j % 2), Schleife q·C
      for (let j = c; j < q; j += 2) {
        const f = this.cast(25, vm - 11, 0, vm, { bib: j % 2 === 0 });
        const base = sh.segs.filter((x) => x.t0 >= s0 - 1e-3).map((x) => ({ ...x, t0: x.t0 - s0, t1: x.t1 - s0 }));
        f.scale = sh.scale; // Wege der Aufnahmen hängen von der Größe ab: gleiche Größe wie die Vorlage
        f.segs = base; f.t = sh.t - s0; f.x = sh.x; f.z = sh.z; f.h = sh.h;
        f.go(this.w(17, vm - 6), f.t + 1.4, { pace: 'jog' });
        f.go(Q[2], C + 3, { pace: 'jog' }); f.hold(C + 3.4, heading(Q[2], goalC));
        f.go(Q[1], 2 * C + 1.6, { pace: 'walk' }); f.hold(3 * C + 1, heading(Q[1], goalC));
        f.go(Q[0], 3 * C + 2.2, { pace: 'walk' }); f.hold(q * C, heading(Q[0], goalC));
        this.done(f, q * C, j * C);
      }
    }
    K.close(2 * C, kp, heading(kp, this.w(14, vm))); coach.close(2 * C, coachP, heading(coachP, this.w(17, vm - 3)));
    this.done(K, 2 * C); this.done(coach, 2 * C);
    this.balls(balls, this.figs.map((e) => e.f), [0, 0]);
    this.bag(18.5, vm + 10.5); for (let i = 0; i < 4; i++) this.rest(18 + i * 0.5, vm + 11.6);
    for (let i = 0; i < 5; i++) this.cone(16 + i * 2.5, vm - 8, i % 2 ? 'adRed' : 'adYellow');
    void n; void seed;
    this.sideline(this.L / 2, [12, vm]);
    this.flush();
  }

  /** Torwarttraining: Trainer schießt abwechselnd links, rechts und hoch, der Torwart hält und rollt zurück; der zweite Torwart arbeitet am Hütchen-Parcours. */
  keeper() {
    this.mir = true;
    const { vm } = this, kp = this.w(1.6, vm), cp = this.w(12, vm);
    const K = this.cast(1.6, vm, 12, vm, { keeper: 0 }), coach = this.cast(12, vm, 0, vm, { coach: true });
    const kinds: [string, number][] = [['md_goalkeeper_savemediuml', 15], ['md_goalkeeper_catchhigh', 11], ['md_goalkeeper_savemediumr', 16], ['md_goalkeeper_catchlow', 10]];
    // Probe-Annahme des Trainers: Ball kommt vom Torwart zurück
    const cc = local(cp[0], cp[1], heading(cp, kp), 0, 0.8), probe = new Fig(cp[0], cp[1], heading(cp, kp), coach.scale);
    probe.touch('md_trapping_back', 5, cc, heading(cc, kp)); const s0 = settle(probe);
    coach.x = probe.x; coach.z = probe.z; coach.h = probe.h;
    const ball = new Ball(s0); let s = s0, t = 1.0;
    for (const [save, speed] of kinds) {
      const kh = heading(kp, cp), hit = MOVES[save].hit!.p, g = local(kp[0], kp[1], kh, hit[0] * K.scale, hit[2] * K.scale), gy = hit[1] * K.scale + (hit[1] > 1 ? 0.1 : 0.05);
      coach.hold(t - 0.7, heading([s[0], s[2]], g)); coach.touch('md_shoot_r', t, [s[0], s[2]], heading([s[0], s[2]], g));
      const T = Math.hypot(g[0] - s[0], g[1] - s[2]) / speed + (gy > 1.5 ? 0.35 : 0), tsave = t + T;
      ball.rest(t).fly([g[0], gy, g[1]], tsave);
      K.hold(tsave - hitTime(save) - 0.1, kh); K.touch(save, tsave, g, kh, { start: true });
      const thr = 'md_goalkeeper_ballthrow', rel = MOVES[thr].release!;
      K.hold(K.t + 0.2); K.go(kp, K.t + 1.2, { gait: CARRY }); K.h = heading(kp, cc);
      const tr = K.t + rel.t, rp = local(K.x, K.z, K.h, rel.p[0] * K.scale, rel.p[2] * K.scale);
      ball.hand(this.figIndex(K), tr, [rp[0], BALL_R, rp[1]]);
      K.play(thr);
      ball.p = [rp[0], BALL_R, rp[1]];
      const ta = tr + 1.6; ball.roll(cc, ta, 0.6);
      coach.touch('md_trapping_back', ta, cc, heading(cc, kp));
      s = settle(coach); ball.roll([s[0], s[2]], ta + 0.35, 0.75);
      K.go(kp, K.t + 1.4, { pace: 'walk', face: heading(kp, cp) }); K.hold(K.t + 0.4, heading(kp, cp));
      t = Math.max(ta + 1.8, K.t + 0.6);
    }
    const P = t - 0.6;
    K.close(P, kp, heading(kp, cp)); coach.close(P, [probe.x, probe.z], probe.h);
    ball.roll([s0[0], s0[2]], ball.t + 0.4, 0.6).rest(P);
    this.done(K, P); this.done(coach, P);
    this.balls([ball.track(P)], this.figs.map((e) => e.f));
    this.bag(12.5, vm + 2.2); for (let i = 0; i < 5; i++) this.rest(12 + (i % 3) * 0.4, vm + 3.2 + Math.floor(i / 3) * 0.4);
    // Parcours: vier Hütchen, Seitschritte hin und her, dazwischen Bereitschaft
    for (let i = 0; i < 4; i++) this.cone(7, vm + 8 + i * 2, i % 2 ? 'adRed' : 'adYellow');
    const K2 = this.cast(6.2, vm + 8, 12, vm + 8, { keeper: 2 });
    let t2 = 0.5;
    for (let r = 0; r < 2; r++) { K2.hold(t2); for (let i = 0; i < 6; i++) K2.play(r ? 'md_goalkeeper_stepr' : 'md_goalkeeper_stepl', 1.05); t2 = K2.t + 1.4; }
    K2.close(t2 + 0.6, this.w(6.2, vm + 8), heading(this.w(6.2, vm + 8), this.w(12, vm + 8)));
    this.done(K2, t2 + 0.6);
    this.sideline(this.L * 0.3, [6, vm]);
    this.flush();
  }

  /** Athletik: Sprints auf Bahnen (Antritt, Abbremsen), locker zurücktraben; Trainer an der Ziellinie. */
  sprint(n: number) {
    const { L, vm, seed } = this, s0 = L * 0.35, len = 25;
    const P = 4 + len / 5 + 2 + (len + 2) / 2.2 + 2.5;
    for (let j = 0; j < n; j++) {
      const v = vm - 9 + j * 3, a = this.w(s0, v), b = this.w(s0 + len, v);
      this.cone(s0 - 0.8, v - 0.9); this.cone(s0 + len + 0.8, v - 0.9, 'adRed');
      const f = this.cast(s0, v, s0 + len, v, { bib: j % 2 === 1 }), go = 1.2 + j * 0.18 + hash(seed + j) * 0.2;
      f.hold(go).play('md_jog_startf', 1.15);
      f.go(b, f.t + Math.hypot(b[0] - f.x, b[1] - f.z) / 5.0);
      f.play('md_defensesprint_stop');
      f.hold(f.t + 1.2, heading(f.pos, a));
      const back = this.w(s0 - 0.4, v + 1.2); f.go(back, f.t + Math.hypot(back[0] - f.x, back[1] - f.z) / 2.2, { pace: 'jog' });
      f.close(P, a, heading(a, b), 'walk');
      this.done(f, P);
    }
    // Koordinationsleiter und Hürden
    const lv = vm + 10;
    for (let i = 0; i <= 10; i++) this.acc.box('adYellow', this.f, this.u0 + s0 + i * 0.5 - 0.03, this.u0 + s0 + i * 0.5 + 0.03, lv - 0.4, lv + 0.4, 0.11, 0.14);
    for (const dv of [-0.4, 0.4]) this.acc.box('adYellow', this.f, this.u0 + s0, this.u0 + s0 + 5, lv + dv - 0.03, lv + dv + 0.03, 0.11, 0.14);
    for (let i = 0; i < 5; i++) { const u = this.u0 + s0 + 9 + i * 1.6; this.acc.box('adRed', this.f, u - 0.03, u + 0.03, lv - 0.5, lv + 0.5, 0.42, 0.48); for (const dv of [-0.5, 0.5]) this.acc.box('adRed', this.f, u - 0.03, u + 0.03, lv + dv - 0.03, lv + dv + 0.03, 0.11, 0.48); }
    // Trainer an der Ziellinie: klatscht, wenn die Gruppe ankommt
    const c = this.cast(s0 + len + 4, vm - 12, s0 + len, vm, { coach: true }), arrive = 1.2 + 1 + len / 5;
    c.hold(arrive - 0.3).hold(arrive + 2.6, undefined, 'clap').hold(P);
    this.done(c, P);
    this.flush();
  }

  /** Rondo: sieben Spieler im Kreis passen mit zwei Kontakten, zwei in der Mitte laufen den Ball an. */
  rondo() {
    const { L, vm, seed } = this, cu = L * 0.6, R = 6, m = 7, center = this.w(cu, vm);
    const at = (i: number): V2 => { const a = (i / m) * 6.283 + hash(seed) * 6.283; return [cu + Math.cos(a) * R, vm + Math.sin(a) * R]; };
    const pos = [...Array(m)].map((_, i) => this.w(...at(i)));
    for (let i = 0; i < m; i++) { const [u, v] = at(i); this.cone(cu + (u - cu) * 1.25, vm + (v - vm) * 1.25); }
    const ring = pos.map((p, i) => this.cast(...at(i), cu, vm, { bib: false }));
    const order = [0, 3, 6, 2, 5, 1, 4, 0];
    // Probe-Annahme beim ersten: der Ball kommt vom letzten Passgeber
    const inward = (i: number, from: V2): V2 => { const p = pos[i]; const h = heading(p, from); return local(p[0], p[1], h, 0, 0.7); };
    const c0 = inward(0, pos[4]), pr = new Fig(pos[0][0], pos[0][1], heading(pos[0], pos[4]), ring[0].scale);
    pr.touch('md_trapping_back', 5, c0, heading(c0, pos[4])); const s0 = settle(pr);
    ring[0].x = pr.x; ring[0].z = pr.z; ring[0].h = pr.h;
    const ball = new Ball(s0); let s = s0, t = 1.0;
    for (let k = 0; k < order.length - 1; k++) {
      const a = order[k], b = order[k + 1], c = inward(b, [s[0], s[2]]);
      const T = passTime(Math.hypot(c[0] - s[0], c[1] - s[2]), 1.2);
      ring[a].touch(k % 2 ? 'md_short_passl' : 'md_short_passr', t, [s[0], s[2]], heading([s[0], s[2]], c));
      ball.rest(t).roll(c, t + T);
      ring[b].touch('md_trapping_back', t + T, c, heading(c, [s[0], s[2]]));
      s = settle(ring[b]); ball.roll([s[0], s[2]], t + T + 0.3, 0.75);
      ring[a].go(pos[a], ring[a].t + 1.2, { face: heading(pos[a], center) });
      t = t + T + 1.0;
    }
    const P = t + 0.2;
    ring.forEach((f, i) => { f.close(P, i === 0 ? [pr.x, pr.z] : pos[i], i === 0 ? pr.h : heading(pos[i], center)); this.done(f, P); });
    ball.roll([s0[0], s0[2]], ball.t + 0.3, 0.75).rest(P);
    const bt = ball.track(P);
    this.balls([bt], []);
    // zwei in der Mitte: laufen zum Ball, aber nur bis kurz vor den Kreis
    for (let j = 0; j < 2; j++) {
      const home = this.w(cu - 1.5 + j * 3, vm + (j ? 1 : -1)), d = this.cast(cu - 1.5 + j * 3, vm + (j ? 1 : -1), cu, vm, { bib: true });
      for (let tt = 0.6 + j * 0.5; tt < P - 1.2; tt += 1.1) {
        const b = sampleBall(bt, tt + 0.4, () => null), k = 0.45 + j * 0.15;
        let x = center[0] + (b[0] - center[0]) * k, z = center[1] + (b[2] - center[1]) * k;
        const r = Math.hypot(x - center[0], z - center[1]); if (r > R - 2) { x = center[0] + ((x - center[0]) * (R - 2)) / r; z = center[1] + ((z - center[1]) * (R - 2)) / r; }
        if (j === 1) { x = center[0] - (x - center[0]) * 0.35 + (b[0] - center[0]) * 0.3; z = center[1] - (z - center[1]) * 0.35 + (b[2] - center[1]) * 0.3; }
        d.go([x, z], tt + 1.0); d.h = heading(d.pos, [b[0], b[2]]);
      }
      d.close(P, home, heading(home, center));
      this.done(d, P);
    }
    this.bag(cu, vm - R - 4);
    this.flush();
  }
}
