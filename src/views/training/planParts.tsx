import { TrainingBlock } from '../../types';

// =============================================================================
// Kleine Helfer des Trainingsplans: Kurznamen der Bausteine, Intensitätsstufe,
// Name der Bausteingruppe. Felder und Bausteinauswahl: plan/TeamTab.tsx.
// =============================================================================

/** Kurznamen für Kacheln. */
export const BLOCK_SHORT: Record<string, string> = {
  ausdauerlauf: 'Ausdauer', kondition: 'Kondition', sprinttraining: 'Sprint', beweglichkeit: 'Koordination',
  krafttraining: 'Kraft', technik: 'Technik', dribbling: 'Dribbling', passspiel: 'Passspiel', flanken: 'Flanken',
  torschuss: 'Torschuss', kopfball: 'Kopfball', verteidigung: 'Zweikampf', taktik: 'Taktik', spielform: 'Spielform',
  torwart: 'Torwart', standards: 'Standards', mental: 'Mental', regeneration: 'Regeneration', pressing: 'Pressing',
  videoanalyse: 'Video', athletik: 'Athletik',
};

const INT_TICKS: Record<TrainingBlock['intensity'], number> = { low: 1, medium: 2, high: 3 };
/** Intensität 0–3 (erholende Bausteine 0). */
export const intLevel = (b: TrainingBlock) => (b.load < 0 ? 0 : INT_TICKS[b.intensity]);
export const KIND_LABEL: Record<string, string> = { fit: 'Fitness', tech: 'Technik', tac: 'Taktik', misc: 'Sonstiges' };
