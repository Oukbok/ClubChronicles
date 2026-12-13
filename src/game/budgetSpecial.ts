// =============================================================================
// SAISONBUDGET — Umschichten und Sonderbudget direkt am Bauvorhaben (Wunsch Pascal 13.12.2026)
// -----------------------------------------------------------------------------
// Reicht das Infrastruktur-Budget für einen Bau nicht, kann man im Stadion-Planer
//  • umschichten: freie Mittel aus Transfers (zuerst) und Jugend wandern ins Infrastruktur-Budget
//    (wie unter Finanzen › Budget, über confirmBudget – also mit den üblichen Reaktionen);
//  • ein Sonderbudget beim Vorstand beantragen: Er gibt die Lücke frei, wenn die Mindestreserve
//    hält, oder duldet je nach Vertrauen und Epoche ein Loch darunter. Vor 1990 sind Präsidien
//    großzügig (Schulden gehören dazu), in den 1990ern vorsichtiger, ab 2002 mit Lizenzierung streng.
//    Kredite und Auflagen machen ihn knausriger, unter 25 Vertrauen gibt es nichts.
// Antrag und Antwort liegen im Plan der Saison (`BudgetPlan.special`, je Manager in clubMgmt).
// Nach einer Ablehnung kann man erst 30 Tage später neu fragen.
// =============================================================================
import { formatMoney, yearOf } from '../engine/economy';
import { makeMessage, pushMessage } from '../engine/messages';
import { addDaysISO } from '../engine/trainingPlan';
import { BudgetSplit, budgetRoom, confirmBudget, planFor, plannedReserve, planRevenue, spentNow } from './budgetPlan';
import { hasTransferBan } from '../engine/clubEconomy';
import { Game } from './state';
import { personOf } from './person';

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const RETRY_DAYS = 30;

/** Fehlbetrag im Infrastruktur-Budget für eine Ausgabe (0 = reicht oder kein Plan). */
export function infraGap(g: Game, need: number): number {
  const room = budgetRoom(g, 'infra');
  if (room == null || need <= 0) return 0;
  return Math.max(0, Math.round(need - room));
}

/** Was sich ins Infrastruktur-Budget verschieben lässt (nominal). */
export function shiftableToInfra(g: Game): { transfers: number; youth: number; total: number } {
  const p = planFor(g);
  const club = g.clubs[g.managedClubId];
  if (!p || !club) return { transfers: 0, youth: 0, total: 0 };
  const ist = spentNow(g, p);
  const transfers = hasTransferBan(club, g.season) ? 0 : Math.max(0, Math.round(p.chosen.transfers - ist.transfers));
  const youth = Math.max(0, Math.round(budgetRoom(g, 'youth') ?? 0));
  return { transfers, youth, total: transfers + youth };
}

export interface BudgetActionResult { ok: boolean; text: string }

/** Freie Mittel (Transfers, dann Jugend) ins Infrastruktur-Budget schieben, höchstens die Lücke. */
export function shiftToInfra(g: Game, need: number): BudgetActionResult {
  const p = planFor(g);
  const gap = infraGap(g, need);
  if (!p || gap <= 0) return { ok: true, text: 'Das Infrastruktur-Budget deckt die Kosten.' };
  const sh = shiftableToInfra(g);
  if (sh.total <= 0) return { ok: false, text: 'Im Transfer- und im Jugendbudget ist nichts mehr frei.' };
  const fromT = Math.min(gap, sh.transfers);
  const fromY = Math.min(gap - fromT, sh.youth);
  const next: BudgetSplit = { ...p.chosen, transfers: p.chosen.transfers - fromT, youth: p.chosen.youth - fromY, infra: p.chosen.infra + fromT + fromY };
  confirmBudget(g, next);
  const y = yearOf(g.calendar.currentDate);
  const rest = gap - fromT - fromY;
  const done = `Umgeschichtet: ${formatMoney(fromT, y)} aus dem Transferbudget, ${formatMoney(fromY, y)} aus dem Jugendbudget.`;
  return { ok: rest <= 0, text: rest <= 0 ? done : `${done} Es fehlen noch ${formatMoney(rest, y)}.` };
}

/** Wie großzügig der Vorstand unter die Mindestreserve geht (Anteil am Umsatz) – je Epoche. */
export function eraTolerance(year: number): number {
  return year < 1990 ? 0.3 : year < 2002 ? 0.18 : 0.08;
}

export interface SpecialVerdict { ok: boolean; reason: string; dip: number }

