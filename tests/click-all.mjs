// Großer Fehlertest (Wunsch Pascal 12/2026): klickt jede Seite, jeden Reiter und jeden
// Knopf des Spiels an – im Spiel (frisches Spiel + Test-Vorlagen), auf dem Startbildschirm,
// im Assistenten „Neues Spiel“ und im Datensatz-Editor – und sammelt
//   crash  = Absturzbildschirm (CrashScreen)
//   js     = JS-Fehler / console.error
//   net    = Datei fehlt (HTTP ≥ 400)
//   text   = sichtbare Kaputt-Texte („undefined“, „NaN“, „[object Object]“, „Invalid Date“, „Infinity“)
//   stuck  = Seite nach dem Klick nicht wieder erreichbar
// Öffnet ein Klick ein Fenster, werden dessen Knöpfe eine Ebene tief mitgeklickt.
// Bericht: test-output/click-all/report.md + findings.json. Schwere Funde (crash/js) → Exit 1.
//   npm run test:clickall
//   SAVES=neu,test-1990 PARTS=game,start,newgame,editor MAX=45 ONLY=Kader node tests/click-all.mjs
//   VIEW=1366x768  POPUP_MAX=20  OUT=test-output/click-all
//   LANG_UI=en  → meldet zusätzlich deutsch aussehende Texte (Art „de“)
//   THEME=dark  → Darstellung Nachtholz, meldet Texte mit Kontrast < 3 (Art „contrast“)
// Für lesbare Fehlerstellen vorher `DEBUG_BUILD=1 node scripts/build.mjs` (ohne Verkleinerung, mit Sourcemaps).
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { appendFileSync } from 'node:fs';
import { chromium } from 'playwright';
import { serveDist, closeAll as closeWindows } from './popup-probe.mjs';
import { startNewGame } from './newgame-flow.mjs';
import { snapLayout, diffLayout } from './layout-shift.mjs';

const OUT = process.env.OUT || 'test-output/click-all';
const SAVES = (process.env.SAVES || 'neu,test-1990,test-2000,test-2020').split(',').filter(Boolean);
const PARTS = new Set((process.env.PARTS || 'start,newgame,game,editor').split(','));
const [VW, VH] = (process.env.VIEW || '1920x1080').split('x').map(Number);
const MAX = Number(process.env.MAX || 45);          // Klicks je Seite
const POPUP_MAX = Number(process.env.POPUP_MAX || 18); // Klicks je geöffnetem Fenster
// LANG=en: Oberfläche auf Englisch (Einstellung language), sucht dann kaputte/unübersetzte Stellen.
const LANG = process.env.LANG_UI || 'de';
const ONLY = process.env.ONLY ? new RegExp(process.env.ONLY, 'i') : null;
// THEME=dark: Darstellung „Nachtholz“ (Einstellung colorMode), meldet dann Texte mit zu wenig Kontrast.
const THEME = process.env.THEME || 'light';
/** Deutsch aussehende Texte (nur bei LANG_UI ≠ de gesucht). */
const GERMAN = /[äöüßÄÖÜ]|\b(und|der|das|nicht|mit|für|ein|eine|ist|von|auf|noch|keine?|Spieler|Verein|Saison|Spiel|Tage?|Jahre?|bis|oder|zum|zur|dem|den|des|wird|werden|nach|über|unter|seit|Liga|Pokal|Woche|Heim|Gegner|Stärke|Vertrag|Gehalt|Ablöse|Trainer|Jugend|Mannschaft|Kader|Tor|Tore|Sieg|Niederlage|Unentschieden|Punkte|Spieltag)\b/;
// Wörter, die in der Zielsprache selbst vorkommen (pt „das“, fr „des“, es/pt „Liga“ …): nicht als deutsch melden.
const OWN_WORDS = { es: ['Liga'], fr: ['des', 'Saison'], pt: ['das', 'Liga'] };
const GERMAN_L = new RegExp((OWN_WORDS[LANG] || []).reduce((src, w) => src.replace(`|${w}|`, '|').replace(`(${w}|`, '('), GERMAN.source));

/** Knöpfe, die das Spiel verlassen, Zeit vorspulen, Dateien erzeugen oder Stände löschen. */
const SKIP_TEXT = /^(weiter|fortsetzen|weiter ›|weiter »)$|hauptmen|beenden|spiel laden|laden$|speichern|löschen|neues spiel|karriere starten|zurücktreten|rücktritt|entlass|kündig|exportier|herunterlad|download|import|datei|vollbild|neu laden|abmelden|steam|workshop|alle simulieren|saison simulieren|bis saisonende|zum spieltag|anpfiff|spiel starten|live|textmodus|^continue$|main menu|quit|load game|^load$|save|delete|new game|start career|resign|sack|dismiss|terminat|export|download|import|^file|fullscreen|reload|simulate|kick-off|start match|text mode/i;
// Dieselben Knöpfe auf Spanisch/Französisch/Portugiesisch (LANG_UI=es|fr|pt).
const SKIP_TEXT_ROM = /^(continuar|continuer)( ›| »)?$|men[uú] principal|^salir$|^quitter$|^sair$|cargar|charger|carregar|guardar|sauvegard|enregistr|salvar|borrar|eliminar|supprim|exclu[ií]r|apagar|nueva partida|nouvelle partie|novo jogo|dimitir|d[ée]mission|demiss|despedir|licenci|demitir|rescin|r[ée]sili|\bexporta?r?\b|t[ée]l[ée]charg|descarg|baixar|\bimporta?r\b|\bimporter\b|archivo|fichier|arquivo|pantalla completa|plein [ée]cran|tela cheia|recargar|recharger|recarregar|simula|pitido|coup d.envoi|apito|iniciar (el )?partid|lancer le match|modo texto|mode texte|steam|workshop/i;
const SKIP_SEL = '.hd-continue, .hd-weiter, [data-noclick], input[type=file]';

