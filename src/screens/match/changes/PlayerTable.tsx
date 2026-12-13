// =============================================================================
// Wechsel-Bildschirm, Reiter „Aufstellung“ links: Spielerliste Startelf + Bank
// genau wie Aufstellung › Kaderliste im Menü (Wunsch Pascal 12/2026): Pos. · Spieler (Gesicht, Name,
// darunter Rückennummer + Stammposition) · Eig. · Frische (Kraft) · Fitness · Moral · Note · Stärke.
// Klick wählt einen Spieler, zweiter Klick tauscht (Wechsel oder Positionstausch);
// Zeilen lassen sich auch ziehen – auf eine andere Zeile, einen Slot oder Bankspieler.
// =============================================================================
import { LeaderName } from '../../../components/player/LeaderMark';
import { FitnessIcon, FreshnessIcon, MoraleIcon, fitness100, playerMorale100 } from '../../../components/status';
import Icon from '../../../components/Icon';
import { grade } from '../../../engine/match/finish';
import type { MatchSim } from '../../../engine/match/sim';
import { onPitch } from '../../../engine/match/state';
import type { MPlayer, Side } from '../../../engine/match/types';
import { vColor } from '../../../ui/format';
import { fmtGrade, gradeCls, gradeEarly } from '../board/LineupBoard';
import { draftPlayers, draftStrength, playerSlot, type Draft } from './draft';
import { PosTag } from '../../../components/PosBadge';
import FaceThumb from '../../../components/FaceThumb';
import { POSITION_NAMES_DE, positionSuitability, suitabilityColor } from '../../../engine/positions';
import { PlayerInfoButton } from '../../../components/playerCard/PlayerCardFloat';
import type { Position } from '../../../types';
import type { PointerEvent as RPE } from 'react';
import type { DndState } from '../useDnd';
import { fitProps, listFit } from '../../../components/lineup/FitGlow';
import { CaptainMark } from '../../../components/lineup/CaptainMark';

