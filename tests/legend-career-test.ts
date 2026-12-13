// =============================================================================
// Laufbahnen der Starspieler (npm run test:careers, Wunsch Pascal 12/2026):
// Kurzform-Parser, Station am Stichtag, Spielstart beim Verein der Station (auch
// eigener Verein), Historie mit Wechseln/Ablöse, Vertragsende, Karriereende,
// spätere Stationen gelten nicht, Jugendverein, Prüfung im Editor.
// =============================================================================
import { createNewGame } from '../src/game/newGame';
import { BUILTIN_LEGENDS, LEGENDS, completeLegends, parseCareer, stationAt, checkCareer, type LegendDef } from '../src/data/legends';
import { legendIds } from '../src/game/legendsGame';
import type { Game } from '../src/game/state';
import { setBackstoryRules } from '../src/game/backstoryRules';
import { dayNo, joinedDay } from '../src/engine/harmony';
import { starClubIds } from '../src/editor/starIo';
import { builtinDataset } from '../src/data/dataset/builtin';

let fails = 0;
const fail = (m: string) => { console.error('FEHLER:', m); fails++; };
const ok = (m: string) => console.log('  ok ', m);
const opts = (extra: object = {}) => ({ managedClubId: 'fra', manager: { name: 'T', nationality: 'GER', birthYear: 1940, style: 'balanced', background: 'newcomer' }, difficulty: 'normal', realisticSquads: true, injuriesEnabled: true, speedMs: 0, legends: true, ...extra } as any);

// --- 1) Kurzform --------------------------------------------------------------
{
  const c = parseCareer('1964 muc J|1965 muc|1977-05-15 ham 1.75m >1980-06-30 w1.2m|1979 kln L|1980 ham B|1982 -');
  if (c.length !== 6) fail(`Parser: ${c.length} Stationen`);
  if (c[0].from !== '1964-07-01' || !c[0].youth) fail('Parser: Jahr allein / Jugend');
  if (c[2].fee !== 1750000 || c[2].to !== '1980-06-30' || c[2].wage !== 1200000 || c[2].from !== '1977-05-15') fail('Parser: Ablöse/Vertrag/Datum');
  if (c[3].kind !== 'loan' || c[4].kind !== 'back') fail('Parser: Leihe/Rückkehr');
  if (stationAt(c, '1978-01-01')?.club !== 'ham' || stationAt(c, '1960-01-01')) fail('stationAt');
  if (checkCareer(c, '1950-01-01', (id) => ['muc', 'ham', 'kln'].includes(id)).length) fail('checkCareer meldet Fehler bei gültiger Laufbahn');
  if (!checkCareer([{ from: 'xx', club: 'muc' }, { from: '1970', club: 'zzz' }], '1950-01-01', () => false).length) fail('checkCareer findet keine Fehler');
  ok('Kurzform, Stichtag, Prüfung');
}

// --- 2) Spielstart mit Laufbahn ---------------------------------------------------
const def = (id: string) => LEGENDS.find((l) => l.id === id)!;
const playerOf = (g: Game, key: string) => {
  const id = g.legends2?.done[key];
  return id ? g.players[id] ?? g.youthPlayers[id] : undefined;
};
const saved = new Map<string, LegendDef['career']>();
const setCareer = (id: string, src: string) => { saved.set(id, def(id).career); def(id).career = parseCareer(src); };
try {
  // Erwachsener (geb. 1955) 1980 beim eigenen Verein, mit früheren Wechseln und Vertrag.
  setCareer('rummenhoff', '1970 kln J|1974 kln|1976-07-01 ham 400k|1979-07-01 fra 1.2m >1984-06-30 w250k|1985 muc 3m');
  // Karriere schon beendet.
  setCareer('muellner', '1963 muc|1979-02-01 -');
  // Jugendlicher (geb. 1965) 1980 in der Jugend seines Vereins.
  setCareer('kohlhaas', '1975 ham J|1984 ham');
  const g = createNewGame(opts({ startYear: 1980 }));
  const p = playerOf(g, 'rummenhoff');
  if (!p) fail('Spieler mit Laufbahn fehlt');
  else {
    if (p.clubId !== 'fra') fail(`Laufbahn: Verein ${p.clubId} statt eigener Verein fra`);
    const tr = p.history?.transfers ?? [];
    if (tr.length !== 2) fail(`Historie: ${tr.length} Wechsel statt 2 (${JSON.stringify(tr)})`);
    else {
      if (tr[1].date !== '1979-07-01' || Math.abs(tr[1].fee - 1.2e6 * 1.95583) > 2) fail(`Historie: Wechsel/Ablöse ${JSON.stringify(tr[1])}`);
      if (tr.some((t) => t.date >= '1985')) fail('spätere Station gilt');
    }
    if (p.clubSince !== '1970-07-01') fail(`clubSince ${p.clubSince}`);
    if (p.contract.expiryDate !== '1984-06-30') fail(`Vertrag ${p.contract.expiryDate}`);
    if (Math.abs(p.contract.weeklyWage - Math.round(250000 * 1.95583 / 52)) > 1) fail(`Gehalt ${p.contract.weeklyWage}`);
    ok(`Station am Stichtag (eigener Verein), ${tr.length} frühere Wechsel, Vertrag bis ${p.contract.expiryDate}`);
  }
  if (g.legends2?.done.muellner !== '-') fail(`Karriereende: ${g.legends2?.done.muellner}`);
  else ok('Karriereende vor dem Start');
  const y = playerOf(g, 'kohlhaas');
  if (!y || y.clubId !== 'ham' || !g.youthPlayers[y.id]) fail(`Jugend: ${y?.clubId} ${y ? !!g.youthPlayers[y.id] : ''}`);
  else ok('Jugendstation beim Verein der Laufbahn');
  if (!legendIds(g).size) fail('keine Starspieler');
} finally {
  for (const [id, c] of saved) { if (c) def(id).career = c; else delete def(id).career; }
}

