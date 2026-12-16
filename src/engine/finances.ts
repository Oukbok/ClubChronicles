// =============================================================================
// Club Chronicles — Finanz-Engine
// =============================================================================
// Bucht Einnahmen und Ausgaben fortlaufend über die Saison und schreibt den
// Kontostand real fort. Alle Grundwerte in 1975-DM (Recherche
// docs/research/finances-research-1975.md: Erstligist ≈ 4,5 Mio. DM Umsatz,
// Spanne ≈ 1,7–8,3 Mio.), gebucht nominal mit der Skala des Buchungsjahres.
//
// EINNAHMEN
//   • Stadioneinnahmen  = Zuschauer × Ticketpreis   (pro Heimspiel)
//   • Fanartikel        = Zuschauer × ProKopf(rep,Erfolg) (pro Heimspiel)
//   • TV-/Mediengelder  = kleiner Pauschalbetrag je Heimspiel (Ära-gerecht)
//   • Sponsoring        = monatlicher Pauschalbetrag (rep-abhängig)
//   • Prämien           = Siegprämie / Remisprämie + Platzierungsbonus (monatl.)
//   • Transfererlöse    = Spielerverkäufe (siehe transfers.ts → bookTransfer)
//
// AUSGABEN
//   • Spielergehälter   = Summe Kader-Wochengehälter × 4.33  (monatlich)
//   • Betreuerstab      = ~18 % der Spielergehälter          (monatlich)
//   • Stadionunterhalt  = Kapazität × Faktor                 (monatlich)
//   • Trainingsbetrieb  = Anlagenqualität × Faktor           (monatlich)
//   • Sonstige Fixkosten= Reputation × Faktor                (monatlich)
//   • Transferausgaben  = Spielerkäufe (siehe transfers.ts → bookTransfer)
// =============================================================================

import { expectedSale, logSeatSale, saleForResult, saleRevenue, type SeatSale } from './seating';
import { pushMonth, seedMonthLog } from './monthLog';
import type { SeatNums } from '../types';
import {
  Club, Player, MatchResult, ClubFinances, LeagueTable, CateringMode,
} from '../types';
import { facilityUpkeep } from './infrastructure';
import { MERCH_GROWTH, attendanceDemand, clubTier, economyScale, fairTicketPrice, matchdayPriceScale, revenueScale, tierScale, yearOf } from './economy';
import { commercialMultiplier } from './clubEconomy';
import { legacyFx } from './clubLegacy';
import { merchGlobalAnnual, operationsMonthly, sponsorMonthly } from './sponsorship';
// ANSCHLUSS Stadionumfeld (engine/grounds.ts): Parken, Ordnungsdienst, Hospitality, Anreise-Chaos je Heimspiel.
import { bookGroundsMatchday } from './grounds';
// Fanartikel des eigenen Vereins aus dem Lager (engine/merch.ts, game/merchGame.ts).
import { MATCHDAY_SHARE, sellFromStock } from './merch';
import { honourFx } from './honourEffects';

// Zentrale Buchung + Saisonsummen (engine/financeBook.ts), Trikot-/Banden-Angebote (engine/financeOffers.ts).
export { book, totalExpense, totalIncome } from './financeBook';
export { BANDEN_PARTNER_NAMES, SHIRT_SPONSOR_NAMES, SHIRT_TIERS, bandenBaseValue, generateBandenOffers, generateShirtOffers } from './financeOffers';
import { book } from './financeBook';

/**
 * Finanzen 2.0: Skalierung je Erlösart aus dem Buchungsdatum. Stadion-Erlöse wachsen
 * langsamer als der Gesamtmarkt, Vermarktung (× Marke) schneller; TV läuft zentral
 * über engine/clubEconomy.ts (monatliche Rate aus `finances.tvAnnual`).
 */
