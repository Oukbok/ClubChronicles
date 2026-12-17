// Funktionstest Fans & Rivalitäten (engine/rivalry.ts, engine/fanScene.ts, game/rivalryGame.ts):
// Hitze/Abkühlen, Fanszene je Epoche und Land, Namen ohne echte Gruppen, Finale → Rivalität,
// Idol zum Rivalen → Stimmung + Erzfeind, Abschied, Wirkung auf Spielerwünsche, eine Saison im Tageslauf.
//   node scripts/run-ts.mjs tests/fans-test.ts
import { createNewGame } from '../src/game/newGame';
import { processDay, type DayUi } from '../src/game/day';
import { findOwnMatchDue, quickSimOwnMatch } from '../src/game/ownMatch';
import { ensureEnvironment } from '../src/game/environmentGame';
import { archFoes, ensureFanState, fansDaily, fansSeasonChange, favKindOf, favReasons, isRivalOfMine, rivalViews, rivalWeight } from '../src/game/rivalryGame';
import { rivalsOf } from '../src/game/playerWishesGame';
import { addFeudEvent, coolFeuds, feudLevel, type Feud } from '../src/engine/rivalry';
import { eraWeights, groupName, initFanScene, sceneMood, sceneRisk, stepScene } from '../src/engine/fanScene';
import type { Game } from '../src/game/state';
import { personaOf } from '../src/engine/persona';
import type { CupState } from '../src/types';
import { clubMgmt } from '../src/game/clubMgmt';
import { personOf } from '../src/game/person';

let fails = 0;
const ok = (c: unknown, label: string) => { console.log(`${c ? 'OK  ' : 'FEHL'} ${label}`); if (!c) fails++; };
let seed = 1975;
Math.random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

// --- 1) Hitze ------------------------------------------------------------------
{
  const fs: Feud[] = [];
  const a = addFeudEvent(fs, 'x', { date: '1980-05-01', reason: 'finaleVerloren', text: 'Finale' });
  ok(a.feud.heat >= 30 && a.feud.heat < 40, `Verlorenes Finale: Hitze ${a.feud.heat} (Spannung, noch kein Derby)`);
  const b = addFeudEvent(fs, 'x', { date: '1981-05-01', reason: 'finaleVerloren', text: 'Finale 2' });
  ok(b.feud.heat >= 55 && b.levelUp, `Zweites verlorenes Finale: Hitze ${b.feud.heat}, Stufe ${feudLevel(b.feud.heat)}`);
  for (let i = 0; i < 6; i++) addFeudEvent(fs, 'x', { date: '1982-05-01', reason: 'idolWechsel', text: 'Idol' });
  ok(fs[0].heat <= 100 && fs[0].heat >= 85, `Sättigung: Hitze ${fs[0].heat} ≤ 100`);
  ok(fs[0].events.length <= 8, 'höchstens 8 Anlässe gespeichert');
  let cooled = fs;
  for (let s = 0; s < 12; s++) cooled = coolFeuds(cooled, `${1990 + s}-07-01`);
  ok(cooled[0]?.heat === 20, `Großer Erzfeind kühlt nie ganz ab (Sockel 20, ist ${cooled[0]?.heat})`);
  const small: Feud[] = [];
  addFeudEvent(small, 'y', { date: '1980-01-01', reason: 'klatsche', text: '0:5' });
  ok(coolFeuds(coolFeuds(small, '1981-07-01'), '1982-07-01').length === 0, 'Kleine Spannung ist nach zwei Saisons vergessen');
}

