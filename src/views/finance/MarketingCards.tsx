// =============================================================================
// Werbekanäle als Karten (Wahl Pascal 19.12.2026, Mockup Marketing-Karten 01 „Navy-Fläche“):
// Foto nur oben mit Titel und Stufe, darunter feste Navy-Fläche mit weißer Schrift – Beschreibung,
// laufende Kosten, Stufenleiste (lila), „Nächste Stufe: Wirkung · Kosten“ und großer Knopf
// „Ausbauen auf Stufe N“. Zurück geht es mit „−“. Vorher Fotokarte mit Text direkt auf dem Foto
// (schlecht lesbar). CSS: styles/28-marketing-cards.css
// =============================================================================
import { GOAL_LABEL, MARKETING_GOALS, areaMonthlyCostBase, channelGoals, type MarketingArea, type MarketingGoal } from '../../data/marketing';
import { marketingPreview } from '../../game/marketingGame';
import type { Game } from '../../game/state';
import { useState } from 'react';
import { photoFor } from '../../ui/photo/PhotoKit';
import { MarketingConfirm } from './MarketingConfirm';
import type { ClubMotif } from '../../data/clubPhotos';
import type { NewsKind } from '../../data/newsPhotos';
import type { PressMotif } from '../../data/pressPhotos';
import { fmtDM } from '../../ui/format';
import { t as tt, decSep } from '../../i18n';

const PHOTO: Record<string, { press?: PressMotif[]; news?: NewsKind[]; club?: ClubMotif[] }> = {
  stadionwerbung: { news: ['marketing'], press: ['stadion'] },
  lokalpresse: { news: ['private'] },
  fernsehwerbung: { news: ['office'] },
  ueberregional: { news: ['marketing'] },
  merchandising_kampagne: { club: ['shop'], news: ['marketing'] },
  online: { news: ['inbox'] },
  socialmedia: { news: ['fan-relations'] },
  influencer: { press: ['fans'] },
  international: { news: ['board-room'] },
};

const label = (k: MarketingGoal) => GOAL_LABEL[k].replace(/\s*\(.*\)$/, '');
const brandGoal = (k: MarketingGoal) => k === 'reg' || k === 'nat' || k === 'intl';

export function MarketingCards({ g, areas, budgets, price, scale, year, setUnits }: {
  g: Game; areas: MarketingArea[]; budgets: Record<string, number>; price: number; scale: number; year: number;
  setUnits: (id: string, units: number) => void;
}) {
  const [ask, setAsk] = useState<string | null>(null);
  const askArea = ask ? areas.find((a) => a.id === ask) : undefined;
  const base = marketingPreview(g, budgets);
  const many = areas.length > 6;
  const cols = many ? Math.ceil(areas.length / 2) : Math.max(1, areas.length);
  return (
    <div className={`mkc-cards${many ? ' two' : ''}`} style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
      {areas.map((a) => {
        const units = budgets[a.id] ?? 0;
        const max = units >= a.maxUnits;
        const cost = Math.round(areaMonthlyCostBase(a, units) * price * scale);
        const nextCost = max ? 0 : Math.round(areaMonthlyCostBase(a, units + 1) * price * scale) - cost;
        // Wirkung der nächsten Stufe: stärkstes Ziel des Kanals, Unterschied zur heutigen Einstellung.
        let effL = '', effV = '';
        if (!max) {
          const nx = marketingPreview(g, { ...budgets, [a.id]: units + 1 });
          const w = channelGoals(a.id);
          const top = MARKETING_GOALS.filter((k) => w[k]).sort((x, y) => (w[y] ?? 0) - (w[x] ?? 0))[0];
          const r0 = base.rows.find((r) => r.goal === top), r1 = nx.rows.find((r) => r.goal === top);
          if (top && r0 && r1) {
            effL = label(top);
            effV = brandGoal(top)
              ? `+${(r1.target - r0.target).toFixed(1).replace('.', decSep())} ${tt('Punkte')}`
              : `+${fmtDM(Math.max(0, r1.perYear - r0.perYear))}/${tt('Jahr')}`;
          }
        }
        const src = photoFor(year, PHOTO[a.id] ?? { news: ['marketing'] }, `mkt-${a.id}`);
        return (
          <div key={a.id} className={`mkc-card${units ? '' : ' off'}`}>
            <div className={`mkc-photo${src ? '' : ' pk-none'}`} style={src ? { backgroundImage: `url(${src})` } : undefined}>
              <span className="mkc-tag">{tt('Stufe {0}/{1}', units, a.maxUnits)}</span>
              <b className="mkc-title">{a.name}</b>
            </div>
            <div className="mkc-body">
              <span className="mkc-desc">{a.desc}</span>
              <span className="mkc-now">{units ? tt('{0} / Monat', fmtDM(cost)) : tt('nicht geschaltet')}</span>
              <span className="mkc-steps">{Array.from({ length: a.maxUnits }, (_, i) => <i key={i} className={i < units ? 'on' : ''} />)}</span>
              <span className="mkc-eff">{max ? <em>{tt('Höchste Stufe erreicht')}</em> : <><em>{tt('Nächste Stufe')}: {effL}</em><b>{effV}</b></>}</span>
              {!max && <span className="mkc-cost">{tt('kostet zusätzlich {0} im Monat', fmtDM(nextCost))}</span>}
              <span className="mkc-row">
                {units > 0 && <button type="button" className="mkc-down" title={tt('Eine Stufe zurück')} onClick={() => setUnits(a.id, units - 1)}>−</button>}
                <button type="button" className="mkc-grow" disabled={max} onClick={() => setAsk(a.id)}>
                  {max ? tt('Voll ausgebaut') : tt('Ausbauen auf Stufe {0}', units + 1)}
                </button>
              </span>
            </div>
          </div>
        );
      })}
      {askArea && <MarketingConfirm g={g} area={askArea} units={budgets[askArea.id] ?? 0} budgets={budgets} price={price} scale={scale}
        onOk={() => { setUnits(askArea.id, (budgets[askArea.id] ?? 0) + 1); setAsk(null); }} onClose={() => setAsk(null)} />}
    </div>
  );
}
