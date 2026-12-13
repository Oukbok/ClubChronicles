// =============================================================================
// Wechsel-Bildschirm rechts: „Spielsystem“ mit Formationswahl, Spielfeld mit
// Spielerkarten wie Aufstellung › Aufstellung (PitchBoard), Ersatzbank darunter. Ziehen per Zeiger (auch von/zur
// Spielerliste, useDnd): Spieler auf einen anderen Slot = Positionstausch,
// Bankspieler auf einen Slot = Wechsel. Klick ohne Ziehen wählt aus.
// =============================================================================
import { LeaderName } from '../../../components/player/LeaderMark';
import { useLayoutEffect, useMemo, useRef, useState, type PointerEvent as RPE } from 'react';
import type { DndState } from '../useDnd';
import FaceThumb from '../../../components/FaceThumb';
import type { Position } from '../../../types';
import PitchSVG from '../../../components/lineup/PitchSVG';
import { benchCols } from '../../../components/lineup/PitchBoard';
import { FitBadge, fitByPlayer, fitByPosition, fitProps } from '../../../components/lineup/FitGlow';
import { FORMATIONS } from '../../../data/formations';
import type { MatchSim } from '../../../engine/match/sim';
import { onPitch } from '../../../engine/match/state';
import type { MPlayer, Side } from '../../../engine/match/types';
import { vColor } from '../../../ui/format';
import { draftPlayers, draftStrength, type Draft } from './draft';
import { posGroupClass } from '../../../ui/positionBadges';
import Select from '../../../ui/Select';
import { CaptainMark } from '../../../components/lineup/CaptainMark';

/** Formationswahl (rechts in „System & Aufstellung“, wie im Menü). */
export function FormationPick({ sim, d, onFormation }: { sim: MatchSim; d: Draft; onFormation: (id: string) => void }) {
  const formations = FORMATIONS.filter((f) => !f.libero || sim.year < 2000 || f.id === d.formation);
  return (
    <span className="tm-sys-head">
      <Select className="lu-formation" value={d.formation} onChange={(v) => onFormation(v)} aria-label="Formation">
        {formations.map((f) => <option key={f.id} value={f.id}>{f.label}</option>)}
      </Select>
    </span>
  );
}

