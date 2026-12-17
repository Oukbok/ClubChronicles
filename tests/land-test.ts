// Funktionstest Gelände-Karte (engine/landMap.ts): 28 Grundstücke, Nachbarschaft,
// feste Karte je Verein und Lage, Kauf nur angrenzend, Aufpreis, Räumung und Rodung,
// Belegung durch Gebäude, Verkauf, Ausgangslage für einen Bestand.
//   node scripts/run-ts.mjs tests/land-test.ts
import {
  HOME, LAND_BY_ID, LAND_KINDS, LAND_PLOTS, LAND_SIDES, PREMIUM, buyPlot, canSell, checkBuy, clearLandCache, clearProgress, emptyLand, fitSite,
  freeOn, grantLand, isAdjacent, landDaily, landDemand, landMapOf, landPrice, orderClearing, ownedParcels, placeOptions, releaseSite, siteParcels, statusOf, usedOn, woodClearCost,
} from '../src/engine/landMap';
import type { GroundsLocation } from '../src/types/grounds';
import { createNewGame } from '../src/game/newGame';
import { ensureClubGrounds } from '../src/game/groundsGame';
import { CAMPUS, buildRentalPlot, buyLandPlot, buyRentalPlot, campusNeed, clearLandWood, clearRentalPlot, ensureLand, landDailyClub, landMapFor, landRentMonthly, plotOffer, sellLandPlot } from '../src/game/landGame';
import { cityChanges, cityDates, cityMapAt, cityNews, clearCityCache } from '../src/engine/landCity';
import { RENT_KINDS, isRentKind, rentBuildOffer, rentBuyOffer, rentOf } from '../src/engine/landRent';
import { plotViews } from '../src/views/club/stadium/plotViews';
import { chooseLot, consumers, isCampus, landSummary, lotName, roomFor, syncSites } from '../src/engine/landSites';
import { GROUNDS_MODULES } from '../src/data/groundsCatalog';
import { BONUSES, activeBonuses, bonusesAt } from '../src/engine/landBonus';
import { demolishRefund } from '../src/engine/grounds';
import { startGroundsBuild } from '../src/game/groundsGame';
import { clubMgmt } from '../src/game/clubMgmt';
const addDaysT = (d: string, n: number) => new Date(Date.parse(d + 'T00:00:00Z') + n * 86400000).toISOString().slice(0, 10);

let fails = 0;
const ok = (cond: unknown, label: string) => { console.log(`${cond ? 'OK  ' : 'FEHL'} ${label}`); if (!cond) fails++; };
const LOCS: GroundsLocation[] = ['innenstadt', 'stadtteil', 'stadtrand'];
const CLUBS = Array.from({ length: 60 }, (_, i) => `club${i}`);

// --- Karte ---
ok(LAND_PLOTS.length === 28, '28 Grundstücke');
ok(LAND_SIDES.every((s) => LAND_PLOTS.filter((p) => p.side === s).length === 7), 'sieben je Seite');
ok(new Set(LAND_PLOTS.map((p) => p.id)).size === 28, 'IDs eindeutig');
ok(LAND_PLOTS.every((p) => p.next.every((n) => n === HOME || LAND_BY_ID[n].next.includes(p.id))), 'Nachbarschaft ist beidseitig');
ok(LAND_PLOTS.every((p) => (p.row === 1) === p.next.includes(HOME)), 'nur die erste Reihe grenzt an das Stammgrundstück');
ok(LAND_PLOTS.filter((p) => p.row === 2).every((p) => p.next.some((n) => n !== HOME && LAND_BY_ID[n].row === 1)), 'jede zweite Reihe hat ein Grundstück davor');
ok(LAND_PLOTS.every((p) => p.next.every((n) => n === HOME || LAND_BY_ID[n].side === p.side)), 'Nachbarn liegen auf derselben Seite');
console.log(`     Fläche gesamt: ${LAND_PLOTS.reduce((a, p) => a + p.size, 0)} Parzellen`);

let fix = true, entry = true, wood = true, west = true, share = 0, n = 0;
for (const loc of LOCS) for (const c of CLUBS) {
  const a = landMapOf(c, loc); clearLandCache(); const b = landMapOf(c, loc);
  if (JSON.stringify(a) !== JSON.stringify(b)) fix = false;
  if (!a.some((p) => p.side === 'south' && p.row === 1 && p.kind === 'brache' && p.saleYear === 1975)) entry = false;
  if (!a.filter((p) => p.side === 'west' && p.row === 2).every((p) => p.kind === 'wald')) wood = false;
  if (!a.some((p) => p.side === 'west' && p.row === 1 && p.saleYear === 1975)) west = false;
  share += a.filter((p) => p.saleYear === 1975).length; n += 28;
}
ok(fix, 'Karte ist je Verein und Lage fest');
ok(entry, 'immer ein Stück Brachland im Süden als Einstieg');
ok(wood, 'zweite Reihe West ist immer Wald');
ok(west, 'im Westen ist immer ein Grundstück der ersten Reihe sofort zu haben');
ok(share / n > 0.55 && share / n < 0.75, `etwa zwei Drittel stehen 1975 zum Verkauf (${Math.round((share / n) * 100)} %)`);
ok(!landMapOf('club1', 'stadtrand').some((p) => p.kind === 'wohnblock'), 'am Stadtrand kein Wohnblock');
ok(landMapOf('club1', 'stadtrand').filter((p) => p.side === 'west').every((p) => p.kind === 'wald'), 'am Stadtrand ist die ganze Westseite Wald');

