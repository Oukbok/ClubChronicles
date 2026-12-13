// Mockup-Aufnahmen Spieler-Infokarte (läuft im Repo-Ordner)
import { createServer } from 'node:http';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
const outDir = process.argv[2];
const SAVE = process.env.SAVE || 'tests/fixtures/saves/liga1-2025_2026-12-01_3747c57.txt';
await mkdir(outDir + '/raw', { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const server = createServer(async (req, res) => {
  let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (path.endsWith('/')) path += 'index.html';
  try { res.writeHead(200, { 'Content-Type': TYPES[extname(path)] || 'application/octet-stream' }).end(await readFile(join('dist', path))); }
  catch { res.writeHead(404).end(); }
}).listen(0);
const url = `http://127.0.0.1:${server.address().port}/`;
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 2 });
page.on('pageerror', (e) => console.log('JS', e.message));
await page.goto(url);
const raw = await readFile(SAVE, 'utf8');
await page.evaluate((r) => { localStorage.setItem('fm1980_save_sim', r); localStorage.setItem('fm1980_saves_index', JSON.stringify(['sim'])); }, raw);
await page.reload();
await page.click('text=Spiel laden');
await page.click('.svb-row:has(button:has-text("Löschen")) button:has-text("Laden") >> nth=0');
await page.waitForTimeout(2500);
for (let k = 0; k < 5; k++) {
  if (await page.locator('.pm-root').isVisible().catch(() => false)) { await page.keyboard.press('Escape'); await page.waitForTimeout(400); continue; }
  const bf = page.locator('.bfw .bf-continue');
  if (await bf.isVisible().catch(() => false)) { await bf.click(); await page.waitForTimeout(400); continue; }
  break;
}
await page.locator(`.hd-nav-item:has-text("Aufstellung")`).click();
await page.waitForTimeout(200);
await page.locator(`.tn-sub-item:has-text("Aufstellung")`).first().click();
await page.waitForTimeout(800);
const setLS = (o) => page.evaluate((o) => { for (const [k, v] of Object.entries(o)) v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); }, o);
async function open(n) {
  await page.mouse.move(5, 1075); await page.waitForTimeout(150);
  await page.locator('.lu-row .pc-ibtn').nth(n).hover(); await page.waitForTimeout(700);
}
// Spieler mit 1/2/3 Positionen finden
await setLS({ pcMock: 'a' });
const cnt = await page.locator('.lu-row .pc-ibtn').count();
const byN = {}; let gk = null;
for (let i = 0; i < cnt && !(byN[1] && byN[2] && byN[3]); i++) {
  await open(i);
  const n = (await page.locator('.pcm-slots').first().innerHTML()).split('<b>').length - 1;
  const isGk = await page.locator('.pcm-slot:not(.empty) b').first().textContent().catch(() => '');
  console.log('dbg', i, n, JSON.stringify(isGk), await page.locator('.pcm-slot').count());
  if (isGk === 'TW') { if (gk == null) gk = i; continue; }
  if (byN[n] == null) byN[n] = i;
}
console.log('gk', gk, byN, cnt, await page.evaluate(()=>localStorage.getItem('pcMock')), await page.locator('.pcm').count(), await page.locator('.pc-card').count());
const picks = [['tw', gk, {}], ['p2', byN[2] ?? byN[1], { pcMockNick: 'Der Motor' }], ['p3', byN[3] ?? byN[2], { pcMockInj: '1' }]];
async function shot(name) {
  const el = page.locator('.pc-card').first();
  await el.screenshot({ path: `${outDir}/raw/${name}.png` });
}
for (const v of ['heute', 'a', 'b', 'c', 'd']) {
  for (const [tag, idx, extra] of picks) {
    if (v === 'heute' && tag === 'p2') continue;
    await setLS({ pcMock: v === 'heute' ? null : v, pcMockNick: null, pcMockInj: null, ...(v === 'heute' ? {} : extra) });
    await open(idx);
    await shot(`${v}-${tag}`); console.log(v, tag);
  }
}
await setLS({ pcMock: null, pcMockNick: null, pcMockInj: null });
server.close(); await browser.close();
