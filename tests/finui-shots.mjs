// Screenshots der Finanz-Seiten Bilanz, Konto, Kredite, Budget (Wunsch Pascal: Achsen mit geraden
// Schritten, Zahlen über den Bilanz-Balken, „läuft“ nicht unter dem Scrollbalken, Kreditantrag,
// Aufteilung, Konto schon ohne Verlauf gefüllt).
//   npm run build && SAVE=public/saves/test-2020.txt node tests/finui-shots.mjs [ordner] [präfix]   (VIEW=1366x768 nur eine Größe)
// Prüft: JS-Fehler, Seiten-Scroll, Text ragt aus der Box, abgeschnittene Achsenbeschriftung,
// Bilanz-Beschriftung unter dem Scrollbalken, überlappende Balkenzahlen.
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { chromium } from 'playwright';
import { startNewGame } from './newgame-flow.mjs';

const outDir = process.argv[2] || 'test-output/finui';
const prefix = process.argv[3] ? process.argv[3] + '_' : '';
await mkdir(outDir, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.json': 'application/json', '.txt': 'text/plain', '.woff2': 'font/woff2' };
const server = createServer(async (req, res) => {
  let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (path.endsWith('/')) path += 'index.html';
  try { const body = await readFile(join(process.env.DIST || 'dist', path)); res.writeHead(200, { 'Content-Type': TYPES[extname(path)] || 'application/octet-stream' }).end(body); }
  catch { res.writeHead(404).end(); }
}).listen(0);

// NEW=1 = neues Spiel (Konto ohne Verlauf), `YEAR=…` Startjahr; sonst Spielstand `SAVE=…`.
const NEW = process.env.NEW === '1';
const raw = NEW ? '' : await readFile(process.env.SAVE || 'public/saves/test-2020.txt', 'utf8');
const browser = await chromium.launch();
const errors = [];
const VIEWS = process.env.VIEW ? [process.env.VIEW.split('x').map(Number)] : [[1920, 1080], [1366, 768]];
const PAGES = (process.env.PAGES || 'Bilanz,Konto,Kredite,Budget').split(',');
for (const [w, h] of VIEWS) {
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  page.on('pageerror', (e) => errors.push(`${w}: JS-Fehler: ${e.message}`));
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  if (NEW) {
    await page.evaluate(() => localStorage.clear());
    await page.reload(); await page.waitForTimeout(2000);
    await startNewGame(page, { year: process.env.YEAR ? Number(process.env.YEAR) : undefined });
    await page.waitForTimeout(1500);
  } else {
    await page.evaluate((r) => { localStorage.clear(); localStorage.setItem('fm1980_save_sim', r); localStorage.setItem('fm1980_saves_index', JSON.stringify(['sim'])); }, raw);
    await page.reload();
    await page.waitForTimeout(2500);
    await page.click('text=Spiel laden');
    await page.waitForTimeout(1000);
    await page.click('.svb-row:has(button:has-text("Löschen")) button:has-text("Laden") >> nth=0');
    await page.waitForTimeout(2500);
  }
  for (let i = 0; i < 3 && await page.locator('.bf-continue').count(); i++) { await page.locator('.bf-continue').click(); await page.waitForTimeout(200); }
  for (let i = 0; i < 3 && await page.locator('.bm-close, button:has-text("Budget bestätigen")').count(); i++) { await page.locator('.bm-close, button:has-text("Budget bestätigen")').first().click().catch(() => {}); await page.waitForTimeout(200); }
  for (let i = 0; i < 3; i++) { await page.keyboard.press('Escape'); await page.waitForTimeout(150); }
  const nav = async (main, sub) => {
    await page.locator(`.hd-nav-item:has-text("${main}")`).first().click();
    await page.waitForTimeout(300);
    const it = page.locator('.tn-sub-item:not([data-popup])', { hasText: new RegExp(`^\\s*${sub}\\s*$`) }).first();
    await it.click({ timeout: 5000 }); await page.waitForTimeout(700);
  };
  const check = async (n) => {
    const r = await page.evaluate(() => {
      const m = document.querySelector('.app-main');
      const out = [];
      for (const b of document.querySelectorAll('.dbox')) {
        const bb = b.getBoundingClientRect();
        for (const el of b.querySelectorAll('.dkv-v, .dkv-k, .dxh-title, .dxh-right, button, .kr-tile, .bud-row-v, .ko-tile')) {
          const e = el.getBoundingClientRect();
          if (e.width && (e.right > bb.right + 1 || e.left < bb.left - 1 || e.bottom > bb.bottom + 1)) out.push(`${(el.textContent || '').slice(0, 40)} ragt aus der Box`);
        }
      }
      // Achsenbeschriftung in SVG: links nicht abgeschnitten
      for (const t of document.querySelectorAll('.bil-tick, .fx-tick')) {
        const svg = t.closest('svg').getBoundingClientRect(), e = t.getBoundingClientRect();
        if (e.left < svg.left - 0.5) out.push(`Achse abgeschnitten: ${t.textContent}`);
      }
      // Bilanz: Beschriftung unter dem Scrollbalken?
      const sc = document.querySelector('.bil-scroll');
      if (sc) {
        const vis = sc.getBoundingClientRect().top + sc.clientHeight;
        for (const t of sc.querySelectorAll('.bil-label')) if (t.getBoundingClientRect().bottom > vis + 0.5) out.push(`Bilanz: „${t.textContent}“ unter dem Scrollbalken`);
        const tops = [...sc.querySelectorAll('.bil-col')].map((c) => [...c.querySelectorAll('.bil-top')].map((x) => x.getBoundingClientRect()));
        for (const l of tops) if (l.length === 2 && l[0].right > l[1].left + 0.5 && !(l[0].bottom < l[1].top || l[1].bottom < l[0].top)) out.push('Bilanz: Balkenzahlen überlappen');
      }
      return { scroll: m ? m.scrollHeight - m.clientHeight : 0, out: [...new Set(out)] };
    });
    if (r.scroll > 2) errors.push(`${w} ${n}: Seite scrollt (${r.scroll}px)`);
    for (const o of r.out.slice(0, 6)) errors.push(`${w} ${n}: ${o}`);
  };
  const shot = async (n) => { await page.waitForTimeout(300); await check(n); await page.screenshot({ path: `${outDir}/${prefix}${n}_${w}.png` }); };
  for (const p of PAGES) { await nav('Finanzen', p); await shot(p.toLowerCase()); }
  await page.close();
}
await browser.close();
server.close();
console.log(errors.length ? `\n${errors.length} Befunde:\n${errors.join('\n')}` : '\nKeine Befunde.');
process.exit(errors.length ? 1 : 0);
