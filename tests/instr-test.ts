// Einzelanweisungen, Aufbau „Gemischt“, Gegenspieler im Fokus ohne UI:  npm run test:instr [spiele]
// Jede Anweisung muss die passende Statistik des Spielers in die erwartete Richtung verschieben (viele simulierte
// Spiele mit gleichen Zufallsfolgen, wie engine/match/tacticLab.ts), alles auf Normal = bitweise unverändert.
import { createNewGame } from '../src/game/newGame';
import { leagueClubs } from '../src/game/season';
import { setEraYear } from '../src/engine/positions';
import { MatchSim } from '../src/engine/match/sim';
import { finishMatch, grade } from '../src/engine/match/finish';
import { tacticPlan } from '../src/engine/match/tacticPlan';
import { getFormation } from '../src/data/formations';
import { INSTR_KEYS, ROLE_INSTR, directOpponent, focusMarker, instrKeysFor, instrLock, resolveInstr, validOppFocus } from '../src/engine/playerInstr';
import { ROLE_BY_ID } from '../src/engine/tacticRoles';
import { cohesionOf, initCohesion, practicedTactics } from '../src/engine/cohesion';
import { lineupFacts, TIRED_LINE } from '../src/engine/lineupFacts';
import { INSTRUCTIONS, INSTR_BY_KEY, OPP_FOCUS, instrPatchOf } from '../src/components/tactics/instructions';
import { PLAYER_INSTRUCTIONS, focusLink, piGet, piSet, playerInstrFor, playerInstrState } from '../src/components/tactics/playerInstructions';
import { applySaved, saveTactic } from '../src/components/tactics/savedTactics';
import { prepareLoadedGame } from '../src/game/loadMigrations';
import type { Club, PlayerInstr, PlayerInstrKey, Position, Tactics } from '../src/types';
import { personOf } from '../src/game/person';

const N = Number(process.argv[2] ?? 500);
let fails = 0;
const check = (ok: boolean, msg: string) => { if (!ok) fails++; console.log(`${ok ? 'ok  ' : 'FEHL'} ${msg}`); };
let seed = 7; Math.random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const g = createNewGame({
  managedClubId: 'mgl', manager: { name: 'T', nationality: 'GER', birthYear: 1940, style: 'balanced', background: 'newcomer' } as any,
  difficulty: 'normal' as any, realisticSquads: true, injuriesEnabled: true, speedMs: 300,
});
const YEAR = 1975;
setEraYear(YEAR);
const P = g.players;
const me = g.clubs.mgl;
const opps = leagueClubs(g).filter((c) => c.id !== me.id);
const base: Tactics = { ...me.tactics, roles: undefined, playerInstr: undefined, oppFocus: undefined };
const slots = getFormation(base.formation).slots;
const slotOf = (...pos: Position[]) => { for (const p of pos) { const s = slots.find((x) => x.position === p); if (s) return s; } throw new Error(`kein Slot ${pos.join('/')} in ${base.formation}`); };

// --- 1) Regeln -----------------------------------------------------------------------
check(instrKeysFor('TW').join() === 'pa,po' && !instrKeysFor('TW').includes('ls') && instrKeysFor('ZM').length === INSTR_KEYS.length && !instrKeysFor('MS').includes('mk'), 'zulässige Anweisungen je Position (Torwart nur Passspiel und Position, keine Fernschüsse)');
check(instrLock('po', 1, 'TW', 1991) !== null && instrLock('po', 1, 'TW', 1992) === null && instrLock('po', -1, 'TW', 1975) === null && instrLock('pa', 1, 'ZM', 1975) === null, 'Epoche: mitspielender Torwart erst ab 1992, alles andere ab 1975');
check(resolveInstr(undefined, 'zm', 'ZM', 1975) === null && resolveInstr({}, 'zm', 'ZM', 1975) === null && resolveInstr({ pa: 0, dr: 0 }, 'zm', 'ZM', 1975) === null, 'alles Normal = kein Eingriff');
check(resolveInstr(undefined, 'zm_spiel', 'ZM', 1975)?.pa === 1 && resolveInstr({ pa: 0 }, 'zm_spiel', 'ZM', 1975) === null && resolveInstr({ pa: -1 }, 'zm_spiel', 'ZM', 1975)?.pa === -1, 'Rollen-Vorgabe (Spielmacher: riskant) gilt, der Nutzer überschreibt sie');
check(resolveInstr({ mk: 1, ls: 1 }, 'ms', 'MS', 1975)?.mk === 0 && resolveInstr({ ls: 1 }, 'tw', 'TW', 1975) === null, 'unzulässige Werte werden ignoriert');
check(Object.keys(ROLE_INSTR).every((id) => !!ROLE_BY_ID[id] && Object.keys(ROLE_INSTR[id]).every((k) => ROLE_BY_ID[id].positions.every((p) => instrKeysFor(p).includes(k as PlayerInstrKey)))), 'Vorgaben nur für vorhandene Rollen und zulässige Anweisungen');
check(PLAYER_INSTRUCTIONS.length === INSTR_KEYS.length && PLAYER_INSTRUCTIONS.every((d) => d.opts.every((o) => o.text.length > 10 && !/\d/.test(o.text))) && playerInstrFor('TW').length === 2, 'Modell: neun Anweisungen mit Kurztexten, Torwart zwei');
check(ROLE_BY_ID && Object.values(ROLE_BY_ID).every((r) => r.text.length > 15), 'jede Rolle hat einen Erklärtext');

