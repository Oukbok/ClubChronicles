// =============================================================================
// Manager-Fähigkeiten (game/managerSkills/) ohne UI:
//  • Startverteilung aus dem Spielstart (Schwierigkeit → Startpunkte, Grenze Stufe 6)
//  • eine Saison ab 1975 als Mensch: Spiele gezählt, Erfahrung, Erfahrungspunkte,
//    Meilensteine nur einmal, Punkte mit Rang/Bereich, Grenzen beim Setzen
//  • Wirkung: Faktoren je Stufe, Marketing-Zuschlag auf Buchungen nur beim eigenen Verein
//  • alter Spielstand ohne Zustand: migrateManagerSkills idempotent
//   npm run test:mgrskills
// =============================================================================
import { createNewGame } from '../src/game/newGame';
import { processDay, DayUi } from '../src/game/day';
import { findOwnMatchDue, quickSimOwnMatch } from '../src/game/ownMatch';
import { CalendarEngine } from '../src/engine/calendar';
import { book } from '../src/engine/financeBook';
import { bindGameIds } from '../src/game/resetModuleState';
import { migrateManagerSkills, xpForResult, xpNeed } from '../src/game/managerSkills/apply';
import { spendUse, useBlock, useFx } from '../src/game/managerSkills/uses';
import { mgrFeeFactor, mgrIncomeFactor, mgrTrainFactor, mgrYouthPotBonus } from '../src/game/managerSkills/effects';
import { levelCost, MGR_BASE, MGR_MAX, MGR_SKILLS, RANK_CAP, START_POINTS } from '../src/game/managerSkills/skills';
import { MILESTONES } from '../src/game/managerSkills/milestones';
import { applyDecay, mgrSkillsSeasonEnd, seasonPoints } from '../src/game/managerSkills/decay';
import { ensureMgrSkills, isRefresh, nextCost, peakOf, mgrSkillsPeek, pendingSkillNews, trimSkillNews, reachLevel, sanitizeStart, spendPoint, spentOf, startBonusFor, startBudget, startCanRaise } from '../src/game/managerSkills/state';
import { Game } from '../src/game/state';
import { personOf } from '../src/game/person';

const store = new Map<string, string>();
(globalThis as any).localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, v); }, removeItem: (k: string) => { store.delete(k); }, key: () => null, length: 0, clear: () => store.clear() };
let seed = 1975;
Math.random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

let fails = 0;
const ok = (c: boolean, msg: string) => { console.log(`${c ? 'OK  ' : 'FEHL'} ${msg}`); if (!c) fails++; };
const ui: DayUi = { onOwnMatch: () => {}, onRatingCeremony: () => {}, onSeasonEnd: () => {}, onOwnMatchDue: () => {}, onCupDraw: () => false, onCampEnd: () => false, onTransferWindow: () => false, onIndoorShow: () => false };

// --- Startverteilung ------------------------------------------------------------------------------
const want = { angriff: 12, abwehr: 6, athletik: 6, marketing: 5 };
const lv = sanitizeStart(want, START_POINTS.normal);
ok(lv.angriff === RANK_CAP.start, `Start höchstens Stufe ${RANK_CAP.start} (angriff ${lv.angriff})`);
ok(spentOf(lv) <= START_POINTS.normal, `Startpunkte eingehalten (${spentOf(lv)} von ${START_POINTS.normal})`);
ok(spentOf(sanitizeStart({ angriff: 6, abwehr: 6, athletik: 6, taktik: 6, fuehrung: 6 }, START_POINTS.hard)) === START_POINTS.hard, `Schwer: Verteilung wird bei ${START_POINTS.hard} Punkten gekappt`);
ok(MGR_BASE === 1 && Object.values(sanitizeStart({}, 20)).every((v) => v === 1), 'Grundstufe 1 (Wunsch Pascal 12.12.2026)');
// Werdegang (seit 12.12.2026 abends): sechs Stufen −5 … +20 in 5er-Schritten.
const exb = startBonusFor('ex_pro');
ok(exb.n === 15 && exb.area === undefined, 'Ex-Profi: 15 freie Fähigkeitspunkte');
const b2 = startBudget({ marketing: 6 }, 0, { n: 6 });
ok(b2.lv.marketing === 6 && b2.free + b2.bonus === 1, `Werdegang-Punkte frei verteilbar (${JSON.stringify(b2)})`);
ok(startCanRaise(b2, 'abwehr', { n: 6 }) && startCanRaise(b2, 'marketing', { n: 6 }), 'Plus frei bis Stufe 10 (Wunsch Pascal 12.12.2026)');
ok(!startCanRaise(startBudget({ marketing: 10 }, 20), 'marketing'), 'Start höchstens Stufe 10');
ok(['outsider', 'rookie', 'youth_coach', 'tactician', 'ex_pro', 'legend'].map((b) => startBonusFor(b).n).join() === '-5,0,5,10,15,20', 'Werdegang −5 bis +20 in 5er-Schritten');
const qb = startBudget({ angriff: 10, abwehr: 10 }, 20, startBonusFor('outsider'));
ok(qb.lv.angriff + qb.lv.abwehr - 2 === 15 && qb.free === 0, `Quereinsteiger: 5 Punkte Abzug (${JSON.stringify(qb)})`);

