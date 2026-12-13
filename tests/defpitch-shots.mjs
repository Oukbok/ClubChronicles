// Screenshots des Taktik-Spielfelds Offensiv/Defensiv + Infokarte beim Hover über einen Marker.
//   node tests/defpitch-shots.mjs [ordner]   (VIEW=1920x1080 · SAVE=public/saves/test-1980.txt, sonst neues Spiel 1975)
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { chromium } from 'playwright';
import { startNewGame } from './newgame-flow.mjs';

const out = process.argv[2] || 'test-output/defpitch';
await mkdir(out, { recursive: true });
const [vw, vh] = (process.env.VIEW || '1920x1080').split('x').map(Number);
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.json': 'application/json', '.txt': 'text/plain' };
const server = createServer(async (req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p.endsWith('/')) p += 'index.html';
  try { res.writeHead(200, { 'Content-Type': TYPES[extname(p)] || 'application/octet-stream' }).end(await readFile(join('dist', p))); } catch { res.writeHead(404).end(); }
}).listen(0);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: vw, height: vh } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
await page.route(/fonts\.(googleapis|gstatic)\.com/, (x) => x.abort());
await page.goto(`http://127.0.0.1:${server.address().port}/`);
if (process.env.SAVE) {
  const raw = await readFile(process.env.SAVE, 'utf8');
  await page.evaluate((r) => { localStorage.setItem('fm1980_save_sim', r); localStorage.setItem('fm1980_saves_index', JSON.stringify(['sim'])); }, raw);
  await page.reload();
  await page.click('text=Spiel laden');
  await page.click('.svb-row:has(button:has-text("Löschen")) button:has-text("Laden") >> nth=0');
  await page.waitForTimeout(1500);
  const bf = page.locator('.bfw .bf-continue');
  if (await bf.isVisible().catch(() => false)) await bf.click();
} else await startNewGame(page, {});
await page.locator('.hd-nav-item:has-text("Aufstellung")').click();
await page.waitForTimeout(200);
await page.locator('.tn-sub-item:has-text("Taktik")').click();
await page.waitForTimeout(800);
const pitch = page.locator('.tsp-box');
await pitch.screenshot({ path: `${out}/1-offensiv.png` });
await page.locator('.tpb-b:has-text("Defensiv")').click();
await page.waitForTimeout(400);
await pitch.screenshot({ path: `${out}/2-defensiv.png` });
const n = await page.locator('.tsp-pitch .shp-name').count();
console.log('Namen defensiv:', n, '· Linien:', await page.locator('.tsp-pitch .shp-move').count());
// Hover über einen Marker: Infokarte nach dem Ladekreis
const disc = page.locator('.tsp-pitch .shp-dot .shp-disc').nth(2);
const b = await disc.boundingBox();
await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
await page.mouse.move(b.x + b.width / 2 + 1, b.y + b.height / 2);
await page.waitForTimeout(1800);
const card = await page.locator('.pc-float').count();
console.log('Infokarte offen:', card);
await page.screenshot({ path: `${out}/3-hover-infokarte.png` });
await page.mouse.move(5, 5);
await page.waitForTimeout(300);
console.log('Infokarte nach Verlassen:', await page.locator('.pc-float').count());
// Assistent: Schritt Grundidee, Feld auf Defensiv
await page.locator('[data-act="tactic-wizard"]').click();
await page.waitForTimeout(800);
const dp = page.locator('.twz-dpitch');
if (await dp.count()) {
  await dp.locator('button:has-text("Defensiv"), label:has-text("Defensiv")').first().click();
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${out}/4-assistent-defensiv.png` });
  console.log('Assistent gestrichelt:', await page.locator('.twz-dpitch .shp-dot.against').count());
}
await page.keyboard.press('Escape');
await page.waitForTimeout(400);
// Anweisungs-Fenster einer Anweisung gegen den Ball
const tile = page.locator('[data-instr="line"] .tix-open').first();
if (await tile.count()) {
  await tile.click();
  await page.waitForTimeout(600);
  await page.screenshot({ path: `${out}/5-anweisung-abwehrlinie.png` });
  console.log('Fenster gestrichelt:', await page.locator('.modal .shp-dot.against').count());
}
console.log('JS-Fehler:', errors.length ? errors : 'keine');
await browser.close(); server.close();
