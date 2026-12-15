// Gemeinsamer Aufbau der Mockups „Tribünenauswahl“ (15.12.2026): Stand 2030 laden, Stadion öffnen, Planer › Tribünen.
import { chromium } from 'playwright';
import { readFile } from 'node:fs/promises';
import { serveDist } from '../popup-probe.mjs';
import { waitStadium } from '../stadium3d-click.mjs';

export async function openPlanner({ dark = true, w = 3840, h = 2160 } = {}) {
  const { server, url } = serveDist();
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const raw = await readFile('public/saves/test-2030.txt', 'utf8');
  await page.route(/\/saves\/index\.json$/, (r) => r.fulfill({ contentType: 'application/json', body: JSON.stringify([{ file: 'probe.txt', name: 'Probe', clubName: 'Probe', season: '', gameDate: '', generated: '2099-01-01', note: '' }]) }));
  await page.route(/\/saves\/probe\.txt$/, (r) => r.fulfill({ contentType: 'text/plain', body: raw }));
  await page.goto(url());
  await page.click('text=Spiel laden');
  await page.locator('.svb-row', { hasText: 'Probe' }).locator('button:has-text("Laden")').first().click();
  await page.waitForSelector('.hd-nav-item', { timeout: 120000 });
  await page.waitForTimeout(1500);
  for (let k = 0; k < 6 && await page.locator('.modal-overlay').count(); k++) {
    const x = page.locator('.modal-close, button:has-text("Schließen"), button:has-text("OK")').first();
    if (await x.isVisible().catch(() => false)) await x.click().catch(() => {}); else break;
    await page.waitForTimeout(300);
  }
  if (dark) await page.evaluate(() => { document.documentElement.dataset.theme = 'dark'; });
  await page.locator('.hd-nav-item:has-text("Verein")').first().click(); await page.waitForTimeout(250);
  await page.locator('.tn-sub-item:has-text("Stadion")').first().click();
  await waitStadium(page, 240000);
  await page.addStyleTag({ content: '.ach-toast, .toast, [class*="toast"] { display: none !important; }' });
  await page.locator('.sv-bar .sv-plan-btn').click();
  await page.waitForTimeout(300);
  return { browser, server, page };
}
