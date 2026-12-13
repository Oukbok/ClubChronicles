// Screenshots Trainingslager: Fenster Sommer/Winter wählen (Box „Planen“), Ziel-Karte markieren,
// prüft, dass sich beim Klick nichts verschiebt und die Markierung nicht abgeschnitten wird.
//   npm run build && node tests/camp-window-shots.mjs [ausgabeordner]
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { chromium } from 'playwright';
import { startNewGame } from './newgame-flow.mjs';

const outDir = process.argv[2] || 'test-output/camp-window';
await mkdir(outDir, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.webp': 'image/webp' };
const server = createServer(async (req, res) => {
  let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (path.endsWith('/')) path += 'index.html';
  try { res.writeHead(200, { 'Content-Type': TYPES[extname(path)] || 'application/octet-stream' }).end(await readFile(join('dist', path))); }
  catch { res.writeHead(404).end(); }
}).listen(0);
const browser = await chromium.launch();
const [VW, VH] = (process.env.VIEW || '1920x1080').split('x').map(Number);
const page = await browser.newPage({ viewport: { width: VW, height: VH } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
await page.goto(`http://127.0.0.1:${server.address().port}/`);
await startNewGame(page);
await page.waitForTimeout(800);
for (let k = 0; k < 8 && await page.locator('.modal-overlay').count(); k++) {
  const x = page.locator('.modal-close, button:has-text("Schließen"), button:has-text("OK")').first();
  if (await x.isVisible().catch(() => false)) await x.click().catch(() => {}); else break;
  await page.waitForTimeout(300);
}
for (const top of ['Training', 'Kader']) {
  const nav = page.locator(`.hd-nav-item:has-text("${top}")`).first();
  if (!(await nav.count())) continue;
  await nav.click(); await page.waitForTimeout(250);
  const sub = page.locator('.tn-sub-item:has-text("Trainingslager")').first();
  if (await sub.count()) { await sub.click(); break; }
}
await page.waitForTimeout(500);
const boxes = () => page.evaluate(() => [...document.querySelectorAll('.app-main .dbox, .cpw-card')].map((b) => { const r = b.getBoundingClientRect(); return `${r.x},${r.y},${r.width},${r.height}`; }).join('|'));
await page.screenshot({ path: `${outDir}/1_sommer.png` });
const b0 = await boxes();
const win = page.locator('button.cpw-card[data-season="winter"]');
console.log('Winter wählbar:', await win.count() ? 'ja' : 'NEIN');
await win.click(); await page.waitForTimeout(400);
const b1 = await boxes();
console.log('Winter gewählt:', await page.locator('.cpw-card.on[data-season="winter"]').count() ? 'ja' : 'NEIN', '| Knopf:', await page.locator('.cp-plan-btn').innerText(), '| Kopf:', await page.locator('.dxh-title').first().innerText());
console.log('Versatz beim Klick:', b0 === b1 ? 'keiner' : 'FEHLER');
await page.screenshot({ path: `${outDir}/2_winter.png` });
const first = page.locator('button.cpd-card').first();
await first.click(); await page.waitForTimeout(300);
const clip = await page.evaluate(() => { const c = document.querySelector('.cpd-card.on'); const g = c?.closest('.cpd-grid'); if (!c || !g) return 'keine Auswahl';
  const r = c.getBoundingClientRect(), q = g.getBoundingClientRect(); const pad = parseFloat(getComputedStyle(g).paddingLeft) * (q.width / g.offsetWidth); return r.left - pad >= q.left - 0.5 && r.top - pad >= q.top - 0.5 ? 'ok' : `FEHLER ${r.left - q.left}/${r.top - q.top}`; });
console.log('Markierung sichtbar:', clip, '| gesperrte Karten:', await page.locator('.cpd-card.locked').count(), '| Hinweis:', await page.locator('.cpd-note').innerText().catch(() => '–'));
await page.screenshot({ path: `${outDir}/3_winter_ziel.png` });
await page.locator('.cp-plan-btn').click(); await page.waitForTimeout(500);
console.log('Planer:', await page.locator('.cp-head .mx-sub').innerText().catch(() => 'nicht offen'));
await page.screenshot({ path: `${outDir}/4_planer_winter.png` });
console.log(errors.length ? 'JS-Fehler: ' + errors.join(' | ') : 'keine JS-Fehler');
await browser.close(); server.close();
