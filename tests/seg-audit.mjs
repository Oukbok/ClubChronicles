// Prüft alle Umschalter (Segmentleiste .seg3 & Altklassen, einzelne .rad/.chk) auf allen Seiten
// (Wunsch Pascal 14.12.2026: Knöpfe statt Kreise/Kästchen, Dropdown wo der Platz nicht reicht).
//   npm run build && node tests/seg-audit.mjs [ordner]
//   VIEW=1366x768  SAVE=public/saves/test-1980.txt  THEME=dark  LANG_UI=fr  ONLY=Kader
// Meldet: Leiste breiter als ihr Platz (abgeschnitten/Überlauf), Feld nicht so hoch wie die Leiste,
// Knopf ragt aus dem Elternelement. Schneidet jede gefundene Leiste einzeln aus (shots/…png)
// und schreibt report.md.
import { mkdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { serveDist, loadSave } from './popup-probe.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');

const OUT = process.argv[2] || 'test-output/seg-audit';
const [VW, VH] = (process.env.VIEW || '1920x1080').split('x').map(Number);
const ONLY = process.env.ONLY ? new RegExp(process.env.ONLY, 'i') : null;
await mkdir(`${OUT}/shots`, { recursive: true });
const { server, url } = serveDist();
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: VW, height: VH } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
// THEME=dark: Nachtholz; LANG_UI=en|es|fr|pt|it: Oberfläche in der Sprache (längere Beschriftungen)
if (process.env.THEME === 'dark') {
  await page.goto(url());
  await page.evaluate(({ dark }) => {
    const k = 'fm1980_settings'; const s = JSON.parse(localStorage.getItem(k) || '{}');
    if (dark) s.colorMode = 'dunkel';
    localStorage.setItem(k, JSON.stringify(s));
  }, { dark: true });
}
await loadSave(page, url(), process.env.SAVE || 'public/saves/test-1980.txt');
// Laden läuft auf Deutsch (Knopfnamen), danach auf die Testsprache umschalten (wie tests/click-all.mjs).
if (process.env.LANG_UI) { await page.evaluate(async (l) => { await window.__setLang?.(l); }, process.env.LANG_UI); await page.waitForTimeout(800); }
for (let i = 0; i < 3 && await page.locator('.bf-continue').count(); i++) { await page.locator('.bf-continue').click(); await page.waitForTimeout(200); }
for (let i = 0; i < 3; i++) { await page.keyboard.press('Escape'); await page.waitForTimeout(120); }
await page.addStyleTag({ content: '.ach-toast{display:none!important}' });

const GROUPS = '.seg3, .seg-group, .lu-seg, .ng-seg, .lp-seg, .sv-seg, .mr-lu-toggle';
const SINGLE = '.rad, .chk';
const seen = new Set();
const found = [];
let shot = 0;

