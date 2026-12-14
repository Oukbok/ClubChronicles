// Mockups Stadion-Planer (14.12.2026): Vorschau im Planer (01–04) und Logen eleganter (05–07).
// Baut die Entwürfe als Einblendung in den echten Planer (Stand 2030, Haupttribüne offen) und fotografiert sie.
//   npm run build && node tests/mockups/planner-preview-mockups.mjs <ordner>
import { chromium } from 'playwright';
import { mkdir, readFile } from 'node:fs/promises';
import { serveDist } from '../popup-probe.mjs';
import { waitStadium, clickStadium } from '../stadium3d-click.mjs';

const out = process.argv[2] || 'test-output/planner-mockups';
await mkdir(out, { recursive: true });
const { server, url } = serveDist();
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 3840, height: 2160 } });
await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
const raw = await readFile('public/saves/test-2030.txt', 'utf8');
await page.route(/\/saves\/index\.json$/, (r) => r.fulfill({ contentType: 'application/json', body: JSON.stringify([{ file: 'probe.txt', name: 'Probe', clubName: 'Probe', season: '', gameDate: '', generated: '2099-01-01', note: '' }]) }));
await page.route(/\/saves\/probe\.txt$/, (r) => r.fulfill({ contentType: 'text/plain', body: raw }));
await page.goto(url());
await page.click('text=Spiel laden');
await page.locator('.svb-row', { hasText: 'Probe' }).locator('button:has-text("Laden")').first().click();
await page.waitForSelector('.hd-nav-item', { timeout: 120000 });
await page.waitForTimeout(1500);
for (let k = 0; k < 6 && await page.locator('.modal-overlay').count(); k++) {
  const x = page.locator('.modal-close, button:has-text("Schließen"), button:has-text("OK")').first();
  if (await x.isVisible().catch(() => false)) await x.click().catch(() => {}); else break;
  await page.waitForTimeout(300);
}
await page.locator('.hd-nav-item:has-text("Verein")').first().click(); await page.waitForTimeout(250);
await page.locator('.tn-sub-item:has-text("Stadion")').first().click();
await waitStadium(page, 60000);
await page.addStyleTag({ content: '.ach-toast, .toast, [class*="toast"] { display: none !important; }' });
const P = '.spl.pln';
await page.locator('.sv-bar .sv-plan-btn').click();
await page.locator(`${P} .pln-steps button`).nth(1).click();
await page.locator(`${P} .pln-stand[data-stand="main"] .pln-stand-head`).click();
await page.waitForTimeout(500);

