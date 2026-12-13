// =============================================================================
// SPRACHSCHICHT – öffentliche Schnittstelle
// =============================================================================
// • `initI18n()` einmal vor dem ersten Rendern (main.tsx, editor/main.tsx): liest die
//   Sprache aus den Einstellungen (fehlt sie: Systemsprache, Wahl Pascal 11.12.2026),
//   lädt das Wörterbuch und schaltet die Übersetzung der Oberfläche ein (dom.ts).
// • `t('Deutscher Text', …werte)` für Texte außerhalb des DOM (Fenstertitel, Canvas,
//   Bestätigungsfragen) und für Wörter, die die Automatik bewusst auslässt (AMBIGUOUS).
// • `setLanguage('en')` wechselt sofort, ohne Neuladen.
// Deutsch ist die Quellsprache: Bei 'de' läuft nichts davon, das Spiel bleibt unverändert.
// Neue Sprache: Ordner src/i18n/locales/<code>/ + Eintrag in LANGUAGES + loader in catalog.ts.
// Ablauf für Übersetzer: docs/systems/i18n.md.
// =============================================================================
import { buildCatalog, format, formatKey, translateWith, type Catalog } from './engine';
import { loadDicts } from './catalog';
import { installDomTranslation, refreshDom, uninstallDomTranslation } from './dom';
import { installLocalePatch } from './locale';

export type Lang = 'de' | 'en' | 'es' | 'fr' | 'pt' | 'it';
export const LANGUAGES: { id: Lang; label: string }[] = [
  { id: 'de', label: 'Deutsch' },
  { id: 'en', label: 'English' },
  { id: 'es', label: 'Español' },
  { id: 'fr', label: 'Français' },
  { id: 'pt', label: 'Português (Brasil)' },
  { id: 'it', label: 'Italiano' },
];
/** Gebietsschema je Sprache (Zahlen, Daten). */
const NUM_LOCALE: Record<Lang, string> = { de: 'de-DE', en: 'en-GB', es: 'es-ES', fr: 'fr-FR', pt: 'pt-BR', it: 'it-IT' };
const isLang = (x: unknown): x is Lang => typeof x === 'string' && Object.prototype.hasOwnProperty.call(NUM_LOCALE, x);

/** Mehrzahl-Endung je Sprache für Wörter, an die der Code eine deutsche Endung hängt („{0} Jahr{1}“). */
const PLURAL: Partial<Record<Lang, (w: string) => string>> = {
  en: (w) => (/(s|x|z|ch|sh)$/i.test(w) ? 'es' : 's'),
  es: (w) => (/[aeiouáéó]$/i.test(w) ? 's' : 'es'),
  pt: (w) => (/[aeiouáéóãõê]$/i.test(w) ? 's' : 'es'),
  fr: (w) => (/[sxz]$/i.test(w) ? '' : /(eau|au|eu)$/i.test(w) ? 'x' : 's'),
  // Italienisch ändert den Endvokal (anno → anni, giornata → giornate, stagione → stagioni); U+0008 löscht den
  // letzten Buchstaben (engine.ts `backspace`). Endbetonte Wörter, Fremdwörter auf Konsonant und -ie bleiben.
  it: (w) => (/[àèéìòù]$|[^aeiou]$|ie$/i.test(w) ? '' : /io$/i.test(w) ? '\u0008' : /[cg]a$/i.test(w) ? '\u0008he' : /a$/i.test(w) ? '\u0008e' : '\u0008i'),
};

let lang: Lang = 'de';
let catalog: Catalog | null = null;
const listeners = new Set<(l: Lang) => void>();

export const getLang = (): Lang => lang;
export const isGerman = () => lang === 'de';
/** Dezimaltrennzeichen der Sprache: Code schreibt `x.toFixed(1).replace('.', decSep())`. */
export const decSep = () => (lang === 'en' ? '.' : ',');
/** Gebietsschema für Zahlen/Daten der aktuellen Sprache. */
export const numLocale = () => NUM_LOCALE[lang];

