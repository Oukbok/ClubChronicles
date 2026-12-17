// Stadion-Planer (views/club/stadium/Planner.tsx) wie ein Spieler durchgehen: mehrere Stadien planen, in jedem
// Schritt ein Bild, und prüfen, ob das Fenster ganz im Bild liegt, seine Größe hält, nichts seitlich überläuft
// und die Knöpfe unten erreichbar sind. Aufruf: node tests/stadium-planner.mjs [ordner]
//   VIEW=1366x768 für die kleine Prüfgröße, SAVE=public/saves/test-1980.txt für einen späteren Stand.
import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';
import { serveDist, loadSave, closeAll } from './popup-probe.mjs';
import { startNewGame } from './newgame-flow.mjs';
import { clickStadium, pickTile, waitStadium } from './stadium3d-click.mjs';

const outDir = process.argv[2] || 'test-output/planner';
await mkdir(outDir, { recursive: true });
const [VW, VH] = (process.env.VIEW || '1920x1080').split('x').map(Number);
const tag = `${process.env.SAVE ? 'spaet' : 'neu'}_${VW}`;
const { server, url } = serveDist();
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: VW, height: VH } });
const errors = [];
page.on('pageerror', (e) => errors.push(`JS-Fehler: ${e.message}`));
await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
if (process.env.SAVE) { await loadSave(page, url(), process.env.SAVE); await closeAll(page); }
else { await page.goto(url()); await startNewGame(page); await page.waitForTimeout(800); }
await page.locator('.hd-nav-item:has-text("Verein")').first().click(); await page.waitForTimeout(250);
await page.locator('.tn-sub-item:has-text("Stadion")').first().click();
await waitStadium(page, 90000).catch(() => errors.push('3D-Modell startet nicht'));
// Einblendungen (Erfolge) verdecken sonst Knöpfe am Rand
await page.addStyleTag({ content: '.ach-toast, .toast, [class*="toast"] { display: none !important; }' });

