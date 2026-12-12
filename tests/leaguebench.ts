// =============================================================================
// Ganze Ligasaisons mit den echten Kadern eines Spielstands durch die Match-Engine:
//   node scripts/run-ts.mjs tests/leaguebench.ts [runden]
// Je Spielstand (Standard: neues Spiel 1975 + Test-Vorlagen 1980–2030) spielt die 1. Liga
// `runden` × die doppelte Runde (Hin- und Rückspiel) im Jahr des Stands. Anders als matchbench
// (immer die Kader von 1975) stimmen hier die Stärkeunterschiede der Epoche – entscheidend für
// Heimsiege, Remis und Auswärtssiege. Vergleich mit allen echten Bundesligaspielen des Jahrzehnts
// (engsoccerdata, Tabelle in docs/research/match-stats-2026-12.md). SAVES=a,b statt der Standardliste.
// =============================================================================
import { readFileSync } from 'node:fs';
import { decompressFromUTF16 } from 'lz-string';
import { createNewGame } from '../src/game/newGame';
import { migrateValueSet2 } from '../src/game/valueSet2Migration';
import { setEraYear } from '../src/engine/positions';
import { MatchSim } from '../src/engine/match/sim';
import { leagueClubs } from '../src/game/seasonMatchday';
import { matchTargets } from '../src/data/matchStats';

const R = Number(process.argv[2] ?? 2);
const saves = (process.env.SAVES ?? 'new,' + [1980, 1990, 2000, 2010, 2020, 2030].map((y) => `public/saves/test-${y}.txt`).join(',')).split(',');

/** Echte Bundesliga je Jahrzehnt (Saisonbeginn): Tore, Heim %, Remis %, Auswärts %, 0:0 %, ≥ 5 Tore %, Sieg mit ≥ 4 %, Heim-/Auswärtstore. */
const REAL: [number, number[]][] = [
  [1975, [3.41, 56.7, 24.2, 19.1, 5.1, 25.7, 10.7, 1.74]],
  [1985, [2.93, 49.2, 29.4, 21.4, 8.2, 17.4, 8.2, 1.57]],
  [1995, [2.87, 48.5, 25.8, 25.8, 6.9, 16.0, 5.8, 1.45]],
  [2005, [2.87, 45.1, 25.5, 29.4, 6.8, 16.7, 6.1, 1.29]],
  [2015, [3.05, 45.7, 24.5, 29.8, 5.7, 18.9, 8.5, 1.30]],
  [2024, [3.13, 38.6, 25.2, 36.3, 7.2, 21.2, 8.8, 1.09]],
];
const realOf = (y: number) => { let b = REAL[0]; for (const r of REAL) if (y >= r[0]) b = r; return b; };

function load(s: string): any {
  if (s === 'new') return createNewGame({
    managedClubId: 'mgl',
    manager: { name: 'Sim', nationality: 'GER', birthYear: 1940, style: 'balanced', background: 'newcomer' } as any,
    difficulty: 'normal' as any, realisticSquads: true, injuriesEnabled: true, speedMs: 300,
  });
  const raw = readFileSync(s, 'utf8');
  const d = JSON.parse(raw.startsWith('LZ1:') ? decompressFromUTF16(raw.slice(4))! : raw);
  const g = d.game ?? d.state ?? d;
  setEraYear(Number(g.calendar.currentDate.slice(0, 4)));
  migrateValueSet2(g);
  return g;
}

const f1 = (v: number) => v.toFixed(1).padStart(5);
console.log('Stand            Jahr Spiele  Tore  Heim  Remis Ausw   0:0  ≥5T  ≥4D  H/A  | Rot  Elfm.verw | echt: Tore Heim Remis Ausw 0:0 ≥5T ≥4D H/A');
for (const s of saves) {
  const g = load(s);
  const year = s === 'new' ? 1975 : Number(g.calendar.currentDate.slice(0, 4)) - (Number(g.calendar.currentDate.slice(5, 7)) >= 7 ? 0 : 1);
  setEraYear(year);
  const clubs = leagueClubs(g).filter((c: any) => (c.playerIds?.length ?? 0) >= 14);
  const z = { hg: 0, ag: 0, n: 0, goals: 0, hw: 0, dr: 0, nil: 0, five: 0, four: 0, red: 0, pen: 0, penG: 0 };
  let seed = 1;
  for (let r = 0; r < R; r++) for (const h of clubs) for (const a of clubs) {
    if (h === a) continue;
    const sim = new MatchSim(h, a, g.players, { year, seed: seed++ * 7919 + year, humanClubIds: [], competition: 'Liga' } as any);
    sim.runToEnd();
    const H = sim.home.goals, A = sim.away.goals;
    z.n++; z.goals += H + A; z.hg += H; z.ag += A;
    if (H > A) z.hw++; else if (H === A) z.dr++;
    if (H + A === 0) z.nil++;
    if (H + A >= 5) z.five++;
    if (Math.abs(H - A) >= 4) z.four++;
    z.red += sim.home.stats.red + sim.away.stats.red;
    for (const e of sim.events) if (e.chance?.type === 'penalty') { z.pen++; if (e.chance.outcome === 'goal') z.penG++; }
  }
  const p = (x: number) => f1(x / z.n * 100);
  const rl = realOf(year)[1];
  const tg = matchTargets(year);
  console.log(`${(s === 'new' ? 'neu 1975' : s.split('/').pop()!).padEnd(16)} ${year} ${String(z.n).padStart(6)} ${(z.goals / z.n).toFixed(2).padStart(5)} ${p(z.hw)} ${p(z.dr)} ${p(z.n - z.hw - z.dr)} ${p(z.nil)} ${p(z.five)} ${p(z.four)} H/A ${(z.hg / Math.max(1, z.ag)).toFixed(2)} | ${(z.red / z.n).toFixed(2)} ${f1(z.penG / Math.max(1, z.pen) * 100)}     | ${rl.map((v, i) => i && i < 7 ? v.toFixed(1) : v.toFixed(2)).join(' ')}  (Soll Rot ${tg.red.join('–')})`);
}
