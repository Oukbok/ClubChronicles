// =============================================================================
// FESTE TEXTE IN DER HEIMATWÄHRUNG (Wunsch Pascal: nie „DM“ oder „€“ in einem
// Spiel in England, Italien …)
// -----------------------------------------------------------------------------
// Redaktionelle Texte (Finanzberater, Briefing, Chronik, Wiki, i-Hilfe) nennen
// Beträge in D-Mark bzw. Euro. Für ein anderes Heimatland rechnet `localMoneyText`
// jeden Betrag in die Währung um, die dort im genannten Jahr galt:
//   „1988/89 rund 40 Mio. DM“ → England „13 Mio. £“, Italien „29,6 Mrd. Lire“.
// Das Jahr eines Betrags ist die letzte Jahreszahl davor in derselben Zeile,
// sonst das Jahr des Textes (`year`; im Wiki für D-Mark 1975 = Rechenbasis).
// Sätze, die von der deutschen Währung selbst handeln („Seit 2002 rechnen wir in
// Euro“), entfernt `localCurrencyText` – die Umstellungen des eigenen Landes
// meldet game/briefingChanges.ts. Deutschland bleibt unverändert.
// Ein Wortverbinder (U+2060) zwischen Zahl und Einheit nimmt einen Betrag von der
// Umrechnung aus (Wiki-Artikel zur Währung: „1 € = 1,95583 DM“).
// Nur Anzeige: Rechenwerte bleiben DM-nominal (engine/economy.ts).
// =============================================================================
import { CURRENCIES } from '../data/currencies';
import { currencyAt, DM_PER_EUR, homeCurrencyCc } from './economy';
import { exactText, isGerman } from '../i18n';

const WORDS: Record<string, number> = { eine: 1, einer: 1, zwei: 2, drei: 3, vier: 4, fünf: 5, sechs: 6, sieben: 7, acht: 8, neun: 9, zehn: 10, hundert: 100 };
const NUM = String.raw`\d{1,3}(?:\.\d{3})+(?:,\d+)?|\d+(?:,\d+)?|${Object.keys(WORDS).join('|')}`;
const MONEY = new RegExp(
  String.raw`(?<![\w.,])(${NUM})(?:(\s?[–-]\s?)(${NUM}))?[  ]?(Mio\.|Tsd\.|Mrd\.|Millionen|Million|Milliarden|Milliarde)?[  ]?(DM|D-Mark|€|Euro|EUR)(?![\wäöü-])`, 'g');
const SCALE: Record<string, number> = { 'Tsd.': 1e3, 'Mio.': 1e6, 'Mrd.': 1e9, Millionen: 1e6, Million: 1e6, Milliarden: 1e9, Milliarde: 1e9 };
/** Ungefähre Angaben: „wenige Millionen DM“ → Größenordnung in der Heimatwährung. */
const VAGUE = /\b(wenige|einige|mehrere|viele) (Millionen|Milliarden) (DM|D-Mark|Euro)(?![\wäöü-])/g;
const MAGNITUDE: [number, string][] = [[1e12, 'Billionen'], [1e9, 'Milliarden'], [1e6, 'Millionen'], [1e5, 'Hunderttausend'], [1e4, 'Zehntausend'], [0, 'Tausend']];
const YEAR = /\b(19[5-9]\d|20[0-3]\d)\b/g;

const parseDe = (s: string) => WORDS[s] ?? Number(s.replace(/\./g, '').replace(',', '.'));
const sig3 = (v: number) => Number(v.toPrecision(3));
const de = (v: number, dec: number) => v.toLocaleString('de-DE', { maximumFractionDigits: dec });

/** Stufe (Teiler, Wort) für einen Anzeigewert; `scaled` = der Quelltext nutzte Tsd./Mio./Mrd. */
function stepOf(v: number, scaled: boolean): [number, string] {
  const a = Math.abs(v);
  if (a >= 1e12) return [1e12, 'Bio. '];
  if (a >= 1e9) return [1e9, 'Mrd. '];
  if (a >= 1e6) return [1e6, 'Mio. '];
  if (a >= 1e4 && scaled) return [1e3, 'Tsd. '];
  return [1, ''];
}
function show(v: number, div: number): string {
  const x = sig3(v) / div;
  return de(x, div > 1 ? (Math.abs(x) >= 100 ? 0 : Math.abs(x) >= 10 ? 1 : 2) : Math.abs(x) >= 100 ? 0 : 2);
}

