// Video vom Finaltag (Einlaufen + Siegerehrung 2010) als MP4: Bild für Bild über poseAt, Kamerafahrt, ffmpeg.
//   node tests/final-video.mjs [ausgabeordner] [walkout|award]   (GPU=1 auf einem PC mit Grafikkarte; ffmpeg nötig)
import * as esbuild from 'esbuild';
import { createServer } from 'node:http';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';

const outDir = process.argv[2] || 'test-output/final-video';
const only = process.argv[3];
const FPS = 25;
await mkdir(outDir, { recursive: true });
await esbuild.build({ entryPoints: ['tests/stadium3d-page.ts'], bundle: true, format: 'esm', outfile: `${outDir}/page.js`, logLevel: 'error' });
await writeFile(`${outDir}/index.html`, '<!doctype html><meta charset="utf-8"><style>html,body{margin:0;height:100%}canvas{width:100vw;height:100vh;display:block}</style><canvas id="cv"></canvas><script type="module" src="page.js"></script>');
const server = createServer(async (req, res) => {
  const path = new URL(req.url, 'http://x').pathname;
  try {
    if (path.startsWith('/assets/trophies3d/')) { const glb = await readFile(`images/trophies3d/${path.slice(19)}`); res.writeHead(200, { 'Content-Type': 'model/gltf-binary' }).end(glb); return; }
    if (path.startsWith('/surfaces/')) { const jpg = await readFile(`images/stadium3d${path}`); res.writeHead(200, { 'Content-Type': 'image/jpeg' }).end(jpg); return; }
    if (path.startsWith('/facades/')) { const jpg = await readFile(`images/stadium3d${path}`); res.writeHead(200, { 'Content-Type': 'image/jpeg' }).end(jpg); return; }
    if (path.startsWith('/models/')) { const glb = await readFile(`images/stadium3d${path}`); res.writeHead(200, { 'Content-Type': 'model/gltf-binary' }).end(glb); return; }
    const body = await readFile(`${outDir}${path === '/' ? '/index.html' : path}`); res.writeHead(200, { 'Content-Type': path.endsWith('.js') ? 'text/javascript' : 'text/html' }).end(body);
  }
  catch { res.writeHead(404).end(); }
}).listen(0);
// GPU=1: echte Grafikkarte (PC), sonst Software-Rendering (Cloud, ≈ 6 s je Bild)
const browser = await chromium.launch(process.env.GPU ? { headless: false, args: ['--ignore-gpu-blocklist', '--enable-gpu'] } : { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });

page.on('pageerror', (e) => console.log('ERR', e.message));
await page.goto(`http://127.0.0.1:${server.address().port}/`);
await page.waitForFunction(() => window.ready, null, { timeout: 15000 });
import { execFileSync } from 'node:child_process';
const lerp = (a, b, k) => a + (b - a) * k, ease = (k) => k * k * (3 - 2 * k);
const camAt = (keys, t) => { let i = 0; while (i < keys.length - 2 && t > keys[i + 1][0]) i++;
  const [t0, a] = keys[i], [t1, b] = keys[i + 1]; const k = ease(Math.max(0, Math.min(1, (t - t0) / (t1 - t0))));
  return Object.fromEntries(Object.keys(a).map((n) => [n, lerp(a[n], b[n], k)])); };
let n = 0;
await mkdir(`${outDir}/frames`, { recursive: true });
for (const phase of (only ? [only] : ['walkout', 'award'])) {
  console.log('baue', phase); await page.evaluate((x) => window.showFinal(x), { year: 2010, phase, t: 0 }); console.log('steht');
  const len = await page.evaluate(() => window.finalLength());
  const c = await page.evaluate(() => window.finalCam());
  const keys = phase === 'walkout'
    ? [[0, { ...c, az: c.az - 0.25, zoom: c.zoom * 0.8 }], [len * 0.45, { ...c }], [len - 4, { ...c, az: c.az + 0.25, el: c.el + 0.08, zoom: c.zoom * 2.2, pz: c.pz + 6 }], [len, { ...c, az: c.az + 0.3, el: c.el + 0.1, zoom: c.zoom * 2.4, pz: c.pz + 6 }]]
    : [[0, { ...c, zoom: c.zoom * 1.6, el: c.el + 0.08 }], [len * 0.55, { ...c }], [len - 10, { ...c, zoom: c.zoom * 0.85 }], [len, { ...c, az: c.az + 0.25, zoom: c.zoom * 1.1 }]];
  console.log(phase, 'Länge', len.toFixed(1), 's');
  for (let f = 0; f <= len * FPS; f++) {
    const t = f / FPS;
    await page.evaluate(([t, cam]) => window.finalFrame(t, cam), [t, camAt(keys, t)]);
    await page.screenshot({ path: `${outDir}/frames/${String(n++).padStart(5, '0')}.jpg`, type: 'jpeg', quality: 90 });
    if (f % 250 === 0) console.log(phase, t.toFixed(0), 's');
  }
}
await browser.close(); server.close();
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', `${outDir}/frames/%05d.jpg`, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', '-movflags', '+faststart', `${outDir}/finaltag.mp4`]);
console.log('fertig', n, 'Bilder');
