// =============================================================================
// Datensatz → Spiel (Wunsch Pascal 12/2026): Kommt jede im Editor änderbare Eigenschaft nach
// dem Speichern wirklich im neuen Spiel an? Der Test ändert einen Datensatz wie der Editor
// (inkl. Spiegelung Startvereine ↔ Weltdaten), schreibt ihn als Datei und liest ihn wieder ein
// (wie „Speichern“ → Bibliothek), startet neue Spiele in mehreren Epochen und Ländern und
// prüft die Werte im Spielstand – zusätzlich nach Speichern/Laden des Spielstands.
//   node scripts/run-ts.mjs tests/dataset-ingame.ts      (Teil von `npm run test:dataset`)
// =============================================================================
import { builtinDataset } from '../src/data/dataset/builtin';
import { applyDataset, datasetCrestAt, setCrestDate } from '../src/data/dataset/apply';
import { datasetBlob, readDatasetFile } from '../src/data/dataset/storage';
import type { Dataset } from '../src/data/dataset/schema';
import { createNewGame } from '../src/game/newGame';
import { worldPreviewPlayer } from '../src/game/worldPool';
import { resolveCrestImage } from '../src/data/clubOverrides';
import { getClubKitDisplay } from '../src/data/kits';
import { mirrorStart, mirrorWorld, dropStaleRenames } from '../src/editor/clubMirror';
import { FACILITY_BY_KEY } from '../src/engine/infrastructure';
import { STAFF_BY_ID } from '../src/data/staff';
import { DEEP_TOWNS } from '../src/data/world/deepTowns';
import { leaguePreview, leaguesFor } from '../src/screens/newgame/clubPreview';
import { cupName } from '../src/data/competitions/overrides';
import { countryLevelOf } from '../src/game/worldCompose';
import { builtinTierEras } from '../src/data/leagueTiers';
import { deepLevelsFor } from '../src/data/world/deepStructure';
import { LEAGUE_BY_CC, leagueSizeAt } from '../src/data/world/leagues';
import type { Club, Game, Player } from '../src/types';
import { personOf } from '../src/game/person';

const results: { scen: string; what: string; ok: boolean; info: string }[] = [];
let scen = '';
const check = (what: string, ok: boolean, info = '') => { results.push({ scen, what, ok, info }); };
const mgr = { name: 'Test Manager', nationality: 'D', birthYear: 1940, style: 'balanced', background: 'ex_pro', avatarSeed: 't' };
const IMG = (t: string) => `data:image/png;base64,${Buffer.from(t).toString('base64')}`;
const dec = (u?: string) => (u?.startsWith('data:image/png;base64,') ? Buffer.from(u.split(',')[1], 'base64').toString() : u ?? '');

/** Wie im Editor gespeichert: Datei schreiben und wieder einlesen (Bibliothek). */
async function saved(ds: Dataset): Promise<Dataset> {
  const r = await readDatasetFile(new File([datasetBlob(ds)], `${ds.meta.id}.fm1975`));
  if (!r.data) throw new Error('Datensatz nicht lesbar: ' + r.errors.join(' '));
  return r.data;
}
function start(ds: Dataset | null, club: string, year: number, country = 'ger'): Game {
  applyDataset(ds);
  setCrestDate(`${year}-07-01`);
  const g = createNewGame({ managedClubId: club, manager: mgr, difficulty: 'normal', realisticSquads: true, injuriesEnabled: true, speedMs: 0, startYear: year, country, legends: true } as never);
  g.datasetId = ds?.meta.id ?? 'builtin';
  return g;
}
/** Spieler über die ID finden: Kader, Jugend oder Weltpool (Auslandsvereine). */
function playerOf(g: Game, pid: string | undefined): Player | undefined {
  if (!pid || pid === '-') return undefined;
  return g.players[pid] ?? g.youthPlayers[pid] ?? worldPreviewPlayer(g, pid);
}
const legendPlayer = (g: Game, id: string) => playerOf(g, g.legends2?.done?.[id]);
/** Verein überall suchen: volle Vereine, simulierte Vereine, Europapokal-/Weltvereine. */
function clubName(g: Game, id: string): string | undefined {
  return g.clubs[id]?.name ?? g.simClubs?.[id]?.name ?? g.euroClubs?.[id]?.name ?? g.euroClubs?.[`w_${id}`]?.name;
}
const legend = (ds: Dataset, id: string) => {
  const l = ds.legendsV2?.find((x) => x.id === id);
  if (!l) throw new Error(`Legende ${id} fehlt im Standard-Datensatz`);
  return l;
};
const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x));

