// Typische Abschluss-/Torwartwerte je Schussart über die Test-Stände (Zentrierung für actions.ts).
//   node scripts/run-ts.mjs tests/shotref.ts [spiele je Stand]
import { readFileSync } from 'node:fs';
import { decompressFromUTF16 } from 'lz-string';
import { createNewGame } from '../src/game/newGame';
import { migrateValueSet2 } from '../src/game/valueSet2Migration';
import { setEraYear } from '../src/engine/positions';
import { MatchSim } from '../src/engine/match/sim';
import { shotTap } from '../src/engine/match/actions';
import { leagueClubs } from '../src/game/seasonMatchday';

const N = Number(process.argv[2] ?? 150);
const saves = (process.env.SAVES ?? 'new,' + [1980, 1990, 2000, 2010, 2020, 2030].map((y) => `public/saves/test-${y}.txt`).join(',')).split(',');
function load(s: string): any {
  if (s === 'new') return createNewGame({ managedClubId: 'mgl', manager: { name: 'Sim', nationality: 'GER', birthYear: 1940, style: 'balanced', background: 'newcomer' } as any, difficulty: 'normal' as any, realisticSquads: true, injuriesEnabled: true, speedMs: 300 });
  const raw = readFileSync(s, 'utf8');
  const d = JSON.parse(raw.startsWith('LZ1:') ? decompressFromUTF16(raw.slice(4))! : raw);
  const g = d.game ?? d.state ?? d;
  setEraYear(Number(g.calendar.currentDate.slice(0, 4)));
  migrateValueSet2(g);
  return g;
}
const acc: Record<string, { n: number; fin: number; gk: number; lf: number; lg: number }> = {};
shotTap.f = (fin, gk, kind) => {
  const k = kind === 'header' ? 'header' : kind === 'long' || kind === 'freekick' ? 'long' : kind === 'penalty' ? 'penalty' : ['big', 'counter', 'solo'].includes(kind) ? 'oneOnOne' : 'shot';
  const a = (acc[k] ??= { n: 0, fin: 0, gk: 0, lf: 0, lg: 0 });
  a.n++; a.fin += fin; a.gk += gk; a.lf += Math.log(fin); a.lg += Math.log(Math.max(20, gk));
};
for (const s of saves) {
  const g = load(s);
  const year = s === 'new' ? 1975 : Number(g.calendar.currentDate.slice(0, 4)) - (Number(g.calendar.currentDate.slice(5, 7)) >= 7 ? 0 : 1);
  setEraYear(year);
  const clubs = leagueClubs(g).filter((c: any) => (c.playerIds?.length ?? 0) >= 14);
  for (let i = 0; i < N; i++) {
    const h = clubs[i % clubs.length], a = clubs[(i * 7 + 3) % clubs.length];
    if (h === a) continue;
    new MatchSim(h, a, g.players, { year, seed: i * 31 + year, humanClubIds: [] } as any).runToEnd();
  }
}
for (const [k, a] of Object.entries(acc)) console.log(`${k.padEnd(9)} n ${String(a.n).padStart(6)} · Schütze Ø ${(a.fin / a.n).toFixed(1)} geo ${Math.exp(a.lf / a.n).toFixed(1)} · Torwart Ø ${(a.gk / a.n).toFixed(1)} geo ${Math.exp(a.lg / a.n).toFixed(1)}`);