// --- 2) Modell: get/set, Speichern --------------------------------------------------------
{
  const zm = slotOf('ZM', 'DM', 'OM');
  let t: Tactics = { ...base };
  check(piGet(t, zm.id, zm.position, YEAR, 'pa') === 1, 'Modell: ohne Angabe steht Passspiel auf Gemischt');
  t = { ...t, ...piSet(t, zm.id, zm.position, YEAR, 'pa', 2) };
  check(t.playerInstr?.[zm.id]?.pa === 1 && piGet(t, zm.id, zm.position, YEAR, 'pa') === 2, 'Modell: Riskant setzen und lesen');
  t = { ...t, ...piSet(t, zm.id, zm.position, YEAR, 'pa', 1) };
  check(!t.playerInstr || !t.playerInstr[zm.id], 'Modell: zurück auf Normal löscht den Eintrag (kompakt)');
  if (zm.position === 'ZM') {
    t = { ...t, roles: { [zm.id]: 'zm_spiel' } };
    check(piGet(t, zm.id, 'ZM', YEAR, 'pa') === 2 && playerInstrState(t, zm.id, 'ZM', YEAR).find((r) => r.def.key === 'pa')!.roleDefault === 1, 'Modell: Rolle Spielmacher bringt Riskant mit');
    t = { ...t, ...piSet(t, zm.id, 'ZM', YEAR, 'pa', 1) };
    check(t.playerInstr?.[zm.id]?.pa === 0 && piGet(t, zm.id, 'ZM', YEAR, 'pa') === 1, 'Modell: Nutzer stellt die Vorgabe der Rolle auf Gemischt zurück');
  }
  const bu = INSTR_BY_KEY.buildup;
  check(bu.opts.length === 3 && bu.get({ ...base, buildup: 'mixed' }, YEAR) === 1 && bu.set(1).buildup === 'mixed' && bu.get({ ...base, buildup: undefined }, YEAR) === 0 && bu.get({ ...base, buildup: 'long' }, YEAR) === 2, 'Aufbau: Kurz / Gemischt / Lang, alter Stand ohne Angabe = Kurz');
  check(!INSTRUCTIONS.some((d) => /fernsch/i.test(d.label)), 'Fernschüsse sind keine Mannschafts-Anweisung');
  check(OPP_FOCUS.modes.length === 3 && OPP_FOCUS.set('x', 2).oppFocus?.mode === 'both' && OPP_FOCUS.set(null).oppFocus === undefined && OPP_FOCUS.get({ ...base, oppFocus: { playerId: 'x', mode: 'hard' } }) === 1, 'Gegenspieler im Fokus: drei Arten, setzen/aufheben');
  const withAll: Tactics = { ...base, buildup: 'mixed', playerInstr: { [zm.id]: { pa: 1, tk: 1 } }, oppFocus: { playerId: 'x', mode: 'both' } };
  const s = saveTactic(g, withAll, YEAR, 'Prüfung')!;
  const back = applySaved({ ...base }, s);
  check(back.buildup === 'mixed' && back.playerInstr?.[zm.id]?.tk === 1 && !('oppFocus' in back) && !('oppFocus' in s) && back.playerInstr !== withAll.playerInstr, 'gespeicherte Taktik nimmt Gemischt und Einzelanweisungen mit, den Fokus nicht');
  check(instrPatchOf(withAll, YEAR).buildup === 'mixed', 'Anweisungs-Satz kennt Gemischt');
  personOf(g).savedTactics = [];
}

