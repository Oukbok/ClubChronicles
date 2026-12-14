// =============================================================================
// MANAGER-FÄHIGKEITEN — Meilensteine wie Erfolge (Wunsch Pascal 8.12.2026)
// -----------------------------------------------------------------------------
// Jeder Meilenstein gibt einmal einen Punkt. Sein Rang bestimmt, bis zu welcher
// Stufe der Punkt reicht (skills.ts RANK_CAP), sein Bereich, wo er eingesetzt
// werden darf (fehlt = frei). Titel geben zusätzlich Erfahrung (XP).
// Geprüft wird montags und beim Laden (`checkMilestones`, apply.ts); alles liest
// den Spielstand nur, gespeichert wird nur im Zustand des Managers.
// =============================================================================
import { recordBook, type TitleKind } from '../clubRecords';
import { playsEurope } from '../playerWishesGame';
import { playerLevel, type Game } from '../state';
import type { Player } from '../../types';
import type { MgrSkillState } from './state';
import type { MgrArea, PointRank } from './skills';
import { personOf } from '../person';

export interface MilestoneDef {
  id: string;
  label: string;
  /** Kurze Bedingung (Liste auf der Seite). */
  text: string;
  rank: PointRank;
  area?: MgrArea;
  /** Erfahrung zusätzlich zum Punkt. */
  xp?: number;
  /** Erst nach dem Erreichen sichtbar. */
  hidden?: boolean;
}

