// Screenshots Trikots (Trikot-Studio im Spiel, Wunsch Pascal): Vereinsprofil › Verein (Heim/Auswärts),
// Vereins-Editor (Reiter Heimtrikot/Auswärtstrikot/Wappen, Vorlage, Muster, Schalter, Regler, Zufällig),
// Sponsoring-Trikot mit Brustfläche. Prüft: Trikots gezeichnet (Canvas nicht leer), Überlauf/abgeschnittene
// Texte, feste Fenstergröße beim Bedienen, keine Kapselformen (Radius ≤ 8 px), JS-Fehler.
//   npm run build && node tests/kits-shots.mjs [ordner]   (SAVE=…, VIEW=1366x768, PREFIX=…, GALLERY=1 = alle Vorlagen einzeln)
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { chromium } from 'playwright';
import { pickOption } from './select3.mjs';

const outDir = process.argv[2] || 'test-output/kits';
await mkdir(outDir, { recursive: true });
const [vw, vh] = (process.env.VIEW || '1920x1080').split('x').map(Number);
const pre = (process.env.PREFIX || '') + `${vw}_`;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.json': 'application/json', '.txt': 'text/plain', '.wav': 'audio/wav' };
const server = createServer(async (req, res) => {
  let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (path.endsWith('/')) path += 'index.html';
  try { res.writeHead(200, { 'Content-Type': TYPES[extname(path)] || 'application/octet-stream' }).end(await readFile(join('dist', path))); }
  catch { res.writeHead(404).end(); }
}).listen(0);
const browser = await chromium.launch({ ignoreDefaultArgs: ['--hide-scrollbars'], args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: vw, height: vh } });
const errors = [];
page.on('pageerror', (e) => errors.push('JS-Fehler: ' + e.message));
page.on('console', (m) => { if (m.type() === 'warning' && /Trikot/.test(m.text())) errors.push('Konsole: ' + m.text()); });
await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
await page.goto(`http://127.0.0.1:${server.address().port}/`);
const raw = await readFile(process.env.SAVE || 'public/saves/test-2020.txt', 'utf8');
await page.evaluate((r) => { localStorage.setItem('fm1980_save_sim', r); localStorage.setItem('fm1980_saves_index', JSON.stringify(['sim'])); }, raw);
await page.reload();
await page.click('text=Spiel laden');
await page.click('.svb-row:has(button:has-text("Löschen")) button:has-text("Laden") >> nth=0');
await page.waitForTimeout(1500);
for (let i = 0; i < 3 && await page.locator('.bf-continue').count(); i++) { await page.locator('.bf-continue').click(); await page.waitForTimeout(200); }
for (let k = 0; k < 6 && await page.locator('.modal-overlay').count(); k++) {
  const x = page.locator('.modal-close, button:has-text("Schließen"), button:has-text("OK")').first();
  if (await x.isVisible().catch(() => false)) await x.click().catch(() => {}); else break;
  await page.waitForTimeout(300);
}

/** Anteil gezeichneter Pixel je Trikot-Canvas im Bereich (0 = leer). */
async function painted(sel) {
  return page.evaluate((s) => [...document.querySelectorAll(`${s} .kt-img canvas`)].map((c) => {
    const x = c.getContext('2d'); if (!x || !c.width) return 0;
    const d = x.getImageData(0, 0, c.width, c.height).data;
    let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 0) n++;
    return Math.round((n / (d.length / 4)) * 100) / 100;
  }), sel);
}

async function check(name, root) {
  await page.waitForTimeout(350);
  const r = await page.evaluate((rs) => {
    const out = [];
    const se = document.scrollingElement;
    if (se.scrollHeight > se.clientHeight + 1) out.push('Seite scrollt');
    const rootEl = document.querySelector(rs);
    if (!rootEl) return ['Bereich fehlt: ' + rs];
    const rb = rootEl.getBoundingClientRect();
    for (const el of rootEl.querySelectorAll('*')) {
      const b = el.getBoundingClientRect();
      if (!b.width || el.closest('.sel3-pop')) continue;
      if (!el.parentElement?.closest('.kt-dsgn') && (b.right > rb.right + 1 || b.left < rb.left - 1 || b.bottom > rb.bottom + 1)) out.push(`außerhalb: ${el.className || el.tagName}`);
      const cs = getComputedStyle(el);
      if (el.matches('[class^="kt-"], [class*=" kt-"], [class^="ce-"], [class*=" ce-"]') && parseFloat(cs.borderTopLeftRadius) > 8) out.push(`Radius ${cs.borderTopLeftRadius}: ${el.className}`);
      if (el.children.length === 0 && el.textContent?.trim() && el.scrollWidth > el.clientWidth + 1 && cs.overflow !== 'visible') out.push(`abgeschnitten: ${el.className} „${el.textContent.trim().slice(0, 40)}“`);
    }
    return [...new Set(out)].slice(0, 12);
  }, root);
  const pix = await painted(root);
  if (pix.some((p) => p < 0.05)) r.push(`Trikot leer (${pix.join(', ')})`);
  await page.screenshot({ path: `${outDir}/${pre}${name}.png` });
  console.log(`${name}: ${r.length ? r.join(' | ') : 'ok'}  · Trikots ${pix.length} (Fläche ${pix.join('/')})`);
  if (r.length) errors.push(`${name}: ${r.join(' | ')}`);
}
const sizeOf = async (sel) => page.locator(sel).boundingBox();

