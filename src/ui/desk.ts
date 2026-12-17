// =============================================================================
// TISCHPLATTE (Wunsch Pascal 12/2026): Holz als Seitenhintergrund hinter allen Seiten,
// darauf die Boxen als Papier (styles/31-desk.css). Sechs Hölzer, wählbar unter
// Einstellungen › Anzeige & Ton; Standard Nussbaum. Bilder: images/dossier/wood/<datei>.webp
// (+ <datei>-thumb.webp für die Auswahl). Gesetzt wird `data-desk` an <html>.
// =============================================================================

export type DeskWood = 'nussbaum' | 'eiche' | 'mahagoni' | 'teak' | 'raeuchereiche' | 'kirschbaum';

export const DESK_DEFAULT: DeskWood = 'nussbaum';

export const DESK_WOODS: readonly { id: DeskWood; label: string; file: string }[] = [
  { id: 'nussbaum', label: 'Nussbaum', file: 'walnut' },
  { id: 'eiche', label: 'Alte Eiche', file: 'oak' },
  { id: 'mahagoni', label: 'Mahagoni', file: 'mahogany' },
  { id: 'teak', label: 'Teak', file: 'teak' },
  { id: 'raeuchereiche', label: 'Räuchereiche', file: 'smoked-oak' },
  { id: 'kirschbaum', label: 'Kirschbaum', file: 'cherry' },
];

const woodOf = (id: string | undefined) => DESK_WOODS.find((w) => w.id === id) ?? DESK_WOODS[0];

/** Adresse des Holzbildes – muss exakt der Adresse in styles/31-desk.css entsprechen. */
export const deskSrc = (id: string | undefined) => `assets/dossier/wood/${woodOf(id).file}.webp`;
export const deskThumb = (id: DeskWood) => `assets/dossier/wood/${woodOf(id).file}-thumb.webp`;

/** Gewähltes Holz an <html> setzen. Seit Saphir-Lack (hell, 38-sapphire.css) und Obsidian-Glas
 *  (dunkel, 37-obsidian.css) liegt statt Holz ein Foto je Bereich hinter den Seiten; das Holz wird
 *  deshalb nicht mehr vorgeladen und in den Einstellungen nicht mehr angeboten. */
export function applyDesk(id: string | undefined): void {
  if (typeof document === 'undefined') return;
  document.documentElement.dataset.desk = woodOf(id).id;
}
