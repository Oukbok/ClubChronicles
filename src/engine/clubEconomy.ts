// =============================================================================
// FINANZEN 2.0 — Marke, Erlös-Mix, TV-Verteilung, KI-Haushalt, Fairplay
// -----------------------------------------------------------------------------
// Konventionen (siehe CLAUDE.md):
//   • Kontostand und Buchungen sind NOMINAL (DM bzw. später als EUR angezeigt).
//   • „Preisschilder“ (Gehalt, Marktwert, Transferbudget, Vertragswerte) liegen
//     in 1975-Basis und werden bei Buchung/Anzeige mit economyScale(Jahr) skaliert.
//
// Der Kreislauf (Schwungrad): Erfolg → Marke/Ruf → Sponsoring, Fanartikel, TV,
// Europapokal-Prämien → bessere Spieler → Erfolg. Bremsen ohne Handicaps:
//   • Sättigung (Marken-Multiplikator gedeckelt, abnehmender Grenznutzen),
//   • steigende Gehälter guter Spieler (Gehaltsquote),
//   • KI-Vereine investieren ihre Überschüsse ebenfalls (keine Geldspeicher),
//   • Finanzielles Fairplay ab 2011/12, Lizenzauflagen bei hoher Verschuldung.
// =============================================================================

import { ruleChangesAt } from '../data/timeline';
import { capBase, cappedMarketValue, frenzy, softCap } from './transferMarket';
import { Club, ClubFinances, Player, SeasonFinanceRecord } from '../types';
import { attendanceDemand, clubTier, clubWageLevel, economyScale, tierScale } from './economy';
import { aiWageRoom, allocateAiWages, marketWage, starCapFor, wageBill } from './wageModel';
import { applyFacilityEffects, facilityUpkeep } from './infrastructure';
import { createPlayer } from './playerFactory';
import { refreshOverall } from './development';
import { book, WAGE_OVERHEAD } from './finances';
import { recordTransfer } from './history';
import { squadSizeFor } from './squadSize';

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** Vollwertiger Liga-Verein (keine Amateure des Pokals, keine Auslandsvereine). */
export function isLeagueClub(c: Club): boolean {
  return !c.guest && !c.id.startsWith('am') && !c.id.startsWith('eu_') && !c.id.startsWith('w_'); // Gastvereine: game/worldSquad.ts
}

// Marke, Marke & Ruf nach der Saison, Vermarktung: engine/clubBrand.ts.
export {
  AVG_REVENUE_1975, COMMERCIAL_REST, addBrand, brandStep, brandFromReputation, brandIndex, commercialAnnualFor, commercialMultiplier,
  ensureBrand, internationalWeight, seedStartBrand, updateBrand,
} from './clubBrand';
export type { SeasonOutcome } from './clubBrand';

// -----------------------------------------------------------------------------
// Marktwert & Gehaltsniveau (1975-Basis)
// -----------------------------------------------------------------------------
/**
 * Marktwert in 1975-DM: konvex (alle 5 Stärkepunkte doppelt so teuer), damit
 * Ausnahmespieler wirklich kostbar sind. Stärke 80 ≈ 1 Mio, 90 ≈ 4 Mio, 70 ≈ 250.000.
 */
export function baseMarketValue(p: Player): number {
  const age = p.age;
  const ageF = age < 21 ? 1.5 : age < 24 ? 1.4 : age < 29 ? 1.15 : age < 32 ? 0.7 : 0.35;
  const pot = p.development?.basePotential ?? p.overall;
  const potF = 1 + clamp(pot - p.overall, 0, 25) / 30;
  const v = 1_000_000 * Math.pow(2, (p.overall - 80) / 5) * ageF * potF;
  return Math.max(5000, Math.round(v / 5000) * 5000);
}

/** Marktübliches Wochengehalt (1975-Basis) für einen Spieler: engine/wageModel.ts. */
export { marketWage };

/** Marktwert am deutschen Markt (Rekordkurve, engine/transferMarket.ts). */
export function marketValueFor(p: Player, year: number): number {
  return cappedMarketValue(Math.round(baseMarketValue(p) * intlValueFactor(p, year)), year, 'germany');
}

/** Marktwert-Faktor: Nationalspieler-Aufschlag + abklingender Turnier-Schub. */
/** (game/national/nationalGame.ts) */
export function intlValueFactor(p: Player, year: number): number {
  const I = p.intl;
  if (!I) return 1;
  const active = I.last && year - parseInt(I.last, 10) <= 2;
  const caps = active ? Math.min(0.15, I.caps * 0.005) : 0;
  const boost = I.boost ? I.boost.v * Math.max(0, 1 - (year - I.boost.year) / 2.5) : 0;
  return 1 + caps + boost;
}



/** Marktwerte aller Spieler zum Saisonstart neu bewerten. */
export function refreshMarketValues(players: Record<string, Player>, year = 1975): void {
  for (const p of Object.values(players)) p.contract.transferValue = marketValueFor(p, year);
}

// -----------------------------------------------------------------------------
// Saisonabschluss: Bilanz sichern, Töpfe leeren
// -----------------------------------------------------------------------------
export function revenueOf(fin: ClubFinances): number {
  const i = fin.income;
  return i.ticketSales + i.tvMoney + i.sponsorship + i.merchandise + i.prizeMoney + i.catering
    + i.advertising + (i.commercial ?? 0) + i.membership + i.matchday + (i.events ?? 0) + (i.rent ?? 0) + i.other;
}
function totalOut(fin: ClubFinances): number {
  return Object.values(fin.expenses).reduce((a, b) => a + (b || 0), 0);
}