const base = builtinDataset();

// -----------------------------------------------------------------------------
// Datensatz wie im Editor ändern
// -----------------------------------------------------------------------------
const ds = clone(base);
ds.meta = { ...ds.meta, id: 'ingame-test', name: 'Ingame-Test' };
// Startverein 1. Liga: alle Spalten des Editors.
const mgl = ds.clubs.tier1.find((c) => c.id === 'mgl')!;
Object.assign(mgl, { name: 'Testhausen Grün', shortName: 'TGR', city: 'Testhausen', founded: 1911, reputation: 60, primary: '#123456', secondary: '#654321', stadium: 'Teststadion am Wald', capacity: 45000 });
// 2. Liga Nord + DDR-Oberliga
const dor = ds.clubs.secondNord.find((c) => c.id === 'n_dor')!;
Object.assign(dor, { name: 'Dortmund Testgelb', shortName: 'DTG', strength: 74 });
const ddr0 = ds.clubs.ddrOberliga[0];
const ddrId = ddr0.id;
Object.assign(ddr0, { name: 'Ostteststadt', shortName: 'OTS' });
mirrorStart(ds); // Editor: Startvereine → Weltdaten
// Weltdaten: deutscher Verein (spiegelt zurück in die Startvereine) und englischer Verein.
const ger = ds.worldData!.ger;
const fraW = ger.clubs.find((c) => c.id === 'fra')!;
Object.assign(fraW, { name: 'Frankfurt Testrot', short: 'FTR', colors: { primary: '#0a0b0c', secondary: '#fefefe' } });
dropStaleRenames(ds, 'ger'); mirrorWorld(ds, 'ger');
const eng = ds.worldData!.eng;
const engRow2020 = eng.seasons['2020'];
const engClubId = engRow2020.t1[0];
const engClub = eng.clubs.find((c) => c.id === engClubId)!;
Object.assign(engClub, { name: 'Testchester Blau', short: 'TCB', city: 'Testchester', colors: { primary: '#111111', secondary: '#222222' }, founded: 1888, stadium: 'Testpark', capacity: 33000 });
dropStaleRenames(ds, 'eng');
// Weltdaten: Liga 1987 ändern – ein Zweitligist rückt in die 1. Liga (Platz des Letzten).
const row87 = ger.seasons['1987'];
const up87 = row87.t2?.[0] ?? row87.t2b?.[0];
const down87 = row87.t1[row87.t1.length - 1];
if (up87) { row87.t1[row87.t1.length - 1] = up87; for (const k of ['t2', 't2b'] as const) if (row87[k]) row87[k] = row87[k]!.map((x) => (x === up87 ? down87 : x)); }
// Wappen, spätere Wappen, Trikots
ds.crests = { mgl: IMG('wappen-mgl'), n_dor: IMG('wappen-dor'), [engClubId]: IMG('wappen-eng') };
ds.crestEras = { mgl: [{ from: 1985, crest: IMG('wappen-mgl-1985') }] };
const kit = (p: string, s: string) => ({ primary: p, secondary: s, pattern: 'solid' as const });
ds.kits = { mgl: { home: kit('#aa0000', '#ffffff'), away: kit('#00aa00', '#000000') }, n_dor: { home: kit('#0000aa', '#ffffff'), away: kit('#aaaa00', '#000000') }, [engClubId]: { home: kit('#0b0b0b', '#ffffff'), away: kit('#c0c0c0', '#000000') } };
// Starspieler: Name, Land, Position, Sterne, Laufbahn/Startverein
const rum = legend(ds, 'rummenhoff');
Object.assign(rum, { firstName: 'Testo', lastName: 'Rummel', country: 'AUT', pos: 'MS', pos2: [] });
rum.stars = 1;
rum.career = [{ from: '1973-07-01', club: 'kai', fee: 9000 }, { from: '1984-07-01', club: 'bre' }, { from: '1990-07-01', club: '-' }];
const brw = legend(ds, 'breitwieser');
brw.career = [{ from: '1970-07-01', club: 'muc' }, { from: '1974-07-01', club: 'ham', fee: 500000 }, { from: '1983-07-01', club: '-' }];
brw.nickname = 'Testinho'; // Spitzname (engine/nickname.ts)
const lit = legend(ds, 'littbaske'); // 1975 noch Jugend: Jugendverein über die Laufbahn
lit.career = [{ from: '1972-07-01', club: 'bre', youth: true }, { from: '1978-07-01', club: 'kln' }, { from: '1997-07-01', club: '-' }];
const mat = legend(ds, 'matthesius');
mat.career = [{ from: '1979-07-01', club: 'mgl' }, { from: '1984-07-01', club: 'kln', fee: 1200000 }, { from: '2001-01-01', club: '-' }];
mat.stars = 5;
const kim = legend(ds, 'kimmerich');
Object.assign(kim, { firstName: 'Jonte', lastName: 'Testerich', country: 'SUI', pos: 'IV', pos2: [] });
kim.career = [{ from: '2007-07-01', club: 's_vfb', youth: true }, { from: '2015-07-02', club: 'bre', fee: 9500000 }];
// Weitere Starspieler-Felder: Größe, Fuß, Charakter, Persönlichkeit, Paradewerte, Geburtsdatum
Object.assign(kim, { height: 201, foot: 'left', parade: ['heading'], birth: '1995-03-15' });
kim.hidden = { ...kim.hidden, professionalism: 11, ambition: 22, adaptability: 33, consistency: 44, nerves: 55 };
kim.persona = { loyalitaet: 90, geld: 10, heimat: 80, abenteuer: 20, rampenlicht: 15, familie: 85 };
// Erscheinungsjahr: ein junger Starspieler taucht erst später auf
const young = ds.legendsV2!.filter((l) => +l.birth.slice(0, 4) >= 2002 && +l.birth.slice(0, 4) <= 2005 && l.country === 'GER')[0];
if (young) { young.spawnYear = 2024; young.career = []; }
// Startverein ohne Laufbahn
const vel = legend(ds, 'vellmer');
vel.career = [];
vel.club = 'boc';
// Regeln & Welt
ds.facilities.find((f) => f.key === ds.facilities[0].key)!.name = 'Testeinrichtung';
const fac0 = ds.facilities[0].key;
ds.staff.find((r) => r.id === 'sportdirektor')!.unlockYear = 1976;
ds.economy.anchors = ds.economy.anchors.map((a) => ({ ...a, value: a.year > 1975 ? a.value * 2 : a.value })); // spätere Jahre doppelt so reich
ds.competitions = { cup: [{ from: 1960, to: 2100, name: 'Testpokal' }] };
// Weltdaten: Europapokal-Starter 1975/76 (Italien) und Ligaruf (Länder › Niveau)
const ita75 = ds.worldData!.ita.seasons['1975'];
ita75.euro = { ...ita75.euro, ec: ['ita-mailand-blau-schwarz'], uefa: (ita75.euro?.uefa ?? []).filter((x) => x !== 'ita-mailand-blau-schwarz') };
const engSeed = ds.europe.countries.find((c) => c.name === 'England')!;
engSeed.base -= 15;
(ds.europe.levels ??= {}).Deutschland = 61; // Niveau eines Landes ohne Hintergrund-Eintrag
{ const eras = builtinTierEras('eng')!; eras[0].tiers[2].groups = 3; ds.leagueTiers = { eng: eras }; ds.leagueSizes = { svn: [[1992, 14]] }; }
// Chronik: 3-Punkte-Regel schon 1980/81; Amateur-Pool; Vorgeschichte aus
ds.timeline.find((e) => e.id === 'threepoints-1995')!.season = '1980/81';
ds.amateurPools!.ger = [{ town: 'Testdorf', region: 'west' }, { town: 'Probestadt', region: 'north' }, { town: 'Musterberg', region: 'south' }, ...ds.amateurPools!.ger.slice(0, 40)];
ds.amateurPools!.esp = [{ town: 'Villa Prueba' }, ...ds.amateurPools!.esp];
ds.backstory = { off: true };
// Ligareform: eingleisige 2. Liga schon 1978/79 (Weltdaten führen bis 1980 noch zwei Staffeln)
ds.leagues.reforms.find((r) => r.reformId === 'reform-1981-single-second')!.effectiveSeason = '1978/79';
// Namen: deutsche Nachnamen ersetzen
const gerOrigin = ds.names.origins.find((o) => o.nationality === 'GER' || o.id === 'de' || o.id === 'ger');
if (gerOrigin) gerOrigin.last = ['Testnachname'];

