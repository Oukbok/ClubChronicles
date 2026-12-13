// =============================================================================
// Fenster je Anweisung (Mockup runde4/09): links die Stufen als Karten (gesperrte mit
// Grund: Epoche oder Spielraum), Mitte die gewählte Stufe groß mit Symbol, Spielraum,
// Co-Trainer (+/−), Wirkung als Skala (grün = gut für dich, rot = schadet) und womit sie
// zusammenwirkt (samt Energieverlust in Worten), rechts das Feld mit der Wirkung. Unten die
// Kacheln der Gruppe zum Weiterschalten. Änderungen gelten erst mit „Übernehmen“.
// =============================================================================
import { useEffect, useMemo, useState } from 'react';
import type { Player, Tactics } from '../../types';
import { getFormation } from '../../data/formations';
import { lineupFacts, xiOfTactics } from '../../engine/lineupFacts';
import { defFormationOf } from '../../engine/defShape';
import { tacticLimits } from '../../engine/tacticEra';
import { SignBoxes } from '../../ui/StepBoxes';
import Icon from '../Icon';
import { PlusMinus } from './wizard/wizardShared';
import { INSTR_BY_KEY, instructionState, type InstrKey } from './instructions';
import { allowed, groupOf } from './InstrTiles';
import { ShapePitch, againstSpots, type Dot } from './ShapePitch';
import { EFFECTS, WORKS_WITH, effectGood, energyWord, instrAdvice, squadProfile } from './tacticInfo';
import { FIXED_KEYS, FREE_KEYS, type TacticBase } from './tacticBase';
import { TacticSymbol } from './TacticSymbol';

/** Feld mit der Wirkung der Anweisung: gegen den Ball die Form (Höhe aus Pressing/Linie), mit Ball die Form, breiter/höher je Wahl. */
function previewDots(t: Tactics, year: number, k: InstrKey): Dot[] {
  const f = getFormation(t.formation);
  if (INSTR_BY_KEY[k].section === 'gegen' || k === 'effort') {
    return againstSpots(t, year, f.slots).map((s) => ({ id: s.id, x: s.x, y: s.y, kind: 'with', pos: s.position }));
  }
  const st = instructionState(t, year);
  const spread = 1 + (st.width.i - 2) * 0.06, push = [5, 4, 0, -5, -9][st.style.i] ?? 0;
  return f.slots.map((s) => s.position === 'TW' ? { id: s.id, x: s.x, y: s.y, kind: 'with' as const, pos: s.position }
    : { id: s.id, x: Math.max(4, Math.min(96, 50 + (s.x - 50) * spread)), y: Math.max(8, s.y + push * (1 - s.y / 100)), kind: 'with' as const, pos: s.position });
}

