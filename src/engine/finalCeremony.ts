// =============================================================================
// FINALTAG – ABLAUF VON EINLAUFEN UND SIEGEREHRUNG (Wunsch Pascal 14.12.2026:
// „Bei Finalspielen soll der Pokal auf einem Podest am Spielfeldrand stehen, an
// dem die Spieler beim Einlaufen vorbeilaufen, und bei der Siegerehrung recken
// die Spieler auf einer großen Bühne den Pokal in die Luft.“)
// Reine Rechnung ohne three.js: Lage von Podest und Bühne je Epoche und für
// jeden Darsteller Weg, Blickrichtung und Haltung über die Zeit. Die 3D-Szene
// (stadium3d/ceremony.ts) spielt das mit einfachen Figuren ab; die 3D-Torszene
// kann dieselbe Rechnung mit eigenen Spielermodellen abspielen.
// Einheiten Meter und Sekunden, Ursprung Feldmitte, Haupttribüne bei +y, z oben
// (wie stadium3d/layout.ts). Blickrichtung `heading` = atan2(dx, dy): 0 = zur
// Haupttribüne.
// =============================================================================

export type CeremonyEra = 'classic' | 'tv' | 'show';
/** Bis 1989 schlicht (Tisch mit Tuch, Holzpodest), bis 2005 Fernsehbühne mit Konfetti, danach Show mit Lichtwand und Funken. */
export const ceremonyEra = (year: number): CeremonyEra => (year < 1990 ? 'classic' : year < 2006 ? 'tv' : 'show');

export interface CeremonyLayout {
  era: CeremonyEra;
  /** Podest mit dem Pokal zwischen Spielertunnel und Seitenlinie (Mitte, Höhe der Oberkante). */
  podium: { x: number; y: number; h: number };
  /** Tunnelmund (Vorderkante der Haupttribüne) – dort beginnt das Einlaufen. */
  tunnelY: number;
  /**
   * Bühne vor der Haupttribüne, Front zur Haupttribüne; hinten ein Podest (`riser` hoch, `riserHalf` halb breit) für die
   * zweite Reihe, `back` = Höhe der Rückwand (0 = keine). Treppen, Reihen und Podest liegen dort, wo sie auch im
   * Tripo-Modell der Bühne liegen (images/stadium3d/models/ceremony/stage-*.glb, gemessen mit
   * scripts/stadium3d/ceremony/stage.mjs): `stairs` = links und rechts je Fuß und oberes Ende (x, y),
   * `frontY`/`backY` = Lage der vorderen und hinteren Reihe.
   */
  stage: { y: number; w: number; d: number; h: number; riser: number; riserHalf: number; back: number; frontY: number; backY: number; stairs: [Stair, Stair] };
  /** Einlaufkinder an der Hand der Spieler (ab 1996). */
  kids: boolean;
  /** Konfetti beim Pokal-Recken (0 = keins), Funkenfontänen an der Bühnenkante. */
  confetti: number; sparks: boolean;
}

export interface Stair { foot: [number, number]; top: [number, number] }
/**
 * Maße der Bühne je Epoche in Bühnen-Anteilen (x je Breite, y je Tiefe, Mitte 0, Front +0,5), gemessen am Tripo-Modell.
 * Klassisch: links eine Treppe zur Seite, rechts eine Treppe nach vorn; hinten mittig der Tisch mit Tuch, deshalb
 * steht die zweite Reihe dahinter (kein Podest).
 */
