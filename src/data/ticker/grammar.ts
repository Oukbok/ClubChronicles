// =============================================================================
// Mini-Grammatik für den Textmodus (ähnlich Tracery):
//   #symbol#   → zufällige Regel des Symbols (rekursiv)
//   {slot}     → Wert aus dem Kontext (Spielername, Verein, Minute …)
//   [a|b|c]    → Inline-Auswahl
// Regeln können mit Bedingungen beginnen:
//   "@1990- "  nur ab 1990,  "@-1991 " nur bis 1991,  "@1980-1995 " Bereich
//   "?regen "  nur wenn Flag gesetzt, "!derby " nur wenn Flag NICHT gesetzt
// Ein Gedächtnis je Symbol verhindert, dass dieselbe Variante kurz
// hintereinander wiederkommt.
// =============================================================================

import { exactText, getLang, lookupText } from '../../i18n';

export type Grammar = Record<string, string[]>;

// Regeln in der Spielsprache: jede deutsche Regel (samt @Jahr/?flag, #symbol#, {slot})
// ist zugleich Schlüssel im Wörterbuch; fehlt die Übersetzung, bleibt die deutsche Regel.
const localCache = new WeakMap<string[], { lang: string; rules: string[] }>();
function localRules(rules: string[]): string[] {
  const lang = getLang();
  if (lang === 'de') return rules;
  const hit = localCache.get(rules);
  if (hit && hit.lang === lang) return hit.rules;
  const out = rules.map((r) => exactText(r) ?? r);
  localCache.set(rules, { lang, rules: out });
  return out;
}

export interface TextCtx {
  year: number;
  flags: Set<string>;
  slots: Record<string, string | number | undefined>;
}

interface Parsed { text: string; from: number; to: number; need: string[]; not: string[] }

const parsedCache = new WeakMap<string[], Parsed[]>();

function parseRules(rules: string[]): Parsed[] {
  let p = parsedCache.get(rules);
  if (p) return p;
  p = rules.map((raw) => {
    let text = raw;
    let from = 0, to = 9999;
    const need: string[] = [], not: string[] = [];
    for (;;) {
      const m = /^([@?!])(\S*)\s/.exec(text);
      if (!m) break;
      text = text.slice(m[0].length);
      if (m[1] === '@') {
        const [a, b] = m[2].split('-');
        if (a) from = Number(a);
        if (b) to = Number(b);
      } else if (m[1] === '?') need.push(m[2]);
      else not.push(m[2]);
    }
    return { text, from, to, need, not };
  });
  parsedCache.set(rules, p);
  return p;
}

export class Speaker {
  private memory = new Map<string, string[]>();
  constructor(private grammar: Grammar, private rng: () => number) {}

  add(g: Grammar): void { Object.assign(this.grammar, g); }

  /** Wählt eine Regel des Symbols, die zu Jahr/Flags passt und zuletzt nicht dran war. */
  pick(symbol: string, ctx: TextCtx): string | null {
    const raw = this.grammar[symbol];
    if (!raw || !raw.length) return null;
    const rules = localRules(raw);
    const ok = parseRules(rules).filter((r) => ctx.year >= r.from && ctx.year <= r.to
      && r.need.every((f) => ctx.flags.has(f)) && !r.not.some((f) => ctx.flags.has(f)));
    if (!ok.length) return null;
    const mem = this.memory.get(symbol) ?? [];
    const keep = Math.min(ok.length - 1, Math.max(2, Math.floor(ok.length * 0.6)));
    let cands = ok.filter((r) => !mem.includes(r.text));
    if (!cands.length) cands = ok;
    const choice = cands[Math.floor(this.rng() * cands.length)];
    mem.push(choice.text);
    while (mem.length > keep) mem.shift();
    this.memory.set(symbol, mem);
    return choice.text;
  }

