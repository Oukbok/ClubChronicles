// =============================================================================
// Bestätigungsfenster beim Ausbauen eines Werbekanals (Wunsch Pascal 19.12.2026):
// zeigt noch einmal die Kosten, den späteren Nutzen je Werbeziel (volle Wirkung) und die
// Ausbaudauer (Anlauf bis zur Hälfte und bis fast voller Wirkung, game/marketingGame.ts
// `marketingRampMonths`); erst „Ausbauen auf Stufe N“ setzt die Stufe. Kleines Fenster mit
// fester Größe (`modal modal-xl mkc-win`), CSS 28-marketing-cards.css.
// =============================================================================
import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { modalHost } from '../../ui/modalHost';
import { GOAL_LABEL, MARKETING_GOALS, areaMonthlyCostBase, channelGoals, type MarketingArea, type MarketingGoal } from '../../data/marketing';
import { marketingPreview, marketingRampMonths } from '../../game/marketingGame';
import type { Game } from '../../game/state';
import { fmtDM } from '../../ui/format';
import { t as tt, decSep } from '../../i18n';

const brandGoal = (k: MarketingGoal) => k === 'reg' || k === 'nat' || k === 'intl';

export function MarketingConfirm({ g, area, units, budgets, price, scale, onOk, onClose }: {
  g: Game; area: MarketingArea; units: number; budgets: Record<string, number>; price: number; scale: number;
  onOk: () => void; onClose: () => void;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.stopPropagation(); onClose(); }
      if (e.key === 'Enter') { e.stopPropagation(); e.preventDefault(); onOk(); }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onClose, onOk]);
  const next = units + 1;
  const costNow = Math.round(areaMonthlyCostBase(area, units) * price * scale);
  const costNext = Math.round(areaMonthlyCostBase(area, next) * price * scale);
  const extra = costNext - costNow;
  // Späterer Nutzen: Unterschied der Zielwirkung je Werbeziel (volle Wirkung, nach dem Anlauf).
  const base = marketingPreview(g, budgets), nx = marketingPreview(g, { ...budgets, [area.id]: next });
  const w = channelGoals(area.id);
  const goals = MARKETING_GOALS.filter((k) => w[k]).sort((x, y) => (w[y] ?? 0) - (w[x] ?? 0));
  const gains = goals.map((k) => {
    const r0 = base.rows.find((r) => r.goal === k), r1 = nx.rows.find((r) => r.goal === k);
    if (!r0 || !r1) return null;
    const v = brandGoal(k)
      ? `+${(r1.target - r0.target).toFixed(1).replace('.', decSep())} ${tt('Punkte')}`
      : `+${fmtDM(Math.max(0, r1.perYear - r0.perYear))}/${tt('Jahr')}`;
    return { k, label: GOAL_LABEL[k].replace(/\s*\(.*\)$/, ''), v };
  }).filter((x): x is { k: MarketingGoal; label: string; v: string } => !!x);
  const half = Math.max(...goals.map((k) => marketingRampMonths(k, 0.5)), 1);
  const full = Math.max(...goals.map((k) => marketingRampMonths(k, 0.9)), 1);

  return createPortal(
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal modal-xl mkc-win" role="dialog" aria-label={area.name} onClick={(e) => e.stopPropagation()}>
        <div className="mx-head"><h2>{tt('{0} ausbauen', area.name)}</h2><span className="mx-sub">{tt('Stufe {0} → {1} von {2}', units, next, area.maxUnits)}</span>
          <button className="modal-close" onClick={onClose} aria-label={tt('Schließen')}>×</button></div>
        <div className="mx-body mkc-win-body">
          <section className="mkc-win-sec">
            <h3>{tt('Kosten')}</h3>
            <div className="mkc-win-big">+{fmtDM(extra)} <small>{tt('im Monat')}</small></div>
            <p>{tt('{0} im Jahr · danach kostet der Kanal {1} im Monat', fmtDM(extra * 12), fmtDM(costNext))}</p>
          </section>
          <section className="mkc-win-sec">
            <h3>{tt('Späterer Nutzen')}</h3>
            <ul className="mkc-win-list">
              {gains.map((x) => <li key={x.k}><span>{x.label}</span><b>{x.v}</b></li>)}
            </ul>
            <p>{tt('bei voller Wirkung; mehr Erfolg verstärkt die Werbung, eine Krise schwächt sie')}</p>
          </section>
          <section className="mkc-win-sec">
            <h3>{tt('Ausbaudauer')}</h3>
            <div className="mkc-win-big">{tt('etwa {0} Monate', full)}</div>
            <p>{tt('bis zur fast vollen Wirkung · die Hälfte wirkt nach {0} Monaten', half)}</p>
          </section>
        </div>
        <div className="mkc-win-foot">
          <button type="button" className="b3 b3-xl" onClick={onClose}>{tt('Abbrechen')}</button>
          <button type="button" className="b3 b3-xl b3-primary" onClick={onOk}>{tt('Ausbauen auf Stufe {0}', next)}</button>
        </div>
      </div>
    </div>,
    modalHost(),
  );
}
