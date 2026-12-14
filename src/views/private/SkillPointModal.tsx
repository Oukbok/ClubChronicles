// =============================================================================
// Fenster „Neuer Fähigkeitspunkt“ (Wunsch Pascal 12.12.2026): erscheint in der
// Fensterkette (shell/usePopupQueue.ts `skillsOn`), sobald Erfahrung oder ein
// Meilenstein Punkte bringt. Links der Grund (Meilenstein mit Rang, Erfahrung),
// rechts gleich verteilen (dieselben Zeilen wie Privat › Fähigkeiten).
// Vormerkung je Manager: game.humans[id].skills.news (game/managerSkills/state.ts).
// =============================================================================
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { CalendarEngine } from '../../engine/calendar';
import type { Game } from '../../game/state';
import { xpNeed } from '../../game/managerSkills/apply';
import { MS_BY_ID } from '../../game/managerSkills/milestones';
import { MGR_AREAS, RANK_CAP, RANK_LABEL, type MgrSkill, type PointRank } from '../../game/managerSkills/skills';
import { ensureMgrSkills, spendPoint, type MgrPointNews } from '../../game/managerSkills/state';
import { modalHost } from '../../ui/modalHost';
import { AREA_DE, SkillRow } from './SkillsView';
import { SkillUses } from './SkillUses';

/** Texte des Fensters (an einer Stelle, für die Übersetzung). */
export const SKILL_POP_TEXT = {
  sub: 'Deine Laufbahn',
  one: 'Neuer Fähigkeitspunkt',
  many: (n: number) => `${n} neue Fähigkeitspunkte`,
  why: 'Dafür',
  spend: 'Jetzt verteilen',
  xpTitle: 'Erfahrung aus Spielen',
  xpText: (n: number) => `Siege und Unentschieden haben deinen Erfahrungsbalken ${n > 1 ? `${n}-mal` : ''} gefüllt.`.replace('  ', ' '),
  xpNext: (x: number, need: number) => `${x} / ${need} Erfahrung bis zum nächsten Punkt`,
  free: (cap: number) => `frei auf jede Fähigkeit, bis Stufe ${cap}`,
  area: (a: string, cap: number) => `nur im Bereich ${a}, bis Stufe ${cap}`,
  left: (n: number) => (n === 1 ? '1 Punkt frei' : `${n} Punkte frei`),
  uses: 'Punkte einsetzen',
  later: 'Später verteilen',
  done: 'Fertig',
  note: 'Vergebene Punkte bleiben. Ab Stufe 7 kostet eine Stufe zwei Punkte. Was du jetzt nicht setzt, wartet unter Privat › Fähigkeiten.',
  close: 'Schließen',
};
const T = SKILL_POP_TEXT;

function Reason({ g, n }: { g: Game; n: MgrPointNews }) {
  const st = ensureMgrSkills(g);
  if (n.src === 'xp') {
    return (
      <div className="skp-reason" data-rank="xp">
        <span className="skp-rank">{n.n > 1 ? `${n.n} × ` : ''}{RANK_LABEL.xp}</span>
        <b>{T.xpTitle}</b>
        <p>{T.xpText(n.n)}</p>
        <small>{T.free(RANK_CAP.xp)}</small>
        <div className="msk-xp-bar skp-bar"><i style={{ width: `${Math.min(100, (st.xp / xpNeed(st)) * 100)}%` }} /></div>
        <small>{T.xpNext(st.xp, xpNeed(st))}</small>
      </div>
    );
  }
  const m = MS_BY_ID[n.src];
  if (!m) return null;
  const rank: PointRank = m.rank;
  return (
    <div className="skp-reason" data-rank={rank}>
      <span className="skp-rank">{RANK_LABEL[rank]} · {CalendarEngine.formatDate(n.date)}</span>
      <b>{m.label}</b>
      <p>{m.text}</p>
      <small>{m.area ? T.area(AREA_DE[m.area], RANK_CAP[rank]) : T.free(RANK_CAP[rank])}</small>
    </div>
  );
}

export function SkillPointModal({ g, news, onClose }: { g: Game; news: MgrPointNews[]; onClose: () => void }) {
  const st = ensureMgrSkills(g);
  const [, bump] = useState(0);
  const spend = (k: MgrSkill) => { if (spendPoint(g, k)) bump((x) => x + 1); };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' || e.key === 'Enter') { e.stopPropagation(); onClose(); } };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onClose]);
  const total = news.reduce((s, n) => s + n.n, 0);
  const title = total > 1 ? T.many(total) : T.one;
  const left = st.bank.length;
  return createPortal(
    <div className="modal-overlay skp-overlay">
      <div className="modal modal-xl skp-modal" role="dialog" aria-label={title}>
        <div className="mx-head skp-head">
          <div><div className="mx-sub">{T.sub}</div><h2>{title}</h2></div>
          <button className="modal-close" onClick={onClose} aria-label={T.close}>×</button>
        </div>
        <div className="mx-body skp-body">
          <section className="skp-left">
            <h4 className="msk-h">{T.why}</h4>
            <div className="skp-reasons sb-keep">{news.map((n) => <Reason key={`${n.src}|${n.date}`} g={g} n={n} />)}</div>
          </section>
          <section className="skp-right">
            <h4 className="msk-h">{T.spend}</h4>
            <div className="skp-skills sb-keep">
              {MGR_AREAS.map((a) => (
                <section key={a.id} className="skp-area">
                  <h5>{a.label}</h5>
                  {a.skills.map((k) => <SkillRow key={k} st={st} k={k} onSpend={spend} />)}
                </section>
              ))}
            </div>
            <section className="skp-uses">
              <h5>{T.uses}</h5>
              <SkillUses g={g} strip onUse={() => bump((x) => x + 1)} />
            </section>
            <p className="msk-note">{T.note}</p>
          </section>
        </div>
        <div className="mx-foot skp-foot">
          <span className="skp-left-n">{T.left(left)}</span>
          <button className="b3" onClick={onClose}>{T.later}</button>
          <button className="b3 b3-primary" onClick={onClose}>{T.done}</button>
        </div>
      </div>
    </div>,
    modalHost(),
  );
}
