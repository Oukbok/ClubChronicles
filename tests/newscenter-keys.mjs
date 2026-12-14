// Pfeil hoch/runter im Newscenter (Wunsch Pascal 14.12.2026): Auswahl wandert, Nachricht wird
// gelesen, Liste scrollt mit, Seite und Boxen verschieben sich nicht.
//   npm run build && node tests/newscenter-keys.mjs [ordner]
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { chromium } from 'playwright';

const outDir = process.argv[2] || 'test-output/newscenter-keys';
await mkdir(outDir, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.json': 'application/json', '.txt': 'text/plain' };
const server = createServer(async (req, res) => {
  let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (path.endsWith('/')) path += 'index.html';
  try { res.writeHead(200, { 'Content-Type': TYPES[extname(path)] || 'application/octet-stream' }).end(await readFile(join('dist', path))); }
  catch { res.writeHead(404).end(); }
}).listen(0);

const raw = await readFile(process.env.SAVE || 'public/saves/test-1980.txt', 'utf8');
const browser = await chromium.launch();
const errors = [];
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
page.on('pageerror', (e) => errors.push(`JS-Fehler: ${e.message}`));
await page.goto(`http://127.0.0.1:${server.address().port}/`);
await page.evaluate((r) => { localStorage.setItem('fm1980_save_sim', r); localStorage.setItem('fm1980_saves_index', JSON.stringify(['sim'])); }, raw);
await page.reload();
await page.click('text=Spiel laden');
await page.click('.svb-row:has(button:has-text("Löschen")) button:has-text("Laden") >> nth=0');
await page.waitForTimeout(1500);
for (let i = 0; i < 3 && await page.locator('.bf-continue').count(); i++) { await page.locator('.bf-continue').click(); await page.waitForTimeout(200); }
for (let i = 0; i < 3; i++) { await page.keyboard.press('Escape'); await page.waitForTimeout(150); }
await page.locator('.hd-nav-item:has-text("Zentrale")').first().click();
await page.waitForTimeout(600);
// Alle als ungelesen markieren geht nicht direkt – lesen über die Pfeile prüfen wir am Zähler.
await page.locator('.dz-msg').first().click();
await page.waitForTimeout(200);
const state = () => page.evaluate(() => {
  const rows = [...document.querySelectorAll('.dz-msg')];
  const i = rows.findIndex((r) => r.classList.contains('me'));
  const r = rows[i]?.getBoundingClientRect(), box = document.querySelector('.dz-nlist-in')?.getBoundingClientRect();
  const boxes = [...document.querySelectorAll('.dz-news, .dz-nlist, .dz-col')].map((e) => { const b = e.getBoundingClientRect(); return `${b.x},${b.y},${b.width},${b.height}`; }).join('|');
  return { i, n: rows.length, unread: rows[i]?.classList.contains('unread'), visible: !!r && !!box && r.top >= box.top - 1 && r.bottom <= box.bottom + 1,
    subj: document.querySelector('.dz-msg.me .dz-nsubj')?.textContent, boxes, scroll: document.querySelector('.app-main')?.scrollTop ?? 0 };
});
const s0 = await state();
if (s0.i !== 0) errors.push(`Start nicht oben (${s0.i})`);
let last = s0;
const steps = Math.min(s0.n - 1, 25);
for (let k = 1; k <= steps; k++) {
  await page.keyboard.press('ArrowDown'); await page.waitForTimeout(60);
  const s = await state();
  if (s.i !== k) errors.push(`Runter ${k}: Auswahl ${s.i}`);
  if (s.unread) errors.push(`Runter ${k}: Zeile noch ungelesen`);
  if (!s.visible) errors.push(`Runter ${k}: Zeile nicht im Bild`);
  if (s.boxes !== s0.boxes) errors.push(`Runter ${k}: Boxen verschoben`);
  if (s.scroll !== s0.scroll) errors.push(`Runter ${k}: Seite gescrollt`);
  last = s;
}
await page.screenshot({ path: `${outDir}/runter.png` });
for (let k = steps - 1; k >= 0; k--) {
  await page.keyboard.press('ArrowUp'); await page.waitForTimeout(60);
  const s = await state();
  if (s.i !== k) errors.push(`Hoch ${k}: Auswahl ${s.i}`);
  if (!s.visible) errors.push(`Hoch ${k}: Zeile nicht im Bild`);
}
await page.keyboard.press('ArrowUp'); await page.waitForTimeout(60);
if ((await state()).i !== 0) errors.push('Oben über den Anfang hinaus');
await page.screenshot({ path: `${outDir}/hoch.png` });
console.log(`${steps} Schritte runter/hoch über ${s0.n} Nachrichten, zuletzt „${last.subj}“`);
await browser.close(); server.close();
if (errors.length) { console.log(errors.join('\n')); process.exit(1); }
console.log('OK');
