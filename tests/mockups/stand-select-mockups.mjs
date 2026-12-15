// Mockups Stadion-Planer „Tribünenauswahl“ (Wunsch Pascal 15.12.2026): alle Tribünen sichtbar zur Auswahl,
// Strg/Shift wie im Dateimanager, „Ganzes Stadion auswählen“, Zahlen des Umbaus live als zweite Leiste.
// Baut die Entwürfe als Einblendung in den echten Planer (Stand 2030) und fotografiert sie.
//   npm run build && node tests/mockups/stand-select-mockups.mjs <ordner>
import { mkdir } from 'node:fs/promises';
import { openPlanner } from './stand-select-setup.mjs';

const out = process.argv[2] || 'test-output/stand-select-mockups';
await mkdir(out, { recursive: true });
const { browser, server, page } = await openPlanner();
const P = '.spl.pln';
await page.locator(`${P} .pln-steps button`).nth(1).click();
await page.waitForTimeout(400);

const fixTop = () => page.evaluate(() => { const w = document.querySelector('.sv-wrap'); const d = w.querySelector('.mk-diff') ?? w.querySelector('.sv-kpis'); w.style.setProperty('--sv-free-top', `${d.offsetTop + d.offsetHeight + 10}px`); });
const shot = async (name) => { await page.waitForTimeout(200); await fixTop(); await page.waitForTimeout(300); await page.screenshot({ path: `${out}/${name}.png` }); console.log('bild', name); };
const note = (title, text, extra) => page.evaluate(([t, x, e]) => {
  document.querySelector('.mk-note')?.remove();
  const d = document.createElement('div'); d.className = 'mk-note';
  d.innerHTML = `<b>${t}</b>${x}${e ? `<em>${e}</em>` : ''}`;
  document.querySelector('.sv-wrap').appendChild(d);
}, [title, text, extra]);

// ---------- 00 heute ----------
await page.locator(`${P} .pln-stand[data-stand="north"] .pln-stand-head`).click();
await page.keyboard.down('Shift');
await page.locator(`${P} .pln-stand[data-stand="south"] .pln-stand-head`).click();
await page.keyboard.up('Shift');
await page.waitForTimeout(400);
for (let i = 0; i < 2; i++) { await page.locator(`${P} .pln-multi button[aria-label="Tribüne größer"]`).click(); await page.waitForTimeout(500); }
await page.waitForTimeout(1500);
const foot = await page.locator(`${P} .bc-cost > div`).allInnerTexts();
console.log('fuß', foot);