// --- Preise ---
const map = landMapOf('club7', 'stadtteil');
const st = emptyLand();
const brache = map.find((p) => p.kind === 'brache' && p.row === 1 && p.saleYear === 1975)!;
const p75 = landPrice('stadtteil', st, brache, 1975), p25 = landPrice('stadtteil', st, brache, 2025);
ok(p75 > 0 && p25 > p75 * 3, `Preis steigt mit der Zeit (${p75} → ${p25})`);
ok(landPrice('stadtteil', st, { ...brache, kind: 'haeuser' }, 1975) > p75 * 2, 'Wohnhäuser kosten mehr als das Doppelte von Brachland');
ok(landPrice('stadtteil', st, { ...brache, kind: 'wald' }, 1975) < p75, 'Wald ist günstiger als Brachland');
ok(landPrice('innenstadt', st, brache, 1975) > landPrice('stadtrand', st, brache, 1975), 'Innenstadt teurer als Stadtrand');
ok(landPrice('stadtteil', st, brache, 1975, 1.6) > p75 * 1.5, 'Nachfrage hebt den Preis');
ok(landDemand(10000, 40) === 1 && landDemand(80000, 95) === 1.6, 'Nachfrage 1 bis 1,6');

// --- Kaufen ---
const today = '1975-07-01';
const back = map.find((p) => p.row === 2 && p.saleYear === 1975 && p.kind !== 'wald')!;
ok(!checkBuy(map, 'stadtteil', st, back.id, 1975).ok, 'zweite Reihe ohne Grundstück davor nicht kaufbar');
ok(checkBuy(map, 'stadtteil', st, back.id, 1975, { adjacentOnly: false }).ok, '… ohne die Regel schon');
const c1 = checkBuy(map, 'stadtteil', st, brache.id, 1975);
ok(c1.ok && !c1.premium && c1.price === p75 && c1.days === LAND_KINDS.brache.days, 'Brachland an der Ringstraße kaufbar');
buyPlot(map, st, brache.id, today);
ok(statusOf(st, brache.id, today) === 'clearing' && freeOn(st, brache.id, today) === 0, 'nach dem Kauf läuft die Räumung, noch kein Bauland');
ok(!checkBuy(map, 'stadtteil', st, brache.id, 1975).ok, 'kein zweiter Kauf');
ok(clearProgress(map, st, brache.id, '1975-07-08') === 0.5, 'Räumung zur Hälfte nach sieben Tagen');
ok(landDaily(st, '1975-07-14').length === 0 && landDaily(st, '1975-07-15')[0] === brache.id, 'Räumung endet nach 14 Tagen');
ok(statusOf(st, brache.id, '1975-07-15') === 'ready' && freeOn(st, brache.id, '1975-07-15') === brache.size, 'danach Bauland');
ok(landPrice('stadtteil', st, brache, 1975) > p75, 'jedes weitere Grundstück wird teurer');
const late = map.find((p) => p.saleYear != null && p.saleYear > 1975 && isAdjacent(st, p.id));
if (late) { const c = checkBuy(map, 'stadtteil', st, late.id, 1975); ok(c.ok && c.premium && c.price === landPrice('stadtteil', st, late, 1975) * PREMIUM, 'nicht zum Verkauf stehend: Aufpreis 50 %'); ok(!checkBuy(map, 'stadtteil', st, late.id, late.saleYear!).premium, '… ab dem Verkaufsjahr ohne Aufpreis'); }
const block = LOCS.flatMap((l) => CLUBS.map((c) => [l, landMapOf(c, l)] as const)).find(([, m]) => m.some((p) => p.kind === 'wohnblock' && p.row === 1))!;
const bp = block[1].find((p) => p.kind === 'wohnblock' && p.row === 1)!;
ok(!checkBuy(block[1], block[0], emptyLand(), bp.id, 2000).ok && checkBuy(block[1], block[0], emptyLand(), bp.id, 2000, { cityOk: true }).ok, 'Wohnblock nur mit Zustimmung der Stadt');

