// =============================================================================
// AMATEUR-POOL JE LAND (Wunsch Pascal 6.12.2026: „für jedes Land einen Amateur-Pool, dem Ligensystem
// ausreichend“). Orte, aus denen erfundene Vereine unterhalb der echten Vereinsdaten entstehen:
// tiefere Auslandsligen (engine/worldDeep.ts, game/homeDeep.ts) und Nachschub der Hintergrundländer
// (engine/worldCountries.ts `spareCities`). Name des Vereins = Ort (in Landesform über data/clubNames).
// Nur Orte ohne Verein in den Weltdaten des Landes, grob nach Größe; Umfang je Land nach dem Bedarf
// der tiefsten Ligaebene 1975–2025 (data/world/deepStructure.ts) plus Reserve. Deutschland: eigene
// Liste mit Regionen (data/poolTowns.ts). Datensatz-Feld `amateurPools` (Editor „Amateur-Pool“).
// =============================================================================
import { TOWNS_CENTRAL } from './central';
import { TOWNS_EAST } from './east';
import { TOWNS_NORTH } from './north';
import { TOWNS_WEST } from './west';
import { TOWNS_EXTRA } from './extra';

const BASE: Record<string, string[]> = { ...TOWNS_WEST, ...TOWNS_NORTH, ...TOWNS_CENTRAL, ...TOWNS_EAST };
/** Eingebaute Orte je Land (ohne Deutschland); Zusatzorte (./extra.ts) hinten angehängt – vorhandene Reihenfolge bleibt. */
export const BUILTIN_AMATEUR_TOWNS: Record<string, string[]> = Object.fromEntries(
  Object.entries(BASE).map(([cc, list]) => [cc, [...list, ...(TOWNS_EXTRA[cc] ?? []).filter((t) => !list.includes(t))]]),
);

/** Region eines deutschen Pool-Orts im Datensatz (englisch, Staffel bzw. DDR-Pool). */
export type AmateurRegion = 'north' | 'west' | 'south' | 'northeast';
/** Eintrag im Datensatz-Feld `amateurPools` (Region nur in Deutschland). */
export interface AmateurTown { town: string; region?: AmateurRegion }
export const AMATEUR_REGIONS: { value: AmateurRegion; label: string }[] = [
  { value: 'north', label: 'Nord' }, { value: 'west', label: 'West' }, { value: 'south', label: 'Süd' }, { value: 'northeast', label: 'Nordost (DDR)' },
];
