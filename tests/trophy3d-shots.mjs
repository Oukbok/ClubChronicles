// Screenshot aller 3D-Pokale (gebaut oder GLB): node tests/trophy3d-shots.mjs [ausgabe.png] [jahre z. B. 1980,2015]
// Baut tests/trophy3d-preview.ts mit esbuild und öffnet es über einen kleinen Server (GLB unter assets/ aus images/).
import { build } from 'esbuild';
import { createServer } from 'node:http';
import { readFileSync, existsSync, mkdirSync } from 'node:fs';
import { chromium } from 'playwright';

const out = process.argv[2] ?? 'test-output/trophy3d.png';
const years = process.argv[3] ?? '';
const js = (await build({ entryPoints: ['tests/trophy3d-preview.ts'], bundle: true, write: false, format: 'esm', loader: { '.json': 'json' } })).outputFiles[0].text;
const html = `<!doctype html><meta charset=utf-8><style>body{margin:0;background:#2b3340;color:#e8ecf2;font:13px sans-serif}#root{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;padding:8px}.cell{background:#39424f;padding:6px;border-radius:6px}.cell b{display:block}.cell small{opacity:.6}.cell img{width:33%}</style><div id=root></div><script type=module src=/app.js></script>`;
const srv = createServer((q, r) => {
  const u = q.url.split('?')[0];
  if (u === '/') { r.setHeader('content-type', 'text/html'); return r.end(html); }
  if (u === '/app.js') { r.setHeader('content-type', 'text/javascript'); return r.end(js); }
  const f = 'images' + decodeURIComponent(u).replace(/^\/assets/, '');
  if (existsSync(f)) return r.end(readFileSync(f));
  r.statusCode = 404; r.end();
}).listen(0);
const port = srv.address().port;
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 1600, height: 1000 } });
p.on('console', (m) => m.type() === 'error' && console.log('console:', m.text()));
p.on('pageerror', (e) => console.log('pageerror:', e.message));
await p.goto(`http://localhost:${port}/${years ? `?years=${years}` : ''}`);
await p.waitForSelector('body[data-done]', { timeout: 300000 });
mkdirSync(out.replace(/\/[^/]*$/, ''), { recursive: true });
await p.screenshot({ path: out, fullPage: true });
console.log('ok', out);
await b.close(); srv.close();
