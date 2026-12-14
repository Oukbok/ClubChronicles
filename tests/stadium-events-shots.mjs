// Screenshots des Fensters „Veranstaltungen“ (views/club/stadium/EventsPanel.tsx) und der Bilanz-Zeile.
//   node scripts/run-ts.mjs tests/stadium-events-save.ts && node tests/stadium-events-shots.mjs [ordner]
//   (VIEW=1366x768, SAVE=… anderer Stand, LANG_UI=en für die Übersetzung)
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { chromium } from 'playwright';
import { waitStadium } from './stadium3d-click.mjs';

const outDir = process.argv[2] || 'test-output/stadium-events';
await mkdir(outDir, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json' };
const server = createServer(async (req, res) => {
  let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (path.endsWith('/')) path += 'index.html';
  try { const body = await readFile(join('dist', path)); res.writeHead(200, { 'Content-Type': TYPES[extname(path)] || 'application/octet-stream' }).end(body); }
  catch { res.writeHead(404).end(); }
}).listen(0);
const browser = await chromium.launch();
const [VW, VH] = (process.env.VIEW || '1920x1080').split('x').map(Number);
const page = await browser.newPage({ viewport: { width: VW, height: VH } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
await page.goto(`http://127.0.0.1:${server.address().port}/`);
const raw = await readFile(process.env.SAVE || 'test-output/sev-save.txt', 'utf8');
await page.evaluate(([r, lang]) => {
  localStorage.setItem('fm1980_save_sim', r); localStorage.setItem('fm1980_saves_index', JSON.stringify(['sim']));
  if (lang) { const s = JSON.parse(localStorage.getItem('fm1980_settings') || '{}'); s.language = lang; localStorage.setItem('fm1980_settings', JSON.stringify(s)); }
}, [raw, process.env.LANG_UI || '']);
await page.reload();
await page.click('text=/^(Spiel laden|Load game)$/i');
await page.locator('.svb-row').filter({ has: page.locator('button', { hasText: /Löschen|Delete/ }) }).first().locator('button', { hasText: /^(Laden|Load)$/ }).click();
await page.waitForTimeout(2500);
for (let k = 0; k < 4; k++) { await page.keyboard.press('Escape').catch(() => {}); await page.waitForTimeout(200); }
await page.locator('.hd-nav-item').nth(0).waitFor();
await page.locator('.hd-nav-item:has-text("Verein"), .hd-nav-item:has-text("Club")').first().click();
await page.waitForTimeout(200);
await page.locator('.tn-sub-item:has-text("Stadion"), .tn-sub-item:has-text("Stadium")').first().click();
await waitStadium(page).catch(() => errors.push('3D-Modell startet nicht'));
await page.waitForTimeout(500);
await page.locator('.sv-bar .sv-events').click();
await page.waitForTimeout(500);
const tag = process.env.LANG_UI || 'de';
await page.screenshot({ path: `${outDir}/${tag}_1_veranstaltungen.png` });
const box = page.locator('.bc-scroll').first();
const before = await page.locator('.sev-req').first().boundingBox();
await page.locator('.sev-req button').first().click(); await page.waitForTimeout(300);
const after = await page.locator('.sev-req').first().boundingBox();
if (before && after && (before.y !== after.y || before.height !== after.height)) errors.push(`Zeile verschiebt sich nach Klick: ${JSON.stringify(before)} → ${JSON.stringify(after)}`);
await box.evaluate((el) => { el.scrollTop = el.scrollHeight / 2; });
await page.waitForTimeout(200);
await page.screenshot({ path: `${outDir}/${tag}_2_veranstaltungen_mitte.png` });
await box.evaluate((el) => { el.scrollTop = el.scrollHeight; });
await page.waitForTimeout(200);
await page.screenshot({ path: `${outDir}/${tag}_3_veranstaltungen_unten.png` });
await page.keyboard.press('Escape');
await page.locator('.hd-nav-item:has-text("Finanzen"), .hd-nav-item:has-text("Finances")').first().click();
await page.waitForTimeout(800);
await page.screenshot({ path: `${outDir}/${tag}_4_finanzen.png` });
console.log(errors.length ? `Fehler:\n${errors.join('\n')}` : 'ohne Fehler');
await browser.close(); server.close();