export function PlayerTable({ sim, side, d, sel, drag, down, onPick, onPlayer }: {
  sim: MatchSim; side: Side; d: Draft; sel: string | null; drag: DndState; down: (e: RPE, key: string) => void;
  onPick: (id: string) => void; onPlayer: (id: string) => void;
}) {
  const { field, benchList } = draftPlayers(sim, side, d);
  const nowOn = new Set(onPitch(sim.team(side)).map((m) => m.id));
  const early = gradeEarly(sim);
  const t = sim.team(side);
  // Vom Feld gezogen: Bankzeilen leuchten nach Eignung für dessen Position, wie die Bankkarten (FitGlow, Wunsch Pascal).
  const dragged = drag?.key ? t.players.find((x) => x.id === drag.key) : undefined;
  const srcPos = dragged ? d.slots.find((s) => d.map[s.id] === dragged.id)?.position : undefined;
  const row = (m: MPlayer, onField: boolean) => {
    const sid = playerSlot(d, m.id);
    const pos = sid ? d.slots.find((s) => s.id === sid)?.position ?? m.pos : null;
    const tag = onField && !nowOn.has(m.id) ? 'rein' : !onField && nowOn.has(m.id) ? 'raus' : null;
    const st = onField ? draftStrength(sim, side, d, m.id) : Math.round(m.p.overall);
    const playing = nowOn.has(m.id) || m.minuteIn > 0;
    const slotPos = (onField && pos ? pos : m.p.naturalPosition) as Position;
    const glow = listFit(srcPos, m.p, onField);
    const suit = glow ?? positionSuitability(m.p, slotPos);
    const fp = fitProps(glow);
    return (
      <tr key={m.id} className={`lu-row tm-cs-row ${onField ? 'field' : 'bench'} ${sel === m.id ? 'sel' : ''} ${tag ?? ''} ${drag?.over === m.id ? 'over' : ''} ${drag?.key === m.id ? 'dragging' : ''} ${m.injured ? 'out' : ''} ${fp.cls}`}
        style={fp.style} data-dnd={m.id} data-pid={m.id} onPointerDown={(e) => down(e, m.id)} tabIndex={0} onClick={() => onPick(m.id)} onKeyDown={(e) => { if (e.key === 'Enter') onPick(m.id); }}>
        <td className="lu-c-pos"><PosTag pos={slotPos} className={onField ? undefined : 'lu-pos-dim'} /></td>
        <td className="pl-c-player">
          <span className="pl-player">
            <span className="pl-face"><FaceThumb p={m.p} size={136 / 3} /></span>
            <span className="pl-who">
              <span className="pl-name">
                <PlayerInfoButton p={m.p} />
                <button type="button" className="tm-plink tm-name pl-pname" onClick={(e) => { e.stopPropagation(); onPlayer(m.id); }}><LeaderName p={m.p}>{m.p.fullName}</LeaderName></button>
                {t.captainId === m.id && <CaptainMark />}
                {tag && <span className={`tm-tag ${tag}`}>{tag}</span>}
                {m.injured && <span className="lu-flag neg">verletzt</span>}
                {m.yellow > 0 && <i className="ms-card y" />}
              </span>
              <span className="pl-sub">{m.p.shirtNumber ? <span className="lu-nr">{m.p.shirtNumber}</span> : null}{POSITION_NAMES_DE[m.p.naturalPosition] ?? m.p.naturalPosition}</span>
            </span>
          </span>
        </td>
        <td className="ctr"><span className="lu-suit" style={{ borderColor: suitabilityColor(suit) }}>{suit}</span></td>
        <td className="ctr"><FreshnessIcon kind="kraft" value={Math.round(m.energy)} size={20} /></td>
        <td className="ctr"><FitnessIcon value={fitness100(m.p)} size={20} /></td>
        <td className="ctr"><MoraleIcon value={playerMorale100(m.p)} size={20} /></td>
        <td className="ctr mk-num">{early || !playing ? '–' : <span className={`ms-grade ${gradeCls(grade(sim, m))}`}>{fmtGrade(grade(sim, m))}</span>}</td>
        <td className="ctr mk-num"><b className="mk-ov" style={{ color: vColor(st) }}>{st}</b></td>
      </tr>
    );
  };
  // Spalten und Abschnitte genau wie Aufstellung › Kaderliste (components/lineup/SquadList.tsx, Wunsch
  // Pascal): Frische = Kraft im Spiel, Note = Note in diesem Spiel; keine Reserve (im Spiel nicht wählbar).
  const COLS: [string, string, string, string?][] = [
    ['Pos.', 'Position im Spiel (Bank: Stammposition)', 'pl-w-slot'],
    ['Spieler', 'Name (darunter Rückennummer und Stammposition)', 'pl-w-player'],
    ['Eig.', 'Eignung auf der Position', 'pl-w-suit', 'ctr'],
    ['Frische', 'Kraft in diesem Spiel', 'pl-w-icon-s', 'ctr'],
    ['Fitness', 'Fitness (Grundkondition)', 'pl-w-icon-s', 'ctr'],
    ['Moral', 'Moral', 'pl-w-icon-s', 'ctr'],
    ['Note', 'Note in diesem Spiel', 'pl-w-note', 'ctr'],
    ['Stärke', 'Stärke auf der Position', 'pl-w-ov', 'ctr'],
  ];
  const sec = (title: string, n: string) => <tr className="lu-sec-head"><td colSpan={COLS.length}><span>{title}</span><span className="lu-sec-n">{n}</span></td></tr>;
  return (
    <div className="mk pl own lu-pl tm-pl">
      <div className="mk-scroll lu-list tm-cs-list">
        <table className="dtable mk-table pl-table">
          <thead><tr>{COLS.map(([label, title, w, cls]) => <th key={label} title={title} className={`${w} ${cls ?? ''}`} data-flex={w === 'pl-w-player' ? '' : undefined}>{label}</th>)}</tr></thead>
          <tbody className="lu-sec lu-sec-xi">{sec('Startelf', `${field.length}/11`)}{field.map((m) => row(m, true))}</tbody>
          <tbody className="lu-sec lu-sec-bench">{sec('Ersatzbank', `${benchList.length}`)}{benchList.map((m) => row(m, false))}</tbody>
        </table>
      </div>
    </div>
  );
}
