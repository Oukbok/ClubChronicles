// Realismus: Sieger-Verteilung der WM bei vielen Zufallsständen (gleiche Stärken, anderer Salt).
// node scripts/run-ts.mjs tests/realism-tourney.ts <stand.txt> [jahr=2010] [n=400]
import { readFileSync } from 'node:fs';
import { decompressFromUTF16 } from 'lz-string';
import { allStrengths } from '../src/game/national/pool';
import { buildTournament } from '../src/game/national/tournament';
import { TOURNAMENTS } from '../src/data/nationalTeams';
const raw = readFileSync(process.argv[2], 'utf8');
const g = JSON.parse(raw.startsWith('LZ1:') ? decompressFromUTF16(raw.slice(4))! : raw).game;
const n = Number(process.argv[4] ?? 400);
const st = allStrengths(g);
const top = [...st.entries()].sort((a, b) => b[1] - a[1]);
console.log('Stärke Top 12', top.slice(0, 12).map(([c, v]) => `${c} ${v}`).join(' | '), '| #20', top[19]?.join(' '), '| #32', top[31]?.join(' '));
for (const kind of ['WM', 'EM'] as const) {
  const y0 = Number(process.argv[3] ?? 2010); const def = TOURNAMENTS.find((t) => t.kind === kind && t.year === (kind === "WM" ? y0 : y0 + 2))!;
  const wins = new Map<string, number>();
  for (let i = 0; i < n; i++) {
    const t = buildTournament(def, st, def.year, '', undefined, i + 1);
    wins.set(t.winner, (wins.get(t.winner) ?? 0) + 1);
  }
  const rows = [...wins.entries()].sort((a, b) => b[1] - a[1]);
  const rankOf = (c: string) => top.findIndex(([x]) => x === c) + 1;
  const top4 = rows.filter(([c]) => rankOf(c) <= 4).reduce((a, [, v]) => a + v, 0);
  const top8 = rows.filter(([c]) => rankOf(c) <= 8).reduce((a, [, v]) => a + v, 0);
  console.log(kind, def.year, `Sieger aus Top4 ${(100 * top4 / n).toFixed(0)} %, Top8 ${(100 * top8 / n).toFixed(0)} %, verschiedene ${rows.length}`, '|', rows.slice(0, 12).map(([c, v]) => `${c}(#${rankOf(c)}) ${(100 * v / n).toFixed(0)}%`).join(' '));
}
