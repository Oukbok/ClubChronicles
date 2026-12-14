// =============================================================================
// Saison-Simulation ohne Browser: spielt N Saisons durch und misst die Balance.
//   npm run sim -- 10        (10 Saisons)
// Ausgabe je Saison: Liga-Durchschnitt, Top-Spieler, Altersstruktur, Meister,
// Kontostand des eigenen Vereins, Verletzte. Bricht bei Fehlern/NaN ab.
// =============================================================================
import { clubSquadSize } from '../src/game/squadSizeGame';
import { ninesLine } from './simNines';
import { worldClubs } from '../src/game/worldPool';
import { structureProblems, structureLine } from './simStructure';
import { awardsOf } from '../src/game/seasonAwardsGame';
import { AWARD_CATS } from '../src/engine/seasonAwards';
import { createNewGame } from '../src/game/newGame';
import { realismOptions } from '../src/game/realism';
import { seasonStartYear } from '../src/data/timeline';
import { headCoachNow, headCoachRows } from '../src/game/headCoaches';
import { quickHire } from '../src/game/trainerTeam';
import { bindCoaching } from '../src/game/coachingGame';
import { aiStaffSummary } from '../src/game/staffAi';
import { staffStrengthOf } from '../src/game/staffGame';
import { leanClubs } from '../src/game/staffLean';
import { coachCutFor, coachLevelFor } from '../src/engine/development';
import { memberLevel, teachFactor } from '../src/engine/coaching';
import { careerSummary } from './simCareers';
import { expSummary, expTrack } from './simExperience';
import { devSummary, devTrack } from './simDevelopment'; // DEV=1: Entwicklungskurve (Potenzial erreicht, Höhepunkt-Alter)
import { topReport, topSummary, youthReport, youthSummary } from './simReportYouthTop';
import { wagesReport, wagesSummary } from './simWages'; // WAGES=1: Gehaltsstruktur je Jahrzehnt
import { processDay, HEADLESS_UI } from '../src/game/day';
import { startNextSeason, leagueClubs } from '../src/game/season';
import { CalendarEngine } from '../src/engine/calendar';
import { Game } from '../src/game/state';
import { Player } from '../src/types';
import { recordFeeEUR } from '../src/data/transferRecords';
import { economyScale as econScale } from '../src/engine/economy';
import { roomAnalysis } from '../src/game/dressingRoomGame';
import { histModeFromEnv, histSummary, histTrack } from './simHistory';
import { leagueRepInit, leagueRepModeFromEnv, leagueRepSummary, leagueRepTrack } from './simLeagueRep';
import { repCheckReport, repCheckTrack } from './simLeagueRepCheck';
import { budgetCheck, budgetInit, budgetSummary } from './simBudget';
import { promBefore, promInit, promModeFromEnv, promSeasonEnd, promSeasonStart, promSummary } from './simPromises';
import { legSummary, legTrack } from './simLegends';
import { honoursSummary, honoursTrack } from './simHonours';
import { harvest, harvestWrite } from './simHarvest'; // HARVEST=datei: alle Texte des Spielstands sammeln (Sprachprüfung)
import { speedNote, speedSeason, speedSummary } from './simSpeed';
import { gbSummary, gbTrack, seasonAwardsTrack } from './simAwards';
import { hallSummary, hallTrack } from './simHall';
import { legacyFx, legacyPoints } from '../src/engine/clubLegacy';
import { managerDaily, managerInit, managerReport, mgrOff } from './simManager';
import { MANAGER_UI, managerMatchDay } from './simManagerMatch';
import { goalsSummary, goalsTrack } from './simGoals';
import { campAfter, campBefore, campInit, campModeFromEnv, campSeasonReport, campSeasonStart, campSummary } from './simCamp';
import { personOf } from '../src/game/person';
import { readFileSync } from 'node:fs';
import { decompressFromUTF16 } from 'lz-string';
import { prepareLoadedGame } from '../src/game/loadMigrations';
import { auditDaily, auditGame, auditStats, auditSummary } from './simAudit';

const seasons = Number(process.argv[2] ?? 3);

// Deterministischer Zufall, damit Läufe vergleichbar sind.
let seed = Number(process.env.SEED ?? 1975);
Math.random = () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// MANAGER=1 (Test-Vorlagen, Wunsch Pascal 12/2026): Manager „Pascal Franke“ mit dem ersten Gesicht der Galerie.
const MANAGER_PROFILE = {
  name: 'Pascal Franke', firstName: 'Pascal', lastName: 'Franke', nationality: 'GER', birthYear: 1948, birthDate: '1948-05-14',
  style: 'balanced', background: 'tactician', avatarSeed: 'pascal-franke', faceKey: 'manager/01', startMode: 'manager', sex: 'm',
  skills: { angriff: 3, abwehr: 4, athletik: 4, taktik: 5, fuehrung: 4, jugend: 5, verhandlung: 4, marketing: 3 },
};
// I18N_LANG=en: Spiel in dieser Sprache simulieren (Texte entstehen wie bei einem Spieler mit dieser Sprache).
if (process.env.I18N_LANG) await (await import('../src/i18n')).setLanguage(process.env.I18N_LANG as never);
// LOAD=public/saves/test-2000.txt: Spielstand laden und von dort weiterspielen (Test-Vorlagen 10 Jahre weiter, 12/2026).
function loadSaveFile(file: string): Game {
  const raw = readFileSync(file, 'utf8');
  const data = JSON.parse(raw.startsWith('LZ1:') ? decompressFromUTF16(raw.slice(4))! : raw);
  const game = data.game as Game;
  prepareLoadedGame(game);
  console.log(`Geladen: ${file} (${game.season}, ${game.calendar.currentDate}, ${game.clubs[game.managedClubId]?.name})`);
  return game;
}
const g: Game = process.env.LOAD ? loadSaveFile(process.env.LOAD) : createNewGame({
  managedClubId: process.env.CLUB ?? 'mgl',
  manager: (process.env.MANAGER ? MANAGER_PROFILE : { name: 'Sim', nationality: 'GER', birthYear: 1940, style: 'balanced', background: 'newcomer' }) as any,
  difficulty: 'normal' as any, realisticSquads: true, injuriesEnabled: true, speedMs: 300,
  legends: process.env.LEG !== '0', // LEG=0: ohne Ausnahmetalente (Vergleich)
  ...(process.env.START ? { startYear: Number(process.env.START) } : {}), // START=1995: anderes Startjahr
  ...(process.env.REALISM ? realismOptions(process.env.REALISM as any, 'both') : {}), // REALISM=historic|standard|free: wie im Assistenten
});

(g as any).simAutoManage = true; // eigener Verein wird wie ein KI-Verein gepflegt
// HUMAN=1: Managerkarriere wie ein Mensch (Cheftrainer besetzen, Vorstandsdruck gegen den Trainer, game/careerGame.ts).
if (process.env.HUMAN) { (g as any).simCareer = true; if (process.env.HUMAN === 'accept') (g as any).simCareerAccept = true; }
// MANAGER=1: Test-Vorlagen – Trainerteam bleibt `g.staff` und ein Manager-Autopilot pflegt es wie ein Mensch (tests/simManager.ts).
const managerMode = !!process.env.MANAGER;
if (managerMode) managerInit(g);
// HIST=aus|mittel|stark: Entwicklung der anderen Vereine (game/historicSteer.ts), Bericht tests/simHistory.ts.
const histMode = histModeFromEnv(process.env.HIST);
if (histMode) g.historyMode = histMode;
// LEAGUEREP=frei|historisch: Entwicklung der Ligen (game/leagueRepGame.ts), Bericht tests/simLeagueRep.ts.
const repMode = leagueRepModeFromEnv(process.env.LEAGUEREP);
leagueRepInit(g, repMode);
// CAMP=drills|plain: eigener Verein bucht jedes Trainingslager (tests/simCamp.ts).
campInit(g, campModeFromEnv(process.env.CAMP));
// PROMISES=aware|plain: Versprechen zum ersten Training mit Co-Trainer-Aufstellung (tests/simPromises.ts).
promInit(promModeFromEnv(process.env.PROMISES));
budgetInit(!!process.env.BUDGET); // BUDGET=1: Grenzen des Saisonbudgets für einen Menschen nachrechnen (tests/simBudget.ts)

const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
function leaguePlayers(game: Game): Player[] {
  return leagueClubs(game).flatMap((c) => c.playerIds.map((id) => game.players[id]).filter(Boolean));
}

