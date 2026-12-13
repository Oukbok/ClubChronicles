// =============================================================================
// Taktik: „Gegenspieler im Fokus“ (gegen den Ball) – ein Spieler des Gegners wird
// besonders bewacht: Auswahl mit Gesicht, Position, Name und Stärke, darunter die Art
// (Eng decken / Hart angehen / Beides). Modell `OPP_FOCUS` in tactics/instructions.ts,
// Regeln engine/playerInstr.ts. Gleicher Baustein auf der Taktik-Seite (kommender
// Gegner) und im Wechsel-Bildschirm des Spiels (Gegner auf dem Platz).
// =============================================================================
import type { OppFocus, Player, Position } from '../../types';
import Select, { type SelectOption } from '../../ui/Select';
import FaceThumb from '../FaceThumb';
import { PosTag } from '../PosBadge';
import { OPP_FOCUS } from './instructions';
import { OptRow } from './OptRow';

export interface FocusCand { p: Player; pos: Position; group?: string }

const Line = ({ c }: { c: FocusCand }) => (
  <span className="tax-fo">
    <FaceThumb p={c.p} size={26} />
    <PosTag pos={c.pos} compact />
    <b>{c.p.lastName}</b>
    <span className="tax-fo-ov">{c.p.overall}</span>
  </span>
);

export function FocusPicker({ focus, cands, onChange, empty, keepShape }: {
  /** Gültiger Fokus (Spieler steht in `cands`) oder nichts. */
  focus: OppFocus | undefined; cands: readonly FocusCand[];
  onChange: (f: OppFocus | undefined) => void;
  /** Text, wenn es keinen Gegner gibt. */
  empty?: string;
  /** Ohne Gegner dieselbe Form behalten (Feld + gesperrte Knöpfe), damit nichts darunter verrutscht (Taktik-Übersicht). */
  keepShape?: boolean;
}) {
  const cur = focus && cands.some((c) => c.p.id === focus.playerId) ? focus : undefined;
  const mode = cur ? Math.max(0, OPP_FOCUS.modes.findIndex((m) => m.mode === cur.mode)) : -1;
  const options: SelectOption[] = [{ value: '', label: OPP_FOCUS.none.label, text: OPP_FOCUS.none.label }];
  let last: string | undefined;
  for (const c of cands) {
    const lock = OPP_FOCUS.lock(c.pos);
    options.push({ value: c.p.id, label: <Line c={c} />, text: c.p.lastName, disabled: !!lock, group: c.group !== last ? c.group : undefined });
    last = c.group;
  }
  const pick = (id: string) => onChange(id ? OPP_FOCUS.set(id, Math.max(0, mode)).oppFocus : undefined);
  return (
    <div className="tax-focus" data-instr="focus">
      <div className="tax-row-l" title={OPP_FOCUS.about}><span>{OPP_FOCUS.label}</span></div>
      {cands.length ? (
        <>
          <Select className="tax-focus-sel" value={cur?.playerId ?? ''} onChange={pick} options={options} aria-label={OPP_FOCUS.label} popWidth={420} listHeight={420} />
          <OptRow id="focus-mode" opts={OPP_FOCUS.modes.map((m) => ({ label: m.label, text: m.text, lock: cur ? null : 'Erst einen Gegenspieler wählen.' }))}
            value={mode} onPick={(i) => { if (cur) onChange(OPP_FOCUS.set(cur.playerId, i).oppFocus); }} />
        </>
      ) : keepShape ? (
        <>
          <div className="tax-focus-none tax-focus-ph">{empty ?? 'Kein Gegner angesetzt.'}</div>
          <OptRow id="focus-mode" opts={OPP_FOCUS.modes.map((m) => ({ label: m.label, text: m.text, lock: empty ?? 'Kein Gegner angesetzt.' }))}
            value={-1} onPick={() => {}} />
        </>
      ) : <div className="tax-focus-none">{empty ?? 'Kein Gegner angesetzt.'}</div>}
    </div>
  );
}
