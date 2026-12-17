// =============================================================================
// Finanzen › Bilanz (Wunsch Pascal): Einnahmen und Ausgaben je Saison als gestapelte
// Balken über die letzten Jahre. Daten = gespeicherte Saisonbilanzen
// (`ClubFinances.seasonHistory`, bis 30 Saisons) + laufende Saison. Nur Anzeige.
// =============================================================================
import type { ClubFinances, ClubLoan, SeasonFinanceRecord } from '../../../types';

export interface LedgerCat { key: string; label: string; color: string; /** Finanzierung ohne Ergebniswirkung (schraffiert) */ fin?: boolean }

type Inc = ClubFinances['income'];
type Exp = ClubFinances['expenses'];

export const INCOME_CATS: (LedgerCat & { of: (i: Inc, f?: { in: number; out: number }) => number })[] = [
  { key: 'spieltag', label: 'Spieltag (Karten, Catering, Hefte)', color: 'var(--bil-in-1)', of: (i) => i.ticketSales + (i.catering ?? 0) + (i.matchday ?? 0) },
  { key: 'tv', label: 'TV- & Mediengelder', color: 'var(--bil-in-2)', of: (i) => i.tvMoney },
  { key: 'sponsor', label: 'Sponsoring, Werbung, Vermarktung', color: 'var(--bil-in-4)', of: (i) => i.sponsorship + (i.advertising ?? 0) + (i.commercial ?? 0) },
  { key: 'events', label: 'Veranstaltungen im Stadion', color: 'var(--bil-in-9)', of: (i) => i.events ?? 0 },
  { key: 'miete', label: 'Mieteinnahmen (Immobilien)', color: 'var(--bil-in-10)', of: (i) => i.rent ?? 0 },
  { key: 'merch', label: 'Fanartikel', color: 'var(--bil-in-5)', of: (i) => i.merchandise },
  { key: 'mitglieder', label: 'Mitgliedsbeiträge', color: 'var(--bil-in-3)', of: (i) => i.membership ?? 0 },
  { key: 'praemien', label: 'Prämien', color: 'var(--bil-in-6)', of: (i) => i.prizeMoney },
  { key: 'transfer', label: 'Transfererlöse', color: 'var(--bil-in-7)', of: (i) => i.transferIncome },
  { key: 'sonst', label: 'Sonstiges (Kapital, Spenden …)', color: 'var(--bil-in-8)', of: (i) => i.other },
  { key: 'kredit', label: 'Kredite und Anleihen (Auszahlung)', color: 'var(--bil-in-8)', fin: true, of: (_i, f) => f?.in ?? 0 },
];

export const EXPENSE_CATS: (LedgerCat & { of: (e: Exp, f?: { in: number; out: number }) => number })[] = [
  { key: 'gehalt', label: 'Spielergehälter', color: 'var(--bil-out-1)', of: (e) => e.wages },
  { key: 'stab', label: 'Betreuerstab', color: 'var(--bil-out-2)', of: (e) => e.staffWages },
  { key: 'stadion', label: 'Stadion & Gebäude', color: 'var(--bil-out-3)', of: (e) => e.stadiumMaintenance + (e.facilities ?? 0) },
  { key: 'jugend', label: 'Nachwuchs (Akademie)', color: 'var(--bil-out-4)', of: (e) => e.trainingFacilities },
  { key: 'betrieb', label: 'Betrieb, Vermarktung, Sonstiges', color: 'var(--bil-out-5)', of: (e) => (e.operations ?? 0) + e.other },
  { key: 'transfer', label: 'Transferausgaben', color: 'var(--bil-out-6)', of: (e) => e.transferExpense },
  { key: 'zins', label: 'Zinsen', color: 'var(--bil-out-8)', of: (e) => e.interest ?? 0 },
  { key: 'steuer', label: 'Steuern', color: 'var(--bil-out-9)', of: (e) => e.taxes ?? 0 },
  { key: 'tilgung', label: 'Tilgung von Krediten', color: 'var(--bil-out-7)', fin: true, of: (_e, f) => f?.out ?? 0 },
];

