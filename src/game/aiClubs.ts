// =============================================================================
// MANAGER-KI DER KI-VEREINE — Kaderplanung, Transfers, Jugend
// -----------------------------------------------------------------------------
// Jeder KI-Verein bewertet an festen Markttagen (Sommer: Juli/August, Winter:
// Januar) seinen Kader je Positionsgruppe (engine/aiManager.ts) und entscheidet
// nach Bedarf, Kasse und Trainerphilosophie:
//   • Jugend hochziehen (Philosophie „jugend“ bevorzugt),
//   • gezielt bei anderen KI-Vereinen kaufen (Ablöse über engine/transferMarket:
//     Verkäuferposition, Rekordkurve; Spielerinteresse entscheidet mit),
//   • im Ausland kaufen, wenn im Inland nichts passt,
//   • Überzählige auf die Transferliste setzen bzw. abgeben.
// Mengen je Epoche (`aiMarketEra`): bis 1995 etwa 5–6 Zugänge je Verein und
// Saison, nach Bosman mehr und mehr aus dem Ausland. Generierte Nachrücker (game/squads.ts) sind nur noch der Notnagel zum
// Ende des Sommerfensters. Der eigene Verein wird nie angefasst (nur in der
// Simulation ohne Oberfläche, `simAutoManage`).
// =============================================================================
import { aiMedical, aiMedNews, noteAiMedMiss } from './aiMedical';
import { aiJudgeOf, judgeNoise, scoutedOverall } from './aiJudgement';
import { bookAiSigning } from './signingFees';
import { ddrBorderClosed, isDdrClub } from './ddrHome';
import { Club, Player } from '../types';
import { assessSquad, GROUP_LABEL, GROUP_OF, GROUP_POS, GroupNeed, PosGroup, squadLevel11, SquadAssessment, targetStrength } from '../engine/aiManager';
import { AI_RESERVE, hasTransferBan, isLeagueClub, lastRevenue, marketValueFor, marketWage } from '../engine/clubEconomy';
import { bosmanActive } from '../engine/contractTalks';
import { clubTier, clubWageLevel, economyScale } from '../engine/economy';
import { AI_MAX_DEMAND, aiWageRoom } from '../engine/wageModel';
import { bookTransfer, WAGE_OVERHEAD } from '../engine/finances';
import { recordTransfer } from '../engine/history';
import { makeMessage } from '../engine/messages';
import { pushWire } from './newsWire';
import { createPlayer } from '../engine/playerFactory';
import { refreshOverall } from '../engine/development';
import { capBase, frenzy, sellerPosition, softCap } from '../engine/transferMarket';
import { promoteYouth } from '../engine/youth';
import { ORIGINS, pickOrigin } from '../data/origins';
import { coachTactics } from '../engine/aiManager';
import { fmtPrice } from '../ui/format';
import { coachClubs, coachSeasonReview, ensureCoaches, weeklyCoachPressure } from './coachCarousel';
import { worldHeadsDaily, worldHeadsSeasonEnd } from './worldCoaches';
import { transferPlayer } from './contracts';
import { sellAbroad } from './aiOffers';
import { ensureKeeper, fillSquad, leagueAnchor, wageRatioOf } from './squads';
import { clubSquadSize } from './squadSizeGame';
import { Game } from './state';
import { aiYouthInvest } from './youthInvest';
import { willJoin } from './playerWishesGame';
import { poachStar } from './aiStarMarket';
import { buyWorldPlayer } from './starMarket';
import { aiLoansSeasonEnd } from './aiLoans';
import { coachRecordsSeasonEnd } from './coachRecord';
import { aiCanLose, aiForeignRoom, quotaYear } from './aiForeign';
import { aiRoleMissed } from './squadRolesGame';
import { quotaCulprit, quotaExcess } from '../engine/foreignQuota';
import { isHumanClub } from './humanData';
import { personOf } from './person';

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const r5k = (v: number) => Math.round(v / 5000) * 5000;

export interface AiMarketState {
  /** Saison, für die Budgets und Zähler gelten. */
  season: string;
  /** Zugänge je Verein in dieser Saison. */
  arrivals: Record<string, number>;
  /** Schlagzeilen des laufenden Fensters (für die Nachricht zum Fensterschluss). */
  news: string[];
  /** Entlassungen während dieser Saison. */
  sacked: number;
}

const SUMMER_DAYS = new Set(['07-03', '07-10', '07-17', '07-24', '07-31', '08-07', '08-14', '08-21', '08-28']);
const WINTER_DAYS = new Set(['01-08', '01-15', '01-22', '01-29']);
/**
 * Wechselbereitschaft je Epoche (Wunsch Pascal 12/2026: „wie in echt“). Grobe Sollwerte für Zugänge je
 * Erstligist und Saison (Kaderlisten): bis 1995 etwa 5–6, nach Bosman 7–8, ab 2005 8–10 (inkl. Leihen).
 * `summer`/`season`/`winter` = Höchstzahl Käufe, `act` = Chance je Markttag, `pAbroad` = Anteil der
 * Suche im Ausland (Ausländerregel der Saison begrenzt zusätzlich), `keep` = Kadergröße, ab der
 * Ergänzungsspieler im Sommer abgegeben werden, `need` = Bedarf, ab dem im Sommer gekauft wird
 * (nach Bosman niedriger: Vereine verstärken sich öfter und geben dafür Ergänzungsspieler ab).
 */
