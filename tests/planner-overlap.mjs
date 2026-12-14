// Stadion-Planer: nichts überlappt (Regel Pascal 14.12.2026) – jeder Schritt, jede Tribüne aufgeklappt, der
// Bildlauf in Stücken bis ganz unten, in den Prüfgrößen 4K/1080p/1366 und allen Sprachen. Prüft Planer-Fenster,
// Kennzahlenleiste oben, Knopfleiste unten und Beschriftungen im Modell gegeneinander (tests/overlap-check.mjs).
//   npm run build && node tests/planner-overlap.mjs [ordner]
//   SAVE=public/saves/test-2030.txt  VIEWS=3840x2160,1920x1080,1366x768  LANGS=de,en,es,fr,pt,it  SHOTS=1
import { chromium } from 'playwright';
import { mkdir, readFile } from 'node:fs/promises';
import { serveDist } from './popup-probe.mjs';
import { overlapIssues } from './overlap-check.mjs';
import { waitStadium } from './stadium3d-click.mjs';

const outDir = process.argv[2] || 'test-output/planner-overlap';
await mkdir(outDir, { recursive: true });
const VIEWS = (process.env.VIEWS || '3840x2160,1920x1080,1366x768').split(',').map((v) => v.split('x').map(Number));
const LANGS = (process.env.LANGS || 'de,en,es,fr,pt,it').split(',');
const ROOTS = '.spl.pln, .sv-kpis, .sv-bar, .sv-pop, .s3d-labels > *';
const { server, url } = serveDist();
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: VIEWS[0][0], height: VIEWS[0][1] } });
const errors = [];
page.on('pageerror', (e) => errors.push(`JS-Fehler: ${e.message}`));
await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
const raw = await readFile(process.env.SAVE || 'public/saves/test-2030.txt', 'utf8');
await page.route(/\/saves\/index\.json$/, (r) => r.fulfill({ contentType: 'application/json', body: JSON.stringify([{ file: 'probe.txt', name: 'Probe', clubName: 'Probe', season: '', gameDate: '', generated: '2099-01-01', note: '' }]) }));
await page.route(/\/saves\/probe\.txt$/, (r) => r.fulfill({ contentType: 'text/plain', body: raw }));
await page.goto(url());
await page.click('text=Spiel laden');
await page.locator('.svb-row', { hasText: 'Probe' }).locator('button:has-text("Laden")').first().click();
await page.waitForSelector('.hd-nav-item', { timeout: 120000 });
await page.waitForTimeout(1500);
for (let i = 0; i < 4 && await page.locator('.bf-continue').count(); i++) { await page.locator('.bf-continue').click(); await page.waitForTimeout(200); }
for (let k = 0; k < 6 && await page.locator('.modal-overlay').count(); k++) {
  const x = page.locator('.modal-close, button:has-text("Schließen"), button:has-text("OK")').first();
  if (await x.isVisible().catch(() => false)) await x.click().catch(() => {}); else break;
  await page.waitForTimeout(300);
}
await page.locator('.hd-nav-item:has-text("Verein")').first().click(); await page.waitForTimeout(250);
await page.locator('.tn-sub-item:has-text("Stadion")').first().click();
await waitStadium(page, 60000).catch(() => errors.push('3D-Modell startet nicht'));
await page.addStyleTag({ content: '.ach-toast, .toast, [class*="toast"] { display: none !important; }' });
await page.locator('.sv-bar .sv-plan-btn').click();
await page.waitForTimeout(300);

const P = '.spl.pln';
let n = 0;
const found = new Map();
async function check(tag) {
  await page.waitForTimeout(120);
  const sc = page.locator(`${P} .spl-scroll`);
  const h = await sc.evaluate((e) => ({ s: e.scrollHeight, c: e.clientHeight }));
  for (let top = 0, k = 0; k <= Math.ceil(h.s / Math.max(1, h.c * 0.6)); k++, top += Math.round(h.c * 0.6)) {
    await sc.evaluate((e, t) => { e.scrollTop = t; }, top);
    await page.waitForTimeout(40);
    for (const i of await overlapIssues(page, ROOTS)) {
      const key = `${tag.replace(/^[^ ]+ [^ ]+ /, '')} · ${i}`;
      if (!found.has(key)) found.set(key, []);
      found.get(key).push(tag.split(' ').slice(0, 2).join(' '));
    }
    if (process.env.SHOTS && k === 0) await page.screenshot({ path: `${outDir}/${String(++n).padStart(3, '0')}_${tag.replace(/[^a-z0-9]+/gi, '_')}.png` });
    if (top >= h.s - h.c) break;
  }
  await sc.evaluate((e) => { e.scrollTop = 0; });
}
async function walk(prefix) {
  const steps = await page.locator(`${P} .pln-steps button`).count();
  for (let i = 0; i < steps; i++) {
    await page.locator(`${P} .pln-steps button`).nth(i).click();
    await page.waitForTimeout(150);
    const stands = await page.locator(`${P} .pln-stand`).count();
    await check(`${prefix} schritt${i + 1}`);
    for (let s = 0; s < stands; s++) {
      const st = page.locator(`${P} .pln-stand`).nth(s);
      const id = await st.getAttribute('data-stand');
      if (!(await st.getAttribute('class')).includes('open')) await st.locator('.pln-stand-head').click();
      await check(`${prefix} schritt${i + 1} ${id}`);
    }
  }
}
for (const lang of LANGS) {
  await page.evaluate(async (l) => { await window.__setLang?.(l); }, lang);
  await page.waitForTimeout(600);
  for (const [w, h] of VIEWS) {
    await page.setViewportSize({ width: w, height: h });
    await page.waitForTimeout(500);
    await walk(`${lang} ${w}`);
  }
}
for (const [k, v] of found) console.log(`${k}   [${[...new Set(v)].join(', ')}]`);
console.log(`${found.size} Funde${errors.length ? '\n' + errors.join('\n') : ''}`);
await browser.close(); server.close();
process.exit(found.size || errors.length ? 1 : 0);