const BAD_TEXT = /\bundefined\b|\bNaN\b|\[object Object\]|Invalid Date|\bInfinity\b/;
const DEBUG = process.env.DEBUG === '1';
// SHIFT=1: zusätzlich Layout-Sprünge melden (Boxen/Zeilen/Spalten wachsen oder rutschen nach einem Klick, tests/layout-shift.mjs).
const SHIFT = process.env.SHIFT === '1';

const { server, url } = serveDist();
const browser = await chromium.launch();
const findings = []; // { part, save, where, action, k, d }
const stats = { pages: 0, clicks: 0, popups: 0, recoveries: 0 };
const t0 = Date.now();

// ---------------------------------------------------------------- Helfer im Browser
/** Markiert klickbare Elemente in `root` mit data-ca und liefert ihre Kennung. */
function tagClickables({ rootSel, skipSel, max, perGroup }) {
  const roots = [...document.querySelectorAll(rootSel)].filter((r) => r.getClientRects().length);
  const root = roots[roots.length - 1];
  if (!root) return [];
  for (const e of document.querySelectorAll('[data-ca]')) e.removeAttribute('data-ca');
  const SEL = 'button, [role=button], [role=tab], a[href], summary, .tab, .rad, .chk, .seg3 > *, tr[data-pid], .club-link, .cflag[data-country], [tabindex="0"]';
  const set = new Set(root.querySelectorAll(SEL));
  // React-Klicks auf div/span/tr erkennt man am Mauszeiger.
  let scanned = 0;
  for (const e of root.querySelectorAll('div, span, tr, li, td, svg, img, label')) {
    if (++scanned > 3000) break;
    if (getComputedStyle(e).cursor === 'pointer' && !(e.parentElement && getComputedStyle(e.parentElement).cursor === 'pointer')) set.add(e);
  }
  const groups = new Map();
  const out = [];
  const vis = (e) => {
    const r = e.getBoundingClientRect();
    if (r.width < 4 || r.height < 4) return false;
    const st = getComputedStyle(e);
    return st.visibility !== 'hidden' && st.display !== 'none' && Number(st.opacity) > 0.05;
  };
  for (const e of set) {
    if (out.length >= max) break;
    if (e.closest(skipSel) || e.matches(skipSel)) continue;
    if (e.disabled || e.getAttribute('aria-disabled') === 'true') continue;
    if (e.closest('.sub3-tabs') && rootSel.includes('app-main')) continue; // Reiter laufen über die Seitenliste
    if (!vis(e)) continue;
    const text = (e.innerText || e.getAttribute('aria-label') || e.getAttribute('title') || '').trim().replace(/\s+/g, ' ').slice(0, 40);
    const cls = (typeof e.className === 'string' ? e.className : e.className?.baseVal || '').split(' ').filter((c) => c && !/active|on|sel|hover|open/.test(c)).sort().join('.');
    const grp = `${e.tagName}.${cls}`;
    const n = groups.get(grp) || 0;
    // Gleiche Zeilen/Kacheln nur ein paar Mal (Tabellen mit 500 Zeilen).
    if (n >= perGroup && (!text || /^\d|^[A-ZÄÖÜ][a-zäöüß]+ [A-ZÄÖÜ]/.test(text) || e.tagName === 'TR' || n >= perGroup * 3)) continue;
    groups.set(grp, n + 1);
    const k = String(out.length);
    e.setAttribute('data-ca', k);
    out.push({ k, text, grp });
  }
  return out;
}

/** Sichtbare Texte mit kaputten Werten (ohne Eingabefelder, ohne Absturzmeldung). */
function badTexts(reSrc) {
  const re = new RegExp(reSrc);
  const out = new Set();
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = w.nextNode(); n; n = w.nextNode()) {
    const t = n.nodeValue;
    if (!t || !re.test(t)) continue;
    const el = n.parentElement;
    if (!el || el.closest('script, style, textarea, input, .crash-screen, pre, code, .wiki-code')) continue;
    if (!el.getClientRects().length) continue;
    out.add(`${el.tagName.toLowerCase()}.${String(el.className).split(' ')[0]}: ${t.trim().slice(0, 90)}`);
  }
  // Attribute, die als Hinweis sichtbar werden
  for (const el of document.querySelectorAll('[title]')) {
    const t = el.getAttribute('title');
    if (t && re.test(t) && el.getClientRects().length) out.add(`title@${el.tagName.toLowerCase()}: ${t.slice(0, 90)}`);
  }
  // Leere Boxen: Box-Inhalt ohne Text, Bild, Zeichnung oder Eingabe
  for (const b of document.querySelectorAll('.dbox-body')) {
    if (!b.getClientRects().length || b.innerText.trim()) continue;
    if (b.querySelector('img, svg, canvas, input, video, iframe, [style*="background-image"]')) continue;
    const box = b.closest('.dbox');
    const head = box?.querySelector('.dbox-head, .dhead, h3, h2')?.innerText.trim().split('\n')[0] ?? '';
    out.add(`leere Box: ${head || '(ohne Titel)'}`);
  }
  return [...out];
}