let shot = 0, size0 = null;
/** Bild und Prüfung eines Schritts. */
async function audit(label) {
  await page.waitForTimeout(350);
  const r = await page.evaluate(() => {
    const p = document.querySelector('.spl.pln');
    if (!p) return { missing: true };
    const b = p.getBoundingClientRect();
    const out = { box: [Math.round(b.left), Math.round(b.top), Math.round(b.right), Math.round(b.bottom)], w: Math.round(b.width), h: Math.round(b.height), vw: innerWidth, vh: innerHeight, issues: [] };
    const sc = p.querySelector('.spl-scroll');
    if (sc && sc.scrollWidth > sc.clientWidth + 1) out.issues.push(`Inhalt läuft seitlich über (${sc.scrollWidth} > ${sc.clientWidth})`);
    // Knöpfe und Texte, die aus dem Fenster ragen oder abgeschnitten sind
    for (const el of p.querySelectorAll('button, .pln-label, .bc-cost b, .pln-hint, .spl-kv b')) {
      const e = el.getBoundingClientRect();
      if (!e.width) continue;
      if (e.left < b.left - 1 || e.right > b.right + 1) out.issues.push(`ragt seitlich heraus: „${(el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 40)}“`);
    }
    for (const el of p.querySelectorAll('.bc-foot button, .pln-steps button')) {
      const e = el.getBoundingClientRect();
      if (e.bottom > b.bottom + 1 || e.bottom > innerHeight) out.issues.push(`Knopf unten nicht sichtbar: „${el.textContent.trim().slice(0, 30)}“`);
      if (el.scrollWidth > el.clientWidth + 2 && !el.querySelector('span')) out.issues.push(`Knopftext abgeschnitten: „${el.textContent.trim().slice(0, 30)}“`);
    }
    for (const el of p.querySelectorAll('.pln-steps button span')) if (el.scrollWidth > el.clientWidth + 1) out.issues.push(`Schrittname abgeschnitten: „${el.textContent}“`);
    for (const el of p.querySelectorAll('.pln-sel-head b')) if (el.scrollWidth > el.clientWidth + 1) out.issues.push(`Tribünenname abgeschnitten: „${el.textContent}“`);
    return out;
  });
  const name = `${tag}_${String(++shot).padStart(2, '0')}_${label}`;
  await page.screenshot({ path: `${outDir}/${name}.png` });
  if (r.missing) { errors.push(`${name}: Planer-Fenster fehlt`); return; }
  if (r.box[0] < 0 || r.box[1] < 0 || r.box[2] > r.vw || r.box[3] > r.vh) errors.push(`${name}: Fenster nicht ganz im Bild (${r.box.join(',')} bei ${r.vw}×${r.vh})`);
  size0 ??= [r.w, r.h];
  if (Math.abs(r.w - size0[0]) > 1 || Math.abs(r.h - size0[1]) > 1) errors.push(`${name}: Fenster ändert die Größe (${size0.join('×')} → ${r.w}×${r.h})`);
  for (const i of [...new Set(r.issues)]) errors.push(`${name}: ${i}`);
}
const P = '.spl.pln';
const step = (n) => page.locator(`${P} .pln-steps button`).nth(n).click();
const next = () => page.locator(`${P} .pln-next`).click();
// Tribüne im Grundriss wählen (StandPicker); der Kasten der Auswahl ist .pln-sel
const stand = async (k) => { const s = page.locator(`${P} .pln-sel[data-stand="${k}"]`); if (await s.count()) return s; await page.locator(`${P} .spk-st[data-stand="${k}"]`).first().click(); await page.waitForTimeout(150); return page.locator(`${P} .pln-sel`); };
const chip = (s, label, text) => pickTile(s, label, text);
const bigger = async (s, n = 1) => { for (let i = 0; i < n; i++) { const b = s.locator('button[aria-label="Tribüne größer"]'); if (await b.isEnabled()) await b.click(); await page.waitForTimeout(120); } };
const cap = async () => Number((await page.locator(`${P} .bc-cost > div:nth-child(2) b`).innerText()).replace(/\s.*$/, '').replace(/\./g, ''));
const costText = () => page.locator(`${P} .bc-cost > div:first-child b`).innerText();

// ---------- Stadion 1: Umbau – Gegengerade größer mit Dach, Nordtribüne größer, Ecken schließen ----------
await page.locator('.sv-bar .sv-plan-btn').click();
await audit('umbau_1_vorhaben');
const cap0 = await cap();
await next();
await audit('umbau_2_tribuenen_liste');
let s = await stand('opposite');
await bigger(s, 2);
await chip(s, 'Dach', 'Teildach').catch(() => errors.push('Gegengerade: Dach lässt sich nicht wählen'));
await audit('umbau_2_gegengerade');
if (!((await cap()) > cap0)) errors.push('Gegengerade größer: die Plätze im Fuß steigen nicht');
if ((await costText()) === '–') errors.push('Gegengerade größer: im Fuß stehen keine Kosten');
s = await stand('north');
await bigger(s, 2);
await audit('umbau_2_nord');
s = await stand('corners');
await chip(s, 'Alle vier Kurven', 'Niedrig').catch(() => errors.push('Ecken: Zustand lässt sich nicht wählen'));
await audit('umbau_2_ecken');
s = await stand('main');
await bigger(s, 1);
await audit('umbau_2_haupt');
const ghosts = await page.evaluate(() => Number(document.querySelector('.s3d-canvas')?.dataset.ghost ?? -1));
if (!(ghosts >= 5)) errors.push(`Modell markiert nur ${ghosts} geplante Blöcke`);
await next();
await audit('umbau_3_ausstattung');
await page.locator(`${P} .spl-scroll`).evaluate((e) => { e.scrollTop = e.scrollHeight; });
await audit('umbau_3_ausstattung_unten');
await next();
await audit('umbau_4_gestaltung');
await next();
await audit('umbau_4_bauablauf');
await page.locator(`${P} .spl-modes button:has-text("Ausweichstadion")`).click();
await page.waitForSelector(`${P} .spl-venues img`, { timeout: 15000 }).catch(() => errors.push('Ausweichstadion: kein Bild'));
await page.locator(`${P} .spl-venues button`).last().click();
await audit('umbau_4_ausweichstadion');
await page.locator(`${P} .spl-modes button:has-text("In Etappen")`).click();
await next();
await audit('umbau_5_pruefen');
await page.locator(`${P} .bc-fin button:has-text("Kredit 20")`).click();
await page.locator(`${P} .spl-scroll`).evaluate((e) => { e.scrollTop = e.scrollHeight; });
await audit('umbau_5_pruefen_kredit');
// zurück über die Schrittleiste, dann Entwurf verwerfen
await step(0);
await page.locator(`${P} .bc-reset`).click();
if ((await cap()) !== cap0) errors.push('Verwerfen stellt die Plätze nicht zurück');
await page.locator(`${P} .bc-x`).click();