export function InstrPopup({ t, year, players, base, k: k0, onApply, onClose }: {
  t: Tactics; year: number; players: Record<string, Player>; base: TacticBase | null; k: InstrKey;
  onApply: (p: Partial<Tactics>) => void; onClose: () => void;
}) {
  const [k, setK] = useState<InstrKey>(k0);
  const [draft, setDraft] = useState<Tactics>(() => ({ ...t }));
  const d = INSTR_BY_KEY[k];
  const a = allowed(k, draft, year, base);
  const profile = useMemo(() => squadProfile(xiOfTactics(t, players)), [t, players]);
  const adv = instrAdvice(k, a.i, profile);
  const loss = useMemo(() => lineupFacts(draft, players, year).energyLoss, [draft, players, year]);
  const xiCount = useMemo(() => xiOfTactics(t, players).length, [t, players]);
  const group = groupOf(k, draft, year);
  const okIdx = a.ok.map((ok, i) => (ok ? i : -1)).filter((i) => i >= 0);
  const room = !base ? 'Keine Grundidee: alles frei.' : FREE_KEYS.includes(k) ? 'Frei je Spiel.' : FIXED_KEYS.includes(k) ? `Fest bis zur nächsten neuen Taktik (${d.opts[a.i].label}).`
    : okIdx.length ? `${d.opts[okIdx[0]].label}${okIdx.length > 1 ? ` bis ${d.opts[okIdx[okIdx.length - 1]].label}` : ''}` : '–';
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopImmediatePropagation(); onClose(); } };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [onClose]);
  const pick = (i: number) => { if (a.ok[i]) setDraft((x) => ({ ...x, ...d.set(i) })); };
  const apply = () => {
    const patch: Partial<Tactics> = {};
    for (const key of Object.keys(draft) as (keyof Tactics)[]) if (draft[key] !== t[key]) (patch as Record<string, unknown>)[key] = draft[key];
    onApply(patch);
    onClose();
  };
  const st = instructionState(draft, year);
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal modal-xl tip-modal" role="dialog" aria-label={d.label} data-instr={k} onClick={(e) => e.stopPropagation()}>
        <div className="mx-head">
          <h2>{d.label}</h2>
          <span className="mx-sub">{d.section === 'ball' ? 'Mit Ball' : 'Gegen den Ball'} · {d.about}</span>
          <button type="button" className="modal-close" onClick={onClose} aria-label="Schließen"><Icon name="close" size={20} /></button>
        </div>
        <div className="mx-body tip-body">
          <div className="tip-opts sb-keep">
            {d.opts.map((o, i) => {
              const on = i === a.i;
              return (
                <button key={o.label} type="button" className={`tip-opt${on ? ' on' : ''}${a.ok[i] ? '' : ' locked'}`} data-opt={i} aria-pressed={on} aria-disabled={!a.ok[i] || undefined} onClick={() => pick(i)}>
                  <span className="hd"><span className={`twz-rad${on ? ' on' : ''}`} /><span className="nm">{o.label}</span><TacticSymbol k={k} lv={i} size={38} tone={d.opts.length} /></span>
                  <span className="tx">{o.text}</span>
                  {!a.ok[i] && <span className="lk"><Icon name="lockClosed" size={13} />{a.reason[i]}</span>}
                </button>
              );
            })}
          </div>
          <div className="tip-mid sb-keep">
            <div className="tip-top">
              <TacticSymbol k={k} lv={a.i} size={92} tone={d.opts.length} />
              <div><h3>{d.opts[a.i].label}</h3><p className="twz-txt">{d.opts[a.i].text}</p></div>
            </div>
            <div className="tip-room"><span>Spielraum deiner Grundidee</span><b>{room}</b></div>
            <div className="twz-sec">Co-Trainer</div>
            {adv.pro.length || adv.con.length ? <PlusMinus pro={adv.pro} con={adv.con} /> : <p className="twz-note">Nichts Besonderes – passt zu deiner Elf.</p>}
            <div className="twz-sec">Wirkung</div>
            <div className="tip-fx">
              {EFFECTS[k].map((e) => [<span key={`${e.label}l`}>{e.label}</span>, <SignBoxes key={`${e.label}v`} value={effectGood(e, a.i)} size="m" title={e.bad ? 'Rot = schadet dir' : 'Grün = hilft dir'} />])}
            </div>
            <div className="twz-sec">Wirkt zusammen mit</div>
            <div className="twz-kv tip-with">
              {WORKS_WITH[k].filter((x) => x !== 'cpress' || tacticLimits(draft, year).counterPress).map((x) => [<span key={`${x}l`}>{INSTR_BY_KEY[x].label}{INSTR_BY_KEY[x].section !== d.section ? (INSTR_BY_KEY[x].section === 'ball' ? ' (mit Ball)' : ' (gegen den Ball)') : ''}</span>, <b key={`${x}v`}>{INSTR_BY_KEY[x].opts[st[x].i].label}</b>])}
              {d.section === 'gegen' && <><span>Formation gegen den Ball</span><b>{defFormationOf(draft)?.label ?? 'wie mit Ball'}</b></>}
              <span>Energieverlust</span><b>{xiCount ? energyWord(loss) : '–'}</b>
            </div>
          </div>
          <div className="tip-pitch">
            <ShapePitch big dots={previewDots(draft, year, k)} />
          </div>
        </div>
        <div className="mx-foot tip-foot">
          <div className="tip-group">
            {group.map((x) => (
              <button key={x} type="button" className={`tip-g${x === k ? ' on' : ''}`} data-instr={x} onClick={() => setK(x)}>
                <TacticSymbol k={x} lv={st[x].i} size={34} tone={INSTR_BY_KEY[x].opts.length} />
                <span className="l">{INSTR_BY_KEY[x].label}</span>
                <span className="v">{INSTR_BY_KEY[x].opts[st[x].i].label}</span>
              </button>
            ))}
          </div>
          <button type="button" className="b3" onClick={onClose}>Abbrechen</button>
          <button type="button" className="b3 b3-primary" data-act="instr-apply" onClick={apply}>Übernehmen</button>
        </div>
      </div>
    </div>
  );
}