/** Das Heimatland rechnet (irgendwann bis `year` + 1) in Euro? */
function homeHasEuro(year: number): boolean {
  return (CURRENCIES[homeCurrencyCc()] ?? []).some((e) => e.code === 'EUR' && e.from <= `${year + 1}-12-31`);
}

export interface MoneyTextOpts {
  /** Jahr für D-Mark-Beträge ohne Jahreszahl davor (Wiki: 1975 = Rechenbasis). Standard `year`. */
  dmYear?: number;
}

/** Beträge in D-Mark/Euro in die Heimatwährung des genannten Jahres umrechnen (Deutschland: unverändert). */
export function localMoneyText(text: string, year: number, opts: MoneyTextOpts = {}): string {
  if (homeCurrencyCc() === 'ger' || !/DM|D-Mark|€|Euro|EUR|euro/.test(text)) return text;
  if (!isGerman()) { const spec = commaSpec(); return spec ? localMoneyTextComma(text, year, opts, spec) : localMoneyTextEn(text, year, opts); }
  const vague = (line: string) => line.replace(VAGUE, (all: string, q: string, scale: string, cur: string) => {
    const isDm = cur !== 'Euro';
    const c = currencyAt(year, `${year}-07-01`);
    if (c.code === (isDm ? 'DEM' : 'EUR')) return all;
    const v = 3 * SCALE[scale] * (isDm ? 1 : DM_PER_EUR) * c.perDM;
    return `${q} ${MAGNITUDE.find(([min]) => v >= min)![1]} ${c.unit}`;
  });
  return text.split('\n').map((line) => vague(line).replace(MONEY, (all: string, a: string, dash: string | undefined, b: string | undefined, scale: string | undefined, cur: string, at: number) => {
    if ((a in WORDS || (b != null && b in WORDS)) && !scale) return all; // „zwei Euro“ bleibt Text, nur „zwei Millionen Euro“ ist ein Betrag
    const isDm = cur === 'DM' || cur === 'D-Mark';
    // Jahr des Betrags: letzte Jahreszahl davor in der Zeile (höchstens 70 Zeichen zurück).
    let y = isDm ? opts.dmYear ?? year : year;
    const before = line.slice(Math.max(0, at - 70), at);
    for (const m of before.matchAll(YEAR)) y = Number(m[1]);
    if (isDm && y > 2001) y = 2001;
    if (!isDm && y < 1999) y = year;
    const c = currencyAt(y, `${y}-07-01`);
    if (c.code === (isDm ? 'DEM' : 'EUR')) return all;
    const f = (SCALE[scale ?? ''] ?? 1) * (isDm ? 1 : DM_PER_EUR) * c.perDM;
    const lo = parseDe(a) * f, hi = b != null ? parseDe(b) * f : null;
    const [div, word] = stepOf(hi ?? lo, !!scale);
    return `${show(lo, div)}${hi != null ? `${dash!.trim()}${show(hi, div)}` : ''} ${word}${c.unit}`;
  })).join('\n');
}

/**
 * Wie `localMoneyText`, zusätzlich fallen Sätze weg, die von D-Mark oder Euro als
 * Währung handeln und im Heimatland nicht stimmen. `null` = nichts bleibt übrig.
 */
export function localCurrencyText(text: string, year: number, opts: MoneyTextOpts = {}): string | null {
  // Englisch u. a.: erst übersetzen (deutscher Text = Schlüssel), dann Beträge im englischen Format umrechnen.
  if (!isGerman()) text = exactText(text) ?? text;
  const cc = homeCurrencyCc();
  if (cc === 'ger') return text;
  const t = localMoneyText(text, year, opts);
  const mark = cc === 'gdr' || currencyAt(year, `${year}-07-01`).code === 'DEM' ? null : /\bD-Mark\b|\b(?:die|der|eine|jede|zwei|in|zur) Mark\b|\bDeutschmarks?\b|\bthe mark\b/;
  const euro = homeHasEuro(year) ? null : /\bEuro\b|€|\bEuro-Bargeld\b|\beuros?\b/;
  if (!(mark?.test(t) || euro?.test(t))) return t;
  const keep = t.split(/(?<=[.!?])(?<!\b(?:Mio|Tsd|Mrd|Bio|ca|bzw|Nr|St|z|B)\.)\s+/).filter((s) => !(mark?.test(s) || euro?.test(s)));
  return keep.length ? keep.join(' ') : null;
}

