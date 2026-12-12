// =============================================================================
// KREDITE & KAPITAL im Spielablauf (Wunsch Pascal): Kredit beantragen/ablösen,
// Spendenaufruf und Fan-Anleihe, Börsengang, KI-Vereine mit Krediten.
// Rechnung: engine/credit.ts, Eigentumsregeln: data/ownershipRules.ts.
// Oberfläche: views/finance/credit/CreditView.tsx (Finanzen › Kredite).
// =============================================================================
import type { Game } from './state';
import type { Club } from '../types';
import {
  APPLY_KINDS, USE_INFO, useOfKind, appealOutlook, creditOffer, creditRating, fanBondOutlook, ipoPerPct, KIND_INFO, kindOf, loanFromOffer, payoffCost,
  rollAppeal, unsecuredDebt, type CreditOffer, type LoanKind,
} from '../engine/credit';
import { investorPrice } from '../engine/clubBusiness';
import { commercialMultiplier, isLeagueClub, lastRevenue } from '../engine/clubEconomy';
import { book } from '../engine/finances';
import { economyScale, formatMoney, yearOf } from '../engine/economy';
import { makeMessage, pushMessage } from '../engine/messages';
import { honourFx } from '../engine/honourEffects';
import { planFor } from './budgetPlan';
import { externalShare, maxExternalFor, ownershipOf } from './corporateGame';
import { isHumanClub } from './humanData';
import { clubMgmt } from './clubMgmt';
import { personOf } from './person';

import { decSep } from '../i18n';
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const mine = (g: Game) => g.clubs[g.managedClubId];
const year = (g: Game) => yearOf(g.calendar.currentDate);
const msg = (g: Game, from: string, subject: string, shortText: string, bodyText: string) =>
  pushMessage(personOf(g).messages, makeMessage({ date: g.calendar.currentDate, category: 'board', from, subject, shortText, bodyText }));
const shiftFans = (g: Game, d: number) => { if (clubMgmt(g).environment) clubMgmt(g).environment.fanMood = clamp(clubMgmt(g).environment.fanMood + d, 0, 100); };
const shiftRep = (c: Club, d: number) => { c.reputation = Math.round(clamp(c.reputation + d, 1, 99) * 100) / 100; };

/** Sperre für Kredite/Kapital: DDR vor der Wende (Trägerbetrieb statt Bank). */
export function creditBlocked(g: Game): string | null {
  if (g.ddrHome && year(g) < 1991) return 'In der DDR finanziert der Trägerbetrieb den Verein – Bankkredite und Anleihen gibt es nicht.';
  return null;
}

// -----------------------------------------------------------------------------
// Kredit beantragen / ablösen
// -----------------------------------------------------------------------------
export function quoteCredit(g: Game, kind: LoanKind, principal: number, years: number, bullet: boolean): CreditOffer {
  const club = mine(g);
  return creditOffer(club, year(g), kind, principal, years, bullet, honourFx(club.id, 'interest'));
}

