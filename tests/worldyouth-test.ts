// Jugend der Weltvereine ohne UI (game/worldYouth.ts, youthScouting.ts, talentTransfer.ts)
//   Jahrgang/Größen, Alterung, Aufrücken, Speichergröße, Determinismus, Migration alter Stände,
//   Jugend-Sichtung, Talente am Verhandlungstisch, Minderjährigenschutz.
import { readFileSync } from 'node:fs';
import { decompressFromUTF16 } from 'lz-string';
import { createNewGame } from '../src/game/newGame';
import { processDay, HEADLESS_UI } from '../src/game/day';
import { findOwnMatchDue, quickSimOwnMatch } from '../src/game/ownMatch';
import { prepareLoadedGame } from '../src/game/loadMigrations';
import { materializeWorldPlayer, worldClubs, worldEntry, worldPoolSeason, WP_FIELD as W } from '../src/game/worldPool';
import { addWorldYouth, promotedId, worldYouthOf, worldYouthTeam } from '../src/game/worldYouth';
import { busySlots, scoutReport, scoutingOf } from '../src/game/scoutingGame';
import { startYouthTrip, youthRowsOf, youthTripOf, youthTripTerms } from '../src/game/youthScouting';
import { startTalk, talkBlocker } from '../src/game/transferTalks';
import { talentHold } from '../src/engine/clubNegotiation';
import { minTransferAge } from '../src/data/worldYouthRules';
import { poolRows } from '../src/game/playerPool';
import { worldYouthPoolRows } from '../src/game/worldYouth';
import type { Game } from '../src/game/state';
import { youthCarryChecks } from './youthcarry-checks';
import { personOf } from '../src/game/person';

function fail(msg: string): never { console.error('FEHLER:', msg); process.exit(1); }
function ok(c: boolean, msg: string) { if (!c) fail(msg); console.log('  ok', msg); }
const seedRandom = () => { let seed = 7; Math.random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }; };
const mk = (): Game => {
  seedRandom();
  return createNewGame({
    managedClubId: 'muc', manager: { name: 'Test', nationality: 'GER', birthYear: 1940, style: 'balanced', background: 'newcomer' } as any,
    difficulty: 'normal' as any, realisticSquads: true, injuriesEnabled: true, speedMs: 300,
  });
};
const count = (g: Game) => Object.values(g.worldYouth!.c).reduce((s, a) => s + a.length / 3, 0);
const kb = (o: unknown) => Math.round(JSON.stringify(o ?? null).length / 1024);
const nextSeason = (g: Game) => { const y = Number(g.season.slice(0, 4)) + 1; g.season = `${y}/${String(y + 1).slice(2)}`; g.calendar.currentDate = `${y}-07-01`; };

console.log('1. Neues Spiel 1975: Mannschaften, Jahrgänge, Größe');
const g = mk();
const clubs = worldClubs(g);
const ys = g.worldYouth!;
ok(!!ys && Object.keys(ys.c).length === clubs.size, `Jugend bei allen ${clubs.size} Weltvereinen`);
ok(!g.worldPool!.p.some((w) => w[W.youth]), 'keine Jugend-Tupel mehr im Weltkader');
const year = 1975;
let bad = 0; let u19 = 0; let u17 = 0;
for (const [cid, a] of Object.entries(ys.c)) for (let i = 0; i < a.length; i += 3) { const age = year - (a[i + 1] + 1900); if (age < 15 || age > 18) bad++; if (worldYouthTeam(age) === 'U19') u19++; else u17++; void cid; }
ok(bad === 0, `Alter 15–18 (U19 ${u19}, U17 ${u17})`);
const eng = [...clubs.values()].find((c) => c.country === 'England' && c.level === 1)!;
const engY = worldYouthOf(g, eng.id);
ok(engY.length === 22, `${eng.name}: 22 Jugendspieler (1. Liga)`);
const low = [...clubs.values()].find((c) => c.level >= 3);
if (low) ok(worldYouthOf(g, low.id).every((e) => year - e.born >= 17), `${low.name} (Ebene ${low.level}): nur U19`);
const size0 = kb(ys);
console.log(`  Jugendspieler ${count(g)}, worldYouth ${size0} KB JSON, worldPool ${kb(g.worldPool)} KB`);
// Grenze 900 KB: seit den Amateurebenen aller Top-Ligen (PR #591) gibt es deutlich mehr Weltvereine mit Jugend (1975 ≈ 790 KB).
ok(size0 < 900, 'Jugend 1975 < 900 KB');
const top = [...clubs.values()].sort((a, b) => b.strength - a.strength)[0];
// Ältester Jahrgang (U19): rückt bald auf; jüngere können vorher gehen (5 % je Jahr, je nach Zufallsfolge).
const tw = worldYouthOf(g, top.id).filter((e) => year - e.born >= 18).sort((a, b) => b.pot - a.pot)[0];
const ww = worldEntry(g, tw.id)!;
ok(!!ww && ww[W.first].length > 0 && ww[W.club] === top.id, `Tupel-Ansicht ${ww[W.first]} ${ww[W.last]} (${top.name}, ${tw.ov}/${tw.pot})`);
ok(JSON.stringify(worldEntry(g, tw.id)) === JSON.stringify(ww), 'Name/Herkunft fest aus der Nummer');
const rows = poolRows(g).rows.filter((r) => r.id.startsWith('wy'));
ok(rows.length === count(g), `alle im Spielerpool (${rows.length})`);