// --- Wald ---
const wmap = landMapOf('club7', 'stadtrand'), ws = emptyLand();
const w1 = wmap.find((p) => p.side === 'west' && p.row === 1 && p.saleYear === 1975)!;
buyPlot(wmap, ws, w1.id, today);
ok(statusOf(ws, w1.id, today) === 'wood' && freeOn(ws, w1.id, today) === 0, 'gekaufter Wald steht, kein Bauland');
ok(woodClearCost('stadtrand', w1, 1975) > 0 && woodClearCost('stadtrand', w1, 1975) < landPrice('stadtrand', emptyLand(), w1, 1975), 'Rodung kostet weniger als der Kauf');
ok(orderClearing(ws, w1.id, today) && !orderClearing(ws, w1.id, today), 'Rodung einmal beauftragen');
ok(statusOf(ws, w1.id, '1975-08-01') === 'clearing', 'Rodung läuft');
landDaily(ws, '1975-08-15');
ok(statusOf(ws, w1.id, '1975-08-15') === 'ready' && freeOn(ws, w1.id, '1975-08-15') === w1.size, 'nach 45 Tagen gerodet und Bauland');

// --- Gebäude ---
const day = '1975-09-01';
ok(fitSite(ws, 'trainingCenter', 2, day, 'west') === 0 && siteParcels(ws, 'trainingCenter') === 2, 'Trainingsgelände Stufe 1 passt auf das gerodete Stück');
ok(statusOf(ws, w1.id, day) === 'built', 'Grundstück ist bebaut');
const miss = fitSite(ws, 'trainingCenter', 6, day, 'west');
ok(miss === 6 - 2 && siteParcels(ws, 'trainingCenter') === 2, `Ausbau auf Stufe 5 braucht mehr Land (es fehlen ${miss})`);
const nb = LAND_BY_ID[w1.id].next.filter((x) => x !== HOME).map((id) => wmap.find((p) => p.id === id)!).sort((a, b) => b.size - a.size)[0];
ok(checkBuy(wmap, 'stadtrand', ws, nb.id, 1975).price > 0, 'Nachbarstück hat einen Preis');
buyPlot(wmap, ws, nb.id, day); if (nb.kind === 'wald') orderClearing(ws, nb.id, day);
landDaily(ws, '1976-06-01');
ok(fitSite(ws, 'trainingCenter', 6, '1976-06-01', 'west') === 0 && siteParcels(ws, 'trainingCenter') === 6, 'mit dem Nachbarstück wächst das Trainingsgelände zusammenhängend');
ok(Object.keys(ws.sites.trainingCenter).length === 2, '… über zwei Grundstücke');
ok(usedOn(ws, w1.id) + usedOn(ws, nb.id) === 6 && usedOn(ws, w1.id) <= w1.size && usedOn(ws, nb.id) <= nb.size, 'kein Grundstück überbelegt');
ok(!canSell(ws, w1.id), 'bebautes Grundstück nicht verkäuflich');
ok(placeOptions(ws, 1, '1976-06-01').length > 0 === (freeOn(ws, w1.id, '1976-06-01') + freeOn(ws, nb.id, '1976-06-01') > 0), 'Rest bleibt für ein kleines Gebäude nutzbar');
releaseSite(ws, 'trainingCenter', 2);
ok(siteParcels(ws, 'trainingCenter') === 2, 'Rückbau gibt Parzellen frei');
releaseSite(ws, 'trainingCenter');
ok(!ws.sites.trainingCenter && statusOf(ws, w1.id, '1976-06-01') === 'ready', 'Abriss macht das Grundstück frei');
if (nb.row === 2) ok(!canSell(ws, w1.id) && canSell(ws, nb.id), 'erste Reihe bleibt, solange die zweite nur über sie erreichbar ist');
else ok(canSell(ws, w1.id) && canSell(ws, nb.id), 'leere Grundstücke der ersten Reihe sind verkäuflich');

