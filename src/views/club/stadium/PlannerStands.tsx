// =============================================================================
// PLANER, Schritt „Tribünen“: fünf Zeilen (Haupttribüne, Gegengerade, Nord, Süd,
// Ecken). Eine Zeile ist offen und zeigt alles zu dieser Tribüne: eine Größe auf
// der Leiter (Minus/Plus), Platzart unten und oben, Platzangebot, Dach,
// VIP-Bereich, Logen, Stil. Jede Wahl gilt für die ganze Tribüne und ist sofort
// im Modell zu sehen. Regeln: engine/stadiumStands.ts.
// =============================================================================
import { ROOF_NAME, SEAT_NAME, blocksCapacity, loungesAvailable, sideBlocks, vipAvailable } from '../../../engine/stadiumBlocks';
import { CORNER_IDS, CORNER_NAME, SPACE_NAME, STAND_SIDES, type CornerState, type SpaceKind, type StandSide } from '../../../engine/stadiumRules';
import {
  LADDER, LADDER_MAX, STAND_LABEL, cornersState, seatChoices, setCornerRoof, setCornerSeat, setCorners, setStandLounges, setStandRoof, setStandSeat, setStandSpace,
  setStandStep, setStandStyle, setStandVip, standState, stepName, type StandKey, type VipLevel,
} from '../../../engine/stadiumStands';
import { EPOCH_NAME, STYLE_LINES, STYLE_TEXT, blockStyle, epochChoices, epochOf, epochYear, type StyleLine } from '../../../engine/stadiumStyles';
import type { RoofType, SeatType, Stadium, StadiumBlock } from '../../../types';

const n0 = (v: number) => Math.round(v).toLocaleString('de-DE');
const ROOFS: RoofType[] = ['none', 'partial', 'full'];
const SPACES: SpaceKind[] = ['tight', 'normal', 'wide'];
const SPACE_TEXT: Record<SpaceKind, string> = { tight: 'Mehr Plätze je Reihe, weniger Komfort.', normal: 'Übliche Platzbreite und Reihentiefe.', wide: 'Weniger Plätze je Reihe, mehr Komfort.' };
const SEAT_SHORT: Record<SeatType, string> = { steh: 'Stehplätze', bank: 'Bänke', schale: 'Schalensitze', komfort: 'Komfortsitze', business: 'Business' };
const VIP_NAME: Record<VipLevel, string> = { none: 'Kein', mid: 'Mittelblock', all: 'Ganze Tribüne' };

function Chips<T extends string>({ label, hint, value, options, name, onPick, disabled }: { label: string; hint?: string; value: T | null; options: T[]; name: (v: T) => string; onPick: (v: T) => void; disabled?: boolean }) {
  return (
    <div className={`pln-field ${disabled ? 'off' : ''}`}>
      <span className="pln-label">{label}</span>
      <div className="bc-chips" role="radiogroup" aria-label={label}>
        {options.map((o) => <button key={o} className={value === o ? 'on' : ''} disabled={disabled} aria-pressed={value === o} onClick={() => onPick(o)}>{name(o)}</button>)}
      </div>
      {hint && <small className="pln-hint">{hint}</small>}
    </div>
  );
}

