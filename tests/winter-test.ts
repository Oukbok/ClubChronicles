// Winter-Test ohne UI: Hallenfußball (Einladungsturniere, Tour, Masters, Ende)
// und Trainingslager (Freischaltung je Epoche, Buchung, Wirkung, KI-Lager).
//   npm run test:winter
import { createNewGame } from '../src/game/newGame';
import { processDay, HEADLESS_UI } from '../src/game/day';
import { Game } from '../src/game/state';
import { CalendarEngine } from '../src/engine/calendar';
import { allTournaments, indoorDaily, setOwnIndoorDecision } from '../src/game/indoorGame';
import { bookCamp, cancelCamp, ownBooking, quoteCamp } from '../src/game/trainingCampGame';
import { campState, indoorState, migrateWinter, ownCampDays, winterWindow } from '../src/game/winterShared';
import { CAMP_FOCUS_ORDER, campCostBase, campOutlook, destinationsFor } from '../src/engine/trainingCamp';
import { CAMP_LODGINGS, lodgingsFor } from '../src/data/campLodgings';
import { campObligation } from '../src/game/trainingCampGame';
import { CAMP_DESTINATIONS } from '../src/data/campDestinations';
import { INDOOR_LAST_WINTER, MASTERS_LAST_WINTER, indoorPhase } from '../src/data/indoorHistory';
import { runIndoorTournament, simIndoorMatch, winnerOf } from '../src/engine/indoor';
import { createIndoorLive, liveResult, playRest } from '../src/engine/indoorLive';
import { DEFAULT_INDOOR_PLAN, playIndoorMatch, type IndoorPlan } from '../src/engine/indoorMatch';
import { finishIndoorShow, indoorWinPts, pendingIndoorShow, tournamentEntrants } from '../src/game/indoorGame';
import { indoorSide, narrate } from '../src/screens/indoor/indoorScript';
import { hashStr, mulberry32 } from '../src/engine/leagues';
import { chooseEventOption } from '../src/game/eventsGame';
import { titlesOf } from '../src/game/clubRecords';
import { mastersBoard, mastersRanking, setMastersScoring, packBoard, unpackBoard } from '../src/game/indoorMasters';
import { HALL_SPEC_TARGET, hallDrillBonus, hallKings, hallRuf, hallSpecialistAt, hallSpecialistBounds, isHallSpecialist, noteHallDrill } from '../src/game/indoorRecords';
import { BLOCKS_BY_ID, blockAvailable } from '../src/engine/weeklyTraining';
import { blockFactorFn } from '../src/game/trainerTeam';
import { sanitizePlan } from '../src/engine/trainingPlan';
import { abroadChecks } from './indoor-abroad-checks';
import { personOf } from '../src/game/person';

let seed = 1991;
Math.random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
function fail(msg: string): never { console.error('FEHLER:', msg); process.exit(1); }
function fresh(): Game {
  return createNewGame({
    managedClubId: 'mgl',
    manager: { name: 'Test', nationality: 'GER', birthYear: 1940, style: 'balanced', background: 'newcomer' } as any,
    difficulty: 'normal' as any, realisticSquads: true, injuriesEnabled: true, speedMs: 300,
  });
}

// 1) Trainingslager-Ziele je Epoche
const ok = (season: 'summer' | 'winter', year: number, rep: number, id: string) =>
  destinationsFor(season, year, rep).find((x) => x.d.id === id)?.status.ok ?? false;
