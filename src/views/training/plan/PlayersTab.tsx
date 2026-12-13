// =============================================================================
// Training › Trainingsplan › Individuelle Spieler (Wahl Pascal 13.12.2026, Mockup
// training-mockups/3-individuelle-spieler/01 „Tabelle mit Spielerbühne“): links der Kader
// als Liste (Förderung, Trainingsziel, Fortschritt als Kästchen, Fitness/Frische), rechts
// der gewählte Spieler als Fotobühne und darunter sein Trainingsziel als Auswahl-Boxen.
// Logik: engine/positionSkill.ts (Positionstraining), game/staffGame.ts (Förderspieler).
// =============================================================================
import { LeaderName } from '../../../components/player/LeaderMark';
import { useState } from 'react';
import FaceThumb from '../../../components/FaceThumb';
import PlayerModal from '../../../components/PlayerModal';
import { PlayerFitness, PlayerFreshness } from '../../../components/status';
import { POSITION_GROUPS, Player, Position, PositionGroup } from '../../../types';
import { positionSuitability, POSITION_NAMES_DE } from '../../../engine/positions';
import { rankedPositions, setTrainingPosition, skillOf, skillTier, TIER_DE, TRAIN_CAP, type SkillTier } from '../../../engine/positionSkill';
import { yearOf } from '../../../engine/economy';
import { Game } from '../../../game/state';
import { MAX_FOERDER, setFoerder } from '../../../game/staffGame';
import { trainingTargets } from '../../../components/player/profileData';
import { DashBox, DashPage } from '../../../ui/DashPage';
import { InfoTip } from '../../../ui/InfoTip';
import { PhotoFigure, PhotoStage, photoFor } from '../../../ui/photo/PhotoKit';
import { ScoutStarBar, squadOf } from '../../shared';
import Icon from '../../../components/Icon';
import { byPosition } from './model';
import PosBadge from '../../../components/PosBadge';
import Select from '../../../ui/Select';
import { clubMgmt } from '../../../game/clubMgmt';
import { attrLabel } from '../../../data/attrNames';
import { focusKeys } from '../../../engine/attrTraining';
import type { AttributeKey } from '../../../types';
import { Steps, TrRows } from '../trainingKit';

type Filter = PositionGroup | 'all' | 'target' | 'foerder';
const FILTERS: { id: Filter; label: string }[] = [
  { id: 'all', label: 'Alle Spieler' }, { id: 'target', label: 'Mit Trainingsziel' }, { id: 'foerder', label: 'Förderspieler' },
  { id: 'GK', label: 'Torhüter' }, { id: 'DEF', label: 'Abwehr' }, { id: 'MID', label: 'Mittelfeld' }, { id: 'ATT', label: 'Angriff' },
];
const TIER_STEPS: Record<SkillTier, number> = { natural: 4, good: 3, ok: 2, emergency: 1, none: 0 };
let lastFilter: Filter = 'all';