await page.addStyleTag({ content: `
.mk-note { position: absolute; z-index: 50; right: 24px; top: 150px; width: 560px; padding: 16px 20px; border-radius: 8px; background: var(--navy); color: #fff;
  font: 500 15px/1.45 var(--font-ui); box-shadow: 0 10px 30px rgba(0,0,0,.35); }
.mk-note b { display: block; font: 600 20px var(--font-display); letter-spacing: .02em; margin-bottom: 4px; }
.mk-note em { display: block; margin-top: 6px; font-style: normal; color: #cfd6ea; font-size: 13px; }
/* zweite Leiste: Zahlen des Entwurfs */
.mk-diff { position: absolute; z-index: 4; left: 12px; display: flex; gap: 1px; border-radius: var(--r-l); overflow: hidden; border: 1px solid var(--hl); background: var(--border);
  box-shadow: 0 0 0 1px var(--hl-soft), 0 0 18px var(--hl-soft); }
.mk-diff > div { display: flex; flex-direction: column; gap: 1px; padding: 6px 14px 7px; background: var(--sv-glass); box-sizing: border-box; }
.mk-diff b { font-family: var(--font-display); font-size: 19px; font-weight: 600; color: var(--text); letter-spacing: .01em; white-space: nowrap; }
.mk-diff b small { font-size: 14px; font-weight: 600; margin-left: 6px; }
.mk-diff span { font-size: var(--fs-xs); color: var(--text-3); font-weight: 600; text-transform: uppercase; letter-spacing: .05em; white-space: nowrap; }
.mk-diff .mk-d-name b { font-size: 15px; text-transform: uppercase; letter-spacing: .04em; color: var(--hl-fg); }
.mk-diff .mk-d-name span { text-transform: none; letter-spacing: 0; }
.mk-up { color: var(--pos); } .mk-dn { color: var(--neg); } .mk-eq { color: var(--text-4); }
/* Auswahl-Kopf: Knöpfe + Tastenhinweis */
.mk-selbar { display: flex; flex-direction: column; gap: 8px; }
.mk-selbar .mk-btns { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.mk-selbar .b3 { height: 40px; font-size: 14.5px; }
.mk-keys { display: flex; flex-wrap: wrap; gap: 4px 14px; font-size: 12.5px; color: var(--text-3); }
.mk-keys kbd { display: inline-block; min-width: 18px; padding: 1px 6px; margin-right: 5px; border: 1px solid var(--border); border-bottom-width: 2px; border-radius: 4px; font: 600 11.5px var(--font-ui); color: var(--text-2); background: var(--elevated); text-align: center; }
.mk-cap { display: flex; justify-content: space-between; font-size: var(--fs-xs); font-weight: 700; letter-spacing: .06em; text-transform: uppercase; color: var(--text-3); }
.mk-cap em { font-style: normal; color: var(--hl-fg); }
/* 01 Grundriss */
.mk-plan { display: flex; flex-direction: column; gap: 8px; padding: 12px 12px 10px; border: 1px solid var(--border-soft); border-radius: var(--r-l); background: var(--elevated); }
.mk-plan svg { width: 100%; display: block; }
.mk-plan .st { fill: var(--text); fill-opacity: .05; stroke: var(--border); stroke-width: 1.5; }
.mk-plan .st.on { fill: var(--hl); fill-opacity: .42; stroke: var(--hl-fg); stroke-width: 2.5; filter: drop-shadow(0 0 7px var(--hl)); }
.mk-plan .st.hov { fill-opacity: .1; stroke: var(--text-3); stroke-dasharray: 5 4; }
.mk-plan text { font-family: var(--font-ui); fill: var(--text-2); }
.mk-plan text.n { font-weight: 700; fill: var(--text); font-size: 14px; }
.mk-plan text.on { fill: #fff; }
.mk-plan .pitch { fill: var(--pos); fill-opacity: .16; stroke: var(--text-4); stroke-width: 1.2; }
/* gemeinsames Menü der Gewählten */
.mk-menu-head { display: flex; align-items: baseline; gap: 10px; padding: 10px 12px 0; }
.mk-menu-head b { font: 600 17px var(--font-display); letter-spacing: .03em; text-transform: uppercase; color: var(--text); }
.mk-menu-head span { font-size: 13px; color: var(--text-3); }
.pln-multi.mk-menu { border-color: var(--hl); box-shadow: 0 0 0 1px var(--hl-soft); }
.pln-multi.mk-menu > .pln-stand-head { display: none; }
/* 02 Kacheln */
.mk-tiles { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
.mk-tile { display: flex; flex-direction: column; align-items: center; gap: 4px; height: 128px; padding: 10px 8px; box-sizing: border-box; border: 1px solid var(--border-soft); border-radius: var(--r-l); background: var(--elevated); color: var(--text-2); text-align: center; }
.mk-tile svg { width: 64px; height: 44px; color: var(--text-3); }
.mk-tile b { font: 600 15px var(--font-ui); color: var(--text); }
.mk-tile small { font-size: 12.5px; color: var(--text-3); }
.mk-tile small i { font-style: normal; font-weight: 700; margin-left: 4px; }
.mk-tile.on { border-color: var(--hl-fg); background: color-mix(in srgb, var(--hl) 30%, var(--elevated)); box-shadow: 0 0 0 1px var(--hl), 0 0 16px var(--hl-soft); }
.mk-tile.on svg { color: #fff; } .mk-tile.on svg [fill^="var"] { fill: #fff; stroke: #fff; } .mk-tile.on small { color: var(--text-2); }
.mk-tile.all { border-style: dashed; justify-content: center; }
.mk-tile.all b { font-family: var(--font-display); font-size: 17px; letter-spacing: .02em; }
/* 03 Schilder im Modell */
.mk-tag { position: absolute; left: 0; top: 0; padding: 7px 14px; border-radius: 6px; background: var(--sv-glass); border: 1px solid var(--border); color: var(--text); font: 600 15px var(--font-ui); white-space: nowrap; pointer-events: none; }
.mk-tag small { display: block; font-weight: 500; font-size: 12.5px; color: var(--text-3); }
.mk-tag.on { background: var(--hl); border-color: var(--hl-fg); color: #fff; box-shadow: 0 0 18px var(--hl); }
.mk-tag.on small { color: #eee; }
.mk-chips { display: flex; flex-wrap: wrap; gap: 6px; }
.mk-chip { display: inline-flex; align-items: center; gap: 8px; height: 32px; padding: 0 6px 0 12px; border-radius: 5px; background: var(--hl); color: #fff; font: 600 13.5px var(--font-ui); }
.mk-chip i { font-style: normal; width: 22px; height: 22px; display: grid; place-items: center; border-radius: 4px; background: rgba(0,0,0,.2); }
.mk-empty { padding: 14px; border: 1px dashed var(--border); border-radius: var(--r-l); color: var(--text-3); font-size: 13px; text-align: center; }
/* 04 Liste */
.mk-row { display: grid; grid-template-columns: 132px 1fr auto; gap: 10px; align-items: center; padding: 10px 12px; border: 1px solid var(--border-soft); border-radius: var(--r-l); font-size: 13px; color: var(--text-3); }
.mk-row b { font: 700 14.5px var(--font-ui); color: var(--text); }
.mk-row em { font-style: normal; font-weight: 700; }
.mk-row.on { border-color: var(--hl-fg); background: color-mix(in srgb, var(--hl) 28%, transparent); color: var(--text-2); box-shadow: 0 0 12px var(--hl-soft); }
.mk-rows { display: flex; flex-direction: column; gap: 6px; }
/* 05 Leiste mit Vorher → Nachher */
.sv-kpis.mk-two > div:not(.sv-kpi-name) b .mk-was { color: var(--text-4); font-size: 15px; font-weight: 500; margin-right: 6px; }
.sv-kpis.mk-two > div:not(.sv-kpi-name) b .mk-arrow { color: var(--text-4); font-size: 14px; margin-right: 6px; }
.sv-kpis.mk-two small.mk-dd { font: 600 12.5px var(--font-ui); text-transform: none; letter-spacing: 0; }
`});

