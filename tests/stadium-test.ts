// Funktionstest Stadion-Blöcke: Einführung (einnahmen-neutral), Planung,
// Epochen-Sperren, Umbau bar/Kredit, Fertigstellung, Stimmung, Europapokal-Sitzplätze.
//   node scripts/run-ts.mjs tests/stadium-test.ts
import { createNewGame } from '../src/game/newGame';
import { blockPlanFor, ensureStadiumBlocks, groupPlanFor, rebuildPlanFor, sideTargets, stadiumDaily, startBlockBuild, startRebuild } from '../src/game/stadiumGame';
import { fanExpectation, lookOf, loungeLimit, planRebuild, stadiumComfort, standardCap } from '../src/engine/stadiumStandard';
import { ensureEnvironment } from '../src/game/environmentGame';
import {
  blockCapacity, blocksCapacity, convertLegacyBlocks, euroCapacity, migrateBlocks, planBlock, priceMix, roofAttendanceFactor, seatedCapacity, ticketFactor, vipAreaBoxes,
} from '../src/engine/stadiumBlocks';
import { blockCaps, vipAreaSeats } from '../src/engine/seating';
/** Hospitality-Kapazität (Business-Plätze + Logengäste) – ersetzt die alte Logen-Pauschale. */
const vipIncome = (c: { stadium: { blocks?: StadiumBlock[] } }, _s: number, _y: number) => { const k = blockCaps(c.stadium.blocks!).caps; return (k.business ?? 0) + (k.loge ?? 0) * 11; };
import { MatchSim } from '../src/engine/match/sim';
import { applyPlan, planList, putInPlan, summarize } from '../src/views/club/stadium/planModel';
import { buildBlocker } from '../src/game/stadiumGame';
import { StadiumBlock } from '../src/types';
import { extrasOf, planExtras, type BoardSpot, boardsOf, boardComfort, haloAllowed, withBoards, freshExtras, haloNeeds } from '../src/engine/stadiumExtras';
import { buildPlanFor, startStadiumBuild } from '../src/game/stadiumBuild';
import { bandenFactor } from '../src/engine/sponsorship';
import { capsFor, ensureSeating, rawStandCaps, refPrice, standCaps } from '../src/engine/seating';
import { fanStandMood } from '../src/engine/fanStands';
import { addMonths } from '../src/engine/stadiumBlocks';
import { clubMgmt } from '../src/game/clubMgmt';
import { CORNER_IDS, SIZE_ROWS, clipCorners, cornerBlock, cornerState, followsRules, loungeBand, standRows, structureErrors } from '../src/engine/stadiumRules';
import { convertToRules, tierCapacity } from '../src/engine/stadiumBlocks';
/** Oberster Rang mindestens Größe 3, darauf ein neuer Rang der Größe 1 (Bauregeln). */
const addTier = (b: StadiumBlock, seat: 'steh' | 'bank' | 'schale'): StadiumBlock['tiers'] => [...clone(b.tiers).map((t, i, a) => (i === a.length - 1 ? { ...t, rows: Math.max(t.rows, SIZE_ROWS[2]) } : t)), { seat, rows: SIZE_ROWS[0] }];

let fails = 0;
const ok = (cond: unknown, label: string) => { console.log(`${cond ? 'OK  ' : 'FEHL'} ${label}`); if (!cond) fails++; };
const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x));

const g = createNewGame({
  managedClubId: 'mgl',
  manager: { name: 'Test', nationality: 'GER', birthYear: 1950, style: 'balanced', background: 'newcomer' } as any,
  difficulty: 'normal' as any, realisticSquads: true, injuriesEnabled: true, speedMs: 300,
});
const me = g.clubs[g.managedClubId];
// Saisonbudget (game/budgetPlan.ts) hier ausblenden – geprüft wird die Bau-Logik, die Budgetgrenze prüft test:budget.
delete clubMgmt(g).budget;
const other = Object.values(g.clubs).find((c) => c.id !== me.id && c.leagueId === me.leagueId)!;

// --- Einführung ---
ok(me.stadium.blocks?.length === 14, `14 Blöcke angelegt (${me.stadium.blocks?.map((b) => b.id).join(', ')})`);
ok(!other.stadium.blocks, 'KI-Vereine bleiben ohne Blöcke');
ok(Math.abs(ticketFactor(me) - 1) < 1e-9, 'Ticketfaktor bei Einführung = 1 (einnahmen-neutral)');
ok(me.stadium.capacity === blocksCapacity(me.stadium.blocks!), `Kapazität = Summe der Blöcke (${me.stadium.capacity})`);
ensureStadiumBlocks(g);
ok(me.stadium.blocks!.length === 14, 'Einführung ist idempotent');
for (const cap of [3000, 8000, 30000, 60000]) {
  const c = clone(me); c.stadium.capacity = cap; c.infrastructure.stadium = cap > 40000 ? 4 : 2;
  const b = migrateBlocks(c, 1990);
  ok(Math.abs(blocksCapacity(b) - cap) / cap < (cap < 5000 ? 0.2 : 0.12), `Migration ${cap} → ${blocksCapacity(b)}${cap < 5000 ? ' (Mindestreihen)' : ''}`);
}

// --- Alte Spielstände: vier Blöcke → 14 ---
{
  const c = clone(me);
  c.stadium.blocks = [
    { id: 'main', tiers: [{ seat: 'bank', rows: 20 }, { seat: 'bank', rows: 14 }], roof: 'partial', vip: true, lounges: 4 },
    { id: 'opposite', tiers: [{ seat: 'steh', rows: 30 }], roof: 'none', vip: false, lounges: 2 },
    { id: 'north', tiers: [{ seat: 'steh', rows: 28 }], roof: 'none', vip: false, lounges: 0, scoreboard: true },
    { id: 'south', tiers: [{ seat: 'steh', rows: 26 }], roof: 'partial', vip: false, lounges: 0 },
  ] as any;
  const legacyCap = 37000;
  c.stadium.capacity = legacyCap; c.stadium.priceBase = 0.9;
  ok(convertLegacyBlocks(c), 'alter Spielstand erkannt');
  const nb = c.stadium.blocks!;
  ok(nb.length === 14 && new Set(nb.map((b) => b.id)).size === 14, `14 Blöcke nach Umwandlung`);
  ok(nb.filter((b) => b.vip).length === 1 && nb.find((b) => b.id === 'main_m')!.vip, 'VIP bleibt auf der Haupttribüne Mitte');
  ok(nb.reduce((s, b) => s + b.lounges, 0) === 6, 'Logen bleiben erhalten');
  ok(nb.filter((b) => b.scoreboard).length === 1, 'Anzeigetafel bleibt');
  ok(!convertLegacyBlocks(c), 'Umwandlung nur einmal');
}

// --- Planung 1975: Epochen-Sperren ---
const main = me.stadium.blocks!.find((b) => b.id === 'main_m')!;
const t1: StadiumBlock = { ...clone(main), lounges: 2 };
ok(!planBlock(main, t1, 1975, me.stadium.capacity, 50).ok, 'Logen 1975 gesperrt');
const t2: StadiumBlock = { ...clone(main), tiers: [{ seat: 'business', rows: 20 }] };
ok(!planBlock(main, t2, 1975, me.stadium.capacity, 50).ok, 'Business-Seats 1975 gesperrt');

