// =============================================================================
// Körper im Spiel (Folgearbeit „alle Werte wirken“, Wunsch Pascal 15.12.2026):
//   • Körperkontakt im Zweikampf am Strafraum und im Dribbling: Kraft, Balance und
//     Aggressivität des Angreifers gegen die des Verteidigers (`bodyBias`).
//   • Luftduelle: Unterschiede in der Luft (Sprungkraft, Kopfball, Kraft, Größe) wirken
//     stärker als am Boden (`airBias`).
//   • Zweikampfhärte der Elf (Tackling, Kraft, Deckung, Aggressivität, Balance) und Lufthoheit
//     verschieben die Spielkontrolle (`duelCtrlF`): wer die Zweikämpfe gewinnt, hat mehr vom Spiel.
// Alle Bezugswerte so gewählt, dass eine durchschnittliche Paarung wie vorher spielt (tests/bodyref.ts).
// =============================================================================
import { aerialSkill, DUEL_K, energyF } from './skills';
import type { MPlayer } from './types';
import type { TeamState } from './state';

const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);

/** Körper im Zweikampf (0–99-Mischung, Energie zählt). */
export function bodySkill(m: MPlayer): number {
  const a = m.p.attributes;
  return (a.strength * 0.5 + a.balance * 0.3 + a.aggression * 0.2) * energyF(m);
}
/** Typischer Vorsprung des Verteidigers am Körper (Verteidiger minus Angreifer, tests/bodyref.ts). */
export const BODY_GAP = 2.0;
/** Gewicht des Körperduells (Anteil eines Duellpunkts). */
export const BODY_K = 0.45;
/** Logit-Vorteil des Angreifers aus dem Körperkontakt. */
export function bodyBias(att: MPlayer, def: MPlayer): number {
  return (bodySkill(att) - bodySkill(def) + BODY_GAP) / DUEL_K * BODY_K;
}

/** Verstärkung der Unterschiede in Luftduellen und typischer Abstand Angreifer − Verteidiger (tests/bodyref.ts). */
export const AIR_AMP = 1.4, AIR_GAP = -3.6;
/** Zusätzlicher Logit-Vorteil im Luftduell: Unterschied der Luftstärke verstärkt (um den typischen Abstand, Mittel unverändert). */
export function airBias(att: MPlayer, def: MPlayer): number {
  return (AIR_AMP - 1) * (aerialSkill(att) - aerialSkill(def) - AIR_GAP) / DUEL_K;
}

/** Gewicht der Zweikampfhärte bzw. Lufthoheit auf die Spielkontrolle (je Duellpunkt-Logit). */
export const DUEL_CTRL = 0.3, AIR_CTRL = 0.12;
/** Faktor auf die Spielkontrolle von T gegen O (beide aus `computeUnits`, Energie bei jeder Auffrischung). */
export function duelCtrlF(T: TeamState, O: TeamState): number {
  const du = (T.units.duel - O.units.duel) / DUEL_K;
  const air = ((T.units.aerialAtt + T.units.aerialDef) - (O.units.aerialAtt + O.units.aerialDef)) / 2 / DUEL_K;
  return Math.exp(clamp(DUEL_CTRL * du + AIR_CTRL * air, -0.25, 0.25));
}