const STAGE_FIT = {
  classic: { w: 10, d: 6, h: 0.7, riser: 0, riserHalf: 0, back: 0, front: 0.18, backRow: -0.36, stairs: [{ x: -0.5, ext: 0.19, y: 0.01 }, { x: 0.265, ext: 0.31, y: 0.5, forward: true }] },
  tv: { w: 14, d: 6.6, h: 1.1, riser: 0.41, riserHalf: 0.15, back: 4, front: 0.21, backRow: -0.25, stairs: [{ x: -0.5, ext: 0.16, y: -0.12 }, { x: 0.5, ext: 0.16, y: -0.12 }] },
  show: { w: 20, d: 9, h: 1.5, riser: 0.38, riserHalf: 0.23, back: 4.4, front: 0.29, backRow: -0.15, stairs: [{ x: -0.5, ext: 0.15, y: 0.3 }, { x: 0.5, ext: 0.15, y: 0.3 }] },
} as const;

export function ceremonyLayout(year: number, frontY = 41): CeremonyLayout {
  const era = ceremonyEra(year);
  const side = 34; // Seitenlinie (PITCH_Y / 2)
  const F = STAGE_FIT[era], sy = 16;
  const stairs = F.stairs.map((st): Stair => {
    const x = st.x * F.w, y = sy + st.y * F.d;
    // nach vorn: Fuß vor der Front, oben 0,4 m hinter der Kante; zur Seite: Fuß außen neben der Treppe
    if ('forward' in st) return { foot: [x, y + st.ext * F.d + 0.4], top: [x, y - 0.4] };
    const s = Math.sign(st.x);
    return { foot: [x + s * (st.ext * F.w + 0.4), y], top: [x - s * 0.4, y] };
  }) as [Stair, Stair];
  const stage = { w: F.w, d: F.d, h: F.h, riser: F.riser, riserHalf: F.riserHalf * F.w, back: F.back, frontY: sy + F.front * F.d, backY: sy + F.backRow * F.d, stairs };
  return {
    era,
    podium: { x: 0, y: side + Math.min(2.4, (frontY - side) * 0.32), h: era === 'classic' ? 0.9 : era === 'tv' ? 1.05 : 1.15 },
    tunnelY: frontY,
    stage: { y: sy, ...stage },
    kids: year >= 1996,
    confetti: era === 'classic' ? 0 : era === 'tv' ? 0.6 : 1,
    sparks: era === 'show',
  };
}

/** Wer spielt mit: 0 = Heim/Sieger-Team, 1 = Gäste/Verlierer, `ref` Schiedsrichter, `official` Präsident des Verbands, `kid` Einlaufkind. */
export type CastRole = 'player' | 'keeper' | 'ref' | 'official' | 'kid';
export interface CastMember { role: CastRole; team: 0 | 1 | -1; captain?: boolean; /** Größe (Kinder kleiner). */ scale: number }

export type PoseId = 'stand' | 'clap' | 'wave' | 'armsUp' | 'jump' | 'hold' | 'lift' | 'hand';
export interface ActorState {
  x: number; y: number; z: number; heading: number;
  /** Schrittgeschwindigkeit (m/s); 0 = steht. */
  moving: number;
  pose: PoseId; prev: PoseId; /** Übergang prev → pose (0–1). */ blend: number;
  /** Zeit seit Beginn der Haltung (für Klatschen, Winken, Springen). */
  since: number;
  visible: boolean;
  /** Aufgenommene Bewegungen direkt (Training, drillPlay.ts): Name, Zeit in der Aufnahme, Gewicht – statt pose/prev. */
  clips?: [string, number, number][];
}
export interface TrophyState { x: number; y: number; z: number; heading: number; /** Träger (Index im Cast) oder −1 = steht. */ carrier: number }
export interface CeremonyFrame { actors: ActorState[]; trophy: TrophyState; /** Sekunden seit dem ersten Recken (< 0 = noch nicht). */ burst: number }

export interface CeremonyScript {
  kind: 'walkout' | 'award';
  cast: CastMember[];
  /** Danach wiederholt sich nur noch der Jubel (Siegerehrung) bzw. alle stehen (Einlaufen). */
  duration: number;
  /** Zeitpunkt des ersten Reckens (Siegerehrung), sonst −1. */
  liftAt: number;
  at(t: number): CeremonyFrame;
}