export function takeCredit(g: Game, kind: LoanKind, principal: number, years: number, bullet: boolean): { ok: boolean; text: string } {
  const block = creditBlocked(g);
  if (block) return { ok: false, text: block };
  if (!APPLY_KINDS.includes(kind)) return { ok: false, text: 'Dieser Kredit lässt sich hier nicht beantragen.' };
  const o = quoteCredit(g, kind, principal, years, bullet);
  if (!o.ok) return { ok: false, text: o.reason ?? 'Die Bank lehnt ab.' };
  const club = mine(g);
  const today = g.calendar.currentDate;
  const y = year(g);
  // Bankkredit (Wunsch Pascal): ein Antrag, die Gutschrift (Konto/Transferbudget/Investitionen) bestimmt die Art.
  const info = { label: USE_INFO[useOfKind(kind)].purpose };
  (club.loans ??= []).push(loanFromOffer(o, today, info.label, 'Hausbank'));
  book(club.finances, today, o.principal, 'financing', `Auszahlung ${info.label}`, true);
  // Gutschrift: Transferbudget bzw. Infrastruktur-Budget zusätzlich zum Konto.
  const p = planFor(g);
  if (kind === 'transfer') {
    club.finances.transferBudget = Math.round((club.finances.transferBudget + o.principal / economyScale(y)) / 1000) * 1000;
    if (p) p.chosen.transfers = Math.round(p.chosen.transfers + o.principal);
  } else if (kind === 'infra' && p) p.chosen.infra = Math.round(p.chosen.infra + o.principal);
  const f = (v: number) => formatMoney(v, y);
  const pct = (o.annualRate * 100).toFixed(2).replace('.', decSep());
  const text = `${info.label} über ${f(o.principal)} zu ${pct} % auf ${o.years} Jahre ${o.bullet ? '(endfällig)' : ''}`.trim();
  msg(g, 'Hausbank', `Kredit bewilligt: ${f(o.principal)}`, text,
    `${text}. Monatlich ${f(o.monthly)}${o.bullet ? ' Zinsen, die Rückzahlung folgt am Ende der Laufzeit' : ' für Zins und Tilgung'}. `
    + `Zinskosten über die Laufzeit rund ${f(o.interestTotal)}.`
    + (kind === 'transfer' ? ' Der Betrag steht im Transferbudget bereit.' : kind === 'infra' ? ' Der Betrag erweitert das Infrastruktur-Budget.' : ''));
  return { ok: true, text: `Kredit bewilligt: ${f(o.principal)}.` };
}

export function payoffQuote(g: Game, loanId: string): { ok: boolean; total: number; fee: number; reason?: string } {
  const club = mine(g);
  const l = (club.loans ?? []).find((x) => x.id === loanId);
  if (!l) return { ok: false, total: 0, fee: 0, reason: 'Kredit nicht gefunden.' };
  if (kindOf(l) === 'fanbond') return { ok: false, total: 0, fee: 0, reason: 'Eine Fan-Anleihe läuft bis zum Ende der Laufzeit.' };
  const c = payoffCost(l);
  if (club.finances.balance < c.total) return { ok: false, ...c, reason: 'Der Kontostand reicht für die Ablösung nicht.' };
  return { ok: true, ...c };
}

export function payoffLoan(g: Game, loanId: string): string {
  const q = payoffQuote(g, loanId);
  if (!q.ok) return q.reason ?? 'Nicht möglich.';
  const club = mine(g);
  const today = g.calendar.currentDate;
  const l = club.loans!.find((x) => x.id === loanId)!;
  book(club.finances, today, -l.remaining, 'financing', `Ablösung ${l.purpose}`, true);
  if (q.fee > 0) book(club.finances, today, -q.fee, 'interest', `Vorfälligkeitsgebühr ${l.purpose}`, true);
  club.loans = club.loans!.filter((x) => x.id !== loanId);
  return `${l.purpose} abgelöst.`;
}

// -----------------------------------------------------------------------------
// Fans um Geld bitten
// -----------------------------------------------------------------------------
const membersOf = (g: Game, c: Club) => clubMgmt(g).environment?.members ?? c.members ?? 5000;

export function appealView(g: Game) {
  const club = mine(g);
  const env = clubMgmt(g).environment;
  const o = appealOutlook(club, year(g), env?.fanMood ?? 55, env?.tradition ?? 50, membersOf(g, club));
  const done = (club.fanAppeals ?? []).find((a) => a.season === g.season && a.kind === 'spende');
  return { ...o, done, block: creditBlocked(g) ?? (done ? 'In dieser Saison hast du die Fans schon um Geld gebeten.' : null) };
}