// --- Umbau bar: Gegengerade überdachen + zweiter Rang ---
const opp = me.stadium.blocks!.find((b) => b.id === 'opp_m')!;
ok(!blockPlanFor(g, { ...clone(opp), tiers: addTier(opp, 'steh') }).plan.ok, 'ein Block allein darf nicht höher werden als seine Tribüne');
const target = sideTargets(me.stadium.blocks!, { ...clone(opp), roof: 'full', tiers: addTier(opp, 'steh') }, true);
const { plan, cost } = groupPlanFor(g, target);
ok(plan.ok && plan.addCapacity > 0 && cost > 0, `Plan: +${plan.addCapacity} Plätze, ${cost} DM, ${plan.months} Monate, Stimmung ${plan.mood}`);
me.finances.balance += 20_000_000; // die ganze Gegengerade kostet mehr als ein einzelner Block
const bal0 = me.finances.balance, cap0 = me.stadium.capacity;
const r = startBlockBuild(g, target, 'cash', 0);
ok(r.ok && !!me.stadium.blockProject, `Baubeginn: ${r.text}`);
ok(me.finances.balance === bal0 - cost, 'Kosten bar gebucht');
ok(me.stadium.capacity < cap0, `Plätze gesperrt (${cap0} → ${me.stadium.capacity})`);
ok(!startBlockBuild(g, target, 'cash', 0).ok, 'zweiter Umbau gleichzeitig abgelehnt');
const mood0 = ensureEnvironment(g).fanMood;
stadiumDaily(g, me.stadium.blockProject!.finishDate);
ok(!me.stadium.blockProject, 'Umbau fertiggestellt');
ok(me.stadium.capacity === cap0 + plan.addCapacity, `Kapazität ${me.stadium.capacity} (= ${cap0} + ${plan.addCapacity})`);
ok(ensureEnvironment(g).fanMood >= mood0, `Dach hebt die Stimmung (${mood0} → ${ensureEnvironment(g).fanMood})`);
ok(roofAttendanceFactor(me, 'regen', 10) > roofAttendanceFactor(me, 'sonnig', 10), 'Dach bringt bei Regen mehr Zuschauer');

// --- Ganze Seite gemeinsam umbauen ---
{
  const blocks = me.stadium.blocks!;
  const d: StadiumBlock = { ...clone(blocks.find((b) => b.id === 'south_w')!), roof: 'full' };
  const single = blockPlanFor(g, d), whole = groupPlanFor(g, sideTargets(blocks, d, true));
  ok(whole.targets.length === 2 && whole.plan.costBase > single.plan.costBase && whole.plan.costBase < single.plan.costBase * 2,
    `Südtribüne komplett: ${whole.targets.length} Blöcke, ${whole.plan.costBase} statt 2 × ${single.plan.costBase}`);
  const curves = groupPlanFor(g, sideTargets(blocks, { ...clone(blocks.find((b) => b.id === 'curve_nw')!), roof: 'full' }, true));
  ok(curves.targets.length === 4, 'alle vier Kurven gemeinsam planbar');
  ok(!planBlock(blocks.find((b) => b.id === 'curve_nw')!, { ...clone(blocks.find((b) => b.id === 'curve_nw')!), vip: true }, 1990, me.stadium.capacity, 50).ok, 'kein VIP-Bereich in der Kurve');
  const r3 = startBlockBuild(g, whole.targets, 'cash', 0);
  ok(r3.ok && me.stadium.blockProject?.more?.length === 1, `Gruppenumbau gestartet: ${r3.text}`);
  stadiumDaily(g, me.stadium.blockProject!.finishDate);
  ok(me.stadium.blocks!.filter((b) => b.id.startsWith('south')).every((b) => b.roof === 'full'), 'beide Südblöcke überdacht');
}

// --- Sitzplätze statt Stehplätze: mehr pro Kopf, Traditionsverein murrt ---
g.calendar.currentDate = '1996-08-01';
const north = me.stadium.blocks!.find((b) => b.id === 'north_w')!;
const seatT: StadiumBlock = { ...clone(north), tiers: north.tiers.map((t) => ({ ...t, seat: 'schale' as const })) };
const pTrad = planBlock(north, seatT, 1996, me.stadium.capacity, 85);
const pNew = planBlock(north, seatT, 1996, me.stadium.capacity, 30);
ok(pTrad.mood < pNew.mood && pNew.mood < 0, `Umwandlung kostet Stimmung (Tradition ${pTrad.mood}, sonst ${pNew.mood})`);
ok(pTrad.addCapacity < 0, `Sitze brauchen mehr Platz (${pTrad.addCapacity})`);
const after = me.stadium.blocks!.map((b) => (b.id === 'north_w' ? seatT : b));
ok(priceMix(after) > priceMix(me.stadium.blocks!), 'Sitzplätze heben den Preismix');

// --- Kredit + VIP/Logen 1996 ---
me.finances.seasonHistory = [{ season: '1995/96', income: me.finances.income, expenses: me.finances.expenses, revenue: 40_000_000, result: 1_000_000, balanceEnd: 5_000_000, wageRatio: 0.5 } as any];
const m2 = me.stadium.blocks!.find((b) => b.id === 'main_m')!;
const vipT = sideTargets(me.stadium.blocks!, { ...clone(m2), vip: true, lounges: 6, roof: 'full', tiers: m2.tiers.length < 2 ? addTier(m2, 'schale') : clone(m2.tiers) }, false);
const vip0 = vipIncome(me, 1, 1996);
const loans0 = (me.loans ?? []).length;
const r2 = startBlockBuild(g, vipT, 'loan', 15);
ok(r2.ok && (me.loans ?? []).length === loans0 + 1, `Kredit für Haupttribüne: ${r2.text}`);
stadiumDaily(g, me.stadium.blockProject!.finishDate);
ok(vipIncome(me, 1, 1996) > vip0 && vipAreaBoxes(me) > 0, `VIP-Plätze steigen (${vip0} → ${vipIncome(me, 1, 1996)})`);
ok(blockCapacity(me.stadium.blocks!.find((b) => b.id === 'main_m')!) > 0, 'Haupttribüne in Ordnung');

// --- Kapazität von außen verändert (Autopilot): Blöcke folgen, Ticketfaktor bleibt ---
const tf0 = ticketFactor(me), vipBefore = vipIncome(me, 1, 1996);
me.stadium.capacity = Math.round(me.stadium.capacity * 1.25);
stadiumDaily(g, '1997-01-01');
ok(Math.abs(blocksCapacity(me.stadium.blocks!) - me.stadium.capacity) / me.stadium.capacity < 0.03 && Math.abs(ticketFactor(me) - tf0) < 0.01,
  `Blöcke neu abgeleitet (${me.stadium.capacity}), Ticketfaktor ${tf0.toFixed(3)} → ${ticketFactor(me).toFixed(3)}`);
ok(vipIncome(me, 1, 1996) === vipBefore, `VIP-Plätze bleiben (${vipBefore} → ${vipIncome(me, 1, 1996)})`);