// --- Ausgangslage / Übernahme ---
const NEEDS = [{ key: 'trainingCenter', parcels: 6, prefer: 'west' as const }, { key: 'youthAcademy', parcels: 3, prefer: 'west' as const }, { key: 'nlz', parcels: 3 }, { key: 'parking', parcels: 4, prefer: 'south' as const }, { key: 'medical', parcels: 1 }, { key: 'rehaCenter', parcels: 1 }, { key: 'museum', parcels: 1 }, { key: 'hotel', parcels: 2 }];
let all = true, over = true, conn = true, idem = true, maxOwned = 0;
for (const loc of LOCS) for (const c of CLUBS) {
  const m = landMapOf(c, loc);
  const g = grantLand(m, NEEDS, '2025-07-01', [{ kind: 'brache', size: 2 }, { kind: 'haeuser', size: 4 }]);
  if (!NEEDS.every((x) => siteParcels(g, x.key) === x.parcels)) all = false;
  if (!Object.keys(g.plots).every((id) => usedOn(g, id) <= LAND_BY_ID[id].size && statusOf(g, id, '2025-07-01') !== 'clearing')) over = false;
  const reach = new Set(Object.keys(g.plots).filter((id) => LAND_BY_ID[id].row === 1));
  for (let k = 0; k < 4; k++) for (const id of Object.keys(g.plots)) if (LAND_BY_ID[id].next.some((x) => reach.has(x))) reach.add(id);
  if (reach.size !== Object.keys(g.plots).length) conn = false;
  if (JSON.stringify(g) !== JSON.stringify(grantLand(m, NEEDS, '2025-07-01', [{ kind: 'brache', size: 2 }, { kind: 'haeuser', size: 4 }]))) idem = false;
  maxOwned = Math.max(maxOwned, ownedParcels(g));
}
ok(all, 'Bestand eines Spitzenvereins findet bei jedem Verein und jeder Lage Platz');
ok(over, 'dabei ist kein Grundstück überbelegt und alles sofort Bauland');
ok(conn, 'das Land hängt zusammen');
ok(idem, 'Übernahme ist fest (zweimal gleich)');
console.log(`     größter Besitz nach Übernahme: ${maxOwned} Parzellen`);
const small = grantLand(landMapOf('club3', 'stadtteil'), [{ key: 'trainingCenter', parcels: 2, prefer: 'west' }, { key: 'youthAcademy', parcels: 1, prefer: 'west' }], '1975-07-01');
ok(Object.keys(small.plots).length === 1 && LAND_BY_ID[Object.keys(small.plots)[0]].side === 'west', '1975: ein Stück im Westen reicht für Training und Jugend');

// --- Spielablauf (game/landGame.ts) ---
{
  const g = createNewGame({ managedClubId: 'mgl', manager: { name: 'Test', nationality: 'GER', birthYear: 1950, style: 'balanced', background: 'newcomer' } as any, difficulty: 'normal' as any, realisticSquads: true, injuriesEnabled: true, speedMs: 300 });
  delete clubMgmt(g).budget;
  const me = g.clubs[g.managedClubId], d0 = g.calendar.currentDate;
  const gr = ensureClubGrounds(me, d0);
  me.finances.balance = 50_000_000;
  const gm = landMapFor(me, gr), area0 = gr.area, bal0 = me.finances.balance;
  const first = gm.find((p) => p.row === 1 && p.kind === 'brache' && p.saleYear === 1975)!;
  const off = plotOffer(me, gr, first.id, d0)!;
  ok(off.ok && off.price > 0, 'Spiel: Brachland an der Ringstraße wird angeboten');
  const r = buyLandPlot(g, first.id);
  ok(r.ok && me.finances.balance === bal0 - off.price && gr.land?.plots[first.id], 'Spiel: Kauf bucht den Preis und trägt das Grundstück ein');
  ok(gr.area === area0, 'Spiel: während der Räumung wächst die Fläche noch nicht');
  ok(!buyLandPlot(g, first.id).ok, 'Spiel: kein zweiter Kauf');
  ok(!plotOffer(me, gr, first.id, d0)!.sellable, 'Spiel: während der Räumung nicht verkäuflich');
  const d1 = addDaysT(d0, 14);
  ok(landDailyClub(me, gr, addDaysT(d0, 13)).length === 0 && landDailyClub(me, gr, d1).length === 1 && gr.area === area0 + first.size, 'Spiel: nach der Räumung wächst die Fläche um die Größe');
  ok(landDailyClub(me, gr, addDaysT(d0, 15)).length === 0 && gr.area === area0 + first.size, 'Spiel: Fläche wird nur einmal gezählt');
  const copy = JSON.parse(JSON.stringify(gr.land));
  ok(JSON.stringify(copy) === JSON.stringify(gr.land), 'Spiel: Besitz übersteht Speichern und Laden');
  const wd = gm.find((p) => p.kind === 'wald' && p.row === 1 && p.saleYear === 1975);
  if (wd) {
    g.calendar.currentDate = d1;
    ok(buyLandPlot(g, wd.id).ok && gr.area === area0 + first.size, 'Spiel: Wald gekauft, noch kein Bauland');
    ok(clearLandWood(g, wd.id).ok && !clearLandWood(g, wd.id).ok, 'Spiel: Rodung einmal beauftragt');
    landDailyClub(me, gr, addDaysT(d1, 45));
    ok(gr.area === area0 + first.size + wd.size, 'Spiel: nach der Rodung zählt der Wald als Bauland');
    g.calendar.currentDate = addDaysT(d1, 45);
    const b = me.finances.balance, so = plotOffer(me, gr, wd.id, g.calendar.currentDate)!;
    ok(so.sellable && sellLandPlot(g, wd.id).ok && me.finances.balance === b + so.sellPrice && gr.area === area0 + first.size && !gr.land!.plots[wd.id], 'Spiel: Verkauf bringt Geld und nimmt die Fläche zurück');
  }
  // Einrichtungen auf dem Gelände
  const areaB = gr.area, landB = Object.keys(gr.land!.plots).length;
  ensureLand(me, gr, g.calendar.currentDate);
  ok(gr.land!.granted && CAMPUS.every((c) => siteParcels(gr.land!, c.key) === campusNeed(me, c.key)), 'Spiel: jede Einrichtung steht mit ihrer Fläche auf dem Gelände');
  ok(gr.area >= areaB && gr.area === landSummary(me, gr).home + landSummary(me, gr).lots, 'Spiel: nach der Zuteilung ist die Fläche die Summe aus Vorplatz und Grundstücken, nichts geht verloren');
  const snap = JSON.stringify(gr.land);
  ensureLand(me, gr, g.calendar.currentDate);
  ok(snap === JSON.stringify(gr.land), 'Spiel: Zuteilung ist idempotent');
  const fixedId = Object.keys(gr.land!.plots).find((x) => gr.land!.plots[x].fixed);
  ok(Object.keys(gr.land!.plots).length >= landB && (!fixedId || !plotOffer(me, gr, fixedId, g.calendar.currentDate)!.sellable), 'Spiel: zugeteiltes Stammland ist nicht verkäuflich');
  (me.infrastructure as any).trainingCenter = 5;
  ensureLand(me, gr, g.calendar.currentDate);
  ok(siteParcels(gr.land!, 'trainingCenter') <= campusNeed(me, 'trainingCenter') && Object.keys(gr.land!.plots).every((x) => usedOn(gr.land!, x) <= LAND_BY_ID[x].size), 'Spiel: Ausbau wächst nur auf eigenem Bauland, nichts überbelegt');
  me.finances.balance = 0;
  const other = gm.find((p) => p.row === 1 && p.id !== first.id && p.saleYear === 1975 && !gr.land!.plots[p.id])!;
  ok(!buyLandPlot(g, other.id).ok, 'Spiel: ohne Geld kein Kauf');
}

