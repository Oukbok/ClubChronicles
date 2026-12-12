// =============================================================================
// „Aufstellung“ im laufenden Spiel: eigene Elf (oder Gegner) als Tabelle mit
// Live-Note, Stärke, Energie, Fitness und Status; darunter die Bank mit
// den verbleibenden Wechseln. Eigene Elf: Ziehen &
// Ablegen (Wunsch Pascal) – Bankspieler auf Feldspieler = Wechsel, Feldspieler
// auf Feldspieler = Positionstausch; gilt sofort (wie „Bestätigen“).
// =============================================================================
import { LeaderName } from '../../../components/player/LeaderMark';
import { ovSpan } from '../../../game/knowledge';
import { shellGame } from '../../../game/playerPortraits';
import { EstValue } from '../../../components/EstValue';
import Icon from '../../../components/Icon';
import { FitnessIcon, FreshnessIcon, fitness100 } from '../../../components/status';
import { grade } from '../../../engine/match/finish';
import type { MatchSim } from '../../../engine/match/sim';
import { bench } from '../../../engine/match/state';
import type { MPlayer, Side } from '../../../engine/match/types';
import { vColor } from '../../../ui/format';
import { shortNamer } from '../names';
import { posGroupClass } from '../../../ui/positionBadges';
import { useState, type PointerEvent as RPE } from 'react';
import { DndGhost, useDnd, type DndState } from '../useDnd';
import { applyDraft, initialDraft, swap } from '../changes/draft';
import PlayerAvatar from '../../../components/PlayerAvatar';
import { fitProps } from '../../../components/lineup/FitGlow';
import { positionSuitability } from '../../../engine/positions';
import { gradeTone } from '../../../engine/gradeScale';

import { decSep } from '../../../i18n';
export const fmtGrade = (g: number) => g.toFixed(1).replace('.', decSep());
export const gradeCls = gradeTone;
/** Noten erst, wenn es etwas zu bewerten gibt. */
export const gradeEarly = (sim: MatchSim) => sim.period === 1 && sim.minute < 15;

export function LineupBoard({ sim, mySide, view, act, onPlayer }: {
  sim: MatchSim; mySide: Side; view: Side; act: (fn: () => unknown) => unknown; onPlayer: (id: string) => void;
}) {
  const mine = view === mySide;
  const t = sim.team(view);
  const field = t.players.filter((m) => m.onPitch);
  const gone = t.players.filter((m) => !m.onPitch && (m.started || m.minuteIn > 0));
  const benchList = bench(t);
  const nm = shortNamer(t.players.map((m) => m.p));
  const early = gradeEarly(sim);
  const closed = sim.finished || sim.phase === 'shootout';
  const avg = (f: (m: MPlayer) => number) => field.length ? field.reduce((s, m) => s + f(m), 0) / field.length : 0;
  const gAvg = avg((m) => grade(sim, m));
  const [note, setNote] = useState<string | null>(null);
  const canDrag = mine && !closed;
  const { drag, down } = useDnd((a, b) => {
    if (!canDrag) return;
    const d = initialDraft(sim, mySide);
    const err = swap(sim, mySide, d, a, b);
    if (err) { setNote(err); return; }
    const onF = (id: string) => field.some((m) => m.id === id);
    const [inn, out] = !onF(a) ? [a, b] : !onF(b) ? [b, a] : [null, null];
    act(() => applyDraft(sim, mySide, d));
    setNote(inn && out ? `Wechsel: ${sim.players[inn]?.lastName} kommt für ${sim.players[out]?.lastName}.` : 'Positionen getauscht.');
  });
  const dnd = canDrag ? { drag, down } : undefined;
  const ghost = drag ? sim.players[drag.key] : undefined;
  // Eignungs-Rahmen beim Ziehen (FitGlow, wie Aufstellung › Aufstellung): Feldzeilen nach Eignung des
  // gezogenen Spielers für ihre Position, Bankzeilen nach Eignung für die Position des vom Feld gezogenen.
  const dragged = drag ? t.players.find((x) => x.id === drag.key) : undefined;
  const srcPos = dragged?.onPitch ? dragged.pos : undefined;
  const fieldFit = (m: MPlayer) => dragged ? positionSuitability(dragged.p, m.pos) : null;
  const benchFit = (b: MPlayer) => srcPos ? positionSuitability(b.p, srcPos) : null;

  return (
    <div className="tm-lineup">
      <div className="tm-lt">
        <div className="tm-lt-row head">
          <span>Nr</span><span>Pos</span><span>Name</span><span>Note</span><span>Stä</span><span>Energie</span><span>Fit</span><span />
        </div>
        <div className="tm-lt-body">
          {field.map((m) => <Row key={m.id} sim={sim} m={m} name={nm(m.p)} early={early} onPlayer={onPlayer} dnd={dnd} fit={fieldFit(m)} />)}
          <div className="tm-lt-row avg">
            <span /><span /><span>Durchschnitt</span>
            <span>{early ? '–' : fmtGrade(gAvg)}</span>
            <span>{Math.round(avg((m) => m.base))}</span>
            <span>{Math.round(avg((m) => m.energy))}</span>
            <span>{Math.round(avg((m) => fitness100(m.p)))}</span><span />
          </div>
          <div className="tm-lt-sec">Ersatzspieler auf der Bank</div>
          {benchList.map((b) => {
            const bp = fitProps(benchFit(b));
            return (
              <div key={b.id} className={`tm-lt-row bench ${dnd ? 'dnd' : ''} ${drag?.over === b.id ? 'over' : ''} ${drag?.key === b.id ? 'dragging' : ''} ${bp.cls}`} style={bp.style}
                {...(dnd ? { 'data-dnd': b.id, onPointerDown: (e: RPE) => down(e, b.id) } : {})}>
                <span className="tm-nr">{b.p.shirtNumber || ''}</span>
                <span className={`tm-pos ${posGroupClass(b.p.naturalPosition)}`}>{b.p.naturalPosition}</span>
                <button type="button" className="tm-plink tm-name" onClick={() => onPlayer(b.id)}><LeaderName p={b.p}>{nm(b.p)}</LeaderName></button>
                <span className="tm-dim">–</span>
                {mine ? <span style={{ color: vColor(b.p.overall) }}>{b.p.overall}</span> : <EstValue s={ovSpan(b.p, shellGame())} />}
                <span><FreshnessIcon kind="kraft" value={Math.round(b.energy)} size={20} /></span>
                <span><FitnessIcon value={fitness100(b.p)} size={20} /></span>
                <span />
              </div>
            );
          })}
          {gone.map((m) => <Row key={m.id} sim={sim} m={m} name={nm(m.p)} early={early} onPlayer={onPlayer} dim />)}
          {!benchList.length && !gone.length && <div className="tm-ev-empty">Niemand mehr auf der Bank.</div>}
        </div>
      </div>
      {mine && (
        <div className="tm-lt-foot">
          <span>{closed ? 'Keine Wechsel mehr möglich' : `Verbleibende Wechsel: ${sim.subsLeft(t)}`}</span>
          <span className="tm-dim">{note ?? 'Bankspieler auf einen Feldspieler ziehen = Wechsel.'}</span>
        </div>
      )}
      <DndGhost drag={drag}>{ghost && <><PlayerAvatar player={ghost} club={t.club} size={54} /><span>{ghost.lastName}</span></>}</DndGhost>
    </div>
  );
}