/** Sichtbare Texte, die nach Deutsch aussehen (ohne Namen unter translate="no"). */
function germanTexts(reSrc) {
  const re = new RegExp(reSrc);
  const out = new Set();
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = w.nextNode(); n; n = w.nextNode()) {
    const t = n.nodeValue;
    if (!t || t.trim().length < 2 || !re.test(t)) continue;
    const el = n.parentElement;
    if (!el || el.closest('[translate="no"], [data-i18n="off"], script, style, textarea, input, .crash-screen, pre, code, .wiki-code, .lang-pick')) continue;
    if (!el.getClientRects().length) continue;
    out.add(`${el.tagName.toLowerCase()}.${String(el.className).split(' ')[0]}: ${t.trim().replace(/\s+/g, ' ').slice(0, 120)}`);
  }
  for (const el of document.querySelectorAll('[title], [placeholder], [aria-label]')) {
    if (el.closest('[translate="no"]')) continue;
    for (const a of ['title', 'placeholder']) {
      const t = el.getAttribute(a);
      if (t && re.test(t) && el.getClientRects().length) out.add(`${a}@${el.tagName.toLowerCase()}.${String(el.className).split(' ')[0]}: ${t.slice(0, 120)}`);
    }
  }
  return [...out];
}

/** Texte mit zu wenig Kontrast zur tatsächlichen Hintergrundfarbe (WCAG-Verhältnis < min). */
function lowContrast(min) {
  const parse = (c) => { const m = c.match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return [p[0], p[1], p[2], p.length > 3 ? p[3] : 1]; };
  const lum = ([r, g, b]) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const over = (top, bot) => { const a = top[3]; return [top[0] * a + bot[0] * (1 - a), top[1] * a + bot[1] * (1 - a), top[2] * a + bot[2] * (1 - a), 1]; };
  const bgOf = (el) => {
    const layers = [];
    for (let e = el; e && e.nodeType === 1; e = e.parentElement) {
      const st = getComputedStyle(e);
      if (st.backgroundImage && st.backgroundImage !== 'none') return null; // Bild/Verlauf: nicht messbar
      if (st.filter && st.filter !== 'none' && e !== el) return null;
      const c = parse(st.backgroundColor);
      if (c && c[3] > 0) { layers.push(c); if (c[3] >= 0.99) break; }
    }
    if (!layers.length || layers[layers.length - 1][3] < 0.99) return null;
    let bg = layers.pop();
    while (layers.length) bg = over(layers.pop(), bg);
    return bg;
  };
  const out = new Map();
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let k = 0;
  const seenEl = new Set();
  for (let n = w.nextNode(); n; n = w.nextNode()) {
    if (!n.nodeValue || !/[A-Za-z0-9À-ž]/.test(n.nodeValue)) continue;
    const el = n.parentElement;
    if (!el || seenEl.has(el)) continue;
    seenEl.add(el);
    if (++k > 2500) break;
    if (el.closest('script, style, svg, .crash-screen, [aria-hidden="true"], .np, .bnd, .calx-ring')) continue;
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2 || r.bottom < 0 || r.top > innerHeight) continue;
    const st = getComputedStyle(el);
    if (st.visibility === 'hidden' || Number(st.opacity) < 0.3) continue;
    let fg = parse(st.color); if (!fg) continue;
    const bg = bgOf(el); if (!bg) continue;
    if (fg[3] < 1) fg = over(fg, bg);
    const L1 = lum(fg), L2 = lum(bg);
    const ratio = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
    const big = parseFloat(st.fontSize) >= 24 || (parseFloat(st.fontSize) >= 18.6 && Number(st.fontWeight) >= 700);
    if (ratio >= (big ? min * 0.75 : min)) continue;
    const cls = String(el.className).split(' ').filter(Boolean).slice(0, 2).join('.');
    const hex = (c) => '#' + c.slice(0, 3).map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
    const key = `${el.tagName.toLowerCase()}.${cls} ${hex(fg)} auf ${hex(bg)}`;
    if (!out.has(key)) out.set(key, `${ratio.toFixed(2)} ${key}: ${n.nodeValue.trim().slice(0, 50)}`);
  }
  return [...out.values()];
}