function report(game: Game) {
  const ps = leaguePlayers(game);
  const ovr = ps.map((p) => p.overall).sort((a, b) => b - a);
  const bad = ps.filter((p) => !Number.isFinite(p.overall) || Object.values(p.attributes).some((v) => !Number.isFinite(v)));
  if (bad.length) throw new Error(`NaN bei ${bad.length} Spielern, z. B. ${bad[0].fullName}`);
  const top = game.leagues?.playerDivision?.tier === 1 ? null : game.leagues?.otherDivisions.find((d) => d.tier === 1);
  const champ = top ? top.table.rows?.[0] : game.table.rows?.[0];
  const my = game.clubs[game.managedClubId];
  console.log([
    game.season.padEnd(8),
    `Liga ${game.leagues?.playerDivision?.tier ?? '?'} Platz ${(game.table.rows.findIndex((r) => r.clubId === game.managedClubId) + 1)}`,
    `Ø ${avg(ovr).toFixed(1)}`,
    `Top10 ${avg(ovr.slice(0, 10)).toFixed(1)}`,
    `≥85: ${ovr.filter((o) => o >= 85).length}`,
    `≤60: ${ovr.filter((o) => o <= 60).length}`,
    `Alter ${avg(ps.map((p) => p.age)).toFixed(1)}`,
    `Spieler ${ps.length}`,
    `Jgd ${(game.leagueBalance?.shift ?? 0).toFixed(1)}`,
    `Meister ${champ ? game.clubs[champ.clubId]?.shortName ?? game.simClubs?.[champ.clubId]?.shortName ?? '?' : '?'}${champ && (champ.clubId.startsWith('eu_') || champ.clubId.startsWith('w_')) ? '(AUSLAND!)' : ''}`,
    `Konto ${Math.round(my.finances.balance / 1000)}k`,
    `Kader ${my.playerIds.length}`,
    `verletzt ${ps.filter((p) => p.injury).length}`,
    `EC ${game.euroCups?.ec?.winnerClubId ? (game.euroClubs?.[game.euroCups.ec.winnerClubId]?.shortName ?? game.clubs[game.euroCups.ec.winnerClubId]?.shortName ?? game.simClubs?.[game.euroCups.ec.winnerClubId]?.shortName) : '-'}`,
  ].join(' | '));
  if (process.env.TRANSFERS) {
    // Spitzenablösen der Saison (alle Wechsel deutscher Vereine) gegen die Rekordkurve.
    const y0 = Number(game.season.slice(0, 4));
    const from = `${y0}-07-01`, to = `${y0 + 1}-06-30`;
    const fees: number[] = [];
    const seen = new Set<string>();
    for (const p of Object.values(game.players)) for (const t of p.history?.transfers ?? []) {
      if (t.date >= from && t.date <= to && t.fee > 0 && !seen.has(p.id + t.date)) { seen.add(p.id + t.date); fees.push(t.fee); }
    }
    fees.sort((a, b) => b - a);
    const curve = recordFeeEUR(y0, 'germany') * 1.95583;
    const top = fees[0] ?? 0;
    (globalThis as any).__tr = (globalThis as any).__tr ?? [];
    (globalThis as any).__tr.push(top / curve);
    console.log(`   TRANSFERS ${fees.length} Wechsel mit Ablöse, Spitze ${(top / 1e6).toFixed(2)} Mio. (Kurve ${(curve / 1e6).toFixed(2)}) = ${(top / curve * 100).toFixed(0)} %, Top3 ${fees.slice(0, 3).map((f) => (f / curve * 100).toFixed(0) + '%').join('/')}`);
  }
  if (process.env.FIN) {
    // Werte = laufende Saison bis zum Saisonende (vor dem Abschluss).
    const f = my.finances;
    const k = (o: Record<string, number>) => Object.entries(o).filter(([, v]) => v).map(([a, v]) => `${a} ${Math.round(v / 1000)}k`).join(', ');
    console.log('   EIN', k(f.income as any));
    console.log('   AUS', k(f.expenses as any));
    { const ms = my.merchShop; if (ms) { const t = Object.values(ms.items).reduce((a, x) => ({ rev: a.rev + (x?.season.rev ?? 0), cost: a.cost + (x?.season.cost ?? 0), lost: a.lost + (x?.season.lost ?? 0), sold: a.sold + (x?.season.sold ?? 0) }), { rev: 0, cost: 0, lost: 0, sold: 0 }); console.log(`   FANSHOP Umsatz ${Math.round(t.rev / 1000)}k Pauschale ${Math.round(ms.pot / 1000)}k (${(t.rev / Math.max(1, ms.pot) * 100).toFixed(1)} %) Einkauf ${Math.round(t.cost / 1000)}k Fehlmenge ${(t.lost / Math.max(1, t.sold + t.lost) * 100).toFixed(1)} %`); } }
    const lc = leagueClubs(game).filter((c) => !c.id.startsWith('am'));
    // Nur Vereine mit Bilanz der Vorsaison (Aufsteiger haben noch keine).
    const revs = lc.map((c) => c.finances.seasonHistory?.[c.finances.seasonHistory.length - 1]?.revenue ?? 0).filter((v) => v > 0).sort((a, b) => a - b);
    const wr = lc.map((c) => c.finances.seasonHistory?.[c.finances.seasonHistory.length - 1]?.wageRatio ?? 0);
    console.log(`   Liga-Umsatz Vorsaison: min ${(revs[0] / 1e6).toFixed(1)}M median ${(revs[revs.length >> 1] / 1e6).toFixed(1)}M max ${(revs[revs.length - 1] / 1e6).toFixed(1)}M | Ø Gehaltsquote ${(wr.reduce((a, b) => a + b, 0) / wr.length).toFixed(2)} | Top-Marktwert ${Math.round(Math.max(...Object.values(game.players).map((p) => p.contract.transferValue)) / 1000)}k (Basis)`);
    const others = lc.filter((c) => c.id !== my.id).map((c) => c.finances.balance).sort((a, b) => a - b);
    {
      // Geldflüsse der Vorsaison je Verein (Anteil am Umsatz, Median): Ergebnis, Gehälter+Stab, Gelände/Ausbau, Transfersaldo.
      const hs = lc.map((c) => c.finances.seasonHistory?.[c.finances.seasonHistory.length - 1]).filter((h): h is NonNullable<typeof h> => !!h && h.revenue > 0);
      const med = (xs: number[]) => { const t = [...xs].sort((a, b) => a - b); return t[t.length >> 1] ?? 0; };
      const sh = (f: (h: typeof hs[number]) => number) => med(hs.map((h) => f(h) / h.revenue)).toFixed(2);
      console.log(`   FLUSS Ergebnis ${sh((h) => h.result)} | Gehalt+Stab ${sh((h) => h.expenses.wages + h.expenses.staffWages)} | Gelände ${sh((h) => (h.expenses.facilities ?? 0) + h.expenses.trainingFacilities)} | Stadion ${sh((h) => h.expenses.stadiumMaintenance)} | Sonst ${sh((h) => h.expenses.other)} | Transfer netto ${sh((h) => h.income.transferIncome - h.expenses.transferExpense)}`);
      const mk = (f: (h: typeof hs[number]) => number) => (med(hs.map(f)) / 1e3).toFixed(0) + 'k';
      console.log(`   MIX (Median, nominal) Eintritt ${mk((h) => h.income.ticketSales)} TV ${mk((h) => h.income.tvMoney)} Spons ${mk((h) => h.income.sponsorship)} Werb ${mk((h) => h.income.advertising)} Fanart. ${mk((h) => h.income.merchandise)} Catering ${mk((h) => h.income.catering)} Programm ${mk((h) => h.income.matchday)} Prämien ${mk((h) => h.income.prizeMoney)} Vermarkt. ${mk((h) => h.income.commercial ?? 0)} Mitgl. ${mk((h) => h.income.membership)}`);
    }
    {
      // Spitze der Liga (Vorsaison, nominal; ab 2002 in €): Umsatz und Mix der drei umsatzstärksten Vereine.
      const y0 = Number(game.season.slice(0, 4));
      const cur = y0 - 1 > 2001 ? 1.95583 : 1;
      const M = (v: number) => (v / cur / 1e6).toFixed(1);
      const tops = lc.map((c) => ({ c, h: c.finances.seasonHistory?.[c.finances.seasonHistory.length - 1] })).filter((x) => x.h && x.h.revenue > 0)
        .sort((a, b) => b.h!.revenue - a.h!.revenue).slice(0, 3);
      for (const { c, h } of tops) {
        const i = h!.income, e = h!.expenses as any, b = c.brand;
        console.log(`   TOP ${c.shortName.padEnd(4)} Umsatz ${M(h!.revenue)} (${cur > 1 ? '€' : 'DM'}) | TV ${M(i.tvMoney)} Spons ${M(i.sponsorship + i.advertising)} Verm ${M(i.commercial ?? 0)} Fanart ${M(i.merchandise)} Präm ${M(i.prizeMoney)} Tick ${M(i.ticketSales)} | Pers ${(h!.wageRatio * 100).toFixed(0)} % Betr ${M(e.operations ?? 0)} Gel ${M((e.facilities ?? 0) + e.trainingFacilities)} Trf ${M(i.transferIncome - e.transferExpense)} | Marke ${Math.round(b?.regional ?? 0)}/${Math.round(b?.national ?? 0)}/${Math.round(b?.international ?? 0)} Ruf ${c.reputation} Deals ${(c.commerce as any)?.deals?.length ?? '-'}`);
      }
    }
    {
      // Strahlkraft (engine/clubLegacy.ts): eigener Verein + stärkste Faktoren der Liga, Umsatz eigener Verein (Vorsaison).
      const h = my.finances.seasonHistory?.[my.finances.seasonHistory.length - 1];
      const y0 = Number(game.season.slice(0, 4)); const cur = y0 - 1 > 2001 ? 1.95583 : 1;
      const lf = lc.map((c) => ({ c, f: legacyFx(c.id) })).sort((a, b) => b.f - a.f).slice(0, 4);
      console.log(`   LEGACY eigener ${my.shortName} ×${legacyFx(my.id).toFixed(2)} (Erbe ${legacyPoints(my.id).toFixed(0)}) Umsatz ${((h?.revenue ?? 0) / cur / 1e6).toFixed(1)} | Liga ${lf.map((x) => `${x.c.shortName} ×${x.f.toFixed(2)}`).join(' ')}`);
    }
    const ded = lc.filter((c) => c.pointDeduction && c.pointDeduction.season === game.season).map((c) => `${c.shortName} −${c.pointDeduction!.points}${c.finances.ffp?.forcedRelegation === game.season ? ' Zwangsabstieg' : ''}`);
    if (ded.length) console.log(`   Punktabzug: ${ded.join(', ')}`);
    if (process.env.DEBT) {
      const worst = [...lc].sort((a, b) => a.finances.balance - b.finances.balance).slice(0, 3);
      for (const c of worst) {
        const h = c.finances.seasonHistory?.[c.finances.seasonHistory.length - 1];
        console.log(`   DEBT ${c.shortName} rep ${c.reputation} Konto ${Math.round(c.finances.balance / 1000)}k Umsatz ${Math.round((h?.revenue ?? 0) / 1000)}k Ergebnis ${Math.round((h?.result ?? 0) / 1000)}k Quote ${h?.wageRatio?.toFixed(2)} | AUS ${h ? Object.entries(h.expenses).map(([k, v]) => `${k} ${Math.round((v as number) / 1000)}k`).join(' ') : ''} | EIN ${h ? Object.entries(h.income).filter(([, v]) => v).map(([k, v]) => `${k} ${Math.round((v as number) / 1000)}k`).join(' ') : ''}`);
      }
    }
    console.log(`   KI-Konten min ${Math.round(others[0] / 1000)}k median ${Math.round(others[others.length >> 1] / 1000)}k max ${Math.round(others[others.length - 1] / 1000)}k`);
    {
      // Kredite 2.0 (engine/credit.ts): Zahl der Ligavereine mit Krediten je Zweck, Restschuld, Zinsen der Vorsaison.
      const kinds: Record<string, number> = {};
      let debt = 0, interest = 0;
      for (const c of lc) {
        for (const l of c.loans ?? []) { kinds[l.kind ?? 'stadium'] = (kinds[l.kind ?? 'stadium'] ?? 0) + 1; debt += l.remaining; }
        interest += (c.finances.seasonHistory?.[c.finances.seasonHistory.length - 1]?.expenses.interest ?? 0);
      }
      console.log(`   KREDIT ${Object.entries(kinds).map(([k, n]) => `${k} ${n}`).join(', ') || 'keine'} | Restschuld ${Math.round(debt / 1000)}k | Zinsen Vorsaison ${Math.round(interest / 1000)}k | im Minus ${others.filter((v) => v < 0).length}/${others.length}`);
    }
  }
  if (process.env.SEATS || process.env.FIN) {
    // Spieltagserlöse (Eintritt aller Platzkategorien + Catering + Programm) der Vorsaison, Liga 1.
    const lc = leagueClubs(game).filter((c) => !c.id.startsWith('am'));
    const hs = lc.map((c) => ({ c, h: c.finances.seasonHistory?.[c.finances.seasonHistory.length - 1] })).filter((x) => x.h && x.h.revenue > 0);
    const md = (h: any) => h.income.ticketSales + h.income.catering + h.income.matchday;
    const shares = hs.map((x) => md(x.h) / x.h!.revenue).sort((a, b) => a - b);
    const tops = [...hs].sort((a, b) => md(b.h) - md(a.h));
    const y0 = Number(game.season.slice(0, 4));
    const cur = y0 >= 2002 ? 1.95583 : 1;
    const medMd = hs.map((x) => md(x.h)).sort((a, b) => a - b)[hs.length >> 1] ?? 0;
    const caps = (c: any) => c.stadium.seating?.caps ?? {};
    const t = tops[0];
    console.log(`   SEATS Spieltag Median ${(medMd / cur / 1e6).toFixed(1)} Mio. (${Math.round((shares[shares.length >> 1] ?? 0) * 100)} % Umsatz) | Spitze ${t ? t.c.shortName + ' ' + (md(t.h) / cur / 1e6).toFixed(1) + ' Mio. (' + Math.round(md(t.h) / t.h!.revenue * 100) + ' %)' : '-'}${t ? ' | Mix ' + t.c.shortName + ' ' + JSON.stringify(caps(t.c)) : ''}`);
    const sumN = (o: any) => Object.values(o ?? {}).reduce((a: number, v: any) => a + (Number(v) || 0), 0);
    // Eigener Verein (Kartenverkauf nach Tribünen, game/ticketsGame.ts): Spieltagserlös, Rang in der Liga, Auslastung.
    { const me = hs.find((x) => x.c.id === game.managedClubId); if (me) { const rank = [...hs].sort((a, b) => md(b.h) - md(a.h)).findIndex((x) => x.c.id === me.c.id) + 1; const log = (me.c.stadium as any).seating?.log ?? []; const fill = log.length ? log.reduce((a: number, x: any) => a + sumN(x.sold) / Math.max(1, sumN(x.cap)), 0) / log.length : NaN; console.log(`   TICKETS eigener Verein ${(md(me.h) / cur / 1e6).toFixed(2)} Mio. (${Math.round(md(me.h) / me.h!.revenue * 100)} % Umsatz, Rang ${rank}/${hs.length}, Median ${(medMd / cur / 1e6).toFixed(2)})${Number.isFinite(fill) ? ` Auslastung Ø ${Math.round(fill * 100)} %` : ''}`); } }
  }
  if (process.env.MINE) {
    const sq = my.playerIds.map((id) => game.players[id]).filter(Boolean);
    const ovr = sq.map((p) => p.overall).sort((a, b) => b - a);
    const others = leagueClubs(game).filter((c) => c.id !== my.id).map((c) => c.playerIds.map((id) => game.players[id]?.overall ?? 0).sort((a, b) => b - a).slice(0, 11).reduce((a, b) => a + b, 0) / 11).sort((a, b) => b - a);
    const row = game.table.rows.find((r) => r.clubId === my.id);
    const pc: Record<string, number> = {}; for (const p of sq) pc[p.naturalPosition] = (pc[p.naturalPosition] ?? 0) + 1;
    console.log(`   MINE Positionen ${Object.entries(pc).map(([k, v]) => k + ':' + v).join(' ')} | TW-OVR ${sq.filter((p) => p.naturalPosition === 'TW').map((p) => p.overall).join('/')}`);
    console.log(`   MINE top11 ${(ovr.slice(0, 11).reduce((a, b) => a + b, 0) / 11).toFixed(1)} | Liga top11 max ${others[0]?.toFixed(1)} med ${others[others.length >> 1]?.toFixed(1)} | Frische ${(sq.reduce((a, p) => a + (p.frische ?? 100), 0) / sq.length).toFixed(0)} Form ${(sq.reduce((a, p) => a + p.form, 0) / sq.length).toFixed(0)} | Tore ${row?.goalsFor}:${row?.goalsAgainst}`);
  }
  if (process.env.SQUADS) {
    const lc = leagueClubs(game);
    const sz = lc.map((c) => c.playerIds.length).sort((a, b) => a - b);
    const divs = [game.leagues.playerDivision, ...game.leagues.otherDivisions].map((d: any) => `${d.id}:${d.tier}:${d.table?.rows?.length ?? d.clubIds?.length ?? '?'}`).join(' ');
    console.log(`   Divs ${divs}`);
    if (process.env.SQUADS === "2") console.log("   Größen " + sz.join(" "));
    if (process.env.SQUADS === "2") for (const c of lc) { const z = clubSquadSize(game, c); if (c.playerIds.length > z.max) console.log(`   über: ${c.id} ${c.playerIds.length} ziel ${z.target} max ${z.max} leihe-aus ${c.playerIds.filter((id) => (game.players[id] as any)?.loan).length}`); }
    console.log(`   Vereine ${lc.length} Kader min ${sz[0]} med ${sz[sz.length >> 1]} max ${sz[sz.length - 1]} | Tabelle ${game.table.rows.length}`);
  }
  if (process.env.BAL) balanceReport(game, ps);
  if (process.env.WINTER) {
    // Hallenfußball + Trainingslager der laufenden Saison (game/indoorGame.ts, game/trainingCampGame.ts).
    const ind = (game as any).indoor; const cur = ind?.current; const camps = (game as any).camps;
    const nm = (id: string) => game.clubs[id]?.shortName ?? game.simClubs?.[id]?.shortName ?? game.euroClubs?.[id]?.shortName ?? id;
    const dest: Record<string, number> = {};
    for (const a of camps?.ai ?? []) if (a.destId) dest[a.destId] = (dest[a.destId] ?? 0) + 1;
    console.log(`   WINTER ${cur?.phase ?? '-'} Turniere ${cur?.tournaments?.length ?? 0}${cur?.masters?.done ? ` Hallenfinale ${nm(cur.masters.result.ranking[0])} (${cur.masters.city})` : ''} | KI-Lager ${Object.entries(dest).map(([k, v]) => k + ':' + v).join(' ')}`);
  }
  if (process.env.YOUTH) youthReport(game, ps);
  if (process.env.TOP) topReport(game, ps);
  if (process.env.WAGES) wagesReport(game);
  const w = game.world;
  if (w && w.history.length) {
    const h = w.history[w.history.length - 1];
    const n = (id: string) => game.euroClubs?.[id]?.name ?? id;
    const rank = Object.values(w.countries).filter((c) => c.active)
      .sort((a, b) => b.coef.reduce((x, y) => x + y, 0) - a.coef.reduce((x, y) => x + y, 0)).slice(0, 5)
      .map((c) => `${c.name.slice(0, 3)} ${c.coef.reduce((x, y) => x + y, 0).toFixed(1)}`).join(', ');
    console.log(`   Welt ${h.season}: ENG ${n(h.champions.England)}, ITA ${n(h.champions.Italien)}, ESP ${n(h.champions.Spanien)} | Koeff: ${rank} | DE ${w.germanCoef.reduce((x, y) => x + y, 0).toFixed(1)}`);
  }
}