function Row({ sim, m, name, early, dim, onPlayer, dnd, fit }: {
  sim: MatchSim; m: MPlayer; name: string; early: boolean; dim?: boolean; onPlayer: (id: string) => void;
  dnd?: { drag: DndState; down: (e: RPE, key: string) => void };
  /** Eignung des gezogenen Spielers für diese Position (nur beim Ziehen). */
  fit?: number | null;
}) {
  const fp = fitProps(fit);
  const g = grade(sim, m);
  const cap = sim.team(m.side).captainId === m.id;
  return (
    <div className={`tm-lt-row ${dim ? 'out' : ''} ${m.injured && m.onPitch ? 'hurt' : ''} ${dnd ? 'dnd' : ''} ${dnd?.drag?.over === m.id ? 'over' : ''} ${dnd?.drag?.key === m.id ? 'dragging' : ''} ${fp.cls}`} style={fp.style}
      {...(dnd ? { 'data-dnd': m.id, onPointerDown: (e: RPE) => dnd.down(e, m.id) } : {})}>
      <span className="tm-nr">{m.p.shirtNumber || ''}</span>
      <span className={`tm-pos ${posGroupClass(m.pos)}`}>{m.pos}</span>
      <span className="tm-namecell">
        <button type="button" className="tm-plink tm-name" onClick={() => onPlayer(m.id)}><LeaderName p={m.p}>{name}{cap ? ' (K)' : ''}</LeaderName></button>
        {m.goals > 0 && <span className="tm-tag goal"><Icon name="matchball" size={16} />{m.goals > 1 ? m.goals : ''}</span>}
        {!m.started && m.minuteIn > 0 && <span className="tm-tag">{m.minuteIn}.</span>}
        {dim && m.minuteOut != null && <span className="tm-tag">bis {m.minuteOut}.</span>}
      </span>
      <span className={early ? 'tm-dim' : `ms-grade ${gradeCls(g)}`}>{early ? '–' : fmtGrade(g)}</span>
      <span style={{ color: vColor(m.base) }}>{Math.round(m.base)}</span>
      <span>{dim ? '' : <FreshnessIcon kind="kraft" value={Math.round(m.energy)} size={20} />}</span>
      <span>{dim ? '' : <FitnessIcon value={fitness100(m.p)} size={20} />}</span>
      <span className="tm-status">
        {m.yellow > 0 && !m.yellowRed && !m.red && <i className="ms-card y" />}
        {(m.red > 0 || m.yellowRed > 0) && <i className="ms-card r" />}
        {m.injured && <Icon name="injury" size={18} />}
      </span>
    </div>
  );
}