function scalesFor(club: Club, date: string) {
  const y = yearOf(date);
  const tier = clubTier(club);
  const comm = tierScale(revenueScale('commercial', y), tier, 'commercial');
  return {
    base: economyScale(y),
    // Preis je Besucher: Stadionumsatz-Skala ÷ Zuschauer-Nachfrage der Epoche
    // (Unterklassige nehmen nur teilweise an der Preisentwicklung teil).
    matchday: tierScale(matchdayPriceScale(y), tier, 'matchday'),
    commercial: comm * commercialMultiplier(club, y),
    // Fanartikel: an Stadionbesucher gekoppelt, wachsen aber mit gut der Hälfte der
    // Vermarktung (1975 kaum vorhanden, ab den 1990ern eine eigene Säule) und der Marke.
    // Trikots verkaufen vor allem die ganz Großen: Strahlkraft wirkt hier stärker (engine/clubLegacy.ts).
    merch: (1 + (comm - 1) * MERCH_GROWTH) * commercialMultiplier(club, y) * Math.sqrt(legacyFx(club.id)),
  };
}


/** Fanartikel-Potenzial (nominal, Richtpreis) eines Heimspiels mit X Besuchern – wie die Pauschale. */
export function merchPotential(club: Club, attendance: number, date: string): number {
  return Math.round(attendance * merchPerHead(club) * scalesFor(club, date).merch * (1 + honourFx(club.id, 'merch'))); // Spektakel / Volle Hütte
}

/** Preis-Skala je Besucher (Eintritt, Catering, Programm, Logen) eines Vereins im Jahr X. */
export function clubPriceScale(club: Club, year: number): number {
  return tierScale(matchdayPriceScale(year), clubTier(club), 'matchday');
}

/** Vermarktungs-Skala (Trikot, Banden) eines Vereins im Jahr X, ohne Marke. */
export function clubCommercialScale(club: Club, year: number): number {
  return tierScale(revenueScale('commercial', year), clubTier(club), 'commercial');
}

export { clubTier };

// -----------------------------------------------------------------------------
// Catering / Wuerstchenbuden — Tabellen (1975-DM-Basis, era-skaliert bei Buchung)
// -----------------------------------------------------------------------------

/**
 * Netto-Erloes je Besucher (DM, 1975-Basis) je Betriebsform & Stufe (1..5).
 * Eigenbetrieb = hoechster Pro-Kopf-Erloes; Verpachtung = niedrigster.
 */
export const CATERING_NETPERHEAD: Record<CateringMode, number[]> = {
  eigenbetrieb: [0, 0.60, 0.85, 1.10, 1.35, 1.60],
  umsatz: [0, 0.45, 0.62, 0.80, 0.98, 1.18],
  verpachtung: [0, 0.20, 0.28, 0.36, 0.44, 0.52],
};

/** Feste Monatspacht (DM, 1975-Basis) — nur bei Verpachtung (Index=Stufe 1..5). */
export const CATERING_LEASE = [0, 4000, 6000, 8000, 11000, 14000];

/** Monatliche Fixkosten der Catering-Einrichtung je Betriebsform & Stufe (1..5). */
export const CATERING_UPKEEP: Record<CateringMode, number[]> = {
  eigenbetrieb: [0, 3000, 4500, 6500, 9000, 12000],
  umsatz: [0, 1500, 2200, 3000, 4200, 5500],
  verpachtung: [0, 800, 1100, 1500, 2000, 2600],
};

function clampCateringLevel(level: number): number {
  return Math.max(1, Math.min(5, Math.round(level)));
}

/** Netto-Catering-Erloes eines Heimspiels (bereits era-skaliert). */
export function cateringMatchIncome(club: Club, attendance: number, scale = 1): number {
  // Jahresvertrag (game/cateringGame.ts): feste Summe über die Pacht, kein Erlös je Besucher.
  if (club.commerce?.cateringDeal) return 0;
  const mode: CateringMode = club.commerce?.cateringMode ?? 'verpachtung';
  const level = clampCateringLevel(club.infrastructure?.catering ?? 1);
  return Math.round(attendance * CATERING_NETPERHEAD[mode][level] * scale);
}

/**
 * Erwartete Auslastung (Zuschauer ÷ Kapazität) des nächsten Heimspiels ohne Zufall
 * (engine/seating.ts: Nachfrage je Platzkategorie bei den aktuellen Preisen).
 */
export function expectedAttendanceRate(club: Club, _ticketPrice?: number, year?: number): number {
  const y = year ?? 1975;
  return Math.max(0, Math.min(1, expectedSale(club, y).attendance / Math.max(1, club.stadium.capacity)));
}


export { fairTicketPrice };

