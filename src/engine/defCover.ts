// =============================================================================
// ABDECKUNG GEGEN DEN BALL (Wunsch Pascal 13.12.2026)
// -----------------------------------------------------------------------------
// „Je mehr die Bereiche abgedeckt sind, die vom Gegner bespielt werden, desto höher
// ist der Verteidigungsbonus. Gute KI-Trainer stellen ihre Teams darauf ein.“
// Ergänzung: „Rot, wo Gegenspieler sich häufig aufhalten; die eigene Aufstellung färbt es grün. Wo der Gegner
// Übergewicht hat, bleibt es rot und gibt einen Angriffsbonus, wenn ein Angriff über den Bereich läuft. Wie oft
// wo angegriffen wird, hängt von Taktik und Spielern ab. Starke Spieler decken etwas mehr Raum ab.“
//  - Angriffsräume des Gegners (rot): seine Formation mit Ball, gespiegelt (er greift auf unser Tor an),
//    gewichtet nach Position, Angriffswerten des Spielers, Breite und Nähe zu unserem Tor (`demandGrid`).
//  - Abdeckung (grün): jeder eigene Spieler deckt um seinen Platz gegen den Ball (Form aus `defFormation`,
//    Höhe aus Pressing/Abwehrlinie, engine/defShape.ts) einen Bereich ab, so stark wie seine Abwehrwerte;
//    starke Spieler etwas weiter (`coverGrid`, je Feld 0 … 1).
//  - Je Angriffsweg (links/Mitte/rechts aus Sicht der Abwehr) der rote Rest `lanesOf`: Anteil der
//    Angriffsräume, die nicht abgedeckt sind, und wie oft der Gegner dort angreift. Die Engine wählt je Angriff
//    einen Weg (Flanken nur außen) und gibt dort `laneAdv` als Logit-Bonus/-Abzug (match/attack.ts).
// Koordinaten wie die Formationen: x 0 = links … 100 = rechts, y 0 = gegnerisches Tor … 100 = eigenes Tor.
// =============================================================================
import type { Player, Position, Tactics } from '../types';
import type { FormationSlot } from '../data/formations';
import { defFormationOf, mapShape, squeezeShape, type ShapeSpot } from './defShape';
import { effectiveTactics, stepOf } from './tacticEra';

export interface CoverMan { x: number; y: number; q: number; pos: Position }
/** Gegenspieler mit Ball: Platz (eigene Sicht, nicht gespiegelt), Position, Angriffsstärke 0 … 1. */
export interface ThreatMan { x: number; y: number; pos: Position; q: number }
export interface Grid { cols: number; rows: number; v: Float64Array }

/** Abwehrstärke 0 … 1 eines Spielers (gewichtete Abwehrwerte, 99 = 1). */
export function defQuality(p: Player | undefined): number {
  if (!p) return 0.35;
  const a = p.attributes;
  const s = 0.22 * a.marking + 0.22 * a.tackling + 0.2 * a.positioning + 0.12 * a.interceptions
    + 0.08 * a.speed + 0.06 * a.acceleration + 0.05 * a.heading + 0.05 * a.workRate;
  return Math.max(0.05, Math.min(1, s / 99));
}

/** Reichweite (Feld-%) und Gewicht je Position gegen den Ball. Außenverteidiger/-spieler reichen bis an die Grundlinie,
 *  damit eine passende Form die Flügel zumachen kann (Pascal 13.12.2026: Rot muss sich wegspielen lassen). */
const REACH: Record<Position, [number, number, number]> = {
  TW: [0, 0, 0], LIB: [12, 11, 1.1], IV: [11, 11, 1.1], LV: [16, 18, 1], RV: [16, 18, 1],
  DM: [13, 13, 0.9], ZM: [13, 13, 0.8], LM: [15, 14, 0.8], RM: [15, 14, 0.8], OM: [12, 12, 0.55],
  LA: [12, 13, 0.45], RA: [12, 13, 0.45], HS: [12, 12, 0.35], MS: [12, 12, 0.3],
};
/** Wie stark ein Gegenspieler mit Ball den Raum um sich bespielt. */
const THREAT: Record<Position, number> = {
  TW: 0, LIB: 0.05, IV: 0.05, LV: 0.35, RV: 0.35, DM: 0.25, ZM: 0.45, LM: 0.8, RM: 0.8, OM: 0.8, LA: 1, RA: 1, HS: 0.95, MS: 1,
};
const WIDE = new Set<Position>(['LV', 'RV', 'LM', 'RM', 'LA', 'RA']);


