// Mockups Form-Marken S/U/N (Wunsch Pascal 13.12.2026): Liga-Tabelle, Newscenter, Nächstes Spiel – hell + Nachtholz.
//   npm run build && node tests/form-marks-shots.mjs [ordner]   (DSF=2 scharf; ONLY_NOW=1 nur der eingebaute Stand + Aufstellung › Gegner)
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { chromium } from 'playwright';

const outDir = process.argv[2] || 'test-output/form-marks';
await mkdir(outDir, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const server = createServer(async (req, res) => {
  let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (path.endsWith('/')) path += 'index.html';
  try { res.writeHead(200, { 'Content-Type': TYPES[extname(path)] || 'application/octet-stream' }).end(await readFile(join('dist', path))); }
  catch { res.writeHead(404).end(); }
}).listen(0);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: Number(process.env.DSF || 1) });
page.on('pageerror', (e) => console.log('JS-Fehler: ' + e.message));
await page.goto(`http://127.0.0.1:${server.address().port}/`);
const raw = await readFile(process.env.SAVE || 'public/saves/test-1980.txt', 'utf8');
await page.evaluate((r) => { localStorage.setItem('fm1980_save_sim', r); localStorage.setItem('fm1980_saves_index', JSON.stringify(['sim'])); }, raw);
await page.reload();
await page.click('text=Spiel laden');
await page.click('.svb-row:has(button:has-text("Löschen")) button:has-text("Laden") >> nth=0');
await page.waitForTimeout(3500);
for (let k = 0; k < 10; k++) {
  if (await page.locator('.bf-continue').count()) { await page.locator('.bf-continue').click(); await page.waitForTimeout(300); continue; }
  if (await page.locator('.gb-root').count()) { await page.keyboard.press('Escape'); await page.waitForTimeout(300); continue; }
  const x = page.locator('.modal-overlay .modal-close, .modal-overlay button:has-text("Schließen"), .modal-overlay button:has-text("OK")').first();
  if (await page.locator('.modal-overlay').count() && await x.isVisible().catch(() => false)) { await x.click().catch(() => {}); await page.waitForTimeout(300); continue; }
  break;
}
if (process.env.PROBE) {
  await page.screenshot({ path: `${outDir}/probe-home.png` });
  await page.locator('.hd-nav-item:has-text("Wettbewerbe")').first().click();
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${outDir}/probe-liga.png` });
  console.log(await page.evaluate(() => [...document.querySelectorAll('.dform, .dz-form')].length));
  await browser.close(); server.close();
}

// Varianten: nur Farben der Marken, Größen bleiben (nichts verschiebt sich).
const M = ':is(.dform i, .dz-fr)', W = ':is(.dform i.dform-W, .dz-fr-W)', D = ':is(.dform i.dform-D, .dz-fr-D)', L = ':is(.dform i.dform-L, .dz-fr-L)';
const ME = 'tr.me';
const VARIANTS = process.env.ONLY_NOW ? [['jetzt', 'Eingebaut', '']] : [
  ['00-heute', 'Heute', ''],
  ['01-umriss', 'Umriss: U als leeres Kästchen mit feiner Linie in Schriftfarbe',
    `${D} { background: transparent !important; color: inherit !important; box-shadow: inset 0 0 0 1.5px currentColor; }`],
  ['02-navy-hauch', 'Navy-Hauch: U in hellem Navy mit Navy-Buchstabe',
    `${D} { background: color-mix(in srgb, var(--navy-fg) 18%, transparent) !important; color: var(--navy-fg) !important; }
     ${ME} ${D} { background: rgba(255,255,255,.24) !important; color: #fff !important; }`],
  ['03-gelb', 'Ampel: U in gedämpftem Gelb',
    `${D} { background: var(--yellow) !important; color: var(--on-signal) !important; }`],
  ['04-ruhige-reihe', 'Ruhige Reihe: alle drei hell getönt, Buchstabe farbig',
    `${W} { background: color-mix(in srgb, var(--pos) 20%, transparent) !important; color: var(--pos) !important; }
     ${D} { background: color-mix(in srgb, var(--text) 10%, transparent) !important; color: var(--text-2) !important; }
     ${L} { background: color-mix(in srgb, var(--neg) 18%, transparent) !important; color: var(--neg) !important; }
     ${ME} ${W} { background: color-mix(in srgb, var(--green) 55%, transparent) !important; color: #fff !important; }
     ${ME} ${D} { background: rgba(255,255,255,.2) !important; color: #fff !important; }
     ${ME} ${L} { background: color-mix(in srgb, var(--red) 60%, transparent) !important; color: #fff !important; }`],
  ['05-schiefer', 'Schiefer: U als volles dunkles Grau, so kräftig wie S und N',
    `${D} { background: var(--text-2) !important; color: var(--elevated) !important; }
     ${ME} ${D} { background: #5b6b84 !important; color: #fff !important; }`],
  ['06-nur-buchstabe', 'Nur Buchstabe: U ohne Fläche, nur ein ruhiges U',
    `${D} { background: transparent !important; color: var(--text-2) !important; font-weight: 800 !important; }
     ${ME} ${D} { color: rgba(255,255,255,.8) !important; }`],
];
await page.locator('.hd-nav-item:has-text("Zentrale")').first().click();
await page.waitForTimeout(800);
const grab = async (sel, file) => { const el = page.locator(sel).first(); await el.scrollIntoViewIfNeeded(); await el.screenshot({ path: file }); };
const shots = [];
for (const theme of ['hell', 'dunkel']) {
  await page.evaluate((t) => { if (t === 'dunkel') document.documentElement.dataset.theme = 'dark'; else delete document.documentElement.dataset.theme; }, theme);
  for (const [id, , css] of VARIANTS) {
    await page.evaluate((c) => { let s = document.getElementById('mk-css'); if (!s) { s = document.createElement('style'); s.id = 'mk-css'; document.head.appendChild(s); } s.textContent = c; }, css);
    await page.locator('.hd-nav-item:has-text("Zentrale")').first().click(); await page.waitForTimeout(400);
    await grab('.dz-next', `${outDir}/_${id}-${theme}-ns.png`);
    await page.locator('.hd-nav-item:has-text("Wettbewerbe")').first().click(); await page.waitForTimeout(500);
    await grab('.cmp-table', `${outDir}/_${id}-${theme}-tab.png`);
  }
}
// Tafeln zusammensetzen: je Variante hell | dunkel.
const board = await browser.newPage({ viewport: { width: 1860, height: 800 }, deviceScaleFactor: 2 });
for (const [id, label] of VARIANTS) {
  const data = {};
  for (const t of ['hell', 'dunkel']) for (const k of ['tab', 'ns']) data[t + k] = (await readFile(`${outDir}/_${id}-${t}-${k}.png`)).toString('base64');
  const img = (t, k) => `<img style="zoom:.5;align-self:flex-start" src="data:image/png;base64,${data[t + k]}">`;
  await board.setContent(`<html><body style="margin:0;background:#2b2f36;font-family:sans-serif;color:#fff">
    <div style="padding:22px 30px 6px;font-size:30px;font-weight:700">${id.slice(0, 2)} · ${label}</div>
    <div style="display:flex;gap:30px;padding:16px 30px 30px;align-items:flex-start">
      ${['hell', 'dunkel'].map((t) => `<div style="display:flex;flex-direction:column;gap:20px"><div style="font-size:20px;opacity:.75">${t === 'hell' ? 'Hell' : 'Nachtholz'}</div>${img(t, 'tab')}${img(t, 'ns')}</div>`).join('')}
    </div></body></html>`);
  await board.waitForTimeout(300);
  await board.screenshot({ path: `${outDir}/${id}.png`, fullPage: true });
  console.log('Bild', `${outDir}/${id}.png`);
}
if (process.env.ONLY_NOW) {
  for (const theme of ['hell', 'dunkel']) {
    await page.evaluate((t) => { if (t === 'dunkel') document.documentElement.dataset.theme = 'dark'; else delete document.documentElement.dataset.theme; }, theme);
    await page.locator('.hd-nav-item:has-text("Aufstellung")').first().click();
    await page.locator('.tn-sub-item:has-text("Gegner")').first().click().catch(() => {});
    await page.waitForTimeout(800);
    await page.screenshot({ path: `${outDir}/gegner-${theme}.png` });
  }
}
await browser.close(); server.close();