// ---------- gemeinsame Bausteine ----------
await page.addStyleTag({ content: `
.mk-note { position: absolute; z-index: 50; right: 24px; top: 132px; width: 520px; padding: 16px 20px; border-radius: 8px; background: var(--navy); color: #fff;
  font: 500 15px/1.45 var(--font-ui); box-shadow: 0 10px 30px rgba(0,0,0,.35); }
.mk-note b { display: block; font: 600 20px var(--font-display); letter-spacing: .02em; margin-bottom: 4px; }
.mk-note em { display: block; margin-top: 6px; font-style: normal; color: #cfd6ea; font-size: 13px; }
.mk-xs { display: flex; flex-direction: column; gap: 6px; padding: 10px 12px 8px; border: 1px solid var(--border-soft); border-radius: 6px; background: var(--elevated); }
.mk-xs svg { width: 100%; }
.mk-xs small { font-size: var(--fs-xs); color: var(--text-3); text-align: center; }
.mk-cap { display: flex; justify-content: space-between; font-size: var(--fs-xs); font-weight: 700; letter-spacing: .06em; text-transform: uppercase; color: var(--text-3); }
.mk-pip { position: absolute; z-index: 6; right: 24px; top: 132px; width: 520px; border-radius: 8px; overflow: hidden; background: var(--sv-glass); border: 1px solid var(--border); box-shadow: 0 14px 40px rgba(0,0,0,.35); }
.mk-pip header { display: flex; align-items: center; justify-content: space-between; padding: 10px 14px; font: 600 15px var(--font-ui); color: var(--text); }
.mk-pip header .seg { display: flex; border: 1px solid var(--border); border-radius: 6px; overflow: hidden; }
.mk-pip header .seg span { padding: 5px 12px; font-size: 13px; color: var(--text-2); }
.mk-pip header .seg span.on { background: var(--navy); color: #fff; }
.mk-pip img { display: block; width: 100%; height: 300px; object-fit: cover; }
.mk-pip footer { padding: 8px 14px 10px; font-size: 12.5px; color: var(--text-3); }
.mk-art { display: flex; justify-content: center; height: 40px; color: var(--navy-fg); }
.mk-art svg { width: 84px; height: 40px; }
.pt-tile.mk-tall { height: 186px; }
.mk-split { position: absolute; z-index: 4; inset: 0; pointer-events: none; }
.mk-split img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
.mk-split .line { position: absolute; top: 0; bottom: 0; width: 3px; background: #fff; box-shadow: 0 0 0 1px rgba(0,0,0,.3); }
.mk-split .knob { position: absolute; top: 50%; width: 44px; height: 44px; margin: -22px 0 0 -21px; border-radius: 50%; background: var(--navy); color: #fff; display: grid; place-items: center; font: 600 18px var(--font-display); border: 2px solid #fff; }
.mk-split .tag { position: absolute; top: 140px; padding: 5px 12px; border-radius: 6px; background: var(--navy); color: #fff; font: 600 14px var(--font-ui); }
.mk-lg { display: flex; flex-direction: column; gap: 8px; padding: 12px 14px; border: 1px solid var(--navy-fg); border-radius: 6px; background: var(--elevated); }
.mk-lg-rows { display: grid; grid-template-columns: 120px 1fr 64px; gap: 6px 10px; align-items: center; font-size: var(--fs-s); color: var(--text-2); }
.mk-lg-rows i { height: 10px; border-radius: 3px; background: var(--border); position: relative; overflow: hidden; }
.mk-lg-rows i b { position: absolute; inset: 0 auto 0 0; background: var(--hl); border-radius: 3px; }
.mk-lg-rows span:nth-child(3n) { text-align: right; font-weight: 600; color: var(--text); }
.mk-chip { display: inline-flex; gap: 6px; align-items: center; font-size: var(--fs-xs); color: var(--text-3); }
`});

const note = (title, text, extra) => page.evaluate(([t, x, e]) => {
  document.querySelector('.mk-note')?.remove();
  const d = document.createElement('div'); d.className = 'mk-note';
  d.innerHTML = `<b>${t}</b>${x}${e ? `<em>${e}</em>` : ''}`;
  document.querySelector('.sv-wrap').appendChild(d);
}, [title, text, extra]);
const clear = () => page.evaluate(() => { document.querySelectorAll('.mk-note, .mk-xs, .mk-pip, .mk-split, .mk-lg, .mk-art, .mk-hide').forEach((e) => e.remove()); document.querySelectorAll('.mk-tall').forEach((e) => e.classList.remove('mk-tall')); document.querySelectorAll('[data-mk-hidden]').forEach((e) => { e.style.display = ''; e.removeAttribute('data-mk-hidden'); }); });
const shot = async (name) => { await page.waitForTimeout(300); await page.screenshot({ path: `${out}/${name}.png` }); };
const scrollTo = (sel) => page.evaluate((s) => { const sc = document.querySelector('.spl.pln .spl-scroll'); const e = document.querySelector(s); if (sc && e) sc.scrollTop = e.offsetTop - sc.offsetTop - 8; }, sel);