/** Systemsprache (Browser/Electron): eine angebotene Sprache, sonst Englisch. */
export function systemLang(): Lang {
  // Automatisierte Tests (Playwright, navigator.webdriver) starten auf Deutsch: sie suchen deutsche
  // Knopftexte. Englisch testen: Einstellung `language: 'en'` vorher in localStorage setzen.
  if (typeof navigator !== 'undefined' && navigator.webdriver) return 'de';
  const langs = typeof navigator !== 'undefined' ? (navigator.languages?.length ? navigator.languages : [navigator.language]) : [];
  const code = (langs[0] ?? '').toLowerCase().slice(0, 2);
  return isLang(code) ? code : 'en';
}

export function resolveLang(setting: string | undefined | null): Lang {
  return isLang(setting) ? setting : systemLang();
}

/** Übersetzt einen Text (ohne Treffer: Original); Werte für {0}, {1} … */
export function t(de: string, ...args: unknown[]): string {
  if (!catalog) return format(de, args);
  const hit = translateWith(catalog, de);
  return hit == null ? format(de, args) : formatKey(catalog, de, hit, args);
}

/** Übersetzt beliebigen fertigen Text, falls bekannt (sonst unverändert). */
export function tr(text: string): string {
  if (!catalog) return text;
  return translateWith(catalog, text) ?? text;
}

/** Doppeldeutiges Wort mit Zusammenhang: zuerst „Wort@ctx“, sonst wie t(). Beispiel:
 *  tx('Abschluss', 'attr') = „Finishing“, ohne Zusammenhang „Wrap-up“ (Saisonende). */
export function tx(de: string, ctx: string): string {
  if (!catalog) return de;
  return translateWith(catalog, `${de}@${ctx}`) ?? translateWith(catalog, de) ?? de;
}

/** Nur der wörtliche Eintrag (ohne Muster) oder null – für Grammatik-Regeln mit #symbol#/{slot}. */
export function exactText(text: string): string | null {
  if (!catalog) return null;
  return catalog.exact.get(text.replace(/\s+/g, " ").trim()) ?? null;
}

/** Nur für die DOM-Automatik: Übersetzung oder null. */
export function lookupText(text: string): string | null {
  return catalog ? translateWith(catalog, text) : null;
}

/** Eine Zeile „Wettbewerb: Runde: Ereignis“: wörtlich, sonst je Abschnitt zwischen den Doppelpunkten. */
export function trLine(text: string): string {
  if (!catalog || !text.trim()) return text;
  const whole = exactText(text);
  if (whole != null) return whole;
  if (!text.includes(': ')) return lookupText(text) ?? text;
  return text.split(': ').map((x) => exactText(x) ?? lookupText(x) ?? x).join(': ');
}

/** Mehrzeiliger Text (Meldungen, Kalender-Tooltips): wörtlich als Ganzes, sonst Zeile für Zeile,
 *  Aufzählungen „• Titel – Text“ je Teil. Muster greifen so nie über Zeilen hinweg. null = nichts übersetzt. */
export function lookupLines(text: string): string | null {
  if (!catalog) return null;
  if (!text.includes('\n')) return lookupText(text);
  const whole = exactText(text);
  if (whole != null) return whole;
  let any = false;
  let miss = false;
  const part = (s: string) => exactText(s) ?? lookupText(s);
  // Zeilen „Wettbewerb: Runde: Ereignis“ je Abschnitt, damit kein Muster über die Doppelpunkte greift.
  const one = (s: string) => {
    if (!/[A-Za-zÄÖÜäöüß]{2}/.test(s)) return s;
    const r = exactText(s) ?? lookupText(s);
    if (r != null) { any = true; return r; }
    if (!s.includes(': ')) { miss = true; return s; }
    return s.split(': ').map((x) => { const y = part(x); if (y != null) any = true; else if (/[a-zäöüß]{3}/.test(x)) miss = true; return y ?? x; }).join(': ');
  };
  const out = text.split('\n').map((l) => {
    const m = /^(\s*•\s*)(.*)$/.exec(l);
    if (!m) return one(l);
    const r = lookupText(m[2]);
    if (r != null) { any = true; return m[1] + r; }
    // Titel mit eigenem Gedankenstrich („A – B – Text“): die Teilung nehmen, bei der beide Teile bekannt sind.
    const cuts = [...m[2].matchAll(/ – /g)].map((x) => x.index!);
    for (const c of cuts.slice(1)) {
      const a = part(m[2].slice(0, c)); const b = part(m[2].slice(c + 3));
      if (a != null && b != null) { any = true; return `${m[1]}${a} – ${b}`; }
    }
    const d = /^(.*?) – (.*)$/.exec(m[2]);
    return d ? `${m[1]}${one(d[1])} – ${one(d[2])}` : one(l);
  }).join('\n');
  if (!miss) return any ? out : null;
  // Nicht jede Zeile bekannt: vielleicht kennt das Wörterbuch die Meldung als Ganzes (Zeilenumbruch = Leerzeichen).
  return lookupText(text) ?? (any ? out : null);
}

