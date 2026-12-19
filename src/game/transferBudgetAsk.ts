// =============================================================================
// TRANSFERBUDGET NACHVERHANDELN (Wunsch Pascal 19.12.2026)
// -----------------------------------------------------------------------------
// Reicht das Transferbudget für die Sofortzahlung einer Ablöse/Leihgebühr nicht, kann man direkt
// am Verhandlungstisch
//  • umschichten: freie Mittel aus Infrastruktur (zuerst) und Jugend wandern ins Transferbudget
//    (über confirmBudget – also mit den üblichen Reaktionen von Vorstand und Fans);
//  • den Vorstand um mehr Transferbudget bitten: Er entscheidet wie beim Sonderbudget für Bauten
//    (budgetSpecial.ts › specialVerdict: Reserve, Vertrauen, Epoche, Kredite, Auflagen).
// Antrag und Antwort liegen im Plan der Saison (`BudgetPlan.transferAsk`). Nach einer Ablehnung
// nimmt der Vorstand erst 30 Tage später einen neuen Antrag an.
// Beträge: `upfront` und `transferBudget` in Preisen (1975-Basis wie fmtPrice), Budgetplan nominal.
// =============================================================================
import { economyScale, formatMoney, yearOf } from '../engine/economy';
import { makeMessage, pushMessage } from '../engine/messages';
import { addDaysISO } from '../engine/trainingPlan';
import { hasTransferBan } from '../engine/clubEconomy';
import { applyBudget, type BudgetSplit, budgetRoom, confirmBudget, planFor } from './budgetPlan';
import { specialVerdict, type BudgetActionResult } from './budgetSpecial';
import { personOf } from './person';
import type { Game } from './state';

const RETRY_DAYS = 30;
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** Fehlbetrag im Transferbudget für eine Sofortzahlung (Preis, auf 1.000 aufgerundet; 0 = reicht). */
export function transferGapPrice(g: Game, upfront: number): number {
  const club = g.clubs[g.managedClubId];
  if (!club || upfront <= 0) return 0;
  const gap = upfront - Math.max(0, club.finances.transferBudget);
  return gap > 0 ? Math.ceil(gap / 1000) * 1000 : 0;
}

const nominal = (g: Game, price: number) => Math.round(price * economyScale(yearOf(g.calendar.currentDate)));

/** Was sich aus anderen Budgets ins Transferbudget verschieben lässt (nominal). */
export function shiftableToTransfers(g: Game): { infra: number; youth: number; total: number } {
  const p = planFor(g);
  const club = g.clubs[g.managedClubId];
  if (!p || !club || hasTransferBan(club, g.season)) return { infra: 0, youth: 0, total: 0 };
  const infra = Math.max(0, Math.round(budgetRoom(g, 'infra') ?? 0));
  const youth = Math.max(0, Math.round(budgetRoom(g, 'youth') ?? 0));
  return { infra, youth, total: infra + youth };
}

/** Bis wann ein neuer Antrag gesperrt ist (ISO-Datum) oder null. */
export function transferAskLockedUntil(g: Game): string | null {
  const s = planFor(g)?.transferAsk;
  if (!s?.refusedOn) return null;
  const until = addDaysISO(s.refusedOn, RETRY_DAYS);
  return until > g.calendar.currentDate ? until : null;
}

/** Warum gar nichts geht (Sperre, kein Plan) – oder null. */
export function transferAskBlocked(g: Game): string | null {
  const club = g.clubs[g.managedClubId];
  if (!club) return 'Kein Verein.';
  if (hasTransferBan(club, g.season)) return 'Während der Transfersperre gibt es kein Transferbudget.';
  if (!planFor(g)) return 'Für diese Saison liegt noch kein Budget vor (Finanzen › Budget).';
  return null;
}

