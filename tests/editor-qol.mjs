// Oberflächentest der Editor-Komfortfunktionen (Wunsch Pascal: QoL für Modder):
// Rückgängig/Wiederholen, globale Suche mit Sprung, Änderungen gegenüber dem
// Standard (mit Zurücksetzen), CSV-Export/-Import, Mehrfachbearbeitung,
// Duplizieren, Sprung von Prüffehlern zum Eintrag.
//   node tests/editor-qol.mjs [ausgabeordner]      (Voraussetzung: npm run build)
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { chromium } from 'playwright';
import { pickOption } from './select3.mjs';
import { goSec } from './editor-nav.mjs';

const outDir = process.argv[2] || 'test-output/editor-qol';
await mkdir(outDir, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml' };
const server = createServer(async (req, res) => {
  let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (path.endsWith('/')) path += 'index.html';
  try { res.writeHead(200, { 'Content-Type': TYPES[extname(path)] || 'application/octet-stream' }).end(await readFile(join('dist', path))); }
  catch { res.writeHead(404).end(); }
}).listen(0);
const base = `http://127.0.0.1:${server.address().port}/`;

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1600, height: 950 }, acceptDownloads: true });
const page = await ctx.newPage();
const errors = [];
const fail = (m) => { errors.push(m); console.log('  FEHLER: ' + m); };
page.on('pageerror', (e) => fail('JS-Fehler: ' + e.message));
page.on('console', (m) => { if (m.type() === 'error' && !/fonts\.|Failed to load resource/.test(m.text())) fail('Konsole: ' + m.text()); });
await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
await page.goto(base + 'editor/');
await page.waitForSelector('.ed-nav-item');
const nav = async (s) => { await goSec(page, s); await page.waitForTimeout(150); };
const rows = () => page.locator('.ed-content .ed-table tbody tr');
const search = async (q) => {
  await page.fill('[data-act="global-search"]', q);
  await page.waitForTimeout(350);
  await page.press('[data-act="global-search"]', 'Enter');
  await page.waitForTimeout(500);
};
const activeSec = () => page.locator('.ed-nav-item.on').getAttribute('data-sec');

// 1) Rückgängig / Wiederholen
await nav('clubs');
// Vereine (Umbau 12/2026): Liste nur lesen, Name in der Karteikarte rechts.
const cardField = (label) => page.locator(`.ed-clubcard .ed-field:has(> .ed-label:text-is("${label}")) input`).last();
const cell = () => cardField('Name');
const orig = await cell().inputValue();
await cell().fill('Undohausen');
await page.waitForTimeout(700);
await page.click('[data-act="undo"]');
await page.waitForTimeout(200);
if (await cell().inputValue() !== orig) fail(`Rückgängig: Name ist „${await cell().inputValue()}“ statt „${orig}“`);
await page.click('[data-act="redo"]');
await page.waitForTimeout(200);
if (await cell().inputValue() !== 'Undohausen') fail('Wiederholen stellt die Änderung nicht her');
await page.click('.ed-head h1');
await page.keyboard.press('Control+z');
await page.waitForTimeout(200);
if (await cell().inputValue() !== orig) fail('Strg+Z wirkt nicht');
await page.keyboard.press('Control+y');
await page.waitForTimeout(200);

// 2) Änderungen gegenüber dem Standard
await nav('changes');
const chg = page.locator('.ed-changes tbody tr');
if (!(await chg.count())) fail('Änderungen: keine Zeile trotz Umbenennung');
else if (!(await chg.allInnerTexts()).join(' ').includes('Undohausen')) fail(`Änderungen: erste Zeile ohne neuen Namen: ${await chg.first().innerText()}`);
await page.screenshot({ path: `${outDir}/changes.png` });
await page.locator('[data-act="chg-open"]').first().click();
await page.waitForTimeout(500);
if (await activeSec() !== 'clubs') fail('Änderungen › Zeigen springt nicht zu „Vereine“');
await nav('changes');
await page.locator('[data-act="chg-revert"]').first().click();
await page.waitForTimeout(200);
if (await chg.count()) fail(`Zurücksetzen: noch ${await chg.count()} Änderung(en): ${(await chg.allInnerTexts()).join(" / ")}`);

