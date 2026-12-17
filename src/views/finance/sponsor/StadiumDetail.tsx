// =============================================================================
// Sponsoring › Stadion: Box unter Stadionname und Tribünen (freie Fläche nutzen,
// wie CategoryDetail in den anderen Reitern). Zeigt die gewählte Kachel groß:
// Stadionname (Partner, Wert, Laufzeit, Angebote) oder eine Tribüne (Name,
// Legende/Sponsor, Plätze, Angebote) mit Knopf zur Karteikarte.
// =============================================================================
import { LOGE_GUESTS, STAND } from '../../../data/seatingCatalog';
import { NAMING_RIGHTS_YEAR, namingAnnualNominal } from '../../../engine/clubBusiness';
import { rawStandCaps } from '../../../engine/seating';
import { currentNamingOffers } from '../../../game/clubBusiness';
import { STAND_SPONSOR_YEAR, standAnnualNominal, standLabel, standOffers } from '../../../game/standNames';
import type { StandId } from '../../../types';
import { DashBox } from '../../../ui/DashPage';
import { fmtDM } from '../../../ui/format';
import { namingIndustry, type SpCtx } from './model';
import { SponsorLogo } from './SponsorLogo';
import type { SponsorUi } from './useSponsorUi';

export type StadiumSel = 'naming' | StandId;

export function StadiumDetail({ ctx, ui, sel }: { ctx: SpCtx; ui: SponsorUi; sel: StadiumSel }) {
  const { g, club, year } = ctx;
  if (sel === 'naming') {
    const nr = club.namingRights;
    const offers = currentNamingOffers(g);
    const best = [...offers].sort((a, b) => b.annualValue - a.annualValue)[0];
    return (
      <DashBox title="Stadionname" info="namensrechte" span={2}>
        <div className="spd-grid">
          <div className="spd-who">
            {nr ? <SponsorLogo name={nr.sponsor} industry={namingIndustry(nr.sponsor)} year={nr.fromYear} variant="mark" className="spd-logo" />
              : <span className="spd-blank">{year >= NAMING_RIGHTS_YEAR && <i className="sub3-dot" />}</span>}
            <span className="spd-name"><b>{club.stadium.name}</b>
              <span>{nr ? `Namenspartner ${nr.sponsor}` : year >= NAMING_RIGHTS_YEAR ? 'Kein Namenspartner' : `Namensrechte werden erst ab ${NAMING_RIGHTS_YEAR} verkauft`}</span></span>
          </div>
          <div className="spd-kvs">
            <div><span>Pro Jahr</span><b>{nr ? fmtDM(namingAnnualNominal(nr, club, year)) : '–'}</b></div>
            <div><span>Vertrag bis</span><b>{nr ? `30.06.${nr.untilYear}` : '–'}</b></div>
            <div><span>Angebote</span><b>{year < NAMING_RIGHTS_YEAR ? `ab ${NAMING_RIGHTS_YEAR}` : offers.length || 'keine'}</b></div>
            {best && <div><span>Bestes Angebot</span><b>{best.sponsor} · {fmtDM(namingAnnualNominal(best, club, year))}</b></div>}
            <div className="spd-acts">
              <button type="button" className="b3 b3-xl" onClick={() => ui.open({ kind: 'naming' })}>Details</button>
            </div>
            <p className="dnote spd-note">{nr ? 'Verlängerungsangebote des Partners kommen gegen Ende der Laufzeit.' : 'Traditionsbewusste Fans nehmen einen Kunstnamen übel – je nach Vereinsphilosophie sinkt die Fan-Stimmung einmalig.'}</p>
          </div>
        </div>
      </DashBox>
    );
  }
  const st = STAND[sel];
  const cur = club.standNames?.[sel];
  const caps = rawStandCaps(club)?.[sel];
  const places = caps ? Object.entries(caps).reduce((a, [k, v]) => a + (k === 'loge' ? v * LOGE_GUESTS : v), 0) : 0;
  const offers = standOffers(g, sel);
  const best = [...offers].sort((a, b) => b.annualValue - a.annualValue)[0];
  return (
    <DashBox title={st.name} span={2}>
      <div className="spd-grid">
        <div className="spd-who">
          {cur?.kind === 'sponsor' ? <SponsorLogo name={cur.sponsor} industry={namingIndustry(cur.sponsor)} year={cur.fromYear} variant="mark" className="spd-logo" />
            : <span className="spd-blank" />}
          <span className="spd-name"><b>{standLabel(club, sel)}</b>
            <span>{standLabel(club, sel) !== st.name ? `${st.name} · ` : ''}{st.sub}{cur?.kind === 'legend' ? ' · nach einer Vereinslegende benannt' : cur?.kind === 'sponsor' ? ` · Partner ${cur.sponsor}` : ' · ohne Namen'}</span></span>
        </div>
        <div className="spd-kvs">
          <div><span>Plätze</span><b>{places ? places.toLocaleString('de-DE') : '–'}</b></div>
          <div><span>Pro Jahr</span><b>{cur?.kind === 'sponsor' ? fmtDM(standAnnualNominal(cur, club, year)) : '–'}</b></div>
          <div><span>Vertrag bis</span><b>{cur?.kind === 'sponsor' ? `30.06.${cur.untilYear}` : '–'}</b></div>
          <div><span>Angebote</span><b>{year < STAND_SPONSOR_YEAR ? `ab ${STAND_SPONSOR_YEAR}` : offers.length || 'keine'}</b></div>
          {best && <div><span>Bestes Angebot</span><b>{best.sponsor} · {fmtDM(standAnnualNominal(best, club, year))}</b></div>}
          <div className="spd-acts">
            <button type="button" className="b3 b3-xl b3-primary" onClick={() => ui.open({ kind: 'stand', id: sel })}>Benennen</button>
          </div>
          <p className="dnote spd-note">Eine Legende bringt kein Geld, aber dauerhaft bessere Fan-Stimmung. Ein Sponsor auf einer Legenden-Tribüne empört die Fans.</p>
        </div>
      </div>
    </DashBox>
  );
}
