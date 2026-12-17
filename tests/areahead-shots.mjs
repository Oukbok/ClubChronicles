// Bereichskopf (shell/navigation.tsx TopNav): Screenshots je Hauptbereich + Maße.
//   npm run build && node tests/areahead-shots.mjs [ordner]
//   Schriften: echte, lokale Dateien aus dist/fonts (FONTS=0 = Ersatzschrift; ältere Builds mit Google Fonts
//   laden diese nur mit FONTS=1 – für vorher/nachher),
//   DIST=… (anderer Build für vorher/nachher), SAVE=…, VIEWS=1920x1080,1366x768, PAGES="Haupt:Unter[:Reiter],…"
// Prüft je Seite: Höhe der Leiste, Beginn des Inhalts, Überlauf/Umbruch/Überlappung in der Leiste;
// Transfermarkt: nutzbare Höhe und sichtbare Zeilen der Tabelle. Überlauf → Exit 1.
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { chromium } from 'playwright';

const outDir = process.argv[2] || 'test-output/areahead';
const DIST = process.env.DIST || 'dist';
await mkdir(outDir, { recursive: true });
const VIEWS = (process.env.VIEWS || '1920x1080,1366x768').split(',').map((v) => v.split('x').map(Number));
const PAGES = (process.env.PAGES || [
  'Transfermarkt:Transfermarkt', 'Transfermarkt:Spielerpool', 'Transfermarkt:Scouting', 'Transfermarkt:Verhandlungen', 'Kader:Kader', 'Kader:Verträge', 'Jugend:Jugend',
  'Training:Training', 'Training:Trainingsplan', 'Finanzen:Konto', 'Finanzen:Bilanz', 'Verein:Verein', 'Verein:Stadion',
  'Wettbewerbe:Liga', 'Wettbewerbe:Nationale Pokale', 'Privat:Karriere', 'Zentrale:Zentrale', 'Aufstellung:Aufstellung',
].join(',')).split(',').map((x) => x.split(':'));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.json': 'application/json', '.txt': 'text/plain', '.woff2': 'font/woff2' };
const server = createServer(async (req, res) => {
  let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (path.endsWith('/')) path += 'index.html';
  try { res.writeHead(200, { 'Content-Type': TYPES[extname(path)] || 'application/octet-stream' }).end(await readFile(join(DIST, path))); }
  catch { res.writeHead(404).end(); }
}).listen(0);
const url = `http://127.0.0.1:${server.address().port}/`;
const browser = await chromium.launch();
const errors = [];
const raw = await readFile(process.env.SAVE || 'public/saves/test-1980.txt', 'utf8');