export function aiMarketEra(year: number): { summer: number; season: number; winter: number; act: number; pAbroad: number; keep: number; need: number } {
  // Realismus 12/2026: bis 1985 kamen nur ≈ 3,8 Zugänge je Verein (Soll 5–6) – Bedarfsschwelle 8 → 6, öfter aktiv.
  if (year < 1985) return { summer: 5, season: 7, winter: 2, act: 0.7, pAbroad: 0.15, keep: 25, need: 6 };
  if (year < 1995) return { summer: 5, season: 7, winter: 2, act: 0.7, pAbroad: 0.25, keep: 25, need: 6 };
  // Realismus 12/2026: Ausländeranteil der 1. Liga lag 1995–2004 bei 29 %, 2005–2024 bei 39–46 % (echt ≈ 40 %
  // um 2000, über 50 % ab 2008/09, bpb) – Auslandssuche häufiger.
  if (year < 2005) return { summer: 6, season: 8, winter: 2, act: 0.7, pAbroad: 0.6, keep: 25, need: 6 };
  return { summer: 7, season: 10, winter: 3, act: 0.75, pAbroad: 0.66, keep: 25, need: 5 };
}

const sim = (g: Game) => !!(g as any).simAutoManage;
/** Wird der Verein von der KI geführt? */
export function isAiClub(g: Game, c: Club): boolean {
  return isLeagueClub(c) && (!isHumanClub(g, c.id) || sim(g));
}
const aiClubs = (g: Game) => Object.values(g.clubs).filter((c) => isAiClub(g, c));
export const squadOf = (g: Game, c: Club) => c.playerIds.map((id) => g.players[id]).filter((p): p is Player => !!p);

function shuffle<T>(xs: T[], rng: () => number): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

function market(g: Game): AiMarketState {
  if (!g.aiMarket || g.aiMarket.season !== g.season) g.aiMarket = { season: g.season, arrivals: {}, news: [], sacked: 0 };
  return g.aiMarket;
}

// -----------------------------------------------------------------------------
// Saisonstart: Budgets, Taktik
// -----------------------------------------------------------------------------
/** Transferbudget eines KI-Vereins (1975-Basis) aus Kontostand, Umsatz und Philosophie. */
export function aiTransferBudget(c: Club, year: number, season: string, tierRevenue = 0): number {
  if (hasTransferBan(c, season)) return 0;
  const rev = lastRevenue(c, year);
  // Aufsteiger: Vorgriff auf die höheren TV- und Zuschauereinnahmen der neuen Liga (ein Viertel des
  // erwarteten Umsatzes, auch ohne Polster) – echte Aufsteiger holen im Sommer mehrere Stammspieler.
  // Realismus 12/2026: erwartet wird mindestens 80 % des Median-Umsatzes der neuen Liga (`tierRevenue`), nicht
  // der Umsatz der alten (Zweitliga-)Saison – vorher reichte das Geld nur für die Hälfte der nötigen Zugänge.
  const advance = isPromoted(c, season) ? 0.25 * Math.max(rev, 0.8 * tierRevenue) : 0;
  if (c.finances.balance <= 0 && !advance) return 0;
  const free = Math.max(0, c.finances.balance - AI_RESERVE * rev) * 0.85 + advance;
  const phil = c.coach?.philosophy === 'einkauf' ? 1.25 : c.coach?.philosophy === 'jugend' ? 0.75 : 1;
  return r5k(free * phil / economyScale(year));
}

/**
 * Aufsteiger der laufenden Saison (Realismus-Prüfung 12/2026: Aufsteiger landeten im Schnitt auf Platz 16,
 * zwei Drittel stiegen sofort wieder ab; echt Platz 12–13, etwa jeder dritte). Im Sommer messen sie ihren
 * Bedarf am unteren Drittel der neuen Liga, kaufen mehr und locken bessere Spieler (`marketRound`).
 */
export const isPromoted = (c: Club, season: string) => c.promotedSeason === season;

function initSeason(g: Game, today: string): void {
  if (g.aiMarket?.season === g.season) return;
  market(g);
  const year = Number(today.slice(0, 4));
  const clubs = aiClubs(g);
  // Median-Umsatz je Spielklasse ohne die Aufsteiger (Maßstab für ihren Vorgriff).
  const tierRev = (tier: number) => {
    const r = clubs.filter((x) => clubTier(x) === tier && !isPromoted(x, g.season)).map((x) => lastRevenue(x, year)).sort((a, b) => a - b);
    return r.length ? r[r.length >> 1] : 0;
  };
  for (const c of clubs) {
    c.finances.transferBudget = aiTransferBudget(c, year, g.season, isPromoted(c, g.season) ? tierRev(clubTier(c)) : 0);
    if (c.coach) c.tactics = coachTactics(c, g.players, c.coach, year);
  }
}

// -----------------------------------------------------------------------------
// Täglicher Einstieg (game/day.ts)
// -----------------------------------------------------------------------------
export function aiClubsDaily(g: Game, today: string, rng: () => number = Math.random): void {
  if (coachClubs(g).some((c) => !c.coach)) ensureCoaches(g, today, rng);
  initSeason(g, today);
  const m = market(g);
  // Notnagel: kein KI-Verein steht ohne Torwart da (letzter verliehen/verkauft/ablösefrei weg, game/squads.ts).
  for (const c of aiClubs(g)) { const k = ensureKeeper(g, c, today); if (k) m.news.push(`${c.name} holt Torwart ${k.fullName} (${k.age}) aus dem Unterbau`); }
  weeklyCoachPressure(g, today, () => m.sacked, () => { m.sacked++; }, rng);
  worldHeadsDaily(g, today); // Trainerkarussell der Welt im Winter (game/worldCoaches.ts)
  const md = today.slice(5);
  if (SUMMER_DAYS.has(md)) marketRound(g, today, false, rng);
  else if (WINTER_DAYS.has(md)) marketRound(g, today, true, rng);
}

