// Screenshots „Punkte einsetzen“ (Wunsch Pascal 13.12.2026): Fenster „Neuer Fähigkeitspunkt“ und Privat › Fähigkeiten.
//   npm run build && node tests/skill-uses-shots.mjs [ordner]   (Stand: Vorlage „Test 1980“, anderer mit SAVE=…)
import { mkdir } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { chromium } from 'playwright';
import { serveDist, loadSave, closeAll, openSkillPop } from './popup-probe.mjs';

const outDir = process.argv[2] || 'test-output/skill-uses';
await mkdir(outDir, { recursive: true });
const SAVE = process.env.SAVE || 'public/saves/test-1980.txt';
const prepared = `${outDir}/faehigkeitspunkt.txt`;
execFileSync(process.execPath, ['scripts/run-ts.mjs', 'tests/skill-popup-prep.ts', SAVE, prepared], { stdio: 'inherit' });
const { server, url } = serveDist();
const browser = await chromium.launch();
const errors = [];
for (const view of (process.env.VIEW || '1920x1080,1366x768').split(',')) {
  const [W, H] = view.split('x').map(Number);
  const page = await browser.newPage({ viewport: { width: W, height: H } });
  page.on('pageerror', (e) => errors.push(`${view}: ${e.message}`));
  await page.addInitScript(() => { window.__FM_SKILLPOP__ = true; });
  await loadSave(page, url(), prepared);
  await openSkillPop(page);
  await page.waitForSelector('.skp-modal', { timeout: 8000 });
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${outDir}/1-fenster-${view}.png` });
  const box0 = await page.locator('.skp-modal').boundingBox();
  for (let k = 0; k < 2; k++) await page.locator('.skp-modal .pcb-row:not([disabled])').first().dragTo(page.locator('.skp-modal .msu-row:not(.msu-off)').first());
  await page.locator('.skp-modal .msu-go:not([disabled])').first().click();
  await page.waitForTimeout(300);
  const box1 = await page.locator('.skp-modal').boundingBox();
  if (JSON.stringify(box0) !== JSON.stringify(box1)) errors.push(`${view}: Fenster verschoben ${JSON.stringify(box0)} → ${JSON.stringify(box1)}`);
  await page.screenshot({ path: `${outDir}/2-fenster-eingesetzt-${view}.png` });
  await page.locator('.skp-modal button:has-text("Fertig")').click();
  await page.waitForTimeout(400);
  await closeAll(page);
  if (await page.locator('.pmw-close').count()) { await page.locator('.pmw-close').first().click(); await page.waitForTimeout(300); }
  await page.locator('.hd-nav-item:has-text("Privat")').first().click({ force: true });
  await page.waitForTimeout(300);
  const sub = page.locator('.tn-sub-item:has-text("Fähigkeiten")').first();
  if (await sub.count()) await sub.click();
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${outDir}/3-seite-${view}.png` });
  // Stufe per Münzen (Wunsch Pascal 17.12.2026): Münze wählen, ins Kartenfeld, dann Level-Knopf.
  const card = page.locator('.msk-card:has(.scs-slot)').first();
  const before = await card.locator('.pk-big').innerText();
  for (let k = 0; k < 3; k++) {
    for (const c of ['gold', 'silver', 'bronze']) {
      const row = page.locator(`.pcb-row[data-coin=${c}]:not([disabled])`).first();
      if (!(await row.count())) continue;
      await row.click();
      if (await card.locator('.scs-slot.armed').count()) { await card.locator('.scs-slot.armed').first().click(); break; }
      await row.click();
    }
  }
  if (await card.locator('.msk-card-plus:not([disabled])').count()) await card.locator('.msk-card-plus').click();
  await page.waitForTimeout(300);
  const after = await card.locator('.pk-big').innerText();
  if (before === after) errors.push(`${view}: Karte stieg nicht (${before})`);
  await page.screenshot({ path: `${outDir}/4-seite-level-${view}.png` });
  await page.close();
}
await browser.close();
server.close();
console.log(errors.length ? errors.join('\n') : 'ohne Fehler');
process.exit(errors.length ? 1 : 0);