// --- Europapokal ab 1998: nur Sitzplätze ---
const seated = euroCapacity(me.stadium.blocks!, me.stadium.capacity);
ok(seated > seatedCapacity(me.stadium.blocks!) && seated < me.stadium.capacity, `Europapokal-Kapazität ${seated} (Sitze ${seatedCapacity(me.stadium.blocks!)} + halbe Stehränge)`);
me.stadium.averageAttendanceRate = 1;
me.stadium.built = 1990; // Komfort passend zum Jahr 1999 (sonst drückt das alte Baujahr die Nachfrage)
// Preise wie im Spiel jährlich mitgeführt (seatingGame.ts carryPrices): Der Richtpreis (1975-Basis) hängt seit den
// Spieltagspreisen je Startjahr vom Jahr ab – Preise von 1975 wären 1999 zweieinhalbmal zu teuer.
{
  const st = me.stadium.seating!;
  for (const k of Object.keys(st.prices) as (keyof typeof st.prices)[]) st.prices[k] = refPrice(me, k as any, 1999);
  if (st.tickets) st.tickets.stand = undefined;
}
let maxEuro = 0, maxLiga = 0;
for (let s = 1; s <= 20; s++) {
  maxEuro = Math.max(maxEuro, new MatchSim(me, other, g.players, { year: 1999, date: '1999-09-15', seed: s, competition: 'Europapokal' }).attendance);
  maxLiga = Math.max(maxLiga, new MatchSim(me, other, g.players, { year: 1999, date: '1999-09-15', seed: s, competition: 'Liga' }).attendance);
}
const hosp = me.stadium.blocks!.reduce((a, b) => a + (b.vip ? vipAreaSeats(b) : 0) + b.lounges * 11, 0); // VIP-Bereiche/Logen kommen dazu
ok(maxEuro <= seated + hosp && maxLiga > seated, `Europapokal max. ${maxEuro} ≤ ${seated} Plätze + ${hosp} VIP, Liga bis ${maxLiga}`);

// --- Baujahr, Komfort, Anspruch, Bauweise, Neubau (engine/stadiumStandard.ts) ---
{
  const g2 = createNewGame({
    managedClubId: 'mgl', manager: { name: 'Test', nationality: 'GER', birthYear: 1950, style: 'balanced', background: 'newcomer' } as any,
    difficulty: 'normal' as any, realisticSquads: true, injuriesEnabled: true, speedMs: 300,
  });
  delete clubMgmt(g2).budget;
  const c = g2.clubs[g2.managedClubId];
  const k0 = stadiumComfort(c, 1975)!;
  ok(c.stadium.built != null && Math.abs(k0.factor - 1) < 0.04, `Baujahr ${c.stadium.built} gesetzt, Start fast neutral (Faktor ${k0.factor.toFixed(3)})`);
  ok(fanExpectation(2000) > fanExpectation(1980) && fanExpectation(2060) > fanExpectation(2030) && standardCap(2060) > standardCap(2030), 'Anspruch und Obergrenze steigen, auch nach 2030');
  ok(stadiumComfort(c, 2005)!.factor < k0.factor && stadiumComfort(c, 2040)!.factor >= 0.85, 'altes Stadion verliert mit den Jahren Zuschauer (höchstens 15 %)');
  ok(lookOf(1975) === 0 && lookOf(1995) === 1 && lookOf(2010) === 2 && lookOf(2030) === 3, 'vier Bauweisen nach Jahr');
  // Block im neuen Look: kostet, gilt als Änderung, Komfort-Obergrenze bleibt
  g2.calendar.currentDate = '1995-07-10';
  const cur = c.stadium.blocks!.find((b) => b.id === 'opp_m')!;
  const lookPlan = groupPlanFor(g2, [{ ...clone(cur), look: 1995 }]);
  ok(lookPlan.plan.changed && lookPlan.plan.ok && lookPlan.plan.costBase > 0, `neue Bauweise allein: ${lookPlan.plan.costBase} DM, ${lookPlan.plan.months} Monate`);
  ok(!groupPlanFor(g2, [{ ...clone(cur), look: 1970 }]).plan.costBase, 'gleiche Bauweise (anderes Jahr) kostet nichts');
  // Neubau
  c.finances.balance = 9e8;
  const spec = { capacity: 52000, standing: 1 as const, roof: 'full' as const, lounges: 12, vip: true };
  const rp = rebuildPlanFor(g2, spec);
  ok(!rp.plan.errors.length && Math.abs(rp.plan.capacity - 52000) / 52000 < 0.06 && rp.plan.months >= 18 && rp.plan.months <= 36, `Neubau geplant: ${rp.plan.capacity} Plätze, ${rp.plan.months} Monate, ${rp.cost}`);
  const capBefore = c.stadium.capacity, capOld = standardCap(c.stadium.built!);
  const r = startRebuild(g2, spec, 'cash', 0);
  ok(r.ok && c.stadium.capacity < capBefore && c.stadium.blockProject?.rebuild, `Neubau läuft, solange ${c.stadium.capacity} statt ${capBefore} Plätze`);
  ok(!startRebuild(g2, spec, 'cash', 0).ok, 'kein zweites Bauprojekt gleichzeitig');
  const fin = c.stadium.blockProject!.finishDate;
  g2.calendar.currentDate = fin;
  stadiumDaily(g2, fin);
  const k1 = stadiumComfort(c, Number(fin.slice(0, 4)))!;
  ok(!c.stadium.blockProject && c.stadium.built === Number(fin.slice(0, 4)) && k1.cap > capOld && k1.factor > 1, `eröffnet ${fin}: Baujahr ${c.stadium.built}, Obergrenze ${capOld} → ${k1.cap}, Faktor ${k1.factor.toFixed(3)}`);
  ok(c.stadium.blocks!.length === 14 && c.stadium.blocks!.every((b) => lookOf(b.look ?? 0) === lookOf(1995)) && c.stadium.capacity === blocksCapacity(c.stadium.blocks!), 'alle 14 Blöcke neu in der aktuellen Bauweise');
  ok(c.stadium.vipBoxes === 12 && loungeLimit('main_m', 2016) > loungeLimit('main_m', 2000) && loungeLimit('main_m', 2000) > loungeLimit('main_m', 1964), `Logen ${c.stadium.vipBoxes}, moderne Substanz fasst mehr`);
  ok(planRebuild(c, spec, Number(fin.slice(0, 4)) + 3).errors.length > 0, 'Neubau frühestens nach zehn Jahren');
}

