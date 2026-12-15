// Typische Werte der Abwehrhaltung (defend.ts): Tackling gegen Stellen der Verteidiger, Anteil „draufgehen“,
// Aggressivität und Entscheidungen der Verteidiger über Ligapaarungen 1975–2030.
//   node scripts/run-ts.mjs tests/defref.ts [paarungen je Stand]
import { readFileSync } from 'node:fs';
import { decompressFromUTF16 } from 'lz-string';
import { createNewGame } from '../src/game/newGame';
import { migrateValueSet2 } from '../src/game/valueSet2Migration';
import { setEraYear } from '../src/engine/positions';
import { MatchSim } from '../src/engine/match/sim';
import { chooseStance, jockeySkill } from '../src/engine/match/defend';
import { tackleSkill } from '../src/engine/match/skills';
import { fieldPlayers } from '../src/engine/match/state';
import { leagueClubs } from '../src/game/seasonMatchday';

const N = Number(process.argv[2] ?? 60);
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
let tk = 0, jk = 0, ag = 0, dec = 0, n = 0, eng = 0, en = 0;
for (const s of saves) {
  const g = load(s);
  const year = s === 'new' ? 1975 : Number(g.calendar.currentDate.slice(0, 4)) - (Number(g.calendar.currentDate.slice(5, 7)) >= 7 ? 0 : 1);
  setEraYear(year);
  const clubs = leagueClubs(g).filter((c: any) => (c.playerIds?.length ?? 0) >= 14);
  for (let i = 0; i < N; i++) {
    const h = clubs[i % clubs.length], a = clubs[(i * 7 + 3) % clubs.length];
    if (h === a) continue;
    const sim = new MatchSim(h, a, g.players, { year, seed: i, humanClubIds: [] } as any);
    for (const [T, O] of [[sim.home, sim.away], [sim.away, sim.home]] as const) {
      const atts = fieldPlayers(O).filter((m) => m.group !== 'DEF');
      for (const m of fieldPlayers(T)) if (m.group === 'DEF' || m.pos === 'DM') {
        tk += tackleSkill(m); jk += jockeySkill(m); ag += m.p.attributes.aggression; dec += m.p.attributes.decisions; n++;
        for (const at of atts) { if (chooseStance(sim, m, at, true).engage) eng++; en++; }
      }
    }
  }
}
console.log(`Tackling Ø ${(tk / n).toFixed(1)} · Stellen Ø ${(jk / n).toFixed(1)} · Aggressivität Ø ${(ag / n).toFixed(1)} · Entscheidungen Ø ${(dec / n).toFixed(1)} · draufgehen ${(100 * eng / en).toFixed(1)} %`);
