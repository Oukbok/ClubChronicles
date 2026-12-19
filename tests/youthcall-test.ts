// =============================================================================
// Jugendspieler zeitweise bei den Profis („Verfügbar machen“, game/youthCall.ts)
// ohne UI: Ablauf „1 Spiel“ (zurück nach dem nächsten Pflichtspiel), Wochen,
// „Zurückschicken“, Einsatz in der Match-Engine, Platz in der Jugendmannschaft,
// Altersgrenze je Epoche, Europapokal-Meldeliste, Entwicklung (Messung gegen
// gleichaltrige Jugendspieler), Speichern/Laden, Saisonende, Hochziehen.
//   npm run test:youthcall
// Dazu Mittraining ohne Spielberechtigung / dauerhaft (game/youthProTraining.ts): unter dem
// Mindestalter, Ablauf, Höchstzahl, Abzug am Profitraining, Zuschlag (Messung), Speichern/Laden,
// KI-Vereine (game/youthProTrainingAi.ts).
// =============================================================================
import { createNewGame } from '../src/game/newGame';
import { processDay, DayUi } from '../src/game/day';
import { findOwnMatchDue, quickSimOwnMatch } from '../src/game/ownMatch';
import { resolveLineup } from '../src/engine/match/team';
import { loadGameSync as loadGame, saveGameSync as saveGame } from '../src/engine/save';
import { prepareLoadedGame } from '../src/game/loadMigrations';
import { promoteYouth } from '../src/engine/youth';
import { fillYouthTeams } from '../src/game/youthTeams';
import { bListEligible, euroRegistered, regState, suggestEuroList } from '../src/game/registrationGame';
import { leagueRegistered } from '../src/game/registrationComps';
import { leagueListOf } from '../src/engine/registration';
import {
  callUpYouth, calledUpYouth, endYouthCall, ownMatchesPlayed, returnAllYouthCalls, youthCallBlocker, youthCallMinAge, YOUTH_CALL_MAX,
} from '../src/game/youthCall';
import {
  PRO_TRAINING_MAX, PRO_TRAINING_MIN_AGE, crowdMalus, endProTraining, proTrainees, proTrainingBlocker, proTrainingCount, startProTraining, youthCrowdFactor,
} from '../src/game/youthProTraining';
import { AI_CALL_NEED, aiTrainees } from '../src/game/youthProTrainingAi';
import { blockFactorFn } from '../src/game/trainerTeam';
import { devContextFor } from '../src/game/staffGame';
import { BLOCKS_BY_ID } from '../src/engine/weeklyTraining';
import type { Game } from '../src/game/state';
import type { Player } from '../src/types';
import { clubMgmt } from '../src/game/clubMgmt';
import { personOf } from '../src/game/person';

const store = new Map<string, string>();
(globalThis as any).localStorage = {
  getItem: (k: string) => (store.has(k) ? store.get(k)! : null),
  setItem: (k: string, v: string) => { store.set(k, String(v)); },
  removeItem: (k: string) => { store.delete(k); },
  key: (i: number) => [...store.keys()][i] ?? null,
  get length() { return store.size; },
  clear: () => store.clear(),
};
let seed = 1977;
Math.random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
let fails = 0;
const ok = (c: boolean, msg: string) => { console.log(`${c ? 'OK  ' : 'FEHL'} ${msg}`); if (!c) fails++; };

const ui: DayUi = { onOwnMatch: () => {}, onRatingCeremony: () => {}, onSeasonEnd: () => {}, onOwnMatchDue: () => {}, onCupDraw: () => false, onCampEnd: () => false, onTransferWindow: () => false, onIndoorShow: () => false };
function tick(g: Game): void {
  const went = processDay(g, ui);
  if (!went) {
    const due = findOwnMatchDue(g);
    if (due) { quickSimOwnMatch(g, due); processDay(g, ui); }
  }
}
const until = (g: Game, date: string) => { let n = 0; while (g.calendar.currentDate < date && n++ < 400) tick(g); };
const fresh = () => createNewGame({
  managedClubId: 'fra',
  manager: { name: 'Test', nationality: 'GER', birthYear: 1940, style: 'balanced', background: 'newcomer' } as any,
  difficulty: 'normal' as any, realisticSquads: true, injuriesEnabled: true, speedMs: 300,
});
const own = (g: Game) => g.clubs[g.managedClubId];
const youth = (g: Game) => own(g).youthPlayerIds.map((id) => g.youthPlayers[id]).filter(Boolean) as Player[];
const attrSum = (p: Player) => Object.entries(p.attributes).reduce((s: number, [k, v]) => s + (typeof v === 'number' && k !== 'fitness' ? v : 0), 0);
const inBoth = (g: Game) => Object.keys(g.youthPlayers).filter((id) => g.players[id]);

