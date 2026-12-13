// =============================================================================
// POKALE IN 3D – KATALOG. Jede Trophäe sieht aus wie ihr Foto im Spiel (images/trophies/,
// Wunsch Pascal 13.12.2026: keine neuen Formen erfinden). Ein 3D-Modell je Foto: dieselben
// Formen wie TrophyShape (game/trophyCabinet.ts), dazu der Kristallstern der Gala.
// Die Modelle kommen aus GLB-Dateien (Tripo3D Bild-zu-3D aus genau diesen Fotos,
// data/trophyModels.ts); bis dahin und bei Ladefehlern ein gebautes Ersatzmodell (models.ts).
// Diese Datei kennt kein three.js.
// =============================================================================
import { TROPHY_LABEL, type TrophyShape } from '../game/trophyCabinet';

export type TrophyDesignId = TrophyShape | 'stern';

export type TrophyEra = 'classic' | 'tv' | 'modern';

/** Epoche eines Jahres (nur für den Sockel der Ersatzmodelle): bis 1989, 1990–2006, ab 2007. */
export const eraOf = (year: number): TrophyEra => (year < 1990 ? 'classic' : year < 2007 ? 'tv' : 'modern');

/** Anzeigename (deutsch = Schlüssel der Sprachschicht). */
export const trophyDesignLabel = (id: TrophyDesignId): string => (id === 'stern' ? 'Kristallstern' : TROPHY_LABEL[id]);

/** Alle Formen (Reihenfolge = Liste für Werkzeuge und Screenshots). */
export const TROPHY_DESIGNS: TrophyDesignId[] = ['schale', 'ddr', 'teller', 'pokal', 'henkel', 'cwc', 'uefa', 'konferenz', 'welt', 'halle', 'jugend', 'uyl', 'aufstieg', 'stern'];

/** Pokal einer Museums-Nachbildung (Kennung „<Titelart>|<Saison>“, game/legacy/museum.ts): Welt-Trophäe. */
export function museumTrophyDesign(exhibitId: string): { design: TrophyDesignId; year: number } {
  const season = exhibitId.split('|')[1] ?? '';
  return { design: 'welt', year: parseInt(season.slice(0, 4), 10) || 1975 };
}
