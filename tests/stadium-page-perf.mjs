// Trägheit der Seite Verein › Stadion & Gelände im echten Spiel messen (Wunsch Pascal 15.12.2026: „recht träge“).
// Misst Hänger (Bildabstand > 50 ms, lange Aufgaben) beim Öffnen, beim Überfahren mit der Maus, beim Drehen und beim
// Klick auf ein Grundstück. Vorher `npm run build`.
//   node tests/stadium-page-perf.mjs   GPU=1 (echte Grafikkarte) CHANNEL=chrome SAVE=public/saves/test-1980.txt VIEW=2560x1440
import { chromium } from 'playwright';
import { serveDist, loadSave, closeAll } from './popup-probe.mjs';
// DESKTOP=1: in der Desktop-Fassung (Electron, desktop/main.cjs) statt im Browser – siehe unten
import { waitStadium } from './stadium3d-click.mjs';

const [VW, VH] = (process.env.VIEW || '1920x1080').split('x').map(Number);
const { server, url } = serveDist();
const gpu = process.env.GPU === '1';
let browser, page, electronApp = null;
if (process.env.DESKTOP === '1') {
  // Desktop-Fassung: unverpackte App (cd desktop && npm install) oder APP=<pfad zur exe>; Spielstand wie im Browser per localStorage
  const { _electron } = await import('playwright');
  const { createRequire } = await import('node:module');
  const { resolve } = await import('node:path');
  const { mkdtempSync } = await import('node:fs');
  const { tmpdir } = await import('node:os');
  const exe = process.env.APP ? resolve(process.env.APP) : createRequire(resolve('desktop/package.json'))('electron');
  // Spielstand vorher als Datei in den Benutzerordner legen (Desktop speichert in Dateien, nicht in IndexedDB)
  const userData = mkdtempSync(`${tmpdir()}/fm-perf-`);
  const { readFile } = await import('node:fs/promises');
  const lz = (await import('lz-string')).default;
  const raw = await readFile(process.env.SAVE || 'public/saves/test-1980.txt', 'utf8');
  const json = raw.startsWith('LZ1:') ? lz.decompressFromUTF16(raw.slice(4)) : raw;
  const { createSaveFiles } = createRequire(import.meta.url)('../desktop/saves.cjs');
  await createSaveFiles(`${userData}/saves`).write('sim', { ...JSON.parse(json).meta, slot: 'sim' }, json);
  electronApp = await _electron.launch({ executablePath: exe, args: process.env.APP ? [] : [resolve('desktop')], env: { ...process.env, CLUB_CHRONICLES_USER_DATA: userData, CLUB_CHRONICLES_TEST: '1' } });
  page = await electronApp.firstWindow();
  await electronApp.evaluate(({ BrowserWindow }, [w, h]) => { const b = BrowserWindow.getAllWindows()[0]; b.setFullScreen(false); b.setContentSize(w, h); }, [VW, VH]);
  browser = { close: () => electronApp.close() };
} else {
  browser = await chromium.launch(gpu ? { channel: process.env.CHANNEL || undefined, args: ['--ignore-gpu-blocklist', '--enable-gpu'] } : { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  page = await browser.newPage({ viewport: { width: VW, height: VH } });
}
page.setDefaultTimeout(180000);
page.on('pageerror', (e) => console.log('JS-Fehler:', e.message));
await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
if (electronApp) {
  await page.waitForSelector('.st-menu', { timeout: 60000 });
  await page.click('text=Spiel laden');
  await page.click('.svb-row:has(button:has-text("Löschen")) button:has-text("Laden") >> nth=0');
  await page.waitForTimeout(1200);
} else await loadSave(page, url(), process.env.SAVE || 'public/saves/test-1980.txt');
await closeAll(page);
// HIGH=1: hohe Grafikstufe erzwingen (Software-Grafik in der Cloud wählt sonst die einfache)
if (process.env.HIGH === '1') await page.evaluate(() => localStorage.setItem('fm_stadium_quality', 'high'));
await page.evaluate(() => {
  const w = window;
  w.__t = { gaps: [], longs: [] }; w.__s3dProf = []; w.__s3dSet = [];
  new PerformanceObserver((l) => { for (const e of l.getEntries()) w.__t.longs.push([Math.round(e.startTime), Math.round(e.duration)]); }).observe({ type: 'longtask' });
  let prev = performance.now();
  const tick = () => { const n = performance.now(); if (n - prev > 50) w.__t.gaps.push([Math.round(prev), Math.round(n - prev)]); prev = n; requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
});
/** Zeiten je Bild der 3D-Ansicht (viewer.ts draw): vor dem Zeichnen, Zeichnen bis fertig, danach; Nachbearbeitung an; schnell. */
async function frames(name) {
  const f = await page.evaluate(() => { const a = window.__s3dProf ?? []; window.__s3dProf = []; return a; });
  if (!f.length) return;
  const med = (i) => { const v = f.map((x) => x[i]).sort((a, b) => a - b); return v[v.length >> 1]; };
  const max = (i) => Math.max(...f.map((x) => x[i]));
  console.log(`  Bilder ${name}: n=${f.length} vorher ${med(1)}/${max(1)} ms, zeichnen ${med(2)}/${max(2)} ms, danach ${med(3)}/${max(3)} ms (Median/Max), mit Nachbearbeitung ${f.filter((x) => x[4]).length}`);
}
/** Abschnitt messen: Hänger in [t0, jetzt]. */
async function phase(name, fn) {
  const t0 = await page.evaluate(() => performance.now());
  const w0 = Date.now();
  await fn();
  const r = await page.evaluate((t) => {
    const g = window.__t.gaps.filter((x) => x[0] >= t), l = window.__t.longs.filter((x) => x[0] >= t);
    return { gaps: g.length, worstGap: Math.max(0, ...g.map((x) => x[1])), longTasks: l.length, blockedMs: l.reduce((s, x) => s + x[1], 0), worstTask: Math.max(0, ...l.map((x) => x[1])) };
  }, t0);
  console.log(name.padEnd(22), `${Date.now() - w0} ms`.padStart(9), JSON.stringify(r));
  await frames(name);
  const sets = await page.evaluate(() => { const a = window.__s3dSet ?? []; window.__s3dSet = []; return a; });
  if (sets.length) console.log('  Aufbauten:', JSON.stringify(sets));
  // Programme, die erst beim ersten Bild entstanden: je Programm der nächste vorab übersetzte Schlüssel und die Unterschiede
  const nk = await page.evaluate(() => { const a = window.__s3dNewKeys ?? []; window.__s3dNewKeys = []; return { a, w: window.__warmKeys ?? [] }; });
  for (const k of nk.a) {
    const [nm, key] = [k.slice(0, k.indexOf('|')), k.slice(k.indexOf('|') + 1)]; const a2 = key.split(',');
    let best = '', bd = 1e9;
    for (const w of nk.w) { const b2 = w.split(','); let d = 0; for (let i = 0; i < Math.max(a2.length, b2.length); i++) if (a2[i] !== b2[i]) d++; if (d < bd) { bd = d; best = a2.map((x, i) => x !== b2[i] ? `#${i}:${b2[i]}->${x}` : '').filter(Boolean).join(' '); } }
    console.log('  NEU', nm, key.slice(0, 40), '||', best.slice(0, 220));
  }
}
await page.waitForTimeout(1500); await closeAll(page); // „Nächstes Spiel“ geht erst nach dem Laden auf
// PROF=idle,open,md (PROFMD=1 = md): Rechenzeit nach Funktionen und längste Rechenblöcke im Leerlauf, beim Öffnen, beim Spieltag
const PROF = new Set((process.env.PROF || (process.env.PROFMD ? 'md' : '')).split(',').filter(Boolean));
async function profStart(name) {
  if (!PROF.has(name)) return null;
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 200 }); await cdp.send('Profiler.start');
  return cdp;
}
async function profStop(cdp) {
  if (!cdp) return;
  {
    const { profile } = await cdp.send('Profiler.stop');
    const byId = new Map(profile.nodes.map((n) => [n.id, n])), self = new Map(), parent = new Map();
    profile.samples.forEach((id, i) => self.set(id, (self.get(id) ?? 0) + (profile.timeDeltas[i] ?? 0)));
    for (const n of profile.nodes) for (const c of n.children ?? []) parent.set(c, n.id);
    const key = (n) => `${n.callFrame.functionName || '(anon)'} ${n.callFrame.url.split('/').pop()}:${n.callFrame.lineNumber}`;
    const incl = new Map(); for (const [id, tm] of self) { const seen = new Set(); for (let x = id; x; x = parent.get(x)) { const k = key(byId.get(x)); if (seen.has(k)) continue; seen.add(k); incl.set(k, (incl.get(k) ?? 0) + tm); } }
    console.log([...incl].filter(([k]) => !/^\((idle|program|root|garbage)/.test(k)).sort((p, q) => q[1] - p[1]).slice(0, 45).map(([k, tm]) => `  PROF ${(tm / 1000).toFixed(0)} ${k}`).join('\n'));
    // längste Rechenblöcke: zusammenhängende Proben ohne Leerlauf, darin die Funktionen
    const idleId = new Set(profile.nodes.filter((n) => /^\((idle|program|root)\)/.test(n.callFrame.functionName)).map((n) => n.id));
    const segs = []; let cur = null, tAt = profile.startTime;
    profile.samples.forEach((id, i) => { tAt += profile.timeDeltas[i] ?? 0; if (idleId.has(id)) { if (cur) { segs.push(cur); cur = null; } } else { if (!cur) cur = { t0: tAt, t1: tAt, ids: [] }; cur.t1 = tAt; cur.ids.push([id, profile.timeDeltas[i + 1] ?? 0]); } });
    if (cur) segs.push(cur);
    for (const s of segs.sort((p, q) => (q.t1 - q.t0) - (p.t1 - p.t0)).slice(0, 4)) {
      const inc = new Map(); for (const [id, tm] of s.ids) { const seen = new Set(); for (let x = id; x; x = parent.get(x)) { const k = key(byId.get(x)); if (seen.has(k)) continue; seen.add(k); inc.set(k, (inc.get(k) ?? 0) + tm); } }
      console.log(`  BLOCK ${((s.t1 - s.t0) / 1000).toFixed(0)} ms bei +${((s.t0 - profile.startTime) / 1000).toFixed(0)}: ` + [...inc].filter(([k]) => !/^\((root|program)/.test(k)).sort((p, q) => q[1] - p[1]).slice(0, 14).map(([k, tm]) => `${(tm / 1000).toFixed(0)} ${k}`).join(' | '));
    }
  }
}
// SHOTS=Pfadpräfix: Bildschirmfotos nach dem Öffnen, mit Gelände-Fenster und am Spieltag
const SHOTS = process.env.SHOTS;
// PRELOAD_WAIT=ms: so lange still auf der Zentrale warten – das Spiel bereitet das Stadion im Leerlauf vor (shell/StadiumPreload.tsx)
if (process.env.PRELOAD_WAIT) await phase('Leerlauf (Vorbereiten)', async () => { const cdp = await profStart('idle'); await page.mouse.move(5, 5); await page.waitForTimeout(Number(process.env.PRELOAD_WAIT)); await profStop(cdp); });
await phase('Öffnen', async () => {
  const cdp = await profStart('open');
  await page.locator('.hd-nav-item:has-text("Verein")').first().click(); await page.waitForTimeout(250);
  await page.locator('.tn-sub-item:has-text("Stadion")').first().click();
  await waitStadium(page, 120000);
  await page.waitForTimeout(6000); // Nachladen (Modelle, Bilder) abwarten
  await profStop(cdp);
});
const box = await page.locator('.s3d-canvas').boundingBox();
console.log('  Bilder/Geometrien vorab hochgeladen [Anzahl, ms]:', JSON.stringify(await page.evaluate(() => [window.__s3dTex ?? null, window.__s3dGeo ?? null])));
// Erstes Herauszoomen und Verschieben: neue Teile (Häuser, Park, Umland) werden erst jetzt sichtbar (Hinweis Pascal 15.12.2026)
const view0 = await page.evaluate(() => { const v = document.querySelector('.s3d-canvas').stadium; return { zoom: v.zoom, px: v.px, pz: v.pz, az: v.az, el: v.el }; });
if (SHOTS) {
  await page.screenshot({ path: `${SHOTS}-offen.png` });
  // weit herausgezoomt: Grundstücke rundum mit Rahmen der kaufbaren
  const z = await page.evaluate(() => { const v = document.querySelector('.s3d-canvas').stadium; const z0 = v.zoom; v.zoom = 5.5; v.el = 1.0; v.render(); return z0; });
  await page.waitForTimeout(1500); await page.screenshot({ path: `${SHOTS}-weit.png` });
  console.log('  kaufbare Grundstücke:', await page.evaluate(() => document.querySelector('.s3d-canvas').stadium.marks.plotsBuyable?.length ?? 0));
  await page.evaluate((z0) => { const v = document.querySelector('.s3d-canvas').stadium; v.zoom = z0; v.el = 0.7; v.render(); }, z); await page.waitForTimeout(500);
}
await phase('Erstes Zoom/Verschieben', async () => {
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  for (let i = 0; i < 25; i++) { await page.mouse.wheel(0, 120); await page.waitForTimeout(16); }
  await page.mouse.down();
  for (let i = 0; i < 50; i++) await page.mouse.move(box.x + box.width / 2 - i * 8, box.y + box.height / 2 + i * 3, { steps: 2 });
  await page.mouse.up();
  for (let i = 0; i < 25; i++) { await page.mouse.wheel(0, -120); await page.waitForTimeout(16); }
  await page.waitForTimeout(400);
});
// Ansicht zurücksetzen (Zoom ist begrenzt, Hin und Zurück landet nicht am Start), damit die Tribünenklicks treffen
await page.evaluate((s) => { const v = document.querySelector('.s3d-canvas').stadium; Object.assign(v, s); v.render(); }, view0);
await page.waitForTimeout(300);
await phase('Überfahren (120 Moves)', async () => {
  for (let i = 0; i < 120; i++) { const k = i / 119; await page.mouse.move(box.x + box.width * (0.15 + 0.7 * k), box.y + box.height * (0.3 + 0.4 * Math.sin(k * 6))); }
  await page.waitForTimeout(300);
});
if (process.env.PROFCLICK) {
  const cdp = await page.context().newCDPSession(page);
  const pt = await page.evaluate(() => document.querySelector('.s3d-canvas').stadium.screenOf({ block: 'main_m' }));
  await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 300 }); await cdp.send('Profiler.start');
  const b0 = await page.evaluate(() => document.querySelector('.s3d-canvas').dataset.builds);
  const keys0 = await page.evaluate(() => document.querySelector('.s3d-canvas').stadium.renderer.info.programs.map((p) => p.cacheKey));
  await page.mouse.click(pt.x, pt.y); await page.waitForTimeout(3000);
  console.log('Aufbauten vorher/nachher', b0, await page.evaluate(() => document.querySelector('.s3d-canvas').dataset.builds));
  const keys1 = await page.evaluate(() => document.querySelector('.s3d-canvas').stadium.renderer.info.programs.map((p) => p.cacheKey));
  for (const k of keys1.filter((x) => !keys0.includes(x))) {
    let best = '', bd = 1e9; const a2 = k.split(',');
    for (const w of keys0) { const b2 = w.split(','); let d = 0; for (let i = 0; i < Math.max(a2.length, b2.length); i++) if (a2[i] !== b2[i]) d++; if (d < bd) { bd = d; best = a2.map((x, i) => x !== b2[i] ? `#${i}:${b2[i]}->${x}` : '').filter(Boolean).join(' '); } }
    console.log('NEU', k.slice(0, 50), '||', best.slice(0, 200));
  }
  const { profile } = await cdp.send('Profiler.stop');
  const byId = new Map(profile.nodes.map((n) => [n.id, n])), self = new Map(), parent = new Map();
  profile.samples.forEach((id, i) => self.set(id, (self.get(id) ?? 0) + (profile.timeDeltas[i] ?? 0)));
  for (const n of profile.nodes) for (const c of n.children ?? []) parent.set(c, n.id);
  const key = (n) => `${n.callFrame.functionName || '(anon)'} ${n.callFrame.url.split('/').pop()}:${n.callFrame.lineNumber}`;
  const incl = new Map(); for (const [id, t] of self) { const seen = new Set(); for (let x = id; x; x = parent.get(x)) { const k = key(byId.get(x)); if (seen.has(k)) continue; seen.add(k); incl.set(k, (incl.get(k) ?? 0) + t); } }
  console.log([...incl].sort((a, b) => b[1] - a[1]).slice(0, 60).map(([k, t]) => `${(t / 1000).toFixed(0)} ${k}`).join('\n'));
  await browser.close(); server.close(); process.exit(0);
}
if (process.env.PROFDRAG) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 300 }); await cdp.send('Profiler.start');
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await page.mouse.down({ button: 'right' });
  for (let i = 0; i < Number(process.env.PROFDRAG); i++) await page.mouse.move(box.x + box.width / 2 + i * 6, box.y + box.height / 2, { steps: 2 });
  await page.mouse.up({ button: 'right' }); await page.waitForTimeout(300);
  const { profile } = await cdp.send('Profiler.stop');
  const byId = new Map(profile.nodes.map((n) => [n.id, n])), self = new Map(), parent = new Map();
  profile.samples.forEach((id, i) => self.set(id, (self.get(id) ?? 0) + (profile.timeDeltas[i] ?? 0)));
  for (const n of profile.nodes) for (const c of n.children ?? []) parent.set(c, n.id);
  const key = (n) => `${n.callFrame.functionName || '(anon)'} ${n.callFrame.url.split('/').pop()}:${n.callFrame.lineNumber}`;
  const incl = new Map(); for (const [id, t] of self) { const seen = new Set(); for (let x = id; x; x = parent.get(x)) { const k = key(byId.get(x)); if (seen.has(k)) continue; seen.add(k); incl.set(k, (incl.get(k) ?? 0) + t); } }
  const selfK = new Map(); for (const [id, t] of self) { const k = key(byId.get(id)); selfK.set(k, (selfK.get(k) ?? 0) + t); }
  console.log('INKL\n' + [...incl].sort((a, b) => b[1] - a[1]).slice(0, 50).map(([k, t]) => `${(t / 1000).toFixed(0)} ${k}`).join('\n'));
  console.log('SELBST\n' + [...selfK].sort((a, b) => b[1] - a[1]).slice(0, 30).map(([k, t]) => `${(t / 1000).toFixed(0)} ${k}`).join('\n'));
  await browser.close(); server.close(); process.exit(0);
}
await phase('Drehen (rechte Taste)', async () => {
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await page.mouse.down({ button: 'right' });
  for (let i = 0; i < 60; i++) await page.mouse.move(box.x + box.width / 2 + i * 6, box.y + box.height / 2 + Math.sin(i / 8) * 40, { steps: 2 });
  await page.mouse.up({ button: 'right' }); await page.waitForTimeout(400);
});
await phase('Zoomen', async () => { for (let i = 0; i < 20; i++) { await page.mouse.wheel(0, i < 10 ? -120 : 120); await page.waitForTimeout(16); } await page.waitForTimeout(400); });
for (const id of ['main_m', 'opp_m', 'north_w']) await phase(`Klick Tribüne ${id}`, async () => {
  const p = await page.evaluate((b) => document.querySelector('.s3d-canvas').stadium.screenOf({ block: b }), id);
  if (!p) { console.log('  (nicht sichtbar)'); return; }
  await page.mouse.click(p.x, p.y); await page.waitForTimeout(1500);
  await page.keyboard.press('Escape'); await page.waitForTimeout(600);
});
await phase('Klick Grundstück', async () => {
  const p = await page.evaluate(() => { const v = document.querySelector('.s3d-canvas').stadium; const m = v.model; const id = m?.plots?.[0]?.id; return id ? v.screenOf({ plot: id }) : null; });
  if (p) { await page.mouse.click(p.x, p.y); await page.waitForTimeout(1200); } else console.log('  (kein Grundstück sichtbar)');
});
await phase('Gelände-Knopf', async () => {
  const b = page.locator('.sv-bar button:has-text("Gelände"), .sv-bar [data-key="grounds"]').first();
  if (await b.count()) {
    await b.click(); await page.waitForTimeout(2000);
    if (SHOTS) await page.screenshot({ path: `${SHOTS}-gelaende.png` });
    await page.keyboard.press('Escape'); await page.waitForTimeout(500);
    console.log('  Fenster nach Escape:', await page.locator('.sv-pop').count() ? 'noch offen' : 'zu');
  } else console.log('  (Knopf nicht gefunden)');
});
await phase('Spieltag an', async () => {
  const b = page.locator('.sv-bar button:has-text("Spieltag")').first();
  const cdp = await profStart('md');
  if (await b.count()) { await b.click(); await page.waitForTimeout(5000); } else console.log('  (Knopf nicht gefunden)');
  await profStop(cdp);
});
if (SHOTS) { await page.screenshot({ path: `${SHOTS}-spieltag.png` });
  // Lichtkegel kräftig (Einstellungen › Anzeige › 3D-Grafik)
  await page.evaluate(() => { localStorage.setItem('fm_stadium_cones', 'kraeftig'); const v = document.querySelector('.s3d-canvas').stadium; v.applyLight(); v.render(); });
  await page.waitForTimeout(1500); await page.screenshot({ path: `${SHOTS}-kegel.png` }); console.log('  Bilder:', SHOTS + '-*.png'); }
console.log('GPU:', await page.evaluate(() => { const gl = document.createElement('canvas').getContext('webgl2'); const e = gl?.getExtension('WEBGL_debug_renderer_info'); return e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : '?'; }));
await browser.close(); server.close();