// Zahlen fürs Mockup: Plätze aus dem echten Entwurf, Rest daraus abgeleitet
const capNow = 46100;
const capNew = Number(((foot.find((t) => /PLÄTZE|Plätze/i.test(t)) ?? '').match(/\d[\d.]*/) ?? ['54.200'])[0].replace(/\./g, ''));
const dCap = capNew - capNow;
const fmt = (n) => Math.round(n).toLocaleString('de-DE');
const sgn = (d, u = '') => (d > 0 ? `<small class="mk-up">+${fmt(d)}${u}</small>` : d < 0 ? `<small class="mk-dn">−${fmt(-d)}${u}</small>` : '<small class="mk-eq">±0</small>');
const att = Math.round((45413 + dCap * 0.86) / 10) * 10;
const cost = foot.find((t) => /KOSTEN/i.test(t))?.split('\n').pop() ?? '84 Mio. €';
const time = foot.find((t) => /BAUZEIT/i.test(t))?.split('\n').pop() ?? '14 Mon.';
const fin = foot.find((t) => /FERTIG/i.test(t))?.split('\n').pop() ?? '02/2032';
const cells = [
  `<div class="mk-d-name"><b>Nach dem Umbau</b><span>Kosten ${cost} · fertig ${fin}</span></div>`,
  `<div><b class="num">${fmt(capNew)}${sgn(dCap)}</b><span>Plätze</span></div>`,
  `<div><b class="num">78 %${'<small class="mk-dn">−2</small>'}</b><span>Sitzplätze</span></div>`,
  `<div><b class="num">100 %${sgn(0)}</b><span>Überdacht</span></div>`,
  `<div><b class="num">${fmt(att)}${sgn(att - 45413)}</b><span>Zuschauer erwartet</span></div>`,
  `<div><b class="num">2,04 Mio. €<small class="mk-up">+0,26</small></b><span>Eintritt je Spiel</span></div>`,
  `<div><b class="num">70<small style="color:var(--text-3);margin-left:2px">/ 72</small><small class="mk-up">+1</small></b><span>Stadion-Komfort</span></div>`,
];
const diffBar = () => page.evaluate((html) => {
  document.querySelector('.mk-diff')?.remove();
  document.querySelector('.sv-kpi-plan')?.style.setProperty('display', 'none');
  const wrap = document.querySelector('.sv-wrap'), k = wrap.querySelector('.sv-kpis');
  const d = document.createElement('div'); d.className = 'mk-diff'; d.innerHTML = html.join('');
  d.style.top = `${k.offsetTop + k.offsetHeight + 6}px`;
  wrap.appendChild(d);
  // Spalten unter die Kennzahlen der Leiste setzen
  const src = [...k.children].slice(0, html.length);
  [...d.children].forEach((c, i) => { if (src[i]) c.style.minWidth = `${src[i].offsetWidth}px`; });
  if (src[0]) d.children[0].style.minWidth = `${src[0].offsetWidth}px`;
  setTimeout(() => wrap.style.setProperty('--sv-free-top', `${d.offsetTop + d.offsetHeight + 10}px`), 60);
}, cells);
const noDiff = () => page.evaluate(() => { document.querySelector('.mk-diff')?.remove(); const w = document.querySelector('.sv-wrap'); const k = w.querySelector('.sv-kpis'); w.style.setProperty('--sv-free-top', `${k.offsetTop + k.offsetHeight + 10}px`); });

