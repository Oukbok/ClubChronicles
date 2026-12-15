// Stadion-Knopfleiste (Kacheln, Wahl Pascal 15.12.2026): nichts überlappt oder ist hart abgeschnitten – normale
// Ansicht und Spieltag (Spieltag-Karte oben rechts), in den Prüfgrößen und allen Sprachen (tests/overlap-check.mjs).
//   npm run build && node tests/stadium-bar-check.mjs [ordner]
//   SAVE=public/saves/test-2030.txt  VIEWS=3840x2160,1920x1080,1366x768  LANGS=de,en,es,fr,pt,it  SHOTS=1
import { chromium } from 'playwright';
import { mkdir, readFile } from 'node:fs/promises';
import { serveDist } from './popup-probe.mjs';
import { overlapIssues } from './overlap-check.mjs';
import { waitStadium } from './stadium3d-click.mjs';

const outDir = process.argv[2] || 'test-output/stadium-bar';
await mkdir(outDir, { recursive: true });
const VIEWS = (process.env.VIEWS || '3840x2160,1920x1080,1366x768').split(',').map((v) => v.split('x').map(Number));
const LANGS = (process.env.LANGS || 'de,en,es,fr,pt,it').split(',');
const ROOTS = '.sv-kpis, .sv-bar, .sv-tile, .sv-final';
const { url } = serveDist();
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: VIEWS[0][0], height: VIEWS[0][1] } });
const errors = [];
page.on('pageerror', (e) => errors.push(`JS-Fehler: ${e.message}`));
await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
const raw = await readFile(process.env.SAVE || 'public/saves/test-2030.txt', 'utf8');
await page.route(/\/saves\/index\.json$/, (r) => r.fulfill({ contentType: 'application/json', body: JSON.stringify([{ file: 'probe.txt', name: 'Probe', clubName: 'Probe', season: '', gameDate: '', generated: '2099-01-01', note: '' }]) }));
await page.route(/\/saves\/probe\.txt$/, (r) => r.fulfill({ contentType: 'text/plain', body: raw }));
await page.goto(url());
await page.click('text=Spiel laden');
await page.locator('.svb-row', { hasText: 'Probe' }).locator('button:has-text("Laden")').first().click();
await page.waitForSelector('.hd-nav-item', { timeout: 120000 });
await page.waitForTimeout(1500);
for (let i = 0; i < 4 && await page.locator('.bf-continue').count(); i++) { await page.locator('.bf-continue').click(); await page.waitForTimeout(200); }
for (let k = 0; k < 6 && await page.locator('.modal-overlay').count(); k++) {
  const x = page.locator('.modal-close, button:has-text("Schließen"), button:has-text("OK")').first();
  if (await x.isVisible().catch(() => false)) await x.click().catch(() => {}); else break;
  await page.waitForTimeout(300);
}
await page.locator('.hd-nav-item:has-text("Verein")').first().click(); await page.waitForTimeout(250);
await page.locator('.tn-sub-item:has-text("Stadion")').first().click();
await waitStadium(page, 240000).catch(() => errors.push('3D-Modell startet nicht'));
await page.addStyleTag({ content: '.ach-toast, .toast, [class*="toast"] { display: none !important; }' });

const found = new Map();
let n = 0;
async function check(tag) {
  await page.waitForTimeout(250);
  for (const i of await overlapIssues(page, ROOTS)) {
    const key = `${tag.split(' ').slice(2).join(' ')} · ${i}`;
    if (!found.has(key)) found.set(key, []);
    found.get(key).push(tag.split(' ').slice(0, 2).join(' '));
  }
  if (process.env.SHOTS) await page.screenshot({ path: `${outDir}/${String(++n).padStart(3, '0')}_${tag.replace(/[^a-z0-9]+/gi, '_')}.png` });
}
const md = () => page.locator('.sv-bar .sv-matchday');
for (const lang of LANGS) {
  await page.evaluate(async (l) => { await window.__setLang?.(l); }, lang);
  await page.waitForTimeout(600);
  if (!(await page.locator('.sv-bar').count())) { await page.locator('.hd-nav-item').nth(7).click().catch(() => {}); await page.waitForTimeout(300); }
  await waitStadium(page, 120000).catch(() => {});
  for (const [w, h] of VIEWS) {
    await page.setViewportSize({ width: w, height: h });
    await page.waitForTimeout(400);
    await check(`${lang} ${w}x${h} normal`);
    if (!(await md().getAttribute('aria-pressed') === 'true')) await md().click();
    await page.waitForTimeout(800);
    await check(`${lang} ${w}x${h} spieltag`);
    await md().click();
  }
}
for (const [k, where] of found) console.log(`${k}  [${where.slice(0, 4).join(', ')}${where.length > 4 ? ` … +${where.length - 4}` : ''}]`);
for (const e of errors) console.log(e);
console.log(found.size || errors.length ? `${found.size} Befunde, ${errors.length} Fehler` : 'Knopfleiste: nichts überlappt');
await browser.close();
process.exit(found.size || errors.length ? 1 : 0);
