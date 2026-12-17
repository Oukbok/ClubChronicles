// =============================================================================
// STADION IN 3D – DREHBUCH DER TRAININGSÜBUNGEN (Fehler Pascal 17.12.2026: „die
// Bälle warpen nur herum“, „die Animationen sind krass basic“). Jede Übung ist
// ein Ablauf, der sich nach `period` Sekunden wiederholt: Spieler laufen, passen,
// nehmen an, schießen; Torhüter hechten und werfen ab. Ein Ball bewegt sich nur,
// wenn ein Fuß (oder eine Hand) ihn trifft: der Spieler wird so gestellt, dass
// der Ballkontakt seiner aufgenommenen Bewegung (trainingMoves.data.ts) genau
// dort und dann liegt, wo der Ball ist. Ohne three und ohne DOM; die Lage hängt
// nur von der Zeit ab (kein Gedächtnis), Standbilder zeigen dasselbe Bild.
// Koordinaten: three x, z (Meter); Blickrichtung h = 0 heißt +z, vorn = (sin h, cos h).
// =============================================================================
import { MOVES, type MoveInfo } from './trainingMoves.data';

export type V2 = [number, number];
export type V3 = [number, number, number];

/** Gehen aus den Figuren des Finaltags (ceremonyModels.ts), Tempo der Aufnahme. */
const WALK = { clip: 'walk', speed: 1.32 };
const JOG = { clip: 'jog_forward', speed: MOVES.jog_forward?.speed ?? 2.3 };
const RUN = { clip: 'fast_run', speed: MOVES.fast_run?.speed ?? 5.1 };
/** Ausblenden der vorigen Bewegung (s). */
const FADE = 0.22;
/** Blick dreht beim Wechsel des Abschnitts in dieser Zeit (s) weich mit. */
const TURN = 0.3;
/** Ballradius (m). */
export const BALL_R = 0.11;

/** Abschnitt einer Figur: Aufnahme `clip` ab Stelle `c0`, Tempo `rate`; Wurzel bei (x, z), Blick h. */
export interface FigSeg {
  t0: number; t1: number; clip: string; c0: number; rate: number; x: number; z: number; h: number;
  /** gerade Strecke bis hierhin (Laufen, Gehen) */ to?: V2;
  /** Blick am Ende (Drehen auf der Stelle) */ h1?: number;
}
export interface FigTrack { period: number; segs: FigSeg[]; /** Versatz (s): die Figur spielt den Ablauf um so viel später. */ shift?: number }

/** Abschnitt des Balls: liegen, rollen (bremsend), fliegen (Wurfparabel), in den Händen einer Figur, am Fuß beim Dribbeln. */
export interface BallSeg {
  t0: number; t1: number; kind: 'rest' | 'roll' | 'fly' | 'hand' | 'foot'; a: V3; b: V3;
  /** Rollen: Anteil des Wegs, der in der ersten Hälfte der Zeit zurückgelegt wird (0,5 = gleichförmig). */ ease?: number;
  /** Figur (Index in der Übung) für hand/foot. */ fig?: number;
}
export interface BallTrack { period: number; segs: BallSeg[]; shift?: number }

export interface FigFrame { x: number; z: number; h: number; moving: number; clip: string; time: number; prev: string; prevTime: number; blend: number }

const wrap = (t: number, p: number) => ((t % p) + p) % p;
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const angle = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
/** Lokal (x = links der Figur, z = vorn) → Welt. */
export function local(x: number, z: number, h: number, lx: number, lz: number): V2 {
  const c = Math.cos(h), s = Math.sin(h);
  return [x + lx * c + lz * s, z - lx * s + lz * c];
}
export const heading = (from: V2, to: V2) => Math.atan2(to[0] - from[0], to[1] - from[1]);
const dist = (a: V2, b: V2) => Math.hypot(b[0] - a[0], b[1] - a[1]);

