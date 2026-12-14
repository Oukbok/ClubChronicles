// =============================================================================
// Fenster „Neue Fähigkeitspunkte“ (Wunsch Pascal 12.12.2026, neu gestaltet 14.12.2026 nach Mockup 02
// „Kacheln 4 × 2“, skillpoint-window-mockups/): erscheint in der Fensterkette (shell/usePopupQueue.ts),
// sobald Erfahrung oder ein Meilenstein Punkte bringt. Oben die Gründe (+N Punkte) und das Konto,
// darunter acht Kacheln mit Stufe, Wirkung jetzt/danach und einem Knopf „+ Stufe X · N Punkte“,
// unten die Einsätze. Alles ohne Bildlauf; feste Kachelgrößen, nach einem Klick verschiebt sich nichts.
// Punkte als Münzen je Rang (PointCoin.tsx): Konto, Gründe und die Kosten jeder Stufe (Wunsch Pascal 14.12.2026).
// Vormerkung je Manager: game.humans[id].skills.news (game/managerSkills/state.ts).
// =============================================================================
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import type { Game } from '../../game/state';
import { xpNeed } from '../../game/managerSkills/apply';
import { MS_BY_ID } from '../../game/managerSkills/milestones';
import { AREA_OF, effectLine, MGR_LABEL, MGR_MAX, MGR_SKILLS, RANK_LABEL, type MgrSkill } from '../../game/managerSkills/skills';
import { ensureMgrSkills, spendPoint, type MgrPointNews, type MgrSkillState } from '../../game/managerSkills/state';
import { LevelBoxes } from '../../ui/StepBoxes';
import { modalHost } from '../../ui/modalHost';
import { AREA_DE } from './SkillsView';
import { COIN_FROM, COIN_LABEL, COIN_PLURAL, CostCoins, lockReason, PointCoin, stepCostText, type CoinRank } from './PointCoin';

const COINS: CoinRank[] = ['platinum', 'gold', 'silver', 'bronze', 'xp'];
import { SkillUses } from './SkillUses';

/** Texte des Fensters (an einer Stelle, für die Übersetzung). */
export const SKILL_POP_TEXT = {
  sub: 'Deine Laufbahn',
  one: 'Neuer Fähigkeitspunkt',
  many: (n: number) => `${n} neue Fähigkeitspunkte`,
  xpTitle: 'Erfahrung',
  xpSub: 'Aus Siegen',
  rankWin: (r: string) => `${r}-Erfolg`,
  gain: (n: number) => (n === 1 ? '+1 Punkt' : `+${n} Punkte`),
  more: (n: number) => (n === 1 ? 'und 1 weiterer Erfolg' : `und ${n} weitere Erfolge`),
  xpNext: (x: number, need: number) => `${x} / ${need} bis zum nächsten Punkt`,
  free: 'Punkte frei',
  freeOne: 'Punkt frei',
  after: (s: string) => `Danach: ${s}`,
  raise: (lv: number) => `+ Stufe ${lv}`,
  top: 'Höchste Stufe erreicht',
  topBtn: 'Stufe 10 erreicht',
  costs: (lv: number) => `Stufe ${lv} kostet`,
  bank: 'Dein Konto',
  none: 'Keine Punkte frei',
  uses: 'Übrige Punkte einsetzen',
  usesNote: 'je 2 Punkte, einmal je Saison',
  later: 'Später verteilen',
  done: 'Fertig',
  close: 'Schließen',
};
const T = SKILL_POP_TEXT;

