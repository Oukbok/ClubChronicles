// Bild aller Trikot-Vorlagen je Epoche: node tests/kit-gallery/templates.mjs [datei.png] [präfix, z. B. crew1970]
// Liest die Vorlagen direkt aus images/kits (kein Build nötig).
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { build } from 'esbuild';
import { chromium } from 'playwright';

const out = process.argv[2] || 'test-output/kit-templates.png';
const only = process.argv[3] || '';
const js = (await build({ entryPoints: ['tests/kit-gallery/templates.ts'], bundle: true, write: false, format: 'iife', outdir: '/tmp/kittpl', loader: { '.woff2': 'empty', '.webp': 'empty', '.png': 'empty' } })).outputFiles.find((f) => f.path.endsWith('.js')).text;
const server = createServer(async (req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (path === '/') return res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(`<!doctype html><meta charset="utf-8"><body style="margin:0"><script>${js.replace(/<\/script/g, '<\\/script')}</script></body>`);
  try { res.writeHead(200, { 'Content-Type': extname(path) === '.webp' ? 'image/webp' : 'application/octet-stream' }).end(await readFile(join('images', path.replace(/^\/assets\//, '')))); }
  catch { res.writeHead(404).end(); }
}).listen(0);
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1900, height: 1300 } });
const errs = [];
page.on('pageerror', (e) => errs.push(e.message));
page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.text()); });
await page.goto(`http://127.0.0.1:${server.address().port}/`);
await page.evaluate((o) => window.render(o), only);
await page.locator('#gallery').screenshot({ path: out });
console.log(errs.length ? errs.join('\n') : 'OK', out);
await browser.close(); server.close();