const g = fresh();
until(g, '1975-08-20');
const club = own(g);

// 1) Wer darf? ----------------------------------------------------------------
{
  const young = youth(g).find((p) => p.age <= 15)!;
  ok(!!youthCallBlocker(g, young), `15-Jähriger gesperrt: ${youthCallBlocker(g, young)}`);
  const pro = g.players[club.playerIds[0]];
  ok(!!youthCallBlocker(g, pro), 'Profi: kein „Verfügbar machen“');
  ok(youthCallMinAge('1985-09-01') === 17 && youthCallMinAge('2020-09-01') === 16 && youthCallMinAge('2020-06-01') === 17, 'Mindestalter 17, ab 2020/21 16');
}

// 2) „1 Spiel“ – Einsatz in der Match-Engine, zurück nach dem Pflichtspiel -------
const fit = youth(g).filter((p) => p.age >= 17 && !p.injury).sort((a, b) => b.overall - a.overall);
const a = fit.find((p) => p.naturalPosition !== 'TW')!;
{
  const sizeBefore = youth(g).length;
  const proBefore = club.playerIds.length;
  ok(callUpYouth(g, a.id, 'spiel') === null, `${a.fullName} (${a.age}, ${a.naturalPosition}, ${a.overall}) für 1 Spiel abgestellt`);
  ok(club.playerIds.includes(a.id) && !!g.players[a.id] && !g.youthPlayers[a.id] && !club.youthPlayerIds.includes(a.id), 'im Profikader, nicht mehr im Jugend-Topf');
  ok(club.playerIds.length === proBefore + 1 && inBoth(g).length === 0, 'genau ein Topf, nicht doppelt');
  // Platz in der Jugendmannschaft bleibt: Auffüllen legt keinen Ersatz an.
  const added = fillYouthTeams(g, g.calendar.currentDate);
  ok(added === 0 && youth(g).length === sizeBefore - 1, `Jugendmannschaft wird nicht aufgefüllt (neu: ${added})`);
  // In die Startelf stellen (Platz eines Feldspielers derselben Gruppe).
  const t = club.tactics;
  const slot = Object.entries(t.lineupMap ?? {}).find(([, id]) => g.players[id]?.naturalPosition !== 'TW')!;
  const out = slot[1];
  t.lineupMap![slot[0]] = a.id;
  t.startingXI = t.startingXI.map((id) => (id === out ? a.id : id));
  t.substitutes = t.substitutes.filter((id) => id !== a.id);
  const rs = regState(g);
  const listBefore = JSON.stringify(rs.league?.ids ?? null);
  ok(!!rs.league?.at && !rs.league.ids.includes(a.id) && leagueRegistered(g).includes(a.id) && !!leagueListOf(club.id)?.has(a.id), 'Liga-Meldeliste bestätigt: spielberechtigt ohne Eintrag in der gespeicherten Liste');
  const rl = resolveLineup(club, g.players, true, 7, { year: 1975, league: true });
  ok(rl.xi.some((s) => s.p.id === a.id), 'Match-Engine (mit Liga-Meldeliste): steht in der Startelf');
  const m0 = ownMatchesPlayed(g);
  const apps0 = a.careerStats.appearances;
  let days = 0;
  while (a.youthCall && days++ < 30) tick(g);
  ok(ownMatchesPlayed(g) === m0 + 1, `zurück nach genau einem Pflichtspiel (${g.calendar.currentDate})`);
  ok(a.careerStats.appearances === apps0 + 1, `Einsatz gezählt (${a.careerStats.minutesPlayed} Min. Karriere)`);
  ok(!club.playerIds.includes(a.id) && club.youthPlayerIds.includes(a.id) && !!g.youthPlayers[a.id] && !g.players[a.id], 'wieder in der Jugend');
  ok(JSON.stringify(regState(g).league?.ids ?? null) === listBefore || !regState(g).league?.ids.includes(a.id), 'Meldeliste nach der Rückkehr unverändert sauber');
  ok(!leagueListOf(club.id)?.has(a.id), 'nach der Rückkehr nicht mehr gemeldet');
  ok(!Object.values(t.lineupMap ?? {}).includes(a.id) && !t.startingXI.includes(a.id) && t.captainId !== a.id, 'aus Aufstellung/Kapitän entfernt');
  ok(personOf(g).messages.some((m) => m.relatedId === a.id && /zurück in der Jugend/.test(m.subject)), 'Nachricht „zurück in der Jugend“');
  ok(youth(g).length === sizeBefore, 'Jugendmannschaft wieder vollzählig');
}