// -----------------------------------------------------------------------------
// AI=1: Kaderbewegungen der Ligavereine je Saison (Zugänge nach Herkunft,
// Trainerwechsel). Vergleicht den Stand am Saisonende mit dem der Vorsaison.
// -----------------------------------------------------------------------------
type AiSnap = { club: Map<string, string>; youth: Set<string>; clubs: Set<string>; date: string };
let aiPrev: AiSnap | null = null;
const aiEpochs: Record<string, { n: number; free: number; paid: number; loans: number; bosman: number; early: number; jobs: number; pre: number; opt: number; buys: number }> = {};
const aiTotals = { seasons: 0, arrivals: 0, transfers: 0, generated: 0, imports: 0, lower: 0, youth: 0, coach: 0, sacked: 0 };
function aiSnap(game: Game): AiSnap {
  const club = new Map<string, string>();
  const clubs = new Set(leagueClubs(game).map((c) => c.id));
  for (const c of leagueClubs(game)) for (const id of c.playerIds) club.set(id, c.id);
  return { club, youth: new Set(Object.keys(game.youthPlayers)), clubs, date: game.calendar.currentDate };
}
/** Leihen der Weltvereine in der laufenden Saison (game/worldTransfers.ts): Anzahl und Anteil über die Landesgrenze. */
function worldLoanStat(game: Game): string {
  const st = game.worldTransfers;
  const e = st?.s[game.season];
  if (!st || !e?.r) return '0';
  const land = new Map([...worldClubs(game).values()].map((c) => [c.id, c.country]));
  let n = 0, cross = 0;
  for (const row of e.r.split(';')) {
    const f = row.split('|');
    if (f[9] !== 'l') continue;
    const a = land.get(st.c[parseInt(f[6], 36)]), b = land.get(st.c[parseInt(f[7], 36)]);
    if (!a || !b) continue; // Leihen der Spielerliga ins Ausland stehen oben
    n++;
    if (a !== b) cross++;
  }
  return `${n} (Ausland ${Math.round(cross / Math.max(1, n) * 100)} %)`;
}