// -----------------------------------------------------------------------------
// Englische Schreibweise: „4.5m DM“, „75,000 DM“, „€20–30m“, „2 million euros“
// -----------------------------------------------------------------------------
const NUM_EN = String.raw`\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d+(?:\.\d+)?`;
const SCALE_EN: Record<string, number> = { k: 1e3, m: 1e6, bn: 1e9, ' thousand': 1e3, ' million': 1e6, ' billion': 1e9 };
const SC_EN = String.raw`k|m|bn| thousand| million| billion`;
const MONEY_EN_SUFFIX = new RegExp(String.raw`(?<![\w.,€])(${NUM_EN})(?:(\s?[–-]\s?)(${NUM_EN}))?(${SC_EN})?[  ]?(DM|D-Mark|Deutschmarks?|€|euros?|EUR)(?![\w-])`, 'g');
const MONEY_EN_PREFIX = new RegExp(String.raw`(?:€|EUR\s?|DM\s?)(${NUM_EN})(?:(\s?[–-]\s?)(${NUM_EN}))?(${SC_EN})?(?![\w])`, 'g');
const parseEn = (s: string) => Number(s.replace(/,/g, ''));
function stepEn(v: number, scaled: boolean): [number, string] {
  const a = Math.abs(v);
  if (a >= 1e9) return [1e9, 'bn'];
  if (a >= 1e6) return [1e6, 'm'];
  if (a >= 1e4 && scaled) return [1e3, 'k'];
  return [1, ''];
}
function showEn(v: number, div: number): string {
  const x = sig3(v) / div;
  return x.toLocaleString('en-GB', { maximumFractionDigits: div > 1 ? (Math.abs(x) >= 100 ? 0 : Math.abs(x) >= 10 ? 1 : 2) : Math.abs(x) >= 100 ? 0 : 2 });
}
function localMoneyTextEn(text: string, year: number, opts: MoneyTextOpts): string {
  const conv = (line: string, at: number, all: string, a: string, dash: string | undefined, b: string | undefined, scale: string | undefined, isDm: boolean) => {
    let y = isDm ? opts.dmYear ?? year : year;
    for (const m of line.slice(Math.max(0, at - 70), at).matchAll(YEAR)) y = Number(m[1]);
    if (isDm && y > 2001) y = 2001;
    if (!isDm && y < 1999) y = year;
    const c = currencyAt(y, `${y}-07-01`);
    if (c.code === (isDm ? 'DEM' : 'EUR')) return all;
    const f = (SCALE_EN[scale ?? ''] ?? 1) * (isDm ? 1 : DM_PER_EUR) * c.perDM;
    const lo = parseEn(a) * f, hi = b != null ? parseEn(b) * f : null;
    const [div, word] = stepEn(hi ?? lo, !!scale);
    return `${showEn(lo, div)}${hi != null ? `${dash!.trim()}${showEn(hi, div)}` : ''}${word} ${c.unit}`;
  };
  return text.split('\n').map((line) => line
    .replace(MONEY_EN_PREFIX, (all: string, a: string, dash: string | undefined, b: string | undefined, scale: string | undefined, at: number) =>
      conv(line, at, all, a, dash, b, scale, all.startsWith('DM')))
    .replace(MONEY_EN_SUFFIX, (all: string, a: string, dash: string | undefined, b: string | undefined, scale: string | undefined, cur: string, at: number) =>
      conv(line, at, all, a, dash, b, scale, cur === 'DM' || cur === 'D-Mark' || cur.startsWith('Deutschmark')))).join('\n');
}

