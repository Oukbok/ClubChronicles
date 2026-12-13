// Bilder der Stadionseite in voller Güte (mit weichen Schatten in Ecken und Fugen, die der Software-Renderer der
// übrigen Tests auslässt): Übersicht, nah, Abend. Für Vergleiche vorher/nachher am Look.
//   node tests/stadium-look-shots.mjs [ordner]      QUALITY=low schaltet die Nachbearbeitung aus
import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';
import { serveDist } from './popup-probe.mjs';
import { startNewGame } from './newgame-flow.mjs';
import { waitStadium } from './stadium3d-click.mjs';

const outDir = process.argv[2] || 'test-output/look';
await mkdir(outDir, { recursive: true });
const { server, url } = serveDist();
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
await page.addInitScript((q) => { try { localStorage.setItem('fm_stadium_quality', q); localStorage.setItem('fm_stadium_anim', '0'); } catch { /* ohne Speicher */ } }, process.env.QUALITY || 'high');
await page.goto(url());
await startNewGame(page); await page.waitForTimeout(800);
await page.locator('.hd-nav-item:has-text("Verein")').first().click(); await page.waitForTimeout(250);
await page.locator('.tn-sub-item:has-text("Stadion")').first().click();
await waitStadium(page).catch(() => errors.push('3D-Modell startet nicht'));
const settle = async () => { await page.waitForTimeout(1500); const f = () => page.locator('.s3d-canvas').getAttribute('data-frames'); let a = await f(); for (let i = 0; i < 20; i++) { await page.waitForTimeout(1200); const b = await f(); if (a === b) break; a = b; } };
await settle();
await page.screenshot({ path: `${outDir}/game_overview.png` });
await page.mouse.move(900, 600); await page.mouse.down(); await page.mouse.move(1150, 520, { steps: 6 }); await page.mouse.up();
await page.mouse.move(900, 600); for (let i = 0; i < 4; i++) await page.mouse.wheel(0, -300);
await settle();
await page.screenshot({ path: `${outDir}/game_close.png` });
for (let i = 0; i < 2; i++) await page.mouse.wheel(0, 300);
const md = page.locator('.sv-bar .sv-matchday');
if (await md.count()) { await md.click(); await settle(); await page.screenshot({ path: `${outDir}/game_matchday.png` }); }
console.log(errors.length ? 'FEHLER:\n' + errors.join('\n') : 'ok');
await browser.close(); server.close();
process.exit(errors.length ? 1 : 0);