// Querschnitt der Haupttribüne als Linienzeichnung (Ränge, Platzart, Logenreihe, Dach)
const section = (pick, logen = 'Logen 24') => {
  const fill = (i) => (i === pick ? 'fill="var(--hl)" fill-opacity=".28"' : 'fill="currentColor" fill-opacity=".07"');
  const lab = (x, t, v, i) => `<text x="${x}" y="178" text-anchor="middle" font-size="11.5" font-weight="700" letter-spacing=".06em" fill="${i === pick ? 'var(--hl)' : 'currentColor'}">${t}</text>
    <text x="${x}" y="193" text-anchor="middle" font-size="12" fill="var(--text-2)">${v}</text>`;
  return `<svg viewBox="0 0 520 200" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" style="color: var(--navy-fg); height: 190px">
  <path d="M14 150 H80" stroke-width="2" opacity=".45"/><text x="16" y="166" font-size="11" fill="var(--text-3)" stroke="none">Spielfeld</text>
  <rect x="200" y="104" width="100" height="46" stroke-width="1.2" opacity=".45"/><rect x="300" y="64" width="92" height="86" stroke-width="1.2" opacity=".45"/>
  <polygon points="80,150 200,104 200,150" ${fill(0)} stroke-width="1.8"/>
  <polygon points="200,104 300,64 300,104" ${fill(1)} stroke-width="1.8"/>
  <polygon points="300,64 392,26 392,64" ${fill(2)} stroke-width="1.8"/>
  <g stroke-width="1.2">${[0, 1, 2, 3].map((k) => `<rect x="${212 + k * 21}" y="112" width="15" height="11" rx="1.5"/>`).join('')}</g>
  <text x="250" y="140" text-anchor="middle" font-size="11.5" fill="var(--text-2)" stroke="none">${logen}</text>
  <path d="M130 14 L404 8 V150" stroke-width="2.6"/>
  <text x="200" y="34" text-anchor="middle" font-size="11.5" fill="var(--text-2)" stroke="none">Volles Dach</text>
  <path d="M14 150 H404" stroke-width="1" opacity=".3"/>
  <g stroke="none" font-family="var(--font-ui)">${lab(140, 'UNTERRANG', 'Schalensitze', 0)}${lab(250, 'MITTELRANG', 'Schalensitze', 1)}${lab(346, 'OBERRANG', 'Schalensitze', 2)}</g>
</svg>`;
};

// ---------- 00 heute ----------
await clear();
await note('00 · Heute', 'Der Planer ohne Vorschau: Werte als Kacheln, das 3D-Modell zeigt den Entwurf nur aus der Ferne. Logen werden je Tribüne einzeln eingetippt.');
await shot('00-heute');

// ---------- 01 Querschnitt ----------
await clear();
await page.evaluate((svg) => {
  const body = document.querySelector('.spl.pln .pln-stand.open .pt-body');
  const d = document.createElement('div'); d.className = 'mk-xs';
  d.innerHTML = `<div class="mk-cap"><span>Querschnitt · Haupttribüne</span><span>Entwurf</span></div>${svg}<small>Rang in der Zeichnung anklicken – die Kachel darunter wählt seine Platzart</small>`;
  body.prepend(d);
}, section(0));
await note('01 · Querschnitt (Empfehlung)', 'Oben im Tribünen-Kasten eine Profilzeichnung der Tribüne im Linienstil des Spiels: Ränge mit ihrer Platzart, Logenreihe, Dach. Sie ändert sich sofort mit jeder Wahl. Ein Rang lässt sich direkt in der Zeichnung anklicken.',
  'Passt zu „jeder Rang einzeln“: man sieht, welcher Rang Unter-, Mittel- und Oberrang ist. Ohne 3D-Rechenlast, gut lesbar in jeder Größe.');