// ---- Wege ------------------------------------------------------------------------------------
type XYZ = [number, number, number];
type Step = { to: XYZ; speed: number } | { hold: number; pose: PoseId; face?: number };
interface Seg { t0: number; t1: number; a: XYZ; b: XYZ; pose: PoseId; heading: number; moving: number }

const hash = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

/** Abschnitte eines Wegs: gehen (`to`) und stehen (`hold`, Infinity = bis zum Ende). */
function plan(start: XYZ, face: number, t0: number, steps: Step[]): Seg[] {
  const out: Seg[] = [];
  let p = start, t = t0, h = face;
  out.push({ t0: -Infinity, t1: t0, a: p, b: p, pose: 'stand', heading: h, moving: 0 });
  for (const s of steps) {
    if ('to' in s) {
      const d = Math.hypot(s.to[0] - p[0], s.to[1] - p[1]);
      if (d < 0.01) { p = s.to; continue; }
      h = Math.atan2(s.to[0] - p[0], s.to[1] - p[1]);
      out.push({ t0: t, t1: t + d / s.speed, a: p, b: s.to, pose: 'stand', heading: h, moving: s.speed });
      t += d / s.speed; p = s.to;
    } else {
      if (s.face != null) h = s.face;
      out.push({ t0: t, t1: t + s.hold, a: p, b: p, pose: s.pose, heading: h, moving: 0 });
      t += s.hold;
    }
  }
  if (out[out.length - 1].t1 !== Infinity) out.push({ t0: t, t1: Infinity, a: p, b: p, pose: 'stand', heading: h, moving: 0 });
  return out;
}

/** Wendungen dauern 0,5 s statt eines Sprungs der Blickrichtung. */
function turn(from: number, to: number, k: number) {
  let d = to - from;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return from + d * clamp01(k);
}

function stateOf(segs: Seg[], t: number, visibleFrom = -Infinity): ActorState {
  let i = segs.findIndex((s) => t < s.t1);
  if (i < 0) i = segs.length - 1;
  const s = segs[i], prev = segs[Math.max(0, i - 1)];
  const k = s.t1 === Infinity || s.t0 === -Infinity ? 0 : clamp01((t - s.t0) / (s.t1 - s.t0));
  const x = s.a[0] + (s.b[0] - s.a[0]) * k, y = s.a[1] + (s.b[1] - s.a[1]) * k, z = s.a[2] + (s.b[2] - s.a[2]) * k;
  const since = Math.max(0, t - s.t0);
  return {
    x, y, z, heading: turn(prev.heading, s.heading, since / 0.5), moving: s.moving,
    pose: s.pose, prev: prev.pose, blend: clamp01(since / 0.45), since, visible: t >= visibleFrom,
  };
}

// ---- Einlaufen -------------------------------------------------------------------------------
/**
 * Schiedsrichter vorn, dann beide Mannschaften nebeneinander aus dem Tunnel, links und rechts am Podest
 * mit dem Pokal vorbei, Aufstellung vor der Haupttribüne beiderseits der Mittellinie (Kapitäne innen),
 * Einlaufkinder an der Außenseite. Danach winken alle kurz ins Publikum.
 */
