// =============================================================================
// Ereignisse der Auf- und Abwertungsrunde (Wunsch Pascal 12/2026)
// -----------------------------------------------------------------------------
// Die Runde verändert Werte NUR noch über Ereignisse – das Training wirkt jede Woche
// (engine/attrTraining.ts). 30 Ereignisse, jedes mit einer Chance aus der echten Leistung
// seit der letzten Runde; je Spieler und Runde höchstens zwei. Jeder Wert des Spiels kann
// durch mindestens ein Ereignis steigen und durch mindestens eines sinken.
// =============================================================================
import type { AttributeKey, Club, Player, PlayerStats } from '../types';
import { EXT, POSITION_GROUPS } from '../types';
import { weightsFor } from './positions';
import { attrCap } from './attrCaps';

import { decSep } from '../i18n';
export type EventKey =
  | 'knoten' | 'spaetzuender' | 'schub' | 'starkeSaison' | 'selbstzweifel' | 'torjaeger' | 'ladehemmung' | 'vorlagen' | 'ideenlos'
  | 'dribbler' | 'ballverluste' | 'zweikampf' | 'ueberlaufen' | 'gezuegelt' | 'luftduelle' | 'weisseWeste' | 'patzer'
  | 'elferheld' | 'elfertrauma' | 'standards' | 'standardsWeg' | 'kapitaen' | 'mitspielTw' | 'unsicherTw' | 'debuet'
  | 'derbyheld' | 'suendenbock' | 'dauerlaeufer' | 'ueberlastung' | 'verletzungsfolgen' | 'bankfrust' | 'juwel'
  | 'turnierheld' | 'turnierfrust';

/** Eingetretenes Ereignis mit Wirkung (Werte vorher/Änderung). */
export interface RatingEvent { key: EventKey; name: string; good: boolean; chance: number; why: string; fx: [AttributeKey, number, number][] }

/** Leistung seit der letzten Runde. */
export interface Period {
  apps: number; starts: number; min: number; goals: number; assists: number; yellow: number; red: number; clean: number;
  pmissed: number; rated: number; avg: number; shots: number; passes: number; passesOk: number; duels: number; duelsWon: number;
  ext: number[];
  /** Pflichtspiele des Vereins im Zeitraum (höchste Einsatzzahl im Kader). */
  games: number;
  capsBefore: number; capsNow: number;
  /** Schwere Verletzungen im Zeitraum (Tage). */
  injuryDays: number[];
  wasFk: boolean; wasCorner: boolean; isFk: boolean; isCorner: boolean; captain: boolean;
  /** Anteil Kraft/Tempo am Trainingsreiz der Vorwoche (0–1). */
  physShare: number;
  /** Tabellenplatz-Anteil (0 oben … 1 unten), für Sündenbock. */
  tableLow: number;
  /** Runde: 'winter' (Hinrunde), 'season' (Saisonende), 'wm' (Turnier). */
  round: 'winter' | 'season' | 'wm';
  /** Turnier (WM-Runde): Einsätze und Tore. */
  tApps?: number; tGoals?: number; tRes?: string;
}

const STAT_KEYS = ['appearances', 'starts', 'minutesPlayed', 'goals', 'assists', 'yellowCards', 'redCards', 'cleanSheets', 'penaltiesMissed', 'ratedMatches', 'ratingSum'] as const;

/** Zählerstand für den nächsten Zeitraum (in `development.evSnap`). */
export function snapshotOf(p: Player, club: Club | undefined, seasonY: number): Record<string, number> {
  const s = p.seasonStats;
  const o: Record<string, number> = { y: seasonY };
  for (const k of STAT_KEYS) o[k] = (s as unknown as Record<string, number>)[k] ?? 0;
  (s.detail ?? []).forEach((v, i) => { o[`d${i}`] = v; });
  (s.ext ?? []).forEach((v, i) => { o[`e${i}`] = v; });
  o.caps = p.intl?.caps ?? 0;
  o.inj = p.history?.injuries?.length ?? 0;
  o.fk = club?.tactics?.freeKickTakerId === p.id ? 1 : 0;
  o.co = club?.tactics?.cornerTakerId === p.id ? 1 : 0;
  return o;
}

