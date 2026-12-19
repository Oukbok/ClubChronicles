// Ergebnis-Fenster (Kalender-Termine) – Mockups. node tests/mockups/result-shots.mjs <ausgabe> [variante…]
import { mkdir, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { serveDist, loadSave } from '../popup-probe.mjs';
import { variants } from './result-variants.mjs';

const out = process.argv[2] || 'test-output/result-shots';
const only = process.argv.slice(3);
const src = 'test-output/result-mock';
const W = 1920, H = 1080, DSF = Number(process.env.DSF || 1.5);
const THEME = process.env.THEME || 'dark';
await mkdir(out, { recursive: true });
const { server, url } = serveDist();
const browser = await chromium.launch();
const windows = (process.env.WIN || 'r5-xmas-2017,r1-teambuilding-1975,r2-fanvisit-1975,r4-tour-2017').split(',');

async function scrape(page) {
  return page.evaluate(() => {
    const m = document.querySelector('.cpl-result');
    const t = (s, el = m) => el.querySelector(s)?.textContent?.trim() ?? '';
    const hero = m.querySelector('.cpl-hero');
    const grade = m.querySelector('.pl8-grade');
    return {
      type: [...m.classList].find((c) => /^cpl-(teambuilding|fanvisit|tour|xmas)$/.test(c))?.slice(4) ?? '',
      sub: t('.mx-sub'), title: t('h2'), photo: (hero?.style.backgroundImage ?? '').replace(/^url\(["']?|["']?\)$/g, ''),
      grade: grade?.textContent?.trim() ?? '', tone: grade?.classList.contains('pos') ? 'pos' : grade?.classList.contains('neg') ? 'neg' : '',
      text: t('.pl8-verdict p'),
      kv: [...m.querySelectorAll('.cpl-kv > span')].map((d) => [t('i', d), t('b', d)]),
      heads: [...m.querySelectorAll('.cpl-right h4')].map((h) => h.textContent.trim()),
      rows: [...m.querySelectorAll('.pl8-pr')].map((r) => ({ face: r.querySelector('.pl8-face')?.outerHTML ?? '', name: t('b', r), sub: t('i', r), note: t('em', r), delta: t('.pl8-dl', r), tone: r.querySelector('.pl8-dl')?.classList.contains('pos') ? 'pos' : r.querySelector('.pl8-dl')?.classList.contains('neg') ? 'neg' : '' })),
      quotes: [...m.querySelectorAll('.pl8-fanq p')].map((p) => ({ text: p.childNodes[0]?.textContent ?? '', who: t('i', p), tone: p.className })),
      advice: m.querySelector('.pl8-adv p')?.childNodes[0]?.textContent ?? '', adviceWho: t('.pl8-adv i'),
      sat: [...m.querySelectorAll('.pl8-sat span')].map((s) => ({ t: s.textContent.trim(), full: s.classList.contains('full') })),
      foot: t('.cpl-sum b'), footSub: t('.cpl-sum i'),
    };
  });
}

const dump = {};
for (const file of windows) {
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: DSF });
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await loadSave(page, url(), `${src}/${file}.txt`);
  await page.evaluate((th) => { if (th === 'dark') document.documentElement.dataset.theme = 'dark'; else delete document.documentElement.dataset.theme; }, THEME);
  for (let i = 0; i < 12 && !await page.locator('.cpl-result').count(); i++) {
    const b = page.locator('.bf-continue, .modal-overlay .modal-close, button:has-text("Verstanden"), button:has-text("Schließen")').first();
    if (!await b.count()) { await page.waitForTimeout(600); continue; }
    await b.click({ timeout: 1500 }).catch(() => {}); await page.waitForTimeout(400);
  }
  if (!await page.locator('.cpl-result').count()) { console.log(`${file}: kein Ergebnis-Fenster`); await page.close(); continue; }
  await page.waitForTimeout(800);
  const d = await scrape(page);
  dump[file] = d;
  if (!only.length || only.includes('0')) await page.screenshot({ path: `${out}/00-heute-${file}.png` });
  for (const [i, v] of variants.entries()) {
    if (!v || (only.length && !only.includes(String(i)))) continue;
    await page.evaluate(({ css, html, i }) => {
      let st = document.getElementById('mk-style'); if (!st) { st = document.createElement('style'); st.id = 'mk-style'; document.head.appendChild(st); }
      st.textContent = css;
      const m = document.querySelector('.cpl-result');
      m.className = m.className.replace(/\bmk(-v\d+)?\b/g, '').trim() + ` mk mk-v${i}`;
      m.innerHTML = html;
    }, { css: v.css, html: v.html(d), i });
    await page.waitForTimeout(900);
    await page.screenshot({ path: `${out}/${String(i).padStart(2, '0')}-${v.name}-${file}.png` });
  }
  await page.close();
}
await writeFile(`${out}/data.json`, JSON.stringify(dump, null, 1));
await browser.close(); server.close();
console.log('fertig');