// ---------- Stadion 2: Klick auf eine Tribüne bei geschlossenem Planer öffnet Schritt 1 „Vorhaben“ (Umbau, nichts gewählt, #732) ----------
if (!(await clickStadium(page, { block: 'south_w' }))) errors.push('Südtribüne lässt sich im Modell nicht anklicken');
await page.waitForTimeout(400);
if (!(await page.locator(P).count())) errors.push('Klick auf die Südtribüne öffnet den Planer nicht');
else if (!/Vorhaben/.test((await page.locator(`${P} .pln-steps button.on`).first().textContent().catch(() => '')) ?? '')) errors.push('Klick bei geschlossenem Planer öffnet nicht Schritt 1 „Vorhaben“');
if (await page.locator(`${P} .pln-sel`).count()) errors.push('Klick bei geschlossenem Planer hat schon eine Tribüne gewählt');
await audit('klick_vorhaben');
await next();
s = await stand('south');
await bigger(s, 3);
await chip(s, 'Dach', 'volles Dach').catch(() => errors.push('Südtribüne: Dach lässt sich nicht wählen'));
await audit('klick_suedtribuene');
// Strg-Klick: Nordtribüne dazu, gemeinsamer Kasten, eine Wahl gilt für beide (Shift wählt den Bereich rund ums Stadion)
await page.keyboard.down('Control');
const okN = await clickStadium(page, { block: 'north_w' });
await page.keyboard.up('Control');
await page.waitForTimeout(400);
if (!okN) errors.push('Nordtribüne lässt sich im Modell nicht anklicken');
else if (!(await page.locator(`${P} .pln-sel[data-stand="multi"]`).count())) errors.push('Strg-Klick wählt keine zweite Tribüne');
else {
  await audit('shift_zwei_tribuenen');
  await chip(page.locator(`${P} .pln-sel`), 'Dach', 'Teildach').catch(() => errors.push('Mehrfachauswahl: Dach lässt sich nicht wählen'));
  // Die Kachel zeigt nur dann einen Wert, wenn beide Tribünen gleich sind
  const roofs = await page.locator(`${P} .pln-sel .pt-tile[data-label="Dach"] .pt-val`).allInnerTexts();
  if (!roofs.every((t) => /Teildach/i.test(t))) errors.push(`Mehrfachauswahl: Dach nicht auf beiden Tribünen (${roofs.join(' | ')})`);
  // Klick ohne Strg/Shift wählt wieder genau eine
  await clickStadium(page, { block: 'main_m' }); await page.waitForTimeout(300);
  if (await page.locator(`${P} .pln-sel[data-stand="multi"]`).count()) errors.push('Klick ohne Strg hebt die Mehrfachauswahl nicht auf');
}
await step(0); await page.locator(`${P} .bc-reset`).click(); await page.waitForTimeout(200);