seed = 1975;
const g: Game = createNewGame({
  managedClubId: 'fra', startYear: 1975,
  manager: { name: 'Pascal Test', nationality: 'GER', birthYear: 1940, style: 'balanced', background: 'ex_pro', skills: { angriff: 6, taktik: 5, marketing: 4 } } as any,
  difficulty: 'normal' as any, realisticSquads: true, injuriesEnabled: true, speedMs: 300,
} as any);
const st = ensureMgrSkills(g);
ok(st.lv.angriff === 6 && st.lv.taktik === 5 && st.lv.marketing === 4 && st.lv.abwehr === 1, 'Verteilung aus dem Spielstart übernommen');
// Ex-Profi: 15 Werdegang-Punkte + 20 freie, verteilt 5 + 4 + 3 = 12 → 23 auf dem Konto.
ok(st.bank.length === START_POINTS.normal + 15 - 12 && st.bank.every((p) => p.rank === 'start' && !p.area), `Rest als Startpunkte auf dem Konto (${st.bank.length})`);
ok(!!(g as any).humans?.h1?.skills, 'Ablage je Manager unter humans.h1.skills');

// --- Wirkung je Stufe -----------------------------------------------------------------------------
ok(Math.abs(mgrTrainFactor(g, 'shooting') - (1 + 0.15 * 0.22)) < 1e-9, `Angriff 6: Abschlusstraining ×${mgrTrainFactor(g, 'shooting').toFixed(3)}`);
ok(mgrTrainFactor(g, 'defending') < 1, `Abwehr 1: Abwehrtraining ×${mgrTrainFactor(g, 'defending').toFixed(3)} (Nachteil)`);
ok(mgrTrainFactor(g, 'recovery') === 1, 'Regeneration unberührt');
ok(mgrIncomeFactor(g) === 1, 'Marketing 4 neutral');
ok(mgrFeeFactor(g) > 1 && mgrYouthPotBonus(g) < 0, 'Verhandlung/Jugend 1: Nachteile');
st.lv.marketing = 10;
bindGameIds(g);
const own = g.clubs[g.managedClubId];
const other = Object.values(g.clubs).find((c) => c.id !== own.id)!;
const b0 = own.finances.balance, o0 = other.finances.balance;
book(own.finances, g.calendar.currentDate, 100000, 'sponsorship', 'Test', false);
book(other.finances, g.calendar.currentDate, 100000, 'sponsorship', 'Test', false);
book(own.finances, g.calendar.currentDate, 100000, 'ticket_sales', 'Test', false);
ok(own.finances.balance - b0 === 100000 + Math.round(100000 * (1 + 0.15 * 0.5)) , `Marketing 10 (1975, halbe Wirkung): +${own.finances.balance - b0 - 200000} auf Sponsoring, Karten unberührt`);
ok(other.finances.balance - o0 === 100000, 'Andere Vereine ohne Zuschlag');
own.finances.balance = b0; own.finances.income.sponsorship -= Math.round(100000 * 1.075); own.finances.income.ticketSales -= 100000; other.finances.balance = o0; other.finances.income.sponsorship -= 100000;
st.lv.marketing = 4;

