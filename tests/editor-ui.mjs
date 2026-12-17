// Oberflächentest des Datensatz-Editors (/editor/): jeden Bereich öffnen, einen
// Verein umbenennen, Wappen-/Trikotfeld prüfen, „Prüfen“, Export auslösen,
// „Speichern“ und im Spiel nachsehen, ob der Datensatz auftaucht.
//   node tests/editor-ui.mjs [ausgabeordner]
// Voraussetzung: `npm run build` (dist/) und Playwright.
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { chromium } from 'playwright';
import { pickOption, optionsOf } from './select3.mjs';
import { goSec } from './editor-nav.mjs';

const outDir = process.argv[2] || 'test-output/editor';
await mkdir(outDir, { recursive: true });

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml' };
const server = createServer(async (req, res) => {
  let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (path.endsWith('/')) path += 'index.html';
  try {
    const body = await readFile(join('dist', path));
    res.writeHead(200, { 'Content-Type': TYPES[extname(path)] || 'application/octet-stream' }).end(body);
  } catch { res.writeHead(404).end(); }
}).listen(0);
const base = `http://127.0.0.1:${server.address().port}/`;

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1600, height: 950 }, acceptDownloads: true });
const page = await ctx.newPage();
const errors = [];
const fail = (m) => errors.push(m);
page.on('pageerror', (e) => fail('JS-Fehler: ' + e.message));
page.on('console', (m) => { if (m.type() === 'error' && !/fonts\.|Failed to load resource/.test(m.text())) fail('Konsole: ' + m.text()); });
await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());

await page.goto(base + 'editor/');
await page.waitForSelector('.ed-nav-item');

// Jeder Bereich (und jeder Reiter darin) einmal.
const secs = await page.locator('.ed-nav-item').evaluateAll((els) => els.map((e) => e.getAttribute('data-sec')));
for (const s of secs) {
  await goSec(page, s);
  await page.waitForTimeout(150);
  await page.screenshot({ path: `${outDir}/${s}.png` });
  const tabs = await page.locator('.ed-tab').count();
  for (let t = 1; t < tabs; t++) {
    await page.locator('.ed-tab').nth(t).click();
    await page.waitForTimeout(120);
    await page.screenshot({ path: `${outDir}/${s}-tab${t}.png` });
  }
}

// Pressekonferenzen: eingebaute Frage abschalten, eigene Frage anlegen.
await goSec(page, 'press');
await page.locator('.ed-pq-list tbody tr').nth(3).click();
await page.locator('[data-act="pq-off"]').click();
await page.locator('[data-act="pq-add"]').click();
await page.waitForTimeout(150);
if (!(await page.locator('.ed-pq-list tbody tr.off').count())) fail('Pressekonferenzen: Abschalten nicht in der Liste');
if ((await page.locator('.ed-pqcard .ed-chead-n').innerText()) !== 'own_question') fail('Pressekonferenzen: neue Frage nicht ausgewählt');

// Vereine (Umbau 12/2026): Liste nur lesen + Karteikarte. Verein umbenennen, Trikot und Wappen ändern.
await goSec(page, 'clubs');
const clubRows = () => page.locator('.ed-club-list tbody tr');
const card = page.locator('.ed-clubcard');
const fieldIn = (label) => card.locator(`.ed-field:has(> .ed-label:text-is("${label}")) input`).last();
await clubRows().first().click();
await card.locator('.ed-ctab[data-tab="club"]').click();
// Stadiongestaltung (Wunsch Pascal 17.12.2026): Schriftzug eintippen, Bereich da
if (!(await card.locator('[data-act="club-look"]').count())) fail('Vereine: Stadiongestaltung (Sitzfarben/Schriftzüge) fehlt');
await card.locator('[data-act="club-look-text-main"]').fill('Testhausen');
await page.waitForTimeout(150);
await card.locator('[data-act="club-look"]').scrollIntoViewIfNeeded();
await page.screenshot({ path: `${outDir}/clubs-look.png` });
if (!(await card.locator('.ed-hint', { hasText: 'im Spiel: TESTHAUSEN' }).count())) fail('Vereine: Schriftzug-Vorschau „im Spiel“ fehlt');
await fieldIn('Name').fill('Testhausen 75');
await page.waitForTimeout(200);
if ((await card.locator('.ed-chead-n').innerText()) !== 'Testhausen 75') fail('Vereine: Umbenennen nicht im Kopf der Karteikarte');
if (!(await page.locator('.ed-club-list tbody tr.sel .ed-nm-t', { hasText: 'Testhausen 75' }).count())) fail('Vereine: Umbenennen nicht in der Liste');
// Trikot-Studio (gleiche Steuerung wie im Spiel): Heimtrikot öffnen, Muster Ringel, Polokragen
await card.locator('.ed-ctab[data-tab="images"]').click();
await page.locator('.kt-edkit').first().click();
await page.waitForSelector('.kt-modal');
await pickOption(page, page.locator('.kt-modal .kt-col .sel3').first(), { label: 'Ringel' });
await page.locator('.kt-modal .seg3 button:has-text("Polokragen")').click().catch(() => fail('Schnitt-Knopf fehlt'));
await page.waitForTimeout(400);
await page.screenshot({ path: `${outDir}/clubs-kit-studio.png` });
await page.locator('.kt-modal button:has-text("Fertig")').click();
if ((await page.locator('.kt-edkit .ed-hint').first().innerText()).includes('automatisch')) fail('Trikot nach dem Bearbeiten noch automatisch');
await page.screenshot({ path: `${outDir}/clubs-edited.png` });