// --- 3) Aufbau Gemischt: zwischen Kurz und Lang ----------------------------------------------
{
  const pl = (b: Tactics['buildup']) => tacticPlan({ ...base, buildup: b }, YEAR);
  const s = pl('short'), m = pl('mixed'), l = pl('long');
  const between = (a: number, x: number, b: number) => (a < x && x < b) || (a > x && x > b);
  check(between(s.route.weit, m.route.weit, l.route.weit) && between(s.route.kurz, m.route.kurz, l.route.kurz) && between(s.passBias, m.passBias, l.passBias), `Gemischt liegt zwischen Kurz und Lang (lange Bälle ${(s.route.weit * 100).toFixed(0)} / ${(m.route.weit * 100).toFixed(0)} / ${(l.route.weit * 100).toFixed(0)} %)`);
  const co = initCohesion({ ...base, buildup: 'short' }, YEAR);
  const gap = (b: Tactics['buildup']) => cohesionOf(co, { ...base, buildup: b }, YEAR).instructions;
  check(gap('short') === 100 && gap('mixed') < 100 && gap('long') < gap('mixed') && Math.abs((100 - gap('long')) - 2 * (100 - gap('mixed'))) <= 1, `Eingespieltheit: Kurz ${gap('short')} · Gemischt ${gap('mixed')} · Lang ${gap('long')} (halber Abstand)`);
  check(practicedTactics(initCohesion({ ...base, buildup: 'mixed' }, YEAR)).buildup === 'mixed' && practicedTactics(co).buildup === 'short', 'eingeübter Aufbau lässt sich zurücklesen');
}

// --- 4) Wirkung im Spiel -----------------------------------------------------------------
interface Acc { n: number; passes: number; passesOk: number; key: number; assists: number; dribbles: number; dribblesOk: number; shots: number; xg: number; long: number; goals: number; offs: number; energy: number; tackles: number; duels: number; duelsWon: number; fouls: number; yellow: number; grade: number; teamGoals: number; oppGoals: number; teamFouls: number; teamCards: number; counterAgainst: number; fp: number; inj: number }
const zero = (): Acc => ({ n: 0, passes: 0, passesOk: 0, key: 0, assists: 0, dribbles: 0, dribblesOk: 0, shots: 0, xg: 0, long: 0, goals: 0, offs: 0, energy: 0, tackles: 0, duels: 0, duelsWon: 0, fouls: 0, yellow: 0, grade: 0, teamGoals: 0, oppGoals: 0, teamFouls: 0, teamCards: 0, counterAgainst: 0, fp: 2166136261, inj: 0 });
/** Spielt N Spiele (Heim/Auswärts im Wechsel, Gegner reihum) und sammelt die Werte eines Spielers: eigener Slot oder Gegenspieler (`watch`). */
function run(t: Tactics, slotId: string | null, o: { n?: number; watch?: (opp: Club, i: number) => string | undefined } = {}): Acc {
  const acc = zero();
  const club: Club = { ...me, tactics: t, cohesion: undefined };
  for (let i = 0; i < (o.n ?? N); i++) {
    const opp0 = opps[i % opps.length];
    const opp: Club = { ...opp0, cohesion: undefined };
    const home = i % 2 === 0;
    const sim = new MatchSim(home ? club : opp, home ? opp : club, P, { year: YEAR, seed: 1000 + i * 7919, humanClubIds: [me.id] });
    sim.trace = true;
    sim.runToEnd();
    const T = home ? sim.home : sim.away, O = home ? sim.away : sim.home;
    const id = o.watch ? o.watch(opp0, i) : slotId ? Object.entries(T.layout!.map).find(([k]) => k === slotId)?.[1] : undefined;
    const m = [...T.players, ...O.players].find((x) => x.id === id && x.started);
    acc.teamGoals += T.goals; acc.oppGoals += O.goals; acc.teamFouls += T.stats.fouls; acc.teamCards += T.stats.yellow + T.stats.red; acc.counterAgainst += O.stats.counters ?? 0;
    for (const x of [T, O]) { acc.fp = Math.imul(acc.fp ^ (x.goals * 131 + x.stats.shots * 7 + Math.round(x.stats.xg * 1000) + x.stats.fouls * 17 + Math.round(x.stats.passesOk)), 16777619); for (const p of x.players) acc.fp = Math.imul(acc.fp ^ Math.round(p.energy * 100 + p.impact * 1000), 16777619); }
    if (!m) continue;
    acc.n++;
    acc.passes += m.passes; acc.passesOk += m.passesOk; acc.key += m.keyPasses; acc.assists += m.assists; acc.dribbles += m.dribbles ?? 0; acc.dribblesOk += m.dribblesOk ?? 0;
    acc.shots += m.shots; acc.xg += m.xg; acc.goals += m.goals; acc.energy += m.energy; acc.tackles += m.tackles; acc.duels += m.duels; acc.duelsWon += m.duelsWon; acc.yellow += m.yellow + m.red + m.yellowRed;
    acc.grade += grade(sim, m);
    if (sim.injuries.has(m.id)) acc.inj++;
    for (const ev of sim.events) {
      if (ev.kind === 'chance' && ev.player === m.id && ev.chance?.type === 'long') acc.long++;
      if (ev.kind === 'offside' && ev.player === m.id) acc.offs++;
      if (ev.kind === 'foul' && ev.player === m.id) acc.fouls++;
    }
  }
  return acc;
}
const per = (a: Acc, k: keyof Acc) => (a[k] as number) / Math.max(1, a.n);
const f2 = (v: number) => v.toFixed(2);
const pc = (a: number, b: number) => `${b ? (((a - b) / b) * 100 >= 0 ? '+' : '') + (((a - b) / b) * 100).toFixed(0) : '?'} %`;
const withI = (slotId: string, pi: PlayerInstr): Tactics => ({ ...base, playerInstr: { [slotId]: pi } });

