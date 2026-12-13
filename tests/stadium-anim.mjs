// Animationen im Spiel: Verein › Stadion in hoher Grafikstufe, die Schleife muss von selbst Bilder zeichnen
// (Zähler data-frames steigt ohne Eingabe), mit Darstellern und ohne JS-Fehler; mit fm_stadium_anim = 0 steht das Bild.
//   node tests/stadium-anim.mjs
import { chromium } from 'playwright';
import { serveDist } from './popup-probe.mjs';
import { startNewGame } from './newgame-flow.mjs';
import { waitStadium } from './stadium3d-click.mjs';

const { server, url } = serveDist();
const browser = await chromium.launch();
const errors = [];
for (const anim of ['1', '0']) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.on('pageerror', (e) => errors.push(e.message));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await page.addInitScript((a) => { try { localStorage.setItem('fm_stadium_quality', 'high'); localStorage.setItem('fm_stadium_anim', a); } catch { /* ohne Speicher */ } }, anim);
  await page.goto(url());
  await startNewGame(page); await page.waitForTimeout(800);
  await page.locator('.hd-nav-item:has-text("Verein")').first().click(); await page.waitForTimeout(250);
  await page.locator('.tn-sub-item:has-text("Stadion")').first().click();
  await waitStadium(page).catch(() => errors.push('3D-Modell startet nicht'));
  await page.waitForTimeout(12000);
  const cv = page.locator('.s3d-canvas');
  const actors = Number(await cv.getAttribute('data-actors')), f0 = Number(await cv.getAttribute('data-frames'));
  await page.waitForTimeout(15000);
  const f1 = Number(await cv.getAttribute('data-frames'));
  console.log(`Animation ${anim === '1' ? 'an' : 'aus'}: ${actors} Darsteller, ${f1 - f0} Bilder in 15 s`);
  if (!actors) errors.push('Keine Darsteller im Modell');
  // fertige Modelle (props.ts) werden im Spiel nachgeladen und aufgestellt
  const props = Number(await cv.getAttribute('data-props'));
  console.log(`Fertige Modelle aufgestellt: ${props}`);
  if (!props) errors.push('Keine fertigen Modelle im Stadion (assets/stadium3d/models/)');
  if (anim === '1' && f1 - f0 < 2) errors.push('Animation läuft nicht');
  if (anim === '0' && f1 - f0 > 1) errors.push('Animation läuft trotz Abschaltung');
  await page.close();
}
console.log(errors.length ? 'FEHLER:\n' + errors.join('\n') : 'ok');
await browser.close(); server.close();
process.exit(errors.length ? 1 : 0);