await shot('01-querschnitt');
await page.evaluate(() => { const b = document.querySelector('.spl.pln .mk-xs'); b.parentElement.parentElement.parentElement.scrollTop = 0; });
await clear();
await page.evaluate((svg) => {
  const body = document.querySelector('.spl.pln .pln-stand.open .pt-body');
  const d = document.createElement('div'); d.className = 'mk-xs';
  d.innerHTML = `<div class="mk-cap"><span>Querschnitt · Haupttribüne</span><span>Oberrang gewählt</span></div>${svg}<small>Oberrang gewählt – Platzart unten in der Kachel „Oberrang“</small>`;
  body.prepend(d);
}, section(2));
await note('01b · Querschnitt, Rang gewählt', 'Klick auf den Oberrang in der Zeichnung hebt ihn lila hervor und springt zur Kachel „Oberrang“. So bleibt klar, was man gerade ändert.');
await shot('01b-querschnitt-rang-gewaehlt');

// ---------- 02 Nahansicht im Bild ----------
await clear();
const cv = await page.locator('.s3d-canvas').boundingBox();
const crop = await page.screenshot({ clip: { x: cv.x + cv.width * 0.36, y: cv.y + cv.height * 0.3, width: cv.width * 0.3, height: cv.height * 0.22 } });
await page.evaluate((b64) => {
  const d = document.createElement('div'); d.className = 'mk-pip';
  d.innerHTML = `<header><span>Nahansicht · Haupttribüne</span><span class="seg"><span>Heute</span><span class="on">Entwurf</span></span></header><img src="data:image/png;base64,${b64}"><footer>Kamera vom Spielfeld auf die gewählte Tribüne (im Mockup ein Ausschnitt des großen Modells), folgt jeder Wahl. Ziehen dreht, Klick aufs große Modell schließt.</footer>`;
  document.querySelector('.sv-wrap').appendChild(d);
}, crop.toString('base64'));
await note('02 · Nahansicht im Bild', 'Ein kleines zweites 3D-Bild oben rechts zeigt die gewählte Tribüne aus Spielfeldhöhe, umschaltbar Heute/Entwurf. Das große Modell bleibt für den Überblick.',
  'Schön, kostet aber eine zweite 3D-Ansicht (Leistung) und Platz auf dem Modell.');
await page.evaluate(() => { const n = document.querySelector('.mk-note'); n.style.top = '470px'; });
await shot('02-nahansicht');

// ---------- 03 Bildkacheln ----------
await clear();
await page.evaluate(() => {
  const arts = {
    seat: '<svg viewBox="0 0 84 40" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 36 H78"/><path d="M14 36 V26 H30 V36 M18 26 V12 Q22 8 26 12 V26"/><path d="M46 36 V26 H62 V36 M50 26 V12 Q54 8 58 12 V26"/></svg>',
    stand: '<svg viewBox="0 0 84 40" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 36 H20 V28 H36 V20 H52 V12 H68 V4 H80"/><path d="M22 28 V16 M38 20 V8 M54 12 V2" stroke-width="1.4"/></svg>',
    roof: '<svg viewBox="0 0 84 40" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 36 H20 V30 H36 V24 H52 V18 H68 V12"/><path d="M8 6 L78 2 V14" stroke-width="2.6"/></svg>',
    vip: '<svg viewBox="0 0 84 40" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 36 H78"/><rect x="14" y="14" width="56" height="16" rx="2"/><path d="M24 14 V30 M42 14 V30 M60 14 V30" stroke-width="1.2"/><path d="M30 8 H54"/></svg>',
    space: '<svg viewBox="0 0 84 40" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 36 H78"/><path d="M18 30 V18 M38 30 V18 M58 30 V18"/><path d="M20 24 H36 M40 24 H56" stroke-width="1.2"/></svg>',
  };
  const map = { Unterrang: 'stand', Mittelrang: 'seat', Oberrang: 'seat', Platzangebot: 'space', Dach: 'roof', 'VIP-Bereich': 'vip' };
  for (const t of document.querySelectorAll('.spl.pln .pln-stand.open .pt-tile')) {
    const k = map[t.dataset.label]; if (!k) continue;
    const a = document.createElement('div'); a.className = 'mk-art'; a.innerHTML = arts[k];
    t.querySelector('.pt-dots').before(a); t.classList.add('mk-tall');
  }
  document.querySelector('.spl.pln .pt-tile[data-label="Unterrang"] .pt-val').textContent = 'Stehplätze'; document.querySelector('.spl.pln .pt-tile[data-label="Unterrang"] .pt-sub').textContent = 'meiste Plätze, günstige Karten';
});
await scrollTo('.spl.pln .pln-stand.open .pt-tiles');
await note('03 · Bildkacheln', 'Jede Kachel zeigt über den Punkten eine kleine Linienzeichnung des gewählten Werts: Stehstufen, Schalensitze, Dachform, Logenkasten, Sitzabstand.',
  'Am wenigsten Umbau, aber man sieht nur den einzelnen Wert, nicht die Tribüne als Ganzes.');
