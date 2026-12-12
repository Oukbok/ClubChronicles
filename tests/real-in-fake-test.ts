// =============================================================================
// Invented names must not contain the real name (Wish Pascal 12.12.2026: "Boateng" → "Boatengsen" is forbidden,
// rule in scripts/names/realInFake.ts). Part of npm run test:realnames.
//   1) Star players: real names from docs/research/legends*.md against the names in src/data/legends.
//   2) Squad players: real names live only in private mapping files (never in the repo). With
//      REAL_NAME_MAPS="<a.tsv>,<b.tsv>" (columns real, invented, id) they are checked against the repo as well.
//   3) The name generator (scripts/squads/historic/names.ts) keeps the rule for typical cases.
// Fix: scripts/names/fix-real-in-fake.ts.
// =============================================================================
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { realInFake } from '../scripts/names/realInFake';
import { alias, setReal } from '../scripts/squads/historic/names';
import { ORIGINS } from '../src/data/origins';

let fails = 0;
const fail = (msg: string) => { if (fails < 40) console.log('FEHL ' + msg); fails++; };

// names in the repo
const names = new Map<string, [string, string]>();
const unq = (s: string) => s.replace(/\\'/g, "'");
const files = [
  ...readdirSync('src/data/legends').filter((f) => /^list\d+\.ts$/.test(f)).map((f) => join('src/data/legends', f)),
  ...readdirSync('src/data/legends/squads').filter((f) => f.endsWith('.ts')).map((f) => join('src/data/legends/squads', f)),
];
for (const f of files) {
  const s = readFileSync(f, 'utf8');
  for (const m of s.matchAll(/\b[LS]\('([^']+)', '((?:[^'\\]|\\.)*)', '((?:[^'\\]|\\.)*)', '\d{4}-/g)) if (!names.has(m[1])) names.set(m[1], [unq(m[2]), unq(m[3])]);
  for (const m of s.matchAll(/"([a-z0-9-]+);([^;"]*);([^;"]*);\d{4}-\d\d-\d\d;/g)) if (!names.has(m[1])) names.set(m[1], [m[2], m[3]]);
}

// 1) star players
let n1 = 0;
for (const d of ['docs/research/legends.md', 'docs/research/legends-jahrgaenge.md']) for (const ln of readFileSync(d, 'utf8').split('\n')) {
  const c = ln.split('|').map((x) => x.trim());
  if (!ln.startsWith('| ') || c[1] === 'ID' || !names.has(c[1])) continue;
  const [f, l] = names.get(c[1])!;
  n1++;
  const why = realInFake(c[2], f, l);
  if (why.length) fail(`Starspieler ${c[1]}: „${f} ${l}“ enthält den echten Namen (${why.join(', ')})`);
}
console.log(`Starspieler geprüft: ${n1}`);
if (n1 < 500) fail(`zu wenige Starspieler gefunden (${n1})`);

// 2) squad players (private mapping files)
const maps = (process.env.REAL_NAME_MAPS ?? '').split(',').filter(Boolean);
let n2 = 0;
for (const p of maps) for (const ln of readFileSync(p, 'utf8').split('\n').slice(1)) {
  const c = ln.split('\t');
  const nm = c.length >= 3 ? names.get(c[2]) : undefined;
  if (!nm) continue;
  n2++;
  const why = realInFake(c[0], nm[0], nm[1]);
  if (why.length) fail(`Kaderspieler ${c[2]}: „${nm[0]} ${nm[1]}“ enthält den echten Namen (${why.join(', ')})`);
}
console.log(maps.length ? `Kaderspieler geprüft: ${n2}` : 'Kaderspieler: REAL_NAME_MAPS nicht gesetzt (echte Namen liegen nur auf dem PC), übersprungen');

// 3) generator
const origins: Record<string, { first: string[] }> = {};
const corigin: Record<string, string> = {};
for (const o of Object.values(ORIGINS) as any[]) { origins[o.id] = { first: o.first }; corigin[o.nationality] ??= o.id; }
setReal([], { corigin, origins }, []);
const SAMPLES: [string, string, string][] = [
  ['Jerome', 'Boateng', 'GER'], ['Marco', 'Reus', 'GER'], ['Emre', 'Can', 'GER'], ['Mathys', 'Tel', 'FRA'], ['Declan', 'Rice', 'ENG'],
  ['Bukayo', 'Saka', 'ENG'], ['Juan', 'Mata', 'ESP'], ['Bernardo', 'Silva', 'POR'], ['Paul', 'Pogba', 'FRA'], ['Ian', 'Rush', 'WAL'],
  ['Nico', 'Paz', 'ARG'], ['Leny', 'Yoro', 'FRA'], ['Kyle', 'Walker', 'ENG'], ['Daley', 'Blind', 'NED'], ['Luis', 'Díaz', 'COL'],
];
let n3 = 0;
for (const [f, l, nat] of SAMPLES) for (let i = 0; i < 20; i++) {
  const [af, al] = alias(f, l, nat, `t-${l}-${i}`);
  n3++;
  const why = realInFake(`${f} ${l}`, af, al);
  if (why.length) fail(`Namensgenerator: ${f} ${l} → „${af} ${al}“ (${why.join(', ')})`);
}
console.log(`Namensgenerator geprüft: ${n3}`);

console.log(fails ? `\n${fails} Fehler` : '\nOK: kein echter Name steckt vollständig im erfundenen Namen');
process.exit(fails ? 1 : 0);