// --- 2) Fanszene je Epoche/Land ------------------------------------------------
{
  const w75 = eraWeights(1975, 'ger'), w88 = eraWeights(1988, 'ger'), w05 = eraWeights(2005, 'ger'), w25 = eraWeights(2025, 'ger');
  ok(w75.ultras === 0 && w75.hools === 0 && w75.familie === 0 && w75.online === 0, 'Deutschland 1975: nur Fanclubs');
  ok(w88.hools >= 0.15 && w88.ultras === 0, `Deutschland 1988: Hooligans ${w88.hools}, keine Ultras`);
  ok(w05.ultras > 0.2 && w05.familie > 0, `Deutschland 2005: Ultras ${w05.ultras.toFixed(2)}, Familien ${w05.familie.toFixed(2)}`);
  ok(w25.online > 0.15 && w25.hools < 0.05, `Deutschland 2025: Online ${w25.online.toFixed(2)}, Hooligans ${w25.hools}`);
  ok(eraWeights(1975, 'ita').ultras > 0, 'Italien 1975: Ultras schon da');
  ok(eraWeights(2000, 'eng').ultras === 0, 'England 2000: keine Ultras');
  const names = new Set<string>();
  for (const k of ['fanclub', 'hools', 'ultras', 'familie', 'online'] as const) for (let i = 0; i < 40; i++) names.add(groupName(k, 'Frankfurt', 'Frankfurt Rot', 1990 + i, `s${i}`));
  const banned = /Ultras Frankfurt|Commando|Schickeria|Yellow Wall|Boys|Inferno|Harlekins|Desperados/i;
  ok(![...names].some((n) => banned.test(n)), `Gruppennamen erfunden (${names.size} verschiedene, z. B. ${[...names].slice(0, 3).join(' / ')})`);
  const sc = initFanScene(2010, 'ger', 'Frankfurt', 'Frankfurt Rot', 50, 'fra');
  ok(Math.abs(sc.groups.reduce((a, x) => a + x.share, 0) - 1) < 0.01, `Szene 2010: ${sc.groups.map((x) => `${x.kind} ${Math.round(x.share * 100)} %`).join(', ')}`);
  const base = { year: 2010, fanMood: 50, ppg: 1.5, rivalry: 0, standRatio: 1, priceRatio: 1, tradition: 60, icons: 0, investor: false, naming: false, incidents: 0, comfort: 0 };
  const angry = structuredClone(sc);
  for (let i = 0; i < 6; i++) stepScene(angry, { ...base, standRatio: 1.8, investor: true, naming: true });
  const ul = angry.groups.find((x) => x.kind === 'ultras')!;
  ok(ul.mood < 30, `Teure Stehplätze + Investor + Namensrechte: Ultras ${ul.mood}`);
  ok(sceneMood(angry, 50) < 0, `… ziehen die Stimmung runter (${sceneMood(angry, 50).toFixed(1)})`);
  const h88 = initFanScene(1988, 'ger', 'Frankfurt', 'Frankfurt Rot', 30, 'fra');
  stepScene(h88, { ...base, year: 1988, fanMood: 30, rivalry: -1 });
  ok(sceneRisk(h88) > 1.15, `1988, schlechte Laune: Risiko Ausschreitungen × ${sceneRisk(h88).toFixed(2)}`);
}

