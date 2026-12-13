// =============================================================================
// VERANSTALTUNGEN & GRUNDSTÜCK (Popover der Stadionseite, Stadion in 3D Etappe 8):
// Schalter für Leichtathletik-Sportfest und Konzerte mit Miete, Kosten und
// Wirkung; darunter das Grundstück mit den zugekauften Nachbargrundstücken und
// dem Weg zum Zukauf (Verein › Stadion & Gelände).
// Regeln: engine/stadiumEvents.ts, Ablauf: game/stadiumEvents.ts.
// =============================================================================
import { economyScale, yearOf } from '../../../engine/economy';
import { plotsOf } from '../../../engine/groundsPlots';
import { stadiumEventOffers } from '../../../engine/stadiumEvents';
import { ensureClubGrounds } from '../../../game/groundsGame';
import { setStadiumEvent } from '../../../game/stadiumEvents';
import type { Game } from '../../../game/state';
import { fmtDM } from '../../../ui/format';
import { InfoTip } from '../../../ui/InfoTip';

export function EventsPanel({ g, onClose, onChange, onGoto }: { g: Game; onClose: () => void; onChange: () => void; onGoto?: (s: 'facilities') => void }) {
  const club = g.clubs[g.managedClubId];
  const today = g.calendar.currentDate, year = yearOf(today), k = economyScale(year);
  const ev = club.stadium.events ?? {};
  const busy = !!club.stadium.blockProject || !!club.stadiumProject;
  const gr = ensureClubGrounds(club, today);
  const owned = gr.plots?.length ?? 0;
  const free = plotsOf(club, gr).filter((p) => p.buyable && !(gr.plots ?? []).includes(p.id)).length;
  return (
    <div className="bc">
      <header className="bc-head">
        <div className="bc-title"><b>Veranstaltungen</b><span>Das Stadion in der Sommerpause vermieten</span></div>
        <button className="bc-x" onClick={onClose} aria-label="Schließen">×</button>
      </header>
      <div className="bc-scroll">
        <section className="bc-sec">
          <div className="bc-sec-h"><span>Im Sommer<InfoTip k="stadionVeranstaltungen" /></span></div>
          {stadiumEventOffers(club, year).map((o) => (
            <div key={o.key} className={`bc-opt sv-ev ${o.available ? '' : 'off'}`}>
              <span>
                <b>{o.name}</b>
                <small>{o.text}</small>
                <small className="sv-ev-num">{o.available
                  ? `${o.count > 1 ? `${o.count} Abende · ` : ''}Miete ${fmtDM(Math.round(o.incomeBase * k))}${o.costBase ? ` · neuer Rasen ${fmtDM(Math.round(o.costBase * k))}` : ''}${o.mood ? ` · Fanstimmung ${o.mood}` : ''}`
                  : o.why}</small>
              </span>
              <button className={`toggle ${ev[o.key] && o.available ? 'on' : ''}`} disabled={!o.available} aria-label={o.name} aria-pressed={!!ev[o.key] && o.available}
                onClick={() => { setStadiumEvent(g, o.key, !ev[o.key]); onChange(); }} />
            </div>
          ))}
          <div className="bc-note">{busy ? 'Solange im Stadion gebaut wird, fällt der Sommer aus.' : 'Abgerechnet wird einmal im Jahr im Juli.'}</div>
        </section>
        <section className="bc-sec">
          <div className="bc-sec-h"><span>Grundstück</span></div>
          <div className="bc-opt sv-ev sv-ev-col">
            <span>
              <b>{owned ? `${owned} ${owned === 1 ? 'Nachbargrundstück' : 'Nachbargrundstücke'} zugekauft` : 'Noch nichts zugekauft'}</b>
              <small>Der Zaun im Modell zeigt die Grundstücksgrenze. Zugekaufte Grundstücke liegen als eingezäunte Flächen außerhalb der Baumreihe.</small>
              <small className="sv-ev-num">{free ? `${free} ${free === 1 ? 'Grundstück' : 'Grundstücke'} in der Nachbarschaft zu kaufen` : 'Zurzeit ist kein Grundstück zu kaufen'}</small>
            </span>
            <button className="b3" onClick={() => onGoto?.('facilities')}>Zum Vereinsgelände</button>
          </div>
        </section>
      </div>
    </div>
  );
}
