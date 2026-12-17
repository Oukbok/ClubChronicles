// Bilder vom Training auf den Plätzen der Einrichtungen (drills.ts), Stufe und Zeitpunkt wählbar.
//   node tests/drill-shots.mjs [ausgabeordner] [zeit,zeit] [stufe] [az_el_zoom_px_pz,…]
import * as esbuild from 'esbuild';
import { createServer } from 'node:http';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';

const outDir = process.argv[2] || 'test-output/venues';
const times = (process.argv[3] || '4').split(',').map(Number);
const lv = Number(process.argv[4] || 3);
const keys = (process.argv[5] || '1.57_0.75_2.6_-370_0').split(',');
await mkdir(outDir, { recursive: true });
await esbuild.build({ entryPoints: ['tests/stadium3d-page.ts'], bundle: true, format: 'esm', outfile: `${outDir}/page.js`, logLevel: 'error' });
await writeFile(`${outDir}/index.html`, '<!doctype html><meta charset="utf-8"><style>html,body{margin:0;height:100%}canvas{width:100vw;height:100vh;display:block}</style><canvas id="cv"></canvas><script type="module" src="page.js"></script>');
const server = createServer(async (req, res) => {
  const path = new URL(req.url, 'http://x').pathname;
  try {
    if (/^\/(surfaces|facades|models)\//.test(path)) { const b = await readFile(`images/stadium3d${path}`); res.writeHead(200).end(b); return; }
    const body = await readFile(`${outDir}${path === '/' ? '/index.html' : path}`); res.writeHead(200, { 'Content-Type': path.endsWith('.js') ? 'text/javascript' : 'text/html' }).end(body);
  } catch { res.writeHead(404).end(); }
}).listen(0);
const gpu = process.env.GPU === '1';
const browser = await chromium.launch(gpu ? { channel: 'chrome', headless: false, args: ['--window-position=-2400,0'] } : { ...(process.env.CHROME ? { channel: 'chrome' } : {}), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
page.setDefaultTimeout(180000);
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => { if (m.type() === 'error') { if (!m.text().includes("Failed to load resource")) errors.push(m.text()); } });
await page.goto(`http://127.0.0.1:${server.address().port}/`);
await page.waitForFunction(() => window.ready, null, { timeout: 30000 }).catch(() => errors.push('Testseite startet nicht'));
await page.waitForFunction(() => window.ceremonyModels !== undefined, null, { timeout: 60000 }).catch(() => {});
for (const k of keys) for (const t of times) {
  const [az, el, zoom, px, pz] = k.split('_').map(Number);
  await page.evaluate(([l, a, e, z, x, y]) => window.showCampus(l, a, e, z, x, y), [lv, az, el, zoom, px, pz]).catch((e) => errors.push(`${k}: ${e.message}`));
  // Spielerfiguren laden nach: kurz warten und neu aufbauen, dann Zeitpunkt stellen
  await page.waitForTimeout(1500);
  await page.evaluate(([l, a, e, z, x, y]) => window.showCampus(l, a, e, z, x, y), [lv, az, el, zoom, px, pz]);
  await page.evaluate((tt) => window.pose(tt), t);
  await page.screenshot({ path: `${outDir}/${k}_t${t}.png` });
  console.log(`${k}_t${t}.png`);
}
await browser.close(); server.close();
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
