// =============================================================================
// Taktik-Seite, orange Einzeichnungen: der gewählte Spieler mit seinen
// Einzelanweisungen bzw. den Vorgaben seiner Rolle (Wunsch Pascal).
//   durchgezogener Pfeil = Laufweg (Läufe in die Tiefe: Normal kurz, Oft lang, Selten keiner)
//   Wellenlinie          = Dribbling (bei Oft)
//   gestrichelter Pfeil  = Pass (Sicher: kurz zu den Nachbarn, Riskant: lang in die Tiefe / auf den anderen Flügel)
//   Doppelpfeil          = Fernschuss (Oft kräftig, Normal dünner und kürzer, Selten keiner)
//   gegen den Ball: Pfeil nach vorn = Anlaufen (Mehr); Deckung Mann zeichnet draw/team.tsx.
// Alle Richtungen folgen aus der Lage des Slots: Außenspieler laufen die Linie entlang,
// zentrale in den Halbraum bzw. durch die Mitte, Spieler hinten kürzer. Kein „Aktionsraum“.
// =============================================================================
import type { ReactNode } from 'react';
import type { PlayerInstrKey } from '../../../types';
import { DoubleArrow, Stroke, Wavy, type Sign } from './bits';
import { type Box, type Pt, type Size, backOff, bowed, clamp, exitPoint, grow, unit, xy } from './geo';

export interface SpotIn { id: string; x: number; y: number; gk: boolean; c: Pt; /** Karte ohne Kopf. */ body: Box }
export interface PlayerDrawIn {
  id: string; s: Size; phase: 'ball' | 'gegen';
  me: SpotIn; others: readonly SpotIn[];
  /** Halbe Breite des Kopfes über der Karte (Linien beginnen daneben). */
  faceHalf: number;
  /** Gewählte Werte −1/0/+1 der für die Position zulässigen Anweisungen. */
  v: Partial<Record<PlayerInstrKey, number>>;
}