/** Vor dem Saisonwechsel (Endtabelle liegt noch vor): Trainerbilanz und Karussell. */
export function aiSeasonEnd(g: Game, rng: () => number = Math.random): void {
  // Leihen enden spätestens jetzt (falls der 30. Juni nicht lief), Trainerbilanz der Saison sichern.
  aiLoansSeasonEnd(g, g.calendar.currentDate, rng);
  coachRecordsSeasonEnd(g);
  coachSeasonReview(g, g.calendar.currentDate, rng);
  worldHeadsSeasonEnd(g, g.calendar.currentDate); // Trainerkarussell aller Vereine ohne vollen Kader
}

/** Alte Spielstände: Trainer zuweisen (SAVE_VERSION 10). */
export function migrateAiClubs(g: Game): void {
  ensureCoaches(g, g.calendar.currentDate);
}

// -----------------------------------------------------------------------------
// Markttag
// -----------------------------------------------------------------------------
export interface RoundCtx {
  g: Game; today: string; year: number; winter: boolean; rng: () => number;
  /** Ligaspieler, die grundsätzlich wechseln können. */
  pool: Player[];
  /** Bezug für Auslandszugänge (keine Stärke-Inflation). */
  leagueRef: number;
  /** Ligamittel (Median der besten Elf) je Spielklasse: Maßstab der Aufsteiger in ihrer ersten Saison. */
  floor: number;
  floorOf: (tier: number) => number;
  /** Liga-Anker aus game/squads.ts (negativ = Liga über dem Ziel). */
  anchor: number;
  busy: Set<string>;
}

function marketRound(g: Game, today: string, winter: boolean, rng: () => number): void {
  const m = market(g);
  const year = Number(today.slice(0, 4));
  const clubs = aiClubs(g);
  const levels = clubs.map((c) => squadLevel11(squadOf(g, c))).sort((a, b) => a - b);
  const tierLevels = new Map<number, number[]>();
  const busy = new Set((personOf(g).transferTalks ?? []).filter((t) => t.phase !== 'done' && t.phase !== 'failed').map((t) => t.playerId));
  const ctx: RoundCtx = {
    g, today, year, winter, rng, busy,
    leagueRef: levels[Math.floor(levels.length * 0.6)] ?? 72,
    floor: levels[Math.floor(levels.length * 0.5)] ?? 72,
    // Realismus 12/2026: der Median lief vorher über alle KI-Vereine aller Ligen (1975: 18 Erst- + 21 Zweitligisten)
    // und lag damit am unteren Rand der 1. Liga – Aufsteiger planten für den Abstiegskampf.
    floorOf: (tier: number) => {
      let l = tierLevels.get(tier);
      if (!l) {
        l = clubs.filter((c) => clubTier(c) === tier).map((c) => squadLevel11(squadOf(g, c))).sort((a, b) => a - b);
        tierLevels.set(tier, l);
      }
      return l.length >= 6 ? l[Math.floor(l.length * 0.5)] : levels[Math.floor(levels.length * 0.5)] ?? 72;
    },
    anchor: leagueAnchor(g),
    pool: clubs.filter((c) => c.playerIds.length >= clubSquadSize(g, c, today).min).flatMap((c) => squadOf(g, c)),
  };
  const firstSummer = !winter && today.slice(5) === '07-03';
  const era = aiMarketEra(year);
  for (const club of shuffle(clubs, rng)) {
    const squad = squadOf(g, club);
    // Aufsteiger (erste Saison, auch im Winter): Bedarf knapp unter dem Ligamittel gemessen (sonst nur am eigenen,
    // schwächeren Kader) – geplant wird für die neue Liga, ankommen tut man im unteren Drittel.
    const promo = isPromoted(club, g.season);
    const promoFloor = promo ? ctx.floorOf(clubTier(club)) : 0;
    const a = assessSquad(squad, club.tactics?.formation, winter ? 60 : 9999, promoFloor);
    listSurplus(club, a, squad, today);
    aiForeignTrim(g, club, today); // über der Ausländerregel: einen Ausländer abgeben (game/aiForeign.ts)
    if (firstSummer) {
      philosophyYouth(g, club, a, today, m);
      // Nachwuchs-Investitionen nach Umsatz und Philosophie (game/youthInvest.ts).
      // Mit `simManualBuild` (Manager-Autopilot, tests/simManager.ts) baut der Manager die eigene Akademie selbst.
      if (!(club.id === g.managedClubId && (g as { simManualBuild?: boolean }).simManualBuild)) aiYouthInvest(g, club, today, lastRevenue(club, year));
    }
    // Kadergröße je Epoche und Verein (game/squadSizeGame.ts, Wunsch Pascal 12/2026).
    const size = clubSquadSize(g, club, today);
    // Zu große Kader: Überzählige abgeben (unterklassig/Ausland).
    if (club.playerIds.length > size.max) sellSurplus(g, club, a, today, 1);
    else if (!winter && club.playerIds.length >= size.target) releaseVeteran(g, club, squad, a, today);
    // Sommer: Wer mehr Spieler hat, als er braucht, gibt einen Ergänzungsspieler ab (Platz für Zugänge).
    if (!winter && club.playerIds.length > size.target && (club.playerIds.length > size.target + 1 || rng() < 0.5)) sellSurplus(g, club, a, today, 1);
    const got = m.arrivals[club.id] ?? 0;
    // Topvereine holen im Sommer gezielt Stars kleinerer Vereine (game/aiStarMarket.ts).
    const summerMax = era.summer + (promo ? 4 : 0);
    if (!winter && got < summerMax && poachStar(ctx, club, a)) { m.arrivals[club.id] = got + 1; continue; }
    // Zu dünner Kader: Breite hat Vorrang vor Grenzen und Zufall (sonst füllen generierte Nachrücker auf).
    const short = !winter && club.playerIds.length < size.min;
    if (!short && (got >= era.season + (promo ? 5 : 0) || (!winter && got >= summerMax) || (winter && got >= winterBase(m, club) + era.winter + (promo ? 1 : 0)))) continue;
    const need = a.order[0];
    if (!need || need.score < (winter ? (promo ? 8 : 14) : short ? 4 : promo ? 4 : era.need)) continue;
    if (!short && !(promo && !winter) && rng() > (winter ? 0.5 : era.act)) continue; // nicht jeder Verein schlägt an jedem Markttag zu
    // Aufsteiger mit vollem Kader: erst einen Ergänzungsspieler abgeben, damit Platz für den Zugang ist.
    if (promo && club.playerIds.length >= size.max) sellSurplus(g, club, a, today, 1);
    let okBuy = actOnNeed(ctx, club, a, need);
    if (!okBuy && promo) {
      // Aufsteiger, der das Ligadrittel (noch) nicht erreicht: ein Schritt näher heran statt gar kein Zugang.
      const a2 = assessSquad(squad, club.tactics?.formation, 9999, Math.min(promoFloor, squadLevel11(squad) + 4));
      if (a2.order[0]) okBuy = actOnNeed(ctx, club, a2, a2.order[0]);
    }
    if (okBuy) m.arrivals[club.id] = got + 1;
  }
}

