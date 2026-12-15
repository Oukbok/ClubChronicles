// =============================================================================
// Abwehrhaltung im Zweikampf (Plan „Spieler entscheiden nach ihren Werten“, P4, 12/2026,
// Wunsch Pascal: ob ein Verteidiger draufgeht oder nebenher läuft, entscheidet die Engine,
// die 3D-Szene zeigt es nur – `DefAction` an den Ereignissen).
//   • Draufgehen (tackle/slide/shoulder): zählt Tackling; gewinnt er, ist der Ball weg – verliert
//     er, ist er ausgespielt (bessere Chance für den Angreifer) und er foult öfter.
//   • Stellen/nebenher laufen (jockey): zählt Stellungsspiel, Konzentration, Deckung, Beweglichkeit,
//     Balance, Tempo; der Angreifer kommt öfter vorbei, aber nur in schlechtere Lage, seltener Fouls.
// Die Wahl: Aggressivität drängt zum Draufgehen, Entscheidungen wählen die Haltung, die zum
// Verteidiger und zur Lage passt (schneller Gegenspieler, Strafraum/letzter Mann, Gelbe Karte).
// =============================================================================
import type { MatchSim } from './sim';
import { DUEL_K, energyF, paceSkill, tackleSkill } from './skills';
import type { DefAction, MPlayer } from './types';

const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
const logistic = (x: number) => 1 / (1 + Math.exp(-x));

/** Stellen und Begleiten (0–99-Mischung, Energie zählt). */
export function jockeySkill(m: MPlayer): number {
  const a = m.p.attributes;
  return (a.positioning * 0.3 + a.concentration * 0.2 + a.marking * 0.15 + a.agility * 0.15 + a.balance * 0.1 + a.speed * 0.1) * energyF(m);
}
/** Typische Werte der Verteidiger (tests/defref.ts): Stellen liegt im Mittel so hoch wie Tackling. */
export const JOCK_OFF = 10.6, AGG_REF = 65, DEC_REF_D = 65;
/** Grundneigung zum Draufgehen (Logit; ≈ 60 % im Mittel). */
export const ENG0 = 0.8;
/** Duellpunkte je Punkt Aggressivität beim Draufgehen. */
export const AGG_DUEL = 0.2;
/** Stellen: Angreifer kommt leichter vorbei (Logit für ihn), dafür schlechtere Lage und weniger Fouls. */
export const JOCK_B = 0.3, JOCK_Q = 0.8, ENG_Q = 1.1, ENG_FOUL = 1.25, JOCK_FOUL = 0.6;

export interface Stance {
  engage: boolean;
  /** Abwehrwert im Duell. */
  dv: number;
  /** Logit-Verschiebung für den Angreifer. */
  bias: number;
  /** Chancenqualität, wenn der Angreifer vorbeikommt. */
  q: number;
  /** Faktor auf die Foulwahrscheinlichkeit. */
  foul: number;
}
const OUT: Stance = { engage: true, dv: 0, bias: 0, q: 1, foul: 1 };

/**
 * Haltung des Verteidigers `def` gegen den Angreifer `att` (Ergebnis wird wiederverwendet: sofort lesen).
 * `central` = Duell durch die Mitte vor dem Strafraum (letzter Mann, Elfmetergefahr).
 */
export function chooseStance(sim: MatchSim, def: MPlayer, att: MPlayer, central: boolean): Stance {
  const a = def.p.attributes;
  const tk = tackleSkill(def), jk = jockeySkill(def) + JOCK_OFF;
  const beta = 1.2 * clamp(a.decisions / DEC_REF_D, 0.5, 1.4) ** 1.5;
  // Was kann er besser, und lohnt das Draufgehen gegen einen schnelleren Gegenspieler?
  const fit = (tk - jk) / DUEL_K - Math.max(0, paceSkill(att) - paceSkill(def)) / DUEL_K * 0.8;
  const sit = (central ? -0.35 : 0) + (def.yellow ? -0.7 : 0);
  const x = ENG0 + (a.aggression - AGG_REF) / 25 + beta * fit + sit;
  const engage = sim.rng() < logistic(x);
  const s = OUT;
  s.engage = engage;
  // Draufgehen mit Härte (Folgearbeit 15.12.2026): Aggressivität bringt Wucht in den Zweikampf, kostet aber Fouls (foulP)
  s.dv = engage ? tk + (a.aggression - AGG_REF) * AGG_DUEL : (tk + jk) / 2;
  s.bias = engage ? 0 : JOCK_B;
  s.q = engage ? ENG_Q : JOCK_Q;
  s.foul = engage ? ENG_FOUL : JOCK_FOUL;
  return s;
}

/** Abwehraktion für die 3D-Szene (und den Kommentar). Nur mit live/trace, sonst undefined. */
export function defAction(sim: MatchSim, def: MPlayer, att: MPlayer, engage: boolean, success: boolean): DefAction | undefined {
  if (!sim.live && !sim.trace) return undefined;
  let style: DefAction['style'] = 'jockey';
  if (engage) {
    const a = def.p.attributes;
    const r = sim.rng();
    style = r < 0.12 + Math.max(0, a.aggression - 60) / 250 ? 'slide'
      : a.strength - att.p.attributes.strength > 8 && r < 0.45 ? 'shoulder' : 'tackle';
  }
  return { defender: def.id, t: 0, style, success };
}
