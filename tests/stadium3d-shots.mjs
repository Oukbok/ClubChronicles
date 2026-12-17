// Bilder der 3D-Ansicht des Stadions (src/stadium3d) ohne Spiel: Beispielstadien aus mehreren Blickwinkeln.
// Prüft, dass WebGL startet, kein JS-Fehler fällt, das Bild nicht leer ist und das Standbild entsteht.
//   node tests/stadium3d-shots.mjs [ausgabeordner] [nur-dieses-beispiel]
import * as esbuild from 'esbuild';
import { createServer } from 'node:http';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';

const outDir = process.argv[2] || 'test-output/stadium3d';
const only = process.argv[3];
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
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
page.setDefaultTimeout(120000); // erstes Bild (Shader, Software-Grafik) braucht oft über 30 s
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
await page.goto(`http://127.0.0.1:${server.address().port}/`);
await page.waitForFunction(() => window.ready, null, { timeout: 15000 }).catch(() => errors.push('Testseite startet nicht'));
const VIEWS = [['a', 0.5, 0.62, 2.5], ['b', 2.4, 0.35, 1.9], ['c', -1.2, 1.1, 2.2]];
for (const name of ['small', 'bowl', 'boxes', 'arena', 'track']) {
  if (only && only !== name) continue;
  for (const [tag, az, el, zoom] of VIEWS) {
    const t0 = Date.now();
    const frames = await page.evaluate(([n, a, e, z]) => window.show(n, a, e, z), [name, az, el, zoom]).catch((e) => { errors.push(`${name}: ${e.message}`); return 0; });
    if (!frames) errors.push(`${name}/${tag}: kein Bild gezeichnet`);
    const png = await page.screenshot({ path: `${outDir}/${name}_${tag}.png` });
    if (png.length < 40000) errors.push(`${name}/${tag}: Bild wirkt leer (${png.length} Bytes)`);
    console.log(`${name}_${tag}.png  ${Date.now() - t0} ms`);
  }
}
// Nah: einzelne Sitze und Zuschauer aus der Nähe (hohe Grafikstufe)
if (!only || only === 'near') {
  await page.evaluate(() => window.show('arena', 0, 0.2, 0.3));
  await page.screenshot({ path: `${outDir}/near_seats.png` });
  await page.evaluate(() => window.showCrowd(0.8, true, 'arena', 0, 0.2, 0.3));
  await page.screenshot({ path: `${outDir}/near_crowd.png` });
  await page.evaluate(() => window.dayAgain());
}
// Stile: alle 40 Ausprägungen (acht Linien, fünf Epochen) müssen sich zeichnen lassen
for (const line of 'ABCDEFGH') for (let ep = 0; ep < 5; ep++) {
  const key = line + ep;
  if (only && only !== 'styles' && only !== key) continue;
  const frames = await page.evaluate((k) => window.showStyle(k), key).catch((e) => { errors.push(`Stil ${key}: ${e.message}`); return 0; });
  if (!frames) errors.push(`Stil ${key}: kein Bild gezeichnet`);
  const png = await page.screenshot({ path: `${outDir}/style_${key}.png` });
  if (png.length < 40000) errors.push(`Stil ${key}: Bild wirkt leer`);
}
// Zehn Vorschläge für die Siebziger: einheitlich (a) und gewachsen (b), je von schräg oben und aus der Nähe
if (only === 'siebziger' || only?.startsWith('x7')) for (let i = 0; i < 10; i++) for (const [tag, grown] of [['a', false], ['b', true]]) {
  if (only !== 'siebziger' && only !== 'x7' + i) continue;
  for (const [v, az, el, zoom] of [['bild', 3.95, 0.42, 1.55]]) {
    await page.evaluate(([n, g, a, e, z]) => window.showSeventies(n, g, a, e, z), [i, grown, az, el, zoom]).catch((e) => errors.push(`Siebziger ${i}${tag}: ${e.message}`));
    await page.waitForTimeout(600); await page.evaluate(() => window.stillAgain?.());
    await page.screenshot({ path: `${outDir}/siebziger_${i}${tag}_${v}.png` });
  }
}
// Flutlichtmast von hinten (Fehler Pascal 15.12.2026: helle Punkte auf der Rückseite)
if (only === 'flutlicht') for (const [i, az] of [3.95, 3.6, 4.3].entries()) {
  await page.evaluate((a) => window.showProposal('X', 0, false, a, 0.5, 1.6, -62, -44), az);
  await page.waitForTimeout(600); await page.evaluate(() => window.stillAgain?.());
  await page.screenshot({ path: `${outDir}/flutlicht_${i}.png` });
}
// Zehn Vorschläge für die Epoche ab 2030: einheitlich (a) und gewachsen (b)
if (only === 'dreissiger' || only?.startsWith('v3')) for (let i = 0; i < 10; i++) for (const [tag, grown] of [['a', false], ['b', true]]) {
  if (only !== 'dreissiger' && only !== 'v3' + i) continue;
  await page.evaluate(([n, g]) => window.showProposal('V', n, g, 3.95, 0.42, 1.8), [i, grown]).catch((e) => errors.push(`Dreißiger ${i}${tag}: ${e.message}`));
  await page.waitForTimeout(600); await page.evaluate(() => window.stillAgain?.());
  await page.screenshot({ path: `${outDir}/dreissiger_${i}${tag}_bild.png` });
}
// Zehn Vorschläge für die Epoche ab 2022: einheitlich (a) und gewachsen (b)
if (only === 'zwanziger' || only?.startsWith('w2')) for (let i = 0; i < 10; i++) for (const [tag, grown] of [['a', false], ['b', true]]) {
  if (only !== 'zwanziger' && only !== 'w2' + i) continue;
  await page.evaluate(([n, g]) => window.showProposal('W', n, g, 3.95, 0.42, 1.75), [i, grown]).catch((e) => errors.push(`Zwanziger ${i}${tag}: ${e.message}`));
  await page.waitForTimeout(600); await page.evaluate(() => window.stillAgain?.());
  await page.screenshot({ path: `${outDir}/zwanziger_${i}${tag}_bild.png` });
}
// Zehn Vorschläge für die Epoche ab 2003: einheitlich (a) und gewachsen (b)
if (only === 'nuller' || only?.startsWith('z0')) for (let i = 0; i < 10; i++) for (const [tag, grown] of [['a', false], ['b', true]]) {
  if (only !== 'nuller' && only !== 'z0' + i) continue;
  await page.evaluate(([n, g]) => window.showProposal('Z', n, g, 3.95, 0.42, 1.75), [i, grown]).catch((e) => errors.push(`Nuller ${i}${tag}: ${e.message}`));
  await page.waitForTimeout(600); await page.evaluate(() => window.stillAgain?.());
  await page.screenshot({ path: `${outDir}/nuller_${i}${tag}_bild.png` });
}
// Anzeige zur Wahl (ab 2003): LED-Videowand, Würfel, Videowand plus Würfel, moderner Würfel
if (only === 'anzeige') for (const b of ['led', 'cube', 'ledcube', 'modcube']) {
  await page.evaluate((k) => { window.proposalBoard = k; window.showProposal('Z', 1, false, 1.3, 0.16, 0.6); }, b);
  await page.waitForTimeout(600); await page.evaluate(() => window.stillAgain?.());
  await page.screenshot({ path: `${outDir}/anzeige_${b}.png` });
  await page.evaluate(() => { window.proposalBoard = undefined; });
}
// Anzeigen in allen 40 Stilen: innen (a) und von oben (b)
if (only === 'stilanzeigen' || only?.startsWith('sa')) for (const line of 'ABCDEFGH') for (let ep = 0; ep < 5; ep++) for (const [tag, cam] of [['a', [1.3, 0.16, 0.6]], ['b', [3.95, 0.7, 1.3]]]) {
  const key = line + ep;
  if (only !== 'stilanzeigen' && only !== 'sa' + key) continue;
  await page.evaluate(([k, c]) => window.showStyleBoards(k, c[0], c[1], c[2]), [key, cam]).catch((e) => errors.push(`Anzeigen ${key}: ${e.message}`));
  await page.waitForTimeout(500); await page.evaluate(() => window.stillAgain?.());
  await page.screenshot({ path: `${outDir}/sa_${tag}_${key}.png` });
}
// Kombinierte Anzeigen (Wunsch Pascal 15.12.2026): Videoring ums Stadion, Videoring am Dach, dazu Wände und Würfel
if (only === 'ringe') for (const [name, boards, cam] of [
  ['ring', [{ kind: 'ring', spots: [] }], [1.3, 0.16, 0.6]],
  ['halo', [{ kind: 'halo', spots: [] }], [1.3, 0.16, 0.6]],
  ['alles', [{ kind: 'elektro', spots: ['nw'] }, { kind: 'led', spots: ['north', 'south'] }, { kind: 'modcube', spots: ['center'] }], [1.3, 0.16, 0.6]],
  ['ringe_oben', [{ kind: 'ring', spots: [] }, { kind: 'halo', spots: [] }], [3.95, 0.7, 1.3]],
  ['halo_rang', [{ kind: 'halo', spots: [] }, { kind: 'ring', spots: [] }], [1.57, 0.3, 0.95]],
  ['halo_rang2', [{ kind: 'halo', spots: [] }, { kind: 'modcube', spots: ['center'] }], [0.4, 0.36, 1.05]],
]) {
  await page.evaluate(([b, c]) => { window.proposalBoards = b; window.showProposal('W', 4, false, c[0], c[1], c[2]); }, [boards, cam]);
  await page.waitForTimeout(600); await page.evaluate(() => window.stillAgain?.());
  await page.screenshot({ path: `${outDir}/ringe_${name}.png` });
  await page.evaluate(() => { window.proposalBoards = undefined; });
}
// Zehn Vorschläge für die Epoche ab 1988: einheitlich (a) und gewachsen (b)
if (only === 'achtziger' || only?.startsWith('y8')) for (let i = 0; i < 10; i++) for (const [tag, grown] of [['a', false], ['b', true]]) {
  if (only !== 'achtziger' && only !== 'y8' + i) continue;
  await page.evaluate(([n, g]) => window.showProposal('Y', n, g, 3.95, 0.42, n === 7 || n === 8 ? 1.9 : 1.55), [i, grown]).catch((e) => errors.push(`Achtziger ${i}${tag}: ${e.message}`));
  await page.waitForTimeout(600); await page.evaluate(() => window.stillAgain?.());
  await page.screenshot({ path: `${outDir}/achtziger_${i}${tag}_bild.png` });
}
// Von innen: weit hineingezoomt, Blick vom Rasen auf die Tribünen (leer und am Spieltag)
if (!only || only === 'innen') {
  await page.evaluate(() => window.show('arena', 0.4, 0.12, 0.2));
  await page.screenshot({ path: `${outDir}/innen_leer.png` });
  await page.evaluate(() => window.showCrowd(0.9, false, 'boxes', 2.2, 0.08, 0.12));
  const png = await page.screenshot({ path: `${outDir}/innen_spieltag.png` });
  if (png.length < 40000) errors.push('Innenansicht: Bild wirkt leer');
  await page.evaluate(() => window.dayAgain());
}
// Neubau aus einem Guss: rundum dieselben Ränge
for (const [cap, standing] of [[49500, 2], [30000, 0]]) {
  if (only && only !== 'neubau') continue;
  if (!(await page.evaluate(([c, st]) => window.showRebuild(c, st), [cap, standing]).catch((e) => { errors.push(`Neubau: ${e.message}`); return 0; }))) errors.push('Neubau: kein Bild');
  await page.screenshot({ path: `${outDir}/neubau_${cap}.png` });
}
// Spieltag: halb voll am Tag, voll am Abend, großes Stadion am Abend
for (const [tag, rate, night, sample] of [['tag', 0.5, false, 'boxes'], ['abend', 0.95, true, 'boxes'], ['gross', 0.9, true, 'arena']]) {
  if (only && only !== 'crowd') continue;
  const n = await page.evaluate(([r, nt, s]) => window.showCrowd(r, nt, s), [rate, night, sample]).catch((e) => { errors.push(`Spieltag: ${e.message}`); return 0; });
  if (!n) errors.push(`Spieltag ${tag}: keine Zuschauer`);
  await page.screenshot({ path: `${outDir}/crowd_${tag}.png` });
}
await page.evaluate(() => window.dayAgain());
// Fans und Choreos: Epochen und Länder, Derby mit Choreo und Pyro, Torjubel
for (const [tag, o] of [
  ['1978_ger', { year: 1978, cc: 'ger', sample: 'bowl' }],
  ['1986_ita_derby', { year: 1986, cc: 'ita', heat: 80, sample: 'bowl', set: { tifo: 'streamers' } }],
  ['1999_ger_mosaik', { year: 1999, cc: 'ger', heat: 75, set: { tifo: 'mosaic', tifoPattern: 'ring' } }],
  ['2008_ger_blockfahne', { year: 2008, cc: 'ger', heat: 75, set: { tifo: 'sheet', tifoPattern: 'diagonal' } }],
  ['2012_ger_pyro_abend', { year: 2012, cc: 'ger', heat: 90, night: true, set: { tifo: null, flares: 18, smoke: 0.5 } }],
  ['2024_eng', { year: 2024, cc: 'eng', heat: 50 }],
  ['2024_ger_tor', { year: 2024, cc: 'ger', heat: 40, set: { tifo: null }, goal: true }],
  ['2024_ger_nah', { year: 2024, cc: 'ger', heat: 60, set: { tifo: null }, goal: true, el: 0.12, zoom: 0.3, px: -70 }],
  ['1985_ita_nah', { year: 1985, cc: 'ita', heat: 80, sample: 'bowl', set: { tifo: null, flares: 14, smoke: 0.6 }, el: 0.14, zoom: 0.32, px: -70 }],
  ['2005_ger_vorsaenger', { year: 2005, cc: 'ger', heat: 30, set: { tifo: null, capo: true, drums: 3 }, el: 0.12, zoom: 0.14, px: -50 }],
  ['2005_ger_vorsaenger_nah', { year: 2005, cc: 'ger', heat: 30, set: { tifo: null, capo: true, drums: 3 }, az: 2.0, el: 0.1, zoom: 0.06, px: -60 }],
  ['2005_ger_vorsaenger_seite', { year: 2005, cc: 'ger', heat: 30, set: { tifo: null, capo: true, drums: 3 }, az: 2.3, el: 0.2, zoom: 0.14, px: -55 }],
  ['2024_ita_ultras_nah', { year: 2024, cc: 'ita', heat: 85, set: { tifo: null, flares: 0, smoke: 0 }, el: 0.12, zoom: 0.3, px: -70 }],
  ['2024_vip', { year: 2024, cc: 'ger', heat: 40, sample: 'arena', set: { tifo: null }, az: 3.3, el: 0.3, zoom: 0.5, pz: 115 }],
  ['2024_ger_weit', { year: 2024, cc: 'ger', heat: 75, set: { tifo: 'sheet', tifoPattern: 'halves' }, az: 0.9, el: 0.55, zoom: 2.0, px: 0 }],
]) {
  if (only && only !== 'fans') continue;
  const r = await page.evaluate((x) => window.showFans(x), o).catch((e) => { errors.push(`Fans ${tag}: ${e.message}`); return null; });
  if (!r?.counts) errors.push(`Fans ${tag}: nichts gebaut`);
  else console.log(`fans_${tag}`, JSON.stringify(r.counts));
  await page.screenshot({ path: `${outDir}/fans_${tag}.png` });
}
await page.evaluate(() => window.dayAgain());
// Finaltag: Podest mit Pokal am Tunnel, Einlaufen daran vorbei, Siegerehrung je Epoche (Kamera wie im Spiel nach dem Start)
for (const [tag, o] of [
  ['1_podest_2010', { year: 2010, phase: 'idle', az: Math.PI - 0.5, el: 0.12, zoom: 0.07, px: 1, pz: 33 }],
  ['2_einlaufen_2010', { year: 2010, phase: 'walkout', t: 9 }],
  ['3_einlaufen_1978', { year: 1978, phase: 'walkout', t: 10, trophy: 'pokal', sample: 'bowl' }],
  ['4_aufstellung_2010', { year: 2010, phase: 'walkout', t: 44, az: Math.PI - 0.2, el: 0.2, zoom: 0.3, px: 0, pz: 4 }],
  ['5_buehne_2010', { year: 2010, phase: 'award', t: 10 }],
  ['6_uebergabe_2010', { year: 2010, phase: 'award', t: 26.8 }],
  ['6b_recken_2010', { year: 2010, phase: 'award', t: 31 }],
  ['7_recken_2010_abend', { year: 2010, phase: 'award', t: 32, night: true }],
  ['8_recken_1997', { year: 1997, phase: 'award', t: 28.5, trophy: 'uefa', sample: 'boxes' }],
  ['9_recken_1978', { year: 1978, phase: 'award', t: 26, trophy: 'pokal', sample: 'bowl' }],
  ['10_recken_2010_weit', { year: 2010, phase: 'award', t: 32.5, az: 0.5, el: 0.45, zoom: 0.5, px: 0, pz: 12 }],
]) {
  if (only && only !== 'finale') continue;
  const r = await page.evaluate((x) => window.showFinal(x), o).catch((e) => { errors.push(`Finale ${tag}: ${e.message}`); return null; });
  if (!r) errors.push(`Finale ${tag}: nichts gebaut`);
  const png = await page.screenshot({ path: `${outDir}/finale_${tag}.png` });
  if (png.length < 40000) errors.push(`Finale ${tag}: Bild wirkt leer`);
  console.log(`finale_${tag}`, r);
}
if (only === 'finale') await page.evaluate(() => window.dayAgain());
// Grundstück: Grenze ohne Zukauf, mit vier und mit zwölf Grundstücken
for (const n of [0, 4, 12]) {
  if (only && only !== 'land') continue;
  if (!(await page.evaluate((x) => window.showLand(x), n).catch((e) => { errors.push(`Grundstück: ${e.message}`); return 0; }))) errors.push('Grundstück: kein Bild');
  await page.screenshot({ path: `${outDir}/land_${n}.png` });
}
// Gelände-Karte: Nachbarschaft je Lage, mit eigenen Grundstücken, und vier Nahansichten
for (const [tag, loc, own, az, el, zoom, px = 0, pz = 0] of [['innenstadt', 'innenstadt', false, 0.5, 0.9, 6.5], ['stadtteil', 'stadtteil', false, 0.5, 0.9, 6.5], ['stadtrand', 'stadtrand', true, 0.5, 0.9, 6.5],
  ['nah_a', 'stadtteil', true, 0, 0.4, 1.0, 0, -330], ['nah_b', 'stadtteil', true, 1.57, 0.4, 1.0, -330, 0], ['nah_c', 'stadtteil', true, 3.14, 0.4, 1.0, 0, 330], ['nah_d', 'stadtteil', true, 4.71, 0.4, 1.0, 330, 0], ['nah_e', 'innenstadt', false, 0.6, 0.35, 0.8, 0, -330]]) {
  if (only && only !== 'plots') continue;
  if (!(await page.evaluate((x) => window.showPlots(...x), [loc, own, az, el, zoom, px, pz]).catch((e) => { errors.push(`Gelände: ${e.message}`); return 0; }))) errors.push('Gelände: kein Bild');
  await page.screenshot({ path: `${outDir}/plots_${tag}.png` });
}
// Einrichtungen auf dem Gelände in den Stufen 1, 3 und 5 (Westseite), dazu Medizin und Reha (Ostseite)
for (const [tag, lv, a] of [['1', 1], ['3', 3], ['5', 5], ['ost', 5, [4.71, 0.6, 1.6, 370, 0]]]) {
  if (only && only !== 'plots' && only !== 'campus') continue;
  if (!(await page.evaluate(([l, x]) => window.showCampus(l, ...(x ?? [])), [lv, a]).catch((e) => { errors.push(`Einrichtungen: ${e.message}`); return 0; }))) errors.push('Einrichtungen: kein Bild');
  await page.screenshot({ path: `${outDir}/campus_${tag}.png` });
}
// Verkehr im Süden: ohne Anbindung, Busse, Straßenbahn, Stadion-Bahnhof
for (const lv of [0, 1, 2, 4]) {
  if (only && only !== 'transit') continue;
  if (!(await page.evaluate((x) => window.showTransit(x), lv).catch((e) => { errors.push(`Verkehr: ${e.message}`); return 0; }))) errors.push('Verkehr: keine Fahrzeuge');
  await page.screenshot({ path: `${outDir}/transit_${lv}.png` });
}
// Leute: Fahrgäste an Bushalt, Straßenbahn und Bahnhof (zwei Zeitpunkte), Figuren aus der Nähe
if (!only || only === 'leute') {
  for (const [tag, setup, t] of [['bus', () => window.showTransit(1, 0.5, 0.45, 0.22, 30, 240), 3], ['tram', () => window.showTransit(3, 0.35, 0.5, 0.3, 35, 240), 4], ['bahnhof', () => window.showTransit(4, 0.5, 0.3, 0.2, -6, 530), 9], ['ubahn', () => window.showTransit(3, -0.5, 0.5, 0.28, 50, 238), 42], ['schleife', () => window.showTransit(3, 0.6, 0.5, 0.35, 262, 250), 10], ['nah', () => window.showCampus(5, 1.2, 0.2, 0.07, -345, -110), 2]]) {
    await page.evaluate(setup);
    const n = await page.evaluate((x) => window.pose(x), t);
    const png = await page.screenshot({ path: `${outDir}/leute_${tag}.png` });
    if (!n) errors.push(`Leute ${tag}: keine Darsteller`);
    if (png.length < 40000) errors.push(`Leute ${tag}: Bild wirkt leer`);
  }
}
// Wege auf dem Vorplatz (paths.ts): Leute gehen über den Rundweg, nicht durch Stadion und Buden
if (only === 'wege') {
  for (const [tag, t, args] of [['oben', 20, [0.4, 1.2, 4.2]], ['ecke', 75, [0.8, 0.6, 1.1, 150, 130]]]) {
    await page.evaluate((a) => window.showWalk(...a), args);
    await page.evaluate((x) => window.pose(x), t);
    await page.screenshot({ path: `${outDir}/wege_${tag}.png` });
  }
}
// Häuser je Epoche und unkaufbare Viertel außen herum
if (!only || only === 'epoche') {
  for (const [tag, setup] of [['1975', () => window.showEra(1975)], ['2025', () => window.showEra(2025)], ['2025_stadt', () => window.showEra(2025, 'innenstadt')], ['1975_nah', () => window.showEra(1975, 'stadtteil', 0.6, 0.35, 0.5, 60, -330)], ['2025_nah', () => window.showEra(2025, 'stadtteil', 0.6, 0.35, 0.5, 60, -330)], ['2025_rand', () => window.showEra(2025, 'stadtrand', 2.2, 0.5, 2.5, 0, 0)], ['kiosk', () => window.show('boxes', 2.2, 0.5, 2.6)]]) {
    await page.evaluate(setup).catch((e) => errors.push(`Epoche ${tag}: ${e.message}`));
    await page.screenshot({ path: `${outDir}/epoche_${tag}.png` });
  }
}
// Häuser mit Fassadenbild (facadeHouses.ts): Viertel 1975 aus der Nähe
if (only === 'haeuser') {
  for (const [tag, loc, az, el, zoom, px, pz] of [['nah1', 'stadtteil', 0.6, 0.22, 0.16, 75, -345], ['g5', 'stadtteil', 0.6, 0.25, 0.3, -60, -480], ['g6', 'stadtteil', 2.2, 0.3, 0.3, 60, -330], ['weit', 'stadtteil', 0.6, 0.45, 0.9, 0, -420], ['block', 'stadtteil', 0.5, 0.35, 0.5, -185, -410], ['klein', 'stadtteil', 0.6, 0.4, 0.3, -60, 290], ['klein2', 'stadtteil', 0.6, 0.25, 0.14, -60, 290], ['stadt', 'innenstadt', 0.6, 0.4, 0.8, 0, -420]]) {
    await page.evaluate(([l, a, e, z, x, y]) => window.showEra(1975, l, a, e, z, x, y), [loc, az, el, zoom, px, pz]).catch((e) => errors.push(`Häuser ${tag}: ${e.message}`));
    await page.waitForTimeout(1500); await page.evaluate(() => window.stillAgain?.());
    await page.screenshot({ path: `${outDir}/haeuser_${tag}.png` });
  }
}
// Außenhülle (hull.ts): drei Arten, Tag und Abend, von außen und von innen
if (only === 'huelle') {
  for (const kind of ['lattice', 'light', 'green']) for (const [tag, night, az, el, zoom] of [['tag', false, 0.6, 0.42, 2.6], ['nah', false, 1.57, 0.12, 1.5], ['abend', true, 0.6, 0.42, 2.6], ['oben', false, 0.9, 0.9, 2.4]]) {
    await page.evaluate(([k, n, a, e, z]) => window.showHull(k, n, a, e, z), [kind, night, az, el, zoom]).catch((e) => errors.push(`Hülle ${kind}: ${e.message}`));
    await page.screenshot({ path: `${outDir}/huelle_${kind}_${tag}.png` });
  }
  await page.evaluate(() => window.dayAgain());
}
// Animationen: Training auf Stufe 5 und eine Rodung zu zwei Zeitpunkten – die Bilder müssen sich unterscheiden
if (!only || only === 'anim') {
  const { readFile } = await import('node:fs/promises');
  for (const [tag, setup] of [['training', () => window.showCampus(5, 1.57, 0.5, 0.75, -330, -60)], ['nah', () => window.showCampus(5, 1.57, 0.3, 0.16, -335, -35)], ['bahn', () => window.showTransit(4, 0.5, 0.3, 0.35, -20, 545)], ['rodung', () => window.showPlots('stadtteil', true, 1.57, 0.4, 0.7, -330, 60)]]) {
    await page.evaluate(setup);
    const n = await page.evaluate(() => window.pose(2));
    await page.screenshot({ path: `${outDir}/anim_${tag}_a.png` });
    await page.evaluate(() => window.pose(41.3));
    await page.screenshot({ path: `${outDir}/anim_${tag}_b.png` });
    if (!n) errors.push(`Animation ${tag}: keine Darsteller`);
    const [a, b] = await Promise.all(['a', 'b'].map((x) => readFile(`${outDir}/anim_${tag}_${x}.png`)));
    if (a.equals(b)) errors.push(`Animation ${tag}: Bild ändert sich nicht`);
  }
}
await page.evaluate(() => window.dayAgain()); // Blickpunkt zurück in die Mitte
// Baustellen in drei Bauständen
for (const [tag, p] of [['a', 0.1], ['b', 0.5], ['c', 0.9]]) {
  if (only && only !== 'sites') continue;
  const frames = await page.evaluate((x) => window.showSite(x), p).catch((e) => { errors.push(`Baustelle: ${e.message}`); return 0; });
  if (!frames) errors.push('Baustelle: kein Bild gezeichnet');
  await page.screenshot({ path: `${outDir}/site_${tag}.png` });
}
// Wetter und Tageszeit (src/weather3d): je ein Spieltag, Tribüne und Feld nah genug für Regen/Schnee
for (const [tag, wx, date, time, az, el, zoom] of [['sonne_mittag', 'sonnig', '1990-08-18', '15:30', 0.6, 0.5, 2.2], ['sonne_abend', 'sonnig', '1990-08-18', '19:30', 0.6, 0.45, 2.2],
  ['bewoelkt', 'bewoelkt', '1990-10-20', '15:30', 0.6, 0.5, 2.2], ['regen_tag', 'regen', '1990-10-20', '15:30', 0.6, 0.35, 1.3], ['regen_abend', 'regen', '1990-11-24', '20:30', 0.6, 0.35, 1.3],
  ['schnee', 'schnee', '1991-01-26', '15:30', 0.6, 0.45, 1.6], ['schnee_abend', 'schnee', '1991-02-02', '20:00', 0.6, 0.4, 1.4], ['nebel', 'nebel', '1990-11-24', '15:30', 0.6, 0.45, 2.0],
  ['nebel_abend', 'nebel', '1990-12-08', '19:30', 0.6, 0.4, 2.0], ['wind', 'wind', '1990-03-31', '15:30', 0.6, 0.5, 2.2], ['flutlicht', 'bewoelkt', '1990-12-08', '20:30', 0.6, 0.45, 2.2],
  ['himmel_abend', 'sonnig', '1990-08-18', '20:15', 2.6, 0.12, 1.6], ['himmel_wolken', 'wind', '1990-03-31', '15:30', 0.6, 0.12, 1.6], ['himmel_nacht', 'bewoelkt', '1990-12-08', '20:30', 2.6, 0.12, 1.6]]) {
  if (only && only !== 'weather' && only !== tag) continue;
  const r = await page.evaluate(([w, d, t, a, e, z]) => window.showWeather(w, d, t, 'boxes', a, e, z, 12.5), [wx, date, time, az, el, zoom]).catch((e) => { errors.push(`Wetter ${tag}: ${e.message}`); return null; });
  if (!r?.frames) errors.push(`Wetter ${tag}: kein Bild gezeichnet`);
  await page.screenshot({ path: `${outDir}/weather_${tag}.png` });
  if (r) console.log(`weather_${tag}.png  ${r.weather}  Sonne ${r.c.sunElevation.toFixed(1)}°  ${r.c.temp} °C${r.c.floodOn ? '  Flutlicht' : ''}`);
}
await page.evaluate(() => window.dayAgain());
// Anklicken: Jeder Block und jeder Platz hat einen sichtbaren Punkt, an dem er getroffen wird (auch leere Bauplätze)
if (!only) {
  await page.evaluate(() => window.show('boxes', 0.5, 0.75, 2.6));
  for (const t of [{ block: 'main_m' }, { block: 'opp_s' }, { block: 'north_e' }, { block: 'curve_se' }, { venue: 'parking' }, { venue: 'catering' }, { venue: 'museum' }]) {
    const p = await page.evaluate((x) => window.screenOf(x), t);
    if (!p) { errors.push(`Nicht anklickbar: ${JSON.stringify(t)}`); continue; }
    const hit = await page.evaluate(([x, y]) => window.pick(x, y), [p.x, p.y]);
    if (JSON.stringify(hit) !== JSON.stringify(t)) errors.push(`Klick auf ${JSON.stringify(t)} trifft ${JSON.stringify(hit)}`);
  }
}
if (!only) {
  const len = await page.evaluate(() => window.still('boxes')).catch((e) => { errors.push(`Standbild: ${e.message}`); return 0; });
  if (len < 20000) errors.push(`Standbild zu klein (${len} Zeichen)`);
}
console.log(errors.length ? 'FEHLER:\n' + errors.join('\n') : 'ok, keine JS-Fehler');
await browser.close(); server.close();
process.exit(errors.length ? 1 : 0);
