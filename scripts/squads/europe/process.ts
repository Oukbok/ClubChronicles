// Echte Kader 2022–2026 aller ersten Ligen Europas (Wunsch Pascal 12.12.2026): Transfermarkt-Rohdaten →
// src/data/legends/squads/europe-*.ts (neue Kaderspieler) + europePatch.ts (Saisonstärken/Laufbahn ab 2022 für Einträge,
// die es schon gibt). Eigene Bewertung (keine Werte aus Spieledatenbanken): Vereinsstärke im Spiel für diesen Spielstart +
// Rolle (Anteil der Minuten) + Tore + Alter + Stellung im Kader nach Marktwert (höchstens ±2).
// Namen nur anklingend (../historic/names.ts) und nie mit dem echten Namen als Teilwort; die Zuordnung echter Namen bleibt im
// Arbeitsordner (names-mapping-eu.tsv), nie im Repo.
// Aufruf (nach export.ts): WORK=<ordner> node scripts/run-ts.mjs scripts/squads/europe/process.ts <ordner mit club-*.json>
// WORK braucht: exp.json, clubstr.json, tm2game-eu.json, leagues.json, names-existing.tsv, names-mapping.tsv (alte Kader), tmmaps.json.
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'fs';
import { join } from 'path';
import { DENY, alias, H, lev, setReal } from '../historic/names';
import { ATHLETES, CULTURE, FOOTBALL_PEOPLE, HISTORIC, POLITICS } from '../../../tests/realPeopleList';

const WORK = process.env.WORK ?? 'eu-work';
const OUT = process.env.OUT ?? 'src/data/legends/squads';
const CHUNK = Number(process.env.CHUNK ?? 2500);
const FIRST = 2022, LAST = 2026;
const KEEP_FILES = /^(germany|spain|italy|france|england)-\d/; // Phase 1: von Hand geprüfte Stärken bleiben

type Row = string[];
interface Page { t: string; sq: Row[]; pf: Row[] | null }
const raw: Record<string, Page> = {};
for (const a of process.argv.slice(2)) {
  const files = existsSync(a) && !a.endsWith('.json') ? readdirSync(a).filter((f) => /^club-\d+\.json$/.test(f)).map((f) => join(a, f)) : [a];
  for (const f of files) Object.assign(raw, JSON.parse(readFileSync(f, 'utf8')));
}
const rd = (f: string) => JSON.parse(readFileSync(`${WORK}/${f}`, 'utf8'));
const clubstr: Record<string, Record<string, number>> = rd('clubstr.json');
const tm2game: Record<string, string> = rd('tm2game-eu.json');
const LG: Record<string, { sel: string; clubs: [string, string][] }> = rd('leagues.json');
const exp = rd('exp.json') as {
  origins: Record<string, { first: string[] }>; corigin: Record<string, string>; countries: Record<string, string>;
  legends: { id: string; f: string; l: string; b: string; c: string; sq: boolean; car: [string, string, number, number][]; r: Record<string, number> }[];
};
const legendTm: Record<string, string> = existsSync(`${WORK}/tmmaps.json`) ? rd('tmmaps.json').legendTm : {};
const fold = (s: string) => s.normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase();

// --- Liga je Verein und Saison (Kalenderjahr-Ligen: TM-Saison s = Spielsaison s+1) -------------------------
const CAL = new Set(Object.keys(LG).filter((k) => k.endsWith('-2022') && /^\d{4}$/.test(LG[k].sel)).map((k) => k.slice(0, -5)));
const leagueOf = new Map<string, string>(); // `${tm}-${s}` → Code
for (const [k, v] of Object.entries(LG)) { const code = k.slice(0, k.lastIndexOf('-')), s = k.slice(k.lastIndexOf('-') + 1); for (const [id] of v.clubs) leagueOf.set(`${id}-${s}`, code); }
const yearOf = (tm: number, s: number) => (CAL.has(leagueOf.get(`${tm}-${s}`) ?? '') ? s + 1 : s);