// --- Eine Flächenrechnung (engine/landSites.ts): Vorplatz + Grundstücke, Bauen auf der gewählten Parzelle ---
{
  const g = createNewGame({ managedClubId: 'mgl', manager: { name: 'Test', nationality: 'GER', birthYear: 1950, style: 'balanced', background: 'newcomer' } } as any);
  g.calendar.currentDate = '2010-07-01';
  const me = g.clubs[g.managedClubId], today = g.calendar.currentDate;
  const gr = ensureClubGrounds(me, today);
  const used0 = consumers(me, gr).reduce((x, c) => x + c.need, 0), area0 = gr.area;
  const st = ensureLand(me, gr, today);
  const sum = landSummary(me, gr);
  ok(st.home != null && sum.home >= sum.homeUsed, 'Rechnung: Vorplatz fasst, was auf ihm steht');
  ok(sum.homeUsed + sum.lotsUsed + sum.waiting === used0, 'Rechnung: jeder Bedarf steht genau an einem Ort');
  ok(gr.area === sum.home + sum.lots && gr.area >= area0, 'Rechnung: Gesamtfläche = Vorplatz + Grundstücke, niemand verliert Fläche');
  ok(sum.free === (sum.home - sum.homeUsed) + (sum.lots - sum.lotsUsed), 'Rechnung: frei = freie Parzellen auf Vorplatz und Grundstücken');
  ensureLand(me, gr, today);
  ok(JSON.stringify(landSummary(me, gr)) === JSON.stringify(sum), 'Rechnung: wiederholtes Abgleichen ändert nichts');
  // Vorplatz voll machen: Museum passt dann nur noch auf ein Grundstück
  st.home = landSummary(me, gr).homeUsed;
  syncSites(me, gr);
  delete gr.modules.museum; gr.projects = [];
  syncSites(me, gr);
  st.home = landSummary(me, gr).homeUsed;
  me.finances.balance = 5e9; delete clubMgmt(g).budget;
  const freeLot = Object.keys(st.plots).find((id) => freeOn(st, id, today) > 0);
  let lot = freeLot;
  if (!lot) {
    const gm = landMapFor(me, gr), p = gm.find((x) => x.row === 1 && !st.plots[x.id] && x.kind !== 'wald' && x.saleYear != null)!;
    st.plots[p.id] = { since: today }; lot = p.id; syncSites(me, gr);
  }
  const before = landSummary(me, gr);
  ok(before.lots - before.lotsUsed > 0, 'Bauen: es gibt eine freie Parzelle auf einem Grundstück');
  ok(roomFor(me, gr, 'museum', 1).ok && !roomFor(me, gr, 'museum', 1).home, 'Bauen: voller Vorplatz weicht auf ein eigenes Grundstück aus (Fehler „keine Fläche frei“)');
  chooseLot(lot!);
  const r = startGroundsBuild(g, 'museum');
  chooseLot(null);
  ok(r.ok, `Bauen: Museum auf der gewählten Parzelle startet (${r.text})`);
  ok(siteParcels(st, 'museum') === 1 && st.sites.museum[lot!] === 1, 'Bauen: Museum steht auf dem gewählten Grundstück');
  ok(lotName(gr, lot!, 'Wald', statusOf(st, lot!, today)) !== 'Wald', `Name: bebautes Grundstück heißt nach dem Gebäude (${lotName(gr, lot!, 'Wald', statusOf(st, lot!, today))})`);
  const after = landSummary(me, gr);
  ok(after.lotsUsed === before.lotsUsed + 1 && after.homeUsed === before.homeUsed, 'Bauen: genau eine Parzelle mehr belegt, Vorplatz unverändert');
  gr.projects = []; syncSites(me, gr);
  ok(siteParcels(st, 'museum') === 0, 'Abbruch: ohne Bauvorhaben wird die Parzelle wieder frei');
  st.home = 0; syncSites(me, gr);
  const none = roomFor(me, gr, 'parking', 99);
  ok(!none.ok && /Grundstück/.test(none.reason ?? ''), 'Meldung: ohne Platz nennt der Grund, was fehlt');
}

