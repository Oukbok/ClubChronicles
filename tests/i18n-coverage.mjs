// Sprachschicht: Spiel auf Englisch starten, jede Seite öffnen und alle sichtbaren Texte
// sammeln, die noch deutsch aussehen (Wörterbuch fehlt). Ergebnis:
//   test-output/i18n/missing.json  (Text → Anzahl, Seite)   + Screenshots je Seite
//   node tests/i18n-coverage.mjs [sekundenZeitlauf]    (vorher npm run build)
//   SAVE=public/saves/test-1980.txt  → Spielstand laden statt neues Spiel
import { createServer } from 'node:http';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { chromium } from 'playwright';
import { startNewGame } from './newgame-flow.mjs';

const LANG = process.env.I18N_LANG || 'en';
const outDir = LANG === 'en' ? 'test-output/i18n' : `test-output/i18n-${LANG}`;
const runSeconds = Number(process.argv[2] ?? 0);
await mkdir(outDir, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.json': 'application/json', '.webp': 'image/webp' };
const server = createServer(async (req, res) => {
  let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (path.endsWith('/')) path += 'index.html';
  try { res.writeHead(200, { 'Content-Type': TYPES[extname(path)] || 'application/octet-stream' }).end(await readFile(join('dist', path))); }
  catch { res.writeHead(404).end(); }
}).listen(0);
const url = `http://127.0.0.1:${server.address().port}/`;
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
const errors = [];
page.on('pageerror', (e) => errors.push('JS-Fehler: ' + e.message));
await page.addInitScript(() => {
  let a = 1975;
  Math.random = () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
});

// Spielstart läuft auf Deutsch (Knopftexte der Tests), danach auf Englisch umschalten.
await page.goto(url);
if (process.env.SAVE) {
  const raw = await readFile(process.env.SAVE, 'utf8');
  await page.evaluate((r) => { localStorage.setItem('fm1980_save_sim', r); localStorage.setItem('fm1980_saves_index', JSON.stringify(['sim'])); }, raw);
  await page.reload();
  await page.click('text=Spiel laden');
  await page.click('.svb-row:has(button:has-text("Löschen")) button:has-text("Laden") >> nth=0');
  await page.waitForTimeout(2500);
} else {
  await startNewGame(page);
  await page.waitForTimeout(800);
}
await page.evaluate(async (l) => { await window.__setLang?.(l); }, process.env.I18N_LANG || 'en');
await page.waitForTimeout(500);

// I18N_LANG=pt|es|fr|it: andere Zielsprache (Ausgabe test-output/i18n-<sprache>/); „das“ ist auch Portugiesisch und zählt dann nicht.
const GERMAN = process.env.I18N_LANG === 'pt' ? /[äöüßÄÖÜ]|\b(und|der|die|nicht|mit|für|ein|eine|ist|von|auf|noch|keine?|Spieler|Verein|Saison|Spiel|Tage?|Jahre?|bis|oder|zum|zur|im|dem|den|des|wird|werden|nach|über|unter|seit|Liga|Pokal)\b/ : /[äöüßÄÖÜ]|\b(und|der|die|das|nicht|mit|für|ein|eine|ist|von|auf|noch|keine?|Spieler|Verein|Saison|Spiel|Tage?|Jahre?|bis|oder|zum|zur|im|dem|den|des|wird|werden|nach|über|unter|seit|Liga|Pokal)\b/;
const missing = new Map();
async function collect(where) {
  const texts = await page.evaluate(() => {
    const out = [];
    const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let n;
    while ((n = tw.nextNode())) {
      const p = n.parentElement;
      if (!p || p.closest('[translate="no"],script,style,textarea')) continue;
      const v = (p.childNodes.length > 1 && [...p.childNodes].every((c) => c.nodeType === 3) ? p.textContent : n.nodeValue).replace(/\s+/g, ' ').trim();
      if (v) out.push(v);
    }
    document.querySelectorAll('[title],[placeholder],[aria-label],[data-tip]').forEach((e) => ['title', 'placeholder', 'aria-label', 'data-tip'].forEach((a) => { const v = e.getAttribute(a); if (v) out.push(v.trim()); }));
    return out;
  });
  for (const t of texts) {
    if (!GERMAN.test(t)) continue;
    const e = missing.get(t) ?? { n: 0, where };
    e.n++;
    missing.set(t, e);
  }
}

let shots = 0;
const mains = await page.locator('.hd-nav-item').count();
for (let m = 0; m < mains; m++) {
  await page.locator('.hd-nav-item').nth(m).click();
  await page.waitForTimeout(300);
  const subs = await page.locator('.tn-sub-item:not([data-popup])').count();
  for (let s = 0; s < subs; s++) {
    const item = page.locator('.tn-sub-item:not([data-popup])').nth(s);
    const label = (await item.innerText()).trim().replace(/[^A-Za-z0-9]+/g, '_');
    await item.click();
    await page.waitForTimeout(400);
    const tabs = await page.locator('.subtabs button, .sbt-tab').count().catch(() => 0);
    await collect(label);
    await page.screenshot({ path: `${outDir}/${String(m)}${String(s).padStart(2, '0')}_${label}.png` });
    shots++;
    for (let tb = 1; tb < Math.min(tabs, 8); tb++) {
      await page.locator('.subtabs button, .sbt-tab').nth(tb).click().catch(() => {});
      await page.waitForTimeout(300);
      await collect(`${label}#${tb}`);
    }
  }
}
const deadline = Date.now() + runSeconds * 1000;
const cont = page.locator('.hd-continue, button:has-text("Continue")').first();
while (Date.now() < deadline) {
  for (const sel of ['button:has-text("Quick sim")', 'button:has-text("Skip")', 'button:has-text("Close")', 'button:has-text("OK")', '.modal-close']) {
    const b = page.locator(sel).first();
    if (await b.isVisible().catch(() => false)) { await collect('popup'); await b.click().catch(() => {}); }
  }
  if (await cont.isVisible().catch(() => false)) await cont.click().catch(() => {});
  await page.waitForTimeout(1200);
}
const list = [...missing].sort((a, b) => b[1].n - a[1].n).map(([t, e]) => ({ t, n: e.n, where: e.where }));
await writeFile(`${outDir}/missing.json`, JSON.stringify(list, null, 1));
console.log(`Seiten: ${shots}, deutsch wirkende Texte: ${list.length} (${outDir}/missing.json)`);
console.log(errors.length ? errors.join('\n') : 'Keine JS-Fehler.');
await browser.close();
server.close();
