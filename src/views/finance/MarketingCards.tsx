// =============================================================================
// Werbekanäle als Fotokarten (Wahl Pascal 13.12.2026, Mockup Marketing 04 „Ausbauen mit Wirkung“):
// nur die Kanäle der Epoche, je Karte Stufenleiste, Vorschau „Nächste Stufe: Wirkung · Kosten“
// und großer Knopf „Ausbauen auf Stufe N“ (beim Hover grün). Zurück geht es mit dem kleinen „−“.
// CSS: styles/28-marketing-cards.css
// =============================================================================
import { GOAL_LABEL, MARKETING_GOALS, areaMonthlyCostBase, channelGoals, type MarketingArea, type MarketingGoal } from '../../data/marketing';
import { marketingPreview } from '../../game/marketingGame';
import type { Game } from '../../game/state';
import { PhotoCard, photoFor } from '../../ui/photo/PhotoKit';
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
  const base = marketingPreview(g, budgets);
  const many = areas.length > 6;
  const cols = many ? Math.ceil(areas.length / 2) : Math.max(1, areas.length);
  return (
    <div className={`pk-cards mkc-cards${many ? ' two' : ''}`} style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
      {areas.map((a) => {
        const units = budgets[a.id] ?? 0;
        const max = units >= a.maxUnits;
        const cost = Math.round(areaMonthlyCostBase(a, units) * price * scale);
        const nextCost = max ? 0 : Math.round(areaMonthlyCostBase(a, units + 1) * price * scale) - cost;
        // Wirkung der nächsten Stufe: stärkstes Ziel des Kanals, Unterschied zur heutigen Einstellung.
        let eff = '';
        if (!max) {
          const nx = marketingPreview(g, { ...budgets, [a.id]: units + 1 });
          const w = channelGoals(a.id);
          const top = MARKETING_GOALS.filter((k) => w[k]).sort((x, y) => (w[y] ?? 0) - (w[x] ?? 0))[0];
          const r0 = base.rows.find((r) => r.goal === top), r1 = nx.rows.find((r) => r.goal === top);
          if (top && r0 && r1) {
            eff = brandGoal(top)
              ? tt('{0} +{1} Punkte', label(top), (r1.target - r0.target).toFixed(1).replace('.', decSep()))
              : `${label(top)} +${fmtDM(Math.max(0, r1.perYear - r0.perYear))}/${tt('Jahr')}`;
          }
        }
        const src = photoFor(year, PHOTO[a.id] ?? { news: ['marketing'] }, `mkt-${a.id}`);
        return (
          <PhotoCard key={a.id} src={src} title={a.name} dim={!units} className="mkc-card" tag={tt('Stufe {0}/{1}', units, a.maxUnits)}
            lines={[<span key="d" className="mkc-desc">{a.desc}</span>, units ? tt('{0} / Monat', fmtDM(cost)) : tt('nicht geschaltet')]}>
            <span className="mkc-steps">{Array.from({ length: a.maxUnits }, (_, i) => <i key={i} className={i < units ? 'on' : ''} />)}</span>
            <span className="mkc-prev">{max ? tt('Höchste Stufe erreicht') : <>{tt('Nächste Stufe')}: <b>{eff}</b><br />{tt('kostet zusätzlich {0} im Monat', fmtDM(nextCost))}</>}</span>
            <span className="mkc-row">
              {units > 0 && <button type="button" className="mkc-down" title={tt('Eine Stufe zurück')} onClick={() => setUnits(a.id, units - 1)}>−</button>}
              <button type="button" className="mkc-grow" disabled={max} onClick={() => setUnits(a.id, units + 1)}>
                {max ? tt('Voll ausgebaut') : tt('Ausbauen auf Stufe {0}', units + 1)}
              </button>
            </span>
          </PhotoCard>
        );
      })}
    </div>
  );
}