// --- Erfahrung je Wettbewerb ----------------------------------------------------------------------
ok(xpForResult({ kind: 'liga', label: '' }, 1, true) === 10 && xpForResult({ kind: 'liga', label: '' }, 3, true) === 3, 'Liga: 1. Liga 10, 3. Ebene 3');
ok(xpForResult({ kind: 'euro', euroComp: 'ec', label: '' }, 1, true) === 40, 'Pokal der Landesmeister 40');
ok(xpForResult({ kind: 'pokal', label: 'Pokal · Finale' }, 1, true) === 25 && xpForResult({ kind: 'pokal', label: 'Pokal · Halbfinale' }, 1, true) === 18, 'Pokal: Finale 25, Halbfinale 18');

// --- Eine Saison ----------------------------------------------------------------------------------
let n = 0;
while (!CalendarEngine.isSeasonOver(g.calendar) && n++ < 1200) {
  const went = processDay(g, ui);
  if (!went) {
    const due = findOwnMatchDue(g);
    if (due) { quickSimOwnMatch(g, due); processDay(g, ui); }
  }
}
const s2 = mgrSkillsPeek(g)!;
const xpPts = s2.bank.filter((p) => p.rank === 'xp').length;
console.log(`     Spiele ${s2.games}, Erfahrungspunkte ${s2.xpPts} (+${s2.xp} XP), Meilensteine: ${Object.keys(s2.ms).join(', ') || '–'}, Konto ${s2.bank.length}`);
ok(s2.games >= 30, `Pflichtspiele gezählt (${s2.games})`);
ok(s2.xpPts >= 1 && xpPts === s2.xpPts, `Erfahrungspunkte verdient (${s2.xpPts})`);
ok(personOf(g).messages.some((m) => m.category === 'milestone' && /Fähigkeitspunkt/.test(m.subject)), 'Nachricht zum Erfahrungspunkt');
for (const id of Object.keys(s2.ms)) ok(s2.bank.filter((p) => p.src === id).length <= 1, `Meilenstein ${id} nur einmal vergeben`);