// --- Planungsmodus „Stadion ausbauen“: Entwurf über mehrere Seiten, ein Bauprojekt ---
{
  const g3 = createNewGame({
    managedClubId: 'mgl',
    manager: { name: 'Test', nationality: 'GER', birthYear: 1950, style: 'balanced', background: 'newcomer' } as any,
    difficulty: 'normal' as any, realisticSquads: true, injuriesEnabled: true, speedMs: 300,
  });
  const c = g3.clubs[g3.managedClubId];
  const bl = c.stadium.blocks!;
  const before = JSON.stringify(c.stadium), bal = c.finances.balance;
  const mm = clone(bl.find((b) => b.id === 'main_m')!); mm.tiers[0].space = 'wide';
  const nw = clone(bl.find((b) => b.id === 'north_w')!); nw.roof = 'partial';
  let plan = putInPlan(bl, {}, [mm]);
  plan = putInPlan(bl, plan, sideTargets(applyPlan(bl, plan), nw, true));
  plan = putInPlan(bl, plan, [clone(bl.find((b) => b.id === 'curve_se')!)]); // unverändert → kein Eintrag
  const list = planList(bl, plan);
  ok(list.length === 3 && list.map((t) => t.id).join() === 'main_m,north_w,north_e', `Entwurf: ${list.map((t) => t.id).join(', ')}`);
  const sum = summarize(g3, bl, plan, 20, null, 'parallel'); // bisheriger Ablauf: alles gleichzeitig
  ok(JSON.stringify(c.stadium) === before && c.finances.balance === bal, 'Planen verändert weder Stadion noch Kontostand');
  const grp = groupPlanFor(g3, list);
  ok(sum.cost === grp.cost && sum.months === grp.plan.months && sum.capAfter === blocksCapacity(applyPlan(bl, plan)), `Summe = Engine: ${sum.cost}, ${sum.months} Mon., ${sum.capBefore} → ${sum.capAfter}`);
  ok(sum.months === Math.min(24, Math.max(...list.map((t) => groupPlanFor(g3, [t]).plan.months)) + 2), 'Bauzeit: längster Block + 1 Monat je weiterem');
  ok((sum.capsAfter.dach ?? 0) < (sum.capsBefore.dach ?? 0), `großzügiges Platzangebot: überdachte Sitze ${sum.capsBefore.dach} → ${sum.capsAfter.dach}`);
  const r = startBlockBuild(g3, sum.targets, 'loan', 20);
  ok(r.ok === !sum.blocker, `Bauen wie geprüft: ${r.text}`);
  if (r.ok) {
    const bp = c.stadium.blockProject!;
    ok(bp && 1 + (bp.more?.length ?? 0) === 3 && bp.capacityLoss === sum.loss, `ein Bauprojekt für 3 Blöcke, ${bp.capacityLoss} Plätze gesperrt`);
    ok(buildBlocker(g3, 1, 'cash', 0) === 'Es läuft bereits ein Umbau im Stadion.', 'Prüfung meldet den laufenden Umbau');
    g3.calendar.currentDate = bp.finishDate; stadiumDaily(g3, bp.finishDate);
    ok(!c.stadium.blockProject && c.stadium.capacity === sum.capAfter, `fertig: ${c.stadium.capacity} Plätze wie geplant`);
    ok(planList(c.stadium.blocks!, plan).length === 0, 'nach Fertigstellung ist der Entwurf erfüllt');
  }
}

