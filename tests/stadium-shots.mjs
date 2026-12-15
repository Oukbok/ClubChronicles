// Screenshots der Stadionseite: Übersicht, Stadion-Planer (Tribünen, Ausstattung, Bauablauf,
// mehrere geplante Blöcke inkl. ganzer Seite, Summe, nach „Bauen“), Kartenverkauf,
// Umfeld-Popover (Würstchenbuden), Neubau, Verschieben/Zoomen.
//   node tests/stadium-shots.mjs [ausgabeordner] [kürzel]   (SAVE=… lädt einen Spielstand, VIEW=1366x768)
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { chromium } from 'playwright';
import { startNewGame } from './newgame-flow.mjs';
import { clickStadium, pickTile, waitStadium } from './stadium3d-click.mjs';
import { pickOption } from './select3.mjs';

const outDir = process.argv[2] || 'test-output/stadium';
await mkdir(outDir, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.png': 'image/png' };
const server = createServer(async (req, res) => {
  let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (path.endsWith('/')) path += 'index.html';
  // erst lesen, dann antworten: eine fehlende Datei darf den Testserver nicht abbrechen
  try { const body = await readFile(join('dist', path)); res.writeHead(200, { 'Content-Type': TYPES[extname(path)] || 'application/octet-stream' }).end(body); }
  catch { console.log('404', path); res.writeHead(404).end(); }
}).listen(0);
const browser = await chromium.launch();
const [VW, VH] = (process.env.VIEW || '1920x1080').split('x').map(Number);
const page = await browser.newPage({ viewport: { width: VW, height: VH } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
await page.goto(`http://127.0.0.1:${server.address().port}/`);
const tag = process.argv[3] || (process.env.SAVE ? 'late' : 'new');
if (process.env.SAVE) {
  const raw = await readFile(process.env.SAVE, 'utf8');
  await page.evaluate((r) => { localStorage.setItem('fm1980_save_sim', r); localStorage.setItem('fm1980_saves_index', JSON.stringify(['sim'])); }, raw);
  await page.reload();
  await page.click('text=Spiel laden');
  await page.click('.svb-row:has(button:has-text("Löschen")) button:has-text("Laden") >> nth=0');
  await page.waitForTimeout(1500);
  const close = page.locator('.modal button:has-text("Los geht")');
  if (await close.count()) await close.first().click().catch(() => {});
  await page.keyboard.press('Escape').catch(() => {});
} else { await startNewGame(page); await page.waitForTimeout(800); }
await page.locator('.hd-nav-item:has-text("Verein")').click();
await page.waitForTimeout(200);
await page.locator('.tn-sub-item:has-text("Stadion")').click();
await waitStadium(page, 240000).catch(async (e) => errors.push(`3D-Modell startet nicht (${await page.evaluate(() => { const c = document.querySelector('.s3d-canvas'); return c ? `state=${c.dataset.state} frames=${c.dataset.frames}` : 'kein Canvas'; })}; ${String(e).slice(0, 120)})`));
await page.waitForTimeout(500);
await page.screenshot({ path: `${outDir}/${tag}_1_uebersicht.png` });
// Stadion-Planer: Knopf öffnet das Fenster, Tribünen in Schritt 2 umplanen, in Schritt 5 bauen
// (ausführlicher Durchgang mit mehreren Stadien: tests/stadium-planner.mjs)
// Plätze heute: im Planer zeigt die Kennzahl „heute › Entwurf“ – dann zählt der Wert vor dem Pfeil
const capOf = async () => { const b = page.locator('.sv-kpis > div').nth(1).locator('b'); const was = b.locator('.sv-kpi-was'); return Number((await (await was.count() ? was : b).innerText()).replace(/\D/g, '')); };
const cap0 = await capOf();
const P = '.spl.pln';
const openStand = async (k) => { if (!(await page.locator(`${P} .pln-sel[data-stand="${k}"]`).count())) await page.locator(`${P} .spk-st[data-stand="${k}"]`).first().click(); await page.waitForTimeout(150); return page.locator(`${P} .pln-sel`); };
const chip = (s, label, text) => pickTile(s, label, text);
await page.locator('.sv-bar .sv-plan-btn').click();
await page.waitForTimeout(300);
if (!(await page.locator(P).count())) errors.push('„Stadion planen“ öffnet den Planer nicht');
await page.screenshot({ path: `${outDir}/${tag}_2_planung_leer.png` });
const spl0 = await page.locator(P).boundingBox();
await page.locator(`${P} .pln-next`).click(); await page.waitForTimeout(200);
// 1) Haupttribüne: eine Stufe größer + volles Dach
let st = await openStand('main');
await st.locator('button[aria-label="Tribüne größer"]').click(); await page.waitForTimeout(150);
await chip(st, 'Dach', 'volles Dach');
await page.screenshot({ path: `${outDir}/${tag}_3_tribuene.png` });
// 2) Nordtribüne: Klick im Modell öffnet sie im Planer, zwei Stufen größer
if (!(await clickStadium(page, { block: 'north_w' }))) errors.push('Nordtribüne lässt sich im Modell nicht anklicken');
await page.waitForTimeout(300);
if (!(await page.locator(`${P} .pln-sel[data-stand="north"]`).count())) errors.push('Klick auf die Nordtribüne öffnet sie nicht im Planer');
st = await openStand('north');
for (let i = 0; i < 2; i++) { await st.locator('button[aria-label="Tribüne größer"]').click(); await page.waitForTimeout(150); }
// 3) Ecken: drei Zustände, offen und voll
st = await openStand('corners');
if ((await st.locator('.pt-tile[data-label="Alle vier Kurven"] .pt-dots i').count()) !== 3) errors.push('Ecken zeigen nicht die drei Zustände offen/niedrig/voll');
await chip(st, 'Alle vier Kurven', 'Offen'); await page.waitForTimeout(200);
await page.screenshot({ path: `${outDir}/${tag}_4a_ecke_offen.png` });
await chip(st, 'Alle vier Kurven', 'Voll'); await page.waitForTimeout(300);
await page.screenshot({ path: `${outDir}/${tag}_4_planung_tribuenen.png` });
const ghosts = Number(await page.locator('.s3d-canvas').getAttribute('data-ghost'));
if (!(ghosts >= 6)) errors.push(`Modell markiert nur ${ghosts} geplante Blöcke (erwartet ≥ 6)`);
if ((await capOf()) !== cap0) errors.push('Planen hat die Kapazität verändert – es darf noch nichts gebaut sein');
// Ausstattung, dann Bauablauf „Abriss & Ausweichstadion“: mehrere Angebote mit Bild, eines wählen, zurück zu „In Etappen“
await page.locator(`${P} .pln-next`).click(); await page.waitForTimeout(300);
await page.screenshot({ path: `${outDir}/${tag}_5_ausstattung.png` });
// Anzeigen kombinieren: je Typ eine Kachel wählen (was die Epoche hergibt), beide bleiben gewählt
{
  for (const n of ['Elektronische Tafel', 'LED-Videowand', 'Videoring']) { const t = page.locator(`.spx-tile:not([disabled]):has(b:text-is("${n}"))`); if (await t.count()) { await t.first().click(); await page.waitForTimeout(150); } }
  const on = await page.locator('.spx-cat .spx-tile.on b').allTextContents();
  await page.screenshot({ path: `${outDir}/${tag}_5b_ausstattung_kombi.png` });
  console.log('Ausstattung gewählt:', on.join(' | '));
}
await page.locator(`${P} .pln-next`).click(); await page.waitForTimeout(300);
{
  await page.locator('.spl-modes button:has-text("Ausweichstadion")').click(); await page.waitForTimeout(400);
  const nv = await page.locator('.spl-venues button').count();
  if (nv < 2) errors.push(`Ausweichstadion: nur ${nv} Angebot(e)`);
  await page.locator('.spl-venues button').last().click();
  await page.waitForSelector('.spl-venues img', { timeout: 15000 }).catch(() => errors.push('Ausweichstadion: kein Bild'));
  if (!(await page.locator('.spl-venues button.on').count())) errors.push('Ausweichstadion: Wahl wird nicht markiert');
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${outDir}/${tag}_5a_ausweichstadion.png` });
  await page.locator('.spl-modes button:has-text("In Etappen")').click(); await page.waitForTimeout(300);
}
await page.locator(`${P} .pln-next`).click(); await page.waitForTimeout(300);
const spl1 = await page.locator(P).boundingBox();
if (spl0 && spl1 && (Math.abs(spl0.height - spl1.height) > 1 || Math.abs(spl0.width - spl1.width) > 1)) errors.push(`Planer ändert die Größe: ${spl0.width}×${spl0.height} → ${spl1.width}×${spl1.height}`);
const over = await page.evaluate(() => { const e = document.querySelector('.spl-scroll'); return e && e.scrollWidth > e.clientWidth + 1 ? `${e.scrollWidth} > ${e.clientWidth}` : ''; });
if (over) errors.push(`Planer: Inhalt läuft seitlich über (${over})`);
await page.screenshot({ path: `${outDir}/${tag}_6_planung_pruefung.png` });
// Planung schließen und wieder öffnen: Entwurf bleibt
await page.locator(`${P} .bc-x`).click(); await page.waitForTimeout(200);
if (Number(await page.locator('.s3d-canvas').getAttribute('data-ghost'))) errors.push('Nach „Planung schließen“ zeigt das Modell noch den Entwurf');
await page.locator('.sv-bar .sv-plan-btn').click(); await page.waitForTimeout(300);
if (Number(await page.locator('.s3d-canvas').getAttribute('data-ghost')) !== ghosts) errors.push('Entwurf ging beim Schließen verloren');
// Bauen (Kredit, falls die Kasse nicht reicht)
const build = page.locator(`${P} .bc-build`);
if (!(await build.isEnabled())) { // Kasse oder Saisonbudget reichen nicht → Kredit
  console.log('Bar nicht möglich:', await page.locator(`${P} .bc-fine`).innerText(), '|', await page.locator('.spl-check.bad small').allInnerTexts());
  await page.locator(`${P} .bc-fin button:has-text("Kredit 20")`).click(); await page.waitForTimeout(200);
}
if (await build.isEnabled()) {
  await build.click(); await page.waitForTimeout(150); await build.click(); await page.waitForTimeout(500);
  if (await page.locator(P).count()) errors.push(`Bauen hat nicht gestartet: ${await page.locator(`${P} .bc-fine`).innerText()}`);
  const kb = page.locator('.sv-kpis .sv-kpi-build');
  if (!(await kb.count())) errors.push('Nach „Bauen“ kein laufender Umbau in den Kennzahlen');
  await page.screenshot({ path: `${outDir}/${tag}_7_gebaut.png` });
} else {
  console.log('Bauen nicht möglich:', await page.locator(`${P} .bc-fine`).innerText());
  await page.screenshot({ path: `${outDir}/${tag}_7_gesperrt.png` });
  await page.locator(`${P} .pln-steps button`).first().click(); await page.locator(`${P} .bc-reset`).click(); await page.locator(`${P} .bc-x`).click();
}
// Kartenverkauf (eigene Seite, Verein › Kartenverkauf) und zurück
await page.locator('.sv-bar button:has-text("Kartenverkauf")').click();
await page.waitForTimeout(400);
await page.screenshot({ path: `${outDir}/${tag}_8_tickets.png` });
await page.locator('.tn-sub-item:has-text("Stadion")').click();
await page.waitForTimeout(400);
// Gastronomie-Filter + Würstchenbuden
await pickOption(page, page.locator('.sv-bar .sel3.sv-modes'), 'gastro');
await page.waitForTimeout(200);
if (!(await clickStadium(page, { venue: 'catering' }))) errors.push('Würstchenbuden lassen sich im Modell nicht anklicken');
await page.waitForTimeout(300);
await page.screenshot({ path: `${outDir}/${tag}_9_buden.png` });
// Bausubstanz: Popover über die Kennzahl „Stadion-Komfort“ mit dem Knopf „Neubau planen“
await pickOption(page, page.locator('.sv-bar .sel3.sv-modes'), 'alles');
if (await page.locator('.sv-kpi-comfort').count()) {
  await page.locator('.sv-kpi-comfort').click(); await page.waitForTimeout(300);
  await page.screenshot({ path: `${outDir}/${tag}_10_bausubstanz.png` });
  if (!(await page.locator('.sv-pop .rb-plan').count())) errors.push('Bausubstanz: Knopf „Neubau planen“ fehlt');
  await page.locator('.sv-pop .bc-x').click();
}
// Drehen mit der linken Maustaste, Zoomen mit dem Mausrad: neues Bild, aber kein Klick auf ein Gebäude
{
  await page.keyboard.press('Escape').catch(() => {});
  const f0 = Number(await page.locator('.s3d-canvas').getAttribute('data-frames'));
  await page.mouse.move(900, 600); await page.mouse.down(); await page.mouse.move(1150, 520, { steps: 8 }); await page.mouse.up();
  await page.waitForTimeout(300);
  if (!(Number(await page.locator('.s3d-canvas').getAttribute('data-frames')) > f0)) errors.push('Ziehen dreht das Modell nicht');
  if (await page.locator('.sv-pop').count()) errors.push('Ziehen hat ein Gebäude angeklickt');
  await page.screenshot({ path: `${outDir}/${tag}_13_gedreht.png` });
  await page.mouse.move(900, 600); for (let i = 0; i < 4; i++) await page.mouse.wheel(0, -300);
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${outDir}/${tag}_14_nah.png` });
}
// Spieltagsansicht: Schalter füllt das Stadion mit Zuschauern und leert es wieder
{
  const cnt = () => page.evaluate(() => document.querySelector('.s3d canvas')?.stadium?.crowdCount ?? -1);
  if (await page.locator('.sv-planbox, .spl').count()) await page.locator('.sv-bar .sv-plan-btn').click().catch(() => {});
  await page.keyboard.press('Escape'); await page.waitForTimeout(300);
  const btn = page.locator('.sv-bar .sv-matchday');
  if (await btn.isEnabled().catch(() => false)) {
    if ((await btn.getAttribute('aria-pressed')) === 'true') { await btn.click(); await page.waitForTimeout(400); }
    if ((await cnt()) !== 0) errors.push('Spieltag aus: es sitzen trotzdem Zuschauer im Stadion');
    await btn.click(); await page.waitForTimeout(900);
    if (!((await cnt()) > 100)) errors.push('Spieltag an: keine Zuschauer (' + (await cnt()) + ')');
    await page.screenshot({ path: `${outDir}/${tag}_9_spieltag.png` });
    // Wetter und Uhrzeit (src/weather3d): Standard = nächstes Heimspiel, von Hand Regen am Abend und Schnee
    const wxOf = () => page.evaluate(() => document.querySelector('.s3d canvas')?.dataset.weather ?? '');
    if (!(await page.locator('.sv-weather').count())) errors.push('Spieltag: Wetter-Auswahl fehlt');
    else {
      const auto = await wxOf();
      await pickOption(page, page.locator('.sv-weather .sv-wx .sel3, .sv-weather .sel3').first(), 'regen');
      await pickOption(page, page.locator('.sv-weather .sel3').nth(1), '20:45');
      await page.waitForTimeout(800);
      if (!(await wxOf()).startsWith('regen:')) errors.push(`Wetter Regen nicht übernommen (${await wxOf()}, vorher ${auto})`);
      await page.screenshot({ path: `${outDir}/${tag}_9b_regen_abend.png` });
      await pickOption(page, page.locator('.sv-weather .sel3').first(), 'schnee');
      await pickOption(page, page.locator('.sv-weather .sel3').nth(1), '15:30');
      await page.waitForTimeout(800);
      if (!(await wxOf()).startsWith('schnee:day')) errors.push(`Wetter Schnee am Tag nicht übernommen (${await wxOf()})`);
      await page.screenshot({ path: `${outDir}/${tag}_9c_schnee.png` });
      await pickOption(page, page.locator('.sv-weather .sel3').first(), 'auto');
      await pickOption(page, page.locator('.sv-weather .sel3').nth(1), 'auto');
    }
    // Fans und Choreos: Zaunfahnen/Schals gebaut, Knopf „Tor!“ löst den Torjubel aus
    const fans = await page.evaluate(() => document.querySelector('.s3d canvas')?.stadium?.fanCounts ?? null);
    if (!fans || !(fans.banners > 0)) errors.push('Spieltag: keine Fans/Zaunfahnen in der Kurve (' + JSON.stringify(fans) + ')');
    const goal = page.locator('.sv-final .sv-goal');
    if (await goal.count()) { await goal.click(); await page.waitForTimeout(1200); await page.screenshot({ path: `${outDir}/${tag}_9d_torjubel.png` }); }
    else errors.push('Knopf „Tor!“ fehlt in der Spieltagsansicht');
    await btn.click(); await page.waitForTimeout(400);
    if ((await cnt()) !== 0) errors.push('Spieltag wieder aus: Zuschauer bleiben sitzen');
  } else errors.push('Schalter Spieltag fehlt oder ist gesperrt');
}
// Veranstaltungen: Fenster öffnet, Schalter lässt sich umlegen, Fenster behält seine Größe
{
  await page.locator('.sv-bar .sv-events').click(); await page.waitForTimeout(400);
  const box0 = await page.locator('.sv-pop').boundingBox();
  if (!box0) errors.push('Veranstaltungen: Fenster öffnet nicht');
  const tg = page.locator('.sv-pop .sv-ev .toggle:not([disabled])').first();
  if (await tg.count()) { await tg.click(); await page.waitForTimeout(300); if ((await tg.getAttribute('aria-pressed')) !== 'true') errors.push('Veranstaltungen: Schalter bleibt aus'); }
  const box1 = await page.locator('.sv-pop').boundingBox();
  if (box0 && box1 && (Math.abs(box0.height - box1.height) > 1 || Math.abs(box0.width - box1.width) > 1)) errors.push('Veranstaltungen: Fenster ändert die Größe');
  await page.screenshot({ path: `${outDir}/${tag}_9a_veranstaltungen.png` });
  if (await tg.count()) await tg.click();
  await page.locator('.sv-pop .bc-x').click(); await page.waitForTimeout(200);
}
console.log(errors.length ? 'FEHLER:\n' + errors.join('\n') : 'ok, keine JS-Fehler');
await browser.close(); server.close();
process.exit(errors.length ? 1 : 0);