  /** Expandiert einen Text vollständig. */
  expand(text: string, ctx: TextCtx, depth = 0): string {
    if (depth > 8) return text;
    let out = text.replace(/#([a-zA-Z0-9_]+)#/g, (_, sym: string) => {
      const r = this.pick(sym, ctx);
      return r == null ? '' : this.expand(r, ctx, depth + 1);
    });
    out = out.replace(/\[([^\[\]]*\|[^\[\]]*)\]/g, (_, alts: string) => {
      const parts = alts.split('|');
      return parts[Math.floor(this.rng() * parts.length)];
    });
    out = out.replace(/\{([a-zA-Z0-9_]+)\}/g, (_, k: string) => {
      const v = ctx.slots[k];
      if (v == null) return '';
      // Ausgefüllte Wörter (Positionsname, „wenigen Monaten“ …) in der Spielsprache.
      return typeof v === 'string' && getLang() !== 'de' ? exactText(v) ?? (v.includes(', ') || /^[Ss]ein (Anwalt|Manager|Berater) /.test(v) ? lookupText(v) : null) ?? v : String(v);
    });
    return depth === 0 ? tidy(out) : out;
  }

  /** Symbol expandieren (leer, wenn keine Regel passt). */
  say(symbol: string, ctx: TextCtx): string {
    const r = this.pick(symbol, ctx);
    return r == null ? '' : this.expand(r, ctx);
  }
}

/** Leerzeichen, doppelte Satzzeichen und Großschreibung am Satzanfang aufräumen. */
export function tidy(s: string): string {
  let t = s.replace(/\s+/g, ' ').replace(/\s+([,.!?:;])/g, '$1').replace(/([.!?])\1+/g, '$1').replace(/,\./g, '.').trim();
  // Nach Ordnungszahlen („der Tabellen-5. empfängt“) keine Großschreibung; \p{Ll} auch für é, á, ç …
  t = t.replace(/(^|(?:(?<!\d)\.|[!?])\s+)(\p{Ll})/gu, (_m, a: string, b: string) => a + b.toUpperCase());
  // Französisch: schmales geschütztes Leerzeichen vor ; ! ?, geschütztes vor : (nicht in Uhrzeit/Spielstand).
  if (getLang() === 'fr') t = t.replace(/([^\s;!?:(«])([;!?]+)/g, '$1\u202f$2').replace(/([^\s;!?:\d(«])(:)(?!\d)/g, '$1\u00a0$2');
  if (getLang() === 'it') t = italianArticles(t);
  return t;
}

/** Italienisch: Präposition + Artikel zusammenziehen, wo eine Bezeichnung mit Artikel („la squadra ospite“) in eine
 *  Lücke nach „di/a/da/in/su“ fällt („di la squadra ospite“ → „della squadra ospite“). */
const IT_PREP: Record<string, string> = { di: 'de', a: 'a', da: 'da', in: 'ne', su: 'su' };
const IT_ART: Record<string, string> = { il: 'l', lo: 'llo', la: 'lla', i: 'i', gli: 'gli', le: 'lle', "l'": "ll'" };
export function italianArticles(t: string): string {
  return t.replace(/(?<![\p{L}'])([Dd]i|[Aa]|[Dd]a|[Ii]n|[Ss]u) (?:(il|lo|la|i|gli|le)(?= )|(l')(?=\p{L}))/gu, (m, p: string, a1: string | undefined, a2: string | undefined) => {
    const a = a1 ?? a2 ?? '';
    const pre = IT_PREP[p.toLowerCase()]; const art = a.toLowerCase();
    const w = art === 'il' ? (pre === 'de' ? 'del' : pre === 'ne' ? 'nel' : `${pre}l`) : art === 'i' ? `${pre === 'a' ? 'a' : pre}i` : `${pre}${IT_ART[art]}`;
    return p[0] === p[0].toUpperCase() ? w[0].toUpperCase() + w.slice(1) : w;
  });
}