// --- Ausstattung, Fan-Tribünen, Bauablauf (Wunsch Pascal) ---
{
  const mk = () => {
    const gx = createNewGame({
      managedClubId: 'mgl',
      manager: { name: 'Test', nationality: 'GER', birthYear: 1950, style: 'balanced', background: 'newcomer' } as any,
      difficulty: 'normal' as any, realisticSquads: true, injuriesEnabled: true, speedMs: 300,
    });
    delete clubMgmt(gx).budget;
    gx.clubs[gx.managedClubId].finances.balance = 5e8;
    return gx;
  };
  const year = 1975;
  // Ausstattung: abgeleitet ohne Änderung, Bau nur Ausstattung, Wirkung auf Komfort und Banden
  {
    const gx = mk(); const c = gx.clubs[gx.managedClubId];
    const comfort0 = stadiumComfort(c, year)!;
    ok(Math.abs(comfort0.inside + comfort0.outside - comfort0.comfort) < 0.2 && comfort0.insideMax > comfort0.inside, `Komfort geteilt: Stadion ${comfort0.inside} + Umfeld ${comfort0.outside} = ${comfort0.comfort}`);
    const x0 = extrasOf(c, year);
    const banden0 = bandenFactor(c, year);
    const x1 = { ...x0, board: 'elektro' as const, spots: ['north', 'south'] as BoardSpot[], track: !x0.track };
    const r = startStadiumBuild(gx, [], x1, 'parallel', 'cash', 0);
    ok(r.ok, `nur Ausstattung bauen: ${r.text}`);
    const bp = c.stadium.blockProject!;
    gx.calendar.currentDate = bp.finishDate; stadiumDaily(gx, bp.finishDate);
    ok(!c.stadium.blockProject && c.stadium.extras?.board === 'elektro' && c.stadium.extras.spots.length === 2, 'Ausstattung nach Fertigstellung gespeichert');
    c.stadium.extras = { ...c.stadium.extras!, ads: 'led' };
    ok(bandenFactor(c, year) > banden0 * 1.15, `LED-Banden: Bandenwert ${banden0.toFixed(3)} → ${bandenFactor(c, year).toFixed(3)}`);
    c.stadium.extras = { ...c.stadium.extras!, ads: x0.ads };
    const c2 = stadiumComfort(c, year)!;
    ok(c2.parts.find((p) => p.key === 'board')!.value >= comfort0.parts.find((p) => p.key === 'board')!.value, 'zwei elektronische Tafeln: Komfortteil Anzeigetafel nicht kleiner');
    ok(planExtras(x1, { ...x1, board: 'cube', spots: ['center'] }, 2010, c.stadium.blocks!).errors.length > 0, 'Videowürfel ohne volles Dach über den Geraden wird abgelehnt');
    for (const k of ['ledcube', 'modcube'] as const) ok(planExtras(x1, { ...x1, board: k, spots: ['center'] }, 2025, c.stadium.blocks!).errors.length > 0, `${k} ohne volles Dach wird abgelehnt`);
    // Kombinieren: verschiedene Typen nebeneinander, gleicher Typ tauscht, Ringe mit ihren Voraussetzungen
    {
      const two = withBoards(x1, [{ kind: 'elektro', spots: ['nw'] }, { kind: 'led', spots: ['north', 'south'] }]);
      const p2 = planExtras({ ...x1, board: 'elektro', spots: ['nw'] }, two, 2010, c.stadium.blocks!);
      ok(!p2.errors.length && p2.costBase === 90000, `Tafel plus LED-Wände: nur die Wände kosten (${p2.costBase}, ${p2.errors.join(' ')})`);
      ok(boardsOf(two).length === 2 && two.board === 'led' && boardComfort(two) === 0.9, 'Kombination: beste Anzeige zählt');
      ok(planExtras(x1, withBoards(x1, [{ kind: 'video', spots: ['north'] }, { kind: 'led', spots: ['south'] }]), 2010, c.stadium.blocks!).errors.length > 0, 'zwei Anzeigen desselben Typs abgelehnt');
      ok(planExtras(x1, withBoards(x1, [{ kind: 'elektro', spots: ['north'] }, { kind: 'led', spots: ['north'] }]), 2010, c.stadium.blocks!).errors.length > 0, 'ein Ort doppelt belegt abgelehnt');
      ok(boardsOf({ board: 'ledcube', spots: ['center'] }).map((s) => s.kind).join() === 'led,cube', 'alte Schreibweise Videowände plus Würfel wird zerlegt');
      const bowl = c.stadium.blocks!.map((b) => ({ ...b, tiers: [{ seat: 'schale' as const, rows: 30 }], roof: 'full' as const }));
      ok(haloAllowed(bowl) && !haloAllowed(bowl.map((b, i) => (i ? b : { ...b, tiers: [{ seat: 'schale' as const, rows: 60 }] }))) && !haloAllowed(bowl.map((b, i) => (i ? b : { ...b, roof: 'none' as const }))), 'Videoring am Dach: volles Dach in gleicher Höhe');
      // rundum gleiche Ränge = Dach als Ring gleich hoch, auch mit Stehrang hinter dem Tor und Logen nur auf der Haupttribüne (Fall Pascal 15.12.2026)
      const mixed = bowl.map((b) => (b.id.startsWith('north') ? { ...b, tiers: [{ seat: 'steh' as const, rows: 30 }] } : b.id.startsWith('main') ? { ...b, lounges: 4 } : b));
      ok(haloAllowed(mixed), `Dachring im Ring mit Stehrang und Logen: ${haloNeeds(mixed)}`);
      ok(/Nordtribüne/.test(haloNeeds(bowl.map((b) => (b.id.startsWith('north') ? { ...b, tiers: [{ seat: 'schale' as const, rows: 12 }] } : b)))), 'Dachring: Sperre nennt die zu niedrige Tribüne');
      ok(!planExtras(x1, withBoards(x1, [{ kind: 'ring', spots: [] }, { kind: 'halo', spots: [] }]), 2025, bowl).errors.length, 'Videoring und Videoring am Dach zusammen möglich');
      ok(planExtras(x1, withBoards(x1, [{ kind: 'ring', spots: [] }]), 2025, bowl.map((b, i) => (i ? b : { ...b, tiers: [] }))).errors.length > 0, 'Videoring braucht Ränge rundum');
    }
    // Neubau mit gewählter Ausstattung (Wunsch Pascal 15.12.2026): Aufpreis, Prüfung gegen die neuen Blöcke, bei Eröffnung gespeichert
    {
      const g3 = mk(); const c3 = g3.clubs[g3.managedClubId];
      g3.calendar.currentDate = '2025-07-01'; c3.finances.balance = 9e10; delete c3.stadium.built;
      const sp = { capacity: 52000, standing: 1 as const, roof: 'full' as const, lounges: 12, vip: true };
      const base = rebuildPlanFor(g3, sp);
      const fx = freshExtras(c3, base.plan.blocks, 2025);
      const want = withBoards(fx, [{ kind: 'ring', spots: [] }, { kind: 'modcube', spots: ['center'] }]);
      const more = rebuildPlanFor(g3, sp, undefined, want);
      ok(!more.plan.errors.length && more.extrasCost > 0 && more.cost === base.cost + more.extrasCost, `Neubau: Aufpreis der Ausstattung (${more.plan.errors.join(' ')})`);
      ok(rebuildPlanFor(g3, sp, undefined, fx).cost === base.cost, 'Neubau: mitgelieferte Ausstattung kostet nichts extra');
      ok(rebuildPlanFor(g3, { ...sp, roof: 'partial' }, undefined, want).plan.errors.length > 0, 'Neubau: Würfel ohne volles Dach abgelehnt');
      const r3 = startRebuild(g3, sp, 'loan', 30, undefined, want);
      ok(r3.ok, `Neubau mit Ausstattung: ${r3.text}`);
      const fin3 = c3.stadium.blockProject!.finishDate;
      g3.calendar.currentDate = fin3; stadiumDaily(g3, fin3);
      ok(!c3.stadium.blockProject && boardsOf(c3.stadium.extras!).map((s) => s.kind).join() === 'ring,modcube', 'Neubau: gewählte Anzeigen stehen im fertigen Stadion');
    }
    ok(planExtras(x1, { ...x1, board: 'video' }, 1980, c.stadium.blocks!).errors.length > 0, 'Videowand 1980 noch nicht erhältlich');
  }
  // Gästeblock auf der Haupttribüne nimmt dort Plätze, Fankurve mit günstigen Stehplätzen hebt die Stimmung
  {
    const gx = mk(); const c = gx.clubs[gx.managedClubId];
    const capsA = capsFor(c, 1990).caps; // eigener Gästeblock ab 1984
    c.stadium.fans = { away: 'haupt' };
    const capsB = capsFor(c, 1990).caps;
    ok((capsB.gast ?? 0) === (capsA.gast ?? 0) && (capsB.steh ?? 0) >= (capsA.steh ?? 0), `Gästeblock Haupttribüne: Steh ${capsA.steh} → ${capsB.steh}, Gäste ${capsB.gast}`);
    const sc = standCaps(c, capsB)!; const raw = rawStandCaps(c)!;
    const rawHaupt = raw.haupt.steh + raw.haupt.sitz + raw.haupt.dach + raw.haupt.premium;
    const scHaupt = (sc.haupt.steh ?? 0) + (sc.haupt.sitz ?? 0) + (sc.haupt.dach ?? 0) + (sc.haupt.premium ?? 0);
    ok(scHaupt < rawHaupt, `Tribünenkontingent Haupttribüne ${rawHaupt} → ${scHaupt}`);
    const stand = (['tor1', 'tor2', 'ecke1', 'ecke2', 'ecke3', 'ecke4'] as const).find((s) => raw[s].steh > 0.5 * (raw[s].steh + raw[s].sitz + raw[s].dach))!;
    c.stadium.fans = { away: 'haupt', home: stand };
    const cheap = fanStandMood(c, year, 'ger')!;
    const s = ensureSeating(c, year); s.tickets = { ...(s.tickets ?? {} as any), stand: { [stand]: { steh: refPrice(c, 'steh', year) * 1.6 } } } as any;
    const dear = fanStandMood(c, year, 'ger')!;
    ok(cheap.mood > 0 && dear.mood < cheap.mood, `Fankurve: Richtpreis ${cheap.mood} · teuer ${dear.mood}`);
    const eng = fanStandMood(c, 2000, 'eng')!;
    ok(!eng.standing && Math.abs(eng.mood) <= 3, `England 2000: kein Stehen, halbe Wirkung (${eng.mood})`);
  }
  // Bauablauf: Etappen (immer ein Teil offen) und Ausweichstadion
  {
    const gx = mk(); const c = gx.clubs[gx.managedClubId]; const bl = c.stadium.blocks!;
    const t = bl.filter((b) => b.id === 'north_w' || b.id === 'south_w' || b.id === 'main_m').map((b) => ({ ...clone(b), roof: 'full' as const }));
    const par = buildPlanFor(gx, t, null, 'parallel'), stg = buildPlanFor(gx, t, null, 'stages'), awy = buildPlanFor(gx, t, null, 'away');
    ok(stg.months > par.months && stg.cost > par.cost && stg.stages.length === 3, `Etappen: ${stg.stages.length} Etappen, ${stg.months} statt ${par.months} Mon.`);
    ok(awy.months <= par.months && awy.cost < par.cost && !!awy.away, `Ausweichstadion: ${awy.away?.name}, ${awy.away?.capacity} Plätze, ${awy.months} Mon.`);
    const cap0 = c.stadium.capacity;
    const r = startStadiumBuild(gx, t, null, 'stages', 'cash', 0);
    ok(r.ok, `Etappenbau starten: ${r.text}`);
    const bp = c.stadium.blockProject!;
    ok(c.stadium.capacity >= cap0 * 0.5 && bp.stages?.length === 3, `während Etappe 1 offen: ${c.stadium.capacity} von ${cap0}`);
    let d = gx.calendar.currentDate;
    while (d < bp.stages![0].finish) d = addMonths(d, 1);
    stadiumDaily(gx, bp.stages![0].finish);
    ok(bp.stages![0].done && c.stadium.blocks!.find((b) => b.id === stg.stages[0].ids[0])!.roof === 'full', 'Etappe 1 fertig: Block umgebaut, nächste Etappe gesperrt');
    stadiumDaily(gx, bp.finishDate);
    ok(!c.stadium.blockProject && c.stadium.blocks!.filter((b) => t.some((x) => x.id === b.id)).every((b) => b.roof === 'full'), 'alle Etappen fertig');
  }
}

