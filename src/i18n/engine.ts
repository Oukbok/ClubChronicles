// =============================================================================
// SPRACHSCHICHT – Übersetzungs-Kern (rein, ohne DOM; auch in Node-Tests nutzbar)
// =============================================================================
// Schlüssel ist der deutsche Originaltext („Quelltext als Schlüssel“, wie gettext):
// Deutsch bleibt im Code unverändert, jede weitere Sprache ist ein Wörterbuch
// Deutsch → Zielsprache (src/i18n/locales/<sprache>/*.json).
//
// Zwei Arten von Einträgen:
//  • fest:    "Spieltempo": "Match speed"
//  • Muster:  "{0} Spieler": "{0} players" – {0}, {1} … stehen für beliebigen Text
//             (Zahlen, Namen, weitere Textteile). Eingesetzte Teile werden ihrerseits
//             übersetzt, wenn das Wörterbuch sie kennt (z. B. Positionsnamen).
// Leerraum wird vor dem Nachschlagen zusammengefasst; führender/folgender Leerraum
// des Originals bleibt erhalten.
// =============================================================================

export type Dict = Record<string, string>;

interface Pattern {
  re: RegExp; out: string; lit: number; holes: number;
  /** Lücken, an die direkt die nächste Lücke anschließt („{1}{2}“). */
  pairs?: number[];
  /** Lücken, die in der Ausgabe fehlen (Endungen wie „Jahr{1}“). */
  drop?: number[];
  /** Lücken direkt an einem Wort des Schlüssels („Jahr{1}“): dort setzt der Code deutsche Endungen ein. */
  ends?: number[];
  /** Lücken, die als Anzahl vor einem Wort stehen („{0} Jahr{1}“): bestimmen Einzahl/Mehrzahl der Endung. */
  counts?: number[];
  /** Lücken in Anführungszeichen („{0}“): wörtliche Rede, darf Fließtext sein. */
  quoted?: number[];
}

export interface Catalog {
  exact: Map<string, string>;
  /** Muster je Stichwort (längstes Wort des Musters, klein). */
  byWord: Map<string, Pattern[]>;
  /** Muster ohne Wort (nur Satzzeichen + Platzhalter), z. B. „{0} ({1})“. */
  generic: Pattern[];
  cache: Map<string, string | null>;
  /** Mehrzahl-Endung der Zielsprache für ein übersetztes Wort („año“ → „s“); fehlt sie, bleibt die Endung leer. */
  plural?: (word: string) => string;
}

const HOLE = /\{(\d+)\}/g;
/** Lücken im Schlüssel: {0} … oder benannt wie in Datenvorlagen ({club}, {year}). */
const KEY_HOLE = /\{(\d+|[a-z][A-Za-z]*)\}/g;
const HAS_KEY_HOLE = /\{(\d+|[a-z][A-Za-z]*)\}/;
const WORD = /[A-Za-zÄÖÜäöüßÀ-ÿ]{3,}/g;
export const norm = (s: string) => s.replace(/\s+/g, ' ').trim();
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function compile(key: string, out: string): Pattern | null {
  const parts = key.split(KEY_HOLE); // [lit, name, lit, name, lit …]
  let src = '^';
  let lit = 0;
  let holes = 0;
  const order: string[] = [];
  const pairs: number[] = [];
  const ends: number[] = [];
  const counts: number[] = [];
  const quoted: number[] = [];
  for (let i = 0; i < parts.length; i++) {
    if (i % 2 === 0) { src += esc(parts[i]); lit += parts[i].trim().length; }
    else {
      // Lücke direkt an einem Zeichen oder einer anderen Lücke („({2}{3})“, „.{1}“, „weitere{1}“) ist ein
      // wahlweiser Zusatz der Quelle und darf leer sein; eine frei stehende Lücke braucht Inhalt.
      const prev = parts[i - 1] ?? '';
      const glued = i > 1 && (prev === '' || /\S$/.test(prev));
      if (i > 1 && prev === '') pairs.push(holes - 1);
      if (/\p{L}$/u.test(prev)) ends.push(holes);
      if (prev.endsWith('„') && (parts[i + 1] ?? '').startsWith('“')) quoted.push(holes);
      if ((i === 1 || /(^|\s)$/.test(prev)) && /^ \p{L}/u.test(parts[i + 1] ?? '')) counts.push(holes);
      src += glued ? '(.*?)' : '(.+?)'; holes++; order.push(parts[i]);
    }
  }
  if (!holes) return null;
  // Ausgabe: {n}/{name} bezieht sich auf die gleichnamige Lücke im Schlüssel (nicht auf die Reihenfolge).
  const map = new Map<string, number>();
  order.forEach((n, i) => { if (!map.has(n)) map.set(n, i); });
  const o = out.replace(KEY_HOLE, (m, n) => (map.has(n) ? `{${map.get(n)}}` : m));
  const drop = order.map((n, i) => (map.get(n) === i && !o.includes(`{${i}}`) ? i : -1)).filter((i) => i >= 0);
  return { re: new RegExp(src + '$', 's'), out: o, lit, holes, ...(pairs.length ? { pairs } : {}), ...(drop.length ? { drop } : {}),
    ...(ends.length ? { ends, counts } : {}), ...(quoted.length ? { quoted } : {}) };
}