export function PlayersTab({ g, refresh }: { g: Game; refresh: () => void }) {
  const [flt, setFltState] = useState<Filter>(lastFilter);
  const [sel, setSel] = useState<string | null>(null);
  const [profile, setProfile] = useState<string | null>(null);
  const setFlt = (v: Filter) => { lastFilter = v; setFltState(v); };
  const today = g.calendar.currentDate;
  const year = yearOf(today);
  const all = squadOf(g);
  const foerder = clubMgmt(g).foerderSpieler ?? [];
  const training = all.filter((p) => p.positionSkill?.train);
  const squad = all.filter((p) => flt === 'all' || (flt === 'target' ? !!p.positionSkill?.train : flt === 'foerder' ? foerder.includes(p.id) : POSITION_GROUPS[p.naturalPosition] === flt)).sort(byPosition);

  const setFocus = (p: Player, v: string) => { if (v) p.development.tF = v as AttributeKey; else delete p.development.tF; refresh(); };
  const setTarget = (p: Player, v: string) => { setTrainingPosition(p, v ? (v as Position) : null, today); refresh(); };
  const toggleFoerder = (id: string) => {
    setFoerder(g, foerder.includes(id) ? foerder.filter((x) => x !== id) : [...foerder, id]);
    refresh();
  };
  const stopAll = () => { for (const p of training) setTrainingPosition(p, null, today); refresh(); };
  const cur = (sel ? g.players[sel] : null) ?? training[0] ?? squad[0] ?? all[0] ?? null;
  const progress = (p: Player) => {
    const t = p.positionSkill?.train ?? null;
    return t ? Math.min(5, Math.floor((skillOf(p, t) / TRAIN_CAP) * 5)) : 0;
  };

  return (
    <DashPage className="tr4-players">
      <DashBox title="Individuelle Spieler" span={2} rows={2} info="positionstraining" className="tr4-ptable"
        right={`${all.length} Spieler · ${foerder.length} / ${MAX_FOERDER} Förderspieler`}>
        <div className="tr4-tabs tr4-filter">
          {FILTERS.map((f) => <button key={f.id} type="button" className={`tr4-tab ${flt === f.id ? 'on' : ''}`} onClick={() => setFlt(f.id)}>{f.label}</button>)}
        </div>
        <div className="tr4-scroll">
          <TrRows cols="96px minmax(0,1.5fr) 56px 66px 120px 150px minmax(0,1.2fr) 110px minmax(0,0.8fr) 76px 76px"
            head={['Pos.', 'Spieler', <span className="tr4-r">Alter</span>, <span className="tr4-r">Stärke</span>, 'Potenzial',
              <span>Förderung<InfoTip k="foerderspieler" /></span>, 'Trainingsziel', 'Fortschritt', <span>Schwerpunkt<InfoTip k="trainingSchwerpunkt" /></span>, 'Fitness', 'Frische']}
            rows={squad.map((p) => {
              const t = p.positionSkill?.train ?? null;
              const isF = foerder.includes(p.id);
              const options = rankedPositions(p, positionSuitability).map((r) => r.pos).filter((pos) => pos !== p.naturalPosition);
              return {
                key: p.id, on: cur?.id === p.id, onClick: () => setSel(p.id),
                cells: [
                  <PosBadge p={p} />,
                  <span className="tr4-pl" data-pid={p.id}><FaceThumb p={p} size={34} /><span><b><LeaderName p={p}>{p.fullName}</LeaderName></b><small>{POSITION_NAMES_DE[p.naturalPosition]}</small></span></span>,
                  <span className="tr4-r">{p.age}</span>,
                  <b className="tr4-r">{Math.round(p.overall)}</b>,
                  <ScoutStarBar p={p} />,
                  <button type="button" className={`tr4-fbtn ${isF ? 'on' : ''}`} disabled={!isF && foerder.length >= MAX_FOERDER}
                    onClick={(e) => { e.stopPropagation(); toggleFoerder(p.id); }} title={isF ? 'Förderung beenden' : 'Als Förderspieler wählen'}>
                    <Icon name="trendUp" size={16} />{isF ? 'Förderspieler' : 'Fördern'}
                  </button>,
                  p.injury ? <span className="tr4-dim">verletzt · noch {p.injury.daysRemaining} Tage</span> : (
                    <span onClick={(e) => e.stopPropagation()}>
                      <Select className="tr4-sel" value={t ?? ''} onChange={(v) => setTarget(p, v)}>
                        <option value="">Mannschaftstraining</option>
                        {options.map((pos) => <option key={pos} value={pos}>{POSITION_NAMES_DE[pos]} ({Math.round(skillOf(p, pos))})</option>)}
                      </Select>
                    </span>
                  ),
                  t ? <Steps n={progress(p)} of={5} title={`Vertrautheit als ${POSITION_NAMES_DE[t]}: ${Math.round(skillOf(p, t))} – Training allein bis ${TRAIN_CAP}`} /> : <span className="tr4-dim">Wochenplan</span>,
                  p.development.tF ? <b className="tr4-ell">{attrLabel(p.development.tF)}</b> : <span className="tr4-dim">–</span>,
                  <PlayerFitness p={p} showValue />,
                  <PlayerFreshness p={p} showValue />,
                ],
              };
            })} />
        </div>
      </DashBox>

      <DashBox title="Spieler" bare className="pk-box">
        {cur ? <PlayerStage g={g} p={cur} year={year} progress={progress(cur)} onProfile={() => setProfile(cur.id)} /> : null}
      </DashBox>

      <DashBox title="Trainingsziel" info="positionstraining" right={cur ? <span translate="no">{cur.fullName}</span> : undefined}>
        {cur && (
          <>
            <div className="tr4-picks" style={{ gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' }}>
              {rankedPositions(cur, positionSuitability).slice(0, 6).map(({ pos }) => {
                const nat = pos === cur.naturalPosition;
                const on = nat ? !cur.positionSkill?.train : cur.positionSkill?.train === pos;
                const tier = skillTier(skillOf(cur, pos));
                return (
                  <button type="button" key={pos} className={`tr4-pick tr4-pick-row ${on ? 'on' : ''}`} disabled={!!cur.injury}
                    onClick={() => setTarget(cur, nat ? '' : pos)} title={nat ? 'Mannschaftstraining auf der Stammposition' : `${POSITION_NAMES_DE[pos]} als Trainingsziel`}>
                    <span className="tr4-pick-t"><b>{POSITION_NAMES_DE[pos]}</b><span>{nat ? 'Stammposition' : TIER_DE[tier]}</span></span>
                    <Steps n={TIER_STEPS[tier]} of={4} className="tr4-k" />
                  </button>
                );
              })}
            </div>
            <div className="tr4-focus">
              <span className="tr4-sec">Schwerpunkt<InfoTip k="trainingSchwerpunkt" /></span>
              <Select className="tr4-sel" value={cur.development.tF ?? ''} onChange={(v) => setFocus(cur, v)}>
                <option value="">Kein Schwerpunkt</option>
                {focusKeys(cur).map((k) => <option key={k} value={k}>{attrLabel(k)} ({Math.round(cur.attributes[k] ?? 0)})</option>)}
              </Select>
            </div>
            <div className="tr4-note"><span>{`Training allein bringt die Vertrautheit bis ${TRAIN_CAP} („gut“), den Rest holt sich der Spieler mit Einsätzen.`}</span>{' '}
              {training.length > 0 && <span>{training.length === 1 ? 'Ein Spieler lernt gerade eine Zusatzposition.' : `${training.length} Spieler lernen gerade eine Zusatzposition.`}</span>}</div>
            <div className="tr4-btnrow">
              <button type="button" className="b3 b3-xl" disabled={!cur.positionSkill?.train} onClick={() => setTarget(cur, '')}><Icon name="close" size={18} />Ziel beenden</button>
              <button type="button" className="b3 b3-xl" disabled={!training.length} onClick={stopAll}>Alle Ziele beenden</button>
            </div>
          </>
        )}
      </DashBox>
      {profile && g.players[profile] && <PlayerModal player={g.players[profile]} club={g.clubs[g.managedClubId]} squad={all} today={today} season={g.season} onClose={() => { setProfile(null); refresh(); }} />}
    </DashPage>
  );
}

function PlayerStage({ g, p, year, progress, onProfile }: { g: Game; p: Player; year: number; progress: number; onProfile: () => void }) {
  const t = p.positionSkill?.train ?? null;
  const focus = [...trainingTargets(g, p)].slice(0, 4).map((k) => attrLabel(k));
  const text = p.injury ? `Verletzt, noch ${p.injury.daysRemaining} Tage – trainiert nicht, nur Reha.`
    : t ? `Lernt die Position ${POSITION_NAMES_DE[t]}. Training allein bringt die Vertrautheit bis „gut“, den Rest holt er sich in Spielen auf der Position.`
      : null;
  return (
    <PhotoStage src={photoFor(year, { press: ['training'] }, `tr-player|${p.id}`)} pos="center 30%">
      <div className="tr4-pstage">
        <span className="tr4-pface" onClick={onProfile} title="Spielerprofil öffnen"><FaceThumb p={p} size={190} /></span>
        <div className="tr4-pstage-t">
          <span className="pk-cap">{POSITION_NAMES_DE[p.naturalPosition]}</span>
          <span className="pk-title" translate="no">{p.fullName}</span>
          <div className="pk-figs">
            <PhotoFigure label="Stärke" value={Math.round(p.overall)} />
            <PhotoFigure label="Alter" value={p.age} />
            <PhotoFigure label="Ziel" value={t ? POSITION_NAMES_DE[t] : 'Team'} sub={t ? `Fortschritt ${progress} / 5` : 'Wochenplan'} />
          </div>
        </div>
      </div>
      <span className="pk-sub">{text ?? <><span>Trainiert nach dem Wochenplan.</span>{focus.length > 0 && <> <span>{`Diese Woche fördert das Training vor allem ${focus.join(', ')}.`}</span></>}</>}</span>
    </PhotoStage>
  );
}