/** Weg der Hüfte in der Aufnahme zur Stelle `ct` (lokal). */
function pathAt(m: MoveInfo, ct: number): V2 {
  const p = m.path, n = p.length / 2 - 1; if (n < 1) return [0, 0];
  const u = Math.max(0, Math.min(1, ct / m.d)) * n, i = Math.min(n - 1, Math.floor(u)), k = u - i;
  return [lerp(p[2 * i], p[2 * i + 2], k), lerp(p[2 * i + 1], p[2 * i + 3], k)];
}
/** Drehung der Aufnahme zur Stelle `ct` (nur Aufnahmen, denen sie beim Laden genommen wird). */
export function yawAt(m: MoveInfo, ct: number): number {
  const y = m.yaw; if (!y) return 0;
  const u = Math.max(0, Math.min(1, ct / m.d)) * (y.length - 1), i = Math.min(y.length - 2, Math.floor(u));
  return lerp(y[i], y[i + 1], u - i);
}
/** Aufnahmen des Finaltags (gehen, klatschen …) stehen nicht in MOVES: sie laufen als Schleife, die Figur kennt ihre Länge. */
const clipLen = (c: string) => MOVES[c]?.d ?? 1000;
const loops = (c: string) => !MOVES[c] || !!MOVES[c].loop;
const clipTime = (s: FigSeg, t: number) => { const ct = s.c0 + (t - s.t0) * s.rate, d = clipLen(s.clip); return loops(s.clip) ? wrap(ct, d) : Math.min(ct, d - 0.001); };

/** Lage einer Figur zur Zeit t (Schleife). */
export function sampleFig(tr: FigTrack, t: number, scale = 1): FigFrame {
  const tt = wrap(t - (tr.shift ?? 0), tr.period), segs = tr.segs;
  let i = 0; while (i < segs.length - 1 && segs[i].t1 <= tt) i++;
  const s = segs[i], ct = clipTime(s, tt), m = MOVES[s.clip];
  let x = s.x, z = s.z, h = s.h, moving = 0;
  if (s.to) { const k = (tt - s.t0) / Math.max(1e-6, s.t1 - s.t0); x = lerp(s.x, s.to[0], k); z = lerp(s.z, s.to[1], k); moving = dist([s.x, s.z], s.to) / Math.max(1e-6, s.t1 - s.t0); }
  else if (m && !m.loop) { const p = pathAt(m, ct); [x, z] = local(s.x, s.z, s.h, p[0] * scale, p[1] * scale); h = s.h + yawAt(m, ct); }
  if (s.h1 != null) { const k = Math.min(1, (tt - s.t0) / Math.max(0.25, Math.min(0.6, s.t1 - s.t0))); h = s.h + angle(s.h1 - s.h) * (k * k * (3 - 2 * k)); }
  // vorige Bewegung läuft kurz weiter und wird ausgeblendet; der Blick dreht weich vom Ende des vorigen Abschnitts
  const p = segs[(i + segs.length - 1) % segs.length], since = tt - s.t0;
  if (since < TURN && s.h1 == null) { const pm = MOVES[p.clip], hp = p.h1 ?? (pm && !pm.loop && !p.to ? p.h + yawAt(pm, clipTime(p, p.t1 - 1e-4)) : p.h), k = since / TURN; h = hp + angle(h - hp) * (k * k * (3 - 2 * k)); }
  const same = p.clip === s.clip && loops(s.clip);
  const prevTime = clipTime(p, p.t1 - 1e-4) + since * p.rate, blend = same ? 1 : Math.min(1, since / FADE);
  return { x, z, h, moving, clip: s.clip, time: ct, prev: p.clip, prevTime: loops(p.clip) ? wrap(prevTime, clipLen(p.clip)) : Math.min(prevTime, clipLen(p.clip) - 0.001), blend };
}

