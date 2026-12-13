// Wiki auf Englisch: jeden Artikel öffnen und deutsch wirkende Absätze sammeln.
//   node tests/i18n-wiki.mjs   (vorher npm run build) → test-output/i18n/wiki-missing.json
//   I18N_LANG=es|fr|pt|it: andere Zielsprache (Datei wiki-missing-<sprache>.json)
import { createServer } from 'node:http';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { chromium } from 'playwright';
import { startNewGame } from './newgame-flow.mjs';

const outDir = 'test-output/i18n';
const LANG = process.env.I18N_LANG ?? 'en';

await mkdir(outDir, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.json': 'application/json', '.webp': 'image/webp' };
const server = createServer(async (req, res) => {
  let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (path.endsWith('/')) path += 'index.html';
  try { res.writeHead(200, { 'Content-Type': TYPES[extname(path)] || 'application/octet-stream' }).end(await readFile(join('dist', path))); }
  catch { res.writeHead(404).end(); }
}).listen(0);
const url = `http://127.0.0.1:${server.address().port}/`;
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
const errors = [];
page.on('pageerror', (e) => errors.push('JS-Fehler: ' + e.message));
await page.addInitScript(() => {
  let a = 1975;
  Math.random = () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
});

await page.goto(url);
if (process.env.SAVE) {
  const raw = await readFile(process.env.SAVE, 'utf8');
  await page.evaluate((r) => { localStorage.setItem('fm1980_save_sim', r); localStorage.setItem('fm1980_saves_index', JSON.stringify(['sim'])); }, raw);
  await page.reload();
  await page.click('text=Spiel laden');
  await page.click('.svb-row:has(button:has-text("Löschen")) button:has-text("Laden") >> nth=0');
  await page.waitForTimeout(2500);
} else {
  await startNewGame(page);
  await page.waitForTimeout(800);
}
await page.evaluate(async (l) => { await window.__setLang?.(l); }, LANG);

const GERMAN = /[äöüßÄÖÜ]|\b(und|der|die|das|nicht|mit|für|ein|eine|ist|von|auf|noch|keine?|Spieler|Verein|Saison|Spiel|wird|werden|nach|über|unter|seit)\b/;
await page.locator('.hd-gear').click();
await page.locator('.menu-dd-item').filter({ hasText: /Wiki/ }).first().click();
await page.waitForTimeout(600);
await page.locator('.wk-art').first().click();
const missing = [];
let count = 0;
for (;;) {
  count++;
  await page.waitForTimeout(60);
  const texts = await page.evaluate(() => [...document.querySelectorAll('.wk-sheet-body p, .wk-sheet-body li, .wk-sheet-body td, .wk-sheet-body th, .wk-sheet-body h3, .wk-sheet-body h4')].map((e) => e.textContent.replace(/\s+/g, ' ').trim()));
  const title = await page.locator('.wk-sheet-title').innerText().catch(() => '?');
  for (const t of texts) if (GERMAN.test(t)) missing.push({ title, t });
  const next = page.locator('.wk-pg.r');
  if (!(await next.count()) || count > 400) break;
  await next.click();
}
await page.screenshot({ path: `${outDir}/wiki-last.png` });
await writeFile(`${outDir}/wiki-missing${LANG === 'en' ? '' : '-' + LANG}.json`, JSON.stringify(missing, null, 1));
console.log(`Artikel: ${count}, deutsch wirkende Absätze: ${missing.length}`);
if (errors.length) console.log(errors.join('\n')); else console.log('Keine JS-Fehler.');
await browser.close();
server.close();
