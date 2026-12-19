// =============================================================================
// Kalibrierung Verfall + Saisonbilanz der Manager-Fähigkeiten (Wunsch Pascal 15.12.2026), ohne Spiel:
// vier Manager-Profile (Spitze, gut, Mittelmaß, schwach) über 40 Spielzeiten mit den echten Regeln
// (decay.ts seasonPoints/applyDecay, state.ts planFor). Strategie wie ein Mensch: zuerst auffrischen,
// dann neue Stufen bis 8, darüber nur mit Reserve; übrige Punkte in die Einsätze (je 2, höchstens 4 je Saison).
// Ergebnis: Ø-Stufe und eingesetzte Münzen je Saison (Spielzeiten 21–40, eingeschwungen).
//   node scripts/run-ts.mjs tests/skill-decay-bench.ts            (Normal; DIFF=easy|hard)
// Echte Läufe mit dem Autopiloten: Zeile SKILLFLOW in `MANAGER=1 node scripts/sim.mjs 40` (docs/systems/career.md).
// =============================================================================
import { applyDecay, DECAY_RATE, seasonPoints } from '../src/game/managerSkills/decay';
import { blankLevels, planFor, type MgrPoint, type MgrSkillState } from '../src/game/managerSkills/state';
import { MGR_MAX, MGR_SKILLS } from '../src/game/managerSkills/skills';
import type { Game } from '../src/game/state';
import { XP_NEED_CAP } from '../src/game/managerSkills/apply';

let seed = 1975;
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

interface Profile { name: string; europe: number; goal: number; beat: number; top3: number; meister: number; pokal: number; euro: number; xp: number; ms: number }
const PROFILES: Profile[] = [
  // Anteile je Saison; xp = Erfahrungspunkte je Saison; ms = Meilensteinpunkte in den ersten 20 Jahren.
  { name: 'Spitze', europe: 0.85, goal: 0.85, beat: 0.35, top3: 0.45, meister: 0.3, pokal: 0.2, euro: 0.1, xp: 1, ms: 30 },
  { name: 'Gut', europe: 0.4, goal: 0.7, beat: 0.25, top3: 0.2, meister: 0.08, pokal: 0.1, euro: 0.02, xp: 0.7, ms: 18 },
  { name: 'Mittelmaß', europe: 0.05, goal: 0.45, beat: 0.08, top3: 0.03, meister: 0, pokal: 0.03, euro: 0, xp: 0.4, ms: 8 },
  { name: 'Schwach', europe: 0, goal: 0.25, beat: 0.03, top3: 0, meister: 0, pokal: 0.01, euro: 0, xp: 0.2, ms: 4 },
];

// Sweeps: RATES=0,0,0,0,0,0.15,0.2,… (Index = Stufe), RESERVE=4 (Münzen, die über Stufe 8 für Einsätze bleiben).
if (process.env.RATES) process.env.RATES.split(',').map(Number).forEach((v, i) => { (DECAY_RATE as number[])[i] = v; });
const RESERVE = Number(process.env.RESERVE ?? 2);
const g = { difficulty: process.env.DIFF ?? 'normal' } as unknown as Game;

function raise(st: MgrSkillState, reserve: boolean): boolean {
  const refresh = MGR_SKILLS.filter((k) => st.lv[k] < (st.peak?.[k] ?? st.lv[k]));
  const order = [...refresh, ...[...MGR_SKILLS].sort((a, b) => st.lv[a] - st.lv[b])];
  for (const k of order) {
    if (st.lv[k] >= MGR_MAX) continue;
    const plan = planFor(st, k);
    if (!plan) continue;
    const isRef = refresh.includes(k);
    if (!isRef && st.lv[k] >= 8 && reserve && st.bank.length < plan.length + RESERVE) continue;
    for (const i of [...plan].sort((a, b) => b - a)) st.bank.splice(i, 1);
    st.lv[k]++;
    (st.peak ??= {})[k] = Math.max(st.peak[k] ?? 0, st.lv[k]);
    return true;
  }
  return false;
}

for (const p of PROFILES) {
  const st: MgrSkillState = { v: 1, lv: blankLevels(), bank: [], xp: 0, xpPts: 0, ms: {}, seen: [], games: 0, log: [] };
  // Start: Normal mit Ex-Profi (35 Punkte), wie der Autopilot verteilt.
  for (let i = 0; i < 35; i++) st.bank.push({ rank: 'start', src: 'start', date: '' });
  while (raise(st, false));
  let usedLate = 0, avgLate = 0, minLate = 99;
  const d = '';
  let xpAcc = 0;
  for (let s = 1; s <= 40; s++) {
    const add = (rank: MgrPoint['rank'], n = 1) => { for (let i = 0; i < n; i++) st.bank.push({ rank, src: 'x', date: d }); };
    xpAcc += p.xp * 700 / XP_NEED_CAP; // Profile gemessen mit Balken 700
    while (xpAcc >= 1) { add('xp'); xpAcc--; }
    if (s <= 20) { const n = Math.round(p.ms / 20 + (rnd() - 0.5)); for (let i = 0; i < n; i++) add(rnd() < 0.5 ? 'gold' : rnd() < 0.6 ? 'silver' : 'bronze'); }
    const meister = rnd() < p.meister;
    const pos = meister ? 1 : rnd() < p.top3 ? 2 : rnd() < p.beat ? 4 : 8;
    const exp = rnd() < p.goal ? (meister ? 4 : pos + (pos <= 4 ? 3 : 0)) : pos - 1;
    const titles = [...(meister ? ['Meisterschaft'] : []), ...(rnd() < p.pokal ? ['Pokalsieg'] : []), ...(rnd() < p.euro ? ['Europapokal'] : [])];
    const sp = seasonPoints({ pos, exp, tier: 1, titles, euro: rnd() < p.europe });
    add('bronze', sp.bronze); add('silver', sp.silver); add('gold', sp.gold);
    while (raise(st, true));
    let used = 0;
    for (let u = 0; u < 4 && st.bank.length >= 2 && !MGR_SKILLS.some((k) => st.lv[k] < 8 && planFor(st, k)); u++) { st.bank.splice(0, 2); used += 2; }
    const avg = MGR_SKILLS.reduce((a, k) => a + st.lv[k], 0) / MGR_SKILLS.length;
    if (s > 20) { usedLate += used; avgLate += avg; minLate = Math.min(minLate, avg); }
    applyDecay(g, st);
  }
  console.log(`${p.name.padEnd(10)} Ø-Stufe ${(avgLate / 20).toFixed(2)} (tiefstens ${minLate.toFixed(2)}) | Münzen für Einsätze ${(usedLate / 20).toFixed(1)} je Saison | Stufen ${MGR_SKILLS.map((k) => st.lv[k]).join(' ')}`);
}