/** Leihstand am 1.2. (Mitte der Saison): Leihspieler in den Kadern der Spielerliga (rein) und von dort verliehene Spieler (raus). */
let loanMid = '';
function loanSnapshot(game: Game) {
  const lc = leagueClubs(game);
  const ids = new Set(lc.map((c) => c.id));
  const inC = lc.map((c) => c.playerIds.filter((id) => game.players[id]?.loan).length);
  const ins = lc.flatMap((c) => c.playerIds.map((id) => game.players[id]).filter((p) => p?.loan));
  const outs = Object.values(game.players).filter((p) => p.loan && ids.has(p.loan.fromClubId));
  const outC = lc.map((c) => outs.filter((p) => p.loan!.fromClubId === c.id).length).sort((a, b) => a - b);
  const fromAbroad = ins.filter((p) => !ids.has(p.loan!.fromClubId)).length;
  const n = Math.max(1, lc.length);
  const age = (xs: { age: number }[]) => (xs.reduce((a, p) => a + p.age, 0) / Math.max(1, xs.length)).toFixed(1);
  loanMid = `LEIHSTAND 1.2. rein ${ins.length} (Ø ${(ins.length / n).toFixed(1)}/Verein, max ${Math.max(0, ...inC)}, von außerhalb der Liga ${fromAbroad}, Alter Ø ${age(ins)}) | raus ${outs.length} (Ø ${(outs.length / n).toFixed(1)}/Verein, ${outC[0] ?? 0}–${outC[outC.length - 1] ?? 0}, Alter Ø ${age(outs)}, mit Kaufpflicht ${outs.filter((p) => p.loan!.deal?.obligation).length})`;
}

function aiReport(game: Game) {
  if (loanMid) { console.log(`   ${loanMid}`); loanMid = ''; }
  const now = aiSnap(game);
  if (aiPrev) {
    const prev = aiPrev;
    let transfers = 0, generated = 0, imports = 0, youth = 0, lower = 0, other = 0;
    const lowerNames = new Set(Object.values(game.simClubs ?? {}).filter((c) => c.tier < 100).map((c) => c.name));
    const perClub = new Map<string, number>();
    for (const [id, cid] of now.club) {
      if (!prev.clubs.has(cid)) continue; // Aufsteiger mit neu aufgebautem Kader
      const before = prev.club.get(id);
      if (before === cid) continue;
      perClub.set(cid, (perClub.get(cid) ?? 0) + 1);
      if (before) transfers++;
      else if (prev.youth.has(id)) youth++;
      else if (/_r\d{4}_/.test(id)) generated++;
      else if (/_t\d{4}_|_imp\d{4}_/.test(id)) imports++;
      else if (/_uk\d{4}_/.test(id)) lower++;
      else {
        // Echte Weltspieler (game/starMarket.ts): Herkunft nach dem letzten Wechsel – Verein der Liga darunter oder Ausland.
        const from = game.players[id]?.history?.transfers?.slice(-1)[0]?.fromClub;
        if (from && lowerNames.has(from)) lower++; else if (from) imports++; else other++;
      }
    }
    const arrivals = transfers + generated + imports + youth + lower + other;
    const n = [...now.clubs].filter((c) => prev.clubs.has(c)).length || 1;
    // Trainerwechsel seit dem letzten Bericht (inkl. Karussell zum Saisonwechsel).
    let coach = 0, sacked = 0;
    for (const c of leagueClubs(game)) for (const h of (c as any).coachHistory ?? []) {
      if (h.to >= prev.date && h.to < now.date) { coach++; if (h.reason === 'entlassen') sacked++; }
    }
    const counts = [...perClub.values()].sort((a, b) => a - b);
    const lp = [...now.club.keys()].map((id) => game.players[id]).filter((p) => !!p);
    const foreign = lp.filter((p) => p.nationality !== 'GER').length / Math.max(1, lp.length);
    console.log(`   KI Zugänge ${arrivals} (Ø ${(arrivals / n).toFixed(1)}/Verein, min ${counts[0] ?? 0} max ${counts[counts.length - 1] ?? 0}) | Wechsel Liga ${transfers} | unterklassig ${lower} | Ausland ${imports} | Jugend ${youth} | generiert ${generated} (${(generated / Math.max(1, arrivals) * 100).toFixed(0)} %) | sonst ${other} | Ausländer im Kader ${(foreign * 100).toFixed(0)} % | Trainerwechsel ${coach} (entlassen ${sacked})`);
    const L = game.aiSquadLog?.find((e) => e.season === game.season);
    if (L) {
      console.log(`   KI-Verträge früh verlängert ${L.early} (abgelehnt ${L.refused}) | Altstars auslaufen ${L.letGo} | Bosman-Verkäufe ${L.bosmanSales} | Vorverträge ${L.pre} | Abgänge Vertragsende ablösefrei ${L.freeLeaves} / mit Ablöse ${L.paidLeaves} | Leihen ${L.loans} (Liga ${L.loans - (L.loansDown ?? 0) - (L.loansDeep ?? 0) - (L.loansAbroad ?? 0)}, Klasse tiefer ${L.loansDown ?? 0}, noch tiefer ${L.loansDeep ?? 0}, Ausland ${L.loansAbroad ?? 0}; mit Option ${L.loanOptions ?? 0}, gezogen ${L.loanBuys}, von dir ${L.loansFromYou}) | Welt-Leihen ${worldLoanStat(game)}${process.env.HUMAN ? ` | Jobangebote an dich ${L.jobOffers}` : ''} | Medizincheck KI: ${L.medDrops ?? 0} abgesagt, ${L.medCuts ?? 0} Ablöse gesenkt, ${L.medMissed ?? 0} übersehen`);
      const y = Number(game.season.slice(0, 4));
      const ep = y < 1985 ? '1975–84' : y < 1995 ? '1985–94' : y < 2005 ? '1995–2004' : y < 2015 ? '2005–14' : 'ab 2015';
      const e = (aiEpochs[ep] ??= { n: 0, free: 0, paid: 0, loans: 0, bosman: 0, early: 0, jobs: 0, pre: 0, opt: 0, buys: 0 });
      e.n++; e.free += L.freeLeaves; e.paid += L.paidLeaves; e.loans += L.loans; e.bosman += L.bosmanSales; e.early += L.early; e.jobs += L.jobOffers; e.pre += L.pre; e.opt += L.loanOptions ?? 0; e.buys += L.loanBuys;
    }
    if (process.env.HUMAN && personOf(game).career) {
      const c = personOf(game).career;
      const press = personOf(game).messages.filter((m) => m.eventRef?.type === 'board_coach').length;
      console.log(`   KARRIERE Ansehen ${c.rep.toFixed(1)} | Verein ${game.clubs[game.managedClubId]?.name} | Cheftrainer ${headCoachRows(game).map((e) => `${e.name.split(' ').pop()}${e.live ? '' : ` (${e.end})`}`).join(' → ')} | Druck-Nachrichten (Postfach) ${press} | Vertrauen ${game.clubs[game.managedClubId]?.boardConfidence}`);
    }
    Object.assign(aiTotals, {
      seasons: aiTotals.seasons + 1, arrivals: aiTotals.arrivals + arrivals, transfers: aiTotals.transfers + transfers,
      generated: aiTotals.generated + generated, imports: aiTotals.imports + imports, lower: aiTotals.lower + lower, youth: aiTotals.youth + youth,
      coach: aiTotals.coach + coach, sacked: aiTotals.sacked + sacked,
    });
  }
  aiPrev = now;
}

