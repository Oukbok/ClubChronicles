// =============================================================================
// Training › Trainingsplan › Mannschaftstraining (Wahl Pascal 13.12.2026, Mockup
// training-mockups/2-mannschaftstraining/03 „Tage als Zeilen“): links die Woche als
// Zeilen (Tag × Vormittag/Nachmittag/Abend, Spieltag als Navy-Zeile, rechts die Belastung
// als Kästchen); rechts oben das gewählte Feld als Fotobühne (bzw. die Bausteinauswahl),
// rechts unten die Wirkung der Woche. Felder lassen sich weiter ziehen und tauschen.
// Rechnung unverändert: engine/trainingPlan.ts, game/trainingWeek.ts.
// =============================================================================
import { useEffect, useState } from 'react';
import Icon from '../../../components/Icon';
import ClubCrest from '../../../components/ClubCrest';
import { BLOCKS_BY_ID, TRAINING_BLOCKS, blockAvailable } from '../../../engine/weeklyTraining';
import {
  DAY_SHORT, EFFECT_GROUPS, PLAN_TEMPLATES, blockAreas, SLOT_KEYS, SlotKey, addDaysISO, applyTemplate, mondayOf, weekEffect,
} from '../../../engine/trainingPlan';
import { tr } from '../../../i18n';
import { yearOf } from '../../../engine/economy';
import { Game } from '../../../game/state';
import { effectiveWeek } from '../../../game/trainingWeek';
import { blockFactorFn, skillForBlock } from '../../../game/trainerTeam';
import { crowdMalus, crowdMalusWord, proTrainingCount } from '../../../game/youthProTraining';
import { templateName } from '../../../game/trainingSeason';
import { DRILL_MAX, DRILL_STEP, hallDrillBonus, hallDrillSeason } from '../../../game/indoorRecords';
import { DashBox, DashPage } from '../../../ui/DashPage';
import { fmtDateShort } from '../../../ui/format';
import { InfoTip } from '../../../ui/InfoTip';
import { PhotoFigure, PhotoStage, photoFor } from '../../../ui/photo/PhotoKit';
import { KIND_LABEL, intLevel } from '../planParts';
import { BlockKind, KIND_TABS, blockKind, leaderText } from './model';
import { useBlockDrag } from './useBlockDrag';
import type { PlanTab } from './model';
import type { DaySlots, TrainingBlock } from '../../../types';
import Select from '../../../ui/Select';
import { clubMgmt } from '../../../game/clubMgmt';
import { Steps, TrRows, oppName } from '../trainingKit';
import { EFF_LEGEND, devWord, effSteps, effWord, riskWord } from '../TrainingDashboard';

const SLOT_SHORT: Record<SlotKey, string> = { slot1: 'Vormittag', slot2: 'Nachmittag', extra: 'Abend' };
const DAY_LONG = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];
let lastKind: BlockKind = 'fit';

/** Belastung eines Tages = Summe der positiven Bausteinlasten (Auslaufen zählt nicht). */
function dayLoad(d: DaySlots): number {
  return SLOT_KEYS.reduce((s, k) => { const b = d[k] ? BLOCKS_BY_ID[d[k] as string] : undefined; return s + (b && b.load > 0 ? b.load : 0); }, 0);
}
const loadLabel = (l: number) => (l >= 9 ? 'hoch' : l >= 5 ? 'mittel' : l > 0 ? 'gering' : 'frei');
const loadSteps = (l: number) => (l >= 9 ? 3 : l >= 5 ? 2 : l > 0 ? 1 : 0);

/** Bereiche, auf die ein Baustein wirkt (gleiche Rechnung wie die Wochenwirkung, engine/trainingPlan.ts). */
function effectSpans(b: TrainingBlock) {
  const a = blockAreas(b);
  return a.length ? a.map((x, i) => <span key={x.key}>{i > 0 && ' · '}<span>{x.label}</span></span>) : '–';
}

