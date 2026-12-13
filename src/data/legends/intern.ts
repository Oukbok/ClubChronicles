// Gleiche kurze Zeichenketten nur einmal im Speicher (Leistung Runde 3, 12/2026): Beim Zerlegen der ≈ 47 000
// Starspieler-/Kaderzeilen entstand jedes Datum („2026-07-01“ ≈ 19 000 Mal), jeder Spielertyp, jedes Länderkürzel
// und jede Vereinskennung als eigene Kopie. Werte bleiben gleich – nur die Kopien entfallen.
const pool = new Map<string, string>();
/** Dieselbe Zeichenkette wie `s`, aus dem Vorrat (höchstens 200 000 verschiedene, dann beginnt er neu). */
export function intern(s: string): string {
  const hit = pool.get(s);
  if (hit !== undefined) return hit;
  if (pool.size >= 200_000) pool.clear();
  pool.set(s, s);
  return s;
}