// --- Die Stadt entwickelt sich (engine/landCity.ts) ---
{
  let fixC = true, waldC = true, entryC = true, total = 0, withC = 0, order = true;
  for (const loc of LOCS) for (const c of CLUBS) {
    const a = cityChanges(c, loc); clearCityCache(); const b = cityChanges(c, loc);
    if (JSON.stringify(a) !== JSON.stringify(b)) fixC = false;
    const base = landMapOf(c, loc);
    if (a.some((x) => base.find((p) => p.id === x.plot)!.kind === 'wald')) waldC = false;
    const entries = base.filter((p) => (p.id === 's1b' || p.id === 's1c') && p.kind === 'brache' && p.saleYear === 1975);
    if (!entries.some((p) => !a.some((x) => x.plot === p.id) && cityMapAt(c, loc, '2045-01-01').find((q) => q.id === p.id)!.kind === 'brache')) entryC = false;
    for (const id of new Set(a.map((x) => x.plot))) { const xs = a.filter((x) => x.plot === id); if (xs.some((x, i) => i > 0 && x.year <= xs[i - 1].year)) order = false; }
    total += 28; withC += new Set(a.map((x) => x.plot)).size;
  }
  ok(fixC, 'Stadt: Entwicklung je Verein und Lage fest');
  ok(waldC, 'Stadt: Wald bleibt Wald');
  ok(entryC, 'Stadt: das Einstiegs-Brachland bleibt');
  ok(order, 'Stadt: mehrere Änderungen eines Grundstücks nacheinander');
  ok(withC / total > 0.15 && withC / total < 0.5, `Stadt: ein Teil der Grundstücke wandelt sich (${Math.round((withC / total) * 100)} %)`);
  // Termine: Ankündigung → Baustelle (nicht zu kaufen) → fertig
  let ch: ReturnType<typeof cityChanges>[number] | undefined, club = '';
  for (const c of CLUBS) { ch = cityChanges(c, 'stadtteil').find((x) => x.from === 'brache' && x.to !== 'brache'); if (ch) { club = c; break; } }
  ok(!!ch, 'Stadt: Brachland wird irgendwann bebaut');
  if (ch) {
    const d = cityDates(ch.year), at = (day: string) => cityMapAt(club, 'stadtteil', day).find((p) => p.id === ch!.plot)!;
    ok(!at(addDaysT(d.announce, -1)).plan && at(d.announce).plan?.to === ch.to && at(d.announce).kind === 'brache', 'Stadt: Ankündigung im März des Vorjahres, Art noch alt');
    ok(!!at(d.start).works && !at(d.start).plan, 'Stadt: ab September Baustelle');
    ok(at(d.done).kind === ch.to && !at(d.done).works && at(d.done).builtYear === ch.year, 'Stadt: im Juli fertig, mit Baujahr');
    ok(cityNews(club, 'stadtteil', addDaysT(d.announce, -1), d.announce).some((n) => n.what === 'announce' && n.change === ch), 'Stadt: Ankündigung kommt als Nachricht');
  }
}