/** Zugänge vor dem Winterfenster merken, damit dort höchstens zwei dazukommen. */
function winterBase(m: AiMarketState, c: Club): number {
  const key = `${c.id}#w`;
  if (m.arrivals[key] == null) m.arrivals[key] = m.arrivals[c.id] ?? 0;
  return m.arrivals[key];
}

function listSurplus(club: Club, a: SquadAssessment, squad: Player[] = [], today = ''): void {
  for (const g of Object.values(a.groups)) for (const p of g.surplus) p.transferListed = true;
  // Rollen (vereinfacht, game/squadRolesGame.ts): ein Leistungsträger, der kaum spielt, will weg – höchstens einer je Markttag.
  const mo = Number(today.slice(5, 7));
  if (!squad.length || mo === 7 || mo === 8) return;
  const missed = squad.find((p) => !p.transferListed && aiRoleMissed(p, squad));
  if (missed) missed.transferListed = true;
}

/** Bedarf decken: Jugend, Inland, Ausland – je nach Philosophie und Kasse. */
function actOnNeed(ctx: RoundCtx, club: Club, a: SquadAssessment, need: GroupNeed): boolean {
  const phil = club.coach?.philosophy ?? 'ausgewogen';
  const want = targetStrength(a, need);
  const prospect = bestProspect(ctx.g, club, need.group);
  const canBuy = club.playerIds.length < clubSquadSize(ctx.g, club, ctx.today).max && club.finances.transferBudget > 0 && !hasTransferBan(club, ctx.g.season);
  // Jugend zuerst, wenn das Talent reicht (für Breite) oder der Trainer auf Jugend setzt.
  const youthBar = need.quality ? want.min : want.min - (phil === 'jugend' ? 4 : phil === 'einkauf' ? -2 : 2);
  if (prospect && prospect.overall >= youthBar && (phil !== 'einkauf' || !canBuy)) return promote(ctx, club, prospect, need);
  if (canBuy) {
    // Herkunft des Zugangs: Ligakonkurrent, unterklassiger Verein oder Ausland (je nach Epoche).
    const pAbroad = aiMarketEra(ctx.year).pAbroad;
    const pLower = need.quality ? 0.12 : phil === 'jugend' ? 0.5 : 0.38;
    const r = ctx.rng();
    const order: ('liga' | 'unten' | 'ausland')[] = r < pAbroad ? ['ausland', 'liga', 'unten']
      : r < pAbroad + pLower ? ['unten', 'liga', 'ausland'] : ['liga', 'unten', 'ausland'];
    for (const src of order) {
      if (src === 'liga' && buyDomestic(ctx, club, a, need, want)) return true;
      if (src !== 'liga' && buyExternal(ctx, club, need, want, src)) return true;
    }
  }
  // Notlösung bei echter Lücke: das beste Talent, auch wenn es noch nicht ganz reicht.
  if (prospect && !need.quality && prospect.overall >= want.min - 6) return promote(ctx, club, prospect, need);
  return false;
}

function bestProspect(g: Game, club: Club, group: PosGroup): Player | null {
  let best: Player | null = null;
  for (const id of club.youthPlayerIds ?? []) {
    const p = g.youthPlayers[id];
    if (!p || p.age < 17 || GROUP_OF[p.naturalPosition] !== group) continue;
    if (!best || p.overall + p.potentialStars * 3 > best.overall + best.potentialStars * 3) best = p;
  }
  return best;
}