await note('00 · Heute', 'Tribünen als aufklappbare Liste, mehrere nur mit Shift. Die Zahlen des Entwurfs stehen nur unten im Planer (Kosten, Plätze), die Leiste oben zeigt das Stadion von heute.');
await shot('00-heute');

// Shift-Klick auf (ausgeblendete) Listenzeilen
const shiftPick = (keys) => page.evaluate((ks) => { for (const k of ks) document.querySelector(`.spl.pln .pln-stand[data-stand="${k}"] .pln-stand-head`).dispatchEvent(new MouseEvent('click', { bubbles: true, shiftKey: true })); }, keys);
// ---- Bausteine ----
const SIDES = [['main', 'Haupttribüne'], ['opposite', 'Gegengerade'], ['north', 'Nordtribüne'], ['south', 'Südtribüne'], ['corners', 'Ecken']];
const rowsInfo = await page.evaluate(() => Object.fromEntries([...document.querySelectorAll('.spl.pln .pln-stand[data-stand]:not(.pln-multi)')].map((s) => [s.dataset.stand, {
  sub: s.querySelector('.pln-stand-head span')?.textContent ?? '', d: s.querySelector('.pln-stand-head em')?.textContent ?? '' }])));
console.log(rowsInfo);
const places = (k) => (rowsInfo[k]?.sub.match(/([\d.]+) Plätze/) ?? [])[1] ?? '';
const dTxt = (k) => rowsInfo[k]?.d ?? '';
const selBar = (all = 'Ganzes Stadion auswählen') => `<div class="mk-selbar"><div class="mk-btns"><button class="b3">${all}</button><button class="b3">Auswahl aufheben</button></div>
  <div class="mk-keys"><span><kbd>Klick</kbd>nur diese</span><span><kbd>Strg</kbd>einzeln dazu / weg</span><span><kbd>Shift</kbd>alle bis hierher</span></div></div>`;