async function scan(where) {
  const items = await page.evaluate(({ GROUPS, SINGLE }) => {
    const vis = (e) => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && r.bottom > 0 && r.top < innerHeight; };
    const out = [];
    const desc = (e) => `${e.tagName.toLowerCase()}.${[...e.classList].join('.')}`;
    const clipOf = (e) => {
      // sichtbarer Bereich (Vorfahren mit overflow hidden/auto)
      let r = e.getBoundingClientRect(); let p = e.parentElement; let cut = false;
      while (p && p !== document.body) {
        const cs = getComputedStyle(p);
        if (/(hidden|auto|scroll|clip)/.test(cs.overflowX)) {
          const q = p.getBoundingClientRect();
          if (r.right > q.right + 1 || r.left < q.left - 1) cut = true;
        }
        p = p.parentElement;
      }
      return cut;
    };
    for (const g of document.querySelectorAll(GROUPS)) {
      if (!vis(g)) continue;
      const r = g.getBoundingClientRect();
      const kids = [...g.children].filter(vis);
      const issues = [];
      if (g.scrollWidth - g.clientWidth > 1) issues.push(`Überlauf ${g.scrollWidth - g.clientWidth}px`);
      if (clipOf(g)) issues.push('abgeschnitten');
      const ih = g.clientHeight;
      for (const k of kids) { const h = k.offsetHeight; if (ih - h > 3) { issues.push(`Feld ${Math.round(h)} < Leiste ${ih}`); break; } }
      if (r.right > innerWidth + 1) issues.push('rechts aus dem Bild');
      out.push({ kind: 'seg', sig: desc(g) + '|' + kids.map((k) => k.textContent.trim()).join('/'), text: kids.map((k) => k.textContent.trim()).join(' · '), cls: desc(g), issues, box: { x: r.x, y: r.y, w: r.width, h: r.height } });
    }
    for (const b of document.querySelectorAll(SINGLE)) {
      if (!vis(b) || b.closest(GROUPS)) continue;
      const r = b.getBoundingClientRect();
      const issues = [];
      if (clipOf(b)) issues.push('abgeschnitten');
      if (b.scrollWidth - b.clientWidth > 1) issues.push(`Text zu breit ${b.scrollWidth - b.clientWidth}px`);
      out.push({ kind: 'single', sig: desc(b) + '|' + b.textContent.trim().slice(0, 40), text: b.textContent.trim().slice(0, 60), cls: desc(b), issues, box: { x: r.x, y: r.y, w: r.width, h: r.height } });
    }
    return out;
  }, { GROUPS, SINGLE });
  for (const it of items) {
    if (seen.has(it.sig)) continue;
    seen.add(it.sig);
    const n = String(++shot).padStart(3, '0');
    const pad = 8; const b = it.box;
    const clip = { x: Math.max(0, b.x - pad), y: Math.max(0, b.y - pad), width: Math.min(VW - Math.max(0, b.x - pad), b.w + pad * 2), height: Math.min(VH - Math.max(0, b.y - pad), b.h + pad * 2) };
    if (clip.width > 2 && clip.height > 2) await page.screenshot({ path: `${OUT}/shots/${n}.png`, clip }).catch(() => {});
    found.push({ n, where, ...it });
  }
}

const mains = await page.locator('.hd-nav-item').allTextContents();
for (const main of mains.map((s) => s.trim()).filter(Boolean)) {
  if (ONLY && !ONLY.test(main)) continue;
  await page.locator(`.hd-nav-item:has-text("${main}")`).first().click().catch(() => {});
  await page.waitForTimeout(400);
  const subs = (await page.locator('.tn-sub-item:not([data-popup])').allTextContents()).map((s) => s.trim()).filter(Boolean);
  for (const sub of subs.length ? subs : ['']) {
    if (sub) { await page.locator(`.tn-sub-item:has-text("${sub}")`).first().click().catch(() => {}); await page.waitForTimeout(500); }
    for (let i = 0; i < 2; i++) { if (await page.locator('.modal').count()) { await page.keyboard.press('Escape'); await page.waitForTimeout(120); } }
    await scan(`${main} › ${sub}`);
    const tabs = await page.locator('.sub3-tabs .tab').count();
    for (let t = 0; t < tabs; t++) {
      const tab = page.locator('.sub3-tabs .tab').nth(t);
      const name = (await tab.textContent().catch(() => '') || '').trim();
      await tab.click().catch(() => {});
      await page.waitForTimeout(400);
      await scan(`${main} › ${sub} › ${name}`);
    }
  }
}

const bad = found.filter((f) => f.issues.length);
const md = [`# Umschalter-Prüfung ${VW}×${VH}${process.env.THEME === 'dark' ? ' (Nachtholz)' : ''}`, '',
  `${found.length} Umschalter, ${bad.length} mit Befund. JS-Fehler: ${errors.length}`, '',
  '## Befunde', ...bad.map((f) => `- ${f.n} ${f.where}: ${f.cls} „${f.text}“ – ${f.issues.join(', ')}`), '',
  '## Alle', ...found.map((f) => `- ${f.n} ${f.where}: ${f.kind} ${f.cls} „${f.text}“`), ...errors.map((e) => `- JS: ${e}`)];
await writeFile(`${OUT}/report.md`, md.join('\n'));
await writeFile(`${OUT}/found.json`, JSON.stringify(found, null, 1));
console.log(`${found.length} Umschalter, ${bad.length} mit Befund, JS-Fehler ${errors.length}`);
for (const f of bad) console.log(`  ${f.n} ${f.where}: ${f.cls} – ${f.issues.join(', ')}`);
await browser.close(); server.close();
