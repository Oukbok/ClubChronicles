// Screenshots der Ergebnis-Fenster „Foto-Glas“ (calendar/plans/ResultStage.tsx): Kalender-Termine + Mannschaftsversammlung.
//   node scripts/run-ts.mjs tests/mockups/result-prep.ts test-output/result-mock && npm run build && node tests/result-stage-shots.mjs [ordner]
//   THEME=hell für den hellen Look.
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
import { serveDist, loadSave } from './popup-probe.mjs';

const out = process.argv[2] || 'test-output/result-stage';
const src = process.env.SRC || 'test-output/result-mock';
const THEME = process.env.THEME || 'dunkel';
const W = Number(process.env.W || 1920), H = Number(process.env.H || 1080), DSF = Number(process.env.DSF || 1.5);
await mkdir(out, { recursive: true });
const { server, url } = serveDist();
const browser = await chromium.launch();
const errors = [];
const files = ['r5-xmas-2017', 'r1-teambuilding-1975', 'r2-fanvisit-1975', 'r4-tour-2017'];

async function open(file) {
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: DSF });
  page.on('pageerror', (e) => errors.push(`${file}: JS-Fehler: ${e.message}`));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await loadSave(page, url(), `${src}/${file}.txt`);
  await page.evaluate((th) => { if (th === 'dunkel') document.documentElement.dataset.theme = 'dark'; else delete document.documentElement.dataset.theme; }, THEME);
  for (let i = 0; i < 12 && !await page.locator('.rs-modal').count(); i++) {
    const b = page.locator('.bf-continue, .modal-overlay .modal-close, button:has-text("Verstanden"), button:has-text("Schließen")').first();
    if (!await b.count()) { await page.waitForTimeout(600); continue; }
    await b.click({ timeout: 1500 }).catch(() => {}); await page.waitForTimeout(400);
  }
  return page;
}
async function check(page, name) {
  const bad = await page.evaluate(() => {
    const m = document.querySelector('.rs-modal'); if (!m) return ['kein Fenster'];
    const r = m.getBoundingClientRect(); const out = [];
    for (const el of m.querySelectorAll('.rs-left *, .rs-foot *, .rs-kpi *')) {
      const e = el.getBoundingClientRect();
      if (e.width && (e.right > r.right + 1 || e.bottom > r.bottom + 1)) out.push(`ragt heraus: ${el.className || el.tagName}`);
    }
    const left = m.querySelector('.rs-left'); if (left && left.scrollHeight > left.clientHeight + 2) out.push('linke Spalte zu hoch');
    return out.slice(0, 3);
  });
  for (const b of bad) errors.push(`${name}: ${b}`);
}
let n = 1;
for (const file of files) {
  const page = await open(file);
  if (!await page.locator('.rs-modal').count()) { errors.push(`${file}: kein Ergebnis-Fenster`); await page.close(); continue; }
  await page.waitForTimeout(900);
  await check(page, file);
  await page.screenshot({ path: `${out}/${n++}-${file}-${THEME}.png` });
  if (file === 'r1-teambuilding-1975') {
    await page.locator('.rs-done').click();
    await page.waitForTimeout(500);
    for (let i = 0; i < 6; i++) { const b = page.locator('.modal-overlay .modal-close').first(); if (!await b.count()) break; await b.click().catch(() => {}); await page.waitForTimeout(300); }
    await page.locator('.hd-nav-item:has-text("Kader")').first().click();
    await page.locator('.tn-sub-item:has-text("Kabine")').first().click();
    await page.locator('button:has-text("Versammlung einberufen")').click();
    await page.locator('button:has-text("Versammlung abhalten")').click();
    await page.waitForSelector('.rs-modal');
    await page.waitForTimeout(900);
    await check(page, 'versammlung');
    await page.screenshot({ path: `${out}/5-versammlung-1975-${THEME}.png` });
  }
  await page.close();
}
await browser.close(); server.close();
console.log(errors.length ? errors.join('\n') : 'Keine Fehler.');
