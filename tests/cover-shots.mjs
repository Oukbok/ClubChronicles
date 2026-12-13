// Screenshots der Abwehr-Karte (Taktik › Defensiv, Wärmebild):  node tests/cover-shots.mjs [ordner]  (SAVE=public/saves/test-1980.txt)
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { chromium } from 'playwright';

const out = process.argv[2] || 'test-output/cover';
await mkdir(out, { recursive: true });
const [vw, vh] = (process.env.VIEW || '1920x1080').split('x').map(Number);
const SAVE = process.env.SAVE || 'public/saves/test-1980.txt';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.json': 'application/json', '.txt': 'text/plain' };
const server = createServer(async (req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p.endsWith('/')) p += 'index.html';
  try { res.writeHead(200, { 'Content-Type': TYPES[extname(p)] || 'application/octet-stream' }).end(await readFile(join('dist', p))); } catch { res.writeHead(404).end(); }
}).listen(0);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: vw, height: vh }, deviceScaleFactor: Number(process.env.DSF || 1) });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
await page.route(/fonts\.(googleapis|gstatic)\.com/, (x) => x.abort());
await page.goto(`http://127.0.0.1:${server.address().port}/`);
const raw = await readFile(SAVE, 'utf8');
await page.evaluate((r) => { localStorage.setItem('fm1980_save_sim', r); localStorage.setItem('fm1980_saves_index', JSON.stringify(['sim'])); }, raw);
await page.reload();
await page.click('text=Spiel laden');
await page.click('.svb-row:has(button:has-text("Löschen")) button:has-text("Laden") >> nth=0');
await page.waitForTimeout(1500);
const bf = page.locator('.bfw .bf-continue');
if (await bf.isVisible().catch(() => false)) await bf.click();
await page.locator('.hd-nav-item:has-text("Aufstellung")').click();
await page.waitForTimeout(200);
await page.locator('.tn-sub-item:has-text("Taktik")').click();
await page.waitForTimeout(700);
await page.locator('.tpb-b:has-text("Defensiv")').click();
await page.waitForTimeout(500);
const cells = await page.locator('.tsp-pitch .cov rect').count();
console.log('Felder der Abwehr-Karte:', cells);
if (!cells) errors.push('Abwehr-Karte fehlt');
await page.locator('.tsp-box').screenshot({ path: `${out}/1-defensiv.png` });
await page.screenshot({ path: `${out}/2-seite.png` });
// Pressing ganz runter und ganz hoch (Abwägung Freiräume ↔ Ballgewinn vorn)
const press = (dir) => page.locator(`.tix[data-instr="pressing"] .tix-arr[data-dir="${dir}"]`);
for (const [dir, name] of [['-1', '3-pressing-tief'], ['1', '4-pressing-hoch']]) {
  for (let i = 0; i < 5; i++) { const b = press(dir); if (await b.isDisabled().catch(() => true)) break; await b.click(); await page.waitForTimeout(150); }
  await page.waitForTimeout(300);
  console.log(name, 'blaue Felder:', await page.locator('.tsp-pitch .cov .cov-press').count(), 'rote Felder:', await page.locator('.tsp-pitch .cov .cov-red').count());
  await page.locator('.tsp-box').screenshot({ path: `${out}/${name}.png` });
}
await page.locator('.tpb-b:has-text("Offensiv")').click();
await page.waitForTimeout(300);
if (await page.locator('.tsp-pitch .cov').count()) errors.push('Abwehr-Karte auch offensiv sichtbar');
console.log('JS-Fehler:', errors.length ? errors : 'keine');
await browser.close(); server.close();
