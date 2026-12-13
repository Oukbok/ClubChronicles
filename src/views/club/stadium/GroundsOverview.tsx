// =============================================================================
// STADION & GELÄNDE – GELÄNDE-ÜBERSICHT (Plan „Ein Gelände für alles“, Etappe 6;
// Wunsch Pascal 13.12.2026: Stadion und Vereinsgelände sind eine Seite). Was
// früher der Reiter „Vereinsgelände“ rechts zeigte, öffnet hier der Knopf
// „Gelände“: Lage & Wirkung, Bauliste und von dort jede Einrichtung, jedes
// Umfeld-Modul und die alten Nachbargrundstücke. Logik: engine/grounds.ts,
// game/groundsGame.ts; Ansichten: views/club/grounds/.
// =============================================================================
import type { Club, FacilityKey } from '../../../types';
import type { ClubGrounds, GroundsModuleKey } from '../../../types/grounds';
import type { Game } from '../../../game/state';
import { GROUNDS_BY_KEY } from '../../../data/groundsCatalog';
import { FACILITY_BY_KEY } from '../../../engine/infrastructure';
import { KV } from '../../../ui/DashPage';
import { fmtRep } from '../../../ui/format';
import type { GroundKey } from '../grounds/GroundsScene';
import { GroundsPanel } from '../grounds/GroundsPanel';
import { FacilityDetail, ModuleDetail } from '../grounds/GroundsDetail';
import { PlotDetail } from '../grounds/PlotDetail';
import { isPlotKey } from '../grounds/PlotLayer';

const isModule = (k: GroundKey): k is GroundsModuleKey => k in GROUNDS_BY_KEY;

export function GroundsOverview({ g, club, gr, year, sel, onSelect, onClose, onChange, onGoto }: {
  g: Game; club: Club; gr: ClubGrounds; year: number; sel: GroundKey | 'list';
  onSelect: (k: GroundKey | null) => void; onClose: () => void; onChange: () => void; onGoto?: (s: 'stadium' | 'marketing' | 'akademie') => void;
}) {
  const key = sel === 'list' ? null : sel;
  const plotSel = key && isPlotKey(key) ? key.slice(5) : null;
  const facSel = key && key !== 'clubhouse' && !plotSel && !isModule(key) ? (key as FacilityKey) : null;
  const title = key == null ? 'Gelände' : key === 'clubhouse' ? 'Geschäftsstelle' : plotSel ? 'Grundstück' : isModule(key) ? GROUNDS_BY_KEY[key].name : FACILITY_BY_KEY[key as FacilityKey].name;
  const common = { g, club, gr, year, onChange, onClose: () => onSelect(null), onPlot: onSelect };
  return (
    <div className="sv-pop-body sv-over">
      <div className="sv-pop-head"><b>{title}</b><button className="modal-close sv-x" onClick={onClose} aria-label="Schließen">×</button></div>
      {key == null && <GroundsPanel g={g} club={club} gr={gr} year={year} onSelect={onSelect} onChange={onChange} />}
      {key === 'clubhouse' && (
        <div className="gd">
          <div className="gd-head"><span className="gd-cat">Verwaltung</span><button className="gd-back" onClick={() => onSelect(null)}>Übersicht</button></div>
          <div className="dnote">Sitz von Vorstand, Verwaltung und Trainerbüros. Sie wächst mit dem Ansehen des Vereins und zeigt den Baustil der Epoche.</div>
          <KV k="Ansehen" v={`${fmtRep(club.reputation)} / 100`} />
          <KV k="Gegründet" v={club.founded} />
        </div>
      )}
      {plotSel && <PlotDetail key={key} g={g} club={club} gr={gr} year={year} id={plotSel} onChange={onChange} onClose={() => onSelect(null)} onSelect={onSelect} />}
      {key && key !== 'clubhouse' && !plotSel && isModule(key) && <ModuleDetail key={key} {...common} k={key} />}
      {facSel && <FacilityDetail key={facSel} {...common} k={facSel} onGoto={onGoto} />}
    </div>
  );
}