/** Erwartete Zuschauerzahl des nächsten Heimspiels (Vorschau). */
export function expectedAttendance(club: Club, _ticketPrice?: number, year?: number): number {
  return expectedSale(club, year ?? 1975).attendance;
}

/**
 * Erwartete Erlöse eines Ligaheimspiels ohne Zufall, nominal (Saisonbudget, game/budgetForecast.ts):
 * Eintritt je Platzkategorie, Catering, Programmhefte, Fanartikel im Stadion.
 */
export function homeMatchForecast(club: Club, year: number, awayRep?: number): { attendance: number; tickets: number; catering: number; matchday: number; merch: number } {
  const sc = scalesFor(club, `${year}-09-01`);
  const exp = expectedSale(club, year, { awayRep });
  const tickets = Object.values(saleRevenue(club, exp.sold, year)).reduce((a, v) => a + (v ?? 0), 0);
  return {
    attendance: exp.attendance,
    tickets: Math.round(tickets),
    catering: cateringMatchIncome(club, exp.attendance, sc.matchday),
    matchday: matchdayIncome(exp.attendance, sc.matchday),
    merch: Math.round(exp.attendance * merchPerHead(club) * sc.merch),
  };
}

/** Programmhefte & sonstige Spieltagserloese eines Heimspiels (era-skaliert). */
export function matchdayIncome(attendance: number, scale = 1): number {
  return Math.round(attendance * 0.25 * scale);
}

/** Summe der Wochengehälter des aktuellen Kaders (DM/Woche). */
export function weeklyWageBill(club: Club, players: Record<string, Player>): number {
  return club.playerIds.reduce((s, id) => s + (players[id]?.contract.weeklyWage ?? 0), 0);
}

// Multiplikator des Fanshops je Ausbaustufe (Spiegel von
// infrastructure.merchandisingFactor — hier inline, um einen Import-Zyklus mit
// infrastructure.ts zu vermeiden).
const MERCH_FACTOR = [1, 1, 1.15, 1.3, 1.5, 1.75];

/**
 * Fanartikel-Erlös pro Kopf (1975-DM) — steigt mit Reputation und Fanshop-Ausbau.
 * 1975 kaum mehr als Schals und Wimpel (≈ 0,30 DM je Besucher, ≈ 120.000 DM im Jahr);
 * gebucht × Vermarktungs-Skala, damit Fanartikel ab den 1990ern zur Säule werden.
 */
export function merchPerHead(club: Club): number {
  const base = 0.1 + (club.reputation / 100) * 0.27; // ~0,25–0,35 DM je Zuschauer
  const lvl = Math.max(0, Math.min(5, Math.round(club.infrastructure?.merchandising ?? 1)));
  return base * MERCH_FACTOR[lvl];
}

/**
 * Fanartikel eines Heimspiels: KI-Vereine (und Spielstände ohne Laden) pauschal wie bisher;
 * der eigene Verein verkauft aus seinem Lager (`Club.merchShop`) – am Spieltag 75 % des
 * Potenzials, der Rest kommt als Nachverkauf in der Folgewoche (game/merchGame.ts).
 */
function bookMerch(club: Club, pot: number, date: string, track: boolean, label: string, attendance: number): void {
  const shop = track ? club.merchShop : undefined;
  if (!shop) {
    book(club.finances, date, pot, 'merchandise', `${label} (${attendance.toLocaleString('de-DE')} Besucher)`, track);
    return;
  }
  shop.pot += pot;
  shop.pending += pot * (1 - MATCHDAY_SHARE);
  const r = sellFromStock(shop, pot * MATCHDAY_SHARE, yearOf(date));
  if (r.rev > 0) book(club.finances, date, r.rev, 'merchandise', `Fanshop am Spieltag: ${r.sold.toLocaleString('de-DE')} Artikel (${attendance.toLocaleString('de-DE')} Besucher)`, true);
}

/**
 * Bucht die Einnahmen eines Heimspiels (Stadion, Fanartikel, TV) sowie die
 * Sieg-/Remisprämie beider Vereine. `result.attendance` liefert die reale
 * Zuschauerzahl der Match-Engine.
 */