// Grundriss von oben: Haupttribüne unten (Kamera-Seite), Gegengerade oben, Nord links, Süd rechts
const planSvg = (on, hov = []) => {
  const c = (k) => `st ${on.includes(k) ? 'on' : ''} ${hov.includes(k) ? 'hov' : ''}`;
  const t = (k) => (on.includes(k) ? 'on' : '');
  const lab = (x, y, k, name) => `<text x="${x}" y="${y}" text-anchor="middle" class="n ${t(k)}">${name}</text>
    <text x="${x}" y="${y + 17}" text-anchor="middle" font-size="12.5" class="${t(k)}">${places(k)} Plätze${dTxt(k) ? ` · <tspan fill="${on.includes(k) ? '#c9f2d4' : 'var(--pos)'}" font-weight="700">${dTxt(k)}</tspan>` : ''}</text>`;
  const corner = (d) => `<path class="${c('corners')}" d="${d}"/>`;
  return `<svg viewBox="0 0 420 300">
  ${corner('M20 20 H92 V74 H20 Z')}${corner('M328 20 H400 V74 H328 Z')}${corner('M20 226 H92 V280 H20 Z')}${corner('M328 226 H400 V280 H328 Z')}
  <path class="${c('opposite')}" d="M96 20 H324 V74 H96 Z"/>
  <path class="${c('main')}" d="M96 226 H324 V280 H96 Z"/>
  <path class="${c('north')}" d="M20 78 H92 V222 H20 Z"/>
  <path class="${c('south')}" d="M328 78 H400 V222 H328 Z"/>
  <rect class="pitch" x="104" y="82" width="216" height="136" rx="2"/>
  <path d="M212 82 V218" stroke="var(--text-4)" stroke-width="1"/><circle cx="212" cy="150" r="18" fill="none" stroke="var(--text-4)" stroke-width="1"/>
  ${lab(210, 44, 'opposite', 'Gegengerade')}${lab(210, 250, 'main', 'Haupttribüne')}
  <g transform="translate(56 150) rotate(-90)">${lab(0, -4, 'north', 'Nordtribüne')}</g>
  <g transform="translate(364 150) rotate(90)">${lab(0, -4, 'south', 'Südtribüne')}</g>
  <text x="56" y="51" text-anchor="middle" font-size="12" class="${t('corners')}">Ecke</text><text x="364" y="51" text-anchor="middle" font-size="12" class="${t('corners')}">Ecke</text>
  <text x="56" y="257" text-anchor="middle" font-size="12" class="${t('corners')}">Ecke</text><text x="364" y="257" text-anchor="middle" font-size="12" class="${t('corners')}">Ecke</text>
</svg>`;
};
const sideIcon = (k) => {
  const hl = (x) => (x === k || (k === 'corners' && x === 'c') ? 'fill="var(--hl-fg)" stroke="var(--hl-fg)"' : 'fill="none"');
  return `<svg viewBox="0 0 64 44" stroke="currentColor" stroke-width="1.6"><rect x="16" y="12" width="32" height="20" fill="none" opacity=".5"/>
    <rect x="16" y="3" width="32" height="7" ${hl('opposite')}/><rect x="16" y="34" width="32" height="7" ${hl('main')}/><rect x="5" y="12" width="9" height="20" ${hl('north')}/><rect x="50" y="12" width="9" height="20" ${hl('south')}/>
    <rect x="5" y="3" width="9" height="7" ${hl('c')}/><rect x="50" y="3" width="9" height="7" ${hl('c')}/><rect x="5" y="34" width="9" height="7" ${hl('c')}/><rect x="50" y="34" width="9" height="7" ${hl('c')}/></svg>`;
};

// Planer umbauen: Liste weg, eigener Wähler oben, Logen nach unten, Menü der Gewählten dazwischen
const prep = (html, chosen) => page.evaluate(([h, ch]) => {
  document.querySelectorAll('.mk-sel').forEach((e) => e.remove());
  const list = document.querySelector('.spl.pln .pln-stands');
  list.querySelectorAll('.pln-stand:not(.pln-multi)').forEach((e) => { e.style.display = 'none'; });
  const intro = list.querySelector('.pln-intro'); if (intro) intro.style.display = 'none';
  const d = document.createElement('div'); d.className = 'mk-sel'; d.style.cssText = 'display:flex;flex-direction:column;gap:10px'; d.innerHTML = h;
  list.prepend(d);
  const multi = list.querySelector('.pln-multi');
  if (multi) {
    multi.classList.add('mk-menu');
    multi.querySelector('.mk-menu-head')?.remove();
    const mh = document.createElement('div'); mh.className = 'mk-menu-head'; mh.innerHTML = ch[0] === 'Ganzes Stadion' ? '<b>Ganzes Stadion</b><span>alle Tribünen und Ecken · jede Wahl gilt für alle</span>' : `<b>${ch.length} gewählt</b><span>${ch.join(' + ')} · jede Wahl gilt für alle</span>`;
    multi.prepend(mh);
    d.after(multi);
  }
  const lg = list.querySelector('.pln-lounges'); if (lg) list.appendChild(lg);
  document.querySelector('.spl.pln .spl-scroll').scrollTop = 0;
}, [html, chosen]);
const chosen = ['Nordtribüne', 'Südtribüne'];

