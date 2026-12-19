// Kalender › Ergebnis eines geplanten Termins (Wunsch Pascal 12/2026): Teambuilding (wie gelungen, Reaktionen,
// lohnt sich noch ein Event?), Fanclubbesuche, Sommertournee und Weihnachtsfeier. Teil der Fensterkette
// (shell/usePopupQueue.ts `planOn`); Daten aus game/calendarPlanFinish.ts (`g.planResults`).
// Look „Foto-Glas“ (Wahl Pascal 19.12.2026): plans/ResultStage.tsx.
import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import FaceThumb from '../../../components/FaceThumb';
import type { PlanResult } from '../../../game/calendarPlans';
import type { Game } from '../../../game/state';
import { modalHost } from '../../../ui/modalHost';
import { ResultStage } from './plans/ResultStage';

export function PlanResultModal({ g, r, onClose }: { g: Game; r: PlanResult; onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' || e.key === 'Enter') { e.stopPropagation(); onClose(); } };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onClose]);
  return createPortal(
    <div className="modal-overlay cpl-overlay">
      <ResultStage
        className={`cpl-result cpl-${r.type}`}
        photo={r.photo} sub={r.sub} title={r.title} grade={r.grade} tone={r.gradeTone} text={r.text}
        kpis={r.kv} listTitle={r.rowsTitle}
        rows={r.rows.map((x) => {
          const p = x.pid ? g.players[x.pid] : undefined;
          return { key: x.name, face: p ? <FaceThumb p={p} size={52} /> : null, name: x.name, sub: x.sub, note: x.note, delta: x.delta, tone: x.tone };
        })}
        foot={r.foot} footSub={r.footSub} onClose={onClose}
      >
        {r.quotes?.length ? <>
          <h4 className="rs-h">{r.quotesTitle ?? 'Stimmen'}</h4>
          <div className="rs-quotes">{r.quotes.map((q) => <p key={q.text} className={q.tone}>{q.text}<i>{q.who}</i></p>)}</div>
        </> : null}
        {r.advice && <>
          <h4 className="rs-h">{r.adviceTitle ?? 'Rat'}</h4>
          <div className="rs-quotes"><p>{r.advice}<i>{r.adviceWho}</i></p></div>
        </>}
        {r.sat?.length ? (
          <div className="rs-sat">{r.sat.map((m, i) => <span key={i} className={m === 'voll' ? 'full' : ''}>{m}</span>)}</div>
        ) : null}
      </ResultStage>
    </div>,
    modalHost(),
  );
}
