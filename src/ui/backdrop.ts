// =============================================================================
// HINTERGRUNDBILD JE BEREICH UND EPOCHE (Wunsch Pascal 17.12.2026, heller Look Saphir-Lack)
// Hinter den Seiten liegt statt Holz ein Foto: je Hauptmenü-Bereich ein Motiv (Büro, Kabine,
// Trainingsplatz …), je Jahrzehnt 1970er–2030er eine eigene Fassung. Bilder:
// images/backdrops/<epoche>/<bereich>.webp (Gemini, 1456×819). „Automatisch“ nimmt das
// Jahrzehnt des Spieldatums; gewählt wird über das Bildsymbol links im Footer
// (shell/BackdropPicker.tsx), gespeichert in AppSettings.backdropEra.
// Gesetzt wird die Variable --sa-photo an <html>; 38-sapphire.css legt sie als --desk-wood.
// Im Dunkeln (Obsidian-Glas) bleibt das Stadion bei Nacht (37-obsidian.css).
// =============================================================================

export type BackdropEra = '1970' | '1980' | '1990' | '2000' | '2010' | '2020' | '2030';
export type BackdropSetting = 'auto' | BackdropEra;

export const BACKDROP_ERAS: readonly BackdropEra[] = ['1970', '1980', '1990', '2000', '2010', '2020', '2030'];

/** Hauptbereiche (Schlüssel aus MENU_STRUCTURE, Nationalteam-Bereiche ohne „nt-“). */
const AREA_FILE: Record<string, string> = {
  zentrale: 'zentrale', aufstellung: 'aufstellung', team: 'aufstellung', kader: 'kader', training: 'training',
  jugend: 'jugend', transfers: 'transfers', scout: 'transfers', finanzen: 'finanzen', verein: 'verein',
  statistiken: 'statistiken', stats: 'statistiken', privat: 'privat',
};

/** Jahrzehnt eines Jahres, begrenzt auf 1970er–2030er. */
export function eraOfYear(year: number): BackdropEra {
  const d = Math.floor(year / 10) * 10;
  return String(Math.min(2030, Math.max(1970, d))) as BackdropEra;
}

export const resolveEra = (setting: BackdropSetting | undefined, year: number): BackdropEra =>
  setting && setting !== 'auto' && BACKDROP_ERAS.includes(setting) ? setting : eraOfYear(year);

/** Bildadresse (absolut, damit sie als Variable an <html> überall gleich aufgelöst wird). */
export function backdropSrc(era: BackdropEra, area: string | undefined): string {
  const file = AREA_FILE[area ?? ''] ?? 'zentrale';
  const rel = `assets/backdrops/${era}/${file}.webp`;
  return typeof document === 'undefined' ? rel : new URL(rel, document.baseURI).href;
}

let curArea: string | undefined;
let curEra: BackdropEra = '1970';

function apply(): void {
  if (typeof document === 'undefined') return;
  const el = document.documentElement;
  if (curArea) el.dataset.area = curArea; else delete el.dataset.area;
  el.dataset.era = curEra;
  el.style.setProperty('--sa-photo', `url("${backdropSrc(curEra, curArea)}")`);
}

/** Bereich setzen (shell/HeaderBar.tsx, aus dem aktiven Hauptmenüpunkt). */
export function setBackdropArea(area: string | undefined): void {
  if (area === curArea) return;
  curArea = area;
  apply();
}

/** Epoche setzen (Einstellung + Spieljahr). */
export function setBackdropEra(setting: BackdropSetting | undefined, year: number): void {
  const e = resolveEra(setting, year);
  if (e === curEra && document.documentElement.style.getPropertyValue('--sa-photo')) return;
  curEra = e;
  apply();
}

/** Außerhalb des Spiels (Startbildschirm): Bereich vergessen, Variable entfernen → Standardbild aus dem CSS. */
export function clearBackdrop(): void {
  if (typeof document === 'undefined') return;
  curArea = undefined;
  const el = document.documentElement;
  delete el.dataset.area; delete el.dataset.era;
  el.style.removeProperty('--sa-photo');
}
