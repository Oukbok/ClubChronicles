// =============================================================================
// PRESSEKONFERENZEN — Lage sammeln (Tabelle, Serien, Spieler, Stimmung)
// Fragen werden aus echten Zahlen gebaut, damit sie nicht beliebig klingen.
// =============================================================================
import { expectedPosition } from '../../engine/environment';
import { yearOf } from '../../engine/economy';
import type { Club, Match, Player } from '../../types';
import { ensureEnvironment } from '../environmentGame';
import type { OwnMatchInfo } from '../ownMatch';
import type { Game } from '../state';
import { clubCountry } from '../youthScouting';
import { forecastWeather } from '../matchWeather';
import type { PcFacts, PressConfState } from './types';
import { clubMgmt } from '../clubMgmt';
import { personOf } from '../person';
import { anyClubName } from '../staffLean';

const FORWARD = new Set(['MS', 'HS', 'RA', 'LA']);

export const mediaOf = (year: number): PcFacts['media'] => (year < 1990 ? 'print' : year < 2010 ? 'tv' : 'net');

function leagueMatches(g: Game, clubId: string): Match[] {
  return g.fixtures.filter((m) => m.status === 'finished' && m.result && (m.homeClubId === clubId || m.awayClubId === clubId))
    .sort((a, b) => a.date.localeCompare(b.date));
}
const pts = (m: Match, id: string) => {
  const my = m.homeClubId === id ? m.result!.homeGoals : m.result!.awayGoals;
  const ot = m.homeClubId === id ? m.result!.awayGoals : m.result!.homeGoals;
  return my > ot ? 3 : my === ot ? 1 : 0;
};

const scoreOf = (m: Match, id: string) => (m.homeClubId === id ? `${m.result!.homeGoals}:${m.result!.awayGoals}` : `${m.result!.awayGoals}:${m.result!.homeGoals}`);

/** Serie aus Liga-Spielen: + Siege / − Niederlagen in Folge, Spiele ohne Sieg, ohne Niederlage. */
export function streaksOf(g: Game, clubId: string): { streak: number; winless: number; unbeaten: number; played: number } {
  const ms = leagueMatches(g, clubId);
  let streak = 0, winless = 0, unbeaten = 0;
  for (let i = ms.length - 1; i >= 0; i--) {
    const p = pts(ms[i], clubId);
    if (i === ms.length - 1) streak = p === 3 ? 1 : p === 0 ? -1 : 0;
    else if (streak > 0 && p === 3) streak++;
    else if (streak < 0 && p === 0) streak--;
    else break;
  }
  for (let i = ms.length - 1; i >= 0 && pts(ms[i], clubId) < 3; i--) winless++;
  for (let i = ms.length - 1; i >= 0 && pts(ms[i], clubId) > 0; i--) unbeaten++;
  return { streak, winless, unbeaten, played: ms.length };
}

function squad(g: Game, club: Club): Player[] {
  return club.playerIds.map((id) => g.players[id]).filter((p): p is Player => !!p && !p.isYouth);
}

/** Spiele in Folge ohne Tor (mind. 30 Minuten gespielt). */
function droughtOf(p: Player): number {
  const ms = p.history?.matches ?? [];
  let n = 0;
  for (let i = ms.length - 1; i >= 0; i--) {
    if (ms[i].minutes < 30) continue;
    if (ms[i].goals > 0) break;
    n++;
  }
  return n;
}

/** Derby: eingetragene Rivalen oder dieselbe Stadt. */
export function isDerby(g: Game, a: Club | undefined, b: Club | undefined): boolean {
  return derbyLevel(g, a, b) > 0;
}
/** 2 = großes Derby (dieselbe Stadt oder Hauptrivale), 1 = Nachbarschaftsduell, 0 = keins. */
export function derbyLevel(g: Game, a: Club | undefined, b: Club | undefined): number {
  if (!a || !b) return 0;
  if (a.city && a.city === b.city) return 2;
  const env = clubMgmt(g).environment;
  if (!env || a.id !== g.managedClubId) return 0;
  const i = env.rivals.indexOf(b.id);
  return i === 0 ? 2 : i > 0 ? 1 : 0;
}

export const isFinal = (label: string) => /(^|[^b])finale|endspiel/i.test(label) && !/(halb|viertel|achtel|sechzehntel)finale/i.test(label);
export const isLateRound = (label: string) => /finale|endspiel/i.test(label);