// -----------------------------------------------------------------------------
// BAL=1: Kennzahlen für die Langzeit-Balance (eigene Liga = voll simulierte Liga).
// -----------------------------------------------------------------------------
const bal = { prevClubs: new Set<string>(), newRanks: [] as number[], injSnap: [] as number[], prevIds: new Map<string, number>(), titles: new Map<string, number>(), rows: [] as Record<string, number>[] };
function balanceReport(game: Game, ps: Player[]) {
  const y0 = Number(game.season.slice(0, 4));
  const from = `${y0}-07-01`, to = `${y0 + 1}-06-30`;
  const played = game.fixtures.filter((m) => m.result);
  const goals = played.reduce((a, m) => a + m.result!.homeGoals + m.result!.awayGoals, 0);
  const hw = played.filter((m) => m.result!.homeGoals > m.result!.awayGoals).length;
  const dr = played.filter((m) => m.result!.homeGoals === m.result!.awayGoals).length;
  const inj = ps.reduce((a, p) => a + (p.history?.injuries ?? []).filter((i) => i.date >= from && i.date <= to).length, 0);
  const injDays = ps.reduce((a, p) => a + (p.history?.injuries ?? []).filter((i) => i.date >= from && i.date <= to).reduce((x, i) => x + (i.days ?? 0), 0), 0);
  // Verletzungskatalog (data/injuryCatalog.ts): Anteil Training, Schweregrade wie in der UEFA-Studie, Rückfälle.
  const injList = ps.flatMap((p) => (p.history?.injuries ?? []).filter((i) => i.date >= from && i.date <= to));
  const shareOf = (f: (i: { days: number; fromTraining: boolean; recur?: boolean }) => boolean) => Math.round(injList.filter(f).length / Math.max(1, injList.length) * 100);
  if (injList.length) console.log(`   BAL Verletzungen: Training ${shareOf((i) => i.fromTraining)}% | 1–3 T ${shareOf((i) => i.days <= 3)}% 4–7 T ${shareOf((i) => i.days > 3 && i.days <= 7)}% 8–28 T ${shareOf((i) => i.days > 7 && i.days <= 28)}% >28 T ${shareOf((i) => i.days > 28)}% | Rückfälle ${shareOf((i) => !!i.recur)}% | Kreuzband ${injList.filter((i) => (i as { code?: string }).code === 'kreuzband').length}`);
  const lc = leagueClubs(game);
  const tw = lc.map((c) => c.playerIds.filter((id) => game.players[id]?.naturalPosition === 'TW').length);
  const ages = ps.map((p) => p.age);
  const pct = (f: (a: number) => boolean) => Math.round(ages.filter(f).length / Math.max(1, ages.length) * 100);
  const now = new Map(ps.map((p) => [p.id, p.age] as [string, number]));
  let gone = 0, goneOld = 0;
  for (const [id, age] of bal.prevIds) if (!now.has(id) && !game.players[id]) { gone++; if (age >= 31) goneOld++; }
  bal.prevIds = now;
  const youthOrigin = ps.filter((p) => p.id.includes('_y_') || p.id.includes('youth')).length;
  const youngStars = ps.filter((p) => p.age <= 21 && p.overall >= 75).length;
  const sc = econScale(y0);
  const wages = ps.map((p) => p.contract.weeklyWage * 52 * sc).sort((a, b) => b - a);
  const fees = ps.map((p) => p.contract.transferValue * sc).sort((a, b) => b - a);
  const champ = game.table.rows?.[0]?.clubId;
  if (played.length > 100 && champ && (game.leagues?.playerDivision?.tier ?? 1) === 1) bal.titles.set(champ, (bal.titles.get(champ) ?? 0) + 1);
  const ratio = lc.map((c) => { const h = c.finances.seasonHistory?.[c.finances.seasonHistory.length - 1]; return h && h.revenue > 0 ? c.finances.balance / h.revenue : NaN; }).filter(Number.isFinite).sort((a, b) => a - b);
  const my = game.clubs[game.managedClubId];
  const myH = my.finances.seasonHistory?.[my.finances.seasonHistory.length - 1];
  const neg = lc.filter((c) => c.finances.balance < 0).length;
  const row = { y: y0, tore: played.length ? goals / played.length : 0, heim: played.length ? hw / played.length : 0, remis: played.length ? dr / played.length : 0, inj, tw0: tw.filter((n) => n === 0).length };
  bal.rows.push(row);
  const snap = bal.injSnap.splice(0);
  // Aufsteiger (neu in der Spielerliga) und ihr Abschneiden.
  const rows = game.table.rows ?? [];
  const newcomers = rows.map((r, i) => ({ id: r.clubId, rank: i + 1 })).filter((r) => bal.prevClubs.size && !bal.prevClubs.has(r.id));
  bal.prevClubs = new Set(rows.map((r) => r.clubId));
  if ((game.leagues?.playerDivision?.tier ?? 1) === 1) bal.newRanks.push(...newcomers.map((n) => n.rank));
  const top11 = (c: { playerIds: string[] }) => { const o = c.playerIds.map((id) => game.players[id]?.overall ?? 0).sort((a, b) => b - a).slice(0, 11); return o.reduce((a, b) => a + b, 0) / Math.max(1, o.length); };
  const nm = (id: string) => game.clubs[id]?.shortName ?? id;
  console.log(`   BAL Neu in der Liga: ${newcomers.map((n) => `${nm(n.id)} Platz ${n.rank} (Top11 ${top11(game.clubs[n.id]).toFixed(1)})`).join(', ') || '-'} | Liga-Top11 Median ${(() => { const t = lc.map(top11).sort((a, b) => a - b); return t[t.length >> 1]?.toFixed(1); })()}`);
  { const t = lc.map((c) => ({ id: c.id, v: top11(c) })).sort((a, b) => b.v - a.v); const r = t.findIndex((x) => x.id === game.managedClubId);
    console.log(`   BAL Eigener Verein Top11 ${r >= 0 ? t[r].v.toFixed(1) : '-'} Rang ${r + 1}/${t.length} | Bester ${t[0] ? `${nm(t[0].id)} ${t[0].v.toFixed(1)}` : '-'}`); }
  console.log(`   BAL Tore/Sp ${row.tore.toFixed(2)} Heim ${(row.heim * 100).toFixed(0)}% Remis ${(row.remis * 100).toFixed(0)}% | Verl. ${inj} verletzt Nov/Mär ${snap.join('/')} (${Math.round(injDays / Math.max(1, ps.length))} T/Sp.) | TW je Verein 0:${tw.filter((n) => n === 0).length} 1:${tw.filter((n) => n === 1).length} 2+:${tw.filter((n) => n >= 2).length}`
    + ` | Alter ≤21 ${pct((a) => a <= 21)}% 22–25 ${pct((a) => a >= 22 && a <= 25)}% 26–29 ${pct((a) => a >= 26 && a <= 29)}% 30–33 ${pct((a) => a >= 30 && a <= 33)}% ≥34 ${pct((a) => a >= 34)}%`
    + ` | weg ${gone} (≥31: ${goneOld}) | Jugend-Eigengew. ${youthOrigin} (bester ${Math.max(0, ...ps.filter((p) => p.id.includes('_y_')).map((p) => p.overall))}) U21≥75 ${youngStars}`);
  const origin = (p: Player) => p.id.includes('_y_') ? 'Jugend' : /_r\d{4}_/.test(p.id) ? 'Nachrücker' : /_t\d{4}_/.test(p.id) ? 'Ausland' : /_p\d+$/.test(p.id) ? 'Start' : 'sonst';
  const stars = ps.filter((p) => p.overall >= 85);
  const byO: Record<string, number> = {}; for (const p of stars) byO[origin(p)] = (byO[origin(p)] ?? 0) + 1;
  console.log(`   BAL ≥85 nach Herkunft ${Object.entries(byO).map(([k, v]) => k + ' ' + v).join(', ')} | Ø Alter ${avg(stars.map((p) => p.age)).toFixed(1)}`);
  { const att = played.map((m) => (m.result as any).attendance ?? 0).filter((a: number) => a > 0); const revM = lc.map((c) => c.finances.seasonHistory?.[c.finances.seasonHistory.length - 1]?.revenue ?? 0).filter((v) => v > 0).sort((a, b) => a - b); const balM = lc.filter((c) => c.id !== my.id).map((c) => c.finances.balance).sort((a, b) => a - b);
    console.log(`   LONG ${y0} Skala ${sc.toFixed(2)} | Zuschauer Ø ${Math.round(avg(att))} | Umsatz med ${((revM[revM.length >> 1] ?? 0) / sc / 1e6).toFixed(2)}M real | KI-Konto med ${((balM[balM.length >> 1] ?? 0) / sc / 1e6).toFixed(2)}M real min ${((balM[0] ?? 0) / sc / 1e6).toFixed(2)}M | Gehalt top real ${((wages[0] ?? 0) / sc / 1e6).toFixed(3)}M med ${((wages[wages.length >> 1] ?? 0) / sc / 1e3).toFixed(0)}k | MW top real ${((fees[0] ?? 0) / sc / 1e6).toFixed(2)}M | Top11 max ${Math.max(...lc.map(top11)).toFixed(1)}`); }
  console.log(`   BAL Gehalt/Jahr top ${(wages[0] / 1e6).toFixed(2)}M p90 ${((wages[Math.floor(wages.length * 0.1)] ?? 0) / 1e6).toFixed(2)}M med ${((wages[wages.length >> 1] ?? 0) / 1e3).toFixed(0)}k | MW top ${(fees[0] / 1e6).toFixed(2)}M | Konto/Umsatz KI min ${ratio[0]?.toFixed(2)} med ${ratio[ratio.length >> 1]?.toFixed(2)} max ${ratio[ratio.length - 1]?.toFixed(2)} | eigen ${myH ? (my.finances.balance / myH.revenue).toFixed(2) : '-'} | im Minus ${neg}`);
}