// -----------------------------------------------------------------------------
// Prüfen
// -----------------------------------------------------------------------------
const file = await saved(ds);
check('Datei: Änderungen nach Speichern erhalten', JSON.stringify(file.clubs.tier1) === JSON.stringify(ds.clubs.tier1) && JSON.stringify(file.legendsV2) === JSON.stringify(ds.legendsV2));

function checkClubBasics(g: Game, year: number) {
  const c = g.clubs.mgl as Club | undefined;
  const sc = g.simClubs?.mgl;
  const name = c?.name ?? sc?.name;
  check('Verein: Name', name === 'Testhausen Grün', String(name));
  if (c) {
    check('Verein: Kürzel', c.shortName === 'TGR', c.shortName);
    check('Verein: Stadt', c.city === 'Testhausen', c.city);
    check('Verein: Farben', c.colors.primary === '#123456' && c.colors.secondary === '#654321', JSON.stringify(c.colors));
    check('Verein: Gegründet', c.founded === 1911, String(c.founded));
    check('Verein: Stadionname', c.stadium.name === 'Teststadion am Wald', c.stadium.name);
    check('Verein: Plätze (±10 %)', Math.abs(c.stadium.capacity - 45000) <= 4500, String(c.stadium.capacity));
    if (year === 1975) check('Verein: Ansehen', Math.abs(c.reputation - 60) <= 3, String(c.reputation));
    const crest = dec(resolveCrestImage(c));
    check('Verein: Wappen', crest === (year >= 1985 ? 'wappen-mgl-1985' : 'wappen-mgl'), crest);
    const kitH = getClubKitDisplay(c, 'home').kit.primary;
    check('Verein: Trikot', kitH.toLowerCase() === '#aa0000', kitH);
  }
}