console.log('2. Saisonwechsel: Alterung, Aufrücken, neuer Jahrgang, Abwerbung');
personOf(g).scouting = { v: 1, jobs: [], reports: { [tw.id]: { k: 0.9, date: '1975-07-01' } } };
let promoted = 0;
const sizes: number[] = [];
for (let s = 0; s < 12; s++) {
  nextSeason(g);
  const before = g.worldPool!.p.length;
  const t0 = performance.now();
  worldPoolSeason(g);
  const dt = performance.now() - t0;
  const y = Number(g.season.slice(0, 4));
  let old = 0, fresh = 0;
  for (const a of Object.values(g.worldYouth!.c)) for (let i = 0; i < a.length; i += 3) { const age = y - (a[i + 1] + 1900); if (age > 18) old++; if (age === 15) fresh++; }
  if (old) fail(`${y}: ${old} Jugendspieler älter als 18`);
  if (fresh < 3000) fail(`${y}: nur ${fresh} im neuen Jahrgang`);
  sizes.push(count(g));
  promoted += Math.max(0, g.worldPool!.p.length - before);
  if (s === 0 || s === 11) console.log(`  ${y}: Jugend ${count(g)}, neuer Jahrgang ${fresh}, Weltkader ${g.worldPool!.p.length}, worldPoolSeason ${dt.toFixed(0)} ms`);
}
ok(Math.max(...sizes) - Math.min(...sizes) < 2500, `Bestand stabil (${Math.min(...sizes)}–${Math.max(...sizes)})`);
const moved = g.worldPool!.p.find((w) => w[W.first] === ww[W.first] && w[W.last] === ww[W.last] && w[W.born] === ww[W.born]);
// Auch möglich: ein KI-Verein der Spielerliga hat ihn gekauft (game/starMarket.ts) – dann ist er ein voller Spieler.
const bought = moved ? undefined : Object.values(g.players).find((p) => p.firstName === ww[W.first] && p.lastName === ww[W.last] && Number(p.dateOfBirth.slice(0, 4)) === ww[W.born]);
ok(!!moved || !!bought, `${ww[W.first]} ${ww[W.last]} ist aufgerückt (${bought ? `gekauft von ${bought.clubId}` : moved?.[W.club] === top.id ? 'eigener Verein' : `jetzt ${moved?.[W.club]}`}, Stärke ${moved?.[W.ov] ?? bought?.overall})`);
ok(!!moved && !!personOf(g).scouting.reports[moved[W.id]] && !personOf(g).scouting.reports[tw.id], 'Scouting-Bericht zieht mit');
const youngPros = g.worldPool!.p.filter((w) => 1987 - w[W.born] <= 21).length;
ok(youngPros > 3000, `junge Profis aus der Jugend (${youngPros} ≤ 21 Jahre)`);
const size12 = kb(g.worldYouth);
console.log(`  nach 12 Saisons: worldYouth ${size12} KB`);
ok(size12 < 950, 'Speicher nach 12 Saisons < 950 KB (wächst kaum über den Start hinaus)');
// Potenzial der Jugend: Spitze je Land plausibel
const best = Object.entries(g.worldYouth!.c).flatMap(([cid, a]) => worldYouthOf(g, cid)).sort((a, b) => b.pot - a.pot);
const n85 = best.filter((e) => e.pot >= 85).length;
console.log(`  Potenzial ≥ 85: ${n85}, ≥ 80: ${best.filter((e) => e.pot >= 80).length}, Spitze ${best[0].pot}`);
ok(n85 > 5 && n85 < 400, 'große Talente selten, aber vorhanden');

