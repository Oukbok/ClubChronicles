// Real squads of the top 100 clubs 1975–2021 (Wish Pascal 8.12.2026): Transfermarkt raw data → src/data/legends/squads/hist-*.ts.
// Own rating (no game-database values): club strength in the game for that start year + role (share of minutes) + goals + age.
// Names only resemble the real ones (names.ts); the real-name mapping stays in the work folder (names-mapping.tsv), never in the repo.
// Run (in the repo folder, after export.ts): WORK=<work folder> node scripts/run-ts.mjs scripts/squads/historic/process.ts <folder with club-*.json>
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'fs';
import { join } from 'path';
import { DENY, alias, H, lev, setReal } from './names';
import { realInFake } from '../../names/realInFake';

const WORK = process.env.WORK ?? 'tm-work';
const OUT = process.env.OUT ?? 'src/data/legends/squads';
const CHUNK = Number(process.env.CHUNK ?? 2500);
const LAST = 2021; // 2022+ come from the existing squads

type Row = string[];
interface Page { t: string; sq: Row[]; pf: Row[] | null }
const raw: Record<string, Page> = {};
for (const a of process.argv.slice(2)) {
  const files = existsSync(a) && !a.endsWith('.json') ? readdirSync(a).filter((f) => /^club-\d+\.json$/.test(f)).map((f) => join(a, f)) : [a];
  for (const f of files) Object.assign(raw, JSON.parse(readFileSync(f, 'utf8')));
}
const clubstr: Record<string, Record<string, number>> = JSON.parse(readFileSync(`${WORK}/clubstr.json`, 'utf8'));
const exp = JSON.parse(readFileSync(`${WORK}/exp.json`, 'utf8')) as {
  origins: Record<string, { first: string[] }>; corigin: Record<string, string>; countries: Record<string, string>;
  legends: { id: string; f: string; l: string; b: string; sq: boolean; car: [string, string][] }[];
};
const maps = JSON.parse(readFileSync(`${WORK}/tmmaps.json`, 'utf8')) as { tm2game: Record<string, string>; legendTm: Record<string, string> };

const fold = (s: string) => s.normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase();

// --- clubs (TM id → game id per season, incl. ids before the break-up of states) ---------------------------
const ERA: Record<number, [string, string, number]> = {
  338: ['urs-kiew', 'ukr-kiew', 1992], 660: ['urs-donezk', 'ukr-donezk', 1992], 232: ['urs-moskau-rot-weiss', 'rus-moskau-rot-weiss', 1992],
  2410: ['urs-moskau-rot-blau', 'rus-moskau-rot-blau', 1992], 964: ['urs-leningrad', 'rus-sankt-petersburg', 1992],
  159: ['yug-belgrad-rot', 'srb-belgrad-rot', 1992], 669: ['yug-belgrad-schwarz-weiss', 'srb-belgrad-schwarz-weiss', 1992],
  419: ['yug-zagreb', 'cro-zagreb', 1991], 197: ['tch-prag-rot', 'cze-prag-rot', 1993],
};
const gid = (tm: number, y: number): string => (ERA[tm] ? (y < ERA[tm][2] ? ERA[tm][0] : ERA[tm][1]) : maps.tm2game[tm] ?? '?');
function clubStrength(g: string, y: number): number | undefined {
  for (let d = 0; d < 8; d++) for (const yy of [y - d, y + d]) { const v = clubstr[yy]?.[g]; if (v && v > 0) return v; }
  return undefined;
}

