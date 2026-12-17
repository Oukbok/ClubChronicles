// =============================================================================
// PRIVAT › FÄHIGKEITEN (Wunsch Pascal 8.12.2026): Manager-Fähigkeiten 1–10 als
// Kästchen (jede Stufe behält ihre Farbe, dunkelrot → dunkelgrün), Punktekonto mit
// Rängen, Erfahrungsbalken, Meilensteine wie Erfolge. Logik game/managerSkills/.
// Seit 13.12.2026 im Foto-Stil (Seiten-Check Runde 3, Mockup 02/01): acht Fotokarten,
// Punkte als Fotobühne, Meilensteine als Raster über die ganze Breite.
// =============================================================================
import { useState } from 'react';
import type { Game } from '../../game/state';
import { CalendarEngine } from '../../engine/calendar';
import { DashBox, DashPage } from '../../ui/DashPage';
import { PhotoBar, PhotoCard, PhotoFigure, PhotoStage, photoFor } from '../../ui/photo/PhotoKit';
import type { PressMotif } from '../../data/pressPhotos';
import type { NewsKind } from '../../data/newsPhotos';
import { LevelBoxes } from '../../ui/StepBoxes';
import Icon from '../../components/Icon';
import { xpNeed } from '../../game/managerSkills/apply';
import { MILESTONES } from '../../game/managerSkills/milestones';
import {
  AREA_OF, effectLine, MGR_AREAS, MGR_SKILLS, MGR_LABEL, MGR_MAX, MGR_TEXT, RANK_CAP, RANK_LABEL, type MgrArea, type MgrSkill, type PointRank,
} from '../../game/managerSkills/skills';
import { ensureMgrSkills, fittingPoints, isRefresh, peakOf, reachLevel, type MgrSkillState } from '../../game/managerSkills/state';
import { dropsNextSeason, seasonsToDrop } from '../../game/managerSkills/decay';
import { InfoTip } from '../../ui/InfoTip';
import { coinCounts, SkillUses, useCoinStage, type CoinStageState } from './SkillUses';
import { SkillCoinSlots, useSkillSlots } from './SkillCoinSlots';
import { COIN_PLURAL, COINS, CostCoins, lockReason, PointCoin, stepCostText } from './PointCoin';

export const AREA_DE: Record<MgrArea, string> = { training: 'Training', team: 'Mannschaft', business: 'Geschäft' };

/** Höchste Stufe, die mit den vorhandenen Punkten erreichbar wäre (gestrichelte Kästchen). */
function reach(st: MgrSkillState, k: MgrSkill): number {
  return reachLevel(st, k);
}

/** Hinweis am Knopf „+“: Kosten der nächsten Stufe (ab Stufe 7 mehrere Punkte) oder warum es nicht geht. */
export function plusTitle(st: MgrSkillState, k: MgrSkill): string {
  const lv = st.lv[k];
  if (lv >= MGR_MAX) return 'Höchste Stufe erreicht';
  if (fittingPoints(st, k) > 0) return `Stufe ${lv + 1} auf ${MGR_LABEL[k]}: ${stepCostText(lv + 1, isRefresh(st, k))}`;
  return lockReason(st, k) ?? '';
}

export function SkillRow({ st, k, onSpend }: { st: MgrSkillState; k: MgrSkill; onSpend: (k: MgrSkill) => void }) {
  const lv = st.lv[k];
  const can = fittingPoints(st, k) > 0;
  return (
    <div className="msk-row" data-skill={k}>
      <div className="msk-name"><b>{MGR_LABEL[k]}</b><small>{MGR_TEXT[k]}</small></div>
      <div className="msk-ctl">
        <LevelBoxes level={lv} of={10} size="m" pending={reach(st, k)} label={`${MGR_LABEL[k]}: Stufe ${lv} von 10`} />
        <span className="msk-lv">{lv}</span>
        <button type="button" className="msk-plus" disabled={!can} onClick={() => onSpend(k)} aria-label={`Punkt auf ${MGR_LABEL[k]} setzen`}
          title={plusTitle(st, k)}>
          <Icon name="plus" size={16} />
        </button>
      </div>
      <small className="msk-fx">{effectLine(k, lv)}</small>
    </div>
  );
}

/** Foto je Fähigkeit (Pressefoto bzw. Nachrichtenbild der Epoche). */
const SKILL_PHOTO: Record<MgrSkill, { press?: PressMotif[]; news?: NewsKind[] }> = {
  angriff: { press: ['training'] }, abwehr: { press: ['zweikampf'] }, athletik: { press: ['training'] },
  taktik: { news: ['sporting-director'] }, fuehrung: { press: ['trainer'] }, jugend: { news: ['academy'] },
  verhandlung: { press: ['vertrag'] }, marketing: { news: ['marketing'] },
};

/** Stand des Verfalls einer Fähigkeit in Worten (Karte, Fenster; decay.ts). */
export function decayNote(g: Game, st: MgrSkillState, k: MgrSkill): string {
  if (isRefresh(st, k)) return `veraltet, auffrischen bis Stufe ${peakOf(st, k)}`;
  const n = seasonsToDrop(g, st, k);
  if (n == null) return 'veraltet nicht';
  return dropsNextSeason(g, st, k) ? 'veraltet zum Saisonende' : `veraltet in ${n} Spielzeiten`;
}