// --- Grenzen beim Setzen ------------------------------------------------------------------------
const d00 = g.calendar.currentDate;
s2.bank = [{ rank: 'xp', src: 'xp', date: g.calendar.currentDate }, { rank: 'bronze', area: 'business', src: 't', date: g.calendar.currentDate }];
s2.lv.angriff = 6;
ok(!spendPoint(g, 'angriff'), 'Erfahrungspunkt reicht nicht über Stufe 6');
s2.lv.taktik = 4;
ok(spendPoint(g, 'taktik') && s2.lv.taktik === 5, 'Alter Bronze-Punkt mit Bereich „Geschäft“ jetzt frei (auch auf Taktik)');
s2.bank = [{ rank: 'bronze', area: 'business', src: 't', date: g.calendar.currentDate }];
ensureMgrSkills(g);
ok(s2.bank.every((p) => !p.area), 'Bereichsbindung alter Stände entfernt');
// Stufe 10 = zwei Goldpunkte (Platin entfällt, Wahl Pascal 14.12.2026).
s2.bank = [{ rank: 'gold', src: 'ec1', date: g.calendar.currentDate }, { rank: 'silver', src: 'x', date: g.calendar.currentDate }, { rank: 'xp', src: 'xp', date: g.calendar.currentDate }];
s2.lv.angriff = 9;
ok(!spendPoint(g, 'angriff') && s2.lv.angriff === 9, 'Stufe 10: Gold + Silber/Erfahrung reicht nicht');
s2.bank.push({ rank: 'gold', src: 'meister1', date: g.calendar.currentDate });
ok(spendPoint(g, 'angriff') && s2.lv.angriff === 10 && s2.bank.length === 2 && !s2.bank.some((p) => p.rank === 'gold'), 'Zwei Goldpunkte heben auf Stufe 10');
s2.bank = [{ rank: 'platinum', src: 'ec1', date: g.calendar.currentDate }];
migrateManagerSkills(g);
ok(s2.bank[0].rank === 'gold', 'Alter Platinpunkt wird beim Laden Gold');
// Kosten je Stufe (Wunsch Pascal 13.12.2026): bis 6 ein Punkt, ab 7 zwei; ein Schlüsselpunkt mit Rang, der Rest beliebig.
ok([2, 3, 4, 5, 6, 7, 8, 9, 10].map(levelCost).join('') === '111112222', 'Kosten 1 bis Stufe 6, ab Stufe 7 zwei');
s2.lv.abwehr = 6;
s2.bank = [{ rank: 'xp', src: 'xp', date: d00 }, { rank: 'xp', src: 'xp', date: d00 }];
ok(!spendPoint(g, 'abwehr'), 'Zwei Erfahrungspunkte reichen nicht für Stufe 7 (kein Schlüsselpunkt)');
s2.bank.push({ rank: 'gold', src: 'meister1', date: d00 });
ok(spendPoint(g, 'abwehr') && s2.lv.abwehr === 7 && s2.bank.length === 1 && s2.bank[0].rank === 'xp', 'Gold als Schlüssel + Erfahrungspunkt; ein Erfahrungspunkt bleibt');
s2.bank = [{ rank: 'gold', src: 'a', date: d00 }, { rank: 'gold', src: 'b', date: d00 }, { rank: 'xp', src: 'xp', date: d00 }, { rank: 'xp', src: 'xp', date: d00 }];
ok(reachLevel(s2, 'abwehr') === 9, `Erreichbar mit 2 Gold + 2 Erfahrung: Stufe 9 (${reachLevel(s2, 'abwehr')})`);
// Erfahrung wird teurer (200 + 250 je Punkt).
ok(xpNeed({ xpPts: 0 }) === 200 && xpNeed({ xpPts: 1 }) === 450 && xpNeed({ xpPts: 10 }) === 1400, 'Erfahrungsbalken wird je Punkt um 250 länger, höchstens 1400 (seit 19.12.2026)');

// --- Punkte einsetzen: zwei Münzen je Aktion, Kombination = Stärke (Wunsch Pascal 14.12.2026) ---------
{
  const club = g.clubs[g.managedClubId];
  s2.bank = Array.from({ length: 4 }, () => ({ rank: 'xp' as const, src: 'xp', date: d00 }));
  s2.bank.push({ rank: 'gold', src: 'ec1', date: d00 }, { rank: 'gold', src: 'meister1', date: d00 }, { rank: 'silver', src: 'europa', date: d00 });
  delete s2.uses;
  ok(useFx('team', []) === 0, 'Leere Felder: ±0');
  ok(useFx('team', ['bronze', 'bronze']) < useFx('team', ['silver', 'silver']) && useFx('team', ['silver', 'silver']) < useFx('team', ['gold', 'gold']), `Stärkere Münzen, mehr Wirkung (${useFx('team', ['bronze', 'bronze'])} / ${useFx('team', ['silver', 'silver'])} / ${useFx('team', ['gold', 'gold'])})`);
  ok(useFx('team', ['gold', 'bronze']) === useFx('team', ['silver', 'silver']), 'Gold + Bronze wirkt wie Silber + Silber');
  ok(useFx('team', ['xp', 'xp']) === useFx('team', ['bronze', 'bronze']), 'Erfahrungspunkte wirken wie Bronze');
  const conf0 = club.boardConfidence = 50;
  ok(!spendUse(g, 'board', ['gold']) && s2.bank.length === 7, 'Eine Münze reicht nicht');
  ok(!spendUse(g, 'board', ['silver', 'silver']) && s2.bank.length === 7, 'Fehlende Münze: nichts geht vom Konto');
  ok(spendUse(g, 'board', ['gold', 'gold']) && club.boardConfidence === conf0 + useFx('board', ['gold', 'gold']) && s2.bank.length === 5, `Vorstand überzeugen mit 2 × Gold: +${useFx('board', ['gold', 'gold'])} Vertrauen (${club.boardConfidence})`);
  ok(!s2.bank.some((p) => p.rank === 'gold'), 'Genau die gelegten Münzen gehen vom Konto');
  ok(!spendUse(g, 'board', ['bronze', 'bronze']) && useBlock(g, s2, 'board') === 'season', 'Jede Aktion einmal je Saison');
  const bal0 = club.finances.balance;
  ok(spendUse(g, 'sponsor', ['silver', 'bronze']) && club.finances.balance > bal0, `Sponsorenabend bringt Geld (+${club.finances.balance - bal0})`);
  const pl = club.playerIds.map((id) => g.players[id]).find((p) => p && !p.isYouth)!;
  pl.moraleScore = 50;
  ok(spendUse(g, 'team', ['bronze', 'bronze']) && Math.round(pl.moraleScore!) === 50 + useFx('team', ['bronze', 'bronze']), `Mannschaft einschwören mit 2 × Bronze: +${useFx('team', ['bronze', 'bronze'])} Moral (${pl.moraleScore})`);
  ok(s2.bank.length === 1 && useBlock(g, s2, 'fans') === 'points' && !spendUse(g, 'fans'), 'Eine Münze im Konto: kein Einsatz');
}