// --- 1975 Deutschland ---------------------------------------------------------
{
  scen = '1975 GER';
  const g = start(file, 'fra', 1975);
  checkClubBasics(g, 1975);
  check('Weltdaten-Name gilt für Startverein', g.clubs.fra?.name === 'Frankfurt Testrot', g.clubs.fra?.name);
  check('Weltdaten-Kürzel/Farben für Startverein', g.clubs.fra?.shortName === 'FTR' && g.clubs.fra?.colors.primary === '#0a0b0c', `${g.clubs.fra?.shortName} ${g.clubs.fra?.colors.primary}`);
  check('2. Liga: Name', g.simClubs?.n_dor?.name === 'Dortmund Testgelb', g.simClubs?.n_dor?.name);
  check('2. Liga: Stärke', g.simClubs?.n_dor?.strength != null && Math.abs(g.simClubs.n_dor.strength - 74) <= 4, String(g.simClubs?.n_dor?.strength));
  check('DDR-Oberliga: Name', clubName(g, ddrId) === 'Ostteststadt', String(clubName(g, ddrId)));
  const r = legendPlayer(g, 'rummenhoff');
  check('Star: erscheint', !!r, String(g.legends2?.done?.rummenhoff));
  check('Star: Name', r?.fullName === 'Testo Rummel', r?.fullName);
  check('Star: Nationalität', r?.nationality === 'AUT', r?.nationality);
  check('Star: Position', r?.naturalPosition === 'MS', r?.naturalPosition);
  check('Star: Sterne (1 statt 4,5)', (r?.potentialStars ?? 9) <= 1.5, String(r?.potentialStars));
  check('Star: Verein nach Laufbahn', r?.clubId === 'kai', r?.clubId);
  const b = legendPlayer(g, 'breitwieser');
  check('Star: Laufbahn statt Ausland', b?.clubId === 'ham', `${b?.clubId}`);
  check('Star: Spitzname ersetzt den Namen', b?.fullName === 'Testinho' && b?.lastName === 'Testinho' && b?.birthName === `${brw.firstName} ${brw.lastName}`, `${b?.fullName} / ${b?.birthName}`);
  const l = legendPlayer(g, 'littbaske');
  check('Star: Jugendverein nach Laufbahn', l?.clubId === 'bre', `${l?.clubId}`);
  const v = legendPlayer(g, 'vellmer');
  check('Star: Startverein ohne Laufbahn', !v || v.clubId === 'boc', `${v?.clubId} (${g.legends2?.done?.vellmer})`);
  check('Wettbewerb: Pokalname', cupName() === 'Testpokal', cupName());
  const ec = g.euroCups?.ec?.participantIds ?? [];
  check('Weltdaten: Europapokal-Starter', ec.includes('w_ita-mailand-blau-schwarz') && !ec.includes('w_ita-turin-schwarz-weiss'), ec.filter((x) => x.includes('ita')).join(','));
  check('Ligasystem: Ebene 3 je Land (leagueTiers)', deepLevelsFor('eng', 1975, 4)[0]?.groups.length === 3, String(deepLevelsFor('eng', 1975, 4)[0]?.groups));
  check('Ligasystem: 1. Liga ohne Weltdaten (leagueSizes)', leagueSizeAt(LEAGUE_BY_CC.svn, 2010) === 14, String(leagueSizeAt(LEAGUE_BY_CC.svn, 2010)));
  check('Länder: Niveau Deutschland (europe.levels)', countryLevelOf('ger', 1975) === 61, String(countryLevelOf('ger', 1975)));
  const engStr = (x: Game) => { const l = Object.values(x.euroClubs ?? {}).filter((c) => c.country === 'England').map((c) => c.strength); return l.reduce((a, b) => a + b, 0) / Math.max(1, l.length); };
  const g0 = start(null, 'fra', 1975);
  check('Länder: Niveau wirkt', engStr(g) < engStr(g0) - 5, `${engStr(g).toFixed(1)} vs. Standard ${engStr(g0).toFixed(1)}`);
  const hist = (x: Game) => Object.values(x.players).filter((p) => (p.history?.transfers?.length ?? 0) > 0 && !Object.values(x.legends2?.done ?? {}).includes(p.id)).length;
  check('Vorgeschichte aus', hist(g) < hist(g0) / 4, `${hist(g)} Spieler mit Stationen vs. Standard ${hist(g0)}`);
  applyDataset(file);
  check('Einrichtung: Name', FACILITY_BY_KEY[fac0]?.name === 'Testeinrichtung', FACILITY_BY_KEY[fac0]?.name);
  check('Amateur-Pool: Städte der tieferen Ebenen', DEEP_TOWNS.ger.includes('Testdorf'), DEEP_TOWNS.ger.slice(0, 3).join(','));
  check('Amateur-Pool: Orte im Ausland (Spanien)', DEEP_TOWNS.esp[0] === 'Villa Prueba', DEEP_TOWNS.esp.slice(0, 3).join(','));
  check('Mitarbeiter: Freischaltjahr', STAFF_BY_ID.sportdirektor?.unlockYear === 1976, String(STAFF_BY_ID.sportdirektor?.unlockYear));
  if (gerOrigin) {
    const gen = Object.values(g.players).filter((p) => p.nationality === 'GER' && !Object.values(g.legends2?.done ?? {}).includes(p.id));
    const share = gen.filter((p) => p.lastName === 'Testnachname').length / Math.max(1, gen.length);
    check('Namen: deutsche Nachnamen', share > 0.8, `${Math.round(share * 100)} % von ${gen.length}`);
  }
}

