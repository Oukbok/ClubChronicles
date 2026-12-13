// =============================================================================
// BAUSUBSTANZ (Popover der Stadionseite): Baujahr, Komfort gegen Anspruch der Fans
// und die Bausteine des Komforts. Die Obergrenze steigt nur durch einen Neubau –
// der Knopf unten öffnet dafür den Planer (stadium/Planner.tsx) mit dem Vorhaben
// „Neues Stadion bauen“. Rechnung: engine/stadiumStandard.ts.
// =============================================================================
import { yearOf } from '../../../engine/economy';
import { fanExpectation, stadiumComfort, standardCap } from '../../../engine/stadiumStandard';
import type { Game } from '../../../game/state';
import { InfoTip } from '../../../ui/InfoTip';

const pct = (v: number) => `${Math.round(v * 100)} %`;

export function RebuildPanel({ g, onClose, onPlanNew }: { g: Game; onClose: () => void; onPlanNew?: () => void }) {
  const club = g.clubs[g.managedClubId];
  const year = yearOf(g.calendar.currentDate);
  const st = club.stadium;
  const c = stadiumComfort(club, year);
  const busy = !!st.blockProject || !!club.stadiumProject;
  const tooYoung = st.built != null && year - st.built < 10;

  return (
    <div className="bc">
      <header className="bc-head">
        <div className="bc-title">
          <b>Bausubstanz</b>
          <span>{c ? `Baujahr ${c.built} · Komfort-Obergrenze ${Math.round(c.cap)}` : 'Baujahr unbekannt'}</span>
        </div>
        <button className="bc-x" onClick={onClose} aria-label="Schließen">×</button>
      </header>

      <div className="bc-scroll">
        {c && (
          <section className="bc-sec">
            <div className="bc-sec-h"><span>Komfort gegen Anspruch<InfoTip k="stadionKomfort" /></span></div>
            <div className="rb-scale" aria-label={`Komfort ${Math.round(c.comfort)}, Anspruch ${Math.round(c.expect)}, Obergrenze ${Math.round(c.cap)}`}>
              <i className="rb-scale-cap" style={{ width: `${Math.min(100, c.cap)}%` }} />
              <i className={`rb-scale-now ${c.comfort < c.expect ? 'low' : ''}`} style={{ width: `${Math.min(100, c.comfort)}%` }} />
              <em className="rb-scale-exp" style={{ left: `${Math.min(100, c.expect)}%` }} />
            </div>
            <div className="bc-kpis">
              <div><span>Komfort</span><b className={c.comfort < c.expect - 1 ? 'neg' : c.comfort > c.expect + 1 ? 'pos' : ''}>{Math.round(c.comfort)}</b><small>höchstens {Math.round(c.cap)}</small></div>
              <div><span>Anspruch</span><b>{Math.round(c.expect)}</b><small>in 10 Jahren {Math.round(fanExpectation(year + 10))}</small></div>
              <div><span>Zuschauer</span><b className={c.factor < 0.995 ? 'neg' : c.factor > 1.005 ? 'pos' : ''}>{c.factor >= 1 ? '+' : '−'}{Math.abs(Math.round((c.factor - 1) * 100))} %</b><small>durch den Komfort</small></div>
            </div>
            {c.parts.map((p) => (
              <div key={p.key} className="rb-part">
                <span>{p.name}</span>
                <i><em style={{ width: `${Math.round(p.value * 100)}%` }} /></i>
                <b>{pct(p.value)}</b>
              </div>
            ))}
            <div className="bc-note">Die Ausstattung hebt den Komfort bis zur Obergrenze der Bausubstanz. Die Obergrenze selbst steigt nur durch einen Neubau – heute gebaut läge sie bei {Math.round(standardCap(year + 2))}.</div>
          </section>
        )}

      </div>

      <footer className="bc-foot">
        <div className="bc-note">{busy ? 'Im Stadion wird gerade gebaut. Einen Neubau kannst du danach planen.' : tooYoung ? `Das Stadion ist noch keine zehn Jahre alt (Baujahr ${st.built}). Ein Neubau wird erst danach genehmigt.` : 'Ein neues Stadion hebt die Komfort-Obergrenze, erlaubt mehr Logen und setzt das Baujahr neu.'}</div>
        <div className="bc-go">
          <span />
          <button className="b3 b3-primary rb-plan" disabled={!onPlanNew || busy || tooYoung} onClick={onPlanNew}>Neubau planen</button>
        </div>
      </footer>
    </div>
  );
}
