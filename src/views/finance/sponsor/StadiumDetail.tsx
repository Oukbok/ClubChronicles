// =============================================================================
// Sponsoring › Stadion: Box unter Stadionname und Tribünen. Zeigt die gewählte
// Kachel groß und alle Aktionen direkt in der Box (Wunsch Pascal 19.12.2026:
// kein Fenster nötig, erst zum Verhandeln geht es an den Tisch):
//   Stadionname  Wert, Laufzeit, Angebote (Unterschreiben mit Rückfrage in der
//                Angebote-Box rechts, StadiumParts › NamingOffers)
//   Tribüne      links Vereinslegende wählen + benennen, ernannte Legenden, Knopf
//                „Vereinslegenden ernennen“ (Fenster LegendsModal); rechts Wert/Plätze, Sponsorangebote annehmen,
//                Namen zurücksetzen, zum Kartenverkauf
// =============================================================================
import { useState } from 'react';
import { LOGE_GUESTS, STAND } from '../../../data/seatingCatalog';
import { NAMING_RIGHTS_YEAR, namingAnnualNominal } from '../../../engine/clubBusiness';
import { rawStandCaps } from '../../../engine/seating';
import { currentNamingOffers } from '../../../game/clubBusiness';
import {
  MAX_LEGENDS, STAND_SPONSOR_YEAR, acceptStandOffer, legendCandidates, nameStandAfterLegend,
  resetStandName, standAnnualNominal, standLabel, standOffers,
} from '../../../game/standNames';
import type { StandId } from '../../../types';
import { DashBox } from '../../../ui/DashPage';
import { fmtDM } from '../../../ui/format';
import Select from '../../../ui/Select';
import { namingIndustry, type SpCtx } from './model';
import { SponsorLogo } from './SponsorLogo';
import { LegendsModal } from '../../club/legacy/LegendsModal';
import type { SponsorUi } from './useSponsorUi';

export type StadiumSel = 'naming' | StandId;

const fmtD = (iso: string) => `${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(0, 4)}`;

export function StadiumDetail({ ctx, ui, sel }: { ctx: SpCtx; ui: SponsorUi; sel: StadiumSel }) {
  return sel === 'naming' ? <NamingDetail ctx={ctx} /> : <StandDetail key={sel} ctx={ctx} ui={ui} id={sel} />;
}

function NamingDetail({ ctx }: { ctx: SpCtx }) {
  const { g, club, year } = ctx;
  const nr = club.namingRights;
  const offers = currentNamingOffers(g);
  const best = [...offers].sort((a, b) => b.annualValue - a.annualValue)[0];
  const base = club.stadium.baseName && club.stadium.baseName !== club.stadium.name ? club.stadium.baseName : null;
  return (
    <DashBox title="Stadionname" info="namensrechte" span={2}>
      <div className="spd-grid">
        <div className="spd-who">
          {nr ? <SponsorLogo name={nr.sponsor} industry={namingIndustry(nr.sponsor)} year={nr.fromYear} variant="mark" className="spd-logo" />
            : <span className="spd-blank">{year >= NAMING_RIGHTS_YEAR && <i className="sub3-dot" />}</span>}
          <span className="spd-name"><b>{club.stadium.name}</b>
            <span>{nr ? `Namenspartner ${nr.sponsor}` : year >= NAMING_RIGHTS_YEAR ? 'Kein Namenspartner' : `Namensrechte werden erst ab ${NAMING_RIGHTS_YEAR} verkauft`}{base ? ` · früher ${base}` : ''}</span></span>
          <p className="dnote spd-full">{year < NAMING_RIGHTS_YEAR
            ? 'Stadionnamen werden in dieser Epoche noch nicht verkauft. Ab 2000 melden sich Interessenten.'
            : 'Traditionsbewusste Fans nehmen einen Kunstnamen übel – je nach Vereinsphilosophie sinkt die Fan-Stimmung einmalig. Angebote stehen rechts: Unterschreiben fragt einmal nach, Verhandeln führt an den Verhandlungstisch.'}</p>
        </div>
        <div className="spd-kvs">
          <div><span>Pro Jahr</span><b>{nr ? fmtDM(namingAnnualNominal(nr, club, year)) : '–'}</b></div>
          <div><span>Laufzeit</span><b>{nr ? `${nr.fromYear} bis 30.06.${nr.untilYear}` : '–'}</b></div>
          <div><span>Angebote</span><b>{year < NAMING_RIGHTS_YEAR ? `ab ${NAMING_RIGHTS_YEAR}` : offers.length || 'keine'}</b></div>
          {best && <div><span>Bestes Angebot</span><b>{best.sponsor} · {fmtDM(namingAnnualNominal(best, club, year))} pro Jahr</b></div>}
          {best && <div><span>Stadion hieße dann</span><b>{best.arenaName}</b></div>}
        </div>
      </div>
    </DashBox>
  );
}