export function walkoutScript(L: CeremonyLayout, players = 11): CeremonyScript {
  const cast: CastMember[] = [], paths: { segs: Seg[]; from: number }[] = [];
  const startY = L.tunnelY + 1.2, lineY = 10.6, py = L.podium.y, walk = 1.6;
  for (let j = 0; j < 3; j++) {
    cast.push({ role: 'ref', team: -1, scale: 1 });
    const x = (j - 1) * 0.95, t0 = 0.4 + j * 0.9;
    paths.push({ from: t0, segs: plan([-0.95, startY, 0], Math.PI, t0, [{ to: [-0.95, py + 1.2, 0], speed: walk }, { to: [-1.05, py - 1.2, 0], speed: walk }, { to: [x, lineY + 5, 0], speed: walk }, { to: [x, lineY, 0], speed: walk }, { hold: 0.6, pose: 'stand', face: 0 }]) });
  }
  let last = 0;
  for (let i = 0; i < players; i++) for (const team of [0, 1] as const) {
    const s = team ? 1 : -1, x = s * (L.kids ? 1.02 : 1.3), t0 = 3.4 + i * 1.15;
    const spot: XYZ = [s * (2.4 + i * 1.1), lineY, 0];
    cast.push({ role: i === 1 ? 'keeper' : 'player', team, captain: i === 0, scale: 1 });
    const steps: Step[] = [{ to: [x, py, 0], speed: walk }, { to: [x, 27, 0], speed: walk }, { to: spot, speed: walk }, { hold: 0.01, pose: 'stand', face: 0 }];
    const segs = plan([x, startY, 0], Math.PI, t0, steps);
    paths.push({ from: t0, segs });
    last = Math.max(last, segs[segs.length - 1].t0);
    if (L.kids) {
      cast.push({ role: 'kid', team, scale: 0.6 });
      // Kind außen neben seinem Spieler, aber innerhalb des Tunnelmunds (±1,9 m) und der Vordach-Pfosten (±2,2 m)
      const kx = s * 1.58;
      paths.push({ from: t0, segs: plan([kx, startY, 0], Math.PI, t0, [{ to: [kx, py, 0], speed: walk }, { to: [kx, 27, 0], speed: walk }, { to: [spot[0], lineY + 0.75, 0], speed: walk * 1.02 }, { hold: 0.01, pose: 'stand', face: 0 }]) });
    }
  }
  // alle stehen: kurz ins Publikum winken (Spieler), danach Hymne
  const wave = last + 1.2;
  for (const [i, p] of paths.entries()) {
    if (cast[i].role === 'ref') continue;
    const end = p.segs[p.segs.length - 1];
    p.segs.splice(p.segs.length - 1, 1, { ...end, t1: wave + (i % 3) * 0.15 }, { ...end, t0: wave + (i % 3) * 0.15, t1: wave + 3.6, pose: 'wave' }, { ...end, t0: wave + 3.6, t1: Infinity, pose: 'stand' });
  }
  const trophy: TrophyState = { x: L.podium.x, y: L.podium.y, z: L.podium.h, heading: 0, carrier: -1 };
  return {
    kind: 'walkout', cast, duration: wave + 6, liftAt: -1,
    at: (t) => ({ actors: paths.map((p) => stateOf(p.segs, t, p.from - 0.01)), trophy, burst: -1 }),
  };
}

// ---- Siegerehrung ----------------------------------------------------------------------------
/** Plätze auf der Bühne: vorn (Bühnenhöhe), hinten auf dem Podest; der Kapitän vorn in der Mitte. */
export function stageSlots(L: CeremonyLayout, n: number): XYZ[] {
  const S = L.stage, front = S.frontY, back = S.backY;
  // Kapitän eine halbe Reihe weiter vorn, damit der Pokal über ihm frei steht
  const out: XYZ[] = [[0, front + 0.6, S.h]];
  const per = Math.max(2, Math.floor((S.w - 2) / 0.82));
  const rest = n - 1, nFront = Math.min(per - 1, Math.ceil(rest / 2)), nBack = rest - nFront;
  for (let k = 0; k < nFront; k++) { const side = k % 2 ? 1 : -1, r = Math.floor(k / 2) + 1; out.push([side * r * 0.82, front - (r % 2) * 0.12, S.h]); }
  // hintere Reihe mit Lücke hinter dem Kapitän (dort reckt er den Pokal); auf dem Podest, soweit es reicht
  const half = Math.ceil(nBack / 2), gap = Math.min(0.82, (S.w / 2 - 1.8) / Math.max(1, half - 1));
  for (let k = 0; k < nBack; k++) {
    const side = k % 2 ? 1 : -1, r = Math.floor(k / 2), x = side * (1.1 + r * gap);
    out.push([x, back, S.h + (Math.abs(x) <= S.riserHalf - 0.25 ? S.riser : 0)]);
  }
  return out;
}