export function closeSeasonFinances(c: Club, season: string): SeasonFinanceRecord {
  const fin = c.finances;
  const revenue = revenueOf(fin);
  const rec: SeasonFinanceRecord = {
    season,
    income: { ...fin.income },
    expenses: { ...fin.expenses },
    revenue,
    result: revenue + fin.income.transferIncome - totalOut(fin),
    balanceEnd: Math.round(fin.balance),
    wageRatio: revenue > 0 ? (fin.expenses.wages + fin.expenses.staffWages) / revenue : 0,
  };
  if (fin.financing && (fin.financing.in || fin.financing.out)) rec.financing = { ...fin.financing };
  const debt = (c.loans ?? []).reduce((a, l) => a + l.remaining, 0);
  if (debt > 0) rec.debtEnd = Math.round(debt);
  fin.financing = undefined;
  (fin.seasonHistory ??= []).push(rec);
  if (fin.seasonHistory.length > 30) fin.seasonHistory.shift();
  for (const k of Object.keys(fin.income) as (keyof ClubFinances['income'])[]) fin.income[k] = 0;
  for (const k of Object.keys(fin.expenses) as (keyof ClubFinances['expenses'])[]) fin.expenses[k] = 0;
  return rec;
}

/** Umsatz-Schätzung je Liga-Ebene gegenüber der 1. Liga (ohne Bilanz). */
const TIER_REVENUE = [1, 1, 0.4, 0.15, 0.08];

/**
 * Umsatz der Vorsaison (nominal) oder eine Schätzung, wenn es noch keine Bilanz gibt.
 * Die Schätzung berücksichtigt die Liga-Ebene: Ein neu voll simulierter Zweit- oder
 * Drittligist wurde sonst wie ein Erstligist eingeschätzt, die KI zahlte Gehälter für
 * den doppelten bis fünffachen Umsatz und fast die ganze Liga rutschte im ersten Jahr ins Minus.
 */
export function lastRevenue(c: Club, year: number, tier = 1): number {
  const h = c.finances.seasonHistory;
  if (h && h.length) return h[h.length - 1].revenue;
  const tf = TIER_REVENUE[Math.max(1, Math.min(4, Math.round(tier)))];
  // 1975: Ruf 65 ≈ 3,4 Mio., 75 ≈ 4,3 Mio., 86 ≈ 5,6 Mio. DM (Recherche: Median ≈ 4,5 Mio.).
  const rep = c.reputation ?? 50;
  return (400_000 + rep * rep * 700) * economyScale(year) * tf;
}

// Zentrale TV-Vermarktung: engine/tvMoney.ts (Topf nach echten Rechteverträgen, Verteilung).
export { TV_POOL_1975, allocateTv, tvPerformanceWeight, tvPoolBase, tvPoolFor } from './tvMoney';

// -----------------------------------------------------------------------------
// Zinsen auf Schulden (monatlich)
// -----------------------------------------------------------------------------
export function bookDebtInterest(c: Club, date: string, track: boolean): number {
  if (c.finances.balance >= 0) return 0;
  const interest = Math.round(-c.finances.balance * 0.0065); // ≈ 8 % p. a.
  if (interest > 0) book(c.finances, date, -interest, 'interest', 'Zinsen (Überziehung)', track);
  return interest;
}

// -----------------------------------------------------------------------------
// Finanzielles Fairplay & Lizenz
// -----------------------------------------------------------------------------
export const FFP_START_YEAR = 2011;
/** Richtwert der Gehaltsquote (Anzeige Bilanz); die gültige Grenze steht in der Chronik (`ruleChangesAt().wageCap`). */
export const WAGE_CAP = 0.7;

export interface LicenseVerdict { level: 'ok' | 'warning' | 'ban'; text: string }

/**
 * Prüft nach Saisonende Fairplay (ab 2011/12: Ergebnis der letzten drei Saisons
 * darf höchstens 5 % des Umsatzes negativ sein) und die Verschuldung (alle Epochen:
 * Kontostand unter −40 % des Jahresumsatzes → Lizenz nur mit Transfersperre).
 */
