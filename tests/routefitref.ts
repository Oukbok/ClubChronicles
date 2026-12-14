// Typische Passung je Angriffsweg (decide.ts ROUTE_REF) und typischer Wert „Entscheidungen“ der Entscheider
// über alle Ligapaarungen des neuen Spiels 1975 und der Test-Stände 1980–2030.
//   node scripts/run-ts.mjs tests/routefitref.ts [paarungen je Stand]
import { readFileSync } from 'node:fs';
import { decompressFromUTF16 } from 'lz-string';
import { createNewGame } from '../src/game/newGame';
import { migrateValueSet2 } from '../src/game/valueSet2Migration';
import { setEraYear } from '../src/engine/positions';
import { MatchSim } from '../src/engine/match/sim';
import { routeFitRaw } from '../src/engine/match/decide';
import { fieldPlayers } from '../src/engine/match/state';
import { ROUTES } from '../src/engine/match/tacticPlan';
import { leagueClubs } from '../src/game/seasonMatchday';

const N = Number(process.argv[2] ?? 200);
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
const tot: Record<string, number> = {}; let n = 0, dec = 0, decN = 0;
for (const s of saves) {
  const g = load(s);
  const year = s === 'new' ? 1975 : Number(g.calendar.currentDate.slice(0, 4)) - (Number(g.calendar.currentDate.slice(5, 7)) >= 7 ? 0 : 1);
  setEraYear(year);
  const clubs = leagueClubs(g).filter((c: any) => (c.playerIds?.length ?? 0) >= 14);
  const per: Record<string, number> = {}; let pn = 0;
  for (let i = 0; i < N; i++) {
    const h = clubs[i % clubs.length], a = clubs[(i * 7 + 3) % clubs.length];
    if (h === a) continue;
    const sim = new MatchSim(h, a, g.players, { year, seed: i, humanClubIds: [] } as any);
    for (const [T, O] of [[sim.home, sim.away], [sim.away, sim.home]] as const) {
      const f = routeFitRaw(T, O);
      for (const k of ROUTES) { tot[k] = (tot[k] ?? 0) + f[k]; per[k] = (per[k] ?? 0) + f[k]; }
      n++; pn++;
      for (const m of fieldPlayers(T)) if (m.group === 'MID') { dec += m.p.attributes.decisions; decN++; }
    }
  }
  console.log(`${String(year)} ` + ROUTES.map((k) => `${k} ${(per[k] / pn).toFixed(3)}`).join(' · '));
}
console.log('Mittel ' + ROUTES.map((k) => `${k}: ${(tot[k] / n).toFixed(3)}`).join(', ') + ` · Entscheidungen Mittelfeld Ø ${(dec / decN).toFixed(1)}`);