export interface LedgerPart { cat: LedgerCat; value: number }
export interface LedgerSeason {
  season: string;
  live: boolean;
  income: LedgerPart[];
  expense: LedgerPart[];
  totalIn: number;
  totalOut: number;
  /** Ergebnis der Saison (ohne Kreditauszahlung/Tilgung). */
  result: number;
  balanceEnd: number;
  /** Summe der Ergebnisse aller früheren gespeicherten Saisons (Vortrag, Kennzahlen). */
  carry: number;
  /** Gehaltsquote (Spieler + Stab) am Umsatz ohne Transfers, 0–n. */
  wageRatio: number;
  /** Offene Restschuld der Kredite am Saisonende (laufende Saison: heute). */
  debtEnd: number;
  /** Kreditauszahlung/Tilgung der Saison (für die Rückrechnung der Restschuld). */
  financing: { in: number; out: number };
}

function wageRatioOf(inc: Inc, exp: Exp): number {
  const rev = inc.ticketSales + inc.tvMoney + inc.sponsorship + inc.merchandise + inc.prizeMoney + (inc.catering ?? 0)
    + (inc.advertising ?? 0) + (inc.commercial ?? 0) + (inc.membership ?? 0) + (inc.matchday ?? 0) + (inc.events ?? 0) + (inc.rent ?? 0) + inc.other;
  return rev > 0 ? (exp.wages + exp.staffWages) / rev : 0;
}

function build(season: string, live: boolean, inc: Inc, exp: Exp, fin: { in: number; out: number } | undefined, balanceEnd: number): LedgerSeason {
  const income = INCOME_CATS.map((c) => ({ cat: c, value: Math.max(0, Math.round(c.of(inc, fin))) }));
  const expense = EXPENSE_CATS.map((c) => ({ cat: c, value: Math.max(0, Math.round(c.of(exp, fin))) }));
  const sum = (l: LedgerPart[], fin?: boolean) => l.reduce((a, p) => a + (fin == null || !!p.cat.fin === fin ? p.value : 0), 0);
  return {
    season, live, income, expense, totalIn: sum(income), totalOut: sum(expense),
    result: sum(income, false) - sum(expense, false), balanceEnd,
    carry: 0, wageRatio: wageRatioOf(inc, exp), debtEnd: 0, financing: { in: fin?.in ?? 0, out: fin?.out ?? 0 },
  };
}

/**
 * Alle Saisons mit Bilanz (älteste zuerst) + laufende Saison. Restschuld: gespeichert am
 * Saisonende (`debtEnd`, ab 12/2026); ältere Saisons rückwärts aus heutiger Restschuld,
 * Auszahlung und Tilgung geschätzt.
 */
export function ledgerSeasons(fin: ClubFinances, currentSeason: string, loans: ClubLoan[] = []): LedgerSeason[] {
  const hist: SeasonFinanceRecord[] = (fin.seasonHistory ?? []).filter((h) => h.season !== currentSeason);
  const out = hist.map((h) => ({ ...build(h.season, false, h.income, h.expenses, h.financing, h.balanceEnd), wageRatio: h.wageRatio ?? 0 }));
  out.push(build(currentSeason, true, fin.income, fin.expenses, fin.financing, Math.round(fin.balance)));
  let carry = 0;
  for (const s of out) { s.carry = carry; carry += s.result; }
  let debt = loans.reduce((a, l) => a + l.remaining, 0);
  for (let i = out.length - 1; i >= 0; i--) {
    const known = i < hist.length ? hist[i].debtEnd : undefined;
    if (i === out.length - 1) out[i].debtEnd = Math.round(debt);
    else out[i].debtEnd = Math.round(known ?? debt);
    // Stand zu Saisonbeginn = Ende minus Auszahlung plus Tilgung.
    debt = Math.max(0, out[i].debtEnd - out[i].financing.in + out[i].financing.out);
  }
  return out;
}
