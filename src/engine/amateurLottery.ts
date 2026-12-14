// =============================================================================
// AUFSTIEG AUS DEM AMATEUR-POOL PER LOS (Wunsch Pascal 14.12.2026)
// -----------------------------------------------------------------------------
// Die Amateurvereine unter den angezeigten Ligen spielen eine gedachte Saison („imaginäre Spiele“);
// wer aufsteigt, entscheidet am Ende der Zufall – gewichtet nach der Stärke der 1. Mannschaft.
// Umsetzung: Ziehen ohne Zurücklegen mit Gewicht exp(Stärke / AMATEUR_SPREAD) (Gumbel-Trick: Stärke /
// Spread + Gumbel-Rauschen, absteigend sortiert). Ein Verein mit AMATEUR_SPREAD Punkten weniger hat
// rund 37 % der Chance des stärkeren, mit doppeltem Abstand 14 % – Favoriten steigen meist auf, aber nicht immer.
// Ob und wie viele aufsteigen dürfen: data/amateurAccess.ts.
// =============================================================================

/** Stärke-Abstand, der die Gewinnchance auf 1/e verkleinert. */
export const AMATEUR_SPREAD = 4;

/** Gumbel-Rauschen aus einem Zufallsstrom (0 ≤ u < 1). */
export function gumbel(r: () => number): number {
  const u = Math.min(1 - 1e-12, Math.max(1e-12, r()));
  return -Math.log(-Math.log(u));
}

/** Los-Wert eines Vereins: höher = eher Aufsteiger. */
export const lotteryScore = (strength: number, r: () => number, spread = AMATEUR_SPREAD) => strength / spread + gumbel(r);

/** Reihenfolge der Aufsteiger: alle `ids` nach Los (gewichtet nach `str`), der Erste steigt zuerst auf. */
export function lotteryOrder(ids: string[], str: (id: string) => number, r: () => number, spread = AMATEUR_SPREAD): string[] {
  return ids.map((id) => ({ id, v: lotteryScore(str(id), r, spread) })).sort((a, b) => b.v - a.v || a.id.localeCompare(b.id)).map((x) => x.id);
}