// ---------------------------------------------------------------- Sitzung
async function newSession(part, save) {
  const ctx = await browser.newContext({ viewport: { width: VW, height: VH }, acceptDownloads: false });
  const page = await ctx.newPage();
  const here = { where: 'Start', action: '' };
  const seen = new Set();
  const add = (k, d) => {
    const key = `${part}|${save}|${k}|${d}`;
    if (seen.has(key)) return;
    seen.add(key);
    findings.push({ part, save, where: here.where, action: here.action, k, d });
    appendFileSync(`${OUT}/findings.jsonl`, JSON.stringify(findings[findings.length - 1]) + '\n');
    console.log(`  [${k}] ${here.where} ⇢ ${here.action}: ${d.slice(0, 160)}`);
  };
  page.on('pageerror', (e) => add('js', (e.stack || e.message).split('\n').slice(0, 3).join(' | ').slice(0, 400)));
  page.on('console', (m) => {
    if (m.type() !== 'error') return;
    const t = m.text();
    if (/favicon|ERR_FAILED|net::|Failed to load resource/.test(t)) return;
    add('js', 'Konsole: ' + t.slice(0, 300));
  });
  page.on('response', (r) => { if (r.status() >= 400 && !/favicon|fonts\./.test(r.url())) add('net', `${r.status()} ${r.url().replace(/^https?:\/\/[^/]+/, '').slice(0, 100)}`); });
  page.on('dialog', (d) => d.dismiss().catch(() => {}));
  await page.addInitScript(() => {
    let a = 1975;
    Math.random = () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    // Kein Herunterladen/Öffnen fremder Fenster beim Durchklicken.
    window.open = () => null;
  });
  if (LANG !== 'de') await page.addInitScript((l) => {
    // ca_force_de: Spielstart per Test-Ablauf (Knopftexte deutsch), danach wird umgeschaltet.
    try { const k = 'fm1980_settings'; const want = localStorage.getItem('ca_force_de') ? 'de' : l; const st = JSON.parse(localStorage.getItem(k) || '{}'); if (st.language !== want) localStorage.setItem(k, JSON.stringify({ ...st, language: want })); } catch { /* egal */ }
  }, LANG);
  if (THEME === 'dark') await page.addInitScript(() => {
    try { const k = 'fm1980_settings'; const st = JSON.parse(localStorage.getItem(k) || '{}'); if (st.colorMode !== 'dunkel') localStorage.setItem(k, JSON.stringify({ ...st, colorMode: 'dunkel' })); } catch { /* egal */ }
  });
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  return { ctx, page, here, add };
}

const settle = async (page, ms = 300) => {
  await page.waitForFunction(() => !document.querySelector('.lazy-overlay, .lazy-page'), null, { timeout: 5000 }).catch(() => {});
  await page.waitForTimeout(ms);
};
const crashed = (page) => page.locator('.crash-screen').count().then((n) => n > 0).catch(() => true);

async function checkAfter(s, knownBad) {
  const { page, add } = s;
  if (await crashed(page)) {
    const msg = await page.locator('.crash-screen pre').innerText().catch(() => '?');
    add('crash', msg.split('\n').slice(0, 4).join(' | ').slice(0, 400));
    return 'crash';
  }
  const bad = await page.evaluate(badTexts, BAD_TEXT.source).catch(() => []);
  for (const b of bad) if (!knownBad.has(b)) { knownBad.add(b); s.add('text', b); }
  if (LANG !== 'de') {
    const de = await page.evaluate(germanTexts, GERMAN_L.source).catch(() => []);
    for (const b of de) if (!knownBad.has('de|' + b)) { knownBad.add('de|' + b); s.add('de', b); }
  }
  if (THEME === 'dark') {
    const lc = await page.evaluate(lowContrast, 3).catch(() => []);
    for (const b of lc) { const key = 'lc|' + b.split(':')[0].replace(/^[\d.]+ /, ''); if (!knownBad.has(key)) { knownBad.add(key); s.add('contrast', b); } }
  }
  return 'ok';
}

/** Klickt alle markierten Elemente in rootSel; `restore()` stellt die Ausgangslage wieder her. */
async function clickAll(s, rootSel, { max, perGroup = 3, restore, depth = 0, knownBad }) {
  const { page, here } = s;
  const list = await page.evaluate(tagClickables, { rootSel, skipSel: SKIP_SEL + (s.skipSel ? ', ' + s.skipSel : ''), max, perGroup }).catch(() => []);
  const where0 = here.where;
  for (const it of list) {
    if (SKIP_TEXT.test(it.text) || SKIP_TEXT_ROM.test(it.text) || (s.skipText && s.skipText.test(it.text))) continue;
    // Nach jedem Klick neu markieren und dasselbe Element (Gruppe + Text) suchen.
    const tc = Date.now();
    let hit = await page.evaluate(({ k, text }) => {
      const e = document.querySelector(`[data-ca="${k}"]`);
      return e && e.isConnected && (e.innerText || e.getAttribute('aria-label') || e.getAttribute('title') || '').trim().replace(/\s+/g, ' ').slice(0, 40) === text ? { k } : null;
    }, it).catch(() => null);
    if (!hit) {
      const fresh = await page.evaluate(tagClickables, { rootSel, skipSel: SKIP_SEL + (s.skipSel ? ', ' + s.skipSel : ''), max: max * 2, perGroup }).catch(() => []);
      hit = fresh.find((f) => f.grp === it.grp && f.text === it.text);
      // Neu markiert: alle übrigen Einträge der Liste bekommen ihre neue Nummer.
      for (const r of list) { const f = fresh.find((x) => x.grp === r.grp && x.text === r.text); r.k = f ? f.k : '-'; }
    }
    if (!hit) continue;
    here.where = where0;
    here.action = `${depth ? '  ↳ ' : ''}„${it.text || it.grp}“`;
    const beforeOverlay = await page.locator('.modal-overlay, .vt-root, .pcm-layer, .tw-panel').count();
    const loc0 = SHIFT ? await page.evaluate(() => location.hash + '|' + (document.querySelector('.hd-nav-item.active')?.textContent ?? '') + '|' + (document.querySelector('.tn-sub-item.active')?.textContent ?? '')).catch(() => '') : '';
    if (SHIFT) await page.evaluate(snapLayout, rootSel).catch(() => 0);
    const ok = await page.locator(`[data-ca="${hit.k}"]`).first().click({ timeout: 1500 }).then(() => true).catch(() => false);
    if (!ok) continue;
    stats.clicks++;
    await settle(page, 280);
    if ((await checkAfter(s, knownBad)) === 'crash') { await restore(true); continue; }
    // Neues Fenster? Eine Ebene tief mitklicken.
    const afterOverlay = await page.locator('.modal-overlay, .vt-root, .pcm-layer, .tw-panel').count();
    if (SHIFT && afterOverlay === beforeOverlay) {
      await page.waitForTimeout(350); // Übergänge auslaufen lassen
      const loc1 = await page.evaluate(() => location.hash + '|' + (document.querySelector('.hd-nav-item.active')?.textContent ?? '') + '|' + (document.querySelector('.tn-sub-item.active')?.textContent ?? '')).catch(() => '');
      // Blättern zum nächsten/vorigen Spieler wechselt den ganzen Inhalt: kein Sprung im Sinne des Tests.
      const sh = loc1 === loc0 && !/vorherige|nächste|previous|next/i.test(it.text) ? await page.evaluate(diffLayout).catch(() => null) : null;
      if (sh) s.add('shift', `${sh.d}`);
    }
    if (depth === 0 && afterOverlay > beforeOverlay) {
      stats.popups++;
      const top = '.modal-overlay, .vt-root, .pcm-layer, .tw-panel';
      const label = here.action;
      await clickAll(s, top, {
        max: POPUP_MAX, perGroup: 2, depth: 1, knownBad,
        restore: async (hard) => { if (hard) await restore(true); },
      });
      here.action = label;
    }
    await restore(false);
    if (DEBUG) console.log(`    ${Date.now() - tc} ms ${here.action}`);
  }
}