// 3) Globale Suche: Legende und Auslandsverein
await nav('legends');
await rows().nth(9).click();
const lname = (await rows().nth(9).locator('.ed-nm-t').innerText()).trim().split(' ').pop();
await nav('general');
await search(lname);
if (await activeSec() !== 'legends') fail(`Suche „${lname}“ landet in ${await activeSec()}`);
else if (!(await page.locator('.ed-content tr.sel').count()) || !(await page.locator('.ed-content tr.sel').innerText().catch(() => '')).length) fail('Suche: Legenden-Zeile nicht ausgewählt');
const selName = (await page.locator('.ed-content tr.sel .ed-nm-t').innerText().catch(() => '')).trim().split(' ').pop();
if (selName !== lname) fail(`Suche: ausgewählt „${selName}“ statt „${lname}“`);
await page.screenshot({ path: `${outDir}/search-legend.png` });

await nav('world');
await page.click('tr[data-cc="eng"]');
await page.waitForTimeout(200);
const wid = await page.locator('.ed-sl[data-tier="t1"] .ed-sl-it').nth(4).getAttribute('data-id');
await nav('general');
await page.fill('[data-act="global-search"]', wid);
await page.waitForTimeout(350);
await page.screenshot({ path: `${outDir}/search-results.png` });
await page.press('[data-act="global-search"]', 'Enter');
await page.waitForTimeout(600);
if (await activeSec() !== 'clubs') fail(`Suche „${wid}“ landet in ${await activeSec()}`);
const ccSel = await page.locator('[data-act="club-country"]').getAttribute('data-value').catch(() => '');
if (ccSel !== 'eng') fail(`Suche: Land ${ccSel} statt eng`);
if (!(await page.locator(`.ed-content tr[data-rowid="${wid}"].sel`).count())) fail('Suche: Auslandsverein nicht ausgewählt');

// 4) Amateur-Pool je Land: CSV-Export/-Import (englische Spalten), Orte hinzufügen, Massen-Löschen, Rückgängig
await nav('pool');
const towns = () => page.locator('.ed-plcard tr[data-town]');
const n0 = await towns().count();
const [dl] = await Promise.all([page.waitForEvent('download'), page.click('[data-act="csv-export"]')]);
const csv = (await readFile(await dl.path(), 'utf8')).replace(/^\uFEFF/, '');
const lines = csv.trim().split(/\r?\n/);
if (lines[0] !== 'town;region') fail(`CSV-Kopf: ${lines[0]}`);
if (lines.length !== n0 + 1) fail(`CSV: ${lines.length - 1} Zeilen statt ${n0}`);
const [t1] = lines[1].split(';');
const edited = [lines[0], `${t1};northeast`, 'Testheim;south', 'Fehlstadt;mond'].join('\n');
const [fc] = await Promise.all([page.waitForEvent('filechooser'), page.click('[data-act="csv-import"]')]);
await fc.setFiles({ name: 'pool.csv', mimeType: 'text/csv', buffer: Buffer.from(edited) });
await page.waitForTimeout(300);
const note = await page.locator('.ed-plcard .ed-note').innerText().catch(() => '');
if (!/1 geändert, 2 neu/.test(note) || !/ungültig/.test(note)) fail(`CSV-Import-Meldung: ${note}`);
if (await towns().count() !== n0 + 2) fail(`CSV-Import: ${await towns().count()} statt ${n0 + 2} Orte`);
await page.screenshot({ path: `${outDir}/csv-import.png` });
// Spanien: zwei Orte eintragen, drei markieren und löschen, Rückgängig
await page.click('.ed-rec-list tr[data-cc="esp"]');
await page.waitForTimeout(200);
const e0 = await towns().count();
await page.fill('[data-act="pl-add-input"]', 'Villa Prueba, Pueblo Nuevo');
await page.click('[data-act="pl-add"]');
await page.waitForTimeout(650);
if (await towns().count() !== e0 + 2) fail(`Orte hinzufügen: ${await towns().count()} statt ${e0 + 2}`);
if (!(await page.locator('.ed-plcard tr[data-town="Pueblo Nuevo"]').count())) fail('Neuer Ort fehlt');
await towns().nth(0).locator('.ed-mk').click();
await towns().nth(2).locator('.ed-mk').click({ modifiers: ['Shift'] });
if (await page.locator('.ed-plcard tr.marked').count() !== 3) fail('Pool: Umschalt-Klick markiert nicht 3 Orte');
await page.click('[data-act="bulk-delete"]');
await page.click('[data-act="bulk-delete-ok"]');
await page.waitForTimeout(650);
if (await towns().count() !== e0 - 1) fail(`Massen-Löschen: ${await towns().count()} statt ${e0 - 1}`);
await page.click('.ed-head h1');
await page.keyboard.press('Control+z');
await page.waitForTimeout(300);
if (await towns().count() !== e0 + 2) fail(`Rückgängig: ${await towns().count()} statt ${e0 + 2} (vorher ${e0})`);
await page.screenshot({ path: `${outDir}/pool-esp.png` });

