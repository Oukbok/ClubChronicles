// =============================================================================
// STADION-PLANER › Prüfung „Saisonbudget“: Lücke im Infrastruktur-Budget direkt
// schließen (Wunsch Pascal 13.12.2026) – umschichten aus Transfers/Jugend oder
// Sonderbudget beim Vorstand beantragen (game/budgetSpecial.ts). Feste Höhe:
// Knopfzeile + eine Zeile für die Antwort, nichts verschiebt sich nach dem Klick.
// =============================================================================
import { useState } from 'react';
import { formatMoney, yearOf } from '../../../engine/economy';
import { infraGap, requestSpecialBudget, shiftableToInfra, shiftToInfra, specialLockedUntil } from '../../../game/budgetSpecial';
import type { Game } from '../../../game/state';

const dmy = (iso: string) => `${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(0, 4)}`;

export function PlanBudgetFix({ g, cost, what, onChange }: { g: Game; cost: number; what: string; onChange: () => void }) {
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  const y = yearOf(g.calendar.currentDate);
  const gap = infraGap(g, cost);
  const sh = shiftableToInfra(g);
  const lock = specialLockedUntil(g);
  if (gap <= 0 && !note) return null;
  const act = (fn: () => { ok: boolean; text: string }) => { setNote(fn()); onChange(); };
  const shiftTip = sh.total > 0
    ? `Frei: ${formatMoney(sh.transfers, y)} im Transferbudget, ${formatMoney(sh.youth, y)} im Jugendbudget. Zuerst wird das Transferbudget genutzt.`
    : 'Im Transfer- und im Jugendbudget ist nichts mehr frei.';
  return (
    <div className="spl-fix" data-fix="budget">
      <div className="spl-fix-btns">
        <button className="b3 b3-s" disabled={gap <= 0 || sh.total <= 0} title={shiftTip} onClick={() => act(() => shiftToInfra(g, cost))}>
          Budget umschichten
        </button>
        <button className="b3 b3-s" disabled={gap <= 0 || !!lock} title={lock ? `Neuer Antrag ab ${dmy(lock)}` : 'Der Vorstand entscheidet nach Vertrauen, Reserve und Epoche.'} onClick={() => act(() => requestSpecialBudget(g, cost, what))}>
          Sonderbudget beantragen
        </button>
      </div>
      <div className={`spl-fix-note ${note ? (note.ok ? 'ok' : 'bad') : ''}`}>{note?.text ?? (lock ? `Der Vorstand hat zuletzt abgelehnt. Neuer Antrag ab ${dmy(lock)}.` : '')}</div>
    </div>
  );
}