// --- Assistent „Neues Spiel“: Vereinsauswahl zeigt die Änderungen --------------------
{
  scen = 'Assistent';
  applyDataset(file);
  for (const y of [1975, 1987, 2020]) {
    const t1 = leaguesFor('ger', y)[0]?.key;
    const pv = t1 ? leaguePreview(t1, 'ger', y).find((c) => c.id === 'mgl') : undefined;
    check(`Vereinsauswahl ${y}: Name/Stadion`, pv?.name === 'Testhausen Grün' && pv?.stadium === 'Teststadion am Wald', `${pv?.name} / ${pv?.stadium}`);
  }
  const e1 = leaguesFor('eng', 2020)[0]?.key;
  const pe = e1 ? leaguePreview(e1, 'eng', 2020).find((c) => c.id === engClubId) : undefined;
  check('Vereinsauswahl England 2020: Name', pe?.name === 'Testchester Blau', pe?.name);
}

// --- DDR-Start 1975 -------------------------------------------------------------
{
  scen = '1975 DDR';
  const g = start(file, ddrId, 1975, 'gdr');
  const c = g.clubs[ddrId];
  check('Verein: Name/Kürzel', c?.name === 'Ostteststadt' && c?.shortName === 'OTS', `${c?.name} ${c?.shortName}`);
}

