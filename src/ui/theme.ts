// =============================================================================
// DARSTELLUNG Hell / Dunkel (Wahl Pascal 12.12.2026): Dark Mode „Nachtholz“ als
// Alternative, Hell bleibt Standard. Einstellungen › Anzeige › Darstellung; gesetzt
// wird `data-theme="dark"` an <html> (styles/35-dark.css, darüber seit 17.12.2026 der
// Look „Obsidian-Glas“ styles/37-obsidian.css). Der Datensatz-Editor
// liest dieselbe Einstellung (editor/main.tsx).
// =============================================================================
export type Theme = 'hell' | 'dunkel';

export const THEME_DEFAULT: Theme = 'hell';

/** Darstellung an <html> setzen (Hell = kein Attribut). */
export function applyTheme(t: string | undefined): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  if (t === 'dunkel') root.dataset.theme = 'dark';
  else delete root.dataset.theme;
}