/** Entscheidung des Vorstands über ein Sonderbudget in Höhe der Lücke (ohne Wirkung). */
export function specialVerdict(g: Game, gap: number): SpecialVerdict {
  const p = planFor(g);
  const club = g.clubs[g.managedClubId];
  if (!p || !club) return { ok: false, reason: 'Für diese Saison liegt noch kein Budget vor.', dip: 0 };
  const y = yearOf(g.calendar.currentDate);
  const rev = planRevenue(p);
  const conf = club.boardConfidence ?? 60;
  const after = plannedReserve(p) - p.reserveMin - gap; // Reserve nach der Freigabe gegen die Vorgabe
  let tol = eraTolerance(y) * clamp((conf - 35) / 40, 0, 1.25);
  if ((club.loans ?? []).length) tol *= 0.6;
  if ((club.finances.ffp?.warnings ?? 0) > 0 || club.finances.ffp?.banSeason) tol = 0;
  if (conf < 25) return { ok: false, reason: 'Das Vertrauen in dich reicht nicht für zusätzliche Mittel.', dip: 0 };
  if (after >= 0) return { ok: true, reason: 'Die Mindestreserve hält auch mit dem Sonderbudget.', dip: 0 };
  if (-after <= tol * rev) return { ok: true, reason: `Die Reserve sinkt dadurch um ${formatMoney(-after, y)} unter die Vorgabe – der Vorstand trägt das mit.`, dip: -after };
  if (gap > rev * (y < 2002 ? 1.5 : 1)) return { ok: false, reason: 'So viel Geld gibt der Vorstand nicht aus dem laufenden Haushalt frei. Für ein Vorhaben dieser Größe erwartet er einen Kredit.', dip: 0 };
  return { ok: false, reason: `Die Mindestreserve von ${formatMoney(p.reserveMin, y)} wäre deutlich unterschritten.`, dip: 0 };
}

/** Bis wann ein neuer Antrag gesperrt ist (ISO-Datum) oder null. */
export function specialLockedUntil(g: Game): string | null {
  const s = planFor(g)?.special;
  if (!s?.refusedOn) return null;
  const until = addDaysISO(s.refusedOn, RETRY_DAYS);
  return until > g.calendar.currentDate ? until : null;
}

/** Sonderbudget beantragen: der Vorstand entscheidet sofort und schreibt dir. */
export function requestSpecialBudget(g: Game, need: number, what: string): BudgetActionResult {
  const p = planFor(g);
  const club = g.clubs[g.managedClubId];
  const gap = infraGap(g, need);
  if (!p || !club) return { ok: false, text: 'Für diese Saison liegt noch kein Budget vor.' };
  if (gap <= 0) return { ok: true, text: 'Das Infrastruktur-Budget deckt die Kosten.' };
  const today = g.calendar.currentDate;
  const y = yearOf(today);
  const lock = specialLockedUntil(g);
  if (lock) return { ok: false, text: `Der Vorstand hat gerade erst abgelehnt. Ein neuer Antrag ist ab ${lock.slice(8, 10)}.${lock.slice(5, 7)}.${lock.slice(0, 4)} möglich.` };
  const v = specialVerdict(g, gap);
  const s = (p.special ??= { granted: 0, asked: 0 });
  s.asked += 1;
  if (v.ok) {
    p.chosen.infra = Math.round(p.chosen.infra + gap);
    p.reserveMin = Math.max(0, Math.round(p.reserveMin - v.dip));
    s.granted = Math.round(s.granted + gap);
    s.refusedOn = undefined;
    if (v.dip > 0) club.boardConfidence = clamp((club.boardConfidence ?? 60) - 1, 0, 100);
  } else {
    s.refusedOn = today;
  }
  const amount = formatMoney(gap, y);
  pushMessage(personOf(g).messages, makeMessage({
    date: today, category: 'board', from: 'Vorstand',
    subject: v.ok ? `Sonderbudget ${amount} freigegeben` : 'Sonderbudget abgelehnt',
    shortText: v.ok ? `Der Vorstand erhöht das Infrastruktur-Budget für ${what}.` : v.reason,
    bodyText: [
      `Du hast für ${what} ein Sonderbudget von ${amount} beantragt.`,
      v.ok ? `Der Vorstand stimmt zu. ${v.reason}` : `Der Vorstand lehnt ab. ${v.reason}`,
      v.ok ? 'Das Infrastruktur-Budget ist entsprechend erhöht (Finanzen › Budget).' : `Einen neuen Antrag nimmt er frühestens in ${RETRY_DAYS} Tagen an. Du kannst die Budgets umschichten oder das Vorhaben per Kredit finanzieren.`,
    ].join('\n'),
  }));
  return { ok: v.ok, text: v.ok ? `Der Vorstand gibt ${amount} frei. ${v.reason}` : `Der Vorstand lehnt ab: ${v.reason}` };
}


