// Auswertung „Deutsch auf Englisch“ aus tests/click-all.mjs (LANG_UI=en): filtert Namen
// (Spieler, Orte, Vereine – Wörter mit Umlaut aus den Namens-/Ortsdaten) heraus und
// gruppiert die übrigen Funde nach Text.
//   node tests/click-all-de.mjs test-output/ca-en/*/findings.jsonl > test-output/ca-en/de.md
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const files = process.argv.slice(2);
const NAME_FILES = /namePools|poolTowns|clubNames|clubSeeds|legends|regionGeo|campMapCities|worldSeed|lowerTiers|youthLowerLeagues|nationNames|wikiClubNames|realClubs|origins|aiCrestLookup|cityNames|squads/i;
const nameWords = new Set();
const walk = (d) => { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) walk(p); else if (/\.(ts|json)$/.test(f) && NAME_FILES.test(p)) for (const w of readFileSync(p, 'utf8').match(/[A-Za-zÀ-ž'-]*[äöüßÄÖÜ][A-Za-zÀ-ž'-]*/g) || []) nameWords.add(w.replace(/^['-]+|['-]+$/g, '')); } };
walk('src/data');
// Deutsche UI-Wörter (Schlüssel der Wörterbücher) sind keine Namen, auch wenn sie in Daten vorkommen.
const dictWords = new Set();
const dir = 'src/i18n/locales/en';
for (const f of readdirSync(dir)) if (f.endsWith('.json')) for (const k of Object.keys(JSON.parse(readFileSync(join(dir, f), 'utf8')))) for (const w of k.match(/[A-Za-zÀ-ž]*[äöüßÄÖÜ][A-Za-zÀ-ž]*/g) || []) if (/^[a-zäöüß]/.test(w)) dictWords.add(w);
const FUNC = /\b(und|der|das|nicht|mit|für|ein|eine|ist|von|auf|noch|keine?|Spieler|Verein|Saison|Spiel|Tage?|Jahre?|oder|zum|zur|dem|den|des|wird|werden|nach|über|unter|seit|Woche|Heim|Gegner|Stärke|Vertrag|Gehalt|Ablöse|Trainer|Jugend|Mannschaft|Kader|Sieg|Niederlage|Unentschieden|Punkte|Spieltag|im|ist|sind|hat|haben)\b/;
const byText = new Map();
for (const f of files) for (const line of readFileSync(f, 'utf8').split('\n')) {
  if (!line.trim()) continue;
  const r = JSON.parse(line);
  if (r.k !== 'de') continue;
  const txt = r.d.replace(/^[^:]+: /, '');
  const words = txt.match(/[A-Za-zÀ-ž'-]*[äöüßÄÖÜ][A-Za-zÀ-ž'-]*/g) || [];
  const strange = words.filter((w) => !nameWords.has(w.replace(/^['-]+|['-]+$/g, '').replace(/s$/, '')) && !nameWords.has(w) || dictWords.has(w));
  const fn = FUNC.test(txt.replace(/[A-Za-zÀ-ž'-]*[äöüßÄÖÜ][A-Za-zÀ-ž'-]*/g, ''));
  if (!strange.length && !fn) continue;
  const e = byText.get(txt) || { n: 0, where: `${r.part}/${r.save} ${r.where}`, el: r.d.split(': ')[0] };
  e.n++; byText.set(txt, e);
}
const rows = [...byText.entries()].sort((a, b) => b[1].n - a[1].n);
console.log(`# Deutsch auf Englisch (${rows.length} Texte)\n`);
for (const [t, e] of rows) console.log(`- ${e.n}× \`${e.el}\` ${e.where}: ${t}`);
