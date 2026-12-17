// Club Chronicles: echte Kader der Top-100-Vereine 1975–2021 von Transfermarkt lesen (Wunsch Pascal 8.12.2026).
// Langsam (5–8 s je Seite), bei Drosselung 60–75 s Pause. Ergebnis je Verein: tm-data/club-<tmId>.json, Fortschritt in progress.json.
// Aufruf: node tm-scrape.cjs   (braucht Playwright aus C:\Club Chronicles\node_modules)
const path = require('path');
const fs = require('fs');
const { chromium } = require(process.env.PW ?? 'playwright');
const OUT = 'C:\\Club Chronicles\\tm-data';
const ORDER = [418,131,27,31,985,506,5,46,610,294,720,631,11,281,583,16,13,189,209,244,371,124,383,234,58,336,12,6195,18,41,148,1049,368,1041,141,36,159,338,301,614,585,221,1023,861,866,1234,86,3,15,79,33,2,398,430,1038,130,621,681,897,162,40,618,995,703,405,29,399,762,2282,683,265,114,232,2410,964,660,669,419,279,197,255,208,210,199,6600,609,288,24,3057,800,150,26,504,14,496,801,190,129,222,187];
const FROM = 1975, TO = 2021;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const progFile = path.join(OUT, 'progress.json');
const prog = fs.existsSync(progFile) ? JSON.parse(fs.readFileSync(progFile, 'utf8')) : { done: 0, firstLimit: null, log: [] };
const save = () => fs.writeFileSync(progFile, JSON.stringify(prog, null, 1));

const PARSE = () => {
  const txt = (c) => (c?.innerText || '').replace(/\s+/g, ' ').trim();
  return [...document.querySelectorAll('table.items > tbody > tr')].map((r) => {
    const c = [...r.children];
    const a = r.querySelector('td.hauptlink a[href*="/spieler/"]') || r.querySelector('a[href*="/spieler/"]');
    return { id: a?.href.match(/spieler\/(\d+)/)?.[1], a, c, r };
  }).filter((x) => x.id).map(({ id, a, c, r }) => {
    if (location.pathname.includes('/kader/')) {
      const prev = c[8]?.querySelector('a[href*="/verein/"]');
      return [id, txt(a), txt(r.querySelector('table.inline-table tr:last-child td')), txt(c[2]).split(' ')[0], [...(c[3]?.querySelectorAll('img') ?? [])].map((i) => i.title).join('/'), txt(c[5]), txt(c[6]), txt(c[7]), prev ? prev.href.match(/verein\/(\d+)/)?.[1] + ':' + (prev.title || prev.querySelector('img')?.alt || '') : '', txt(c[9])];
    }
    return [id, txt(c[4]), txt(c[5]), txt(c[6]), txt(c[11]), txt(c[14])];
  });
};

(async () => {
  const browser = await chromium.launch();
  const page = await (await browser.newContext({ locale: 'de-DE' })).newPage();
  async function grab(url) {
    for (let i = 0; i < 4; i++) {
      try {
        const res = await page.goto('https://www.transfermarkt.de' + url, { waitUntil: 'domcontentloaded', timeout: 60000 });
        const n = await page.locator('table.items > tbody > tr').count();
        if (res && res.ok() && n > 0) return { title: (await page.title()).split(' - ')[0], rows: await page.evaluate(PARSE) };
        if (res && res.ok() && n === 0 && (await page.content()).length > 60000) return { title: (await page.title()).split(' - ')[0], rows: [] };
        const msg = `short ${res?.status()} ${url}`;
        prog.log.push(new Date().toISOString() + ' ' + msg);
        if (!prog.firstLimit) prog.firstLimit = { at: new Date().toISOString(), done: prog.done, status: res?.status() };
        save();
      } catch (e) { prog.log.push(new Date().toISOString() + ' err ' + url + ' ' + e.message); save(); }
      await sleep(60000 + Math.random() * 15000);
    }
    return null;
  }
  for (const cid of ORDER) {
    const file = path.join(OUT, `club-${cid}.json`);
    const data = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {};
    for (let s = FROM; s <= TO; s++) {
      const k = `${cid}-${s}`;
      if (data[k]) continue;
      const a = await grab(`/x/kader/verein/${cid}/plus/1/galerie/0?saison_id=${s}`);
      await sleep(5000 + Math.random() * 3000);
      const b = a ? await grab(`/x/leistungsdaten/verein/${cid}/plus/1?reldata=%26${s}`) : null;
      await sleep(5000 + Math.random() * 3000);
      if (!a) { prog.log.push('FAIL ' + k); save(); continue; }
      data[k] = { t: a.title, sq: a.rows, pf: b ? b.rows : null };
      fs.writeFileSync(file, JSON.stringify(data));
      prog.done++; prog.last = k; prog.at = new Date().toISOString(); save();
    }
  }
  prog.finished = new Date().toISOString(); save();
  await browser.close();
})();