const zm = slotOf('ZM', 'OM', 'DM'), wing = slotOf('RA', 'LA', 'RM', 'LM', 'OM', 'HS', 'ZM'), ms = slotOf('MS', 'HS'), iv = slotOf('IV'), gk = slotOf('TW');
const B: Record<string, Acc> = {};
const b = (s: { id: string }) => (B[s.id] ??= run(base, s.id));
console.log(`\n${me.name} ${YEAR}, Formation ${base.formation}, ${N} Spiele je Variante (gleiche Zufallsfolgen)`);

// alles Normal = unverändert (bitweise): leere Angaben, ausdrückliche Nullen, Fokus auf einen Spieler, der nicht beim Gegner steht
{
  const zeros: Record<string, PlayerInstr> = {};
  for (const s of slots) zeros[s.id] = { pa: 0, dr: 0, sh: 0, ls: 0, ru: 0, po: 0, pr: 0, tk: 0, mk: 0 };
  const a = b(zm).fp;
  check(run({ ...base, playerInstr: {} }, zm.id).fp === a && run({ ...base, playerInstr: zeros }, zm.id).fp === a && run({ ...base, oppFocus: { playerId: 'niemand', mode: 'both' } }, zm.id).fp === a, 'alles auf Normal = bitweise dasselbe Spiel (leer, ausdrücklich Normal, Fokus ohne Ziel)');
  check(run(withI(zm.id, { pa: 1 }), zm.id).fp !== a, 'eine gesetzte Anweisung verändert das Spiel');
}
{
  const lo = run(withI(zm.id, { pa: -1 }), zm.id), hi = run(withI(zm.id, { pa: 1 }), zm.id), n = b(zm);
  const q = (a: Acc) => a.passesOk / Math.max(1, a.passes);
  check(q(lo) > q(n) && q(n) > q(hi) && per(hi, 'key') > per(n, 'key') * 0.98, `Passspiel (${zm.position}): Passquote sicher ${(q(lo) * 100).toFixed(1)} % > gemischt ${(q(n) * 100).toFixed(1)} % > riskant ${(q(hi) * 100).toFixed(1)} %; Vorlagen ${f2(per(lo, 'assists'))} / ${f2(per(n, 'assists'))} / ${f2(per(hi, 'assists'))}`);
}
{
  const lo = run(withI(wing.id, { dr: -1 }), wing.id), hi = run(withI(wing.id, { dr: 1 }), wing.id), n = b(wing);
  check(per(lo, 'dribbles') < per(n, 'dribbles') && per(n, 'dribbles') < per(hi, 'dribbles'), `Dribbling (${wing.position}): je Spiel selten ${f2(per(lo, 'dribbles'))} < normal ${f2(per(n, 'dribbles'))} < oft ${f2(per(hi, 'dribbles'))} (${pc(per(lo, 'dribbles'), per(n, 'dribbles'))} / ${pc(per(hi, 'dribbles'), per(n, 'dribbles'))})`);
}
{
  const lo = run(withI(ms.id, { sh: -1 }), ms.id), hi = run(withI(ms.id, { sh: 1 }), ms.id), n = b(ms);
  const xs = (a: Acc) => a.xg / Math.max(1, a.shots);
  check(per(lo, 'shots') < per(n, 'shots') && per(n, 'shots') < per(hi, 'shots') && xs(lo) > xs(hi) && per(lo, 'key') > per(n, 'key'), `Schüsse (${ms.position}): je Spiel selten ${f2(per(lo, 'shots'))} < normal ${f2(per(n, 'shots'))} < oft ${f2(per(hi, 'shots'))} (${pc(per(lo, 'shots'), per(n, 'shots'))} / ${pc(per(hi, 'shots'), per(n, 'shots'))}); Güte je Schuss ${xs(lo).toFixed(4)} / ${xs(n).toFixed(4)} / ${xs(hi).toFixed(4)}; Vorlagen-Pässe selten ${f2(per(lo, 'key'))} > normal ${f2(per(n, 'key'))}`);
}
{
  const lo = run(withI(zm.id, { ls: -1 }), zm.id), hi = run(withI(zm.id, { ls: 1 }), zm.id), n = b(zm);
  check(per(lo, 'long') < per(n, 'long') && per(n, 'long') < per(hi, 'long'), `Fernschüsse (${zm.position}): je Spiel selten ${f2(per(lo, 'long'))} < normal ${f2(per(n, 'long'))} < oft ${f2(per(hi, 'long'))}; Tore ${f2(per(lo, 'goals'))} / ${f2(per(n, 'goals'))} / ${f2(per(hi, 'goals'))}`);
}
{
  const lo = run(withI(ms.id, { ru: -1 }), ms.id), hi = run(withI(ms.id, { ru: 1 }), ms.id), n = b(ms);
  check(per(lo, 'offs') < per(n, 'offs') && per(n, 'offs') < per(hi, 'offs') && per(hi, 'energy') < per(n, 'energy') && per(n, 'energy') < per(lo, 'energy'), `Läufe in die Tiefe (${ms.position}): Abseits je Spiel selten ${f2(per(lo, 'offs'))} < normal ${f2(per(n, 'offs'))} < oft ${f2(per(hi, 'offs'))}; Energie am Ende ${per(lo, 'energy').toFixed(1)} / ${per(n, 'energy').toFixed(1)} / ${per(hi, 'energy').toFixed(1)}`);
}
{
  // Ballgewinne nur Halten gegen Frei: der Abstand zu „normal“ liegt bei etwa 2 % und damit im Zufall von 500 Spielen.
  const lo = run(withI(zm.id, { po: -1 }), zm.id), hi = run(withI(zm.id, { po: 1 }), zm.id), n = b(zm);
  check(per(lo, 'shots') < per(n, 'shots') && per(n, 'shots') < per(hi, 'shots') && per(lo, 'tackles') > per(hi, 'tackles') && hi.counterAgainst > lo.counterAgainst, `Position (${zm.position}): Schüsse halten ${f2(per(lo, 'shots'))} < normal ${f2(per(n, 'shots'))} < frei ${f2(per(hi, 'shots'))}; Ballgewinne ${f2(per(lo, 'tackles'))} > ${f2(per(n, 'tackles'))} > ${f2(per(hi, 'tackles'))}; Konter des Gegners ${f2(lo.counterAgainst / N)} / ${f2(n.counterAgainst / N)} / ${f2(hi.counterAgainst / N)}`);
}
{
  const lo = run(withI(zm.id, { pr: -1 }), zm.id), hi = run(withI(zm.id, { pr: 1 }), zm.id), n = b(zm);
  check(per(lo, 'energy') > per(n, 'energy') && per(n, 'energy') > per(hi, 'energy') && per(lo, 'tackles') < per(n, 'tackles') && per(n, 'tackles') < per(hi, 'tackles'), `Anlaufen (${zm.position}): Energie am Ende weniger ${per(lo, 'energy').toFixed(1)} > normal ${per(n, 'energy').toFixed(1)} > mehr ${per(hi, 'energy').toFixed(1)}; Ballgewinne ${f2(per(lo, 'tackles'))} < ${f2(per(n, 'tackles'))} < ${f2(per(hi, 'tackles'))} (${pc(per(lo, 'tackles'), per(n, 'tackles'))} / ${pc(per(hi, 'tackles'), per(n, 'tackles'))})`);
}
{
  const lo = run(withI(iv.id, { tk: -1 }), iv.id), hi = run(withI(iv.id, { tk: 1 }), iv.id), n = b(iv);
  const w = (a: Acc) => a.duelsWon / Math.max(1, a.duels);
  check(w(lo) < w(n) && w(n) < w(hi) && per(lo, 'fouls') < per(n, 'fouls') && per(n, 'fouls') < per(hi, 'fouls') && per(lo, 'yellow') < per(hi, 'yellow'), `Zweikampf (${iv.position}): gewonnen fair ${(w(lo) * 100).toFixed(1)} % < normal ${(w(n) * 100).toFixed(1)} % < hart ${(w(hi) * 100).toFixed(1)} %; Fouls ${f2(per(lo, 'fouls'))} / ${f2(per(n, 'fouls'))} / ${f2(per(hi, 'fouls'))}; Karten ${f2(per(lo, 'yellow'))} / ${f2(per(n, 'yellow'))} / ${f2(per(hi, 'yellow'))}`);
}
// Gegenspieler: bester Stürmer der gegnerischen Elf (wie die Engine sie aufstellt)
const starOf = (opp: Club): string | undefined => {
  const sim = new MatchSim(me, opp, P, { year: YEAR, seed: 1, humanClubIds: [me.id] });
  return sim.away.players.filter((m) => m.started && (m.pos === 'MS' || m.pos === 'HS')).sort((x, y) => y.base - x.base)[0]?.id;
};
const stars = new Map(opps.map((o) => [o.id, starOf(o)]));
{
  // Deckung Mann: der Innenverteidiger nimmt seinen direkten Gegenspieler; gemessen wird genau dieser Spieler, mit und ohne Bewachung
  const tgt: (string | undefined)[] = [];
  for (let i = 0; i < N; i++) { // Zuordnung beim Anpfiff
    const home = i % 2 === 0, club: Club = { ...me, tactics: withI(iv.id, { mk: 1 }), cohesion: undefined }, opp = opps[i % opps.length];
    const sim = new MatchSim(home ? club : opp, home ? opp : club, P, { year: YEAR, seed: 1000 + i * 7919, humanClubIds: [me.id] });
    tgt[i] = (home ? sim.home : sim.away).players.find((x) => x.mkOn)?.mkOn?.id;
  }
  const n = run(base, null, { watch: (_o, i) => tgt[i] }), mk = run(withI(iv.id, { mk: 1 }), null, { watch: (_o, i) => tgt[i] });
  const own = run(withI(iv.id, { mk: 1 }), iv.id);
  const act = (a: Acc) => per(a, 'shots') + per(a, 'dribbles') + per(a, 'key');
  check(act(mk) < act(n) && per(own, 'energy') < per(b(iv), 'energy'), `Deckung Mann (${iv.position}): Aktionen des gegnerischen Stürmers ${f2(act(n))} → ${f2(act(mk))} (${pc(act(mk), act(n))}); Energie des Manndeckers ${per(b(iv), 'energy').toFixed(1)} → ${per(own, 'energy').toFixed(1)}`);
}
{
  const runF = (mode: 'tight' | 'hard' | 'both' | null) => {
    const acc = zero();
    // je Gegner eigener Fokus → Spiele einzeln mit passender Taktik
    const parts = opps.map((o, k) => {
      const t: Tactics = mode && stars.get(o.id) ? { ...base, oppFocus: { playerId: stars.get(o.id)!, mode } } : base;
      return { o, t, k };
    });
    for (let i = 0; i < N; i++) {
      const { o, t } = parts[i % parts.length];
      const club: Club = { ...me, tactics: t, cohesion: undefined };
      const opp: Club = { ...o, cohesion: undefined };
      const home = i % 2 === 0;
      const sim = new MatchSim(home ? club : opp, home ? opp : club, P, { year: YEAR, seed: 1000 + i * 7919, humanClubIds: [me.id] });
      sim.trace = true; sim.runToBreak();
      const T = home ? sim.home : sim.away, O = home ? sim.away : sim.home;
      const half = O.players.find((x) => x.id === stars.get(o.id) && x.onPitch)?.energy, halfMk = T.players.find((x) => x.mkOn?.id === stars.get(o.id))?.energy ?? T.players.find((x) => x.started && x.pos === 'IV')?.energy;
      sim.runToEnd();
      acc.teamFouls += T.stats.fouls; acc.teamCards += T.stats.yellow + T.stats.red; acc.teamGoals += T.goals; acc.oppGoals += O.goals;
      const m = O.players.find((x) => x.id === stars.get(o.id) && x.started);
      if (!m) continue;
      acc.n++; acc.shots += m.shots; acc.key += m.keyPasses; acc.dribbles += m.dribbles ?? 0; acc.goals += m.goals; acc.assists += m.assists; acc.duels += m.duels; acc.duelsWon += m.duelsWon; acc.energy += half ?? 0; acc.tackles += halfMk ?? 0; acc.grade += grade(sim, m); // Energie zur Pause: Ziel und Bewacher
      if (sim.injuries.has(m.id)) acc.inj++;
    }
    return acc;
  };
  const n = runF(null), ti = runF('tight'), ha = runF('hard'), bo = runF('both');
  const act = (a: Acc) => per(a, 'shots') + per(a, 'dribbles') + per(a, 'key');
  const ga = (a: Acc) => per(a, 'goals') + per(a, 'assists');
  const w = (a: Acc) => a.duelsWon / Math.max(1, a.duels);
  console.log(`     Fokus auf den besten Stürmer des Gegners (ohne / eng / hart / beides): Aktionen ${[n, ti, ha, bo].map((a) => f2(act(a))).join(' / ')} · Torbeteiligungen ${[n, ti, ha, bo].map((a) => f2(ga(a))).join(' / ')} · Note ${[n, ti, ha, bo].map((a) => f2(per(a, 'grade'))).join(' / ')} · Zweikämpfe gewonnen ${[n, ti, ha, bo].map((a) => (w(a) * 100).toFixed(1)).join(' / ')} % · Energie zur Pause ${[n, ti, ha, bo].map((a) => per(a, 'energy').toFixed(1)).join(' / ')} · Energie des Bewachers zur Pause ${[n, ti, ha, bo].map((a) => per(a, 'tackles').toFixed(1)).join(' / ')} · unsere Fouls ${[n, ti, ha, bo].map((a) => f2(a.teamFouls / N)).join(' / ')} · Karten ${[n, ti, ha, bo].map((a) => f2(a.teamCards / N)).join(' / ')} · Verletzungen je 100 Spiele ${[n, ti, ha, bo].map((a) => (per(a, 'inj') * 100).toFixed(1)).join(' / ')} · Gegentore ${[n, ti, ha, bo].map((a) => f2(a.oppGoals / N)).join(' / ')}`);
  check(act(ti) < act(n) * 0.9 && ga(ti) < ga(n) && per(ti, 'grade') < per(n, 'grade') && per(ti, 'tackles') < per(n, 'tackles'), 'Eng decken: weniger Ballaktionen und Torbeteiligungen, schlechtere Note; der Bewacher wird schneller müde');
  check(w(ha) < w(n) && per(ha, 'energy') < per(n, 'energy') && ha.teamFouls > n.teamFouls && ha.teamCards >= n.teamCards, 'Hart angehen: er verliert mehr Zweikämpfe und Energie, wir foulen mehr');
  check(act(bo) < act(n) * 0.9 && w(bo) < w(n) && bo.teamFouls > n.teamFouls, 'Beides: kombiniert');
  check(per(ha, 'inj') + per(bo, 'inj') >= per(n, 'inj') * 1.6 && per(ha, 'inj') + per(bo, 'inj') < per(n, 'inj') * 6 + 0.02, 'Hart angehen: Verletzungsrisiko höher, aber im Rahmen (wenige Fälle – Faktor in der Engine 1,2, dazu die fehlende Energie)');
}
{
  // Torwart
  const n = b(gk), lo = run(withI(gk.id, { pa: -1 }), gk.id), hi = run(withI(gk.id, { pa: 1 }), gk.id);
  check(per(lo, 'passes') < per(n, 'passes') && per(n, 'passes') < per(hi, 'passes'), `Torwart Passspiel: lange Bälle je Spiel sicher ${f2(per(lo, 'passes'))} < gemischt ${f2(per(n, 'passes'))} < riskant ${f2(per(hi, 'passes'))}`);
  check(run(withI(gk.id, { po: 1 }), gk.id).fp === n.fp, 'Torwart „Mitspielen“ ist 1975 gesperrt und bleibt ohne Wirkung');
  check(run(withI(gk.id, { po: -1 }), gk.id).fp !== n.fp, 'Torwart „Auf der Linie“ wirkt');
}