// --- Fenster beim Punktgewinn ----------------------------------------------------------------------
ok((s2.news?.length ?? 0) > 0 && s2.news!.some((x) => x.src === 'xp'), `Vormerkung fürs Fenster (${s2.news?.map((x) => `${x.src}×${x.n}`).join(', ')})`);
ok((s2.news ?? []).filter((x) => x.src === 'xp').length <= 1, 'Erfahrung im Fenster zusammengefasst');

// --- Maximalstufe erreichbar (Wunsch Pascal 12.12.2026) ----------------------------------------------
// Ausnahmekarriere: alle Meilensteine + 20 Erfahrungspunkte + Startpunkte Normal mit Legende (20 + 20): alles auf 10 (104 Punkte nötig).
const cnt = (r: string) => MILESTONES.filter((m) => m.rank === r).length;
console.log(`     Meilensteine: ${MILESTONES.length} (Gold ${cnt('gold')}, Silber ${cnt('silver')}, Bronze ${cnt('bronze')})`);
ok(cnt('platinum') === 0, 'Keine Platin-Meilensteine mehr');
ok(cnt('gold') >= MGR_SKILLS.length * 2, `Genug Gold für alle Fähigkeiten auf 10 (${cnt('gold')})`);
const d0 = g.calendar.currentDate;
s2.lv = Object.fromEntries(MGR_SKILLS.map((k) => [k, MGR_BASE])) as any; delete s2.peak;
s2.bank = [
  ...Array.from({ length: START_POINTS.normal + 20 }, () => ({ rank: 'start' as const, src: 'start', date: d0 })),
  ...Array.from({ length: 20 }, () => ({ rank: 'xp' as const, src: 'xp', date: d0 })),
  ...MILESTONES.map((m) => ({ rank: m.rank, area: m.area, src: m.id, date: d0 })),
];
for (let L = MGR_BASE + 1; L <= MGR_MAX; L++) for (const k of MGR_SKILLS) if (s2.lv[k] < L) spendPoint(g, k);
ok(MGR_SKILLS.every((k) => s2.lv[k] === MGR_MAX), `Ausnahmekarriere: alle Fähigkeiten auf 10 erreichbar (${MGR_SKILLS.map((k) => s2.lv[k]).join(' ')})`);
// Ohne die Erfolge einer Ausnahmekarriere (verborgene Meilensteine) nicht alles auf 10.
s2.lv = Object.fromEntries(MGR_SKILLS.map((k) => [k, MGR_BASE])) as any; delete s2.peak;
s2.bank = [
  ...Array.from({ length: START_POINTS.normal + 15 + 10 }, () => ({ rank: 'xp' as const, src: 'xp', date: d0 })),
  ...MILESTONES.filter((m) => !m.hidden).map((m) => ({ rank: m.rank, area: m.area, src: m.id, date: d0 })),
];
for (let L = MGR_BASE + 1; L <= MGR_MAX; L++) for (const k of MGR_SKILLS) if (s2.lv[k] < L) spendPoint(g, k);
ok(!MGR_SKILLS.every((k) => s2.lv[k] === MGR_MAX), `Alle sichtbaren Meilensteine + Ex-Profi + 10 Erfahrungspunkte: nicht alles auf 10 (${MGR_SKILLS.map((k) => s2.lv[k]).join(' ')})`);