/**
 * Sieger kommen vom Rasen, steigen über die Treppen links und rechts auf die Bühne und klatschen; der
 * Präsident überreicht dem Kapitän den Pokal, der Kapitän reckt ihn in die Luft (Konfetti, alle springen),
 * danach immer wieder. Die Verlierer stehen seitlich am Feld und applaudieren.
 */
export function awardScript(L: CeremonyLayout, winners = 18, losers = 11): CeremonyScript {
  const S = L.stage, slots = stageSlots(L, winners), cast: CastMember[] = [], paths: Seg[][] = [];
  const front = S.frontY, walk = 1.5, cap = 0;
  // Ankunft der Spieler; Übergabe, wenn alle oben sind
  const arrive: number[] = [];
  for (let i = 0; i < winners; i++) {
    cast.push({ role: i === 1 ? 'keeper' : 'player', team: 0, captain: i === cap, scale: 1 });
    const slot = slots[i];
    // Kapitän steigt rechts hinauf (dort wartet der Präsident nicht), sonst nach Lage des Platzes
    const side = i === cap ? -1 : slot[0] < 0 ? -1 : 1;
    // Start auf dem Rasen neben der Bühne auf der Seite der eigenen Treppe (Jubel nach dem Abpfiff)
    const st = S.stairs[side < 0 ? 0 : 1];
    const sx = side * (S.w / 2 + 3 + hash(i * 3.1) * 8), sy = st.foot[1] + (hash(i * 7.7) - 0.7) * 9;
    const foot: XYZ = [st.foot[0], st.foot[1], 0], top: XYZ = [st.top[0], st.top[1], S.h];
    const steps: Step[] = [{ to: foot, speed: walk }, { to: top, speed: 0.9 }];
    // hintere Reihe: erst an der Seite entlang nach hinten, dann die Reihe entlang (nicht durch Tisch oder Podest)
    if (slot[1] < S.y) steps.push({ to: [top[0], slot[1] + 0.5, S.h], speed: 1.2 }, { to: [slot[0], slot[1] + 0.5, S.h], speed: 1.2 }, { to: slot, speed: 0.8 });
    else steps.push({ to: slot, speed: 1.2 });
    const segs = plan([sx, sy, 0], 0, 0.6 + Math.floor(i / 2) * 0.55, steps);
    arrive.push(segs[segs.length - 1].t0);
    paths.push(segs);
  }
  const allUp = Math.max(...arrive) + 1.5, take = allUp + 3.2, lift = take + 2.4;
  const capSlot = slots[cap], hand: XYZ = [capSlot[0], capSlot[1] + 0.75, S.h];
  // Spieler: nach der Ankunft klatschen, beim Recken springen, dann Jubel mit hochgerissenen Armen
  paths.forEach((segs, i) => {
    const end = segs.pop()!;
    const p = end.a;
    if (i === cap) {
      segs.push({ ...end, t1: take - 2.2, pose: 'clap', heading: 0 });
      segs.push({ t0: take - 2.2, t1: take - 1.2, a: p, b: hand, pose: 'stand', heading: 0, moving: 0.75 });
      segs.push({ t0: take - 1.2, t1: take, a: hand, b: hand, pose: 'hand', heading: Math.PI / 2, moving: 0 });
      segs.push({ t0: take, t1: take + 1.3, a: hand, b: hand, pose: 'hold', heading: 0, moving: 0 });
      segs.push({ t0: take + 1.3, t1: lift - 0.2, a: hand, b: p, pose: 'hold', heading: 0, moving: 0.6 });
      segs.push({ t0: lift - 0.2, t1: Infinity, a: p, b: p, pose: 'lift', heading: 0, moving: 0 });
    } else {
      segs.push({ ...end, t1: lift, pose: 'clap', heading: 0 });
      segs.push({ t0: lift, t1: Infinity, a: p, b: p, pose: 'jump', heading: 0, moving: 0 });
    }
  });
  // Präsident: wartet mit dem Pokal vorn rechts, überreicht, tritt zur Seite und klatscht
  cast.push({ role: 'official', team: -1, scale: 1 });
  const off: XYZ = [1.05, hand[1], S.h], aside: XYZ = [S.w / 2 - 1.2, front + 1.1, S.h];
  const offIdx = cast.length - 1;
  paths.push([
    { t0: -Infinity, t1: take - 1.2, a: [2.4, front + 1.2, S.h], b: [2.4, front + 1.2, S.h], pose: 'hold', heading: -Math.PI / 2, moving: 0 },
    { t0: take - 1.2, t1: take - 0.4, a: [2.4, front + 1.2, S.h], b: off, pose: 'hold', heading: -Math.PI / 2, moving: 1.6 },
    { t0: take - 0.4, t1: take + 0.4, a: off, b: off, pose: 'hand', heading: -Math.PI / 2, moving: 0 },
    { t0: take + 0.4, t1: take + 2.6, a: off, b: aside, pose: 'stand', heading: Math.atan2(aside[0] - off[0], aside[1] - off[1]), moving: 0.9 },
    { t0: take + 2.6, t1: Infinity, a: aside, b: aside, pose: 'clap', heading: -Math.PI / 2, moving: 0 },
  ]);
  // Verlierer seitlich am Feld, Blick zur Bühne; applaudieren beim Recken
  for (let i = 0; i < losers; i++) {
    cast.push({ role: i === 1 ? 'keeper' : 'player', team: 1, scale: 1 });
    const p: XYZ = [S.w / 2 + 7 + i * 1.05, front + 7 + (i % 2) * 0.3, 0];
    const face = Math.atan2(-p[0], S.y - p[1]);
    paths.push([
      { t0: -Infinity, t1: lift + 0.3 + (i % 4) * 0.2, a: p, b: p, pose: 'stand', heading: face, moving: 0 },
      { t0: lift + 0.3 + (i % 4) * 0.2, t1: lift + 6, a: p, b: p, pose: 'clap', heading: face, moving: 0 },
      { t0: lift + 6, t1: Infinity, a: p, b: p, pose: 'stand', heading: face, moving: 0 },
    ]);
  }
  const at = (t: number): CeremonyFrame => {
    const actors = paths.map((s) => stateOf(s, t));
    // Recken in Wellen: 4 s hoch, 2 s vor der Brust, wieder hoch
    if (t > lift + 4) {
      const c = actors[cap], k = (t - lift - 4) % 6;
      if (k > 4) { c.prev = 'lift'; c.pose = 'hold'; c.blend = clamp01((k - 4) / 0.45); } else { c.prev = 'hold'; c.pose = 'lift'; c.blend = t - lift - 4 < 6 && k < 0.45 && t < lift + 10 ? clamp01(k / 0.45) : clamp01(k / 0.45); }
    }
    let trophy: TrophyState;
    const o = actors[offIdx], c = actors[cap];
    if (t < take) trophy = { x: o.x - 0.42 * Math.sin(-o.heading), y: o.y, z: o.z + 1.02, heading: 0, carrier: offIdx };
    else {
      const up = c.pose === 'lift' ? c.blend : c.prev === 'lift' ? 1 - c.blend : 0;
      trophy = { x: c.x + Math.sin(c.heading) * (0.42 - up * 0.28), y: c.y + Math.cos(c.heading) * (0.42 - up * 0.28), z: c.z + 1.02 + up * 1.02, heading: c.heading, carrier: cap };
    }
    return { actors, trophy, burst: t - lift };
  };
  return { kind: 'award', cast, duration: lift + 16, liftAt: lift, at };
}