/** Lage des Balls zur Zeit t; `fig` liefert die Lage einer Figur (hand/foot). */
export function sampleBall(tr: BallTrack, t: number, fig: (i: number, t: number) => FigFrame | null, hands?: (i: number) => V3 | null): V3 {
  const tt = wrap(t - (tr.shift ?? 0), tr.period), segs = tr.segs;
  let i = 0; while (i < segs.length - 1 && segs[i].t1 <= tt) i++;
  const s = segs[i], k = Math.max(0, Math.min(1, (tt - s.t0) / Math.max(1e-6, s.t1 - s.t0)));
  if (s.kind === 'rest') return [...s.a] as V3;
  if (s.kind === 'roll') {
    // gleichmäßig bremsend: Weg u(k) = k (2 − k) bei ease 0,75, linear bei 0,5
    const e = s.ease ?? 0.68, w = (e - 0.5) * 4, u = k + w * k * (1 - k) * 0.5;
    return [lerp(s.a[0], s.b[0], u), BALL_R, lerp(s.a[2], s.b[2], u)];
  }
  if (s.kind === 'fly') {
    const T = s.t1 - s.t0, tau = k * T, g = 9.81, vy = (s.b[1] - s.a[1]) / T + (g * T) / 2;
    return [lerp(s.a[0], s.b[0], k), Math.max(BALL_R, s.a[1] + vy * tau - (g * tau * tau) / 2), lerp(s.a[2], s.b[2], k)];
  }
  const f = s.fig != null ? fig(s.fig, t) : null;
  if (s.kind === 'hand' && !f && s.fig != null) { const hp = hands?.(s.fig); if (hp) return hp; }
  if (!f) return [lerp(s.a[0], s.b[0], k), lerp(s.a[1], s.b[1], k), lerp(s.a[2], s.b[2], k)];
  if (s.kind === 'hand') {
    const hp = s.fig != null ? hands?.(s.fig) : null; if (hp) return hp;
    // ohne fertige Figur: Ball geht mit der Figur mit und gleitet zum Abwurfpunkt
    const f0 = fig(s.fig!, t - (tt - s.t0)) ?? f, e = k * k;
    return [lerp(s.a[0] + f.x - f0.x, s.b[0], e), lerp(s.a[1], s.b[1], e), lerp(s.a[2] + f.z - f0.z, s.b[2], e)];
  }
  return footBall(f, tt, s.a[0]);
}
/** Ball am Fuß beim Dribbeln: pendelt vor dem Läufer zwischen kurzem und langem Abstand (je Doppelschritt ein Kontakt). */
export function footBall(f: FigFrame, tt: number, side = 0.05): V3 {
  // Antippen: der Ball springt schnell nach vorn, dann holt die Figur ihn wieder ein (ohne Sprung); im Stand ruhig
  const ph = wrap(tt * 1.25, 1), push = ph < 0.2 ? Math.sin((ph / 0.2) * Math.PI / 2) : 1 - (ph - 0.2) / 0.8;
  const off = 0.45 + 0.5 * push * Math.min(1, f.moving / 1.5), [x, z] = local(f.x, f.z, f.h, side, off);
  return [x, BALL_R, z];
}

// -----------------------------------------------------------------------------
// Bauen
// -----------------------------------------------------------------------------

