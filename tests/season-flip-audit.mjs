// Prüfung „Saison blättern“ (Wunsch Pascal 12/2026): Beim Wechsel des Jahres sollen Boxen, Tabellen,
// Turnierbäume und Listen an festen Stellen stehen bleiben. Ändern darf sich das Bild nur, wenn sich das
// Format ändert (andere Teilnehmerzahl, andere Runden, Gruppen statt K.-o. …).
// Je Seite/Reiter/Ansicht werden mehrere Saisons über die Saisonauswahl gewählt; verglichen wird je
// Klasse die Lage des ersten sichtbaren Elements (Toleranz 2 px) – getrennt nach „Format“ (Spaltenköpfe
// des Baums, Zahl der Gruppen/Tabellenzeilen), damit nur Sprünge bei gleichem Format gemeldet werden.
//   npm run build && node tests/season-flip-audit.mjs [ordner]
//   SAVE=… (Standard public/saves/test-2000.txt), VIEW=1920x1080, N=8 (Saisons je Ansicht)
import { mkdir, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { serveDist, loadSave, closeAll } from './popup-probe.mjs';
import { pickOption, optionsOf } from './select3.mjs';

const outDir = process.argv[2] || 'test-output/season-flip';
await mkdir(outDir, { recursive: true });
const SAVE = process.env.SAVE || 'public/saves/test-2000.txt';
const [W, H] = (process.env.VIEW || '1920x1080').split('x').map(Number);
const N = Number(process.env.N || 8);
const { server, url } = serveDist();
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: W, height: H } });
const errors = [];
const findings = [];
page.on('pageerror', (e) => errors.push(`JS-Fehler: ${e.message}`));
await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
await loadSave(page, url(), SAVE);
await closeAll(page);
for (let k = 0; k < 3 && await page.locator('.pm-root').count(); k++) { await page.keyboard.press('Escape'); await page.waitForTimeout(250); }

async function go(sub, tab) {
  await page.locator('.hd-nav-item:has-text("Wettbewerbe")').first().click();
  await page.locator(`.tn-sub-item:has-text("${sub}")`).first().click();
  await page.waitForTimeout(400);
  if (tab) { await page.locator('.app-main .sub3-tabs .tab', { hasText: tab }).first().click(); await page.waitForTimeout(400); }
}

/** Saisonauswahl der Seite: Auswahlfeld mit Jahreswert. */
async function seasonSelect() {
  const sels = page.locator('.app-main .sel3');
  const n = await sels.count();
  for (let i = 0; i < n; i++) {
    const v = await sels.nth(i).getAttribute('data-value');
    if (v && /^\d{4}(\/\d{2})?$/.test(v)) return sels.nth(i);
  }
  return null;
}

/** Lage-Abdruck: je Klasse das erste sichtbare Blockelement + Format-Schlüssel. */
async function signature() {
  return page.evaluate(() => {
    const main = document.querySelector('.app-main');
    const out = {};
    const seen = new Set();
    for (const el of main.querySelectorAll('[class]')) {
      const cs = getComputedStyle(el);
      if (cs.display === 'inline' || cs.display === 'contents') continue;
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) continue;
      // Nur Elemente im sichtbaren Teil ihrer Scroll-Box zählen.
      for (const c of el.classList) {
        if (seen.has(c) || /^(on|mine|me|won|lost|clickable|sel|active|hover)$/.test(c)) continue;
        seen.add(c);
        out[c] = [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)];
      }
    }
    // Turnierbaum: jede Begegnung (Spalte, Platz)
    const ties = [...main.querySelectorAll('.rb-col')].map((col) => [...col.querySelectorAll('.rb-tie')].map((t) => Math.round(t.getBoundingClientRect().y)).join(','));
    const fmt = [
      [...main.querySelectorAll('.rb-head')].map((e) => e.textContent.trim()).join('|'),
      [...main.querySelectorAll('.cmp-toolbar .dchip, .cmp-toolbar button')].map((e) => e.textContent.trim()).join('|'),
      main.querySelectorAll('.gt-table, .grp-table, table').length,
    ].join(' / ');
    return { out, ties, fmt };
  });
}