// --- Immobilien (engine/landRent.ts, game/landGame.ts) ---
{
  const ys = [1975, 1990, 2010, 2025];
  let pbBuy = true, pbBuild = true;
  for (const y of ys) for (const k of RENT_KINDS) {
    const o = rentBuyOffer(1_000_000, k, y);
    if (o.payback < 11 || o.payback > 20) { pbBuy = false; console.log('     Kauf', k, y, o.payback); }
    const b = rentBuildOffer('stadtteil', { ...LAND_BY_ID.n1b, kind: 'brache', saleYear: 1975 }, k, y);
    if (b.payback < 9 || b.payback > 17) { pbBuild = false; console.log('     Bau', k, y, b.payback); }
  }
  ok(pbBuy, 'Miete: ein Kauf rentiert sich nach 11–20 Jahren');
  ok(pbBuild, 'Miete: ein Neubau auf eigenem Land nach 9–17 Jahren');
  ok(rentOf({ base: 100 }, 2020) > rentOf({ base: 100 }, 1990) && rentOf({ base: 100 }, 2020) < 100 * 4, 'Miete: steigt mit den Verbraucherpreisen, nicht mit den Fußballgeldern');

  const g = createNewGame({ managedClubId: 'mgl', manager: { name: 'Test', nationality: 'GER', birthYear: 1950, style: 'balanced', background: 'newcomer' } as any, difficulty: 'normal' as any, realisticSquads: true, injuriesEnabled: true, speedMs: 300 });
  delete clubMgmt(g).budget;
  const me = g.clubs[g.managedClubId], d0 = g.calendar.currentDate;
  const gr = ensureClubGrounds(me, d0);
  ensureLand(me, gr, d0);
  me.finances.balance = 500_000_000;
  const st = gr.land!;
  const rp = landMapFor(me, gr, d0).find((p) => p.row === 1 && isRentKind(p.kind) && !st.plots[p.id] && plotOffer(me, gr, p.id, d0)!.rent?.ok);
  ok(!!rp, 'Immobilie: ein Haus/Gewerbe an der Ringstraße ist zu haben');
  if (rp) {
    const o = plotOffer(me, gr, rp.id, d0)!, b0 = me.finances.balance, area0 = gr.area;
    ok(o.rent!.price < o.price, 'Immobilie: kaufen und vermieten ist günstiger als kaufen und räumen');
    ok(buyRentalPlot(g, rp.id).ok && me.finances.balance === b0 - o.rent!.price, 'Immobilie: Kauf bucht den Preis');
    ok(statusOf(st, rp.id, d0) === 'rental' && gr.area === area0 && freeOn(st, rp.id, d0) === 0, 'Immobilie: vermietet, kein Bauland');
    const inc0 = me.finances.income.rent ?? 0, got = landRentMonthly(me, gr, d0, false);
    ok(got > 0 && Math.abs(got - o.rent!.annual / 12) <= 1 && (me.finances.income.rent ?? 0) === inc0 + got && st.plots[rp.id].rent!.earned === got, 'Immobilie: Monatsmiete = ein Zwölftel, Bilanzzeile Mieteinnahmen');
    ok(plotOffer(me, gr, rp.id, d0)!.sellable && plotOffer(me, gr, rp.id, d0)!.rental!.payback > 5, 'Immobilie: verkäuflich, Amortisation läuft');
    const cc = plotOffer(me, gr, rp.id, d0)!.rental!.clearCost, b1 = me.finances.balance;
    ok(clearRentalPlot(g, rp.id).ok && me.finances.balance === b1 - cc && statusOf(st, rp.id, d0) === 'clearing', 'Immobilie: räumen kostet den Rest und startet die Räumung');
    ok(landRentMonthly(me, gr, d0, false) === 0, 'Immobilie: nach dem Räumen keine Miete mehr');
    const done = addDaysT(d0, LAND_KINDS[rp.kind].days);
    landDailyClub(me, gr, done);
    ok(statusOf(st, rp.id, done) === 'ready' && gr.area === area0 + rp.size, 'Immobilie: danach Bauland, Fläche wächst');
    // Mietobjekt auf dem eigenen Bauland bauen
    g.calendar.currentDate = done;
    const bo = plotOffer(me, gr, rp.id, done)!;
    ok(bo.builds.length === 3, 'Bau: drei Mietobjekte zur Wahl');
    const pick = bo.builds.find((b) => b.ok)!, b2 = me.finances.balance;
    ok(buildRentalPlot(g, rp.id, pick.kind).ok && me.finances.balance === b2 - pick.cost && statusOf(st, rp.id, done) === 'building' && gr.area === area0, 'Bau: Kosten gebucht, Fläche zählt nicht mehr als Bauland');
    ok(landRentMonthly(me, gr, done, false) === 0, 'Bau: während des Baus keine Miete');
    const fin = addDaysT(done, pick.days);
    landDailyClub(me, gr, fin);
    ok(statusOf(st, rp.id, fin) === 'rental' && landRentMonthly(me, gr, fin, false) > 0, 'Bau: fertig, vermietet, Miete fließt');
    const pv = plotViews(landMapFor(me, gr, fin), st, fin).find((v) => v.id === rp.id)!;
    ok(pv.state === 'rental' && pv.kind === pick.kind && pv.built === st.plots[rp.id].rent!.built, '3D: Mietobjekt mit Art und Baujahr');
    g.calendar.currentDate = fin;
    const sp = plotOffer(me, gr, rp.id, fin)!.sellPrice, b3 = me.finances.balance;
    ok(sellLandPlot(g, rp.id).ok && me.finances.balance === b3 + sp && landMapFor(me, gr, fin).find((p) => p.id === rp.id)!.kind === pick.kind, 'Verkauf: Gebäude bleibt in der Stadt stehen');
    ok(JSON.stringify(JSON.parse(JSON.stringify(st))) === JSON.stringify(st), 'Besitz übersteht Speichern und Laden');
  }
  // Alter Spielstand: Besitz ohne `kind` behält die Art der Grundkarte
  const old = { ...gr, land: { plots: { n1a: { since: '1976-01-01', counted: true } }, sites: {} } } as any;
  ok(landMapFor(me, old, '2040-01-01').find((p) => p.id === 'n1a')!.kind === landMapOf(me.id, gr.location).find((p) => p.id === 'n1a')!.kind, 'Alter Stand: eigenes Land behält die Art der Grundkarte');
}

