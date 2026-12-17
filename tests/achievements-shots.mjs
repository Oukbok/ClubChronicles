// Screenshots Erfolge + Steam-Workshop (Ablage: Ordner aus argv[2], Standard test-output/achievements):
//   npm run build && node tests/achievements-shots.mjs [ordner]
// 1) Startbildschirm › Erfolge (einige freigeschaltet), 1920 und 1366
// 2) Spiel (Test-Vorlage 10 Jahre als eigener Stand): Hinweis „Erfolg freigeschaltet“ + Liste mit Fortschritt
// 3) Editor › Datensätze mit Steam-Ersatz: Leiste Workshop, Dialog, Veröffentlichen + Abo holen; ohne Steam gesperrt
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { chromium } from 'playwright';

const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.woff2': 'font/woff2' };
const srv = createServer(async (q, r) => { let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html'; try { r.writeHead(200, { 'Content-Type': T[extname(p)] || 'application/octet-stream' }).end(await readFile(join('dist', p))); } catch { r.writeHead(404).end(); } }).listen(0);
const out = process.argv[2] || 'test-output/achievements';
await mkdir(out, { recursive: true });
const base = `http://127.0.0.1:${srv.address().port}/`;
const b = await chromium.launch();
const errs = [];
let fails = 0;
const ok = (c, l) => { console.log(`${c ? 'OK  ' : 'FEHL'} ${l}`); if (!c) fails++; };
const REC = { ACH_FIRST_WIN: { at: '2026-12-08T18:00:00.000Z', game: '1975-08-16', club: 'Frankfurt Rot' }, ACH_PROMOTION: { at: '2026-12-08T18:10:00.000Z', game: '1977-06-01', club: 'Frankfurt Rot' }, ACH_TREBLE: { at: '2026-12-08T18:20:00.000Z', game: '1989-06-01', club: 'Frankfurt Rot' } };

// 1) Startbildschirm
for (const [w, h] of [[1920, 1080], [1366, 768]]) {
  const pg = await b.newPage({ viewport: { width: w, height: h } });
  pg.on('pageerror', (e) => errs.push(e.message));
  await pg.goto(base);
  await pg.evaluate((r) => localStorage.setItem('fm1975_achievements', JSON.stringify(r)), REC);
  await pg.reload(); await pg.waitForTimeout(800);
  await pg.click('.st-btn[data-tone="ach"]');
  await pg.waitForSelector('.stw.ach');
  ok(await pg.locator('.ach-row.got').count() === 3, `${w}: 3 freigeschaltete Zeilen`);
  ok((await pg.locator('.ach-steam').innerText()).includes('Desktop-Fassung'), `${w}: Hinweis ohne Steam`);
  await pg.screenshot({ path: `${out}/1-start-erfolge-${w}.png` });
  if (w === 1920) {
    await pg.click('.ach-tab[data-grp="titles"]');
    await pg.screenshot({ path: `${out}/2-start-titel-${w}.png` });
  }
  await pg.close();
}

// 2) Im Spiel
{
  const raw = await readFile('public/saves/test-1980.txt', 'utf8');
  const pg = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  pg.on('pageerror', (e) => errs.push(e.message));
  await pg.goto(base);
  await pg.evaluate((r) => { localStorage.clear(); localStorage.setItem('fm1980_save_sim', r); localStorage.setItem('fm1980_saves_index', JSON.stringify(['sim'])); }, raw);
  await pg.reload(); await pg.waitForTimeout(600);
  await pg.click('text=Spiel laden');
  await pg.click('.svb-row:has(button:has-text("Löschen")) button:has-text("Laden") >> nth=0');
  await pg.waitForSelector('.ach-toast', { timeout: 30000 });
  await pg.waitForTimeout(600);
  await pg.screenshot({ path: `${out}/3-spiel-hinweis.png` });
  const n = await pg.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('fm1975_achievements') || '{}')).length);
  ok(n >= 5, `Spielstand nach 10 Jahren: ${n} Erfolge abgelegt`);
  await pg.click('.ach-toast');
  await pg.waitForSelector('.stw.ach');
  ok(await pg.locator('.ach-row[data-ach="ACH_SEASONS_25"] .ach-bar').count() === 1, 'Fortschrittsbalken bei 25 Saisons');
  await pg.screenshot({ path: `${out}/4-spiel-liste.png` });
  await pg.close();
}

