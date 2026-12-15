// Trägheit der 3D-Ansicht messen (Stadion & Gelände): Aufbau, Treffertest beim Überfahren/Klicken, Hervorheben, Bild.
//   node tests/stadium3d-perf.mjs [GPU=1 für echte Grafikkarte]
import * as esbuild from 'esbuild';
import { createServer } from 'node:http';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';

const outDir = 'test-output/stadium3d-perf';
await mkdir(outDir, { recursive: true });
await esbuild.build({ entryPoints: ['tests/stadium3d-page.ts'], bundle: true, format: 'esm', outfile: `${outDir}/page.js`, logLevel: 'error', keepNames: true });
await writeFile(`${outDir}/index.html`, '<!doctype html><meta charset="utf-8"><style>html,body{margin:0;height:100%}canvas{width:100vw;height:100vh;display:block}</style><canvas id="cv"></canvas><script type="module" src="page.js"></script>');
const types = { js: 'text/javascript', html: 'text/html', jpg: 'image/jpeg', glb: 'model/gltf-binary', webp: 'image/webp', png: 'image/png' };
const server = createServer(async (req, res) => {
  const path = new URL(req.url, 'http://x').pathname;
  const file = path.startsWith('/assets/trophies3d/') ? `images/trophies3d/${path.slice(19)}` : /^\/(surfaces|facades|models)\//.test(path) ? `images/stadium3d${path}` : `${outDir}${path === '/' ? '/index.html' : path}`;
  let body; try { body = await readFile(file); } catch { res.writeHead(404).end(); return; }
  res.writeHead(200, { 'Content-Type': types[file.split('.').pop()] ?? 'application/octet-stream' }).end(body);
}).listen(0);
const gpu = process.env.GPU === '1';
const browser = await chromium.launch(gpu ? { channel: process.env.CHANNEL || undefined, args: ['--ignore-gpu-blocklist', '--enable-gpu'] } : { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: Number(process.env.W || 1600), height: Number(process.env.H || 900) }, deviceScaleFactor: Number(process.env.DPR || 1) });
page.setDefaultTimeout(300000);
page.on('pageerror', (e) => console.log('Fehler:', e.message));
await page.goto(`http://127.0.0.1:${server.address().port}/`);
await page.waitForFunction(() => window.ready, null, { timeout: 30000 });
if (process.env.FPS) {
  for (const [y, l, z] of [[2025, 'stadtteil', 3.3], [2025, 'stadtteil', 1.2]]) {
    console.log(y, l, z, JSON.stringify(await page.evaluate(([a, b, c]) => window.bench(a, b, c), [y, l, z])));
    for (const m of ['base', 'noshadow', 'noao', 'dpr1']) console.log('  ', JSON.stringify(await page.evaluate(([mm, nn]) => window.fps(mm, nn), [m, Number(process.env.N || 90)])));
  }
  await browser.close(); server.close(); process.exit(0);
}
if (process.env.PROF) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 200 }); await cdp.send('Profiler.start');
  await page.evaluate((y) => window.openLike(y), Number(process.env.PROF));
  const { profile } = await cdp.send('Profiler.stop');
  const byId = new Map(profile.nodes.map((n) => [n.id, n])); const self = new Map(); const dt = profile.timeDeltas; 
  profile.samples.forEach((id, i) => self.set(id, (self.get(id) ?? 0) + (dt[i] ?? 0)));
  // inklusive Zeit je Funktion
  const parent = new Map(); for (const n of profile.nodes) for (const c of n.children ?? []) parent.set(c, n.id);
  const incl = new Map(); for (const [id, t] of self) { const seen = new Set(); for (let x = id; x; x = parent.get(x)) { const n = byId.get(x); const k = `${n.callFrame.functionName || '(anon)'} ${n.callFrame.url.split('/').pop()}:${n.callFrame.lineNumber}`; if (seen.has(k)) continue; seen.add(k); incl.set(k, (incl.get(k) ?? 0) + t); } }
  const selfK = new Map(); for (const [id, t] of self) { const n = byId.get(id); const k = `${n.callFrame.functionName || '(anon)'} ${n.callFrame.url.split('/').pop()}:${n.callFrame.lineNumber}`; selfK.set(k, (selfK.get(k) ?? 0) + t); }
  console.log('INKL', [...incl].sort((a, b) => b[1] - a[1]).slice(0, 45).map(([k, t]) => `${(t / 1000).toFixed(0)} ${k}`).join('\n'));
  console.log('SELBST', [...selfK].sort((a, b) => b[1] - a[1]).slice(0, 25).map(([k, t]) => `${(t / 1000).toFixed(0)} ${k}`).join('\n'));
  await browser.close(); server.close(); process.exit(0);
}
if (process.env.OPEN) {
  await page.evaluate(() => { window.longs = []; new PerformanceObserver((l) => { for (const e of l.getEntries()) window.longs.push([Math.round(e.startTime), Math.round(e.duration)]); }).observe({ type: 'longtask', buffered: true }); });
  const t0 = await page.evaluate(() => performance.now());
  await page.evaluate((y) => window.openLike(y), Number(process.env.OPEN));
  if (process.env.PROGS) { await page.waitForTimeout(20000); console.log((await page.evaluate(() => window.openProgs())).join("\n")); await browser.close(); server.close(); process.exit(0); }
  for (let i = 0; i < Number(process.env.ROUNDS || 12); i++) { await page.waitForTimeout(5000); console.log(i, JSON.stringify(await page.evaluate(() => window.openStats()))); }
  console.log(JSON.stringify(await page.evaluate((t) => window.longs.filter((l) => l[0] > t).map((l) => [l[0] - Math.round(t), l[1]]), t0)));
  await browser.close(); server.close(); process.exit(0);
}
if (process.env.COST) { await page.evaluate(() => window.bench(2025, "stadtteil", 3.3)); console.log(await page.evaluate(() => window.pickCost())); await browser.close(); server.close(); process.exit(0); }
for (const [year, loc, zoom] of [[2025, 'stadtteil', 3.3], [2025, 'innenstadt', 5.2], [1980, 'stadtrand', 3.3]]) {
  await page.evaluate(([y, l, z]) => window.bench(y, l, z), [year, loc, zoom]); // Aufwärmen (Shader, Texturen)
  console.log(year, loc, zoom, JSON.stringify(await page.evaluate(([y, l, z]) => window.bench(y, l, z), [year, loc, zoom])));
}
await browser.close(); server.close();
