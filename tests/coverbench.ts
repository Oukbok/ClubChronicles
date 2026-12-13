// Messung der Abdeckung gegen den Ball (engine/defCover.ts): Verteilung des Rotanteils je Weg, Wirkung auf die
// Ergebnisse, KI-Umstellungen und Rechenzeit.  node scripts/matchbench.mjs … geht nicht; Aufruf:
//   npx esbuild tests/coverbench.ts --bundle --platform=node --format=esm --outfile=test-output/coverbench.mjs && node test-output/coverbench.mjs [spiele]
import { createNewGame } from '../src/game/newGame';
import { leagueClubs } from '../src/game/season';
import { setEraYear } from '../src/engine/positions';
import { MatchSim } from '../src/engine/match/sim';
import type { Club } from '../src/types';

const N = Number(process.argv[2] ?? 1500);
let seed = 7;
Math.random = () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const g: any = createNewGame({
  managedClubId: 'mgl',
  manager: { name: 'Sim', nationality: 'GER', birthYear: 1940, style: 'balanced', background: 'newcomer' } as any,
  difficulty: 'normal' as any, realisticSquads: true, injuriesEnabled: true, speedMs: 300,
});
const clubs: Club[] = leagueClubs(g);
const year = Number(process.env.YEAR ?? 1975);
setEraYear(year);
const reds: number[] = [], alls: number[] = [], wred: number[] = [];
const byQ: [number, number][] = []; // (Rot der Angriffe von T, Tore von T)
const OFF = process.env.OFF === '1';
const pw: number[] = [], lw = [0, 0, 0], lr = [0, 0, 0];
let adapted = 0, goals = 0, home = 0;
const t0 = Date.now();
for (let i = 0; i < N; i++) {
  const h = clubs[Math.floor(Math.random() * clubs.length)], a = clubs[Math.floor(Math.random() * clubs.length)];
  if (h === a) continue;
  const sim = new MatchSim(h, a, g.players, { year, seed: i + 1, humanClubIds: [] });
  if (OFF) { (sim as any).coverLanes = () => {}; for (const t of [sim.home, sim.away]) { t.lanes = null; t.pressWin = 0; } }
  for (const t of [sim.home, sim.away]) { pw.push(t.pressWin ?? 0); if (t.lanes) for (const l of [0, 1, 2] as const) { lw[l] += t.lanes.p[l]; lr[l] += t.lanes.p[l] * t.lanes.red[l]; } }
  for (const t of [sim.home, sim.away]) {
    if (t.tactics && t.tactics.defFormation !== t.club.tactics?.defFormation) adapted++;
    if (t.lanes) { reds.push(...t.lanes.red); alls.push(t.lanes.all); wred.push(t.lanes.p[0] * t.lanes.red[0] + t.lanes.p[1] * t.lanes.red[1] + t.lanes.p[2] * t.lanes.red[2]); }
  }
  const lh = sim.home.lanes?.all ?? null, la = sim.away.lanes?.all ?? null;
  sim.runToEnd();
  const [x, y] = sim.score(); goals += x + y; if (x > y) home++;
  if (lh != null) byQ.push([lh, x]);
  if (la != null) byQ.push([la, y]);
}
const q = (v: number[], p: number) => { const s = [...v].sort((a, b) => a - b); return s[Math.floor(p * (s.length - 1))]?.toFixed(3); };
console.log(`Spiele ${N}, ${((Date.now() - t0) / N).toFixed(1)} ms/Spiel, Tore/Spiel ${(goals / N).toFixed(2)}, Heimsiege ${(home / N * 100).toFixed(1)} %`);
console.log(`Rot je Weg: p10 ${q(reds, 0.1)} p50 ${q(reds, 0.5)} p90 ${q(reds, 0.9)} · gesamt p10 ${q(alls, 0.1)} p50 ${q(alls, 0.5)} p90 ${q(alls, 0.9)}`);
console.log(`Rot gewichtet mit Anteil: Mittel ${(wred.reduce((a, b) => a + b, 0) / wred.length).toFixed(3)}`);
byQ.sort((a, b) => a[0] - b[0]);
const fifth = Math.floor(byQ.length / 5);
for (let k = 0; k < 5 && fifth; k++) { const part = byQ.slice(k * fifth, (k + 1) * fifth); console.log(`Rot ${part[0][0].toFixed(2)}–${part[part.length - 1][0].toFixed(2)}: Tore ${(part.reduce((a, b) => a + b[1], 0) / part.length).toFixed(2)}`); }
console.log(`KI stellte um: ${(adapted / (2 * N) * 100).toFixed(1)} % der Mannschaften`);
console.log(`Rot je Weg (gewichtet mit Angriffen, = RED_MID): ${[0, 1, 2].map((l) => (lr[l] / (lw[l] || 1)).toFixed(3)).join(' / ')}`);
console.log(`Ballgewinn vorn (Anteil Angriffe vor Widerstand): p10 ${q(pw, 0.1)} p50 ${q(pw, 0.5)} p90 ${q(pw, 0.9)} max ${q(pw, 1)}`);
