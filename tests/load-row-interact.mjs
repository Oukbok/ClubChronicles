// Lade-Fenster: Mausrad blättert waagerecht, Daumen der Leiste ziehbar, Test-Vorlagen löschbar (Wunsch Pascal 17.12.2026).
//   npm run build && node tests/load-row-interact.mjs [ordner]   (VIEW=1920x1080)
import { createServer } from 'node:http';
import { mkdir, readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { chromium } from 'playwright';

const out = process.argv[2] || 'test-output/load-row';
await mkdir(out, { recursive: true });
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.txt': 'text/plain', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.gz': 'application/gzip' };
const server = createServer(async (req, res) => { let p = decodeURIComponent(new URL(req.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html';
  try { res.writeHead(200, { 'Content-Type': T[extname(p)] || 'application/octet-stream' }).end(await readFile(join('dist', p))); } catch { if (!res.headersSent) res.writeHead(404).end(); } }).listen(0);
const fail = (m) => { console.error('FEHLER', m); process.exitCode = 1; };
const ok = (m) => console.log('OK  ', m);
const [w, h] = (process.env.VIEW || '1920x1080').split('x').map(Number);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: w, height: h } });
page.on('pageerror', (e) => fail(`JS ${e.message}`));
await page.goto(`http://127.0.0.1:${server.address().port}/`);
await page.waitForTimeout(2500);
await page.click('text=Spiel laden');
await page.waitForSelector('.svb-card');
await page.waitForTimeout(1200);
const left = () => page.$eval('.svb-list', (e) => e.scrollLeft);
const n0 = await page.locator('.svb-card').count();
// Mausrad
const box = await page.locator('.svb-list').boundingBox();
await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
await page.mouse.wheel(0, 300); await page.waitForTimeout(300);
const l1 = await left();
l1 > 100 ? ok(`Mausrad blättert (${l1}px)`) : fail(`Mausrad blättert nicht (${l1})`);
await page.screenshot({ path: join(out, '1-nach-mausrad.png') });
// Daumen ziehen
await page.$eval('.svb-list', (e) => { e.scrollLeft = 0; }); await page.waitForTimeout(200);
const tb = await page.locator('.svb-thumb').boundingBox();
await page.mouse.move(tb.x + tb.width / 2, tb.y + tb.height / 2);
await page.mouse.down();
await page.mouse.move(tb.x + tb.width / 2 + 1200, tb.y + tb.height / 2, { steps: 8 });
await page.mouse.up(); await page.waitForTimeout(300);
const max = await page.$eval('.svb-list', (e) => e.scrollWidth - e.clientWidth);
const l2 = await left();
l2 >= max - 2 ? ok(`Daumen ziehen bis ans Ende (${l2}/${max})`) : fail(`Daumen ziehen: ${l2}/${max}`);
await page.screenshot({ path: join(out, '2-nach-ziehen.png') });
// Vorlage löschen
await page.$eval('.svb-list', (e) => { e.scrollLeft = 0; }); await page.waitForTimeout(200);
const first = page.locator('.svb-card').first();
const nm = (await first.locator('.svb-name, h3').first().textContent().catch(() => '')) || '';
await first.locator('button:has-text("Löschen")').click();
await page.screenshot({ path: join(out, '3-frage.png') });
await first.locator('button:has-text("Ja")').click(); await page.waitForTimeout(300);
const n1 = await page.locator('.svb-card').count();
n1 === n0 - 1 ? ok(`Vorlage gelöscht (${n0} → ${n1}) ${nm}`) : fail(`Vorlage nicht gelöscht (${n0} → ${n1})`);
await page.locator('.svb-close').click(); await page.waitForTimeout(300);
await page.click('text=Spiel laden'); await page.waitForSelector('.svb-card'); await page.waitForTimeout(1200);
const n2 = await page.locator('.svb-card').count();
n2 === n1 ? ok('bleibt nach erneutem Öffnen weg') : fail(`wieder da (${n2})`);
await page.screenshot({ path: join(out, '4-nach-loeschen.png') });
await page.locator('.svb-card').first().click(); await page.waitForTimeout(200);
await page.locator('.svb-card').first().screenshot({ path: join(out, '5-auswahl.png') });
await browser.close(); server.close();
if (!process.exitCode) console.log('Lade-Reihe: fertig.');
