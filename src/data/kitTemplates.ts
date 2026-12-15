// =============================================================================
// Trikot-Vorlagen je Epoche (Wunsch Pascal 15.12.2026: hochwertig, mit Stoffstruktur, je Epoche)
// =============================================================================
// Jede Vorlage = Foto eines weißen Trikots (Gemini) + deckungsgleiche Farbmaske, zerlegt von
// `scripts/kits-shirt-templates.py` in images/kits/<schnitt><epoche>[l][b]_{shade,mask,mask2}.webp
// (l = lange Ärmel/Torwart, b = Rückseite). Die Lage von Rumpf und Wappen misst das Skript mit;
// sie steht in `kitTemplateGeometry.ts`. Fehlt eine Vorlage, nimmt der Renderer die der nächsten
// Epoche mit diesem Schnitt, zuletzt die alten Vorlagen (crew/vneck/polo).
// =============================================================================
import type { Kit, KitCut } from '../types';
import { CUT_GEOMETRY, type CutGeometry } from './kitStudio';
import { kitYear } from './dataset/apply';
import { TEMPLATE_GEOMETRY } from './kitTemplateGeometry';

/** Epochen der Trikots (erstes Jahr), bis zu den erwarteten Schnitten der 2030er. */
export const KIT_DECADES = [1970, 1980, 1990, 2000, 2010, 2020, 2030] as const;
export type KitDecade = typeof KIT_DECADES[number];

/** Epoche eines Jahres (vor 1970 = 1970er, nach 2039 = 2030er). */
export function decadeOf(year: number): KitDecade {
  let d: KitDecade = KIT_DECADES[0];
  for (const x of KIT_DECADES) if (year >= x) d = x;
  return d;
}

/** Epoche eines Trikots: eigenes Feld, sonst die laufende Saison. */
export function kitDecade(k: Pick<Kit, 'era'>): KitDecade {
  return k.era ? decadeOf(k.era) : decadeOf(kitYear());
}

function has(key: string): boolean { return key in TEMPLATE_GEOMETRY; }

/** Name der Vorlage (ohne _shade/_mask) für Schnitt, Epoche, lange Ärmel, Rückseite. */
export function shirtTemplate(cut: KitCut, decade: KitDecade, long = false, back = false): string {
  const suffix = (l: boolean) => (l ? 'l' : '') + (back ? 'b' : '');
  const order = [...KIT_DECADES].sort((a, b) => Math.abs(a - decade) - Math.abs(b - decade) || b - a);
  // Torwart (lange Ärmel): Epoche vor Schnitt – jede Epoche hat ein eigenes Torwarthemd
  if (long) for (const d of order) for (const c of [cut, 'crew', 'vneck', 'polo'] as KitCut[]) {
    const k = `${c}${d}${suffix(true)}`; if (has(k)) return k;
  }
  for (const l of [false]) {
    for (const d of order) { const k = `${cut}${d}${suffix(l)}`; if (has(k)) return k; }
    // anderer Schnitt derselben Epoche ist besser als die alte Vorlage
    for (const d of order) for (const c of ['crew', 'vneck', 'polo'] as KitCut[]) {
      const k = `${c}${d}${suffix(l)}`; if (has(k)) return k;
    }
  }
  return cut;
}

/** Vorlage eines Trikots. */
export function kitTemplate(k: Pick<Kit, 'cut' | 'era' | 'long'>, back = false): string {
  return shirtTemplate(k.cut ?? 'crew', kitDecade(k), !!k.long, back);
}

/** Lage von Rumpf und Wappen einer Vorlage. */
export function templateGeometry(key: string): CutGeometry {
  return TEMPLATE_GEOMETRY[key] ?? CUT_GEOMETRY[(key.match(/^(crew|vneck|polo)/)?.[1] ?? 'crew') as KitCut];
}

/** Lage von Rumpf und Wappen eines Trikots. */
export function kitGeometry(k: Pick<Kit, 'cut' | 'era' | 'long'>, back = false): CutGeometry {
  return templateGeometry(kitTemplate(k, back));
}

/** Brustsponsor-Fläche (mittig auf dem Rumpf, unter dem Wappen). */
export function sponsorRectOf(g: CutGeometry): [number, number, number, number] {
  const w = Math.min(0.3, g.bodyHalf * 1.3);
  const y = Math.max(0.33, g.crest[1] + g.crest[3] + 0.035);
  return [g.center - w / 2, y, w, 0.11];
}

/** Alle Vorlagen (Vorladen, Tests). */
export function allShirtTemplates(): string[] { return Object.keys(TEMPLATE_GEOMETRY); }
