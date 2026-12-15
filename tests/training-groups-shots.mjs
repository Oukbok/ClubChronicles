// Training › Trainingsplan › Trainingsgruppen (Mockup 02, Wahl Pascal 15.12.2026): lädt eine Test-Vorlage,
// öffnet die Seite in vier Prüfgrößen, stellt Leitung/Härte/Schwerpunkt um, prüft „nichts überlappt“
// (tests/overlap-check.mjs), keine Verschiebung nach Klick, alle 6 Sprachen. Fotos nach test-output/training-groups/.
//   npm run build && node tests/training-groups-shots.mjs [ausgabeordner]   (TPL=2000 Vorlage, LANGS=0 nur Deutsch)
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { chromium } from 'playwright';
import { overlapIssues } from './overlap-check.mjs';
import { pickOption } from './select3.mjs';

const outDir = process.argv[2] || 'test-output/training-groups';
await mkdir(outDir, { recursive: true });
const TPL = process.env.TPL || '2000';
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.gz': 'application/gzip' };
const server = createServer(async (req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p.endsWith('/')) p += 'index.html';
  try { res.writeHead(200, { 'Content-Type': T[extname(p)] || 'application/octet-stream' }).end(await readFile(join('dist', p))); }
  catch { if (!res.headersSent) res.writeHead(404).end(); }
}).listen(0);
const errors = [];
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
page.on('pageerror', (e) => errors.push(`JS ${e.message}`));
await page.goto(`http://127.0.0.1:${server.address().port}/`);
await page.click('text=Spiel laden');
await page.locator(`.svb-row:has-text("Test ${TPL}") button:has-text("Laden")`).first().click();
await page.locator('.svb').waitFor({ state: 'detached', timeout: 120000 });
await page.waitForSelector('.hd-bar', { state: 'visible', timeout: 120000 });
for (let i = 0; i < 6; i++) {
  const close = page.locator('.modal .modal-close');
  if (!(await close.count())) break;
  await close.first().click().catch(() => {});
  await page.waitForTimeout(300);
}
await page.locator('.hd-nav-item:has-text("Training")').click();
await page.locator('.tn-sub-item:has-text("Trainingsplan")').click();
await page.locator('.tr3-tabs .tab:has-text("Trainingsgruppen")').click();
await page.waitForSelector('.trg-card');
await page.waitForTimeout(600);

const ROOTS = '.trg-card, .trg-sum-box';
const check = async (tag) => {
  const iss = await overlapIssues(page, ROOTS);
  if (iss.length) errors.push(`${tag}: ${iss.slice(0, 6).join(' | ')}`);
  const s = await page.evaluate(() => { const m = document.querySelector('.app-main'); return m ? m.scrollHeight - m.clientHeight : 0; });
  if (s > 2) errors.push(`${tag}: Seite scrollt (${s}px)`);
};
const boxes = () => page.evaluate(() => [...document.querySelectorAll('.trg-card, .trg-sum-box, .trg-card .sel3, .trg-card .seg3')]
  .map((e) => { const r = e.getBoundingClientRect(); return [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)].join(','); }).join(';'));

for (const [w, h] of [[3840, 2160], [2560, 1440], [1920, 1080], [1366, 768]]) {
  await page.setViewportSize({ width: w, height: h });
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${outDir}/${w}x${h}.png` });
  await check(`${w}x${h}`);
}
await page.setViewportSize({ width: 3840, height: 2160 });
await page.waitForTimeout(400);
// Umstellen: Abwehr hart + Schwerpunkt, Angriff Leitung „nebenbei“ – nichts verschiebt sich.
const before = await boxes();
const abw = page.locator('.trg-card[data-group="abwehr"]');
await abw.locator('.seg3 button:has-text("Hart")').click();
await pickOption(page, abw.locator('.sel3').nth(1), { index: 1 });
const ang = page.locator('.trg-card[data-group="angriff"]');
await pickOption(page, ang.locator('.sel3').first(), 'chef');
await page.locator('.trg-card[data-group="reha"] .seg3 button:has-text("Schonen")').click();
await pickOption(page, abw.locator('.sel3').nth(2), 'konkurrenz');
// Ziehen: ersten Mittelfeldspieler in den Angriff, dann Standardaufteilung
const cnt = async (id) => Number(await page.locator(`.trg-card[data-group="${id}"] .trg-n span`).innerText());
const angBefore = await cnt('angriff');
await page.dragAndDrop('.trg-card[data-group="mittelfeld"] .trg-p >> nth=0', '.trg-card[data-group="angriff"] .trg-names');
await page.waitForTimeout(300);
if (await cnt('angriff') !== angBefore + 1) errors.push('Ziehen in eine andere Gruppe wirkt nicht');
if (!(await page.locator('button:has-text("Standardaufteilung")').count())) errors.push('Knopf Standardaufteilung fehlt nach dem Ziehen');
await page.screenshot({ path: `${outDir}/gezogen-3840x2160.png` });
await page.waitForTimeout(400);
const after = await boxes();
if (before !== after) errors.push('Nach dem Umstellen hat sich etwas verschoben');
await page.screenshot({ path: `${outDir}/umgestellt-3840x2160.png` });
await check('umgestellt');
const txt = await page.locator('.trg-card[data-group="abwehr"] .trg-w').innerText();
if (!/Risiko erhöht/.test(txt)) errors.push(`Härte „Hart“ wirkt nicht in der Anzeige: ${txt}`);
const sum = await page.locator('.trg-sum').innerText();
if (!/Angriff/.test(sum)) errors.push(`„Ohne eigenen Trainer“ nennt den Angriff nicht: ${sum}`);
await page.locator('button:has-text("Standardaufteilung")').click();
await page.waitForTimeout(300);
if (await cnt('angriff') !== angBefore) errors.push('Standardaufteilung stellt nicht zurück');
// Offene Motto-Liste
await page.locator('.trg-card[data-group="abwehr"] .sel3').nth(2).click();
await page.waitForTimeout(300);
await page.screenshot({ path: `${outDir}/motto-offen.png` });
await page.keyboard.press('Escape');
// Offene Leitungs-Liste
await page.locator('.trg-card[data-group="mittelfeld"] .sel3').first().click();
await page.waitForTimeout(300);
await page.screenshot({ path: `${outDir}/leitung-offen.png` });
await page.keyboard.press('Escape');

if (process.env.LANGS !== '0') {
  for (const code of ['en', 'es', 'fr', 'it', 'pt', 'de']) {
    await page.evaluate(async (c) => { await window.__setLang?.(c); }, code);
    const ok = await page.evaluate(() => typeof window.__setLang === "function");
    if (!ok) { console.log('(kein __setLang – Sprachen übersprungen)'); break; }
    await page.waitForTimeout(700);
    await check(`Sprache ${code}`);
    if (code !== 'de') await page.screenshot({ path: `${outDir}/sprache-${code}.png` });
    for (const [w, h] of [[1366, 768]]) {
      await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(300);
      await check(`Sprache ${code} ${w}x${h}`);
      await page.setViewportSize({ width: 3840, height: 2160 }); await page.waitForTimeout(300);
    }
  }
}
await browser.close();
server.close();
if (errors.length) { console.log('FEHLER:\n' + errors.join('\n')); process.exit(1); }
console.log('Trainingsgruppen ok');