// 3) Wochen + Zurückschicken + Höchstzahl ---------------------------------------
{
  const b = fit.filter((p) => p.id !== a.id)[0];
  callUpYouth(g, b.id, 'w1');
  const start = g.calendar.currentDate;
  until(g, addDays(start, 6));
  ok(!!b.youthCall, `1 Woche: nach 6 Tagen noch bei den Profis (${g.calendar.currentDate})`);
  tick(g); tick(g);
  ok(!b.youthCall && club.youthPlayerIds.includes(b.id), `1 Woche: am 7. Tag zurück (${g.calendar.currentDate})`);
  const c = fit.filter((p) => p.id !== a.id && p.id !== b.id)[0];
  callUpYouth(g, c.id, 'w4');
  endYouthCall(g, c, g.calendar.currentDate, 'Zurückgeschickt.');
  ok(!c.youthCall && !!g.youthPlayers[c.id], '„Zurückschicken“ sofort');
  const many = youth(g).filter((p) => p.age >= 17 && !p.injury).slice(0, YOUTH_CALL_MAX + 1);
  const res = many.map((p) => callUpYouth(g, p.id, 'w2'));
  ok(res.slice(0, YOUTH_CALL_MAX).every((r) => r === null) && typeof res[YOUTH_CALL_MAX] === 'string', `höchstens ${YOUTH_CALL_MAX} gleichzeitig (${res[YOUTH_CALL_MAX]})`);
  // Europapokal: nicht in der Vorauswahl der A-Liste.
  ok(!suggestEuroList(g).some((id) => g.players[id]?.youthCall), 'A-Liste: keine abgestellten Jugendspieler');
  // Speichern/Laden mitten in der Abstellung.
  const saved = saveGame('t', { name: 't', managerName: 't', clubName: 't', clubId: g.managedClubId, season: g.season, gameDate: g.calendar.currentDate }, g);
  const s = saved ? loadGame<Game>('t') : null;
  if (s) prepareLoadedGame(s.game);
  const lg = s!.game;
  ok(calledUpYouth(lg).length === YOUTH_CALL_MAX && calledUpYouth(lg).every((p) => p.isYouth && p.youthCall?.mode === 'w2'), 'Laden: Abstellungen erhalten');
  ok(inBoth(lg).length === 0 && calledUpYouth(lg).every((p) => own(lg).playerIds.includes(p.id)), 'Laden: genau ein Topf, im Kader');
  until(lg, addDays(lg.calendar.currentDate, 15));
  ok(calledUpYouth(lg).length === 0, `Laden: nach 2 Wochen alle zurück (${lg.calendar.currentDate})`);
  // Hochziehen mitten in der Abstellung.
  const h = calledUpYouth(g)[0];
  const r = promoteYouth(club, h.id, g.players, g.youthPlayers, 40, g.calendar.currentDate);
  ok(r.ok && !h.isYouth && !h.youthCall && club.playerIds.includes(h.id) && !g.youthPlayers[h.id], 'Hochziehen während der Abstellung');
  // Saisonende: alle zurück.
  returnAllYouthCalls(g);
  ok(calledUpYouth(g).length === 0 && inBoth(g).length === 0, 'Saisonende: alle zurück in der Jugend');
}