for (const [W, H] of VIEWS) {
  const page = await browser.newPage({ viewport: { width: W, height: H } });
  page.on('pageerror', (e) => errors.push(`JS-Fehler: ${e.message}`));
  if (process.env.FONTS !== '1') await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort()); // alte Builds: Google Fonts nur mit FONTS=1
  if (process.env.FONTS === '0') await page.route(/\/fonts\/[^/]+\.woff2$/, (r) => r.abort()); // FONTS=0: Ersatzschrift
  await page.goto(url);
  await page.evaluate((r) => { localStorage.setItem('fm1980_save_sim', r); localStorage.setItem('fm1980_saves_index', JSON.stringify(['sim'])); }, raw);
  await page.goto(url);
  await page.click('text=Spiel laden');
  await page.click('.svb-row:has(button:has-text("Löschen")) button:has-text("Laden") >> nth=0');
  await page.waitForSelector(".hd-nav-item", { timeout: 20000 }).catch(async () => { await page.screenshot({ path: "/tmp/dbg.png" }); throw new Error("Spiel nicht geladen (/tmp/dbg.png)"); }); await page.waitForTimeout(1200);
  for (let i = 0; i < 4 && await page.locator('.bf-continue').count(); i++) { await page.locator('.bf-continue').click(); await page.waitForTimeout(250); }
  console.log(`\n===== ${W}×${H} (${DIST}) =====`);
  for (const [main, sub, tab] of PAGES) {
    await page.locator(`.hd-nav-item:has-text("${main}")`).first().click();
    await page.waitForTimeout(250);
    if (sub && sub !== main) await page.locator('.tn-sub-item:not([data-popup])', { hasText: sub }).first().click();
    if (tab) await page.locator('.sub3-tabs .tab', { hasText: tab }).first().click();
    await page.waitForTimeout(700);
    const name = `${W}-${main}-${sub || main}${tab ? '-' + tab : ''}`.toLowerCase().replace(/[^a-z0-9äöü-]+/g, '_');
    await page.screenshot({ path: `${outDir}/${name}.png` });
    const m = await page.evaluate(() => {
      const px = (el) => (el ? el.getBoundingClientRect() : null);
      const nav = document.querySelector('.top-nav');
      const nr = px(nav);
      const main = px(document.querySelector('.app-main'));
      const problems = [];
      const row = nav.querySelector('.tn-sub');
      if (row.scrollWidth > row.clientWidth + 1) problems.push(`Leiste läuft über (${row.scrollWidth} > ${row.clientWidth})`);
      // eingepasster Teil links (Suche + Datum stehen fest rechts daneben)
      const left = nav.querySelector('.ah-left');
      if (left && left.scrollWidth > left.clientWidth + 1) problems.push(`Reiter/Kennzahlen laufen über (${left.scrollWidth} > ${left.clientWidth})`);
      // Kinder der Leiste: innerhalb, einzeilig, ohne Überlappung
      const kids = [...row.querySelectorAll('.tn-hist, .ah-name, .tn-sub-item, .ah-fact, .srch-btn, .tn-date')].filter((e) => e.getClientRects().length);
      const rects = kids.map((e) => ({ e, r: e.getBoundingClientRect() }));
      for (const { e, r } of rects) {
        if (r.left < nr.left - 0.5 || r.right > nr.right + 0.5) problems.push(`außerhalb: ${e.className} „${e.textContent.trim().slice(0, 24)}“`);
        if (!e.classList.contains('ah-fact') && e.scrollWidth > e.clientWidth + 1) problems.push(`abgeschnitten: ${e.className} „${e.textContent.trim().slice(0, 24)}“`);
        const lh = parseFloat(getComputedStyle(e).lineHeight) || parseFloat(getComputedStyle(e).fontSize) * 1.3;
        if (!e.classList.contains('tn-hist') && r.height > lh * 2.4) problems.push(`umgebrochen: ${e.className} „${e.textContent.trim().slice(0, 24)}“`);
      }
      const sorted = rects.slice().sort((a, b) => a.r.left - b.r.left);
      for (let i = 1; i < sorted.length; i++) if (sorted[i].r.left < sorted[i - 1].r.right - 0.5) problems.push(`überlappt: „${sorted[i - 1].e.textContent.trim().slice(0, 20)}“ / „${sorted[i].e.textContent.trim().slice(0, 20)}“`);
      // Transfermarkt-Tabelle: sichtbare Zeilen im Rollbereich
      let table = null;
      const tb = document.querySelector('.app-main table.dtable tbody');
      if (tb) {
        let sc = tb.parentElement;
        while (sc && !/(auto|scroll)/.test(getComputedStyle(sc).overflowY)) sc = sc.parentElement;
        const sr = px(sc), th = px(tb.parentElement.querySelector('thead'));
        const top = Math.max(sr.top, th ? th.bottom : sr.top);
        const rows = [...tb.querySelectorAll(':scope > tr')];
        const full = rows.filter((r) => { const b = r.getBoundingClientRect(); return b.top >= top - 0.5 && b.bottom <= sr.bottom + 0.5; }).length;
        table = { h: Math.round(sr.bottom - top), rowH: rows[0] ? Math.round(rows[0].getBoundingClientRect().height * 10) / 10 : 0, rows: full, total: rows.length };
      }
      const firstBox = px(document.querySelector('.app-main .dbox'));
      return {
        navH: Math.round(nr.height * 10) / 10, navTop: Math.round(nr.top), mainTop: Math.round(main.top), firstBox: firstBox ? Math.round(firstBox.top) : null,
        facts: [...nav.querySelectorAll('.ah-fact')].filter((e) => e.getClientRects().length).map((e) => e.textContent.trim()),
        date: nav.querySelector('.tn-date')?.textContent ?? '', problems, table,
        pageScroll: document.documentElement.scrollHeight > window.innerHeight + 1,
      };
    });
    const t = m.table ? ` | Tabelle ${m.table.h} px, Zeile ${m.table.rowH} px, sichtbar ${m.table.rows}/${m.table.total}` : '';
    console.log(`${main} › ${sub}${tab ? ' › ' + tab : ''}: Leiste ${m.navH} px (ab ${m.navTop}), Inhalt ab ${m.mainTop}, 1. Box ab ${m.firstBox}${t}${m.facts.length ? ' | ' + m.facts.join(' · ') : ''}`);
    for (const p of m.problems) errors.push(`${W}×${H} ${main} › ${sub}: ${p}`);
    if (m.pageScroll) errors.push(`${W}×${H} ${main} › ${sub}: Seite scrollt`);
  }
  await page.close();
}
await browser.close();
server.close();
if (errors.length) { console.log('\n' + errors.join('\n')); process.exit(1); }
console.log('\nBereichskopf: keine Überläufe.');
