// =============================================================================
// Einsätze: übrige Fähigkeitspunkte für einen einmaligen Vorteil (Wunsch Pascal 13.12.2026).
// Logik game/managerSkills/uses.ts; gezeigt unter Privat › Fähigkeiten und im Fenster
// „Neuer Fähigkeitspunkt“. Feste Zeilenhöhe: Knopf und Hinweis ändern nur ihren Text.
// =============================================================================
import type { Game } from '../../game/state';
import { MGR_USES, spendUse, sponsorBase, USE_COST, USE_TEXT, useBlock, type MgrUse } from '../../game/managerSkills/uses';
import { ensureMgrSkills } from '../../game/managerSkills/state';
import { fmtPrice } from '../../ui/format';
import { PointCoin } from './PointCoin';

const BLOCK_TEXT = {
  season: 'In dieser Saison schon eingesetzt',
  points: `Dafür brauchst du ${USE_COST} freie Punkte`,
  club: 'Nur mit eigenem Verein',
};

function fxOf(g: Game, u: MgrUse): string {
  return u === 'sponsor' ? `Einmalige Einnahme von etwa ${fmtPrice(sponsorBase(g))}` : USE_TEXT[u].fx;
}

export function SkillUses({ g, onUse, strip }: { g: Game; onUse: () => void; strip?: boolean }) {
  const st = ensureMgrSkills(g);
  return (
    <div className={strip ? 'msu-list msu-strip' : 'msu-list'}>
      {MGR_USES.map((u) => {
        const block = useBlock(g, st, u);
        return (
          <div key={u} className="msu-row" data-use={u}>
            <div className="msu-txt">
              <b>{USE_TEXT[u].label}</b>
              <small title={USE_TEXT[u].text}>{fxOf(g, u)}</small>
            </div>
            <span className="pc-cost msu-coins" title={`${USE_COST} beliebige Punkte`}>{Array.from({ length: USE_COST }, (_, i) => <span key={i} className="pc-cost-i">{i > 0 && <span className="pc-plus">+</span>}<PointCoin r="any" size={18} /></span>)}</span>
            <button type="button" className="b3 msu-btn" disabled={!!block} title={block ? BLOCK_TEXT[block] : USE_TEXT[u].text}
              onClick={() => { if (spendUse(g, u)) onUse(); }}>
              {block === 'season' ? 'Eingesetzt' : 'Einsetzen'}
            </button>
          </div>
        );
      })}
    </div>
  );
}