// --- countries ---------------------------------------------------------------------------------------------
const DE2C: Record<string, string> = Object.fromEntries(Object.entries(exp.countries).map(([k, v]) => [v, k]));
Object.assign(DE2C, {
  Sowjetunion: 'RUS', Tschechoslowakei: 'CZE', CSSR: 'CZE', Monaco: 'FRA', 'Serbien und Montenegro': 'SRB', DDR: 'DDR', Mazedonien: 'MKD', Weißrussland: 'BLR',
  Moldawien: 'MDA', Zaire: 'COD', Neukaledonien: 'FRA', Martinique: 'FRA', Guadeloupe: 'FRA', 'Französisch-Guayana': 'FRA', Réunion: 'FRA',
  Bermuda: 'ENG', Montserrat: 'ENG', 'Vereinigte Staaten': 'USA', Curacao: 'CUW', "Côte d'Ivoire": 'CIV', 'Korea, Süd': 'KOR',
});
const CLUB_CC: Record<string, string> = {
  ger: 'GER', ddr: 'DDR', eng: 'ENG', ita: 'ITA', esp: 'ESP', fra: 'FRA', ned: 'NED', por: 'POR', bel: 'BEL', sco: 'SCO', tur: 'TUR', gre: 'GRE',
  aut: 'AUT', sui: 'SUI', urs: 'RUS', ukr: 'UKR', rus: 'RUS', yug: 'YUG', srb: 'SRB', cro: 'CRO', rou: 'ROU', hun: 'HUN', tch: 'CZE', cze: 'CZE',
  pol: 'POL', bul: 'BUL', swe: 'SWE', den: 'DEN',
};
const clubCc = (g: string) => (g.startsWith('w_ct_') ? ({ arg: 'ARG', bra: 'BRA', uru: 'URU' } as Record<string, string>)[g.slice(5, 8)] ?? 'BRA' : CLUB_CC[g.split('-')[0]] ?? 'GER');
const unknownNat = new Map<string, number>();
function natOf(nats: string, g: string): string {
  for (const n of (nats || '').split('/')) {
    if (DE2C[n]) return DE2C[n];
    if (n) unknownNat.set(n, (unknownNat.get(n) ?? 0) + 1);
  }
  return clubCc(g);
}

