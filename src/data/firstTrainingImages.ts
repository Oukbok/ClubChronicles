// =============================================================================
// Bild „Erstes Training“ (Popup Versprechen zum Saisonstart) je Epoche
// -----------------------------------------------------------------------------
// Eigene Motive: `images/promises/first-training-<epoche>.webp` (WebP 1200 × 340, 1975 heißt
// noch `first-training.webp`). Nur eingetragene Epochen werden geladen. Fehlt die Epoche
// des Spieljahres, nimmt die Szene das Trainingsfoto der Pressefotos aus derselben
// Epoche, erst danach das zeitlich nächste eigene Motiv
// (Fix 12.12.2026: 2020/21 zeigte das 70er-Foto; alle Epochen geliefert 13.12.2026,
// die 2020er-Fassung gilt bis 2034). Prompts: Projektordner
// bilder/prompt-epochengerechte-bilder.md.
// =============================================================================
import { pickPhoto } from './pressPhotos';

/** Vorhandene eigene Motive (Epoche → Datei unter assets/promises/). */
const FIRST_TRAINING: Record<number, string> = {
  1975: 'first-training.webp',
  1980: 'first-training-1980.webp',
  1990: 'first-training-1990.webp',
  2000: 'first-training-2000.webp',
  2010: 'first-training-2010.webp',
  2020: 'first-training-2020.webp',
};

const ERAS = [1975, 1980, 1990, 2000, 2010, 2020] as const;
const eraOf = (year: number) => [...ERAS].reverse().find((e) => e <= year) ?? 1975;

export function firstTrainingPhoto(year: number): string | null {
  const era = eraOf(year);
  if (FIRST_TRAINING[era]) return `assets/promises/${FIRST_TRAINING[era]}`;
  const press = pickPhoto('press', 'press', year, ['training'], `first-training|${era}`);
  if (press) return press;
  const near = Object.keys(FIRST_TRAINING).map(Number).sort((a, b) => Math.abs(a - era) - Math.abs(b - era))[0];
  return near != null ? `assets/promises/${FIRST_TRAINING[near]}` : null;
}