function SkillCard({ g, st, k, year, cs, onSpend }: { g: Game; st: MgrSkillState; k: MgrSkill; year: number; cs: CoinStageState; onSpend: () => void }) {
  const lv = st.lv[k];
  const ref = isRefresh(st, k);
  const s = useSkillSlots(g, st, k, cs, onSpend);
  const open = lv < MGR_MAX && !s.full;
  return (
    <PhotoCard src={photoFor(year, SKILL_PHOTO[k], `skill|${k}`)} className={`msk-card${cs.over === s.key ? ' over' : ''}`} drop={open ? s.key : undefined} tag={`${AREA_DE[AREA_OF[k]]} · ${decayNote(g, st, k)}`}
      big={<>{lv}<small className="msk-of"> / {MGR_MAX}</small></>} title={MGR_LABEL[k]}
      lines={[effectLine(k, lv), lv < MGR_MAX ? `${ref ? 'aufgefrischt' : 'nächste Stufe'}: ${effectLine(k, lv + 1)}` : 'höchste Stufe erreicht']}>
      <span className="msk-card-ctl" title={MGR_TEXT[k]}>
        <LevelBoxes level={lv} of={10} size="m" className="sb-wide" pending={reach(st, k)} label={`${MGR_LABEL[k]}: Stufe ${lv} von 10`} />
        {lv < MGR_MAX && <SkillCoinSlots s={s} cs={cs} size={18} />}
        <button type="button" className="msk-card-plus" disabled={!s.full} onClick={s.fire} aria-label={`${MGR_LABEL[k]}: Level ${lv + 1}`}
          title={s.full ? plusTitle(st, k) : lockReason(st, k) ?? 'Münzen aus dem Konto in die Felder ziehen'}>
          <Icon name="plus" size={16} />
        </button>
      </span>
    </PhotoCard>
  );
}

export function SkillsView({ g, onChange }: { g: Game; onChange: () => void }) {
  const st = ensureMgrSkills(g);
  const [, bump] = useState(0);
  const cs = useCoinStage();
  const spend = () => { bump((n) => n + 1); onChange(); };
  const need = xpNeed(st);
  const year = Number(g.calendar.currentDate.slice(0, 4));
  // Konto je Münzsorte, auch mit 0 (Wunsch Pascal 14.12.2026; Erfahrung/Start = Bronze).
  const counts = coinCounts(st);
  const done = MILESTONES.filter((m) => st.ms[m.id]).sort((a, b) => st.ms[b.id].localeCompare(st.ms[a.id]));
  const open = MILESTONES.filter((m) => !st.ms[m.id]);
  const free = st.bank.length;

  return (
    <DashPage className="msk-page">
      <DashBox title="Fähigkeiten" bare span={2} className="pk-box">
        <div className="pk-cards msk-cards">
          {MGR_SKILLS.map((k) => <SkillCard key={k} g={g} st={st} k={k} year={year} cs={cs} onSpend={spend} />)}
        </div>
      </DashBox>
      <DashBox title="Punkte & Erfahrung" bare className="pk-box">
        <PhotoStage src={photoFor(year, { press: ['trainer'] }, 'skill|points')} cap="Punkte & Erfahrung"
          title={free ? `${free} ${free === 1 ? 'Punkt' : 'Punkte'} frei` : 'Kein Punkt frei'}
          sub={<>Wissen über Stufe 4 veraltet mit jeder Saison, Auffrischen kostet einen beliebigen Punkt. <InfoTip k="mgrDecay" /></>}>
          <div className="pk-figs msk-coin-figs">
            {COINS.map((c) => <PhotoFigure key={c} label={<span className="msk-fig-coin"><PointCoin r={c} size={18} />{COIN_PLURAL[c]}</span>} value={counts[c]} sub={`bis Stufe ${RANK_CAP[c]}`} />)}
          </div>
          <div className="msk-xp-photo" role="img" aria-label={`Erfahrung ${st.xp} von ${need}`}>
            <span className="pk-fig-l">{st.xp} / {need} Erfahrung bis zum nächsten Punkt</span>
            <PhotoBar v={st.xp / need} />
          </div>
        </PhotoStage>
      </DashBox>
      <DashBox title="Punkte einsetzen" info="mgrUses" className="msu-box">
        <p className="msu-intro">Zwei Münzen in die Felder einer Aktion ziehen: einmaliger Vorteil, je stärker die Münzen, desto größer die Wirkung. Jede Aktion einmal je Saison.</p>
        <SkillUses g={g} cs={cs} bank onUse={() => { bump((n) => n + 1); onChange(); }} />
      </DashBox>
      <DashBox title="Meilensteine" span={2} info="mgrMilestones" right={`${done.length} von ${MILESTONES.length} erreicht`}>
        <div className="msk-ms-grid">
          {done.map((m) => (
            <div key={m.id} className="msk-ms-tile on" data-rank={m.rank}>
              <span className="msk-ms-rank"><PointCoin r={m.rank} size={16} />{RANK_LABEL[m.rank]}</span>
              <b>{m.label}</b>
              <small>{m.text}</small>
              <span className="msk-ms-date">{CalendarEngine.formatDate(st.ms[m.id])}</span>
            </div>
          ))}
          {open.map((m) => (
            <div key={m.id} className="msk-ms-tile" data-rank={m.rank}>
              <span className="msk-ms-rank"><PointCoin r={m.rank} size={16} />{RANK_LABEL[m.rank]}</span>
              <b>{m.hidden ? 'Verborgen' : m.label}</b>
              <small>{m.hidden ? 'Erst sichtbar, wenn du ihn erreichst.' : m.text}</small>
            </div>
          ))}
        </div>
      </DashBox>
    </DashPage>
  );
}