// --- positions ---------------------------------------------------------------------------------------------
const POS: Record<string, string> = {
  Torwart: 'TW', Libero: 'LIB', Innenverteidiger: 'IV', 'Linker Verteidiger': 'LV', 'Rechter Verteidiger': 'RV', Abwehr: 'IV',
  'Defensives Mittelfeld': 'DM', 'Zentrales Mittelfeld': 'ZM', 'Offensives Mittelfeld': 'OM', 'Linkes Mittelfeld': 'LM', 'Rechtes Mittelfeld': 'RM',
  Mittelfeld: 'ZM', Linksaußen: 'LA', Rechtsaußen: 'RA', 'Hängende Spitze': 'HS', Mittelstürmer: 'MS', Sturm: 'MS',
};
const POS2: Record<string, string> = { TW: '', LIB: 'IV', IV: '', LV: 'LM', RV: 'RM', DM: 'ZM', ZM: 'DM', OM: 'ZM', LM: 'LA', RM: 'RA', LA: 'LM', RA: 'RM', HS: 'MS', MS: '' };
function ptype(p: string, h: number, seed: number): string {
  if (p === 'TW') return 'reflex';
  if (p === 'LIB') return 'libero';
  if (p === 'IV') return 'vorstopper';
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

// --- 1) player seasons -------------------------------------------------------------------------------------
interface Season { club: string; tm: number; mins: number; apps: number; goals: number; since?: string; share: number; rt?: number; r?: number }
interface Pl { name: string; birth: string; pos: string; nats: string; h?: number; foot?: string; seasons: Map<number, Season> }
const P = new Map<string, Pl>();
for (const [key, page] of Object.entries(raw)) {
  const [tm, y] = key.split('-').map(Number);
  if (y > LAST) continue;
  const g = gid(tm, y);
  const perf = new Map((page.pf ?? []).map((r) => [r[0], r]));
  const rows: [string, number, number][] = [];
  for (const r of page.sq) {
    const [pid, name, pos, birth, nats, height, foot, since] = r;
    const b = dateOf(birth);
    if (!pid || !b) continue;
    const bornY = Number(b.slice(0, 4));
    if (y - bornY < 15 || y - bornY > 45 || bornY < 1935) continue; // TM-Fehler (z. B. Jahrgang 1992 im Kader 1994, 1932 im Kader 1987); vor 1935 Geborene kennt das Spiel nicht
    const pf = perf.get(pid) ?? [pid, '0', '0', '0', '0', '0'];
    if ((pf[2] ?? '').includes('nicht im Kader')) continue; // listed by TM, but not in the squad that season
    const mins = num(pf[5]), apps = num(pf[2]), goals = num(pf[3]);
    rows.push([pid, mins, apps]);
    let d = P.get(pid);
    if (!d) P.set(pid, (d = { name, birth: b, pos: POS[pos] ?? 'ZM', nats, seasons: new Map() }));
    const hm = /(\d),(\d\d)m/.exec(height ?? '');
    if (hm) d.h = Number(hm[1]) * 100 + Number(hm[2]);
    if (foot === 'rechts' || foot === 'links' || foot === 'beidfüßig') d.foot = { rechts: 'R', links: 'L', beidfüßig: 'B' }[foot];
    const old = d.seasons.get(y);
    if (old && old.mins >= mins && old.apps >= apps) continue;
    d.seasons.set(y, { club: g, tm, mins, apps, goals, since: dateOf(since), share: 0 });
  }
  const top = Math.max(1, ...rows.map((x) => x[1])), topa = Math.max(1, ...rows.map((x) => x[2]));
  for (const [pid, mins, apps] of rows) {
    const s = P.get(pid)!.seasons.get(y);
    if (s && s.tm === tm) s.share = top > 100 ? mins / top : apps / topa;
  }
}

// --- 1b) bridge missing seasons (13.12.2026): TM lists no or too few players for some club seasons (South America, 1970s/80s).
// A player at the same club the season before and after was there in between too; minutes share = mean of both seasons.
{
  const size = new Map<string, number>();
  for (const d of P.values()) for (const [y, s] of d.seasons) size.set(`${s.tm}-${y}`, (size.get(`${s.tm}-${y}`) ?? 0) + 1);
  const add: [Pl, number, Season][] = [];
  for (const d of P.values()) for (const [y, a] of d.seasons) {
    const b = d.seasons.get(y + 2);
    if (!b || d.seasons.has(y + 1) || a.tm !== b.tm || (size.get(`${a.tm}-${y + 1}`) ?? 0) >= 16) continue;
    if (!raw[`${a.tm}-${y + 1}`]) continue;
    add.push([d, y + 1, { club: gid(a.tm, y + 1), tm: a.tm, mins: 0, apps: 0, goals: 0, share: (a.share + b.share) / 2 }]);
  }
  for (const [d, y, s] of add) d.seasons.set(y, s);
  console.log(`${add.length} Spielerjahre in dünnen Vereinssaisons überbrückt`);
}

// --- 2) existing entries: same birthday and either the same real name or a common season at the same club ----
// Optional WORK/names-existing.tsv (real name, name in game, id) of the squads from 2022 on; real names stay in the work folder.
const realName = new Map<string, string[]>();
const nameParts = (s: string) => fold(s.replace(/\(.*?\)/g, ' ').replace(/[øØ]/g, 'o').replace(/[łŁ]/g, 'l').replace(/[đĐð]/g, 'd').replace(/ı/g, 'i').replace(/ß/g, 'ss')).replace(/[^a-z]+/g, ' ').trim().split(' ').filter(Boolean);
if (existsSync(`${WORK}/names-existing.tsv`)) for (const l of readFileSync(`${WORK}/names-existing.tsv`, 'utf8').split(/\r?\n/).slice(1)) {
  const [real, , id] = l.split('\t');
  if (id) realName.set(id, nameParts(real));
}
function sameName(a: string[], b: string[]): boolean {
  if (!a.length || !b.length) return false;
  const [s, l] = a.length <= b.length ? [a, b] : [b, a];
  const la = a[a.length - 1], lb = b[b.length - 1];
  if (s.every((x) => l.includes(x)) || (la === lb && (a[0][0] === b[0][0] || lev(a[0], b[0]) <= 1))) return true;
  return a.length > 1 && b.length > 1 && a[0] === b[0] && Math.min(la.length, lb.length) >= 5 && lev(la, lb) <= 2; // spelling variants (Hegazy/Hegazi)
}
const clubAt = (car: [string, string][], y: number) => { let c: string | undefined; for (const [f, club] of [...car].sort()) if (f <= `${y}-10-01`) c = club; return c; };
const byBirth = new Map<string, typeof exp.legends>();
for (const l of exp.legends) if (l.car.length) (byBirth.get(l.b) ?? byBirth.set(l.b, []).get(l.b)!).push(l);
// Same club and birthday, but a clearly different real name = another person (twins, chance)
function otherPerson(a: string[], b: string[]): boolean {
  if (!a.length || !b.length) return false;
  return !a.some((x) => b.some((y) => x === y || (x.length >= 4 && y.length >= 4 && (x.slice(0, 4) === y.slice(0, 4) || lev(x, y) <= 2))));
}
const owner = new Map<string, string>(); // entry -> TM player; exact names first, every entry only once
for (const [pid, d] of P) {
  const parts = nameParts(d.name).join(' ');
  for (const l of byBirth.get(d.birth) ?? []) if (parts && realName.get(l.id)?.join(' ') === parts && !owner.has(l.id)) owner.set(l.id, pid);
}
function existing(pid: string, d: Pl) {
  const parts = nameParts(d.name);
  const free = (byBirth.get(d.birth) ?? []).filter((l) => (owner.get(l.id) ?? pid) === pid);
  const hit = free.find((l) => owner.get(l.id) === pid) ?? free.find((l) => sameName(parts, realName.get(l.id) ?? []))
    ?? free.find((l) => !otherPerson(parts, realName.get(l.id) ?? []) && [...d.seasons].some(([y, s]) => {
      const c = clubAt(l.car, y);
      return !!c && (c === s.club || c === `w_${s.club}` || s.club === `w_${c}`);
    }));
  if (hit) owner.set(hit.id, pid);
  return hit;
}

// --- 3) rating per season ----------------------------------------------------------------------------------
function role(share: number, age: number, pos: string, goals: number, apps: number): number {
  let r = share >= 0.75 ? 3 : share >= 0.55 ? 1.5 : share >= 0.35 ? 0 : share >= 0.15 ? -3 : share >= 0.03 ? -6 : age >= 21 ? -8 : -10;
  if (pos === 'TW' && share < 0.15) r += 2; // reserve keepers hardly play but are not that far off
  if (['MS', 'HS', 'LA', 'RA', 'OM'].includes(pos) && apps >= 10) { const gpa = goals / apps; r += gpa >= 0.5 ? 2 : gpa >= 0.3 ? 1 : 0; }
  if (age <= 19 && share < 0.35) r -= 2;
  return r;
}
const perClub = new Map<string, [Pl, number, number][]>();
for (const d of P.values()) {
  const by = Number(d.birth.slice(0, 4));
  for (const [y, s] of d.seasons) {
    const k = `${s.club}|${y}`;
    (perClub.get(k) ?? perClub.set(k, []).get(k)!).push([d, y, role(s.share, y - by, d.pos, s.goals, s.apps)]);
  }
}
for (const [k, lst] of perClub) {
  const [g, y] = k.split('|');
  const base = clubStrength(g, Number(y)) ?? 66;
  const top = lst.map((x) => x[2]).sort((a, b) => b - a).slice(0, 14);
  const off = base - top.reduce((a, b) => a + b, 0) / top.length;
  for (const [d, yy, r] of lst) d.seasons.get(yy)!.rt = Math.max(42, Math.min(91, Math.round(r + off)));
}
for (const d of P.values()) { // smooth gently with neighbouring seasons
  for (const [y, s] of d.seasons) {
    const vals = [s.rt!, s.rt!, ...[d.seasons.get(y - 1)?.rt, d.seasons.get(y + 1)?.rt].filter((v): v is number => v != null)];
    s.r = Math.round(vals.reduce((a, b) => a + b, 0) / vals.length);
  }
}

// --- 4) names (stable: earlier runs keep their id and name) ------------------------------------------------
const prevMap = new Map<string, { name: string; id: string }>();
if (existsSync(`${WORK}/names-mapping.tsv`)) {
  for (const ln of readFileSync(`${WORK}/names-mapping.tsv`, 'utf8').split('\n').slice(1)) {
    const t = ln.split('\t');
    if (t.length >= 5 && t[3] === 'neu') prevMap.set(t[4], { name: t[1], id: t[2] });
  }
}
setReal([...P.values()].map((d) => d.name), exp, exp.legends.map((l) => `${l.f} ${l.l}`));

// --- 5) career ---------------------------------------------------------------------------------------------
function career(d: Pl): string {
  const ys = [...d.seasons.keys()].sort((a, b) => a - b);
  const by = Number(d.birth.slice(0, 4));
  const st: string[] = [];
  let pc: string | undefined, py = 0;
  for (const y of ys) {
    const s = d.seasons.get(y)!;
    if (s.club === pc && py === y - 1) { py = y; continue; }
    if (pc !== undefined && py < y - 1) st.push(`${py + 1}-07-01 ?`);
    let frm = `${y}-07-01`;
    if (s.since && s.since >= `${y}-05-01` && s.since <= `${y + 1}-04-30`) frm = s.since;
    if (s.since && pc === undefined && s.since > '1950' && s.since < frm) frm = s.since; // first station: real joining date
    st.push(`${frm} ${s.club}${y - by <= 17 ? ' J' : ''}`);
    pc = s.club; py = y;
  }
  st.push(`${Math.min(py + 1, LAST + 1)}-07-01 ${py + 1 - by >= 35 ? '-' : '?'}`);
  const seen = new Set<string>();
  return st.map((x) => {
    let [dt, ...rest] = x.split(' ');
    while (seen.has(dt)) dt = dt.slice(0, 8) + String(Number(dt.slice(8)) + 1).padStart(2, '0');
    seen.add(dt);
    return [dt, ...rest].join(' ');
  }).join('|');
}
const starsOf = (peak: number) => ([[87, 4.5], [84, 4], [80, 3.5], [76, 3], [72, 2.5], [67, 2], [62, 1.5]] as const).find(([lim]) => peak >= lim)?.[1] ?? 1;

const lines: string[] = [], patch: string[] = [], mapping: string[][] = [];
const used = new Set(exp.legends.map((l) => l.id));
const usedNames = new Set(exp.legends.map((l) => `${l.f} ${l.l}`));
for (const v of prevMap.values()) used.add(v.id);
let stars = 0;
const order = [...P.entries()].sort((a, b) => a[1].birth.localeCompare(b[1].birth) || a[0].localeCompare(b[0]));
for (const [pid, d] of order) {
  if (maps.legendTm[pid]) { stars++; continue; }
  const rts = [...d.seasons.keys()].sort((a, b) => a - b).map((y) => `${y}:${d.seasons.get(y)!.r}`).join(' ');
  const ex = existing(pid, d);
  if (ex) {
    // Laufbahn vor dem Datensatz ab 2022 (Wunsch Pascal 13.12.2026): ohne sie fehlten diese Spieler 1975–2015 in ihren echten Kadern.
    // Ende als „?“ statt Karriereende – index.ts hängt nur die Stationen vor der vorhandenen Laufbahn davor.
    if (ex.sq) patch.push(`${ex.id};${rts};${career(d).replace(/ -$/, ' ?')}`); else stars++;
    mapping.push([d.name, ex.id, ex.id, ex.sq ? 'ergänzt' : 'Starspieler', pid]);
    continue;
  }
  const firstClub = d.seasons.get(Math.min(...d.seasons.keys()))!.club;
  let cc = natOf(d.nats, firstClub);
  if (cc === 'GER' && [...d.seasons].some(([y, s]) => s.club.startsWith('ddr-') && y < 1990)) cc = 'DDR';
  let nf: string, nl: string, kid: string;
  const prev = prevMap.get(pid);
  const prevOk = (n: string) => { const sp = n.split(' '); return !realInFake(d.name, sp[0], sp.slice(1).join(' ')).length; }; // rule 12.12.2026
  if (prev && !usedNames.has(prev.name) && prevOk(prev.name)) {
    const sp = prev.name.split(' ');
    [nf, nl, kid] = [sp[0], sp.slice(1).join(' '), prev.id];
    if (DENY.first.includes(nf)) { // gesperrter Vorname aus einem früheren Lauf: nur den Vornamen neu wählen
      const first = d.name.split(/\s+/)[0];
      for (let i = 0; i < 30 && (DENY.first.includes(nf) || usedNames.has(`${nf} ${nl}`)); i++) [nf] = alias(first, nl, cc, i ? pid + '#' + i : pid);
    }
  } else {
    const parts = d.name.split(/\s+/);
    const [first, last] = parts.length > 1 ? [parts[0], parts.slice(1).join(' ')] : ['', parts[0]];
    [nf, nl] = alias(first, last, cc, pid);
    for (let i = 1; i < 30 && usedNames.has(`${nf} ${nl}`); i++) [nf] = alias(first, last, cc, pid + '#' + i); // Namen im Spiel eindeutig
    for (let i = 1; i < 30 && usedNames.has(`${nf} ${nl}`); i++) nl = alias(first, last, cc, pid + '#n' + i)[1];
    if (usedNames.has(`${nf} ${nl}`)) nl += 'e';
    if (prev) kid = prev.id; // renamed by the rule: keep the id (saves, careers)
    else {
      const base = 'h-' + fold(nl).replace(/[^a-z]/g, '').slice(0, 14);
      kid = base;
      for (let i = 2; used.has(kid); i++) kid = `${base}-${i}`;
    }
    used.add(kid);
  }
  const h = d.h ?? 0;
  const foot = d.foot ?? (H(pid) % 5 === 0 ? 'L' : 'R');
  const peak = Math.max(...[...d.seasons.values()].map((s) => s.r!));
  const pos = d.pos === 'LIB' && Math.min(...d.seasons.keys()) >= 2000 ? 'IV' : d.pos;
  lines.push([kid, nf, nl, d.birth, cc, pos, POS2[pos] ?? '', foot, ptype(pos, h, H(pid)), String(starsOf(peak)), String(h || (pos === 'TW' ? 188 : 180)), '', rts, '', '', career(d)].join(';'));
  usedNames.add(`${nf} ${nl}`);
  mapping.push([d.name, `${nf} ${nl}`.trim(), kid, 'neu', pid]);
}

// --- 6) output ---------------------------------------------------------------------------------------------
const files: string[] = [];
for (let i = 0; i < lines.length; i += CHUNK) {
  const n = i / CHUNK + 1;
  files.push(`SQUAD_HIST_${n}`);
  writeFileSync(`${OUT}/hist-${n}.ts`, '// Echte Kader der Top-100-Vereine 1975–2021 (Format: format.ts). Erzeugt, im Editor bearbeitbar.\n'
    + `export const SQUAD_HIST_${n}: string[] = [\n${lines.slice(i, i + CHUNK).map((l) => '  ' + JSON.stringify(l) + ',\n').join('')}];\n`);
}
writeFileSync(`${OUT}/histPatch.ts`, '// Echte Kader 1975–2021: Stärke je Saison und Laufbahn davor für Kaderspieler, die schon ab 2022 im Datensatz stehen (Kennung;Stärken je Saison;Laufbahn 1975–2021).\n'
  + `export const SQUAD_HIST_PATCH_LINES: string[] = [\n${patch.map((l) => '  ' + JSON.stringify(l) + ',\n').join('')}];\n`);
writeFileSync(`${OUT}/hist.ts`, '// Echte Kader der Top-100-Vereine 1975–2021 (Wunsch Pascal 8.12.2026): Register der Dateien hist-*.ts. Erzeugt.\n'
  + files.map((c, i) => `import { ${c} } from './hist-${i + 1}';\n`).join('')
  + `\nexport const SQUAD_HIST_LINES: string[] = ([${files.join(', ')}] as string[][]).flat();\n`);
writeFileSync(`${WORK}/names-mapping.tsv`, 'Vorbild (Transfermarkt)\tName im Spiel\tKennung\tArt\tTM-ID\n' + mapping.map((r) => r.join('\t')).join('\n') + '\n');
console.log(`${Object.keys(raw).length} Vereinssaisons, ${P.size} Spieler, ${stars} Starspieler (eigene Laufbahn), ${patch.length} ergänzt, ${lines.length} neu, ${files.length} Dateien`);
if (unknownNat.size) console.log('Unbekannte Nationen:', [...unknownNat].sort((a, b) => b[1] - a[1]).slice(0, 20));