/** Eine Figur im Drehbuch: hängt Abschnitte an, merkt sich Zeit, Lage und Blick. */
export class Fig {
  segs: FigSeg[] = [];
  t = 0;
  constructor(public x: number, public z: number, public h: number, public scale = 1, public idle = 'offensive_idle') {}
  get pos(): V2 { return [this.x, this.z]; }
  private push(s: FigSeg) { if (s.t1 - s.t0 > 1e-4) this.segs.push(s); this.t = s.t1; }
  /** Bis `until` stehen (Ruhe-Aufnahme), optional dabei zu Blick `face` drehen. */
  hold(until: number, face?: number, clip = this.idle) {
    if (until <= this.t + 1e-4) { if (face != null) this.h = face; return this; }
    const h1 = face != null && Math.abs(angle(face - this.h)) > 0.05 ? face : undefined;
    this.push({ t0: this.t, t1: until, clip, c0: wrap(this.t * 0.37 + this.x, clipLen(clip)), rate: 1, x: this.x, z: this.z, h: this.h, h1 });
    if (h1 != null) this.h = h1;
    return this;
  }
  /** Zu Punkt `to` laufen und dort zur Zeit `arrive` ankommen; Gangart nach Tempo, bei viel Zeit erst warten. */
  go(to: V2, arrive: number, o: { face?: number; pace?: 'walk' | 'jog' | 'run'; back?: boolean; /** eigene Gangart, z. B. Torwart mit Ball in den Händen */ gait?: string } = {}) {
    const d = dist(this.pos, to);
    if (d < 0.08) {
      // kleiner Ausgleichsschritt statt Sprung (sonst rutscht die Figur um ein paar Zentimeter)
      const T = Math.min(0.4, arrive - this.t);
      if (d > 0.004 && T > 0.05) { this.hold(arrive - T); this.push({ t0: this.t, t1: arrive, clip: this.idle, c0: wrap(this.t * 0.37 + this.x, clipLen(this.idle)), rate: 1, x: this.x, z: this.z, h: this.h, to }); }
      this.x = to[0]; this.z = to[1]; return this.hold(arrive, o.face);
    }
    const want = o.gait ? (MOVES[o.gait]?.speed ?? WALK.speed) : o.pace === 'walk' ? WALK.speed : o.pace === 'run' ? RUN.speed * 0.95 : o.pace === 'jog' ? JOG.speed : null;
    let T = arrive - this.t;
    if (want && d / want < T - 0.05) { this.hold(arrive - d / want, heading(this.pos, to)); T = d / want; }
    else if (!want && T > d / 0.9) { const slow = d < 4 ? WALK.speed : JOG.speed; this.hold(arrive - d / slow, heading(this.pos, to)); T = d / slow; }
    T = Math.max(0.15, T);
    const v = d / T, g = o.gait ? { clip: o.gait, speed: MOVES[o.gait]?.speed ?? WALK.speed } : o.back ? { clip: 'jog_backward', speed: -(MOVES.jog_backward?.speed ?? -2.25) } : v < 1.9 ? WALK : v < 3.6 ? JOG : RUN;
    const h = o.back ? heading(to, this.pos) : heading(this.pos, to);
    this.push({ t0: this.t, t1: this.t + T, clip: g.clip, c0: wrap(this.t + this.z, clipLen(g.clip)), rate: Math.max(0.55, Math.min(1.5, v / (g.speed * this.scale))), x: this.x, z: this.z, h, to });
    this.x = to[0]; this.z = to[1]; this.h = h;
    if (o.face != null) this.h = o.face;
    return this;
  }
  /** Aufnahme `clip` jetzt abspielen (ganz oder bis `len` Sekunden); danach Lage und Blick am Ende. */
  play(clip: string, rate = 1, len?: number) {
    const m = MOVES[clip]; if (!m) return this;
    const ct = Math.min(len ?? m.d, m.d - 0.001), T = ct / rate;
    this.push({ t0: this.t, t1: this.t + T, clip, c0: 0, rate, x: this.x, z: this.z, h: this.h });
    if (!m.loop) { const p = pathAt(m, ct); [this.x, this.z] = local(this.x, this.z, this.h, p[0] * this.scale, p[1] * this.scale); this.h = angle(this.h + yawAt(m, ct)); }
    return this;
  }
  /** Gerade, wo der Treffpunkt der Aufnahme liegt (Welt), wenn sie jetzt bei (x, z, h) begänne. */
  hitAt(clip: string): V3 | null {
    const m = MOVES[clip], p = m?.hit?.p; if (!p) return null;
    const [x, z] = local(this.x, this.z, this.h, p[0] * this.scale, p[2] * this.scale);
    return [x, p[1] * this.scale, z];
  }
  /**
   * Ballkontakt mit Aufnahme `clip` zur Zeit `tc` am Punkt `ball`, Blick beim Kontakt `face` (Richtung des Passes, des
   * Schusses oder zum ankommenden Ball). Die Figur läuft vorher an den passenden Startpunkt.
   */
  touch(clip: string, tc: number, ball: V2, face: number, o: { pace?: 'walk' | 'jog' | 'run'; rate?: number; len?: number; /** `face` ist der Blick zu Beginn der Aufnahme (Torwart), nicht beim Kontakt */ start?: boolean } = {}) {
    const m = MOVES[clip], hit = m?.hit; if (!m || !hit) return this;
    const rate = o.rate ?? 1, h = o.start ? face : face - yawAt(m, hit.t);
    const start = local(ball[0], ball[1], h, -hit.p[0] * this.scale, -hit.p[2] * this.scale);
    const t0 = tc - hit.t / rate;
    if (this.t > t0 - 0.05) this.cut(t0 - 0.05);
    this.go(start, t0, { pace: o.pace });
    // Blick zum Startpunkt: im Lauf ist er die Laufrichtung, im Stand wird auf der Stelle gedreht
    if (Math.abs(angle(h - this.h)) > 0.25 && this.segs.length) {
      const last = this.segs[this.segs.length - 1];
      if (!last.to && last.t1 - last.t0 > 0.3) last.h1 = h;
    }
    this.h = h; this.x = start[0]; this.z = start[1]; this.t = t0;
    return this.play(clip, rate, o.len);
  }
  /** Alles nach Zeit `t` verwerfen (der Plan war zu eng): Lage und Blick wie zu diesem Zeitpunkt. */
  cut(t: number) {
    this.segs = this.segs.filter((s) => s.t0 < t);
    const last = this.segs[this.segs.length - 1];
    if (last) { const f = sampleFig({ period: 1e9, segs: this.segs.map((x) => ({ ...x })) }, Math.min(last.t1, t) - 1e-4, this.scale); last.t1 = Math.min(last.t1, t); this.x = f.x; this.z = f.z; this.h = f.h; if (last.to) last.to = [f.x, f.z]; }
    this.t = Math.max(t, last ? last.t1 : t);
    return this;
  }
  /** Schleife schließen: bis `period` zurück an den Anfang (Lage, Blick). */
  close(period: number, start: V2, face: number, pace?: 'walk' | 'jog') {
    // reicht die Zeit nicht für einen ruhigen Rückweg, endet das Letzte (ohne Ballkontakt) früher
    const fast = RUN.speed * 0.8, end = period - 0.4;
    if (this.t + dist(this.pos, start) / fast > end && this.segs.length) {
      const tr: FigTrack = { period: 1e9, segs: this.segs.map((x) => ({ ...x })) };
      const touchAfter = (tc: number) => this.segs.some((x) => { const hit = MOVES[x.clip]?.hit; return hit && x.t0 + hit.t / x.rate - x.c0 / x.rate >= tc - 1e-3; });
      for (let tc = Math.min(this.t, end) - 0.2; tc > this.segs[0].t0 + 0.2; tc -= 0.2) {
        if (touchAfter(tc)) break;
        const f = sampleFig(tr, tc, this.scale);
        if (tc + dist([f.x, f.z], start) / fast <= end) { this.cut(tc); break; }
      }
    }
    if (dist(this.pos, start) > 0.08) this.go(start, Math.max(this.t + 0.2, end), { pace, face });
    return this.hold(period, face);
  }
  /**
   * Ablauf als Schleife. Was über `period` hinausgeht, läuft am Anfang der Schleife weiter (der Abschnitt beginnt dann
   * vor 0): so darf der Torwart nach der letzten Parade noch abwerfen und zurückgehen, während die Schleife schon neu
   * beginnt. Er muss danach dort stehen, wo der Ablauf anfängt.
   */
  track(period: number): FigTrack {
    let segs = this.segs.map((s) => ({ ...s }));
    if (!segs.length || segs[0].t0 > 1e-4) segs.unshift({ t0: 0, t1: segs[0]?.t0 ?? period, clip: this.idle, c0: 0, rate: 1, x: segs[0]?.x ?? this.x, z: segs[0]?.z ?? this.z, h: segs[0]?.h ?? this.h });
    return { period, segs: wrapSegs(segs, period, (s, t) => {
      // Abschnitt erst ab t: Stelle in der Aufnahme und (beim Laufen) Startpunkt nachziehen
      const k = (t - s.t0) / Math.max(1e-6, s.t1 - s.t0), x = s.to ? lerp(s.x, s.to[0], k) : s.x, z = s.to ? lerp(s.z, s.to[1], k) : s.z;
      return { ...s, c0: s.c0 + (t - s.t0) * s.rate, x, z, t0: t };
    }) };
  }
}