// 5) Europa-Karte (Niveau, Entwicklung) und Ligasystem je Land
await nav('europe');
const euRows = page.locator('.ed-eu-list tbody tr[data-key]');
if (await euRows.count() < 10) fail(`Europa: nur ${await euRows.count()} Zeilen`);
const euKey = await euRows.nth(2).getAttribute('data-key');
await euRows.nth(2).click();
const baseIn = page.locator('.ed-eucard [data-act="eu-base"]');
const b0 = +(await baseIn.inputValue());
await baseIn.fill(String(b0 + 3));
await baseIn.press('Tab');
await page.waitForTimeout(150);
const b1 = +(await page.locator(`.ed-eu-list tr[data-key="${euKey}"] td.num`).first().innerText());
if (b1 !== b0 + 3) fail(`Europa: Niveau ${b0} → Liste ${b1}`);
const tr0 = await page.locator('.ed-eucard tr[data-year]').count();
await page.click('[data-act="eu-trend-add"]');
if (await page.locator('.ed-eucard tr[data-year]').count() !== tr0 + 1) fail('Europa: Entwicklung nicht ergänzt');
await page.screenshot({ path: `${outDir}/europe-country.png` });
if (await euRows.count() < 40) fail(`Europa: nur ${await euRows.count()} Länder statt aller Weltdaten-Länder`);
await page.locator('.ed-eu-list tr[data-key="Deutschland"]').click();
if (await page.locator('.ed-eucard [data-act="eu-ec-0"]').count() !== 1) fail('Europa: Deutschland ohne Starter in der Karte');
const deIn = page.locator('.ed-eucard [data-act="eu-base"]');
await deIn.fill('70'); await deIn.press('Tab'); await page.waitForTimeout(150);
if (+(await page.locator('.ed-eu-list tr[data-key="Deutschland"] td.num').first().innerText()) !== 70) fail('Europa: Niveau Deutschland nicht übernommen');
await page.screenshot({ path: `${outDir}/europe.png` });

// Ligasystem & Reformen: Land wählbar (Wunsch Pascal), alle Länder gleich
await nav('leagues');
const lgRows = page.locator('.ed-lg-list tbody tr[data-cc]');
if (await lgRows.count() < 100) fail(`Ligasystem: nur ${await lgRows.count()} Länder`);
await page.locator('.ed-lg-list tr[data-cc="ger"]').click();
if (await page.locator('.ed-lgcard [data-act="lg-reform"]').count() < 4) fail('Ligasystem: Reformen Deutschlands fehlen');
await page.locator('.ed-lg-list tr[data-cc="eng"]').click();
const era0 = await page.locator('.ed-lg-eras tbody tr').count();
if (era0 < 3) fail(`Ligasystem England: ${era0} Zeiträume`);
if (await page.locator('.ed-lgcard .ed-lg-periods tbody tr').count() < 3) fail('Ligasystem England: Zeiträume Ebene 1/2 fehlen');
const g3 = page.locator('.ed-lg-eras tbody tr').first().locator('input[type=number]').nth(1);
await g3.fill('3'); await g3.press('Tab'); await page.waitForTimeout(150);
if (!(await page.locator('.ed-lg-list tr[data-cc="eng"] .ed-tag').count())) fail('Ligasystem: Änderung nicht markiert');
await page.click('[data-act="lg-era-add"]');
if (await page.locator('.ed-lg-eras tbody tr').count() !== era0 + 1) fail('Ligasystem: Zeitraum nicht angelegt');
await page.screenshot({ path: `${outDir}/leagues-eng.png` });
await page.click('[data-act="lg-era-reset"]');
if (await page.locator('.ed-lg-eras tbody tr').count() !== era0) fail('Ligasystem: Zurücksetzen ohne Wirkung');
await page.locator('.ed-lg-list tr[data-cc="svn"]').click();
if (await page.locator('.ed-lg-sizes tbody tr').count() < 1) fail('Ligasystem Slowenien: Größen der 1. Liga fehlen');
await page.locator('.ed-lg-list tr[data-cc="ger"]').click();
await page.screenshot({ path: `${outDir}/leagues-ger.png` });

