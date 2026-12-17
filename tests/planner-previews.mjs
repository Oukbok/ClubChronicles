// Vorschaubilder der Planer-Kacheln aus dem 3D-Modell (Wunsch Pascal 17.12.2026: Stadion bleibt beim Durchklicken stehen,
// nur die Tribünen ändern sich). Testseite tests/planner-preview-page.ts, je Bildsatz feste Kamera.
//   node tests/planner-previews.mjs [filter]   → PNG 800 × 600 in test-output/planner-previews/ und
//                                                 images/stadium-planner/<name>.webp (400 × 300, Pillow)
//   filter = Teile von Namen mit Komma, z. B. „style-C-2022,goal“. WEBP=0 = nur PNGs.  GPU=1 = echte Grafikkarte
import * as esbuild from 'esbuild';
import { createServer } from 'node:http';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';

const only = process.argv[2];
const outDir = process.env.OUT || 'test-output/planner-previews';
const done = [];
const YEARS = [1975, 1988, 2003, 2022, 2030];
const NAMES = [
  'goal-0', 'goal-1', 'goal-2', 'corner-open', 'corner-low', 'corner-full', 'roof-none', 'roof-partial', 'roof-full',
  'vip-none', 'vip-mid', 'vip-all', 'seat-steh', 'seat-bank', 'seat-schale', 'seat-komfort', 'seat-business',
  'space-tight', 'space-normal', 'space-wide',
  ...['none', 'none-wall', 'hand', 'elektro', 'video', 'led', 'ring', 'cube', 'modcube', 'halo'].map((k) => `board-${k}`),
  'ads-holz', 'ads-druck', 'ads-prisma', 'ads-led', 'track-0', 'track-1',
  ...YEARS.flatMap((y, e) => (e >= 3 ? 'ABCDEFGH' : 'ABCDE').split('').map((l) => `style-${l}-${y}`)),
];
await mkdir(outDir, { recursive: true });
await esbuild.build({ entryPoints: ['tests/planner-preview-page.ts'], bundle: true, format: 'esm', outfile: `${outDir}/page.js`, logLevel: 'error' });
await writeFile(`${outDir}/index.html`, '<!doctype html><meta charset="utf-8"><style>html,body{margin:0;height:100%}canvas{width:100vw;height:100vh;display:block}</style><canvas id="cv"></canvas><script type="module" src="page.js"></script>');
const server = createServer(async (req, res) => {
  const path = new URL(req.url, 'http://x').pathname;
  try {
    for (const pre of ['/surfaces/', '/facades/', '/models/', '/flora/']) if (path.startsWith(pre)) { res.writeHead(200).end(await readFile(`images/stadium3d${path}`)); return; }
    const body = await readFile(`${outDir}${path === '/' ? '/index.html' : path}`); res.writeHead(200, { 'Content-Type': path.endsWith('.js') ? 'text/javascript' : 'text/html' }).end(body);
  } catch { res.writeHead(404).end(); }
}).listen(0);
const args = process.env.GPU ? ['--ignore-gpu-blocklist', '--enable-gpu'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
const browser = await chromium.launch({ args, channel: process.env.CHANNEL });
// 800 × 600 (4:3 wie die Kachel), verkleinert auf 400 × 300
const page = await browser.newPage({ viewport: { width: 800, height: 600 } });
page.setDefaultTimeout(600000);
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
await page.goto(`http://127.0.0.1:${server.address().port}/`);
await page.waitForFunction(() => window.ready, null, { timeout: 60000 }).catch(() => errors.push('Testseite startet nicht'));
for (const name of NAMES) {
  if (only && !only.split(',').some((f) => name.includes(f))) continue;
  const t0 = Date.now();
  await page.evaluate((n) => window.shot(n), name).catch((e) => errors.push(`${name}: ${e.message}`));
  await page.waitForTimeout(500); await page.evaluate((n) => window.shot(n), name);
  await page.screenshot({ path: `${outDir}/${name}.png` });
  console.log(`${name}  ${Date.now() - t0} ms`);
  done.push(name);
}
await browser.close(); server.close();
if (process.env.WEBP !== '0' && done.length) {
  const py = 'import sys\nfrom PIL import Image\nsrc, dst = sys.argv[1], sys.argv[2]\nfor n in sys.argv[3:]:\n  Image.open(f"{src}/{n}.png").convert("RGB").resize((400, 300), Image.LANCZOS).save(f"{dst}/{n}.webp", quality=86, method=6)';
  execFileSync('python3', ['-c', py, outDir, 'images/stadium-planner', ...done], { stdio: 'inherit' });
  console.log(`${done.length} Bilder → images/stadium-planner/*.webp`);
}
console.log(errors.length ? `Fehler:\n${errors.join('\n')}` : 'ok, keine JS-Fehler');
process.exit(errors.length ? 1 : 0);