/** Plätze gegen den Ball der Slots `slots` mit der Taktik `t` (wie die Taktikseite). */
const spotCache = new Map<string, ShapeSpot[]>();
export function defSpots(t: Tactics | undefined, year: number, slots: readonly FormationSlot[]): ShapeSpot[] {
  const eff = t ? effectiveTactics(t, year) : undefined;
  const d = defFormationOf(t);
  const press = stepOf(eff?.pressing), line = stepOf(eff?.defensiveLine);
  let key = `${d?.id ?? ''}|${press}|${line}|`;
  for (const s of slots) key += `${s.id}${s.position}${s.x},${s.y};`;
  const hit = spotCache.get(key);
  if (hit) return hit;
  const base: ShapeSpot[] = d ? mapShape(slots, d) : slots.map((s) => ({ id: s.id, position: s.position, x: s.x, y: s.y }));
  const out = squeezeShape(base, press, line);
  if (spotCache.size > 2000) spotCache.clear();
  spotCache.set(key, out);
  return out;
}

/** Summe getrennter Glocken (je Mann Gewicht k, Mitte x/y, Breite sx/sy) auf dem Raster: exp(a+b) = exp(a)·exp(b). */
function bells(g: Grid, men: readonly { x: number; y: number; sx: number; sy: number; k: number }[], add = 1): void {
  const ex = new Float64Array(g.cols), ey = new Float64Array(g.rows);
  for (const m of men) {
    if (!m.k) continue;
    for (let c = 0; c < g.cols; c++) { const d = (((c + 0.5) / g.cols) * 100 - m.x) / m.sx; ex[c] = d > 3 || d < -3 ? 0 : Math.exp(-0.5 * d * d); }
    for (let r = 0; r < g.rows; r++) { const d = (((r + 0.5) / g.rows) * 100 - m.y) / m.sy; ey[r] = d > 3 || d < -3 ? 0 : Math.exp(-0.5 * d * d); }
    for (let r = 0; r < g.rows; r++) {
      const fy = ey[r] * m.k * add;
      if (!fy) continue;
      const o = r * g.cols;
      for (let c = 0; c < g.cols; c++) g.v[o + c] += fy * ex[c];
    }
  }
}

/** Abdeckung je Feld 0 … 1. */
export function coverGrid(men: readonly CoverMan[], cols = 34, rows = 52): Grid {
  const g: Grid = { cols, rows, v: new Float64Array(cols * rows) };
  const bs = [];
  for (const m of men) {
    if (m.pos === 'TW') { bs.push({ x: 50, y: 100, sx: 16, sy: 9, k: 0.9 * (0.35 + m.q) }); continue; } // sichert den Strafraum
    const k = REACH[m.pos], rf = 0.88 + 0.24 * m.q; // starke Spieler decken etwas mehr Raum ab
    bs.push({ x: m.x, y: m.y, sx: k[0] * rf, sy: k[1] * rf, k: k[2] * (0.35 + m.q) });
  }
  bells(g, bs);
  for (let i = 0; i < g.v.length; i++) g.v[i] = 1 - Math.exp(-g.v[i] / 0.9);
  return g;
}

/** Angriffsstärke 0 … 1 eines Gegenspielers (Abschluss, Dribbling, Tempo, Flanken, Pässe, Übersicht). */
export function attQuality(p: Player | undefined): number {
  if (!p) return 0.45;
  const a = p.attributes;
  const s = 0.22 * a.shooting + 0.18 * a.dribbling + 0.15 * a.speed + 0.1 * a.acceleration + 0.12 * a.crossing + 0.13 * a.passing + 0.1 * a.vision;
  return Math.max(0.05, Math.min(1, s / 99));
}