// Namen › Herkünfte als Liste + Karte: Kopie anlegen, umbenennen (Mischung zieht mit), Namen ändern, löschen.
await nav('names');
const orRows = page.locator('.ed-or-list tbody tr');
const or0 = await orRows.count();
if (or0 < 10) fail(`Herkünfte: nur ${or0} Zeilen`);
await page.locator('.ed-or-list tr[data-key="ger"]').click();
if (await page.locator('.ed-or-samples span').count() !== 8) fail('Herkünfte: keine Beispielnamen');
if (await page.locator('.ed-orcard [data-act="or-delete"]').isEnabled()) fail('Herkünfte: verwendete Herkunft ist löschbar');
await page.screenshot({ path: `${outDir}/names-origins.png` });
await page.click('.ed-orcard [data-act="or-copy"]');
await page.waitForTimeout(150);
if (await orRows.count() !== or0 + 1) fail('Herkünfte: Kopie fehlt');
await page.locator('.ed-orcard [data-act="or-id"]').fill('testherkunft');
await page.locator('.ed-orcard [data-act="or-last"]').click();
await page.locator('.ed-orcard [data-act="or-last"]').fill('Alpha, Beta\nBeta, Gamma');
await page.locator('.ed-orcard [data-act="or-first"]').click();
await page.waitForTimeout(150);
if (!(await page.locator('.ed-or-list tr.sel[data-key="testherkunft"]').count())) fail('Herkünfte: Umbenennen ohne Wirkung');
const lastN = await page.locator('.ed-or-list tr.sel td').nth(3).innerText();
if (lastN.trim() !== '3') fail(`Herkünfte: Nachnamen nicht übernommen (${lastN})`);
await page.click('.ed-orcard [data-act="or-delete"]');
await page.waitForTimeout(150);
if (await orRows.count() !== or0) fail('Herkünfte: Löschen ohne Wirkung');

await nav('timeline');
const tl0 = await rows().count();
const tid = await rows().first().getAttribute('data-rowid');
await rows().first().click();
await page.click('.ed-rpcard [data-act="rp-dup"]');
await page.waitForTimeout(150);
const tid2 = await page.locator('.ed-content tr[data-rowid].sel').getAttribute('data-rowid');
if (await rows().count() !== tl0 + 1) fail('Duplizieren: keine neue Zeile');
if (tid2 !== `${tid.replace(/-\d+$/, '')}-2`) fail(`Duplizieren: neue ID „${tid2}“ (aus „${tid}“)`);
await page.locator('.ed-rpcard .ed-field', { hasText: 'Titel' }).locator('input').fill('Testregel Kopie');
await page.waitForTimeout(100);
if (!(await page.locator('.ed-content tr.sel', { hasText: 'Testregel Kopie' }).count())) fail('Chronik: Titel nicht in der Liste');
await page.screenshot({ path: `${outDir}/timeline.png` });
await page.click('.ed-rpcard [data-act="rp-del"]');
await page.waitForTimeout(150);
if (await rows().count() !== tl0) fail('Chronik: Löschen ohne Wirkung');
await nav('economy');
const an0 = await page.locator('.ed-st-tab').first().locator('tbody tr').count();
await page.locator('.ed-series').first().locator('[data-act="st-add"]').click();
if (await page.locator('.ed-st-tab').first().locator('tbody tr').count() !== an0 + 1) fail('Wirtschaft: Eintrag nicht angehängt');
await page.screenshot({ path: `${outDir}/rules-economy.png` });
// Spitzenablösen je Land: Reiter, England eingetragen, Land hinzufügen.
await page.click('[data-act="fee-tab-land"]');
if (!(await page.locator('.ed-fee-land tr[data-cc="eng"]').count())) fail('Spitzenablösen je Land: England fehlt');
const fl0 = await page.locator('.ed-fee-land tbody tr').count();
await pickOption(page, page.locator('[data-act="fee-land-add"]'), 'mlt');
if (await page.locator('.ed-fee-land tbody tr').count() !== fl0 + 1) fail('Spitzenablösen je Land: Land nicht hinzugefügt');
await page.screenshot({ path: `${outDir}/rules-economy-land.png` });
for (const s of ['staff', 'marketing', 'facilities', 'history']) { await nav(s); await page.screenshot({ path: `${outDir}/rules-${s}.png` }); }