const expect = (cond: boolean, msg: string) => { if (!cond) fail(msg); };
expect(ok('summer', 1975, 50, 'sportschule') && ok('summer', 1975, 50, 'tegernsee'), 'Sportschule/Voralpen 1975 nicht buchbar');
expect(!ok('summer', 1976, 90, 'tirol') && ok('summer', 1977, 50, 'tirol'), 'Österreich-Freischaltung falsch');
expect(!ok('winter', 1979, 90, 'kanaren') && ok('winter', 1980, 50, 'kanaren'), 'Kanaren-Freischaltung falsch');
expect(!ok('winter', 1991, 99, 'tuerkei'), 'Türkei vor 1992');
expect(ok('winter', 1992, 75, 'tuerkei') && !ok('winter', 1992, 60, 'tuerkei') && ok('winter', 1996, 40, 'tuerkei'), 'Türkei-Stufen falsch');
expect(!ok('winter', 1991, 99, 'florida') && ok('winter', 1992, 80, 'florida'), 'Florida-Freischaltung falsch');
expect(!ok('winter', 1983, 99, 'dubai') && ok('winter', 1984, 90, 'dubai') && !ok('winter', 1984, 80, 'dubai'), 'VAE der 80er nur für die Größten');
for (let y = 1975; y <= 2010; y++) expect(!ok('winter', y, 100, 'katar'), `Katar schon ${y}`);
expect(ok('winter', 2011, 90, 'katar') && !ok('winter', 2011, 75, 'katar'), 'Katar 2011 nur für Spitzenvereine');
expect(!ok('winter', 2021, 99, 'katar') && !ok('winter', 2022, 99, 'katar') && ok('winter', 2023, 99, 'katar'), 'Corona-Sperre Katar');
expect(!ok('summer', 2014, 99, 'asien') && ok('summer', 2015, 90, 'asien'), 'Asien-Reise vor 2015');
expect(!ok('summer', 2013, 99, 'usatour') && ok('summer', 2014, 90, 'usatour'), 'USA-Tour vor 2014');
expect(!ok('summer', 1980, 90, 'kanaren') && !ok('winter', 1990, 90, 'tegernsee'), 'Saisonbindung der Ziele falsch');
const unlocked = (y: number) => CAMP_DESTINATIONS.filter((d) => d.seasons.some((s) => ok(s, y, 100, d.id))).map((d) => d.id);
// 1b) Ziele je Epoche (Normalverein, Ansehen 55), Unterkünfte, Wirkung der Wahl
const count = (y: number, rep: number) => CAMP_DESTINATIONS.filter((d) => d.seasons.some((s) => ok(s, y, rep, d.id))).length;
expect(count(1975, 55) >= 12, `1975 zu wenige Ziele (${count(1975, 55)})`);
expect(count(1985, 55) > count(1975, 55) && count(2000, 55) > count(1985, 55), 'Ziele wachsen nicht mit den Epochen');
expect(!CAMP_DESTINATIONS.some((d) => d.region === 'fern' && d.access[0].from < 1984), 'Fernreise vor 1984');
expect(!CAMP_DESTINATIONS.some((d) => d.region === 'sueden' && d.access[0].from < 1980), 'Süden vor 1980');
for (const d of CAMP_DESTINATIONS) {
  expect(!!CAMP_LODGINGS[d.id]?.length, `${d.id}: keine Unterkünfte`);
  for (let y = d.access[0].from; y <= 2040; y++) expect(lodgingsFor(d.id, y).length > 0, `${d.id} ${y}: keine buchbare Unterkunft`);
}
const multi = CAMP_DESTINATIONS.filter((d) => lodgingsFor(d.id, 1975).length >= 2 && d.access[0].from === 1975).length;
expect(multi >= 10, `1975 zu wenige Ziele mit Auswahl an Unterkünften (${multi})`);
{
  const d = CAMP_DESTINATIONS.find((x) => x.id === 'tegernsee')!;
  const [cheap, , lux] = lodgingsFor('tegernsee', 2000);
  const base = { d, season: 'summer' as const, days: 9, tests: 2, year: 2000, rep: 60, start: '2000-07-10' };
  const oc = campOutlook({ ...base, l: cheap, focus: 'kondition' });
  const ot = campOutlook({ ...base, l: cheap, focus: 'taktik' });
  const or = campOutlook({ ...base, l: cheap, focus: 'regeneration' });
  const og = campOutlook({ ...base, l: cheap, focus: 'teamgeist' });
  const oj = campOutlook({ ...base, l: cheap, focus: 'jugend' });
  expect(oc.fitness > ot.fitness && ot.dev > oc.dev, 'Kondition/Taktik ohne Unterschied');
  expect(or.injury < oc.injury && or.heal > 0 && or.campFrische > oc.campFrische, 'Regeneration wirkt nicht');
  expect(og.morale > oc.morale, 'Mannschaftsgeist wirkt nicht');
  expect(oj.devYouth > oj.dev * 2, 'Jugendintegration wirkt nicht');
  const ol = campOutlook({ ...base, l: lux, focus: 'ausgewogen' });
  const oa = campOutlook({ ...base, l: cheap, focus: 'ausgewogen' });
  expect(ol.discipline > oa.discipline && ol.satisfaction > oa.satisfaction, 'Luxus: keine Abwägung Komfort/Disziplin');
  expect(campCostBase(d, lux, 9, 60) > campCostBase(d, cheap, 9, 60) * 1.8, 'Luxus kaum teurer');
  const eng = CAMP_DESTINATIONS.find((x) => x.id === 'engadin')!;
  const oe = campOutlook({ d: eng, l: lodgingsFor('engadin', 2000)[0], focus: 'kondition', season: 'summer', days: 10, tests: 1, year: 2000, rep: 60, start: '2000-07-10' });
  expect(oe.altitudeFitness > 3, 'Höhentraining ohne verzögerte Wirkung');
  const tim = CAMP_DESTINATIONS.find((x) => x.id === 'timmendorf')!;
  const tl = lodgingsFor('timmendorf', 1985)[0];
  const ow = campOutlook({ d: tim, l: tl, focus: 'ausgewogen', season: 'winter', days: 7, tests: 0, year: 1985, rep: 50, start: '1985-01-10' });
  const hen = CAMP_DESTINATIONS.find((x) => x.id === 'hennef')!;
  const oh = campOutlook({ d: hen, l: lodgingsFor('hennef', 1985)[0], focus: 'ausgewogen', season: 'winter', days: 7, tests: 0, year: 1985, rep: 50, start: '1985-01-10' });
  expect(oh.weatherLoss < ow.weatherLoss && oh.fitness > ow.fitness, 'Halle hilft im Winter nicht');
  const wk = campCostBase(CAMP_DESTINATIONS[0], lodgingsFor('sportschule', 1975)[0], 7, 50);
  expect(wk >= 8000 && wk <= 16000, `Sportschule 1975 eine Woche: ${wk}`);
  console.log(`Ziele Ansehen 55: 1975 ${count(1975, 55)} | 1985 ${count(1985, 55)} | 2000 ${count(2000, 55)} | 2020 ${count(2020, 55)}; Sportschule 1975/Woche ${wk} DM; `
    + `Tegernsee Kond/Takt/Reg Fitness ${oc.fitness}/${ot.fitness}/${or.fitness}, Höhe +${oe.altitudeFitness}; Schwerpunkte ${CAMP_FOCUS_ORDER.length}`);
}
console.log(`Ziele (Spitzenverein): 1975 ${unlocked(1975).join('/')} | 1992 ${unlocked(1992).join('/')} | 2011 ${unlocked(2011).join('/')} | 2021 ${unlocked(2021).join('/')}`);