export function bookHomeMatch(
  club: Club,
  result: MatchResult,
  isHome: boolean,
  won: boolean,
  drawn: boolean,
  date: string,
  trackDetail: boolean,
  scale = 1,
): void {
  const fin = club.finances;
  if (isHome) {
    const sc = scalesFor(club, date);
    const attendance = result.attendance;
    bookSeatSales(club, result, date, trackDetail, '');
    const merch = Math.round(attendance * merchPerHead(club) * sc.merch);
    const catering = cateringMatchIncome(club, attendance, sc.matchday);
    const matchday = matchdayIncome(attendance, sc.matchday);
    bookMerch(club, merch, date, trackDetail, 'Fanartikel-Verkauf', attendance);
    // TV-Gelder: zentral vermarktet, monatliche Rate (bookMonthly).
    if (!fin.tvAnnual) {
      // Alte Spielstände ohne TV-Verteilung: bisherige Heimspiel-Pauschale.
      book(fin, date, Math.round((6000 + club.reputation * 120) * scale), 'tv_money', 'TV- und Mediengelder (Heimspiel)', trackDetail);
    }
    if (catering > 0) book(fin, date, catering, 'catering', `Catering / Würstchenbuden (${attendance.toLocaleString('de-DE')} Besucher)`, trackDetail);
    if (matchday > 0) book(fin, date, matchday, 'matchday', `Programmhefte & Spieltagserlöse (${attendance.toLocaleString('de-DE')} Besucher)`, trackDetail);
    bookGroundsMatchday(club, attendance, date, trackDetail); // Stadionumfeld
  }
  // Leistungsprämie von Sponsoren/Gönnern (1975 ≈ 10.000 DM je Sieg; wächst wie das Stadiongeschäft)
  const bonus = Math.round((won ? 6000 + club.reputation * 50 : drawn ? 2000 : 0) * (scale > 0 ? scalesFor(club, date).matchday : 0));
  if (bonus > 0) {
    book(fin, date, bonus, 'prize_money', won ? 'Siegprämie' : 'Prämie für Unentschieden', trackDetail);
  }
  // Auflaufprämien an die Mannschaft (Recherche: Prämien ≈ 15–20 % der Grundgehälter):
  // je Sieg gut ein halbes, je Remis ein Fünftel Wochengehalt des Kaders.
  const squadBonus = Math.round((fin.currentWageBill ?? 0) * (won ? PLAYER_WIN_BONUS : drawn ? PLAYER_DRAW_BONUS : 0) * scale);
  if (squadBonus > 0) book(fin, date, -squadBonus, 'wages', won ? 'Siegprämien an die Mannschaft' : 'Punktprämien an die Mannschaft', trackDetail);
}

/**
 * Eintritt je Platzkategorie (engine/seating.ts): Steh, Sitz (offen, überdacht, Premium),
 * Gästeblock, Business-Seats, Logen – alles Spieltagserlös (`ticket_sales`). Der eigene
 * Verein bekommt je Kategorie eine Zeile und den Verlauf für die Stadionseite.
 */
function bookSeatSales(club: Club, result: MatchResult, date: string, track: boolean, prefix: string): void {
  const y = yearOf(date);
  const sale: SeatSale = saleForResult(club, result, y);
  const rev: SeatNums = saleRevenue(club, sale.sold, y, { mult: sale.mult, caps: sale.caps });
  const n = (v?: number) => (v ?? 0).toLocaleString('de-DE');
  if (!track) {
    const sum = Object.values(rev).reduce((a, v) => a + (v ?? 0), 0);
    if (sum > 0) book(club.finances, date, sum, 'ticket_sales', `${prefix}Stadioneinnahmen`, false);
    return;
  }
  const s = sale.sold;
  const lines: [number, string][] = [
    [rev.steh ?? 0, `Eintritt Stehplätze (${n(s.steh)})`],
    [(rev.sitz ?? 0) + (rev.dach ?? 0) + (rev.premium ?? 0), `Eintritt Sitzplätze (${n((s.sitz ?? 0) + (s.dach ?? 0) + (s.premium ?? 0))})`],
    [rev.gast ?? 0, `Eintritt Gästeblock (${n(s.gast)})`],
    [rev.business ?? 0, `Business-Seats (${n(s.business)})`],
    [rev.loge ?? 0, `Logen (${n(s.loge)})`],
  ];
  for (const [v, t] of lines) if (v > 0) book(club.finances, date, v, 'ticket_sales', prefix + t, true);
  logSeatSale(club, date, sale, rev);
}