// ---------- 01 Grundriss ----------
await diffBar();
await prep(`${selBar()}<div class="mk-plan"><div class="mk-cap"><span>Tribünen wählen</span><em>2 gewählt</em></div>${planSvg(['north', 'south'], ['main'])}</div>`, chosen);
await note('01 · Grundriss zum Anklicken (Empfehlung)', 'Oben im Planer das Stadion von oben: alle Tribünen und Ecken auf einen Blick, mit Plätzen und Änderung. Gewählte leuchten lila, im 3D-Modell ebenso. Klick = nur diese, Strg = einzeln dazu/weg, Shift = alle bis hierher rund ums Stadion. Darunter ein Kasten für alle Gewählten zusammen.',
  'Leiste darunter: der Entwurf live, Änderung grün/rot gegen heute. Gestrichelt = Maus darüber.');
await shot('01-grundriss');

// 01b: ganzes Stadion
await shiftPick(['main', 'opposite']);
await page.waitForTimeout(800);
await prep(`${selBar('Ganzes Stadion gewählt')}<div class="mk-plan"><div class="mk-cap"><span>Tribünen wählen</span><em>alles gewählt</em></div>${planSvg(['main', 'opposite', 'north', 'south', 'corners'])}</div>`, ['Ganzes Stadion']);
await page.evaluate(() => { const b = document.querySelector('.mk-selbar .b3'); b.classList.add('on'); b.style.cssText = 'background:var(--btn-on-bg);border-color:var(--btn-on-border);color:var(--btn-on-text)'; });
await note('01b · Ganzes Stadion gewählt', 'Ein Klick auf „Ganzes Stadion auswählen“ lässt alles aufleuchten, der Kasten darunter ändert dann alle Tribünen zugleich (z. B. Dach oder Platzart überall).',
  'Strg-Klick auf eine Tribüne nimmt sie wieder heraus.');
await shot('01b-ganzes-stadion');
// zurück auf Nord + Süd
await shiftPick(['main', 'opposite']);
await page.waitForTimeout(800);

// ---------- 02 Kacheln ----------
const tile = (k, n, on) => `<div class="mk-tile ${on ? 'on' : ''}">${sideIcon(k)}<b>${n}</b><small>${places(k)}${dTxt(k) ? `<i class="${on ? '' : 'mk-up'}" style="${on ? 'color:#c9f2d4' : ''}">${dTxt(k)}</i>` : ''}</small></div>`;
await prep(`<div class="mk-cap"><span>Tribünen wählen</span><em>2 gewählt</em></div><div class="mk-tiles">${SIDES.map(([k, n]) => tile(k, n, ['north', 'south'].includes(k))).join('')}<div class="mk-tile all"><b>Ganzes Stadion</b><small>alles auswählen</small></div></div>
  <div class="mk-keys"><span><kbd>Klick</kbd>nur diese</span><span><kbd>Strg</kbd>einzeln dazu / weg</span><span><kbd>Shift</kbd>alle bis hierher</span></div>`, chosen);
await note('02 · Tribünen als Kacheln', 'Sechs gleich große Kacheln: jede Tribüne mit kleiner Lagezeichnung, Plätzen und Änderung, dazu „Ganzes Stadion“ als sechste Kachel. Gewählte Kacheln leuchten lila.',
  'Ruhig und groß klickbar, aber die Lage der Tribünen zueinander sieht man nur in den kleinen Zeichnungen.');
await shot('02-kacheln');

