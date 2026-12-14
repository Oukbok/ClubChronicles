// Finaltag im Spiel (Verein › Stadion › Spieltag): Karte „Finaltag“, Vorschau einschalten, Einlaufen und Siegerehrung
// abspielen; prüft feste Kartengröße, Ablauf im Modell und JS-Fehler. Bilder je Schritt.
//   node tests/final-ceremony-shots.mjs [ausgabeordner]   (SAVE=… lädt einen Spielstand, VIEW=1366x768)
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { chromium } from 'playwright';
import { startNewGame } from './newgame-flow.mjs';
import { waitStadium } from './stadium3d-click.mjs';

const outDir = process.argv[2] || 'test-output/final-ceremony';
await mkdir(outDir, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.png': 'image/png', '.glb': 'model/gltf-binary' };
const server = createServer(async (req, res) => {
  let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (path.endsWith('/')) path += 'index.html';
  try { const body = await readFile(join('dist', path)); res.writeHead(200, { 'Content-Type': TYPES[extname(path)] || 'application/octet-stream' }).end(body); }
  catch { res.writeHead(404).end(); }
}).listen(0);
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const [VW, VH] = (process.env.VIEW || '1920x1080').split('x').map(Number);
const page = await browser.newPage({ viewport: { width: VW, height: VH } });
const errors = [];
page.setDefaultTimeout(180000);
page.on('pageerror', (e) => errors.push(e.message));
await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
// Animationen an (Software-Grafik wählt sonst die einfache Stufe ohne Bewegung)
// Software-Grafik der Cloud: einfache Stufe ohne Bewegung (Knöpfe zeigen dann den Höhepunkt als Standbild); QUALITY=high am PC
await page.addInitScript((q) => { try { localStorage.setItem('fm_stadium_quality', q); localStorage.setItem('fm_stadium_matchday', '1'); } catch { /* */ } }, process.env.QUALITY || 'low');
await page.goto(`http://127.0.0.1:${server.address().port}/`);
if (process.env.SAVE) {
  const raw = await readFile(process.env.SAVE, 'utf8');
  await page.evaluate((r) => { localStorage.setItem('fm1980_save_sim', r); localStorage.setItem('fm1980_saves_index', JSON.stringify(['sim'])); }, raw);
  await page.reload();
  await page.click('text=Spiel laden');
  await page.click('.svb-row:has(button:has-text("Löschen")) button:has-text("Laden") >> nth=0');
  await page.waitForTimeout(1500);
  const close = page.locator('.modal button:has-text("Los geht")');
  if (await close.count()) await close.first().click().catch(() => {});
  await page.keyboard.press('Escape').catch(() => {});
} else { await startNewGame(page); await page.waitForTimeout(800); }
await page.locator('.hd-nav-item:has-text("Verein")').click();
await page.waitForTimeout(200);
await page.locator('.tn-sub-item:has-text("Stadion")').click();
await waitStadium(page).catch(() => errors.push('3D-Modell startet nicht'));
await page.waitForTimeout(800);
const state = () => page.evaluate(() => document.querySelector('.s3d canvas')?.dataset.ceremony ?? '');
const card = page.locator('.sv-final');
if (!(await card.count())) errors.push('Karte „Finaltag“ fehlt in der Spieltagsansicht');
else {
  const rect = () => page.evaluate(() => { const r = document.querySelector('.sv-final').getBoundingClientRect(); return { width: r.width, height: r.height }; });
  const box0 = await rect();
  const prev = card.locator('button:has-text("Vorschau")');
  if (await prev.count()) { await prev.click(); await page.waitForTimeout(2500); }
  if ((await state()) !== 'idle') errors.push(`Finaltag: Podest fehlt (Zustand „${await state()}“)`);
  await page.screenshot({ path: `${outDir}/1_karte_podest.png` });
  await card.locator('button:has-text("Einlaufen")').click();
  await page.waitForTimeout(process.env.QUALITY === 'high' ? 9000 : 2500);
  if ((await state()) !== 'walkout') errors.push('Einlaufen startet nicht');
  await page.screenshot({ path: `${outDir}/2_einlaufen.png` });
  await card.locator('button:has-text("Siegerehrung")').click();
  if (process.env.QUALITY === 'high') { await page.waitForTimeout(12000); await page.screenshot({ path: `${outDir}/3_buehne.png` }); await page.waitForTimeout(16000); } else await page.waitForTimeout(2500);
  if ((await state()) !== 'award') errors.push('Siegerehrung startet nicht');
  await page.screenshot({ path: `${outDir}/4_siegerehrung.png` });
  const box1 = await rect();
  if (Math.abs(box0.width - box1.width) > 0.5 || Math.abs(box0.height - box1.height) > 0.5) errors.push('Karte „Finaltag“ ändert ihre Größe');
}
await browser.close(); server.close();
if (errors.length) { console.log('FEHLER:\n' + errors.join('\n')); process.exit(1); }
console.log('ok, keine JS-Fehler');