// YOUTH=1 / TOP=1: Berichte in tests/simReportYouthTop.ts.

/** Top-6 (Ruf) der Liga: Niveau der Trainerteams, Co-Trainer und wie viele Spieler ≥ 80 die Decke bremst. */
function coachTop6(game: Game, map: Map<string, { level: number }>): string {
  const year = Number(game.calendar.currentDate.slice(0, 4));
  const top = [...map.keys()].map((id) => game.clubs[id]).filter(Boolean).sort((a, b) => (b.reputation ?? 0) - (a.reputation ?? 0)).slice(0, 6);
  const cos = top.map((c) => (game.staffWorld?.people ?? []).find((m) => m.clubId === c.id && m.roleId === 'cotrainer'));
  const coL = cos.filter(Boolean).map((m) => memberLevel(m!, year));
  const pl = top.flatMap((c) => c.playerIds.map((id) => game.players[id])).filter((p) => p && !p.isYouth && p.age <= 27 && p.overall >= 78);
  return `Top6 Ø ${avg(top.map((c) => map.get(c.id)!.level)).toFixed(1)} Co Ø ${avg(coL).toFixed(1)} (ohne Co ${cos.length - coL.length}) Decke ≥78 ${pl.filter((p) => coachCutFor(p) >= 1).length}/${pl.length}`;
}

/** Trainer-Arbeitsmarkt je Saison (game/staffWorld.ts). */
function staffReport(game: Game) {
  const w = game.staffWorld;
  if (!w) return;
  const ps = w.people, free = ps.filter((m) => !m.clubId), ex = ps.filter((m) => m.exPro);
  const q = ps.map((m) => m.quality).sort((a, b) => a - b);
  const l = w.log[w.log.length - 1];
  const roles: Record<string, number> = {};
  for (const m of free) roles[m.roleId] = (roles[m.roleId] ?? 0) + 1;
  {
    // Niveau der Trainerteams und was es für die Spieler bedeutet (engine/coaching.ts).
    const map = bindCoaching(game);
    const lv = [...map.values()].map((c) => c.level).sort((a, b) => a - b);
    const pl = Object.values(game.players).filter((p) => !p.isYouth && map.has(p.clubId));
    const cut = pl.map((p) => coachCutFor(p));
    const teach = pl.filter((p) => p.age <= 27).map((p) => teachFactor(coachLevelFor(p) ?? 0, p.overall));
    console.log(`   COACH Niveau ${lv[0].toFixed(0)}–${lv[lv.length - 1].toFixed(0)} (Ø ${avg(lv).toFixed(1)}) | Decke greift bei ${cut.filter((c) => c >= 1).length}/${pl.length} Spielern (Ø ${avg(cut.filter((c) => c >= 1)).toFixed(1)}, max ${Math.max(0, ...cut).toFixed(1)}) | Lerntempo ≤27 Ø ${avg(teach).toFixed(3)} (${Math.min(...teach).toFixed(2)}–${Math.max(...teach).toFixed(2)}) | ${coachTop6(game, map)}`);
  }
  {
    // KI-Stäbe (game/staffAi.ts): Besetzung, Güte, Kosten, Faktor auf die Spielstärke – große gegen kleine Vereine.
    const rows = aiStaffSummary(game).sort((a, b) => b.rep - a.rep);
    if (rows.length) {
      const f = rows.map((r) => staffStrengthOf(game, r.id).factor);
      const third = Math.max(1, Math.floor(rows.length / 3));
      const part = (xs: typeof rows) => `${avg(xs.map((r) => r.filled / Math.max(1, r.avail)) ).toFixed(2)} besetzt, Q ${avg(xs.map((r) => r.q)).toFixed(1)}, Faktor ${avg(xs.map((r) => staffStrengthOf(game, r.id).factor)).toFixed(4)}, Kosten ${Math.round(avg(xs.map((r) => r.pay * 12 / econScale(Number(game.calendar.currentDate.slice(0, 4))))) / 1000)} Tsd. (1975)`;
      const lean = new Set(leanClubs(game).map((c) => c.id));
      console.log(`   KISTAB groß: ${part(rows.slice(0, third))} | klein: ${part(rows.slice(-third))} | Faktor ${Math.min(...f).toFixed(4)}–${Math.max(...f).toFixed(4)} | schlank angestellt ${ps.filter((m) => m.clubId && lean.has(m.clubId)).length} (Cheftrainer ${ps.filter((m) => m.clubId && lean.has(m.clubId) && m.roleId === 'cheftrainer').length}) | Trainerpool ${game.coachPool?.length ?? 0}`);
    }
  }
  console.log(`   STAFF ${ps.length} Personen (${free.length} frei), Ex-Profis ${Math.round(ex.length / Math.max(1, ps.length) * 100)} %, Qualität Ø ${avg(q).toFixed(1)} max ${q[q.length - 1]}, neu ${l?.exPros ?? 0} Ex-Profis/${l?.outsiders ?? 0} Quereinsteiger, Aufstiege ${l?.promoted ?? 0}, Abgänge ${l?.retired ?? 0}, KI-Einstellungen ${l?.hires ?? 0} | frei je Rolle: ${Object.entries(roles).map(([k, v]) => k + ' ' + v).join(', ')}`);
}

