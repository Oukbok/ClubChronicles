// Typische Abstände für physical.ts: Körper (Kraft/Balance/Aggressivität) Verteidiger minus Angreifer (BODY_GAP)
// und Luft Angreifer minus Verteidiger (AIR_GAP), über Ligapaarungen 1975–2030.
//   node scripts/run-ts.mjs tests/bodyref.ts [paarungen je Stand]
import { readFileSync } from 'node:fs';
import { decompressFromUTF16 } from 'lz-string';
import { createNewGame } from '../src/game/newGame';
import { migrateValueSet2 } from '../src/game/valueSet2Migration';
import { setEraYear } from '../src/engine/positions';
import { MatchSim } from '../src/engine/match/sim';
import { bodySkill } from "../src/engine/match/physical";
import { aerialSkill } from "../src/engine/match/skills";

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
let bA = 0, bD = 0, nA = 0, nD = 0, aA = 0, aD = 0, naA = 0, naD = 0;
for (const s of saves) {
  const g = load(s);
  const year = s === 'new' ? 1975 : Number(g.calendar.currentDate.slice(0, 4)) - (Number(g.calendar.currentDate.slice(5, 7)) >= 7 ? 0 : 1);
  setEraYear(year);
  const clubs = leagueClubs(g).filter((c: any) => (c.playerIds?.length ?? 0) >= 14);
  for (let i = 0; i < N; i++) {
    const h = clubs[i % clubs.length], a = clubs[(i * 7 + 3) % clubs.length];
    if (h === a) continue;
    const sim = new MatchSim(h, a, g.players, { year, seed: i, humanClubIds: [] } as any);
    for (const T of [sim.home, sim.away]) for (const m of fieldPlayers(T)) {
      if (m.group === 'ATT' || m.pos === 'OM' || m.pos === 'LM' || m.pos === 'RM') { bA += bodySkill(m); nA++; aA += aerialSkill(m); naA++; }
      if (m.group === 'DEF' || m.pos === 'DM') { bD += bodySkill(m); nD++; }
      if (m.group === 'DEF') { aD += aerialSkill(m); naD++; }
    }
  }
}
console.log(`Körper Angreifer ${(bA / nA).toFixed(1)} · Verteidiger ${(bD / nD).toFixed(1)} · BODY_GAP ${((bD - 0) / nD - bA / nA).toFixed(1)} · Luft Angreifer ${(aA / naA).toFixed(1)} · Verteidiger ${(aD / naD).toFixed(1)} · AIR_GAP ${(aA / naA - aD / naD).toFixed(1)}`);