// ---------- 03 im Modell ----------
await prep(`${selBar()}<div class="mk-cap"><span>Gewählt</span><em>im Stadion anklicken</em></div><div class="mk-chips"><span class="mk-chip">Nordtribüne<i>×</i></span><span class="mk-chip">Südtribüne<i>×</i></span></div>`, chosen);
await page.evaluate(([info]) => {
  const lay = document.querySelector('.s3d-labels');
  const tags = [['main_m', 'Haupttribüne', 'main'], ['opp_m', 'Gegengerade', 'opposite'], ['north_w', 'Nordtribüne', 'north'], ['south_w', 'Südtribüne', 'south'], ['curve_ne', 'Ecken', 'corners']];
  for (const [at, n, k] of tags) {
    const d = document.createElement('div'); d.dataset.at = at; d.className = `mk-tag ${['north', 'south'].includes(k) ? 'on' : ''}`;
    d.innerHTML = `${n}<small>${info[k]?.sub.match(/[\d.]+ Plätze/)?.[0] ?? ''}${info[k]?.d ? ` · ${info[k].d}` : ''}</small>`;
    lay.appendChild(d);
  }
}, [rowsInfo]);
// Modell einmal anstoßen, damit die Schilder gesetzt werden
const cv = await page.locator('.s3d-canvas').boundingBox();
await shiftPick(['main']); await page.waitForTimeout(700); await shiftPick(['main']); await page.waitForTimeout(1200);
await page.waitForTimeout(1200);
await note('03 · Auswahl direkt im Modell', 'Jede Tribüne trägt im 3D-Modell ein Schild mit Plätzen und Änderung; gewählte Tribünen und ihre Schilder leuchten lila. Im Planer bleiben nur die gewählten Tribünen als Marken (× nimmt eine heraus) und der gemeinsame Kasten.',
  'Am direktesten, aber Ecken und die Tribüne hinter dem Dach sind je nach Blickwinkel schwer zu treffen.');
await shot('03-im-modell');
await page.evaluate(() => document.querySelectorAll('.mk-tag').forEach((e) => e.remove()));

// ---------- 04 Liste ----------
const row = (k, n, on) => `<div class="mk-row ${on ? 'on' : ''}"><b>${n}</b><span>${rowsInfo[k]?.sub ?? ''}</span><em class="${on ? '' : 'mk-up'}" style="${on ? 'color:#c9f2d4' : ''}">${dTxt(k)}</em></div>`;
await prep(`${selBar()}<div class="mk-rows">${SIDES.map(([k, n]) => row(k, n, ['north', 'south'].includes(k))).join('')}</div>`, chosen);
await note('04 · Liste zum Markieren', 'Die heutige Liste bleibt, klappt aber nicht mehr auf: Zeilen werden markiert wie im Dateimanager (lila), der gemeinsame Kasten steht darunter.',
  'Kleinster Umbau, aber man sieht nicht, wo die Tribünen liegen.');
await shot('04-liste');

// ---------- 05 Zahlen in der Leiste selbst ----------
await noDiff();
await prep(`${selBar()}<div class="mk-plan"><div class="mk-cap"><span>Tribünen wählen</span><em>2 gewählt</em></div>${planSvg(['north', 'south'])}</div>`, chosen);
await page.evaluate(([capNew, att]) => {
  const k = document.querySelector('.sv-kpis'); k.classList.add('mk-two');
  const cs = [...k.children];
  const set = (i, was, now, dd, cls) => { const b = cs[i].querySelector('b'); b.innerHTML = `<span class="mk-was">${was}</span><span class="mk-arrow">›</span>${now}`; const s = document.createElement('small'); s.className = `mk-dd ${cls}`; s.textContent = dd; cs[i].appendChild(s); };
  const f = (n) => n.toLocaleString('de-DE');
  set(1, '46.100', f(capNew), `+${f(capNew - 46100)}`, 'mk-up');
  set(2, '80 %', '78 %', '−2 Punkte', 'mk-dn');
  set(3, '100 %', '100 %', 'gleich', 'mk-eq');
  set(4, '45.413', f(att), `+${f(att - 45413)}`, 'mk-up');
  set(5, '1,78', '2,04 Mio. €', '+0,26 Mio. €', 'mk-up');
  set(6, '69', '70 / 72', '+1', 'mk-up');
}, [capNew, att]);
await page.waitForTimeout(300);
await page.evaluate(() => { const w = document.querySelector('.sv-wrap'); const k = w.querySelector('.sv-kpis'); w.style.setProperty('--sv-free-top', `${k.offsetTop + k.offsetHeight + 10}px`); });
await note('05 · Zahlen in derselben Leiste', 'Statt einer zweiten Leiste zeigt die Kennzahlenleiste selbst „heute › Entwurf“ und darunter die Änderung in Farbe, solange der Planer offen ist.',
  'Spart eine Zeile, ist aber gedrängter; Kosten und Fertigstellung bleiben unten im Planer.');
await shot('05-zahlen-in-der-leiste');

await browser.close(); server.close();
console.log('fertig', out);
