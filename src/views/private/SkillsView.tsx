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
import { ensureMgrSkills, fittingPoints, nextCost, reachLevel, spendPoint, type MgrSkillState } from '../../game/managerSkills/state';
import { SkillUses } from './SkillUses';

export const AREA_DE: Record<MgrArea, string> = { training: 'Training', team: 'Mannschaft', business: 'Geschäft' };
const RANKS: PointRank[] = ['platinum', 'gold', 'silver', 'bronze', 'xp', 'start'];

/** Höchste Stufe, die mit den vorhandenen Punkten erreichbar wäre (gestrichelte Kästchen). */
function reach(st: MgrSkillState, k: MgrSkill): number {
  return reachLevel(st, k);
}

/** Hinweis am Knopf „+“: Kosten der nächsten Stufe (ab Stufe 7 mehrere Punkte) oder warum es nicht geht. */
export function plusTitle(st: MgrSkillState, k: MgrSkill): string {
  const lv = st.lv[k];
  if (lv >= MGR_MAX) return 'Höchste Stufe erreicht';
  const cost = nextCost(st, k);
  if (fittingPoints(st, k) > 0) return cost > 1 ? `${cost} Punkte auf ${MGR_LABEL[k]} setzen (Stufe ${lv + 1})` : `Einen Punkt auf ${MGR_LABEL[k]} setzen (Stufe ${lv + 1})`;
  if (st.bank.length < cost) return `Stufe ${lv + 1} kostet ${cost} Punkte`;
  return `Für Stufe ${lv + 1} fehlt ein Punkt, der so weit reicht`;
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

function SkillCard({ st, k, year, onSpend }: { st: MgrSkillState; k: MgrSkill; year: number; onSpend: (k: MgrSkill) => void }) {
  const lv = st.lv[k];
  const can = fittingPoints(st, k) > 0;
  return (
    <PhotoCard src={photoFor(year, SKILL_PHOTO[k], `skill|${k}`)} className="msk-card" tag={AREA_DE[AREA_OF[k]]}
      big={<>{lv}<small className="msk-of"> / {MGR_MAX}</small></>} title={MGR_LABEL[k]}
      lines={[effectLine(k, lv), lv < MGR_MAX ? `nächste Stufe (${nextCost(st, k) === 1 ? '1 Punkt' : `${nextCost(st, k)} Punkte`}): ${effectLine(k, lv + 1)}` : 'höchste Stufe erreicht']}>
      <span className="msk-card-ctl" title={MGR_TEXT[k]}>
        <LevelBoxes level={lv} of={10} size="m" className="sb-wide" pending={reach(st, k)} label={`${MGR_LABEL[k]}: Stufe ${lv} von 10`} />
        <button type="button" className="msk-card-plus" disabled={!can} onClick={() => onSpend(k)} aria-label={`Punkt auf ${MGR_LABEL[k]} setzen`}
          title={plusTitle(st, k)}>
          <Icon name="plus" size={16} />
        </button>
      </span>
    </PhotoCard>
  );
}

export function SkillsView({ g, onChange }: { g: Game; onChange: () => void }) {
  const st = ensureMgrSkills(g);
  const [, bump] = useState(0);
  const spend = (k: MgrSkill) => { if (spendPoint(g, k)) { bump((n) => n + 1); onChange(); } };
  const need = xpNeed(st);
  const year = Number(g.calendar.currentDate.slice(0, 4));
  // Konto nach Rang zusammenfassen.
  const groups = new Map<PointRank, number>();
  for (const p of st.bank) groups.set(p.rank, (groups.get(p.rank) ?? 0) + 1);
  const bank = [...groups.entries()].sort((a, b) => RANKS.indexOf(a[0]) - RANKS.indexOf(b[0]));
  const done = MILESTONES.filter((m) => st.ms[m.id]).sort((a, b) => st.ms[b.id].localeCompare(st.ms[a.id]));
  const open = MILESTONES.filter((m) => !st.ms[m.id]);
  const free = st.bank.length;

  return (
    <DashPage className="msk-page">
      <DashBox title="Fähigkeiten" bare span={2} className="pk-box">
        <div className="pk-cards msk-cards">
          {MGR_SKILLS.map((k) => <SkillCard key={k} st={st} k={k} year={year} onSpend={spend} />)}
        </div>
      </DashBox>
      <DashBox title="Punkte & Erfahrung" bare className="pk-box">
        <PhotoStage src={photoFor(year, { press: ['trainer'] }, 'skill|points')} cap="Punkte & Erfahrung"
          title={free ? `${free} ${free === 1 ? 'Punkt' : 'Punkte'} frei` : 'Kein Punkt frei'}
          sub="Vergebene Punkte bleiben. Platin-Punkte gibt es nur für große internationale Titel.">
          {bank.length > 0 && (
            <div className="pk-figs">
              {bank.slice(0, 4).map(([rank, n]) => <PhotoFigure key={rank} label={RANK_LABEL[rank]} value={n} sub={`bis Stufe ${RANK_CAP[rank]}`} />)}
            </div>
          )}
          <div className="msk-xp-photo" role="img" aria-label={`Erfahrung ${st.xp} von ${need}`}>
            <span className="pk-fig-l">{st.xp} / {need} Erfahrung bis zum nächsten Punkt</span>
            <PhotoBar v={st.xp / need} />
          </div>
        </PhotoStage>
      </DashBox>
      <DashBox title="Punkte einsetzen" info="mgrUses" className="msu-box">
        <p className="msu-intro">Übrige Punkte für einen einmaligen Vorteil, jeder Einsatz einmal je Saison.</p>
        <SkillUses g={g} onUse={() => { bump((n) => n + 1); onChange(); }} />
      </DashBox>
      <DashBox title="Meilensteine" span={2} info="mgrMilestones" right={`${done.length} von ${MILESTONES.length} erreicht`}>
        <div className="msk-ms-grid">
          {done.map((m) => (
            <div key={m.id} className="msk-ms-tile on" data-rank={m.rank}>
              <span className="msk-ms-rank">{RANK_LABEL[m.rank]}</span>
              <b>{m.label}</b>
              <small>{m.text}</small>
              <span className="msk-ms-date">{CalendarEngine.formatDate(st.ms[m.id])}</span>
            </div>
          ))}
          {open.map((m) => (
            <div key={m.id} className="msk-ms-tile" data-rank={m.rank}>
              <span className="msk-ms-rank">{RANK_LABEL[m.rank]}</span>
              <b>{m.hidden ? 'Verborgen' : m.label}</b>
              <small>{m.hidden ? 'Erst sichtbar, wenn du ihn erreichst.' : m.text}</small>
            </div>
          ))}
        </div>
      </DashBox>
    </DashPage>
  );
}