export const MILESTONES: MilestoneDef[] = [
  // Mannschaft (Liga, Ziele, Treue)
  { id: 'ziel1', label: 'Wort gehalten', text: 'Das Saisonziel des Vorstands erreichen.', rank: 'bronze' },
  { id: 'ziel5', label: 'Verlässlich', text: 'Fünfmal das Saisonziel erreichen.', rank: 'silver' },
  { id: 'aufstieg', label: 'Aufstieg', text: 'Mit deinem Verein aufsteigen.', rank: 'bronze', xp: 150 },
  { id: 'erstliga', label: 'Oben angekommen', text: 'In die 1. Liga aufsteigen.', rank: 'silver', xp: 200 },
  { id: 'europa', label: 'Europa ruft', text: 'Mit deinem Verein im Europapokal spielen.', rank: 'silver' },
  { id: 'spiele100', label: '100 Spiele', text: '100 Pflichtspiele als Manager.', rank: 'bronze' },
  { id: 'spiele300', label: '300 Spiele', text: '300 Pflichtspiele als Manager.', rank: 'silver' },
  { id: 'spiele600', label: '600 Spiele', text: '600 Pflichtspiele als Manager.', rank: 'gold' },
  { id: 'treue10', label: 'Vereinsikone', text: 'Zehn Jahre beim selben Verein.', rank: 'gold' },
  { id: 'ziel10', label: 'Fels in der Brandung', text: 'Zehnmal das Saisonziel erreichen.', rank: 'gold' },
  { id: 'europa5', label: 'Europäische Adresse', text: 'Fünf Spielzeiten im Europapokal.', rank: 'gold' },
  { id: 'europa10', label: 'Stammgast in Europa', text: 'Zehn Spielzeiten im Europapokal.', rank: 'gold' },
  { id: 'spiele1000', label: '1000 Spiele', text: '1000 Pflichtspiele als Manager.', rank: 'gold' },
  { id: 'treue20', label: 'Ein Leben für den Verein', text: 'Zwanzig Jahre beim selben Verein.', rank: 'gold' },
  { id: 'jahre30', label: 'Dreißig Jahre an der Linie', text: 'Dreißig Jahre als Manager.', rank: 'gold' },
  // Titel (frei bzw. Mannschaft)
  { id: 'super1', label: 'Erster Pokal', text: 'Einen Gipfelpokal oder den Auftaktpokal gewinnen.', rank: 'silver', xp: 100 },
  { id: 'jugend1', label: 'Nachwuchsmeister', text: 'Mit einer Jugendmannschaft einen Titel holen.', rank: 'silver', xp: 80 },
  { id: 'pokal1', label: 'Pokalsieger', text: 'Den Landespokal gewinnen.', rank: 'gold', xp: 250 },
  { id: 'meister1', label: 'Meister', text: 'Die Meisterschaft der 1. Liga gewinnen.', rank: 'gold', xp: 400 },
  { id: 'double', label: 'Das Double', text: 'Meisterschaft und Landespokal in einer Saison.', rank: 'gold', xp: 200 },
  { id: 'meister3', label: 'Serienmeister', text: 'Dreimal Meister werden.', rank: 'gold', xp: 200 },
  { id: 'meister5', label: 'Eine Ära', text: 'Fünfmal Meister werden.', rank: 'gold', xp: 200 },
  { id: 'meister10', label: 'Unsterblich', text: 'Zehnmal Meister werden.', rank: 'gold', xp: 300, hidden: true },
  { id: 'pokal3', label: 'Pokalspezialist', text: 'Dreimal den Landespokal gewinnen.', rank: 'gold', xp: 150 },
  { id: 'double2', label: 'Wieder das Double', text: 'Ein zweites Mal Meisterschaft und Landespokal in einer Saison.', rank: 'gold', xp: 200, hidden: true },
  { id: 'titel10', label: 'Titelsammler', text: 'Zehn Titel mit der ersten Mannschaft.', rank: 'gold', xp: 200 },
  { id: 'titel25', label: 'Trophäenschrank', text: 'Fünfundzwanzig Titel mit der ersten Mannschaft.', rank: 'gold', xp: 300, hidden: true },
  { id: 'eusuper1', label: 'Gipfelsieg', text: 'Den Europäischen Gipfelpokal gewinnen.', rank: 'gold', xp: 300 },
  { id: 'cwc1', label: 'Pokalsieger Europas', text: 'Den Pokal der Pokalsieger gewinnen.', rank: 'gold', xp: 600 },
  { id: 'uefa1', label: 'Europapokalsieger', text: 'Den Europa-Pokal gewinnen.', rank: 'gold', xp: 600 },
  { id: 'ec1', label: 'Meister der Meister', text: 'Den Pokal der Landesmeister gewinnen.', rank: 'gold', xp: 1000 },
  { id: 'ec2', label: 'Dynastie', text: 'Den Pokal der Landesmeister ein zweites Mal gewinnen.', rank: 'gold', xp: 600, hidden: true },
  { id: 'welt1', label: 'Weltspitze', text: 'Den interkontinentalen Vereinstitel gewinnen (bestes Team der Welt).', rank: 'gold', xp: 800 },
  { id: 'ec3', label: 'Legende Europas', text: 'Den Pokal der Landesmeister dreimal gewinnen.', rank: 'gold', xp: 600, hidden: true },
  { id: 'triple', label: 'Das Triple', text: 'Meisterschaft, Landespokal und Pokal der Landesmeister in einer Saison.', rank: 'gold', xp: 800, hidden: true },
  { id: 'euro2', label: 'Europas Pokalsammler', text: 'Zwei verschiedene Europapokale gewinnen.', rank: 'gold', xp: 500 },
  { id: 'intl5', label: 'Weltmarke', text: 'Fünf internationale Titel gewinnen (Europapokale, Gipfelpokal, Weltspitze).', rank: 'gold', xp: 600 },
  { id: 'welt2', label: 'Zweimal Weltspitze', text: 'Den interkontinentalen Vereinstitel zweimal gewinnen.', rank: 'gold', xp: 600, hidden: true },
  // Training (Eigengewächse)
  { id: 'eigen1', label: 'Aus der eigenen Jugend', text: 'Ein Eigengewächs macht 15 Spiele in einer Saison.', rank: 'bronze' },
  { id: 'eigenNat', label: 'Nationalspieler aus dem Verein', text: 'Ein Eigengewächs spielt für die Nationalmannschaft.', rank: 'silver' },
  { id: 'eigen3', label: 'Eigene Achse', text: 'Drei Eigengewächse mit je 15 Spielen in einer Saison.', rank: 'silver' },
  { id: 'jugend3', label: 'Talentschmiede', text: 'Drei Titel mit Jugendmannschaften.', rank: 'silver' },
  { id: 'eigenNat3', label: 'Schule der Nation', text: 'Drei Eigengewächse im Kader sind Nationalspieler.', rank: 'gold' },
  { id: 'eigen5', label: 'Unsere Jungs', text: 'Fünf Eigengewächse mit je 15 Spielen in einer Saison.', rank: 'gold', hidden: true },
  // Geschäft
  { id: 'schulden', label: 'Raus aus den Schulden', text: 'Das Konto aus dem Minus ins Plus bringen.', rank: 'bronze' },
  { id: 'transferplus', label: 'Gutes Geschäft', text: 'In einer Saison ein Transferplus von einem Viertel des Umsatzes.', rank: 'bronze' },
  { id: 'stadion', label: 'Größer bauen', text: 'Das Stadion um ein Viertel vergrößern.', rank: 'silver' },
  { id: 'transfer3', label: 'Händchen am Markt', text: 'In drei Spielzeiten ein Transferplus von einem Viertel des Umsatzes.', rank: 'silver' },
  { id: 'stadion2', label: 'Neue Heimat', text: 'Das Stadion auf die doppelte Größe bringen.', rank: 'gold' },
];