// --- 5) Zuordnung, Kennzahlen, Fokus-Ablauf --------------------------------------------------
{
  const xi = slots.map((s) => ({ id: s.id, pos: s.position, p: P[base.lineupMap?.[s.id] ?? ''] })).filter((x) => !!x.p);
  const mk = focusMarker('MS', xi);
  check(!!mk && ['IV', 'LIB', 'DM'].includes(mk.pos) && focusMarker('TW', xi) === null, `Bewacher für einen Mittelstürmer: ${mk?.p.lastName} (${mk?.pos}); Torwart lässt sich nicht bewachen`);
  check(directOpponent('IV', xi)?.pos === (xi.some((x) => x.pos === 'MS') ? 'MS' : xi.some((x) => x.pos === 'HS') ? 'HS' : 'OM'), 'direkter Gegenspieler eines Innenverteidigers ist die Spitze');
  const opp = opps[0], star = stars.get(opp.id)!;
  const t: Tactics = { ...base, oppFocus: { playerId: star, mode: 'tight' } };
  const link = focusLink(t, opp, P);
  check(!!link && link.targetId === star && !!xi.find((x) => x.id === link.markerSlot), `Zuordnung für die Zeichnung: ${P[star].lastName} ← ${link ? P[link.markerId].lastName : '?'}`);
  check(validOppFocus(t.oppFocus, opp.playerIds, P) && !validOppFocus(t.oppFocus, opps[1].playerIds, P) && focusLink(t, opps[1], P) === null, 'Fokus gilt nur, wenn der Spieler im Kader des Gegners steht');
  const f0 = lineupFacts(base, P, YEAR), f1 = lineupFacts({ ...base, pressing: 70, tempo: 70, effort: 70 }, P, YEAR), f2x = lineupFacts(withI(zm.id, { pr: 1 }), P, YEAR);
  check(f0.n === 11 && f0.passing > 30 && f0.passing < 99 && f0.pace > 30 && f0.energy > 50 && f0.energyLoss > 20 && f0.energyLoss < 60 && f0.lines.length === 11, `Kennzahlen: Passspiel ${f0.passing} · Energie ${f0.energy} · Tempo ${f0.pace} · Energieverlust ${f0.energyLoss} · erste müde ab ${f0.firstTired?.minute ?? '–'}. Min. (Schwelle ${TIRED_LINE})`);
  check(f1.energyLoss > f0.energyLoss && (f1.firstTired?.minute ?? 99) <= (f0.firstTired?.minute ?? 99) && f2x.energyLoss > f0.energyLoss, `mehr Einsatz/Pressing/Tempo und „Mehr anlaufen“ kosten mehr Energie (${f0.energyLoss} → ${f1.energyLoss} bzw. ${f2x.energyLoss})`);
  // Abgleich mit der Engine: Ø Energieverlust der Feldspieler, die 90 Minuten spielen
  let loss = 0, cnt = 0;
  for (let i = 0; i < 60; i++) {
    const sim = new MatchSim({ ...me, tactics: base, cohesion: undefined }, opps[i % opps.length], P, { year: YEAR, seed: 50 + i, humanClubIds: [me.id], weather: 'bewoelkt' });
    sim.runToEnd();
    for (const m of sim.home.players) if (m.started && m.onPitch && m.group !== 'GK' && !m.injured && sim.home.mentality === 0) { const l = f0.lines.find((x) => x.id === m.id); if (l) { loss += (l.start - m.energy) - l.loss; cnt++; } }
  }
  check(cnt > 100 && Math.abs(loss / cnt) < 2.5, `Kennzahl passt zur Engine: Abweichung des Energieverlusts im Schnitt ${(loss / cnt).toFixed(2)} Punkte`);
}
{
  // Fokus wird nach dem Spiel geleert; Laden räumt ungültige Angaben auf
  const opp = opps[0], star = stars.get(opp.id)!;
  const keep = me.tactics;
  me.tactics = { ...keep, oppFocus: { playerId: star, mode: 'both' }, playerInstr: { [zm.id]: { pa: 1, xx: 1 } as PlayerInstr, weg: { pa: 5 as 1 } } };
  prepareLoadedGame(g);
  check(!!me.tactics.oppFocus && me.tactics.playerInstr?.[zm.id]?.pa === 1 && !('xx' in (me.tactics.playerInstr?.[zm.id] ?? {})) && me.tactics.playerInstr?.weg?.pa === 1, 'Laden: gültige Angaben bleiben, unbekannte Schlüssel fallen weg, Werte auf −1/0/1');
  me.tactics.oppFocus = { playerId: 'gibt-es-nicht', mode: 'both' };
  prepareLoadedGame(g);
  check(!me.tactics.oppFocus, 'Laden: Fokus auf einen unbekannten Spieler wird geleert');
  // nach dem Spiel ist der Fokus weg (nur beim eigenen Verein, der mit gespeicherter Aufstellung spielt)
  me.tactics = { ...keep, oppFocus: { playerId: star, mode: 'tight' } };
  const sim = new MatchSim(me, opp, P, { year: YEAR, seed: 5, humanClubIds: [me.id] });
  const linked = sim.away.players.find((m) => m.id === star)?.mkBy;
  sim.runToEnd();
  finishMatch(sim, {});
  check(!!linked && !me.tactics.oppFocus, `Fokus gilt für ein Spiel: Bewacher ${linked?.p.lastName ?? '–'}, danach geleert`);
  me.tactics = keep;
}
console.log(fails ? `\n${fails} Prüfung(en) fehlgeschlagen` : '\nAlle Prüfungen bestanden');
process.exit(fails ? 1 : 0);