// Vereinsstärke; fehlt sie (Verein beim Spielstart nicht in der 1. Liga), Mittel der Liga − 1,5
const median = (xs: number[]) => { const s = [...xs].sort((a, b) => a - b); return s.length ? s[Math.floor(s.length / 2)] : 0; };
const leagueMed = new Map<string, number>();
function clubStrength(g: string, y: number, tm: number, s: number): number {
  const v = clubstr[y]?.[g];
  if (v && v > 0) return v;
  const code = leagueOf.get(`${tm}-${s}`) ?? '';
  const key = `${code}|${y}`;
  if (!leagueMed.has(key)) leagueMed.set(key, median((LG[`${code}-${s}`]?.clubs ?? []).map(([id]) => clubstr[y]?.[tm2game[id]] ?? 0).filter((x) => x > 0)));
  return (leagueMed.get(key) || 55) - 1.5;
}

// Bekannte Personen (Liste von test:realnames): erfundener Name darf keiner sein („Steinmeier“, „Capello“).
const FAMOUS = [...POLITICS, ...ATHLETES, ...FOOTBALL_PEOPLE, ...HISTORIC, ...CULTURE].map((x) => new RegExp(`(?<![\\p{L}\\p{N}])(?:${x})s?(?![\\p{L}\\p{N}])`, 'u'));
const famous = (f: string, l: string) => FAMOUS.some((r) => r.test(`${f} ${l}`));

// --- Länder ------------------------------------------------------------------------------------------------
const DE2C: Record<string, string> = Object.fromEntries(Object.entries(exp.countries).map(([k, v]) => [v, k]));
Object.assign(DE2C, {
  Tschechoslowakei: 'CZE', Monaco: 'FRA', 'Serbien und Montenegro': 'SRB', Mazedonien: 'MKD', Nordmazedonien: 'MKD', Weißrussland: 'BLR', Belarus: 'BLR',
  Moldawien: 'MDA', Zaire: 'COD', Neukaledonien: 'FRA', Martinique: 'FRA', Guadeloupe: 'FRA', 'Französisch-Guayana': 'FRA', Réunion: 'FRA', Mayotte: 'FRA',
  Bermuda: 'ENG', Montserrat: 'ENG', 'Vereinigte Staaten': 'USA', Curacao: 'CUW', "Côte d'Ivoire": 'CIV', 'Korea, Süd': 'KOR', Färöer: 'FRO', Kosovo: 'KOS',
});
const CODE_CC: Record<string, string> = {
  GB1: 'ENG', ES1: 'ESP', IT1: 'ITA', L1: 'GER', FR1: 'FRA', PO1: 'POR', TR1: 'TUR', NL1: 'NED', BE1: 'BEL', RU1: 'RUS', GR1: 'GRE', UKR1: 'UKR', TS1: 'CZE',
  DK1: 'DEN', SC1: 'SCO', A1: 'AUT', PL1: 'POL', NO1: 'NOR', C1: 'SUI', SE1: 'SWE', SER1: 'SRB', RO1: 'ROU', KR1: 'CRO', BU1: 'BUL', ISR1: 'ISR', ZYP1: 'CYP',
  UNG1: 'HUN', AZ1: 'AZE', SLO1: 'SVK', KAS1: 'KAZ', WER1: 'BLR', SL1: 'SVN', LET1: 'LVA', ARM1: 'ARM', BOS1: 'BIH', MT1N: 'MLT', MAL1: 'MLT', ALB1: 'ALB', LI1: 'LTU',
  FI1: 'FIN', GE1N: 'GEO', KO1: 'KOS', IR1: 'IRL', MAZ1: 'MKD', AND1: 'AND', EST1: 'EST', IS1: 'ISL', MNE1: 'MNE', MO1N: 'MDA', LUX1: 'LUX', NIR1: 'NIR',
  WAL1: 'WAL', FARO: 'FRO', GI1: 'GIB', SMR1: 'SMR',
};
const known = new Set(Object.keys(exp.countries));
const unknownNat = new Map<string, number>();
function natOf(nats: string, fallback: string): string {
  for (const n of (nats || '').split('/')) {
    if (DE2C[n] && known.has(DE2C[n])) return DE2C[n];
    if (n) unknownNat.set(n, (unknownNat.get(n) ?? 0) + 1);
  }
  return known.has(fallback) ? fallback : 'ENG';
}