/** Spielerprämie je Sieg bzw. Remis (Anteil am Wochen-Grundgehalt des Kaders). */
export const PLAYER_WIN_BONUS = 0.55;
export const PLAYER_DRAW_BONUS = 0.2;
/**
 * Aufschlag auf die Grundgehälter für Betreuerstab (18 %) und Prämien (≈ 18 %): aus einem
 * Gehaltsrahmen in Umsatzanteilen wird so das Wochen-Grundgehalt der Spieler.
 */
export const WAGE_OVERHEAD = 1.36;

/**
 * Bucht die Stadioneinnahmen eines Landespokal-Heimspiels (Ticket, Fanartikel,
 * TV). Anders als in der Liga gibt es KEINE Leistungsprämie an dieser Stelle —
 * das Preisgeld pro Runde wird separat über {@link bookCupPrize} gebucht.
 */
export function bookCupHomeMatch(
  club: Club,
  result: MatchResult,
  date: string,
  trackDetail: boolean,
  scale = 1,
): void {
  const fin = club.finances;
  const sc = scalesFor(club, date);
  const attendance = result.attendance;
  bookSeatSales(club, result, date, trackDetail, 'Pokal: ');
  const merch = Math.round(attendance * merchPerHead(club) * sc.merch);
  // Pokal-TV: Übertragungsrechte je Spiel (wächst mit dem TV-Markt).
  const tv = Math.round((2500 + club.reputation * 50) * revenueScale('tv', yearOf(date)) * (scale > 0 ? 1 : 0));
  const catering = cateringMatchIncome(club, attendance, sc.matchday);
  const matchday = matchdayIncome(attendance, sc.matchday);
  bookMerch(club, merch, date, trackDetail, 'Fanartikel-Verkauf Pokalspiel', attendance);
  book(fin, date, tv, 'tv_money', 'TV- und Mediengelder (Pokalspiel)', trackDetail);
  if (catering > 0) book(fin, date, catering, 'catering', `Catering Pokalspiel (${attendance.toLocaleString('de-DE')} Besucher)`, trackDetail);
  if (matchday > 0) book(fin, date, matchday, 'matchday', `Programmhefte Pokalspiel (${attendance.toLocaleString('de-DE')} Besucher)`, trackDetail);
  bookGroundsMatchday(club, attendance, date, trackDetail); // Stadionumfeld
}

/** Bucht das rundenabhängige Landespokal-Preisgeld (Einnahme, in DM). */
export function bookCupPrize(
  club: Club,
  amount: number,
  roundName: string,
  date: string,
  trackDetail: boolean,
): void {
  if (amount <= 0) return;
  // Prämien liegen in 1975-Basis vor (Preisschild) → nominal buchen.
  const nominal = Math.round(amount * economyScale(yearOf(date)));
  book(club.finances, date, nominal, 'prize_money', `Landespokal-Prämie (${roundName})`, trackDetail);
}

/** Monatliche Fixkosten & Erträge eines Vereins (aufgeschlüsselt). */
export interface MonthlyBooking {
  wages: number;
  staffWages: number;
  stadiumMaintenance: number;
  /** Summe aller Gebaeude-Fixkosten (inkl. Catering), ersetzt trainingFacilities. */
  facilities: number;
  otherFixed: number;
  /** Trikotsponsoring-Monatsrate. */
  sponsorship: number;
  /** Bandenwerbe-Monatsrate. */
  advertising: number;
  /** Mitgliedsbeitraege (Monat). */
  membership: number;
  /** Catering-Pacht (nur bei Verpachtung). */
  cateringLease: number;
  /** Zentrale TV-Vermarktung (Monatsrate). */
  tv: number;
  /** Vermarktung & Hospitality (Monatsrate). */
  commercial: number;
  /** Fanartikel weltweit: Lizenzen, Versand, Kollektionen (Monatsrate, engine/sponsorship.ts). */
  merchGlobal: number;
  /** Betrieb & Vermarktung: Wareneinsatz, Sponsoren-Betreuung, Verwaltung (Monat). */
  operations: number;
  placementBonus: number;
  net: number;
}