// --- Alter Spielstand -----------------------------------------------------------------------------
delete (g as any).humans.h1.skills;
migrateManagerSkills(g);
const m1 = JSON.stringify(mgrSkillsPeek(g));
migrateManagerSkills(g);
ok(!!mgrSkillsPeek(g) && JSON.stringify(mgrSkillsPeek(g)) === m1, 'migrateManagerSkills legt an und ist idempotent');
{
  // Übervoller Erfahrungsbalken alter Stände: kappen statt auf einen Schlag auszahlen (Pascal 19.12.2026 „4 neue Fähigkeitspunkte“).
  const sx = mgrSkillsPeek(g)!;
  const bank0 = sx.bank.length;
  sx.xp = 5000;
  migrateManagerSkills(g);
  ok(sx.bank.length === bank0 && sx.xp === xpNeed(sx) - 1, `Übervoller Balken wird gekappt, keine Punkte (${sx.bank.length - bank0} neu, xp ${sx.xp})`);
}
ok(MGR_SKILLS.length === 8, 'Acht Fähigkeiten');

// --- Fenster „Neue Fähigkeitspunkte“ zählt nur Punkte, die noch auf dem Konto liegen (Fehler 14.12.2026: „59 neue“) ---
{
  const st = ensureMgrSkills(g);
  st.bank = [{ rank: 'xp', src: 'xp', date: d0 }, { rank: 'gold', src: 'x', date: d0 }];
  st.news = [{ src: 'meister1', n: 1, date: d0 }, { src: 'xp', n: 16, date: d0 }, { src: 'aufstieg', n: 1, date: d0 }];
  trimSkillNews(st); const once = JSON.stringify(st.news); trimSkillNews(st);
  ok(st.news!.reduce((s, n) => s + n.n, 0) === 2 && st.news![0].src === 'meister1' && st.news![1].src === 'aufstieg' && JSON.stringify(st.news) === once, `Vormerkungen je Münzsorte auf Kontostand gekürzt, neueste bleiben (${once})`);
  st.bank = [{ rank: 'xp', src: 'xp', date: d0 }];
  st.news = [{ src: 'triple', n: 1, date: d0 }, { src: 'xp', n: 1, date: d0 }];
  trimSkillNews(st);
  ok(st.news!.length === 1 && st.news![0].src === 'xp', 'Kein Goldpunkt im Konto: Gold-Grund fällt weg (Fehler „Das Triple“)');
  st.bank = [];
  ok(!pendingSkillNews(g) && !st.news, 'Leeres Konto: kein Fenster');
}

