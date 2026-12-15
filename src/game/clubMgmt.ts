// =============================================================================
// DATEN DES GEFÜHRTEN VEREINS (Mehrspieler Schritt 2, docs/systems/multiplayer.md)
// Stab, Trainingsplan, Budget, Marketing, Planungen, Umfeld, Jugendcamps … gehören dem
// Verein, den ein Mensch führt. Gespeichert je Verein in `g.mgmt[clubId]`; Code liest und
// schreibt sie nur über `clubMgmt(g)` (Verein der Person am Zug).
// =============================================================================
import type { ClubMgmtFields, FlatGame, Game } from './state';

/** Felder des Spielstands, die zum menschlich geführten Verein gehören. */
export const CLUB_MGMT_KEYS = [
  'staff', 'hiredStaff', 'trainingPlan', 'trainingFocus', 'budget',
  'marketing', 'marketingFx', 'marketingBrand', 'activities', 'planResults',
  'environment', 'youthCamps', 'foerderSpieler', 'youthNotes', 'youthProTraining',
  'youthApproaches', 'devReportSnapshot', 'trainGroups',
] as const satisfies readonly (keyof ClubMgmtFields)[];

export type ClubMgmtKey = (typeof CLUB_MGMT_KEYS)[number];
export type ClubMgmt = ClubMgmtFields;

/** Daten des Vereins, den der Mensch am Zug führt. */
export function clubMgmt(g: Game): ClubMgmt {
  const all = (g.mgmt ??= {});
  return (all[g.managedClubId] ??= {} as ClubMgmt);
}

/** Daten eines bestimmten Vereins, nur lesen (undefined = kein Mensch führt ihn). */
export function clubMgmtPeek(g: Game, clubId: string): ClubMgmt | undefined {
  return g.mgmt?.[clubId];
}

/**
 * Mensch wechselt den Verein (game/careerSwitch.ts): seine Vereinsdaten ziehen mit um, wie vor
 * dem Mehrspieler-Umbau (Stab, Plan … gehen beim Wechsel mit, die Wechsel-Logik passt sie an).
 */
export function setManagedClub(g: Game, newId: string): void {
  const all = (g.mgmt ??= {});
  const old = g.managedClubId;
  if (old !== newId && all[old]) { all[newId] = all[old]; delete all[old]; }
  g.managedClubId = newId;
}

/** Alte flache Felder in das Bündel des Vereins am Zug verschieben (idempotent). */
export function bundleClubMgmt(g: Game): void {
  const flat = g as FlatGame & Record<string, unknown>;
  const has = CLUB_MGMT_KEYS.some((k) => k in flat);
  if (!has) return;
  const b = clubMgmt(g) as unknown as Record<string, unknown>;
  for (const k of CLUB_MGMT_KEYS) if (k in flat) { b[k] = flat[k]; delete flat[k]; }
}
