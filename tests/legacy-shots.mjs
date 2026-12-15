// Screenshots der Systeme über Jahrzehnte: Verein › Erfolge › Museum.
//   npm run build && node tests/legacy-shots.mjs [ordner]   (VIEW=1366x768, VORLAGE=1980|1990|2000|2010|2020|2030)
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { chromium } from 'playwright';

const outDir = process.argv[2] || 'test-output/legacy';
await mkdir(outDir, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const server = createServer(async (req, res) => {
  let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (path.endsWith('/')) path += 'index.html';
  try { res.writeHead(200, { 'Content-Type': TYPES[extname(path)] || 'application/octet-stream' }).end(await readFile(join('dist', path))); }
  catch { res.writeHead(404).end(); }
}).listen(0);
const [VW, VH] = (process.env.VIEW || '1920x1080').split('x').map(Number);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: VW, height: VH } });
const errors = [];
page.on('pageerror', (e) => errors.push('JS-Fehler: ' + e.message));
await page.goto(`http://127.0.0.1:${server.address().port}/`);
await page.click('text=Spiel laden');
await page.click(`.svb-row:has(.svb-name:has-text("${process.env.VORLAGE || '2000'}")) button:has-text("Laden")`);
await page.waitForTimeout(9000);
for (let i = 0; i < 3 && await page.locator('.bf-continue').count(); i++) { await page.locator('.bf-continue').click(); await page.waitForTimeout(200); }
for (let i = 0; i < 6 && await page.locator('.modal-overlay, .pm-root').count(); i++) { await page.keyboard.press('Escape'); await page.waitForTimeout(250); }
// MENU=Haupt:Unterpunkt, z. B. MENU=Privat:Karriere TABS=Vermächtnis:erbe
const [mainMenu, subMenu] = (process.env.MENU || 'Verein:Erfolge').split(':');
await page.locator(`.hd-nav-item:has-text("${mainMenu}")`).first().click();
await page.waitForTimeout(300);
await page.locator(`.tn-sub-item:has-text("${subMenu}")`).first().click();
await page.waitForTimeout(500);
const shot = (n) => page.screenshot({ path: `${outDir}/${VW}_${n}.png` });
for (const [label, name] of (process.env.TABS || 'Museum:museum').split(',').map((x) => x.split(':'))) {
  await page.locator(`.sub3-tab:has-text("${label}"), button:has-text("${label}")`).first().click();
  await page.waitForTimeout(1200);
  await shot(`${name}-1`);
}
console.log(errors.length ? errors.join('\n') : 'keine JS-Fehler');
await browser.close(); server.close();
