// Typische Werte für Pressingresistenz/-jäger (decide.ts PRESS_RES_REF/PRESS_HUNT_REF) und mittlerer Duellfaktor
// über Ligapaarungen des neuen Spiels 1975 und der Test-Stände 1980–2030.
//   node scripts/run-ts.mjs tests/pressref.ts [paarungen je Stand]
import { readFileSync } from 'node:fs';
import { decompressFromUTF16 } from 'lz-string';
import { createNewGame } from '../src/game/newGame';
import { migrateValueSet2 } from '../src/game/valueSet2Migration';
import { setEraYear } from '../src/engine/positions';
import { MatchSim } from '../src/engine/match/sim';
import { pressDuelF, pressHuntSkill, pressResSkill, holdP, routeFit } from '../src/engine/match/decide';
import { fieldPlayers } from '../src/engine/match/state';
import { ROUTES } from '../src/engine/match/tacticPlan';
import { leagueClubs } from '../src/game/seasonMatchday';

const N = Number(process.argv[2] ?? 100);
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
const cw = (m: any) => (m.group === 'ATT' ? 0.3 : m.group === 'DEF' ? 1.3 : 1);
const hw = (m: any) => (m.group === 'DEF' ? 0.15 : m.group === 'MID' ? 1 : 1.2) * (0.4 + m.p.attributes.workRate / 100);
let rS = 0, rN = 0, hS = 0, hN = 0, fS = 0, fN = 0, pS = 0, pN = 0;
for (const s of saves) {
  const g = load(s);
  const year = s === 'new' ? 1975 : Number(g.calendar.currentDate.slice(0, 4)) - (Number(g.calendar.currentDate.slice(5, 7)) >= 7 ? 0 : 1);
  setEraYear(year);
  const clubs = leagueClubs(g).filter((c: any) => (c.playerIds?.length ?? 0) >= 14);
  let yr = 0, yn = 0, yh = 0, yhn = 0;
  for (let i = 0; i < N; i++) {
    const h = clubs[i % clubs.length], a = clubs[(i * 7 + 3) % clubs.length];
    if (h === a) continue;
    const sim = new MatchSim(h, a, g.players, { year, seed: i, humanClubIds: [] } as any);
    for (const [T, O] of [[sim.home, sim.away], [sim.away, sim.home]] as const) {
      const fT = fieldPlayers(T), fO = fieldPlayers(O);
      for (const m of fT) { const w = cw(m); rS += w * pressResSkill(m); rN += w; yr += w * pressResSkill(m); yn += w; }
      for (const m of fO) { const w = hw(m); hS += w * pressHuntSkill(m); hN += w; yh += w * pressHuntSkill(m); yhn += w; }
      for (const c of fT) for (const hh of fO) { const w = cw(c) * hw(hh); fS += w * pressDuelF(c, hh); fN += w; }
      const fit = routeFit(sim as any, T, O);
      for (const m of fT) if (m.group === 'MID') for (const k of ROUTES) { pS += T.plan.route[k] * holdP(T, m, fit[k]); pN += T.plan.route[k]; }
    }
  }
  console.log(`${year} Resistenz ${(yr / yn).toFixed(1)} · Jäger ${(yh / yhn).toFixed(1)}`);
}
console.log(`Mittel Resistenz ${(rS / rN).toFixed(1)} · Jäger ${(hS / hN).toFixed(1)} · Duellfaktor ${(fS / fN).toFixed(3)} · Geduld ${(100 * pS / pN).toFixed(1)} %`);
