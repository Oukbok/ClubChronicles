import { LevelBoxes } from '../../ui/StepBoxes';
import Icon from '../../components/Icon';
import { t } from '../../i18n';
import { AREA_OF, effectLine, MGR_AREAS, MGR_BASE, MGR_LABEL, MGR_NEUTRAL, MGR_TEXT, RANK_CAP, type MgrSkill } from '../../game/managerSkills/skills';
import { startBonusFor, startBudget, startCanRaise, startPointsFor } from '../../game/managerSkills/state';
import { BG_DE, DIFF_DE, type NewGameDraft } from './draft';
import { MGR_SKILLS, START_POINTS } from '../../game/managerSkills/skills';

// Schritt „Fähigkeiten“ (Wunsch Pascal 8.12.2026): Startpunkte selbst verteilen, Menge nach Schwierigkeitsgrad.
// Alle Fähigkeiten beginnen auf Stufe 1 (bis 12.12.2026: 2), beim Start frei bis Stufe 10 (Pascal 12.12.2026, vorher bis 6). Dazu die
// Fähigkeitspunkte aus dem Werdegang (Schritt Charakter, BG_POINTS), ggf. nur für einen Bereich. Übrige Punkte bleiben auf dem Konto
// (Privat › Fähigkeiten). Logik game/managerSkills/. Ansicht: Kartenraster 4 × 2 (Mockup 04, 12.12.2026).
// Seit 11.12.2026 direkt nach dem Charakter (vor Realismus, Feinschliff): Die Schwierigkeit wählt man deshalb hier
// mit (gleiches Feld wie im Feinschliff); senkt man sie später, kürzt `sanitizeStart` die Verteilung.

export function StepSkills({ d, set }: { d: NewGameDraft; set: (p: Partial<NewGameDraft>) => void }) {
  const total = startPointsFor(d.difficulty);
  const bonus = startBonusFor(d.background);
  const b = startBudget(d.skills, total, bonus);
  const lv = b.lv;
  const left = b.free + b.bonus;
  const areaLabel = MGR_AREAS.find((a) => a.id === bonus.area)?.label;
  const bg = t(BG_DE[d.background].label);
  const bonusLine = areaLabel
    ? t('Werdegang {0}: {1} Punkte nur für {2}, davon noch {3} offen.', bg, bonus.n, t(areaLabel), b.bonus)
    : bonus.n < 0 ? t('Werdegang {0}: {1} Punkte Abzug von den Startpunkten.', bg, -bonus.n)
    : t('Werdegang {0}: {1} Punkte, frei verteilbar.', bg, bonus.n);
  const change = (k: MgrSkill, by: 1 | -1) => set({ skills: startBudget({ ...lv, [k]: lv[k] + by }, total, bonus).lv });
  /** Punkte, die diese Fähigkeit noch bekommen kann (Vorschau in den Kästchen). */
  const room = (k: MgrSkill) => b.free + (!bonus.area || bonus.area === AREA_OF[k] ? b.bonus : 0);
  return (
    <div className="ng-skillstep">
      <section className="ng-panel ng-skill-head">
        <div className="ng-skill-left"><b>{left}</b><span>von {Math.max(0, total + bonus.n)} Fähigkeitspunkten frei</span></div>
        <div className="ng-skill-diff" role="radiogroup" aria-label="Schwierigkeit">
          {DIFF_DE.map(([k, l]) => (
            <button key={k} type="button" role="radio" aria-checked={d.difficulty === k} data-diff={k}
              className={`ng-diff ng-diff-s ${d.difficulty === k ? 'on' : ''}`} onClick={() => set({ difficulty: k })}>
              <b>{l}</b><small>{START_POINTS[k]} {bonus.n < 0 ? '−' : '+'} {Math.abs(bonus.n)} Punkte</small>
            </button>
          ))}
        </div>
        <div className="ng-skill-notes">
          <p className="ng-note">Alles startet auf Stufe {MGR_BASE}, also unter dem Normalwert {MGR_NEUTRAL} – daher die Abzüge. Du verteilst frei bis Stufe {RANK_CAP.start}. Freie Punkte verfallen nicht, du verteilst sie später unter Privat › Fähigkeiten.</p>
          <p className="ng-note">{bonusLine}</p>
        </div>
      </section>
      {/* Kartenraster 4 × 2 (Mockup 04, Wahl Pascal 12.12.2026): große Stufe, Kästchen, Wirkung jetzt und auf der nächsten Stufe. */}
      <section className="ng-panel ng-skill-grid">
        {MGR_SKILLS.map((k) => (
          <div key={k} className="ng-skill-card" data-skill={k}>
            <span className="ng-skill-area-lbl">{MGR_AREAS.find((a) => a.id === AREA_OF[k])?.label}</span>
            <div className="ng-skill-name"><b>{MGR_LABEL[k]}</b><small>{MGR_TEXT[k]}</small></div>
            <div className="ng-skill-big"><b>{lv[k]}</b><span>von 10</span></div>
            <div className="ng-skill-ctl">
              <button type="button" className="ng-skill-btn" aria-label={`${MGR_LABEL[k]} senken`} disabled={lv[k] <= MGR_BASE} onClick={() => change(k, -1)}><Icon name="minus" size={16} /></button>
              <LevelBoxes level={lv[k]} of={10} size="m" pending={Math.min(RANK_CAP.start, lv[k] + room(k))} label={`${MGR_LABEL[k]}: Stufe ${lv[k]} von 10`} />
              <button type="button" className="ng-skill-btn" aria-label={`${MGR_LABEL[k]} erhöhen`} disabled={!startCanRaise(b, k, bonus)} onClick={() => change(k, 1)}><Icon name="plus" size={16} /></button>
            </div>
            <div className="ng-skill-fx"><span>Jetzt</span><b>{effectLine(k, lv[k])}</b></div>
            <div className="ng-skill-fx ng-skill-next"><span>Stufe {Math.min(10, lv[k] + 1)}</span><b>{lv[k] >= 10 ? '–' : effectLine(k, lv[k] + 1)}</b></div>
          </div>
        ))}
      </section>
    </div>
  );
}