// ---------------------------------------------------------------- Spiel
async function enterGame(s, save) {
  const { page } = s;
  await page.goto(url());
  if (save === 'neu') {
    if (LANG !== 'de') { await page.evaluate(() => localStorage.setItem('ca_force_de', '1')); await page.reload(); await page.waitForTimeout(500); }
    await startNewGame(page);
    await page.waitForTimeout(800);
    if (LANG !== 'de') {
      await page.evaluate(async (l) => { localStorage.removeItem('ca_force_de'); await window.__setLang?.(l); }, LANG);
      await page.waitForTimeout(800);
    }
  } else {
    // Test-Vorlagen wie im Spiel über Spiel laden › Test-Vorlagen (große Stände passen nicht in den localStorage).
    const idx = JSON.parse(await readFile('public/saves/index.json', 'utf8'));
    const tpl = idx.find((e) => e.file === `${save}.txt`);
    if (!tpl) throw new Error(`Vorlage ${save} fehlt in public/saves/index.json`);
    // Laden läuft auf Deutsch (Knopfnamen), danach auf die Testsprache umschalten.
    if (LANG !== 'de') { await page.evaluate(() => localStorage.setItem('ca_force_de', '1')); await page.reload(); await page.waitForTimeout(500); }
    await page.getByRole('button', { name: /^(Spiel laden|Load Game)$/i }).first().click();
    const rowRe = new RegExp(tpl.name.replace(/Jahre$/, '(Jahre|years)'), 'i');
    await page.locator('.svb-row').filter({ hasText: rowRe }).getByRole('button', { name: /^(Laden|Load)$/ }).first().click({ timeout: 15000 });
    await page.waitForSelector('.app-main', { timeout: 120000 });
    await page.waitForTimeout(1500);
    if (LANG !== 'de') {
      await page.evaluate(async (l) => { localStorage.removeItem('ca_force_de'); await window.__setLang?.(l); }, LANG);
      await page.waitForTimeout(800);
    }
  }
  await closeEverything(page);
}

async function closeEverything(page) {
  for (let k = 0; k < 4; k++) {
    const pm = await page.locator('.pm-root, .bfw, .bud-modal').first().isVisible().catch(() => false);
    if (!pm) break;
    await page.keyboard.press('Escape');
    await page.waitForTimeout(250);
    const bf = page.locator('.bf-continue, .bud-confirm').first();
    if (await bf.isVisible().catch(() => false)) await bf.click({ timeout: 1000 }).catch(() => {});
  }
  await closeWindows(page).catch(() => {});
}

const locOf = (page) => page.evaluate(() => {
  const t = (sel) => document.querySelector(sel)?.innerText.trim().split('\n')[0] ?? '';
  return `${t('.hd-nav-item.active')}|${t('.tn-sub-item.active')}|${t('.app-main .sub3-tabs .tab.active')}`;
});

// noWaitAfter: das 3D-Stadion baut sich länger als 3 s auf (Software-Grafik im Test); der Klick selbst klappt.
async function gotoLoc(page, p) {
  await closeEverything(page);
  await page.locator('.hd-nav-item').nth(p.m).click({ timeout: 3000, noWaitAfter: true });
  await settle(page, 150);
  if (p.s >= 0) { await page.locator('.tn-sub-item:not([data-popup])').nth(p.s).click({ timeout: 3000, noWaitAfter: true }); await settle(page, 150); }
  await closeEverything(page);
  if (p.t > 0) { await page.locator('.app-main .sub3-tabs .tab').nth(p.t).click({ timeout: 3000, noWaitAfter: true }); await settle(page, 150); }
}