console.log('3. Starspieler-Schnittstelle');
const lid = addWorldYouth(g, top.id, { born: 1972, pos: 'MS', ov: 60, pot: 92, first: 'Testo', last: 'Legendo', nat: 'ITA', face: 'mitteleuropa' })!;
const lw = worldEntry(g, lid)!;
ok(lw[W.first] === 'Testo' && lw[W.nat] === 'ITA', 'feste Identität');
for (let s = 0; s < 3 && !promotedId(g, lid); s++) { nextSeason(g); worldPoolSeason(g); }
const pid = promotedId(g, lid);
ok(!!pid && worldEntry(g, pid)?.[W.last] === 'Legendo', `aufgerückt als ${pid}`);

console.log('4. Determinismus');
const a = mk(), b = mk();
ok(JSON.stringify(a.worldYouth) === JSON.stringify(b.worldYouth), 'gleicher Start');
for (let s = 0; s < 2; s++) { nextSeason(a); worldPoolSeason(a); nextSeason(b); worldPoolSeason(b); }
ok(JSON.stringify(a.worldYouth) === JSON.stringify(b.worldYouth) && JSON.stringify(a.worldPool) === JSON.stringify(b.worldPool), 'gleich nach zwei Saisonwechseln');

console.log('5. Migration alter Spielstände');
const txt = readFileSync('tests/fixtures/saves/test-10-jahre_2026-11-10_8b8bbb5.txt', 'utf8');
const old = (JSON.parse(txt.startsWith('LZ1:') ? decompressFromUTF16(txt.slice(4))! : txt) as { game: Game }).game;
ok(!old.worldYouth, 'alter Stand ohne Weltjugend');
const oldYouthWP = (old.worldPool?.p ?? []).filter((w) => w[W.youth]).length;
prepareLoadedGame(old);
ok(!!old.worldYouth && count(old) > 15000, `nach dem Laden: ${count(old)} Jugendspieler, alte Jugend-Tupel bleiben (${oldYouthWP})`);
const again = JSON.stringify(old.worldYouth);
prepareLoadedGame(old);
ok(JSON.stringify(old.worldYouth) === again, 'zweites Laden ändert nichts');

console.log('6. Jugend-Sichtung');
const h = mk();
const hc = worldClubs(h);
const target = [...hc.values()].find((c) => c.country === 'Niederlande' && c.level === 1)!;
const wk = [1, 2, 4, 6, 8].map((w) => youthTripTerms(h, target.id, w));
console.log('  Prognose je Dauer: ' + wk.map((t) => `${t.weeks} Wo. ${t.seen}/${t.players} k=${t.k.toFixed(2)} ${Math.round(t.cost)}`).join(' | '));
ok(wk.every((t, i) => !i || (t.seen >= wk[i - 1].seen && t.k >= wk[i - 1].k && t.cost > wk[i - 1].cost)), 'länger = mehr Spieler, genauer, teurer');
ok(wk[0].seen < wk[0].players && wk[4].seen === wk[4].players, 'eine Woche reicht nicht für alle, acht Wochen schon');
const homeClub = [...hc.values()].find((c) => c.country === 'Deutschland' && c.level === 2)!;
ok(youthTripTerms(h, homeClub.id, 2).seen > youthTripTerms(h, target.id, 2).seen, 'Inland schneller als Ausland');
const day = (x: Game) => { if (!processDay(x, HEADLESS_UI)) { const due = findOwnMatchDue(x); if (due) { quickSimOwnMatch(x, due); processDay(x, HEADLESS_UI); } } };
// Kurzer Auftrag im Inland: Ergebnis = Prognose
const short = youthTripTerms(h, homeClub.id, 1);
ok(!startYouthTrip(h, homeClub.id, 1), `kurze Sichtung bei ${homeClub.name} (Prognose ${short.seen} von ${short.players}, ${short.word})`);
ok(busySlots(h) === 1 && !!youthTripOf(h, homeClub.id), 'belegt einen Platz');
ok(!!startYouthTrip(h, target.id, 4), 'zweite Sichtung ohne freien Scout gesperrt');
for (let i = 0; i < 30 && youthTripOf(h, homeClub.id); i++) day(h);
const hy = youthRowsOf(h, homeClub.id).filter((r) => scoutReport(h, r.id) != null);
ok(hy.length === short.seen && hy.every((r) => Math.abs(scoutReport(h, r.id)! - short.k) < 0.02), `Ergebnis = Prognose: ${hy.length} von ${short.players} Berichten, Kenntnis ${short.k.toFixed(2)}`);
// Lange Sichtung im Ausland
const terms = youthTripTerms(h, target.id, 8);
ok(terms.abroad && terms.days === 56 && terms.seen === 22, `${target.name}: ${terms.days} Tage, ${terms.seen} von ${terms.players} Spielern, Kenntnis ${terms.k.toFixed(2)}`);
const err = startYouthTrip(h, target.id, 8);
ok(!err, `Sichtung gestartet ${err ?? ''}`);
const msgs = personOf(h).messages.length;
for (let i = 0; i < 90 && youthTripOf(h, target.id); i++) day(h);
const yr = youthRowsOf(h, target.id);
const got = yr.filter((r) => scoutReport(h, r.id) != null);
ok(!youthTripOf(h, target.id) && got.length === terms.seen && got.every((r) => Math.abs(scoutReport(h, r.id)! - terms.k) < 0.02), `Ergebnis = Prognose: ${got.length} Berichte (Kenntnis ${terms.k.toFixed(2)})`);
ok(personOf(h).messages.length > msgs && personOf(h).messages.some((m) => m.subject.includes('Jugend-Sichtung')), 'Nachricht bei Rückkehr');
ok((scoutingOf(h).youthLog ?? []).length === 2, 'Sichtungen im Verlauf');
const after = youthTripTerms(h, target.id, 4);
ok(after.known === after.players && !!startYouthTrip(h, target.id, 4), 'vorhandenes Wissen: gut bekannte Jugend wird nicht erneut gesichtet');