// --- 3) Ohne Laufbahn unverändert -------------------------------------------------
{
  const plain = BUILTIN_LEGENDS.filter((l) => !l.career?.length).length;
  ok(`${BUILTIN_LEGENDS.length - plain} von ${BUILTIN_LEGENDS.length} Einträgen mit Laufbahn`);
  // Eingebaute Laufbahnen: gültige Daten, bekannte Vereins-IDs, plausibles Alter.
  const ids = starClubIds(builtinDataset());
  let bad = 0;
  for (const l of BUILTIN_LEGENDS) for (const e of checkCareer(l.career, l.birth, (id) => ids.has(id))) { if (bad++ < 10) fail(`${l.id}: ${e}`); }
  if (!bad) ok('eingebaute Laufbahnen fehlerfrei');
  // Ältere Datensätze ohne Sterne/Laufbahn (Editor zeigte „–“): completeLegends ergänzt, geleerte Laufbahn bleibt leer.
  const old = BUILTIN_LEGENDS.slice(0, 3).map((l) => { const c = JSON.parse(JSON.stringify(l)); delete c.stars; delete c.career; return c as LegendDef; });
  old[2].career = [];
  completeLegends(old);
  if (old[0].stars !== BUILTIN_LEGENDS[0].stars || !old[0].career?.length) fail('completeLegends: Sterne/Laufbahn nicht ergänzt');
  else if (old[2].career.length) fail('completeLegends: geleerte Laufbahn wieder gefüllt');
  else ok('ältere Datensätze: Sterne und Laufbahnen ergänzt');
}

// --- 4) Erzeugte Vorgeschichte der übrigen Spieler --------------------------------
{
  setBackstoryRules({ off: true });
  const g0 = createNewGame(opts({ legends: false }));
  setBackstoryRules(null);
  const g1 = createNewGame(opts({ legends: false }));
  const ps = Object.values(g1.players).filter((p) => !p.isYouth);
  const withTr = ps.filter((p) => p.history?.transfers?.length);
  const share = withTr.length / ps.length;
  if (share < 0.3 || share > 0.95) fail(`Vorgeschichte: ${Math.round(share * 100)} % mit Wechseln`);
  if (Object.values(g0.players).some((p) => p.history?.transfers?.length)) fail('Vorgeschichte trotz „aus“');
  const t0 = dayNo(g1.calendar.currentDate);
  const diff = ps.filter((p) => g0.players[p.id] && joinedDay(p, t0) !== joinedDay(g0.players[p.id], t0));
  if (diff.length) fail(`Eintritt in den Verein verändert bei ${diff.length} Spielern (Harmonie)`);
  const bad = withTr.filter((p) => p.history!.transfers!.some((t) => t.date > g1.calendar.currentDate || t.fee < 0 || !t.fromClub || !t.toClub || t.fromClub === t.toClub));
  if (bad.length) fail(`ungültige Wechsel bei ${bad.length} Spielern: ${JSON.stringify(bad[0].history!.transfers)}`);
  const ex = withTr[0];
  ok(`${withTr.length} von ${ps.length} Profis mit Vorgeschichte, Harmonie-Eintritt unverändert; Beispiel ${ex.fullName}: ${ex.history!.transfers!.map((t) => `${t.date.slice(0, 4)} ${t.fromClub} → ${t.toClub} ${t.fee}`).join(' | ')}`);
}

if (fails) { console.error(`\n${fails} Fehler`); process.exit(1); }
console.log('\nLaufbahnen: alles in Ordnung');