// ---------- Stadion 3: Neubau mit Vorgabe, danach je Tribüne anpassen ----------
const newBtn = page.locator(`${P} .pln-kinds button[data-kind="new"]`);
if (await newBtn.isEnabled()) {
  await newBtn.click();
  await audit('neubau_1_vorhaben');
  await page.locator(`${P} input[type=range]`).fill('42000');
  await page.waitForTimeout(250);
  await pickTile(page.locator(`${P} [data-sec="spec"]`), 'Dach', 'Volles Dach');
  await page.locator(`${P} [data-sec="spec"] [data-label="Stil"] .pt-arrow`).last().click();
  await page.locator(`${P} .spl-scroll`).evaluate((e) => { e.scrollTop = e.scrollHeight; });
  await audit('neubau_1_vorgabe');
  const c42 = await cap();
  if (Math.abs(c42 - 42000) > 6000) errors.push(`Neubau: Vorgabe 42.000 ergibt ${c42} Plätze`);
  await next();
  await audit('neubau_2_tribuenen_liste');
  s = await stand('main');
  await bigger(s, 1);
  await audit('neubau_2_haupt');
  s = await stand('south');
  await chip(s, 'Plätze', 'Stehplätze').catch(() => chip(s, 'Unterrang', 'Stehplätze')).catch(() => {});
  // jeder Rang einzeln, Stehplätze auch oben (Wunsch Pascal 14.12.2026)
  if (await s.locator('.pt-tile[data-label="Oberrang"]').count()) await chip(s, 'Oberrang', 'Stehplätze').catch(() => errors.push('Oberrang: Stehplätze lassen sich nicht wählen'));
  await audit('neubau_2_sued');
  if ((await page.locator(`${P} .pln-steps button`).count()) !== 5) errors.push('Neubau: es sollten fünf Schritte sein (Vorhaben, Tribünen, Ausstattung, Gestaltung, Prüfen)');
  await next();
  await audit('neubau_3_pruefen');
  await page.locator(`${P} .spl-scroll`).evaluate((e) => { e.scrollTop = e.scrollHeight; });
  await audit('neubau_3_pruefen_unten');
  // Stadion 4: sehr großer Neubau
  await step(0);
  await page.locator(`${P} input[type=range]`).fill('85000');
  await next(); await next(); await next();
  await audit('neubau_gross_pruefen');
  if (!((await cap()) > 70000)) errors.push(`Großer Neubau: nur ${await cap()} Plätze`);
  // wirklich bauen, wenn die Bank mitmacht
  if (process.env.BUILD === '1') {
    await page.locator(`${P} .bc-fin button:has-text("Kredit 30")`).click();
    const go = page.locator(`${P} .bc-build`);
    if (await go.isEnabled()) { await go.click(); await go.click(); await page.waitForTimeout(800); await page.screenshot({ path: `${outDir}/${tag}_gebaut.png` }); if (await page.locator(P).count()) errors.push('Nach „Neubau beauftragen“ bleibt der Planer offen'); }
  }
  if (await page.locator(P).count()) { await step(0); await page.locator(`${P} .bc-reset`).click(); await page.locator(`${P} .bc-x`).click(); }
} else {
  await audit('neubau_gesperrt');
  await page.locator(`${P} .bc-x`).click();
}

// ---------- Bausubstanz: der Knopf „Neubau planen“ führt in den Planer ----------
if (await page.locator('.sv-kpi-comfort').count()) {
  await page.locator('.sv-kpi-comfort').click(); await page.waitForTimeout(300);
  await page.screenshot({ path: `${outDir}/${tag}_bausubstanz.png` });
  const b = page.locator('.sv-pop .rb-plan');
  if (!(await b.count())) errors.push('Bausubstanz: Knopf „Neubau planen“ fehlt');
  else if (await b.isEnabled()) { await b.click(); await page.waitForTimeout(300); if (!(await page.locator(`${P} .pln-kinds button[data-kind="new"].on`).count())) errors.push('„Neubau planen“ öffnet den Planer nicht mit Neubau'); await page.locator(`${P} .bc-reset`).click(); await page.locator(`${P} .bc-x`).click(); }
}

console.log(errors.length ? 'FEHLER:\n' + errors.join('\n') : `ok, ${shot} Schritte geprüft, keine Fehler`);
await browser.close(); server.close();
process.exit(errors.length ? 1 : 0);
