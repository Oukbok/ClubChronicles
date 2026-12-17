// =============================================================================
// Sponsoring › Übersicht (Wahl Pascal 17.12.2026, Mockup runde2 01):
//   oben   vier Kennzahlen (Sponsoring pro Jahr, freie Flächen, offene Angebote,
//          laufen diese Saison aus)
//   unten  alle Flächen auf einen Blick, je Kategorie eine Zeile mit Karten;
//          freie Plätze als eigene Karte mit Zahl der Angebote. Klick auf eine
//          Karte öffnet die Kategorie, Rechtsklick die Aktionen.
// =============================================================================
import { SLOT_BY_ID } from '../../../data/sponsorCatalog';
import { NAMING_RIGHTS_YEAR, namingAnnualNominal } from '../../../engine/clubBusiness';
import { STAND_SPONSOR_YEAR } from '../../../game/standNames';
import { currentNamingOffers } from '../../../game/clubBusiness';
import { openSponsorEvents } from '../../../game/sponsorEvents';
import { moodOf } from '../../../game/sponsorMood';
import { DashBox, DashPage } from '../../../ui/DashPage';
import { fmtDM } from '../../../ui/format';
import { EvTag, MoodMeter } from './eventParts';
import { CATS, dealValue, namingFree, namingIndustry, sumDeals, tilesFor, untilSeason, type SpCat, type SpCtx } from './model';
import { SponsorLogo } from './SponsorLogo';
import type { SponsorUi } from './useSponsorUi';

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export function OverviewTab({ ctx, ui, onTab }: { ctx: SpCtx; ui: SponsorUi; onTab: (t: SpCat) => void }) {
  const { g, club, year, deals, offers } = ctx;
  const nr = club.namingRights;
  const nOffers = currentNamingOffers(g);
  const naming = nr ? namingAnnualNominal(nr, club, year) : 0;
  const total = deals.reduce((a, d) => a + dealValue(ctx, d), 0) + naming;
  const evs = openSponsorEvents(g);
  const rows = CATS.map((c) => {
    const tiles = tilesFor(ctx, c.slots, false);
    const free = tiles.filter((t) => t.kind === 'free');
    return { ...c, tiles, free, sum: sumDeals(ctx, c.slots) + (c.id === 'stadion' ? naming : 0) };
  });
  const freeNames = rows.flatMap((r) => r.free.map((t) => SLOT_BY_ID[t.slot].short));
  if (namingFree(ctx)) freeNames.unshift('Stadionname');
  const ending = deals.filter((d) => d.yearsLeft <= 1);
  const allOffers = offers.length + nOffers.length;
  const go = (c: SpCat) => ({ onClick: () => onTab(c) });

  return (
    <DashPage className="sp3-dpage spo-page">
      <div className="spo-kpis">
        <Kpi label="Sponsoring pro Jahr" value={fmtDM(total)} sub={`${plural(deals.length + (nr ? 1 : 0), 'Partner', 'Partner')} auf allen Flächen`} />
        <Kpi label="Freie Flächen" value={String(freeNames.length)} sub={freeNames.length ? [...new Set(freeNames)].join(', ') : 'Alle Flächen belegt'} />
        <Kpi label="Offene Angebote" value={String(allOffers)} sub={evs.length ? `dazu ${plural(evs.length, 'offenes Ereignis', 'offene Ereignisse')}` : allOffers ? 'In der Kategorie unterschreiben oder verhandeln' : 'Gerade keine Angebote'} />
        <Kpi label="Laufen diese Saison aus" value={String(ending.length)} sub={ending.length ? ending.map((d) => d.partner).join(', ') : 'Kein Vertrag endet'} />
      </div>
      <DashBox title="Alle Flächen auf einen Blick" info="partnerPyramide" span={3} flush
        right={<span className="sp3-hint">Klick auf eine Karte öffnet die Kategorie · roter Punkt im Menü = Platz frei</span>}>
        <div className="spo-wall sb-keep">
          {rows.map((r) => (
            <div key={r.id} className="spo-cat">
              <button type="button" className="spo-cat-h" {...go(r.id)}><span>{r.name}</span><b>{r.sum ? fmtDM(r.sum) : '–'}</b></button>
              <div className="spo-cards">
                {r.id === 'stadion' && nr && (
                  <div className="spo-card" {...ui.bind({ kind: 'naming' }, club.stadium.name)} onClick={() => onTab('stadion')}>
                    <SponsorLogo name={nr.sponsor} industry={namingIndustry(nr.sponsor)} year={nr.fromYear} variant="mark" className="spc-logo" />
                    <span className="spo-n"><b>{nr.sponsor}</b><small>Stadionname · bis {nr.untilYear}</small></span>
                    <span className="spo-v"><b>{fmtDM(naming)}</b></span>
                  </div>
                )}
                {r.id === 'stadion' && namingFree(ctx) && (
                  <div className="spo-card free" role="button" tabIndex={0} onClick={() => onTab('stadion')}>
                    <span className="spo-n"><b>Stadionname · frei</b><small>{nOffers.length ? plural(nOffers.length, 'Angebot', 'Angebote') : 'noch kein Angebot'}</small></span>
                  </div>
                )}
                {r.tiles.map((t) => {
                  if (t.kind === 'deal') {
                    const d = t.deal;
                    const e = evs.find((x) => x.dealId === d.id);
                    const b = ui.bind({ kind: 'deal', id: d.id }, d.partner);
                    return (
                      <div key={t.key} className={`spo-card ${e ? 'hl' : ''}`} {...b} onClick={() => onTab(r.id)}>
                        <SponsorLogo name={d.partner} industry={d.industry} year={Number(d.since.slice(0, 4))} variant="mark" className="spc-logo" />
                        <span className="spo-n"><b>{d.partner}</b><small>{SLOT_BY_ID[d.slot].short} · bis {untilSeason(g.season, d.yearsLeft)}</small></span>
                        <span className="spo-v"><b>{fmtDM(dealValue(ctx, d))}</b>{e ? <EvTag e={e} /> : <MoodMeter value={moodOf(g, club, d).mood} />}</span>
                      </div>
                    );
                  }
                  const n = t.kind === 'free' ? t.offers : 0;
                  return (
                    <div key={t.key} className="spo-card free" {...ui.bind({ kind: 'free', slot: t.slot }, SLOT_BY_ID[t.slot].short)} onClick={() => onTab(r.id)}>
                      <span className="spo-n"><b>{SLOT_BY_ID[t.slot].short} · frei</b><small>{n ? plural(n, 'Angebot', 'Angebote') : 'noch kein Angebot'}</small></span>
                    </div>
                  );
                })}
                {!r.tiles.length && !(r.id === 'stadion' && (nr || namingFree(ctx))) && <span className="dnote spo-none">{emptyText(ctx, r.id)}</span>}
              </div>
            </div>
          ))}
        </div>
      </DashBox>
    </DashPage>
  );
}

function Kpi({ label, value, sub }: { label: string; value: string; sub: string }) {
  return <div className="spo-kpi"><span>{label}</span><b>{value}</b><em>{sub}</em></div>;
}

/** Leere Kategorie: wann die erste Fläche kommt (statt nur „keine Flächen“). */
function emptyText(ctx: SpCtx, cat: SpCat): string {
  if (cat === 'stadion') return ctx.year < NAMING_RIGHTS_YEAR ? `Stadionnamen ab ${NAMING_RIGHTS_YEAR}, Tribünennamen ab ${STAND_SPONSOR_YEAR}.` : 'Noch kein Namenspartner.';
  const l = tilesFor(ctx, CATS.find((c) => c.id === cat)!.slots, true).find((t) => t.kind === 'locked');
  return l?.kind === 'locked' ? `Noch keine Flächen dieser Art – ${SLOT_BY_ID[l.slot].short} ${l.why}.` : 'In deiner Liga noch keine Flächen dieser Art.';
}