/** Abschnitte über das Schleifenende hinaus an den Anfang legen (mit negativem Beginn) und dort Überdecktes kürzen. */
function wrapSegs<S extends { t0: number; t1: number }>(segs: S[], period: number, trim: (s: S, t: number) => S): S[] {
  // das letzte Stück behält sein Ende hinter `period` (sonst stimmt die Zeitrechnung darin nicht mehr)
  const inside = segs.filter((s) => s.t0 < period);
  const over = segs.filter((s) => s.t1 > period + 1e-4).map((s) => ({ ...s, t0: s.t0 - period, t1: s.t1 - period }));
  if (!over.length) return inside;
  const end = over[over.length - 1].t1;
  const kept = inside.filter((s) => s.t1 > end + 1e-4).map((s) => (s.t0 < end ? trim(s, end) : s));
  return [...over, ...kept];
}

/** Der Ball im Drehbuch. */
export class Ball {
  segs: BallSeg[] = [];
  t = 0;
  constructor(public p: V3) {}
  private push(s: BallSeg) { if (s.t1 - s.t0 > 1e-4) this.segs.push(s); this.t = s.t1; this.p = s.b; }
  rest(until: number) { this.push({ t0: this.t, t1: until, kind: 'rest', a: this.p, b: this.p }); return this; }
  /** Flach rollen bis `to`, Ankunft `t1`; `ease` > 0,5 = bremst ab. */
  roll(to: V2, t1: number, ease = 0.68) { this.push({ t0: this.t, t1, kind: 'roll', a: [this.p[0], BALL_R, this.p[2]], b: [to[0], BALL_R, to[1]], ease }); return this; }
  fly(to: V3, t1: number) { this.push({ t0: this.t, t1, kind: 'fly', a: this.p, b: to }); return this; }
  /** In den Händen der Figur `fig` bis `t1`, danach dort, wo `end` sagt. */
  hand(fig: number, t1: number, end: V3) { this.push({ t0: this.t, t1, kind: 'hand', a: this.p, b: end, fig }); return this; }
  /** Am Fuß der Figur `fig` (Dribbling) bis `t1`; `side` = seitlicher Versatz. */
  foot(fig: number, t1: number, end: V3, side = 0.05) { this.push({ t0: this.t, t1, kind: 'foot', a: [side, 0, 0], b: end, fig }); return this; }
  /** Bis `t` ruhen und dort springen (Schleifenschluss: der Ball wird vom Trainer aus dem Sack genommen). */
  at(t: number) { if (t > this.t) this.rest(t); return this; }
  track(period: number): BallTrack {
    const segs = this.segs.map((s) => ({ ...s }));
    if (!segs.length || segs[segs.length - 1].t1 < period) segs.push({ t0: segs[segs.length - 1]?.t1 ?? 0, t1: period, kind: 'rest', a: this.p, b: this.p });
    // liegt der Ball am Ende nur, darf er am Anfang weiterrollen; Überhang wie bei den Figuren an den Anfang
    return { period, segs: wrapSegs(segs, period, (s, t) => (s.kind === 'rest' ? { ...s, t0: t } : { ...s, t0: t })) };
  }
}

/** Treffpunkt-Zeit einer Aufnahme (s ab Beginn). */
export const hitTime = (clip: string) => MOVES[clip]?.hit?.t ?? 0;
/** Wo der Ball nach einer Annahme liegt: vor dem Fuß der Figur am Ende der Aufnahme. */
export function settle(f: Fig, ahead = 0.55, side = -0.12): V3 { const [x, z] = local(f.x, f.z, f.h, side * f.scale, ahead * f.scale); return [x, BALL_R, z]; }
/** Zeit, die ein flacher Pass über `d` Meter braucht (zügig gespielt, rollt aus). */
export const passTime = (d: number, fast = 1) => Math.max(0.45, d / (7.5 * fast) + 0.25);
