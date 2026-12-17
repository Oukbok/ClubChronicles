// =============================================================================
// GESTALTUNG im Stadion-Planer (Wunsch Pascal 17.12.2026): Sitzfarbe je Tribüne
// und Schriftzug in den Sitzen von Haupt- und Gegentribüne. Wirkt sofort und
// kostet nichts (Stadium.look, rein optisch); das 3D-Modell zeigt es gleich.
// Ohne eigene Wahl gilt die Voreinstellung aus dem Datensatz (Editor › Vereine
// › Stadion). Regeln und Farben: engine/stadiumLook.ts. CSS `.plk-*` in 28-plan-tiles.css.
// =============================================================================
import { useState } from 'react';
import { LOOK_SIDES, SEAT_COLORS, TEXT_MAX, TEXT_SIDES, cleanText, seatHex, stadiumLookOf, textBlocked } from '../../../engine/stadiumLook';
import { homeCountryOf, type Game } from '../../../game/state';
import type { BlockSide, StadiumBlock, StadiumLook } from '../../../types';
import Seg from '../../../ui/Seg';
import { InfoTip } from '../../../ui/InfoTip';

type SideSel = BlockSide | 'all';

/** Farbkacheln: Farbfeld mit Namen (Vereinsfarben zuerst). */
function Colors({ value, colors, onPick, label }: { value: string; colors: { primary: string; secondary: string }; onPick: (id: string) => void; label: string }) {
  return (
    <div className="plk-colors" role="radiogroup" aria-label={label}>
      {SEAT_COLORS.map((c) => (
        <button key={c.id} type="button" role="radio" aria-checked={value === c.id} className={`plk-color ${value === c.id ? 'on' : ''}`} data-color={c.id} onClick={() => onPick(c.id)}>
          <span className="plk-swatch" style={{ background: seatHex(c.id, colors) }} />
          <span className="plk-name">{c.name}</span>
        </button>
      ))}
    </div>
  );
}

export function PlanLook({ g, blocks, colors, onChange }: { g: Game; blocks: StadiumBlock[]; colors: { primary: string; secondary: string }; onChange: () => void }) {
  const club = g.clubs[g.managedClubId];
  const st = club.stadium;
  const look: StadiumLook = stadiumLookOf(st, homeCountryOf(g), club.id) ?? {};
  const [side, setSide] = useState<SideSel>('all');
  const [textSide, setTextSide] = useState<'main' | 'opposite'>('main');
  const save = (next: StadiumLook) => { st.look = next; onChange(); };
  const seats = look.seats ?? {};
  const shown = side === 'all' ? (LOOK_SIDES.every((s) => (seats[s.id] ?? 'club') === (seats.main ?? 'club')) ? seats.main ?? 'club' : '') : seats[side] ?? 'club';
  const pickSeat = (id: string) => {
    const next = { ...seats };
    for (const s of side === 'all' ? LOOK_SIDES.map((x) => x.id) : [side]) { if (id === 'club') delete next[s]; else next[s] = id; }
    save({ ...look, seats: next });
  };
  const txt = look.text?.[textSide];
  const blocked = textBlocked(blocks, textSide);
  const setText = (patch: Partial<{ text: string; color: string }>) => {
    const cur = { text: txt?.text ?? '', color: txt?.color ?? 'club2', ...patch };
    const text = { ...(look.text ?? {}) };
    // Farbe bleibt auch ohne Text gemerkt (erst Farbe, dann Text)
    if (cur.text || patch.color) text[textSide] = cur; else delete text[textSide];
    save({ ...look, text });
  };
  const clean = cleanText(txt?.text ?? '');
  return (
    <>
      <div className="spx-cat plk-cat">
        <div className="spx-cat-h"><span>Sitzfarben<InfoTip k="stadionSitzfarben" /></span><b>{side === 'all' ? 'Ganzes Stadion' : LOOK_SIDES.find((s) => s.id === side)?.name}</b></div>
        <Seg<SideSel> value={side} onChange={setSide} fill aria-label="Tribüne" options={[{ v: 'all', label: 'Alle' }, ...LOOK_SIDES.map((s) => ({ v: s.id as SideSel, label: s.short }))]} />
        <Colors value={shown} colors={colors} onPick={pickSeat} label="Sitzfarbe" />
        <small className="spx-note">VIP-Bereich und Logenplätze behalten ihre dunklen Polstersitze.</small>
      </div>
      <div className="spx-cat plk-cat">
        <div className="spx-cat-h"><span>Schriftzug<InfoTip k="stadionSchriftzug" /></span><b>{clean || 'kein Schriftzug'}</b></div>
        <Seg<'main' | 'opposite'> value={textSide} onChange={setTextSide} fill aria-label="Tribüne für den Schriftzug" options={TEXT_SIDES.map((s) => ({ v: s.id, label: s.name }))} />
        <div className="plk-text">
          <input className="plk-in" value={txt?.text ?? ''} maxLength={TEXT_MAX} placeholder="z. B. Vereinsname" aria-label="Schriftzug" translate="no"
            onChange={(e) => setText({ text: e.target.value })} />
          <button type="button" className="b3 plk-clear" disabled={!txt?.text} onClick={() => setText({ text: '' })}>Entfernen</button>
        </div>
        <small className="spx-note plk-why">{blocked ?? `Höchstens ${TEXT_MAX} Zeichen, im obersten Rang über die ganze Tribüne. Buchstaben ohne Akzent, Ziffern, Ä Ö Ü.`}</small>
        <Colors value={txt?.color ?? 'club2'} colors={colors} onPick={(id) => setText({ color: id })} label="Farbe des Schriftzugs" />
      </div>
    </>
  );
}