export function checkLicense(c: Club, newSeason: string, year: number, opts: { inEurope?: boolean } = {}): LicenseVerdict {
  const fin = c.finances;
  const h = fin.seasonHistory ?? [];
  const last = h[h.length - 1];
  const ffp = (fin.ffp ??= { warnings: 0 });
  ffp.banSeason = undefined;
  ffp.note = undefined;
  // Kurzfristige Kredite (Betriebsmittel, Transfers) zählen wie das Minus auf dem Konto – sonst
  // ließe sich die Auflage mit einem Kredit umgehen (engine/credit.ts).
  const shortDebt = (c.loans ?? []).reduce((a, l) => a + (l.kind === 'liquidity' || l.kind === 'transfer' ? l.remaining : 0), 0);
  if (last && fin.balance - shortDebt < -0.4 * last.revenue) {
    ffp.banSeason = newSeason;
    ffp.note = 'Lizenzauflage wegen Überschuldung';
    return { level: 'ban', text: 'Der Verband erteilt die Lizenz nur unter Auflagen: Wegen der hohen Verschuldung darfst du in dieser Saison keine Ablösesummen zahlen.' };
  }
  // Kaderkostenquote aus der Chronik (data/timeline.ts): ab 2023/24 für Europapokal-Teilnehmer (90 → 80 → 70 %),
  // fiktiv ab 2034/35 für alle Vereine der Liga statt der Verlustgrenze des Fairplays.
  const rc = ruleChangesAt(year);
  const cap = rc.wageCap ?? 0;
  const capAll = cap > 0 && rc.wageCapScope === 'all';
  if (cap > 0 && (capAll || opts.inEurope) && last && last.wageRatio > cap) {
    ffp.warnings++;
    const pctCap = Math.round(cap * 100);
    if (ffp.warnings >= 2) {
      ffp.banSeason = newSeason; ffp.note = 'Kaderkostenquote überschritten: Transfersperre'; ffp.warnings = 1;
      return { level: 'ban', text: `Die Kaderkostenquote lag erneut über ${pctCap} % des Umsatzes. Für diese Saison gilt eine Transfersperre.` };
    }
    return { level: 'warning', text: `Die Kaderkostenquote (Gehälter von Spielern und Stab ÷ Umsatz) liegt bei ${Math.round(last.wageRatio * 100)} % (erlaubt: ${pctCap} %${capAll ? '' : ' für Europapokal-Teilnehmer'}). Bei einem weiteren Verstoß droht eine Transfersperre.` };
  }
  if (year >= FFP_START_YEAR && !capAll && h.length >= 3) {
    const recent = h.slice(-3);
    const res = recent.reduce((a, r) => a + r.result, 0);
    const rev = recent.reduce((a, r) => a + r.revenue, 0);
    if (res < -0.05 * rev) {
      ffp.warnings++;
      if (ffp.warnings >= 2) {
        ffp.banSeason = newSeason;
        ffp.note = 'Finanzielles Fairplay: Transfersperre';
        ffp.warnings = 1;
        return { level: 'ban', text: 'Finanzielles Fairplay: Die Verluste der letzten drei Spielzeiten liegen erneut über der Toleranz. Für diese Saison gilt eine Transfersperre (keine Ablösen).' };
      }
      return { level: 'warning', text: 'Finanzielles Fairplay: Die Verluste der letzten drei Spielzeiten überschreiten die Toleranz. Bei einem weiteren Verstoß droht eine Transfersperre.' };
    }
    ffp.warnings = Math.max(0, ffp.warnings - 1);
  }
  return { level: 'ok', text: '' };
}

export function hasTransferBan(c: Club, season: string): boolean {
  return c.finances.ffp?.banSeason === season;
}

// -----------------------------------------------------------------------------
// KI-Haushalt: Überschüsse investieren, Schulden abbauen
// -----------------------------------------------------------------------------
export interface AiEconomyContext {
  clubs: Record<string, Club>;
  players: Record<string, Player>;
  managedClubId: string;
  /** Alle Vereine, die ein Mensch führt (Mehrspieler, game/humanData.ts `humanClubIds`). Fehlt = nur `managedClubId`. */
  humanClubIds?: string[];
  season: string;
  date: string;
  year: number;
  rng: () => number;
  /** Eigenen Verein ebenfalls automatisch führen (nur Simulation/Tests). */
  autoManageMine?: boolean;
  /** Stadion des eigenen Vereins baut der Manager selbst (Blöcke, game/stadiumGame.ts) – kein pauschaler Rangausbau. */
  manualStadiumMine?: boolean;
  /** Überschüsse nicht pauschal investieren – das übernimmt die Kaderplanung (game/aiClubs.ts). */
  skipInvest?: boolean;
  /** Liga-Ebene der voll simulierten Liga (1 = 1. Liga), für Umsatz-Schätzungen. */
  tier?: number;
  /**
   * Jahreskosten des echten Mitarbeiterstabs je Verein (nominal, game/staffAi.ts `aiStaffPayroll` × 12).
   * Fester Posten wie Stadion und Gelände: Der Gehaltsrahmen der Spieler ist, was danach bleibt.
   */
  staffAnnual?: Record<string, number>;
  /** Ausländerregel der KI (game/aiForeign.ts): passt der Spieler in den Kader? Fehlt = frei. */
  room?: (c: Club, p: Player) => boolean;
  /** Spieler verlässt das Spiel (ablösefrei/verkauft ins Ausland) – vor dem Entfernen (game/formerPlayers.ts). */
  onLeave?: (p: Player) => void;
}

/**
 * Höchstgehalt der KI je Spieler als Vielfaches des Marktgehalts: bis 1990 1,4 (Stars der
 * 1980er ≈ 0,3–0,55 Mio. DM; ein reicher Verein zahlt dann allen etwas mehr statt einem
 * Star das Doppelte), nach Bosman bis 2005 auf das Dreifache.
 */
export function wageCapFactor(year: number): number {
  return year < 1990 ? 1.4 : 1.4 + 1.6 * clamp((year - 1990) / 15, 0, 1);
}

const MIN_KEEP = 20;
/** Grund-Gehaltsquote der KI (Spieler + Betreuerstab, Anteil am Vorjahresumsatz). */
export const AI_WAGE_QUOTA = 0.71;
/**
 * Liquiditätsreserve der KI (Anteil am Jahresumsatz), die zum Saisonstart auf dem
 * Konto bleibt. Darüber wird investiert (Zugänge, Gehälter, Gelände). Vorher 0,6:
 * KI-Vereine saßen dauerhaft auf rund einem Jahresumsatz Guthaben (Geld-Horten),
 * kein Verein geriet je ins Minus. Weil die Vereine während der Saison Überschüsse
 * erwirtschaften, liegt das Guthaben am Saisonende trotzdem bei rund 40–50 % des Umsatzes.
 */