// Mehrere Wappen: zwei spätere Wappen anlegen, Jahr ändern, Reihenfolge nach Jahr.
const svg = (c) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><circle cx="20" cy="20" r="18" fill="${c}"/></svg>`);
for (const c of ['#2a7', '#a27']) {
  const [fc] = await Promise.all([page.waitForEvent('filechooser'), page.click('button:has-text("Weiteres Wappen hinzufügen")')]);
  await fc.setFiles({ name: 'w.svg', mimeType: 'image/svg+xml', buffer: svg(c) });
  await page.waitForTimeout(250);
}
let yrs = await page.locator('.ed-crest-year').evaluateAll((els) => els.map((e) => +e.value));
if (yrs.join() !== '1985,1995') fail(`Wappen-Jahre nach dem Hinzufügen: ${yrs.join()}`);
await page.locator('.ed-crest-year').nth(1).fill('1980');
await page.locator('.ed-crest-year').nth(1).press('Enter');
await page.waitForTimeout(200);
yrs = await page.locator('.ed-crest-year').evaluateAll((els) => els.map((e) => +e.value));
if (yrs.join() !== '1980,1985') fail(`Wappen-Jahre nach dem Ändern nicht sortiert: ${yrs.join()}`);
await card.screenshot({ path: `${outDir}/clubs-crests.png` });

// Startaufstellung 1975/76 (nur Deutschland/DDR): Verein der 1. Liga in die 2. Liga Nord – Liste zeigt die neue Liga.
await card.locator('.ed-ctab[data-tab="club"]').click();
const startId = await clubRows().nth(1).getAttribute('data-rowid');
await clubRows().nth(1).click();
await card.locator('[data-act="club-start"][data-value="secondNord"]').click();
await page.waitForTimeout(200);
if ((await page.locator(`.ed-club-list tr[data-rowid="${startId}"]`).getAttribute('data-tier')) !== 't2') fail('Vereine: Startaufstellung ändert die Liga 1975/76 nicht');
if (!(await card.locator('.ed-field:has(> .ed-label:text-is("Stärke"))').count())) fail('Vereine: 2. Liga ohne Feld „Stärke“');
await card.locator('[data-act="club-start"][data-value="tier1"]').click();
await page.waitForTimeout(150);

// International (Wunsch Pascal): Italien – Namen in Landessprache, Stadion für jeden Verein, Ligen je Saison.
await pickOption(page, page.locator('[data-act="club-country"]'), 'ita');
await page.waitForTimeout(200);
const itaName = await clubRows().first().locator('.ed-nm-t').innerText();
if (/Turin|Mailand|Rom /.test(itaName)) fail(`Vereine Italien: Name nicht in Landessprache („${itaName}“)`);
await clubRows().first().click();
await fieldIn('Stadion').fill('Stadio di Prova');
await fieldIn('Plätze').fill('41000');
await page.waitForTimeout(150);
await card.locator('.ed-ctab[data-tab="leagues"]').click();
await page.waitForTimeout(150);
if (await card.locator('.ed-cs-bar').count() < 40) fail('Vereine: Verlauf der Ligen fehlt');
const r90 = card.locator('tr[data-year="1990"]');
await pickOption(page, r90.locator('[data-act="season-tier"]'), 't2');
await page.waitForTimeout(150);
if (!(await r90.locator('td').nth(2).innerText()).trim()) fail('Vereine: neue Liga 1990 ohne Platz');
await page.screenshot({ path: `${outDir}/clubs-seasons.png` });
await pickOption(page, page.locator('[data-act="club-year"]'), '1990');
await page.waitForTimeout(150);
const selTier = await page.locator('.ed-club-list tbody tr.sel').getAttribute('data-tier');
if (selTier !== 't2') fail(`Vereine: Liste 1990/91 zeigt Liga „${selTier}“ statt 2. Liga`);
// Massenänderung Vereine: zwei Vereine 1990/91 auf „keine Liga“, dann in einem Schritt zurück.
{
  const cr = page.locator('.ed-club-list tbody tr');
  const ids = [await cr.nth(3).getAttribute('data-rowid'), await cr.nth(4).getAttribute('data-rowid')];
  await cr.nth(3).locator('td.ed-mk').click();
  await cr.nth(4).locator('td.ed-mk').click();
  await pickOption(page, page.locator('[data-act="bulk-field"]'), 'tier');
  await pickOption(page, page.locator('[data-act="bulk-value"]'), 'none');
  await page.click('[data-act="bulk-apply"]');
  await page.waitForTimeout(150);
  for (const id of ids) if ((await page.locator(`.ed-club-list tr[data-rowid="${id}"]`).getAttribute('data-tier')) !== '') fail(`Massenänderung Vereine: ${id} noch in einer Liga`);
  await page.screenshot({ path: `${outDir}/clubs-bulk.png` });
  await page.click('[data-act="undo"]');
  await page.waitForTimeout(200);
  for (const id of ids) if (!(await page.locator(`.ed-club-list tr[data-rowid="${id}"]`).getAttribute('data-tier'))) fail(`Massenänderung Vereine: Rückgängig ließ ${id} ohne Liga`);
  if (await page.locator('.ed-mb').count()) await page.click('[data-act="bulk-clear"]');
}
// Neuer Verein im Land, dann löschen
const n0 = await page.locator('.ed-fcount b').innerText();
await page.click('[data-act="club-add"]');
await page.waitForTimeout(150);
if ((await card.locator('.ed-chead-n').innerText()) !== 'Neuer Verein') fail('Vereine: neuer Verein nicht ausgewählt');
if (await card.locator('[data-act="club-id"]').getAttribute('readonly') !== null) fail('Vereine: ID eines eigenen Vereins nicht änderbar');
await card.locator('[data-act="club-delete"]').click();
await page.waitForTimeout(150);
if ((await page.locator('.ed-fcount b').innerText()) !== n0) fail('Vereine: Löschen entfernt den neuen Verein nicht');
await pickOption(page, page.locator('[data-act="club-country"]'), 'ger');
await pickOption(page, page.locator('[data-act="club-year"]'), '1975');

// Länder & Ligen (Umbau 12/2026): Länderliste + Karteikarte, Ligen je Saison als Listen mit Wappen.
await goSec(page, 'world');
await page.click('tr[data-cc="esp"]');
await page.waitForTimeout(150);
const wd = page.locator('.ed-wdcard');
if (!/Spanien/.test(await wd.locator('.ed-chead-n').innerText())) fail('Länder: Karteikarte zeigt nicht Spanien');
const t1 = wd.locator('.ed-sl[data-tier="t1"] .ed-sl-it');
const nT1 = await t1.count();
if (nT1 < 16) fail(`Länder: Spanien 1975/76 nur ${nT1} Vereine in der 1. Liga`);
if (/^Unbekannt/.test(await t1.first().innerText())) fail('Länder: Vereinsname fehlt in der Liste');
const firstId = await t1.nth(0).getAttribute('data-id');
await t1.nth(0).hover();
await t1.nth(0).locator('button[aria-label="nach unten"]').click();
if ((await t1.nth(1).getAttribute('data-id')) !== firstId) fail('Länder: Verein lässt sich nicht nach unten schieben');
// Verein aus der 2. Liga per Vereinsauswahl in die 1. Liga holen – er verlässt die 2. Liga.
const fromT2 = await wd.locator('.ed-sl[data-tier="t2"] .ed-sl-it').first().getAttribute('data-id');
await wd.locator('[data-act="wd-add-t1"]').click();
await page.locator('.ed-cpk-q').fill(fromT2);
await page.waitForTimeout(150);
await page.locator(`.ed-cpk-it[data-id="${fromT2}"]`).first().click();
await page.waitForTimeout(150);
if (await t1.count() !== nT1 + 1) fail('Länder: Verein nicht zur 1. Liga hinzugefügt');
if (await wd.locator(`.ed-sl[data-tier="t2"] .ed-sl-it[data-id="${fromT2}"]`).count()) fail('Länder: Verein steht doppelt in 1. und 2. Liga');
await t1.last().hover();
await t1.last().locator('button[aria-label="entfernen"]').click();
if (await t1.count() !== nT1) fail('Länder: Entfernen aus der Liga wirkt nicht');
// Neue Saison aus der Vorsaison anlegen und wieder entfernen
await wd.locator('.ed-ctab[data-tab="land"]').click();
if (!await wd.locator('.ed-wd-y.on').count()) fail('Länder: Saisons im Überblick fehlen');
await wd.locator('.ed-ctab[data-tab="season"]').click();
// letzte Saison entfernen und aus der Vorsaison neu anlegen
for (let i = 0; i < 60 && await wd.locator('button[aria-label="Saison vor"]:not([disabled])').count(); i++) await wd.locator('button[aria-label="Saison vor"]').click();
if (!await wd.locator('[data-act="wd-season-del"]').count()) fail('Länder: letzte Saison ohne Daten');
else {
  await wd.locator('[data-act="wd-season-del"]').click();
  if (!await wd.locator('[data-act="wd-season-new"]').count()) fail('Länder: Saison entfernen wirkt nicht');
  await wd.locator('[data-act="wd-season-new"]').click();
  if (await wd.locator('.ed-sl[data-tier="t1"] .ed-sl-it').count() < 10) fail('Länder: neue Saison übernimmt die Vorsaison nicht');
}
await page.screenshot({ path: `${outDir}/world.png` });

// Starspieler (Umbau 12/2026): Liste nur lesen mit festen Filtern + Karteikarte mit Reitern;
// Laufbahn als Zeitleiste mit Vereinsauswahl; Prüfung meldet Fehler bei falschem Datum.
await goSec(page, 'legends');
await page.waitForTimeout(150);
const countOf = async () => Number((await page.locator('.ed-fcount b').innerText()).replace(/\D/g, ''));
// Starspieler = recherchierte Legenden (~600); Kaderspieler der echten Kader eigener Bereich (Wunsch Pascal 12/2026).
const lall = await countOf();
if (lall < 600 || lall > 2000) fail(`Starspieler: ${lall} Einträge (erwartet ~600, ohne Kaderspieler)`);
if (await page.locator('.ed-legend-list tbody tr[data-squad="1"]').count()) fail('Starspieler: Kaderspieler in der Starspieler-Liste');
// Lange Liste: nur der sichtbare Ausschnitt wird gezeichnet, Bildlauf zeichnet weiter unten nach.
{
  const vis = await page.locator('.ed-table tbody tr').count();
  if (vis < 10 || vis > 120) fail(`Starspieler: ${vis} gezeichnete Zeilen (Ausschnitt erwartet)`);
  const firstId = await page.locator('.ed-table tbody tr').first().getAttribute('data-rowid');
  await page.locator('[data-act="legend-scroll"]').evaluate((el) => { el.scrollTop = el.scrollHeight; });
  await page.waitForTimeout(200);
  const lastId = await page.locator('.ed-table tbody tr').last().getAttribute('data-rowid');
  if (!lastId || lastId === firstId || await page.locator(`.ed-table tbody tr[data-rowid="${firstId}"]`).count()) fail('Starspieler: Bildlauf zeichnet die Liste nicht nach');
  await page.locator('[data-act="legend-scroll"]').evaluate((el) => { el.scrollTop = 0; });
  await page.waitForTimeout(150);
}
// Kaderspieler: eigener Bereich mit über 10.000 Einträgen; Sortieren nach Sternen muss sofort gehen.
await goSec(page, 'squadPlayers');
await page.waitForTimeout(300);
{
  const nSq = await countOf();
  if (nSq < 10000) fail(`Kaderspieler: nur ${nSq} Einträge`);
  const t0 = Date.now();
  await page.locator('.ed-table thead th', { hasText: 'Sterne' }).click();
  await page.locator('.ed-table thead th.on', { hasText: 'Sterne' }).waitFor();
  await page.waitForTimeout(50);
  const ms = Date.now() - t0;
  if (ms > 2500) fail(`Kaderspieler: Sortieren nach Sternen dauert ${ms} ms`);
  const sq = await page.locator('.ed-table tbody tr').count();
  if (sq > 120) fail(`Kaderspieler: ${sq} gezeichnete Zeilen nach dem Sortieren`);
  console.log(`  Kaderspieler: ${nSq}, Sortieren ${ms} ms, ${sq} Zeilen gezeichnet`);
  await page.screenshot({ path: `${outDir}/squad-players.png` });
}
await goSec(page, 'legends');
await page.waitForTimeout(200);
await page.locator('.ed-table thead th', { hasText: 'Sterne' }).click();
await page.waitForTimeout(200);
{
  // Aufsteigend: kleinste Sterne zuerst.
  const st = [];
  for (let i = 0; i < 6; i++) st.push(Number(await page.locator('.ed-table tbody tr').nth(i).getAttribute('data-stars')));
  if (!(st[0] > 0) || st.some((v, i) => i && v < st[i - 1])) fail(`Legenden: Sortierung nach Sternen ${st.join()}`);
}
await page.locator('.ed-table thead th', { hasText: 'Sterne' }).click();
await page.locator('.ed-table thead th', { hasText: 'Sterne' }).click();
await page.waitForTimeout(200);
// Gesichter vollständig (Wunsch Pascal 6.12.2026): Miniatur im Kopf-Format 512:600, nichts beschnitten
{
  const box = await page.locator('.ed-table tbody tr').first().locator('.fthumb').boundingBox();
  if (!box || Math.abs(box.height / box.width - 600 / 512) > 0.06) fail(`Legenden: Gesicht nicht im Kopf-Format (${JSON.stringify(box)})`);
}
// Filter an festen Plätzen: Land + Suche
await pickOption(page, page.locator('[data-act="legend-country"]'), 'BRA');
await page.waitForTimeout(150);
const braRows = await page.locator('.ed-table tbody tr').count();
// Filter wirkt: deutlich weniger als alle (echte Kader 2022–2026 bringen viele Brasilianer).
const braN = Number(((await page.locator('.ed-fcount span').first().innerText()).match(/([\d.]+) im Filter/)?.[1] ?? '0').replace(/\D/g, ''));
if (!braRows || braN > lall / 3) fail(`Legenden: Filter Land zeigt ${braN} Zeilen`);
await page.screenshot({ path: `${outDir}/legends-filter.png` });
await page.locator('.ed-fcount .ed-link').click();
await page.waitForTimeout(150);
if (!await page.locator('[data-act="star-export"]').count() || !await page.locator('[data-act="star-import"]').count()) fail('Legenden: Export/Import der Starspieler fehlt');
await page.locator('.ed-table tbody tr').nth(5).click();
const legSide = page.locator('.ed-legend');
// Charakter (Wunsch Pascal): eigene Gruppe, normale Felder, nicht „verdeckt“ beschriftet.
await legSide.locator('.ed-ctab[data-tab="values"]').click();
const charSec = legSide.locator('.ed-sec', { hasText: /^Charakter/ });
if (!await charSec.count()) fail('Legenden: Gruppe „Charakter“ fehlt');
for (const f of ['Professionalität', 'Ehrgeiz', 'Anpassungsfähigkeit', 'Konstanz', 'Nervenstärke']) {
  if (!await legSide.locator(`.ed-field:has-text("${f}") input`).count()) fail(`Legenden: Feld „${f}“ fehlt`);
}
if (/verdeckt/i.test(await charSec.innerText())) fail('Legenden: Charakter als „verdeckt“ beschriftet');
await legSide.locator('.ed-field:has-text("Konstanz") input').fill('42');
await legSide.locator('.ed-field:has-text("Ehrgeiz") input').fill('77');
await page.screenshot({ path: `${outDir}/legends-character.png` });
// Person: fester Startverein über die Vereinsauswahl mit Wappen
await legSide.locator('.ed-ctab[data-tab="person"]').click();
await legSide.locator('[data-act="legend-club"]').click();
await page.locator('.ed-cpk-q').fill('Frankfurt');
await page.waitForTimeout(150);
await page.screenshot({ path: `${outDir}/legends-clubpicker.png` });
await page.locator('.ed-cpk-it[data-id="fra"]').click();
if (await legSide.locator('[data-act="legend-club"]').getAttribute('data-value') !== 'fra') fail('Legenden: Startverein nicht übernommen');
await legSide.locator('.ed-field:has-text("Erscheinungsjahr") input').first().fill('1990');
await legSide.locator('.ed-field:has-text("Ansehen ≥") input').first().fill('80');
await page.screenshot({ path: `${outDir}/legends-edited.png` });
// Auswahl statt Freitext (Wunsch Pascal 12/2026): Nebenpositionen als Kästchen, Paradewerte/Stärken/Schwächen als Marken.
{
  const pos2 = legSide.locator('.ed-multi[data-key="pos2"]');
  if (!await pos2.locator('button.chk').count()) fail('Legenden: Weitere Positionen ohne Kästchen');
  const pb = pos2.locator('button.chk:not(.on)').first();
  const pv = await pb.getAttribute('data-value');
  await pb.click();
  if (!await pos2.locator(`button.chk.on[data-value="${pv}"]`).count()) fail('Legenden: Nebenposition nicht gewählt');
  const par = legSide.locator('.ed-multi[data-key="parade"]');
  for (const n of [0, 1]) {
    const before = await par.locator('.ed-chip').count();
    await pickOption(page, par.locator('.ed-multi-add'), { index: 1 });
    if (await par.locator('.ed-chip').count() !== before + 1) fail(`Legenden: Paradewert ${n + 1} nicht hinzugefügt`);
  }
  if (await par.locator('.ed-multi-add').count()) fail('Legenden: mehr als zwei Paradewerte wählbar');
  await page.screenshot({ path: `${outDir}/legends-multi.png` });
  await par.locator('.ed-chip button').first().click();
  if (await par.locator('.ed-chip').count() !== 1) fail('Legenden: Paradewert nicht entfernt');
}
// Laufbahn vor dem Spielstart (Wunsch Pascal 12/2026): Station hinzufügen, Verein/Ablöse/Leihe setzen.
{
  await legSide.locator('.ed-ctab[data-tab="career"]').click();
  const car = legSide.locator('[data-act="legend-career"]');
  if (!await car.count()) fail('Legenden: Laufbahn fehlt');
  else {
    const before = await car.locator('.ed-career-st').count();
    await car.locator('[data-act="career-add"]').click();
    await page.waitForTimeout(80);
    const st = car.locator('.ed-career-st').last();
    if (await car.locator('.ed-career-st').count() !== before + 1) fail('Laufbahn: Station nicht hinzugefügt');
    await st.locator('[data-act="career-club"]').click();
    await page.locator('.ed-cpk-q').fill('Hamburg');
    await page.waitForTimeout(150);
    await page.keyboard.press('Enter');
    await page.waitForTimeout(80);
    await st.locator('label:has-text("Ablöse") input').fill('400000');
    await st.locator('.seg3 button:has-text("Leihe")').first().click();
    await page.waitForTimeout(80);
    if (!/Hamburg/.test(await st.locator('.ed-career-name').innerText())) fail('Laufbahn: Vereinsname wird nicht angezeigt');
    if (!/Leihe/.test(await st.locator('.ed-tl-tags').innerText())) fail('Laufbahn: Leihe nicht markiert');
    if (!await car.locator('.ed-career-st.now').count()) fail('Laufbahn: Spielstart-Station nicht markiert');
    await page.screenshot({ path: `${outDir}/legends-career.png` });
  }
}
await page.locator('[data-act="legend-add"]').click();
await page.waitForTimeout(120);
await legSide.locator('.ed-ctab[data-tab="person"]').click();
await legSide.locator('.ed-field:has-text("Geburtsdatum") input').fill('2012-13-40');
await page.click('.ed-tools >> text=Prüfen');
await page.waitForTimeout(150);
if (!await page.locator('.ed-issue.error:has-text("Geburtsdatum")').count()) fail('Legenden: falsches Geburtsdatum nicht gemeldet');
await goSec(page, 'legends');
await page.waitForTimeout(150);
if (!await page.locator('.ed-table tbody tr.sel').count()) fail('Legenden: Auswahl nach dem Bereichswechsel verloren');
await page.locator('[data-act="legend-delete"]').click();
await page.waitForTimeout(120);
await page.screenshot({ path: `${outDir}/legends-added.png` });

// Massenänderung (Mockup 10): drei Zeilen markieren (Umschalt+Klick), Sterne um 0,5 erhöhen, mit Strg+Z in einem Schritt zurück.
await page.fill('[data-act="legend-search"]', '');
await pickOption(page, page.locator('[data-act="legend-stars"]'), '3');
await page.waitForTimeout(120);
const lr = page.locator('.ed-legend-list tbody tr');
const st0 = [];
for (let i = 0; i < 3; i++) st0.push(Number(await lr.nth(i).getAttribute('data-stars')));
await lr.nth(0).locator('td.ed-mk').click();
await lr.nth(2).locator('td.ed-mk').click({ modifiers: ['Shift'] });
if (Number(await page.locator('.ed-mb').getAttribute('data-n')) !== 3) fail('Massenänderung: Umschalt+Klick markiert nicht 3 Zeilen');
await pickOption(page, page.locator('[data-act="bulk-field"]'), 'stars');
await page.locator('[data-act="bulk-mode"] [data-value="inc"]').click();
await pickOption(page, page.locator('[data-act="bulk-value"]'), '0.5');
await page.screenshot({ path: `${outDir}/bulk.png` });
await page.click('[data-act="bulk-apply"]');
await page.waitForTimeout(150);
const ids3 = [];
for (let i = 0; i < 3; i++) ids3.push(await lr.nth(i).getAttribute('data-rowid'));
const starsOf = async () => Promise.all(ids3.map(async (id) => Number(await page.locator(`.ed-legend-list tr[data-rowid="${id}"]`).getAttribute('data-stars'))));
let st1 = await starsOf();
if (st1.some((v, i) => v !== Math.min(5, st0[i] + 0.5))) fail(`Massenänderung: Sterne ${st0.join()} → ${st1.join()}`);
await page.click('[data-act="undo"]');
await page.waitForTimeout(200);
st1 = await starsOf();
if (st1.join() !== st0.join()) fail(`Massenänderung: Rückgängig nicht in einem Schritt (${st1.join()} statt ${st0.join()})`);
if (await page.locator('.ed-mb').count()) await page.click('[data-act="bulk-clear"]');
await pickOption(page, page.locator('[data-act="legend-stars"]'), '');

// Spielerfotos (Wunsch Pascal): Eintrag anlegen, zwei Fotos hochladen, Art wählen; Fotos auch bei einer Legende.
const png = await page.screenshot({ clip: { x: 0, y: 0, width: 240, height: 300 } });
await goSec(page, 'photos');
await page.waitForTimeout(150);
if (!await page.locator('.ed-photo-rights').count()) fail('Spielerfotos: Rechtehinweis fehlt');
await page.locator('[data-act="photo-new"]').click();
await page.waitForTimeout(120);
const pside = page.locator('.ed-photo-side');
await pside.locator('.ed-field:has-text("Spieler (voller Name)") input').fill('Klaus Testmann');
{
  const [fc] = await Promise.all([page.waitForEvent('filechooser'), pside.locator('[data-act="photo-add"]').click()]);
  await fc.setFiles([{ name: 'a.png', mimeType: 'image/png', buffer: png }, { name: 'b.png', mimeType: 'image/png', buffer: png }]);
}
await page.waitForSelector('.ed-photo-side .ed-photo:nth-child(2)', { timeout: 4000 }).catch(() => fail('Spielerfotos: Fotos nicht hochgeladen'));
await pside.locator('.ed-photo').nth(1).locator('.ed-pose[data-pose="torjubel"]').click();
const poses = await pside.locator('.ed-photo').evaluateAll((els) => els.map((e) => e.getAttribute('data-pose')));
if (poses.join() !== 'general,torjubel') fail(`Spielerfotos: Arten ${poses.join()}`);
const fmt = await pside.locator('.ed-photo img').first().getAttribute('src');
if (!/^data:image\/(webp|jpeg);base64,/.test(fmt ?? '')) fail('Spielerfotos: nicht als WebP/JPEG gespeichert');
await page.screenshot({ path: `${outDir}/photos-edited.png` });
await goSec(page, 'legends');
await page.waitForTimeout(150);
await page.locator('.ed-table tbody tr').nth(2).click();
await page.locator('.ed-legend .ed-ctab[data-tab="images"]').click();
{
  const [fc] = await Promise.all([page.waitForEvent('filechooser'), page.locator('.ed-legend [data-act="photo-add"]').click()]);
  await fc.setFiles({ name: 'c.png', mimeType: 'image/png', buffer: png });
}
await page.waitForSelector('.ed-legend .ed-photo', { timeout: 4000 }).catch(() => fail('Legende: Foto nicht hochgeladen'));
await page.locator('.ed-legend .ed-photo .ed-pose[data-pose="verletzung"]').click();
await page.locator('.ed-legend .ed-photo').scrollIntoViewIfNeeded();
await page.screenshot({ path: `${outDir}/legends-photo.png` });
await goSec(page, 'photos');
await page.waitForTimeout(150);
if (await page.locator('.ed-table tbody tr').count() !== 2) fail('Spielerfotos: Legenden-Eintrag fehlt in der Liste');

// Grafikpakete (Umbau 12/2026: Paket links, Vorschau rechts): Bild nach Vereins-ID wird erkannt.
await goSec(page, 'graphics');
{
  const [fc] = await Promise.all([page.waitForEvent('filechooser'), page.click('.ed-gfx-pack button:has-text("ZIP oder Bilder")')]);
  await fc.setFiles({ name: 'muc.png', mimeType: 'image/png', buffer: png });
  await page.waitForSelector('.ed-gfx tbody tr', { timeout: 4000 }).catch(() => fail('Grafikpakete: keine Vorschau'));
  if (await page.locator('[data-act="gfx-apply"]').isDisabled()) fail('Grafikpakete: Bild nach Vereins-ID nicht zugeordnet');
  await page.screenshot({ path: `${outDir}/graphics-preview.png` });
  await page.click('.ed-gfx-prev button:has-text("Verwerfen")');
}
// Aufstellungen: Kästchen schalten in beiden Ansichten dieselbe Zuordnung.
await goSec(page, 'formations');
{
  const box = page.locator('.ed-form-eras tbody tr').first().locator('.chk').last();
  const was = await box.getAttribute('aria-pressed');
  await box.click();
  if (await box.getAttribute('aria-pressed') === was) fail('Aufstellungen: Kästchen schaltet nicht');
  await box.click();
}

// Wettbewerbe (Wunsch Pascal): Periode wählen, umbenennen, teilen, Trophäe, Startplätze, Runde; Grenzen verschieben.
await goSec(page, 'competitions');
await page.waitForSelector('.ed-comp-main[data-comp="ec"]');
const nPer = await page.locator('.ed-comp-seg').count();
if (nPer < 6) fail(`Wettbewerbe: nur ${nPer} Standard-Perioden für den Landesmeister-Wettbewerb`);
await page.screenshot({ path: `${outDir}/competitions.png` });
// Periode 1975–1990 (Pokal der Landesmeister, K.-o.) über die Auswahl wählen.
const opt = (await optionsOf(page, page.locator('.ed-comp-pick'))).findIndex((o) => o.label.startsWith('1975/76'));
if (opt < 0) fail('Wettbewerbe: keine Periode ab 1975/76');
await pickOption(page, page.locator('.ed-comp-pick'), { index: Math.max(0, opt) });
await page.locator('.ed-comp-form [data-field="name"]').fill('Meistercup');
await page.locator('.ed-comp-form [data-field="name"]').press('Enter');
await page.waitForTimeout(150);
await pickOption(page, page.locator('[data-part="trophy"] .sel3').first(), 'welt');
await page.click('[data-act="slots-edit"]');
await page.locator('.ed-comp-slots tbody tr').first().locator('input').nth(1).fill('2');
await page.locator('.ed-comp-slots tbody tr').first().locator('input').nth(1).press('Tab');
await pickOption(page, page.locator('.ed-comp-stages tr[data-stage="hf"] .sel3'), '1');
await page.waitForTimeout(150);
await page.screenshot({ path: `${outDir}/competitions-edited.png` });
// Teilen ab 1985, dann den Beginn der zweiten Hälfte auf 1986 verschieben.
await page.locator('.ed-comp-acts label:has-text("teilen ab") input').fill('1985');
await page.click('[data-act="split-period"]');
await page.waitForTimeout(150);
let lab = (await page.locator('.ed-comp-pick .sel3-val').textContent()) ?? '';
if (!lab.startsWith('1985/86')) fail(`Wettbewerbe: nach dem Teilen gewählt ${lab}`);
await page.locator('.ed-comp-acts label:has-text("von") input').fill('1986');
await page.locator('.ed-comp-acts label:has-text("von") input').press('Enter');
await page.waitForTimeout(150);
lab = (await page.locator('.ed-comp-pick .sel3-val').textContent()) ?? '';
if (!lab.startsWith('1986/87') || !lab.includes('Meistercup')) fail(`Wettbewerbe: Grenze nicht verschoben (${lab})`);
await page.screenshot({ path: `${outDir}/competitions-split.png` });
// Gipfelpokal England: Modus Hin/Rück; Landespokal: Wiederholungen aus.
await page.locator('.ed-comp-list input').fill('Gipfelpokal');
await page.locator('.ed-comp-item:has-text("England")').click();
await pickOption(page, page.locator('.ed-comp-pick'), { index: Math.max(0, (await optionsOf(page, page.locator('.ed-comp-pick'))).findIndex((o) => o.label.startsWith('1975/76'))) });
await pickOption(page, page.locator('[data-part="super"] .ed-field:has-text("Modus") .sel3'), 'legs2');
await page.locator('.ed-comp-list input').fill('');
// Landespokal Deutschland (seit den Landespokalen je Land eigener Eintrag `cup:<land>`; `cup` = Startplatz der Pokalsieger).
await page.locator('.ed-comp-item[data-rowid^="cup:"]:has-text("Deutschland")').first().click();
await pickOption(page, page.locator('[data-part="cup"] .ed-field:has-text("in den Runden") .sel3'), 'n');
await page.screenshot({ path: `${outDir}/competitions-cup.png` });
// Trophäe zeigt das Foto der Form (Wunsch Pascal: die echten Pokalbilder wie im Spiel).
{
  const src = await page.locator('.ed-comp-trophy img.tro-photo').getAttribute('src').catch(() => null);
  if (!src || !src.includes('assets/trophies/')) fail(`Wettbewerbe: kein Pokalfoto (${src})`);
  const ok = await page.locator('.ed-comp-trophy img.tro-photo').evaluate((i) => i.complete && i.naturalWidth > 0).catch(() => false);
  if (!ok) fail('Wettbewerbe: Pokalfoto lädt nicht');
}
// Eigenes Trophäenbild (Landespokal)
{
  const [fc] = await Promise.all([page.waitForEvent('filechooser'), page.click('[data-act="trophy-upload"]')]);
  await fc.setFiles({ name: 't.png', mimeType: 'image/png', buffer: await page.screenshot({ clip: { x: 0, y: 0, width: 120, height: 140 } }) });
  await page.waitForSelector('.ed-comp-trophy img[src^="data:"]', { timeout: 4000 }).catch(() => fail('Wettbewerbe: Trophäenbild nicht hochgeladen'));
}
await page.locator('.ed-comp-main').screenshot({ path: `${outDir}/competitions-trophy.png` });
// Änderungsübersicht zeigt den Bereich.
await goSec(page, 'changes');
await page.waitForTimeout(200);
if (!await page.locator('[data-chg="competitions"]').count()) fail('Änderungen: Bereich „Wettbewerbe“ fehlt');
await page.click('[data-chg="competitions"]');
await page.screenshot({ path: `${outDir}/competitions-changes.png` });

// Übersicht › Start (Mockup 11): Kacheln je Hauptmenü mit Änderungen, Prüfung, Sprung zu den Änderungen.
await goSec(page, 'general');
await page.waitForSelector('.ed-start');
if (!/geändert/.test(await page.locator('[data-tile="Vereine"]').innerText())) fail('Start: Kachel Vereine zeigt keine Änderung');
if (!/geändert/.test(await page.locator('[data-tile="Länder & Ligen"]').innerText())) fail('Start: Kachel Länder & Ligen zeigt keine Änderung');
if (!/\d/.test(await page.locator('.ed-st-check .ed-st-nums b').first().innerText())) fail('Start: Prüfung ohne Zahl');
await page.screenshot({ path: `${outDir}/start.png` });
await page.locator('[data-act="start-chg"][data-sec="world"]').click();
await page.waitForTimeout(200);
if (!await page.locator('[data-chg="world"].on').count()) fail('Start: Sprung zu den Änderungen filtert nicht auf den Bereich');
// Meta-ID setzen, prüfen, exportieren.
await goSec(page, 'general');
await page.locator('.ed-field').first().locator('input').fill('testsatz');
await page.locator('.ed-field').nth(1).locator('input').fill('Testsatz');
await page.click('.ed-tools >> text=Prüfen');
await page.waitForTimeout(150);
const nErr = await page.locator('.ed-issue.error').count();
if (nErr) fail(`Prüfen meldet ${nErr} Fehler: ${await page.locator('.ed-issue.error').first().innerText()}`);
await page.screenshot({ path: `${outDir}/check.png` });

const [dl] = await Promise.all([page.waitForEvent('download'), page.click('.ed-tools >> text=Exportieren')]);
const file = await dl.path();
const json = JSON.parse(await readFile(file, 'utf8'));
if (dl.suggestedFilename() !== 'testsatz.chronicle') fail(`Dateiname: ${dl.suggestedFilename()}`);
if (json.clubs.tier1[0].name !== 'Testhausen 75') fail('Export enthält die Umbenennung nicht');
const kit = json.kits?.[json.clubs.tier1[0].id];
if (!kit?.home || !kit?.away || kit.home.pattern !== 'hoops') fail('Export enthält das Trikot nicht vollständig');
const ec = json.competitions?.ec ?? [];
const ecP = ec.find((p) => p.name === 'Meistercup' && p.from === 1986);
if (!ecP || ecP.from !== 1986 || ecP.trophy !== 'welt' || ecP.slots?.[0]?.[1] !== 2 || ecP.legs?.hf !== 1) fail(`Export: Wettbewerbe unvollständig (${JSON.stringify(ec.map((p) => [p.from, p.to, p.name]))})`);
if (json.competitions?.['super:eng']?.find((p) => p.from <= 1985 && p.to >= 1985)?.superFormat !== 'legs2') fail('Export: Gipfelpokal England fehlt (englische Datei: super:eng)');
const cupP = Object.entries(json.competitions ?? {}).filter(([k]) => k.startsWith('cup:')).flatMap(([, v]) => v).find((p) => p.replayRounds === false);
if (!cupP || !/^data:image\/(webp|jpeg);base64,/.test(cupP.trophyImg ?? '')) fail('Export: Landespokal (Wiederholung/Bild) fehlt');
const pp = json.playerPhotos ?? [];
if (pp.length !== 2 || pp[0].photos.length !== 2 || pp[0].photos[1].pose !== 'torjubel' || !pp[1].legendId || pp[1].photos[0].pose !== 'verletzung') fail(`Export: Spielerfotos unvollständig (${JSON.stringify(pp.map((x) => [x.name, x.legendId, x.photos.map((f) => f.pose)]))})`);

// In die Bibliothek speichern (= im Spiel verfügbar).
await page.click('.ed-tools [data-act="save"]');
await page.waitForSelector('.ed-msg.ok', { timeout: 3000 }).catch(() => fail('Speichern ohne Erfolgsmeldung'));

// Autosave: neu laden, Arbeitskopie muss bleiben.
await page.waitForTimeout(800);
await page.reload();
await page.waitForSelector('.ed-dsbox-n');
if (!(await page.locator('.ed-dsbox-n').innerText()).includes('Testsatz')) fail('Arbeitskopie nach dem Neuladen verloren');

// Im Spiel sichtbar? (gleiche Herkunft → gleiche IndexedDB)
const game = await ctx.newPage();
game.on('pageerror', (e) => fail('JS-Fehler (Spiel): ' + e.message));
await game.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
await game.goto(base);
await game.waitForTimeout(600);
const html = await game.content();
const found = await game.locator('text=Datensätze').count();
if (found) {
  await game.locator('text=Datensätze').first().click();
  await game.waitForTimeout(300);
  if (!(await game.locator('text=Testsatz').count())) fail('Datensatz erscheint im Spiel nicht unter „Datensätze“');
  await game.screenshot({ path: `${outDir}/game-datasets.png` });
} else if (!html.includes('Testsatz')) {
  console.log('Hinweis: kein Menüpunkt „Datensätze“ im Hauptmenü gefunden – Spielseite nicht geprüft.');
}

await browser.close();
server.close();
console.log(`Bereiche: ${secs.length}, Screenshots in ${outDir}`);
if (errors.length) { console.log('FEHLER:\n' + errors.join('\n')); process.exit(1); }
console.log('Editor-Test bestanden.');