// 2) Hallen-Phasen
expect(indoorPhase(1976) === 'invitational' && indoorPhase(1987) === 'invitational', 'Vorläufer-Phase');
expect(indoorPhase(1988) === 'masters' && indoorPhase(MASTERS_LAST_WINTER) === 'masters', 'Hallenfinal-Phase');
expect(indoorPhase(2002) === 'regional' && indoorPhase(INDOOR_LAST_WINTER) === 'regional', 'Auslauf');
for (let y = INDOOR_LAST_WINTER + 1; y <= 2060; y++) expect(indoorPhase(y) === 'none', `Hallenturniere nach dem Endjahr (${y})`);

// Simulationskern: viele Tore, sinnvolle Platzierung
{
  let goals = 0, games = 0, strongWins = 0;
  for (let i = 0; i < 300; i++) {
    let s = i + 1; const rng = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    const r = runIndoorTournament([{ id: 'a', strength: 80 }, { id: 'b', strength: 70 }, { id: 'c', strength: 68 }, { id: 'd', strength: 66 }, { id: 'e', strength: 64 }, { id: 'f', strength: 60 }], 2, rng);
    if (r.ranking.length !== 6 || new Set(r.ranking).size !== 6) fail('Ranking unvollständig');
    for (const m of r.matches) { goals += m.ga + m.gb; games++; }
    if (r.ranking[0] === 'a') strongWins++;
  }
  const avg = goals / games;
  console.log(`Hallenspiel: Ø ${avg.toFixed(1)} Tore/Spiel, Favorit gewinnt ${Math.round(strongWins / 3)} % der Turniere`);
  expect(avg > 3.5 && avg < 9, 'Torzahl in der Halle unplausibel');
  expect(strongWins > 60 && strongWins < 240, 'Favoritenquote unplausibel');
}

// 3) Hallensaison 1990/91 komplett (Tour + Masters) – Winterablauf direkt über indoorDaily
function runWinter(g: Game, season: string, beforeEachDay?: (d: string) => void): void {
  g.season = season;
  const y0 = Number(season.slice(0, 4));
  let d = `${y0}-10-30`;
  while (d <= `${y0 + 1}-02-10`) {
    g.calendar.currentDate = d;
    beforeEachDay?.(d);
    indoorDaily(g, d);
    d = CalendarEngine.addDays(d, 1);
  }
}
{
  const g = fresh();
  migrateWinter(g);
  const own = g.clubs[g.managedClubId];
  const bal0 = own.finances.balance;
  let decided = false;
  runWinter(g, '1990/91', (d) => {
    const cur = indoorState(g).current;
    if (!cur || decided || !cur.tournaments.length) return;
    decided = true;
    const mine = cur.tournaments.filter((t) => t.own === null);
    if (mine.length < 2) fail(`zu wenige Einladungen 1990/91 (${mine.length})`);
    // Erste Einladung über die Nachricht (Auswahl-Handler), zweite absagen.
    const msg = personOf(g).messages.find((m) => m.eventRef?.type === 'indoor_invite' && m.eventRef.data?.tid === mine[0].id);
    if (!msg) fail('Einladungsnachricht fehlt');
    chooseEventOption(g, msg, 'mix');
    if (mine[0].own !== 'mix') fail('Auswahl in der Nachricht kam nicht an');
    setOwnIndoorDecision(g, mine[1].id, 'decline');
    void d;
  });
  const st = indoorState(g);
  const cur = st.current!;
  expect(cur.phase === 'masters' && cur.winterYear === 1991, 'Phase 1990/91');
  expect(cur.tournaments.length === 16 && cur.tournaments.every((t) => t.done && t.clubIds.length === 6), 'Tour 1990/91 nicht vollständig');
  expect(!!cur.masters?.done && cur.masters.clubIds.length === 8, 'Hallenfinale 1991 nicht gespielt');
  const fin = cur.masters!.result!.matches.find((m) => m.stage === 'F')!;
  const h = st.history.find((x) => x.year === 1991);
  expect(!!h?.mastersWinner && h.mastersWinner === cur.masters!.result!.ranking[0], 'Hallenfinal-Sieger nicht in der Historie');
  expect(titlesOf(g, h!.mastersWinner!).some((t) => t.kind === 'halle'), 'Hallenfinal-Titel fehlt in der Vereinshistorie');
  expect((cur.tour ?? []).length >= 20, 'Tour-Wertung zu klein');
  expect(!cur.tournaments.some((t) => t.result!.ranking.includes(g.managedClubId) && t.own === 'decline'), 'abgesagtes Turnier trotzdem gespielt');
  expect(st.snub >= 0 && own.finances.balance !== bal0, 'keine Buchungen/Verärgerung');
  const injured = Object.values(g.players).filter((p) => p.injury?.description.includes('Halle') || p.injury?.description.includes('Bande')).length;
  console.log(`Halle 1990/91: 16 Turniere, Hallenfinale ${cur.masters!.city}: ${g.clubs[fin.a]?.shortName ?? fin.a} – ${g.clubs[fin.b]?.shortName ?? fin.b} ${fin.ga}:${fin.gb}${fin.pa != null ? ` (${fin.pa}:${fin.pb} n. N.)` : ''}, Sieger ${g.clubs[h!.mastersWinner!]?.name ?? h!.mastersWinner}, abgesagt: ${cur.mastersDeclined?.length ?? 0}, Hallenverletzte ${injured}, eigenes Konto ${Math.round((own.finances.balance - bal0) / 1000)}k, Verärgerung ${st.snub}`);

  // 4) Kein Hallenfußball nach dem Endjahr, Auslauf ohne Masters
  runWinter(g, '2001/02');
  expect(indoorState(g).current!.phase === 'regional' && !indoorState(g).current!.masters, '2002 ohne Hallenfinale');
  runWinter(g, `${INDOOR_LAST_WINTER - 1}/${String(INDOOR_LAST_WINTER % 100).padStart(2, '0')}`);
  expect(indoorState(g).current!.tournaments.length > 0, 'Auslauf-Turniere fehlen');
  for (const s of ['2004/05', '2010/11', '2025/26']) {
    runWinter(g, s);
    const c = indoorState(g).current!;
    // Deutsche Turniere enden 2004; Auslandsturniere (Wien, Genf) laufen bis 2009 (data/indoorAbroad.ts).
    expect(c.phase === 'none' && c.tournaments.length === 0 && !c.masters, `Hallenturniere in ${s}`);
    if (s !== '2004/05') expect(allTournaments(c).length === 0, `Auslandsturniere in ${s}`);
  }
}

