// =============================================================================
// Abdeckung gegen den Ball in der Match-Engine (engine/defCover.ts, Wunsch Pascal 13.12.2026)
//  - `teamLanes(T, O)`: Angriffswege von T gegen die Abwehr von O aus den Plätzen der Spieler auf dem Platz
//    (Formation mit Ball bzw. gegen den Ball, Abwehr-/Angriffswerte). Platzverweis = Loch in der Abdeckung.
//  - `aiCoverShape`: KI-Trainer wählen vor dem Spiel eine Form gegen den Ball, die die Angriffsräume des Gegners
//    besser abdeckt – je besser ihre Taktik-Fähigkeit, desto treffender; schwache Trainer stellen nichts um.
// =============================================================================
import type { Tactics } from '../../types';
import { typicalFormations } from '../../data/formations';
import { attQuality, defQuality, defSpots, lanesOf, pressOf, pressQuality, sideCover, sideDemand, type Lanes } from '../defCover';
import { coachRepLevel } from '../staffGen';
import { onPitch, tacticsOf, type TeamState } from './state';
import type { MPlayer } from './types';

function bySlot(t: TeamState): Map<string, MPlayer> {
  const out = new Map<string, MPlayer>();
  const pitch = onPitch(t);
  const lay = t.layout;
  if (!lay) return out;
  for (const s of lay.slots) {
    const m = pitch.find((x) => x.id === lay.map[s.id]) ?? pitch.find((x) => x.slot === s.id);
    if (m) out.set(s.id, m);
  }
  return out;
}

function sides(T: TeamState, O: TeamState, tDef?: Tactics) {
  const bt = bySlot(T), bo = bySlot(O);
  return {
    def: { t: tDef ?? tacticsOf(O), slots: O.layout!.slots, q: (id: string) => { const m = bo.get(id); return m ? defQuality(m.p) : null; } },
    att: { t: tacticsOf(T), slots: T.layout!.slots, q: (id: string) => { const m = bt.get(id); return m ? attQuality(m.p) : null; } },
  };
}

const memo = new WeakMap<TeamState, { tp: MPlayer[]; op: MPlayer[]; tt?: Tactics; ot?: Tactics; tl: unknown; ol: unknown; lanes: Lanes }>();
/**
 * Angriffswege von T gegen O (null ohne Aufstellungsraster). Neu nur, wenn sich die Elf auf dem Platz (der
 * Zwischenspeicher `onPitch` wird bei jedem Wechsel/Platzverweis neu angelegt), die Taktik oder das Raster ändert.
 */
export function teamLanes(T: TeamState, O: TeamState): Lanes | null {
  if (!T.layout || !O.layout) return null;
  const tp = onPitch(T), op = onPitch(O), tt = tacticsOf(T), ot = tacticsOf(O);
  const c = memo.get(T);
  if (c && c.tp === tp && c.op === op && c.tt === tt && c.ot === ot && c.tl === T.layout && c.ol === O.layout) return c.lanes;
  const s = sides(T, O);
  const lanes = lanesOf(sideCover(s.def, T.year), sideDemand(s.att, T.year));
  memo.set(T, { tp, op, tt, ot, tl: T.layout, ol: O.layout, lanes });
  return lanes;
}

const pmemo = new WeakMap<TeamState, { tp: MPlayer[]; tt?: Tactics; tl: unknown; win: number }>();
/** Ballgewinn vorn von T (Pressing, defCover.ts `pressOf`): Presser = Spieler, die gegen den Ball vorn stehen. */
export function teamPress(T: TeamState): number {
  if (!T.layout) return 0;
  const tp = onPitch(T), tt = tacticsOf(T);
  const c = pmemo.get(T);
  if (c && c.tp === tp && c.tt === tt && c.tl === T.layout) return c.win;
  const bs = bySlot(T);
  const men = [];
  for (const s of defSpots(tt, T.year, T.layout.slots)) { const m = bs.get(s.id); if (m && s.position !== 'TW') men.push({ x: s.x, y: s.y, q: pressQuality(m.p) }); }
  const win = pressOf(tt, T.year, men).win;
  pmemo.set(T, { tp, tt, tl: T.layout, win });
  return win;
}

/** Taktik-Fähigkeit eines KI-Trainers 0 … 1 (wie aiPrep.ts). */
function coachQ(t: TeamState): number {
  const c = t.club.coach;
  if (!c) return 0;
  const taktik = (c.sm as { skills?: { taktik?: number } } | undefined)?.skills?.taktik ?? coachRepLevel(c.reputation);
  return Math.max(0, Math.min(1, (taktik - 40) / 57));
}

/**
 * KI-Trainer von T stellt die Form gegen den Ball auf die Angriffe von O ein (nur für dieses Spiel, `T.tactics`).
 * Er schätzt jede Form der Zeit mit einem Fehler, der mit seiner Taktik-Fähigkeit kleiner wird, und stellt nur
 * um, wenn er sich spürbar etwas davon verspricht. true = umgestellt.
 */
export function aiCoverShape(T: TeamState, O: TeamState, year: number, rng: () => number): boolean {
  if (!T.layout || !O.layout) return false;
  const q = coachQ(T);
  if (q < 0.15 || rng() > q) return false; // schwache Trainer stellen selten oder nie um
  const base = tacticsOf(T);
  if (!base) return false;
  const s0 = sides(O, T);
  const demand = sideDemand(s0.att, year); // Angriffsräume von O: für alle Formen gleich
  const red = (def: string | undefined) => {
    const t: Tactics = { ...base, defFormation: def };
    return lanesOf(sideCover({ ...s0.def, t }, year), demand).all;
  };
  const now = red(base.defFormation);
  let best: string | undefined = base.defFormation, bestV = now;
  // Formen der Zeit, die zur Abwehr mit Ball passen (gleich viele Verteidiger ±1), höchstens fünf
  const backs = T.layout.slots.filter((x) => x.y >= 70 && x.position !== 'TW').length;
  const cands = typicalFormations(year).filter((f) => Math.abs(f.slots.filter((x) => x.y >= 70 && x.position !== 'TW').length - backs) <= 1).slice(0, 5);
  for (const f of [undefined, ...cands.map((x) => x.id)]) {
    if (f === base.defFormation) continue;
    const v = red(f) + (rng() - 0.5) * 0.12 * (1 - q);
    if (v < bestV) { bestV = v; best = f; }
  }
  if (best === base.defFormation || now - bestV < 0.01) return false;
  T.tactics = { ...base, defFormation: best };
  T.dirty = true;
  return true;
}
