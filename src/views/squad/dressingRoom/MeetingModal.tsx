// =============================================================================
// Kabine › Mannschaftsversammlung (Wunsch Pascal 8.12.2026): Anlass (Krise, wichtiges
// Spiel oder keiner), Themen passend zum Anlass, danach „So kam es an“ mit der Körpersprache
// der Spieler – ohne Zahlen. Rahmen und Bausteine wie die Kalender-Popups (28-calplan.css),
// eigenes CSS in 28-meeting.css. Logik: game/teamMeeting.ts.
// =============================================================================
import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import FaceThumb from '../../../components/FaceThumb';
import Icon from '../../../components/Icon';
import { pressPhoto } from '../../../data/pressPhotos';
import { photoClubColors } from '../../../data/clubPhotos';
import { meetingState } from '../../../game/dressingRoomGame';
import type { Game } from '../../../game/state';
import { holdMeeting, meetingOccasion, meetingTopics, type MeetingResult, type MeetingTopic } from '../../../game/teamMeeting';
import { modalHost } from '../../../ui/modalHost';
import { fmtPrice } from '../../../ui/format';
import { H4, Hero, Kv } from '../../office/calendar/plans/planParts';

const KIND_LABEL = { krise: 'Krise', spiel: 'Wichtiges Spiel', ruhe: 'Ohne Anlass' } as const;
const moodWord = (m: number) => (m >= 75 ? 'sehr gut' : m >= 60 ? 'gut' : m >= 45 ? 'durchwachsen' : m >= 30 ? 'gedrückt' : 'im Keller');
const fmtDay = (iso: string) => iso.split('-').reverse().join('.');

export function MeetingModal({ g, onClose }: { g: Game; onClose: () => void }) {
  const today = g.calendar.currentDate;
  const occ = useMemo(() => meetingOccasion(g), [g, today]);
  const topics = useMemo(() => meetingTopics(g, occ.kind), [g, occ.kind]);
  const [pick, setPick] = useState<MeetingTopic>(topics[0].id);
  const [res, setRes] = useState<MeetingResult | null>(null);
  const st = meetingState(g);
  const club = g.clubs[g.managedClubId];
  const photo = useMemo(() => pressPhoto(+today.slice(0, 4), ['trainer', 'training'], `mv-${today}`, photoClubColors()), [today]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); onClose(); } };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onClose]);
  const opp = occ.game ? g.clubs[occ.game.opp] : undefined;
  const cur = topics.find((t) => t.id === pick)!;
  const blocked = !!st.nextOn && !res;
  const noMoney = !!cur.cost && club.finances.balance < cur.cost;
  const hold = () => setRes(holdMeeting(g, pick));

  return createPortal(
    <div className="modal-overlay cpl-overlay">
      <div className="modal modal-xl cpl-modal mv-modal" role="dialog" aria-label="Mannschaftsversammlung">
        <div className="mx-head cpl-head">
          <div><div className="mx-sub">Kabine · {KIND_LABEL[occ.kind]}</div><h2>Mannschaftsversammlung</h2></div>
          <button className="modal-close" onClick={onClose} aria-label="Schließen">×</button>
        </div>
        <div className="mx-body cpl-body">
          <section className="cpl-left sb-keep">
            <Hero photo={photo} small />
            <div className="mv-occ">
              <span className={`pl8-grade ${occ.kind === 'krise' ? 'neg' : ''}`}>{KIND_LABEL[occ.kind]}</span>
              <div><b>{occ.title}</b><p>{occ.text}</p></div>
            </div>
            <Kv rows={[
              ['Teamstimmung', moodWord(club.dressingRoom?.mood ?? 58)],
              ['Nächstes Spiel', occ.game && opp ? `${fmtDay(occ.game.date)} · ${occ.game.home ? 'gegen' : 'bei'} ${opp.name}` : 'kein Termin'],
              ['Wettbewerb', occ.game ? `${occ.game.comp}${occ.game.round ? `, ${occ.game.round}` : ''}` : '–'],
              ['Letzte Versammlung', st.wear < 1 ? (st.wear < 0.4 ? 'gerade erst, zu oft' : 'vor Kurzem') : 'länger her'],
            ]} />
          </section>
          <section className="cpl-right sb-keep">
            {!res ? (
              <>
                <H4 t="Worüber sprichst du?" sub={occ.kind === 'ruhe' ? 'ohne Anlass wirkt es schwächer' : undefined} />
                <div className="pl8-list mv-topics">
                  {topics.map((t) => (
                    <button key={t.id} type="button" className={`mv-topic ${pick === t.id ? 'on' : ''}`} aria-pressed={pick === t.id} onClick={() => setPick(t.id)}>
                      <span className={`rad ${pick === t.id ? 'on' : ''}`}>{t.label}</span>
                      <i>{t.hint}</i>
                      {t.costBase ? <em>{fmtPrice(t.costBase)}</em> : null}
                    </button>
                  ))}
                </div>
                <div className="pl8-adv"><Icon name="talk" size={22} /><p>{advice(occ.kind)}<i>Co-Trainer</i></p></div>
              </>
            ) : (
              <>
                <div className="pl8-verdict">
                  {res.verdict && <span className={`pl8-grade ${res.tone ?? ''}`}>{res.verdict}</span>}
                  <p>{res.text}{res.focusOn ? ` Das wirkt im Spiel am ${fmtDay(res.focusOn)}.` : ''}</p>
                </div>
                <H4 t="So kam es an" />
                <div className="pl8-list">
                  {(res.reactions ?? []).map((r) => {
                    const p = g.players[r.pid];
                    return (
                      <div key={r.pid} className="pl8-pr">
                        {p ? <FaceThumb p={p} size={40} className="pl8-face" /> : <span className="pl8-face" />}
                        <span><b>{p?.fullName ?? '–'}</b><i>{r.text}</i></span>
                        <span className={`mv-dot ${r.tone}`} aria-hidden />
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </section>
        </div>
        <div className="mx-foot cpl-foot">
          <span className="cpl-sum">
            {res ? <><b>Versammlung beendet</b><i>Nächste Versammlung frühestens in 14 Tagen.</i></>
              : blocked ? <><b>Gerade erst versammelt</b><i className="neg">Wieder möglich ab {fmtDay(st.nextOn!)}.</i></>
                : noMoney ? <><b>{cur.label}</b><i className="neg">Für die Prämie ist kein Geld da.</i></>
                  : <><b>{cur.label}</b><i>{cur.hint}</i></>}
          </span>
          {res ? <button className="b3 b3-primary" onClick={onClose}>Fertig</button>
            : <button className="b3 b3-primary" disabled={blocked || noMoney} onClick={hold}><Icon name="talk" size={20} /> Versammlung abhalten</button>}
        </div>
      </div>
    </div>,
    modalHost(),
  );
}

function advice(kind: 'krise' | 'spiel' | 'ruhe'): string {
  if (kind === 'krise') return 'Wenn die Führungsspieler noch hinter dir stehen, bring sie zusammen. Klartext nur, wenn die Jungs das vertragen.';
  if (kind === 'spiel') return 'Vor so einem Spiel zählt der Kopf. Junge Mannschaften brauchen eher Ruhe als Feuer.';
  return 'Ohne Anlass würde ich die Jungs in Ruhe lassen. Eine Versammlung nutzt sich ab.';
}