/**
 * Berechnet die monatlichen Posten (ohne zu buchen) — auch für die Prognose.
 * `scale` ist die jährlich steigende Wirtschafts-Basis (1975 ≈ 1, 2030 ≈ 130):
 * Gehälter, Boni und Gebäude-Fixkosten wachsen mit ihr. Stadionunterhalt und
 * Verwaltung (`otherFixed`) wachsen mit dem Stadiongeschäft (revenueScale
 * 'matchday', bis 2024 ≈ ×25 statt ×100), Sponsoring mit der Vermarktung.
 * Die Beträge bleiben nominal in DM; die Anzeige rechnet ära-gerecht in DM/EUR um.
 */
export function computeMonthly(
  club: Club,
  players: Record<string, Player>,
  table?: LeagueTable,
  scale = 1,
  year?: number,
): MonthlyBooking {
  // Vermarktungs-Skala (Finanzen 2.0): mit Jahr nach Erlös-Mix × Marke, sonst wie bisher.
  const tier = clubTier(club);
  const commScale = year != null ? tierScale(revenueScale('commercial', year), tier, 'commercial') * commercialMultiplier(club, year) : scale;
  const weekly = weeklyWageBill(club, players);
  const wages = Math.round(weekly * 4.33 * scale);
  const staffWages = Math.round(wages * 0.18);
  // Betriebskosten von Stadion und Verwaltung wachsen mit dem Stadiongeschäft
  // (revenueScale 'matchday'), nicht mit dem ganzen Markt: Sonst stiegen sie bis 2024
  // um das ~100-Fache, die Zuschauererlöse kleiner Vereine aber nur um das ~25-Fache –
  // Dritt- und Viertligisten wurden zwangsläufig zahlungsunfähig.
  // Unterklassige: Betrieb, Gebäude und Mitglieder wachsen wie ihr Stadiongeschäft.
  const opScale = year != null ? tierScale(revenueScale('matchday', year), tier, 'matchday') : scale;
  const localScale = tierScale(scale, tier, 'matchday');
  // 1975: 50.000 Plätze, Zustand 75 ≈ 21.000 DM/Monat (Recherche: Stadion/Betrieb 150–500 Tsd. im Jahr).
  const stadiumMaintenance = Math.round((club.stadium.capacity * 0.3 + (100 - club.stadium.condition) * 250) * opScale);
  // Gebaeude-Fixkosten ersetzen den alten trainingFacilities-Pauschalposten.
  const facilities = facilityUpkeep(club, localScale);
  // Verwaltung, Reisen, Versicherungen: Ruf 75 ≈ 210.000 DM, Ruf 45 ≈ 140.000 DM im Jahr
  // (Recherche: Reisen 80–200 Tsd., Sonstiges 100–400 Tsd.; Unterklassige deutlich weniger).
  const otherFixed = Math.round((2500 + club.reputation * 200) * opScale);

  // Sponsoring 2.0 (engine/sponsorship.ts): alle Verträge der Werbeflächen, 1975-Basis × Skala.
  // Alte Spielstände vor der Migration: Trikot- und Bandenvertrag wie bisher.
  const sp = club.commerce?.sponsorV && year != null ? sponsorMonthly(club, year) : null;
  const sponsorship = sp ? sp.sponsorship : club.commerce?.shirtSponsor
    ? Math.round((club.commerce.shirtSponsor.annualValue / 12) * commScale) : 0;
  const advertising = sp ? sp.advertising : club.commerce?.banden
    ? Math.round((club.commerce.banden.annualValue / 12) * commScale) : 0;
  const tv = Math.round((club.finances.tvAnnual ?? 0) / 12);
  const commercial = Math.round((club.finances.commercialAnnual ?? 0) / 12);
  const merchGlobal = year != null ? Math.round(merchGlobalAnnual(club, year, tier) / 12) : 0;
  const operations = year != null ? operationsMonthly(club, year, sponsorship + advertising, commercial, merchGlobal) : 0;
  // Mitgliedsbeitraege.
  // Mitglieder (eigener Verein, Vereinsumfeld) × Jahresbeitrag 40 DM (1975-Basis); sonst Schätzung über den Ruf.
  const membershipYear = Math.round((club.members ? club.members * 40 : 30000 + club.reputation * 1000) * localScale);
  const membership = Math.round(membershipYear * (1 + honourFx(club.id, 'members')) / 12); // Volle Hütte
  // Catering-Pacht nur bei Verpachtung.
  const cLevel = Math.max(1, Math.min(5, Math.round(club.infrastructure?.catering ?? 1)));
  const deal = club.commerce?.cateringDeal;
  const cateringLease = deal ? Math.round(deal.annual / 12)
    : (club.commerce?.cateringMode ?? 'verpachtung') === 'verpachtung' ? Math.round(CATERING_LEASE[cLevel] * localScale) : 0;

  // Platzierungsbonus vom Sponsor (monatlich, je besser die Tabellenposition)
  let placementBonus = 0;
  if (table) {
    const row = table.rows.find((r) => r.clubId === club.id);
    if (row) {
      if (row.position <= 3) placementBonus = 9000;
      else if (row.position <= 6) placementBonus = 4500;
      else if (row.position <= 10) placementBonus = 2000;
    }
  }
  placementBonus = Math.round(placementBonus * tierScale(scale, tier, 'commercial'));
  const net = sponsorship + advertising + membership + cateringLease + tv + commercial + merchGlobal + placementBonus
    - wages - staffWages - stadiumMaintenance - facilities - otherFixed - operations;
  return { wages, staffWages, stadiumMaintenance, facilities, otherFixed, sponsorship, advertising, membership, cateringLease, tv, commercial, merchGlobal, operations, placementBonus, net };
}