export const AI_RESERVE = 0.1;
/** Anteil des Überschusses, den KI-Vereine mit Kaderplanung in Gelände/Stadion stecken. */
const AI_BUILD_SHARE = 0.25;

function squadRankValue(c: Club, players: Record<string, Player>, rank: number): number {
  const ovr = c.playerIds.map((id) => players[id]?.overall ?? 0).sort((a, b) => b - a);
  return ovr[Math.min(rank, ovr.length - 1)] ?? 60;
}

/** Probe für „noch Platz für einen Ausländer?“ (Nicht-Europäer ohne Stationen im Land). */
const FOREIGN_PROBE = { id: '_quota_probe', nationality: 'BRA', history: { stations: [] } } as unknown as Player;

function movePlayer(p: Player, from: Club | null, to: Club | null, feeNominal: number, ctx: AiEconomyContext, abroad: string): void {
  if (from) {
    from.playerIds = from.playerIds.filter((x) => x !== p.id);
    if (feeNominal > 0) book(from.finances, ctx.date, feeNominal, 'transfer_income', `Transfer: Abgang ${p.fullName}`, humanIn(ctx, from.id));
  }
  if (to) {
    to.playerIds.push(p.id);
    if (feeNominal > 0) book(to.finances, ctx.date, -feeNominal, 'transfer_expense', `Transfer: Verpflichtung ${p.fullName}`, humanIn(ctx, to.id));
    p.clubId = to.id;
    // Gehalt im Gefüge des neuen Vereins: am Mittel des Kaders ausgerichtet.
    const mates = to.playerIds.map((id) => ctx.players[id]).filter((m) => m && m.id !== p.id);
    const avgRatio = mates.length ? mates.reduce((a, m) => a + m.contract.weeklyWage / Math.max(1, marketWage(m, ctx.year)), 0) / mates.length : 1;
    p.contract.weeklyWage = Math.round(marketWage(p, ctx.year) * Math.max(0.3 * clubWageLevel(to, ctx.year), avgRatio) * 1.1);
    p.contract.satisfaction = 75;
    p.transferListed = false;
  } else {
    ctx.onLeave?.(p);
    delete ctx.players[p.id];
  }
  recordTransfer(p, from?.name ?? abroad, to?.name ?? abroad, feeNominal, ctx.date);
}

/** Torhüter je Kader, die ein Verein mindestens hält (Stammtorwart + Ersatz). */
const MIN_KEEPERS = 2;

function keeperCount(c: Club, players: Record<string, Player>): number {
  return c.playerIds.filter((id) => players[id]?.naturalPosition === 'TW').length;
}

/**
 * Torhüter sichern: Kaderpflege (game/squads.ts) füllt nur bis 20 Spieler auf, und
 * Zukäufe/Jugend kommen auf beliebigen Positionen. Ohne diese Regel verlor ein Verein
 * nach dem Karriereende seines einzigen Torwarts dauerhaft den Torhüter (Feldspieler
 * im Tor, 150+ Gegentore). Fehlt ein Torwart, holt die KI einen passenden:
 * zuerst einen Ersatzmann eines Liga-Vereins mit drei oder mehr Torhütern, sonst
 * aus dem Ausland (Stammkraft auf Höhe der Startelf, Ersatz etwas schwächer).
 */
function secureKeepers(c: Club, league: Club[], ctx: AiEconomyContext, scale: number): string | null {
  let note: string | null = null;
  for (let k = 0; k < MIN_KEEPERS && keeperCount(c, ctx.players) < MIN_KEEPERS; k++) {
    const have = keeperCount(c, ctx.players);
    const starter = squadRankValue(c, ctx.players, 10);
    const strength = have === 0 ? starter : Math.max(50, starter - 6);
    const affordable = (fee: number) => fee <= Math.max(0, c.finances.balance) * 0.5;
    const spare = league
      .filter((s) => s.id !== c.id && !humanIn(ctx, s.id) && keeperCount(s, ctx.players) > MIN_KEEPERS)
      .flatMap((s) => s.playerIds.map((id) => ctx.players[id]).filter((p) => p?.naturalPosition === 'TW'))
      .filter((p) => p.overall >= strength - 4 && p.age <= 33 && affordable(p.contract.transferValue * scale) && (ctx.room?.(c, p) ?? true))
      .sort((a, b) => b.overall - a.overall)[0];
    if (spare) {
      const seller = ctx.clubs[spare.clubId];
      // Nicht den Stammtorwart des Verkäufers: nur dessen Ersatzleute.
      const best = seller.playerIds.map((id) => ctx.players[id]).filter((p) => p?.naturalPosition === 'TW').sort((a, b) => b.overall - a.overall)[0];
      if (best && best.id !== spare.id) {
        movePlayer(spare, seller, c, Math.round(spare.contract.transferValue * scale), ctx, 'Ausland');
        note = `${c.name} verpflichtet Torwart ${spare.fullName} von ${seller.name}.`;
        continue;
      }
    }
    const p = createPlayer({
      id: `${c.id}_t${ctx.year}_tw${k}_${Math.floor(ctx.rng() * 1e6)}`, clubId: c.id, pos: 'TW',
      age: 23 + Math.floor(ctx.rng() * 9), strength, year: ctx.year, date: ctx.date, rng: ctx.rng, shirt: 0,
      domestic: (ctx.room && !ctx.room(c, FOREIGN_PROBE)) || undefined,
    });
    refreshOverall(p);
    p.contract.transferValue = marketValueFor(p, ctx.year);
    // Kann sich der Verein die Ablöse nicht leisten, kommt ein ablösefreier Torwart.
    const fee = affordable(p.contract.transferValue * scale) ? Math.round(p.contract.transferValue * scale) : 0;
    ctx.players[p.id] = p;
    p.clubId = '';
    movePlayer(p, null, c, fee, ctx, 'Ausland');
    if (have === 0) note = `${c.name} holt Torwart ${p.fullName} aus dem Ausland.`;
  }
  return note;
}