export function playerDraw({ id, s, phase, me, others, faceHalf, v }: PlayerDrawIn): { shapes: ReactNode[]; signs: Sign[] } {
  const u = unit(s), H = s.h, W = s.w;
  const shapes: ReactNode[] = [];
  const signs: Sign[] = [];
  const wide = Math.abs(me.x - 50) > 25;
  const out = me.x < 50 ? -1 : 1;
  /** Spieler hinten laufen und schießen kürzer. */
  const f = me.y > 62 ? 0.55 : me.y > 40 ? 0.8 : 1;
  // Ziel-Bahn: außen die Linie entlang, sonst Halbraum bzw. Mitte
  const laneX = wide ? me.c.x + out * me.body.w * 0.1 : me.x < 42 ? W * 0.37 : me.x > 58 ? W * 0.63 : me.c.x;
  const sideOff = Math.max(faceHalf + 7 * u, me.body.w * 0.24);
  const off = wide ? out * sideOff : laneX < me.c.x - 1 ? -sideOff : sideOff;
  const A: Pt = { x: me.c.x + off, y: me.body.y - 3 * u };
  const top = H * 0.045;
  const aim = (len: number): Pt => ({ x: A.x + (laneX - me.c.x) * Math.min(1, len / (0.2 * H)), y: Math.max(top, A.y - len) });

  if (phase === 'gegen') {
    if (v.pr === 1) {
      const e = { x: A.x, y: Math.max(top, A.y - H * 0.12 * (me.y > 62 ? 0.8 : 1)) };
      if (A.y - e.y > 16 * u) { shapes.push(<Stroke key="pr" id={id} tone="p" w={3 * u} tip d={`M${xy(A)}L${xy(e)}`} />); signs.push('press'); }
    }
    return { shapes, signs };
  }

  // Laufweg und Dribbling teilen sich einen Weg: erst der Lauf, dann die Wellenlinie, am Ende die Spitze
  const run = me.gk ? 0 : v.ru === 1 ? 0.2 * H * f : v.ru === 0 ? 0.09 * H * f : 0;
  const drib = !me.gk && v.dr === 1 ? 0.12 * H * (0.5 + 0.5 * f) : 0;
  let E: Pt = A, moved = false;
  const R = aim(run);
  if (drib > 0) {
    const D = aim(run + drib);
    if (A.y - D.y > 22 * u) {
      const hasRun = run > 0 && A.y - R.y > 12 * u && R.y - D.y > 16 * u;
      const start = hasRun ? R : A;
      if (hasRun) shapes.push(<Stroke key="ru" id={id} tone="p" w={3 * u} d={`M${xy(A)}L${xy(R)}`} />);
      const tipFrom = backOff(start, D, 12 * u);
      shapes.push(<Wavy key="dr" id={id} a={start} b={tipFrom} w={2.6 * u} u={u} />, <Stroke key="dt" id={id} tone="p" w={3 * u} tip casing={false} d={`M${xy(tipFrom)}L${xy(D)}`} />);
      signs.push(...(hasRun ? ['run', 'dribble'] as Sign[] : ['dribble'] as Sign[]));
      E = D; moved = true;
    }
  }
  if (!moved && run > 0 && A.y - R.y > 16 * u) {
    shapes.push(<Stroke key="ru" id={id} tone="p" w={3 * u} tip d={`M${xy(A)}L${xy(R)}`} />);
    signs.push('run'); E = R; moved = true;
  }

  // Pässe
  const box = grow(me.body, 3 * u);
  if (v.pa === -1) {
    const pool = others.filter((o) => (me.gk || me.y > 62 ? true : !o.gk) && o.y <= me.y + 12);
    const near = (pool.length >= 2 ? pool : [...others]).map((o) => ({ o, d: Math.hypot(o.c.x - me.c.x, (o.c.y - me.c.y) * 1.1) })).sort((a, b) => a.d - b.d).slice(0, 2);
    near.forEach(({ o }, i) => {
      const L = Math.hypot(o.c.x - me.c.x, o.c.y - me.c.y) || 1;
      // seitlich versetzt, damit der Pass nicht auf der Harmonie-Linie liegt
      const nx = (-(o.c.y - me.c.y) / L) * 10 * u, ny = ((o.c.x - me.c.x) / L) * 10 * u;
      const a0 = exitPoint(me.c, o.c, box), b0 = exitPoint(o.c, me.c, grow(o.body, 9 * u));
      const a = { x: a0.x + nx, y: a0.y + ny }, b = { x: b0.x + nx, y: b0.y + ny };
      if (Math.hypot(b.x - a.x, b.y - a.y) > 18 * u) shapes.push(<Stroke key={`ps${i}`} id={id} tone="p" w={2.6 * u} dash={`${7 * u} ${6 * u}`} tip d={`M${xy(a)}L${xy(b)}`} />);
    });
    if (near.length) signs.push('pass');
  } else if (v.pa === 1) {
    const targets: Pt[] = [];
    if (me.gk) targets.push({ x: W * 0.57, y: H * 0.4 });
    else if (me.y < 32) targets.push({ x: clamp(me.c.x + (me.x <= 50 ? 1 : -1) * W * 0.17, W * 0.3, W * 0.7), y: H * 0.075 });
    else {
      targets.push({ x: W * (me.x <= 50 ? 0.6 : 0.4), y: H * Math.max(0.08, (me.y - 33) / 100) });
      targets.push({ x: W * (me.x <= 50 ? 0.86 : 0.14), y: H * Math.max(0.16, (me.y - (wide ? 8 : 16)) / 100) });
    }
    targets.forEach((tg, i) => {
      const a = exitPoint(me.c, tg, box);
      const bow = (tg.x > me.c.x ? -1 : 1) * (i === 0 ? 0.12 : 0.1);
      shapes.push(<Stroke key={`pl${i}`} id={id} tone="p" w={2.6 * u} dash={`${7 * u} ${6 * u}`} tip d={bowed(a, tg, bow).d} />);
    });
    signs.push('pass');
  }

  // Fernschuss: vom Ende des Laufwegs Richtung Tor
  const shot = me.gk || v.ls == null || v.ls < 0 ? 0 : v.ls === 1 ? 1 : me.y <= 62 ? 0.5 : 0;
  if (shot > 0) {
    const G: Pt = { x: W / 2, y: H * 0.02 };
    // vom Ende des Laufwegs; endet der schon vor dem Tor (Spitzen), vom Platz des Spielers aus
    const starts: [Pt, number][] = moved ? [[E, 12 * u], [A, 0]] : [[A, 0]];
    for (const [S0, gap] of starts) {
      const dist = Math.hypot(G.x - S0.x, G.y - S0.y);
      if (dist <= H * 0.07) continue;
      const dir = { x: (G.x - S0.x) / dist, y: (G.y - S0.y) / dist };
      const len = Math.min(dist - H * 0.02 - gap, (shot === 1 ? 0.15 : 0.085) * H);
      if (len <= 20 * u) continue;
      // vom Platz aus leicht versetzt, damit der Doppelpfeil nicht auf dem Laufweg liegt
      const side = S0 === A && moved ? (laneX >= me.c.x ? -1 : 1) * 10 * u : 0;
      const a = { x: S0.x + dir.x * gap + side, y: S0.y + dir.y * gap }, b = { x: a.x + dir.x * len, y: a.y + dir.y * len };
      shapes.push(<DoubleArrow key="ls" a={a} b={b} w={(shot === 1 ? 2.2 : 1.6) * u} u={u} />); signs.push('shot');
      break;
    }
  }
  const order: Sign[] = ['run', 'pass', 'dribble', 'shot'];
  return { shapes, signs: order.filter((x) => signs.includes(x)) };
}
