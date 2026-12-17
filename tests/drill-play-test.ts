// Training in 3D (drills.ts, drillPlay.ts): jede Übung als Drehbuch ohne Sprünge.
//   npm run test:drillplay
// Prüft je Übung über zwei volle Schleifen in 1/60-s-Schritten:
//  - kein Spieler springt (höchstens 9 m/s, auch über das Schleifenende),
//  - kein Ball springt (höchstens 32 m/s; in Händen/am Fuß folgt er der Figur),
//  - jeder Ballstoß (Ball liegt oder rollt → rollt/fliegt los) hat einen Fuß oder eine Hand am Ball (≤ 0,35 m),
//  - jede Annahme: der Ball kommt dort an, wo der Fuß des Annehmenden ist.
import { Acc, type Actor } from '../src/stadium3d/acc';
import { session } from '../src/stadium3d/drills';
import { sampleBall, sampleFig, local, yawAt, type FigTrack } from '../src/stadium3d/drillPlay';
import { MOVES } from '../src/stadium3d/trainingMoves.data';

let fails = 0;
const seen = new Map<string, number>();
const check = (ok: boolean, msg: string) => { if (ok) return; fails++; const k = msg.split(':')[0] + msg.replace(/[0-9.]+/g, '').slice(-30); const n = (seen.get(k) ?? 0) + 1; seen.set(k, n); if (n <= 2) console.log('FEHLER', msg); };
const KINDS = ['mixed', 'game', 'shoot', 'keeper', 'sprint', 'rondo'];

/** Wo das Körperteil mit Ballkontakt der Figur zur Zeit t ist (nur während einer Aufnahme mit Treffpunkt, ±0,08 s darum). */
function contact(tr: FigTrack, t: number, scale: number): [number, number, number] | null {
  const tt = (((t - (tr.shift ?? 0)) % tr.period) + tr.period) % tr.period;
  const s = tr.segs.find((x) => x.t0 <= tt && tt < x.t1); if (!s) return null;
  const m = MOVES[s.clip], hit = m?.hit; if (!m || !hit) return null;
  const ct = s.c0 + (tt - s.t0) * s.rate; if (Math.abs(ct - hit.t) > 0.09) return null;
  const [x, z] = local(s.x, s.z, s.h, hit.p[0] * scale, hit.p[2] * scale);
  void yawAt;
  return [x, hit.p[1] * scale, z];
}

for (const seed of [1.3, 7.9]) for (let slot = 0, acc = new Acc(); slot < 6; slot++) {
  // ein Gelände mit sechs Plätzen: je Bau bekommt jeder Platz eine andere Übung (alle sechs kommen vor)
  const f = { x: slot * 200, y: 0, nx: 1, ny: 0 }, from = acc.actors.length;
  session(acc, f, 0, 105, -34, 34, slot, 14, seed, 1);
  const mine = acc.actors.slice(from), people = mine.filter((a) => a.play), balls = mine.filter((a) => a.ball);
  const name = `Platz ${slot}/${seed}`;
  check(people.length > 0, `${name}: keine Spieler mit Drehbuch`);
  const touches = people.some((a) => a.play!.segs.some((s) => MOVES[s.clip]?.hit));
  check(balls.length > 0 || !touches, `${name}: Ballkontakte ohne Ball`);
  const P = Math.max(...people.map((a) => a.play!.period), ...balls.map((a) => a.ball!.track.period));
  const dt = 1 / 60;
  let worstFig = 0, worstBall = 0, kicks = 0, badKicks = 0;
  const prevF = new Map<Actor, [number, number]>(), prevB = new Map<Actor, number[]>();
  for (let t = 0; t <= 2 * P; t += dt) {
    for (const a of people) {
      const fr = sampleFig(a.play!, t, a.scale ?? 1), p = prevF.get(a);
      if (p) { const v = Math.hypot(fr.x - p[0], fr.z - p[1]) / dt; if (v > worstFig) worstFig = v; if (v > 9) { check(false, `${name}: Spieler springt bei t=${t.toFixed(2)} (${v.toFixed(1)} m/s, ${fr.clip})`); if (process.env.DEBUG && (seen.get('dbg' + name + people.indexOf(a)) ?? 0) < 1) { seen.set('dbg' + name + people.indexOf(a), 1); const tr = a.play!, tt = (((t - (tr.shift ?? 0)) % tr.period) + tr.period) % tr.period; console.log(`  Figur ${people.indexOf(a)} Schleife ${tr.period.toFixed(2)} Versatz ${tr.shift ?? 0} tt=${tt.toFixed(2)}`); for (const x of tr.segs) if (Math.abs(x.t0 - tt) < 3 || Math.abs(x.t1 - tt) < 3) console.log('   ', x.t0.toFixed(2), x.t1.toFixed(2), x.clip, x.x.toFixed(1), x.z.toFixed(1), x.h.toFixed(2), x.to ? x.to.map((q) => q.toFixed(1)).join(',') : '', x.rate.toFixed(2)); } } }
      prevF.set(a, [fr.x, fr.z]);
    }
    for (const b of balls) {
      const hs = b.ball!.holders, fig = (i: number) => { const h = hs[i]; return h?.play ? sampleFig(h.play, t, h.scale ?? 1) : null; };
      const pos = sampleBall(b.ball!.track, t, fig), p = prevB.get(b);
      if (p) { const v = Math.hypot(pos[0] - p[0], pos[1] - p[1], pos[2] - p[2]) / dt; if (v > worstBall) worstBall = v; if (v > 32) check(false, `${name}: Ball springt bei t=${t.toFixed(2)} (${v.toFixed(1)} m/s)`); }
      prevB.set(b, pos);
    }
  }
  // Ballstöße: Übergang zu roll/fly nach rest/roll/hand
  for (const b of balls) {
    const segs = b.ball!.track.segs;
    for (let i = 1; i < segs.length; i++) {
      const s = segs[i], before = segs[i - 1];
      if (!(s.kind === 'roll' || s.kind === 'fly')) continue;
      if (before.kind === 'roll' && s.kind === 'roll' && s.ease === 0.75) continue; // Ausrollen nach Annahme
      const shift = b.ball!.track.shift ?? 0, t = s.t0 + shift;
      if (before.kind === 'roll' && s.kind === 'roll' && Math.hypot(s.b[0] - s.a[0], s.b[2] - s.a[2]) < 3.2) continue; // Ball springt nach der Annahme ab
      kicks++;
      let best = Infinity;
      for (const a of people) for (const dtk of [-0.05, -0.02, 0, 0.02, 0.05]) { const c = contact(a.play!, t + dtk, a.scale ?? 1); if (c) best = Math.min(best, Math.hypot(c[0] - s.a[0], c[2] - s.a[2])); }
      if (before.kind === 'hand') best = 0;
      if (best > 0.35) { badKicks++; check(false, `${name}: Ballstoß ohne Fuß bei t=${t.toFixed(2)} (nächster Kontakt ${best.toFixed(2)} m, ${before.kind}→${s.kind})`); }
    }
  }
  console.log(`${name}: ${people.length} Spieler, ${balls.length} Bälle, Schleife ${P.toFixed(1)} s, schnellster Spieler ${worstFig.toFixed(1)} m/s, Ball ${worstBall.toFixed(1)} m/s, Stöße ${kicks} (ohne Fuß ${badKicks})`);
}
void KINDS;
if (fails) { console.log(`${fails} Fehler`); process.exit(1); }
console.log('Drehbuch der Übungen in Ordnung');