await shot('03-bildkacheln');
await page.evaluate(() => { document.querySelector('.spl.pln .spl-scroll').scrollTop = 0; });

// ---------- 04 Vorher/Nachher im Modell ----------
await clear();
const before = await page.locator('.s3d-canvas').screenshot();
// Entwurf: Südtribüne zwei Stufen größer
await page.locator(`${P} .pln-stand[data-stand="south"] .pln-stand-head`).click();
for (let i = 0; i < 2; i++) { await page.locator(`${P} .pln-stand[data-stand="south"] button[aria-label="Tribüne größer"]`).click(); await page.waitForTimeout(300); }
await page.waitForTimeout(1200);
await page.evaluate((b64) => {
  const wrap = document.querySelector('.s3d');
  const d = document.createElement('div'); d.className = 'mk-split';
  const x = Math.round(wrap.clientWidth * 0.62);
  d.innerHTML = `<img src="data:image/png;base64,${b64}" style="clip-path: inset(0 0 0 ${x}px)"><div class="line" style="left:${x}px"></div><div class="knob" style="left:${x}px">‹›</div>
    <div class="tag" style="left:${x - 110}px">Entwurf</div><div class="tag" style="left:${x + 16}px">Heute</div>`;
  wrap.appendChild(d);
}, before.toString('base64'));
await note('04 · Vorher/Nachher-Regler', 'Ein Schieber im Modell teilt das Bild: links der Entwurf, rechts das Stadion heute. Ziehen zeigt, was sich ändert (hier: Südtribüne zwei Stufen größer).',
  'Gut zum Vergleichen am Ende (Schritt „Prüfen“), als Hilfe beim Einstellen weniger direkt.');
await shot('04-vorher-nachher');
await clear();
await page.locator(`${P} .pln-stand[data-stand="south"] .pln-reset`).click();
await page.waitForTimeout(800);
await page.locator(`${P} .pln-stand[data-stand="main"] .pln-stand-head`).click();
await page.waitForTimeout(300);

// ---------- 05 Logen: eine Zahl fürs Stadion ----------
const loungeBox = (title, main, rows, foot) => `<div class="mk-cap"><span>${title}</span><span>${main}</span></div>
  <div class="pt-num" style="grid-template-columns:56px minmax(0,1fr) 56px 104px"><button class="b3 b3-xl">−</button><input value="48" style="height:56px;text-align:center;font:600 30px var(--font-display);border:1px solid var(--navy-fg);border-radius:6px;background:var(--elevated);color:var(--text)"><button class="b3 b3-xl">+</button><button class="b3 b3-xl pt-max" style="width:104px;font-size:17px">Max. 96</button></div>
  <div class="mk-lg-rows">${rows.map(([n, v, m]) => `<span>${n}</span><i><b style="width:${(v / m) * 100}%"></b></i><span>${v} / ${m}</span>`).join('')}</div>
  <small style="font-size:var(--fs-xs);color:var(--text-3)">${foot}</small>`;
