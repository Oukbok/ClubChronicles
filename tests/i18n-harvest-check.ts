// =============================================================================
// Sprachprüfung über gesammelte Spielstand-Texte (tests/simHarvest.ts):
//   HARVEST=test-output/harvest.json MANAGER=1 node scripts/sim.mjs 10
//   node scripts/run-ts.mjs tests/i18n-harvest-check.ts test-output/harvest.json [en] [weitere.json …] [--skip=matchTickers]
//   I18N_LANG=en beim Sammeln: Texte entstehen wie bei einem Spieler mit dieser Sprache (dann ohne --skip).
// Jeder Text läuft durch denselben Weg wie im DOM (lookupLines). Gemeldet wird, was deutsch
// aussieht und keine Fassung findet („fehlt“) oder nach der Übersetzung noch deutsche Wörter
// enthält („halb“). Ergebnis: test-output/i18n/harvest-missing.json (Text → Fundort).
// =============================================================================
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { setLanguage, lookupLines } from '../src/i18n';

const args = process.argv.slice(2);
const lang = args.find((a) => /^[a-z]{2}$/.test(a)) ?? 'en';
const files = args.filter((a) => a.endsWith('.json'));
// --skip=matchTickers: Fundorte auslassen (Live-Ticker eines deutsch gespielten Stands bleibt deutsch gespeichert).
const skip = args.find((a) => a.startsWith('--skip='))?.slice(7).split(',') ?? [];
await setLanguage(lang as never);

// Eindeutig deutsche Wörter (keine, die es auch im Englischen gibt wie „die“, „hat“, „den“); Umlaute allein
// zählen nicht (Namen), nur zusammen mit einem kleingeschriebenen Wort mit Umlaut („für“, „über“, „fällt“).
// Wortgrenzen über Buchstaben aller Schriften („recaídas“ enthält sonst das deutsche „das“); Wörter, die es in der
// Zielsprache selbst gibt, zählen dort nicht als deutsch.
const OWN: Record<string, string[]> = { pt: ['das'], es: [], fr: [], it: [] };
const WORDS = 'und|der|das|nicht|mit|für|eine[rnms]?|ist|von|auf|noch|keine?|Spieler|Verein|Saison|Spiele?|Tage?|Jahre?|bis|oder|zum|zur|im|dem|wird|sind|nach|vor|bei|aus|über|unter|mehr|alle|nur|auch|wenn|dass|sich|wir|gegen|ohne|neue[rsn]?|Sieg|Tore?|Pokal|Vertrag|Platz|Mannschaft|vergibt|durch|gibt|fällt|steigt|wurde|zählt|ab'.split('|').filter((w) => !(OWN[lang] ?? []).includes(w)).join('|');
const GERMAN = new RegExp(`(?<![\\p{L}\\p{N}])(${WORDS})(?![\\p{L}\\p{N}])|(^|[\\s(„])[a-zäöüß]*[äöüß][a-zäöüß]*(?=[\\s.,:;!?)“]|$)`, 'u');
const NAME = /^[\p{Lu}][\p{L}'’.-]*( [\p{L}'’.-]+){0,3}$/u; // Personen-/Vereins-/Ortsnamen
// Namen sind kein Deutsch: Namensteile (van der Beek) und großgeschriebene Wörter mit Umlaut (Röder) vor der Prüfung entfernen.
const bare = (v: string) => v.replace(/\b(van|von|de|den|der|ten|ter)\s+(?=(der\s+|den\s+|de\s+)?\p{Lu})/gu, '').replace(/\b(der|den|de)\s+(?=\p{Lu})/gu, '').replace(/\p{Lu}[\p{L}'’-]*[äöüßÄÖÜ][\p{L}'’-]*/gu, 'X');
const german = (v: string) => GERMAN.test(bare(v));
const missing: Record<string, string> = {};
const half: Record<string, string> = {};
let n = 0;
for (const f of files) {
  const data = JSON.parse(readFileSync(f, 'utf8')) as Record<string, string>;
  for (const [text, where] of Object.entries(data)) {
    n++;
    if (skip.some((k) => where.startsWith(k))) continue;
    if (!german(text)) continue;
    // Erst die ganze Meldung wie im DOM; bleibt etwas deutsch, Zeile für Zeile (Aufzählungspunkte ohne „• “),
    // damit die Liste die fehlenden Schlüssel nennt.
    const whole = lookupLines(text);
    if (whole != null && !german(whole)) continue;
    for (const raw of text.split('\n')) {
      const line = raw.replace(/^\s*•\s*/, '').trim();
      if (!line || !german(line)) continue;
      // Aufzählungspunkt „• Titel – Text“: wie im DOM über den mehrzeiligen Weg (je Teil).
      const out = (raw.includes('•') ? lookupLines(`${raw.trim()}\n `)?.trimEnd() : null) ?? lookupLines(line);
      if (out == null) { if (!NAME.test(line)) missing[line] ??= where; continue; }
      if (out !== line && german(out)) half[line] ??= `${where} → ${out}`;
    }
  }
}
mkdirSync('test-output/i18n', { recursive: true });
writeFileSync('test-output/i18n/harvest-missing.json', JSON.stringify({ missing, half }, null, 1));
const by = (o: Record<string, string>) => { const c = new Map<string, number>(); for (const w of Object.values(o)) { const k = w.split(' → ')[0]; c.set(k, (c.get(k) ?? 0) + 1); } return [...c].sort((a, b) => b[1] - a[1]).slice(0, 25).map(([k, v]) => `${v} ${k}`).join(', '); };
console.log(`${n} Texte geprüft (${lang}). Fehlt: ${Object.keys(missing).length}, halb übersetzt: ${Object.keys(half).length}`);
console.log(`Fehlt nach Fundort: ${by(missing)}`);
console.log(`Halb nach Fundort: ${by(half)}`);
