// Taktik-Übersicht „Wirkung deiner Taktik“ (Wunsch Pascal 13.12.2026): jeder Block behält Platz und Höhe,
// egal wie viele Wirkungen je Drittel die Taktik hat. Klickt die Pfeile aller Anweisungskacheln durch und
// vergleicht Lage/Höhe der Blöcke in der Box.  node tests/tactic-overview-fixed.mjs [ordner]  (VIEW=1920x1080)
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { chromium } from 'playwright';
import { startNewGame } from './newgame-flow.mjs';

const out = process.argv[2] || 'test-output/tactic-overview';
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
await startNewGame(page, {});
await page.locator('.hd-nav-item:has-text("Aufstellung")').click();
await page.waitForTimeout(200);
await page.locator('.tn-sub-item:has-text("Taktik")').click();
await page.waitForTimeout(800);

const SEL = ['.tov-third[data-third="att"]', '.tov-third[data-third="mid"]', '.tov-third[data-third="def"]', '.tov-kpis', '.tov-ec', '.tov-opp', '.tov-kv', '.tov-focus', '.tov-takers'];
const snap = () => page.evaluate((sel) => {
  const box = document.querySelector('.tov-scroll'); const b = box.getBoundingClientRect();
  return sel.map((s) => { const r = document.querySelector(s)?.getBoundingClientRect(); return r ? [Math.round(r.top - b.top + box.scrollTop), Math.round(r.height)] : null; });
}, SEL);
const counts = () => page.evaluate(() => [...document.querySelectorAll('.tov-third')].map((t) => t.querySelectorAll('.tov-fx:not(.tov-fx-empty)').length).join('/'));
const base = await snap();
await page.locator('.tov').screenshot({ path: `${out}/start.png` });
let fails = 0, states = 0; const seen = new Set();
const tiles = await page.locator('.tix').count();
for (let i = 0; i < tiles; i++) {
  for (const dir of ['1', '1', '1', '-1', '-1', '-1', '-1', '-1']) {
    const b = page.locator('.tix').nth(i).locator(`.tix-arr[data-dir="${dir}"]`);
    if (!(await b.count()) || await b.isDisabled()) continue;
    await b.click(); await page.waitForTimeout(40);
    const s = await snap(), c = await counts(); states++;
    if (!seen.has(c)) { seen.add(c); await page.locator('.tov').screenshot({ path: `${out}/fx-${c.replaceAll('/', '-')}.png` }); }
    SEL.forEach((sel, j) => {
      if (JSON.stringify(s[j]) !== JSON.stringify(base[j])) { fails++; console.log(`FEHL ${sel}: ${JSON.stringify(base[j])} → ${JSON.stringify(s[j])} (Wirkungen ${c})`); }
    });
  }
}
console.log(`${states} Zustände, Wirkungen je Drittel gesehen: ${[...seen].join(' · ')}`);
console.log(errors.length ? `JS-Fehler: ${errors.join(' | ')}` : 'keine JS-Fehler');
console.log(fails ? `${fails} Verschiebungen` : 'ok: alle Blöcke fest');
await browser.close(); server.close();
process.exit(fails || errors.length ? 1 : 0);
