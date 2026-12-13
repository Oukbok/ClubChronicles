// Renames every star/squad player whose invented name still contains the real name (rule in realInFake.ts,
// Wish Pascal 12.12.2026). Ids stay the same (saves, careers, patches); only first and/or surname change.
// Real names never go into the repo: they come from the private mapping files (MAPS) and the legends research tables.
//   MAPS="<names-mapping.tsv>,<namen-zuordnung.tsv>" OUT=<folder> node scripts/run-ts.mjs scripts/names/fix-real-in-fake.ts
// Writes the changed repo files in place, the updated mapping files and renamed.tsv into OUT (keep OUT outside the repo).
import { readFileSync, writeFileSync, readdirSync, mkdirSync } from 'fs';
import { basename, join } from 'path';
import { ORIGINS } from '../../src/data/origins';
import { alias, lev, setReal } from '../squads/historic/names';
import { norm, realInFake } from './realInFake';

const MAPS = (process.env.MAPS ?? '').split(',').filter(Boolean);
const OUT = process.env.OUT ?? 'test-output/real-in-fake';
const DRY = !!process.env.DRY;
mkdirSync(OUT, { recursive: true });

// --- invented names in the repo --------------------------------------------------------------------------
interface Ent { id: string; first: string; last: string; nat: string; file: string; kind: 'legend' | 'row' }
const ents = new Map<string, Ent>();
const LEG_DIR = 'src/data/legends', SQ_DIR = 'src/data/legends/squads';
const unq = (s: string) => s.replace(/\\'/g, "'");
const legendRe = /\b[LS]\('([^']+)', '((?:[^'\\]|\\.)*)', '((?:[^'\\]|\\.)*)', '(\d{4}-\d\d-\d\d)', '([A-Z]{3})'/g;
const rowRe = /"([a-z0-9-]+);([^;"]*);([^;"]*);(\d{4}-\d\d-\d\d);([A-Z]{3});/g;
const files: string[] = [];
for (const f of readdirSync(LEG_DIR).filter((f) => /^list\d+\.ts$/.test(f))) files.push(join(LEG_DIR, f));
for (const f of readdirSync(SQ_DIR).filter((f) => f.endsWith('.ts'))) files.push(join(SQ_DIR, f));
for (const file of files) {
  const src = readFileSync(file, 'utf8');
  for (const m of src.matchAll(legendRe)) if (!ents.has(m[1])) ents.set(m[1], { id: m[1], first: unq(m[2]), last: unq(m[3]), nat: m[5], file, kind: 'legend' });
  for (const m of src.matchAll(rowRe)) if (!ents.has(m[1])) ents.set(m[1], { id: m[1], first: m[2], last: m[3], nat: m[5], file, kind: 'row' });
}

// --- real names by id -----------------------------------------------------------------------------------
const real = new Map<string, string[]>(); // one person can have several sources (Wikipedia title, TM name)
const addReal = (id: string, r: string) => { const a = real.get(id) ?? []; if (!a.includes(r)) a.push(r); real.set(id, a); };
const allReal: string[] = [];
const DOCS = ['docs/research/legends.md', 'docs/research/legends-jahrgaenge.md'];
for (const d of DOCS) for (const ln of readFileSync(d, 'utf8').split('\n')) {
  if (!ln.startsWith('| ') || ln.startsWith('| ID') || ln.startsWith('| --')) continue;
  const c = ln.split('|').map((x) => x.trim());
  if (c[1] && c[2] && ents.has(c[1])) addReal(c[1], c[2]);
  if (c[2]) allReal.push(c[2]);
}
for (const p of MAPS) for (const ln of readFileSync(p, 'utf8').split('\n').slice(1)) {
  const c = ln.split('\t');
  if (c.length < 3 || !c[0]) continue;
  allReal.push(c[0].replace(/\s*\(.*?\)/g, ''));
  if (ents.has(c[2])) addReal(c[2], c[0]);
}

// --- rename -----------------------------------------------------------------------------------------------
const origins: Record<string, { first: string[] }> = {};
const corigin: Record<string, string> = {};
for (const o of Object.values(ORIGINS) as any[]) { origins[o.id] = { first: o.first }; corigin[o.nationality] ??= o.id; }
const usedFull = new Set([...ents.values()].map((e) => `${e.first} ${e.last}`.toLowerCase()));
setReal(allReal, { corigin, origins }, [...usedFull]);

const renamed: { e: Ent; nf: string; nl: string; why: string[] }[] = [];
const bad = (rs: string[], f: string, l: string) => rs.flatMap((r) => realInFake(r, f, l));
const words = (r: string) => r.replace(/\s*\(.*?\)/g, '').trim().split(/\s+/);
// also the older star-player rule of tests/legends-test.ts: surname distance ≥ 3, first-name distance ≥ 2
const lastWord = (s: string) => norm(s.split(/\s+/).pop() ?? '');
const farLast = (rs: string[], l: string) => rs.every((r) => lev(lastWord(l), norm(words(r).pop() ?? '')) >= 3);
const farFirst = (rs: string[], f: string) => rs.every((r) => words(r).length < 2 || lev(norm(f.split(/\s+/)[0]), norm(words(r)[0])) >= 2);
const FORCE = new Set((process.env.FORCE ?? '').split(',').filter(Boolean)); // ids to rename again (e.g. duplicates)
const fullCount = new Map<string, number>();
for (const e of ents.values()) { const k = `${e.first} ${e.last}`.toLowerCase(); fullCount.set(k, (fullCount.get(k) ?? 0) + 1); }
for (const e of ents.values()) {
  const rs = real.get(e.id);
  if (!rs) continue;
  const forced = FORCE.has(e.id);
  const why = [...new Set(bad(rs, e.first, e.last))];
  if (!why.length && !forced) continue;
  if (forced) why.push('neu');
  const badLast = bad(rs, 'Xx', e.last).length > 0 || (forced && !farLast(rs, e.last));
  const badFirst = bad(rs, e.first, 'Xx').length > 0 || (forced && !farFirst(rs, e.first)) || (forced && !badLast);
  // generate from the source that caused the problem (first one otherwise)
  const r = rs.find((x) => realInFake(x, e.first, e.last).length) ?? rs[0];
  const w = words(r);
  const [rf, rl] = w.length > 1 ? [w[0], w.slice(1).join(' ')] : ['', w[0]];
  const fine = (f: string, l: string) => !bad(rs, f, l).length && !usedFull.has(`${f} ${l}`.toLowerCase())
    && (!badLast || farLast(rs, l)) && (!badFirst || farFirst(rs, f));
  let nf = e.first, nl = e.last;
  for (let i = 0; i < 60; i++) {
    const [af, al] = alias(rf, rl, e.nat, i ? `${e.id}#${i}` : e.id);
    if (badLast) nl = al;
    if (badFirst) nf = af;
    if (fine(nf, nl)) break;
  }
  if (!fine(nf, nl)) { // any first name of the origin pool that fits all sources
    const pool = (origins[corigin[e.nat]] ?? origins.eng ?? Object.values(origins)[0]).first;
    const start = [...e.id].reduce((a, ch) => a + ch.charCodeAt(0), 0);
    for (let i = 0; i < pool.length; i++) {
      const c = pool[(start + i) % pool.length];
      if (!bad(rs, c, nl).length && !usedFull.has(`${c} ${nl}`.toLowerCase()) && farFirst(rs, c)) { nf = c; break; }
    }
  }
  if (bad(rs, nf, nl).length || usedFull.has(`${nf} ${nl}`.toLowerCase())) { console.log('NICHT LÖSBAR', e.id, e.first, e.last); continue; }
  usedFull.add(`${nf} ${nl}`.toLowerCase());
  renamed.push({ e, nf, nl, why });
}

// --- write ------------------------------------------------------------------------------------------------
const esc = (s: string) => s.replace(/'/g, "\\'");
const byFile = new Map<string, typeof renamed>();
for (const x of renamed) { const a = byFile.get(x.e.file) ?? []; a.push(x); byFile.set(x.e.file, a); }
const rx = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
for (const [file, xs] of byFile) {
  let src = readFileSync(file, 'utf8');
  for (const { e, nf, nl } of xs) {
    const before = src;
    if (e.kind === 'legend') src = src.replace(new RegExp(`([LS]\\('${rx(e.id)}', )'${rx(esc(e.first))}', '${rx(esc(e.last))}'`), `$1'${esc(nf)}', '${esc(nl)}'`);
    else src = src.replace(`"${e.id};${e.first};${e.last};`, `"${e.id};${nf};${nl};`);
    if (src === before) console.log('NICHT ERSETZT', file, e.id);
  }
  if (!DRY) writeFileSync(file, src);
}
const byId = new Map(renamed.map((x) => [x.e.id, x]));
for (const d of DOCS) {
  const out = readFileSync(d, 'utf8').split('\n').map((ln) => {
    if (!ln.startsWith('| ')) return ln;
    const c = ln.split('|');
    const x = byId.get(c[1]?.trim());
    if (!x || c.length < 4) return ln;
    c[3] = ` ${x.nf} ${x.nl} `;
    return c.join('|');
  }).join('\n');
  if (!DRY) writeFileSync(d, out);
}
for (const p of MAPS) {
  const out = readFileSync(p, 'utf8').split('\n').map((ln, i) => {
    const c = ln.split('\t');
    const x = i > 0 && c.length >= 3 ? byId.get(c[2]) : undefined;
    if (!x || c[1] === c[2]) return ln; // "ergänzt"/"Starspieler" rows carry the id as name
    c[1] = `${x.nf} ${x.nl}`;
    return c.join('\t');
  }).join('\n');
  writeFileSync(join(OUT, basename(p)), out);
}
writeFileSync(join(OUT, 'renamed.tsv'), 'Kennung\tVorbild\tAlt\tNeu\tGrund\n' + renamed.map(({ e, nf, nl, why }) => [e.id, real.get(e.id)!.join(' / '), `${e.first} ${e.last}`, `${nf} ${nl}`, why.join(',')].join('\t')).join('\n') + '\n');
console.log(`${ents.size} Namen im Repo, ${real.size} mit Vorbild, ${renamed.length} umbenannt (${byFile.size} Dateien)`);