async function activate(l: Lang) {
  const dicts = l === 'de' ? [] : await loadDicts(l);
  lang = l;
  undo = [];
  const own = content?.[l];
  if (l === 'de' && !(own && Object.keys(own).length)) {
    catalog = null;
    uninstallDomTranslation();
    return;
  }
  catalog = buildCatalog(dicts);
  catalog.plural = PLURAL[l];
  applyContent();
  if (l !== 'de') installLocalePatch(numLocale);
  installDomTranslation();
}

// ---------------------------------------------------------------------------
// Texte des Datensatzes je Sprache (Feld `i18n` im Datensatz: Sprache → { Grundtext: Übersetzung }).
// Sie liegen über den Wörterbüchern des Spiels; so lassen sich Inhalte (Chronik, Ligen, Pressefragen …)
// in jeder Sprache pflegen, auch in solchen, die das Spiel selbst noch nicht anbietet.
// ---------------------------------------------------------------------------
export type ContentTexts = Record<string, Record<string, string>>;
let content: ContentTexts | undefined;
/** Vorige Einträge der überschriebenen Schlüssel (zum Zurücknehmen). */
let undo: [string, string | undefined][] = [];
const normKey = (s: string) => s.replace(/\s+/g, ' ').trim();

function applyContent(): void {
  if (!catalog) return;
  for (const [k, v] of undo.reverse()) { if (v === undefined) catalog.exact.delete(k); else catalog.exact.set(k, v); }
  undo = [];
  for (const [k0, v] of Object.entries(content?.[lang] ?? {})) {
    const k = normKey(k0);
    if (!k || !v) continue;
    undo.push([k, catalog.exact.get(k)]);
    catalog.exact.set(k, v);
  }
  catalog.cache.clear();
}

/** Setzt die Texte des aktiven Datensatzes (oder der Arbeitskopie im Editor); `undefined` = keine. */
export function setContentTexts(c: ContentTexts | undefined): void {
  content = c;
  const own = c?.[lang];
  if (!catalog && lang === 'de' && own && Object.keys(own).length) {
    catalog = buildCatalog([]);
    installDomTranslation();
  }
  applyContent();
  if (catalog) refreshDom();
}

/** Übersetzung des Spiels ohne die Texte des Datensatzes (Editor: Vorschlag neben dem Feld). */
export function builtinText(text: string): string | null {
  if (!catalog) return null;
  const k = normKey(text);
  const mine = undo.find((u) => u[0] === k);
  if (mine) return mine[1] ?? null;
  return translateWith(catalog, text);
}

/** Übersetzer einer beliebigen Spielsprache, unabhängig von der angezeigten (Editor: Vorschlag je Inhaltssprache). */
export async function builtinFor(code: string): Promise<(text: string) => string | null> {
  if (!LANGUAGES.some((x) => x.id === code) || code === 'de') return () => null;
  const c = buildCatalog(await loadDicts(code as Lang));
  c.plural = PLURAL[code as Lang];
  return (text) => translateWith(c, text);
}

export async function initI18n(setting: string | undefined | null): Promise<void> {
  try {
    await activate(resolveLang(setting));
    if (typeof document !== 'undefined') document.documentElement.lang = lang;
  } catch (e) {
    console.error('Sprachdateien konnten nicht geladen werden', e);
    lang = 'de';
  }
}

export async function setLanguage(l: Lang): Promise<void> {
  if (l === lang) return;
  await activate(l);
  if (typeof document !== 'undefined') document.documentElement.lang = lang;
  refreshDom();
  listeners.forEach((f) => f(lang));
}

export function onLanguageChange(f: (l: Lang) => void): () => void {
  listeners.add(f);
  return () => listeners.delete(f);
}

// Für Tests (tests/i18n-coverage.mjs): Sprache von außen umschalten.
if (typeof window !== 'undefined') (window as unknown as { __setLang?: (l: Lang) => Promise<void> }).__setLang = setLanguage;