export function PlannerStands({ design, current, stadium, year, isNew, open, setOpen, setDesign }: {
  design: StadiumBlock[]; current: StadiumBlock[]; stadium: Stadium; year: number; isNew: boolean;
  open: StandKey | null; setOpen: (k: StandKey | null) => void; setDesign: (b: StadiumBlock[]) => void;
}) {
  // Logen-Limit: beim Neubau das neue Baujahr, sonst das des Stadions
  const built = isNew ? year : stadium.built;
  const idsOf = (k: StandKey) => (k === 'corners' ? CORNER_IDS : sideBlocks(k));
  const changed = (k: StandKey) => !isNew && idsOf(k).some((id) => JSON.stringify(design.find((b) => b.id === id)) !== JSON.stringify(current.find((b) => b.id === id)));
  const capOf = (bl: StadiumBlock[], k: StandKey) => blocksCapacity(bl.filter((b) => idsOf(k).includes(b.id)));
  const reset = (k: StandKey) => setDesign(design.map((b) => (idsOf(k).includes(b.id) ? current.find((c) => c.id === b.id)! : b)));

  const styleFields = (k: StandKey) => {
    const first = design.find((b) => idsOf(k).includes(b.id) && b.tiers.length);
    if (!first) return null;
    const sy = blockStyle(first, isNew ? { built: year } : stadium);
    const cur = current.find((b) => b.id === first.id);
    const syCur = cur && cur.tiers.length ? blockStyle(cur, stadium) : null;
    const epochs = isNew ? [] : [...new Set([...epochChoices(stadium, year), ...(syCur ? [syCur.epoch] : [])])].sort((a, b) => a - b);
    return <>
      <Chips<StyleLine> label="Stil" value={sy.line} options={STYLE_LINES.map((l) => l.id)} name={(v) => STYLE_LINES.find((l) => l.id === v)!.name}
        onPick={(v) => setDesign(setStandStyle(design, k, v))} hint={STYLE_TEXT[sy.line][sy.epoch]} />
      {epochs.length > 1 && <Chips<string> label="Bauzeit des Stils" value={String(sy.epoch)} options={epochs.map(String)} name={(v) => `${EPOCH_NAME[Number(v)]}${Number(v) === epochOf(year) ? ' · aktuell' : ''}`}
        onPick={(v) => setDesign(setStandStyle(design, k, sy.line, syCur && Number(v) === syCur.epoch ? cur!.look : epochYear(Number(v), stadium, year)))} />}
    </>;
  };

  return (
    <div className="pln-stands">
      <p className="pln-intro">Wähle eine Tribüne aus der Liste oder klicke sie im Stadion an. Jede Einstellung gilt für die ganze Tribüne und ist sofort im Modell zu sehen.</p>
      {STAND_SIDES.map((side: StandSide) => {
        const s = standState(design, side, built);
        const d = capOf(design, side) - capOf(current, side);
        const isOpen = open === side;
        const set = (b: StadiumBlock[]) => setDesign(b);
        return (
          <section key={side} className={`pln-stand ${isOpen ? 'open' : ''} ${changed(side) ? 'changed' : ''}`} data-stand={side}>
            <button className="pln-stand-head" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : side)}>
              <b>{STAND_LABEL[side]}</b>
              <span>{s.rows.length ? `${stepName(s.step).split(' · ')[0]} · ${n0(s.capacity)} Plätze · ${ROOF_NAME[s.roof]}` : 'nicht gebaut'}</span>
              {!isNew && d !== 0 && <em className={d > 0 ? 'pos' : 'neg'}>{d > 0 ? '+' : '−'}{n0(Math.abs(d))}</em>}
              <i aria-hidden="true">{isOpen ? '−' : '+'}</i>
            </button>
            {isOpen && <div className="pln-stand-body">
              <div className="pln-field">
                <span className="pln-label">Größe</span>
                <div className="pln-size">
                  <button aria-label="Tribüne kleiner" disabled={s.step <= s.minStep} onClick={() => set(setStandStep(design, side, s.exact ? s.step - 1 : Math.min(s.step, LADDER_MAX), year))}>−</button>
                  <div className="pln-ladder" role="img" aria-label={`Stufe ${s.step} von ${LADDER_MAX}`}>
                    {LADDER.slice(1).map((l, i) => <i key={i} className={`${i < s.step ? 'on' : ''} ${l.length !== (LADDER[i]?.length ?? 0) ? 'first' : ''}`} />)}
                  </div>
                  <button aria-label="Tribüne größer" disabled={s.step >= LADDER_MAX && s.exact} onClick={() => set(setStandStep(design, side, s.exact ? s.step + 1 : Math.max(s.step, s.minStep), year))}>+</button>
                </div>
                <small className="pln-hint">{s.exact ? `Stufe ${s.step} von ${LADDER_MAX}: ${stepName(s.step)}.` : 'Eigener Zuschnitt aus früheren Umbauten. Minus oder Plus bringt die Tribüne auf die nächste feste Stufe.'} Ein weiterer Rang beginnt, wenn der Rang darunter voll ausgebaut ist.</small>
              </div>
              {s.rows.length > 0 && <>
                <Chips<SeatType> label={s.rows.length > 1 ? 'Plätze im Unterrang' : 'Plätze'} value={s.lower} options={seatChoices(year, 'lower', side, s.lower)} name={(v) => SEAT_SHORT[v]} onPick={(v) => set(setStandSeat(design, side, 'lower', v))} />
                {s.rows.length > 1 && <Chips<SeatType> label="Plätze in den Rängen darüber" value={s.upper} options={seatChoices(year, 'upper', side, s.upper)} name={(v) => SEAT_SHORT[v]} onPick={(v) => set(setStandSeat(design, side, 'upper', v))}
                  hint={s.upper === 'business' ? 'Business-Seats liegen im mittleren Rang; ein Rang darüber behält normale Sitze.' : undefined} />}
                <Chips<SpaceKind> label="Platzangebot" value={s.space} options={SPACES} name={(v) => SPACE_NAME[v]} onPick={(v) => set(setStandSpace(design, side, v))} hint={SPACE_TEXT[s.space]} />
                <Chips<RoofType> label="Dach" value={s.roof} options={ROOFS} name={(v) => ROOF_NAME[v]} onPick={(v) => set(setStandRoof(design, side, v))} />
                <Chips<VipLevel> label="VIP-Bereich" value={s.vip} options={side === 'main' || side === 'opposite' ? ['none', 'mid', 'all'] : ['none', 'all']} name={(v) => VIP_NAME[v]}
                  disabled={!vipAvailable(year) && s.vip === 'none'} hint={!vipAvailable(year) ? 'VIP-Bereiche gibt es ab 1980.' : 'Business-Plätze mit Bewirtung.'} onPick={(v) => set(setStandVip(design, side, v))} />
                <div className={`pln-field ${!loungesAvailable(year) || !s.canLounge ? 'off' : ''}`}>
                  <span className="pln-label">Logen</span>
                  <span className="bc-step">
                    <button disabled={s.lounges <= 0} onClick={() => set(setStandLounges(design, side, s.lounges - 1, built))} aria-label="Weniger Logen">−</button>
                    <b>{s.lounges}</b>
                    <button disabled={!loungesAvailable(year) || !s.canLounge || s.lounges >= s.maxLounges} onClick={() => set(setStandLounges(design, side, s.lounges + 1, built))} aria-label="Mehr Logen">+</button>
                  </span>
                  <small className="pln-hint">{!loungesAvailable(year) ? 'Logen gibt es ab 1985.' : !s.canLounge ? 'Logen brauchen einen zweiten Rang oder ein volles Dach.' : `Höchstens ${s.maxLounges} auf dieser Tribüne.`}</small>
                </div>
                {styleFields(side)}
              </>}
              {changed(side) && <button className="bc-mini pln-reset" onClick={() => reset(side)}>Diese Tribüne zurücksetzen</button>}
            </div>}
          </section>
        );
      })}
      {(() => {
        const c = cornersState(design);
        const d = capOf(design, 'corners') - capOf(current, 'corners');
        const isOpen = open === 'corners';
        return (
          <section className={`pln-stand ${isOpen ? 'open' : ''} ${changed('corners') ? 'changed' : ''}`} data-stand="corners">
            <button className="pln-stand-head" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : 'corners')}>
              <b>{STAND_LABEL.corners}</b>
              <span>{c.built ? `${c.state === 'mixed' ? 'unterschiedlich' : CORNER_NAME[c.state].toLowerCase()} · ${n0(c.capacity)} Plätze · ${ROOF_NAME[c.roof]}` : 'offen'}</span>
              {!isNew && d !== 0 && <em className={d > 0 ? 'pos' : 'neg'}>{d > 0 ? '+' : '−'}{n0(Math.abs(d))}</em>}
              <i aria-hidden="true">{isOpen ? '−' : '+'}</i>
            </button>
            {isOpen && <div className="pln-stand-body">
              <Chips<CornerState> label="Alle vier Ecken" value={c.state === 'mixed' ? null : c.state} options={['open', 'low', 'full']} name={(v) => CORNER_NAME[v]} onPick={(v) => setDesign(setCorners(design, v, year))}
                hint={c.state === 'mixed' ? 'Die Ecken sind heute unterschiedlich hoch. Eine Wahl bringt alle vier auf denselben Stand.' : c.state === 'open' ? 'Zwischen den Tribünen bleibt eine Lücke.' : c.state === 'low' ? 'So hoch wie die niedrigere der beiden Nachbartribünen.' : 'So hoch wie die höhere der beiden Nachbartribünen – das Stadion ist rundum geschlossen.'} />
              {c.built > 0 && <>
                <Chips<SeatType> label="Plätze" value={c.seat} options={seatChoices(year, 'corner', 'corners', c.seat)} name={(v) => SEAT_NAME[v]} onPick={(v) => setDesign(setCornerSeat(design, v))} />
                <Chips<RoofType> label="Dach" value={c.roof} options={ROOFS} name={(v) => ROOF_NAME[v]} onPick={(v) => setDesign(setCornerRoof(design, v))} />
                {styleFields('corners')}
              </>}
              {changed('corners') && <button className="bc-mini pln-reset" onClick={() => reset('corners')}>Ecken zurücksetzen</button>}
            </div>}
          </section>
        );
      })()}
    </div>
  );
}