// --- 1975 Deutschland, Start in der 2. Liga (Kader entstehen erst im Spiel) ------
{
  scen = '1975 GER 2. Liga';
  const g = start(file, 'n_dor', 1975);
  const c = g.clubs.n_dor;
  check('Verein: Name/Kürzel', c?.name === 'Dortmund Testgelb' && c?.shortName === 'DTG', `${c?.name} ${c?.shortName}`);
  check('Verein: Wappen', dec(c && resolveCrestImage(c)) === 'wappen-dor', dec(c && resolveCrestImage(c)));
  check('Verein: Trikot', !!c && getClubKitDisplay(c, 'home').kit.primary.toLowerCase() === '#0000aa', c && getClubKitDisplay(c, 'home').kit.primary);
  check('1. Liga simuliert: Name', g.simClubs?.mgl?.name === 'Testhausen Grün', g.simClubs?.mgl?.name);
}

// --- 1979 Deutschland: Ligareform früher gelegt -------------------------------------
{
  scen = '1979 GER';
  const g = start(file, 'mgl', 1979);
  const t2 = g.leagues.otherDivisions.filter((d) => d.tier === 2);
  check('Ligareform: eingleisige 2. Liga mit 20 Vereinen', t2.length === 1 && t2[0].clubIds.length === 20, t2.map((d) => `${d.id}:${d.clubIds.length}`).join(' '));
}

// --- 1987 Deutschland ---------------------------------------------------------
{
  scen = '1987 GER';
  const g = start(file, 'mgl', 1987);
  checkClubBasics(g, 1987);
  check('Weltdaten: Liga 1987 geändert (Aufsteiger)', !!up87 && !!g.clubs[up87], `${up87} in 1. Liga: ${!!g.clubs[up87 ?? '']}`);
  check('Weltdaten: Liga 1987 geändert (Absteiger)', !g.clubs[down87], `${down87}`);
  const m = legendPlayer(g, 'matthesius');
  check('Star: Verein nach Laufbahn', m?.clubId === 'kln', `${m?.clubId}`);
  check('Star: Sterne (5 statt 4,5)', (m?.potentialStars ?? 0) >= 4.75, String(m?.potentialStars));
  const r = legendPlayer(g, 'rummenhoff');
  check('Star: 1984 gewechselt', r?.clubId === 'bre', `${r?.clubId} (${g.legends2?.done?.rummenhoff})`);
  check('Star: Name bleibt', r?.fullName === 'Testo Rummel', r?.fullName);
  check('Chronik: 3 Punkte ab 1980/81', g.pointSystem === '3-point', String(g.pointSystem));
  check('Spätere Wappen: ab 1985', dec(datasetCrestAt('mgl', '1987-08-01')) === 'wappen-mgl-1985');
}

