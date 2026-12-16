// =============================================================================
// Echte Kader ab 2022 (Wunsch Pascal 12/2026) – Rohdaten aus frei nutzbaren Quellen:
// Wikidata (CC0) für Kaderzugehörigkeit und Vereine, Wikipedia-Infoboxen für Laufbahn,
// Ligaeinsätze, A-Länderspiele, Größe, Position. KEINE Werte aus Spieledatenbanken.
//   node scripts/squads/fetch-wiki.mjs [ausgabe.json]
// Ausgabe (Standard squads-raw/players.json, nicht im Repo – enthält echte Namen):
//   { seeds: [[QID, ligen]], clubs: { QID: [titel…] }, players: { titel: {…} }, clubInfo: { titel: {q, cc, label} } }
// Seeds = Vereine der 1.–3. Liga Deutschland und 1. Ligen England/Spanien/Italien/Frankreich 2022/23–2026/27
// (aus den Saisonartikeln der englischen Wikipedia, Abschnitt „Teams“).
// =============================================================================
import { mkdirSync, writeFileSync, existsSync, readFileSync } from 'node:fs';
import { dirname } from 'node:path';

const OUT = process.argv[2] ?? 'squads-raw/players.json';
const UA = { 'User-Agent': 'ClubChroniclesSquadResearch/1.0 (game dataset research; low rate)' };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function get(url, ms = 60000) {
  for (let i = 0; i < 6; i++) {
    const c = new AbortController();
    const t = setTimeout(() => c.abort(), ms);
    try {
      const r = await fetch(url, { headers: UA, signal: c.signal });
      if (r.ok) return await r.json();
      if (r.status === 429) await sleep(10000);
    } catch { /* erneut */ } finally { clearTimeout(t); }
    await sleep(2000 * (i + 1));
  }
  throw new Error('fetch ' + url.slice(0, 160));
}
const api = (p) => get('https://en.wikipedia.org/w/api.php?format=json&' + new URLSearchParams(p));
const sparql = async (q) => (await get('https://query.wikidata.org/sparql?format=json&query=' + encodeURIComponent(q), 120000)).results.bindings;

// --- Seeds: Vereine der Ligen je Saison ------------------------------------------------------
const LEAGUES = { ger1: 'Bundesliga', ger2: '2. Bundesliga', ger3: '3. Liga', eng1: 'Premier League', esp1: 'La Liga', ita1: 'Serie A', fra1: 'Ligue 1' };
async function leagueClubs(title) {
  const s = await api({ action: 'parse', page: title, prop: 'sections', redirects: 1 });
  if (s.error) return [];
  const secs = s.parse.sections;
  const sec = secs.find((x) => /^(Teams|Clubs|Stadiums and locations|Participating teams|Team changes)$/i.test(x.line) && x.level === '2') || secs.find((x) => /Teams|Stadiums/i.test(x.line));
  if (!sec) return [];
  const j = await api({ action: 'parse', page: title, prop: 'links', section: sec.index, redirects: 1 });
  const links = j.parse.links.filter((l) => l.ns === 0 && l.exists !== undefined).map((l) => l['*']);
  const qid = {};
  for (let i = 0; i < links.length; i += 50) {
    const p = await api({ action: 'query', prop: 'pageprops', ppprop: 'wikibase_item', redirects: 1, titles: links.slice(i, i + 50).join('|') });
    for (const pg of Object.values(p.query.pages)) if (pg.pageprops?.wikibase_item) qid[pg.title] = pg.pageprops.wikibase_item;
  }
  const qs = [...new Set(Object.values(qid))];
  const club = new Set();
  for (let i = 0; i < qs.length; i += 200) {
    const b = await sparql(`SELECT ?c WHERE { VALUES ?c { ${qs.slice(i, i + 200).map((q) => 'wd:' + q).join(' ')} } ?c wdt:P31/wdt:P279* wd:Q476028. FILTER NOT EXISTS { ?c wdt:P31 wd:Q6979593 } }`);
    for (const x of b) club.add(x.c.value.split('/').pop());
  }
  return Object.entries(qid).filter(([, q]) => club.has(q));
}

