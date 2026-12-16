// =============================================================================
// PLANER, Schritt „Tribünen“: oben der Grundriss zum Anklicken (StandPicker, Wahl
// Pascal 15.12.2026), darunter ein Kasten für alle gewählten Tribünen und Kurven
// zusammen, unten die Logen fürs ganze Stadion. Der Kasten zeigt: eine Größe auf
// der Leiter (Minus/Plus), Platzart unten und oben, Platzangebot, Dach,
// VIP-Bereich, Logen, Stil. Jede Wahl gilt für die ganze Tribüne und ist sofort
// im Modell zu sehen. Regeln: engine/stadiumStands.ts.
// =============================================================================
import { useEffect, useState, type ReactNode } from 'react';
import { StandSection, tierLabel } from './StandSection';
import { ROOF_NAME, SEAT_NAME, blocksCapacity, loungesAvailable, sideBlocks, vipAvailable } from '../../../engine/stadiumBlocks';
import { CORNER_IDS, CORNER_NAME, SPACE_NAME, STAND_SIDES, type CornerState, type SpaceKind, type StandSide } from '../../../engine/stadiumRules';
import {
  LADDER, LADDER_MAX, STAND_KEYS, STAND_LABEL, cornersState, seatChoices, setCornerRoof, setCornerSeat, setCornerTierSeat, setCorners, setStandLounges, setStandRoof, setStandSpace,
  resetStand, setStandStep, setStandStyle, setStandTierSeat, setStandVip, standState, stepName, type StandKey, type StandState, type VipLevel,
} from '../../../engine/stadiumStands';
import { EPOCH_NAME, STYLE_LINES, STYLE_TEXT, blockStyle, allEpochsUntil, epochOf, epochYear, styleLinesFor, type StyleLine } from '../../../engine/stadiumStyles';
import type { RoofType, SeatType, Stadium, StadiumBlock } from '../../../types';
import { CycleTile, NumberField, StyleTile } from './PlanTiles';
import { CornerArt, EpochChip, RoofArt, SeatArt, SpaceArt, VipArt } from './PlanArt';
import { StandPicker, type FanMark, type StandInfo } from './StandPicker';
import { STANDS } from '../../../data/seatingCatalog';
import { awayStands, homeStands, type FanStands } from '../../../engine/stadiumExtras';
import type { PickHow } from './standSelect';

/** Fankurve/Gästeblock je Platz im Ring (StandId-Reihenfolge = Ring-Reihenfolge, standSelect.RING). */
const fanMarks = (f: FanStands | undefined): FanMark[] => {
  const homes = homeStands(f), aways = awayStands(f);
  return STANDS.map((d) => (aways.includes(d.id) ? 'away' : homes.includes(d.id) ? 'home' : null));
};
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

