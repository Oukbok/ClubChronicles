// Screenshots Verein › Trikots (Trikot-Baukasten je Jahrzehnt, 3D-Puppe): Heim/Auswärts/Torwart, vorn/hinten,
// jede Epoche einmal. Prüft: 3D-Bild gezeichnet (nicht leer), Seite scrollt nicht, feste Boxgrößen, JS-Fehler.
//   npm run build && node tests/kit3d-shots.mjs [ordner]   (SAVE=…, VIEW=1366x768)
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { chromium } from 'playwright';

const outDir = process.argv[2] || 'test-output/kit3d';
await mkdir(outDir, { recursive: true });
const [vw, vh] = (process.env.VIEW || '1920x1080').split('x').map(Number);
const pre = (process.env.PREFIX || '') + `${vw}_`;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.json': 'application/json', '.txt': 'text/plain', '.wav': 'audio/wav' };
const server = createServer(async (req, res) => {
  let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (path.endsWith('/')) path += 'index.html';
  try { res.writeHead(200, { 'Content-Type': TYPES[extname(path)] || 'application/octet-stream' }).end(await readFile(join('dist', path))); }
  catch { res.writeHead(404).end(); }
}).listen(0);
const browser = await chromium.launch({ ignoreDefaultArgs: ['--hide-scrollbars'], args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: vw, height: vh } });
if (process.env.KITLAUNCH) await page.addInitScript(() => { window.__FM_KITLAUNCH__ = true; });
const errors = [];
page.on('pageerror', (e) => errors.push('JS-Fehler: ' + e.message));
page.on('console', (m) => { if (m.type() === 'warning' && /Trikot/.test(m.text())) errors.push('Konsole: ' + m.text()); });
await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
const raw = await readFile(process.env.SAVE || 'public/saves/test-1980.txt', 'utf8');
const big = raw.length > 4_000_000;
if (big) {
  // Große Stände passen nicht in localStorage: als Test-Vorlage unterschieben (Spiel laden › Test-Vorlagen).
  await page.route(/\/saves\/index\.json$/, (r) => r.fulfill({ contentType: 'application/json', body: JSON.stringify([{ file: 'probe.txt', name: 'Probe', clubName: 'Probe', season: '', gameDate: '', generated: '2099-01-01', note: '' }]) }));
  await page.route(/\/saves\/probe\.txt$/, (r) => r.fulfill({ contentType: 'text/plain', body: raw }));
}
await page.goto(`http://127.0.0.1:${server.address().port}/`);
if (!big) {
  await page.evaluate((r) => { localStorage.setItem('fm1980_save_sim', r); localStorage.setItem('fm1980_saves_index', JSON.stringify(['sim'])); }, raw);
  await page.reload();
}
await page.click('text=Spiel laden');
if (big) await page.locator('.svb-row', { hasText: 'Probe' }).locator('button:has-text("Laden")').first().click();
else await page.click('.svb-row:has(button:has-text("Löschen")) button:has-text("Laden") >> nth=0');
await page.waitForTimeout(big ? 8000 : 1500);
if (process.env.KITLAUNCH) {
  // Trikotvorstellung (views/club/kits/KitLaunchModal.tsx): verdeckt, ein Trikot enthüllt, alle enthüllt
  for (let i = 0; i < 3 && await page.locator('.bf-continue').count(); i++) { await page.locator('.bf-continue').click(); await page.waitForTimeout(200); }
  await page.waitForSelector('.kl-modal', { timeout: 20000 }).catch(() => errors.push('Trikotvorstellung nicht geöffnet'));
  if (await page.locator('.kl-modal').count()) {
    const size = async () => page.evaluate(() => { const r = document.querySelector('.kl-modal').getBoundingClientRect(); return `${Math.round(r.width)}x${Math.round(r.height)}`; });
    const s0 = await size();
    const cards = async () => page.evaluate(() => [...document.querySelectorAll('.kl-card .kl-stage, .kl-card .kl-fans, .kl-foot')].map((e) => { const r = e.getBoundingClientRect(); return `${Math.round(r.top)}:${Math.round(r.height)}`; }).join(','));
    const c0 = await cards();
    await page.waitForTimeout(600); await page.screenshot({ path: `${outDir}/${pre}20-vorstellung-verdeckt.png` });
    await page.locator('.kl-cover').first().click();
    await page.waitForTimeout(2200); await page.screenshot({ path: `${outDir}/${pre}21-vorstellung-eins.png` });
    await page.click('.kl-foot button:has-text("Alle enthüllen")');
    await page.waitForTimeout(2400); await page.screenshot({ path: `${outDir}/${pre}22-vorstellung-alle.png` });
    if (await size() !== s0) errors.push('Trikotvorstellung: Fenstergröße geändert');
    const c1 = await cards();
    if (c1 !== c0) errors.push(`Trikotvorstellung: Karten verschoben (${c0} → ${c1})`);
    await page.click('.kl-foot button:has-text("Weiter")');
    await page.waitForTimeout(400);
    if (await page.locator('.kl-modal').count()) errors.push('Trikotvorstellung schließt nicht');
  }
}
for (let i = 0; i < 3 && await page.locator('.bf-continue').count(); i++) { await page.locator('.bf-continue').click(); await page.waitForTimeout(200); }
for (let k = 0; k < 6 && await page.locator('.modal-overlay').count(); k++) {
  const x = page.locator('.modal-close, button:has-text("Schließen"), button:has-text("OK")').first();
  if (await x.isVisible().catch(() => false)) await x.click().catch(() => {}); else break;
  await page.waitForTimeout(300);
}