function promote(ctx: RoundCtx, club: Club, p: Player, need: GroupNeed): boolean {
  const res = promoteYouth(club, p.id, ctx.g.players, ctx.g.youthPlayers, 27, ctx.today);
  if (!res.ok) return false;
  p.contract.weeklyWage = Math.max(p.contract.weeklyWage, Math.round(marketWage(p, ctx.year) * 0.6 * clubWageLevel(club, ctx.year)));
  void need;
  return true;
}

/** Saisonbeginn: Trainer mit Jugend-Philosophie ziehen ihre besten Talente hoch. */
function philosophyYouth(g: Game, club: Club, a: SquadAssessment, today: string, m: AiMarketState): void {
  const phil = club.coach?.philosophy ?? 'ausgewogen';
  // Gute Akademien (Ausbildungsqualität ≥ 60) geben einem weiteren Talent die Chance.
  const n = (phil === 'jugend' ? 1 : 0) + ((club.youthInvest?.quality ?? 0) >= 60 ? 1 : 0);
  const cands = (club.youthPlayerIds ?? []).map((id) => g.youthPlayers[id])
    .filter((p): p is Player => !!p && p.age >= 18 && p.potentialStars >= 3.5 && p.overall >= a.level - 12)
    .sort((x, y) => y.potentialStars - x.potentialStars || y.overall - x.overall);
  for (const p of cands.slice(0, n)) {
    const max = ((s) => Math.min(s.target + 1, s.max))(clubSquadSize(g, club));
    if (club.playerIds.length >= max) break;
    if (promoteYouth(club, p.id, g.players, g.youthPlayers, max, g.calendar.currentDate).ok) m.arrivals[club.id] = (m.arrivals[club.id] ?? 0) + 1;
  }
  void today;
}

// -----------------------------------------------------------------------------
// Kauf im Inland
// -----------------------------------------------------------------------------
/**
 * Gehaltsspielraum (Wunsch Pascal: Stars verteilen sich über realistische Gehälter): Passt das
 * geforderte Wochengehalt in den Gehaltsrahmen der Saison? Ein Geldpolster über 30 % des Umsatzes
 * zählt verteilt auf zwei Jahre mit. Ohne Rahmen (vor dem ersten KI-Haushalt) immer ja. Mit `p`: Mehr als
 * `AI_MAX_DEMAND` × Marktgehalt (× Liga-Niveau) zahlt die KI nicht (überzogene Forderungen eines Stars).
 */
export function aiCanPay(g: Game, club: Club, wage: number, year: number, leaving = 0, p?: Player): boolean {
  if (p && wage > marketWage(p, year) * clubWageLevel(club, year) * AI_MAX_DEMAND) return false;
  const rev = lastRevenue(club, year);
  const cash = Math.max(0, club.finances.balance - 0.3 * rev) / economyScale(year) / 104 / WAGE_OVERHEAD;
  return wage <= aiWageRoom(club, g.players, cash, leaving);
}

export function monthsLeftOf(p: Player, today: string): number {
  const [y, mo] = p.contract.expiryDate.split('-').map(Number);
  const [ty, tm] = today.split('-').map(Number);
  return (y - ty) * 12 + (mo - tm);
}

export function recentlyMoved(p: Player, today: string): boolean {
  const t = p.history?.transfers;
  const last = t?.[t.length - 1]?.date;
  if (!last) return false;
  return Date.parse(today + 'T00:00:00Z') - Date.parse(last + 'T00:00:00Z') < 300 * 86400000;
}

