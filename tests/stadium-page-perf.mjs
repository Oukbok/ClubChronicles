// Trägheit der Seite Verein › Stadion & Gelände im echten Spiel messen (Wunsch Pascal 15.12.2026: „recht träge“).
// Misst Hänger (Bildabstand > 50 ms, lange Aufgaben) beim Öffnen, beim Überfahren mit der Maus, beim Drehen und beim
// Klick auf ein Grundstück. Vorher `npm run build`.
//   node tests/stadium-page-perf.mjs   GPU=1 (echte Grafikkarte) CHANNEL=chrome SAVE=public/saves/test-1980.txt VIEW=2560x1440
import { chromium } from 'playwright';
import { serveDist, loadSave, closeAll } from './popup-probe.mjs';
import { waitStadium } from './stadium3d-click.mjs';

const [VW, VH] = (process.env.VIEW || '1920x1080').split('x').map(Number);
const { server, url } = serveDist();
const gpu = process.env.GPU === '1';
const browser = await chromium.launch(gpu ? { channel: process.env.CHANNEL || undefined, args: ['--ignore-gpu-blocklist', '--enable-gpu'] } : { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: VW, height: VH } });
page.setDefaultTimeout(180000);
page.on('pageerror', (e) => console.log('JS-Fehler:', e.message));
await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
await loadSave(page, url(), process.env.SAVE || 'public/saves/test-1980.txt'); await closeAll(page);
await page.evaluate(() => {
  const w = window;
  w.__t = { gaps: [], longs: [] }; w.__s3dProf = [];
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
}
await page.waitForTimeout(1500); await closeAll(page); // „Nächstes Spiel“ geht erst nach dem Laden auf
await phase('Öffnen', async () => {
  await page.locator('.hd-nav-item:has-text("Verein")').first().click(); await page.waitForTimeout(250);
  await page.locator('.tn-sub-item:has-text("Stadion")').first().click();
  await waitStadium(page, 120000);
  await page.waitForTimeout(6000); // Nachladen (Modelle, Bilder) abwarten
});
const box = await page.locator('.s3d-canvas').boundingBox();
await phase('Überfahren (120 Moves)', async () => {
  for (let i = 0; i < 120; i++) { const k = i / 119; await page.mouse.move(box.x + box.width * (0.15 + 0.7 * k), box.y + box.height * (0.3 + 0.4 * Math.sin(k * 6))); }
  await page.waitForTimeout(300);
});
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
await phase('Klick Grundstück', async () => {
  const p = await page.evaluate(() => { const v = document.querySelector('.s3d-canvas').stadium; const m = v.model; const id = m?.plots?.[0]?.id; return id ? v.screenOf({ plot: id }) : null; });
  if (p) { await page.mouse.click(p.x, p.y); await page.waitForTimeout(1200); } else console.log('  (kein Grundstück sichtbar)');
});
await phase('Gelände-Knopf', async () => {
  const b = page.locator('.sv-bar button:has-text("Gelände"), .sv-bar [data-key="grounds"]').first();
  if (await b.count()) { await b.click(); await page.waitForTimeout(2000); await page.keyboard.press('Escape'); await page.waitForTimeout(500); } else console.log('  (Knopf nicht gefunden)');
});
await phase('Spieltag an', async () => {
  const b = page.locator('.sv-bar button:has-text("Spieltag")').first();
  if (await b.count()) { await b.click(); await page.waitForTimeout(5000); } else console.log('  (Knopf nicht gefunden)');
});
console.log('GPU:', await page.evaluate(() => { const gl = document.createElement('canvas').getContext('webgl2'); const e = gl?.getExtension('WEBGL_debug_renderer_info'); return e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : '?'; }));
await browser.close(); server.close();
