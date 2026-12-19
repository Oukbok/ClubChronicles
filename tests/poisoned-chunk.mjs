// Browser-Cache vergiftet (ui/chunkReload.ts): Ein Programmteil liegt als HTML (ein Jahr gültig) im Cache –
// so blieb das Spiel bei Pascal am 01.12.2026 auch nach Strg+F5 weiß. Laden muss das Stück frisch holen,
// neu laden und den Spielstand danach laden. Aufruf: npm run test:stalechunks
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { chromium } from 'playwright';
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.txt': 'text/plain' };
let poisoned = 0, hits = 0;
const server = createServer(async (req, res) => { let p = decodeURIComponent(new URL(req.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html';
  const hdr = p.startsWith('/chunks/') ? { 'Cache-Control': 'public, max-age=31536000, immutable' } : { 'Cache-Control': 'no-cache' };
  if (/\/chunks\/loadMigrations-/.test(p)) { hits++; if (!poisoned++) { res.writeHead(200, { ...hdr, 'Content-Type': 'text/html' }).end(await readFile('dist/index.html')); return; } }
  try { res.writeHead(200, { ...hdr, 'Content-Type': T[extname(p)] || 'application/octet-stream' }).end(await readFile(join('dist', p))); } catch { if (!res.headersSent) res.writeHead(404).end(); } }).listen(0);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
await page.goto(`http://127.0.0.1:${server.address().port}/`); await page.waitForTimeout(500);
await page.click('text=Spiel laden'); await page.waitForTimeout(800);
await page.locator('.svb-row button:has-text("Laden")').first().click(); await page.waitForTimeout(12000);
const inGame = await page.locator('text=AKTUELLE LIGATABELLE').count() > 0;
if (hits < 2) { console.error(`FEHLER Stück nicht frisch geholt (${hits}×)`); process.exitCode = 1; } else console.log('OK   vergiftetes Stück frisch geholt');
if (!inGame) { console.error('FEHLER Spielstand nicht geladen'); process.exitCode = 1; } else console.log('OK   Spielstand danach geladen');
await browser.close(); server.close();