export const MS_BY_ID: Record<string, MilestoneDef> = Object.fromEntries(MILESTONES.map((m) => [m.id, m]));

const TITLE_MS: Partial<Record<TitleKind, string>> = {
  meister: 'meister1', ddr: 'meister1', pokal: 'pokal1', ec: 'ec1', cwc: 'cwc1', uefa: 'uefa1',
  weltpokal: 'welt1', klubwm: 'welt1', intercup: 'welt1', super: 'super1', ligapokal: 'super1', uefasuper: 'eusuper1',
  jugendA: 'jugend1', jugendB: 'jugend1', jugendPokal: 'jugend1', jugendDdr: 'jugend1', uyl: 'jugend1',
};

const seasonStart = (s: string) => Number(s.slice(0, 4));
/** Titel der ersten Mannschaft (ohne Halle und Jugend). */
const FIRST_TEAM: ReadonlySet<string> = new Set(['meister', 'ddr', 'pokal', 'ec', 'cwc', 'uefa', 'super', 'ligapokal', 'uefasuper', 'weltpokal', 'klubwm', 'intercup']);
const INTL: ReadonlySet<string> = new Set(['ec', 'cwc', 'uefa', 'uefasuper', 'weltpokal', 'klubwm', 'intercup']);
const YOUTH: ReadonlySet<string> = new Set(['jugendA', 'jugendB', 'jugendPokal', 'jugendDdr', 'uyl']);
const YEAR = 365.25 * 864e5;
const yearsSince = (from: string, to: string) => (Date.parse(`${to.slice(0, 10)}T00:00:00Z`) - Date.parse(`${from.slice(0, 10)}T00:00:00Z`)) / YEAR;

