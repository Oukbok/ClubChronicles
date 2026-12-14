// =============================================================================
// VERANSTALTUNGEN & GRUNDSTÜCK (Popover der Stadionseite, Wunsch Pascal 14.12.2026):
// Veranstaltungswert des Stadions mit seinen Teilen, die Anfragen der Sommer- und
// Winterpause zum Zusagen/Absagen, die Einstellung „Geschäftsstelle sagt zu“, was
// je Pause zu erwarten ist, und darunter das Grundstück.
// Regeln: engine/stadiumEvents.ts, Ablauf: game/stadiumEvents.ts.
// =============================================================================
import { formatMoney, yearOf } from '../../../engine/economy';
import { plotsOf } from '../../../engine/groundsPlots';
import { eventMoney, qualityLabel, type KindOutlook } from '../../../engine/stadiumEvents';
import { ensureClubGrounds } from '../../../game/groundsGame';
import { answerEventRequest, eventsOutlook, eventsState, requestName, setEventsAuto } from '../../../game/stadiumEvents';
import type { Game } from '../../../game/state';
import { InfoTip } from '../../../ui/InfoTip';
import Seg from '../../../ui/Seg';
import { vBar } from '../../../ui/format';

const STATUS: Record<string, string> = { yes: 'Zugesagt', no: 'Abgesagt', lapsed: 'Verfallen', done: 'Stattgefunden', cancelled: 'Ausgefallen' };
const day = (d: string) => `${d.slice(8, 10)}.${d.slice(5, 7)}.${d.slice(0, 4)}`;

function Outlook({ title, rows, year }: { title: string; rows: KindOutlook[]; year: number }) {
  return (
    <div className="sev-out" data-tx="sev">
      <div className="sev-out-h">{title}</div>
      {rows.length === 0 && <div className="sev-out-row off"><span className="sev-out-name">Noch keine Anfragen zu erwarten</span></div>}
      {rows.map((o) => (
        <div key={o.def.kind} className={`sev-out-row ${o.expected ? '' : 'off'}`}>
          <span className="sev-out-name">{o.def.name}</span>
          <span className="sev-out-val">{o.expected ? `${o.expected < 0.95 ? 'selten' : `≈ ${Math.round(o.expected)}×`} · ${formatMoney(eventMoney(o.feeBase, year), year, true)}` : o.why ?? '–'}</span>
        </div>
      ))}
    </div>
  );
}

export function EventsPanel({ g, onClose, onChange, onGoto }: { g: Game; onClose: () => void; onChange: () => void; onGoto?: (s: 'facilities') => void }) {
  const club = g.clubs[g.managedClubId];
  const today = g.calendar.currentDate, year = yearOf(today);
  const ev = eventsState(club);
  const busy = !!club.stadium.blockProject || !!club.stadiumProject;
  const { q, summer, winter } = eventsOutlook(g);
  const since = `${year - 1}${today.slice(4)}`;
  const reqs = (ev.requests ?? []).filter((r) => r.status === 'open' || r.status === 'yes' || r.date >= since)
    .sort((a, b) => a.date.localeCompare(b.date)).slice(-14);
  const earned = club.finances.income.events ?? 0;
  const gr = ensureClubGrounds(club, today);
  const owned = gr.plots?.length ?? 0;
  const free = plotsOf(club, gr).filter((p) => p.buyable && !(gr.plots ?? []).includes(p.id)).length;
  const next = today.slice(5) < '05-01' ? 'am 1. Mai für die Sommerpause' : today.slice(5) < '11-01' ? 'am 1. November für die Winterpause' : 'am 1. Mai für die Sommerpause';
  return (
    <div className="bc">
      <header className="bc-head">
        <div className="bc-title"><b>Veranstaltungen</b><span>Das Stadion in der Sommer- und Winterpause vermieten</span></div>
        <button className="bc-x" onClick={onClose} aria-label="Schließen">×</button>
      </header>
      <div className="bc-scroll">
        <section className="bc-sec">
          <div className="bc-sec-h"><span>Veranstaltungswert<InfoTip k="stadionVeranstaltungen" /></span></div>
          <div className="sev-score">
            <b>{q.score}</b>
            <span><em>{qualityLabel(q.score)}</em><small>Je größer und moderner dein Stadion, desto mehr Veranstalter fragen an und desto mehr zahlen sie.</small></span>
          </div>
          <div className="sev-parts">
            {q.parts.map((p) => {
              const v = Math.round(p.value * 100);
              return (
                <div key={p.key} className="sev-part">
                  <span>{p.name}</span>
                  <i><s style={{ width: `${v}%`, background: vBar(v) }} /></i>
                  <b>{v}</b>
                </div>
              );
            })}
          </div>
        </section>
        <section className="bc-sec">
          <div className="bc-sec-h" data-tx="sev"><span>Anfragen</span><span className="sev-earned">Diese Saison {formatMoney(earned, year, true)}</span></div>
          <Seg size="s" fill value={ev.auto ? 'auto' : 'self'} aria-label="Anfragen beantworten"
            options={[{ v: 'self', label: 'Selbst entscheiden' }, { v: 'auto', label: 'Geschäftsstelle sagt zu' }]}
            onChange={(v) => { setEventsAuto(g, v === 'auto'); onChange(); }} />
          <div className="sev-list">
            {reqs.length === 0 && <div className="bc-note">Noch keine Anfragen. Die nächsten kommen {next}.</div>}
            {reqs.map((r) => (
                <div key={r.id} className={`sev-req ${r.status === 'open' || r.status === 'yes' ? '' : 'past'}`}>
                  <b className="sev-req-name">{requestName(r)}</b>
                  <span className="sev-req-fee">{formatMoney(r.fee, r.year)}</span>
                  <small className="sev-req-date">{r.status === 'open' ? `${day(r.date)} · Antwort bis ${r.until.slice(8, 10)}.${r.until.slice(5, 7)}.` : day(r.date)}</small>
                  <span className="sev-req-act" data-tx="sev">
                    {r.status === 'open'
                      ? <>
                        <button className="b3 b3-s" onClick={() => { answerEventRequest(g, r.id, true); onChange(); }}>Zusagen</button>
                        <button className="b3 b3-s" onClick={() => { answerEventRequest(g, r.id, false); onChange(); }}>Absagen</button>
                      </>
                      : <em>{STATUS[r.status]}</em>}
                  </span>
                </div>
            ))}
          </div>
          <div className="bc-note">{busy ? 'Solange im Stadion gebaut wird, kommen keine Anfragen, zugesagte Termine fallen aus.' : 'Anfragen kommen am 1. Mai und am 1. November. Nach Veranstaltungen auf dem Rasen zahlst du einmal je Pause neuen Rollrasen.'}</div>
        </section>
        <section className="bc-sec">
          <div className="bc-sec-h"><span>Was du erwarten kannst</span></div>
          <Outlook title="Sommerpause" rows={summer} year={year} />
          <Outlook title="Winterpause" rows={winter} year={year} />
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