/** Angriffsräume des Gegners (seine Plätze mit Ball, gespiegelt auf unser Feld), je Feld ≥ 0. */
export function demandGrid(opp: Tactics | undefined, year: number, att: readonly ThreatMan[], cols = 34, rows = 52): Grid {
  const eff = opp ? effectiveTactics(opp, year) : undefined;
  const w = stepOf(eff?.widthFocus); // 0 eng … 4 breit
  const g: Grid = { cols, rows, v: new Float64Array(cols * rows) };
  bells(g, att.map((s) => ({ x: 100 - s.x, y: 100 - s.y, sx: 11, sy: 13, k: THREAT[s.pos] * (0.55 + 0.9 * s.q) * (WIDE.has(s.pos) ? 0.7 + 0.15 * w : 1.3 - 0.15 * w) })));
  // Nur die eigene Hälfte zählt, je näher am Tor, desto mehr
  for (let r = 0; r < rows; r++) {
    const y = ((r + 0.5) / rows) * 100;
    const danger = Math.pow(Math.max(0, Math.min(1, (y - 30) / 70)), 1.3);
    for (let c = 0; c < cols; c++) g.v[r * cols + c] *= danger;
  }
  return g;
}

/** Rotanteil je Feld: Angriffsraum, der nicht abgedeckt ist (Anzeige und Wege). */
/** Abdeckung, ab der ein Raum ganz zu ist (grün): darunter bleibt der Rest des Gegners als Übergewicht. */
export const HOLD = 0.6;
export const redOf = (cover: number, demand: number) => (cover >= HOLD ? 0 : demand * (1 - cover / HOLD));

export type Lane = 0 | 1 | 2;
/** Je Weg aus Sicht der Abwehr (0 = links, 1 = Mitte, 2 = rechts): Anteil der Angriffe und Rotanteil 0 … 1. */
export interface Lanes { p: [number, number, number]; red: [number, number, number]; all: number }
export const LANE_X = [0, 33, 67, 100] as const;

export function lanesOf(cover: Grid, demand: Grid): Lanes {
  const d = [0, 0, 0], r = [0, 0, 0];
  for (let row = 0; row < cover.rows; row++) for (let c = 0; c < cover.cols; c++) {
    const x = ((c + 0.5) / cover.cols) * 100;
    const l = x < LANE_X[1] ? 0 : x < LANE_X[2] ? 1 : 2;
    const i = row * cover.cols + c;
    d[l] += demand.v[i]; r[l] += redOf(cover.v[i], demand.v[i]);
  }
  const sum = d[0] + d[1] + d[2] || 1;
  return {
    p: [d[0] / sum, d[1] / sum, d[2] / sum],
    red: [d[0] ? r[0] / d[0] : 0, d[1] ? r[1] / d[1] : 0, d[2] ? r[2] / d[2] : 0],
    all: (r[0] + r[1] + r[2]) / sum,
  };
}

/** Mittlerer Rotanteil über viele Paarungen (scripts/matchbench.mjs MODE=cover): darüber Bonus für den Angreifer. */
export const RED_MID = [0.062, 0.001, 0.062] as const;
/** Logit je Punkt Rotanteil und Deckel. */
export const LANE_K = 2.5, LANE_MAX = 0.4;
export const laneAdv = (red: number, lane: Lane) => Math.max(-LANE_MAX, Math.min(LANE_MAX, LANE_K * (red - RED_MID[lane])));