// --- Bauregeln (engine/stadiumRules.ts): vier Größen, Bau je Tribüne, Rangfreigabe, Ecken, Platzangebot ---
{
  const gx = createNewGame({
    managedClubId: 'mgl', manager: { name: 'Test', nationality: 'GER', birthYear: 1950, style: 'balanced', background: 'newcomer' } as any,
    difficulty: 'normal' as any, realisticSquads: true, injuriesEnabled: true, speedMs: 300,
  });
  delete clubMgmt(gx).budget;
  const c = gx.clubs[gx.managedClubId]; const bl = c.stadium.blocks!;
  ok(c.stadium.rules === 2 && followsRules(bl) && bl.every((b) => b.tiers.every((t) => SIZE_ROWS.includes(t.rows))), 'neues Spiel: Stadion folgt den Bauregeln (feste Größen, gleich hohe Blöcke)');
  const n = bl.find((b) => b.id === 'north_w')!;
  ok(!planBlock(n, { ...clone(n), tiers: [{ ...n.tiers[0], rows: 20 }] }, 1975, c.stadium.capacity, 50).ok, '20 Reihen sind keine Ausbaugröße');
  ok(!planBlock(n, { ...clone(n), tiers: [{ seat: 'steh', rows: 16 }, { seat: 'steh', rows: 8 }] }, 1975, c.stadium.capacity, 50).ok, 'zweiter Rang über Größe 2 abgelehnt');
  ok(planBlock(n, { ...clone(n), tiers: [{ seat: 'steh', rows: 26 }, { seat: 'steh', rows: 8 }] }, 1975, c.stadium.capacity, 50).errors.every((e) => e === 'Es ist nichts geändert.'), 'zweiter Rang über Größe 3 erlaubt');
  ok(planBlock(n, { ...clone(n), tiers: [], roof: 'none' }, 1975, c.stadium.capacity, 50).ok, 'Tribüne hinter dem Tor darf ganz fehlen');
  const m = bl.find((b) => b.id === 'main_m')!;
  ok(!planBlock(m, { ...clone(m), tiers: [], roof: 'none', vip: false, lounges: 0 }, 1975, c.stadium.capacity, 50).ok, 'Haupttribüne braucht einen Rang');
  // Bau je Tribüne
  const st = sideTargets(bl, { ...clone(n), tiers: [{ seat: 'steh', rows: 26 }, { seat: 'bank', rows: 8 }] }, false);
  ok(st.length === 2 && st.every((t) => t.tiers.length === 2 && t.tiers[0].rows === 26 && t.tiers[1].seat === 'bank'), 'Ränge gelten für beide Blöcke der Nordtribüne');
  ok(groupPlanFor(gx, st).plan.ok && !groupPlanFor(gx, [st[0]]).plan.ok && groupPlanFor(gx, [st[0]], { part: true }).plan.ok, 'ganze Tribüne genehmigt, einzelner Block nicht (Teilrechnung schon)');
  // Ecken
  const high = bl.map((b) => st.find((t) => t.id === b.id) ?? b);
  const full = cornerBlock(high, 'curve_nw', 'full', 'steh'), low = cornerBlock(high, 'curve_nw', 'low', 'steh'), open = cornerBlock(high, 'curve_nw', 'open', 'steh');
  const mainRows = standRows(high, 'main');
  ok(full.tiers.length === Math.max(2, mainRows.length) && full.tiers[0].rows === Math.max(26, mainRows[0]) && low.tiers.length === Math.min(2, mainRows.length) && low.tiers[0].rows === Math.min(26, mainRows[0]),
    `Ecke voll ${full.tiers.map((t) => t.rows).join('+')}, niedrig ${low.tiers.map((t) => t.rows).join('+')} (Haupt ${mainRows.join('+')}, Nord 26+8)`);
  ok(!open.tiers.length && open.roof === 'none' && tierCapacity('curve_nw', { seat: 'steh', rows: 8 }) > 0, 'offene Ecke: kein Rang, kein Dach');
  const withFull = high.map((b) => (b.id === 'curve_nw' ? full : b));
  ok(cornerState(withFull, 'curve_nw') === 'full' && !structureErrors(withFull).length, 'Zustand der Ecke erkannt');
  const lowered = withFull.map((b) => (b.id.startsWith('north') ? { ...b, tiers: [{ seat: 'steh' as const, rows: 8 }] } : b.id.startsWith('main') ? { ...b, tiers: [{ seat: 'bank' as const, rows: 8 }] } : b));
  ok(structureErrors(lowered).length > 0 && clipCorners(lowered).some((t) => t.id === 'curve_nw' && t.tiers.length === 1 && t.tiers[0].rows === 8), 'Ecke höher als die Nachbarn: Fehler, Kürzen behebt ihn');
  ok(planBlock(bl.find((b) => b.id === 'curve_nw')!, open, 1975, c.stadium.capacity, 50).ok, 'Ecke öffnen ist ein gültiger Umbau');
  // Platzangebot
  const t0 = { seat: 'schale' as const, rows: 36 };
  const capN = tierCapacity('main_m', t0), capT = tierCapacity('main_m', { ...t0, space: 'tight' }), capW = tierCapacity('main_m', { ...t0, space: 'wide' });
  ok(capT > capN && capW < capN && Math.abs(capT / capN - 1.1) < 0.03 && Math.abs(capW / capN - 0.9) < 0.03, `Platzangebot: eng ${capT}, normal ${capN}, großzügig ${capW}`);
  const wide = clone(c); wide.stadium.blocks = bl.map((b) => ({ ...clone(b), tiers: b.tiers.map((t) => ({ ...t, space: 'wide' as const })) }));
  const tight = clone(c); tight.stadium.blocks = bl.map((b) => ({ ...clone(b), tiers: b.tiers.map((t) => ({ ...t, space: 'tight' as const })) }));
  ok(stadiumComfort(wide, 1975)!.comfort > stadiumComfort(c, 1975)!.comfort && stadiumComfort(tight, 1975)!.comfort < stadiumComfort(c, 1975)!.comfort, 'großzügig hebt den Komfort, eng senkt ihn');
  const sp = planBlock(m, { ...clone(m), tiers: m.tiers.map((t) => ({ ...t, space: 'wide' as const })) }, 1975, c.stadium.capacity, 50);
  ok(sp.ok && sp.costBase > 0 && sp.addCapacity < 0, `Platzangebot ändern: ${sp.costBase} DM, ${sp.addCapacity} Plätze`);
  ok(!loungeBand(bl, 'north') && loungeBand(bl.map((b) => (b.id === 'north_w' ? { ...b, lounges: 1 } : b)), 'north'), 'Logenband der Tribüne');
  // Alte Spielstände: freie Reihen → feste Größen, Kapazität ungefähr gleich
  for (const [label, rows] of [['klein', [7, 5, 4, 4, 3]], ['mittel', [22, 19, 17, 15, 12]], ['groß', [33, 30, 28, 27, 21]]] as [string, number[]][]) {
    const o = clone(c); o.stadium.rules = undefined;
    const idx = { main: 0, opposite: 1, north: 2, south: 3, curve: 4 } as Record<string, number>;
    o.stadium.blocks = bl.map((b, i) => {
      const side = b.id.startsWith('main') ? 'main' : b.id.startsWith('opp') ? 'opposite' : b.id.startsWith('north') ? 'north' : b.id.startsWith('south') ? 'south' : 'curve';
      const r = rows[idx[side]] + (i % 2);
      return { ...clone(b), lounges: side === 'main' ? 2 : 0, roof: 'full' as const, tiers: label === 'groß' ? [{ seat: 'schale' as const, rows: r }, { seat: 'schale' as const, rows: Math.max(3, r - 12) }] : [{ seat: b.tiers[0]?.seat ?? 'steh', rows: r }] };
    });
    const cap0 = blocksCapacity(o.stadium.blocks!); o.stadium.capacity = cap0; o.stadium.priceBase = priceMix(o.stadium.blocks!);
    const tf = ticketFactor(o);
    ok(convertToRules(o) && followsRules(o.stadium.blocks!) && o.stadium.rules === 2, `alter Spielstand (${label}) auf Bauregeln umgestellt`);
    const cap1 = blocksCapacity(o.stadium.blocks!);
    ok(Math.abs(cap1 - cap0) / cap0 < 0.06 && o.stadium.capacity === cap1 && Math.abs(ticketFactor(o) - tf) < 0.01, `  Kapazität ${cap0} → ${cap1}, Ticketfaktor bleibt`);
    ok(o.stadium.blocks!.reduce((s, b) => s + b.lounges, 0) === 6 && !convertToRules(o), '  Logen bleiben, Umstellung nur einmal');
  }
  // läuft ein Umbau, wartet die Umstellung
  const busy = clone(c); busy.stadium.rules = undefined; busy.stadium.blocks![0].tiers[0].rows = 11; busy.stadium.blockProject = { blockId: 'main_n' } as any;
  ok(!convertToRules(busy) && busy.stadium.blocks![0].tiers[0].rows === 11, 'während eines Umbaus wird nicht umgestellt');
  ok(CORNER_IDS.length === 4, 'vier Ecken');
}