const t0 = Date.now();
report(g);
// Kabine (KABINE=1): Stimmung je Saison, Außenseiter, Gruppen, Vorfälle, Moral-Verteilung.
const kab = { moods: [] as number[], incidents: 0, last: '' };
function kabineTrack(game: Game) {
  const dr = game.clubs[game.managedClubId]?.dressingRoom;
  if (!dr) return;
  kab.moods.push(dr.mood);
  if (dr.lastIncident && dr.lastIncident !== kab.last) { kab.last = dr.lastIncident; kab.incidents++; }
}
function kabineReport(game: Game) {
  const club = game.clubs[game.managedClubId];
  const a = roomAnalysis(game);
  const sq = club.playerIds.map((id) => game.players[id]).filter((p) => p && !p.isYouth);
  const steps = ['very_low', 'low', 'okay', 'good', 'excellent'].map((m) => sq.filter((p) => p.morale === m).length).join('/');
  const ai = Object.values(game.clubs).filter((c) => c.id !== club.id && c.dressingRoom).map((c) => c.dressingRoom!.mood);
  console.log(`   KABINE Stimmung Ø ${avg(kab.moods).toFixed(0)} min ${Math.min(...kab.moods).toFixed(0)} | Krisentage ${kab.moods.filter((m) => m < 35).length} | Zusammenhalt ${a.cohesion} | Außenseiter ${a.outsiders.map((id) => game.players[id]?.lastName).join(', ') || '-'} | Gruppen ${a.groups.map((x) => `${x.label} ${x.members.length}`).join(', ')} | Führung ${a.leaders.map((id) => game.players[id]?.lastName).join('/')} | Vorfälle ${kab.incidents} | Moral-Stufen ${steps} | KI-Stimmung ${ai.length ? `${Math.min(...ai).toFixed(0)}–${Math.max(...ai).toFixed(0)}` : '-'}`);
  kab.moods = []; kab.incidents = 0;
}
// AWARDS=1: Die Besten der Saison (game/seasonAwardsGame.ts) je Saison.
function awardsReport(game: Game) {
  const a = awardsOf(game, game.season);
  if (!a) { console.log('   AWARDS —'); return; }
  const best = a.best ? a.cats[a.best][0] : null;
  console.log(`   AWARDS ${AWARD_CATS.map((c) => { const w = a.cats[c][0]; return w ? `${c} ${w.n.split(' ').pop()} (${w.cn.slice(0, 12)}, ${w.ap} Sp, Note ${w.g.toFixed(2)}, ${w.gl}/${w.as}, ${w.cs} z.n., ${w.pts})` : `${c} —`; }).join(' | ')} | SdS ${best?.n ?? '—'} (${a.best ?? '-'}) | Newc. ${a.rookie ? `${a.rookie.n} ${a.rookie.a}J ${a.rookie.cat}` : '—'}`);
}
let structErrors = 0;
/** Ein Tag: ohne Manager-Autopilot im Hintergrund; mit (MANAGER=1) wie die Oberfläche mit Pause vor eigenen Spielen. */
function dayStep(game: Game): void {
  if (!managerMode) { processDay(game, HEADLESS_UI); return; }
  if (mgrOff.has('match')) { processDay(game, HEADLESS_UI); return; }
  if (!processDay(game, MANAGER_UI)) managerMatchDay(game);
}
if (process.env.AI) aiReport(g);
for (let s = 0; s < seasons; s++) {
  let guard = 0;
  // HUMAN=1: Trainerbank wie ein Mensch besetzen (Managerkarriere, game/headCoaches.ts).
  if (process.env.HUMAN && !headCoachNow(g)) quickHire(g, 'cheftrainer');
  while (!CalendarEngine.isSeasonOver(g.calendar)) {
    // Simulation: eigener Verein stellt wie die KI auf (keine eingefrorene Startelf).
    const t = g.clubs[g.managedClubId]?.tactics;
    if (t && t.startingXI?.length) { t.startingXI = []; t.lineupMap = undefined; }
    campBefore(g);
    promBefore(g);
    budgetCheck(g);
    if (managerMode) managerDaily(g);
    if (process.env.SPEED) { const t0 = performance.now(); dayStep(g); speedNote(performance.now() - t0); }
    else dayStep(g);
    campAfter(g);
    if (process.env.AUDIT === '2') auditDaily(g);
    if (process.env.HARVEST && guard % 7 === 0) harvest(g, false);
    if (process.env.AI && g.calendar.currentDate.endsWith('-02-01')) loanSnapshot(g);
    if (process.env.KABINE) kabineTrack(g);
    if (process.env.BAL && /-(11|03)-15$/.test(g.calendar.currentDate)) bal.injSnap.push(leaguePlayers(g).filter((p) => p.injury).length);
    if (++guard > 1000) throw new Error('Saison endet nicht');
  }
  report(g);
  if (process.env.AUDIT) { const a = auditGame(g); console.log(`   AUDIT ${auditStats(g)}`); for (const x of a) console.log(`   AUDIT-FUND ${x}`); }
  if (managerMode) console.log(managerReport(g));
  if (process.env.AI) aiReport(g);
  if (process.env.KABINE) kabineReport(g);
  if (histMode) histTrack(g);
  campSeasonReport(g);
  if (process.env.AWARDS) { awardsReport(g); gbTrack(g, seasonStartYear(g.season)); }
  if (process.env.LEGENDS) legTrack(g);
  if (process.env.HALL) hallTrack(g);
  if (process.env.DEV) devTrack(g);
  if (process.env.NINES) console.log(ninesLine(g, leaguePlayers(g)));
  if (process.env.EXP) expTrack(g); // EXP=1: Erfahrung je Alter/Laufbahn (tests/simExperience.ts)
  const promSt = promSeasonEnd(g), promSeason = g.season;
  const tS = performance.now();
  const relegFrom = g.managedClubId; // Abstieg aus der untersten Liga: der Autopilot übernimmt einen anderen Verein der Liga (game/relegationGame.ts)
  if (process.env.GOALS) goalsTrack(g); // GOALS=1: Tore je Spiel nach Jahrzehnt/Wettbewerb (tests/simGoals.ts)
  if (process.env.HARVEST) { harvest(g, true); harvestWrite(process.env.HARVEST); }
  startNextSeason(g);
  if (g.managedClubId !== relegFrom) console.log(`   ABSTIEG ${promSeason}: ${g.simClubs[relegFrom]?.name ?? relegFrom} steigt aus der untersten Liga ab (jetzt Unterbau) – der Autopilot führt ab ${g.season} ${g.clubs[g.managedClubId]?.name}`);
  if (g.over) { console.log(`   SPIELENDE ${promSeason}: Abstieg aus der untersten Liga ohne Nachfolgeverein – Simulation endet.`); break; }
  { const sp = g.season === '1991/92' ? [] : structureProblems(g); if (sp.length) { structErrors += sp.length; console.log(`   STRUKTUR ${g.season} FEHLER: ${sp.slice(0, 8).join('; ')}`); } else console.log(`   STRUKTUR ${g.season} ok: ${structureLine(g)}`); }
  if (process.env.SPEED) speedSeason(g, promSeason, performance.now() - tS);
  if (process.env.HONOURS) honoursTrack(g);
  if (repMode) leagueRepTrack(g);
  repCheckTrack(g); // Prüfung aller Einflüsse aufs Ligaansehen, sobald „Entwicklung der Ligen“ an ist (tests/simLeagueRepCheck.ts)
  if (process.env.AWARDS) seasonAwardsTrack(g, promSeason);
  campSeasonStart(g);
  promSeasonStart(g, promSt, promSeason);
  if (process.env.STAFF) staffReport(g);
  // SAVESIZE=25: Größe des Spielstands je Teil alle 25 Saisons (Wachstum über Jahrzehnte).
  if (Number(process.env.SAVESIZE) > 1 && (s + 1) % Number(process.env.SAVESIZE) === 0) { console.log(`SAVESIZE nach ${s + 1} Saisons (${g.season})`); saveSize(g); }
  // DUMPS=10:datei,20:datei: nach so vielen Saisons bis zum 10.12. weiterspielen und eine Vorlage ablegen (scripts/make-test-saves.mjs).
  const dumpAt = (process.env.DUMPS ?? '').split(',').filter(Boolean).map((x) => x.split(':')).find(([n]) => Number(n) === s + 1);
  if (dumpAt) {
    const until = `${seasonStartYear(g.season)}-12-10`;
    let gd = 0;
    while (g.calendar.currentDate < until && !CalendarEngine.isSeasonOver(g.calendar) && gd++ < 400) {
      const t = g.clubs[g.managedClubId]?.tactics;
      if (t && t.startingXI?.length) { t.startingXI = []; t.lineupMap = undefined; }
      if (managerMode) managerDaily(g);
      dayStep(g);
    }
    await writeTemplate(g, dumpAt[1]);
  }
}
if (process.env.AI && aiTotals.seasons) {
  const s = aiTotals.seasons, a = Math.max(1, aiTotals.arrivals);
  for (const [k, e] of Object.entries(aiEpochs)) console.log(`KI-Epoche ${k} (${e.n} Saisons): ablösefreie Abgänge Ø ${(e.free / e.n).toFixed(1)}, mit Ablöse Ø ${(e.paid / e.n).toFixed(1)}, Bosman-Verkäufe Ø ${(e.bosman / e.n).toFixed(1)}, frühe Verlängerungen Ø ${(e.early / e.n).toFixed(1)}, Vorverträge Ø ${(e.pre / e.n).toFixed(1)}, Leihen Ø ${(e.loans / e.n).toFixed(1)} (Option gezogen ${e.buys}/${e.opt})${process.env.HUMAN ? `, Jobangebote Ø ${(e.jobs / e.n).toFixed(1)}` : ''}`);
  console.log(`KI-Bilanz über ${s} Saisons: Zugänge/Saison ${(aiTotals.arrivals / s).toFixed(1)}, Wechsel in der Liga ${(aiTotals.transfers / s).toFixed(1)}, unterklassig ${(aiTotals.lower / s).toFixed(1)}, Ausland ${(aiTotals.imports / s).toFixed(1)}, Jugend ${(aiTotals.youth / s).toFixed(1)}, generiert ${(aiTotals.generated / s).toFixed(1)} (${(aiTotals.generated / a * 100).toFixed(0)} % der Zugänge), Trainerwechsel ${(aiTotals.coach / s).toFixed(1)} (Entlassungen ${(aiTotals.sacked / s).toFixed(1)})`);
}
if (process.env.SAVESIZE) saveSize(g);
function saveSize(g: Game) { const j = JSON.stringify(g); console.log(`Spielstand ${(j.length / 1024 / 1024).toFixed(2)} MB (unkomprimiert)`); for (const [k, v] of Object.entries(g)) { const n = JSON.stringify(v ?? null).length; if (n > 50000) console.log('  ', k, (n / 1024).toFixed(0), 'KB'); } const pl = Object.values(g.players); const hist = pl.reduce((a, p) => a + JSON.stringify(p.history ?? {}).length, 0); console.log('   davon Spieler-Historie', (hist / 1024).toFixed(0), 'KB bei', pl.length, 'Spielern'); }
/**
 * Vorlagen/Spielstände tragen einen normalen fiktiven Managernamen statt „Sim“ (Wunsch Pascal: der eigene
 * Trainer heißt in den Vorlagen nicht „Sim“). Die Simulation selbst läuft unverändert mit „Sim“.
 */