async function stageInk() {
  return page.evaluate(() => {
    const c = document.querySelector('.kb-shirt canvas'); if (!c) return -1;
    const o = document.createElement('canvas'); o.width = 64; o.height = 64;
    const x = o.getContext('2d'); x.drawImage(c, 0, 0, 64, 64);
    const d = x.getImageData(0, 0, 64, 64).data; let n = 0;
    for (let i = 3; i < d.length; i += 4) if (d[i] > 0) n++;
    return n / 4096;
  });
}
await page.locator('.hd-nav-item:has-text("Verein")').first().click();
await page.waitForTimeout(250);
await page.locator('.tn-sub-item:has-text("Trikots")').first().click();
await page.waitForTimeout(2500);
const sizes = async () => page.evaluate(() => [...document.querySelectorAll('.dbox')].map((b) => Math.round(b.getBoundingClientRect().height)).join(','));
const base = await sizes();
if (process.env.DEBUG) console.log(await page.evaluate(() => { const b = document.querySelector('.kb-box > .dbox-body'); const s = getComputedStyle(b); const st = document.querySelector('.kb-stage').getBoundingClientRect(); const r = b.getBoundingClientRect(); return JSON.stringify({ pad: s.padding, margin: s.margin, gutter: s.scrollbarGutter, ov: s.overflow, w: r.width, cw: b.clientWidth, stage: st.width }); }));
const shot = async (name) => { await page.waitForTimeout(900); await page.screenshot({ path: `${outDir}/${pre}${name}.png` }); const ink = await stageInk(); if (ink < 0.03) errors.push(`${name}: Trikotbild leer (${ink})`); if (await sizes() !== base) errors.push(`${name}: Boxgröße geändert`); };
await shot('01-heim');
await page.click('.kb-pick .seg3 >> text=Auswärts'); await shot('02-auswaerts');
await page.click('.kb-pick .seg3 >> text=Torwart'); await shot('03-torwart');
await page.click('.kb-pick .seg3 >> text=Heim');
const years = await page.locator('.kb-year').count();
for (let i = 0; i < years; i++) {
  await page.locator('.kb-year').nth(i).click();
  const y = (await page.locator('.kb-year').nth(i).innerText()).trim();
  await shot(`10-epoche-${y}`);
}
const scroll = await page.evaluate(() => document.scrollingElement.scrollHeight > document.scrollingElement.clientHeight + 1);
if (scroll) errors.push('Seite scrollt');
console.log(errors.length ? errors.join('\n') : 'OK');
await browser.close(); server.close();
process.exit(errors.length ? 1 : 0);