/** Erreichte, aber noch nicht vergebene Meilensteine (IDs). Liest den Spielstand nur. */
export function dueMilestones(g: Game, st: MgrSkillState): { ids: string[]; seen: string[] } {
  const out = new Set<string>();
  const has = (id: string) => !!st.ms[id] || out.has(id);
  const add = (id: string) => { if (!has(id)) out.add(id); };
  const seen: string[] = [];
  const own = g.clubs[g.managedClubId];
  const stints = personOf(g).career?.stints ?? [];
  // Titel aller deiner Stationen (ab der Saison des Amtsantritts).
  const book = recordBook(g);
  const counts: Record<string, number> = {};
  const bySeason: Record<string, Set<string>> = {};
  for (const sti of stints) {
    const from = seasonStart(sti.from) - (Number(sti.from.slice(5, 7)) < 7 ? 1 : 0);
    const to = sti.to ? seasonStart(sti.to) : 9999;
    for (const [kind, season] of book?.titles[sti.clubId] ?? []) {
      const y = seasonStart(season);
      if (y < from || y > to) continue;
      const key = `${sti.clubId}|${kind}|${season}`;
      if (!st.seen.includes(key)) seen.push(key);
      counts[kind] = (counts[kind] ?? 0) + 1;
      (bySeason[season] ??= new Set()).add(kind);
      const ms = TITLE_MS[kind];
      if (ms) add(ms);
    }
  }
  const sum = (set: ReadonlySet<string>) => Object.entries(counts).reduce((n, [k, v]) => n + (set.has(k) ? v : 0), 0);
  const leagues = (counts.meister ?? 0) + (counts.ddr ?? 0);
  if (leagues >= 3) add('meister3');
  if (leagues >= 5) add('meister5');
  if (leagues >= 10) add('meister10');
  if ((counts.pokal ?? 0) >= 3) add('pokal3');
  if ((counts.ec ?? 0) >= 2) add('ec2');
  if ((counts.ec ?? 0) >= 3) add('ec3');
  if (['ec', 'cwc', 'uefa'].filter((k) => counts[k]).length >= 2) add('euro2');
  if (sum(INTL) >= 5) add('intl5');
  if ((counts.weltpokal ?? 0) + (counts.klubwm ?? 0) + (counts.intercup ?? 0) >= 2) add('welt2');
  if (sum(FIRST_TEAM) >= 10) add('titel10');
  if (sum(FIRST_TEAM) >= 25) add('titel25');
  if (sum(YOUTH) >= 3) add('jugend3');
  const doubles = Object.values(bySeason).filter((s) => (s.has('meister') || s.has('ddr')) && s.has('pokal'));
  if (doubles.length >= 1) add('double');
  if (doubles.length >= 2) add('double2');
  if (doubles.some((s) => s.has('ec'))) add('triple');
  // Saisonziele.
  const ok = stints.reduce((n, s) => n + s.seasons.filter((x) => x.ok).length, 0);
  if (ok >= 1) add('ziel1');
  if (ok >= 5) add('ziel5');
  if (ok >= 10) add('ziel10');
  // Spiele, Treue.
  if (st.games >= 100) add('spiele100');
  if (st.games >= 300) add('spiele300');
  if (st.games >= 600) add('spiele600');
  if (st.games >= 1000) add('spiele1000');
  const today = g.calendar.currentDate;
  const cur = stints[stints.length - 1];
  if (cur && !cur.to && cur.clubId === g.managedClubId) {
    const years = yearsSince(cur.from, today);
    if (years >= 10) add('treue10');
    if (years >= 20) add('treue20');
  }
  if (stints[0] && yearsSince(stints[0].from, today) >= 30) add('jahre30');
  if (own && playsEurope(g, own.id)) {
    add('europa');
    const tr = (st.track ??= {});
    if (!(tr.euro ??= []).includes(g.season)) tr.euro.push(g.season);
  }
  const euroSeasons = st.track?.euro?.length ?? 0;
  if (euroSeasons >= 5) add('europa5');
  if (euroSeasons >= 10) add('europa10');
  // Eigengewächse im Kader.
  if (own) {
    const mine = own.playerIds.map((id) => g.players[id]).filter((p): p is Player => !!p && !!p.youthPromoted);
    const regular = mine.filter((p) => (p.seasonStats?.appearances ?? 0) >= 15);
    if (regular.length >= 1) add('eigen1');
    if (regular.length >= 3) add('eigen3');
    if (regular.length >= 5) add('eigen5');
    const caps = mine.filter((p) => (p.intl?.caps ?? 0) > 0).length;
    if (caps >= 1) add('eigenNat');
    if (caps >= 3) add('eigenNat3');
    // Geschäft.
    const fin = own.finances;
    const inc = Object.values(fin.income).reduce((s, v) => s + (v ?? 0), 0);
    if (inc > 0 && fin.income.transferIncome - fin.expenses.transferExpense >= inc * 0.25) {
      add('transferplus');
      const tr = (st.track ??= {});
      if (!(tr.tplus ??= []).includes(g.season)) tr.tplus.push(g.season);
    }
    if ((st.track?.tplus?.length ?? 0) >= 3) add('transfer3');
    if (st.wasNeg && fin.balance > 0) add('schulden');
    const cap = own.stadium?.capacity ?? 0;
    if (st.cap0?.club === own.id && st.cap0.cap > 0 && cap >= st.cap0.cap * 1.25) add('stadion');
    if (st.cap0?.club === own.id && st.cap0.cap > 0 && cap >= st.cap0.cap * 2) add('stadion2');
  }
  return { ids: [...out], seen };
}

/** Aufstieg erkennen (Liga-Ebene gesunken). Gibt die Meilensteine zurück und merkt sich die Ebene. */
export function promotionMilestones(g: Game, st: MgrSkillState): string[] {
  const tier = playerLevel(g);
  const before = st.tier;
  st.tier = tier;
  if (before == null || tier >= before) return [];
  const ids: string[] = [];
  if (!st.ms.aufstieg) ids.push('aufstieg');
  if (tier === 1 && !st.ms.erstliga) ids.push('erstliga');
  return ids;
}