await clear();
await page.evaluate((html) => {
  const list = document.querySelector('.spl.pln .pln-stands');
  const d = document.createElement('div'); d.className = 'mk-lg'; d.innerHTML = html;
  list.querySelector('.pln-intro').after(d);
  const f = document.querySelector('.spl.pln .pln-stand.open .pt-field[data-label="Logen"]');
  if (f) { f.style.display = 'none'; f.setAttribute('data-mk-hidden', '1'); }
}, loungeBox('Logen im ganzen Stadion', 'automatisch verteilt', [['Haupttribüne', 24, 24], ['Gegengerade', 24, 24], ['Nordtribüne', 0, 24], ['Südtribüne', 0, 24]],
  'Eine Zahl fürs Stadion. Verteilt wird nach Lage: Haupttribüne, dann Gegengerade, dann hinter den Toren. Feinjustierung je Tribüne bleibt in deren Kasten möglich (Zahl dort überschreibt).'));
await note('05 · Logen: eine Zahl fürs Stadion (Empfehlung)', 'Über der Tribünenliste ein Feld „Logen im ganzen Stadion“. Der Planer verteilt selbst, die Balken zeigen wohin. Wer will, ändert eine Tribüne einzeln.',
  'Ein Handgriff statt vier, und die Verteilung bleibt sichtbar.');
await shot('05-logen-gesamtzahl');

// ---------- 06 Logen: Stufen ----------
await clear();
await page.evaluate(() => {
  const list = document.querySelector('.spl.pln .pln-stands');
  const d = document.createElement('div'); d.className = 'mk-lg';
  d.innerHTML = `<div class="pt-tile wide" data-label="Logen" style="height:154px;border:0;padding:0;background:none"><span class="pt-lab">Logen im Stadion</span>
    <div class="pt-cyc"><button class="b3 b3-xl pt-arrow">‹</button><b class="pt-val">Viele · 72</b><button class="b3 b3-xl pt-arrow">›</button></div>
    <div class="pt-dots"><i></i><i></i><i class="on"></i><i></i></div><small class="pt-sub">Keine · Wenige (Haupttribüne) · Viele (beide Längsseiten) · Alle</small></div>`;
  list.querySelector('.pln-intro').after(d);
  const f = document.querySelector('.spl.pln .pln-stand.open .pt-field[data-label="Logen"]');
  if (f) { f.style.display = 'none'; f.setAttribute('data-mk-hidden', '1'); }
});
await note('06 · Logen in Stufen', 'Statt einer Zahl vier Stufen für das ganze Stadion: Keine, Wenige (nur Haupttribüne), Viele (beide Längsseiten), Alle. Die Zahl ergibt sich daraus.',
  'Am einfachsten, aber ohne genaue Zahl – wer 30 Logen will, kann es nicht.');
await shot('06-logen-stufen');

// ---------- 07 Logen im Querschnitt + Shift ----------
await clear();
await page.keyboard.down('Shift');
await page.locator(`${P} .pln-stand[data-stand="opposite"] .pln-stand-head`).click();
await page.keyboard.up('Shift');
await page.waitForTimeout(400);
await page.evaluate((svg) => {
  const body = document.querySelector('.spl.pln .pln-multi .pt-body');
  if (!body) return;
  const d = document.createElement('div'); d.className = 'mk-xs';
  d.innerHTML = `<div class="mk-cap"><span>Logenreihe · Haupttribüne + Gegengerade</span><span>2 × 24</span></div>${svg}<small>Logenreihe in der Zeichnung anklicken: an / aus für alle gewählten Tribünen, Zahl im Feld darunter</small>`;
  body.prepend(d);
}, section(1, 'Logen 2 × 24'));
await page.evaluate(() => { document.querySelector('.spl.pln .spl-scroll').scrollTop = 0; });
await note('07 · Logen mit Mehrfachauswahl', 'Mit Shift mehrere Tribünen wählen, dann gilt das Logenfeld für alle zusammen (schon eingebaut). Dazu die Logenreihe im Querschnitt zum Anklicken.',
  'Nutzt, was es jetzt schon gibt; ohne Gesamtzahl muss man aber erst die Tribünen wählen.');
await shot('07-logen-mehrfachauswahl');

await browser.close(); server.close();
console.log('fertig', out);
