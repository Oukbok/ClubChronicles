// =============================================================================
// Spitznamen: Erzeugung für neue Spieler und Anzeige-Helfer.
//
// Ein Spieler mit Spitznamen trägt ihn wie im echten Fußball als Namen: `firstName` leer,
// `lastName` = Spitzname, `fullName` = Spitzname. Der bürgerliche Name steht in
// `Player.birthName` (Profil, Suche); Daten in data/nicknames.ts.
// =============================================================================
import { DIM_PT, LOOK_BR, NICK_RATE, NICK_STYLES, REGIONS_BR, SHORT_ES, SHORT_PT, type NickStyle } from '../data/nicknames';
import { BLOCKED_NICK_WORDS, BLOCKED_NICKS } from '../data/namePoolsBlocked';

/** Anzeigename aus Vor- und Nachname (Spitzname ohne Vorname: kein führendes Leerzeichen). */
export const joinName = (first: string | undefined, last: string | undefined) => `${first ?? ''} ${last ?? ''}`.trim();

/** Land eines Datensatz-Spielers → Herkunft mit Spitznamen-Tradition. */
const NICK_COUNTRY: Record<string, string> = { BRA: 'bra', POR: 'por', ESP: 'esp' };

/**
 * Angezeigter Vor-/Nachname eines Datensatz-Spielers (Star- und Kaderspieler): mit Spitznamen nur dieser.
 * `nickname` leer/fehlt = automatisch wie bei erzeugten Spielern (Brasilien, Portugal, Spanien – Wunsch Pascal
 * 13.12.2026: übliche Quote auch bei echten Kadern), „-“ = ausdrücklich keiner.
 */
export function legendShownName(def: { id?: string; firstName: string; lastName: string; nickname?: string; country?: string; birth?: string; face?: string }): { first: string; last: string; birthName?: string } {
  let nick = typeof def.nickname === 'string' ? def.nickname.trim() : '';
  if (nick === '-') nick = '';
  else if (!nick && def.id && def.country && NICK_COUNTRY[def.country]) {
    nick = nicknameFor(NICK_COUNTRY[def.country], def.firstName, def.lastName, Number(def.birth?.slice(0, 4)) || 1960, `ds|${def.id}`, def.face) ?? '';
  }
  return nick ? { first: '', last: nick, birthName: joinName(def.firstName, def.lastName) } : { first: def.firstName, last: def.lastName };
}

/** Bürgerlicher Vorname (mit Spitznamen aus `birthName`). */
export function civilFirst(p: { firstName: string; birthName?: string }): string {
  return p.birthName ? p.birthName.split(' ')[0] : p.firstName;
}
/** Bürgerlicher Nachname (mit Spitznamen aus `birthName`; Familien, Zwillinge). */
export function civilLast(p: { lastName: string; birthName?: string }): string {
  return p.birthName ? p.birthName.split(' ').slice(1).join(' ') || p.birthName : p.lastName;
}

