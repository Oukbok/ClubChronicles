// =============================================================================
// Fenster „Neue Fähigkeitspunkte“ (Wunsch Pascal 12.12.2026, neu gestaltet 14.12.2026 nach Mockup 02
// „Kacheln 4 × 2“, skillpoint-window-mockups/): erscheint in der Fensterkette (shell/usePopupQueue.ts),
// sobald Erfahrung oder ein Meilenstein Punkte bringt. Oben die Gründe (+N Punkte) und das Konto,
// darunter acht Kacheln mit Stufe, Wirkung jetzt/danach und einem Knopf „+ Stufe X · N Punkte“,
// unten die Einsätze. Alles ohne Bildlauf; feste Kachelgrößen, nach einem Klick verschiebt sich nichts.
// Punkte als Münzen je Rang (PointCoin.tsx): Konto, Gründe und die Kosten jeder Stufe (Wunsch Pascal 14.12.2026).
// Vormerkung je Manager: game.humans[id].skills.news (game/managerSkills/state.ts).
// =============================================================================
import { useEffect, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import type { Game } from '../../game/state';
import { xpNeed } from '../../game/managerSkills/apply';
import { MS_BY_ID } from '../../game/managerSkills/milestones';
import { AREA_OF, effectLine, MGR_LABEL, MGR_MAX, MGR_SKILLS, type MgrSkill } from '../../game/managerSkills/skills';
import { ensureMgrSkills, isRefresh, newsRank, type MgrPointNews, type MgrSkillState } from '../../game/managerSkills/state';
import { isSeasonSrc } from '../../game/managerSkills/decay';
import { LevelBoxes } from '../../ui/StepBoxes';
import { modalHost } from '../../ui/modalHost';
import { AREA_DE, decayNote } from './SkillsView';
import { coinOf, COIN_LABEL, COIN_PLURAL, CostCoins, lockReason, PointCoin, stepCostText, type CoinRank } from './PointCoin';
import { CoinBank, SkillUses, useCoinStage, type CoinStageState } from './SkillUses';
import { SkillCoinSlots, useSkillSlots } from './SkillCoinSlots';

/** Texte des Fensters (an einer Stelle, für die Übersetzung). */
export const SKILL_POP_TEXT = {
  sub: 'Deine Laufbahn',
  one: 'Neuer Fähigkeitspunkt',
  many: (n: number) => `${n} neue Fähigkeitspunkte`,
  xpTitle: 'Erfahrung',
  xpText: 'Siege und Unentschieden füllen den Balken',
  gotTitle: 'Neue Punkte durch',
  onePoint: 'Punkt',
  points: 'Punkte',
  more: (n: number) => (n === 1 ? 'und 1 weiterer Erfolg' : `und ${n} weitere Erfolge`),
  xpNext: (x: number, need: number) => `${x} / ${need} bis zum nächsten Punkt`,
  after: (s: string) => `Danach: ${s}`,
  raise: (lv: number) => `Level ${lv}`,
  dragHint: 'Münzen aus dem Konto in die Felder oben ziehen',
  top: 'Höchste Stufe erreicht',
  topBtn: 'Level 10 erreicht',
  costs: (lv: number) => `Stufe ${lv} kostet`,
  refreshCosts: (lv: number) => `Stufe ${lv} auffrischen`,
  refreshBtn: (lv: number) => `Auffrischen auf ${lv}`,
  seasonTitle: 'Saisonbilanz',
  seasonText: 'Deine Leistung in der letzten Saison',
  bank: 'Verfügbare Punkte',
  uses: 'Übrige Punkte einsetzen',
  usesNote: 'Zwei Münzen aus dem Konto in die Felder einer Aktion ziehen. Je stärker die Münzen, desto größer die Wirkung. Jede Aktion einmal je Saison.',
  later: 'Später verteilen',
  done: 'Fertig',
  close: 'Schließen',
};
const T = SKILL_POP_TEXT;

function Gain({ n, r }: { n: number; r: CoinRank | null }) {
  return (
    <span className="skp-gain"><b>+{n}</b><small>{r ? (n === 1 ? COIN_LABEL[r] : COIN_PLURAL[r]) : (n === 1 ? T.onePoint : T.points)}</small></span>
  );
}

function Reasons({ st, news }: { st: MgrSkillState; news: MgrPointNews[] }) {
  // Höchstens drei Karten, die neuesten zuerst; der Rest als „und N weitere Erfolge“.
  // Je Karte: wofür (Erfolg bzw. Siege) und was es gab („+1 Gold-Punkt“), Wunsch Pascal 14.12.2026.
  const list = [...news].reverse();
  const shown = list.length > 3 ? list.slice(0, 2) : list;
  const rest = list.length - shown.length;
  return (
    <div className="skp-why-col">
      <h5 className="skp-h">{T.gotTitle}</h5>
      <div className="skp-why" style={{ '--skp-why-n': Math.max(2, shown.length + (rest > 0 ? 1 : 0)) } as CSSProperties}>
        {shown.map((n) => {
          const season = isSeasonSrc(n.src);
          const m = n.src === 'xp' || season ? undefined : MS_BY_ID[n.src];
          if (n.src !== 'xp' && !season && !m) return null;
          const r = coinOf(newsRank(n.src)) as CoinRank;
          return (
            <div key={`${n.src}|${n.date}`} className="skp-rs" data-rank={r}>
              <PointCoin r={r} size={40} />
              <div className="skp-rs-t">
                <b>{m ? m.label : season ? T.seasonTitle : T.xpTitle}</b>
                <small>{m ? m.text : season ? T.seasonText : T.xpText}</small>
                {!m && !season && <div className="msk-xp-bar skp-bar" title={T.xpNext(st.xp, xpNeed(st))}><i style={{ width: `${Math.min(100, (st.xp / xpNeed(st)) * 100)}%` }} /></div>}
              </div>
              <Gain n={n.n} r={r} />
            </div>
          );
        })}
        {rest > 0 && (
          <div className="skp-rs skp-rs-more">
            <div className="skp-rs-t"><b>{T.more(rest)}</b></div>
            <Gain n={list.slice(shown.length).reduce((s, n) => s + n.n, 0)} r={null} />
          </div>
        )}
      </div>
    </div>
  );
}

function SkillTile({ g, st, k, cs, onSpend }: { g: Game; st: MgrSkillState; k: MgrSkill; cs: CoinStageState; onSpend: () => void }) {
  const lv = st.lv[k];
  const lock = lockReason(st, k);
  const ref = isRefresh(st, k);
  const s = useSkillSlots(g, st, k, cs, onSpend);
  const open = lv < MGR_MAX && !s.full;
  return (
    <div className={`skp-tile${cs.over === s.key ? ' over' : ''}`} data-skill={k} data-drop={open ? s.key : undefined}>
      <div className="skp-th"><span className="skp-rank">{AREA_DE[AREA_OF[k]]}</span>
        <div className="skp-cost">
          {lv < MGR_MAX ? <><span>{ref ? T.refreshCosts(lv + 1) : T.costs(lv + 1)}</span><SkillCoinSlots s={s} cs={cs} size={24} /></> : <span>{T.top}</span>}
        </div>
      </div>
      <div className="skp-tt"><b>{MGR_LABEL[k]}</b><span className="skp-big">{lv}<small>/{MGR_MAX}</small></span></div>
      <LevelBoxes level={lv} of={10} size="m" className="sb-wide" label={`${MGR_LABEL[k]}: Stufe ${lv} von 10`} />
      <small className="skp-now">{effectLine(k, lv)}</small>
      <small className="skp-nx">{lv < MGR_MAX ? T.after(effectLine(k, lv + 1)) : ''}</small>
      <div className="skp-foot">
        <small className="skp-dc">{decayNote(g, st, k)}</small>
        <button type="button" className="b3 msk-plus skp-tbtn" disabled={!s.full} onClick={s.fire} aria-label={`${MGR_LABEL[k]}: ${T.raise(lv + 1)}`} title={s.full ? stepCostText(lv + 1, ref) : T.dragHint}>
          {lv >= MGR_MAX ? T.topBtn : s.full ? T.raise(lv + 1) : lock ?? T.raise(lv + 1)}
        </button>
      </div>
    </div>
  );
}

export function SkillPointModal({ g, news, onClose }: { g: Game; news: MgrPointNews[]; onClose: () => void }) {
  const st = ensureMgrSkills(g);
  const [, bump] = useState(0);
  const spend = () => bump((x) => x + 1);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' || e.key === 'Enter') { e.stopPropagation(); onClose(); } };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onClose]);
  const total = news.reduce((s, n) => s + n.n, 0);
  const title = total > 1 ? T.many(total) : T.one;
  const cs = useCoinStage();
  return createPortal(
    <div className="modal-overlay skp-overlay">
      <div className="modal modal-xl skp-modal" role="dialog" aria-label={title}>
        <div className="mx-head skp-head">
          <div><div className="mx-sub">{T.sub}</div><h2>{title}</h2></div>
          <button className="modal-close" onClick={onClose} aria-label={T.close}>×</button>
        </div>
        <div className="mx-body skp-body">
          <div className="skp-top">
            <Reasons st={st} news={news} />
            <div className="skp-bank">
              <h5 className="skp-h">{T.bank}</h5>
              <CoinBank st={st} cs={cs} />
            </div>
          </div>
          <div className="skp-tiles">
            {MGR_SKILLS.map((k) => <SkillTile key={k} g={g} st={st} k={k} cs={cs} onSpend={spend} />)}
          </div>
          <section className="skp-uses">
            <h5>{T.uses} <small>{T.usesNote}</small></h5>
            <SkillUses g={g} strip cs={cs} onUse={() => bump((x) => x + 1)} />
          </section>
        </div>
        <div className="mx-foot skp-foot">
          <button className="b3 b3-xl" onClick={onClose}>{T.later}</button>
          <button className="b3 b3-xl b3-primary" onClick={onClose}>{T.done}</button>
        </div>
      </div>
    </div>,
    modalHost(),
  );
}