function buyDomestic(ctx: RoundCtx, buyer: Club, a: SquadAssessment, need: GroupNeed, want: { min: number; ideal: number }): boolean {
  const { g, rng, today, year } = ctx;
  const phil = buyer.coach?.philosophy ?? 'ausgewogen';
  const budget = buyer.finances.transferBudget;
  const maxAge = phil === 'jugend' ? 26 : need.quality ? 31 : 29;
  // Urteilsvermögen (game/aiJudgement.ts): schwach geführte Vereine verschätzen sich bei der Stärke und zahlen zu viel.
  const jd = aiJudgeOf(g, buyer.id);
  const seen = (p: Player) => scoutedOverall(jd, buyer.id, p, g.season);
  const cands = ctx.pool.filter((p) => p.clubId !== buyer.id && GROUP_OF[p.naturalPosition] === need.group
    && seen(p) >= want.min && p.age <= maxAge && !p.isYouth && !ctx.busy.has(p.id)
    && !p.contract.preContractClubId && !recentlyMoved(p, today)
    && p.contract.transferValue * 0.85 <= budget && aiForeignRoom(g, buyer, p));
  if (!cands.length) return false;
  // Qualitätsbedarf: Stärkere als das Ideal sind willkommen (wenn bezahlbar und er will).
  const fit = (o: number) => need.quality ? Math.max(0, want.ideal - o) * 2 + Math.max(0, o - want.ideal) * 0.5 : Math.abs(o - want.ideal) * 2;
  const score = (p: Player) => -fit(seen(p)) - p.contract.transferValue / Math.max(1, budget) * 8
    + (phil === 'jugend' ? (26 - p.age) * 0.8 : 0) + (p.transferListed ? 3 : 0) + rng() * 6;
  const ranked = cands.map((p) => ({ p, s: score(p) })).sort((x, y) => y.s - x.s).slice(0, 4);
  for (const { p } of ranked) {
    const seller = g.clubs[p.clubId];
    if (!seller || !isAiClub(g, seller) || seller.playerIds.length < clubSquadSize(g, seller).min || !aiCanLose(g, seller, p)) continue;
    const sSquad = squadOf(g, seller);
    const pos = sellerPosition(p, seller, buyer, { year, monthsLeft: monthsLeftOf(p, today), bosman: bosmanActive(today), squad: sSquad, rival: false, scope: 'germany' });
    if (pos.untouchable && (buyer.reputation ?? 0) < (seller.reputation ?? 0) + 8) continue;
    // Würde der Verkäufer selbst eine Lücke reißen? Dann nur zur vollen Forderung.
    const sNeed = assessSquad(sSquad, seller.tactics?.formation).groups[need.group];
    const thin = sNeed.count <= sNeed.starters + 1;
    const floor = thin ? pos.asking : pos.walkaway;
    const urgency = 1 + clamp(need.score / 100, 0, 0.3);
    const raw = p.contract.transferValue * (1 + rng() * (0.2 + 0.35 * (1 - jd.t))) * urgency;
    const cap = capBase(year, 'germany');
    const maxPay = Math.min(budget, softCap(raw, cap) * frenzy(raw, cap, rng));
    if (maxPay < floor) continue;
    const fee = r5k(clamp((floor + Math.min(pos.asking, maxPay)) / 2, floor, maxPay));
    // Spieler: will er? (Persönlichkeit, Vereinsgröße, Stammplatz, Heimat, Rivalität – game/playerWishesGame.ts)
    const join = willJoin(g, p, buyer, rng);
    if (!join.ok || !aiCanPay(g, buyer, join.wishes.demand.min, year, 0, p)) continue;
    // Medizincheck des Käufers (game/aiMedical.ts): Absage, gesenkte Ablöse oder übersehenes Problem.
    const med = aiMedical(g, p, buyer, fee);
    if (med.act !== 'go') market(g).news.push(aiMedNews(buyer, p, med));
    if (med.act === 'drop') { ctx.busy.add(p.id); continue; }
    const paid = med.fee;
    const name = p.fullName;
    transferPlayer(g, p, seller, buyer, paid, today);
    noteAiMedMiss(g, p, med);
    p.contract.weeklyWage = Math.round(join.wishes.demand.min);
    bookAiSigning(g, buyer, p, today, false, join.wishes.demand);
    ctx.busy.add(p.id);
    reportDeal(ctx, `${buyer.name} verpflichtet ${name} von ${seller.name} (${fmtPrice(paid)})`, paid, name, buyer, seller.name, need, p.id);
    return true;
  }
  return false;
}

// -----------------------------------------------------------------------------
// Kauf im Ausland oder bei unterklassigen Vereinen (Spieler entsteht neu)
// -----------------------------------------------------------------------------
/** Unterklassiger Verein als Herkunft (Ebene unter der Spielerliga, ohne DDR-Staffeln). */
function lowerClubName(g: Game, rng: () => number): string | null {
  const tier = g.leagues?.playerDivision?.tier ?? 1;
  const cands = Object.values(g.simClubs ?? {}).filter((c) => c.tier === tier + 1);
  if (!cands.length) return null;
  return cands[Math.floor(rng() * cands.length)].name;
}

