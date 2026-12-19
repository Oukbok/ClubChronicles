// Inhaltsbereich je Seite (Wunsch Pascal 17.12.2026): Jede Spielseite hat denselben Inhaltsbereich –
// darüber immer Platz für das dritte Menü (ui/SubTabs.tsx), darunter derselbe Rand, seitlich dieselben
// Kanten. Beim Seitenwechsel verschiebt sich der Anzeigebereich nie (Ausnahme: Szenen-Seiten wie Stadion).
// Misst je Seite/Reiter die Außenkanten aller obersten Boxen relativ zu .app-main (Maße im 4K-Raster).
//   npm run build && node tests/content-area.mjs            (Stand test-1980, 3840×2160)
//   SAVE=public/saves/test-2000.txt ONLY=Kader node tests/content-area.mjs
//   VIEW=1366x768 (andere Fenstergröße; Maße bleiben im 4K-Raster), DARK=1 (Dunkler Look)
// Exit 1, wenn eine Seite vom Raster abweicht (Toleranz 2 px). Liste in test-output/content-area.json.
import { mkdir, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { serveDist, loadSave, closeAll } from './popup-probe.mjs';

const SAVE = process.env.SAVE || 'public/saves/test-1980.txt';
const ONLY = process.env.ONLY ? new RegExp(process.env.ONLY, 'i') : null;
const SHOTS = process.env.SHOTS ? process.env.SHOTS : null;
const TOL = 2;

const { server, url } = serveDist();
const browser = await chromium.launch();
const [VW, VH] = (process.env.VIEW || '3840x2160').split('x').map(Number);
const page = await browser.newPage({ viewport: { width: VW, height: VH } });
if (process.env.DARK) await page.addInitScript(() => { try { const k = 'fm1980_settings'; const s = JSON.parse(localStorage.getItem(k) || '{}'); s.colorMode = 'dunkel'; localStorage.setItem(k, JSON.stringify(s)); } catch { /* egal */ } });
await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
await loadSave(page, url(), SAVE);
await page.waitForSelector('.app-main', { timeout: 30000 });
await page.waitForTimeout(1500);
const close = async () => {
  for (let k = 0; k < 4; k++) {
    if (!(await page.locator('.pm-root, .bfw, .bud-modal, .modal').first().isVisible().catch(() => false))) break;
    await page.keyboard.press('Escape'); await page.waitForTimeout(300);
    const bf = page.locator('.bf-continue, .bud-confirm').first();
    if (await bf.isVisible().catch(() => false)) await bf.click({ timeout: 1000 }).catch(() => {});
  }
  await closeAll(page).catch(() => {});
};
await close();
const settle = async () => {
  await page.waitForFunction(() => !document.querySelector('.lazy-overlay, .lazy-page'), null, { timeout: 8000 }).catch(() => {});
  await page.waitForTimeout(500);
};

/** Außenkanten der obersten Boxen (Papierflächen) in .app-main, in Rasterpixeln. */
const measure = () => {
  const main = document.querySelector('.app-main');
  if (!main) return null;
  const shell = document.querySelector('.app-shell');
  if (shell && shell.classList.contains('shell-scene')) return { scene: true };
  const mr = main.getBoundingClientRect();
  const scale = mr.width / main.offsetWidth || 1;
  const isBox = (el) => {
    const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || cs.display === 'none' || +cs.opacity === 0) return false;
    const bg = cs.backgroundColor;
    const painted = (bg && bg !== 'transparent' && !/rgba\(.*,\s*0\)$/.test(bg)) || cs.backgroundImage !== 'none' || cs.boxShadow !== 'none';
    if (!painted) return false;
    const r = el.getBoundingClientRect();
    return r.width > 160 * scale && r.height > 60 * scale;
  };
  const tabs = [...main.querySelectorAll('.sub3-tabs')];
  const boxes = [];
  const walk = (el) => {
    for (const c of el.children) {
      if (tabs.some((t) => t === c || t.contains(c))) continue;
      if (c.matches('.sub3-pager, .sub3-side, .itip-pop, .pcm')) continue;
      if (isBox(c)) boxes.push(c); else walk(c);
    }
  };
  walk(main);
  if (!boxes.length) return { none: true };
  let t = 1e9, b = -1e9, l = 1e9, r = -1e9;
  for (const e of boxes) {
    // leicht gedrehte Papiere (Kalender-Ringblock) ohne Drehung messen
    const tf = e.style.transform; e.style.transform = 'none';
    const q = e.getBoundingClientRect();
    e.style.transform = tf;
    t = Math.min(t, q.top); b = Math.max(b, q.bottom); l = Math.min(l, q.left); r = Math.max(r, q.right);
  }
  const px = (v) => Math.round(v / scale);
  const tab = tabs[0]?.getBoundingClientRect();
  return {
    top: px(t - mr.top), bottom: px(mr.bottom - b), left: px(l - mr.left), right: px(mr.right - r),
    mainH: px(mr.height), tabTop: tab ? px(tab.top - mr.top) : null,
    first: boxes[0].className.toString().slice(0, 60),
    // Bild mit festem Seitenverhältnis (Karriere-Mappe): steht mittig, seitlich darf es schmaler sein
    sidesFree: boxes.length === 1 && boxes[0].matches('.bnd'),
  };
};

