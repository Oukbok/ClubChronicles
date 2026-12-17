// =============================================================================
// Hauptsponsor › „Bewegung am Sponsorenmarkt“ (Wahl Pascal 15.12.2026, Mockup 03):
// untere Box mit Umschalter Ereignisse / Angebote / Erledigt. Ereignisse als Karten
// (Logo, Etikett, Titel, große Kennzahl, Gründe, Frist, großer Knopf), Angebote wie
// bisher als Vergleichstabelle (`offers`), Erledigt = abgeschlossene Ereignisse.
// =============================================================================
import type { ReactNode } from 'react';
import { sponsorEvents, dealOf, type SponsorEvent } from '../../../game/sponsorEvents';
import { moodOf } from '../../../game/sponsorMood';
import { DashBox, Empty } from '../../../ui/DashPage';
import { fmtDM } from '../../../ui/format';
import Seg from '../../../ui/Seg';
import { EvTag, MoodMeter, dayText, eventFigure, eventTitle } from './eventParts';
import { untilSeason, type SpCtx } from './model';
import { SponsorLogo } from './SponsorLogo';

export type MarketView = 'ev' | 'offers' | 'done';
type View = MarketView;

export function MarketBox({ ctx, offerCount, offers, onOpen, view, onView }: {
  ctx: SpCtx; offerCount: number; offers: ReactNode; onOpen: (id: string) => void; view: View | null; onView: (v: View) => void;
}) {
  const evs = sponsorEvents(ctx.g);
  const open = evs.filter((e) => e.status === 'open');
  const done = evs.filter((e) => e.status !== 'open');
  const cur: View = view ?? (open.length ? 'ev' : 'offers');
  const list = cur === 'ev' ? open : done;
  return (
    <DashBox title="Bewegung am Sponsorenmarkt" icon="negotiations" info="sponsorEreignisse" span={2} flush
      right={<span className="sp3-hint">{cur === 'offers' ? 'Zeiger auf ein Angebot: Vorschau auf dem Trikot' : 'Ereignisse dieser Saison · neueste zuerst'}</span>}>
      <div className="sp3-hp-offers">
        <div className="sp3-hp-bar">
          <Seg<View> value={cur} onChange={onView} aria-label="Ansicht"
            options={[{ v: 'ev', label: `Ereignisse (${open.length})` }, { v: 'offers', label: `Angebote (${offerCount})` }, { v: 'done', label: `Erledigt (${done.length})` }]} />
          {cur !== 'offers' && <span className="dnote">Ein Ereignis wartet höchstens bis zum angegebenen Tag, danach entscheidet der Partner selbst.</span>}
        </div>
        {cur === 'offers' ? offers : (
          <div className="spe-cards sb-keep">
            {list.length ? list.slice(0, 8).map((e) => <EventCard key={e.id} ctx={ctx} e={e} onOpen={onOpen} />)
              : <Empty icon="sponsoring">{cur === 'ev' ? 'Gerade bewegt sich nichts. Partner melden sich, wenn sie verlängern wollen, Konkurrenten bieten oder eine Krise kommt.' : 'Noch nichts erledigt in dieser Saison.'}</Empty>}
          </div>
        )}
      </div>
    </DashBox>
  );
}

function EventCard({ ctx, e, onOpen }: { ctx: SpCtx; e: SponsorEvent; onOpen: (id: string) => void }) {
  const { g, club, year } = ctx;
  const d = dealOf(g, e);
  const who = e.kind === 'poach' && e.offer ? e.offer : e;
  const fig = eventFigure(e, fmtDM);
  return (
    <div className={`spe-card ${e.status === 'open' && (e.kind === 'poach' || e.kind === 'crisis') ? 'on' : ''}`} role="button" tabIndex={0} onClick={() => onOpen(e.id)}>
      <div className="spe-card-top"><SponsorLogo name={who.partner} industry={who.industry} year={year} variant="mark" className="spe-logo" /><EvTag e={e} /></div>
      <h4>{eventTitle(g, e)}</h4>
      <div className="big">{fig ?? (d ? <MoodMeter value={moodOf(g, club, d).mood} /> : '')}</div>
      <p>{e.status === 'open' ? e.cause : e.outcome}</p>
      {d && e.status === 'open' && <div className="spe-why"><div><span>Vertrag bis</span><em>{untilSeason(g.season, d.yearsLeft)}</em></div><div><span>Stimmung</span><em>{<MoodMeter value={moodOf(g, club, d).mood} />}</em></div></div>}
      <div className="foot">
        <small>{e.status === 'open' ? `Antwort bis ${dayText(e.until)}` : dayText(e.date)}</small>
        <button className={`b3 b3-xl ${e.status === 'open' && (e.kind === 'poach' || e.kind === 'crisis') ? 'b3-primary' : ''}`} onClick={(ev) => { ev.stopPropagation(); onOpen(e.id); }}>
          {e.status !== 'open' ? 'Ansehen' : e.kind === 'poach' ? 'Vergleichen' : e.kind === 'extend' ? 'Ansehen' : 'Entscheiden'}
        </button>
      </div>
    </div>
  );
}