function buyExternal(ctx: RoundCtx, club: Club, need: GroupNeed, want: { min: number; ideal: number }, kind: 'ausland' | 'unten'): boolean {
  const { g, rng, year, today } = ctx;
  const lower = kind === 'unten';
  if (!lower && ddrBorderClosed(g, today) && isDdrClub(g, club.id)) return false; // DDR-Start: vor dem Mauerfall keine Zugänge aus dem Ausland
  // Zuerst echte Weltspieler (game/starMarket.ts): im Ausland bzw. bei den Vereinen der Liga darunter;
  // sonst wie bisher ein erzeugter Zugang. Gehaltsspielraum wie bei jedem Kauf (`aiCanPay`).
  const real = buyWorldPlayer(g, club, need.group, want, need.quality, today, rng, (p, wage) => aiCanPay(g, club, wage, year, 0, p), kind);
  if (real) {
    reportDeal(ctx, lower ? `${club.name} holt ${real.p.fullName} von ${real.from} (${fmtPrice(real.fee)})`
      : `${club.name} holt ${real.p.fullName} (${real.p.nationality}) von ${real.from} (${fmtPrice(real.fee)})`, real.fee, real.p.fullName, club, real.from, need, real.p.id);
    return true;
  }
  const from = lower ? lowerClubName(g, rng) : 'Ausland';
  if (!from) return false;
  // Unterklassige Spieler sind jünger und etwas schwächer; niemand übertrifft das Liganiveau.
  // Fertige Weltklasse kauft man nicht aus dem Nichts: unterklassig höchstens 79, Ausland höchstens 83.
  // Anziehungskraft: Kleine Vereine locken keine fertigen Leistungsträger von außen (Ruf als Obergrenze).
  // Aufsteiger locken mit der neuen Liga auch Spieler über ihrem bisherigen Ruf.
  const pull = club.reputation + (lower ? 8 : 4) + (isPromoted(club, g.season) ? 8 : 0);
  const top = lower ? Math.min(want.ideal - 3, ctx.leagueRef - 4, 79, pull) : Math.min(want.ideal, ctx.leagueRef, 83, pull);
  // Liga-Anker wie bei den Nachrückern: ist die Liga zu stark, kommen etwas schwächere Spieler.
  const strength = Math.round(Math.min(want.min + rng() * Math.max(0, want.ideal - want.min), top) + Math.min(0, ctx.anchor));
  if (strength < want.min - (need.quality ? 1 : 4) + Math.min(0, ctx.anchor)) return false;
  // Unterklassige Zugänge: nach Bosman auch dort viele Ausländer (3. Liga heute ≈ ein Viertel; Realismus-Prüfung 12/2026).
  let origin = pickOrigin(year, rng, lower && !(year >= 1996 && rng() < 0.25));
  for (let i = 0; !lower && i < 6 && origin.nationality === 'GER'; i++) origin = pickOrigin(year, rng);
  if (!lower && origin.nationality === 'GER') origin = ORIGINS.aut ?? origin;
  const posList = GROUP_POS[need.group];
  // Fehleinkauf (game/aiJudgement.ts): Je schwächer die Kaderplanung, desto öfter ist der Zugang schlechter als
  // gedacht – bezahlt wird die erwartete Stärke (fester Zufall, keine Änderung der Zufallsfolge).
  const jd = aiJudgeOf(g, club.id);
  const flopKey = `flop|${club.id}|${today}|${need.group}`;
  const flop = (judgeNoise(flopKey) + 1) / 2 < 0.4 * (1 - jd.t) ? Math.round(2 + (judgeNoise(flopKey + 'x') + 1) * 2) : 0;
  const p = createPlayer({
    id: `${club.id}_${lower ? 'uk' : 'imp'}${year}_${Math.floor(rng() * 1e9)}`, clubId: club.id, pos: posList[Math.floor(rng() * posList.length)],
    age: lower ? 19 + Math.floor(rng() * 7) : 21 + Math.floor(rng() * 8), strength: strength - flop, year, date: today, rng, shirt: 0, origin,
  });
  refreshOverall(p);
  if (!aiForeignRoom(g, club, p)) return false; // Ausländerregel der Saison: dann Inland/unterklassig
  p.contract.transferValue = marketValueFor(p, year);
  const fee = r5k(p.contract.transferValue * (lower ? 0.7 : 1) * (1 + flop * 0.12));
  if (fee > club.finances.transferBudget) return false;
  const wage = Math.max(Math.max(5, Math.round(80 * clubWageLevel(club, year))), Math.round(marketWage(p, year) * Math.max(0.6 * clubWageLevel(club, year), wageRatioOf(g, club))));
  if (!aiCanPay(g, club, wage, year)) return false;
  p.contract.weeklyWage = wage;
  g.players[p.id] = p;
  club.playerIds.push(p.id);
  club.finances.transferBudget -= fee;
  bookTransfer(club, fee, true, p.fullName, today, club.isPlayerControlled);
  recordTransfer(p, from, club.name, Math.round(fee * economyScale(year)), today);
  reportDeal(ctx, lower ? `${club.name} holt ${p.fullName} von ${from} (${fmtPrice(fee)})`
    : `${club.name} holt ${p.fullName} (${p.nationality}) aus dem Ausland (${fmtPrice(fee)})`, fee, p.fullName, club, from, need, p.id);
  return true;
}

export function reportDeal(ctx: RoundCtx, line: string, fee: number, name: string, buyer: Club, from: string, need: GroupNeed | PosGroup, pid?: string): void {
  const group = typeof need === 'string' ? need : need.group;
  const m = market(ctx.g);
  m.news.push(line);
  if (m.news.length > 60) m.news.shift();
  // Spitzentransfers: nur für die Zeitung, nicht im Posteingang (game/newsWire.ts, Paket 8).
  if (fee >= 0.45 * capBase(ctx.year, 'germany')) {
    pushWire(ctx.g, makeMessage({
      date: ctx.today, category: 'transfer', from: 'Sportpresse', relatedId: pid,
      subject: `Spitzentransfer: ${name} wechselt zu ${buyer.name}`,
      shortText: `${fmtPrice(fee)} Ablöse – ${buyer.shortName} verstärkt die ${GROUP_LABEL[group]}.`,
      bodyText: `${buyer.name} hat ${name} von ${from} verpflichtet. Die Ablöse beträgt ${fmtPrice(fee)}.\n\n`
        + `Der Verein hatte Bedarf in der ${GROUP_LABEL[group]}${buyer.coach ? ` – Trainer ${buyer.coach.name} bekommt seinen Wunschspieler` : ''}.`,
    }));
  }
}

// -----------------------------------------------------------------------------
// Abgänge
// -----------------------------------------------------------------------------
function sellSurplus(g: Game, club: Club, a: SquadAssessment, today: string, max: number): number {
  const cands = Object.values(a.groups).flatMap((x) => x.surplus)
    .filter((p) => club.playerIds.includes(p.id))
    .sort((x, y) => (x.overall - x.age * 0.6) - (y.overall - y.age * 0.6));
  let n = 0;
  for (const p of cands) {
    if (n >= max) break;
    const fee = p.age <= 30 ? r5k(p.contract.transferValue * 0.5) : 0;
    const to = p.age >= 30 || p.overall < a.level - 10 ? 'einen unterklassigen Verein' : 'Ausland';
    market(g).news.push(`${club.name} gibt ${p.fullName} ab (${to === 'Ausland' ? 'ins Ausland' : 'unterklassig'})`);
    sellAbroad(g, p, club, to === 'Ausland' ? 'Ausland' : 'unterklassiger Verein', fee, today);
    n++;
  }
  return n;
}

/**
 * Ausländerregel (engine/foreignQuota.ts): Liegt der Verein darüber (Startdaten, Leih-Rückkehr,
 * alter Spielstand), gibt er je Markttag den entbehrlichsten betroffenen Spieler ins Ausland ab.
 * Gelöscht wird nichts sonst; Zugänge danach passen wieder in die Quote.
 */
