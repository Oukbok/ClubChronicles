// Galerie aller 50 Trikot-Muster als ein Bild: npm run build && node tests/kit-gallery/run.mjs [datei.png]
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { build } from 'esbuild';
import { chromium } from 'playwright';

const out = process.argv[2] || 'test-output/kit-gallery.png';
const js = (await build({ entryPoints: ['tests/kit-gallery/entry.ts'], bundle: true, write: false, format: 'iife', outdir: '/tmp/kitgal', external: ['assets/*'], loader: { '.woff2': 'empty', '.webp': 'empty', '.png': 'empty' } })).outputFiles.find((f) => f.path.endsWith('.js')).text;
const TYPES = { '.webp': 'image/webp', '.png': 'image/png' };
const server = createServer(async (req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (path === '/') return res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(`<!doctype html><meta charset="utf-8"><body style="margin:0"><script>${js.replace(/<\/script/g, '<\\/script')}</script></body>`);
  try { res.writeHead(200, { 'Content-Type': TYPES[extname(path)] || 'application/octet-stream' }).end(await readFile(join('dist', path))); }
  catch { res.writeHead(404).end(); }
}).listen(0);
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 2200, height: 1300 } });
const errs = [];
page.on('pageerror', (e) => errs.push(e.message));
page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.text()); });
await page.goto(`http://127.0.0.1:${server.address().port}/`);
if (errs.length) console.log(errs.join('\n'));
await page.evaluate(() => window.renderGallery());
await page.locator('#gallery').screenshot({ path: out });
console.log(errs.length ? errs.join('\n') : 'OK', out);
await browser.close(); server.close();