// --- 2020 Deutschland ---------------------------------------------------------
{
  scen = '2020 GER';
  const g = start(file, 'muc', 2020);
  const k = legendPlayer(g, 'kimmerich');
  check('Star: erscheint', !!k, String(g.legends2?.done?.kimmerich));
  check('Star: Name', k?.fullName === 'Jonte Testerich', k?.fullName);
  check('Star: Nationalität', k?.nationality === 'SUI', k?.nationality);
  check('Star: Position', k?.naturalPosition === 'IV', k?.naturalPosition);
  check('Star: Verein nach Laufbahn', k?.clubId === 'bre', `${k?.clubId}`);
  check('Star: Geburtsdatum', k?.dateOfBirth === '1995-03-15', k?.dateOfBirth);
  check('Star: Größe', k?.height === 201, String(k?.height));
  check('Star: Fuß', k?.preferredFoot === 'left', k?.preferredFoot);
  check('Star: Paradewert', !!k?.paradeAttrs?.includes('heading'), JSON.stringify(k?.paradeAttrs));
  const dv = k?.development;
  check('Star: Charakter', dv?.professionalism === 11 && dv?.ambition === 22 && dv?.adaptability === 33 && dv?.consistency === 44 && dv?.bigMatchTemperament === 55, JSON.stringify(dv && [dv.professionalism, dv.ambition, dv.adaptability, dv.consistency, dv.bigMatchTemperament]));
  check('Star: Persönlichkeit', k?.persona?.loyalitaet === 90 && k?.persona?.geld === 10, JSON.stringify(k?.persona));
  if (young) check('Star: Erscheinungsjahr', !g.legends2?.done?.[young.id], `${young.id}: ${g.legends2?.done?.[young.id]}`);
  check('Verein: Name (Weltdaten)', clubName(g, 'fra') === 'Frankfurt Testrot', clubName(g, 'fra'));
  const c = g.clubs.mgl ?? null;
  check('Verein: Name 2020', (c?.name ?? g.simClubs?.mgl?.name) === 'Testhausen Grün', c?.name ?? g.simClubs?.mgl?.name);
  check('Wettbewerb: Pokalname 2020', cupName() === 'Testpokal', cupName());
  // Finanzen: Erlös-Basis ab 1976 verdoppelt → 2020 deutlich mehr Umsatz/Geld als im Standard (1975 bleibt Bezug).
  const rev = (x: Game) => x.clubs.muc.finances.balance;
  const g0 = start(null, 'muc', 2020);
  check('Finanzen: Erlös-Basis wirkt', rev(g) > rev(g0) * 1.5, `${rev(g)} vs. Standard ${rev(g0)}`);
}

// --- 2020 England -------------------------------------------------------------
{
  scen = '2020 ENG';
  const g = start(file, engClubId, 2020, 'eng');
  const c = g.clubs[engClubId];
  check('Verein: Name', c?.name === 'Testchester Blau', c?.name);
  check('Verein: Kürzel/Stadt', c?.shortName === 'TCB' && c?.city === 'Testchester', `${c?.shortName} ${c?.city}`);
  check('Verein: Farben', c?.colors.primary === '#111111', c?.colors.primary);
  check('Verein: Stadion/Gründung (jedes Land, Editor 12/2026)', c?.stadium.name === 'Testpark' && Math.abs((c?.stadium.capacity ?? 0) - 33000) <= 3300 && c?.founded === 1888, `${c?.stadium.name} ${c?.stadium.capacity} ${c?.founded}`);
  check('Verein: Wappen', dec(c && resolveCrestImage(c)) === 'wappen-eng', dec(c && resolveCrestImage(c)));
  check('Verein: Trikot', !!c && getClubKitDisplay(c, 'home').kit.primary.toLowerCase() === '#0b0b0b', c && getClubKitDisplay(c, 'home').kit.primary);
  const gg = start(file, 'mgl', 2020);
  check('Auslandsverein aus Sicht DE: Name', clubName(gg, engClubId) === 'Testchester Blau', clubName(gg, engClubId));
  const we = gg.euroClubs?.[`w_${engClubId}`];
  check('Auslandsverein aus Sicht DE: Wappen', !!we && dec(resolveCrestImage(we as unknown as Club)) === 'wappen-eng', we ? dec(resolveCrestImage(we as unknown as Club)) : 'fehlt');
  const wk = we && getClubKitDisplay(we as unknown as Club, 'home').kit.primary;
  check('Auslandsverein aus Sicht DE: Trikot', wk?.toLowerCase() === '#0b0b0b', String(wk));
}

