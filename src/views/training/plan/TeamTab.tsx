// =============================================================================
// Training › Trainingsplan › Mannschaftstraining (Mockup 7, Wunsch Pascal 12/2026):
// links das Wochenraster (Zeilen = Tageszeit, Spalten = Tage, Spieltag als Navy-Säule,
// unten Belastung je Tag), darunter freie Felder + Intensität; rechts die Bausteine als
// ruhige Liste in Reitern (nach dem Fachgebiet, das sie anleitet) und die Trainingsinfo.
// Rechnung unverändert: engine/trainingPlan.ts, game/trainingWeek.ts.
// =============================================================================
import { useState } from 'react';
import { ClubLink } from '../../../components/club/ClubLink';
import ClubCrest from '../../../components/ClubCrest';
import { FitnessIcon, FormIcon, FreshnessIcon, MoraleIcon, fitness100, form100, freshness100, playerMorale100 } from '../../../components/status';
import { BLOCKS_BY_ID, TRAINING_BLOCKS, blockAvailable } from '../../../engine/weeklyTraining';
import {
  DAY_SHORT, EFFECT_GROUPS, PLAN_TEMPLATES, SLOT_KEYS, SlotKey, addDaysISO, applyTemplate, mondayOf, weekEffect,
} from '../../../engine/trainingPlan';
import { tr } from '../../../i18n';
import { yearOf } from '../../../engine/economy';
import { Game } from '../../../game/state';
import { effectiveWeek } from '../../../game/trainingWeek';
import { blockFactorFn } from '../../../game/trainerTeam';
import { crowdMalus, proTrainingCount } from '../../../game/youthProTraining';
import { templateName } from '../../../game/trainingSeason';
import { DRILL_MAX, DRILL_STEP, hallDrillBonus, hallDrillSeason } from '../../../game/indoorRecords';
import { DashBox, DashPage, Kpi } from '../../../ui/DashPage';
import { fmtDateShort } from '../../../ui/format';
import { InfoTip } from '../../../ui/InfoTip';
import { squadOf } from '../../shared';
import { PaletteTile, PlanCell } from '../planParts';
import { BlockKind, KIND_TABS, blockKind, leaderText } from './model';
import { useBlockDrag } from './useBlockDrag';
import type { PlanTab } from './model';
import type { DaySlots } from '../../../types';
import Select from '../../../ui/Select';
import { clubMgmt } from '../../../game/clubMgmt';

const SLOT_SHORT: Record<SlotKey, string> = { slot1: 'Vormittag', slot2: 'Nachmittag', extra: 'Abend' };
let lastKind: BlockKind = 'fit';

/** Belastung eines Tages = Summe der positiven Bausteinlasten (Auslaufen zählt nicht). */
const LOAD_MAX = 14;
function dayLoad(d: DaySlots): number {
  return SLOT_KEYS.reduce((s, k) => { const b = d[k] ? BLOCKS_BY_ID[d[k] as string] : undefined; return s + (b && b.load > 0 ? b.load : 0); }, 0);
}
const loadLabel = (l: number) => (l >= 9 ? 'hoch' : l >= 5 ? 'mittel' : l > 0 ? 'gering' : 'frei');

/** Intensität der Woche aus der Fitness-Bilanz je Trainingstag. */
function intensityOf(fitnessPerDay: number): { pct: number; label: string; hot: boolean } {
  const pct = Math.max(4, Math.min(100, Math.round(((10 - fitnessPerDay) / 14) * 100)));
  const label = fitnessPerDay > 6 ? 'Leicht' : fitnessPerDay > 3 ? 'Normal' : fitnessPerDay > 0 ? 'Fordernd' : fitnessPerDay > -2 ? 'Hart' : 'Sehr hart';
  return { pct, label, hot: fitnessPerDay <= -2 };
}