export function askFans(g: Game): string {
  const v = appealView(g);
  if (v.block) return v.block;
  const club = mine(g);
  const today = g.calendar.currentDate;
  const y = year(g);
  const roll = rollAppeal(club, g.season, v.chance);
  const amount = roll.ok ? Math.round((v.amount * roll.factor) / 1000) * 1000 : 0;
  (club.fanAppeals ??= []).push({ season: g.season, kind: 'spende', ok: roll.ok, amount });
  if (club.fanAppeals.length > 30) club.fanAppeals.shift();
  if (roll.ok) {
    book(club.finances, today, amount, 'other', 'Spendenaufruf an die Fans', true);
    shiftRep(club, -v.repCostOk);
    if (v.crisis) shiftFans(g, 2);
    msg(g, 'Fanbeauftragter', `Spendenaufruf: ${formatMoney(amount, y)}`, 'Die Fans stehen zum Verein.',
      v.crisis
        ? `Rettungs-Trikots, Benefizspiel, Spendenkonto: Die Anhänger bringen ${formatMoney(amount, y)} zusammen. Die Kurve rückt zusammen (Stimmung +2), doch die Schlagzeilen vom klammen Verein kosten etwas Ansehen (−${v.repCostOk.toLocaleString('de-DE')}).`
        : `Erstaunlich: Obwohl der Verein nicht in Not ist, kommen ${formatMoney(amount, y)} zusammen. In der Presse wird gespottet (Ansehen −${v.repCostOk.toLocaleString('de-DE')}).`);
    return `Die Fans spenden ${formatMoney(amount, y)}.`;
  }
  shiftRep(club, -v.repCostFail);
  shiftFans(g, v.crisis ? -1 : -4);
  msg(g, 'Fanbeauftragter', 'Spendenaufruf verpufft', 'Kaum jemand gibt Geld.',
    v.crisis
      ? `Der Aufruf findet zu wenig Echo – die Fans erwarten, dass der Verein seine Hausaufgaben selbst macht. Ansehen −${v.repCostFail.toLocaleString('de-DE')}.`
      : `Ein Verein ohne Not, der um Spenden bittet? Die Fans reagieren verärgert (Stimmung −4), die Presse lacht (Ansehen −${v.repCostFail.toLocaleString('de-DE')}).`);
  return 'Der Spendenaufruf bringt nichts ein.';
}

export function fanBondView(g: Game) {
  const club = mine(g);
  const o = fanBondOutlook(club, year(g), clubMgmt(g).environment?.fanMood ?? 55, membersOf(g, club));
  const block = creditBlocked(g);
  return block ? { ...o, ok: false, reason: block } : o;
}

export function issueFanBond(g: Game): string {
  const o = fanBondView(g);
  if (!o.ok) return o.reason ?? 'Nicht möglich.';
  const club = mine(g);
  const today = g.calendar.currentDate;
  const y = year(g);
  const loan = loanFromOffer({ kind: 'fanbond', principal: o.volume, years: o.years, bullet: true, annualRate: o.rate, monthly: Math.round((o.volume * o.rate) / 12) }, today, KIND_INFO.fanbond.label, 'Fans und Mitglieder');
  (club.loans ??= []).push(loan);
  book(club.finances, today, o.volume, 'financing', 'Fan-Anleihe gezeichnet', true);
  book(club.finances, today, -o.fee, 'other', 'Fan-Anleihe: Ausgabekosten', true);
  (club.fanAppeals ??= []).push({ season: g.season, kind: 'anleihe', ok: true, amount: o.volume });
  shiftFans(g, -1);
  const pct = (o.rate * 100).toFixed(2).replace('.', decSep());
  msg(g, 'Finanzabteilung', `Fan-Anleihe gezeichnet: ${formatMoney(o.volume, y)}`, `${pct} % Zins, ${o.years} Jahre.`,
    `Fans und Mitglieder zeichnen die Anleihe vollständig: ${formatMoney(o.volume, y)} zu ${pct} % Zins über ${o.years} Jahre. `
    + `Die Zinsen werden jährlich fällig (im Spiel monatlich gebucht), die Rückzahlung am Ende der Laufzeit. Ausgabekosten ${formatMoney(o.fee, y)}.`);
  return `Fan-Anleihe über ${formatMoney(o.volume, y)} ausgegeben.`;
}

// -----------------------------------------------------------------------------
// Börsengang
// -----------------------------------------------------------------------------
export const IPO_FLOATS = [10, 20, 25];

