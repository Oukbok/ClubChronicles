// =============================================================================
// Sponsoring › Kategorie: Box unter der Vertragstabelle (Wunsch Pascal 17.12.2026:
// freien Platz nutzen). Zeigt den gewählten Partner groß: Stimmung und was sie
// bewegt, Vertrag (pro Jahr, Laufzeit, Prämien, Klauseln) und die Aktionen
// „Vorzeitig verlängern anfragen“, „Details“ bzw. offenes Ereignis. Für einen
// freien Platz: Fläche, Marktwert, bestes Angebot.
// =============================================================================
import { useState } from 'react';
import { SLOT_BY_ID } from '../../../data/sponsorCatalog';
import { slotMarketValue } from '../../../engine/sponsorship';
import { askEarlyRenewal, canAskRenewal, openSponsorEvents } from '../../../game/sponsorEvents';
import { moodOf } from '../../../game/sponsorMood';
import type { SponsorDeal, SponsorSlotId } from '../../../types/sponsor';
import { DashBox, Empty } from '../../../ui/DashPage';
import { fmtDM } from '../../../ui/format';
import { MoodMeter } from './eventParts';
import { dealValue, untilSeason, yearsText, type SpCtx } from './model';
import { ClauseList, bonusText, partnerMeta, yearly } from './parts';
import { SponsorLogo } from './SponsorLogo';
import type { SponsorUi } from './useSponsorUi';

export type DetailSel = { kind: 'deal'; deal: SponsorDeal } | { kind: 'free'; slot: SponsorSlotId } | null;

export function CategoryDetail({ ctx, ui, sel, onOpenEvent, emptyText }: { ctx: SpCtx; ui: SponsorUi; sel: DetailSel; onOpenEvent: (id: string) => void; emptyText?: string }) {
  const [note, setNote] = useState<{ id: string; text: string } | null>(null);
  if (!sel) return <DashBox title="Partner" span={2}><Empty icon="sponsoring">{emptyText ?? 'In dieser Kategorie gibt es noch keine Partner.'}</Empty></DashBox>;
  const { g, club, year } = ctx;
  if (sel.kind === 'free') {
    const def = SLOT_BY_ID[sel.slot];
    const offers = ctx.offers.filter((o) => o.slot === sel.slot && !o.renewal).sort((a, b) => b.annualValue - a.annualValue);
    const best = offers[0];
    return (
      <DashBox title={`${def.short}: Platz frei`} info="sponsorKlauseln" span={2}>
        <div className="spd-grid">
          <div className="spd-who">
            <span className="spd-blank"><i className="sub3-dot" /></span>
            <span className="spd-name"><b>{def.name}</b><span>{def.desc}</span></span>
          </div>
          <div className="spd-kvs">
            <div><span>Marktwert</span><b>≈ {fmtDM(slotMarketValue(club, sel.slot, year, ctx.tier))} pro Jahr</b></div>
            <div><span>Angebote</span><b>{offers.length || 'noch keine'}</b></div>
            {best && <div><span>Bestes Angebot</span><b>{best.partner} · {fmtDM(yearly(best.annualValue, year))} · {yearsText(best.years)}</b></div>}
            <p className="dnote">Angebote stehen rechts. Interessenten melden sich zum Saisonwechsel und im Lauf der Saison für freie Plätze.</p>
          </div>
        </div>
      </DashBox>
    );
  }
  const d = sel.deal;
  const m = moodOf(g, club, d);
  const ev = openSponsorEvents(g).find((e) => e.dealId === d.id);
  const canAsk = d.yearsLeft >= 2 && canAskRenewal(g, d) && !ev;
  const bonus = bonusText(d.bonuses, year);
  const ask = () => {
    const r = askEarlyRenewal(g, d.id);
    setNote({ id: d.id, text: r.text });
    ui.act(null);
    if (r.event) onOpenEvent(r.event.id);
  };
  const shown = note?.id === d.id ? note.text : null;
  return (
    <DashBox title={d.partner} info="sponsorStimmung" span={2}>
      <div className="spd-grid">
        <div className="spd-who">
          <SponsorLogo name={d.partner} industry={d.industry} year={Number(d.since.slice(0, 4))} variant="mark" className="spd-logo" />
          <span className="spd-name"><b>{d.partner}</b><span>{SLOT_BY_ID[d.slot].name} · {partnerMeta(d)}</span></span>
          <div className="spd-mood"><MoodMeter value={m.mood} /></div>
          <div className="spd-why">
            {m.why.length ? m.why.slice(0, 4).map((w, i) => <div key={i} className={w.v > 0 ? 'p' : w.v < 0 ? 'n' : ''}><span>{w.t}</span><em>{w.v > 0 ? ['', 'etwas', 'gut', 'stark'][w.v] : ['', 'etwas', 'spürbar', 'stark'][-w.v]}</em></div>)
              : <div><span>Noch nichts Besonderes</span><em>ruhig</em></div>}
          </div>
        </div>
        <div className="spd-kvs">
          <div><span>Pro Jahr</span><b>{fmtDM(dealValue(ctx, d))}</b></div>
          <div><span>Vertrag bis</span><b>{untilSeason(g.season, d.yearsLeft)}</b></div>
          {d.next && <div><span>Ab nächster Saison</span><b>{fmtDM(yearly(d.next.annualValue, year))}</b></div>}
          <div><span>Prämien</span><b>{bonus || '–'}</b></div>
          <div className="cl"><span>Klauseln</span><ClauseList clauses={d.clauses} compact /></div>
          <div className="spd-acts">
            {ev ? <button type="button" className="b3 b3-xl b3-primary" onClick={() => onOpenEvent(ev.id)}>Ereignis ansehen</button>
              : <button type="button" className="b3 b3-xl" disabled={!canAsk} onClick={ask}>Vorzeitig verlängern anfragen</button>}
            <button type="button" className="b3 b3-xl" onClick={() => ui.open({ kind: 'deal', id: d.id })}>Details</button>
          </div>
          <p className="dnote spd-note">{shown ?? (d.yearsLeft < 2 ? 'Im letzten Vertragsjahr kommt das Verlängerungsangebot im Januar.' : 'Einmal je Saison und Partner. Begeisterte Partner bieten von sich aus an.')}</p>
        </div>
      </div>
    </DashBox>
  );
}
