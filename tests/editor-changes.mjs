// Editor › Übersicht › Änderungen (Wahl Pascal 13.12.2026, Mockup 09/02 „Baum und Vergleich“):
// Tausende Änderungen (ganze Kader umgeschrieben) plus ein umbenannter Startverein.
// Prüft: Baum Spieler › Land › Liga › Verein › Spieler, Zahlen, kein Doppel (1. Liga + Weltdaten),
// Vergleich, Zurücksetzen, keine Verschiebung nach Klick, Ladezeit.
//   node tests/editor-changes.mjs [ausgabeordner]      (Voraussetzung: npm run build)
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { chromium } from 'playwright';
import { goSec } from './editor-nav.mjs';

const outDir = process.argv[2] || 'test-output/editor-changes';
const N = Number(process.env.N || 600); // geänderte Kaderspieler (je 5 Felder)
await mkdir(outDir, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const server = createServer(async (req, res) => {
  let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (path.endsWith('/')) path += 'index.html';
  try { res.writeHead(200, { 'Content-Type': TYPES[extname(path)] || 'application/octet-stream' }).end(await readFile(join('dist', path))); }
  catch { res.writeHead(404).end(); }
}).listen(0);
const base = `http://127.0.0.1:${server.address().port}/`;

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
const page = await ctx.newPage();
const errors = [];
const fail = (m) => { errors.push(m); console.log('  FEHLER: ' + m); };
page.on('pageerror', (e) => fail('JS-Fehler: ' + e.message));
page.on('console', (m) => { if (m.type() === 'error' && !/fonts\.|Failed to load resource/.test(m.text())) fail('Konsole: ' + m.text()); });
await page.goto(base + 'editor/');
await page.waitForSelector('.ed-nav-item');

// 1) Startverein in „Vereine“ umbenennen (spiegelt sich in die Weltdaten) – soll nur einmal zählen.
await goSec(page, 'clubs');
const nameField = page.locator('.ed-clubcard .ed-field:has(> .ed-label:text-is("Name")) input').last();
await nameField.fill('Testhausen Blau');
await page.waitForTimeout(900);

// 2) Viele Kaderspieler direkt in der Arbeitskopie ändern (wie ein großer Import).
const changed = await page.evaluate(async (n) => {
  const db = await new Promise((ok, no) => { const r = indexedDB.open('fm1975-editor', 1); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  const get = () => new Promise((ok) => { const r = db.transaction('work').objectStore('work').get('current'); r.onsuccess = () => ok(r.result); });
  const ds = await get();
  const squad = (ds.legendsV2 ?? []).filter((l) => l.squad);
  let k = 0;
  for (const l of squad.slice(0, n)) { l.lastName += 'son'; l.potential = Math.min(99, l.potential + 3); l.height = (l.height ?? 180) + 1; l.foot = l.foot === 'left' ? 'right' : 'left'; l.stars = 5; k++; }
  await new Promise((ok) => { const t = db.transaction('work', 'readwrite'); t.objectStore('work').put(ds, 'current'); t.oncomplete = ok; });
  return k;
}, N);
await page.reload();
await page.waitForSelector('.ed-nav-item');
const t0 = Date.now();
await goSec(page, 'changes');
await page.waitForSelector('.ed-chg-tree .ed-tree-row');
const ms = Date.now() - t0;
console.log(`Änderungen geöffnet in ${ms} ms (${changed} Kaderspieler geändert)`);
if (ms > 8000) fail(`Änderungen laden zu langsam: ${ms} ms`);

const total = await page.locator('.ed-chg-tree .ed-box-r').innerText();
console.log('Kopf:', total);
const tops = await page.locator('.ed-chg-tree .ed-tree-row[data-chg]').allInnerTexts();
console.log('Bereiche:', tops.map((t) => t.replace(/\s+/g, ' ')).join(' | '));

// Kein Doppel: der umbenannte Verein darf nur einmal mit „Testhausen Blau“ vorkommen.
const clubsTop = page.locator('.ed-tree-row[data-chg="clubs"]');
if (!(await clubsTop.count())) fail('Bereich „Vereine“ fehlt');
else {
  await clubsTop.click();
  await page.waitForTimeout(200);
  const cmp = (await page.locator('.ed-changes tbody').innerText());
  const hits = (await page.locator(".ed-changes tbody td.ed-chg-new").allInnerTexts()).filter((t) => t.includes("Testhausen Blau")).length;
  if (hits !== 1) fail(`Umbenennung erscheint ${hits}× statt 1× im Vergleich`);
  const treeTxt = await page.locator('.ed-chg-tree .ed-box-b').innerText();
  if (/Weltdaten/.test(treeTxt)) fail('Baum zeigt den gespiegelten Verein zusätzlich unter „Weltdaten“');
}

// Spieler-Baum: Land › Liga › Verein › Spieler.
const pl = page.locator('.ed-tree-row[data-chg="squadPlayers"]');
if (changed && !(await pl.count())) fail('Bereich „Kaderspieler“ fehlt');
else if (changed) {
  await pl.click();
  await page.waitForTimeout(200);
  const box = await page.locator('.ed-chg-tree').boundingBox();
  // Bis zum ersten Spieler aufklappen (jeweils erstes Kind).
  for (let d = 1; d <= 4; d++) {
    const row = page.locator(`.ed-tree-row[data-depth="${d}"]`).first();
    if (!(await row.count())) break;
    await row.click();
    await page.waitForTimeout(150);
  }
  const box2 = await page.locator('.ed-chg-tree').boundingBox();
  if (Math.abs(box.height - box2.height) > 1 || Math.abs(box.width - box2.width) > 1) fail('Baum-Box ändert ihre Größe nach Klick');
  const head = await page.locator('.ed-chg-head').innerText();
  console.log('Kopf rechts:', head.replace(/\s+/g, ' '));
  const rows = await page.locator('.ed-changes tbody tr').count();
  if (rows < 3) fail(`Vergleich zeigt nur ${rows} Felder für einen Spieler`);
  const crumbs = await page.locator('.ed-chg-head .ed-box-r').innerText();
  if (crumbs.split('›').length < 3) fail(`Pfad über dem Spieler zu flach: „${crumbs}“`);
  await page.screenshot({ path: `${outDir}/02-baum-und-vergleich.png` });
  // Eintrag zurücksetzen
  const before = await page.locator('.ed-chg-tree .ed-box-r').innerText();
  await page.locator('[data-act="chg-revert-node"]').click();
  await page.waitForTimeout(400);
  const after = await page.locator('.ed-chg-tree .ed-box-r').innerText();
  const num = (s) => Number(s.replace(/\D/g, ''));
  if (!(num(after) < num(before))) fail(`Zurücksetzen ändert die Zahl nicht (${before} → ${after})`);
}

await browser.close();
server.close();
if (errors.length) { console.log(`\n${errors.length} Fehler`); process.exit(1); }
console.log('\nOK: Editor › Änderungen');