// --- Verfall, Auffrischen, Saisonbilanz (Wunsch Pascal 15.12.2026) ---------------------------------
{
  const st = ensureMgrSkills(g);
  st.bank = []; delete st.news; delete st.wear; delete st.peak; delete st.decaySeason;
  for (const k of MGR_SKILLS) st.lv[k] = 4;
  st.lv.taktik = 9; st.lv.jugend = 5;
  // Saisonbilanz (seit 19.12.2026): Meister mit Ziel 4 → Bronze (Ziel) + Silber (klar übertroffen) + Gold (Meisterschaft) + Silber (Pokal).
  const sp = seasonPoints({ pos: 1, exp: 4, tier: 1, titles: ['Meisterschaft', 'Pokalsieg'] });
  ok(sp.bronze === 1 && sp.silver === 2 && sp.gold === 1, `Saisonbilanz Double mit Ziel 4: ${JSON.stringify(sp)}`);
  ok(seasonPoints({ pos: 5, exp: 6, tier: 1, titles: [], euro: true }).bronze === 1, 'Ziel erreicht: ein Bronzepunkt, Europapokal gespielt allein bringt nichts (seit 19.12.2026)');
  const ec = seasonPoints({ pos: 3, exp: 3, tier: 1, titles: ['Europapokal'] });
  ok(ec.gold === 1 && ec.silver === 1, `Europapokalsieg: Gold + Silber (${JSON.stringify(ec)})`);
  const sp0 = seasonPoints({ pos: 12, exp: 9, tier: 1, titles: [] });
  ok(sp0.bronze + sp0.silver + sp0.gold === 0, 'Ziel verfehlt: keine Saisonpunkte');
  // Verfall: Stufe 9 veraltet schneller als Stufe 5, Stufe 4 nie.
  let drops9 = 0, drops5 = 0;
  for (let i = 0; i < 10; i++) {
    const lost = applyDecay(g, st);
    if (lost.some((x) => x.k === 'taktik')) { drops9++; st.lv.taktik = 9; }
    if (lost.some((x) => x.k === 'jugend')) { drops5++; st.lv.jugend = 5; }
    ok(!lost.some((x) => x.k === 'angriff'), `Saison ${i + 1}: Stufe 4 veraltet nie`);
  }
  ok(drops9 >= 3 && drops9 <= 4 && drops5 >= 1 && drops5 <= 2 && drops9 > drops5, `10 Spielzeiten: Stufe 9 sinkt ${drops9}×, Stufe 5 ${drops5}× (Normal)`);
  // Auffrischen: verlorene Stufe kostet einen beliebigen Punkt bis zur höchsten Stufe.
  st.lv.taktik = 9; st.peak = { taktik: 9 }; st.wear = { taktik: 0.7 };
  const lost = applyDecay(g, st);
  ok(lost.length === 1 && st.lv.taktik === 8 && isRefresh(st, 'taktik') && peakOf(st, 'taktik') === 9, `Stufe 9 → 8, auffrischbar bis 9 (${JSON.stringify(lost)})`);
  ok(nextCost(st, 'taktik') === 1, 'Auffrischen kostet einen Punkt (statt zwei mit Goldpunkt)');
  st.bank = [{ rank: 'xp', src: 'xp', date: d0 }];
  ok(spendPoint(g, 'taktik') && st.lv.taktik === 9 && st.bank.length === 0 && !isRefresh(st, 'taktik'), 'Mit einem Bronzepunkt zurück auf Stufe 9');
  st.bank = [{ rank: 'xp', src: 'xp', date: d0 }, { rank: 'xp', src: 'xp', date: d0 }];
  ok(!spendPoint(g, 'taktik'), 'Über die höchste Stufe hinaus gelten die normalen Kosten (Stufe 10 = zwei Goldpunkte)');
  // Saisonwechsel: einmal je Saison, Punkte + Nachricht + Fenster-Vormerkung.
  st.bank = []; delete st.news;
  const c = personOf(g).career!;
  const stint = c.stints[c.stints.length - 1];
  stint.seasons.push({ season: g.season, tier: 1, pos: 2, size: 18, ok: true, exp: 6, titles: ['Pokalsieg'] });
  mgrSkillsSeasonEnd(g);
  const after = st.bank.length;
  mgrSkillsSeasonEnd(g);
  ok(after >= 3 && st.bank.length === after, `Saisonwechsel: Ziel (1) + übertroffen + Pokal = mindestens 3 Punkte, nur einmal je Saison (${after}/${st.bank.length})`);
  ok(personOf(g).messages.filter((m) => m.subject.startsWith('Saisonbilanz')).length === 1, 'Eine Nachricht „Saisonbilanz“');
  ok((pendingSkillNews(g) ?? []).some((n) => n.src === 'season-s' && n.n === 2), `Fenster zeigt die Saisonbilanz (${JSON.stringify(st.news)})`);
  stint.seasons.pop();
}

console.log(fails ? `\n${fails} Fehler` : '\nAlles in Ordnung');
process.exit(fails ? 1 : 0);
