// Bilder der Probe-Tribüne in Fotoqualität (src/stadium3d/hifi): drei Ausbaustufen wie auf Pascals Vorlage + Nahansichten.
//   node tests/stand-probe-shots.mjs [ausgabeordner]   (GPU=1 = echte Grafikkarte statt Software)
import * as esbuild from 'esbuild';
import { createServer } from 'node:http';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';

const outDir = process.argv[2] || 'test-output/stand-probe';
await mkdir(outDir, { recursive: true });
await esbuild.build({ entryPoints: ['tests/stand-probe-page.ts'], bundle: true, format: 'esm', outfile: `${outDir}/page.js`, logLevel: 'error' });
await writeFile(`${outDir}/index.html`, '<!doctype html><meta charset="utf-8"><style>html,body{margin:0;height:100%}canvas{width:100vw;height:100vh;display:block}</style><canvas id="cv"></canvas><script type="module" src="page.js"></script>');
const server = createServer(async (req, res) => {
  const path = new URL(req.url, 'http://x').pathname;
  try { const body = await readFile(`${outDir}${path === '/' ? '/index.html' : path}`); res.writeHead(200, { 'Content-Type': path.endsWith('.js') ? 'text/javascript' : 'text/html' }).end(body); }
  catch { res.writeHead(404).end(); }
}).listen(0);
const args = process.env.GPU ? ['--enable-gpu', '--ignore-gpu-blocklist'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
const browser = await chromium.launch({ args, ...(process.env.GPU ? { headless: false } : {}) });
const [W, H] = (process.env.VIEW || '1920x1200').split('x').map(Number);
const page = await browser.newPage({ viewport: { width: W, height: H } });
page.setDefaultTimeout(300000);
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
await page.goto(`http://127.0.0.1:${server.address().port}/`);
await page.waitForFunction(() => window.ready, null, { timeout: 60000 }).catch(() => errors.push('Testseite startet nicht'));
const SHOTS = [
  ['1-ohne-dach', 0, [-24, 13, 22], [0.8, 4.6, -4.5], 31],
  ['2-kragdach', 1, [-24, 13, 22], [0.8, 4.6, -4.5], 31],
  ['3-fachwerkdach', 2, [-24, 13, 22], [0.8, 4.6, -4.5], 31],
  ['4-nah-sitze', 0, [-3.5, 6.2, 3.8], [1.5, 3.6, -3.5], 40],
  ['5-nah-treppe-unterseite', 0, [-14, 3.2, 3], [-6, 2.5, -4.5], 42],
  ['6-nah-fachwerk-von-unten', 2, [4, 4.5, 1.5], [0, 9.5, -4], 55],
];
const only = process.argv[3];
for (const [name, stage, cam, look, fov] of SHOTS) {
  if (only && !name.startsWith(only)) continue;
  const t0 = Date.now();
  const info = await page.evaluate(([s, c, l, f]) => window.show(s, c, l, f), [stage, cam, look, fov]).catch((e) => { errors.push(`${name}: ${e.message}`); return null; });
  await page.screenshot({ path: `${outDir}/${name}.png` });
  console.log(`${name}.png  ${Date.now() - t0} ms`, JSON.stringify(info));
}
await browser.close(); server.close();
if (errors.length) { console.log('FEHLER:\n' + errors.join('\n')); process.exit(1); }