export function ipoQuote(g: Game, float: number): { ok: boolean; reason?: string; gross: number; net: number } {
  const club = mine(g);
  const y = year(g);
  const rule = ownershipOf(g);
  const per = investorPrice(lastRevenue(club, y), commercialMultiplier(club, y), 1);
  const { gross, net } = ipoPerPct(per);
  const res = { gross: gross * float, net: net * float };
  const block = creditBlocked(g);
  if (block) return { ok: false, reason: block, ...res };
  if (rule.ipoFrom == null) return { ok: false, reason: 'In diesem Land geht kein Fußballverein an die Börse.', ...res };
  if (y < rule.ipoFrom) return { ok: false, reason: `Ein Börsengang ist hier erst ab ${rule.ipoFrom} realistisch.`, ...res };
  if (!club.corporate) return { ok: false, reason: 'Zuerst den Profibereich in eine Kapitalgesellschaft ausgliedern.', ...res };
  if (club.corporate.listed) return { ok: false, reason: 'Die Gesellschaft ist bereits an der Börse.', ...res };
  if (club.reputation < 68 || (club.finances.leagueTier ?? 1) > 1) return { ok: false, reason: 'Für einen Börsengang ist der Verein zu klein (nur große Vereine der 1. Liga finden Anleger).', ...res };
  if (creditRating(club, y).grade === 'E') return { ok: false, reason: 'Mit dieser Bilanz findet sich keine Bank, die den Börsengang begleitet.', ...res };
  const max = maxExternalFor(g);
  if (externalShare(club) + float > max) return { ok: false, reason: `${rule.rule ? `${rule.rule}: ` : ''}höchstens ${max} % Fremdanteile (frei: ${Math.max(0, max - externalShare(club))} %).`, ...res };
  return { ok: true, ...res };
}

export function goPublic(g: Game, float: number): string {
  const q = ipoQuote(g, float);
  if (!q.ok) return q.reason ?? 'Nicht möglich.';
  const club = mine(g);
  const today = g.calendar.currentDate;
  const y = year(g);
  const corp = club.corporate!;
  corp.listed = { since: y, float, issuePerPct: Math.round(q.gross / float) };
  corp.capitalRaised += q.net;
  book(club.finances, today, q.net, 'other', `Börsengang (${float} % Streubesitz, nach Kosten)`, true);
  shiftFans(g, -Math.round(3 + float / 6));
  club.boardConfidence = clamp((club.boardConfidence ?? 60) + 3, 0, 100);
  msg(g, 'Vorstand', `Börsengang: ${formatMoney(q.net, y)} Kapital`, `${float} % der Anteile im Streubesitz.`,
    `Die Aktie ist gezeichnet: ${float} % der Profi-Gesellschaft liegen jetzt bei Anlegern, der Verein erhält nach Kosten ${formatMoney(q.net, y)}. `
    + 'Börsennotierte Vereine müssen Zahlen offenlegen, Gewinne teilweise ausschütten und erleben jede Niederlage auch im Kurs. '
    + 'Teile der Fans sehen den Schritt kritisch.');
  return `Börsengang mit ${float} % Streubesitz.`;
}

/** Kurs der Aktie gegen den Ausgabepreis (Faktor) – aus Umsatz, Marke und Ergebnis. */
export function shareIndex(g: Game): number | null {
  const club = mine(g);
  const l = club.corporate?.listed;
  if (!l) return null;
  const y = year(g);
  const per = investorPrice(lastRevenue(club, y), commercialMultiplier(club, y), 1);
  const last = (club.finances.seasonHistory ?? []).slice(-1)[0];
  const res = last ? clamp(last.result / Math.max(1, last.revenue), -0.3, 0.3) : 0;
  return Math.round(clamp((per * 0.9 * (1 + res)) / Math.max(1, l.issuePerPct), 0.2, 5) * 100) / 100;
}