async function runGame(save) {
  const s = await newSession('game', save);
  const { page, here } = s;
  console.log(`\n== Spiel: ${save}`);
  try { await enterGame(s, save); } catch (e) { s.add('stuck', 'Spielstart/Laden: ' + e.message.split('\n')[0]); await s.ctx.close(); return; }
  const knownBad = new Set();
  await checkAfter(s, knownBad);
  // Seitenliste: Hauptmenü × Untermenü × drittes Menü
  const pages = [];
  const mains = await page.locator('.hd-nav-item').count();
  for (let m = 0; m < mains; m++) {
    const ml = (await page.locator('.hd-nav-item').nth(m).innerText()).trim();
    await page.locator('.hd-nav-item').nth(m).click(); await settle(page, 150);
    await closeEverything(page);
    const subs = await page.locator('.tn-sub-item:not([data-popup])').count();
    for (let sI = 0; sI < Math.max(subs, 1); sI++) {
      const sl = subs ? (await page.locator('.tn-sub-item:not([data-popup])').nth(sI).innerText()).trim() : '';
      if (subs) { await page.locator('.tn-sub-item:not([data-popup])').nth(sI).click(); await settle(page, 150); await closeEverything(page); }
      const tabs = await page.locator('.app-main .sub3-tabs .tab').count();
      for (let t = 0; t < Math.max(tabs, 1); t++) {
        const tl = tabs ? (await page.locator('.app-main .sub3-tabs .tab').nth(t).innerText().catch(() => '?')).trim().split('\n')[0] : '';
        pages.push({ m, s: subs ? sI : -1, t, label: [ml, sl, tl].filter(Boolean).join(' › ') });
      }
    }
  }
  console.log(`  ${pages.length} Seiten`);
  const FROM = Number(process.env.FROM || 0); // ab Seite Nr. (Lauf fortsetzen)
  const TO = Number(process.env.TO || 1e9); // bis vor Seite Nr. (Lauf aufteilen)
  for (const [pi, p] of pages.entries()) {
    if (pi < FROM || pi >= TO || (ONLY && !ONLY.test(p.label))) continue;
    here.where = p.label; here.action = 'Seite öffnen';
    try { await gotoLoc(page, p); } catch (e) {
      s.add('stuck', 'Seite nicht erreichbar: ' + e.message.split('\n')[0].slice(0, 120));
      if (process.env.STUCKSHOT) { console.log(e.message.slice(0, 1500)); await page.screenshot({ path: `${OUT}/stuck-${pi}.png` }).catch(() => {}); }
      await recover(); continue;
    }
    if ((await checkAfter(s, knownBad)) === 'crash') { await recover(); continue; }
    stats.pages++;
    console.log(`  #${pi} ${p.label}  (${Math.round((Date.now() - t0) / 1000)} s, ${stats.clicks} Klicks)`);
    const home = await locOf(page);
    const restore = async (hard) => {
      if (hard || await crashed(page)) { await recover(); try { await gotoLoc(page, p); } catch { /* nächster Klick merkt es */ } return; }
      await closeEverything(page);
      // Profilseiten/Verhandlungstisch: zurück zur Seite
      if ((await locOf(page).catch(() => '')) !== home) {
        try { await gotoLoc(page, p); } catch { s.add('stuck', `zurück zur Seite nicht möglich nach ${here.action}`); await recover(); await gotoLoc(page, p).catch(() => {}); }
      }
    };
    await clickAll(s, '.app-main', { max: MAX, restore, knownBad });
  }
  // Kopfleiste und Fußzeile (ohne „Weiter“)
  here.where = 'Kopfleiste/Fußzeile';
  await gotoLoc(page, pages[0]).catch(() => {});
  const restoreTop = async (hard) => { if (hard || await crashed(page)) { await recover(); } await closeEverything(page); if ((await locOf(page).catch(() => '')) !== '') await gotoLoc(page, pages[0]).catch(() => {}); };
  await clickAll(s, '.hd-root, header, .app-header', { max: 30, perGroup: 1, restore: restoreTop, knownBad });
  await clickAll(s, 'footer, .app-footer, .dashx-foot', { max: 20, perGroup: 2, restore: restoreTop, knownBad });
  // Zeit laufen lassen: 10 × Weiter mit allen Fenstern
  here.where = 'Zeitlauf'; here.action = 'Weiter';
  for (let i = 0; i < 12; i++) {
    const w = page.locator('.hd-continue, button:has-text("Weiter")').first();
    await w.click({ timeout: 2000 }).catch(() => {});
    await settle(page, 1200);
    if ((await checkAfter(s, knownBad)) === 'crash') { await recover(); break; }
    await closeEverything(page);
  }
  await s.ctx.close();

  async function recover() {
    stats.recoveries++;
    try { await enterGame(s, save); } catch (e) { s.add('stuck', 'Wiederherstellen: ' + e.message.split('\n')[0]); }
  }
}

// ---------------------------------------------------------------- Startbildschirm
const screenSig = (page) => page.evaluate(() => {
  const r = document.querySelector('#root > *');
  return `${r?.className ?? ''}|${document.querySelector('h1, h2')?.innerText ?? ''}`.slice(0, 80);
}).catch(() => '');

