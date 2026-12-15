// Trainingsgruppen (game/trainingGroups.ts): Schwerpunkt = Nullsumme, Härte verschiebt den Reiz,
// Leitung je Gruppe höchstens einmal.   node scripts/run-ts.mjs tests/training-groups-test.ts
import { groupReiz, type Reiz } from '../src/engine/attrTraining';

let fail = 0;
const ok = (c: boolean, m: string) => { if (!c) { fail++; console.log('FEHLER', m); } else console.log('ok', m); };
const sum = (r: Reiz) => Object.values(r).reduce((a, v) => a + (v ?? 0), 0);
const base: Reiz = { passing: 1, tackling: 1, marking: 0.5, stamina: 2, speed: 1 };
const a = { ...base };
groupReiz(a, 1, ['tackling', 'marking']);
ok(Math.abs(sum(a) - sum(base)) < 1e-9, `Schwerpunkt ändert die Summe nicht (${sum(base)} → ${sum(a).toFixed(3)})`);
ok((a.tackling ?? 0) > 1 && (a.passing ?? 0) < 1, 'Schwerpunkt-Werte steigen, die übrigen sinken');
const h = { ...base };
groupReiz(h, 1.15); // Härte „Hart“ (HARDNESS in game/trainingGroups.ts)
ok(sum(h) > sum(base), 'Hart gibt mehr Reiz');
const z: Reiz = { tackling: 1 };
groupReiz(z, 1, ['tackling']);
ok(z.tackling === 1, 'ohne übrige Werte keine Verschiebung');
if (fail) process.exit(1);