function rngOf(seed: string): () => number {
  let h = 0x811c9dc5;
  for (let i = 0; i < seed.length; i++) { h ^= seed.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  let a = (h >>> 0) || 1;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Anteil mit Spitznamen für eine Herkunft und einen Geburtsjahrgang (0 = nie). */
export function nickRate(originId: string, birthYear: number): number {
  const pts = NICK_RATE[originId];
  if (!pts) return 0;
  if (birthYear <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) {
    const [y1, v1] = pts[i];
    if (birthYear <= y1) { const [y0, v0] = pts[i - 1]; return v0 + (v1 - v0) * (birthYear - y0) / (y1 - y0); }
  }
  return pts[pts.length - 1][1];
}

const ACUTE: Record<string, string> = { á: 'a', é: 'e', í: 'i', ó: 'o', ú: 'u', â: 'a', ê: 'e', ô: 'o' };
const plain = (s: string) => s.replace(/[áéíóúâêô]/g, (c) => ACUTE[c] ?? c);

/** Vorname, der schon wie ein Rufname aussieht (Verkleinerung/Vergrößerung). */
const LOOKS_NICK = /(inho|inha|zinho|ão|ito|ita|ín)$/;

/** Portugiesische Verkleinerung: Paulo → Paulinho, Fábio → Fabinho, Igor → Igorzinho. */
export function diminutivePt(first: string): string | null {
  if (DIM_PT[first]) return DIM_PT[first];
  if (first.length < 3 || /\s/.test(first)) return null;
  if (/io$/.test(first)) return `${plain(first.slice(0, -2))}inho`;
  if (/(co|ca)$/.test(first)) return `${plain(first.slice(0, -2))}quinho`;
  if (/(go|ga)$/.test(first)) return `${plain(first.slice(0, -2))}guinho`;
  if (/[oe]$/.test(first)) return `${plain(first.slice(0, -1))}inho`;
  if (/a$/.test(first)) return `${plain(first.slice(0, -1))}inha`;
  if (/ão$/.test(first)) return `${first}zinho`;
  if (/[lrnm]$/.test(first)) return `${plain(first)}zinho`;
  return null;
}

/** Portugiesische Vergrößerung: Paulo → Paulão, Fábio → Fabão (nur Namen auf -o). */
export function augmentativePt(first: string): string | null {
  if (/io$/.test(first)) return `${plain(first.slice(0, -2))}ão`;
  if (/[^i]o$/.test(first)) return `${plain(first.slice(0, -1))}ão`;
  if (/os$/.test(first)) return `${plain(first.slice(0, -2))}ão`;
  return null;
}

/** Letzter Teil des Nachnamens („da Silva“ → „Silva“). */
const lastWord = (last: string) => last.trim().split(/\s+/).pop() ?? last;

function styleName(style: NickStyle, oid: string, first: string, last: string, face: string | undefined, r: () => number): string | null {
  const pick = <T,>(a: T[]) => a[Math.floor(r() * a.length)];
  const shorts = (oid === 'esp' ? SHORT_ES : SHORT_PT)[first];
  switch (style) {
    case 'first': return first;
    case 'dim': return oid === 'esp' ? null : diminutivePt(first);
    case 'aug': return augmentativePt(first);
    case 'short': {
      if (!shorts) return null;
      const s = pick(shorts);
      return s.length <= 3 && oid !== 'esp' ? `${s} ${lastWord(last)}` : s;
    }
    case 'shortLast': return shorts ? `${pick(shorts)} ${lastWord(last)}` : null;
    case 'region': return `${first.split(' ')[0]} ${pick(REGIONS_BR)}`;
    case 'junior': return `${first.split(' ')[0]} Júnior`;
    case 'look': { const l = face ? LOOK_BR[face] : undefined; return l ? pick(l) : null; }
  }
}

/**
 * Spitzname eines neu erzeugten Spielers oder `null`. Fest aus der ID gezogen (eigene
 * Zufallszahlen), damit Namensgenerator und übrige Werte unverändert bleiben.
 */
export function nicknameFor(originId: string, first: string, last: string, birthYear: number, id: string, face?: string): string | null {
  const rate = nickRate(originId, birthYear);
  if (!rate || !first) return null;
  const r = rngOf(`${id}|nick`);
  if (r() >= rate) return null;
  // Vorname ist schon ein Rufname (Datensätze: „Arturzinho“, „Reinaldão“): ihn allein nehmen, nicht weiter ableiten.
  if (LOOKS_NICK.test(first)) return BLOCKED_NICKS.has(first) || first.split(' ').some((w) => BLOCKED_NICK_WORDS.has(w)) ? null : first;
  const styles = NICK_STYLES[originId] ?? [];
  const total = styles.reduce((s, [, w]) => s + w, 0);
  let x = r() * total;
  let start = 0;
  for (let i = 0; i < styles.length; i++) { x -= styles[i][1]; if (x < 0) { start = i; break; } }
  // Gewählte Form zuerst, passt sie nicht (kein Eintrag, gesperrt), die nächsten der Reihe nach.
  for (let k = 0; k < styles.length; k++) {
    const nick = styleName(styles[(start + k) % styles.length][0], originId, first, last, face, r);
    if (nick && nick.length <= 22 && nick !== `${first} ${last}`.trim() && !BLOCKED_NICKS.has(nick)
      && !nick.split(' ').some((w) => BLOCKED_NICK_WORDS.has(w))) return nick;
  }
  return null;
}

/**
 * Name mit Spitznamen anwenden: Spitzname als Name (Vorname leer), bürgerlicher Name in `birthName`.
 * Ohne Spitznamen unverändert.
 */
export function withNickname<T extends { firstName: string; lastName: string }>(n: T, nick: string | null | undefined): T & { birthName?: string; nickname?: string; civil?: { firstName: string; lastName: string } } {
  const s = nick?.trim();
  if (!s) return n;
  return { ...n, firstName: '', lastName: s, birthName: joinName(n.firstName, n.lastName), nickname: s, civil: { firstName: n.firstName, lastName: n.lastName } };
}