// Stile (engine/stadiumStyles.ts): Epoche aus dem Jahr, Linie frei, alte Epochen nur mit Bestand
{
  const { blockStyle, epochChoices, epochOf, epochYear, stadiumStyle } = await import('../src/engine/stadiumStyles');
  const eq = (a: unknown, b: unknown, m: string) => { if (JSON.stringify(a) !== JSON.stringify(b)) { console.error('FEHLER Stil: ' + m, a, b); fails++; } };
  eq([1975, 1988, 2003, 2022, 2031].map(epochOf), [0, 1, 2, 3, 4], 'Epochen');
  eq(blockStyle({}, { built: 1962 }), { line: 'B', epoch: 0 }, 'alter Spielstand ohne Linie');
  eq(blockStyle({ look: 2005, style: 'A' }, { built: 1962 }), { line: 'A', epoch: 2 }, 'Linie und Epoche');
  const T = [{ seat: 'steh', rows: 16 }];
  const st = { built: 1962, blocks: [{ id: 'main_m', tiers: T, look: 1990, style: 'C' }, { id: 'opp_m', tiers: T }, { id: 'north_w', tiers: [], look: 2010 }] } as never;
  eq(epochChoices(st, 2024), [0, 1, 3], 'alte Epochen nur, solange Teile stehen (leerer Block zählt nicht)');
  eq(epochChoices({ built: 2024, blocks: [{ id: 'main_m', tiers: T }] } as never, 2024), [3], 'nur die aktuelle Epoche');
  eq(stadiumStyle(st).epoch <= 1, true, 'vorherrschender Stil');
  eq([epochYear(3, st, 2024), epochYear(0, st, 2024), epochYear(1, st, 2024)], [2024, 1962, 1988], 'Jahr einer Epoche');
}
// Baustellen (engine/stadiumSites.ts) und Angebote für das Ausweichstadion (game/stadiumBuild.ts)
{
  const { siteView } = await import('../src/engine/stadiumSites');
  const { awayVenues, awayVenue } = await import('../src/game/stadiumBuild');
  const bad = (m: string) => { console.error('FEHLER Baustelle: ' + m); fails++; };
  const T = [{ seat: 'steh', rows: 16 }];
  const ids = ['main_n', 'main_m', 'main_s', 'opp_n', 'opp_m', 'opp_s', 'north_w', 'north_e', 'south_w', 'south_e', 'curve_nw', 'curve_ne', 'curve_sw', 'curve_se'];
  const bl = ids.map((id) => ({ id, tiers: T, roof: 'none', vip: false, lounges: 0 })) as never as import('../src/types').StadiumBlock[];
  const tg = (id: string) => ({ ...bl.find((b) => b.id === id)!, tiers: [{ seat: 'steh', rows: 26 }] }) as never as import('../src/types').StadiumBlock;
  const proj = (o: object) => ({ blockId: 'north_w', target: tg('north_w'), more: [tg('north_e'), tg('opp_m')], startDate: '1980-01-01', finishDate: '1981-01-01', cost: 1, financing: 'cash', capacityLoss: 0, ...o }) as never;
  if (Object.keys(siteView(bl, undefined, '1980-06-01').sites).length) bad('ohne Projekt keine Baustelle');
  const par = siteView(bl, proj({ mode: 'parallel' }), '1980-07-01');
  if (Object.keys(par.sites).sort().join() !== 'north_e,north_w,opp_m' || par.sites.north_w!.kind !== 'scaffold' || Math.abs(par.sites.north_w!.progress - 0.5) > 0.02) bad('alles gleichzeitig: Gerüst an allen Blöcken, Fortschritt nach Datum');
  if (siteView(bl, proj({ mode: 'away' }), '1980-07-01').sites.opp_m!.kind !== 'rising') bad('Abriss: Rohbau');
  const stg = siteView(bl, proj({ mode: 'stages', stages: [{ ids: ['north_w', 'north_e'], finish: '1980-07-01', done: true }, { ids: ['opp_m'], finish: '1981-01-01' }] }), '1980-10-01');
  if (Object.keys(stg.sites).join() !== 'opp_m' || Math.abs(stg.sites.opp_m!.progress - 0.5) > 0.02) bad('Etappen: nur die laufende Etappe ist Baustelle');
  const all14 = proj({ rebuild: true, target: tg('main_n'), more: ids.slice(1).map(tg) });
  const rb1 = siteView(bl, all14, '1980-04-01'), rb2 = siteView(bl, all14, '1980-10-01');
  if (!rb1.sites.north_w || rb1.sites.main_m || rb1.blocks.find((b) => b.id === 'north_w')!.tiers[0].rows !== 16) bad('Neubau, erste Hälfte');
  if (rb2.sites.north_w || !rb2.sites.main_m || rb2.blocks.find((b) => b.id === 'north_w')!.tiers[0].rows !== 26) bad('Neubau, zweite Hälfte: die erste steht schon neu da');
  if (Object.keys(siteView(bl, proj({ target: bl[0], more: undefined, blockId: 'main_n' }), '1980-07-01').sites).length) bad('nur Ausstattung: keine Baustelle');
  const g2 = g;
  const vs = awayVenues(g2);
  if (vs.length < 2 || !vs.some((v) => v.kind === 'city') || new Set(vs.map((v) => v.id)).size !== vs.length) bad('Ausweichstadion: mindestens zwei verschiedene Angebote, darunter das städtische Stadion');
  if (vs.some((v) => v.capacity < 6000 || v.rentBase <= 0 || !v.name)) bad('Ausweichstadion: Angebot unvollständig');
  if (awayVenue(g2).id !== vs[0].id || awayVenue(g2, vs[vs.length - 1].id).id !== vs[vs.length - 1].id || awayVenue(g2, 'gibt-es-nicht').id !== vs[0].id) bad('Ausweichstadion: Wahl');
}
// Veranstaltungen (engine/stadiumEvents.ts, game/stadiumEvents.ts): Laufbahn, Mindestplätze, Umbau
{
  const { eventOutlook } = await import('../src/engine/stadiumEvents');
  const { extrasOf } = await import('../src/engine/stadiumExtras');
  const bad = (m: string) => { console.error('FEHLER Veranstaltungen: ' + m); fails++; };
  const c = g.clubs[g.managedClubId];
  const keepCap = c.stadium.capacity, keepX = c.stadium.extras, keepBlocks = c.stadium.blocks;
  const kind = (y: number, k: string) => eventOutlook(c, y, 'Deutschland', 'summer').find((o) => o.def.kind === k);
  c.stadium.extras = { ...extrasOf(c, 1990), track: false };
  if (kind(1990, 'athletics')?.expected) bad('Sportfest ohne Laufbahn');
  c.stadium.extras = { ...extrasOf(c, 1990), track: true };
  if (!kind(1990, 'athletics')?.expected) bad('Sportfest mit Laufbahn');
  c.stadium.blocks = undefined; c.stadium.capacity = 12000;
  if (kind(1990, 'concert')?.expected) bad('Konzerte erst ab 20.000 Plätzen');
  c.stadium.capacity = keepCap; c.stadium.extras = keepX; c.stadium.blocks = keepBlocks;
  // Ablauf (Anfragen, Zusagen, Abrechnung, Umbau): npm run test:stadiumevents
}