// Vereinsviertel (17.12.2026): nur auf eigenen Grundstücken
{
  const q = GROUNDS_MODULES.filter((m) => m.plot);
  ok(q.length === 7 && q.every((m) => m.category === 'viertel'), `Vereinsviertel: sieben Gebäude (${q.length})`);
  ok(q.every((m) => isCampus(m.key)) && !isCampus('fanshop'), 'Vereinsviertel: stehen nur auf Grundstücken, Fanshop nicht');
  ok(q.every((m) => m.levels.every((l) => l.area >= 1 && l.cost > 0)), 'Vereinsviertel: jede Stufe braucht Fläche und kostet');
}

// Nachbar-Boni (Planer Vereinsviertel)
{
  const gq = { modules: { hotel: { level: 1 } }, land: { plots: {}, sites: { hotel: { w1a: 2 }, trainingCenter: { w1b: 2 } } } } as any;
  const near = LAND_BY_ID.w1a.next.includes('w1b');
  ok(!near || activeBonuses(gq).some((b) => b.def.id === 'hotelTraining'), 'Nachbarn: Hotel neben dem Trainingszentrum bekommt den Bonus');
  const far = { modules: { hotel: { level: 1 } }, land: { plots: {}, sites: { hotel: { e2a: 2 }, trainingCenter: { w1b: 2 } } } } as any;
  ok(!activeBonuses(far).length, 'Nachbarn: weit weg kein Bonus');
  const plan = { modules: {}, land: { plots: {}, sites: { trainingCenter: { w1b: 2 } } } } as any;
  ok(!near || bonusesAt(plan, 'hotel', 'w1a').some((b) => b.def.id === 'hotelTraining'), 'Nachbarn: Vorschau nennt den Bonus vor dem Bau');
  const park = { modules: { eventHall: { level: 1 }, parking: { level: 2 } }, land: { plots: {}, sites: { eventHall: { s1a: 3 } } } } as any;
  ok(activeBonuses(park).some((b) => b.def.id === 'hallParking') && !LAND_BY_ID.s2a.next.includes('home'), 'Nachbarn: Parkplatz auf dem Vorplatz zählt neben der ersten Reihe');
}

// Letzte Bausteine: Abriss-Erstattung, Megastore und Fanhaus als Nachbarn
{
  const g = { modules: { hotel: { level: 1, condition: 100 } } } as any;
  const full = demolishRefund(g, 'hotel', 2000);
  const worn = demolishRefund({ modules: { hotel: { level: 1, condition: 10 } } } as any, 'hotel', 2000);
  ok(full > 0 && worn > 0 && worn < full, `Abriss: Erstattung nach Zustand (${full} / ${worn})`);
  ok(demolishRefund({ modules: {} } as any, 'hotel', 2000) === 0, 'Abriss: ohne Gebäude keine Erstattung');
  const known = new Set(GROUNDS_MODULES.map((m) => m.key));
  ok(BONUSES.every((b) => known.has(b.a as any) && b.b.every((x) => known.has(x as any) || isCampus(x as any))), 'Nachbarn: alle Boni nennen echte Gebäude oder Einrichtungen');
  const ms = { modules: { megastore: { level: 2 }, parking: { level: 2 } }, land: { plots: {}, sites: { megastore: { s1a: 2 } } } } as any;
  ok(activeBonuses(ms).some((b) => b.def.id === 'storeParking'), 'Nachbarn: Megastore neben dem Parkplatz');
  const fh = { modules: { fanProject: { level: 2 }, bolzplatz: { level: 1 } }, land: { plots: {}, sites: { fanProject: { w1a: 1 }, bolzplatz: { w1a: 1 } } } } as any;
  ok(activeBonuses(fh).some((b) => b.def.id === 'fanHouseBolz'), 'Nachbarn: Fanhaus neben dem Bolzplatz');
}

console.log(fails ? `\n${fails} Fehler` : '\nAlle Gelände-Tests bestanden');
process.exit(fails ? 1 : 0);
