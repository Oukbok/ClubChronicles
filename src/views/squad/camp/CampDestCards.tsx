// =============================================================================
// TRAININGSLAGER – Ziele als Fotokarten (Wahl Pascal 12.12.2026, Mockup 06/01
// „Ziele als Fotos“): Solange im offenen Fenster noch kein Lager gebucht ist, zeigt
// die Seite die buchbaren Ziele mit Ortsfoto (data/campImages.ts), Anreise,
// Testgegnern und grob geschätzten Kosten. Ein Klick wählt ein Ziel; „<Ziel> planen“
// öffnet den Planer mit diesem Ziel (CampPlanner `initialDest`).
// Ohne Foto zeigt die Karte die gezeichnete Landschaft (CampScenery).
// =============================================================================
import { CAMP_OPP_LABEL, CampDestination } from '../../../data/campDestinations';
import { defaultLodging } from '../../../data/campLodgings';
import { campCostBase, campMonth } from '../../../engine/trainingCamp';
import { economyScale } from '../../../engine/economy';
import type { CampSeason } from '../../../game/winterShared';
import { fmtDM } from '../../../ui/format';
import { CampScenery } from './CampScenery';

import { decSep } from '../../../i18n';
const TRANSPORT: Record<CampDestination['transport'], string> = { bus: 'Bus', bahn: 'Bahn', flug: 'Flug' };
const hours = (h: number) => `${String(h).replace('.', decSep())} h`;

/** Untergrenze der Kosten (günstigste Unterkunft) für ein übliches Lager (Standard-Unterkunft, 9 Tage Sommer / 7 Tage Winter), nominal. */
export function campCardCost(d: CampDestination, season: CampSeason, year: number, rep: number): number {
  const l = defaultLodging(d.id, year);
  if (!l) return 0;
  return Math.round(campCostBase(d, l, season === 'summer' ? 9 : 7, rep) * economyScale(year));
}

export function CampDestCards({ list, locked = [], obligation, note, season, year, rep, sel, onSel, onPlan }: {
  list: CampDestination[]; season: CampSeason; year: number; rep: number;
  /** Gesperrte Ziele (Ansehen, Jahr) gedimmt hinten, mit Grund – damit klar ist, warum es nicht mehr gibt. */
  locked?: { d: CampDestination; reason: string }[];
  /** Ziel aus dem Sponsor-Vertrag (Marke „Sponsor-Pflicht“). */
  obligation?: string;
  /** Hinweiszeile über den Karten (Sponsor-Pflicht, warum nur wenige Ziele). */
  note?: string;
  sel?: string; onSel: (id: string) => void; onPlan: (id: string) => void;
}) {
  return (
    <div className="cpd-wrap">
      {note && <div className="cpd-note">{note}</div>}
      <div className="cpd-grid">
      {list.map((d) => {
        const cost = campCardCost(d, season, year, rep);
        return (
          <button key={d.id} className={`cpd-card ${sel === d.id ? 'on' : ''}`} data-dest={d.id}
            onClick={() => onSel(d.id)} onDoubleClick={() => onPlan(d.id)}>
            <span className="cpd-photo"><CampScenery d={d} month={campMonth(undefined, season)} /></span>
            {d.id === obligation && <span className="cpd-tag">Sponsor-Pflicht</span>}
            {cost > 0 && <span className="cpd-price">ab {fmtDM(cost)}</span>}
            <span className="cpd-text">
              <b>{d.name}</b>
              <span>{d.place}</span>
              <span>{TRANSPORT[d.transport]} {hours(d.travelH)} · {CAMP_OPP_LABEL[d.opp]}</span>
            </span>
          </button>
        );
      })}
      {locked.map(({ d, reason }) => (
        <div key={d.id} className="cpd-card locked" data-dest={d.id} aria-disabled title={`${d.name}: ${reason}`}>
          <span className="cpd-photo"><CampScenery d={d} month={campMonth(undefined, season)} /></span>
          <span className="cpd-price">gesperrt</span>
          <span className="cpd-text">
            <b>{d.name}</b>
            <span>{d.place}</span>
            <span>{reason}</span>
          </span>
        </div>
      ))}
      </div>
    </div>
  );
}