// -----------------------------------------------------------------------------
// Sprachen mit Dezimalkomma (es, fr, pt …): „2,5 millones de DM“, „75 000 DM“, „4,5 M €“.
// Wörter je Sprache aus code-terms.json: „Mio.@money“ = „millones|millón|M“ (erste Form = Ausgabe,
// weitere werden erkannt; eine Form ohne Kleinbuchstaben gilt als Kurzform), ebenso „Tsd.@money“,
// „Mrd.@money“, „Bio.@money“; „DM@money“, „Euro@money“ = erkannte Währungswörter; „von@money“ =
// Bindewort zwischen Langwort ab Million und Währung („de“). Fehlt „Mio.@money“, gilt die englische Schreibweise.
// -----------------------------------------------------------------------------
interface CommaSpec { scale: [string, number, string[]][]; dm: string[]; eur: string[]; of: string; re: RegExp }
let specCache: { key: string; spec: CommaSpec | null } | null = null;
const reEsc = (x: string) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
function commaSpec(): CommaSpec | null {
  const mio = exactText('Mio.@money');
  const key = `${mio}|${exactText('DM@money')}`;
  if (specCache?.key === key) return specCache.spec;
  let spec: CommaSpec | null = null;
  if (mio) {
    const forms = (k: string) => (exactText(k) ?? '').split('|').map((x) => x.trim()).filter(Boolean);
    const scale: [string, number, string[]][] = ([['Tsd.', 1e3], ['Mio.', 1e6], ['Mrd.', 1e9], ['Bio.', 1e12]] as const)
      .map(([k, f]) => [k, f, forms(`${k}@money`)] as [string, number, string[]]).filter((x) => x[2].length);
    const dm = forms('DM@money').length ? forms('DM@money') : ['DM'];
    const eur = forms('Euro@money').length ? forms('Euro@money') : ['€', 'euros', 'euro', 'EUR'];
    const of = exactText('von@money') ?? '';
    const num = String.raw`\d{1,3}(?:[.  \u202f]\d{3})+(?:,\d+)?|\d+(?:,\d+)?`;
    const sc = scale.flatMap((x) => x[2]).sort((a, b) => b.length - a.length).map(reEsc).join('|');
    const cur = [...dm, ...eur].sort((a, b) => b.length - a.length).map(reEsc).join('|');
    const ofRe = of ? `(?:${reEsc(of)}\\s)?` : '';
    const re = new RegExp(String.raw`(?<![\w.,])(${num})(?:(\s?[–-]\s?)(${num}))?(?:[  \u202f](${sc}))?[  \u202f]?${ofRe}(${cur})(?![\p{L}\d-])`, 'gu');
    spec = { scale, dm, eur, of, re };
  }
  specCache = { key, spec };
  return spec;
}
const parseComma = (s: string) => Number(s.replace(/[.  \u202f]/g, '').replace(',', '.'));
function localMoneyTextComma(text: string, year: number, opts: MoneyTextOpts, spec: CommaSpec): string {
  const loc = (v: number, dec: number) => v.toLocaleString('de-DE', { maximumFractionDigits: dec }); // Gebietsschema der Sprache (i18n/locale.ts)
  return text.split('\n').map((line) => line.replace(spec.re, (all: string, a: string, dash: string | undefined, b: string | undefined, sw: string | undefined, cur: string, at: number) => {
    const isDm = spec.dm.includes(cur);
    let y = isDm ? opts.dmYear ?? year : year;
    for (const m of line.slice(Math.max(0, at - 70), at).matchAll(YEAR)) y = Number(m[1]);
    if (isDm && y > 2001) y = 2001;
    if (!isDm && y < 1999) y = year;
    const c = currencyAt(y, `${y}-07-01`);
    if (c.code === (isDm ? 'DEM' : 'EUR')) return all;
    const hit = sw ? spec.scale.find((x) => x[2].includes(sw)) : undefined;
    const long = !!sw && /\p{Ll}/u.test(sw);
    const f = (hit?.[1] ?? 1) * (isDm ? 1 : DM_PER_EUR) * c.perDM;
    const lo = parseComma(a) * f, hi = b != null ? parseComma(b) * f : null;
    const v = Math.abs(hi ?? lo);
    const st = [...spec.scale].reverse().find((x) => v >= x[1] && (x[1] > 1e3 || hit?.[1] === 1e3));
    const div = st?.[1] ?? 1;
    const word = st ? (long ? st[2].find((w) => /\p{Ll}/u.test(w)) ?? st[2][0] : st[2].find((w) => !/\p{Ll}/u.test(w)) ?? st[2][0]) : '';
    const one = (x: number) => { const y2 = sig3(x) / div; return loc(y2, div > 1 ? (Math.abs(y2) >= 100 ? 0 : Math.abs(y2) >= 10 ? 1 : 2) : Math.abs(y2) >= 100 ? 0 : 2); };
    const joint = div >= 1e6 && /\p{Ll}/u.test(word) && spec.of ? ` ${spec.of} ` : ' ';
    return `${one(lo)}${hi != null ? `${dash!.trim()}${one(hi)}` : ''}${word ? ` ${word}` : ''}${joint}${c.unit}`;
  })).join('\n');
}