// -----------------------------------------------------------------------------
// Pressing (Pascal 13.12.2026): „Abwägung zwischen Freiräumen und dafür Bonus von schnellem Ballgewinn“.
// Hohes Pressing schiebt die Form nach vorn (squeezeShape) – hinten wird es röter. Dafür enden Angriffe des
// Gegners öfter schon in seinem Aufbau (Ballgewinn-Zone vorn), oft mit einem schnellen Gegenangriff.
// -----------------------------------------------------------------------------
/** Pressingstärke eines Spielers 0 … 1 (Lauffreude, Ausdauer, Aggressivität, Antritt). */
export function pressQuality(p: Player | undefined): number {
  if (!p) return 0.45;
  const a = p.attributes;
  return Math.max(0.05, Math.min(1, (0.35 * a.workRate + 0.25 * a.stamina + 0.2 * a.aggression + 0.2 * a.acceleration) / 99));
}
/** Anteil der gegnerischen Angriffe, die je Pressingstufe (0 … 4) vorn enden, bei durchschnittlichen Pressern. */
export const PRESS_WIN = [0, 0.012, 0.03, 0.055, 0.085] as const;
/** Grenze der Ballgewinn-Zone (y, eigene Sicht): wer gegen den Ball davor steht, presst. */
export const PRESS_Y = 60;
export interface PressMan { x: number; y: number; q: number }
/** Ballgewinn vorn: Anteil der Angriffe (vor dem Widerstand des Gegners) und die Presser mit ihren Plätzen. */
export function pressOf(t: Tactics | undefined, year: number, men: readonly PressMan[]): { win: number; front: PressMan[]; step: number } {
  const step = stepOf(t ? effectiveTactics(t, year).pressing : undefined);
  const front = men.filter((m) => m.y < PRESS_Y);
  if (!front.length || !step) return { win: 0, front, step };
  const q = front.reduce((a, m) => a + m.q, 0) / front.length;
  return { win: PRESS_WIN[step] * Math.max(0.5, Math.min(1.2, front.length / 4)) * (0.55 + 0.9 * q), front, step };
}
/** Wie gut der Angreifer dem Pressing entgeht: lange Bälle überspielen es, sichere Ballbehandlung hilft. */
export function pressResist(buildup: Tactics['buildup'], control: number): number {
  const b = buildup === 'long' ? 0.5 : buildup === 'mixed' ? 0.8 : 1;
  return b * Math.max(0.7, Math.min(1.35, 62 / Math.max(30, control)));
}
/** Ballgewinn-Zone für die Anzeige (je Feld 0 … 1, nur vor PRESS_Y). */
export function pressGrid(p: ReturnType<typeof pressOf>, cols = 34, rows = 52): Grid {
  const g: Grid = { cols, rows, v: new Float64Array(cols * rows) };
  if (!p.win) return g;
  bells(g, p.front.map((m) => ({ x: m.x, y: m.y, sx: 11, sy: 9, k: (p.step / 4) * (0.5 + m.q) })));
  for (let r = 0; r < rows; r++) {
    const y = ((r + 0.5) / rows) * 100, f = y < PRESS_Y - 6 ? 1 : y > PRESS_Y + 2 ? 0 : (PRESS_Y + 2 - y) / 8;
    for (let c = 0; c < cols; c++) { const i = r * cols + c; g.v[i] = (1 - Math.exp(-g.v[i] / 0.8)) * f; }
  }
  return g;
}

type Side = { t: Tactics | undefined; slots: readonly FormationSlot[]; q: (slotId: string) => number | null };
/** Abdeckung der Abwehr `def` (Raster cols × rows). */
export function sideCover(def: Side, year: number, cols = 9, rows = 14): Grid {
  const men: CoverMan[] = [];
  for (const s of defSpots(def.t, year, def.slots)) { const q = def.q(s.id); if (q != null) men.push({ x: s.x, y: s.y, q, pos: s.position }); }
  return coverGrid(men, cols, rows);
}
/** Angriffsräume des Angreifers `att` auf dem Feld der Abwehr. */
export function sideDemand(att: Side, year: number, cols = 9, rows = 14): Grid {
  const am: ThreatMan[] = [];
  for (const s of att.slots) { const q = att.q(s.id); if (q != null) am.push({ x: s.x, y: s.y, pos: s.position, q }); }
  return demandGrid(att.t, year, am, cols, rows);
}
/** Kurzform für Anzeige, Engine und KI: Wege der Angriffe von `att` auf die Abwehr `def`. */
export function lanesFor(def: Side, att: Side, year: number, cols = 9, rows = 14): Lanes {
  return lanesOf(sideCover(def, year, cols, rows), sideDemand(att, year, cols, rows));
}
