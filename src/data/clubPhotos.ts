// =============================================================================
// Vereinsfarben-Fotos (Wunsch Pascal 12.12.2026, geliefert 13.12.2026)
// -----------------------------------------------------------------------------
// 16 Farbpaare × 6 Epochen × 8 Motive: `images/club/<epoche>/<farbpaar>/<motiv>.webp`
// (1200×800, 3:2). Die Seiten im Foto-Stil (ui/photo/PhotoKit.tsx `photoFor`), der
// Fanbild-Platz im Spielplan und die Pressekonferenz zeigen damit Fotos in den Farben
// des eigenen Vereins statt zufälliger Trikotfarben.
// Zuordnung: Haupt- und Zweitfarbe werden je in eine Farbfamilie eingeordnet (Weiß,
// Schwarz, Rot, Bordeaux, Orange, Gelb, Grün, Himmelblau, Blau, Lila). Gibt es das Paar,
// gilt es; sonst entscheidet die Hauptfarbe (z. B. Weiß-Rot → Weiß mit dunklem Besatz,
// Navy-Weiß → Blau-Weiß). Verzeichnis `PHOTO_INDEX.club` (scripts/photo-index.mjs).
// =============================================================================
import { PHOTO_INDEX } from './photoIndex';
import { hexToRgb } from '../ui/clubAccent';
import type { PressMotif } from './pressPhotos';

export type ClubMotif = 'fans' | 'celebration' | 'duel' | 'training' | 'youth' | 'shop' | 'stand' | 'press';
export interface PhotoColors { primary: string; secondary: string }

type Fam = 'white' | 'black' | 'red' | 'claret' | 'orange' | 'yellow' | 'green' | 'skyblue' | 'blue' | 'purple';

/** Die 16 gelieferten Farbpaare (Hauptfarbe-Zweitfarbe). */
export const CLUB_PAIRS = [
  'blue-white', 'red-white', 'green-white', 'red-black', 'black-white', 'red-blue', 'yellow-blue', 'yellow-black',
  'claret-white', 'white-black', 'skyblue-white', 'blue-yellow', 'red-yellow', 'purple-white', 'orange-black', 'green-black',
] as const;
export type ClubPair = typeof CLUB_PAIRS[number];

/** Paar, wenn es zur Hauptfarbe kein genaues gibt. */
const BY_PRIMARY: Record<Fam, ClubPair> = {
  white: 'white-black', black: 'black-white', red: 'red-white', claret: 'claret-white', orange: 'orange-black',
  yellow: 'yellow-black', green: 'green-white', skyblue: 'skyblue-white', blue: 'blue-white', purple: 'purple-white',
};

/** Pressemotiv → Vereinsfarben-Motiv (nur Motive, die es in Vereinsfarben gibt). */
export const CLUB_MOTIF_OF: Partial<Record<PressMotif, ClubMotif>> = {
  fans: 'fans', torjubel: 'celebration', zweikampf: 'duel', training: 'training', nachwuchs: 'youth',
  stadion: 'stand', pressekonferenz: 'press',
};

/** Farbfamilie eines Hex-Werts (HSL-Regeln, bewusst grob). */
export function colorFamily(hex: string): Fam {
  const c = hexToRgb(hex);
  if (!c) return 'white';
  const [r, g, b] = c.map((v) => v / 255);
  const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2, d = max - min;
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  if (l < 0.13) return 'black';
  if (s < 0.18 || d < 0.08) return l >= 0.55 ? 'white' : 'black';
  let h = 0;
  if (max === r) h = 60 * (((g - b) / d) % 6);
  else if (max === g) h = 60 * ((b - r) / d + 2);
  else h = 60 * ((r - g) / d + 4);
  if (h < 0) h += 360;
  if (h >= 345 || h < 15) return l < 0.33 ? 'claret' : 'red';
  if (h < 40) return l < 0.3 ? 'claret' : 'orange'; // Braun wirkt wie Bordeaux
  if (h < 68) return 'yellow';
  if (h < 170) return 'green';
  if (h < 255) return (h < 215 && l > 0.5) || l > 0.7 ? 'skyblue' : 'blue';
  if (h < 300) return 'purple';
  return l < 0.4 ? 'claret' : 'red'; // Magenta/Pink
}

/** Farbpaar eines Vereins. */
export function clubPair(colors: PhotoColors): ClubPair {
  const p = colorFamily(colors.primary), s = colorFamily(colors.secondary);
  const exact = `${p}-${s}` as ClubPair;
  return (CLUB_PAIRS as readonly string[]).includes(exact) ? exact : BY_PRIMARY[p];
}

const ERAS = Object.keys(PHOTO_INDEX.club).map(Number).sort((a, b) => b - a);

/** Vereinsfarben-Foto zu Jahr, Farben und Motiv oder null (Bild fehlt). */
export function clubPhoto(year: number, colors: PhotoColors | null | undefined, motif: ClubMotif): string | null {
  if (!colors) return null;
  const pair = clubPair(colors);
  const era = ERAS.find((e) => e <= year) ?? ERAS[ERAS.length - 1];
  if (era == null || !PHOTO_INDEX.club[era]?.[pair]?.includes(motif)) return null;
  return `assets/club/${era}/${pair}/${motif}.webp`;
}

// Farben des Vereins, für den die Seiten gerade Fotos zeigen (GameShell setzt sie vor dem
// Rendern: eigener Verein, in der Ansicht Nationalteam keiner).
let current: PhotoColors | null = null;
export function setPhotoClubColors(c: PhotoColors | null | undefined): void { current = c ?? null; }
export const photoClubColors = (): PhotoColors | null => current;
