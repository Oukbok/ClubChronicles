// =============================================================================
// Training › Trainingsplan › Individuelle Spieler › Box „Trainingsziel“ (Wunsch Pascal
// 13.12.2026, Mockup training-mockups/runde3/trainingsziel 01 + 02): Reiter „Position“ =
// Spielfeld der Aufstellung um 90° gedreht mit jeder Feldposition, der Torwart getrennt
// daneben; Reiter „Fähigkeit“ = Schwerpunkt-Wert, gruppiert. Position (positionSkill.train)
// und Fähigkeit (development.tF) sind zwei getrennte Ziele und lassen sich kombinieren.
// Ein Klick wählt nur aus (gestrichelt), erst „Ziel trainieren“ startet das Ziel (Wunsch Pascal 13.12.2026).
// =============================================================================
import { useState, type CSSProperties } from 'react';
import Icon from '../../../components/Icon';
import PitchSVG from '../../../components/lineup/PitchSVG';
import { attrLabel } from '../../../data/attrNames';
import { focusGroups } from '../../../engine/attrTraining';
import { POSITION_NAMES_DE } from '../../../engine/positions';
import { skillOf, skillTier, TIER_DE, TRAIN_CAP, type SkillTier } from '../../../engine/positionSkill';
import type { AttributeKey, Player, Position } from '../../../types';
import { InfoTip } from '../../../ui/InfoTip';
import { Steps } from '../trainingKit';

const TIER_STEPS: Record<SkillTier, number> = { natural: 4, good: 3, ok: 2, emergency: 1, none: 0 };
/** Lage auf dem gedrehten Feld: x = Länge (eigenes Tor links), y = Breite (links oben). */
const XY: [Position, number, number][] = [
  ['LIB', 9, 50], ['IV', 22, 50], ['LV', 26, 16], ['RV', 26, 84],
  ['DM', 37, 50], ['ZM', 51, 50], ['LM', 53, 16], ['RM', 53, 84],
  ['OM', 65, 50], ['LA', 79, 16], ['RA', 79, 84], ['HS', 79, 34], ['MS', 91, 50],
];
// Feld 105 × 68 m quer in einer Fläche mit Seitenverhältnis 2:1 → Breite gestreckt wie in der Aufstellung.
const STRETCH = (105 / 68) / 2;

type Tab = 'pos' | 'skill';
let lastTab: Tab = 'pos';