/** BANDS=1: Text unter einem dunkelblauen Kopfband (Box-Kopf, Gruppenkopf) darf links/rechts nicht weiter außen
 *  stehen als der Text im Band selbst (Wunsch Pascal 19.12.2026: „Text überlappt die Header links und rechts“). */
const BANDS = !!process.env.BANDS;
const bandMeasure = () => {
  const probe = document.createElement('div'); probe.style.background = 'var(--navy)'; document.body.appendChild(probe);
  const navy = getComputedStyle(probe).backgroundColor; probe.remove();
  const roots = [...document.querySelectorAll('.modal-overlay.prof-page > .modal, .app-main')].filter((e) => e.getBoundingClientRect().width > 0);
  const root = roots[0]; if (!root) return [];
  const sc = (document.querySelector('.app-main')?.getBoundingClientRect().width || 1) / (document.querySelector('.app-main')?.offsetWidth || 1);
  const out = [];
  const textRects = (el, skip) => {
    const rs = []; const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let n = w.nextNode(); n; n = w.nextNode()) {
      if (!n.textContent.trim() || (skip && skip.contains(n))) continue;
      const pe = n.parentElement; const cs = getComputedStyle(pe);
      if (cs.visibility === 'hidden' || cs.opacity === '0') continue;
      const r = document.createRange(); r.selectNodeContents(n); const q = r.getBoundingClientRect();
      if (q.width > 0 && q.height > 0) rs.push({ q, el: pe });
    }
    return rs;
  };
  for (const b of root.querySelectorAll('*')) {
    const cs = getComputedStyle(b);
    // Kopfband = dunkle Fläche (Farbe oder Verlauf) mit heller Schrift – in jedem Look (Navy, Saphir, Obsidian)
    const lum = (c) => { const m = c.match(/[\d.]+/g); if (!m) return 1; const [r, g, bl, al = 1] = m.map(Number); return al < 0.5 ? 1 : (0.299 * r + 0.587 * g + 0.114 * bl) / 255; };
    const darkBg = cs.backgroundColor === navy || lum(cs.backgroundColor) < 0.35 || (cs.backgroundImage !== 'none' && !cs.backgroundImage.startsWith('url('));
    if (!darkBg) continue;
    // nur Köpfe: keine Reiter, Knöpfe, markierten Zeilen oder Kacheln
    if (b.matches('button, a, [role=tab], [role=tablist] *, .tab, tr, td, th, .sel, .me, .mine, .on, .active, .club, .pick, li') || b.closest('button, tr, [role=tablist]')) continue;
    const br = b.getBoundingClientRect(); if (br.height < 14 * sc || br.height > 70 * sc || br.width < 120 * sc) continue;
    if (b.parentElement && br.width < 0.5 * b.parentElement.getBoundingClientRect().width) continue; // Etiketten/Pillen, keine Köpfe
    if (cs.position === 'absolute' || cs.position === 'fixed') continue; // Etiketten auf Bildern
    if (b.previousElementSibling && !b.matches('.dxh, [class*="sgt"]')) continue; // Köpfe stehen zuerst in ihrem Block
    const bt = textRects(b); if (!bt.length || lum(getComputedStyle(bt[0].el).color) < 0.7) continue;
    const tl = Math.min(...bt.map((t) => t.q.left)); const tr = br.right - parseFloat(cs.paddingRight) * sc;
    let box = b.parentElement;
    for (let k = 0; k < 3 && box && textRects(box, b).filter((t) => t.q.top >= br.bottom - 1).length === 0; k++) box = box.parentElement;
    if (!box) continue;
    const below = textRects(box, b).filter((t) => t.q.top >= br.bottom - 1 && t.q.top < br.bottom + 500 * sc && t.q.right > br.left && t.q.left < br.right);
    if (!below.length) continue;
    const l = below.reduce((a, t) => (t.q.left < a.q.left ? t : a)); const r = below.reduce((a, t) => (t.q.right > a.q.right ? t : a));
    const dl = Math.round((l.q.left - tl) / sc); const dr = Math.round((tr - r.q.right) / sc);
    if (dl < -2 || dr < -2) out.push({ band: (b.className?.toString() || b.tagName).slice(0, 40), text: b.innerText.trim().split('\n')[0].slice(0, 24), dl, dr, row: (l.el.className?.toString() || l.el.tagName).slice(0, 40) });
  }
  return out;
};
/** HEADS=1: Kopfbänder im hellen Look, die nicht den Saphir-Kopf (Navy-Verlauf --sa-head-1/2) tragen. */
const HEADS = !!process.env.HEADS;
const headMeasure = () => {
  const probe = document.createElement('div'); probe.style.color = 'var(--sa-head-1)'; document.body.appendChild(probe);
  const h1 = getComputedStyle(probe).color; probe.remove();
  const roots = [...document.querySelectorAll('.modal-overlay > .modal, .app-main')].filter((e) => e.getBoundingClientRect().width > 0);
  const sc = (document.querySelector('.app-main')?.getBoundingClientRect().width || 1) / (document.querySelector('.app-main')?.offsetWidth || 1);
  const lum = (c) => { const m = c.match(/[\d.]+/g); if (!m) return 1; const [r, g, bl, al = 1] = m.map(Number); return al < 0.5 ? 1 : (0.299 * r + 0.587 * g + 0.114 * bl) / 255; };
  const out = [];
  for (const root of roots) for (const b of root.querySelectorAll('*')) {
    const cs = getComputedStyle(b);
    const grad = cs.backgroundImage !== 'none' && !cs.backgroundImage.startsWith('url(');
    if (!(lum(cs.backgroundColor) < 0.35 || grad)) continue;
    if (grad && cs.backgroundImage.includes(h1)) continue;
    if (b.matches('button, a, input, [role=tab], .tab, tr, td, th, .sel, .me, .mine, .on, .active, .pick, li, svg *') || b.closest('button, tr, [role=tablist], .sub3-tabs, .seg, canvas')) continue;
    const br = b.getBoundingClientRect(); if (br.height < 14 * sc || br.height > 70 * sc || br.width < 160 * sc) continue;
    if (b.parentElement && br.width < 0.6 * b.parentElement.getBoundingClientRect().width) continue;
    if (cs.position === 'absolute' || cs.position === 'fixed') continue;
    if (b.previousElementSibling && !/head|dxh|sgt|hd\b|title/i.test(b.className?.toString() || '')) continue;
    const t = [...b.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) ? b : b.querySelector('*');
    if (!b.innerText?.trim() || lum(getComputedStyle(t || b).color) < 0.7) continue;
    out.push({ head: (b.className?.toString() || b.tagName).slice(0, 50), text: b.innerText.trim().split('\n')[0].slice(0, 24), bg: (grad ? cs.backgroundImage : cs.backgroundColor).slice(0, 70) });
  }
  return out;
};
const headRows = [];
const headCheck = async (label) => { if (HEADS) for (const f of await page.evaluate(headMeasure)) headRows.push({ label, ...f }); };
const bandRows = [];
const bandCheck = async (label) => { if (BANDS) for (const f of await page.evaluate(bandMeasure)) bandRows.push({ label, ...f }); };
const rows = [];
const mains = await page.locator('.hd-nav-item').count();
for (let m = 0; m < mains; m++) {
  const mainLbl = (await page.locator('.hd-nav-item').nth(m).innerText()).trim();
  await page.locator('.hd-nav-item').nth(m).click(); await settle(); await close();
  const subs = await page.locator('.tn-sub-item').count();
  for (let s = 0; s < subs; s++) {
    const item = page.locator('.tn-sub-item').nth(s);
    const label = `${mainLbl} › ${(await item.innerText()).trim().split('\n')[0]}`;
    if (ONLY && !ONLY.test(label)) continue;
    await item.click().catch(() => {}); await settle(); await close();
    const shot = async (name) => { if (SHOTS) { await mkdir(SHOTS, { recursive: true }); await page.screenshot({ path: `${SHOTS}/${name}.png`, scale: 'css' }).catch(() => {}); } };
    const base = `${m}${String(s).padStart(2, '0')}`;
    rows.push({ label, ...(await page.evaluate(measure)) });
    await bandCheck(label); await headCheck(label);
    await shot(base);
    // jeder Reiter des dritten Menüs
    const tabs = await page.locator('.app-main .sub3-tabs .tab').count();
    for (let t = 1; t < tabs; t++) {
      const tab = page.locator('.app-main .sub3-tabs .tab').nth(t);
      const tl = (await tab.innerText().catch(() => '?')).trim().split('\n')[0];
      if (await tab.isDisabled().catch(() => true)) continue;
      await tab.click().catch(() => {}); await settle(); await close();
      rows.push({ label: `${label} › ${tl}`, ...(await page.evaluate(measure)) });
      await bandCheck(`${label} › ${tl}`); await headCheck(`${label} › ${tl}`);
      await shot(`${base}_${t}`);
    }
    if (tabs > 1) { await page.locator('.app-main .sub3-tabs .tab').first().click().catch(() => {}); await settle(); }
  }
}
// Profile als Seite (Spieler, Verein): das Papierblatt steht im selben Inhaltsbereich
const profMeasure = () => {
  const main = document.querySelector('.app-main');
  const box = document.querySelector('.modal-overlay.prof-page > .modal');
  if (!main || !box) return { none: true };
  const mr = main.getBoundingClientRect(); const q = box.getBoundingClientRect();
  const scale = mr.width / main.offsetWidth || 1; const px = (v) => Math.round(v / scale);
  return { top: px(q.top - mr.top), bottom: px(mr.bottom - q.bottom), left: px(q.left - mr.left), right: px(mr.right - q.right), first: box.className };
};
for (const [label, main, sub, sel] of [
  ['Spielerprofil', 'Kader', 'Kader', '.app-main tbody tr[data-pid]'],
  ['Vereinsprofil', 'Wettbewerbe', 'Liga', '.app-main .club-link >> nth=3'],
]) {
  if (ONLY && !ONLY.test(label)) continue;
  await page.locator(`.hd-nav-item:has-text("${main}")`).first().click(); await settle();
  await page.locator(`.tn-sub-item:has-text("${sub}")`).first().click(); await settle(); await close();
  await page.locator(sel).first().click().catch(() => {});
  await page.waitForSelector('.modal-overlay.prof-page', { timeout: 6000 }).catch(() => {});
  await settle();
  rows.push({ label, ...(await page.evaluate(profMeasure)) });
  await bandCheck(label); await headCheck(label);
  // Reiter des Profils
  const ptabs = page.locator('.modal-overlay.prof-page :is(.pp-tabs, .cmx-tabs) .tab');
  const np = await ptabs.count();
  for (let t = 1; t < np; t++) { await ptabs.nth(t).click().catch(() => {}); await settle(); await headCheck(`${label} › tab${t}`); await bandCheck(`${label} › ${(await ptabs.nth(t).innerText().catch(() => '?')).trim()}`); }
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/prof_${label}.png`, scale: 'css' }).catch(() => {});
  await page.keyboard.press('Escape'); await page.waitForTimeout(400); await close();
}

await browser.close(); server.close();

// Raster = häufigster Wert je Kante
const mode = (k) => { const c = new Map(); for (const r of rows) if (r[k] != null) c.set(r[k], (c.get(r[k]) || 0) + 1); return [...c].sort((a, b) => b[1] - a[1])[0]?.[0]; };
const grid = { top: mode('top'), bottom: mode('bottom'), left: mode('left'), right: mode('right') };
let bad = 0;
for (const r of rows) {
  if (r.scene || r.none) { console.log(`${r.scene ? 'Szene' : 'leer '}  ${r.label}`); continue; }
  const off = ['top', 'bottom', 'left', 'right'].filter((k) => Math.abs(r[k] - grid[k]) > TOL && !(r.sidesFree && (k === 'left' || k === 'right') && r[k] > grid[k] && Math.abs(r.left - r.right) <= TOL));
  if (off.length) bad++;
  console.log(`${off.length ? 'ABW  ' : 'ok   '}  ${r.label.padEnd(44)} oben ${r.top} unten ${r.bottom} links ${r.left} rechts ${r.right}${r.tabTop != null ? ` (Leiste ${r.tabTop})` : ''}  ${off.length ? '[' + r.first + ']' : ''}`);
}
if (BANDS) {
  console.log(`\nKopfbänder mit Text weiter außen (${bandRows.length}):`);
  const seen = new Map();
  for (const f of bandRows) { const k = `${f.band}|${f.text}|${f.dl}|${f.dr}`; if (seen.has(k)) seen.get(k).n++; else seen.set(k, { ...f, n: 1 }); }
  for (const f of seen.values()) console.log(`  ${f.label.padEnd(44)} ${f.text.padEnd(26)} links ${f.dl} rechts ${f.dr}  [${f.band}] Zeile [${f.row}]${f.n > 1 ? ` ×${f.n}` : ''}`);
  await mkdir('test-output', { recursive: true });
  await writeFile('test-output/band-inset.json', JSON.stringify(bandRows, null, 1));
  if (bandRows.length) bad++;
}
if (HEADS) {
  const seen = new Map();
  for (const f of headRows) { const k = `${f.head}|${f.bg}`; if (seen.has(k)) seen.get(k).n++; else seen.set(k, { ...f, n: 1 }); }
  console.log(`\nKöpfe ohne Saphir-Verlauf (${seen.size} Arten):`);
  for (const f of seen.values()) console.log(`  ${f.label.padEnd(40)} ${f.text.padEnd(24)} [${f.head}] ${f.bg} ×${f.n}`);
  await mkdir('test-output', { recursive: true });
  await writeFile('test-output/head-bg.json', JSON.stringify(headRows, null, 1));
}
console.log(`\nRaster: oben ${grid.top}, unten ${grid.bottom}, links ${grid.left}, rechts ${grid.right} · ${bad} Seiten weichen ab`);
await mkdir('test-output', { recursive: true });
await writeFile('test-output/content-area.json', JSON.stringify({ grid, rows }, null, 1));
process.exit(bad ? 1 : 0);
