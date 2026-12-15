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
await waitStadium(page, 240000).catch(() => errors.push('3D-Modell startet nicht'));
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
/** Planer offen halten: ein Sprachwechsel baut die Seite neu auf und schließt ihn. */
async function ensurePlanner() {
  if (!(await page.locator('.sv-bar').count())) {
    await page.locator('.hd-nav-item').nth(7).click().catch(() => {});
    await page.waitForTimeout(300);
  }
  await waitStadium(page, 90000).catch(() => {});
  if (!(await page.locator(P).count())) { await page.locator('.sv-bar .sv-plan-btn').click(); await page.waitForTimeout(400); }
}
async function walk(prefix) {
  await ensurePlanner();
  const steps = await page.locator(`${P} .pln-steps button`).count();
  if (!steps) { errors.push(`${prefix}: Planer nicht offen`); return; }
  for (let i = 0; i < steps; i++) {
    await page.locator(`${P} .pln-steps button`).nth(i).click();
    await page.waitForTimeout(150);
    // Grundriss im Schritt „Tribünen“: jede Tribüne einmal wählen (StandPicker)
    const stands = (await page.locator(`${P} .spk-st`).count()) ? ['main', 'opposite', 'north', 'south', 'corners'] : [];
    await check(`${prefix} schritt${i + 1}`);
    for (const id of stands) {
      if (!(await page.locator(`${P} .pln-sel[data-stand="${id}"]`).count())) await page.locator(`${P} .spk-st[data-stand="${id}"]`).first().click();
      await check(`${prefix} schritt${i + 1} ${id}`);
    }
  }
}
/** Vorher/Nachher-Regler: Südtribüne größer, Regler an, Schilder und Leisten dürfen sich nicht überdecken. */
async function compareCheck(prefix) {
  await page.locator(`${P} .pln-steps button`).nth(1).click();
  if (!(await page.locator(`${P} .pln-sel[data-stand="south"]`).count())) await page.locator(`${P} .spk-st[data-stand="south"]`).first().click();
  const st = page.locator(`${P} .pln-sel`);
  await st.locator('.pt-size button').last().click();
  await page.waitForTimeout(400);
  await page.locator('.sv-bar .sv-compare').click();
  await page.waitForSelector('.s3d-compare img', { timeout: 30000 }).catch(() => errors.push(`${prefix}: Vorher/Nachher zeigt kein Bild`));
  for (const i of await overlapIssues(page, `${ROOTS}, .s3d-cmp-tag`)) { const k = `vorher-nachher · ${i}`; if (!found.has(k)) found.set(k, []); found.get(k).push(prefix); }
  if (process.env.SHOTS) await page.screenshot({ path: `${outDir}/${String(++n).padStart(3, '0')}_${prefix.replace(/[^a-z0-9]+/gi, '_')}_vorher_nachher.png` });
  await page.locator('.sv-bar .sv-compare').click();
  await st.locator('.pln-reset').click().catch(() => {});
  await page.waitForTimeout(300);
}
for (const lang of LANGS) {
  await page.evaluate(async (l) => { await window.__setLang?.(l); }, lang);
  await page.waitForTimeout(600);
  for (const [w, h] of VIEWS) {
    await page.setViewportSize({ width: w, height: h });
    await page.waitForTimeout(500);
    await walk(`${lang} ${w}`);
    await compareCheck(`${lang} ${w}`);
  }
}
for (const [k, v] of found) console.log(`${k}   [${[...new Set(v)].join(', ')}]`);
console.log(`${found.size} Funde${errors.length ? '\n' + errors.join('\n') : ''}`);
await browser.close(); server.close();
process.exit(found.size || errors.length ? 1 : 0);