export function aiForeignTrim(g: Game, club: Club, today: string): boolean {
  const year = quotaYear(g);
  const squad = squadOf(g, club);
  const kind = quotaExcess(squad, year);
  if (!kind || (kind === 'national' && club.playerIds.length <= clubSquadSize(g, club).min + 2)) return false;
  const busy = new Set((personOf(g).transferTalks ?? []).filter((t) => t.phase !== 'done' && t.phase !== 'failed').map((t) => t.playerId));
  const p = squad.filter((x) => quotaCulprit(x, kind, year) && !x.loan && !x.contract.preContractClubId && !busy.has(x.id))
    .sort((x, y) => (x.overall - x.age * 0.3) - (y.overall - y.age * 0.3))[0];
  if (!p) return false;
  const fee = p.age <= 30 ? r5k(p.contract.transferValue * 0.6) : 0;
  market(g).news.push(`${club.name} gibt ${p.fullName} (${p.nationality}) ins Ausland ab – Ausländerregel`);
  sellAbroad(g, p, club, 'Ausland', fee, today);
  return true;
}

/** Sommer: einen alternden Ergänzungsspieler abgeben (Platz für Jüngere). */
/** Mindestbesetzung je Positionsgruppe, die ein Verein beim Abgeben nie unterschreitet. */
const KEEP_MIN: Partial<Record<PosGroup, number>> = { TW: 2, IV: 3, ZM: 3, ST: 2 };

/**
 * Fensterschluss: Liegt der Kader trotz Verkäufen noch über der Obergrenze (Jugend, Leih-Rückkehr,
 * Zugänge über andere Wege), gibt der Verein die entbehrlichsten Spieler ab (Wunsch Pascal:
 * Kadergrößen wirklich halten, moderne 1. Ligen 25–30).
 */
function trimToMax(g: Game, club: Club, max: number, today: string): void {
  let guard = 12;
  while (club.playerIds.length > max && guard-- > 0) {
    const squad = squadOf(g, club);
    const count: Record<string, number> = {};
    for (const p of squad) { const k = GROUP_OF[p.naturalPosition]; count[k] = (count[k] ?? 0) + 1; }
    const v = squad.filter((p) => !(p as any).loan && count[GROUP_OF[p.naturalPosition]] > (KEEP_MIN[GROUP_OF[p.naturalPosition]] ?? 1))
      .sort((x, y) => (x.overall - x.age * 0.6) - (y.overall - y.age * 0.6))[0];
    if (!v) return;
    market(g).news.push(`${club.name} gibt ${v.fullName} ab (Kader zu groß)`);
    sellAbroad(g, v, club, v.age >= 30 ? 'unterklassiger Verein' : 'Ausland', v.age <= 30 ? r5k(v.contract.transferValue * 0.4) : 0, today);
  }
}

function releaseVeteran(g: Game, club: Club, squad: Player[], a: SquadAssessment, today: string): void {
  const v = squad.filter((p) => p.age >= 32 && p.overall < a.level - 4 && club.playerIds.includes(p.id))
    .sort((x, y) => (x.overall - x.age) - (y.overall - y.age))[0];
  if (!v) return;
  market(g).news.push(`${club.name} verabschiedet ${v.fullName} (${v.age}) zu einem unterklassigen Verein`);
  sellAbroad(g, v, club, 'unterklassiger Verein', 0, today);
}

/**
 * Transferfenster schließt: Überzählige abgeben, Notnagel-Auffüllen (Sommer),
 * Taktik an den neuen Kader anpassen. Gibt die Schlagzeilen des Fensters zurück.
 */
export function aiWindowClose(g: Game, today: string): string[] {
  const m = market(g);
  const winter = today.slice(5, 7) === '01';
  const year = Number(today.slice(0, 4));
  for (const club of aiClubs(g)) {
    const a = assessSquad(squadOf(g, club), club.tactics?.formation);
    const size = clubSquadSize(g, club, today);
    if (club.playerIds.length > size.max) sellSurplus(g, club, a, today, club.playerIds.length - size.max);
    trimToMax(g, club, size.max, today);
    if (!winter) fillSquad(g, club, today, size.min);
    if (club.coach) club.tactics = coachTactics(club, g.players, club.coach, year);
  }
  const news = [...m.news];
  m.news = [];
  return news;
}

// -----------------------------------------------------------------------------
// Für KI-Angebote an den Spieler (game/aiOffers.ts)
// -----------------------------------------------------------------------------
/**
 * KI-Vereine, die für diesen Spieler Bedarf haben und sich die Ablöse leisten
 * können – nach Dringlichkeit sortiert.
 */
export function needBidders(g: Game, p: Player, fee: number): Club[] {
  const group = GROUP_OF[p.naturalPosition];
  return aiClubs(g)
    .filter((c) => c.id !== p.clubId && !isHumanClub(g, c.id) && c.finances.transferBudget >= fee && c.playerIds.length < clubSquadSize(g, c).max && aiForeignRoom(g, c, p))
    .map((c) => {
      const a = assessSquad(squadOf(g, c), c.tactics?.formation);
      const need = a.groups[group];
      const fits = p.overall >= targetStrength(a, need).min;
      return { c, s: fits ? need.score : 0 };
    })
    .filter((x) => x.s >= 8)
    .sort((a, b) => b.s - a.s)
    .map((x) => x.c);
}