function compare(name, sigs) {
  // Gruppen nach Format; je Gruppe gegen die erste Saison vergleichen.
  const byFmt = new Map();
  for (const s of sigs) { if (!byFmt.has(s.fmt)) byFmt.set(s.fmt, []); byFmt.get(s.fmt).push(s); }
  for (const [fmt, list] of byFmt) {
    const base = list[0];
    for (const s of list.slice(1)) {
      const moved = [];
      for (const [c, r] of Object.entries(base.out)) {
        const o = s.out[c];
        if (!o) continue;
        const d = r.map((v, i) => o[i] - v);
        if (d.some((x) => Math.abs(x) > 2)) moved.push(`${c} ${d.join('/')}`);
      }
      if (base.ties.join(';') !== s.ties.join(';')) moved.push(`Baum: ${base.ties.map((c, i) => c === s.ties[i] ? '=' : 'x').join('')}`);
      if (moved.length) findings.push(`${name} [${fmt}] ${base.season} → ${s.season}: ${moved.slice(0, 14).join(' · ')}${moved.length > 14 ? ` (+${moved.length - 14})` : ''}`);
    }
  }
}

async function flip(name, prep) {
  const sel = await seasonSelect();
  if (!sel) {
    // Seiten mit Pfeil statt Auswahl (Weltmeisterschaft/Europameisterschaft: „Vorheriges Turnier“)
    const prev = page.locator('.app-main button[aria-label^="Vorherig"]:not([aria-label*="Spieltag"])').first();
    if (!(await prev.count())) { console.log(`${name}: keine Saisonauswahl`); return; }
    const sigs = [];
    for (let i = 0; i < N; i++) {
      if (prep) await prep();
      const s = await signature(); s.season = `#${i}`; sigs.push(s);
      if (i < 3) await page.screenshot({ path: `${outDir}/${name.replace(/[^\w]+/g, '_')}_${i}.png` });
      if (await prev.isDisabled()) break;
      await prev.click(); await page.waitForTimeout(250);
    }
    compare(name, sigs);
    console.log(`${name}: ${sigs.length} Turniere`);
    return;
  }
  const opts = (await optionsOf(page, sel)).filter((o) => !o.disabled);
  const ci = opts.length - 1;
  // laufende + N-1 Vorjahre, dazu zwei ältere Stichproben
  const pick = [...new Set([...opts.slice(Math.max(0, ci - N + 1), ci + 1).reverse(), opts[Math.floor(ci / 2)], opts[0]].filter(Boolean).map((o) => o.value))];
  const sigs = [];
  for (const v of pick) {
    await pickOption(page, await seasonSelect(), v);
    await page.waitForTimeout(250);
    if (prep) await prep();
    const s = await signature();
    s.season = v;
    sigs.push(s);
    if (sigs.length <= 3) await page.screenshot({ path: `${outDir}/${name.replace(/[^\w]+/g, '_')}_${v.replace('/', '-')}.png` });
  }
  compare(name, sigs);
  console.log(`${name}: ${sigs.length} Saisons`);
}

const clickView = (label) => async () => {
  const b = page.locator('.app-main .cmp-toolbar button', { hasText: label }).first();
  if (await b.count()) { await b.click(); await page.waitForTimeout(150); }
};

await go('Liga'); await flip('Liga');
for (const sub of ['Nationale Pokale', 'International']) {
  await go(sub);
  const tabs = (await page.locator('.app-main .sub3-tabs .tab').allTextContents()).map((x) => x.trim());
  console.log(sub, tabs);
  for (const t of tabs) {
    if (/Fünfjahres/.test(t)) continue;
    await go(sub, t);
    let any = false;
    for (const v of ['Gruppen', 'Ligaphase', 'Turnierbaum', 'Runden']) {
      if (await page.locator('.app-main .cmp-toolbar button', { hasText: v }).count()) { any = true; await flip(`${t} ${v}`, clickView(v)); }
    }
    if (!any) await flip(t);
  }
}
await go('Liga');
await pickOption(page, page.locator('.cmp-select .sel3').nth(0), 'eng').catch(() => {});
await flip('Liga England');
await go('WM'); await flip('Weltmeisterschaft');
await go('EM'); await flip('Europameisterschaft');
await go('Halle'); await flip('Halle');
await go('Auszeichnungen'); await flip('Auszeichnungen');
// Jugend › Jugendwettbewerbe
await page.locator('.hd-nav-item:has-text("Jugend")').first().click();
await page.locator('.tn-sub-item:not([data-popup])', { hasText: /Wettbewerb/ }).first().click().catch(() => {});
await page.waitForTimeout(400);
await flip('Jugendwettbewerbe');

await writeFile(`${outDir}/report.txt`, [...findings, ...errors].join('\n') + '\n');
console.log(findings.join('\n'));
console.log(errors.join('\n'));
await browser.close(); server.close();