export function TargetBox({ p, trainingCount, onPos, onFocus, onStopAll }: {
  p: Player; trainingCount: number;
  onPos: (pos: Position | '') => void; onFocus: (k: AttributeKey | '') => void; onStopAll: () => void;
}) {
  const [tab, setTabState] = useState<Tab>(lastTab);
  const setTab = (t: Tab) => { lastTab = t; setTabState(t); };
  const train = p.positionSkill?.train;
  const focus = p.development.tF;
  // Auswahl vor dem Bestätigen; Box wird je Spieler neu angelegt (key in PlayersTab).
  const [pickPos, setPickPos] = useState<Position>(train ?? p.naturalPosition);
  const [pickSk, setPickSk] = useState<AttributeKey | undefined>(focus);
  const chip = (pos: Position) => {
    const nat = pos === p.naturalPosition;
    const tier = skillTier(skillOf(p, pos));
    const on = nat ? !train : train === pos;
    const pick = pickPos === pos && !on;
    return (
      <button type="button" key={pos} className={`tz-chip ${on ? 'on' : ''} ${pick ? 'pick' : ''} ${nat ? 'nat' : ''}`} disabled={!!p.injury}
        title={`${POSITION_NAMES_DE[pos]} · ${nat ? 'Stammposition' : TIER_DE[tier]}`} onClick={() => setPickPos(pos)}>
        <b>{pos}</b><Steps n={TIER_STEPS[tier]} of={4} className="tz-k" />
      </button>
    );
  };
  const cur = pickPos;
  const posIsCur = (train ?? p.naturalPosition) === pickPos;
  const skIsCur = !pickSk || pickSk === focus;
  const start = () => (tab === 'pos' ? onPos(pickPos === p.naturalPosition ? '' : pickPos) : pickSk && onFocus(pickSk));
  const curTier = skillTier(skillOf(p, cur));

  return (
    <div className="tz-body">
      <div className="tr4-tabs tz-tabs">
        <button type="button" className={`tr4-tab ${tab === 'pos' ? 'on' : ''}`} onClick={() => setTab('pos')}>Position</button>
        <button type="button" className={`tr4-tab ${tab === 'skill' ? 'on' : ''}`} onClick={() => setTab('skill')}>Fähigkeit</button>
        <span className="tz-cur">
          <span>Position:</span> <b>{train ? POSITION_NAMES_DE[train] : 'Stammposition'}</b> · <span>Fähigkeit:</span> <b>{focus ? attrLabel(focus) : 'keine'}</b>
        </span>
      </div>

      {tab === 'pos' ? (
        <div className="tz-pitchrow">
          <div className="tz-gk"><span className="tr4-sec">Torwart</span>{chip('TW')}</div>
          <div className="tz-pitch">
            <div className="tz-rot"><PitchSVG stretch={STRETCH} /></div>
            {XY.map(([pos, x, y]) => <span key={pos} className="tz-at" style={{ left: `${x}%`, top: `${y}%` } as CSSProperties}>{chip(pos)}</span>)}
          </div>
        </div>
      ) : (
        <div className="tz-skills">
          {focusGroups(p).map((grp) => (
            <div key={grp.id}>
              <span className="tr4-sec">{grp.label}</span>
              {grp.keys.map((k) => (
                <button type="button" key={k} className={`tz-sk ${focus === k ? 'on' : ''} ${pickSk === k && focus !== k ? 'pick' : ''}`} onClick={() => setPickSk(k)}>
                  <span>{attrLabel(k)}</span><b>{Math.round(p.attributes[k] ?? 0)}</b>
                </button>
              ))}
            </div>
          ))}
        </div>
      )}

      <div className="tr4-note tz-info">
        {tab === 'pos'
          ? <><b>{POSITION_NAMES_DE[cur]}</b> <Steps n={TIER_STEPS[curTier]} of={4} className="tz-k" /> <span>{cur === p.naturalPosition ? 'Stammposition – Mannschaftstraining nach dem Wochenplan.' : `Training allein bringt die Vertrautheit bis ${TRAIN_CAP} („gut“), den Rest holt sich der Spieler mit Einsätzen.`}</span> <InfoTip k="positionstraining" /></>
          : <><span>{pickSk ? '' : 'Wähle einen Wert.'}</span>{pickSk && <b>{attrLabel(pickSk)}</b>} <span>Der gewählte Wert steigt deutlich schneller, alle übrigen zusammen um genau so viel langsamer.</span> <InfoTip k="trainingSchwerpunkt" /></>}
        {trainingCount > 0 && tab === 'pos' && <> <span>{trainingCount === 1 ? 'Ein Spieler lernt gerade eine Zusatzposition.' : `${trainingCount} Spieler lernen gerade eine Zusatzposition.`}</span></>}
      </div>
      <div className="tr4-btnrow tz-btns">
        <button type="button" className="b3 b3-xl b3-primary" disabled={!!p.injury || (tab === 'pos' ? posIsCur : skIsCur)} onClick={start}><Icon name="check" size={18} />Ziel trainieren</button>
        <button type="button" className="b3 b3-xl" disabled={tab === 'pos' ? !train : !focus} onClick={() => { if (tab === 'pos') { setPickPos(p.naturalPosition); onPos(''); } else { setPickSk(undefined); onFocus(''); } }}><Icon name="close" size={18} />Ziel beenden</button>
        {tab === 'pos' && <button type="button" className="b3 b3-xl" disabled={!trainingCount} onClick={onStopAll}>Alle Ziele beenden</button>}
      </div>
    </div>
  );
}
