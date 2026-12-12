// Häufigkeit der Ticker-Symbole je Spiel gegen Zahl der passenden Varianten (Wiederholungsdruck).
//   node scripts/run-ts.mjs tests/ticker-usage.ts [spiele je Jahr]
import { createNewGame } from '../src/game/newGame';
import { leagueClubs } from '../src/game/season';
import { setEraYear } from '../src/engine/positions';
import { MatchSim } from '../src/engine/match/sim';
import { Narrator } from '../src/data/ticker/narrator';
import { Speaker } from '../src/data/ticker/grammar';

const N = Number(process.argv[2] ?? 10);
const use = new Map<string, { n: number; ok: number }>();
const orig = Speaker.prototype.pick;
Speaker.prototype.pick = function (this: any, symbol: string, ctx: any) {
  const raw: string[] = this.grammar[symbol] ?? [];
  const ok = raw.filter((r) => { let t = r; let from = 0, to = 9999; const need: string[] = [], not: string[] = [];
    for (;;) { const m = /^([@?!])(\S*)\s/.exec(t); if (!m) break; t = t.slice(m[0].length); if (m[1] === '@') { const [a, b] = m[2].split('-'); if (a) from = +a; if (b) to = +b; } else if (m[1] === '?') need.push(m[2]); else not.push(m[2]); }
    return ctx.year >= from && ctx.year <= to && need.every((f) => ctx.flags.has(f)) && !not.some((f) => ctx.flags.has(f)); }).length;
  const u = use.get(symbol) ?? { n: 0, ok: 0 }; u.n++; u.ok += ok; use.set(symbol, u);
  return orig.call(this, symbol, ctx);
};
const g = createNewGame({ managedClubId: 'mgl', manager: { name: 'S', nationality: 'GER', birthYear: 1940, style: 'balanced', background: 'newcomer' } as any, difficulty: 'normal' as any, realisticSquads: true, injuriesEnabled: true, speedMs: 300 });
const clubs = leagueClubs(g);
let matches = 0;
for (const year of [1978, 1998, 2022]) {
  setEraYear(year);
  for (let seed = 1; seed <= N; seed++) {
    const home = clubs[seed % clubs.length], away = clubs[(seed * 5 + 1) % clubs.length];
    if (home === away) continue;
    const sim = new MatchSim(home, away, g.players, { year, seed, live: true, humanSides: ['home'], humanClubIds: [home.id] });
    const nar = new Narrator(sim, { mySide: 'home', suspense: true });
    while (!sim.finished) nar.narrate(sim.step());
    matches++;
  }
}
const rows = [...use.entries()].map(([k, u]) => ({ k, perMatch: u.n / matches, ok: u.ok / u.n, press: (u.n / matches) / Math.max(1, u.ok / u.n) }));
rows.sort((a, b) => b.press - a.press);
console.log('Spiele', matches);
for (const r of rows.slice(0, Number(process.argv[3] ?? 80))) console.log(r.k.padEnd(28), r.perMatch.toFixed(2).padStart(6), r.ok.toFixed(1).padStart(6), r.press.toFixed(3));