/** Leistung seit dem letzten Zählerstand (neue Saison → ab null). */
export function periodOf(p: Player, club: Club | undefined, seasonY: number, round: Period['round'], games: number, tableLow: number): Period {
  const snap0 = p.development.evSnap;
  const snap = snap0 && snap0.y === seasonY ? snap0 : undefined;
  const s: PlayerStats = p.seasonStats;
  const sv = (k: string, v: number) => v - (snap?.[k] ?? 0);
  const g = (k: (typeof STAT_KEYS)[number]) => sv(k, (s as unknown as Record<string, number>)[k] ?? 0);
  const det = (i: number) => sv(`d${i}`, s.detail?.[i] ?? 0);
  const ext = Array.from({ length: 25 }, (_, i) => sv(`e${i}`, s.ext?.[i] ?? 0));
  const rated = g('ratedMatches');
  const sum = g('ratingSum');
  const injStart = snap0?.inj ?? 0;
  const injList = (p.history?.injuries ?? []).slice(snap0 ? injStart : -3).filter((i) => i.days >= 60).map((i) => i.days);
  const r = p.development.tP ?? {};
  const tot = Object.values(r).reduce((a, x) => a + (x ?? 0), 0);
  const phys = (['speed', 'acceleration', 'agility', 'balance', 'strength', 'jumping', 'stamina'] as AttributeKey[]).reduce((a, k) => a + (r[k] ?? 0), 0);
  return {
    apps: g('appearances'), starts: g('starts'), min: g('minutesPlayed'), goals: g('goals'), assists: g('assists'),
    yellow: g('yellowCards'), red: g('redCards'), clean: g('cleanSheets'), pmissed: g('penaltiesMissed'),
    rated, avg: rated > 0 ? sum / rated : 0,
    shots: det(0), passes: det(2), passesOk: det(3), duels: det(4), duelsWon: det(5), ext,
    games: Math.max(1, games), capsBefore: snap0?.caps ?? (p.intl?.caps ?? 0), capsNow: p.intl?.caps ?? 0,
    injuryDays: injList,
    wasFk: !!snap?.fk, wasCorner: !!snap?.co,
    isFk: club?.tactics?.freeKickTakerId === p.id, isCorner: club?.tactics?.cornerTakerId === p.id,
    captain: club?.tactics?.captainId === p.id,
    physShare: tot > 0 ? phys / tot : 0.3, tableLow, round,
  };
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const ATT = new Set(['MS', 'HS', 'LA', 'RA']);
const WIDE_MID = new Set(['ZM', 'OM', 'LM', 'RM', 'LA', 'RA', 'HS']);
const fmt1 = (v: number) => v.toFixed(1).replace('.', decSep());

interface Cand { key: EventKey; name: string; good: boolean; chance: number; why: string; fx: (AttributeKey | [AttributeKey, number])[]; pot?: number }

/** Kandidaten eines Spielers (noch nicht gewürfelt). */
export function candidates(p: Player, s: Period, truePot: number): Cand[] {
  const out: Cand[] = [];
  const grp = POSITION_GROUPS[p.naturalPosition];
  const gk = grp === 'GK';
  const age = p.age;
  const half = s.round === 'winter' ? 0.5 : 1;
  const share = s.min / Math.max(90, s.games * 90);
  const w = weightsFor(p.naturalPosition) as Partial<Record<AttributeKey, number>>;
  const keys = (Object.keys(w) as AttributeKey[]).filter((k) => (w[k] ?? 0) >= 2 && k !== 'experience' && k !== 'fitness');
  const weakest = [...keys].sort((a, b) => (p.attributes[a] ?? 0) - (p.attributes[b] ?? 0));
  const add = (c: Cand) => { if (c.chance > 0.005) out.push({ ...c, chance: clamp(c.chance, 0, 0.75) }); };
  const e = s.ext;

  if (s.round === 'wm') {
    if (s.capsBefore === 0 && s.capsNow > 0) add({ key: 'debuet', name: 'Länderspieldebüt bei der WM', good: true, chance: 0.6, why: 'Sein erstes Länderspiel bei einer Weltmeisterschaft.', fx: ['composure', weakest[0] ?? 'decisions'] });
    const ta = s.tApps ?? 0, tg = s.tGoals ?? 0;
    if (ta >= 3) add({ key: 'turnierheld', name: 'Turnierheld', good: true, chance: 0.1 + tg * 0.12 + (ta >= 6 ? 0.15 : 0), why: `${ta} Einsätze und ${tg} Tore bei der WM${s.tRes ? `, ${s.tRes}` : ''}.`, fx: ['composure', tg >= 2 ? 'shooting' : (weakest[0] ?? 'decisions')] });
    if (ta >= 2 && tg === 0 && (s.tRes ?? '').includes('Vorrunde')) add({ key: 'turnierfrust', name: 'Enttäuschendes Turnier', good: false, chance: 0.25, why: `Früh ausgeschieden${s.tRes ? ` (${s.tRes})` : ''}, ohne eigenes Tor.`, fx: ['composure', 'decisions'] });
    return out;
  }

  // 1 Knoten platzt / Spätzünder
  const gap = truePot - p.overall;
  if (age <= 24 && gap >= 8 && s.apps >= 4) {
    add({ key: 'knoten', name: 'Der Knoten ist geplatzt', good: true,
      chance: Math.min(0.6, (gap - 6) * 0.03 * Math.min(1, s.min / (1100 * half)) * (s.avg >= 6.5 ? 1.5 : 1)) * (half < 1 ? 0.6 : 1),
      why: `${age} Jahre, sein Talent liegt deutlich über seiner Stärke, ${share >= 0.6 ? 'Stammspieler' : `${s.apps} Einsätze`}${s.rated >= 5 ? ` mit Notenschnitt ${fmt1(s.avg)}` : ''}.`,
      fx: [[weakest[0], gap >= 12 ? 2 : 1], weakest[1], weakest[2]].filter(Boolean) as Cand['fx'] });
  }
  if (s.round === 'season' && age >= 24 && age <= 27 && (p.development.ambition ?? 50) >= 80) {
    add({ key: 'spaetzuender', name: 'Spätzünder', good: true, chance: 0.04, why: `${age} Jahre und großer Ehrgeiz: Er legt noch einmal zu.`, fx: [weakest[0], weakest[1], weakest[2]].filter(Boolean) as AttributeKey[], pot: 3 });
  }
  // 2 Körperlicher Schub
  if (age >= 17 && age <= 21) {
    const pool = (['speed', 'acceleration', 'strength', 'jumping', 'agility', 'balance'] as AttributeKey[]).sort((a, b) => (p.attributes[a] ?? 0) - (p.attributes[b] ?? 0));
    add({ key: 'schub', name: 'Körperlicher Schub', good: true, chance: (0.05 + s.physShare * 0.25) * half * (age <= 19 ? 1.3 : 1),
      why: `${age} Jahre, ${s.physShare >= 0.35 ? 'viel Athletik im Trainingsplan' : 'der Körper wächst noch'}.`, fx: [pool[0], pool[1]] });
  }
  // 3/4 Starke Saison / Selbstzweifel
  if (s.rated >= 8 * half && s.avg >= 6.8) add({ key: 'starkeSaison', name: s.round === 'winter' ? 'Starke Hinrunde' : 'Starke Saison', good: true, chance: 0.2 + (s.avg - 6.8) * 0.4, why: `Notenschnitt ${fmt1(s.avg)} in ${s.rated} Spielen.`, fx: ['composure', 'decisions'] });
  if (s.rated >= 6 * half && s.avg > 0 && s.avg < 5.0) add({ key: 'selbstzweifel', name: 'Selbstzweifel', good: false, chance: 0.15 + (5 - s.avg) * 0.3, why: `Notenschnitt nur ${fmt1(s.avg)} in ${s.rated} Spielen.`, fx: ['composure', 'decisions'] });
  // 5/6 Torjäger / Ladehemmung (Art der Tore)
  const foot = e[EXT.goalFoot] ?? 0, dist = e[EXT.goalDist] ?? 0, head = e[EXT.goalHead] ?? 0;
  if (s.goals >= 5 * half) {
    const kind = head > foot && head >= dist ? 'head' : dist > foot ? 'dist' : 'foot';
    const fx: AttributeKey[] = kind === 'head' ? ['heading', 'jumping'] : kind === 'dist' ? ['longShots', 'shotPower'] : ['shooting', 'shotPower'];
    if (s.goals >= 10 * half) fx.splice(1, 1, 'offTheBall');
    add({ key: 'torjaeger', name: 'Torjäger', good: true, chance: Math.min(0.6, s.goals / half * 0.035), why: `${s.goals} Tore${foot + dist + head ? `, davon ${[foot ? `${foot} mit dem Fuß im Strafraum` : '', dist ? `${dist} aus der Distanz` : '', head ? `${head} per Kopf` : ''].filter(Boolean).join(', ')}` : ''}.`, fx });
  }
  if (s.shots >= 25 * half && s.goals / Math.max(1, s.shots) < 0.07 && (ATT.has(p.naturalPosition))) {
    add({ key: 'ladehemmung', name: 'Ladehemmung', good: false, chance: 0.3, why: `${s.shots} Schüsse, nur ${s.goals} ${s.goals === 1 ? 'Tor' : 'Tore'}.`, fx: [head > foot ? 'heading' : 'shooting', 'offTheBall'] });
  }
  // 7/8 Vorlagengeber / Ideenlos
  const aPass = e[EXT.astPass] ?? 0, aCross = e[EXT.astCross] ?? 0, aLong = e[EXT.astLong] ?? 0, aSet = e[EXT.astSet] ?? 0;
  if (s.assists >= 5 * half) {
    const top = Math.max(aPass, aCross, aLong);
    const fx: AttributeKey[] = top === 0 || top === aPass ? ['passing', 'vision'] : top === aCross ? ['crossing', 'vision'] : ['longPassing', 'vision'];
    add({ key: 'vorlagen', name: 'Vorlagengeber', good: true, chance: Math.min(0.55, s.assists / half * 0.04), why: `${s.assists} Vorlagen${aCross ? `, ${aCross} davon per Flanke` : aLong ? `, ${aLong} mit langem Ball` : ''}.`, fx });
  }
  if (WIDE_MID.has(p.naturalPosition) && s.apps >= 12 * half && s.assists === 0 && (e[EXT.keyPasses] ?? 0) < s.apps) {
    add({ key: 'ideenlos', name: 'Ideenlos', good: false, chance: 0.25, why: `${s.apps} Einsätze ohne eine Vorlage.`, fx: ['vision', (e[EXT.crosses] ?? 0) > s.passes / 10 ? 'crossing' : 'passing'] });
  }
  // 9/10 Dribbelkünstler / Ballverluste
  const dOk = e[EXT.dribblesOk] ?? 0, dTry = e[EXT.dribbles] ?? 0;
  if (dOk >= 25 * half && dOk / Math.max(1, dTry) >= 0.55) add({ key: 'dribbler', name: 'Dribbelkünstler', good: true, chance: Math.min(0.5, dOk / half * 0.01), why: `${dOk} gelungene Dribblings bei ${dTry} Versuchen.`, fx: ['dribbling', p.attributes.flair < p.attributes.ballControl ? 'flair' : 'ballControl'] });
  const passAcc = s.passesOk / Math.max(1, s.passes);
  if (!gk && ((s.passes >= 250 * half && passAcc < 0.68) || (dTry >= 30 * half && dOk / dTry < 0.38))) {
    add({ key: 'ballverluste', name: 'Viele Ballverluste', good: false, chance: 0.3, why: passAcc < 0.68 && s.passes >= 250 * half ? `Nur ${Math.round(passAcc * 100)} % angekommene Pässe.` : `${dTry - dOk} verlorene Dribblings.`, fx: passAcc < 0.68 ? ['firstTouch', 'ballControl'] : ['dribbling', 'technique'] });
  }
  // 11/12/14 Zweikampf, überlaufen, Luftduelle
  const aer = e[EXT.aerials] ?? 0, aerW = e[EXT.aerialsWon] ?? 0;
  const duelRate = s.duelsWon / Math.max(1, s.duels);
  if (!gk && s.duelsWon >= 60 * half && duelRate >= 0.57) {
    const air = aer >= 20 * half && aerW / aer >= 0.6;
    add({ key: 'zweikampf', name: 'Zweikampfmonster', good: true, chance: Math.min(0.5, 0.15 + (duelRate - 0.57) * 2), why: `${s.duelsWon} gewonnene Zweikämpfe (${Math.round(duelRate * 100)} %)${air ? `, ${aerW} Kopfballduelle gewonnen` : ''}.`, fx: air ? ['heading', 'tackling'] : [p.attributes.tackling <= p.attributes.interceptions ? 'tackling' : 'interceptions', p.attributes.strength < p.attributes.aggression ? 'strength' : 'aggression'] });
  }
  if (grp === 'DEF' && s.apps >= 8 * half && duelRate < 0.46 && (e[EXT.conceded] ?? 0) / Math.max(1, s.apps) >= 1.6) {
    add({ key: 'ueberlaufen', name: 'Oft überlaufen', good: false, chance: 0.3, why: `Nur ${Math.round(duelRate * 100)} % gewonnene Zweikämpfe, ${e[EXT.conceded]} Gegentore in seinen Spielen.`, fx: ['marking', p.attributes.positioning > p.attributes.interceptions ? 'positioning' : 'interceptions'] });
  }
  if (!gk && aer >= 20 * half && aerW / aer < 0.35) add({ key: 'luftduelle', name: 'Luftduelle verloren', good: false, chance: 0.3, why: `Nur ${aerW} von ${aer} Kopfballduellen gewonnen.`, fx: ['heading', 'jumping'] });
  // 13 Gezügelt
  if (s.red >= 1 || s.yellow >= 8 * half) add({ key: 'gezuegelt', name: 'Gezügelt', good: false, chance: s.red >= 1 ? 0.35 : 0.25, why: s.red >= 1 ? `${s.red === 1 ? 'Rote Karte' : `${s.red} Rote Karten`} und lange gesperrt.` : `${s.yellow} Gelbe Karten.`, fx: ['aggression', 'tackling'] });
  // 15/16 Weiße Weste, Patzer
  if ((gk || grp === 'DEF') && s.clean >= 5 * half) add({ key: 'weisseWeste', name: 'Weiße Weste', good: true, chance: Math.min(0.5, s.clean / half * 0.035), why: `${s.clean} Spiele ohne Gegentor.`, fx: gk ? ['reflexes', p.attributes.handling < p.attributes.aerialReach ? 'handling' : 'aerialReach'] : ['positioning', p.attributes.marking < p.attributes.concentration ? 'marking' : 'concentration'] });
  const err = e[EXT.errors] ?? 0;
  if (err >= 3) add({ key: 'patzer', name: 'Patzer', good: false, chance: Math.min(0.5, err * 0.09), why: `${err} Fehler vor Gegentoren.`, fx: gk ? ['handling', 'oneOnOnes'] : ['concentration', 'decisions'] });
  // 17/18 Elfmeter
  const pen = e[EXT.penScored] ?? 0, saved = e[EXT.penSavedAll] ?? 0;
  if ((!gk && pen >= 3 * half) || (gk && saved >= 2)) add({ key: 'elferheld', name: 'Elfmeterheld', good: true, chance: 0.3, why: gk ? `${saved} Elfmeter gehalten.` : `${pen} Elfmeter verwandelt.`, fx: gk ? ['oneOnOnes', 'reflexes'] : ['penalties', 'composure'] });
  const missBig = e[EXT.penMissedBig] ?? 0;
  if (missBig >= 1 || s.pmissed >= 2) add({ key: 'elfertrauma', name: 'Elfmeter-Trauma', good: false, chance: missBig >= 1 ? 0.35 : 0.2, why: missBig >= 1 ? 'Verschossener Elfmeter in einem wichtigen Spiel.' : `${s.pmissed} Elfmeter verschossen.`, fx: ['penalties', 'composure'] });
  // 19/20 Standards
  const spTot = (e[EXT.spGoal] ?? 0) + aSet;
  if (spTot >= 4 * half) add({ key: 'standards', name: 'Standardspezialist', good: true, chance: Math.min(0.45, spTot / half * 0.05), why: `${spTot} Tore und Vorlagen nach Standards.`, fx: [s.isFk ? 'freeKicks' : 'corners', 'crossing'] });
  if ((s.wasFk && !s.isFk) || (s.wasCorner && !s.isCorner)) add({ key: 'standardsWeg', name: 'Standards abgegeben', good: false, chance: 0.3, why: `Er schießt die ${s.wasFk && !s.isFk ? 'Freistöße' : 'Ecken'} nicht mehr.`, fx: [s.wasFk && !s.isFk ? 'freeKicks' : 'corners'] });
  // 21 Kapitän
  if (s.captain && s.apps >= 10 * half) add({ key: 'kapitaen', name: grp === 'DEF' ? 'Kapitän und Abwehrchef' : 'Kapitän', good: true, chance: 0.3, why: `Er trägt die Binde, ${s.apps} Einsätze.`, fx: ['leadership', grp === 'DEF' || gk ? 'communication' : 'teamwork'] });
  // 22/23 Torhüter
  if (gk && s.passes >= 300 * half && passAcc >= 0.75) add({ key: 'mitspielTw', name: 'Mitspielender Torwart', good: true, chance: 0.25, why: `${s.passes} Ballaktionen, ${Math.round(passAcc * 100)} % angekommen.`, fx: ['kicking', 'rushingOut'] });
  if (gk && s.apps >= 8 * half && ((e[EXT.conceded] ?? 0) / Math.max(1, s.apps) >= 1.8 || (s.avg > 0 && s.avg < 5.0))) add({ key: 'unsicherTw', name: 'Unsicherer Torwart', good: false, chance: 0.3, why: `${e[EXT.conceded]} Gegentore in ${s.apps} Spielen.`, fx: ['aerialReach', p.attributes.communication > p.attributes.rushingOut ? 'communication' : 'rushingOut'] });
  // 24 Länderspieldebüt
  if (s.capsBefore === 0 && s.capsNow > 0) add({ key: 'debuet', name: 'Länderspieldebüt', good: true, chance: 0.6, why: `Erstes Länderspiel${s.capsNow > 1 ? `, inzwischen ${s.capsNow}` : ''}.`, fx: ['composure', weakest[0] ?? 'decisions'] });
  // 25/26 Derbyheld, Sündenbock
  if ((e[EXT.derbyHero] ?? 0) >= 1) add({ key: 'derbyheld', name: 'Derbyheld', good: true, chance: 0.35, why: 'Tor oder Glanzleistung im Derby.', fx: ['composure', 'flair'] });
  if (s.rated >= 8 * half && s.avg > 0 && s.avg < 5.3 && s.tableLow >= 0.75) add({ key: 'suendenbock', name: 'Sündenbock der Fans', good: false, chance: 0.2, why: `Notenschnitt ${fmt1(s.avg)}, der Verein steht unten, die Fans pfeifen.`, fx: ['composure', p.attributes.flair > p.attributes.leadership ? 'flair' : 'leadership'] });
  // 27/28 Dauerläufer, Überlastung
  if (!gk && share >= 0.92 && s.apps >= 14 * half) add({ key: 'dauerlaeufer', name: 'Dauerläufer', good: true, chance: 0.3, why: `${s.min.toLocaleString('de-DE')} Minuten, fast immer durchgespielt.`, fx: ['stamina', p.attributes.workRate < p.attributes.offTheBall ? 'workRate' : 'offTheBall'] });
  if (!gk && s.apps >= 24 * half && (e[EXT.bigGames] ?? 0) >= 8 * half && (p.trainingLoad ?? 0) > 600) add({ key: 'ueberlastung', name: 'Überlastung', good: false, chance: 0.25 + (age >= 30 ? 0.1 : 0), why: `${s.apps} Einsätze, dazu hohe Trainingslast.`, fx: ['stamina', p.attributes.acceleration > p.attributes.balance ? 'acceleration' : 'balance'] });
  // 29 Verletzungsfolgen
  const longest = Math.max(0, ...s.injuryDays);
  if (longest >= 60) add({ key: 'verletzungsfolgen', name: 'Verletzungsfolgen', good: false, chance: longest >= 180 ? 0.55 : 0.3, why: `${Math.round(longest / 7)} Wochen verletzt.`, fx: longest >= 180 ? [['acceleration', 2], 'speed'] : ['acceleration', p.attributes.agility > p.attributes.strength ? 'agility' : 'strength'] });
  // 30 Bankdrücker-Frust
  if ((p.development.ambition ?? 50) >= 65 && share < 0.2 && !p.injury && s.games >= 8 * half && age >= 20) add({ key: 'bankfrust', name: 'Bankdrücker-Frust', good: false, chance: 0.15 + ((p.development.ambition ?? 50) - 65) * 0.008, why: `Ehrgeizig, aber nur ${s.min} Minuten.`, fx: ['workRate', 'teamwork'] });
  return out;
}

/**
 * Würfelt die Kandidaten (höchste Chance zuerst, höchstens zwei Treffer) und wendet die Wirkung an.
 * Positive Wirkungen stoßen an den Deckel des Werts (Potenzial, Paradewert, Professionalität).
 */
export function rollEvents(p: Player, cands: Cand[], reach: number, rnd: () => number): RatingEvent[] {
  const out: RatingEvent[] = [];
  const sorted = [...cands].sort((a, b) => b.chance - a.chance);
  for (const c of sorted) {
    if (out.length >= 2) break;
    if (rnd() >= c.chance) continue;
    const fx: [AttributeKey, number, number][] = [];
    for (const f of c.fx) {
      const [k, n0] = Array.isArray(f) ? f : [f, 1];
      if (!k || p.attributes[k] == null || fx.some(([x]) => x === k)) continue;
      const old = p.attributes[k];
      const n = c.good ? Math.min(n0, Math.max(0, Math.min(99, attrCap(p, k, reach + 2)) - old)) : -Math.min(n0, old - 1);
      if (!n) continue;
      p.attributes[k] = old + n;
      fx.push([k, old, n]);
    }
    if (c.pot) p.development.basePotential = Math.min(99, (p.development.basePotential ?? p.overall) + c.pot);
    if (!fx.length) continue;
    out.push({ key: c.key, name: c.name, good: c.good, chance: Math.round(c.chance * 100), why: c.why, fx });
  }
  return out;
}