// Als Funktion (nicht const): renameManager läuft schon in der Saisonschleife oben, vor dieser Zeile –
// eine const wäre dort im Bündel noch undefined und löschte den Namen („undefined Lorenz“, 12/2026).
function templateManager(): string { return process.env.MANAGER_NAME || (process.env.MANAGER ? 'Pascal Franke' : 'Felix Morgenroth'); }
function renameManager(game: Game): void {
  const walk = (o: Record<string, unknown>) => {
    for (const k of Object.keys(o)) {
      const v = o[k];
      if (v === 'Sim') o[k] = templateManager();
      else if (typeof v === 'string') { if (v.includes(' Sim')) o[k] = v.replace(/(, |\(r\) )Sim([!,])/g, `$1${templateManager()}$2`); }
      else if (v && typeof v === 'object') walk(v as Record<string, unknown>);
    }
  };
  walk(game as unknown as Record<string, unknown>);
  // Eigene Person im Privatleben: Vor- und Nachname wie der Manager, Familie mit demselben Nachnamen.
  const st = (personOf(game) as any).private;
  const self = st?.persons?.[st.selfId];
  if (self) {
    const [first, ...rest] = templateManager().split(' ');
    const oldLast = self.last, last = rest.join(' ') || oldLast;
    self.first = first;
    for (const p of Object.values(st.persons) as { last: string }[]) if (p.last === oldLast) p.last = last;
  }
}
async function writeTemplate(game: Game, file: string): Promise<void> {
  const { compressToUTF16 } = await import('lz-string');
  const { writeFileSync } = await import('node:fs');
  const copy = JSON.parse(JSON.stringify(game));
  delete copy.simAutoManage; // Vorlage: eigener Verein wieder als Spieler
  delete copy.simOwnStaff; delete copy.simCareer; delete copy.simCareerAccept; delete copy.simManualBuild; delete copy.simHuman;
  if (managerMode) {
    // Wie ein Mensch zum Saisonstart: Angebote für ohnehin freie Werbeflächen (so ist auch die Sponsor-Verhandlung erreichbar).
    const { offerFreeSlots } = await import('../src/game/sponsorGame');
    offerFreeSlots(copy);
    delete copy.planResults; // Ergebnisfenster geplanter Termine hat der Manager schon gelesen
  }
  renameManager(copy);
  const my = copy.clubs[copy.managedClubId];
  const meta = { slot: 'sim', name: 'Simulation', managerName: templateManager(), clubName: my.name, clubId: my.id, season: copy.season, gameDate: copy.calendar.currentDate, savedAt: new Date().toISOString(), version: (await import('../src/engine/save')).SAVE_VERSION };
  writeFileSync(file, 'LZ1:' + compressToUTF16(JSON.stringify({ meta, game: copy })));
  console.log('Vorlage geschrieben:', file, copy.season, copy.calendar.currentDate);
}
if (process.env.UNTIL) {
  // Für Screenshots: nach den Saisons bis zu einem Datum weiterspielen (z. B. mitten in die Hallenrunde).
  let guard = 0;
  while (g.calendar.currentDate < process.env.UNTIL && !CalendarEngine.isSeasonOver(g.calendar) && guard++ < 400) processDay(g, HEADLESS_UI);
}
if (process.env.DUMP) {
  // Spielstand im Speicherformat ablegen (für tests/ui-smoke.mjs mit SAVE=…).
  const { compressToUTF16 } = await import('lz-string');
  const { writeFileSync } = await import('node:fs');
  const my = g.clubs[g.managedClubId];
  if (process.env.TESTSAVE) {
    // Vorlage: eigener Verein wieder als Spieler, sonst unverändert – nur Angebote für ohnehin freie Werbeflächen,
    // wie sie ein Mensch zum Saisonstart bekommen hätte (so ist auch die Sponsor-Verhandlung erreichbar).
    delete (g as any).simAutoManage;
    const { offerFreeSlots } = await import('../src/game/sponsorGame');
    offerFreeSlots(g);
  }
  else if (process.env.HUMAN) {
    // Für Screenshots: eigenen Verein wieder als Spieler führen, einige Werbeflächen frei mit Angeboten.
    delete (g as any).simAutoManage;
    const { offerFreeSlots } = await import('../src/game/sponsorGame');
    const ds = my.commerce?.deals ?? [];
    my.commerce!.deals = ds.filter((d, i) => d.slot === 'brust' || d.slot === 'banden' || i % 3 !== 1);
    offerFreeSlots(g);
  }
  renameManager(g); // Spielstand für die Oberfläche: fiktiver Managername statt „Sim“
  const meta = { slot: 'sim', name: 'Simulation', managerName: templateManager(), clubName: my.name, clubId: my.id, season: g.season, gameDate: g.calendar.currentDate, savedAt: new Date().toISOString(), version: (await import('../src/engine/save')).SAVE_VERSION };
  writeFileSync(process.env.DUMP, 'LZ1:' + compressToUTF16(JSON.stringify({ meta, game: g })));
  console.log('Spielstand geschrieben:', process.env.DUMP);
}
if (process.env.BAL) {
  const t = [...bal.titles.entries()].sort((a, b) => b[1] - a[1]);
  const name = (id: string) => g.clubs[id]?.shortName ?? g.simClubs?.[id]?.shortName ?? id;
  console.log(`BAL Aufsteiger: ${bal.newRanks.length}, Ø Platz ${avg(bal.newRanks).toFixed(1)}, in den Top 3: ${bal.newRanks.filter((r) => r <= 3).length}, Meister: ${bal.newRanks.filter((r) => r === 1).length}`);
  console.log(`BAL Meister (1. Liga, eigene Liga): ${t.length} verschiedene in ${t.reduce((a, x) => a + x[1], 0)} Saisons: ${t.map(([id, n]) => name(id) + ' ' + n).join(', ')}`);
  for (const [a, b] of Array.from({ length: 11 }, (_, i) => [1975 + 10 * i, 1985 + 10 * i])) {
    const r = bal.rows.filter((x) => x.y >= a && x.y < b && x.tore > 0);
    if (r.length) console.log(`BAL ${a}–${b - 1}: Tore/Sp ${avg(r.map((x) => x.tore)).toFixed(2)} Heimsieg ${(avg(r.map((x) => x.heim)) * 100).toFixed(1)}% Remis ${(avg(r.map((x) => x.remis)) * 100).toFixed(1)}% Verletzungen/Saison ${avg(r.map((x) => x.inj)).toFixed(0)} Vereine ohne TW ${avg(r.map((x) => x.tw0)).toFixed(1)}`);
  }
}
if (process.env.YOUTH) youthSummary(g);
if (histMode) histSummary(g, histMode);
if (repMode) leagueRepSummary(repMode);
repCheckReport(g);
if (process.env.GOALS) goalsSummary();
campSummary();
promSummary();
budgetSummary();
if (process.env.TOP) { topSummary(g); careerSummary(); }
if (process.env.WAGES) wagesSummary();
if (process.env.LEGENDS) legSummary(g);
if (process.env.HONOURS) honoursSummary();
if (process.env.HALL) hallSummary();
if (process.env.EXP) expSummary(g);
if (process.env.DEV) devSummary();
if (process.env.AWARDS) gbSummary();
if (process.env.SPEED) speedSummary();
if (process.env.AUDIT) auditSummary();
console.log(structErrors ? `STRUKTUR: ${structErrors} Fehler` : 'STRUKTUR: alle Saisons korrekt besetzt');
console.log(`fertig in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
// Diagnose: Wer ist ≥ 85?
{
  const top = leaguePlayers(g).filter((p) => p.overall >= 85).slice(0, 12);
  for (const p of top) console.log(p.fullName.padEnd(22), p.naturalPosition, 'Alter', p.age, 'OVR', p.overall, 'Basis', p.development.basePotential, 'Entf', p.development.unfold, 'Jugend', p.id.includes('_y_') ? 'ja' : 'nein', 'Hist', p.development.abilityHistory.map((h) => h.ability).join(','));
}
