// Screenshots Finanzen › Bilanz (gestapelte Balken, Hover, Scrollen) und Finanzen › Kredite
// (Bonität mit Lizenz, ein Antrag mit Laufzeit-Regler, laufende Kredite, Fans, Anteile & Börse),
// Konto als Ziel des Menüpunkts Finanzen, Spielerprofil → Gespräch/Verhandlungstisch – Wunsch Pascal.
//   npm run build && SAVE=public/saves/test-2000.txt node tests/credit-shots.mjs [ordner] [präfix]   (VIEW=1366x768 nur eine Größe)
// Prüft: JS-Fehler, Seiten-Scroll, waagerechtes Scrollen der Bilanz, Tooltip, Box-Überlauf (Text breiter als Box).
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { chromium } from 'playwright';

const outDir = process.argv[2] || 'test-output/credit';
const prefix = process.argv[3] ? process.argv[3] + '_' : '';
await mkdir(outDir, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.json': 'application/json', '.txt': 'text/plain' };
const server = createServer(async (req, res) => {
  let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (path.endsWith('/')) path += 'index.html';
  try { const body = await readFile(join(process.env.DIST || 'dist', path)); res.writeHead(200, { 'Content-Type': TYPES[extname(path)] || 'application/octet-stream' }).end(body); }
  catch { res.writeHead(404).end(); }
}).listen(0);

const raw = await readFile(process.env.SAVE || 'public/saves/test-2000.txt', 'utf8');
const browser = await chromium.launch();
const errors = [];
const VIEWS = process.env.VIEW ? [process.env.VIEW.split('x').map(Number)] : [[1920, 1080], [1366, 768]];
for (const [w, h] of VIEWS) {
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  page.on('pageerror', (e) => errors.push(`${w}: JS-Fehler: ${e.message}`));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  await page.evaluate((r) => { localStorage.clear(); localStorage.setItem('fm1980_save_sim', r); localStorage.setItem('fm1980_saves_index', JSON.stringify(['sim'])); }, raw);
  await page.reload();
  await page.waitForTimeout(2500);
  await page.click('text=Spiel laden');
  await page.waitForTimeout(1000);
  await page.click('.svb-row:has(button:has-text("Löschen")) button:has-text("Laden") >> nth=0');
  await page.waitForTimeout(2500);
  for (let i = 0; i < 3 && await page.locator('.bf-continue').count(); i++) { await page.locator('.bf-continue').click(); await page.waitForTimeout(200); }
  for (let i = 0; i < 3 && await page.locator('.bm-close, button:has-text("Budget bestätigen")').count(); i++) { await page.locator('.bm-close, button:has-text("Budget bestätigen")').first().click().catch(() => {}); await page.waitForTimeout(200); }
  for (let i = 0; i < 3; i++) { await page.keyboard.press('Escape'); await page.waitForTimeout(150); }
  const nav = async (main, sub) => {
    await page.locator(`.hd-nav-item:has-text("${main}")`).first().click();
    await page.waitForTimeout(300);
    if (sub) {
      const it = page.locator('.tn-sub-item:not([data-popup])', { hasText: new RegExp(`^\\s*${sub}\\s*$`) }).first();
      if (!await it.count()) { await page.screenshot({ path: `${outDir}/${prefix}fehlt_${sub}_${w}.png` }); console.log(`${w}: Reiter ${sub} fehlt: ${(await page.locator('.tn-sub-item:not([data-popup])').allInnerTexts()).join(' | ')}`); }
      await it.click({ timeout: 5000 }); await page.waitForTimeout(600);
    }
  };
  const check = async (n) => {
    const r = await page.evaluate(() => {
      const m = document.querySelector('.app-main');
      const out = [];
      for (const b of document.querySelectorAll('.dbox')) {
        const bb = b.getBoundingClientRect();
        for (const el of b.querySelectorAll('.dkv-v, .dkv-k, .dxh-title, .dxh-right, button')) {
          const e = el.getBoundingClientRect();
          if (e.width && (e.right > bb.right + 1 || e.left < bb.left - 1)) out.push(`${(el.textContent || '').slice(0, 40)} ragt aus der Box`);
        }
      }
      return { scroll: m ? m.scrollHeight - m.clientHeight : 0, out };
    });
    if (r.scroll > 2) errors.push(`${w} ${n}: Seite scrollt (${r.scroll}px)`);
    for (const o of r.out.slice(0, 5)) errors.push(`${w} ${n}: ${o}`);
  };
  const shot = async (n) => { await page.waitForTimeout(250); await check(n); await page.screenshot({ path: `${outDir}/${prefix}${n}_${w}.png` }); };

  // Bilanz
  await nav('Finanzen', 'Bilanz');
  const sc = page.locator('.bil-scroll');
  if (!await sc.count()) errors.push(`${w}: Bilanz-Diagramm fehlt`);
  else {
    const s = await sc.evaluate((e) => ({ left: e.scrollLeft, max: e.scrollWidth - e.clientWidth, cols: e.querySelectorAll('.bil-col').length }));
    console.log(`${w} Bilanz: ${s.cols} Saisons, Scroll ${s.left}/${s.max}`);
    if (s.cols > 10 && s.max <= 0) errors.push(`${w}: Bilanz lässt sich nicht scrollen`);
    if (s.max > 0 && Math.abs(s.left - s.max) > 2) errors.push(`${w}: Bilanz steht nicht am Ende`);
    await shot('bilanz');
    const seg = page.locator('.bil-col').nth(Math.max(0, s.cols - 3)).locator('.bil-seg').first();
    const bb = await seg.boundingBox();
    if (bb) { await page.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2); await page.waitForTimeout(200); }
    if (!await page.locator('.bil-tip').count()) errors.push(`${w}: kein Tooltip über dem Balken`);
    await shot('bilanz_hover');
    await page.locator('.bil-col').nth(Math.max(0, s.cols - 3)).click({ position: { x: 5, y: 20 } }).catch(() => {});
    await sc.evaluate((e) => { e.scrollLeft = 0; });
    await page.mouse.move(5, 5);
    await shot('bilanz_alt');
  }
  // Menüpunkt Finanzen öffnet direkt das Konto (Wunsch Pascal: Übersicht entfällt).
  await nav('Finanzen');
  if (!await page.locator('.fin-balance-box').count()) errors.push(`${w}: Finanzen öffnet nicht das Konto`);
  await shot('konto');
  const fixed = page.locator('.seg3 button:has-text("Feste Posten"), button:has-text("Feste Posten")').first();
  if (await fixed.count()) { await fixed.click(); await page.waitForTimeout(200); await shot('konto_fest'); }
  // Kredite
  await nav('Finanzen', 'Kredite');
  await shot('kredite');
  // Ein Antrag: Gutschrift Investitionen, Laufzeit-Regler ganz nach rechts (bis 20/25/30 J.).
  await page.locator('.kr-apply button:has-text("Investitionen")').first().click().catch(() => errors.push(`${w}: Gutschrift Investitionen fehlt`));
  await page.locator('.kr-apply input[aria-label="Laufzeit in Jahren"]').evaluate((e) => {
    const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; set.call(e, e.max); e.dispatchEvent(new Event('input', { bubbles: true }));
  }).catch(() => errors.push(`${w}: Laufzeit-Regler fehlt`));
  await page.waitForTimeout(200);
  console.log(`${w} Laufzeit: ${await page.locator('.kra-term .kra-amt').innerText().catch(() => '?')}`);
  await shot('kredite_lang');
  const apply = page.locator('.kr-apply button:has-text("Kredit beantragen")');
  if (await apply.count() && await apply.isEnabled()) {
    await apply.click(); await page.waitForTimeout(150);
    await page.locator('.kr-apply button.b3-primary').click(); await page.waitForTimeout(400);
    await shot('kredite_aufgenommen');
  } else console.log(`${w}: Kredit nicht möglich (${await page.locator('.kr-warn').first().innerText().catch(() => '?')})`);
  // Spielerprofil → Spielergespräch / Vertrag: Profil schließt, neue Ansicht steht vorn (Wunsch Pascal).
  try {
    await nav('Kader', 'Kader');
    await page.locator('.dtable tbody tr').nth(2).click(); await page.waitForTimeout(500);
    if (!await page.locator('.pp-modal').count()) throw new Error('kein Profil offen');
    await page.locator('.pp3-act2:has-text("Spielergespräch")').click(); await page.waitForTimeout(700);
    if (!await page.locator('.ptk-book').isVisible().catch(() => false)) errors.push(`${w}: Spielergespräch öffnet nicht`);
    if (await page.locator('.pp-modal').count()) errors.push(`${w}: Profil bleibt beim Gespräch offen`);
    await shot('gespraech');
    await page.keyboard.press('Escape'); await page.waitForTimeout(300);
    await page.locator('.dtable tbody tr').nth(2).click(); await page.waitForTimeout(500);
    await page.locator('.pp3-act2:has-text("Vertrag verlängern")').click(); await page.waitForTimeout(900);
    if (!await page.locator('.vt-root').count()) errors.push(`${w}: Verhandlungstisch öffnet nicht`);
    if (await page.locator('.pp-modal').count()) errors.push(`${w}: Profil bleibt beim Verhandlungstisch offen`);
    await page.screenshot({ path: `${outDir}/${prefix}vertrag_${w}.png` });
  } catch (e) { errors.push(`${w} Profil: ${e.message.split('\n')[0]}`); }
  await page.close();
}
await browser.close();
server.close();
console.log(errors.length ? `\n${errors.length} Befunde:\n${errors.join('\n')}` : '\nKeine Befunde.');
process.exit(errors.length ? 1 : 0);
