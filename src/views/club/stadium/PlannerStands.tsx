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
import { CycleTile, NumberField, StyleTile } from './PlanTiles';

const n0 = (v: number) => Math.round(v).toLocaleString('de-DE');
const ROOFS: RoofType[] = ['none', 'partial', 'full'];
const SPACES: SpaceKind[] = ['tight', 'normal', 'wide'];
const SPACE_SUB: Record<SpaceKind, string> = { tight: 'mehr Plätze, weniger Komfort', normal: 'übliche Breite', wide: 'mehr Komfort, weniger Plätze' };
const SEAT_SUB: Record<SeatType, string> = { steh: 'meiste Plätze, günstige Karten', bank: 'einfache Sitzbänke', schale: 'der übliche Sitzplatz', komfort: 'breiter, teurere Karten', business: 'mit Bewirtung' };
const ROOF_SUB: Record<RoofType, string> = { none: 'offen', partial: 'vordere Reihen im Regen', full: 'alle Plätze trocken' };
const VIP_SUB: Record<VipLevel, string> = { none: 'keine Business-Plätze', mid: 'Business mittig, mit Bewirtung', all: 'Business über die ganze Länge' };
const CORNER_SUB: Record<CornerState, string> = { open: 'Lücke zwischen den Tribünen', low: 'so hoch wie die niedrigere Nachbarin', full: 'so hoch wie die höhere, rundum zu' };
const upper = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
const SEAT_SHORT: Record<SeatType, string> = { steh: 'Stehplätze', bank: 'Bänke', schale: 'Schalensitze', komfort: 'Komfortsitze', business: 'Business' };
const VIP_NAME: Record<VipLevel, string> = { none: 'Kein', mid: 'Mittelblock', all: 'Ganze Tribüne' };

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
    if (!first) return { style: null, epoch: null };
    const sy = blockStyle(first, isNew ? { built: year } : stadium);
    const cur = current.find((b) => b.id === first.id);
    const syCur = cur && cur.tiers.length ? blockStyle(cur, stadium) : null;
    const epochs = isNew ? [] : [...new Set([...epochChoices(stadium, year), ...(syCur ? [syCur.epoch] : [])])].sort((a, b) => a - b);
    return {
      style: <StyleTile lines={STYLE_LINES.map((l) => l.id)} value={sy.line} name={(v) => STYLE_LINES.find((l) => l.id === v)!.name}
        sub={STYLE_TEXT[sy.line][sy.epoch]} onPick={(v) => setDesign(setStandStyle(design, k, v))} />,
      epoch: epochs.length > 1 ? <CycleTile<number> label="Bauzeit des Stils" value={sy.epoch} options={epochs} name={(v) => EPOCH_NAME[v]}
        sub={(v) => (v === epochOf(year) ? 'aktuelle Bauweise' : syCur && v === syCur.epoch ? 'wie heute gebaut' : 'Bauweise dieser Zeit')}
        onPick={(v) => setDesign(setStandStyle(design, k, sy.line, syCur && v === syCur.epoch ? cur!.look : epochYear(v, stadium, year)))} /> : null,
    };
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
            {isOpen && <div className="pln-stand-body pt-body">
              <div className="pt-field" data-label="Größe">
                <span className="pt-lab">Größe<em>{s.rows.length ? `${n0(s.capacity)} Plätze` : 'nicht gebaut'}</em></span>
                <div className="pt-size">
                  <button className="b3 b3-xl" aria-label="Tribüne kleiner" disabled={s.step <= s.minStep} onClick={() => set(setStandStep(design, side, s.exact ? s.step - 1 : Math.min(s.step, LADDER_MAX), year))}>−</button>
                  <div className="pln-ladder" role="img" aria-label={`Stufe ${s.step} von ${LADDER_MAX}`}>
                    {LADDER.slice(1).map((l, i) => <i key={i} className={`${i < s.step ? 'on' : ''} ${l.length !== (LADDER[i]?.length ?? 0) ? 'first' : ''}`} />)}
                  </div>
                  <button className="b3 b3-xl" aria-label="Tribüne größer" disabled={s.step >= LADDER_MAX && s.exact} onClick={() => set(setStandStep(design, side, s.exact ? s.step + 1 : Math.max(s.step, s.minStep), year))}>+</button>
                </div>
                <small className="pt-hint">{s.exact ? `Stufe ${s.step} von ${LADDER_MAX}: ${stepName(s.step)}.` : 'Eigener Zuschnitt aus früheren Umbauten. Minus oder Plus bringt die Tribüne auf die nächste feste Stufe.'} Ein weiterer Rang beginnt, wenn der Rang darunter voll ausgebaut ist.</small>
              </div>
              {s.rows.length > 0 && (() => {
                const sf = styleFields(side);
                const vipOpts: VipLevel[] = side === 'main' || side === 'opposite' ? ['none', 'mid', 'all'] : ['none', 'all'];
                const vipOff = !vipAvailable(year) && s.vip === 'none';
                const loungeOff = !loungesAvailable(year) || !s.canLounge;
                return <>
                  <div className="pt-tiles">
                    <CycleTile<SeatType> label={s.rows.length > 1 ? 'Plätze unten' : 'Plätze'} value={s.lower} options={seatChoices(year, 'lower', side, s.lower)} name={(v) => SEAT_SHORT[v]} sub={(v) => (v ? SEAT_SUB[v] : undefined)} onPick={(v) => set(setStandSeat(design, side, 'lower', v))} />
                    {s.rows.length > 1 && <CycleTile<SeatType> label="Plätze oben" value={s.upper} options={seatChoices(year, 'upper', side, s.upper)} name={(v) => SEAT_SHORT[v]}
                      sub={(v) => (v === 'business' ? 'mittlerer Rang, darüber Sitze' : v ? SEAT_SUB[v] : undefined)} onPick={(v) => set(setStandSeat(design, side, 'upper', v))} />}
                    <CycleTile<SpaceKind> label="Platzangebot" value={s.space} options={SPACES} name={(v) => SPACE_NAME[v]} sub={(v) => (v ? SPACE_SUB[v] : undefined)} onPick={(v) => set(setStandSpace(design, side, v))} />
                    <CycleTile<RoofType> label="Dach" value={s.roof} options={ROOFS} name={(v) => upper(ROOF_NAME[v])} sub={(v) => (v ? ROOF_SUB[v] : undefined)} onPick={(v) => set(setStandRoof(design, side, v))} />
                    <CycleTile<VipLevel> label="VIP-Bereich" value={s.vip} options={vipOpts} name={(v) => VIP_NAME[v]} disabled={vipOff}
                      sub={(v) => (!vipAvailable(year) ? 'VIP-Bereiche gibt es ab 1980' : v ? VIP_SUB[v] : undefined)} onPick={(v) => set(setStandVip(design, side, v))} />
                    {sf.epoch}
                  </div>
                  <NumberField label="Logen" value={s.lounges} max={loungeOff ? s.lounges : s.maxLounges} disabled={loungeOff} onSet={(n) => set(setStandLounges(design, side, n, built))}
                    hint={!loungesAvailable(year) ? 'Logen gibt es ab 1985.' : !s.canLounge ? 'Logen brauchen einen zweiten Rang oder ein volles Dach.' : `Zahl eintippen oder mit Minus/Plus ändern; „Max.“ setzt den Höchstwert. Höchstens ${s.maxLounges} auf dieser Tribüne.`} />
                  {sf.style}
                </>;
              })()}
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
            {isOpen && <div className="pln-stand-body pt-body">
              {(() => {
                const sf = styleFields('corners');
                return <>
                  <div className="pt-tiles">
                    <CycleTile<CornerState> label="Alle vier Ecken" wide value={c.state === 'mixed' ? null : c.state} options={['open', 'low', 'full']} name={(v) => CORNER_NAME[v]}
                      sub={(v) => (v ? CORNER_SUB[v] : 'heute unterschiedlich hoch, eine Wahl gleicht alle an')} onPick={(v) => setDesign(setCorners(design, v, year))} />
                    {c.built > 0 && <>
                      <CycleTile<SeatType> label="Plätze" value={c.seat} options={seatChoices(year, 'corner', 'corners', c.seat)} name={(v) => SEAT_NAME[v]} sub={(v) => (v ? SEAT_SUB[v] : undefined)} onPick={(v) => setDesign(setCornerSeat(design, v))} />
                      <CycleTile<RoofType> label="Dach" value={c.roof} options={ROOFS} name={(v) => upper(ROOF_NAME[v])} sub={(v) => (v ? ROOF_SUB[v] : undefined)} onPick={(v) => setDesign(setCornerRoof(design, v))} />
                      {sf.epoch}
                    </>}
                  </div>
                  {c.built > 0 && sf.style}
                </>;
              })()}
              {changed('corners') && <button className="bc-mini pln-reset" onClick={() => reset('corners')}>Ecken zurücksetzen</button>}
            </div>}
          </section>
        );
      })()}
    </div>
  );
}