/** Saisonwechsel: Dividende an die Anleger (ein Drittel ihres Gewinnanteils), Kursnachricht. */
export function listedSeason(g: Game, date: string, lastResult: number): void {
  const club = mine(g);
  const l = club?.corporate?.listed;
  if (!l) return;
  const y = yearOf(date);
  const div = lastResult > 0 ? Math.round((lastResult * l.float) / 100 / 3) : 0;
  if (div > 0) {
    book(club.finances, date, -div, 'other', 'Dividende an die Aktionäre', true);
    club.corporate!.dividendsPaid = (club.corporate!.dividendsPaid ?? 0) + div;
  } else club.boardConfidence = clamp((club.boardConfidence ?? 60) - 2, 0, 100);
  const k = shareIndex(g) ?? 1;
  pushMessage(personOf(g).messages, makeMessage({
    date, category: 'board', from: 'Finanzabteilung', subject: div > 0 ? `Dividende: ${formatMoney(div, y)}` : 'Keine Dividende für die Aktionäre',
    shortText: `Aktie bei ${Math.round(k * 100)} % des Ausgabepreises.`,
    bodyText: `${div > 0 ? `Die Hauptversammlung beschließt eine Dividende von ${formatMoney(div, y)}.` : 'Ohne Gewinn gibt es keine Dividende – die Aktionäre murren (Vorstandsvertrauen −2).'} `
      + `Die Aktie steht bei ${Math.round(k * 100)} % des Ausgabepreises.`,
  }));
}

// -----------------------------------------------------------------------------
// KI-Vereine (Wunsch Pascal: nutzen Kredite ebenfalls realistisch)
// -----------------------------------------------------------------------------
function hash01(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0) / 4294967296;
}

/**
 * Monatlich: KI-Ligavereine mit tiefem Minus schulden einen Teil der teuren Überziehung
 * (≈ 8 % p. a.) in einen Betriebsmittelkredit um, wenn die Bank mitspielt. Das Konto
 * bleibt im Minus (Sparzwang bleibt), Überschuldung und Lizenz zählen den Kredit voll.
 */
export function aiCreditMonthly(g: Game, today: string): number {
  const y = yearOf(today);
  if (g.ddrHome && y < 1991) return 0;
  let n = 0;
  for (const c of Object.values(g.clubs)) {
    if (isHumanClub(g, c.id) && !(g as { simAutoManage?: boolean }).simAutoManage) continue;
    if (!isLeagueClub(c) || c.finances.balance >= 0) continue;
    const rev = Math.max(1, lastRevenue(c, y));
    if (c.finances.balance > -0.05 * rev) continue;
    if ((c.loans ?? []).some((l) => kindOf(l) === 'liquidity')) continue;
    const want = Math.round((-c.finances.balance * 0.7) / 10000) * 10000;
    const o = creditOffer(c, y, 'liquidity', 0, 3, false);
    const p = Math.min(want, o.maxPrincipal);
    if (p < 10000) continue;
    const ok = creditOffer(c, y, 'liquidity', p, 3, false);
    if (!ok.ok) continue;
    (c.loans ??= []).push(loanFromOffer(ok, today, KIND_INFO.liquidity.label, 'Hausbank'));
    book(c.finances, today, ok.principal, 'financing', 'Auszahlung Betriebsmittelkredit', false);
    n++;
  }
  return n;
}

/**
 * Saisonwechsel: ehrgeizige KI-Vereine mit guter Bonität nehmen gelegentlich einen
 * Transferkredit (vor der Kaderplanung, fließt so ins Transferbudget).
 */
export function aiCreditSeason(g: Game, date: string, season: string): number {
  const y = yearOf(date);
  if (g.ddrHome && y < 1991) return 0;
  let n = 0;
  for (const c of Object.values(g.clubs)) {
    if (isHumanClub(g, c.id) || !isLeagueClub(c) || !c.coach) continue;
    if (c.finances.balance <= 0 || unsecuredDebt(c) > 0) continue;
    const r = creditRating(c, y);
    if (r.grade !== 'A' && r.grade !== 'B') continue;
    const keen = c.coach.philosophy === 'einkauf' ? 0.35 : c.reputation >= 75 ? 0.2 : 0.08;
    if (hash01(`${c.id}:${season}:tcredit`) >= keen) continue;
    const max = creditOffer(c, y, 'transfer', 0, 4, false).maxPrincipal;
    const p = Math.round((max * 0.5) / 10000) * 10000;
    const o = creditOffer(c, y, 'transfer', p, 4, false);
    if (!o.ok) continue;
    (c.loans ??= []).push(loanFromOffer(o, date, KIND_INFO.transfer.label, 'Hausbank'));
    book(c.finances, date, o.principal, 'financing', 'Auszahlung Transferkredit', false);
    n++;
  }
  return n;
}
