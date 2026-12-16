// Prüfbilder der Fotoqualität im Spiel-Stadion (hohe Grafikstufe, stadium3d-page.ts).
//   node tests/stadium-hifi-shots.mjs [ausgabeordner] [filter]   (GPU=1 = echte Grafikkarte, VIEW=1600x900)
// Jede Zeile: Dateiname, Funktion der Testseite, Argumente.
import * as esbuild from 'esbuild';
import { createServer } from 'node:http';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';

const outDir = process.argv[2] || 'test-output/stadium-hifi';
const only = process.argv[3];
const [W, H] = (process.env.VIEW || '1600x900').split('x').map(Number);
// Satz „e0“ … „e4“: je Epoche alle fünf Typen von schräg oben und von außen näher
const SET = process.env.SET;
const YEARS = [1975, 1988, 2003, 2022, 2030];
const SHOTS = SET === 'cards' ? [0, 1, 2, 3, 4].flatMap((e) => 'ABCDE'.split('').map((l) => [`style-${l}-${YEARS[e]}`, 'showCard', [l + e]])) : SET?.startsWith('e') ? 'ABCDE'.split('').flatMap((l, i) => [
  [`${SET}-${i + 1}${l.toLowerCase()}-oben`, 'showStyle', [l + SET[1], 3.95, 0.42, 1.55]],
  [`${SET}-${i + 1}${l.toLowerCase()}-aussen`, 'showStyle', [l + SET[1], 2.6, 0.2, Number(SET[1]) >= 3 ? 1.4 : 0.95]],
]) : [
  ['01-a0-ueberblick', 'showStyle', ['A0', 3.95, 0.42, 1.6]],
  ['02-c2-ueberblick', 'showStyle', ['C2', 3.95, 0.42, 1.6]],
  ['03-c2-tribuene', 'showStyle', ['C2', 0.5, 0.2, 0.55]],
  ['04-nah-sitze', 'show', ['arena', 0, 0.2, 0.3]],
  ['05-b3-ueberblick', 'showStyle', ['B3', 3.95, 0.42, 1.6]],
];
await mkdir(outDir, { recursive: true });
await esbuild.build({ entryPoints: ['tests/stadium3d-page.ts'], bundle: true, format: 'esm', outfile: `${outDir}/page.js`, logLevel: 'error' });
await writeFile(`${outDir}/index.html`, '<!doctype html><meta charset="utf-8"><style>html,body{margin:0;height:100%}canvas{width:100vw;height:100vh;display:block}</style><canvas id="cv"></canvas><script type="module" src="page.js"></script>');
const server = createServer(async (req, res) => {
  const path = new URL(req.url, 'http://x').pathname;
  try {
    if (path.startsWith('/assets/trophies3d/')) { res.writeHead(200).end(await readFile(`images/trophies3d/${path.slice(19)}`)); return; }
    for (const pre of ['/surfaces/', '/facades/', '/models/', '/flora/']) if (path.startsWith(pre)) { res.writeHead(200).end(await readFile(`images/stadium3d${path}`)); return; }
    const body = await readFile(`${outDir}${path === '/' ? '/index.html' : path}`); res.writeHead(200, { 'Content-Type': path.endsWith('.js') ? 'text/javascript' : 'text/html' }).end(body);
  } catch { res.writeHead(404).end(); }
}).listen(0);
const args = process.env.GPU ? ['--ignore-gpu-blocklist', '--enable-gpu'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
const browser = await chromium.launch({ args, channel: process.env.CHANNEL });
const page = await browser.newPage({ viewport: { width: W, height: H } });
page.setDefaultTimeout(300000);
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
await page.goto(`http://127.0.0.1:${server.address().port}/`);
await page.waitForFunction(() => window.ready, null, { timeout: 30000 }).catch(() => errors.push('Testseite startet nicht'));
for (const [name, fn, a] of SHOTS) {
  if (only && !name.includes(only)) continue;
  const t0 = Date.now();
  await page.evaluate(([f, x]) => window[f](...x), [fn, a]).catch((e) => errors.push(`${name}: ${e.message}`));
  await page.waitForTimeout(800); await page.evaluate(() => window.stillAgain?.());
  await page.screenshot({ path: `${outDir}/${name}.png` });
  const perf = await page.evaluate(() => { const p = window.perf?.(true, 1); return p && { calls: p.calls, tris: Math.round(p.triangles), other: Math.round(p.otherTris) }; }).catch(() => null);
  console.log(`${name}.png  ${Date.now() - t0} ms`, perf ? JSON.stringify(perf) : '');
}
await browser.close(); server.close();
console.log(errors.length ? `Fehler:\n${errors.join('\n')}` : 'ok, keine JS-Fehler');
process.exit(errors.length ? 1 : 0);