export function SystemPitch({ sim, side, d, sel, drag, down, onPick }: {
  sim: MatchSim; side: Side; d: Draft; sel: string | null;
  /** Gemeinsames Ziehen des Wechsel-Bildschirms (useDnd in ChangesScreen). */
  drag: DndState; down: (e: RPE, key: string) => void;
  onPick: (key: string) => void;
}) {
  const t = sim.team(side);
  const { benchList } = draftPlayers(sim, side, d);
  const nowOn = new Set(onPitch(t).map((m) => m.id));
  const fieldKeys = new Set(d.slots.map((s) => d.map[s.id] ?? `slot:${s.id}`));

  const card = (m: MPlayer, pos: Position, small: boolean, key: string) => {
    const st = small ? m.p.overall : draftStrength(sim, side, d, m.id);
    const tag = nowOn.has(m.id) ? (fieldKeys.has(key) ? '' : 'raus') : fieldKeys.has(key) ? 'rein' : '';
    return (
      <div className={`lu-card ${small ? 'sm' : ''} ${tag}`}>
        <div className="lu-card-top">
          <span className={`lu-card-pos ${posGroupClass(pos)}`}>{pos}</span>
          {t.captainId === m.id && <CaptainMark />}
          <span className="lu-card-suit" title="Stärke auf dieser Position" style={{ color: vColor(st) }}>{st}</span>
        </div>
        {!small && <FaceThumb p={m.p} size={40} className="lu-card-head" />}
        <div className="lu-card-name">{small && <FaceThumb p={m.p} size={16} className="lu-card-face" />}<LeaderName p={m.p}>{m.p.lastName}</LeaderName></div>
      </div>
    );
  };
  const benchSize = benchCols(Math.max(benchList.length, 1));
  // Eignungs-Rahmen beim Ziehen (gemeinsam mit Aufstellung › Aufstellung, FitGlow): Feld nach Eignung des
  // gezogenen Spielers, Bank nach Eignung für die Position des vom Feld gezogenen Spielers.
  const dragKey = drag?.key ?? null;
  const dragged = dragKey ? t.players.find((x) => x.id === dragKey) : undefined;
  const srcPos = dragged ? d.slots.find((s) => d.map[s.id] === dragged.id)?.position : undefined;
  const fieldFit = useMemo(() => dragged ? fitByPosition(dragged.p, d.slots.map((s) => s.position)) : null, [dragged, d.slots]);
  const benchFit = useMemo(() => srcPos ? fitByPlayer(benchList, srcPos) : null, [srcPos, benchList.map((m) => m.id).join()]); // eslint-disable-line react-hooks/exhaustive-deps

  // Breites Feld wie Aufstellung › Aufstellung (PitchBoard `wide`): Seitenverhältnis messen.
  const pitchRef = useRef<HTMLDivElement>(null);
  const [stretch, setStretch] = useState(1);
  useLayoutEffect(() => {
    const el = pitchRef.current;
    if (!el) return;
    const measure = () => { const w = el.clientWidth, h = el.clientHeight; if (w > 50 && h > 50) setStretch(Math.max(1, Math.min(1.6, (w / h) / (72 / 109)))); };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return (
    <div className="tm-sys">
      {/* Wunsch Pascal: gleicher Aufbau wie Aufstellung › Aufstellung – Feld mit Karten, Ersatzbank darunter. */}
      <div className="lu-board tm-sys-board">
        <div className="lu-pitch-area">
          <div className="lu-pitch wide" ref={pitchRef}>
            <div className="lu-field" data-dnd="pitch">
              <PitchSVG stretch={stretch} />
              {d.slots.map((s) => {
                const id = d.map[s.id];
                const m = id ? t.players.find((x) => x.id === id) : undefined;
                const key = id ?? `slot:${s.id}`;
                const f = fieldFit?.[s.position];
                const fp = fitProps(f);
                return (
                  <div key={s.id} className={`lu-slot tm-sys-slot ${s.position === 'TW' ? 'gk' : ''} ${sel === key ? 'sel' : ''} ${drag?.over === key ? 'over' : ''} ${drag && drag.key === key ? 'dragging' : ''} ${fp.cls}`}
                    style={{ left: `${s.x}%`, top: `${s.y}%`, ...fp.style }} data-dnd={key} onPointerDown={(e) => down(e, key)} onClick={() => onPick(key)}>
                    {m ? card(m, s.position, false, key)
                      : <div className="lu-card empty"><div className="lu-card-top"><span className={`lu-card-pos ${posGroupClass(s.position)}`}>{s.position}</span></div><div className="lu-card-name dim">frei</div></div>}
                    <FitBadge v={f} title={dragged ? `Eignung von ${dragged.p.lastName} auf ${s.position}` : undefined} />
                  </div>
                );
              })}
            </div>
          </div>
        </div>
        <div className={`lu-bench tm-sys-bench ${drag ? 'live' : ''} ${drag?.over === 'bench' && fieldKeys.has(drag.key) ? 'no' : ''}`} data-dnd="bench">
          <div className="lu-bench-head"><span>Ersatzbank</span><span className="lu-sec-n">{benchList.length}</span></div>
          <div className="lu-bench-row" style={{ gridTemplateColumns: `repeat(${benchSize}, minmax(0, 1fr))` }}>
            {benchList.map((m) => {
              const bf = benchFit?.[m.id];
              const bp = fitProps(bf);
              return (
                <div key={m.id} className={`lu-bslot tm-sys-b ${sel === m.id ? 'sel' : ''} ${drag?.over === m.id ? 'over' : ''} ${drag?.key === m.id ? 'dragging' : ''} ${bp.cls}`}
                  style={bp.style} data-dnd={m.id} onPointerDown={(e) => down(e, m.id)} onClick={() => onPick(m.id)}>
                  {card(m, m.p.naturalPosition, true, m.id)}
                  <FitBadge v={bf} title={srcPos ? `Eignung von ${m.p.lastName} auf ${srcPos}` : undefined} />
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
