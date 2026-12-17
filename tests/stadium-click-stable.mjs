// Klick aufs Stadion darf das Modell nicht verwandeln (Pascal 17.12.2026): Bild vor und nach dem Klick auf eine
// Tribüne vergleichen. Aufruf: node tests/stadium-click-stable.mjs [ordner]  (SAVE=public/saves/test-1980.txt, PLAN=new legt vorher einen Neubau-Entwurf an)
import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';
import { serveDist, loadSave, closeAll } from './popup-probe.mjs';
import { clickStadium, waitStadium } from './stadium3d-click.mjs';

const outDir = process.argv[2] || 'test-output/stadium-click';
await mkdir(outDir, { recursive: true });
const { server, url } = serveDist();
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
const errors = [];
page.on('pageerror', (e) => errors.push(`JS-Fehler: ${e.message}`));
await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
await loadSave(page, url(), process.env.SAVE || 'public/saves/test-1980.txt'); await closeAll(page);
const goStadium = async () => {
  await page.locator('.hd-nav-item:has-text("Verein")').first().click(); await page.waitForTimeout(250);
  await page.locator('.tn-sub-item:has-text("Stadion")').first().click();
  await waitStadium(page, 90000);
  await page.addStyleTag({ content: '.ach-toast, .toast, [class*="toast"] { display: none !important; }' });
};
await goStadium();
if (process.env.PLAN === 'new') {
  // Neubau-Entwurf anlegen und Planer schließen
  await page.locator('button:has-text("Stadion planen")').first().click(); await page.waitForTimeout(400);
  const nb = page.locator('.spl.pln button[data-kind="new"]').first();
  if (await nb.count()) { await nb.click(); await page.waitForTimeout(600); } else errors.push('Knopf Neubau fehlt');
  await page.locator('.spl.pln button.bc-x').first().click().catch(() => errors.push('Planer schließen fehlt'));
  await page.waitForTimeout(800);
}
const grab = async (n) => { await page.waitForTimeout(1500); await page.screenshot({ path: `${outDir}/${n}.png` }); return page.evaluate(() => { const s = document.querySelector('.s3d-canvas').stadium; return JSON.stringify(s.screenOf({ block: 'main_m' })) + '|' + JSON.stringify(s.screenOf({ block: 'north_w' })); }); };
const a = await grab('1-vorher');
await clickStadium(page, { block: 'opp_m' });
const b = await grab('2-nach-klick');
console.log('vorher', a, '\nnachher', b);
if (a !== b) errors.push('Stadion hat sich beim Anklicken verändert (Blocklage anders)');
// Ohne eigene Änderung muss der Planer das heutige Stadion zeigen: „Noch ist nichts geplant.“
if (!(await page.locator('.spl.pln:has-text("Noch ist nichts geplant")').count())) errors.push('Planer zeigt nach dem Klick einen Entwurf statt des heutigen Stadions');
// … und beginnt mit Schritt 1 „Vorhaben“, Umbau gewählt (Wunsch Pascal 17.12.2026)
if (!(await page.locator('.spl.pln button[data-kind="remodel"].on').count())) errors.push('Planer steht nach dem Klick nicht auf Schritt 1 „Vorhaben“ (Umbau)');
// zweiter Klick bei offenem Planer wählt die Tribüne wie bisher
await clickStadium(page, { block: 'opp_m' });
if (!(await page.locator('.spl.pln .pln-sel').count())) errors.push('Klick bei offenem Planer wählt keine Tribüne mehr');
console.log(errors.length ? errors.join('\n') : 'OK');
await browser.close(); server.close();
process.exit(errors.length ? 1 : 0);
