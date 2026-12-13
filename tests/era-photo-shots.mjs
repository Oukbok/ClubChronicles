// Screenshots: Fanfoto „Nächstes Pflichtspiel“ (Aufstellung › Spielplan) aus einer Test-Vorlage.
// node tests/era-photo-shots.mjs [vorlage=test-2030] [ordner=test-output/era-photos]
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { chromium } from 'playwright';

const name = process.argv[2] || 'test-2030';
const outDir = process.argv[3] || 'test-output/era-photos';
await mkdir(outDir, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.json': 'application/json', '.gz': 'application/gzip', '.txt': 'text/plain' };
const server = createServer(async (req, res) => {
  let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (path.endsWith('/')) path += 'index.html';
  try { res.writeHead(200, { 'Content-Type': TYPES[extname(path)] || 'application/octet-stream' }).end(await readFile(join('dist', path))); }
  catch { res.writeHead(404).end(); }
}).listen(0);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
page.on('pageerror', (e) => console.log('JS-Fehler:', e.message));
await page.goto(`http://127.0.0.1:${server.address().port}/`);
await page.click('text=Spiel laden');
await page.waitForTimeout(800);
const tab = page.locator('text=Test-Vorlagen').first();
if (await tab.isVisible().catch(() => false)) await tab.click();
await page.waitForTimeout(800);
await page.locator(`.svb-row:has-text("${name.slice(5)}") button:has-text("Laden")`).first().click();
await page.waitForSelector('.hd-nav-item', { timeout: 180000 });
await page.waitForTimeout(2500);
for (let k = 0; k < 10; k++) {
  await page.keyboard.press('Escape'); await page.waitForTimeout(300);
  const b = page.locator('.bf-continue, .bud-confirm').first();
  if (await b.isVisible().catch(() => false)) await b.click({ timeout: 1000 }).catch(() => {});
}
await page.locator('.hd-nav-item:has-text("Aufstellung")').first().click();
await page.locator('.tn-sub-item:has-text("Spielplan")').first().click();
await page.waitForTimeout(1500);
await page.screenshot({ path: `${outDir}/${name}-spielplan.png` });
const strip = page.locator('.fxp-strip').first();
if (await strip.count()) await strip.screenshot({ path: `${outDir}/${name}-leiste.png` });
console.log('src:', await page.locator('.fxp-photo img').first().getAttribute('src').catch(() => null));
await browser.close(); server.close();