// --- Infobox ----------------------------------------------------------------------------------
function parseIB(s) {
  const g = (k) => { const m = s.match(new RegExp('\\|\\s*' + k + '\\s*=([^\\n]*)')); return m ? m[1].trim() : ''; };
  const strip = (v) => v.replace(/<!--[\s\S]*?-->/g, '').replace(/<ref[^>]*\/>/g, '').replace(/<ref[\s\S]*?<\/ref>/g, '').replace(/<ref[^>]*>.*$/, '');
  const txt = (v) => strip(v).replace(/\[\[([^\]|]*\|)?([^\]]*)\]\]/g, '$2').replace(/'''?/g, '').replace(/\{\{[^{}]*\}\}/g, '').trim();
  const link = (v) => { const m = strip(v).match(/\[\[([^\]|#]+)/); return (m ? m[1].trim() : txt(v)).split('|')[0].trim(); };
  const num = (v) => { const m = strip(v).replace(/[()]/g, '').match(/\d+/); return m ? Number(m[0]) : null; };
  const bdm = s.match(/birth[_ ]date\s*=[^\n]*?(\d{4})\|(\d{1,2})\|(\d{1,2})/i) || s.match(/birth[_ ]date\s*=[^\n]*?(\d{4})-(\d{2})-(\d{2})/i);
  const hm = g('height').match(/(1[.,]\d{2})|(\d{3})\s*cm/);
  const st = [];
  for (let i = 1; i < 40; i++) { const c = g('clubs' + i); if (!c) continue; st.push([txt(g('years' + i)), link(c), /→|\(loan\)/.test(c) ? 1 : 0, num(g('caps' + i)), num(g('goals' + i))]); }
  const nt = [];
  for (let i = 1; i < 20; i++) { const c = g('national_team' + i); if (!c) continue; const t = txt(c); if (/U-?\d\d|Under|Olympic| B$|youth|amateur/i.test(t)) continue; nt.push([txt(g('national_years' + i)), t, num(g('national_caps' + i)), num(g('national_goals' + i))]); }
  const ys = [];
  for (let i = 1; i < 10; i++) { const c = g('youth_clubs' + i); if (!c) continue; ys.push([txt(g('youth_years' + i)), link(c)]); }
  return {
    name: txt(g('name')).slice(0, 60), full: txt(g('full_name')).slice(0, 80),
    b: bdm ? `${bdm[1]}-${String(bdm[2]).padStart(2, '0')}-${String(bdm[3]).padStart(2, '0')}` : '',
    h: hm ? (hm[1] ? Math.round(parseFloat(hm[1].replace(',', '.')) * 100) : Number(hm[2])) : null,
    pos: txt(g('position')).replace(/hlist\|/g, '').slice(0, 80), pl: txt(g('birth_place')).slice(0, 80), st, nt, ys,
  };
}

async function main() {
  const out = existsSync(OUT) ? JSON.parse(readFileSync(OUT, 'utf8')) : {};
  // 1. Seeds
  if (!out.seeds) {
    const seed = {};
    for (const [k, l] of Object.entries(LEAGUES)) for (let y = 2022; y <= 2026; y++) {
      const t = `${y}–${String(y + 1).slice(2)} ${l}`;
      const r = await leagueClubs(t);
      console.log(t, r.length);
      for (const [title, q] of r) { (seed[q] ??= { title, lg: [] }).lg.push(`${k}:${y}`); }
    }
    out.seeds = Object.entries(seed).filter(([, v]) => !/national/i.test(v.title)).map(([q, v]) => [q, v.title, v.lg.join(',')]);
    save(out);
  }
  // 2. Spieler je Verein (Wikidata, Mitglied ab Mitte 2021 oder ohne Ende)
  if (!out.clubs) {
    out.clubs = {};
    const qs = out.seeds.map((x) => x[0]);
    for (let i = 0; i < qs.length; i += 6) {
      const b = await sparql(`SELECT DISTINCT ?club ?art WHERE { VALUES ?club { ${qs.slice(i, i + 6).map((q) => 'wd:' + q).join(' ')} }
        ?p p:P54 ?st. ?st ps:P54 ?club. OPTIONAL{?st pq:P582 ?end}
        FILTER(!BOUND(?end) || ?end >= "2021-06-01"^^xsd:dateTime)
        ?p wdt:P21 wd:Q6581097. ?p wdt:P569 ?birth. FILTER(?birth > "1979-01-01"^^xsd:dateTime)
        ?art schema:about ?p; schema:isPartOf <https://en.wikipedia.org/>. }`);
      for (const x of b) (out.clubs[x.club.value.split('/').pop()] ??= []).push(decodeURIComponent(x.art.value.split('/wiki/')[1]).replace(/_/g, ' '));
      console.log('Mitglieder', i, '/', qs.length);
    }
    save(out);
  }
  // 3. Infoboxen
  out.players ??= {};
  const titles = [...new Set(Object.values(out.clubs).flat())].filter((t) => !out.players[t]);
  for (let i = 0; i < titles.length; i += 45) {
    const j = await api({ action: 'query', prop: 'revisions', rvprop: 'content', rvslots: 'main', rvsection: 0, redirects: 1, titles: titles.slice(i, i + 45).join('|') });
    const back = {};
    for (const r of j.query.normalized ?? []) back[r.to] = r.from;
    for (const r of j.query.redirects ?? []) back[r.to] = back[r.from] ?? r.from;
    for (const p of Object.values(j.query.pages)) {
      const s = p.revisions?.[0]?.slots.main['*'];
      if (!s) continue;
      try { out.players[back[p.title] ?? p.title] = { ...parseIB(s), t: p.title }; } catch { /* übergehen */ }
    }
    if (i % 900 === 0) { console.log('Infobox', i, '/', titles.length); save(out); }
  }
  save(out);
  // 4. Vereine der Laufbahnen: QID, Land, Name
  out.clubInfo ??= {};
  const ct = new Set();
  for (const p of Object.values(out.players)) { for (const s of p.st) ct.add(s[1]); for (const s of p.ys) ct.add(s[1]); }
  const todo = [...ct].filter((t) => t && !/[|[\]{}<>#]/.test(t) && !out.clubInfo[t]);
  for (let i = 0; i < todo.length; i += 50) {
    const part = todo.slice(i, i + 50);
    const j = await api({ action: 'query', prop: 'pageprops', ppprop: 'wikibase_item', redirects: 1, titles: part.join('|') });
    const back = {};
    for (const r of j.query.normalized ?? []) back[r.to] = r.from;
    for (const r of j.query.redirects ?? []) back[r.to] = back[r.from] ?? r.from;
    const qOf = {};
    for (const p of Object.values(j.query.pages)) if (p.pageprops?.wikibase_item) qOf[back[p.title] ?? p.title] = { q: p.pageprops.wikibase_item, t: p.title };
    const qs = [...new Set(Object.values(qOf).map((x) => x.q))];
    const info = {};
    if (qs.length) {
      const b = await sparql(`SELECT ?c ?cc ?lab WHERE { VALUES ?c { ${qs.map((q) => 'wd:' + q).join(' ')} } OPTIONAL { ?c wdt:P17 ?k. ?k wdt:P298 ?cc. } OPTIONAL { ?c rdfs:label ?lab FILTER(lang(?lab)="en") } }`);
      for (const x of b) { const q = x.c.value.split('/').pop(); info[q] ??= { cc: x.cc?.value ?? '', lab: x.lab?.value ?? '' }; }
    }
    for (const t of part) { const x = qOf[t]; out.clubInfo[t] = x ? { q: x.q, t: x.t, ...(info[x.q] ?? {}) } : { q: '' }; }
    if (i % 1000 === 0) { console.log('Vereine', i, '/', todo.length); save(out); }
  }
  save(out);
  console.log('fertig:', Object.keys(out.players).length, 'Spieler,', Object.keys(out.clubInfo).length, 'Vereine');
}
function save(o) { mkdirSync(dirname(OUT), { recursive: true }); writeFileSync(OUT, JSON.stringify(o)); }
main().catch((e) => { console.error(e); process.exit(1); });