export function TeamTab({ g, refresh, onTab }: { g: Game; refresh: () => void; onTab: (t: PlanTab) => void }) {
  const [weekOff, setWeekOff] = useState(0);
  const [kind, setKindState] = useState<BlockKind>(lastKind);
  const setKind = (k: BlockKind) => { lastKind = k; setKindState(k); };
  const plan = clubMgmt(g).trainingPlan;
  const dnd = useBlockDrag(plan, refresh);
  const year = yearOf(g.calendar.currentDate);
  const today = g.calendar.currentDate;
  const monday = addDaysISO(mondayOf(today), weekOff * 7);
  const { infos, days } = effectiveWeek(g, monday);
  const fx = weekEffect(days, infos, blockFactorFn(g));
  const tabBlocks = TRAINING_BLOCKS.filter((b) => blockKind(b) === kind);
  const avail = tabBlocks.filter((b) => blockAvailable(b, year));
  const later = tabBlocks.filter((b) => !blockAvailable(b, year) && year < (b.unlockYear ?? 0));
  const tabSkill = KIND_TABS.find((t) => t.id === kind)?.skill ?? null;
  const free = infos.reduce((n, inf, di) => n + SLOT_KEYS.filter((k) => !inf.locks[k] && !plan.days[di][k]).length, 0);
  const int = intensityOf(fx.fitnessPerDay);
  const squad = squadOf(g);
  const avg = (f: (p: (typeof squad)[number]) => number) => (squad.length ? Math.round(squad.reduce((s, p) => s + f(p), 0) / squad.length) : 0);
  const riskText = fx.injuryIndex < 0.6 ? 'gering' : fx.injuryIndex < 1.3 ? 'normal' : fx.injuryIndex < 2.2 ? 'erhöht' : 'hoch';
  const dev = Math.round((fx.devFactor - 1) * 100);
  const groupMax = Math.max(6, ...Object.values(fx.groups));
  const nextMon = addDaysISO(mondayOf(today), 7);
  const pendingTpl = weekOff === 1 ? plan.schedule?.[nextMon] : undefined;
  const hallUnits = days.reduce((n, d) => n + SLOT_KEYS.filter((k) => d[k] === 'halle').length, 0);
  const hallOn = hallDrillSeason(monday) || hallDrillSeason(addDaysISO(monday, 6));
  const yt = proTrainingCount(g);
  const ytMalus = crowdMalus(yt.total);
  const clearWeek = () => { for (const d of plan.days) for (const k of SLOT_KEYS) d[k] = null; refresh(); };

  return (
    <DashPage className="tr3-team">
      <DashBox title="Wochenplan" icon="training" rows={2} className="tr3-weekbox"
        right={<span className="tp-weeknav">
          <span className="tr3-lbl">Trainingswoche laden</span>
          <Select className="tt-select" value="" onChange={(v) => { if (v) { applyTemplate(plan, v, year); refresh(); } }}>
            <option value="">Vorlage wählen …</option>
            {PLAN_TEMPLATES.map((t) => <option key={t.id} value={t.id}>{tr(t.name)} – {tr(t.desc)}</option>)}
          </Select>
        </span>}>
        <div className="tr3-top">
          <div className="tr3-weekseg">
            {[0, 1].map((o) => (
              <button key={o} className={weekOff === o ? 'on' : ''} onClick={() => setWeekOff(o)}>
                {o === 0 ? 'Diese Woche' : 'Nächste Woche'}
                <small>{fmtDateShort(addDaysISO(mondayOf(today), o * 7)).dmy.slice(0, 6)}–{fmtDateShort(addDaysISO(mondayOf(today), o * 7 + 6)).dmy.slice(0, 6)}</small>
              </button>
            ))}
          </div>
          <span className="tr3-legend">
            {KIND_TABS.map((t) => <span key={t.id} className={`trk-${t.id}`}><i />{t.label}</span>)}
          </span>
          <span className="tr3-top-note">{pendingTpl ? `Ab Montag lädt der Trainerstab die Vorlage „${templateName(pendingTpl)}“.` : 'Der Wochenplan gilt jede Woche – Spiele sperren ihre Felder.'}</span>
        </div>
        <div className="tr3-grid">
          <span className="tr3-corner" />
          {infos.map((inf, di) => (
            <div key={di} className={`tr3-dh ${inf.date === today ? 'today' : ''}`}>
              <b>{DAY_SHORT[di]}</b><span>{fmtDateShort(inf.date).dmy.slice(0, 6)}</span>
            </div>
          ))}
          {SLOT_KEYS.map((sk, si) => [
            <span key={`rh-${sk}`} className="tr3-rh">{SLOT_SHORT[sk]}</span>,
            ...infos.map((inf, di) => {
              const f = inf.fixture;
              if (f) {
                if (si > 0) return null;
                const opp = g.clubs[f.oppId];
                const oppName = opp?.shortName ?? g.simClubs?.[f.oppId]?.shortName ?? '?';
                return (
                  <div key={`m-${di}`} className="tr3-matchcol" style={{ gridColumn: di + 2, gridRow: '2 / span 3' }} title={`${f.comp}: ${f.home ? 'gegen' : 'bei'} ${oppName}`}>
                    <span className="tr3-mc-comp">{f.comp}</span>
                    {opp ? <ClubCrest club={opp} size={92} /> : <span className="tr3-mc-noc" />}
                    <span className="tr3-mc-pre">{f.home ? 'gegen' : 'bei'}</span>
                    <b className="tr3-mc-opp"><ClubLink id={f.oppId}>{oppName}</ClubLink></b>
                    <span className="tr3-mc-ha">{f.home ? 'Heimspiel' : 'Auswärts'}</span>
                  </div>
                );
              }
              const lock = inf.locks[sk];
              const id = lock === 'regen' ? 'regeneration' : plan.days[di][sk];
              const key = `${di}:${sk}`;
              return (
                <PlanCell key={key} day={di} slot={sk} block={id ? BLOCKS_BY_ID[id] ?? null : null}
                  lock={lock} fixture={f} hover={!!dnd.drag?.active && dnd.drag.over === key}
                  dragging={!!dnd.drag?.active && dnd.drag.from?.day === di && dnd.drag.from.slot === sk}
                  onDown={(e) => dnd.begin(e, plan.days[di][sk], { day: di, slot: sk })}
                  onClick={() => { if (dnd.selected !== undefined && !lock) { dnd.setCell(di, sk, dnd.selected); refresh(); } }}
                  onClear={() => { dnd.setCell(di, sk, null); refresh(); }} />
              );
            }),
          ])}
          <span className="tr3-rh tr3-rh-load">Belastung<InfoTip k="trainingBelastung" /></span>
          {infos.map((inf, di) => {
            const l = dayLoad(days[di]);
            return (
              <div key={`l-${di}`} className={`tr3-load ${inf.fixture ? 'match' : ''}`}>
                <span className="tr3-load-bar"><i style={{ height: `${inf.fixture ? 100 : Math.min(100, (l / LOAD_MAX) * 100)}%` }} /></span>
                <em>{inf.fixture ? 'Spiel' : loadLabel(l)}</em>
              </div>
            );
          })}
        </div>
        <div className="tr3-under">
          <div className="tr3-kv"><span>Freie Felder</span><b>{free}</b></div>
          <div className="tr3-kv"><span>Intensität<InfoTip k="trainingIntensitaet" /></span><b>{int.label}</b>
            <span className={`tr3-int ${int.hot ? 'hot' : ''}`}><i style={{ width: `${int.pct}%` }} /></span>
          </div>
          <span className="tr3-kv">Bedienung<InfoTip k="trainingBedienung" /></span>
          <div className="tr3-under-r">
            <button className="b3 b3-xl" onClick={() => onTab('long')}>Langfristig planen</button>
            <button className="b3 b3-xl" onClick={clearWeek}>Woche leeren</button>
          </div>
        </div>
      </DashBox>

      <DashBox title="Trainingseinstellungen" icon="whistle" className="tr3-setbox">
        <nav className="tr3-ktabs">
          {KIND_TABS.map((t) => (
            <button key={t.id} className={`tr3-ktab trk-${t.id} ${kind === t.id ? 'on' : ''}`} onClick={() => setKind(t.id)}>{t.label}</button>
          ))}
        </nav>
        <div className="tr3-setnote">Ziehe die Einheiten auf die gewünschten Termine im Kalender.
          <span className="tr3-lead">Anleitung: {tabSkill ? leaderText(g, tabSkill) : 'je nach Baustein (Torwart, Mental, Analyse)'}</span>
        </div>
        <div className="tp-palette tr3-palette" data-drop="palette">
          {avail.map((b) => <PaletteTile key={b.id} b={b} selected={dnd.selected === b.id} onDown={(e) => dnd.begin(e, b.id)} />)}
          {kind === 'misc' && <PaletteTile b={null} selected={dnd.selected === null} onDown={(e) => dnd.begin(e, null)} />}
          {later.map((b) => (
            <div key={b.id} className={`tp-tile tr3-later trk-${kind}`} title={b.description}>
              <span className="tp-tile-txt"><span className="tp-tile-lbl">{b.name}</span><span className="tp-tile-sub">ab {b.unlockYear}</span></span>
            </div>
          ))}
        </div>
      </DashBox>

      <DashBox title="Trainingsinfo" icon="stats" info="wochenwirkung" right={`${fx.units} Einheiten · ${fx.trainDays} Trainingstage`} className="tr3-infobox">
        <div className="tr3-state">
          <div><FitnessIcon value={avg(fitness100)} size={20} /><span>Ø Fitness</span><b>{avg(fitness100)}</b></div>
          <div><FreshnessIcon value={avg(freshness100)} size={20} /><span>Ø Frische</span><b>{avg(freshness100)}</b></div>
          <div><FormIcon value={avg(form100)} size={20} /><span>Ø Form</span><b>{avg(form100)}</b></div>
          <div><MoraleIcon value={avg(playerMorale100)} size={20} /><span>Ø Moral</span><b>{avg(playerMorale100)}</b></div>
        </div>
        <div className="dkpis tr3-kpis">
          <Kpi value={`${fx.fitnessPerDay > 0 ? '+' : ''}${fx.fitnessPerDay}`} label="Fitness je Tag" color={fx.fitnessPerDay < -2 ? 'var(--neg)' : undefined} />
          <Kpi value={riskText} label="Verletzungsrisiko" color={fx.injuryIndex >= 2.2 ? 'var(--neg)' : undefined} />
          <Kpi value={`${dev > 0 ? '+' : ''}${dev} %`} label="Entwicklung" />
        </div>
        <div className="tr3-effect">
          {EFFECT_GROUPS.map((gr) => {
            const v = fx.groups[gr.key];
            return (
              <div key={gr.key} className="tr3-eff">
                <span>{gr.label}</span>
                <span className="tr3-eff-bar"><i style={{ width: `${Math.min(100, (v / groupMax) * 100)}%` }} /></span>
                <em>{v < 0.3 ? '–' : v < 2 ? 'gering' : v < 4.5 ? 'mittel' : 'stark'}</em>
              </div>
            );
          })}
        </div>
        {yt.total > 0 && (
          <div className="tr3-hallnote">
            <b>Jugendspieler im Profitraining:</b> {yt.total}{yt.called ? ` (davon ${yt.called} verfügbar gemacht)` : ''} – {ytMalus
              ? `Lernfaktor der Profis −${Math.round(ytMalus * 100)} % (mehr als 3 binden die Trainer).`
              : 'ohne Abzug für die Profis (bis 3).'} <button className="tr3-link" onClick={() => onTab('youth')}>Ändern</button>
          </div>
        )}
        {hallUnits > 0 && (
          <div className="tr3-hallnote">
            <b>Hallentraining:</b> {hallUnits} Einheit{hallUnits === 1 ? '' : 'en'} – {hallOn
              ? `volle Wirkung (Nov.–Jan.) und Hallenform fürs nächste Turnier: je Einheit der letzten 14 Tage +${DRILL_STEP.toLocaleString('de-DE')} Hallenstärke, höchstens +${DRILL_MAX} (jetzt +${hallDrillBonus(g, addDaysISO(today, 1)).toLocaleString('de-DE')}).`
              : 'außerhalb der Hallenzeit (Nov.–Jan.) nur halber Lerneffekt, keine Hallenform.'}
          </div>
        )}
      </DashBox>
      {dnd.ghost}
    </DashPage>
  );
}