function Reasons({ st, news }: { st: MgrSkillState; news: MgrPointNews[] }) {
  // Höchstens drei Karten, die neuesten zuerst; der Rest als „und N weitere Erfolge“.
  const list = [...news].reverse();
  const shown = list.length > 3 ? list.slice(0, 2) : list;
  const rest = list.length - shown.length;
  return (
    <div className="skp-why">
      {shown.map((n) => {
        const m = n.src === 'xp' ? undefined : MS_BY_ID[n.src];
        if (n.src !== 'xp' && !m) return null;
        return (
          <div key={`${n.src}|${n.date}`} className="skp-rs" data-rank={m ? m.rank : 'xp'}>
            <PointCoin r={m ? (m.rank as CoinRank) : 'xp'} size={40} />
            <div className="skp-rs-t">
              <span className="skp-rank">{m ? T.rankWin(RANK_LABEL[m.rank]) : T.xpSub}</span>
              <b>{m ? m.label : T.xpTitle}</b>
              {!m && <div className="msk-xp-bar skp-bar" title={T.xpNext(st.xp, xpNeed(st))}><i style={{ width: `${Math.min(100, (st.xp / xpNeed(st)) * 100)}%` }} /></div>}
            </div>
            <em>{T.gain(n.n)}</em>
          </div>
        );
      })}
      {rest > 0 && (
        <div className="skp-rs skp-rs-more">
          <div className="skp-rs-t"><b>{T.more(rest)}</b></div>
          <em>{T.gain(list.slice(shown.length).reduce((s, n) => s + n.n, 0))}</em>
        </div>
      )}
    </div>
  );
}

function SkillTile({ st, k, onSpend }: { st: MgrSkillState; k: MgrSkill; onSpend: (k: MgrSkill) => void }) {
  const lv = st.lv[k];
  const lock = lockReason(st, k);
  return (
    <div className="skp-tile" data-skill={k}>
      <span className="skp-rank">{AREA_DE[AREA_OF[k]]}</span>
      <div className="skp-tt"><b>{MGR_LABEL[k]}</b><span className="skp-big">{lv}<small>/{MGR_MAX}</small></span></div>
      <LevelBoxes level={lv} of={10} size="m" className="sb-wide" label={`${MGR_LABEL[k]}: Stufe ${lv} von 10`} />
      <small className="skp-now">{effectLine(k, lv)}</small>
      <small className="skp-nx">{lv < MGR_MAX ? T.after(effectLine(k, lv + 1)) : ''}</small>
      <div className="skp-cost">
        {lv < MGR_MAX ? <><span>{T.costs(lv + 1)}</span><CostCoins to={lv + 1} size={24} /></> : <span>{T.top}</span>}
      </div>
      <button type="button" className="b3 msk-plus skp-tbtn" disabled={!!lock} onClick={() => onSpend(k)} aria-label={`Punkt auf ${MGR_LABEL[k]} setzen`} title={stepCostText(lv + 1)}>
        {lv >= MGR_MAX ? T.topBtn : lock ?? T.raise(lv + 1)}
      </button>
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
  const counts: Partial<Record<CoinRank, number>> = {};
  for (const p of st.bank) { const r: CoinRank = p.rank === 'start' ? 'xp' : p.rank; counts[r] = (counts[r] ?? 0) + 1; }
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
              <div className="skp-bank-h"><span className="skp-rank">{T.bank}</span><b className="skp-left-n">{left}</b><span>{left === 1 ? T.freeOne : T.free}</span></div>
              <div className="skp-coins">
                {COINS.filter((r) => counts[r]).map((r) => (
                  <span key={r} className="skp-coin-n" title={COIN_FROM[r]}><PointCoin r={r} size={26} /><b>{counts[r]}</b><small>{counts[r] === 1 ? COIN_LABEL[r] : COIN_PLURAL[r]}</small></span>
                ))}
                {!left && <small className="skp-none">{T.none}</small>}
              </div>
            </div>
          </div>
          <div className="skp-tiles">
            {MGR_SKILLS.map((k) => <SkillTile key={k} st={st} k={k} onSpend={spend} />)}
          </div>
          <section className="skp-uses">
            <h5>{T.uses} <small>{T.usesNote}</small></h5>
            <SkillUses g={g} strip onUse={() => bump((x) => x + 1)} />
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
