// =============================================================================
// Schneller Langzeitvergleich Trainingsgruppen (Wunsch Pascal 15.12.2026): nur der eigene Kader
// (Frankfurt Rot, Start 1975), echtes Tagestraining (`ownTrainingDay`) und Wochenschritt
// (`weeklyDevelopment`) über WOCHEN Wochen, Spielminuten fest (Stärkste 14: 80, Rest 15).
// Zwei Läufe mit gleichem Startwert: ohne und mit Schwerpunkt je Gruppe (Torhüter Strafraum,
// Abwehr Defensive, Mittelfeld Passspiel, Angriff Torabschluss). Gemessen: Zuwachs je Wert
// samt Konto (Wert + tAcc).   node scripts/run-ts.mjs tests/training-groups-bench.ts [wochen=90]
// =============================================================================
import { createNewGame } from '../src/game/newGame';
import * as dev from '../src/engine/development';
import { devContextFor } from '../src/game/staffGame';
import { ownTrainingDay } from '../src/game/trainingWeek';
import { FOCUS_OPTIONS, setGroupFocus, defaultGroupOf, type TGroupId } from '../src/game/trainingGroups';
import type { AttributeKey, Player } from '../src/types';

const WEEKS = Number(process.argv[2] ?? 90);
const PICK: Record<string, string> = { tw: 'strafraum', abwehr: 'defensive', mittelfeld: 'pass', angriff: 'abschluss' };

function run(focus: boolean) {
  let seed = 4711;
  Math.random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const g = createNewGame({
    managedClubId: 'fra', manager: { name: 'Sim', nationality: 'GER', birthYear: 1940, style: 'balanced', background: 'newcomer' } as any,
    difficulty: 'normal' as any, realisticSquads: true, injuriesEnabled: false, speedMs: 300,
  });
  if (focus) for (const [id, f] of Object.entries(PICK)) setGroupFocus(g, id as TGroupId, f);
  const club = g.clubs[g.managedClubId];
  const squad = () => club.playerIds.map((id) => g.players[id]).filter(Boolean) as Player[];
  const start = new Map(squad().map((p) => [p.id, { ov: p.overall, grp: defaultGroupOf({ ...p, attributes: { ...p.attributes, fitness: 100 } } as Player),
    v: Object.fromEntries(Object.keys(p.attributes).map((k) => [k, (p.attributes as any)[k] + (p.development.tAcc?.[k as AttributeKey] ?? 0)])) as Record<string, number> }]));
  const top = new Set(squad().sort((a, b) => b.overall - a.overall).slice(0, 14).map((p) => p.id));
  const only = { [club.id]: club };
  const y0 = Number(g.calendar.currentDate.slice(0, 4));
  for (let w = 0; w < WEEKS; w++) {
    for (let d = 0; d < 7; d++) {
      const date = new Date(Date.UTC(y0, 6, 7 + w * 7 + d)).toISOString().slice(0, 10);
      g.calendar.currentDate = date;
      if (d < 6) ownTrainingDay(g, club, date);
    }
    dev.updateAges(g.players, g.calendar.currentDate);
    for (const p of squad()) {
      const m = top.has(p.id) ? 80 : 15;
      p.careerStats.minutesPlayed += m; p.seasonStats.minutesPlayed += m;
      (dev as any).noteWeekMinutes?.(p, m);
      p.attributes.fitness = Math.max(p.attributes.fitness, 70);
    }
    const ps = Object.fromEntries(squad().map((p) => [p.id, p]));
    dev.weeklyDevelopment(ps, only, Number(g.calendar.currentDate.slice(0, 4)), devContextFor(g, g.calendar.currentDate), club.id);
  }
  const res: Record<string, { n: number; f: number; o: number; s: number }> = {};
  for (const p of squad()) {
    const s = start.get(p.id); if (!s || s.grp === 'reha') continue;
    const fset = new Set(FOCUS_OPTIONS[s.grp].find((x) => x.k === PICK[s.grp])!.attrs as string[]);
    let fs = 0, fn = 0, os = 0, on = 0;
    for (const k of Object.keys(p.attributes)) {
      if (k === 'fitness') continue;
      const dl = (p.attributes as any)[k] + (p.development.tAcc?.[k as AttributeKey] ?? 0) - s.v[k];
      if (fset.has(k)) { fs += dl; fn++; } else { os += dl; on++; }
    }
    const r = (res[s.grp] ??= { n: 0, f: 0, o: 0, s: 0 });
    r.n++; r.f += fs / fn; r.o += os / on; r.s += p.overall - s.ov;
  }
  return res;
}
const a = run(false), b = run(true);
console.log(`Wochen: ${WEEKS} (Ø Zuwachs je Wert, Punkte)`);
console.log('Gruppe       n   Schwerpunkt-Werte ohne → mit      übrige Werte ohne → mit');
let bad = 0;
for (const k of ['tw', 'abwehr', 'mittelfeld', 'angriff']) {
  const x = a[k], y = b[k]; if (!x || !y) continue;
  const f0 = x.f / x.n, f1 = y.f / y.n, o0 = x.o / x.n, o1 = y.o / y.n;
  console.log(`${k.padEnd(11)} ${String(x.n).padStart(2)}   ${f0.toFixed(2).padStart(6)} → ${f1.toFixed(2).padStart(6)}  (${(f1 - f0 >= 0 ? '+' : '') + (f1 - f0).toFixed(2)})     ${o0.toFixed(2).padStart(6)} → ${o1.toFixed(2).padStart(6)}`);
  if (!(f1 > f0)) bad++;
}
if (bad) { console.log(`FEHLER: in ${bad} Gruppe(n) bringt der Schwerpunkt nichts`); process.exit(1); }
console.log('Schwerpunkt wirkt in allen Gruppen');
