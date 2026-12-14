// Profile (Spieler/Verein/Land) in der Größe der Standardseiten (Wunsch Pascal 14.12.2026):
// Screenshots aller Reiter in 4K + Prüfung auf abgeschnittene Texte, Überläufe, Scrollbalken
// und verrutschende Rahmen beim Reiterwechsel.
//   npm run build && node tests/profile-size-shots.mjs [ordner]
//   VIEW=3840x2160 (Standard), SAVE=… (Standard Vorlage Test 2000), DARK=1 für Nachtholz.
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
import { serveDist, loadSave, closeAll } from './popup-probe.mjs';

const outDir = process.argv[2] || 'test-output/profile-size';
await mkdir(outDir, { recursive: true });
const [W, H] = (process.env.VIEW || '3840x2160').split('x').map(Number);
const { server, url } = serveDist();
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: W, height: H } });
const errors = [];
const notes = [];
page.on('pageerror', (e) => errors.push('JS-Fehler: ' + e.message));
await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
await loadSave(page, url(), process.env.SAVE || 'public/saves/test-2000.txt');
await closeAll(page);
for (let k = 0; k < 3 && await page.locator('.pm-root').count(); k++) { await page.keyboard.press('Escape'); await page.waitForTimeout(250); }
if (process.env.DARK) {
  await page.evaluate(() => { document.documentElement.dataset.theme = 'dark'; document.documentElement.classList.add('theme-dark'); });
}

const nav = async (main, sub) => {
  await page.locator(`.hd-nav-item:has-text("${main}")`).first().click();
  await page.waitForTimeout(300);
  if (sub) { await page.locator(`.tn-sub-item:has-text("${sub}")`).first().click(); await page.waitForTimeout(400); }
};

/** Abgeschnittene Texte, Überläufe, sichtbare Scrollbalken im offenen Profil. */
async function inspect(name) {
  const r = await page.evaluate(() => {
    const m = [...document.querySelectorAll('.prof-page > .modal')].pop();
    if (!m) return { err: ['kein Profil als Seite offen'] };
    const out = [], scroll = [];
    const mr = m.getBoundingClientRect();
    for (const el of m.querySelectorAll('*')) {
      const cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden') continue;
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) continue;
      const own = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
      // Text mit „…“ abgeschnitten
      if (own && cs.textOverflow === 'ellipsis' && el.scrollWidth > el.clientWidth + 1) out.push(`abgeschnitten: „${el.textContent.trim().slice(0, 40)}“ (${el.className})`);
      // Scrollbereich mit Inhalt über der Höhe
      if (/(auto|scroll)/.test(cs.overflowY) && el.scrollHeight > el.clientHeight + 2) scroll.push(`${(el.className || el.tagName).toString().slice(0, 40)} +${el.scrollHeight - el.clientHeight}px`);
      if (/(auto|scroll)/.test(cs.overflowX) && el.scrollWidth > el.clientWidth + 2) out.push(`waagrechter Scrollbalken: ${el.className} +${el.scrollWidth - el.clientWidth}px`);
      // ragt aus dem Profil heraus
      if (r.right > mr.right + 2 || r.bottom > mr.bottom + 2) {
        const clip = el.closest('[class]') && [...(function* (e) { while (e && e !== m) { yield e; e = e.parentElement; } })(el.parentElement)].some((p) => getComputedStyle(p).overflow !== 'visible');
        if (!clip) out.push(`ragt heraus: ${el.className || el.tagName}`);
      }
    }
    const frame = {};
    for (const sel of ['.pp2-top', '.pp-header', '.cmx-head', '.pp2-tabs', '.pp3-actbar', '.pp2-skills']) {
      const e = m.querySelector(sel); if (e) { const b = e.getBoundingClientRect(); frame[sel] = [b.x, b.y, b.width, b.height].map(Math.round).join(','); }
    }
    const fs = getComputedStyle(m).zoom;
    return { err: out.slice(0, 15), scroll, frame, zoom: fs, rect: [mr.width, mr.height].map(Math.round).join('×') };
  });
  if (r.err?.length) errors.push(...r.err.map((x) => `${name}: ${x}`));
  notes.push(`${name}: zoom ${r.zoom}, Blatt ${r.rect}${r.scroll?.length ? ', scrollt: ' + r.scroll.join(' | ') : ''}`);
  return r.frame;
}

let shot = 0;
const snap = async (name) => { shot++; await page.screenshot({ path: `${outDir}/${String(shot).padStart(2, '0')}-${name}.png` }); };

async function tabsOf(prefix, tabSel) {
  const tabs = page.locator(tabSel);
  const n = await tabs.count();
  let base = null;
  for (let i = 0; i < n; i++) {
    const label = (await tabs.nth(i).innerText()).trim().split('\n')[0].toLowerCase().replace(/[^a-zäöü]+/g, '-');
    await tabs.nth(i).click();
    await page.waitForTimeout(450);
    const f = await inspect(`${prefix} › ${label}`);
    const key = JSON.stringify(f);
    base ??= key;
    if (key !== base) errors.push(`${prefix} › ${label}: Rahmen verschoben ${key} statt ${base}`);
    await snap(`${prefix}-${label}`);
  }
}

// 0) Standardseite zum Vergleich
await nav('Wettbewerbe', 'Liga');
await snap('standard-wettbewerbe-liga');

// 1) Spielerprofil (eigener Kader)
await nav('Kader', 'Kader');
await page.locator('.dtable tbody tr').nth(4).click();
await page.waitForTimeout(500);
await tabsOf('spieler', '.prof-page .pp-modal .pp-tabs button');
await page.keyboard.press('Escape'); await page.waitForTimeout(300);

// 2) Vereinsprofil (Gegner aus der Ligatabelle)
await nav('Wettbewerbe', 'Liga');
await page.locator('.app-main [data-club]').nth(3).click();
await page.waitForSelector('.prof-page .cmx-modal', { timeout: 5000 }).catch(() => errors.push('Vereinsprofil öffnet nicht'));
await page.waitForTimeout(400);
await tabsOf('verein', '.prof-page .cmx-modal:not(.cnx-modal) .cmx-tabs .tab');
await page.keyboard.press('Escape'); await page.waitForTimeout(300);

// 3) Länderprofil England
await page.evaluate(() => {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('class', 'cflag'); s.setAttribute('data-country', 'England'); s.setAttribute('width', '30'); s.setAttribute('height', '20');
  s.style.cssText = 'position:fixed;left:0;top:0;z-index:5'; s.id = 'probe-flag'; document.body.appendChild(s);
});
await page.locator('#probe-flag').click({ force: true });
await page.evaluate(() => document.getElementById('probe-flag')?.remove());
await page.waitForSelector('.prof-page .cnx-modal', { timeout: 5000 }).catch(() => errors.push('Länderprofil öffnet nicht'));
await page.waitForTimeout(400);
await tabsOf('land', '.prof-page .cnx-modal .cmx-tabs .tab');

console.log(notes.join('\n'));
console.log(errors.length ? `\n${errors.length} Befunde:\n` + errors.join('\n') : '\nkeine Befunde');
await browser.close(); server.close();