/** Bucht den Monatsabschluss (Gehälter, Fixkosten, Sponsoring, Platzierungsbonus). */
export function bookMonthly(
  club: Club,
  players: Record<string, Player>,
  date: string,
  table: LeagueTable | undefined,
  trackDetail: boolean,
  scale = 1,
): MonthlyBooking {
  const m = computeMonthly(club, players, table, scale, yearOf(date));
  const fin = club.finances;
  fin.currentWageBill = weeklyWageBill(club, players);
  // Einnahmen
  if (m.sponsorship > 0) book(fin, date, m.sponsorship, 'sponsorship', 'Sponsoring: Trikot, Ausrüster, Partner (Monatsrate)', trackDetail);
  if (m.advertising > 0) book(fin, date, m.advertising, 'advertising', 'Werbung: Banden, Wettpartner (Monatsrate)', trackDetail);
  if (m.merchGlobal > 0) book(fin, date, m.merchGlobal, 'merchandise', 'Fanartikel weltweit: Lizenzen, Versand (Monat)', trackDetail);
  if (m.membership > 0) book(fin, date, m.membership, 'membership', 'Mitgliedsbeiträge (Monat)', trackDetail);
  if (m.cateringLease > 0) book(fin, date, m.cateringLease, 'catering', 'Catering-Pacht (Monat)', trackDetail);
  if (m.tv > 0) book(fin, date, m.tv, 'tv_money', 'TV-Gelder (zentrale Vermarktung)', trackDetail);
  if (m.commercial > 0) book(fin, date, m.commercial, 'commercial', 'Vermarktung (Monat)', trackDetail);
  if (m.placementBonus > 0) book(fin, date, m.placementBonus, 'prize_money', 'Sponsor-Platzierungsbonus', trackDetail);
  // Ausgaben
  book(fin, date, -m.wages, 'wages', 'Spielergehälter (Monat)', trackDetail);
  book(fin, date, -m.staffWages, 'staff_wages', 'Gehälter Betreuerstab (Monat)', trackDetail);
  book(fin, date, -m.stadiumMaintenance, 'stadium_maintenance', 'Stadionunterhalt (Monat)', trackDetail);
  book(fin, date, -m.facilities, 'facilities', 'Gebäude-Fixkosten (Monat)', trackDetail);
  book(fin, date, -m.otherFixed, 'other', 'Sonstige Betriebskosten (Monat)', trackDetail);
  if (m.operations > 0) book(fin, date, -m.operations, 'operations', 'Betrieb & Vermarktung: Wareneinsatz, Sponsorenbetreuung, Verwaltung (Monat)', trackDetail);

  if (trackDetail) {
    if (!fin.balanceHistory) fin.balanceHistory = [];
    // Langer Verlauf für „Max“ (engine/monthLog.ts); alte Stände beginnen mit den gekürzten 24 Monaten.
    fin.balanceLog ??= seedMonthLog(fin.balanceHistory.map((h) => ({ date: h.date, value: h.balance }))) ?? { s: date.slice(0, 7), v: [] };
    pushMonth(fin.balanceLog, date.slice(0, 7), Math.round(fin.balance));
    fin.balanceHistory.push({ date, balance: Math.round(fin.balance) });
    if (fin.balanceHistory.length > 24) fin.balanceHistory.shift();
  }
  fin.lastMonthlyBooking = date.slice(0, 7);
  return m;
}