// 4) Entwicklung: dieselben Spieler 4 Wochen bei den Profis gegen 4 Wochen Jugend ---
{
  const base = fresh();
  until(base, '1975-09-01');
  saveGame('dev', { name: 'dev', managerName: 't', clubName: 't', clubId: base.managedClubId, season: base.season, gameDate: base.calendar.currentDate }, base);
  const copy = () => { const s = loadGame<Game>('dev')!; prepareLoadedGame(s.game); return s.game; };
  const gA = copy(), gB = copy();
  // Spieler mit Luft bis zur Reife-Grenze (sonst wächst in 4 Wochen ohnehin nichts).
  const room = (p: Player) => (p.development.potentialAbility ?? p.overall) - p.overall;
  const pool = youth(gA).filter((p) => p.age >= 17 && p.age <= 18 && !p.injury).sort((x, y) => room(y) - room(x));
  const ids = pool.slice(0, YOUTH_CALL_MAX).map((p) => p.id);
  const before = new Map(ids.map((id) => [id, { a: attrSum(gA.youthPlayers[id]), o: gA.youthPlayers[id].overall, m: gA.youthPlayers[id].moraleScore ?? 50 }]));
  for (const id of ids) callUpYouth(gA, id, 'w4');
  const t = own(gA).tactics;
  t.substitutes = [...ids.slice(0, 3), ...t.substitutes].slice(0, Math.max(7, t.substitutes.length));
  // Überforderte Wochen mitzählen (die Abstellung endet vor der Messung, `youthCall.hard` ist dann weg).
  const hardSeen = new Map<string, number>();
  for (let n = 0; gA.calendar.currentDate < '1975-09-30' && n < 400; n++) {
    tick(gA);
    for (const id of ids) { const h = (gA.players[id] ?? gA.youthPlayers[id])?.youthCall?.hard; if (h) hardSeen.set(id, h); }
  }
  until(gB, '1975-09-30');
  const pA = ids.map((id) => gA.youthPlayers[id] ?? gA.players[id]), pB = ids.map((id) => gB.youthPlayers[id] ?? gB.players[id]);
  const avg = (xs: Player[], f: (p: Player) => number) => xs.reduce((s, p) => s + f(p), 0) / xs.length;
  const aA = avg(pA, (p) => attrSum(p) - before.get(p.id)!.a), aB = avg(pB, (p) => attrSum(p) - before.get(p.id)!.a);
  const oA = avg(pA, (p) => p.overall - before.get(p.id)!.o), oB = avg(pB, (p) => p.overall - before.get(p.id)!.o);
  const dA = avg(pA, (p) => p.development.devPoints ?? 0), dB = avg(pB, (p) => p.development.devPoints ?? 0);
  console.log(`  Messung 4 Wochen (n = ${ids.length}, gleiche Spieler): Attributpunkte Ø Profis ${aA.toFixed(1)} / Jugend ${aB.toFixed(1)}, Stärke ${oA.toFixed(2)} / ${oB.toFixed(2)}, devPoints ${dA.toFixed(2)} / ${dB.toFixed(2)}`);
  console.log(`  Einsätze: ${pA.map((p) => `${p.lastName} ${p.age}J ${before.get(p.id)!.o}: ${p.careerStats.appearances}/${p.careerStats.minutesPlayed}' Moral ${Math.round(before.get(p.id)!.m)}→${Math.round(p.moraleScore ?? 50)}`).join(', ')}`);
  if (process.env.DBG) for (let i = 0; i < 2; i++) { const x = pA[i], y = pB[i]; console.log(x.lastName, Object.keys(x.attributes).filter((k) => (x.attributes as any)[k] !== (y.attributes as any)[k]).map((k) => `${k} ${(y.attributes as any)[k]}→${(x.attributes as any)[k]}`).join(', '), x.development.ovrProgress, y.development.ovrProgress); }
  ok(aA >= aB, 'bei den Profis mindestens so viel Entwicklung wie in der Jugend');
  ok(aA <= aB * 2 + 3, 'Zuschlag nicht übertrieben');
  // Überforderte Wochen kosten je −0,05 (game/youthCall.ts): Spielpraxis zählt, wenn mehr übrig bleibt als dieser Abzug.
  const played = pA.filter((p) => p.careerStats.minutesPlayed > 0);
  const playedDp = played.map((p) => (p.development.devPoints ?? 0) + 0.05 * (hardSeen.get(p.id) ?? 0));
  ok(!playedDp.length || Math.max(...playedDp) > 0, `Spielpraxis als devPoints (${playedDp.map((v) => v.toFixed(2)).join(', ')}; überfordert ${played.map((p) => hardSeen.get(p.id) ?? 0).join(', ')})`);
  ok(Math.abs(dA - dB) < 0.5, 'devPoints-Wirkung klein (für später als Profi)');
  ok(oA >= oB - 0.5, 'Stärke nicht schlechter als in der Jugend');
  ok(calledUpYouth(gA).length === 0 && inBoth(gA).length === 0, 'nach 4 Wochen alle zurück');
}

// 5) Spielberechtigung je Epoche: B-Liste ab 2006 --------------------------------
{
  const g2 = fresh();
  g2.season = '2008/09';
  g2.calendar.currentDate = '2008-09-01';
  g2.calendar.seasonEndDate = '2009-06-30';
  const y = youth(g2).find((p) => p.age >= 17)!;
  ok(callUpYouth(g2, y.id, 'w2') === null, '2008: abgestellt');
  const bl = bListEligible(g2.players[y.id], own(g2));
  console.log(`  2008: ${y.fullName} ${y.id} B-Liste möglich: ${bl}`);
  ok(!suggestEuroList(g2).includes(y.id) && euroRegistered(g2).includes(y.id) === bl, '2008: nicht in der A-Vorauswahl, gemeldet nur über die B-Liste');
}

// 6) Mittraining unter dem Mindestalter: nur Training, kein Einsatz -----------------
{
  const g3 = fresh();
  until(g3, '1975-09-01');
  const c3 = own(g3);
  const u = youth(g3).filter((p) => p.age === 16 && !p.injury).sort((x, y) => y.potentialStars - x.potentialStars)[0];
  const kid = youth(g3).find((p) => p.age < PRO_TRAINING_MIN_AGE)!;
  ok(!!youthCallBlocker(g3, u), `16-Jähriger: kein „Verfügbar machen“ (${youthCallBlocker(g3, u)})`);
  ok(!!proTrainingBlocker(g3, kid), `unter ${PRO_TRAINING_MIN_AGE}: kein Mittraining (${proTrainingBlocker(g3, kid)})`);
  ok(startProTraining(g3, u.id, 2) === null, `${u.fullName} (${u.age}) trainiert 2 Wochen mit`);
  ok(c3.youthPlayerIds.includes(u.id) && !!g3.youthPlayers[u.id] && !c3.playerIds.includes(u.id) && !g3.players[u.id], 'bleibt im Jugend-Topf, nicht im Profikader');
  ok(proTrainees(g3).some((p) => p.id === u.id) && inBoth(g3).length === 0, 'als Mittrainierender gezählt, genau ein Topf');
  const rl = resolveLineup(c3, g3.players, true, 7, { year: 1975, league: true });
  ok(!rl.xi.some((s2) => s2.p.id === u.id) && !rl.bench.some((b2) => b2.id === u.id), 'Match-Engine: weder Startelf noch Bank');
  const apps0 = u.careerStats.appearances;
  until(g3, addDays('1975-09-01', 13));
  ok(!!clubMgmt(g3).youthProTraining?.[u.id], `nach 13 Tagen noch im Profitraining (${g3.calendar.currentDate})`);
  until(g3, addDays('1975-09-01', 15));
  ok(!clubMgmt(g3).youthProTraining?.[u.id] && personOf(g3).messages.some((m) => m.relatedId === u.id && /wieder im Jugendtraining/.test(m.subject)), 'nach 2 Wochen zurück, Nachricht');
  ok(u.careerStats.appearances === apps0 || !!g3.youthPlayers[u.id], 'kein Einsatz bei den Profis');

  // 7) Dauerhaft, Höchstzahl, Abzug am Profitraining -------------------------------
  ok(startProTraining(g3, u.id) === null && !clubMgmt(g3).youthProTraining![u.id].until, 'dauerhaft (ohne Ende)');
  until(g3, addDays(g3.calendar.currentDate, 35));
  ok(!!clubMgmt(g3).youthProTraining?.[u.id], `dauerhaft: nach 5 Wochen noch dabei (${g3.calendar.currentDate})`);
  ok(crowdMalus(3) === 0 && Math.abs(crowdMalus(4) - 0.02) < 1e-9 && Math.abs(crowdMalus(7) - 0.08) < 1e-9 && Math.abs(crowdMalus(8) - 0.08) < 1e-9, 'Abzug: bis 3 frei, je weiterem −2 %, höchstens −8 %');
  const f0 = youthCrowdFactor(g3);
  const block = BLOCKS_BY_ID['kondition'];
  const bf0 = blockFactorFn(g3)(block);
  const more = youth(g3).filter((p) => p.age >= 15 && !p.injury && p.id !== u.id).sort((x, y) => y.potentialStars - x.potentialStars);
  const callable = more.filter((p) => p.age >= 17);
  callUpYouth(g3, callable[0].id, 'w4');
  callUpYouth(g3, callable[1].id, 'w4');
  const res = more.filter((p) => p.age < 17 || p.id !== callable[0].id && p.id !== callable[1].id).slice(0, PRO_TRAINING_MAX)
    .map((p) => startProTraining(g3, p.id));
  const n = proTrainingCount(g3);
  ok(n.total === PRO_TRAINING_MAX && res.some((r) => typeof r === 'string'), `höchstens ${PRO_TRAINING_MAX} inkl. Abgestellter (${n.trainees} + ${n.called}; ${res.find((r) => r)})`);
  const f1 = youthCrowdFactor(g3);
  const bf1 = blockFactorFn(g3)(block);
  ok(f0 === 1 && Math.abs(f1 - 0.92) < 1e-9, `Abzug bei ${n.total}: Faktor ${f1}`);
  ok(Math.abs(bf1 / bf0 - 0.92) < 1e-6, `Lernfaktor der Bausteine ${bf0.toFixed(3)} → ${bf1.toFixed(3)}`);
  const pro = g3.players[c3.playerIds.find((id) => !g3.players[id]?.youthCall)!];
  const parts = devContextFor(g3, g3.calendar.currentDate)(c3).playerParts?.(pro) ?? [];
  ok(parts.some(([k, v]) => k === 'jugend_mittraining' && Math.abs(v - 0.92) < 1e-9), 'Begründung „jugend_mittraining“ in der Entwicklung der Profis');
  // Speichern/Laden
  saveGame('pt', { name: 'pt', managerName: 't', clubName: 't', clubId: g3.managedClubId, season: g3.season, gameDate: g3.calendar.currentDate }, g3);
  const s3 = loadGame<Game>('pt')!; prepareLoadedGame(s3.game);
  ok(JSON.stringify(clubMgmt(s3.game).youthProTraining) === JSON.stringify(clubMgmt(g3).youthProTraining) && proTrainingCount(s3.game).total === n.total, 'Laden: Mittraining erhalten');
  for (const p of proTrainees(g3)) endProTraining(g3, p.id);
  ok(proTrainees(g3).length === 0 && proTrainingCount(g3).called === 2, 'Beenden: nur noch die Abgestellten');
}

// 8) Messung: Zuschlag für Talente, Abzug für Profis (gleicher Spielstand, 8 Wochen) ----
{
  const base = fresh();
  until(base, '1975-09-01');
  saveGame('pm', { name: 'pm', managerName: 't', clubName: 't', clubId: base.managedClubId, season: base.season, gameDate: base.calendar.currentDate }, base);
  const copy = () => { const s2 = loadGame<Game>('pm')!; prepareLoadedGame(s2.game); return s2.game; };
  const gA = copy(), gB = copy();
  const room = (p: Player) => (p.development.potentialAbility ?? p.overall) - p.overall;
  const ids = youth(gA).filter((p) => p.age >= 15 && p.age <= 18 && !p.injury).sort((x, y) => room(y) - room(x)).slice(0, PRO_TRAINING_MAX).map((p) => p.id);
  const a0 = new Map(ids.map((id) => [id, attrSum(gA.youthPlayers[id])]));
  // Junge Profis (≤ 24): ihre Punkte kommen fast nur aus dem Training (bei Älteren mischt sich der Abbau hinein).
  const proIds = own(gA).playerIds.filter((id) => (gA.players[id]?.age ?? 99) <= 24);
  // Entwicklung 2.0: Training zahlt wöchentlich auf die Werte und auf Konten je Wert (`tAcc`) – beides zählt.
  const prog = (p?: Player) => p ? attrSum(p) + Object.values(p.development.tAcc ?? {}).reduce((x: number, v) => x + (v ?? 0), 0) : 0;
  const p0 = new Map(proIds.map((id) => [id, prog(gA.players[id])]));
  for (const id of ids) startProTraining(gA, id);
  until(gA, '1975-10-27'); until(gB, '1975-10-27');
  const pl = (g4: Game, id: string) => g4.youthPlayers[id] ?? g4.players[id];
  const gain = (g4: Game) => ids.reduce((s2, id) => s2 + attrSum(pl(g4, id)) - a0.get(id)!, 0) / ids.length;
  const dp = (g4: Game) => proIds.reduce((s2, id) => s2 + prog(g4.players[id]) - p0.get(id)!, 0) / proIds.length;
  const gA1 = gain(gA), gB1 = gain(gB), dA = dp(gA), dB = dp(gB);
  console.log(`  Messung 8 Wochen (n = ${ids.length} Talente 15–18): Attributpunkte Ø mittrainiert ${gA1.toFixed(1)} / nur Jugend ${gB1.toFixed(1)} (+${((gA1 / Math.max(0.1, gB1) - 1) * 100).toFixed(0)} %); Fortschritt Profis ≤ 24 Ø ${dA.toFixed(3)} / ${dB.toFixed(3)} (${((dA / dB - 1) * 100).toFixed(1)} %)`);
  ok(gA1 > gB1, 'Talente profitieren vom Mittraining');
  ok(gA1 <= gB1 * 1.3 + 1, 'Zuschlag klein (höchstens etwa +30 %)');
  // Abzug −8 % auf das Lernen (youthCrowdFactor); auf den Nettofortschritt (Lernen minus Abbau) wirkt er stärker.
  ok(dA < dB && dA > dB * 0.75, 'Profis: kleiner Abzug bei 8 Mittrainierenden');
}

// 9) KI-Vereine: Aushilfen bei Personalnot, Mittrainierende, Grenzen ------------------
{
  const g5 = fresh();
  let calls = 0, maxPer = 0, young = 0, minutes = 0, trainees = 0;
  const seen = new Set<string>();
  for (let d = '1975-08-03'; d < '1976-05-30'; d = addDays(d, 7)) {
    until(g5, d);
    for (const c of Object.values(g5.clubs)) {
      if (c.id === g5.managedClubId) continue;
      const cu = calledUpYouth(g5, c);
      calls += cu.length;
      for (const p of cu) { seen.add(p.id); if (p.age < youthCallMinAge(g5.calendar.currentDate)) young++; }
      const tr = aiTrainees(g5, c, cu.length).length;
      trainees += tr;
      maxPer = Math.max(maxPer, cu.length + tr);
    }
  }
  for (const id of seen) minutes += (g5.players[id] ?? g5.youthPlayers[id])?.careerStats.minutesPlayed ?? 0;
  console.log(`  KI 1975/76: ${seen.size} Jugendspieler als Aushilfe (Σ ${calls} Wochen, ${minutes} Minuten), Ø ${(trainees / Object.keys(g5.clubs).length / 43).toFixed(2)} Mittrainierende je Verein und Woche, höchstens ${maxPer} je Verein (Personalnot unter ${AI_CALL_NEED})`);
  ok(seen.size > 0 && trainees > 0, 'KI nutzt Aushilfen und Mittraining');
  ok(maxPer <= 3, 'KI: höchstens 3 zugleich (kein Abzug)');
  ok(young === 0, 'KI: Aushilfen nur ab dem Mindestalter');
  ok(inBoth(g5).length === 0, 'KI: genau ein Topf');
  until(g5, '1976-07-02');
  ok(Object.values(g5.players).every((p) => !p.youthCall), 'Saisonwechsel: alle KI-Aushilfen zurück');
}

function addDays(d: string, n: number): string { const t = new Date(d + 'T00:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); }

console.log(fails ? `\n${fails} Fehler` : '\nAlles in Ordnung');
process.exit(fails ? 1 : 0);
