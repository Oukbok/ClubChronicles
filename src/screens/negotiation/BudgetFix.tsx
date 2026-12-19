// =============================================================================
// VERHANDLUNGSTISCH › Auswirkung: Transferbudget nachverhandeln (Wunsch Pascal 19.12.2026).
// Reicht das Transferbudget für die Sofortzahlung nicht, schichtet man hier direkt um oder bittet
// den Vorstand um mehr (game/transferBudgetAsk.ts). Feste Höhe: Hinweiszeile + zwei Knöpfe, die
// immer da sind (gesperrt, solange das Budget reicht) – nach einem Klick verschiebt sich nichts.
// =============================================================================
import { useState } from 'react';
import { economyScale, yearOf } from '../../engine/economy';
import { requestTransferBudget, shiftableToTransfers, shiftToTransfers, transferAskBlocked, transferAskLockedUntil, transferGapPrice } from '../../game/transferBudgetAsk';
import type { Game } from '../../game/state';
import { fmtPrice } from '../../ui/format';

const dmy = (iso: string) => `${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(0, 4)}`;

export function BudgetFix({ g, upfront, what, onChange }: { g: Game; upfront: number; what: string; onChange: () => void }) {
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  const y = yearOf(g.calendar.currentDate);
  const gap = transferGapPrice(g, upfront);
  const sh = shiftableToTransfers(g);
  const lock = transferAskLockedUntil(g);
  const blocked = transferAskBlocked(g);
  const act = (fn: () => { ok: boolean; text: string }) => { setNote(fn()); onChange(); };
  const text = note && (gap <= 0 || !note.ok) ? note.text
    : gap <= 0 ? 'Reicht das Budget nicht, kannst du hier umschichten oder den Vorstand um mehr bitten.'
      : blocked ? blocked
        : `Es fehlen ${fmtPrice(gap)}. ${sh.total > 0 ? `In Infrastruktur und Jugend sind ${fmtPrice(Math.floor(sh.total / economyScale(y) / 1000) * 1000)} frei.` : 'Andere Budgets sind ausgeschöpft.'}${lock ? ` Neuer Antrag beim Vorstand ab ${dmy(lock)}.` : ''}`;
  return (
    <div className="vt-bfix" data-fix="transferbudget">
      <div className={`vt-bfix-note${note && (gap <= 0 || !note.ok) ? (note.ok ? ' ok' : ' bad') : gap > 0 ? ' bad' : ''}`} aria-live="polite">{text}</div>
      <button type="button" className="b3 b3-xl" disabled={gap <= 0 || !!blocked || sh.total <= 0} onClick={() => act(() => shiftToTransfers(g, upfront))}>Umschichten</button>
      <button type="button" className="b3 b3-xl" disabled={gap <= 0 || !!blocked || !!lock} onClick={() => act(() => requestTransferBudget(g, upfront, what))}>Vorstand fragen</button>
    </div>
  );
}
