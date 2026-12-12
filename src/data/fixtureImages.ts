// =============================================================================
// Bild-Slot „Fans“ oben links in Aufstellung › Spielplan (Wunsch Pascal)
// -----------------------------------------------------------------------------
// Fanfoto der laufenden Epoche (Pressefotos „fans“, 1975 … 2020, je 11 Fassungen):
// Kleidung, Fahnen, Schals, Pyro, Handys … ändern sich über die Zeit. Bis 1979
// schwarz-weiß, danach farbig wie die Pressefotos der Epoche (Fix Pascal 12.12.2026:
// im Stand 2030 stand noch das 70er-Foto). Fehlt eine Epoche, nimmt `pickPhoto`
// die jüngste vorhandene davor (2030 → 2020), sonst zeichnet die Seite die Kurve.
// Nur Dateien aus dem Verzeichnis `photoIndex.ts` werden geladen (keine 404-Anfragen).
// =============================================================================

import { pickPhoto } from './pressPhotos';

/** Fanbild für ein Jahr; `key` (z. B. Datum + Gegner) wählt fest unter den Fassungen. */
export function fanPhoto(year: number, key = ''): string | null {
  return pickPhoto('press', 'press', Math.max(year, 1975), ['fans'], `fans|${key}`);
}

/** Schwarz-Weiß nur für frühe Jahre (die 70er-Fotos sind es schon im Bild). */
export const fanPhotoMono = (year: number) => year < 1980;
