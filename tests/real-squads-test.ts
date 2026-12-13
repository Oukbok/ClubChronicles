// Echte Kader der Top-100-Vereine (Wunsch Pascal 8.12.2026): Beim Spielstart stehen dort die echten Spieler der Saison,
// erzeugte Profis nur noch als Lückenfüller je Mannschaftsteil. Daten aus src/data/legends/squads/hist-*.ts.
// Aufruf: npm run test:realsquads
import { BUILTIN_LEGENDS } from '../src/data/legends';
import { REAL_SQUAD_CLUBS, REAL_SQUAD_ERA_IDS } from '../src/data/legends/squads/realClubs';
import { SQUAD_HIST_LINES } from '../src/data/legends/squads/hist';
import { SQUAD_EU_PATCH_LINES } from '../src/data/legends/squads/europePatch';
import { createNewGame } from '../src/game/newGame';
import { legendIds } from '../src/game/legendsGame';
import { startStation } from '../src/game/legendCareer';
import { ratedStrength } from '../src/game/legendFactory';
import { WP_FIELD as W } from '../src/game/worldPool';

let fails = 0;
const fail = (m: string) => { fails++; console.log('FEHLER: ' + m); };
const ok = (m: string) => console.log('  ok  ' + m);

const HIST = new Set(SQUAD_HIST_LINES.map((l) => l.slice(0, l.indexOf(';'))));
const defs = BUILTIN_LEGENDS.filter((l) => HIST.has(l.id));
if (defs.length !== HIST.size) fail(`${HIST.size - defs.length} Zeilen der echten Kader fehlen in der Starspieler-Liste`);
else ok(`${defs.length} Spieler aus den echten Kadern 1975–2021 im Datensatz`);
// Ab 2022 dürfen Saisonstärken aus den echten Kadern Europas stammen (europePatch.ts, Wunsch Pascal 12.12.2026).
const EU = new Set(SQUAD_EU_PATCH_LINES.map((l) => l.slice(0, l.indexOf(';'))));
const bad = defs.filter((d) => !d.career?.length || !d.ratings || Object.keys(d.ratings).some((y) => Number(y) < 1975 || (Number(y) > 2021 && !EU.has(d.id))));
if (bad.length) fail(`${bad.length} ohne Laufbahn oder mit Stärke außerhalb 1975–2021 (ab 2022 nur aus den Kadern Europas), z. B. ${bad[0].id}`); else ok('Laufbahn und Stärke je Saison vorhanden');

const ALL = [...REAL_SQUAD_CLUBS, ...Object.keys(REAL_SQUAD_ERA_IDS)];
const opts = (y: number) => ({ managedClubId: 'fra', startYear: y, manager: { name: 'T', nationality: 'GER', birthYear: 1950, style: 'balanced', background: 'newcomer' }, difficulty: 'normal', realisticSquads: true, injuriesEnabled: true, speedMs: 0, legends: true } as any);
for (const y of [1975, 1985, 1998, 2014]) {
  const date = `${y}-07-01`;
  const want = new Map<string, number>();
  for (const d of BUILTIN_LEGENDS) {
    const st = d.squad || d.career ? startStation(d, date) : undefined;
    const age = y - Number(d.birth.slice(0, 4));
    if (st && ALL.includes(st.club) && !st.youth && age >= 17 && age <= 40) want.set(st.club, (want.get(st.club) ?? 0) + 1);
  }
  const g: any = createNewGame(opts(y));
  const ids = legendIds(g);
  let checked = 0, off = 0, n = 0;
  const notes: string[] = [];
  for (const [c, w] of want) {
    if (w < 18) continue;
    const cl = g.clubs[c] ?? g.clubs[`w_${c}`];
    let pros: { id: string; ov: number }[];
    if (cl) pros = cl.playerIds.map((p: string) => g.players[p]).filter((p: any) => p && !p.isYouth).map((p: any) => ({ id: p.id, ov: p.overall }));
    else pros = (g.worldPool?.p ?? []).filter((x: any) => (x[W.club] === c || x[W.club] === `w_${c}`) && !x[W.youth]).map((x: any) => ({ id: x[W.id], ov: x[W.ov] }));
    if (!pros.length) continue; // Verein in diesem Jahr nicht in der Welt (z. B. untere Liga)
    checked++;
    const real = pros.filter((p) => ids.has(p.id)).length, gen = pros.length - real;
    if (real < w * 0.75 || gen > 4) notes.push(`${c}: ${real}/${w} echt, ${gen} erzeugt`);
  }
  // Saisonstärke wird übernommen
  for (const [key, pid] of Object.entries(g.legends2?.done ?? {}) as [string, string][]) {
    if (!HIST.has(key) || pid === '-' || pid === '~') continue;
    const def = defs.find((d) => d.id === key)!;
    const want = ratedStrength(def, y);
    const p = g.players[pid];
    const ov = p ? p.overall : (g.worldPool?.p ?? []).find((x: any) => x[W.id] === pid)?.[W.ov];
    if (want == null || ov == null) continue;
    n++; if (Math.abs(ov - want) > 3) off++;
  }
  if (notes.length > checked * 0.1) fail(`${y}: ${notes.length} von ${checked} Vereinen mit echten Kadern unvollständig: ${notes.slice(0, 5).join(' | ')}`);
  else ok(`${y}: ${checked} Vereine mit echtem Kader, erzeugte Profis nur als Lückenfüller${notes.length ? ` (${notes.length} Ausnahmen: ${notes.slice(0, 3).join(' | ')})` : ''}`);
  if (n && off > n * 0.1) fail(`${y}: ${off} von ${n} echten Spielern weichen > 3 von ihrer Saisonstärke ab`); else ok(`${y}: ${n} echte Spieler mit ihrer Saisonstärke`);
}
console.log(fails ? `\n${fails} Fehler` : '\nalles in Ordnung');
process.exit(fails ? 1 : 0);
