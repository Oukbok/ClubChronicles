// Bildschirmfotos aller Pokal-Kopfbilder (competition/CupStage, Weltpokale): jede Reiter-Seite unter Wettbewerbe,
// jeder Wettbewerb in der Wettbewerbs-Auswahl. Prüft, dass das Pokalbild ganz in der Box liegt und nicht unter dem Text.
//   npm run build && node tests/cup-stage-shots.mjs [ordner]   (VIEW=3840x2160 Standard, SAVE=public/saves/test-1980.txt)
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { chromium } from 'playwright';
import { pickOption, optionsOf } from './select3.mjs';

const outDir = process.argv[2] || 'test-output/cup-stage';
const [vw, vh] = (process.env.VIEW || '3840x2160').split('x').map(Number);
await mkdir(outDir, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.json': 'application/json', '.woff2': 'font/woff2' };
const server = createServer(async (req, res) => {
  let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (path.endsWith('/')) path += 'index.html';
  try { const body = await readFile(join('dist', path)); res.writeHead(200, { 'Content-Type': TYPES[extname(path)] || 'application/octet-stream' }).end(body); }
  catch { if (!res.headersSent) res.writeHead(404).end(); }
}).listen(0);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: vw, height: vh } });
const errors = [];
page.on('pageerror', (e) => errors.push('JS-Fehler: ' + e.message));
await page.goto(`http://127.0.0.1:${server.address().port}/`);
const raw = await readFile(process.env.SAVE || 'public/saves/test-1980.txt', 'utf8');
await page.evaluate((r) => { localStorage.setItem('fm1980_save_sim', r); localStorage.setItem('fm1980_saves_index', JSON.stringify(['sim'])); }, raw);
await page.reload();
await page.click('text=Spiel laden');
await page.click('.svb-row:has(button:has-text("Löschen")) button:has-text("Laden") >> nth=0');
await page.waitForTimeout(3000);
for (let k = 0; k < 10; k++) {
  if (await page.locator('.bf-continue').count()) { await page.locator('.bf-continue').click(); await page.waitForTimeout(200); continue; }
  if (await page.locator('.gb-root').count()) { await page.keyboard.press('Escape'); await page.waitForTimeout(300); continue; }
  const x = page.locator('.modal-overlay .modal-close, .modal-overlay button:has-text("Schließen"), .modal-overlay button:has-text("OK")').first();
  if (await page.locator('.modal-overlay').count() && await x.isVisible().catch(() => false)) { await x.click().catch(() => {}); await page.waitForTimeout(300); continue; }
  break;
}
for (let i = 0; i < 6 && await page.locator('.modal-overlay, .pm-root').count(); i++) { await page.keyboard.press('Escape'); await page.waitForTimeout(300); }
let n = 0;
const seen = new Set();
/** Pokal-Kopf fotografieren und prüfen: Bild ganz sichtbar, Text links davon. */
async function stage(name) {
  const st = page.locator('.pk-stage.cmp-trophy').first();
  if (!await st.count()) return;
  await page.waitForTimeout(500);
  const info = await st.evaluate((el) => {
    const cs = getComputedStyle(el); const r = el.getBoundingClientRect();
    const t = [...el.querySelectorAll('.pk-cap, .pk-title, .pk-sub')].map((x) => x.getBoundingClientRect().right);
    const k = r.width / el.offsetWidth; // Seite ist je Bildschirm skaliert (4K = Referenz)
    return { size: cs.backgroundSize, padL: parseFloat(cs.paddingLeft) * k, left: r.left, w: r.width, h: r.height, textRight: Math.max(...t, 0) };
  });
  const key = name;
  if (seen.has(key)) return; seen.add(key);
  const file = `${outDir}/${String(++n).padStart(2, '0')}-${name.replace(/[^\wäöüÄÖÜß-]+/g, '_')}.png`;
  await st.screenshot({ path: file });
  const imgLeft = info.left + info.padL;
  const ok = info.size === 'contain' && info.textRight <= imgLeft + 1;
  console.log(file, `${Math.round(info.w)}×${Math.round(info.h)}`, 'Bild', info.size, 'Text bis', Math.round(info.textRight - info.left), 'Bild ab', Math.round(info.padL), ok ? 'OK' : 'PRÜFEN');
  if (!ok) errors.push(`${name}: Pokal beschnitten oder unter dem Text`);
}
await page.locator('.hd-nav-item:has-text("Wettbewerbe")').first().click();
await page.waitForTimeout(800);
const subs = await page.locator('.tn-sub-item:not([data-popup])').allInnerTexts();
for (const s of subs) {
  await page.locator('.tn-sub-item:not([data-popup])', { hasText: s }).first().click();
  await page.waitForTimeout(700);
  const tabs = await page.locator('.sub3-tabs .tab').allInnerTexts();
  for (const t of tabs.length ? tabs : ['']) {
    if (t) { await page.locator('.sub3-tabs .tab', { hasText: t }).first().click(); await page.waitForTimeout(600); }
    const comp = page.locator('.cmp-select .cmp-comp');
    if (await comp.count()) {
      for (const o of (await optionsOf(page, comp)).filter((x) => !x.disabled)) {
        await pickOption(page, page.locator('.cmp-select .cmp-comp'), o.value);
        await page.waitForTimeout(500);
        await stage(`${s}-${t}-${o.label || o.value}`.trim());
      }
    } else await stage(`${s}-${t}`);
  }
}
console.log(errors.length ? errors.join('\n') : 'ohne Fehler');
await browser.close(); server.close();
process.exit(errors.length ? 1 : 0);
