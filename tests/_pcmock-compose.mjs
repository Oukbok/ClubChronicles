import { readFile } from 'node:fs/promises';
import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
const dir = '/home/user/mock/out/raw/', out = '/mnt/project-files/playercard-mockups/';
const sets = [
  ['00-heute', 'Heute: Aufbau wechselt mit der Zahl der Positionen', [['heute-tw', 'Torwart, 1 Position'], ['heute-p3', 'Feldspieler, 3 Positionen']]],
  ['01-steckbrief', 'A „Steckbrief“: Eckdaten 2×3, Positionsleiste mit Status, unten Saison | Zustand | Vertrag', null],
  ['02-seitenspalte', 'B „Seitenspalte“: links Bild, Positionen, Steckbrief, rechts Fähigkeiten + Saison/Zustand (breiter, flacher)', null],
  ['03-kennzahlenband', 'C „Kennzahlenband“: Positionen neben den Eckdaten, Band Kaderstatus…Status, unten Zustand | Vertrag', null],
  ['04-wie-heute-fest', 'D „Wie heute, nur fest“: heutiger Aufbau, 3 Plätze, Fuß/Größe dazu, Kästchen statt grauer Kacheln', null],
];
const L = { '01-steckbrief': 'a', '02-seitenspalte': 'b', '03-kennzahlenband': 'c', '04-wie-heute-fest': 'd' };
const b = await chromium.launch(); const page = await b.newPage({ deviceScaleFactor: 1 });
for (const [name, title, items0] of sets) {
  const v = L[name];
  const items = items0 ?? [[`${v}-tw`, 'Torwart, 1 Position'], [`${v}-p2`, 'Feldspieler, 2 Positionen, mit Spitzname'], [`${v}-p3`, 'Feldspieler, 3 Positionen, verletzt']];
  const imgs = await Promise.all(items.map(async ([f]) => 'data:image/png;base64,' + (await readFile(dir + f + '.png')).toString('base64')));
  const html = `<html><body style="margin:0;background:#3b2a1e;font-family:Archivo,sans-serif"><div id=w style="display:inline-block;padding:48px">
  <div style="color:#f4efe6;font-size:44px;font-weight:700;margin-bottom:36px">${name.slice(0,2)} · ${title}</div>
  <div style="display:flex;gap:56px;align-items:flex-start">${items.map(([, l], i) => `<div><div style="color:#d9cfbf;font-size:32px;margin-bottom:16px">${l}</div><img src="${imgs[i]}" style="display:block;box-shadow:0 8px 30px rgba(0,0,0,.45)"></div>`).join('')}</div></div></body></html>`;
  await page.setContent(html); await page.waitForTimeout(200);
  await page.locator('#w').screenshot({ path: `${out}${name}.png` });
  console.log(name);
}
await b.close();
