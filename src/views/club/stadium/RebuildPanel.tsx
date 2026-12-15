// =============================================================================
// BAUSUBSTANZ (Popover der Stadionseite): Baujahr, Komfort gegen Anspruch der Fans
// und die Bausteine des Komforts. Die Obergrenze steigt nur durch einen Neubau –
// der Knopf unten öffnet dafür den Planer (stadium/Planner.tsx) mit dem Vorhaben
// „Neues Stadion bauen“. Rechnung: engine/stadiumStandard.ts.
// =============================================================================
import { yearOf } from '../../../engine/economy';
import { comfortScore, fanExpectation, stadiumComfort, standComfortScore } from '../../../engine/stadiumStandard';
import { STAND_KEYS, STAND_LABEL } from '../../../engine/stadiumStands';
import { sideBlocks } from '../../../engine/stadiumBlocks';
import { CORNER_IDS } from '../../../engine/stadiumRules';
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
          <span>{c ? `Baujahr ${c.built} · Komfort höchstens ${c.score.cap} von 100` : 'Baujahr unbekannt'}</span>
        </div>
        <button className="bc-x" onClick={onClose} aria-label="Schließen">×</button>
      </header>

      <div className="bc-scroll">
        {c && (
          <section className="bc-sec">
            <div className="bc-sec-h"><span>Komfort gegen Anspruch<InfoTip k="stadionKomfort" /></span></div>
            <div className="rb-scale" aria-label={`Komfort ${c.score.comfort}, Anspruch ${c.score.expect}, Obergrenze ${c.score.cap}`}>
              <i className="rb-scale-cap" style={{ width: `${c.score.cap}%` }} />
              <i className={`rb-scale-now ${c.comfort < c.expect ? 'low' : ''}`} style={{ width: `${c.score.comfort}%` }} />
              <em className="rb-scale-exp" style={{ left: `${c.score.expect}%` }} />
            </div>
            <div className="bc-kpis">
              <div><span>Komfort gesamt</span><b className={c.comfort < c.expect - 1 ? 'neg' : c.comfort > c.expect + 1 ? 'pos' : ''}>{c.score.comfort}</b><small>höchstens {c.score.cap}</small></div>
              <div><span>Anspruch</span><b>{c.score.expect}</b><small>in 10 Jahren {comfortScore(fanExpectation(year + 10), year + 10)}</small></div>
              <div><span>Zuschauer</span><b className={c.factor < 0.995 ? 'neg' : c.factor > 1.005 ? 'pos' : ''}>{c.factor >= 1 ? '+' : '−'}{Math.abs(Math.round((c.factor - 1) * 100))} %</b><small>durch den Komfort</small></div>
            </div>
            {c.parts.map((p) => (
              <div key={p.key} className="rb-part">
                <span>{p.name}</span>
                <i><em style={{ width: `${Math.round(p.value * 100)}%` }} /></i>
                <b>{pct(p.value)}</b>
              </div>
            ))}
            <div className="bc-note">Die Ausstattung hebt den Komfort bis zur Obergrenze der Bausubstanz. Die Obergrenze selbst steigt nur durch Umbau oder Neubau.</div>
          </section>
        )}
        {c && (
          <section className="bc-sec rb-stands">
            <div className="bc-sec-h"><span>Tribünen<InfoTip k="stadionKomfortTribuene" /></span></div>
            {STAND_KEYS.map((k) => {
              const sc = standComfortScore(club, (st.blocks ?? []).filter((b) => (k === 'corners' ? CORNER_IDS : sideBlocks(k)).includes(b.id)), year);
              return (
                <div key={k} className="rb-part" data-stand={k}>
                  <span>{STAND_LABEL[k]}{sc && <small> · Baujahr {sc.built}</small>}</span>
                  <i><em style={{ width: `${sc?.score ?? 0}%` }} /></i>
                  <b>{sc ? sc.score : '–'}</b>
                </div>
              );
            })}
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