/** Schwächsten/ältesten überzähligen Spieler abgeben (ablösefrei ins Ausland). */
function trimSquad(c: Club, ctx: AiEconomyContext): void {
  const max = squadSizeFor(c.id, ctx.year, ctx.tier ?? 1, c.reputation ?? 65).max + 2;
  while (c.playerIds.length > max) {
    const keepers = keeperCount(c, ctx.players);
    const worst = c.playerIds.map((id) => ctx.players[id])
      .filter((p) => p && !(p.naturalPosition === 'TW' && keepers <= MIN_KEEPERS))
      .sort((a, b) => (a.overall - a.age * 0.4) - (b.overall - b.age * 0.4))[0];
    if (!worst) break;
    movePlayer(worst, c, null, 0, ctx, 'Ausland');
  }
}

/**
 * Haushaltsführung der KI-Vereine zum Saisonstart. Gibt Schlagzeilen zurück
 * (große Transfers), damit die Liga lebendig wirkt.
 */
/** Führt ein Mensch diesen Verein? (wie `isHumanClub` in game/humanData.ts, nur aus dem Kontext). */
const humanIn = (ctx: AiEconomyContext, id: string) => id === ctx.managedClubId || !!ctx.humanClubIds?.includes(id);

export function runAiEconomy(ctx: AiEconomyContext): string[] {
  const news: string[] = [];
  const scale = economyScale(ctx.year);
  const league = Object.values(ctx.clubs).filter(isLeagueClub);
  const isAi = (c: Club) => !humanIn(ctx, c.id) || !!ctx.autoManageMine;

  // Gehälter der KI-Vereine: Vertragsverlängerungen. Die Verteilung folgt der Leistung
  // (marketWage), die Summe dem Umsatz des Vereins (Gehaltsquote ~58 %, reiche Vereine
  // etwas mehr). So können sich auch Drittligisten ihren Kader leisten.
  // Umsatz-Median der Liga: Große Vereine haben eine niedrigere Personalquote (FC Bayern 2024/25:
  // 47 % des Umsatzes ohne Transfers, Liga ≈ 55–60 %) und stecken Überschüsse eher in Ablösen.
  const revs = league.map((x) => lastRevenue(x, ctx.year, ctx.tier)).sort((a, b) => a - b);
  const medRev = Math.max(1, revs[revs.length >> 1] ?? 1);
  for (const c of league) {
    if (!isAi(c)) continue;
    // Aufsteiger planen mit dem Umsatz der neuen Liga (mind. 80 % des Medians): vorher blieb ihr Gehaltsrahmen auf
    // Zweitliga-Niveau, und fast jeder bessere Zugang scheiterte am Gehalt (Realismus 12/2026).
    const rev = c.promotedSeason && c.promotedSeason === ctx.season ? Math.max(lastRevenue(c, ctx.year, ctx.tier), 0.8 * medRev) : lastRevenue(c, ctx.year, ctx.tier);
    const rich = Math.max(0, (c.finances.balance - AI_RESERVE * rev) / Math.max(1, rev));
    const rel = rev / medRev;
    // Gehälter aus dem Umsatz nach Betriebs- und Vermarktungskosten (Wareneinsatz, Sponsorenbetreuung,
    // Verwaltung): Große Marken haben mehr davon – ihre Personalquote liegt deshalb niedriger (FC Bayern ≈ 47 %).
    const ops = c.finances.seasonHistory?.slice(-1)[0]?.expenses.operations ?? 0;
    const netRev = Math.max(0.5 * rev, rev - ops);
    // Wohlhabende Vereine zahlen deutlich mehr (Stabilisator gegen Geld-Horten); ab Bosman
    // (1996) fließt Geld, das früher in Ablösen ging, in höhere Gehälter.
    const big = clamp(rel - 1, 0, 3);
    // Unterklassige: ein Geldregen (Spielerverkauf) erhöht die Gehälter kaum – sonst bleiben nach
    // dem Ausgeben strukturelle Verluste.
    const low = (ctx.tier ?? 1) >= 3;
    const quota = AI_WAGE_QUOTA - 0.05 * big + Math.min(low ? 0.08 : 0.25, rich * 0.5) * clamp(1.75 - 0.35 * rel, 0.3, 1)
      + (ctx.year >= 1996 ? 0.04 : 0) - (c.finances.balance < 0 ? 0.06 : 0);
    // Kein Gehaltsrahmen über das hinaus, was nach den festen Kosten der Vorsaison (Stadion, Gelände,
    // Nachwuchs, Verwaltung, Betrieb) übrig bleibt – sonst rutschen Dritt- und Viertligisten mit
    // großem Gelände dauerhaft ins Minus (Gehaltsquote 1,0–1,4). Wohlhabende Vereine dürfen darüber.
    const last = c.finances.seasonHistory?.slice(-1)[0];
    const fixed = last ? last.expenses.stadiumMaintenance + (last.expenses.facilities ?? 0) + last.expenses.trainingFacilities
      + last.expenses.other + (last.expenses.operations ?? 0) + (last.expenses.interest ?? 0) : 0;
    const room = last && (rich < 0.3 || low) ? Math.max(0.35 * rev, rev - fixed - 0.03 * rev) : Infinity;
    // Der Personalrahmen (Quote) deckt Spieler UND Mitarbeiterstab: Ein teurer Stab geht vom Spielerkader ab
    // (wie im echten Verein), höchstens bis auf 80 % des Rahmens – Spitzengehälter bleiben bezahlbar.
    const frame = Math.min(quota * netRev, room);
    const staff = Math.min(0.2 * frame, ctx.staffAnnual?.[c.id] ?? 0);
    const budgetWeekly = (frame - staff) / scale / 52 / WAGE_OVERHEAD;
    const squad = c.playerIds.map((id) => ctx.players[id]).filter(Boolean);
    // Gehaltsgefälle je Epoche steckt im Marktgehalt (engine/wageModel.ts: 1975 flach, nach Bosman steil).
    // Stars bekommen mindestens 80 % ihres Marktgehalts, ein kleiner Teil des Rahmens bleibt für Zugänge frei.
    c.finances.aiWageFrame = Math.round(budgetWeekly);
    const level = clubWageLevel(c, ctx.year);
    // Star-Obergrenze nach Vereinskraft (engine/wageModel.ts `starCapFor`): große Vereine zahlen Stars bis 1,4 × Markt.
    const targets = allocateAiWages(squad, (p) => marketWage(p, ctx.year), budgetWeekly, level, wageCapFactor(ctx.year), starCapFor(c.reputation ?? 60));
    // Untergrenze (Amateurvertrag) auf dem Gehaltsniveau der Liga.
    const minWage = Math.max(5, Math.round(80 * level));
    for (const p of squad) {
      const target = targets.get(p.id) ?? p.contract.weeklyWage;
      // Verschuldete Vereine kürzen schneller (Gehaltsverzicht, Abgänge, günstige Verlängerungen).
      // Liegt die Gehaltsquote schon über dem Umsatz-Rahmen (z. B. nach einem Abstieg), wird schneller gekürzt.
      const over = (c.finances.seasonHistory?.slice(-1)[0]?.wageRatio ?? 0) > 0.85;
      // Weit über dem Ziel (z. B. Wechsel-Aufschlag eines Stars über der Obergrenze): ebenfalls schneller zurück.
      const speed = (c.finances.balance < 0 || over || p.contract.weeklyWage > 1.2 * target) && target < p.contract.weeklyWage ? 0.8 : target > p.contract.weeklyWage ? 0.7 : 0.5;
      const next = Math.round(p.contract.weeklyWage + (target - p.contract.weeklyWage) * speed);
      p.contract.weeklyWage = Math.max(minWage, next);
    }
  }

  // 0) Jeder Kader braucht zwei Torhüter (siehe secureKeepers).
  for (const c of league) {
    if (!isAi(c)) continue;
    const note = secureKeepers(c, league, ctx, scale);
    if (note) news.push(note);
    trimSquad(c, ctx);
  }

  // 0b) Verschuldete Vereine bauen teure Einrichtungen zurück (nach einem Abstieg
  //     fraß der Unterhalt eines Erstliga-Geländes sonst den halben Umsatz).
  //     Auch ohne Schulden: Frisst der Unterhalt mehr als 12 % des Umsatzes (Dritt-/Viertligist mit
  //     einem Gelände aus besseren Zeiten oder nach einem Transfer-Geldregen), baut der Verein zurück.
  for (const c of league) {
    if (!isAi(c) || !c.infrastructure) continue;
    const rev = Math.max(1, lastRevenue(c, ctx.year, ctx.tier));
    const limit = c.finances.balance < 0 ? 0.08 : 0.12;
    for (let step = 0; step < 2; step++) {
      const upkeepYear = facilityUpkeep(c, tierScale(scale, clubTier(c), 'matchday')) * 12;
      if (upkeepYear < limit * rev) break;
      const keys = (['trainingCenter', 'youthAcademy', 'medical', 'merchandising', 'rehaCenter', 'nlz', 'performanceCenter', 'dataCenter'] as const)
        .filter((k) => (c.infrastructure[k] ?? 1) > 1)
        .sort((a, b) => (c.infrastructure[b] ?? 1) - (c.infrastructure[a] ?? 1));
      if (!keys.length) break;
      (c.infrastructure as any)[keys[0]] = (c.infrastructure[keys[0]] ?? 1) - 1;
      applyFacilityEffects(c); // Anlagenqualität folgt der Stufe (sonst erst nach dem Laden)
    }
  }

  // 1) Verschuldete Vereine verkaufen.
  for (const c of league) {
    if (!isAi(c)) continue;
    let guard = 0;
    while (c.finances.balance < 0 && guard++ < 3 && c.playerIds.length > MIN_KEEP - 2) {
      const keepers = keeperCount(c, ctx.players);
      const sell = c.playerIds.map((id) => ctx.players[id]).filter((p) => p && !(p.naturalPosition === 'TW' && keepers <= MIN_KEEPERS))
        .sort((a, b) => b.contract.transferValue - a.contract.transferValue)[0];
      if (!sell) break;
      const domestic = Math.round(sell.contract.transferValue * scale);
      // Käufer: reichster KI-Verein mit Platz und Geld, sonst Ausland (zahlt nach der Weltkurve).
      const buyer = league
        .filter((b) => b.id !== c.id && isAi(b) && !hasTransferBan(b, ctx.season) && b.playerIds.length < squadSizeFor(b.id, ctx.year, ctx.tier ?? 1, b.reputation ?? 65).max
          && b.finances.balance - domestic > 0.3 * lastRevenue(b, ctx.year, ctx.tier) && (ctx.room?.(b, sell) ?? true))
        .sort((a, b) => b.finances.balance - a.finances.balance)[0] ?? null;
      const abroad = Math.round(Math.max(sell.contract.transferValue, cappedMarketValue(baseMarketValue(sell), ctx.year, 'world') * 0.8) * scale);
      const fee = buyer ? domestic : abroad;
      movePlayer(sell, c, buyer, fee, ctx, 'Ausland');
      news.push(`${c.name} muss sparen: ${sell.fullName} wechselt ${buyer ? 'zu ' + buyer.name : 'ins Ausland'}.`);
    }
  }

  // 1b) Gehaltsrahmen gesprengt (Wunsch Pascal: keine feste Grenze für Stars, sondern realistische
  //     Gehälter): Kann ein Verein seine Stars nicht mehr bezahlen (Gehälter > 115 % des Rahmens, z. B. nach
  //     Umsatzeinbruch oder zu vielen Stars), gibt er den teuersten ab – an einen KI-Verein mit Gehaltsspielraum
  //     und Geld, sonst ins Ausland. Der Käufer bekommt einen Star, der Verkäufer Geld für neue.
  for (const c of league) {
    if (!isAi(c) || c.finances.aiWageFrame == null) continue;
    for (let guard = 0; guard < 2 && c.playerIds.length > MIN_KEEP; guard++) {
      if (wageBill(c, ctx.players) <= 1.15 * c.finances.aiWageFrame) break;
      const keepers = keeperCount(c, ctx.players);
      const sell = c.playerIds.map((id) => ctx.players[id]).filter((p) => p && !(p.naturalPosition === 'TW' && keepers <= MIN_KEEPERS))
        .sort((a, b) => b.contract.weeklyWage - a.contract.weeklyWage)[0];
      if (!sell) break;
      const domestic = Math.round(sell.contract.transferValue * scale);
      const wish = marketWage(sell, ctx.year);
      const buyer = league
        .filter((b) => b.id !== c.id && isAi(b) && !hasTransferBan(b, ctx.season) && b.playerIds.length < squadSizeFor(b.id, ctx.year, ctx.tier ?? 1, b.reputation ?? 65).max
          && b.finances.balance - domestic > 0.3 * lastRevenue(b, ctx.year, ctx.tier) && (ctx.room?.(b, sell) ?? true)
          && aiWageRoom(b, ctx.players) >= wish * clubWageLevel(b, ctx.year))
        .sort((a, b) => b.finances.balance - a.finances.balance)[0] ?? null;
      const abroad = Math.round(Math.max(sell.contract.transferValue, cappedMarketValue(baseMarketValue(sell), ctx.year, 'world') * 0.8) * scale);
      movePlayer(sell, c, buyer, buyer ? domestic : abroad, ctx, 'Ausland');
      if (buyer) sell.contract.weeklyWage = Math.round(Math.min(sell.contract.weeklyWage, wish * wageCapFactor(ctx.year)));
      news.push(`${c.name} kann das Gehalt nicht mehr zahlen: ${sell.fullName} wechselt ${buyer ? 'zu ' + buyer.name : 'ins Ausland'}.`);
    }
  }

  // 2) Überschüsse investieren (max. zwei Zugänge je Verein).
  // Bezug für Auslands-Zugänge: typisches Stammspieler-Niveau der Liga, damit Importe
  // die Liga nicht über die Jahre aufblähen (keine Stärke-Inflation).
  const elevenths = league.map((c) => squadRankValue(c, ctx.players, 10)).sort((a, b) => a - b);
  const leagueRef = elevenths[Math.floor(elevenths.length * 0.75)] ?? 72;
  const order = [...league].sort((a, b) => b.finances.balance - a.finances.balance);
  for (const c of ctx.skipInvest ? [] : order) {
    if (!isAi(c) || hasTransferBan(c, ctx.season)) continue;
    const rev = lastRevenue(c, ctx.year, ctx.tier);
    for (let k = 0; k < 2; k++) {
      const surplus = c.finances.balance - AI_RESERVE * rev;
      if (surplus < 0.05 * rev) break;
      const budget = surplus * 0.6;
      const need = squadRankValue(c, ctx.players, 13); // 14. Spieler = Breite
      const starter = squadRankValue(c, ctx.players, 10);
      const aim = Math.max(need + 3, Math.min(starter + 4, need + 10));
      let bought = false;
      // a) Inland: besserer Spieler eines schwächeren KI-Vereins, der ihn abgeben kann.
      if (ctx.rng() < 0.55) {
        const cands = league
          .filter((s) => s.id !== c.id && !humanIn(ctx, s.id) && s.playerIds.length > MIN_KEEP)
          .flatMap((s) => s.playerIds.map((id) => ctx.players[id]).filter((p) => p && !(p.naturalPosition === 'TW' && keeperCount(s, ctx.players) <= MIN_KEEPERS)))
          .filter((p) => p.overall >= aim && p.age <= 30 && p.contract.transferValue * scale * 1.25 <= budget)
          .sort((a, b) => b.overall - a.overall || a.contract.transferValue - b.contract.transferValue);
        const p = cands[Math.floor(ctx.rng() * Math.min(3, cands.length))];
        if (p) {
          const seller = ctx.clubs[p.clubId];
          // Aufpreis je nach Verhandlung; Spitzendeals können die Rekordkurve übertreffen.
          let base = p.contract.transferValue * (1.05 + ctx.rng() * 0.2);
          const capDe = capBase(ctx.year, 'germany');
          base = softCap(base, capDe * 0.92) * frenzy(base, capDe, ctx.rng);
          const fee = Math.round(Math.min(base * scale, budget));
          movePlayer(p, seller, c, fee, ctx, 'Ausland');
          if (fee > 0.15 * rev) news.push(`${c.name} verpflichtet ${p.fullName} von ${seller.name}.`);
          bought = true;
        }
      }
      // b) Ausland: Neuzugang passender Stärke, Ablöse fließt aus der Liga ab.
      if (!bought) {
        if (ctx.rng() < 0.4) break; // nicht jeder Überschuss findet einen passenden Auslandsspieler
        const strength = Math.min(aim + Math.floor(ctx.rng() * 3), leagueRef + 2);
        if (strength <= need) break;
        const age = 21 + Math.floor(ctx.rng() * 8);
        const p = createPlayer({
          id: `${c.id}_t${ctx.year}_${k}_${Math.floor(ctx.rng() * 1e6)}`, clubId: c.id,
          pos: (['IV', 'ZM', 'MS', 'RV', 'LA', 'OM', 'DM', 'TW'] as const)[Math.floor(ctx.rng() * 8)],
          age, strength, year: ctx.year, date: ctx.date, rng: ctx.rng, shirt: 0,
        });
        refreshOverall(p);
        p.contract.transferValue = marketValueFor(p, ctx.year);
        const fee = Math.round(p.contract.transferValue * scale);
        if (fee > budget) break;
        ctx.players[p.id] = p;
        p.clubId = '';
        movePlayer(p, null, c, fee, ctx, 'Ausland');
        if (fee > 0.15 * rev) news.push(`${c.name} holt ${p.fullName} aus dem Ausland.`);
      }
      trimSquad(c, ctx);
    }
  }

  // 3) Reiche Vereine bauen aus und zahlen mehr (Geld bleibt nicht auf dem Konto liegen):
  //    Gelände/Stadion ausbauen, Gehälter über Markt (Prämien, Spitzengehälter).
  for (const c of league) {
    if (!isAi(c)) continue;
    const rev = lastRevenue(c, ctx.year, ctx.tier);
    const excess = c.finances.balance - AI_RESERVE * rev;
    if (excess <= 0) continue;
    const ratio = excess / Math.max(1, rev);
    // Plant die Manager-KI den Kader (skipInvest), bleibt der größere Teil des Überschusses
    // fürs Transferbudget (game/aiClubs.ts) – sonst ginge fast alles in den Ausbau.
    const spend = Math.round(excess * (ctx.skipInvest ? AI_BUILD_SHARE : 0.85));
    const keys = (['trainingCenter', 'medical', 'merchandising'] as const) // Jugend: game/youthInvest.ts
      .filter((k) => (c.infrastructure?.[k] ?? 1) < 5);
    // Nur ausbauen, wenn der Unterhalt danach tragbar bleibt (≤ 8 % des Umsatzes).
    const upkeepNow = c.infrastructure ? facilityUpkeep(c, tierScale(scale, clubTier(c), 'matchday')) * 12 : 0;
    const blocked = keys.length > 0 && upkeepNow >= 0.08 * rev;
    if (keys.length && !blocked) {
      const k = keys[Math.floor(ctx.rng() * keys.length)];
      (c.infrastructure as any)[k] = (c.infrastructure?.[k] ?? 1) + 1;
      applyFacilityEffects(c); // Anlagenqualität folgt der Stufe (sonst erst nach dem Laden)
    }
    // Ränge nur erweitern, wenn das Stadion (fast) voll ist – sonst wüchsen Zuschauerzahl
    // und Stadionumsatz allein durch den Ausbau.
    const util = (c.stadium.averageAttendanceRate ?? 0.5) * attendanceDemand(ctx.year);
    const ranks = c.stadium.capacity < 75000 && util >= 0.85 && !(ctx.manualStadiumMine && humanIn(ctx, c.id));
    if (ranks) c.stadium.capacity = Math.round(c.stadium.capacity * 1.06 / 100) * 100;
    // Kein Bau möglich (Unterhalt zu hoch): Geld bleibt für Kader und Rücklagen.
    if (!blocked || ranks) book(c.finances, ctx.date, -spend, 'facilities', 'Ausbau Vereinsgelände und Stadion', false);
    void ratio;
  }
  return news;
}