// --- Spielstand speichern → laden: Datensatz wird beim Laden wieder angewendet ------
{
  scen = 'Speichern/Laden';
  installFakeIdb();
  const { storeDataset, hydrateDatasets } = await import('../src/data/dataset/storage');
  const errs = await storeDataset(clone(file));
  check('Bibliothek: speichern', !errs.length, errs.join(' '));
  await hydrateDatasets();
  const g = start(file, 'mgl', 1987);
  const json = JSON.stringify(g);
  applyDataset(null); // anderes Spiel/Standard dazwischen
  setCrestDate(null);
  const { prepareLoadedGame } = await import('../src/game/loadMigrations');
  const back = JSON.parse(json) as Game;
  prepareLoadedGame(back);
  setCrestDate(back.calendar.currentDate);
  const c = back.clubs.mgl;
  check('Verein: Name', c?.name === 'Testhausen Grün', c?.name);
  check('Verein: späteres Wappen nach dem Laden', dec(c && resolveCrestImage(c)) === 'wappen-mgl-1985', dec(c && resolveCrestImage(c)));
  check('Verein: Trikot nach dem Laden', !!c && getClubKitDisplay(c, 'home').kit.primary.toLowerCase() === '#aa0000');
  check('Wettbewerb: Pokalname nach dem Laden', cupName() === 'Testpokal', cupName());
  check('Einrichtung nach dem Laden', FACILITY_BY_KEY[fac0]?.name === 'Testeinrichtung', FACILITY_BY_KEY[fac0]?.name);
  check('Kein Hinweis „Datensatz nicht gefunden“', !personOf(back).messages.some((m) => m.subject === 'Datensatz nicht gefunden'));
  const m = legendPlayer(back, 'matthesius');
  check('Star nach dem Laden', m?.clubId === 'kln', m?.clubId);
}

/** Kleines IndexedDB-Ersatzstück (nur, was data/dataset/storage.ts braucht: open/put/get/getAll/delete). */
function installFakeIdb(): void {
  const stores = new Map<string, Map<string, unknown>>();
  const req = <T,>(fn: () => T) => { const r: { result?: T; error?: unknown; onsuccess?: () => void; onerror?: () => void } = {}; setTimeout(() => { try { r.result = fn(); r.onsuccess?.(); } catch (e) { r.error = e; r.onerror?.(); } }); return r; };
  const db = {
    objectStoreNames: { contains: (n: string) => stores.has(n) },
    createObjectStore: (n: string) => { stores.set(n, new Map()); },
    transaction: (n: string) => ({ objectStore: () => {
      const m = stores.get(n) ?? new Map<string, unknown>(); stores.set(n, m);
      return { put: (v: unknown, k: string) => req(() => { m.set(k, clone(v)); return k; }), get: (k: string) => req(() => clone(m.get(k))),
        getAll: () => req(() => [...m.values()].map(clone)), delete: (k: string) => req(() => { m.delete(k); }) };
    } }),
  };
  (globalThis as unknown as { indexedDB: unknown }).indexedDB = { open: () => { const r = req(() => db) as { onupgradeneeded?: () => void; result?: unknown }; r.result = db; setTimeout(() => r.onupgradeneeded?.()); return r; } };
}

// -----------------------------------------------------------------------------
const bad = results.filter((r) => !r.ok);
let last = '';
for (const r of results) {
  if (r.scen !== last) { console.log(`\n[${r.scen}]`); last = r.scen; }
  console.log(`  ${r.ok ? 'ok  ' : 'FEHL'} ${r.what}${r.ok ? '' : `  → ${r.info}`}`);
}
console.log(`\n${results.length - bad.length}/${results.length} Prüfungen bestanden.`);
applyDataset(null);
process.exit(bad.length ? 1 : 0);