// 6) Prüffehler → Sprung zum Eintrag
await nav('clubs');
const brokenId = await rows().nth(3).getAttribute('data-rowid');
await rows().nth(3).click();
await cardField('Name').fill('');
await page.waitForTimeout(150);
await nav('legends');
await page.click('.ed-tools >> text=Prüfen');
await page.waitForTimeout(200);
const issue = page.locator(`[data-act="issue-jump"]:has-text("„${brokenId}“ hat keinen Namen")`).first();
if (!(await issue.count())) fail('Prüfen meldet den Verein ohne Namen nicht');
else {
  await issue.click();
  await page.waitForTimeout(600);
  if (await activeSec() !== 'clubs') fail('Prüffehler springt nicht zu „Vereine“');
  if (!(await page.locator(`.ed-content tr[data-rowid="${brokenId}"].sel`).count())) fail('Prüffehler: Zeile nicht ausgewählt');
  await page.screenshot({ path: `${outDir}/issue-jump.png` });
}
await page.click('[data-act="undo"]');
await page.waitForTimeout(200);

// 7) Umbenannter Verein erscheint überall mit neuem Namen (Wunsch Pascal): Startverein-Auswahl der
//    Starspieler, Vorschlagsliste aller Vereins-IDs, Startvereine ↔ Weltdaten in beide Richtungen.
{
  // Vereinsauswahl mit Wappen (Starspieler › Person › Startverein): Name des Eintrags `id` nach Suche `q`
  const pickerName = async (id, q) => {
    await page.locator('.ed-legend .ed-ctab[data-tab="person"]').click();
    await page.locator('[data-act="legend-club"]').click();
    await page.locator('.ed-cpk-q').fill(q);
    await page.waitForTimeout(150);
    const n = await page.locator(`.ed-cpk-it[data-id="${id}"] .ed-cpk-n`).first().textContent().catch(() => '');
    await page.keyboard.press('Escape');
    return n ?? '';
  };
  const optText = (list, id) => page.locator(`datalist#${list} option[value="${id}"]`).first().textContent().catch(() => '');
  const pickClub = async (id) => { await page.locator(`.ed-content tr[data-rowid="${id}"]`).click(); await page.waitForTimeout(150); };
  await nav('clubs');
  await pickOption(page, page.locator('[data-act="club-country"]'), 'ger');
  await pickOption(page, page.locator('[data-act="club-year"]'), '1975');
  await page.waitForTimeout(200);
  await pickClub('mgl');
  await cardField('Name').fill('Gladbach Neuname');
  await page.waitForTimeout(400);
  await nav('legends');
  await rows().first().click();
  await page.waitForTimeout(200);
  let t = await pickerName('mgl', 'Gladbach');
  if (!t.includes('Gladbach Neuname')) fail(`Startverein-Auswahl zeigt nach Umbenennung „${t}“`);
  t = await optText('ed-club-ids', 'mgl');
  if (t !== 'Gladbach Neuname') fail(`Vereins-ID-Liste zeigt nach Umbenennung „${t}“`);
  // Startverein und Weltdaten bleiben gleich: Saison 2000 zeigt denselben Namen, eine Änderung an einem
  // anderen Feld dreht ihn nicht zurück.
  await nav('clubs');
  await pickOption(page, page.locator('[data-act="club-year"]'), '2000');
  await page.waitForTimeout(200);
  if (!(await page.locator('.ed-content tr[data-rowid="fra"]').count())) fail('Vereine 2000: Verein fra fehlt');
  else {
    await pickClub('fra');
    await cardField('Name').fill('Frankfurt Neuname');
    await cardField('Stadt').fill('Frankfurt am Main');
    await page.waitForTimeout(300);
    const v = await page.locator('.ed-content tr[data-rowid="fra"] .ed-nm-t').innerText();
    if (v !== 'Frankfurt Neuname') fail(`Vereinsliste nach Umbenennung: „${v}“`);
    await nav('legends');
    await rows().first().click();
    await page.waitForTimeout(200);
    t = await pickerName('fra', 'Frankfurt');
    if (!t.includes('Frankfurt Neuname')) fail(`Startverein-Auswahl nach Umbenennung: „${t}“`);
    await page.screenshot({ path: `${outDir}/rename-star-club.png` });
  }
}

await browser.close();
server.close();
if (errors.length) { console.log('FEHLER:\n' + errors.join('\n')); process.exit(1); }
console.log('Editor-Komfort-Test bestanden.');
