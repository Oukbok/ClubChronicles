// Screenshots Sterne statt Textsterne (Paket 4, 12/2026): Transfermarkt-Unterseiten und deren
// Reiter mit einem Liga-Spielstand. Prüft JS-Fehler und meldet übrig gebliebene „★“-Textzeichen.
//   npm run build && node tests/stars-shots.mjs [ordner]     (SAVE=…, VIEW=1366x768)
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
import { serveDist, loadSave, closeAll } from './popup-probe.mjs';

const outDir = process.argv[2] || 'test-output/stars';
await mkdir(outDir, { recursive: true });
const { server, url } = serveDist();
const SAVE = process.env.SAVE || 'public/saves/test-2020.txt';
const [W, H] = (process.env.VIEW || '1920x1080').split('x').map(Number);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: W, height: H } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
await loadSave(page, url(), SAVE);
await closeAll(page);
let i = 0;
const check = async (name) => {
  await page.screenshot({ path: `${outDir}/${String(i++).padStart(2, '0')}_${name}.png` });
  const n = await page.evaluate(() => (document.querySelector('.app-main')?.textContent?.match(/★/g) || []).length);
  if (n) errors.push(`${name}: ${n} Textsterne`);
};
await page.locator('.hd-nav-item:has-text("Transfermarkt")').first().click();
await page.waitForTimeout(400);
const names = await page.locator('.tn-sub-item:not([data-popup])').allTextContents();
for (const sub of names) {
  await closeAll(page);
  await page.locator(`.tn-sub-item:has-text("${sub}")`).first().click();
  await page.waitForTimeout(700);
  const tabs = await page.locator('.sub3-tabs button').allTextContents();
  if (!tabs.length) { await check(sub.trim().replace(/\W+/g, '_')); continue; }
  for (const t of tabs) {
    await closeAll(page);
    await page.locator(`.sub3-tabs button:has-text("${t.trim()}")`).first().click().catch(() => {});
    await page.waitForTimeout(600);
    await check(`${sub.trim()}_${t.trim()}`.replace(/[^\wäöüÄÖÜ]+/g, '_'));
  }
}
console.log(errors.length ? errors.join('\n') : 'Keine Fehler, keine Textsterne.');
await browser.close(); server.close();