// 3) Editor mit Steam-Ersatz
const FAKE = () => {
  const calls = (window.__steam = { published: [], subs: [] });
  window.clubChroniclesDesktop = { steam: {
    status: async () => ({ available: true, appId: 480, fake: true, user: 'Testspieler' }),
    unlock: async (ids) => ids,
    publish: async (p) => { calls.published.push({ ...p, content: p.content.length, preview: p.preview?.byteLength ?? 0 }); return { itemId: p.itemId || '31337', needsAgreement: false }; },
    subscribed: async () => [{ itemId: '4242', timestamp: 100, files: [{ name: 'fremd.chronicle', data: new TextEncoder().encode(window.__foreign || '') }] }],
    openItem: async () => {},
  } };
};
{
  const pg = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  pg.on('pageerror', (e) => errs.push(e.message));
  await pg.addInitScript(FAKE);
  await pg.goto(base + 'editor/');
  await pg.click('[data-act="datasets"]', { timeout: 20000 });
  await pg.waitForSelector('.ed-ws', { timeout: 20000 });
  await pg.waitForSelector('.ed-ws[data-ws="on"]');
  await pg.locator('.ed-ws').screenshot({ path: `${out}/5-editor-leiste.png` });
  await pg.click('[data-act="ws-publish"]');
  await pg.waitForSelector('.ed-ws-dlg');
  await pg.fill('[data-ws="desc"]', 'Eigene Liga mit neuen Vereinen ab 1975.');
  await pg.screenshot({ path: `${out}/6-editor-dialog.png` });
  await pg.click('[data-act="ws-go"]');
  await pg.waitForFunction(() => window.__steam.published.length === 1, null, { timeout: 30000 });
  const pub = await pg.evaluate(() => window.__steam.published[0]);
  ok(pub.content > 1000 && pub.fileName.endsWith('.chronicle') && pub.preview > 1000, `veröffentlicht: ${pub.fileName}, ${pub.content} Zeichen, Vorschau ${pub.preview} Byte`);
  await pg.waitForTimeout(400);
  ok((await pg.locator('[data-act="ws-publish"]').innerText()).includes('aktualisieren'), 'danach: Knopf „Im Workshop aktualisieren“');
  await pg.screenshot({ path: `${out}/7-editor-veroeffentlicht.png` });
  await pg.close();
}
{
  const pg = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  pg.on('pageerror', (e) => errs.push(e.message));
  await pg.addInitScript(() => { window.clubChroniclesDesktop = { steam: { status: async () => ({ available: false, reason: 'no-app-id' }) } }; });
  await pg.goto(base + 'editor/');
  await pg.click('[data-act="datasets"]', { timeout: 20000 });
  await pg.waitForSelector('.ed-ws[data-ws="off"]', { timeout: 20000 });
  ok(await pg.locator('[data-act="ws-publish"]').isDisabled(), 'ohne App-ID: Knöpfe gesperrt');
  ok((await pg.locator('.ed-ws').innerText()).includes('keine App-ID'), 'ohne App-ID: Grund genannt');
  await pg.locator('.ed-ws').screenshot({ path: `${out}/8-editor-ohne-steam.png` });
  await pg.close();
  const plain = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  await plain.goto(base + 'editor/'); await plain.click('[data-act="datasets"]', { timeout: 20000 }); await plain.waitForTimeout(1500);
  ok(await plain.locator('.ed-ws').count() === 0, 'Browser-Fassung: keine Workshop-Leiste');
  await plain.close();
}

console.log(errs.length ? `JS-Fehler:\n${errs.join('\n')}` : 'keine JS-Fehler');
await b.close(); srv.close();
if (fails || errs.length) process.exit(1);