// --- Positionen --------------------------------------------------------------------------------------------
const POS: Record<string, string> = {
  Torwart: 'TW', Libero: 'LIB', Innenverteidiger: 'IV', 'Linker Verteidiger': 'LV', 'Rechter Verteidiger': 'RV', Abwehr: 'IV',
  'Defensives Mittelfeld': 'DM', 'Zentrales Mittelfeld': 'ZM', 'Offensives Mittelfeld': 'OM', 'Linkes Mittelfeld': 'LM', 'Rechtes Mittelfeld': 'RM',
  Mittelfeld: 'ZM', Linksaußen: 'LA', Rechtsaußen: 'RA', 'Hängende Spitze': 'HS', Mittelstürmer: 'MS', Sturm: 'MS',
};
const POS2: Record<string, string> = { TW: '', LIB: 'IV', IV: '', LV: 'LM', RV: 'RM', DM: 'ZM', ZM: 'DM', OM: 'ZM', LM: 'LA', RM: 'RA', LA: 'LM', RA: 'RM', HS: 'MS', MS: '' };
function ptype(p: string, h: number, seed: number): string {
  if (p === 'TW') return seed % 3 ? 'reflex' : 'mitspielend';
  if (p === 'IV' || p === 'LIB') return seed % 4 ? 'vorstopper' : 'libero';
  if (p === 'RV' || p === 'LV') return 'aussen';
  if (p === 'DM') return seed % 3 ? 'abraeumer' : 'regisseur';
  if (p === 'ZM') return seed % 2 ? 'antreiber' : 'regisseur';
  if (p === 'OM') return seed % 2 ? 'regisseur' : 'kuenstler';
  if (['RA', 'LA', 'RM', 'LM'].includes(p)) return seed % 3 ? 'dribbler' : 'sprinter';
  if (p === 'HS') return 'kuenstler';
  return h >= 189 ? 'wandspieler' : seed % 4 ? 'torjaeger' : 'sprinter';
}
const num = (s: string | undefined) => { const t = (s ?? '').replace(/[.']/g, '').trim(); return /^\d+$/.test(t) ? Number(t) : 0; };
const dateOf = (s: string | undefined) => { const m = /(\d\d)\.(\d\d)\.(\d{4})/.exec(s ?? ''); return m ? `${m[3]}-${m[2]}-${m[1]}` : undefined; };
/** „18,00 Mio. €“ / „500 Tsd. €“ → Euro */
function money(s: string | undefined): number {
  const m = /([\d.,]+)\s*(Mio|Tsd)/.exec(s ?? '');
  if (!m) return 0;
  return Number(m[1].replace(/\./g, '').replace(',', '.')) * (m[2] === 'Mio' ? 1e6 : 1e3);
}
const feeTok = (eur: number) => (eur >= 1e6 ? `${Math.round(eur / 1e5) / 10}m` : eur >= 1e3 ? `${Math.round(eur / 1e3)}k` : '');

// --- 1) Spielersaisons -------------------------------------------------------------------------------------
interface Season { club: string; tm: number; s: number; mins: number; apps: number; goals: number; mv: number; since?: string; fee?: number; loan?: boolean; share: number; mvAdj: number; rt?: number; r?: number }
interface Pl { name: string; birth: string; pos: string; nats: string; h?: number; foot?: string; cc0: string; seasons: Map<number, Season> }
const P = new Map<string, Pl>();
for (const [key, page] of Object.entries(raw)) {
  const [tm, s] = key.split('-').map(Number);
  const y = yearOf(tm, s);
  if (y < FIRST || y > LAST) continue;
  const g = tm2game[tm] ?? '?';
  const perf = new Map((page.pf ?? []).map((r) => [r[0], r]));
  const rows: [string, number, number, number][] = [];
  // Kleine Ligen: TM führt alle gemeldeten Spieler der Saison (auch Abgänge, Nachwuchs) – höchstens 30 je Vereinssaison,
  // die mit den meisten Minuten zuerst, dann nach Marktwert.
  const pfOf = (id: string) => (page.pf ?? []).find((x) => x[0] === id);
  const sq = page.sq.length <= 30 ? page.sq : [...page.sq].sort((a, b) => {
    const pa = pfOf(a[0]), pb = pfOf(b[0]);
    return num(pb?.[5]) - num(pa?.[5]) || num(pb?.[2]) - num(pa?.[2]) || money(b[9]) - money(a[9]);
  }).slice(0, 30);
  for (const r of sq) {
    const [pid, name, pos, birth, nats, height, foot, since, prev, mvs] = r;
    const b = dateOf(birth);
    if (!pid || !b) continue;
    const age = y - Number(b.slice(0, 4));
    if (age < 15 || age > 45) continue;
    const pf = perf.get(pid) ?? [pid, '0', '0', '0', '0', '0'];
    if ((pf[2] ?? '').includes('nicht im Kader')) continue;
    const mins = num(pf[5]), apps = num(pf[2]), goals = num(pf[3]), mv = money(mvs);
    rows.push([pid, mins, apps, mv]);
    let d = P.get(pid);
    if (!d) P.set(pid, (d = { name, birth: b, pos: POS[pos] ?? 'ZM', nats, cc0: CODE_CC[leagueOf.get(`${tm}-${s}`) ?? ''] ?? 'ENG', seasons: new Map() }));
    const hm = /(\d),(\d\d)m/.exec(height ?? '');
    if (hm) d.h = Number(hm[1]) * 100 + Number(hm[2]);
    if (foot === 'rechts' || foot === 'links' || foot === 'beidfüßig') d.foot = { rechts: 'R', links: 'L', beidfüßig: 'B' }[foot];
    if (POS[pos]) d.pos = POS[pos]; // jüngste Saison zuletzt gelesen? Reihenfolge egal: Position ändert sich selten
    const old = d.seasons.get(y);
    if (old && (old.mins > mins || (old.mins === mins && old.apps >= apps))) continue;
    const info = (prev ?? '').split(':').slice(2).join(':');
    d.seasons.set(y, { club: g, tm, s, mins, apps, goals, mv, since: dateOf(since), fee: money(info) || undefined, loan: /Leih/i.test(info) && !/Leih-Ende|Leihende|Ende der Leihe/i.test(info), share: 0, mvAdj: 0 });
  }
  const top = Math.max(1, ...rows.map((x) => x[1])), topa = Math.max(1, ...rows.map((x) => x[2]));
  const mvMed = median(rows.map((x) => x[3]).filter((v) => v > 0));
  for (const [pid, mins, apps, mv] of rows) {
    const se = P.get(pid)!.seasons.get(y);
    if (!se || se.tm !== tm) continue;
    se.share = top > 100 ? mins / top : apps / topa;
    se.mvAdj = mv > 0 && mvMed > 0 ? Math.max(-2, Math.min(2, Math.log2(mv / mvMed))) : 0;
  }
}

// --- 2) bestehende Einträge: TM-Kennung (alte Kader), Starspieler, sonst Geburtstag + Name -------------------
const byTm = new Map<string, string>(); // TM-Spieler → Kennung im Spiel
if (existsSync(`${WORK}/names-mapping.tsv`)) for (const l of readFileSync(`${WORK}/names-mapping.tsv`, 'utf8').split(/\r?\n/).slice(1)) {
  const t = l.split('\t');
  if (t[4] && t[2]) byTm.set(t[4], t[2]);
}
const nameParts = (s: string) => fold(s.replace(/\(.*?\)/g, ' ').replace(/[øØ]/g, 'o').replace(/[łŁ]/g, 'l').replace(/[đĐð]/g, 'd').replace(/ı/g, 'i').replace(/ß/g, 'ss')).replace(/[^a-z]+/g, ' ').trim().split(' ').filter(Boolean);
const realName = new Map<string, string[]>();
if (existsSync(`${WORK}/names-existing.tsv`)) for (const l of readFileSync(`${WORK}/names-existing.tsv`, 'utf8').split(/\r?\n/).slice(1)) {
  const [real, , id] = l.split('\t');
  if (id) realName.set(id, nameParts(real));
}
function sameName(a: string[], b: string[]): boolean {
  if (!a.length || !b.length) return false;
  const [s, l] = a.length <= b.length ? [a, b] : [b, a];
  const la = a[a.length - 1], lb = b[b.length - 1];
  if (s.every((x) => l.includes(x)) || (la === lb && (a[0][0] === b[0][0] || lev(a[0], b[0]) <= 1))) return true;
  return a.length > 1 && b.length > 1 && a[0] === b[0] && Math.min(la.length, lb.length) >= 5 && lev(la, lb) <= 2;
}
const legById = new Map(exp.legends.map((l) => [l.id, l]));
const byBirth = new Map<string, typeof exp.legends>();
for (const l of exp.legends) (byBirth.get(l.b) ?? byBirth.set(l.b, []).get(l.b)!).push(l);
const owner = new Map<string, string>();
function existing(pid: string, d: Pl) {
  const id = legendTm[pid] ?? byTm.get(pid);
  if (id && legById.has(id) && !owner.has(id)) { owner.set(id, pid); return legById.get(id); }
  const parts = nameParts(d.name);
  const free = (byBirth.get(d.birth) ?? []).filter((l) => !owner.has(l.id));
  const hit = free.find((l) => realName.get(l.id)?.join(' ') === parts.join(' ')) ?? free.find((l) => sameName(parts, realName.get(l.id) ?? []));
  if (hit) owner.set(hit.id, pid);
  return hit;
}

// --- 3) Stärke je Saison -----------------------------------------------------------------------------------
function role(share: number, age: number, pos: string, goals: number, apps: number): number {
  let r = share >= 0.75 ? 3 : share >= 0.55 ? 1.5 : share >= 0.35 ? 0 : share >= 0.15 ? -3 : share >= 0.03 ? -6 : age >= 21 ? -8 : -10;
  if (pos === 'TW' && share < 0.15) r += 2;
  if (['MS', 'HS', 'LA', 'RA', 'OM'].includes(pos) && apps >= 10) { const gpa = goals / apps; r += gpa >= 0.5 ? 2 : gpa >= 0.3 ? 1 : 0; }
  if (age <= 19 && share < 0.35) r -= 2;
  return r;
}
const perClub = new Map<string, [Pl, number, number][]>();
for (const d of P.values()) {
  const by = Number(d.birth.slice(0, 4));
  for (const [y, s] of d.seasons) {
    const k = `${s.tm}|${y}`;
    (perClub.get(k) ?? perClub.set(k, []).get(k)!).push([d, y, role(s.share, y - by, d.pos, s.goals, s.apps) + s.mvAdj]);
  }
}
for (const [k, lst] of perClub) {
  const [tm, y] = k.split('|').map(Number);
  const s0 = lst[0][0].seasons.get(lst[0][1])!;
  const base = clubStrength(s0.club, y, tm, s0.s);
  const top = lst.map((x) => x[2]).sort((a, b) => b - a).slice(0, 14);
  const off = base - top.reduce((a, b) => a + b, 0) / top.length;
  for (const [d, yy, r] of lst) d.seasons.get(yy)!.rt = Math.max(40, Math.min(92, Math.round(r + off)));
}
for (const d of P.values()) for (const [y, s] of d.seasons) {
  const vals = [s.rt!, s.rt!, ...[d.seasons.get(y - 1)?.rt, d.seasons.get(y + 1)?.rt].filter((v): v is number => v != null)];
  // Laufende Saison (2026/27, erst halb gespielt): die Vorsaison zählt doppelt, wenige Minuten sagen noch wenig
  const prev = d.seasons.get(y - 1)?.rt;
  if (y === LAST && prev != null) vals.push(prev);
  s.r = Math.round(vals.reduce((a, b) => a + b, 0) / vals.length);
}

// --- 4) Laufbahn ab 2022: Saison für Saison (TM zuerst, sonst die bisherige Station), dann zusammenfassen -----
const clubAt = (car: [string, string, number, number][], date: string) => { let c: string | undefined; for (const [f, club] of [...car].sort((a, b) => a[0].localeCompare(b[0]))) if (f <= date) c = club; return c; };
function stationOf(s: Season, y: number): string {
  let frm = `${y}-07-01`;
  if (s.since && s.since >= `${y}-01-01` && s.since <= `${y + 1}-04-30`) frm = s.since;
  return frm;
}
function career(d: Pl, prior: [string, string, number, number][] | undefined): string {
  const by = Number(d.birth.slice(0, 4));
  const out: string[] = [];
  const keep = (prior ?? []).filter(([f]) => f < `${FIRST}-07-01`);
  for (const [f, c, l, j] of keep) out.push(`${f} ${c}${l ? ' L' : ''}${j ? ' J' : ''}`);
  const tmYears = [...d.seasons.keys()];
  const firstTm = Math.min(...tmYears), lastTm = Math.max(...tmYears);
  let pc = keep.length ? keep[keep.length - 1][1] : undefined;
  if (!prior?.length) { // neuer Spieler: erste Station mit echtem Beitrittsdatum
    const s = d.seasons.get(firstTm)!;
    const frm = s.since && s.since < `${firstTm}-07-01` && s.since > '1990' ? s.since : stationOf(s, firstTm);
    out.push(`${frm} ${s.club}${s.fee && s.since && s.since >= `${firstTm - 1}-05-01` ? ' ' + feeTok(s.fee) : ''}${s.loan ? ' L' : ''}${firstTm - by <= 17 ? ' J' : ''}`.replace(/\s+/g, ' '));
    pc = s.club;
  }
  for (let y = prior?.length ? FIRST : firstTm + 1; y <= LAST; y++) {
    const s = d.seasons.get(y);
    let club: string, extra = '', frm = `${y}-07-01`;
    if (s) { club = s.club; frm = stationOf(s, y); if (club !== pc) extra = `${s.fee ? ' ' + feeTok(s.fee) : ''}${s.loan ? ' L' : ''}`; }
    else {
      const old = prior?.length ? clubAt(prior, `${y}-10-01`) : undefined;
      if (old && old !== '?' && old !== '-' && (y > lastTm || y < firstTm || !tmYears.includes(y))) club = old;
      else if (y > lastTm) club = y - by >= 35 ? '-' : '?';
      else club = '?';
      if (club === '-' && pc === '-') break;
    }
    if (club === pc) continue;
    out.push(`${frm} ${club}${extra}${y - by <= 17 && club !== '?' && club !== '-' ? ' J' : ''}`.replace(/\s+/g, ' '));
    pc = club;
    if (club === '-') break;
  }
  const seen = new Set<string>();
  return out.map((x) => {
    let [dt, ...rest] = x.split(' ');
    while (seen.has(dt)) dt = dt.slice(0, 8) + String(Number(dt.slice(8)) + 1).padStart(2, '0');
    seen.add(dt);
    return [dt, ...rest].join(' ');
  }).join('|');
}
const starsOf = (peak: number) => ([[87, 4.5], [84, 4], [80, 3.5], [76, 3], [72, 2.5], [67, 2], [62, 1.5]] as const).find(([lim]) => peak >= lim)?.[1] ?? 1;

// --- 5) Namen: nie der echte Name als Teilwort (Regel Pascal 12.12.2026) ----------------------------------------
const plain = (s: string) => fold(s).replace(/[^a-z]/g, '');
function realInFake(real: string, fake: string): boolean {
  const rp = real.split(/[\s-]+/).map(plain).filter((x) => x.length >= 3);
  const fp = plain(fake);
  return rp.some((x) => fp.includes(x));
}

// --- 6) Ausgabe --------------------------------------------------------------------------------------------
const prevMap = new Map<string, { name: string; id: string }>();
if (existsSync(`${WORK}/names-mapping-eu.tsv`)) for (const ln of readFileSync(`${WORK}/names-mapping-eu.tsv`, 'utf8').split('\n').slice(1)) {
  const t = ln.split('\t');
  if (t.length >= 5 && t[3] === 'neu') prevMap.set(t[4], { name: t[1], id: t[2] });
}
setReal([...P.values()].map((d) => d.name), exp, exp.legends.map((l) => `${l.f} ${l.l}`));
const lines: string[] = [], patch: string[] = [], mapping: string[][] = [];
const used = new Set(exp.legends.map((l) => l.id));
const usedNames = new Set(exp.legends.map((l) => `${l.f} ${l.l}`));
for (const v of prevMap.values()) used.add(v.id);
// In welcher Datei steht ein bestehender Kaderspieler? (Phase 1 behält ihre Stärken)
const fileOf = new Map<string, string>();
for (const f of readdirSync(OUT).filter((x) => x.endsWith('.ts'))) for (const m of readFileSync(join(OUT, f), 'utf8').matchAll(/^\s*"([^;"]+);/gm)) fileOf.set(m[1], f);
let stars = 0, nNew = 0;
const order = [...P.entries()].sort((a, b) => a[1].birth.localeCompare(b[1].birth) || a[0].localeCompare(b[0]));
for (const [pid, d] of order) {
  const ex = existing(pid, d);
  const rts = (base: Record<string, number>, keepOld: boolean) => {
    const r: Record<number, number> = {};
    for (const [y, v] of Object.entries(base)) r[Number(y)] = v;
    for (const [y, s] of d.seasons) if (!keepOld || r[y] == null) r[y] = s.r!;
    return Object.keys(r).map(Number).sort((a, b) => a - b).map((y) => `${y >= 2000 && y < 2100 ? y - 2000 : y}:${r[y]}`).join(' ');
  };
  if (ex) {
    if (!ex.sq) { stars++; mapping.push([d.name, `${ex.f} ${ex.l}`, ex.id, 'Starspieler', pid]); continue; }
    const keepOld = KEEP_FILES.test(fileOf.get(ex.id) ?? '');
    const r = rts(ex.r ?? {}, keepOld);
    patch.push(`${ex.id};${r};${career(d, ex.car)}`);
    mapping.push([d.name, `${ex.f} ${ex.l}`, ex.id, 'ergänzt', pid]);
    continue;
  }
  const cc = natOf(d.nats, d.cc0);
  let nf: string, nl: string, kid: string;
  const prev = prevMap.get(pid);
  const parts = d.name.split(/\s+/);
  const [first, last] = parts.length > 1 ? [parts[0], parts.slice(1).join(' ')] : ['', parts[0]];
  const bad = (f: string, l: string) => usedNames.has(`${f} ${l}`) || DENY.first.includes(f) || realInFake(last, l) || (first.length >= 3 && realInFake(first, f)) || famous(f, l);
  if (prev && !bad(prev.name.split(' ')[0], prev.name.split(' ').slice(1).join(' '))) {
    const sp = prev.name.split(' ');
    [nf, nl, kid] = [sp[0], sp.slice(1).join(' '), prev.id];
  } else {
    [nf, nl] = alias(first, last, cc, pid);
    for (let i = 1; i < 40 && bad(nf, nl); i++) {
      const [a, b] = alias(first, last, cc, `${pid}#${i}`);
      if (realInFake(first, nf) || DENY.first.includes(nf) || usedNames.has(`${nf} ${nl}`)) nf = a;
      if (realInFake(last, nl) || usedNames.has(`${nf} ${nl}`)) nl = b;
    }
    for (const ch of 'ABDEFGHIJKLMNOPRSTVZ') { // Vorname steckt im neuen Vornamen: anderen Anfangsbuchstaben nehmen
      if (!(first.length >= 3 && realInFake(first, nf)) && !DENY.first.includes(nf)) break;
      nf = alias(ch, last, cc, pid)[0];
    }
    if (realInFake(last, nl)) nl = alias('', last.split(/\s+/).pop()!.slice(0, 2) + 'x', cc, pid)[1]; // Notfall: nur Anfangslaut behalten
    for (let i = 40; i < 80 && famous(nf, nl); i++) nl = alias(first, last, cc, `${pid}#${i}`)[1];
    for (let i = 0; usedNames.has(`${nf} ${nl}`) && i < 30; i++) nl = i < 3 ? nl + 'e' : alias(first, last, cc, `${pid}#u${i}`)[1];
    const base = 'e-' + fold(nl).replace(/[^a-z]/g, '').slice(0, 14);
    kid = prev?.id ?? base;
    if (!prev) for (let i = 2; used.has(kid); i++) kid = `${base}-${i}`;
    used.add(kid);
  }
  const h = d.h ?? 0;
  const foot = d.foot ?? (H(pid) % 5 === 0 ? 'L' : 'R');
  const peak = Math.max(...[...d.seasons.values()].map((s) => s.r!));
  lines.push([kid, nf, nl, d.birth, cc, d.pos, POS2[d.pos] ?? '', foot, ptype(d.pos, h, H(pid)), String(starsOf(peak)), String(h || (d.pos === 'TW' ? 188 : 180)), '', rts({}, false), '', '', career(d, undefined)].join(';'));
  usedNames.add(`${nf} ${nl}`);
  mapping.push([d.name, `${nf} ${nl}`.trim(), kid, 'neu', pid]);
  nNew++;
}

const files: string[] = [];
for (let i = 0; i < lines.length; i += CHUNK) {
  const n = i / CHUNK + 1;
  files.push(`SQUAD_EUROPE_${n}`);
  writeFileSync(`${OUT}/europe-${n}.ts`, '// Echte Kader 2022–2026 der ersten Ligen Europas (Format: format.ts). Erzeugt, im Editor bearbeitbar.\n'
    + `export const SQUAD_EUROPE_${n}: string[] = [\n${lines.slice(i, i + CHUNK).map((l) => '  ' + JSON.stringify(l) + ',\n').join('')}];\n`);
}
writeFileSync(`${OUT}/europePatch.ts`, '// Echte Kader 2022–2026 der ersten Ligen Europas: Stärke je Saison und Laufbahn für Kaderspieler, die schon im Datensatz stehen\n'
  + '// (Kennung;Stärken je Saison;Laufbahn – ersetzt beides). Erzeugt.\n'
  + `export const SQUAD_EU_PATCH_LINES: string[] = [\n${patch.map((l) => '  ' + JSON.stringify(l) + ',\n').join('')}];\n`);
writeFileSync(`${OUT}/europe.ts`, '// Echte Kader 2022–2026 der ersten Ligen Europas (Wunsch Pascal 12.12.2026): Register der Dateien europe-*.ts. Erzeugt.\n'
  + files.map((c, i) => `import { ${c} } from './europe-${i + 1}';\n`).join('')
  + `\nexport const SQUAD_EUROPE_LINES: string[] = ([${files.join(', ')}] as string[][]).flat();\n`);
const euClubs = [...new Set(Object.values(tm2game))].filter((x) => x && x !== '?').sort();
writeFileSync(`${OUT}/europeClubs.ts`, '// Echte Kader 2022–2026 der ersten Ligen Europas: Vereine (Spiel-IDs), deren echter Kader beim Spielstart ab 2022 die erzeugten Profis ersetzt\n'
  + '// (game/realSquads.ts, ab REAL_SQUAD_MIN echten Spielern). Erzeugt von scripts/squads/europe/process.ts.\nexport const EUROPE_SQUAD_FROM = 2022;\n'
  + `export const EUROPE_SQUAD_CLUBS: string[] = [\n${euClubs.map((c) => `  '${c}',\n`).join('')}];\n`);
writeFileSync(`${WORK}/names-mapping-eu.tsv`, 'Vorbild (Transfermarkt)\tName im Spiel\tKennung\tArt\tTM-ID\n' + mapping.map((r) => r.join('\t')).join('\n') + '\n');
console.log(`${Object.keys(raw).length} Vereinssaisons, ${P.size} Spieler, ${stars} Starspieler (unverändert), ${patch.length} ergänzt, ${nNew} neu, ${files.length} Dateien`);
if (unknownNat.size) console.log('Unbekannte Nationen:', [...unknownNat].sort((a, b) => b[1] - a[1]).slice(0, 30));