// --- 3) Spiel: Finale, Idol zum Rivalen, Abschied, Spielerwünsche --------------
const mk = (): Game => createNewGame({
  managedClubId: 'fra',
  manager: { name: 'Test', nationality: 'GER', birthYear: 1940, style: 'balanced', background: 'newcomer' } as any,
  difficulty: 'normal' as any, realisticSquads: true, injuriesEnabled: true, speedMs: 300,
});
{
  const g = mk();
  const env = ensureEnvironment(g);
  const st = ensureFanState(g, env);
  ok(st.scene.groups.length === 1 && st.scene.groups[0].kind === 'fanclub', `Neues Spiel 1975: Szene = ${st.scene.groups.map((x) => x.name).join(', ')}`);
  ok(env.rivals.includes('off'), `Fester Derbygegner Offenbach (${env.rivals.join(', ')})`);
  const foe = Object.keys(g.clubs).find((id) => id !== 'fra' && !env.rivals.includes(id) && !g.clubs[id].guest && g.clubs[id].playerIds.length > 15)!;
  ok(!isRivalOfMine(g, foe), `${g.clubs[foe].name}: anfangs kein Rivale`);

  // Verlorenes Pokalfinale (zwei Mal) → Rivalität
  const cup = g.cup as CupState;
  const fake = (n: number) => ({ id: `t-final-${n}`, round: 0, homeClubId: 'fra', awayClubId: foe, date: g.calendar.currentDate, played: true, involvesPlayerClub: true, match: null, homeGoals: 1, awayGoals: 2, decision: 'regular', penalties: null, winnerClubId: foe } as any);
  const saved = cup.rounds;
  cup.rounds = [{ ...(saved[0] ?? {}), index: 0, name: 'Finale', ties: [fake(1)] } as any];
  const d0 = g.calendar.currentDate;
  env.fanScan = '1975-01-01';
  fansDaily(g, d0);
  ok(rivalViews(g).some((r) => r.clubId === foe && !r.derby), `Finale verloren → ${g.clubs[foe].name} in der Rivalitätenliste (Hitze ${env.feuds!.find((f) => f.clubId === foe)?.heat})`);
  fansDaily(g, d0);
  ok(env.feuds!.find((f) => f.clubId === foe)!.events.length === 1, 'Dieselbe Begegnung zählt nur einmal');
  cup.rounds = [{ ...(saved[0] ?? {}), index: 0, name: 'Finale', ties: [fake(2)] } as any];
  env.fanScan = '1975-01-01';
  fansDaily(g, d0);
  ok(isRivalOfMine(g, foe) && rivalWeight(g, foe) > 0.5, `Zweites verlorenes Finale → zählt wie ein Derby (Gewicht ${rivalWeight(g, foe).toFixed(2)})`);
  cup.rounds = saved;

  // Identifikationsfigur wechselt zum Rivalen
  const me = g.clubs.fra;
  // Kein Kapitän: der Kapitän ist schon deshalb Liebling (favReasons)
  const p = g.players[me.playerIds.find((id) => id !== me.tactics?.captainId)!];
  personaOf(p).loyalitaet = 90;
  p.history = { ...(p.history ?? {}), stations: Array.from({ length: 9 }, (_, i) => ({ season: `${1940 + i}/${41 + i}`, clubId: 'fra', clubName: me.name, appearances: 30, goals: 3, assists: 2, averageRating: 5.2 })) };
  ok(favKindOf(p, g) === null, `${p.fullName}: 9 Jahre, 270 Spiele, aber Durchschnitt → kein Liebling (${favReasons(p, g).join(", ")})`);
  for (const s of p.history.stations!) s.averageRating = 6.1;
  ok(favKindOf(p, g) === 'icon', `${p.fullName} mit starken Leistungen ist Identifikationsfigur`);
  env.favs = undefined; ensureFanState(g, env);
  ok(env.favs!.some((f) => f.id === p.id), 'Lieblinge im Kader erfasst');
  const moodBefore = env.fanMood = 60;
  me.playerIds = me.playerIds.filter((x) => x !== p.id);
  p.clubId = foe; g.clubs[foe].playerIds.push(p.id);
  const d1 = '1975-08-02';
  fansDaily(g, d1);
  ok(env.fanMood <= moodBefore - 10, `Idol zum Rivalen: Stimmung ${moodBefore} → ${Math.round(env.fanMood)}`);
  ok(archFoes(g).includes(foe), `${g.clubs[foe].name} ist jetzt Erzfeind (Hitze ${env.feuds!.find((f) => f.clubId === foe)?.heat})`);
  ok(personOf(g).messages.some((m) => /Verrat/.test(m.subject)), 'Nachricht „Verrat!“');
  ok(rivalsOf(g, 'fra')[0] === foe && rivalsOf(g, foe)[0] === 'fra', 'Spielerwünsche: Erzfeind gilt in beide Richtungen als Erzrivale');

  // Saisonwechsel: Szene wandelt sich, Rivalitäten kühlen ab
  const heat = env.feuds!.find((f) => f.clubId === foe)!.heat;
  g.calendar.currentDate = '1994-06-29';
  fansSeasonChange(g, '1993/94', '1994-06-29');
  ok((env.feuds!.find((f) => f.clubId === foe)?.heat ?? 0) < heat, 'Rivalität kühlt in einer Saison ohne Anlass ab');
  ok(env.scene!.groups.some((x) => x.kind === 'hools'), `Saisonwechsel 1994: neue Gruppen (${env.scene!.groups.map((x) => x.name).join(', ')})`);
}

// --- 4) Eine Saison im Tageslauf (kein Absturz, Szene/Rivalitäten gepflegt) -----
{
  const g = mk();
  const ui: DayUi = { onOwnMatch: () => {}, onRatingCeremony: () => {}, onSeasonEnd: () => {}, onOwnMatchDue: () => {}, onCupDraw: () => false, onCampEnd: () => true, onTransferWindow: () => true, onIndoorShow: () => false };
  let n = 0;
  while (g.calendar.currentDate < '1976-06-20' && n++ < 420) {
    if (!processDay(g, ui)) { const due = findOwnMatchDue(g); if (due) { quickSimOwnMatch(g, due); processDay(g, ui); } }
  }
  const env = clubMgmt(g).environment!;
  ok(!!env.scene && !!env.feuds && env.fanScan! >= '1976-06-01', `Saison durch (${n} Tage), Abgleich zuletzt ${env.fanScan}`);
  console.log(`     Rivalitäten: ${rivalViews(g).map((r) => `${r.name} ${r.heat}${r.derby ? ' (Derby)' : ''}`).join(', ') || '–'}`);
  console.log(`     Szene: ${env.scene!.groups.map((x) => `${x.name} ${Math.round(x.share * 100)} % Laune ${x.mood}`).join(' | ')}`);
}

console.log(fails ? `\n${fails} Fehler` : '\nAlles OK');
process.exit(fails ? 1 : 0);