export function baseFacts(g: Game, date: string): PcFacts {
  const club = g.clubs[g.managedClubId];
  const year = yearOf(date);
  const env = ensureEnvironment(g);
  const sq = club ? squad(g, club) : [];
  const st = streaksOf(g, g.managedClubId);
  const rows = g.table?.rows ?? [];
  const row = rows.find((r) => r.clubId === g.managedClubId);
  const f: PcFacts = {
    year, media: mediaOf(year),
    club: club?.name ?? '', clubShort: club?.shortName ?? '', city: club?.city ?? '',
    coach: (personOf(g).manager?.name ?? '').trim().split(/\s+/).pop() || 'Trainer',
    streak: st.streak, winless: st.winless,
    board: club?.boardConfidence ?? 60, fanMood: env.fanMood, mediaPressure: env.mediaPressure,
    // Tabellenplatz erst ab drei gespielten Spielen (vorher ist „Tabellenführer“ nur das Alphabet)
    pos: row && row.played >= 3 ? row.position : undefined, size: rows.length || undefined, points: row?.points,
    expected: club && rows.length ? expectedPosition(club.boardExpectation ?? '', rows.length) : undefined,
  };
  if (row && f.pos && rows.length >= 6) {
    // Abstand in Siegen: zur Spitze und zum ersten Abstiegsplatz (drittletzter Platz)
    const lead = rows.find((r) => r.position === 1) ?? row;
    const ppw = lead.won > 0 ? Math.max(2, Math.round((lead.points - lead.drawn) / lead.won)) : year < 1995 ? 2 : 3;
    f.gapTop = (lead.points - row.points) / ppw;
    const drop = rows.find((r) => r.position === rows.length - 2);
    if (drop) f.gapBottom = (row.points - drop.points) / ppw;
  }
  let dr: PcFacts['drought'];
  for (const p of sq) {
    if (!FORWARD.has(p.naturalPosition) || p.injury || (p.seasonStats?.appearances ?? 0) < 4) continue;
    const n = droughtOf(p);
    if (n >= 5 && (!dr || n > dr.n)) dr = { id: p.id, name: p.lastName, n };
  }
  f.drought = dr;
  const top = [...sq].sort((a, b) => (b.seasonStats?.goals ?? 0) - (a.seasonStats?.goals ?? 0))[0];
  if (top && (top.seasonStats?.goals ?? 0) >= 5) f.scorer = { id: top.id, name: top.lastName, goals: top.seasonStats.goals };
  const best = [...sq].sort((a, b) => b.overall - a.overall).slice(0, 11);
  const inj = best.filter((p) => p.injury && p.injury.daysRemaining >= 14).sort((a, b) => b.overall - a.overall)[0];
  if (inj) f.injured = { id: inj.id, name: inj.lastName, days: inj.injury!.daysRemaining };
  // ---- Alltag: Serie ohne Niederlage, letztes Ergebnis, Saisonabschnitt, Tabellenmerkmale, Personen
  f.unbeaten = st.unbeaten;
  const ms = leagueMatches(g, g.managedClubId);
  const last = ms[ms.length - 1];
  if (last) {
    const p = pts(last, g.managedClubId);
    f.lastRes = p === 3 ? 'w' : p === 1 ? 'd' : 'l';
    f.lastScore = scoreOf(last, g.managedClubId);
  }
  f.round = st.played + 1;
  const total = rows.length > 1 ? (rows.length - 1) * 2 : 0;
  if (total) f.seasonPart = st.played < total / 3 ? 'early' : st.played < (total * 2) / 3 ? 'mid' : 'late';
  f.month = Number(date.slice(5, 7)) || undefined;
  const wd = new Date(date.slice(0, 10) + 'T00:00:00Z').getUTCDay();
  f.midweek = wd >= 2 && wd <= 4;
  if (row && row.played >= 5 && rows.length >= 6) {
    const rankBy = (k: (r: typeof row) => number) => 1 + rows.filter((r) => k(r) > k(row)).length;
    const att = rankBy((r) => r.goalsFor), def = rankBy((r) => -r.goalsAgainst);
    const fl: NonNullable<PcFacts['flags']> = [];
    if (att <= 3) fl.push('topAttack'); else if (att > rows.length - 3) fl.push('bluntAttack');
    if (def <= 3) fl.push('tightDefense'); else if (def > rows.length - 3) fl.push('leakyDefense');
    if (fl.length) f.flags = fl;
  }
  const cap = club?.tactics?.captainId ? g.players[club.tactics.captainId] : undefined;
  if (cap && club.playerIds.includes(cap.id)) f.captain = { id: cap.id, name: cap.lastName };
  const keeper = sq.filter((p) => p.naturalPosition === 'TW').sort((a, b) => (b.seasonStats?.starts ?? 0) - (a.seasonStats?.starts ?? 0))[0];
  if (keeper && (keeper.seasonStats?.starts ?? 0) >= 2) f.keeper = { id: keeper.id, name: keeper.lastName };
  const since = Date.parse(date.slice(0, 10) + 'T00:00:00Z') - 150 * 86400000;
  const signing = sq.filter((p) => {
    const t = p.history?.transfers?.slice(-1)[0];
    return t && t.toClub === g.managedClubId && t.kind !== 'back' && Date.parse(t.date.slice(0, 10) + 'T00:00:00Z') >= since && (p.seasonStats?.starts ?? 0) >= 1;
  }).sort((a, b) => b.overall - a.overall)[0];
  if (signing) f.newSigning = { id: signing.id, name: signing.lastName };
  const young = sq.filter((p) => p.age <= 20 && (p.seasonStats?.starts ?? 0) >= 3).sort((a, b) => (b.seasonStats?.starts ?? 0) - (a.seasonStats?.starts ?? 0))[0];
  if (young) f.youngster = { id: young.id, name: young.lastName, age: young.age };
  return f;
}

