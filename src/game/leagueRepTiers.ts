// =============================================================================
// ANSEHEN DER UNTEREN LIGEN (Wunsch Pascal 14.12.2026: „Deutschlands 2. Liga ist höher angesehen als die
// 1. Liga in Somalia“) – Tabelle Wettbewerbe › Liga › Ligaansehen
// -----------------------------------------------------------------------------
// Regel: Jede Ebene hat einen Anteil am Ansehen der Ebene darüber.
//   Ansehen(Ebene n) = Ansehen(Ebene n−1) × Stufe × Status
//   Stufe 1→2   = STEP_BASE + STEP_MONEY × Kaufkraft (gedeckelt bei MONEY_CAP)  – reiche Länder tragen auch
//                 ihre 2. Liga (Fernsehgeld, Zuschauer, Fallschirmzahlungen)
//   Stufe 2→3, 3→4 = dasselbe + DEEP_BONUS (weiter unten liegen die Ebenen näher beieinander)
//   Status      = Profis 1 · Halbprofis SEMI · Amateure AMATEUR (data/tierStatus.ts, je Land und Epoche)
// Geeicht an den Opta Power Rankings 2024/25 (theanalyst.com, Ligen nach durchschnittlicher Vereinsstärke):
//   englische 2. Liga weltweit etwa Platz 6–10 (≈ 76 im Spiel), deutsche 2. Liga Platz 17 und italienische
//   2. Liga Platz 18–19 (≈ 64–68), saudische 1. Liga Platz 26–33. Gegenprobe: mittlere Vereinsstärke im Spiel
//   (England 2. Ebene 71,5 ≈ 1. Liga Portugal/Brasilien). Herleitung: docs/research/league-rep-lower-tiers.md.
// Nur Anzeige: Das Ansehen der unteren Ligen wirkt (noch) auf nichts im Spiel.
// =============================================================================
import { tierStatus, type TierStatus } from '../data/tierStatus';

export const STEP_BASE = 0.66;
export const STEP_MONEY = 0.075;
export const MONEY_CAP = 2.5;
export const DEEP_BONUS = 0;
export const SEMI = 0.93;
export const AMATEUR = 0.85;

const STATUS_F: Record<TierStatus, number> = { pro: 1, semi: SEMI, amateur: AMATEUR };

/** Anteil der Ebene `tier` am Ansehen der Ebene darüber. */
export function tierStep(tier: number, money: number, status: TierStatus): number {
  const base = STEP_BASE + STEP_MONEY * Math.max(0, Math.min(MONEY_CAP, money)) + (tier >= 3 ? DEEP_BONUS : 0);
  return Math.min(0.95, base) * STATUS_F[status];
}

/**
 * Ansehen der Ebenen 2 … `maxTier` eines Landes (Index 0 = Ebene 2).
 * `rep1` = Ansehen der 1. Liga, `money` = Kaufkraft der Liga (game/worldInvestors.ts `leaguePower`).
 */
export function lowerTierReps(cc: string | undefined, rep1: number, money: number, year: number, maxTier: number): { rep: number; status: TierStatus }[] {
  const out: { rep: number; status: TierStatus }[] = [];
  let rep = rep1;
  for (let t = 2; t <= maxTier; t++) {
    const status = tierStatus(cc, t, year, rep1);
    rep *= tierStep(t, money, status);
    out.push({ rep, status });
  }
  return out;
}