/** Bucht einen abgeschlossenen Transfer (Kauf = Ausgabe, Verkauf = Einnahme). */
export function bookTransfer(
  club: Club,
  amount: number,
  isPurchase: boolean,
  playerName: string,
  date: string,
  trackDetail: boolean,
): void {
  // Ablösen sind Preisschilder in 1975-Basis → nominal zum Transferdatum buchen.
  const nominal = Math.round(Math.abs(amount) * economyScale(yearOf(date)));
  if (isPurchase) {
    book(club.finances, date, -nominal, 'transfer_expense', `Transfer: Verpflichtung ${playerName}`, trackDetail);
  } else {
    book(club.finances, date, nominal, 'transfer_income', `Transfer: Abgang ${playerName}`, trackDetail);
  }
}

/** Prognose bis Saisonende. */
export interface Forecast {
  monthsRemaining: number;
  homeMatchesRemaining: number;
  projectedIncome: number;
  projectedExpense: number;
  projectedEndBalance: number;
}

/**
 * Hochrechnung des Kontostands bis Saisonende:
 *  - Monatliche Fixkosten/Erträge × verbleibende Monate
 *  - Erwartete Heimspiel-Einnahmen × verbleibende Heimspiele
 */
export function forecastSeasonEnd(
  club: Club,
  players: Record<string, Player>,
  table: LeagueTable | undefined,
  currentDate: string,
  seasonEndDate: string,
  homeMatchesRemaining: number,
): Forecast {
  const now = new Date(currentDate + 'T00:00:00Z');
  const end = new Date(seasonEndDate + 'T00:00:00Z');
  const days = Math.max(0, (end.getTime() - now.getTime()) / 86400000);
  const monthsRemaining = Math.max(0, Math.round((days / 30.4) * 10) / 10);

  // Nominal im laufenden Jahr (wie die Buchungen), nicht in 1975-Basis.
  const year = yearOf(currentDate);
  const m = computeMonthly(club, players, table, economyScale(year), year);
  const monthlyNet = m.net;
  const sc = scalesFor(club, currentDate);

  // Erwartete Einnahme je Heimspiel (Ticket + Catering + Fanartikel + Matchday)
  const exp = expectedSale(club, year);
  const expAtt = exp.attendance;
  const perHome = Math.round(
    Object.values(saleRevenue(club, exp.sold, year)).reduce((a, v) => a + (v ?? 0), 0)
    + cateringMatchIncome(club, expAtt, sc.matchday)
    + expAtt * merchPerHead(club) * sc.merch
    + matchdayIncome(expAtt, sc.matchday)
    + (club.finances.tvAnnual ? 0 : (6000 + club.reputation * 120) * sc.base),
  );

  const projectedFixedNet = Math.round(monthlyNet * monthsRemaining);
  const projectedHome = perHome * homeMatchesRemaining;
  const projectedEndBalance = Math.round(club.finances.balance + projectedFixedNet + projectedHome);

  const projectedIncome = Math.round(
    (m.sponsorship + m.advertising + m.membership + m.cateringLease + m.tv + m.commercial + m.merchGlobal + m.placementBonus) * monthsRemaining + projectedHome,
  );
  const projectedExpense = Math.round(
    (m.wages + m.staffWages + m.stadiumMaintenance + m.facilities + m.otherFixed + m.operations) * monthsRemaining,
  );

  return { monthsRemaining, homeMatchesRemaining, projectedIncome, projectedExpense, projectedEndBalance };
}