export function buildCatalog(dicts: Dict[]): Catalog {
  const exact = new Map<string, string>();
  const byWord = new Map<string, Pattern[]>();
  const generic: Pattern[] = [];
  for (const d of dicts) {
    for (const [k0, v] of Object.entries(d)) {
      if (!v) continue;
      const k = norm(k0);
      if (!k) continue;
      if (!HAS_KEY_HOLE.test(k)) { exact.set(k, v); continue; }
      exact.set(k, v); // auch die Vorlage selbst (vor dem Einsetzen) wörtlich
      const p = compile(k, v);
      if (!p) continue;
      const words = k.replace(KEY_HOLE, ' ').match(WORD);
      if (!words) { if (p.holes <= 3) generic.push(p); continue; }
      const w = words.reduce((a, b) => (b.length > a.length ? b : a)).toLowerCase();
      const list = byWord.get(w) ?? [];
      list.push(p);
      byWord.set(w, list);
    }
  }
  for (const l of byWord.values()) l.sort((a, b) => b.lit - a.lit);
  generic.sort((a, b) => b.lit - a.lit);
  return { exact, byWord, generic, cache: new Map() };
}

// Namensteile, die klein geschrieben sein dürfen (von Beethoven, van der Berg …).
const PARTICLE = new Set(['von', 'van', 'der', 'den', 'des', 'del', 'della', 'dos', 'das', 'ter', 'ten', 'zu', 'bin', 'ibn', 'le', 'la', 'de', 'da', 'di', 'du', 'al', 'el']);
// Buchstaben aller Schriften zählen als Wortanfang (Šenk, Łukasz, Çelik sind Namen, kein Fließtext).
// Nach Apostroph oder Bindestrich beginnt kein neues Wort (Del'rath, Sung-hyun sind Namen).
const LOWER_WORD = /(^|[^\p{L}'’-])([a-zäöüß][a-zäöüßà-ÿ]{2,})/gu;

/** Unübersetzter eingesetzter Teil, der nach deutschem Fließtext aussieht (klein geschriebene Wörter)? */
// Englische Füllwörter in schon übersetzten Teilen (z. B. „Finishing and Vision“) sind kein Deutsch.
const EN_SMALL = new Set(['and', 'the', 'for', 'with', 'from', 'per', 'yrs', 'min', 'max', 'pts', 'not', 'now', 'all', 'one']);

function looksLikeProse(v: string): boolean {
  // Beginnt der eingesetzte Teil mit einem deutschen Artikel („der Landesmeister: Viertelfinale“), ist er
  // ein unübersetzter Satzteil und kein Name – sonst würde „Pokal {0}“ daraus „Cup der Landesmeister“ machen.
  if (/^(der|die|das|des|dem|den|eine?[mnrs]?|im|am|an|zum|zur|vom|beim) \S/.test(v)) return true;
  for (const m of v.matchAll(LOWER_WORD)) if (!PARTICLE.has(m[2]) && !EN_SMALL.has(m[2])) return true;
  return false;
}

const count = (v: string, ch: string) => v.split(ch).length - 1;

/** Setzt die Lücken ein; null, wenn ein Teil deutscher Fließtext bliebe (dann passt das Muster nicht). */
function fill(p: Pattern, m: RegExpExecArray, c: Catalog, depth: number, needAny = false): string | null {
  let ok = true;
  let any = false;
  // Zwei Lücken direkt hintereinander („{1}{2}“): die Regex teilt beliebig, hier die Teilung suchen,
  // bei der beide Teile bekannt oder Namen sind (erster Teil möglichst lang).
  if (p.pairs && depth < 3) {
    const fine = (v: string) => !v.trim() || lookup(c, v.trim(), depth + 1) != null || !looksLikeProse(v);
    for (const a of p.pairs) {
      const s = (m[a + 1] ?? '') + (m[a + 2] ?? '');
      if (fine(m[a + 1] ?? '') && fine(m[a + 2] ?? '')) continue;
      for (let k = s.length; k >= 0; k--) {
        if (k !== s.length && k !== 0 && s[k] !== ' ' && !/[,.;:(]/.test(s[k])) continue;
        if (fine(s.slice(0, k)) && fine(s.slice(k))) { m[a + 1] = s.slice(0, k); m[a + 2] = s.slice(k); break; }
      }
    }
  }
  const out = p.out.replace(HOLE, (_, n, at: number, str: string) => {
    const v = m[Number(n) + 1] ?? '';
    if (p.ends?.includes(Number(n))) {
      const e = ending(c, v, Number(n), p.counts ?? [], (j) => m[j + 1] ?? '', str.slice(0, at));
      if (e != null) return e;
    }
    const core = v.trim();
    const t = depth < 3 && core ? lookup(c, core, depth + 1) : null;
    if (t != null) { any = true; return v === core ? t : v.replace(core, () => t); }
    // Unübersetzter Teil mit offener Klammer („Provinztour (31“): das Muster hat mitten im Ausdruck geschnitten.
    if (p.quoted?.includes(Number(n))) return v;
    if (looksLikeProse(v) || count(v, '(') !== count(v, ')') || count(v, '„') !== count(v, '“')) ok = false;
    return v;
  });
  // Lücken, die im Ausgabetext fehlen, verschlucken nur Endungen („Jahr{1}“ = „e“), nie ganze Satzteile.
  if (ok && p.drop) {
    for (const i of p.drop) {
      const v = m[i + 1] ?? '';
      if (v.length > 3 || /[\s,]/.test(v)) { ok = false; break; }
    }
  }
  if (!ok || (needAny && !any)) return null;
  return backspace(out);
}

/** Endungen, die den letzten Buchstaben des Worts ersetzen (Italienisch „anno“ → „anni“): die Regel in `PLURAL`
 *  liefert dafür U+0008 vor der neuen Endung; hier fällt der Buchstabe davor weg. */
const backspace = (s: string): string => (s.includes('\u0008') ? s.replace(/[^\u0008]?\u0008/g, '') : s);

/** Deutsche Endung, die der Code an ein Wort hängt („Jahr“ + „e“). Einzahl/Mehrzahl aus der Anzahl davor
 *  („{0} Jahr{1}“), sonst aus der Endung selbst; in der Zielsprache die passende Endung am übersetzten Wort.
 *  null = keine Endung (eingesetzter Satzteil o. Ä.), dann bleibt der Wert. */
const GERMAN_END = /^(e|en|n|s|er|ern|nen|es|ge|äge|ag|uss|üsse|ä)?$/;
function ending(c: Catalog, v: string, i: number, counts: number[], val: (j: number) => string, before: string): string | null {
  if (!c.plural || !GERMAN_END.test(v)) return null;
  let plural: boolean | null = null;
  for (let j = i - 1; j >= 0 && plural == null; j--) {
    if (!counts.includes(j)) continue;
    const num = val(j).trim();
    if (/^\d[\d.,]*$/.test(num)) plural = num !== '1';
  }
  if (plural == null) plural = !['', 'ag', 'uss'].includes(v);
  const word = /\p{L}+$/u.exec(before)?.[0];
  return plural && word ? c.plural(word) : '';
}

/** Setzt Werte in eine übersetzte Vorlage ein; Endungs-Lücken („Jahr{1}“) wie bei den Mustern. */
export function formatKey(c: Catalog, key: string, out: string, args: unknown[]): string {
  const nums = [...key.matchAll(KEY_HOLE)].map((x) => x[1]);
  // Nur Schlüssel mit Lücken {0}, {1} … in aufsteigender Folge: dann ist Lücke i = Wert i.
  const plain = nums.every((x, i) => x === String(i));
  const p = c.plural && plain && /\p{L}\{\d+\}/u.test(key) ? compile(norm(key), out) : null;
  if (!p?.ends) return format(out, args);
  const val = (j: number) => String(args[j] ?? '');
  return backspace(out.replace(HOLE, (m, n, at: number, str: string) => {
    const k = Number(n);
    if (k >= args.length) return m;
    if (p.ends!.includes(k)) { const e = ending(c, val(k), k, p.counts ?? [], val, str.slice(0, at)); if (e != null) return e; }
    return val(k);
  }));
}

/** Aufzählung („Gehalt …, 3 Jahre, Handgeld …“): jeder Teil für sich, keiner darf deutscher Fließtext bleiben.
 *  strict = alle Teile müssen übersetzbar sein. */
function listOf(c: Catalog, n: string, depth: number, strict: boolean): string | null {
  const sep = n.includes(' · ') ? ' · ' : n.includes(' – ') ? ' – ' : ', ';
  if (depth >= 3 || !n.includes(sep)) return null;
  const end = sep !== ' · ' && /[.!]$/.test(n) ? n.slice(-1) : '';
  const parts = (end ? n.slice(0, -1) : n).split(sep);
  if (strict && (parts.length > 14 || parts.some((x) => x.length > 60))) return null;
  let any = false;
  const out: string[] = [];
  for (const part of parts) {
    const t = lookup(c, part, depth + 1);
    if (t != null) { any = true; out.push(t); continue; }
    if (strict || looksLikeProse(part)) return null;
    out.push(part);
  }
  return any ? out.join(sep) + end : null;
}

/** Übersetzt einen bereits normalisierten Text; null = unbekannt. */
function lookup(c: Catalog, n: string, depth: number): string | null {
  if (!n || !/[A-Za-zÄÖÜäöüß]/.test(n)) return null;
  const hit = c.exact.get(n);
  if (hit !== undefined) return hit;
  // Der Code hängt oft nur den Schlusspunkt an einen bekannten Text („Double aus Meisterschaft und Pokal“ + „.“).
  if (n.endsWith('.') && !n.endsWith('..')) { const h = c.exact.get(n.slice(0, -1)); if (h !== undefined) return /[.!?…]$/.test(h) ? h : `${h}.`; }
  if (depth === 0) {
    const cached = c.cache.get(n);
    if (cached !== undefined) return cached;
  }
  // Aufzählung, deren Teile alle für sich bekannt sind: sicherer als ein Muster, das über die Kommas greift.
  // … ebenso eine Liste mit mehreren „ · “; zwei Teile mit „ · “ sind oft ein eigener Schlüssel und laufen wie bisher.
  const dots = n.includes(' · ');
  let res: string | null = (dots ? n.split(' · ').length > 2 : depth > 0) ? listOf(c, n, depth, true) : null;
  const words = res == null ? n.match(WORD) : null;
  if (words) {
    const seen = new Set<string>();
    let best: { p: Pattern; out: string } | null = null;
    for (const w0 of words) {
      const w = w0.toLowerCase();
      if (seen.has(w)) continue;
      seen.add(w);
      const list = c.byWord.get(w);
      if (!list) continue;
      for (const p of list) {
        if (best && p.lit <= best.p.lit) break;
        const m = p.re.exec(n);
        if (!m) continue;
        const out = fill(p, m, c, depth);
        if (out != null) { best = { p, out }; break; }
      }
    }
    if (best) res = best.out;
  }
  if (res == null && depth < 2) {
    for (const p of c.generic) {
      const m = p.re.exec(n);
      if (!m) continue;
      // Nur sinnvoll, wenn mindestens ein eingesetzter Teil übersetzt wird.
      // … oder wenn alle eingesetzten Teile reine Zahlen/Zeichen sind („ab 2003“, „12 Sp.“): da gibt es nichts zu übersetzen.
      const bare = m.slice(1).every((v) => !/\p{L}/u.test(v ?? ''));
      const out = fill(p, m, c, depth, !bare);
      if (out != null) { res = out; break; }
    }
  }
  if (res == null) res = listOf(c, n, depth, false);
  // Ganz eingeklammerter Zusatz („(MS, 31 J., Stärke 84)“): den Inhalt für sich übersetzen.
  if (res == null && depth < 3 && /^\([^()]+\)$/.test(n)) {
    const t = lookup(c, n.slice(1, -1), depth + 1);
    if (t != null) res = `(${t})`;
  }
  // Wörtliche Rede („…“, Zitate aus Pressekonferenz und Gesprächen): den Inhalt für sich übersetzen.
  if (res == null && depth < 3) {
    const q = /^„([^„“]+)“([.,]?)$/.exec(n);
    if (q) { const t = lookup(c, q[1], depth + 1); if (t != null) res = `“${t}”${q[2]}`; }
  }
  // Angehängtes Jahr / Saison („Goldpokal der Weltmeister 1980“, „Europameisterschaft 2004“): Namen für sich übersetzen.
  if (res == null && depth < 3) {
    const y = /^(.*\p{L}.*?) ((?:1[89]|20)\d\d(?:\/\d{2,4})?)$/u.exec(n);
    if (y) { const t = lookup(c, y[1], depth + 1); if (t != null) res = `${t} ${y[2]}`; }
  }
  // Mehrere Sätze, die das Wörterbuch nur einzeln oder in Gruppen kennt („A. B.“ als ein Eintrag): von vorn
  // jeweils die längste bekannte Satzfolge; nur wenn so der ganze Text aufgeht.
  if (res == null && depth <= 1 && n.length < 1200) {
    const parts = n.split(/(?<=[.!?…])\s+(?=[\p{Lu}„(0-9])/u);
    if (parts.length > 1 && parts.length <= 12) {
      const out: string[] = [];
      let i = 0;
      while (i < parts.length) {
        let hit: string | null = null;
        // Höchstens drei Sätze je Gruppe; Tiefe + 2, damit die Teile nicht selbst wieder zerlegt werden.
        let j = Math.min(parts.length - (i === 0 ? 1 : 0), i + 3);
        for (; j > i; j--) { hit = lookup(c, parts.slice(i, j).join(' '), depth + 2); if (hit != null) break; }
        if (hit == null) { out.length = 0; break; }
        out.push(hit); i = j;
      }
      if (out.length) res = out.join(' ');
    }
  }
  if (depth === 0) {
    if (c.cache.size > 50000) c.cache.clear();
    c.cache.set(n, res);
  }
  return res;
}

/** Übersetzt Text mit erhaltenem Leerraum am Rand; null = unbekannt. */
export function translateWith(c: Catalog, s: string): string | null {
  const n = norm(s);
  const r = lookup(c, n, 0);
  if (r == null) return null;
  const lead = /^\s*/.exec(s)![0];
  const trail = /\s*$/.exec(s)![0];
  return lead + r + trail;
}

/** Setzt Werte in {0}, {1} … ein. */
export function format(s: string, args: unknown[]): string {
  return args.length ? s.replace(HOLE, (m, n) => (Number(n) < args.length ? String(args[Number(n)]) : m)) : s;
}
