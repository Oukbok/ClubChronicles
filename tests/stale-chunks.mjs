// Neue Fassung veröffentlicht, Tab noch alt (ui/chunkReload.ts): Die alten Programmteile gibt es nicht
// mehr, der Server liefert index.html. Laden einer Vorlage muss die Seite neu laden und dann weiterladen
// (vorher: Knopf „Lädt …“, dann still nichts). Aufruf: npm run test:stalechunks
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { chromium } from 'playwright';
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.txt': 'text/plain', '.svg': 'image/svg+xml', '.png':'image/png','.webp':'image/webp' };
let stale = false, reloads = 0;
const server = createServer(async (req, res) => { let p = decodeURIComponent(new URL(req.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html';
  if (stale && p === '/index.html') { stale = false; reloads++; } // Neuladen holt die neue Fassung
  if (stale && p.startsWith('/chunks/')) p = '/index.html'; // neue Fassung veröffentlicht: alte Stücke weg, SPA-Rückfall
  try { const ext = extname(p); res.writeHead(200, { 'Content-Type': T[ext] || 'application/octet-stream' }).end(await readFile(join('dist', p))); } catch { if (!res.headersSent) res.writeHead(404).end(); } }).listen(0);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } }); const errs = [];
page.on('pageerror', (e) => errs.push('JS ' + e.message));
page.on('console', (m) => { if (m.type() === 'error') errs.push('console ' + m.text().slice(0,300)); });
await page.goto(`http://127.0.0.1:${server.address().port}/?nopreload`); await page.waitForTimeout(300);
stale = true;
await page.click('text=Spiel laden'); await page.waitForTimeout(800);
await page.locator('.svb-row button:has-text("Laden")').first().click(); await page.waitForTimeout(10000);
const inGame = await page.locator('text=AKTUELLE LIGATABELLE').count() > 0;
const js = errs.filter((e) => e.startsWith('JS'));
if (reloads !== 1) { console.error(`FEHLER Neuladen: ${reloads}×`); process.exitCode = 1; } else console.log('OK   Seite einmal neu geladen');
if (!inGame) { console.error('FEHLER Spielstand nach dem Neuladen nicht geladen'); process.exitCode = 1; } else console.log('OK   Spielstand danach geladen');
if (js.length) { console.error('FEHLER', js.join('\n')); process.exitCode = 1; }
await browser.close(); server.close();
