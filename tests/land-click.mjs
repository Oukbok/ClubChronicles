// Gelände im Spiel: Verein › Stadion, Grundstück der Nachbarschaft anklicken, Fenster prüfen, kaufen.
// Prüft: jedes Grundstück der ersten Reihe ist anklickbar und öffnet sein Fenster; ein Kauf trägt das
// Grundstück ein und das Modell zeigt die Räumung. Bilder in test-output/land/.
//   node tests/land-click.mjs [ordner]
import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';
import { serveDist } from './popup-probe.mjs';
import { startNewGame } from './newgame-flow.mjs';
import { waitStadium } from './stadium3d-click.mjs';

const outDir = process.argv[2] || 'test-output/land';
await mkdir(outDir, { recursive: true });
const { server, url } = serveDist();
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
await page.goto(url());
await startNewGame(page); await page.waitForTimeout(800);
await page.locator('.hd-nav-item:has-text("Verein")').first().click(); await page.waitForTimeout(250);
await page.locator('.tn-sub-item:has-text("Stadion")').first().click();
await waitStadium(page).catch(() => errors.push('3D-Modell startet nicht'));
await page.waitForTimeout(1500);
const view = (az, zoom) => page.evaluate(([a, z]) => { const v = document.querySelector('.s3d-canvas').stadium; v.az = a; v.el = 0.9; v.zoom = z; v.render(); }, [az, zoom]);
const ids = await page.evaluate(() => document.querySelector('.s3d-canvas').stadium.model.plots.map((p) => p.id));
if (ids.length !== 28) errors.push(`Modell kennt ${ids.length} statt 28 Grundstücke`);
await view(0.5, 5.4);
let opened = 0, bought = null, refused = 0;
const find = async (id) => { for (const az of [0.5, 2.07, 3.64, 5.21]) { await view(az, 5.4); const p = await page.evaluate((x) => document.querySelector('.s3d-canvas').stadium.screenOf({ plot: x }), id); if (p) return p; } return null; };
for (const id of ids.filter((x) => x[1] === '1')) {
  const p = await find(id);
  if (!p) { errors.push(`Grundstück ${id} nicht anklickbar`); continue; }
  await page.mouse.click(p.x, p.y); await page.waitForTimeout(350);
  const title = await page.locator('.sv-pop .bc-title b').first().textContent().catch(() => null);
  if (!title) { errors.push(`Grundstück ${id}: kein Fenster`); continue; }
  opened++;
  const buy = page.locator('.sv-pop button:has-text("Grundstück kaufen")');
  if (!bought && title === 'Brachland' && await buy.count() && await buy.isEnabled()) {
    await page.screenshot({ path: `${outDir}/plot_offer.png` });
    await buy.click(); await page.waitForTimeout(600);
    const note = await page.locator('.sv-plot-note').textContent();
    // Das Saisonbudget darf den Kauf ablehnen (Finanzen › Budget); den Kauf selbst prüft npm run test:land
    if (/gekauft/.test(note ?? '')) bought = id; else if (/Budget/.test(note ?? '')) refused++; else errors.push(`Kauf ${id}: ${note}`);
    await page.screenshot({ path: `${outDir}/plot_bought.png` });
  }
  await page.locator('.sv-pop .bc-x').click(); await page.waitForTimeout(150);
}
if (!bought && !refused) errors.push('Kein Kaufversuch möglich');
if (bought) {
  const p = await find(bought);
  if (p) { await page.mouse.click(p.x, p.y); await page.waitForTimeout(350); }
  const state = await page.locator('.sv-pop .bc-opt b').first().textContent().catch(() => '');
  if (!/Räumung/.test(state ?? '')) errors.push(`Nach dem Kauf zeigt das Fenster „${state}“ statt der Räumung`);
  await page.screenshot({ path: `${outDir}/plot_clearing.png` });
}
// Eigenes Grundstück (Neuplanung 14.12.2026): heißt nach seiner Bebauung, „Hier bauen“ öffnet das Gebäude mit Standort
{
  await page.mouse.click(700, 140); await page.waitForTimeout(150);
  let own = null;
  for (const id of ids) {
    const p = await find(id);
    if (!p) continue;
    await page.mouse.click(p.x, p.y); await page.waitForTimeout(300);
    if (await page.locator('.sv-pop .bc-sec-h:has-text("Hier bauen")').count()) { own = id; break; }
    await page.locator('.sv-pop .bc-x').click().catch(() => {}); await page.waitForTimeout(120);
  }
  if (!own) errors.push('Kein eigenes Grundstück mit „Hier bauen“ gefunden');
  else {
    const title = await page.locator('.sv-pop .bc-title b').first().textContent();
    if (/^(Wald|Wohnhäuser|Brachland|Kleingärten|Gewerbe|Wohnblock)$/.test(title ?? '')) errors.push(`Eigenes Grundstück heißt noch „${title}“`);
    await page.screenshot({ path: `${outDir}/plot_build.png` });
    const plan = page.locator('.sv-pop button:has-text("Planen")').first();
    if (!(await plan.count())) errors.push('„Hier bauen“ bietet nichts an');
    else {
      await plan.click(); await page.waitForTimeout(300);
      if (!(await page.locator('.sv-pop .gd').count())) errors.push('„Planen“ öffnet das Gebäude nicht');
      if (!(await page.locator('.sv-pop .gd :text("Standort")').count())) errors.push('Das Gebäude nennt keinen Standort');
      if (await page.locator('.sv-pop .gd :text("Keine Fläche frei")').count()) errors.push('Freies Grundstück gewählt, trotzdem „Keine Fläche frei“');
      await page.screenshot({ path: `${outDir}/plot_build_detail.png` });
    }
  }
}
// Gelände-Übersicht (früher eigener Reiter „Vereinsgelände“): Knopf „Gelände“, Bauliste, ein Modul, zurück
await page.mouse.click(700, 140);
await page.locator('.sv-grounds').click();
await page.waitForTimeout(300);
if (!(await page.locator('.sv-pop .gp').count())) errors.push('Knopf „Gelände“ öffnet die Übersicht nicht');
else {
  await page.screenshot({ path: `${outDir}/gelaende_lage.png` });
  await page.locator('.gp-tabs .seg-btn:has-text("Bauliste")').click();
  await page.waitForTimeout(200);
  await page.screenshot({ path: `${outDir}/gelaende_bauliste.png` });
  await page.locator('.gp-row:has-text("Parkplätze")').first().click();
  await page.waitForTimeout(200);
  if (!(await page.locator('.sv-pop .gd').count())) errors.push('Bauliste öffnet die Parkplätze nicht');
  await page.screenshot({ path: `${outDir}/gelaende_parken.png` });
  await page.locator('.gd-back').first().click();
  await page.waitForTimeout(200);
  if (!(await page.locator('.sv-pop .gp').count())) errors.push('„Übersicht“ führt nicht zur Gelände-Übersicht zurück');
}
if (await page.locator('.tn-sub-item:has-text("Vereinsgelände")').count()) errors.push('Der Reiter „Vereinsgelände“ ist noch da');
console.log(errors.length ? 'FEHLER:\n' + errors.join('\n') : `ok, ${opened} Fenster geöffnet, ${bought ? bought + ' gekauft' : 'Kauf vom Saisonbudget abgelehnt'}`);
await browser.close(); server.close();
process.exit(errors.length ? 1 : 0);
