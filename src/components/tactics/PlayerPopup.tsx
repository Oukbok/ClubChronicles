// =============================================================================
// Taktik-Seite (Runde 4): Klick auf einen Spieler im Feld öffnet dieses Fenster mit dem
// großen Spielfeld (Einzeichnungen, Co-Trainer, Harmonie-Linien – tactics/TacticPitch.tsx)
// und rechts dem gewählten Spieler: Rolle, Einzelanweisungen, Harmonie. Inhalt wie bisher
// die Mitte und rechte Spalte der Seite; feste Größe, Inhalt scrollt innen.
// =============================================================================
import { useEffect, useMemo, useState } from 'react';
import type { Tactics } from '../../types';
import type { Game } from '../../game/state';
import type { Formation } from '../../data/formations';
import { lineupHarmony } from '../../game/harmonyGame';
import Seg from '../../ui/Seg';
import Icon from '../Icon';
import { HarmonyTab, type Neighbour } from './HarmonyTab';
import { PlayerInstrTab } from './PlayerInstrTab';
import { PlayerPanel, type PlayerTab } from './PlayerPanel';
import { TacticPitch, type FocusView, type Phase } from './TacticPitch';

export function PlayerPopup({ g, t, year, formation, slot, phase: phase0, focus, set, onClose }: {
  g: Game; t: Tactics; year: number; formation: Formation; slot: string; phase: Phase; focus: FocusView | null;
  set: (p: Partial<Tactics>) => void; onClose: () => void;
}) {
  const [sel, setSel] = useState(slot);
  const [tab, setTab] = useState<PlayerTab>('anweisungen');
  const [phase, setPhase] = useState<Phase>(phase0);
  const map = t.lineupMap ?? {};
  const today = g.calendar.currentDate;
  const xiKey = JSON.stringify([t.formation, t.slotLayout ?? null, map]);
  const harmony = useMemo(() => lineupHarmony(g, g.managedClubId, t), [xiKey, today]); // eslint-disable-line react-hooks/exhaustive-deps
  const selSlot = formation.slots.find((s) => s.id === sel);
  const selP = selSlot ? g.players[map[selSlot.id] ?? ''] : undefined;
  const neighbours: Neighbour[] = useMemo(() => {
    const out: Neighbour[] = [];
    for (const l of harmony.pairs) {
      const other = l.slotA === sel ? l.slotB : l.slotB === sel ? l.slotA : null;
      const s = other ? formation.slots.find((x) => x.id === other) : undefined;
      const p = s ? g.players[map[s.id] ?? ''] : undefined;
      if (s && p) out.push({ link: l, p, pos: s.position });
    }
    return out.sort((a, b) => b.link.value - a.link.value);
  }, [harmony, sel, formation]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopImmediatePropagation(); onClose(); } };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [onClose]);
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal modal-xl tpp-modal" role="dialog" aria-label="Spieler in der Taktik" onClick={(e) => e.stopPropagation()}>
        <div className="mx-head">
          <h2>{selP ? `${selP.firstName} ${selP.lastName}`.trim() : 'Spieler'}</h2>
          <span className="mx-sub">Rolle, Einzelanweisungen und Harmonie</span>
          <button type="button" className="modal-close" onClick={onClose} aria-label="Schließen"><Icon name="close" size={20} /></button>
        </div>
        <div className="mx-body tpp-body">
          <section className="tpp-pitch">
            <Seg<Phase> size="s" value={phase} onChange={setPhase} aria-label="Phase" options={[{ v: 'ball', label: 'Mit Ball' }, { v: 'gegen', label: 'Gegen den Ball' }]} />
            <div className="tax-mid tpp-field">
              <TacticPitch t={t} year={year} formation={formation} players={g.players} phase={phase} sel={sel} onSelect={setSel} pairs={harmony.pairs} focus={focus} />
            </div>
          </section>
          <PlayerPanel p={selP} pos={selSlot?.position} tab={tab} onTab={setTab}>
            {tab === 'anweisungen'
              ? (selSlot ? <PlayerInstrTab t={t} slotId={selSlot.id} pos={selSlot.position} year={year} set={set} /> : null)
              : <HarmonyTab me={selP} list={neighbours} boost={selP ? harmony.boosts[selP.id] : undefined} />}
          </PlayerPanel>
        </div>
      </div>
    </div>
  );
}