export function PlannerStands({ design, current, stadium, year, isNew, sel, pick, selectAll, clearSel, setDesign, curveName, comfortOf }: {
  curveName?: string; comfortOf?: (blocks: StadiumBlock[]) => { score: number; built: number } | null; design: StadiumBlock[]; current: StadiumBlock[]; stadium: Stadium; year: number; isNew: boolean;
  sel: StandKey[]; pick: (k: StandKey, how: PickHow, pos: number) => void; selectAll: () => void; clearSel: () => void; setDesign: (b: StadiumBlock[]) => void;
}) {
  // Logen-Limit: beim Neubau das neue Baujahr, sonst das des Stadions
  const built = isNew ? year : stadium.built;
  const idsOf = (k: StandKey) => (k === 'corners' ? CORNER_IDS : sideBlocks(k));
  const changed = (k: StandKey) => !isNew && idsOf(k).some((id) => JSON.stringify(design.find((b) => b.id === id)) !== JSON.stringify(current.find((b) => b.id === id)));
  // Rang, der im Querschnitt angeklickt wurde (markiert seine Kachel)
  const [tierPick, setTierPick] = useState<number | null>(null);
  useEffect(() => setTierPick(null), [sel.join()]); // eslint-disable-line react-hooks/exhaustive-deps
  const capOf = (bl: StadiumBlock[], k: StandKey) => blocksCapacity(bl.filter((b) => idsOf(k).includes(b.id)));
  const reset = (k: StandKey) => setDesign(resetStand(design, current, k));

  const styleFields = (k: StandKey) => {
    const first = design.find((b) => idsOf(k).includes(b.id) && b.tiers.length);
    if (!first) return { style: null, epoch: null };
    const sy = blockStyle(first, isNew ? { built: year } : stadium);
    const cur = current.find((b) => b.id === first.id);
    const syCur = cur && cur.tiers.length ? blockStyle(cur, stadium) : null;
    const epochs = allEpochsUntil(year, syCur?.epoch);
    return {
      style: <StyleTile lines={styleLinesFor(sy.epoch, sy.line)} value={sy.line} name={(v) => STYLE_LINES.find((l) => l.id === v)!.name}
        sub={STYLE_TEXT[sy.line][sy.epoch]} epoch={sy.epoch} onPick={(v) => setDesign(setStandStyle(design, k, v))} />,
      epoch: epochs.length > 1 ? <CycleTile<number> label="Bauzeit des Stils" wide value={sy.epoch} options={epochs} name={(v) => EPOCH_NAME[v]} chip={(v) => <EpochChip name={EPOCH_NAME[v]} />}
        sub={(v) => (v === epochOf(year) ? 'aktuelle Bauweise' : syCur && v === syCur.epoch ? 'wie heute gebaut' : 'Bauweise dieser Zeit')}
        onPick={(v) => setDesign(setStandStyle(design, k, sy.line, syCur && v === syCur.epoch ? cur!.look : epochYear(v, stadium, year)))} /> : null,
    };
  };

  /** Einstellungen für eine oder mehrere Tribünen (Shift-Auswahl): ein Wert, wenn alle gleich sind, sonst „unterschiedlich“. */
  const standBody = (sides: StandSide[], withCorners = false) => {
    const states = sides.map((sd) => standState(design, sd, built));
    const same = <T,>(f: (s: StandState) => T): T | null => { const v = f(states[0]); return states.every((x) => JSON.stringify(f(x)) === JSON.stringify(v)) ? v : null; };
    const apply = (fn: (b: StadiumBlock[], sd: StandSide, s: StandState) => StadiumBlock[]) => sides.reduce((b, sd, i) => fn(b, sd, states[i]), design);
    const each = (fn: (b: StadiumBlock[], sd: StandSide, s: StandState) => StadiumBlock[]) => setDesign(apply(fn));
    const built0 = states.filter((x) => x.rows.length);
    const step = same((x) => x.step), exact = states.every((x) => x.exact);
    const multi = sides.length > 1;
    const capAll = states.reduce((a, x) => a + x.capacity, 0);
    const tiers = Math.max(0, ...states.map((x) => x.rows.length));
    const vipOpts: VipLevel[] = sides.every((sd) => sd === 'main' || sd === 'opposite') ? ['none', 'mid', 'all'] : ['none', 'all'];
    const vip = same((x) => x.vip);
    const vipOff = !vipAvailable(year) && (vip ?? 'none') === 'none';
    const lounges = states.reduce((a, x) => a + x.lounges, 0);
    const maxL = states.reduce((a, x) => a + (x.canLounge ? x.maxLounges : x.lounges), 0);
    const loungeOff = !loungesAvailable(year) || !states.some((x) => x.canLounge);
    const seatSide: StandKey = sides.every((sd) => sd === 'main' || sd === 'opposite') ? sides[0] : 'north';
    // Lounges auf mehrere Tribünen: Haupttribüne zuerst, je Tribüne bis zu ihrer Höchstzahl
    const setLounges = (n: number) => {
      let left = n;
      each((b, sd, x) => { const k = x.canLounge ? Math.min(left, x.maxLounges) : x.lounges; left -= k; return setStandLounges(b, sd, k, built); });
    };
    // Größe: mehrere gewählte Tribünen rasten auf dieselbe Stufe ein (Wunsch Pascal 15.12.2026). Sind sie gleich groß,
    // geht es für alle eine Stufe weiter; sonst bringt Plus alle auf die größte, Minus alle auf die kleinste.
    const sizeTo = (d: 1 | -1) => {
      if (!multi) {
        const x = states[0];
        if (d < 0) each((b, sd) => (x.step <= x.minStep ? b : setStandStep(b, sd, x.exact ? x.step - 1 : Math.min(x.step, LADDER_MAX), year)));
        else each((b, sd) => (x.step >= LADDER_MAX && x.exact ? b : setStandStep(b, sd, x.exact ? x.step + 1 : Math.max(x.step, x.minStep), year)));
        return;
      }
      const steps = states.map((x) => Math.min(x.step, LADDER_MAX));
      const lo = Math.min(...steps), hi = Math.max(...steps);
      const target = step != null && exact ? Math.max(0, Math.min(LADDER_MAX, step + d)) : d > 0 ? hi : lo;
      each((b, sd, x) => { const t = Math.max(target, x.minStep); return x.exact && x.step === t ? b : setStandStep(b, sd, t, year); });
    };
    const sf = !multi ? styleFields(sides[0]) : { style: null, epoch: null };
    const line = same((x) => { const f = design.find((b) => x.ids.includes(b.id) && b.tiers.length); return f ? blockStyle(f, isNew ? { built: year } : stadium).line : null; });
    const tiles: ReactNode[] = [];
    const seatsOf: (SeatType | null)[] = [];
    for (let i = 0; i < tiers; i++) {
      const has = states.filter((x) => x.rows.length > i);
      const v = has.every((x) => x.seats[i] === has[0].seats[i]) ? has[0].seats[i] : null;
      seatsOf.push(v);
      tiles.push(<CycleTile<SeatType> key={`t${i}`} label={tierLabel(i, tiers)} hl={tierPick === i} value={v} options={seatChoices(year, i === 0 ? 'lower' : 'upper', seatSide, v)} name={(x) => SEAT_SHORT[x]} art={(x) => <SeatArt seat={x} />}
        sub={(x) => (x ? SEAT_SUB[x] : undefined)} onPick={(x) => { const b = apply((d, sd) => setStandTierSeat(d, sd, i, x)); setDesign(withCorners ? setCornerTierSeat(b, i, x) : b); }} />);
    }
    tiles.push(<CycleTile<SpaceKind> key="space" label="Platzangebot" value={same((x) => x.space)} options={SPACES} name={(v) => SPACE_NAME[v]} art={(v) => <SpaceArt space={v} />} sub={(v) => (v ? SPACE_SUB[v] : undefined)} onPick={(v) => each((b, sd) => setStandSpace(b, sd, v))} />);
    tiles.push(<CycleTile<RoofType> key="roof" label="Dach" value={same((x) => x.roof)} options={ROOFS} name={(v) => upper(ROOF_NAME[v])} art={(v) => <RoofArt roof={v} />} sub={(v) => (v ? ROOF_SUB[v] : undefined)} onPick={(v) => { const b = apply((x, sd) => setStandRoof(x, sd, v)); setDesign(withCorners ? setCornerRoof(b, v) : b); }} />);
    tiles.push(<CycleTile<VipLevel> key="vip" label="VIP-Bereich" value={vip} options={vipOpts} name={(v) => VIP_NAME[v]} art={(v) => <VipArt vip={v} />} disabled={vipOff}
      sub={(v) => (!vipAvailable(year) ? 'VIP-Bereiche gibt es ab 1980' : v ? VIP_SUB[v] : undefined)} onPick={(v) => each((b, sd) => setStandVip(b, sd, v))} />);
    return (
      <div className="pln-stand-body pt-body">
        {built0.length > 0 && <StandSection title={multi ? sides.map((sd) => STAND_LABEL[sd]).join(' + ') : STAND_LABEL[sides[0]]}
          rows={states.reduce((a, x) => (x.rows.length > a.length ? x.rows : a), [] as number[])} seats={seatsOf} roof={same((x) => x.roof)} lounges={lounges} pick={tierPick}
          onPick={(i) => { setTierPick(i); requestAnimationFrame(() => document.querySelector(`.spl.pln .pt-tile[data-label="${tierLabel(i, tiers)}"]`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })); }} />}
        <div className="pt-field" data-label="Größe">
          <span className="pt-lab">Größe<em>{built0.length ? `${n0(capAll)} Plätze` : 'nicht gebaut'}</em></span>
          <div className="pt-size">
            <button className="b3 b3-xl" aria-label="Tribüne kleiner" disabled={states.every((x) => x.step <= x.minStep)} onClick={() => sizeTo(-1)}>−</button>
            <div className={`pln-ladder ${step == null ? 'mixed' : ''}`} role="img" aria-label={step == null ? 'unterschiedlich groß' : `Stufe ${step} von ${LADDER_MAX}`}>
              {LADDER.slice(1).map((l, i) => <i key={i} className={`${step != null && i < step ? 'on' : ''} ${l.length !== (LADDER[i]?.length ?? 0) ? 'first' : ''}`} />)}
            </div>
            <button className="b3 b3-xl" aria-label="Tribüne größer" disabled={states.every((x) => x.step >= LADDER_MAX && x.exact)} onClick={() => sizeTo(1)}>+</button>
          </div>
          <small className="pt-hint">{step == null ? 'Die gewählten Tribünen sind unterschiedlich groß. Plus bringt alle auf die Größe der größten, Minus auf die der kleinsten.' : exact ? `Stufe ${step} von ${LADDER_MAX}: ${stepName(step)}.` : 'Eigener Zuschnitt aus früheren Umbauten. Minus oder Plus bringt die Tribüne auf die nächste feste Stufe.'} Ein weiterer Rang beginnt, wenn der Rang darunter voll ausgebaut ist.</small>
        </div>
        {built0.length > 0 && <>
          <div className="pt-tiles">{tiles.map((t, i) => (tiles.length % 2 && i === tiles.length - 1 ? <div key="last" className="pt-span">{t}</div> : t))}{sf.epoch}</div>
          <NumberField label="Logen" value={lounges} max={loungeOff ? lounges : maxL} disabled={loungeOff} onSet={setLounges}
            hint={!loungesAvailable(year) ? 'Logen gibt es ab 1985.' : loungeOff ? 'Logen brauchen einen zweiten Rang oder ein volles Dach.' : multi ? `Zahl eintippen oder mit Minus/Plus ändern; „Max.“ setzt den Höchstwert. Höchstens ${maxL} auf den gewählten Tribünen.` : `Zahl eintippen oder mit Minus/Plus ändern; „Max.“ setzt den Höchstwert. Höchstens ${maxL} auf dieser Tribüne.`} />
          {multi ? <StyleTile lines={styleLinesFor(epochOf(year), line)} value={line ?? STYLE_LINES[0].id} name={(v) => (line == null ? 'unterschiedlich' : STYLE_LINES.find((l) => l.id === v)!.name)}
            sub={line == null ? 'Eine Wahl gibt allen gewählten Tribünen denselben Stil' : STYLE_TEXT[line][epochOf(year)]} epoch={epochOf(year)} onPick={(v) => each((b, sd) => setStandStyle(b, sd, v))} /> : sf.style}
        </>}
        {!multi && changed(sides[0]) && <button className="bc-mini pln-reset" onClick={() => reset(sides[0])}>Diese Tribüne zurücksetzen</button>}
        {multi && sides.some(changed) && <button className="bc-mini pln-reset" onClick={() => setDesign(sides.reduce((b, sd) => resetStand(b, current, sd), design))}>Gewählte Tribünen zurücksetzen</button>}
      </div>
    );
  };
  const sides = sel.filter((k): k is StandSide => k !== 'corners');
  const withCorners = sel.includes('corners');
  const wholeStadium = STAND_KEYS.every((k) => sel.includes(k));
  const info = Object.fromEntries(STAND_KEYS.map((k) => {
    const cap = capOf(design, k);
    return [k, { cap, diff: cap - capOf(current, k), built: cap > 0 }];
  })) as Record<StandKey, StandInfo>;
  const selDiff = sel.reduce((a, k) => a + info[k].diff, 0);

  /** Kurven (alle vier zusammen): Zustand, Platzart, Dach, Stil. */
  const cornersBody = (inGroup: boolean) => {
    const c = cornersState(design);
    const sf = styleFields('corners');
    return (
      <div className="pln-stand-body pt-body" data-part="corners">
        {inGroup && <div className="pln-sel-sub">{STAND_LABEL.corners}</div>}
        <div className="pt-tiles">
          <CycleTile<CornerState> label="Alle vier Kurven" wide value={c.state === 'mixed' ? null : c.state} options={['open', 'low', 'full']} name={(v) => CORNER_NAME[v]} art={(v) => <CornerArt state={v} />}
            sub={(v) => (v ? CORNER_SUB[v] : 'heute unterschiedlich hoch, eine Wahl gleicht alle an')} onPick={(v) => setDesign(setCorners(design, v, year))} />
          {c.built > 0 && <>
            <CycleTile<SeatType> label="Plätze" wide={inGroup} value={c.seat} options={seatChoices(year, 'corner', 'corners', c.seat)} name={(v) => SEAT_NAME[v]} art={(v) => <SeatArt seat={v} />} sub={(v) => (v ? SEAT_SUB[v] : undefined)} onPick={(v) => setDesign(setCornerSeat(design, v))} />
            {!inGroup && <CycleTile<RoofType> label="Dach" value={c.roof} options={ROOFS} name={(v) => upper(ROOF_NAME[v])} art={(v) => <RoofArt roof={v} />} sub={(v) => (v ? ROOF_SUB[v] : undefined)} onPick={(v) => setDesign(setCornerRoof(design, v))} />}
            {sf.epoch}
          </>}
        </div>
        {c.built > 0 && !inGroup && sf.style}
        {changed('corners') && <button className="bc-mini pln-reset" onClick={() => reset('corners')}>Kurven zurücksetzen</button>}
      </div>
    );
  };
  const selSub = (() => {
    if (!sel.length) return '';
    if (wholeStadium) return 'alle Tribünen und Kurven · jede Wahl gilt für alle';
    if (sel.length > 1) return `${sel.map((k) => STAND_LABEL[k]).join(' + ')} · jede Wahl gilt für alle`;
    const k = sel[0];
    if (k === 'corners') { const c = cornersState(design); return c.built ? `${c.state === 'mixed' ? 'unterschiedlich' : CORNER_NAME[c.state].toLowerCase()} · ${n0(c.capacity)} Plätze · ${ROOF_NAME[c.roof]}` : 'offen'; }
    const s = standState(design, k, built);
    // eigener Komfort der Tribüne (Wunsch Pascal 15.12.2026: Tribünen altern einzeln)
    const cf = !isNew && comfortOf ? comfortOf(design.filter((b) => idsOf(k).includes(b.id))) : null;
    return s.rows.length ? `${stepName(s.step).split(' · ')[0]} · ${n0(s.capacity)} Plätze · ${ROOF_NAME[s.roof]}${cf ? ` · Komfort ${cf.score}` : ''}` : 'nicht gebaut';
  })();

  return (
    // data-tx="corner": „Kurve(n)“ heißt hier die Ecke des Stadions, nicht die Fankurve (Wörterbuch „Kurve@corner“)
    <div className="pln-stands" data-tx="corner">
      <StandPicker sel={sel} info={info} isNew={isNew} curveName={curveName} fans={isNew ? undefined : fanMarks(stadium.fans)} onPick={pick} onAll={selectAll} onClear={clearSel} />
      {sel.length > 0 ? (
        <section className={`pln-stand open pln-sel ${sel.some(changed) ? 'changed' : ''}`} data-stand={sel.length === 1 ? sel[0] : 'multi'}>
          <div className="pln-sel-head">
            <b>{wholeStadium ? 'Ganzes Stadion' : sel.length === 1 ? STAND_LABEL[sel[0]] : `${sel.length} gewählt`}</b>
            <span>{selSub}</span>
            {!isNew && selDiff !== 0 && <em className={selDiff > 0 ? 'pos' : 'neg'}>{selDiff > 0 ? '+' : '−'}{n0(Math.abs(selDiff))}</em>}
          </div>
          {sides.length > 0 && standBody(sides, withCorners)}
          {withCorners && cornersBody(sides.length > 0)}
        </section>
      ) : <p className="pln-empty">Tribüne im Grundriss oder im Stadion anklicken, mit Strg oder Shift mehrere.</p>}
      {(() => {
        // Logen fürs ganze Stadion (Wahl Pascal 14.12.2026, Mockup 05): eine Zahl, verteilt Haupttribüne zuerst, dann Gegengerade, dann hinter den Toren
        const all = STAND_SIDES.map((sd) => ({ sd, s: standState(design, sd, built) }));
        const total = all.reduce((a, x) => a + x.s.lounges, 0);
        const maxAll = all.reduce((a, x) => a + (x.s.canLounge ? x.s.maxLounges : x.s.lounges), 0);
        const off = !loungesAvailable(year) || maxAll === 0;
        const setAll = (n: number) => {
          let left = n;
          setDesign(all.reduce((b, x) => { const k = x.s.canLounge ? Math.min(left, x.s.maxLounges) : x.s.lounges; left -= k; return setStandLounges(b, x.sd, k, built); }, design));
        };
        return <section className="pln-lounges" data-sec="lounges">
          <NumberField label="Logen im ganzen Stadion" value={total} max={off ? total : maxAll} disabled={off} onSet={setAll}
            hint={!loungesAvailable(year) ? 'Logen gibt es ab 1985.' : maxAll === 0 ? 'Logen brauchen einen zweiten Rang oder ein volles Dach.' : 'Verteilt wird nach Lage: Haupttribüne, dann Gegengerade, dann hinter den Toren. Im Kasten einer Tribüne lässt sich ihre Zahl einzeln ändern.'} />
          <div className="pln-lg-rows">
            {all.map((x) => {
              const m = x.s.canLounge ? x.s.maxLounges : x.s.lounges;
              return <div key={x.sd} className="pln-lg-row"><span>{STAND_LABEL[x.sd]}</span><i><b style={{ width: `${m ? (x.s.lounges / m) * 100 : 0}%` }} /></i><em>{x.s.lounges} / {m}</em></div>;
            })}
          </div>
        </section>;
      })()}
    </div>
  );
}
