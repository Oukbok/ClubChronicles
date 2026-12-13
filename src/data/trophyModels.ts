// =============================================================================
// 3D-Pokale aus Dateien (Tripo3D, Blender …): Form → GLB unter images/trophies3d/<datei>.glb
// (im Spiel assets/trophies3d/…). Nur eingetragene Formen werden geladen; ohne Eintrag oder
// bei Ladefehlern zeigt das Spiel das gebaute Modell aus trophy3d/models.ts.
// Format: GLB, ≤ 150 000 Dreiecke, Fuß unten, Achse senkrecht (Größe egal, wird auf Höhe 1 gebracht).
// Modelle ohne eigene Werkstoffe (nur Form) bekommen die Werkstoffe des Spiels: unter `base`
// (Anteil der Höhe) der Sockel der Epoche, darüber `metal`.
// =============================================================================
import type { TrophyDesignId } from '../trophy3d/designs';

export interface TrophyModelFile {
  file: string;
  /** Werkstoff des Pokals, wenn die Datei keine Farben mitbringt (Standard: silver). */
  metal?: 'silver' | 'gold' | 'bronze' | 'chrome';
  /** Höhe des Sockels als Anteil (0–1); darunter Werkstoff des Sockels der Epoche. */
  base?: number;
  /** Eigene Farben/Texturen der Datei behalten statt der Spiel-Werkstoffe. */
  keepMaterials?: boolean;
}

/** Tripo3D Bild-zu-3D aus genau den Pokalfotos (images/trophies/), aufbereitet mit scripts/trophy3d-import.mjs. */
export const TROPHY_MODELS: Partial<Record<TrophyDesignId, TrophyModelFile>> = {
  schale: { file: 'schale', keepMaterials: true },
  ddr: { file: 'ddr', keepMaterials: true },
  teller: { file: 'teller', keepMaterials: true },
  pokal: { file: 'pokal', keepMaterials: true },
  henkel: { file: 'henkel', keepMaterials: true },
  cwc: { file: 'cwc', keepMaterials: true },
  uefa: { file: 'uefa', keepMaterials: true },
  welt: { file: 'welt', keepMaterials: true },
  stern: { file: 'stern', keepMaterials: true },
  konferenz: { file: 'konferenz', keepMaterials: true },
  halle: { file: 'halle', keepMaterials: true },
  jugend: { file: 'jugend', keepMaterials: true },
  uyl: { file: 'uyl', keepMaterials: true },
  aufstieg: { file: 'aufstieg', keepMaterials: true },
};

export const trophyModelUrl = (m: TrophyModelFile) => `assets/trophies3d/${m.file}.glb`;