// --- Planer je Tribüne (engine/stadiumStands.ts): jede Bedienung ergibt ein Stadion nach den Bauregeln ---
{
  console.log('Planer je Tribüne');
  const S = await import('../src/engine/stadiumStands');
  const { rebuildBlocks } = await import('../src/engine/stadiumStandard');
  const { STAND_SIDES } = await import('../src/engine/stadiumRules');
  const bad = (t: string) => { fails++; console.log('  FEHLER:', t); };
  for (const year of [1975, 1990, 2010]) {
    for (const base of [clone(g.clubs[g.managedClubId].stadium.blocks!), rebuildBlocks({ capacity: 30000, standing: 2, roof: 'partial', lounges: 0, vip: true }, year)]) {
      if (!followsRules(base)) continue;
      // jede Tribüne über die ganze Leiter, Ecken in allen Zuständen dazwischen
      for (const side of STAND_SIDES) {
        let b = base;
        for (let step = S.standState(b, side, year).minStep; step <= S.LADDER_MAX; step++) {
          b = S.setStandStep(b, side, step, year);
          const st = S.standState(b, side, year);
          if (st.step !== step || !st.exact) bad(`${year} ${side}: Stufe ${step} ergibt ${st.step}`);
          const err = structureErrors(b);
          if (err.length) { bad(`${year} ${side} Stufe ${step}: ${err[0]}`); break; }
          for (const c of ['open', 'low', 'full'] as const) { const e2 = structureErrors(S.setCorners(b, c, year)); if (e2.length) { bad(`${year} ${side} Stufe ${step}, Ecken ${c}: ${e2[0]}`); break; } }
        }
        // Dach, Plätze, Platzangebot, VIP, Logen, Stil ändern nie die Struktur
        let c = S.setStandRoof(b, side, 'full');
        c = S.setStandSeat(c, side, 'lower', 'bank'); c = S.setStandSpace(c, side, 'wide'); c = S.setStandVip(c, side, 'all'); c = S.setStandLounges(c, side, 99, year); c = S.setStandStyle(c, side, 'C');
        if (structureErrors(c).length) bad(`${year} ${side}: Ausstattung bricht die Bauregeln`);
        const st = S.standState(c, side, year);
        if (st.roof !== 'full' || st.lower !== 'bank' || st.space !== 'wide' || st.vip !== 'all') bad(`${year} ${side}: Ausstattung nicht übernommen`);
        if (st.lounges > st.maxLounges) bad(`${year} ${side}: ${st.lounges} Logen über dem Limit ${st.maxLounges}`);
        // Tribüne abreißen räumt Dach, VIP und Logen ab (Haupttribüne bleibt mindestens Stufe 1)
        if (side !== 'main') { const z = S.setStandStep(c, side, 0, year); if (S.standState(z, side, year).capacity !== 0 || structureErrors(z).length) bad(`${year} ${side}: Abriss hinterlässt Reste`); }
      }
    }
    // Vorgabe für den Neubau: rund, regelkonform, nah an der Wunschzahl
    for (const target of [8000, 15000, 30000, 42000, 60000, 85000]) {
      const t = S.templateBlocks(rebuildBlocks({ capacity: target, standing: 1, roof: 'full', lounges: 0, vip: true }, year), target, year);
      const cap = blocksCapacity(t);
      if (structureErrors(t).length) bad(`Vorgabe ${year}/${target}: ${structureErrors(t)[0]}`);
      if (Math.abs(cap - target) > Math.max(3500, target * 0.12)) bad(`Vorgabe ${year}/${target}: ${cap} Plätze`);
      const steps = STAND_SIDES.map((k) => S.standState(t, k, year).step);
      if (Math.max(...steps) - Math.min(...steps) > 2) bad(`Vorgabe ${year}/${target}: Tribünen zu ungleich (${steps.join('/')})`);
    }
  }
  // Neubau mit eigenem Entwurf: Plan übernimmt die Blöcke
  const spec = { capacity: 30000, standing: 1 as const, roof: 'full' as const, lounges: 0, vip: false };
  const custom = S.setStandStep(S.templateBlocks(rebuildBlocks(spec, 1975), 30000, 1975), 'main', 8, 1975);
  const stx = g.clubs[g.managedClubId].stadium, keepBuilt = stx.built; stx.built = 1950;
  const rp = rebuildPlanFor(g, spec, custom);
  stx.built = keepBuilt;
  if (rp.plan.capacity !== blocksCapacity(custom)) bad('Neubau mit eigenem Entwurf: Plätze weichen ab');
  if (rp.plan.errors.length) bad('Neubau mit eigenem Entwurf: ' + rp.plan.errors[0]);
}
console.log(fails ? `\n${fails} Fehler` : '\nAlle Stadion-Tests bestanden.');
process.exit(fails ? 1 : 0);
