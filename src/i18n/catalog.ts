// Lädt die Wörterbücher einer Sprache (eigener Programmteil, nur bei Bedarf geladen).
import type { Dict } from './engine';
import type { Lang } from './index';

export async function loadDicts(l: Lang): Promise<Dict[]> {
  if (l === 'en') return (await import('./locales/en')).default;
  if (l === 'es') return (await import('./locales/es')).default;
  if (l === 'fr') return (await import('./locales/fr')).default;
  if (l === 'pt') return (await import('./locales/pt')).default;
  if (l === 'it') return (await import('./locales/it')).default;
  return [];
}