async function runStart() {
  const s = await newSession('start', '-');
  const { page, here } = s;
  console.log('\n== Startbildschirm');
  const knownBad = new Set();
  const home = async () => { await page.goto(url()); await settle(page, 600); };
  await home();
  here.where = 'Startbildschirm';
  const names = await page.evaluate(() => [...document.querySelectorAll('#root button, #root a')].map((b) => b.innerText.trim().split('\n')[0]).filter(Boolean));
  console.log('  Knöpfe: ' + names.join(', '));
  // Jeder Knopf des Startbildschirms öffnet einen eigenen Bildschirm: dort alles durchklicken.
  for (const name of names) {
    if (/^neues spiel$|beenden|weiterspielen|^new game$|^quit$|^continue$|^nueva partida$|^nouvelle partie$|^novo jogo$|^salir$|^quitter$|^sair$|^continuar|^reprendre/i.test(name)) continue;
    await home();
    here.where = `Start › ${name}`; here.action = 'öffnen';
    const open = async () => { await page.locator('#root button, #root a').filter({ hasText: name }).first().click({ timeout: 3000 }); await settle(page, 700); };
    try { await open(); } catch { s.add('stuck', `Knopf ${name} nicht klickbar`); continue; }
    stats.pages++;
    console.log(`  ${here.where}`);
    if ((await checkAfter(s, knownBad)) === 'crash') continue;
    const sig = await screenSig(page);
    await clickAll(s, '#root', {
      max: MAX, knownBad,
      restore: async (hard) => {
        await page.keyboard.press('Escape').catch(() => {});
        await page.waitForTimeout(150);
        if (hard || await crashed(page) || (await screenSig(page)) !== sig) { await home(); await open().catch(() => {}); }
      },
    });
  }
  await s.ctx.close();
}

// ---------------------------------------------------------------- Assistent „Neues Spiel“
async function runNewGame() {
  const s = await newSession('newgame', '-');
  const { page, here } = s;
  console.log('\n== Neues Spiel');
  s.skipSel = '.ng-steps, .ng-foot, .ng-btn.ghost';
  const knownBad = new Set();
  await page.goto(url());
  await page.locator('#root button').filter({ hasText: /^(Neues Spiel|New Game|Nueva partida|Nouvelle partie|Novo jogo)$/i }).first().click();
  await page.waitForSelector('.ng-root');
  const NEXT = ['Weiter', 'Next', 'Continue', 'Continuar', 'Continuer', 'Siguiente', 'Suivant', 'Próximo', 'Avançar'].map((w) => `.ng-foot button:has-text("${w}")`).join(', ');
  const stepNo = () => page.evaluate(() => [...document.querySelectorAll('.ng-steps .ng-step')].findIndex((e) => e.classList.contains('on'))).catch(() => -1);
  // Namensfelder über ihre Reihenfolge (Platzhalter sind übersetzt).
  const fillName = async () => { const f = page.locator('.ng-field input.ng-input'); if (await f.count() < 2) return; if (!(await f.nth(0).inputValue().catch(() => 'x'))) await f.nth(0).fill('Test', { timeout: 1500 }).catch(() => {}); if (!(await f.nth(1).inputValue().catch(() => 'x'))) await f.nth(1).fill('Tester', { timeout: 1500 }).catch(() => {}); };
  for (let guard = 0; guard < 12; guard++) {
    const idx = await stepNo();
    const title = await page.locator('.ng-steps .ng-step.on .ng-step-txt').innerText().catch(() => '?');
    here.where = `Neues Spiel › ${idx + 1} ${title}`;
    console.log(`  ${here.where}`);
    stats.pages++;
    await fillName();
    await clickAll(s, '.ng-root', {
      max: 50, perGroup: 4, knownBad,
      restore: async (hard) => {
        await page.keyboard.press('Escape').catch(() => {});
        if (hard || await crashed(page)) throw new Error('Assistent abgestürzt');
        const now = await stepNo();
        if (now > idx) await page.locator('.ng-steps .ng-step').nth(idx).click({ timeout: 2000 }).catch(() => {});
        if (now < 0) throw new Error('Assistent verlassen nach ' + here.action);
      },
    }).catch((e) => s.add('stuck', e.message));
    if (await stepNo() < 0) break;
    // Gültige Auswahl für den nächsten Schritt sicherstellen
    await fillName();
    if (await page.locator('.ng-clubstep').count()) {
      await page.click('.ng-mode[data-mode="club"]').catch(() => {});
      await page.click('.ng-league >> nth=0').catch(() => {}); await page.click('.ng-club >> nth=0').catch(() => {});
      if (await page.locator('.ng-natswitch.on, .ng-natswitch[aria-checked="true"]').count()) await page.click('.ng-natswitch').catch(() => {});
    }
    if (await page.locator('.ng-natstep').count()) await page.click('.ng-natrow >> nth=0').catch(() => {});
    if (await page.locator('.ng-welcome-hero').count()) break;
    here.action = 'Weiter';
    const nx = page.locator(NEXT);
    if (!(await nx.count())) break;
    const before = await stepNo();
    await nx.click({ timeout: 3000 }).catch((e) => s.add('stuck', 'Weiter nicht klickbar: ' + e.message.split('\n')[0]));
    await settle(page, 700);
    if (await page.locator('.ng-welcome-hero').count()) { await page.waitForTimeout(800); await checkAfter(s, knownBad); here.where = 'Neues Spiel › Anpfiff'; console.log('  Anpfiff erreicht'); break; }
    if ((await stepNo()) === before) { s.add('stuck', `Weiter bleibt in Schritt ${before + 1} hängen`); break; }
  }
  await s.ctx.close();
}