// 5) Integration über processDay: Saison 1975/76 (Einladungsturniere) + Trainingslager
{
  const g = fresh();
  const own = g.clubs[g.managedClubId];
  const err = bookCamp(g, 'katar', 'winter', '1975-12-10', 7, 1);
  expect(!!err, 'Katar 1975 buchbar');
  expect(!!quoteCamp(g, 'sportschule', 'summer', '1975-07-03', 7).error, 'Vorlauf von 7 Tagen nicht geprüft');
  const e1 = bookCamp(g, 'tegernsee', 'summer', '1975-07-14', 8, 2);
  if (e1) fail(`Sommerlager nicht buchbar: ${e1}`);
  expect(!!ownBooking(g, 'summer'), 'Buchung fehlt');
  expect(!!bookCamp(g, 'sportschule', 'summer', '1975-07-25', 6, 0), 'zweites Sommerlager erlaubt');
  const fit0 = own.playerIds.reduce((s, id) => s + g.players[id].attributes.fitness, 0);
  let guard = 0;
  let bookedWinter = false;
  while (g.calendar.currentDate < '1976-01-16' && guard++ < 400) { // Winterfenster bis 14.1. (Halle nie neben Pflichtspielen)
    const today = g.calendar.currentDate;
    if (!bookedWinter && today >= '1975-11-10' && indoorState(g).current?.tournaments.length) {
      bookedWinter = true;
      const w = winterWindow(g);
      const cur = indoorState(g).current!;
      const pend = cur.tournaments.find((t) => t.own === null);
      // Winterlager genau über eine offene Einladung legen → Einladung wird abgesagt.
      let start = w.from;
      if (pend) {
        for (let k = 4; k >= 0; k--) {
          const s = CalendarEngine.addDays(pend.date, -k);
          if (s >= w.from && !quoteCamp(g, 'sportschule', 'winter', s, 5).error) { start = s; break; }
        }
      }
      const e2 = bookCamp(g, 'sportschule', 'winter', start, 5, 0);
      if (e2) fail(`Winterlager nicht buchbar: ${e2}`);
      if (pend && pend.own !== 'decline') fail('offene Einladung im Lagerzeitraum nicht abgesagt');
      if (pend) {
        expect(setOwnIndoorDecision(g, pend.id, 'stars').includes('Trainingslager'), 'Zusage trotz Trainingslager möglich');
      }
      expect(ownCampDays(g).size === 5, 'Lagertage falsch');
    }
    processDay(g, HEADLESS_UI);
  }
  const cs = campState(g);
  expect(cs.bookings.filter((b) => b.done).length === 2, `Lager nicht abgeschlossen (${cs.bookings.map((b) => b.id + ':' + b.done).join(',')})`);
  expect(cs.ai.filter((a) => a.clubId).length >= 15, 'KI-Vereine fahren nicht ins Lager');
  expect(cs.ai.every((a) => !a.destId || CAMP_DESTINATIONS.find((d) => d.id === a.destId)!.access[0].from <= 1976), 'KI 1975 mit unzulässigem Ziel');
  expect(cs.ai.every((a) => !a.destId || !!a.lodgingId && !!a.focus), 'KI ohne Unterkunft/Schwerpunkt');
  const cur = indoorState(g).current!;
  expect(cur.phase === 'invitational' && !cur.masters && cur.tournaments.every((t) => t.done), 'Einladungsturniere 1975/76 nicht gespielt');
  expect(indoorState(g).history.some((h) => h.year === 1976), 'Historie 1976 fehlt');
  void fit0;
  // Storno
  const g2 = fresh();
  bookCamp(g2, 'sportschule', 'summer', '1975-07-20', 6, 0);
  const b0 = g2.clubs[g2.managedClubId].finances.balance;
  const txt = cancelCamp(g2, ownBooking(g2, 'summer')!.id);
  expect(txt.includes('erstattet') && g2.clubs[g2.managedClubId].finances.balance > b0, 'Storno ohne Erstattung');
  console.log(`1975/76: ${cur.tournaments.length} Einladungsturniere, Sieger ${cur.tournaments.map((t) => g.clubs[t.result!.ranking[0]]?.shortName ?? t.result!.ranking[0]).join(', ')} | Lager: ${cs.history.map((h) => h.note).join(' | ')} | KI-Ziele ${[...new Set(cs.ai.map((a) => a.destId).filter(Boolean))].join('/')}`);
}
// 6) Sponsor-Pflicht (club.commerce.campObligations) + Migration alter Buchungen
{
  const g = fresh();
  const own = g.clubs[g.managedClubId];
  own.commerce = { ...(own.commerce ?? { cateringMode: 'verpachtung' as any }), campObligations: [{ destId: 'tegernsee', season: g.season, window: 'summer' }] };
  expect(campObligation(g, own, 'summer') === 'tegernsee' && !campObligation(g, own, 'winter'), 'Pflicht nicht erkannt');
  const e = quoteCamp(g, 'sportschule', 'summer', '1975-07-20', 6).error ?? '';
  // Pflicht sperrt nichts (Wunsch Pascal 13.12.2026): anderes Ziel buchbar, die Vertragsstrafe folgt nach dem Fenster.
  expect(!e, `anderes Ziel trotz Pflicht gesperrt (${e})`);
  expect(!destinationsFor('summer', 1975, own.reputation, 'tegernsee').some((x) => x.d.id !== 'tegernsee' && x.status.ok), 'Liste nicht gesperrt');
  const err = bookCamp(g, 'tegernsee', 'summer', '1975-07-20', 6, 1, { lodgingId: 'seehotel', focus: 'teamgeist' });
  expect(!err, `Pflichtziel nicht buchbar: ${err}`);
  const b = ownBooking(g, 'summer')!;
  expect(b.lodgingId === 'seehotel' && b.focus === 'teamgeist', 'Unterkunft/Schwerpunkt nicht gespeichert');
  // Pflicht mit hoher Ansehensgrenze (Katar 2011 nur ≥ 82) gilt auch für kleine Vereine.
  expect(destinationsFor('winter', 2012, 40, 'katar').find((x) => x.d.id === 'katar')!.status.ok, 'Pflichtziel an Ansehen gescheitert');
  // KI hält sich an Pflichten.
  const ai = Object.values(g.clubs).filter((c) => c.id !== g.managedClubId).slice(0, 5);
  for (const c of ai) c.commerce = { ...(c.commerce ?? { cateringMode: 'verpachtung' as any }), campObligations: [{ destId: 'harz', season: g.season, window: 'summer' }] };
  let guard = 0;
  while (g.calendar.currentDate < '1975-07-25' && guard++ < 60) processDay(g, HEADLESS_UI);
  const cs = campState(g);
  for (const c of ai) {
    const a = cs.ai.find((x) => x.clubId === c.id && x.season === 'summer');
    if (a) expect(a.destId === 'harz', `KI ${c.shortName} ignoriert Pflicht (${a.destId})`);
  }
  // Migration: Buchung ohne Unterkunft/Schwerpunkt → Standard.
  delete (b as any).lodgingId; delete (b as any).focus;
  migrateWinter(g); migrateWinter(g);
  expect(b.lodgingId === 'gasthof' && b.focus === 'ausgewogen', `Migration falsch (${b.lodgingId}/${b.focus})`);
  console.log(`Sponsor-Pflicht ok: KI ${ai.map((c) => cs.ai.find((x) => x.clubId === c.id && x.season === 'summer')?.destId ?? '-').join('/')}`);
}
// 6) Hallen-Show: Textmodus mit gleicher Verteilung, Entscheidungen wirken, Live-Ablauf verbucht wie im Hintergrund
{
  const A = { id: 'a', strength: 72 }, B = { id: 'b', strength: 66 };
  const side = (e: typeof A) => ({ ...e, keeper: 'Torwart', field: [{ name: 'Eins', w: 3 }, { name: 'Zwei', w: 2 }, { name: 'Drei', w: 1 }] });
  const stat = (stage: 'A' | 'F', plan?: IndoorPlan) => {
    let goals = 0, winA = 0, so = 0;
    const N = 6000;
    for (let i = 0; i < N; i++) {
      const rng = mulberry32(hashStr(`st|${stage}|${i}`));
      const m = plan ? playIndoorMatch(side(A), side(B), stage, 0, plan, 1991, rng).match : simIndoorMatch(A, B, stage, rng);
      goals += m.ga + m.gb; if (winnerOf(m) === 'a' || (stage === 'A' && m.ga > m.gb)) winA++; if (m.pa != null) so++;
    }
    return { goals: goals / N, win: winA / N, so: so / N };
  };
  for (const stage of ['A', 'F'] as const) {
    const bg = stat(stage), tx = stat(stage, DEFAULT_INDOOR_PLAN);
    console.log(`Halle ${stage}: Hintergrund Ø ${bg.goals.toFixed(2)} Tore, Sieg ${Math.round(bg.win * 100)} % | Textmodus Ø ${tx.goals.toFixed(2)}, Sieg ${Math.round(tx.win * 100)} %, Neunmeter ${Math.round(tx.so * 100)} %`);
    expect(Math.abs(bg.goals - tx.goals) / bg.goals < 0.04, `Textmodus ändert die Torzahl (${stage})`);
    expect(Math.abs(bg.win - tx.win) < 0.03, `Textmodus ändert die Siegquote (${stage})`);
  }
  const off = stat('A', { ...DEFAULT_INDOOR_PLAN, style: 'offensiv' }), def = stat('A', { ...DEFAULT_INDOOR_PLAN, style: 'defensiv' });
  const blk = stat('A', { ...DEFAULT_INDOOR_PLAN, block: true }), base = stat('A', DEFAULT_INDOOR_PLAN);
  expect(off.goals > base.goals + 0.4 && def.goals < base.goals - 0.4, 'Ausrichtung wirkt nicht auf die Torzahl');
  expect(blk.win > base.win, 'Stammfünf bringt keinen Vorteil');
  // Torwart raus: nur ab 1988 und bei Rückstand – mehr Tore in der Schlussminute.
  let koGoals = 0, koOut = 0, early = 0;
  for (let i = 0; i < 3000; i++) {
    const p = playIndoorMatch(side(B), side(A), 'A', 0, { ...DEFAULT_INDOOR_PLAN, keeperOut: true }, 1991, mulberry32(i + 7));
    if (p.events.some((e) => e.kind === 'keeper_out')) { koOut++; koGoals += p.events.filter((e) => e.kind === 'goal' && e.t >= 660).length; }
    if (playIndoorMatch(side(B), side(A), 'A', 0, { ...DEFAULT_INDOOR_PLAN, keeperOut: true }, 1980, mulberry32(i + 7)).events.some((e) => e.kind === 'keeper_out')) early++;
  }
  expect(koOut > 200 && early === 0, `Torwart raus falsch (ab 1988: ${koOut}, 1980: ${early})`);
  console.log(`Torwart raus: ${koOut} Spiele, Ø ${(koGoals / koOut).toFixed(2)} Tore in der Schlussminute`);
  // Kommentar: 8–15 Zeilen im Mittel, Neunmeterschießen mit Schützen.
  const g0 = fresh();
  let lines = 0, n = 0, soLines = 0;
  for (let i = 0; i < 300; i++) {
    const stage = i % 3 ? 'A' : 'SF';
    const p = playIndoorMatch(side(A), side(B), stage, 0, DEFAULT_INDOOR_PLAN, 1991, mulberry32(i));
    const l = narrate(g0, p, 0, { hall: 'Westfalenhalle', city: 'Dortmund', year: 1991, seed: `n${i}` });
    if (l.some((x) => !x.text.trim() || /[{}#]/.test(x.text))) fail(`Tickerzeile kaputt: ${l.map((x) => x.text).join(' | ')}`);
    lines += l.length; n++; soLines += l.filter((x) => x.ev.kind === 'so_shot').length;
  }
  console.log(`Hallen-Ticker: Ø ${(lines / n).toFixed(1)} Zeilen je Spiel, ${soLines} Neunmeter-Zeilen`);
  expect(lines / n >= 8 && lines / n <= 16, 'Ticker zu kurz/zu lang');
  expect(soLines > 0, 'Neunmeterschießen ohne Zeilen');

  // Live-Ablauf in der Saison 1990/91: jedes eigene Turnier als Show, eines bleibt offen (Laden) → Hintergrund.
  const g = fresh();
  migrateWinter(g);
  g.season = '1990/91';
  let shows = 0, skipped = 0;
  for (let d = '1990-10-30'; d <= '1991-01-20'; d = CalendarEngine.addDays(d, 1)) {
    g.calendar.currentDate = d;
    const waiting = indoorDaily(g, d, () => true);
    const t = pendingIndoorShow(g);
    if (!waiting || !t) continue;
    if (shows === 1 && !skipped) { skipped++; continue; } // Show bleibt offen → nächster Tag spielt im Hintergrund
    shows++;
    const { entrants, squads } = tournamentEntrants(g, t);
    const live = createIndoorLive(entrants, indoorWinPts(g), `${g.season}|${t.id}|live`);
    const again = createIndoorLive(entrants, indoorWinPts(g), `${g.season}|${t.id}|live`);
    expect(JSON.stringify(live.groups) === JSON.stringify(again.groups), 'Live-Gruppen nicht reproduzierbar');
    const mid = g.managedClubId;
    playRest(live, (s) => (s.a === mid || s.b === mid
      ? playIndoorMatch(indoorSide(s.a!, live.strength[s.a!], squads.get(s.a!)), indoorSide(s.b!, live.strength[s.b!], squads.get(s.b!)), s.stage, s.a === mid ? 0 : 1, DEFAULT_INDOOR_PLAN, 1991, mulberry32(s.no)).match
      : null));
    const res = liveResult(live);
    expect(res.ranking.length === t.clubIds.length && new Set(res.ranking).size === res.ranking.length, 'Live-Endstand unvollständig');
    const want = new Map<string, number>();
    // Torschützen mit vollem Datensatz (Weltpool-Gäste sammeln keinen Hallenruf).
    for (const m of res.matches) for (const side of [0, 1] as const) for (const id of m.sc?.[side] ?? []) if (g.players[id]) want.set(id, (want.get(id) ?? 0) + 1);
    expect(want.size > 0 || !res.matches.some((m) => (m.a === mid && m.ga > 0) || (m.b === mid && m.gb > 0)), 'Textmodus ohne Torschützen');
    const before = new Map([...want.keys()].map((id) => [id, indoorState(g).rec?.[id]?.g ?? 0]));
    const out = finishIndoorShow(g, t.id, res, 1);
    for (const [id, n] of want) expect((indoorState(g).rec?.[id]?.g ?? 0) - before.get(id)! >= n, 'Torschützen der Show nicht verbucht');
    expect(!!out && t.done && t.result === res && !indoorState(g).current!.live, 'Show nicht verbucht');
    expect(out!.place === res.ranking.indexOf(mid) && out!.frische[1] <= out!.frische[0], 'Siegerehrung falsch');
  }
  const cur = indoorState(g).current!;
  expect(shows >= 2 && skipped === 1, `zu wenige Shows (${shows})`);
  expect(cur.tournaments.every((t) => t.done) && !!cur.masters?.done && !cur.live, 'Winter mit Shows nicht abgeschlossen');
  expect((cur.tour ?? []).some((s) => s.id === g.managedClubId), 'Show-Ergebnisse fehlen in der Tour');
  expect(indoorState(g).history.some((h) => h.year === 1991), 'Historie 1991 fehlt (Shows)');
  console.log(`Hallen-Show 1990/91: ${shows} Turniere live gespielt, 1 offen gebliebenes im Hintergrund nachgeholt, Hallenfinale ${cur.masters!.clubIds.includes(g.managedClubId) ? 'mit' : 'ohne'} dir`);
}
// 7) Masters mit Platzierungspunkten (Option), Hallenruf, Hallentraining
{
  const fields: Record<string, string[]> = {};
  for (const mode of ['schnitt', 'platz'] as const) {
    setMastersScoring(mode);
    const g = fresh();
    migrateWinter(g);
    runWinter(g, '1990/91');
    const cur = indoorState(g).current!;
    fields[mode] = [...cur.masters!.clubIds];
    const r = mastersRanking(cur);
    for (let i = 1; i < r.length; i++) {
      if (mode === 'platz') expect(r[i - 1].pp >= r[i].pp, 'Platzierungspunkte nicht absteigend');
      else expect(r[i - 1].pts / r[i - 1].games >= r[i].pts / r[i].games - 1e-9, 'Schnitt nicht absteigend');
    }
    const b = mastersBoard(g, cur, 1991, (id) => id);
    expect(b.scoring === (mode === 'platz' ? 'place' : 'avg'), 'Wertung fehlt an der Tabelle');
    const back = unpackBoard(packBoard(b)!, 1991);
    expect(back.scoring === b.scoring && (mode === 'schnitt' || back.rows.some((x) => (x.pp ?? 0) > 0)), 'Archiv verliert die Wertung');
    const hist = indoorState(g).history.find((h) => h.year === 1991)!;
    expect(mode === 'platz' ? hist.board?.sc === 'place' : !hist.board?.sc, 'Archiv-Markierung falsch');
    // Hallenruf: alle Tore der Vereine mit vollem Kader sind verbucht.
    const rec = indoorState(g).rec ?? {};
    let goals = 0;
    for (const t of [...cur.tournaments, ...(cur.abroad ?? []), cur.masters!]) for (const m of t.result!.matches) {
      if (g.clubs[m.a] && !m.a.startsWith('eu_')) goals += m.ga;
      if (g.clubs[m.b] && !m.b.startsWith('eu_')) goals += m.gb;
      expect(!m.sc, 'Torschützen nicht aus dem Ergebnis entfernt');
    }
    const credited = Object.values(rec).reduce((n, x) => n + x.g, 0);
    expect(credited === goals, `Hallentore ${credited} statt ${goals} verbucht`);
    const champ = cur.masters!.result!.ranking[0];
    expect(!g.clubs[champ] || Object.values(rec).some((x) => x.m > 0 && x.c === champ), 'Hallenfinal-Sieg fehlt im Hallenruf');
    const top = hallKings(g, 'ruf', 3);
    console.log(`Hallenfinale ${mode}: Feld ${fields[mode].map((id) => g.clubs[id]?.shortName ?? id).join(', ')} | Hallenruf: ${Object.keys(rec).length} Spieler, ${credited} Tore, beste ${top.map((k) => `${k.r.n} ${k.ruf}`).join(' / ')}`);
  }
  setMastersScoring(undefined);
  expect(fields.schnitt.join() !== fields.platz.join() || fields.schnitt.length === 8, 'Hallenfinal-Feld fehlt');
  console.log(`Hallenfinal-Feld unterscheidet sich in ${fields.platz.filter((id) => !fields.schnitt.includes(id)).length} Vereinen`);

  // Hallenruf über viele Winter (gleicher Kader, 1988/89–1997/98): wie viele werden Spezialisten?
  const g = fresh();
  migrateWinter(g);
  for (let y = 1988; y <= 1997; y++) {
    runWinter(g, `${y}/${String((y + 1) % 100).padStart(2, '0')}`);
    if (y === 1990 || y === 1993 || y === 1997) {
      const all = Object.values(indoorState(g).rec ?? {});
      const at = hallSpecialistAt(g), [lo, hi] = hallSpecialistBounds(y + 1);
      const ents = Object.entries(indoorState(g).rec ?? {});
      const spec = ents.filter(([id]) => isHallSpecialist(g, id)).length;
      const active = ents.filter(([id]) => g.players[id] && isHallSpecialist(g, id)).length;
      const rufs = all.map(hallRuf).sort((a, b) => b - a);
      console.log(`Hallenruf nach ${y - 1987} Wintern: ${all.length} Spieler, Schwelle ${at} (Grenzen ${lo}–${hi}), Spezialisten ${spec} (${Math.round((spec / all.length) * 100)} %, aktiv ${active}), Top ${rufs.slice(0, 5).join('/')}, Median ${rufs[Math.floor(rufs.length / 2)]}`);
      expect(at >= lo && at <= hi, 'Schwelle außerhalb der Grenzen der Epoche');
      expect(at === lo || at === hi || active >= HALL_SPEC_TARGET, 'Schwelle schneidet zu viele Spieler ab');
      if (y === 1990) expect(spec <= all.length * 0.06, 'nach drei Wintern zu viele Spezialisten');
      if (y === 1997) expect(spec >= 5, 'nach zehn Wintern kaum Spezialisten');
    }
  }

  // Schwelle je Epoche: früh niedrig, Masters-Zeit am höchsten, danach wieder tiefer; nach 2004 eingefroren.
  for (let y = 1976; y <= 2010; y++) {
    const [lo, hi] = hallSpecialistBounds(y);
    expect(lo > 0 && lo <= hi, `Grenzen der Spezialisten-Schwelle ${y} falsch`);
  }
  expect(hallSpecialistBounds(1976)[1] < hallSpecialistBounds(1995)[0] && hallSpecialistBounds(2004)[0] < hallSpecialistBounds(1995)[0], 'Schwelle nicht epochenabhängig');
  expect(hallSpecialistBounds(2010).join() === hallSpecialistBounds(2004).join(), 'Schwelle nach 2004 nicht eingefroren');
  // Hallentraining: Freischaltung, Saison, Bonus, Ersatz nach 2004.
  const hb = BLOCKS_BY_ID.halle;
  expect(!!hb && !blockAvailable(hb, 1975) && blockAvailable(hb, 1976) && blockAvailable(hb, 2004) && !blockAvailable(hb, 2005), 'Hallentraining-Epoche falsch');
  const g2 = fresh();
  g2.calendar.currentDate = '1990-12-03';
  const fOn = blockFactorFn(g2)(hb), tOn = blockFactorFn(g2)(BLOCKS_BY_ID.technik);
  g2.calendar.currentDate = '1990-09-03';
  const fOff = blockFactorFn(g2)(hb);
  expect(Math.abs(fOff - fOn / 2) < 1e-9 && Math.abs(fOn - tOn) < 1e-9, 'Hallentraining außerhalb der Hallenzeit nicht halbiert');
  noteHallDrill(g2, '1990-09-10', 2);
  expect(hallDrillBonus(g2, '1990-09-12') === 0, 'Hallenform außerhalb der Hallenzeit');
  noteHallDrill(g2, '1990-12-03', 2); noteHallDrill(g2, '1990-12-05', 1);
  expect(hallDrillBonus(g2, '1990-12-08') === 1.5 && hallDrillBonus(g2, '1990-12-30') === 0, 'Hallenform falsch berechnet');
  noteHallDrill(g2, '1990-12-06', 3);
  expect(hallDrillBonus(g2, '1990-12-08') === 2, 'Hallenform-Obergrenze');
  const plan = { days: Array.from({ length: 7 }, () => ({ slot1: 'halle', slot2: null, extra: null })) };
  expect(sanitizePlan(plan as any, 2005).days.every((d) => d.slot1 === 'technik'), 'Hallentraining nach 2004 nicht ersetzt');
  console.log(`Hallentraining: Faktor Hallenzeit ${fOn.toFixed(2)}, sonst ${fOff.toFixed(2)}, Bonus max +2`);
}
// 8) Auslandsgäste + Hallenturniere im Ausland (tests/indoor-abroad-checks.ts)
abroadChecks(fresh, runWinter, expect);
console.log('Winter-Test OK');