console.log('7. Talente am Verhandlungstisch, Minderjährige');
let refused = 0, n = 0, maxF = 1;
for (let i = 0; i < 400; i++) { const t = talentHold(17, 88, 75, `s${i}`); n++; if (t.refuse) refused++; else maxF = Math.max(maxF, t.factor); }
ok(refused / n > 0.5 && refused / n < 0.95 && maxF > 2.5, `Jahrhunderttalent: ${Math.round((refused / n) * 100)} % Nein, sonst bis ×${maxF.toFixed(1)}`);
ok(talentHold(17, 62, 75, 'x').factor === 1 && !talentHold(28, 90, 75, 'x').refuse, 'normale Jugendliche und ältere Spieler unberührt');
ok(minTransferAge('Niederlande', 'Deutschland', 1995) === 16 && minTransferAge('Tuerkei', 'Deutschland', 2005) === 18 && minTransferAge('Polen', 'Deutschland', 2005) === 16 && minTransferAge('Polen', 'Deutschland', 2002) === 18, 'FIFA-Regel 2001/02, EU-Ausnahme mit Beitrittsjahr');
// echte Verhandlung über ein gescoutetes Talent (Sommer 1975: Transferfenster)
const cands = yr.filter((r) => r.age >= 16).sort((x, y) => y.pot - x.pot);
let talks = 0, refusals = 0;
for (const r of cands.slice(0, 8)) {
  const p = materializeWorldPlayer(h, r.id);
  if (!p) fail('Jugendspieler nicht anlegbar');
  const block = talkBlocker(h, p);
  if (block) { console.log(`  gesperrt: ${block}`); continue; }
  const t = startTalk(h, r.id);
  if (typeof t === 'string') { refusals++; if (refusals === 1) console.log(`  ${t}`); if (h.players[r.id]) fail('abgelehnter Weltspieler bleibt angelegt'); continue; }
  talks++;
  if (talks === 1) console.log(`  ${p.fullName} (${p.age}, Pot. ${r.pot}): Forderung ${t.asking} bei Marktwert ${p.contract.transferValue}`);
}
ok(talks + refusals > 0, `Verhandlungen ${talks}, Absagen ${refusals}`);
const kid = cands.length ? yr.find((r) => r.age === 15) : undefined;
if (kid) { const p = materializeWorldPlayer(h, kid.id)!; ok(!!talkBlocker(h, p)?.includes('16'), 'unter 16 kein Vertrag'); }
// Pool-Zeilen bleiben über Tage dieselben (Zwischenspeicher)
const out1: never[] = [], out2: never[] = [];
worldYouthPoolRows(h, hc, 1975, out1 as never); worldYouthPoolRows(h, hc, 1975, out2 as never);
ok(out1.length === out2.length && out1[0] === out2[0], 'Zeilen zwischengespeichert');
youthCarryChecks(mk, ok);
console.log('test:worldyouth grün');