/** Freie Mittel (Infrastruktur, dann Jugend) ins Transferbudget schieben, höchstens die Lücke. */
export function shiftToTransfers(g: Game, upfront: number): BudgetActionResult {
  const p = planFor(g);
  const gapP = transferGapPrice(g, upfront);
  if (gapP <= 0) return { ok: true, text: 'Das Transferbudget reicht.' };
  const blocked = transferAskBlocked(g);
  if (blocked || !p) return { ok: false, text: blocked ?? '' };
  const gap = nominal(g, gapP);
  const sh = shiftableToTransfers(g);
  if (sh.total <= 0) return { ok: false, text: 'Im Infrastruktur- und im Jugendbudget ist nichts mehr frei.' };
  const fromI = Math.min(gap, sh.infra);
  const fromY = Math.min(gap - fromI, sh.youth);
  const next: BudgetSplit = { ...p.chosen, infra: p.chosen.infra - fromI, youth: p.chosen.youth - fromY, transfers: p.chosen.transfers + fromI + fromY };
  confirmBudget(g, next);
  const y = yearOf(g.calendar.currentDate);
  const rest = gap - fromI - fromY;
  const parts = [fromI > 0 ? `${formatMoney(fromI, y)} aus der Infrastruktur` : '', fromY > 0 ? `${formatMoney(fromY, y)} aus der Jugend` : ''].filter(Boolean).join(' und ');
  const done = `Umgeschichtet: ${parts}.`;
  return { ok: rest <= 0, text: rest <= 0 ? done : `${done} Es fehlen noch ${formatMoney(rest, y)}.` };
}

/** Vorstand um mehr Transferbudget bitten: Er entscheidet sofort und schreibt dir. */
export function requestTransferBudget(g: Game, upfront: number, what: string): BudgetActionResult {
  const p = planFor(g);
  const club = g.clubs[g.managedClubId];
  const gapP = transferGapPrice(g, upfront);
  if (gapP <= 0) return { ok: true, text: 'Das Transferbudget reicht.' };
  const blocked = transferAskBlocked(g);
  if (blocked || !p || !club) return { ok: false, text: blocked ?? '' };
  const today = g.calendar.currentDate;
  const y = yearOf(today);
  const lock = transferAskLockedUntil(g);
  if (lock) return { ok: false, text: `Der Vorstand hat gerade erst abgelehnt. Ein neuer Antrag ist ab ${lock.slice(8, 10)}.${lock.slice(5, 7)}.${lock.slice(0, 4)} möglich.` };
  const gap = nominal(g, gapP);
  const v = specialVerdict(g, gap);
  const s = (p.transferAsk ??= { granted: 0, asked: 0 });
  s.asked += 1;
  if (v.ok) {
    const prev = { ...p.chosen };
    p.chosen = { ...p.chosen, transfers: Math.round(p.chosen.transfers + gap) };
    p.reserveMin = Math.max(0, Math.round(p.reserveMin - v.dip));
    applyBudget(g, p, prev);
    s.granted = Math.round(s.granted + gap);
    s.refusedOn = undefined;
    if (v.dip > 0) club.boardConfidence = clamp((club.boardConfidence ?? 60) - 1, 0, 100);
  } else {
    s.refusedOn = today;
  }
  const amount = formatMoney(gap, y);
  pushMessage(personOf(g).messages, makeMessage({
    date: today, category: 'board', from: 'Vorstand',
    subject: v.ok ? `Transferbudget um ${amount} erhöht` : 'Mehr Transferbudget abgelehnt',
    shortText: v.ok ? `Der Vorstand gibt mehr Geld für ${what} frei.` : v.reason,
    bodyText: [
      `Du hast für ${what} ${amount} mehr Transferbudget beantragt.`,
      v.ok ? `Der Vorstand stimmt zu. ${v.reason}` : `Der Vorstand lehnt ab. ${v.reason}`,
      v.ok ? 'Das Transferbudget ist entsprechend erhöht (Finanzen › Budget).' : `Einen neuen Antrag nimmt er frühestens in ${RETRY_DAYS} Tagen an. Du kannst Mittel aus Infrastruktur und Jugend umschichten oder dein Angebot anders aufteilen (Raten, Nachschläge).`,
    ].join('\n'),
  }));
  return { ok: v.ok, text: v.ok ? `Der Vorstand gibt ${amount} mehr frei. ${v.reason}` : `Der Vorstand lehnt ab: ${v.reason}` };
}