/** Lage vor einem eigenen Spiel. */
/** Länder des Ostblocks (für Fragen „Reise hinter den Eisernen Vorhang“). */
const EAST_BLOC = new Set(['DDR', 'Sowjetunion', 'Polen', 'Tschechoslowakei', 'Ungarn', 'Rumänien', 'Bulgarien', 'Albanien', 'Jugoslawien']);

export function matchFacts(g: Game, info: Pick<OwnMatchInfo, 'homeId' | 'awayId' | 'competition' | 'label' | 'knockout' | 'kind'>, date: string): PcFacts {
  const f = baseFacts(g, date);
  const home = info.homeId === g.managedClubId;
  const opp = g.clubs[home ? info.awayId : info.homeId];
  const me = g.clubs[g.managedClubId];
  f.opp = opp?.name ?? anyClubName(g, home ? info.awayId : info.homeId); f.oppShort = opp?.shortName ?? anyClubName(g, home ? info.awayId : info.homeId, true); f.oppCity = opp?.city;
  f.comp = info.competition; f.label = info.label; f.home = home; f.ko = info.knockout;
  f.derbyLevel = derbyLevel(g, me, opp);
  f.derby = f.derbyLevel > 0;
  f.final = info.knockout && isFinal(info.label);
  f.opener = info.kind === 'liga' && streaksOf(g, g.managedClubId).played === 0;
  const orow = g.table?.rows.find((r) => r.clubId === opp?.id);
  if (orow) {
    if (orow.played >= 3) { f.oppPos = orow.position; f.oppBottom = (g.table?.rows.length ?? 0) - orow.position + 1; }
    f.oppPoints = orow.points; f.oppUnbeaten = streaksOf(g, orow.clubId).unbeaten;
  }
  f.weather = forecastWeather(date, info.homeId);
  if (opp) f.eastOpp = EAST_BLOC.has(clubCountry(g, opp.id));
  if (opp && me && info.competition === 'Pokal' && (opp.reputation ?? 0) < (me.reputation ?? 0) - 15) f.underdog = true;
  // Favorit: Ansehen, in der Liga zusätzlich der Tabellenabstand
  if (opp && me) {
    let d = (me.reputation ?? 50) - (opp.reputation ?? 50);
    if (f.pos && f.oppPos && info.competition === 'Liga' && (f.round ?? 1) > 5) d += (f.oppPos - f.pos) * 0.8;
    f.favorite = d > 7 ? 'own' : d < -7 ? 'opp' : 'even';
  }
  // Hinspiel gegen denselben Gegner in dieser Saison
  if (opp && info.competition === 'Liga') {
    const first = leagueMatches(g, g.managedClubId).filter((m) => m.homeClubId === opp.id || m.awayClubId === opp.id).slice(-1)[0];
    if (first) { const p = pts(first, g.managedClubId); f.firstLeg = p === 3 ? 'w' : p === 1 ? 'd' : 'l'; f.firstLegScore = scoreOf(first, g.managedClubId); }
  }
  return f;
}

/** Schlüssel des menschlichen Managers (heute einer; Mehrspieler später: je Manager ein Eintrag). */
export const managerKey = (_g: Game): string => 'm1';

/** Zustand des Managers anlegen/lesen. */
export function pcState(g: Game): PressConfState {
  const all = (personOf(g).pressConf ??= {});
  return (all[managerKey(g)] ??= { v: 1, recentQ: [], recentT: [], seen: [] });
}
