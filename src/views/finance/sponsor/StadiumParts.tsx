// =============================================================================
// Sponsoring › Stadion: Stadionname und Tribünennamen (Banden haben einen eigenen Reiter)
// und die Angebote für den Stadionnamen (Wahl Pascal 17.12.2026, Mockup runde2 04).
// Unterschreiben öffnet die Karteikarte mit Rückfrage (Fans verlieren Stimmung).
// =============================================================================
import { useState, type KeyboardEvent, type MouseEvent } from 'react';
import { STANDS } from '../../../data/seatingCatalog';
import { NAMING_RIGHTS_YEAR, namingAnnualNominal } from '../../../engine/clubBusiness';
import { acceptNaming, currentNamingOffers } from '../../../game/clubBusiness';
import { STAND_SPONSOR_YEAR, standAnnualNominal, standLabel } from '../../../game/standNames';
import { fmtDM } from '../../../ui/format';
import type { CatExtra } from './CategoryTab';
import { namingFree, namingIndustry, type SpCtx } from './model';
import { SponsorLogo } from './SponsorLogo';
import { StadiumDetail, type StadiumSel } from './StadiumDetail';
import type { SponsorUi } from './useSponsorUi';

const stop = (f: () => void) => (e: MouseEvent) => { e.stopPropagation(); f(); };

export function stadiumExtra(ctx: SpCtx, ui: SponsorUi, sel: StadiumSel, setSel: (s: StadiumSel) => void): CatExtra {
  // Klick wählt die Kachel (Box darunter), Rechtsklick bleibt das Aktionsmenü.
  const pick = (key: StadiumSel, b: ReturnType<SponsorUi['bind']>) => ({ ...b,
    onClick: (e: MouseEvent) => { e.stopPropagation(); setSel(key); },
    onKeyDown: (e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSel(key); } else b.onKeyDown(e); } });
  const { g, club, year } = ctx;
  const nr = club.namingRights;
  const offers = currentNamingOffers(g);
  const nt = { kind: 'naming' as const };
  const free = namingFree(ctx);
  const head = (
    <div className="spc-head">
      <div className="spc-sec">Stadionname</div>
      <div className={`spc-kv ${sel === 'naming' ? 'on' : ''}`} {...pick('naming', ui.bind(nt, club.stadium.name))}>
        <span><b>{club.stadium.name}</b>{nr && <small>Partner {nr.sponsor} · bis {nr.untilYear}</small>}</span>
        {nr ? <b>{fmtDM(namingAnnualNominal(nr, club, year))} pro Jahr</b>
          : free ? <span className="spc-freelbl"><i className="sub3-dot" />kein Namenspartner</span>
            : <span className="spc-dim">Namensrechte ab {NAMING_RIGHTS_YEAR}</span>}
      </div>
      <div className="spc-sec">Tribünennamen</div>
      <div className="spc-stands">
        {STANDS.map((s) => {
          const t = { kind: 'stand' as const, id: s.id };
          const n = club.standNames?.[s.id];
          return (
            <div key={s.id} className={`spc-stand ${sel === s.id ? 'on' : ''}`} {...pick(s.id, ui.bind(t, s.name))}>
              <b>{standLabel(club, s.id)}</b>
              <small>{n?.kind === 'sponsor' ? `${fmtDM(standAnnualNominal(n, club, year))} pro Jahr` : n?.kind === 'legend' ? 'Legende' : 'ohne Namen'}</small>
            </div>
          );
        })}
      </div>
    </div>
  );
  const offerRows = offers.length ? <NamingOffers ctx={ctx} ui={ui} free={free} /> : null;
  const named = STANDS.filter((s) => club.standNames?.[s.id]?.kind === 'sponsor').length;
  const hint = [nr ? `Stadionname ${fmtDM(namingAnnualNominal(nr, club, year))} pro Jahr` : free ? 'Stadionname frei' : `Namensrechte ab ${NAMING_RIGHTS_YEAR}`,
    `${named} von ${STANDS.length} Tribünen mit Partner`].join(' · ');
  return { head, offers: offerRows, offerCount: offers.length, free: free ? 1 : 0, hint, emptyNote: year < NAMING_RIGHTS_YEAR
    ? `Stadionnamen werden erst ab ${NAMING_RIGHTS_YEAR} verkauft, Tribünennamen ab ${STAND_SPONSOR_YEAR}. Nach Vereinslegenden benennen kannst du Tribünen schon jetzt.`
    : 'Für den Stadionnamen liegt gerade kein Angebot vor. Angebote für Tribünennamen stehen in der Box der gewählten Tribüne.', detail: <StadiumDetail ctx={ctx} ui={ui} sel={sel} /> };
}

/** Angebote für den Stadionnamen: Unterschreiben mit Rückfrage direkt in der Zeile (kein Fenster), Verhandeln am Tisch. */
function NamingOffers({ ctx, ui, free }: { ctx: SpCtx; ui: SponsorUi; free: boolean }) {
  const { g, club, year } = ctx;
  const [ask, setAsk] = useState<number | null>(null);
  const offers = currentNamingOffers(g);
  return (
    <>
      <div className="spc-sec">Stadionname{free ? ' · frei' : ''}</div>
      {offers.map((o, i) => {
        const t = { kind: 'namingOffer' as const, idx: i };
        const b = ui.bind(t, o.sponsor);
        const renewal = club.namingRights?.sponsor === o.sponsor;
        return (
          <div key={o.sponsor + i} className={`spc-offer ${ask === i ? 'on' : ''}`} {...b}>
            <SponsorLogo name={o.sponsor} industry={namingIndustry(o.sponsor)} year={year} variant="mark" className="spc-logo" />
            <span className="spc-on"><b>{o.sponsor}</b><span>{ask === i ? (renewal ? 'Wirklich verlängern?' : 'Wirklich unterschreiben?') : `„${o.arenaName}“ · bis ${o.untilYear}`}</span></span>
            <b className="spc-val">{fmtDM(namingAnnualNominal(o, club, year))}<small>pro Jahr</small></b>
            <span className="spc-acts" onContextMenu={(e) => e.stopPropagation()}>
              {ask === i ? <>
                <button type="button" className="b3 b3-xl b3-primary" onClick={stop(() => { setAsk(null); ui.act(acceptNaming(g, o)); })}>Ja</button>
                <button type="button" className="b3 b3-xl" onClick={stop(() => setAsk(null))}>Nein</button>
              </> : <>
                <button type="button" className="b3 b3-xl b3-primary" onClick={stop(() => setAsk(i))}>{renewal ? 'Verlängern' : 'Unterschreiben'}</button>
                <button type="button" className="b3 b3-xl" onClick={(e) => b.onClick(e)}>Verhandeln</button>
              </>}
            </span>
          </div>
        );
      })}
    </>
  );
}
