// Club Chronicles: echte Kader 2022–2026 aller ersten Ligen Europas von Transfermarkt (Wunsch Pascal 12.12.2026).
// Liest jobs.json ([[tmClubId, saisonId], ...] in Reihenfolge), schreibt club-<tmId>.json + progress.json in diesen Ordner.
// Langsam (5–8 s je Seite), bei Drosselung 60–75 s Pause; setzt nach Abbruch fort.
const path = require('path');
const fs = require('fs');
const { chromium } = require(path.join('C:\\Club Chronicles', 'FM1975', 'node_modules', 'playwright'));
const OUT = __dirname;
const CODES = 'GB1 ES1 IT1 L1 FR1 PO1 TR1 NL1 BE1 RU1 GR1 UKR1 TS1 DK1 SC1 A1 PL1 NO1 C1 SE1 SER1 RO1 KR1 BU1 ISR1 ZYP1 UNG1 AZ1 SLO1 KAS1 WER1 SL1 LET1 ARM1 BOS1 MT1N ALB1 LI1 FI1 GE1N KO1 IR1 MAZ1 AND1 EST1 IS1 MNE1 MO1N LUX1 NIR1 WAL1 FARO GI1 SMR1'.split(' ');
const LEAGUE_PARSE = () => {
  const m = new Map();
  for (const a of document.querySelectorAll('table.items > tbody > tr td.hauptlink a[href*="/verein/"]')) { const id = a.href.match(/verein\/(\d+)/)[1]; if (!m.has(id)) m.set(id, a.title); }
  return { sel: document.querySelector('select[name="saison_id"] option[selected]')?.textContent || '', clubs: [...m] };
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const progFile = path.join(OUT, 'progress.json');
const prog = fs.existsSync(progFile) ? JSON.parse(fs.readFileSync(progFile, 'utf8')) : { done: 0, firstLimit: null, log: [] };
const save = () => { prog.log = prog.log.slice(-200); fs.writeFileSync(progFile, JSON.stringify(prog, null, 1)); };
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
        prog.log.push(new Date().toISOString() + ` short ${res?.status()} ${url}`);
        if (!prog.firstLimit) prog.firstLimit = { at: new Date().toISOString(), done: prog.done, status: res?.status() };
        save();
      } catch (e) { prog.log.push(new Date().toISOString() + ' err ' + url + ' ' + e.message.split('\n')[0]); save(); }
      await sleep(60000 + Math.random() * 15000);
    }
    return null;
  }
  // 1) Vereine je Liga und Saison (TM-Saison 2021–2026; Kalenderjahr-Ligen: TM 2021 = Saison 2022)
  const lgFile = path.join(OUT, 'leagues.json');
  const LG = fs.existsSync(lgFile) ? JSON.parse(fs.readFileSync(lgFile, 'utf8')) : {};
  for (const c of CODES) for (let s = 2021; s <= 2026; s++) {
    const k = `${c}-${s}`;
    if (LG[k]) continue;
    let r = null;
    for (let i = 0; i < 4 && !r; i++) {
      try {
        const res = await page.goto(`https://www.transfermarkt.de/x/startseite/wettbewerb/${c}/plus/?saison_id=${s}`, { waitUntil: 'domcontentloaded', timeout: 60000 });
        if (res && res.ok()) r = await page.evaluate(LEAGUE_PARSE);
        else { prog.log.push(new Date().toISOString() + ` league ${res?.status()} ${k}`); save(); await sleep(60000); }
      } catch (e) { prog.log.push(new Date().toISOString() + ' league err ' + k); save(); await sleep(60000); }
    }
    if (r) { LG[k] = r; fs.writeFileSync(lgFile, JSON.stringify(LG)); }
    await sleep(4000 + Math.random() * 3000);
  }
  // 2) Aufträge: jede Vereinssaison der 1. Liga (Herbst-Frühjahr: TM 2022–2026, Kalenderjahr: TM 2021–2025), Liga für Liga
  const jobsFile = path.join(OUT, 'jobs.json');
  if (!fs.existsSync(jobsFile)) {
    const jobs = [], seen = new Set();
    for (const c of CODES) {
      const cal = /^\d{4}$/.test(LG[`${c}-2022`]?.sel ?? '');
      for (let s = cal ? 2021 : 2022; s <= (cal ? 2025 : 2026); s++) {
        const lg = LG[`${c}-${s}`];
        if (!lg) continue;
        const label = lg.sel;
        // Saison noch nicht angelegt: TM zeigt die vorige (gleiches Etikett wie s-1) – überspringen
        if (s > 2021 && LG[`${c}-${s - 1}`]?.sel === label) continue;
        for (const [id] of lg.clubs) { const k = `${id}-${s}`; if (!seen.has(k)) { seen.add(k); jobs.push([Number(id), s]); } }
      }
    }
    const first = new Map(); jobs.forEach(([id], i) => { if (!first.has(id)) first.set(id, i); });
    jobs.sort((a, b) => first.get(a[0]) - first.get(b[0]) || a[1] - b[1]);
    fs.writeFileSync(jobsFile, JSON.stringify(jobs));
  }
  const JOBS = JSON.parse(fs.readFileSync(jobsFile, 'utf8'));
  prog.jobs = JOBS.length; save();
  // Vereinsweise abarbeiten (eine Datei je Verein offen)
  const cache = new Map();
  const load = (cid) => { if (!cache.has(cid)) { const f = path.join(OUT, `club-${cid}.json`); cache.clear(); cache.set(cid, fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : {}); } return cache.get(cid); };
  for (const [cid, s] of JOBS) {
    const data = load(cid);
    const k = `${cid}-${s}`;
    if (data[k]) continue;
    const a = await grab(`/x/kader/verein/${cid}/plus/1/galerie/0?saison_id=${s}`);
    await sleep(5000 + Math.random() * 3000);
    const b = a ? await grab(`/x/leistungsdaten/verein/${cid}/plus/1?reldata=%26${s}`) : null;
    await sleep(5000 + Math.random() * 3000);
    if (!a) { prog.log.push('FAIL ' + k); save(); continue; }
    data[k] = { t: a.title, sq: a.rows, pf: b ? b.rows : null };
    fs.writeFileSync(path.join(OUT, `club-${cid}.json`), JSON.stringify(data));
    prog.done++; prog.last = k; prog.at = new Date().toISOString(); save();
  }
  prog.finished = new Date().toISOString(); save();
  await browser.close();
})();
