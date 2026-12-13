// Editor international (Wunsch Pascal 12.12.2026): Inhalte des Datensatzes in jeder Sprache zeigen und
// bearbeiten. Prüft die Sprache der Inhalte (Seitenleiste), Felder je Sprache (`.ed-loc`), eine Sprache,
// die das Spiel nicht anbietet (sv; Französisch ist seit 12/2026 Spielsprache), das Sichern der Fassungen und die Anzeige in der Liste.
//   node tests/editor-i18n.mjs      Voraussetzung: `npm run build` (dist/) und Playwright.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { chromium } from 'playwright';
import { pickOption } from './select3.mjs';
import { goSec } from './editor-nav.mjs';

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml' };
const server = createServer(async (req, res) => {
  let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (path.endsWith('/')) path += 'index.html';
  try { res.writeHead(200, { 'Content-Type': TYPES[extname(path)] || 'application/octet-stream' }).end(await readFile(join('dist', path))); } catch { res.writeHead(404).end(); }
}).listen(0);
const base = `http://127.0.0.1:${server.address().port}/`;
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1600, height: 950 } });
const page = await ctx.newPage();
const errors = [];
let n = 0;
const ok = (c, m) => { n++; if (!c) errors.push(m); };
page.on('pageerror', (e) => errors.push('JS-Fehler: ' + e.message));

const lang = (l) => pickOption(page, page.locator('.ed-clang .sel3'), l);
const title = () => page.locator('.ed-rpcard .ed-loc input').first();
const open = async () => { await page.goto(base + 'editor/'); await page.waitForSelector('.ed-nav-item'); await goSec(page, 'timeline'); await page.locator('.ed-rp-list tbody tr').first().click(); await title().waitFor(); };

await open();
// Grundsprache Deutsch: Feld zeigt den deutschen Text, Marke „de“.
const de = await title().inputValue();
ok(/[a-zäöü]/i.test(de), 'Chronik: Titel leer');
ok((await page.locator('.ed-rpcard .ed-loc').first().getAttribute('data-lang')) === 'de', 'Marke der Grundsprache fehlt');

// Englisch: Vorschlag = Übersetzung des Spiels, Grundtext als Hinweis.
await lang('en');
await page.waitForFunction((d) => { const i = document.querySelector('.ed-rpcard .ed-loc input'); return i && i.value && i.value !== d; }, de, { timeout: 5000 }).catch(() => {});
const en = await title().inputValue();
ok(en && en !== de, `Englisch: Feld zeigt keine Übersetzung („${en}“)`);
ok((await title().getAttribute('placeholder')) === de, 'Englisch: Grundtext fehlt als Platzhalter');
await title().fill('My English headline');
await title().blur();
ok((await page.locator('.ed-rpcard .ed-loc').first().getAttribute('class')).includes('own'), 'eigene Fassung nicht markiert');

// Zurück auf Deutsch: Grundtext unverändert.
await lang('de');
ok((await title().inputValue()) === de, 'Grundtext wurde durch die englische Fassung verändert');

// Sprache, die das Spiel nicht hat: per Kürzel hinzufügen.
await lang('+');
await page.locator('[data-act=clang-code]').fill('sv');
await page.locator('[data-act=clang-add]').click();
await page.waitForTimeout(200);
ok((await title().inputValue()) === '', 'Schwedisch: Feld sollte leer sein');
await title().fill('Min svenska rubrik');
const long = page.locator('.ed-rpcard .ed-loc textarea').first();
await long.fill('وصف عربي للاختبار');
ok((await long.getAttribute('dir')) === 'auto', 'Schreibrichtung nicht automatisch');
await long.blur();
// Arbeitskopie sichert verzögert (600 ms nach der letzten Änderung, das Schreiben dauert mit den
// echten Kadern über eine Sekunde): auf „Arbeitskopie gesichert“ warten statt fester Zeit.
await page.waitForTimeout(700);
await page.waitForSelector('.ed-tools-st .ed-dot.ok', { timeout: 20000 }).catch(() => {});

// Neu laden: Sprache und Fassungen bleiben.
await open();
ok((await page.locator('.ed-clang .sel3').getAttribute('data-value')) === 'sv', 'Sprache der Inhalte nicht gemerkt');
ok((await title().inputValue()) === 'Min svenska rubrik', 'schwedische Fassung nicht gesichert');
await lang('en');
await page.waitForTimeout(300);
ok((await title().inputValue()) === 'My English headline', 'englische Fassung nicht gesichert');

// Grundtext ändern: die Fassungen ziehen mit.
await lang('de');
await title().fill(de + ' neu');
await title().blur();
await lang('en');
await page.waitForTimeout(300);
ok((await title().inputValue()) === 'My English headline', 'Fassung geht beim Ändern des Grundtexts verloren');

// Editor auf Englisch: die Liste zeigt die eigene englische Fassung.
await page.evaluate(() => window.__setLang && window.__setLang('en'));
await page.waitForTimeout(900);
ok(await page.locator('.ed-rp-list tbody tr', { hasText: 'My English headline' }).count() > 0, 'Liste zeigt die eigene englische Fassung nicht');

await browser.close(); server.close();
if (errors.length) { console.log(`FEHLER (${errors.length} von ${n}):\n- ` + errors.join('\n- ')); process.exit(1); }
console.log(`Editor international: ${n} Prüfungen bestanden.`);
