// =============================================================================
// Umschichten / Sonderbudget am Bauvorhaben (game/budgetSpecial.ts)
//   node scripts/run-ts.mjs tests/budget-special-test.ts
// =============================================================================
import { createNewGame } from '../src/game/newGame';
import { Game } from '../src/game/state';
import { budgetRoom, checkBudget, planFor, plannedReserve, planRevenue } from '../src/game/budgetPlan';
import { eraTolerance, infraGap, requestSpecialBudget, shiftableToInfra, shiftToInfra, specialLockedUntil, specialVerdict } from '../src/game/budgetSpecial';
import { personOf } from '../src/game/person';

let seed = 1975;
Math.random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
let fails = 0;
const ok = (c: boolean, msg: string) => { console.log(`${c ? 'OK  ' : 'FEHL'} ${msg}`); if (!c) fails++; };

const g: Game = createNewGame({
  managedClubId: 'fra',
  manager: { name: 'Test', nationality: 'GER', birthYear: 1940, style: 'balanced', background: 'newcomer' } as any,
  difficulty: 'normal' as any, realisticSquads: true, injuriesEnabled: true, speedMs: 300,
});
const me = g.clubs[g.managedClubId];
const p = planFor(g)!;
ok(!!p, 'Plan vorhanden');

// 1) Umschichten
const room = budgetRoom(g, 'infra')!;
const sh = shiftableToInfra(g);
const need = room + Math.round(sh.total / 2);
ok(infraGap(g, need) > 0 && !!checkBudget(g, 'infra', need), `Lücke erkannt (${infraGap(g, need)})`);
const r1 = shiftToInfra(g, need);
ok(r1.ok && infraGap(g, need) === 0 && !checkBudget(g, 'infra', need), `Umschichten schließt die Lücke: ${r1.text}`);
ok(shiftableToInfra(g).total <= sh.total - Math.round(sh.total / 2) + 2, 'Freie Mittel sinken um den verschobenen Betrag');

// 2) Sonderbudget: kleine Lücke bei hohem Vertrauen → Zusage
me.boardConfidence = 70;
const head = plannedReserve(p) - p.reserveMin;
const need2 = budgetRoom(g, 'infra')! + Math.max(1000, Math.round(head / 2));
const msgs0 = personOf(g).messages.length;
const r2 = requestSpecialBudget(g, need2, 'den Stadionumbau');
ok(r2.ok && infraGap(g, need2) === 0, `Kleines Sonderbudget freigegeben: ${r2.text}`);
ok(personOf(g).messages.length === msgs0 + 1, 'Vorstand schreibt eine Nachricht');

// 3) Riesige Lücke → Ablehnung + Sperre 30 Tage
const huge = budgetRoom(g, 'infra')! + planRevenue(p) * 3;
const r3 = requestSpecialBudget(g, huge, 'den Stadionneubau');
ok(!r3.ok && infraGap(g, huge) > 0, `Riesiges Sonderbudget abgelehnt: ${r3.text}`);
ok(!!specialLockedUntil(g), `Neuer Antrag gesperrt bis ${specialLockedUntil(g)}`);
const r4 = requestSpecialBudget(g, huge, 'den Stadionneubau');
ok(!r4.ok && /gerade erst abgelehnt/.test(r4.text), 'Zweiter Antrag sofort danach wird nicht geprüft');

// 4) Vertrauen < 25 → nie
me.boardConfidence = 20;
ok(!specialVerdict(g, 1000).ok, 'Unter 25 Vertrauen kein Sonderbudget');

// 5) Epochen: 1970er großzügiger als heute
ok(eraTolerance(1975) > eraTolerance(1995) && eraTolerance(1995) > eraTolerance(2010), 'Spielraum unter der Reserve sinkt je Epoche');

if (fails) { console.log(`\n${fails} Prüfung(en) fehlgeschlagen.`); process.exit(1); }
console.log('\nSonderbudget-Test bestanden.');
