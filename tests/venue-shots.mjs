// Bilder der Vereinsbauten rund ums Stadion (venues.ts): je Bau aus der Nähe, je Epoche.
//   node tests/venue-shots.mjs [ausgabeordner] [jahr,jahr] [stufe] [bau,bau]  (Bau auch free_az_el_zoom_px_pz)
import * as esbuild from 'esbuild';
import { createServer } from 'node:http';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';

const outDir = process.argv[2] || 'test-output/venues';
const years = (process.argv[3] || '1975,2025').split(',').map(Number);
const lv = Number(process.argv[4] || 3);
const keys = (process.argv[5] || 'tickets,catering,merchandising,megastore,parking,hospitality,vereinsheim,fanZone,museum,overview').split(',');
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
const browser = await chromium.launch(gpu ? { channel: 'chrome', headless: false, args: ['--window-position=-2400,0'] } : { channel: 'chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
page.setDefaultTimeout(180000);
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => { if (m.type() === 'error') { if (!m.text().includes("Failed to load resource")) errors.push(m.text()); } });
await page.goto(`http://127.0.0.1:${server.address().port}/`);
await page.waitForFunction(() => window.ready, null, { timeout: 30000 }).catch(() => errors.push('Testseite startet nicht'));
const VIEW = { overview: [0.5, 0.7, 2.2], parkingNear: [0.3, 0.32, 0.2], carNear: [0.2, 0.22, 0.09], gate: [3.6, 0.3, 0.14], gateNear2: [0.5, 0.35, 0.14], carNear2: [2.6, 0.3, 0.1], megastoreNear: [0.55, 0.15, 0.25], megastoreNear2: [-0.45, 0.18, 0.22], vereinsheimNear: [0.35, 0.25, 0.16], museumNear: [0.35, 0.25, 0.22], hospitalityNear: [0.35, 0.25, 0.22], merchandisingNear: [0.35, 0.22, 0.14], ticketsNear: [0.3, 0.25, 0.16], tickets: [0.9, 0.55, 0.45], parking: [0.5, 0.5, 0.75], fanZone: [0.4, 0.45, 0.6], megastore: [0.4, 0.3, 0.55], hospitality: [0.4, 0.3, 0.5] };
for (const y of years) for (const k of keys) {
  const [az, el, zoom] = VIEW[k] ?? [0.45, 0.28, 0.4];
  // Blick von außen auf die Front: Kamera-Azimut relativ zur Lage des Baus
  await page.evaluate(([yy, l, kk, a, e, z]) => window.showVenues(yy, l, kk === 'overview' ? undefined : kk.replace(/Near\d?$/, '').replace(/^car$/, 'parking'), a, e, z), [y, lv, k, az, el, zoom]).catch((e) => errors.push(`${k}: ${e.message}`));
  // freier Blick: free_az_el_zoom_px_pz (z. B. aufs Gelände)
  if (k.startsWith('free_')) await page.evaluate((v) => window.cam(...v), k.split('_').slice(1).map(Number));
  await page.screenshot({ path: `${outDir}/${y}_${k}.png` });
  console.log(`${y}_${k}.png`);
}
await browser.close(); server.close();
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