// 1) Vereinsprofil eines Gegners › Verein
await page.locator('.hd-nav-item:has-text("Wettbewerbe")').click(); await page.waitForTimeout(250);
await page.locator('.tn-sub-item:has-text("Liga")').first().click(); await page.waitForTimeout(300);
await page.locator('.cmp-table tbody tr:not(.me) .club-link').first().click();
await page.waitForSelector('.cmx-modal');
await page.locator('.cmx-tabs .tab', { hasText: /^Verein$/ }).click();
await check('01_profil_verein', '.cmx-kits');
await page.screenshot({ path: `${outDir}/${pre}01_profil_ganz.png` });
await page.locator('.cmx-modal > .mx-head > .modal-close').click({ timeout: 2000 }).catch(() => page.keyboard.press('Escape')); await page.waitForTimeout(250);

// 2) Vereins-Editor
await page.locator('.hd-nav-item:has-text("Verein")').first().click(); await page.waitForTimeout(400);
await page.locator('.vd-kits-btn, button:has-text("Trikots & Wappen gestalten")').first().click();
await page.waitForSelector('.ce-modal');
await page.waitForTimeout(600);
const box0 = await sizeOf('.ce-modal');
await check('02_editor_heim', '.ce-modal');
// Vorlage 4 (Schulterkeile), dann Muster/Schalter/Regler
await page.locator('.kt-tpl').nth(3).click();
await check('03_editor_vorlage', '.ce-modal');
// Muster aller Epochen (Haken „Nur Muster der Epoche anzeigen“ heraus), dann wieder nur die Epoche
await page.locator('[data-act="kit-only-era"]').click(); await page.waitForTimeout(400);
if (await page.locator('.kt-dhead').count() < 6) errors.push('Editor: Muster anderer Epochen fehlen');
await check('03b_editor_alle_epochen', '.ce-modal');
await page.locator('.kt-dsgn').evaluate((e) => { e.scrollTop = e.scrollHeight / 2; }); await page.waitForTimeout(300);
await check('03c_editor_alle_epochen_mitte', '.ce-modal');
await page.locator('[data-act="kit-only-era"]').click(); await page.waitForTimeout(300);
await pickOption(page, page.locator('.kt-col .sel3').first(), { label: 'Diagonalstreifen' });
await page.locator('.kt-check:has-text("Muster nur auf dem Rumpf")').click();
const sl = page.locator('.kt-slider input').first();
await sl.evaluate((e) => { const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; set.call(e, '9'); e.dispatchEvent(new Event('input', { bubbles: true })); });
await check('04_editor_muster', '.ce-modal');
await page.locator('.kt-sec:has-text("Form") ~ .kt-field .sel3').first().click(); await page.waitForTimeout(200);
await page.screenshot({ path: `${outDir}/${pre}05_editor_musterliste.png` });
await page.keyboard.press('Escape'); await page.waitForTimeout(150);
await page.locator('.kt-actions button:has-text("Zufällig")').click();
await check('06_editor_zufall', '.ce-modal');
await page.locator('.ce-tabs button', { hasText: 'Auswärtstrikot' }).click();
await check('07_editor_auswaerts', '.ce-modal');
await page.locator('.ce-tabs button', { hasText: 'Wappen' }).click();
await check('08_editor_wappen', '.ce-modal');
const box1 = await sizeOf('.ce-modal');
if (box0 && box1 && (Math.abs(box0.width - box1.width) > 1 || Math.abs(box0.height - box1.height) > 1)) errors.push('Editor: Fenstergröße ändert sich');

if (process.env.GALLERY) {
  await page.locator('.ce-tabs button', { hasText: 'Heimtrikot' }).click(); await page.waitForTimeout(300);
  const n = await page.locator('.kt-tpl').count();
  for (let i = 0; i < n; i++) {
    await page.locator('.kt-tpl').nth(i).click(); await page.waitForTimeout(250);
    await page.locator('.kt-stage').screenshot({ path: `${outDir}/gal_${String(i + 1).padStart(2, '0')}.png` });
  }
}
await page.locator('.ce-modal .modal-close').click(); await page.waitForTimeout(250);

// 3) Sponsoring
await page.locator('.hd-nav-item:has-text("Finanzen")').click(); await page.waitForTimeout(250);
await page.locator('.tn-sub-item:has-text("Sponsoring")').first().click(); await page.waitForTimeout(800);
await check('09_sponsoring', '.sp3-jersey');

await browser.close();
server.close();
console.log(errors.length ? errors.join('\n') : `Trikot-Screenshots (${vw}×${vh}) ohne Fehler`);
process.exit(errors.length ? 1 : 0);