function StandDetail({ ctx, ui, id }: { ctx: SpCtx; ui: SponsorUi; id: StandId }) {
  const { g, club, year } = ctx;
  const [pick, setPick] = useState('');
  const st = STAND[id];
  const cur = club.standNames?.[id];
  const caps = rawStandCaps(club)?.[id];
  const places = caps ? Object.entries(caps).reduce((a, [k, v]) => a + (k === 'loge' ? v * LOGE_GUESTS : v), 0) : 0;
  const offers = standOffers(g, id);
  const legends = club.clubLegends ?? [];
  const usedLegend = new Set(Object.values(club.standNames ?? {}).filter((n) => n?.kind === 'legend').map((n) => (n as { legendId: string }).legendId));
  const nCands = legends.length < MAX_LEGENDS ? legendCandidates(g).length : 0;
  const [legOpen, setLegOpen] = useState(false);
  const act = (e: string | null) => { setPick(''); ui.act(e); };
  return (
    <DashBox title={st.name} span={2} right={<span className="sp3-hint">{st.sub}{places ? ` · ${places.toLocaleString('de-DE')} Plätze` : ''}</span>}>
      <div className="spd-grid">
        <div className="spd-col">
          <div className="spd-who">
            {cur?.kind === 'sponsor' ? <SponsorLogo name={cur.sponsor} industry={namingIndustry(cur.sponsor)} year={cur.fromYear} variant="mark" className="spd-logo" />
              : <span className="spd-blank" />}
            <span className="spd-name"><b>{standLabel(club, id)}</b>
              <span>{cur?.kind === 'legend' ? `nach einer Vereinslegende benannt · seit ${fmtD(cur.since)}` : cur?.kind === 'sponsor' ? `Partner ${cur.sponsor} · ${fmtDM(standAnnualNominal(cur, club, year))} pro Jahr · bis 30.06.${cur.untilYear}` : 'ohne Namen'}</span></span>
          </div>
          <div className="spc-sec">Nach einer Vereinslegende benennen</div>
          {legends.length ? (
            <div className="spd-pick">
              <Select width={300} value={pick} placeholder="Legende wählen …" onChange={setPick}
                options={legends.map((l) => ({ value: l.id, label: `${l.name} · ${l.apps} Spiele`, disabled: usedLegend.has(l.id) }))} />
              <button type="button" className="b3 b3-xl b3-primary" disabled={!pick} onClick={() => act(nameStandAfterLegend(g, id, pick))}>Benennen</button>
            </div>
          ) : <p className="dnote">Noch keine Vereinslegende ernannt – das geht über „Vereinslegenden ernennen“.</p>}
          <p className="dnote">Bringt kein Geld, aber die Fans sind stolz darauf: Die Stimmung steigt sofort und bleibt dauerhaft etwas höher.</p>
          <div className="spc-sec">Vereinslegenden {legends.length}/{MAX_LEGENDS}</div>
          <div className="spd-list spd-scroll sb-out">
            {legends.map((l) => <div key={l.id} className="spd-li"><span><b>{l.name}</b><small>{l.apps} Spiele · {l.goals} Tore · ernannt {fmtD(l.since)}</small></span></div>)}
            {!legends.length && <p className="dnote">{nCands ? `${nCands} Spieler erfüllen die Voraussetzung (mindestens 120 Pflichtspiele).` : 'Noch hat niemand 120 Pflichtspiele für den Verein bestritten.'}</p>}
          </div>
          <div className="spd-acts">
            <button type="button" className="b3 b3-xl" onClick={() => setLegOpen(true)}>Vereinslegenden ernennen</button>
          </div>
        </div>
        <div className="spd-col">
          <div className="spc-sec">Angebote für den Tribünennamen</div>
          <div className="spd-list">
            {offers.length ? offers.map((o, i) => (
              <div key={o.sponsor + i} className="spd-li">
                <SponsorLogo name={o.sponsor} industry={namingIndustry(o.sponsor)} year={year} variant="mark" className="spc-logo" />
                <span><b>{o.sponsor}</b><small>„{o.name}“ · bis {o.untilYear}</small></span>
                <b className="spc-val">{fmtDM(standAnnualNominal(o, club, year))}<small>pro Jahr</small></b>
                <button type="button" className="b3 b3-xl b3-primary" onClick={() => act(acceptStandOffer(g, id, i))}>Annehmen</button>
              </div>
            )) : <p className="dnote">{year < STAND_SPONSOR_YEAR ? `Tribünennamen verkauft in dieser Epoche noch niemand – Firmen melden sich ab ${STAND_SPONSOR_YEAR}.` : cur?.kind === 'sponsor' ? 'Der Vertrag läuft noch. Ein Jahr vor dem Ende melden sich Interessenten.' : places ? 'Im Moment keine Interessenten.' : 'Die Tribüne ist noch nicht ausgebaut.'}</p>}
            {cur?.kind === 'legend' && offers.length > 0 && <div className="sp-warn">Ein Firmenname statt einer Legende empört die Fans.</div>}
          </div>
          <div className="spd-acts">
            <button type="button" className="b3 b3-xl" disabled={!cur} onClick={() => { resetStandName(g, id); act(null); }}>Wieder „{st.name}“</button>
            <button type="button" className="b3 b3-xl" onClick={() => ui.goto('kartenverkauf')}>Zum Kartenverkauf</button>
          </div>
        </div>
      </div>
      {legOpen && <LegendsModal g={g} onClose={() => setLegOpen(false)} onChange={() => ui.act(null)} />}
    </DashBox>
  );
}