// ---------------------------------------------------------------- Editor
async function runEditor() {
  const s = await newSession('editor', '-');
  const { page, here } = s;
  console.log('\n== Editor');
  const knownBad = new Set();
  const eurl = url() + 'editor/';
  await page.goto(eurl); await settle(page, 1500);
  await checkAfter(s, knownBad);
  // Alle Hauptgruppen aufklappen und Bereiche einsammeln
  const secs = await page.evaluate(() => [...document.querySelectorAll('.ed-nav-item[data-sec]')].map((e) => e.getAttribute('data-sec')));
  const grps = await page.locator('.ed-nav-grp').count();
  for (let g = 0; g < grps; g++) { await page.locator('.ed-nav-grp').nth(g).click().catch(() => {}); await page.waitForTimeout(100); }
  const all = [...new Set([...secs, ...await page.evaluate(() => [...document.querySelectorAll('.ed-nav-item[data-sec]')].map((e) => e.getAttribute('data-sec')))])];
  console.log(`  ${all.length} Bereiche`);
  const goSec = async (sec) => {
    const item = page.locator(`.ed-nav-item[data-sec="${sec}"]`);
    if (!(await item.isVisible().catch(() => false))) await page.locator(`.ed-nav-grp[data-secs~="${sec}"]`).click().catch(() => {});
    await item.click({ timeout: 3000 });
    await settle(page, 300);
  };
  for (const sec of all) {
    if (ONLY && !ONLY.test(sec)) continue;
    here.where = `Editor › ${sec}`; here.action = 'öffnen';
    try { await goSec(sec); } catch (e) { s.add('stuck', `Bereich ${sec} nicht erreichbar`); await page.goto(eurl); await settle(page, 1200); continue; }
    if ((await checkAfter(s, knownBad)) === 'crash') { await page.goto(eurl); await settle(page, 1200); continue; }
    stats.pages++;
    console.log(`  ${here.where}`);
    const main = await page.evaluate(() => (document.querySelector('.ed-main, .ed-content, main') ? '.' + (document.querySelector('.ed-main, .ed-content, main').className.split(' ')[0] || 'x') : 'main'));
    await clickAll(s, main === '.' ? 'main' : main, {
      max: MAX, knownBad,
      restore: async (hard) => {
        if (hard || await crashed(page)) { await page.goto(eurl); await settle(page, 1200); }
        await closeWindows(page).catch(() => {});
        await goSec(sec).catch(() => {});
      },
    });
  }
  await s.ctx.close();
}

// ---------------------------------------------------------------- Ablauf
await mkdir(OUT, { recursive: true });
const guard = async (name, fn) => { try { await fn(); } catch (e) { findings.push({ part: name, save: '-', where: 'Ablauf', action: '', k: 'stuck', d: e.message.split('\n')[0].slice(0, 200) }); console.log('Ablauffehler', name, e.message.split('\n')[0]); } };
if (PARTS.has('start')) await guard('start', runStart);
if (PARTS.has('newgame')) await guard('newgame', runNewGame);
if (PARTS.has('editor')) await guard('editor', runEditor);
if (PARTS.has('game')) for (const sv of SAVES) await guard('game', () => runGame(sv));
await browser.close();
server.close();

const secs = Math.round((Date.now() - t0) / 1000);
await writeFile(`${OUT}/findings.json`, JSON.stringify({ stats, findings, secs }, null, 1));
const KIND = { crash: 'Absturz', js: 'JS-Fehler', net: 'Datei fehlt', text: 'Kaputter Text', stuck: 'Hängt/nicht erreichbar', de: 'Deutsch auf Englisch', contrast: 'Kontrast zu schwach (Dunkel)', shift: 'Layout-Sprung nach Klick' };
const lines = [`# Großer Fehlertest (${new Date().toISOString().slice(0, 16)} UTC)`, '', `Seiten ${stats.pages}, Klicks ${stats.clicks}, Fenster ${stats.popups}, Wiederherstellungen ${stats.recoveries}, Dauer ${Math.round(secs / 60)} min`, ''];
for (const k of Object.keys(KIND)) {
  const fs = findings.filter((f) => f.k === k);
  if (!fs.length) continue;
  lines.push(`## ${KIND[k]} (${fs.length})`, '');
  for (const f of fs) lines.push(`- **${f.part}/${f.save}** ${f.where} ⇢ ${f.action}: \`${f.d.replace(/`/g, "'")}\``);
  lines.push('');
}
await writeFile(`${OUT}/report.md`, lines.join('\n'));
const hard = findings.filter((f) => f.k === 'crash' || f.k === 'js');
console.log(`\nSeiten ${stats.pages}, Klicks ${stats.clicks}, Fenster ${stats.popups}, Funde ${findings.length} (schwer ${hard.length}), ${secs} s → ${OUT}/report.md`);
process.exit(hard.length ? 1 : 0);