const sgn = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${Math.abs(n)}` : '0');

export function TeamTab({ g, refresh, onTab }: { g: Game; refresh: () => void; onTab: (t: PlanTab) => void }) {
  const [weekOff, setWeekOff] = useState(0);
  const [kind, setKindState] = useState<BlockKind>(lastKind);
  const [cell, setCellSel] = useState<{ day: number; slot: SlotKey } | null>(null);
  const [choose, setChoose] = useState(false);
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
  const dev = Math.round((fx.devFactor - 1) * 100);
  const nextMon = addDaysISO(mondayOf(today), 7);
  const pendingTpl = weekOff === 1 ? plan.schedule?.[nextMon] : undefined;
  const hallUnits = days.reduce((n, d) => n + SLOT_KEYS.filter((k) => d[k] === 'halle').length, 0);
  const hallOn = hallDrillSeason(monday) || hallDrillSeason(addDaysISO(monday, 6));
  const yt = proTrainingCount(g);
  const ytMalus = crowdMalus(yt.total);
  const clearWeek = () => { for (const d of plan.days) for (const k of SLOT_KEYS) d[k] = null; setCellSel(null); refresh(); };
  // Feste Reihenfolge (Wunsch Pascal 13.12.2026): jede Zeile bleibt an ihrem Platz, man sieht, was wodurch steigt.
  const effects = EFFECT_GROUPS.map((gr) => ({ gr, v: fx.groups[gr.key] }));

  // Gewähltes Feld (oder das erste belegte der Woche) für die Fotobühne.
  const lockOf = (di: number, sk: SlotKey) => infos[di]?.locks[sk] ?? null;
  const blockAt = (di: number, sk: SlotKey): TrainingBlock | null => {
    const id = lockOf(di, sk) === 'regen' ? 'regeneration' : plan.days[di][sk];
    return id ? BLOCKS_BY_ID[id] ?? null : null;
  };
  // Ohne Auswahl: erste Einheit ab heute (sonst die erste der Woche).
  const firstCell = (() => {
    const t = infos.findIndex((i) => i.date >= today);
    for (const di of [...infos.keys()].sort((a, b) => ((a < t ? 7 : 0) + a) - ((b < t ? 7 : 0) + b))) {
      if (infos[di].fixture) continue;
      const sk = SLOT_KEYS.find((k) => plan.days[di][k] && !infos[di].locks[k]);
      if (sk) return { day: di, slot: sk };
    }
    return null;
  })();
  const cur = cell ?? firstCell;
  const sel = cur && !infos[cur.day].fixture ? cur : null;
  const selBlock = sel ? blockAt(sel.day, sel.slot) : null;
  const selLock = sel ? lockOf(sel.day, sel.slot) : null;
  const pick = (id: string | null) => {
    if (sel && !selLock) { dnd.setCell(sel.day, sel.slot, id); refresh(); }
    setChoose(false);
  };
  // Klick (ohne Ziehen) auf eine Kachel markiert sie im Ziehen-Hook – hier heißt das: ins gewählte Feld setzen.
  useEffect(() => {
    if (dnd.selected === undefined) return;
    const id = dnd.selected;
    dnd.setSelected(undefined);
    if (choose && sel) pick(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dnd.selected]);
  const lead = (b: TrainingBlock) => { const s = skillForBlock(b); return s ? `Leitung: ${leaderText(g, s)}` : ''; };

  const slotCell = (di: number, sk: SlotKey) => {
    const lock = lockOf(di, sk);
    const b = blockAt(di, sk);
    const key = `${di}:${sk}`;
    const on = sel?.day === di && sel.slot === sk;
    const hover = !!dnd.drag?.active && dnd.drag.over === key;
    if (lock === 'travel') return <div key={key} className={`tr4-slot fixed ${on ? 'on' : ''}`} onClick={() => setCellSel({ day: di, slot: sk })}><span className="tr4-slot-t"><b>Anreise</b><span>fest eingeplant</span></span></div>;
    if (!b) {
      return (
        <div key={key} className={`tr4-slot free ${on ? 'on' : ''} ${hover ? 'hover' : ''}`} data-day={di} data-slot={sk}
          onClick={() => { if (dnd.selected !== undefined) { dnd.setCell(di, sk, dnd.selected); refresh(); } setCellSel({ day: di, slot: sk }); }}
          title="Baustein wählen oder hierher ziehen">frei</div>
      );
    }
    return (
      <div key={key} className={`tr4-slot ${lock ? 'fixed' : ''} ${on ? 'on' : ''} ${hover ? 'hover' : ''}`}
        data-day={lock ? undefined : di} data-slot={lock ? undefined : sk}
        onPointerDown={lock ? undefined : (e) => dnd.begin(e, plan.days[di][sk], { day: di, slot: sk })}
        onClick={() => { if (dnd.selected !== undefined && !lock) { dnd.setCell(di, sk, dnd.selected); refresh(); } setCellSel({ day: di, slot: sk }); }}
        onDoubleClick={lock ? undefined : () => { dnd.setCell(di, sk, null); refresh(); }}
        onContextMenu={lock ? undefined : (e) => { e.preventDefault(); dnd.setCell(di, sk, null); refresh(); }}
        title={lock ? 'Tag nach dem Spiel: Auslaufen ist fest eingeplant' : `${b.name} – ziehen zum Tauschen, Doppel- oder Rechtsklick leert das Feld`}>
        <Icon name={b.icon} size={30} />
        <span className="tr4-slot-t"><b>{b.name}</b><span>{lock ? 'fest eingeplant' : KIND_LABEL[blockKind(b)]}</span></span>
        {b.load >= 0 && <Steps n={intLevel(b)} of={3} className="tr4-k" />}
      </div>
    );
  };

  return (
    <DashPage className="tr4-team">
      <DashBox title="Wochenplan" rows={2} span={2} className="tr4-weekbox" right={`${fx.units} Einheiten · ${fx.trainDays} Trainingstage`}>
        <div className="tr4-weekbar">
          <div className="tr4-tabs">
            {[0, 1].map((o) => (
              <button key={o} type="button" className={`tr4-tab ${weekOff === o ? 'on' : ''}`} onClick={() => { setWeekOff(o); setCellSel(null); }}>
                {o === 0 ? 'Diese Woche' : 'Nächste Woche'} {fmtDateShort(addDaysISO(mondayOf(today), o * 7)).dmy.slice(0, 6)}–{fmtDateShort(addDaysISO(mondayOf(today), o * 7 + 6)).dmy.slice(0, 6)}
              </button>
            ))}
          </div>
          <span className="tr4-dim tr4-weeknote">{pendingTpl ? `Ab Montag lädt der Trainerstab die Vorlage „${templateName(pendingTpl)}“.` : 'Der Wochenplan gilt jede Woche – Spiele sperren ihre Felder.'}<InfoTip k="trainingBedienung" /></span>
          <Select className="tr4-tpl" value="" onChange={(v) => { if (v) { applyTemplate(plan, v, year); refresh(); } }}>
            <option value="">Trainingswoche laden …</option>
            {PLAN_TEMPLATES.map((t) => <option key={t.id} value={t.id}>{tr(t.name)} – {tr(t.desc)}</option>)}
          </Select>
          <button type="button" className="b3 tr4-clear" onClick={clearWeek}>Woche leeren</button>
        </div>
        <div className="tr4-week">
          <span />
          {SLOT_KEYS.map((sk) => <span key={sk} className="tr4-colh">{SLOT_SHORT[sk]}</span>)}
          <span className="tr4-colh">Belastung<InfoTip k="trainingBelastung" /></span>
          {infos.map((inf, di) => {
            const f = inf.fixture;
            const l = dayLoad(days[di]);
            const opp = f ? g.clubs[f.oppId] : undefined;
            return [
              <div key={`d${di}`} className={`tr4-dh ${inf.date === today ? 'today' : ''}`}><b>{DAY_SHORT[di]}</b><small>{fmtDateShort(inf.date).dmy.slice(0, 6)}</small></div>,
              ...(f ? [
                <div key={`m${di}`} className="tr4-slot match" >
                  {opp ? <ClubCrest club={opp} size={56} /> : null}
                  <b><span>{f.comp}</span> <span>{f.home ? `gegen ${oppName(g, f.oppId)}` : `bei ${oppName(g, f.oppId)}`}</span></b>
                  <span>{f.home ? 'Heimspiel' : 'Auswärtsspiel'}</span>
                </div>,
              ] : SLOT_KEYS.map((sk) => slotCell(di, sk))),
              <div key={`l${di}`} className="tr4-load"><Steps n={f ? 3 : loadSteps(l)} of={3} className={`tr4-vsteps ld${f ? 3 : loadSteps(l)}`} /><span>{f ? 'Spiel' : loadLabel(l)}</span></div>,
            ];
          })}
        </div>
      </DashBox>

      <DashBox title={choose ? 'Baustein wählen' : 'Gewähltes Feld'} bare={!choose} className={choose ? 'tr4-choose' : 'pk-box'}
        right={choose ? <button type="button" className="tr4-link" onClick={() => setChoose(false)}>Zurück</button> : undefined}>
        {choose ? (
          <>
            <div className="tr4-tabs">
              {KIND_TABS.map((t) => <button key={t.id} type="button" className={`tr4-tab ${kind === t.id ? 'on' : ''}`} onClick={() => setKind(t.id)}>{t.label}</button>)}
            </div>
            <div className="tr4-dim tr4-lead">{sel && <><span>{DAY_LONG[sel.day]}</span> · <span>{SLOT_SHORT[sel.slot]}</span> – </>}<span>Anklicken setzt den Baustein, Ziehen legt ihn in ein beliebiges Feld.</span></div>
            <div className="tr4-palette" data-drop="palette">
              {avail.map((b) => (
                <button type="button" key={b.id} className={`tr4-slot tr4-tile ${selBlock?.id === b.id ? 'on' : ''}`} onPointerDown={(e) => dnd.begin(e, b.id)}
                  title={`${b.description} (Belastung ${b.load})`}>
                  <Icon name={b.icon} size={28} />
                  <span className="tr4-slot-t"><b>{b.name}</b><span>{b.load < 0 ? 'erholend' : <><span>{`Belastung ${b.load}`}</span> · {effectSpans(b)}</>}</span></span>
                  {b.load >= 0 && <Steps n={intLevel(b)} of={3} className="tr4-k" />}
                </button>
              ))}
              {kind === 'misc' && (
                <button type="button" className="tr4-slot tr4-tile free" onPointerDown={(e) => dnd.begin(e, null)} title="Feld leeren">Frei – Feld leeren</button>
              )}
              {later.map((b) => (
                <div key={b.id} className="tr4-slot tr4-tile fixed" title={b.description}>
                  <Icon name={b.icon} size={28} />
                  <span className="tr4-slot-t"><b>{b.name}</b><span>ab {b.unlockYear}</span></span>
                </div>
              ))}
            </div>
          </>
        ) : (
          <PhotoStage src={photoFor(year, { press: ['training'] }, `tr-slot|${selBlock?.id ?? 'free'}`)}
            cap={sel ? <><span>{DAY_LONG[sel.day]}</span> · <span>{SLOT_SHORT[sel.slot]}</span></> : 'Trainingsplan'}
            title={sel ? (selBlock ? selBlock.name : selLock === 'travel' ? 'Anreise' : 'Freies Feld') : 'Feld wählen'}
            sub={sel ? (selBlock ? <><span>{selBlock.description}</span> <span>{lead(selBlock)}</span></> : selLock ? 'Vor dem Auswärtsspiel reist die Mannschaft an – kein Training.' : 'Wähle einen Baustein für dieses Feld oder ziehe einen aus der Woche hierher.')
              : 'Klicke ein Feld der Woche an: hier siehst du, was die Einheit bewirkt, und tauschst sie aus.'}>
            {selBlock && (
              <div className="pk-figs">
                <PhotoFigure label="Intensität" value={selBlock.load < 0 ? 'erholend' : <Steps n={intLevel(selBlock)} of={3} className="tr4-k big" />} />
                <PhotoFigure label="Belastung" value={selBlock.load} />
                <PhotoFigure label="Wirkt auf" value={blockAreas(selBlock)[0]?.label ?? '–'}
                  sub={blockAreas(selBlock)[1] ? <><span>+</span> <span>{blockAreas(selBlock)[1].label}</span></> : '\u00a0'} />
              </div>
            )}
            {sel && !selLock && (
              <div className="pk-actions">
                <button type="button" className="b3 b3-xl tr4-ghost" onClick={() => { if (selBlock) setKind(blockKind(selBlock)); setChoose(true); }}>
                  <Icon name="swap" size={20} />{selBlock ? 'Tauschen' : 'Baustein wählen'}
                </button>
                {selBlock && <button type="button" className="b3 b3-xl tr4-ghost" onClick={() => pick(null)}><Icon name="trash" size={20} />Feld leeren</button>}
              </div>
            )}
          </PhotoStage>
        )}
      </DashBox>

      <DashBox title="Wirkung der Woche" info="wochenwirkung" right={EFF_LEGEND} className="tr4-infobox">
        <div className="tr4-figs">
          <div><span>Fitness je Tag</span><b>{sgn(fx.fitnessPerDay).replace('.', ',')}</b></div>
          <div><span>Verletzungsrisiko</span><b>{riskWord(fx.injuryIndex)}</b></div>
          <div><span>Entwicklung</span><b>{devWord(dev)}</b></div>
        </div>
        <TrRows cols="minmax(0,1fr) minmax(0,1.5fr) 110px" rows={effects.map(({ gr, v }) => ({
          key: gr.key, cells: [gr.label, <Steps n={effSteps(v)} of={6} />, <span className="tr4-dim tr4-r">{effWord(v)}</span>],
        }))} />
        {yt.total > 0 && (
          <div className="tr4-note"><b>Jugendspieler im Profitraining:</b> <span>{yt.total}</span>{yt.called ? <> <span>{`(davon ${yt.called} verfügbar gemacht)`}</span></> : null} · <span>Abzug Profis:</span> <span>{crowdMalusWord(ytMalus)}</span> <button type="button" className="tr4-link" onClick={() => onTab('youth')}>Ändern</button></div>
        )}
        {hallUnits > 0 && (
          <div className="tr4-note"><b>Hallentraining:</b> {hallUnits} Einheit{hallUnits === 1 ? '' : 'en'} – {hallOn
            ? `volle Wirkung (Nov.–Jan.) und Hallenform fürs nächste Turnier: je Einheit der letzten 14 Tage +${DRILL_STEP.toLocaleString('de-DE')} Hallenstärke, höchstens +${DRILL_MAX} (jetzt +${hallDrillBonus(g, addDaysISO(today, 1)).toLocaleString('de-DE')}).`
            : 'außerhalb der Hallenzeit (Nov.–Jan.) nur halber Lerneffekt, keine Hallenform.'}</div>
        )}
      </DashBox>
      {dnd.ghost}
    </DashPage>
  );
}

