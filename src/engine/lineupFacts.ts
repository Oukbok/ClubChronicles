// =============================================================================
// Kennzahlen der aufgestellten Elf für die Kacheln der Taktik-Seite (reine Funktionen):
//   Ø Passspiel, Ø Energie (Frische vor dem Spiel), Ø Tempo,
//   voraussichtlicher Ø Energieverlust über 90 Minuten aus der Taktik (Einsatz, Pressing,
//   Tempo, Gegenpressing über `tacticMods`, dazu Rollen, Einzelanweisungen, Bewachung) und
//   „Erste müde ab“: die Minute, in der der erste Feldspieler unter die Müdigkeitsschwelle fällt.
// Gerechnet mit denselben Bausteinen wie das Spiel (engine/match/team.ts `energyDrain`,
// `startEnergy`; Takt alle fünf Minuten, +6 in der Pause wie engine/match/sim.ts; Schwelle =
// „müde“ der Engine, engine/match/fatigue.ts `AI_TIRED_BELOW`). Normales Wetter, keine Verlängerung,
// Ausrichtung im Spiel „Normal“. Die Eingespieltheit steht in engine/cohesion.ts.
// =============================================================================
import type { Player, Position, Tactics } from '../types';
import { getFormation } from '../data/formations';
import { withLayout } from '../data/pitchGrid';
import { AI_TIRED_BELOW } from './match/fatigue';
import { ENERGY_FLOOR, energyDrain, makeMPlayer, startEnergy, tacticMods } from './match/team';
import { focusMarker, focusParts, instrDrain, MAN_TIGHT, markerDrain, resolveInstr } from './playerInstr';
import { effectiveTactics } from './tacticEra';
import { roleFor } from './tacticRoles';

/** Unter diesem Wert gilt ein Spieler im Spiel als müde (Co-Trainer und KI wechseln dann). */
export const TIRED_LINE = AI_TIRED_BELOW;
/** Pause: so viel Energie kommt zurück (engine/match/sim.ts). */
const HALFTIME_GAIN = 6;
/** Übliche Nachspielzeit je Halbzeit in Minuten (Mittel der Engine, engine/match/sim.ts `computeAdded`). */
const STOPPAGE = [1.5, 3.2] as const;

export interface XiEntry { slot: string; pos: Position; p: Player }
/** Aufgestellte Elf einer Taktik: Slot, Position des Slots, Spieler (leere Slots fehlen). */
export function xiOfTactics(t: Tactics, players: Record<string, Player>): XiEntry[] {
  const out: XiEntry[] = [];
  for (const s of withLayout(getFormation(t.formation), t.slotLayout).slots) {
    const p = players[t.lineupMap?.[s.id] ?? ''];
    if (p) out.push({ slot: s.id, pos: s.position, p });
  }
  return out;
}

export interface EnergyLine { id: string; slot: string; gk: boolean; start: number; end: number; loss: number; /** Minute, in der er unter `TIRED_LINE` fällt (null = hält durch). */ tiredAt: number | null;
  /** Energie alle 5 Minuten (Index 0 = Anpfiff … 18 = Abpfiff; zur 45. vor der Pause), für die Kraftkurve der Taktikseite. */ curve: number[] }
export interface LineupFacts {
  /** Zahl der aufgestellten Spieler (unter elf: Kennzahlen über die Aufgestellten). */
  n: number;
  /** Durchschnitt Passspiel der Elf (Attribut 1–99). */
  passing: number;
  /** Durchschnitt Energie vor dem Spiel (Frische 0–100). */
  energy: number;
  /** Durchschnitt Tempo der Feldspieler (Schnelligkeit und Antritt wie im Laufduell der Engine). */
  pace: number;
  /** Voraussichtlicher durchschnittlicher Energieverlust der Feldspieler über 90 Minuten (Punkte). */
  energyLoss: number;
  /** Erster müder Feldspieler: Minute und Spieler (null = alle halten 90 Minuten durch). */
  firstTired: { minute: number; playerId: string } | null;
  /** Je Spieler (auch Torwart): Start, Ende, Verlust, müde ab. */
  lines: EnergyLine[];
}

const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
const r1 = (v: number) => Math.round(v * 10) / 10;

/**
 * Kennzahlen für die Elf einer Taktik im Jahr `year`. `focusPos` = Position des Gegenspielers im Fokus
 * (falls gesetzt und bekannt): sein Bewacher verbraucht mehr Energie.
 */
export function lineupFacts(t: Tactics, players: Record<string, Player>, year: number, focusPos?: Position): LineupFacts {
  const xi = xiOfTactics(t, players);
  const eff = effectiveTactics(t, year)!;
  const teamDrain = tacticMods(eff, 0, null, 0, 1).drain;
  const field = xi.filter((x) => x.pos !== 'TW');
  const focus = t.oppFocus && focusPos ? focusMarker(focusPos, field.map((x) => ({ id: x.slot, pos: x.pos, p: x.p }))) : null;
  const fp = t.oppFocus ? focusParts(t.oppFocus.mode) : null;
  const lines: EnergyLine[] = [];
  let first: LineupFacts['firstTired'] = null;
  for (const x of xi) {
    const m = makeMPlayer(x.p, 'home', x.pos, true, 0);
    const role = roleFor(t.roles?.[x.slot], x.pos, year);
    const ins = resolveInstr(t.playerInstr?.[x.slot], role.id, x.pos, year);
    m.rd = role.rd ?? 1;
    m.xd = instrDrain(ins, x.pos === 'TW');
    m.md = focus && fp && focus.id === x.slot ? markerDrain(fp.tight, fp.hard) : ins?.mk ? markerDrain(MAN_TIGHT, 0) : 1;
    const start = startEnergy(x.p);
    let e = start, tiredAt: number | null = null;
    const curve = [r1(start)];
    const d = energyDrain(m, teamDrain, 1, 1);
    for (let min = 5; min <= 90; min += 5) {
      // Die Engine zieht in jeder Minute der Nachspielzeit noch einmal ab (Takt bleibt auf 45 bzw. 90 stehen).
      e = Math.max(ENERGY_FLOOR, e - d * (min === 45 ? 1 + STOPPAGE[0] : min === 90 ? 1 + STOPPAGE[1] : 1));
      if (tiredAt == null && e < TIRED_LINE) tiredAt = min;
      curve.push(r1(e));
      if (min === 45) e = Math.min(100, e + HALFTIME_GAIN);
    }
    lines.push({ id: x.p.id, slot: x.slot, gk: x.pos === 'TW', start: r1(start), end: r1(e), loss: r1(start - e), tiredAt, curve });
    if (x.pos !== 'TW' && tiredAt != null && (!first || tiredAt < first.minute)) first = { minute: tiredAt, playerId: x.p.id };
  }
  const fieldIds = new Set(field.map((x) => x.p.id));
  return {
    n: xi.length,
    passing: r1(avg(xi.map((x) => x.p.attributes.passing))),
    energy: r1(avg(xi.map((x) => (typeof x.p.frische === 'number' ? x.p.frische : 100)))),
    pace: r1(avg(field.map((x) => x.p.attributes.speed * 0.55 + x.p.attributes.acceleration * 0.45))),
    energyLoss: r1(avg(lines.filter((l) => fieldIds.has(l.id)).map((l) => l.loss))),
    firstTired: first,
    lines,
  };
}
