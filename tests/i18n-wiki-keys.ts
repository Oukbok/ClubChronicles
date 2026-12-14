// Wiki ohne Browser: zerlegt jeden Artikel wie WikiBody (views/wiki/WikiView.tsx) in Blöcke und nennt je Sprache
// die Blöcke, Titel und Kategorien ohne Eintrag im Wörterbuch.
//   node scripts/run-ts.mjs tests/i18n-wiki-keys.ts [en|es|fr|pt|it …]  → test-output/i18n/wiki-keys-<sprache>.json
import { readFileSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs';
import { WIKI_ARTICLES, WIKI_CATEGORIES } from '../src/data/wiki';

const SENTENCE_END = /[.!?]["“”'’)*`]*$/;
const ORDERED = /^(\d+)\.\s+/;
const norm = (s: string) => s.replace(/\s+/g, ' ').trim();

/** Blöcke eines Artikels in derselben Zerlegung wie WikiBody. */
export function wikiBlocks(text: string): string[] {
  const out: string[] = [];
  let para: string[] = []; let list: string[] | null = null; let inCode = false;
  const flushPara = () => { if (para.length) { out.push(para.join(' ')); para = []; } };
  const flushList = () => { if (list) { out.push(...list); list = null; } };
  for (const raw of text.split('\n')) {
    const line = raw.replace(/\s+$/, ''); const t = line.trim();
    if (t.startsWith('```')) { if (!inCode) { flushPara(); flushList(); } inCode = !inCode; continue; }
    if (inCode) continue;
    if (!t) { flushPara(); flushList(); continue; }
    if (line.startsWith('### ')) { flushPara(); flushList(); out.push(line.slice(4)); continue; }
    if (line.startsWith('## ')) { flushPara(); flushList(); out.push(line.slice(3)); continue; }
    if (t.startsWith('|')) {
      flushPara(); flushList();
      const cells = t.replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
      if (!cells.every((c) => /^:?-{2,}:?$/.test(c))) out.push(...cells);
      continue;
    }
    if (line.startsWith('- ')) { flushPara(); if (!list) list = []; list.push(line.slice(2)); continue; }
    const om = ORDERED.exec(line);
    if (om) { flushPara(); if (!list) list = []; list.push(line.slice(om[0].length)); continue; }
    if (list && !para.length && /^\s{2,}/.test(line)) { list[list.length - 1] += ` ${t}`; continue; }
    flushList();
    if (para.length && SENTENCE_END.test(para[para.length - 1])) flushPara();
    para.push(t);
  }
  flushPara(); flushList();
  return out.map(norm).filter((b) => /[A-Za-zÄÖÜäöüß]{2}/.test(b));
}

const langs = process.argv.slice(2).length ? process.argv.slice(2) : ['en', 'es', 'fr', 'pt'];
mkdirSync('test-output/i18n', { recursive: true });
for (const l of langs) {
  const dir = `src/i18n/locales/${l}`;
  const keys = new Set<string>();
  for (const f of readdirSync(dir)) if (f.endsWith('.json')) for (const k of Object.keys(JSON.parse(readFileSync(`${dir}/${f}`, 'utf8')))) keys.add(norm(k));
  const missing: { article: string; text: string }[] = [];
  const seen = new Set<string>();
  const check = (article: string, t: string) => { const n = norm(t); if (!keys.has(n) && !seen.has(n)) { seen.add(n); missing.push({ article, text: n }); } };
  for (const c of WIKI_CATEGORIES) check('(Kategorie)', c.title);
  for (const a of WIKI_ARTICLES) { check(a.id, a.title); for (const b of wikiBlocks(a.body)) check(a.id, b); }
  writeFileSync(`test-output/i18n/wiki-keys-${l}.json`, JSON.stringify(missing, null, 1));
  console.log(`${l}: ${missing.length} Wiki-Blöcke ohne Eintrag`);
}
