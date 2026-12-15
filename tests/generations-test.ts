// Funktionstest Generationswechsel + Vermächtnis (game/legacy/generations.ts) auf der Test-Vorlage 25 Jahre:
// Vermächtnis-Wert, Nachfolger erst ab 60, Übergabe an Co-Trainer/Legende ohne Privatleben, Erbe ans Ansehen.
//   node scripts/run-ts.mjs tests/generations-test.ts
import { readFileSync } from 'node:fs';
import { decompressFromUTF16 } from 'lz-string';
import { prepareLoadedGame } from '../src/game/loadMigrations';
import { generationsYearly, handOverTo, legacyGens, legacyScore, managerAge, successors } from '../src/game/legacy/generations';
import { ensurePrivate, privOn } from '../src/game/private/privateState';
import { ensureCareer } from '../src/game/careerState';
import { ensureStaff } from '../src/game/staffGame';
import type { Game } from '../src/game/state';
import { personOf } from '../src/game/person';

let fails = 0;
const ok = (cond: unknown, label: string) => { console.log(`${cond ? 'OK  ' : 'FEHL'} ${label}`); if (!cond) fails++; };

const load = (): Game => {
  const txt = readFileSync('public/saves/test-2000.txt', 'utf8');
  const g = (JSON.parse(txt.startsWith('LZ1:') ? decompressFromUTF16(txt.slice(4))! : txt) as { game: Game }).game;
  delete (g as { simAutoManage?: boolean }).simAutoManage;
  prepareLoadedGame(g);
  return g;
};
const setAge = (g: Game, age: number) => {
  const y = Number(g.calendar.currentDate.slice(0, 4)) - age - 1;
  personOf(g).manager.birthYear = y; personOf(g).manager.birthDate = `${y}-01-10`;
  if (privOn(g)) { const st = ensurePrivate(g); st.persons[st.selfId].birth = `${y}-01-10`; }
};
const privOff = (g: Game) => { personOf(g).privateOff = true; personOf(g).manager.name ??= 'Karl Vorgänger'; };

const g = load();
const privStart = privOn(g);
privOff(g);
console.log(`Privatleben ${privOn(g) ? 'an' : 'aus'}, Manager ${personOf(g).manager.name}, Alter ${managerAge(g)}`);
const s = legacyScore(g);
console.log(`Vermächtnis ${s.total}: ${s.seasons} Saisons, ${s.pieces} Stücke (${s.piecePts})`);
ok(s.total > 0 && s.seasons >= 20 && s.total === s.seasons * 3 + s.piecePts * 5, 'Vermächtnis aus Saisons und Museum');

{
  setAge(g, 50);
  ok(successors(g).length === 0, 'Mit 50 keine Nachfolger');
  setAge(g, 66);
  if (!ensureStaff(g).some((m) => m.roleId === 'cotrainer')) console.log('  (kein Co-Trainer im Stand)');
  const list = successors(g);
  for (const x of list) console.log(`  ${x.kind} ${x.name} (${x.age}), Eignung ${x.fit}`);
  ok(list.length > 0, 'Mit 66 gibt es Nachfolger');
  ok(!list.some((x) => x.kind === 'extern'), 'Von außen erst ab 70');
  const pick = list.find((x) => x.kind === 'cotrainer') ?? list.find((x) => x.kind === 'legende');
  if (pick) {
    const old = personOf(g).manager.name;
    const rep0 = ensureCareer(g).rep;
    const staff0 = ensureStaff(g).length;
    const msg = handOverTo(g, pick);
    console.log(`  ${msg} Ansehen ${Math.round(rep0)} → ${Math.round(ensureCareer(g).rep)}`);
    ok(personOf(g).manager.name === pick.name || personOf(g).manager.name.endsWith(pick.name.split(' ').at(-1)!), `Neuer Manager ${personOf(g).manager.name}`);
    ok(legacyGens(g).length === 1 && legacyGens(g)[0].n === old && legacyGens(g)[0].score === s.total, 'Amtszeit festgehalten');
    ok(managerAge(g) === pick.age || Math.abs(managerAge(g) - pick.age) <= 1, `Alter des Nachfolgers ${managerAge(g)}`);
    if (pick.kind === 'cotrainer') ok(ensureStaff(g).length === staff0 - 1, 'Co-Trainer verlässt das Trainerteam');
    ok(personOf(g).messages.some((m) => m.subject.startsWith('Das Vermächtnis')), 'Nachricht zum Vermächtnis');
    ok(legacyScore(g).total < 10, `Neue Amtszeit beginnt bei ${legacyScore(g).total}`);
    ok(handOverTo(g, pick).includes('nicht möglich'), 'Zweite Übergabe an denselben geht nicht');
  } else ok(false, 'Weder Co-Trainer noch Legende im Stand');

  const h = load();
  privOff(h);
  setAge(h, 69);
  const asks = () => personOf(h).messages.filter((m) => m.subject === 'Wie lange noch?').length;
  generationsYearly(h, h.calendar.currentDate);
  generationsYearly(h, h.calendar.currentDate);
  ok(asks() === 1, 'Vorstand fragt mit 68 einmal nach');
  setAge(h, 71);
  ok(successors(h).some((x) => x.kind === 'extern'), 'Mit 71 auch jemand von außen');
}

// Mit Privatleben: Co-Trainer/Legende wird über succession.ts zur neuen Person.
if (privStart) {
  const k = load();
  setAge(k, 64);
  const pick = successors(k).find((x) => x.kind === 'cotrainer' || x.kind === 'legende');
  if (pick) {
    const st0 = ensurePrivate(k).selfId;
    console.log(`  Mit Privatleben: ${handOverTo(k, pick)}`);
    ok(ensurePrivate(k).selfId !== st0, 'Mit Privatleben: neue Person');
    ok(legacyGens(k).length === 1, 'Mit Privatleben: Amtszeit festgehalten');
    ok(Math.abs(managerAge(k) - pick.age) <= 1, `Mit Privatleben: Alter ${managerAge(k)} statt ${pick.age}`);
  } else ok(false, 'Mit Privatleben: kein Nachfolger');
}

if (fails) { console.log(`\n${fails} Fehler`); process.exit(1); }
console.log('\nAlles OK');
