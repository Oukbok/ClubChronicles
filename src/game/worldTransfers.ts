// =============================================================================
// TRANSFERS UND LEIHEN DER AUSLANDSVEREINE (Wunsch Pascal: „wirklich alles wie in
// Deutschland“) – Reiter „Transfers“ im Vereinsprofil wie bei deutschen Vereinen.
// -----------------------------------------------------------------------------
// Weltspieler (game/worldPool.ts) wechseln in zwei Fenstern:
//  • Sommer (`worldSummerWindow` aus `worldPoolSeason`, Termine 1.7.–31.8.):
//    Leih-Rückkehrer, herausragende Spieler zu stärkeren Vereinen (Ablöse), der
//    abgebende Verein kauft Ersatz bei einem schwächeren Verein, Routiniers ohne
//    Stammplatz gehen eine Stufe tiefer, junge Ergänzungsspieler werden verliehen.
//  • Winter (`worldWinterWindow` am 5.1., Termine 5.–31.1.): wenige Wechsel und Leihen.
// Protokoll kompakt (`game.worldTransfers`): eine Vereinsliste + je Saison eine Zeichenkette (die letzten
// `WORLD_TRANSFERS_FULL` Saisons vollständig, ältere nur Wechsel mit Ablöse ab Stärke 66),
// je Wechsel „Tag|ID|Name|Pos|Stärke|Alter|von|zu|Ablöse/1000|Art“ (Zahlen Basis 36,
// Vereine als Index), ≈ 40 Byte je Wechsel. Laufende Leihen in `l`.
// Gezeigt wird nur, was am heutigen Tag schon passiert ist (Datum ≤ heute).
// =============================================================================
import { marketValueFor } from '../engine/clubEconomy';
import { POSITION_GROUPS, type Player, type Position } from '../types';
import type { ClubTransferRow, ClubTransferSeason } from './clubTransfers';
import type { Game } from './state';
import { quotaRoom } from '../engine/foreignQuota';
import { eastClosed } from '../data/starRules';
import { clubPower, leaguePower } from './worldInvestors';
import { OVERSEAS_MARKET } from '../data/worldInvestors';
import { loanFrequency } from '../data/loanRules';

/** Felder des Weltspieler-Tupels (wie `WP_FIELD` in game/worldPool.ts – hier ohne Import, keine Zyklen). */
const F = { id: 0, club: 1, first: 2, last: 3, nat: 4, born: 6, pos: 7, ov: 8, pot: 9, youth: 12, shirt: 13 } as const;
type Tup = (string | number | undefined)[];
interface ClubLite { id: string; country: string; level: number; strength: number }

export interface WorldTransferStore {
  v: 1;
  /** Vereinsliste aller Saisons (Index in den Zeilen). */
  c: string[];
  /** Je Saison alle Wechsel `r` (Zeilen durch „;“ getrennt), `k` = ausgedünnt. */
  s: Record<string, { r: string; k?: 1 }>;
  /** Laufende Leihen: Spieler-ID → [Stammverein, Jahr der Rückkehr im Sommer]. */
  l: Record<string, [string, number]>;
  /** Jahr des letzten Winterfensters (Doppelausführung vermeiden). */
  w?: number;
}

/** So viele Saisons bleiben vollständig; ältere behalten nur Wechsel mit Ablöse von Spielern ab Stärke `KEEP_OV` (Spielstandgröße). */
export const WORLD_TRANSFERS_FULL = 10;
const KEEP_OV = 66;

/** Ältere Saisons ausdünnen (≈ 95 KB je volle Saison → ≈ 10 KB). Gekürzte Saisons tragen `k`. */
function pruneOld(st: WorldTransferStore, year: number): void {
  for (const [season, e] of Object.entries(st.s)) {
    if (e.k || Number(season.slice(0, 4)) > year - WORLD_TRANSFERS_FULL) continue;
    e.r = e.r.split(';').filter((row) => { const f = row.split('|'); return !f[9] && parseInt(f[8], 36) > 0 && parseInt(f[4], 36) >= KEEP_OV; }).join(';');
    e.k = 1;
  }
}

// Namen im Protokoll nur mit Zeichen bis U+00FF (Leistung Runde 3, 12/2026): Ein einziges „ć“ machte die ganze
// Saison-Zeichenkette (≈ 1 MB) zweibytig – das Protokoll belegte doppelt so viel Speicher (Vorlage 2030: 16,7 statt 8,4 MB).
// Zeichen darüber (und das Fluchtzeichen selbst) stehen als „¦“ + vier Hex-Ziffern; gebaut über `String.fromCharCode`,
// damit die Zeichenkette auch im Speicher einbytig ist. Lesen: `decName`. Alte Spielstände: `migrateWorldTransferNames`.
const ESC = 0xa6; // ¦
const HEX = '0123456789abcdef';
/** `s` einbytig, Zeichen über U+00FF als „¦xxxx“. */
function oneByte(s: string): string {
  const parts: string[] = [];
  let codes: number[] = [];
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    if (c > 0xff || c === ESC) codes.push(ESC, HEX.charCodeAt((c >> 12) & 15), HEX.charCodeAt((c >> 8) & 15), HEX.charCodeAt((c >> 4) & 15), HEX.charCodeAt(c & 15));
    else codes.push(c);
    if (codes.length >= 8192) { parts.push(String.fromCharCode.apply(null, codes)); codes = []; }
  }
  if (codes.length) parts.push(String.fromCharCode.apply(null, codes));
  return parts.join('');
}
/** Name aus einer Protokollzeile (Gegenstück zu `oneByte`). */
const decName = (s: string) => (s.includes('\u00a6') ? s.replace(/\u00a6([0-9a-f]{4})/g, (_, h: string) => String.fromCharCode(parseInt(h, 16))) : s);
/** Alte Spielstände: Protokoll mit Zeichen über U+00FF einbytig ablegen (idempotent). */
export function migrateWorldTransferNames(g: Game): void {
  for (const e of Object.values(g.worldTransfers?.s ?? {})) if (e.r && /[^\x00-\xff]/.test(e.r)) e.r = oneByte(e.r);
}

const b36 = (n: number) => Math.max(0, Math.round(n)).toString(36);
const DAY = 86_400_000;

function storeOf(g: Game): WorldTransferStore { return (g.worldTransfers ??= { v: 1, c: [], s: {}, l: {} }); }

const seasonOf = (date: string) => {
  const y = Number(date.slice(0, 4)), m = Number(date.slice(5, 7));
  const s = m >= 7 ? y : y - 1;
  return `${s}/${String((s + 1) % 100).padStart(2, '0')}`;
};
const seasonStart = (season: string) => Date.UTC(Number(season.slice(0, 4)), 6, 1);

// Stelle eines Vereins in der Vereinsliste (Leistung Runde 3: vorher `indexOf` über alle Vereine, zweimal je Wechsel).
// Verzeichnis je Liste, fortgeschrieben, solange nur angehängt wird; jede andere Änderung → neu aufbauen.
const clubIdx = new WeakMap<string[], { n: number; last: string | undefined; m: Map<string, number> }>();
function clubIndex(list: string[], id: string): number {
  let c = clubIdx.get(list);
  if (!c || c.n > list.length || (c.n > 0 && list[c.n - 1] !== c.last)) {
    const m = new Map<string, number>();
    list.forEach((x, i) => { if (!m.has(x)) m.set(x, i); });
    c = { n: list.length, last: list[list.length - 1], m };
    clubIdx.set(list, c);
  } else if (c.n < list.length) {
    for (let i = c.n; i < list.length; i++) if (!c.m.has(list[i])) c.m.set(list[i], i);
    c.n = list.length; c.last = list[list.length - 1];
  }
  let i = c.m.get(id);
  if (i === undefined) { list.push(id); i = list.length - 1; c.m.set(id, i); c.n = list.length; c.last = id; }
  return i;
}

function log(g: Game, date: string, w: Tup, year: number, from: string, to: string, fee: number, kind: '' | 'l' | 'b'): void {
  const season = seasonOf(date);
  const st = storeOf(g);
  const e = (st.s[season] ??= { r: '' });
  const idx = (id: string) => clubIndex(st.c, id);
  const day = Math.round((Date.parse(`${date}T00:00:00Z`) - seasonStart(season)) / DAY);
  const name = oneByte(`${w[F.first]} ${w[F.last]}`.trim().replace(/[|;]/g, ' '));
  const row = [b36(day), w[F.id], name, w[F.pos], b36(w[F.ov] as number), b36(year - (w[F.born] as number)), b36(idx(from)), b36(idx(to)), b36(fee / 1000), kind].join('|');
  e.r = e.r ? `${e.r};${row}` : row;
}

/**
 * Leihe eines vollen Spielers der Spielerliga an einen Auslandsverein (game/aiLoansWorld.ts) im Protokoll des
 * Weltvereins: `parentName` = Name des Stammvereins (kein Index auf eine ID, sonst stünde die Leihe doppelt in dessen Reiter).
 */
export function logWorldLoan(g: Game, date: string, p: Player, parentName: string, worldClubId: string, fee: number, kind: 'l' | 'b'): void {
  const year = Number(date.slice(0, 4));
  const born = Number(p.dateOfBirth?.slice(0, 4)) || year - p.age;
  const w: Tup = [p.id, worldClubId, p.firstName, p.lastName, p.nationality, '', born, p.naturalPosition, Math.round(p.overall)];
  if (kind === 'l') log(g, date, w, year, parentName, worldClubId, fee, 'l');
  else log(g, date, w, year, worldClubId, parentName, 0, 'b');
}

function valueOf(w: Tup, year: number): number {
  return marketValueFor({ age: year - (w[F.born] as number), overall: w[F.ov], development: { basePotential: w[F.pot] } } as unknown as Player, year);
}

const grp = (w: Tup) => POSITION_GROUPS[w[F.pos] as Position];
const dateIn = (year: number, month: number, from: number, to: number, r: () => number) => {
  const t = Date.UTC(year, month, from) + Math.floor(r() * (to - from + 1)) * DAY;
  return new Date(t).toISOString().slice(0, 10);
};

function move(w: Tup, to: string): void {
  w[F.club] = to; w[F.youth] = 0;
  if (w.length > F.shirt) w.length = F.shirt; // neue Rückennummer (numberWorldPool)
}

interface Ctx {
  g: Game; year: number; r: () => number;
  clubs: Map<string, ClubLite>;
  /** Vereine nach Stärke absteigend. */
  list: ClubLite[];
  byClub: Map<string, Tup[]>;
  date: () => string;
  /** Schon bewegte Spieler (je Fenster höchstens ein Wechsel). */
  moved: Set<string>;
  /** Kaufkraft je Verein (game/worldInvestors.ts `clubPower`). */
  pw: Map<string, number>;
  /** Übersee-Länder (game/overseasLeagues.ts): kaufen im freien Markt nur im eigenen Land, Stars aus aller Welt nur über `overseasMarket`. */
  ovs: Set<string>;
  /** Zwischenspeicher `clubsIn` je Land/Fenster (gilt für ein Fenster; Vereinsstärken ändern sich darin nicht). */
  memo: Map<string, [ClubLite[], ClubLite[]]>;
  /** Stärken der Profis je Verein absteigend (`atLeast`; `relocate` verwirft die Einträge beider Vereine). */
  ovsOf: Map<string, number[]>;
  /** `pickRoomy`: Kaufkraft^1,3 je Kaufkraft und (1 + 0,6·k)² je k (einmal gerechnet). */
  pow13: Map<number, number>;
  crowd: number[];
  /** `allowedFor`: erlaubte Vereine je Land und Richtung. */
  allowed: Map<string, [ClubLite[], ClubLite[]]>;
}
const powerOf = (c: Ctx, id: string) => c.pw.get(id) ?? 0.6;

// Eiserner Vorhang je Land bis zur Öffnung (data/starRules.ts `eastClosed`, Jugoslawien offen).
const closed = (c: Ctx, a: ClubLite, b: ClubLite) => eastClosed(a.country, b.country, c.year);

const asPlayer = (w: Tup) => ({ id: w[F.id], nationality: w[F.nat], history: { stations: [] } }) as unknown as Player;
/** Ausländerregel der Saison für Vereine des Heimatlandes (engine/foreignQuota.ts); Auslandsvereine frei. */
function fits(c: Ctx, to: ClubLite, w: Tup): boolean {
  if (to.country !== 'Deutschland') return true;
  return quotaRoom((c.byClub.get(to.id) ?? []).filter((x) => !x[F.youth]).map(asPlayer), asPlayer(w), c.year);
}

function relocate(c: Ctx, w: Tup, from: ClubLite, to: ClubLite, fee: number, kind: '' | 'l' | 'b'): boolean {
  if (!fits(c, to, w)) return false;
  const l = c.byClub.get(from.id); if (l) { const i = l.indexOf(w); if (i >= 0) l.splice(i, 1); }
  (c.byClub.get(to.id) ?? c.byClub.set(to.id, []).get(to.id)!).push(w);
  move(w, to.id);
  c.ovsOf.delete(from.id); c.ovsOf.delete(to.id);
  c.moved.add(w[F.id] as string);
  log(c.g, c.date(), w, c.year, from.id, to.id, kind === '' ? fee : 0, kind);
  return true;
}

function pick<T>(xs: T[], r: () => number): T | undefined { return xs.length ? xs[Math.floor(r() * xs.length)] : undefined; }

/**
 * Ziel nach Platz im Gehaltsgefüge (Wunsch Pascal: Häufung regelt sich über Gehälter): Jeder
 * Spieler, der schon etwa so gut ist (Stärke ≥ ov − 3), macht den Verein deutlich weniger
 * wahrscheinlich – keine feste Grenze, aber Spitzenvereine sammeln nicht beliebig viele Stars.
 */
/** Profis eines Vereins mit Stärke ≥ `min` (absteigend sortierte Stärken je Verein, zwischengespeichert bis zum nächsten Wechsel). */
function atLeast(c: Ctx, clubId: string, min: number): number {
  let ovs = c.ovsOf.get(clubId);
  if (!ovs) { ovs = (c.byClub.get(clubId) ?? []).filter((t) => !t[F.youth]).map((t) => t[F.ov] as number).sort((a, b) => b - a); c.ovsOf.set(clubId, ovs); }
  let a = 0, b = ovs.length;
  while (a < b) { const m = (a + b) >> 1; if (ovs[m] >= min) a = m + 1; else b = m; }
  return a;
}

function pickRoomy(c: Ctx, xs: ClubLite[], ov: number): ClubLite | undefined {
  if (!xs.length) return undefined;
  // Kaufkraft (Wunsch Pascal: das Ausland verhält sich nach Geld): reiche Vereine ziehen an; Platz für
  // Spieler dieser Klasse wächst mit der Kaufkraft (Gehaltsrahmen) – darüber wird der Verein kaum noch gewählt.
  const ws = xs.map((x) => {
    const k = atLeast(c, x.id, ov - 3);
    const p = powerOf(c, x.id);
    const cap = Math.round(2 + 3 * Math.min(2, p));
    // Leistung (Runde 3): Potenzen je Verein bzw. je Zahl k einmal je Fenster (gleiche Rechnung, gleiche Werte).
    let pp = c.pow13.get(p);
    if (pp === undefined) { pp = Math.pow(p, 1.3); c.pow13.set(p, pp); }
    let kk = c.crowd[k];
    if (kk === undefined) { kk = Math.pow(1 + 0.6 * k, 2); c.crowd[k] = kk; }
    return pp / kk * (k >= cap ? 0.08 : 1);
  });
  let r = c.r() * ws.reduce((a, b) => a + b, 0);
  for (let i = 0; i < xs.length; i++) { r -= ws[i]; if (r <= 0) return xs[i]; }
  return xs[xs.length - 1];
}

/** Vereine mit lo ≤ Stärke ≤ hi als Ausschnitt der nach Stärke absteigend sortierten Liste (Binärsuche statt Filter über alle). */
function band(c: Ctx, lo: number, hi: number): ClubLite[] { return bandOf(c.list, lo, hi); }

/** Ausschnitt lo ≤ Stärke ≤ hi einer nach Stärke absteigend sortierten Liste. */
function bandOf(L: ClubLite[], lo: number, hi: number): ClubLite[] {
  const first = (pred: (x: ClubLite) => boolean) => { let a = 0, b = L.length; while (a < b) { const m = (a + b) >> 1; if (pred(L[m])) b = m; else a = m + 1; } return a; };
  return L.slice(first((x) => x.strength <= hi), first((x) => x.strength < lo));
}

/** Alle Vereine, die für `from` (Land) in Frage kommen (Eiserner Vorhang, Übersee), und davon die des eigenen Landes; nach Stärke absteigend. */
function allowedFor(c: Ctx, from: ClubLite, buyer: boolean): [ClubLite[], ClubLite[]] {
  const key = `${from.country}|${buyer ? 1 : 0}`;
  let m = c.allowed.get(key);
  if (!m) {
    const foreignOvs = (x: ClubLite) => (buyer ? c.ovs.has(from.country) : c.ovs.has(x.country)) && x.country !== from.country;
    const all = c.list.filter((x) => !closed(c, from, x) && !foreignOvs(x));
    m = [all, all.filter((x) => x.country === from.country)];
    c.allowed.set(key, m);
  }
  return m;
}

/**
 * Vereine im Stärkefenster (eigenes Land bevorzugt). `buyer` = `from` kauft (Kandidaten sind Verkäufer), sonst
 * sind die Kandidaten Ziele für einen Spieler von `from`. Übersee-Vereine bekommen im freien Markt nur Spieler
 * aus dem eigenen Land (ihre Stars aus aller Welt kommen über `overseasMarket`); verkaufen dürfen sie überallhin.
 */
function clubsIn(c: Ctx, from: ClubLite, lo: number, hi: number, homeShare: number, buyer = false): ClubLite[] {
  // Je Land und Fenster einmal rechnen (hängt nur vom Land ab), danach nur `from` herausnehmen – gleiche Reihenfolge wie vorher.
  const key = `${from.country}|${lo}|${hi}|${buyer ? 1 : 0}`;
  let m = c.memo.get(key);
  if (!m) {
    // Leistung (Runde 3): erlaubte Vereine je Land einmal je Fenster (Bedingung hängt nur vom Land ab), dann nur
    // noch das Stärkefenster per Binärsuche – gleiche Vereine in gleicher Reihenfolge wie `band(…).filter(…)`.
    const [okAll, okHome] = allowedFor(c, from, buyer);
    const all = bandOf(okAll, lo, hi);
    m = [all, bandOf(okHome, lo, hi)];
    c.memo.set(key, m);
  }
  // Ohne `from` in der Liste dieselbe Liste (gleicher Inhalt, keine Kopie je Aufruf; niemand ändert sie).
  const cands = m[0].some((x) => x.id === from.id) ? m[0].filter((x) => x.id !== from.id) : m[0];
  const home = m[1].some((x) => x.id === from.id) ? m[1].filter((x) => x.id !== from.id) : m[1];
  return home.length && c.r() < homeShare ? home : cands;
}

/** Wie `clubsIn`, dazu reiche Vereine (Kaufkraft ≥ 1,6, Investoren) bis 4 Punkte unter dem Fenster – Geld kauft Klasse. */
function richIn(c: Ctx, from: ClubLite, lo: number, hi: number, homeShare: number): ClubLite[] {
  const base = clubsIn(c, from, lo, hi, homeShare);
  const extra = band(c, lo - 4, lo - 1e-9).filter((x) => x.id !== from.id && x.level === 1 && !c.ovs.has(x.country) && powerOf(c, x.id) >= 1.6 && powerOf(c, x.id) > powerOf(c, from.id) && !closed(c, from, x));
  return extra.length ? [...base, ...extra] : base;
}

/**
 * Übersee-Märkte (Wunsch Pascal, data/worldInvestors.ts `OVERSEAS_MARKET`): Ligen mit Geld kaufen Stars
 * aus aller Welt – NASL/Japan/MLS/Saudi-Arabien eher am Karriereende, China 2016/17 auch im besten Alter.
 * Anzahl je Sommer nach Kaufkraft der Liga über 0,6; Käufer nach Kaufkraft, Grenze je Verein wie `pickRoomy`.
 */
function overseasMarket(c: Ctx): void {
  const byLand = new Map<string, ClubLite[]>();
  for (const x of c.list) if (x.level === 1 && OVERSEAS_MARKET[x.country]) (byLand.get(x.country) ?? byLand.set(x.country, []).get(x.country)!).push(x);
  if (!byLand.size) return;
  const pros = [...c.byClub.values()].flat().filter((w) => !w[F.youth] && (w[F.ov] as number) >= 78);
  for (const [land, buyers] of byLand) {
    const prof = OVERSEAS_MARKET[land];
    const n0 = prof.n * Math.max(0, leaguePower(c.g, land, c.year) - 0.6) * 2;
    let n = Math.floor(n0 + c.r());
    for (let tries = 0; n > 0 && tries < n * 6; tries++) {
      const w = pros[Math.floor(c.r() * pros.length)];
      if (!w) break;
      const age = c.year - (w[F.born] as number), ov = w[F.ov] as number;
      const from = c.clubs.get(w[F.club] as string);
      if (!from || from.country === land || age < prof.age[0] || age > prof.age[1] || c.moved.has(w[F.id] as string) || c.g.worldTransfers?.l[w[F.id] as string]) continue;
      const fits = buyers.filter((b) => ov <= b.strength + 16 && powerOf(c, b.id) >= powerOf(c, from.id) * 0.8 && !closed(c, from, b));
      const to = pickRoomy(c, fits, ov);
      if (!to) continue;
      if (relocate(c, w, from, to, valueOf(w, c.year) * (age >= 31 ? 0.5 : 1.1) * (0.9 + c.r() * 0.4), '')) n--;
    }
  }
}

/** Einkauf: passender Spieler (Mannschaftsteil, Stärke um `want`) eines schwächeren Vereins – Ersatz für einen Abgang oder Verstärkung. */
function buyPlayer(c: Ctx, buyer: ClubLite, group: string, want: number): void {
  const sellers = clubsIn(c, buyer, buyer.strength - 14, buyer.strength - 3, 0.7, true);
  let best: { w: Tup; s: ClubLite; d: number } | null = null;
  for (let k = 0; k < 6 && sellers.length; k++) {
    const s = pick(sellers, c.r)!;
    for (const w of c.byClub.get(s.id) ?? []) {
      const age = c.year - (w[F.born] as number);
      if (w[F.youth] || age < 20 || age > 29 || grp(w) !== group || c.moved.has(w[F.id] as string) || c.g.worldTransfers?.l[w[F.id] as string]) continue;
      const d = Math.abs((w[F.ov] as number) - want);
      if ((w[F.ov] as number) >= buyer.strength - 6 && (!best || d < best.d) && fits(c, buyer, w)) best = { w, s, d };
    }
  }
  if (best) relocate(c, best.w, best.s, buyer, valueOf(best.w, c.year) * (0.8 + c.r() * 0.5), '');
}

/** Schwächster Mannschaftsteil (Ø der Stammkräfte 1/4/4/2 gegen die Vereinsstärke) – dort wird verstärkt. */
const UNIT_N: Record<string, number> = { GK: 1, DEF: 4, MID: 4, ATT: 2 };
function weakestUnit(c: Ctx, clubId: string): string {
  const l = (c.byClub.get(clubId) ?? []).filter((w) => !w[F.youth]);
  let best = 'MID', low = Infinity;
  for (const [g, n] of Object.entries(UNIT_N)) {
    const xs = l.filter((w) => grp(w) === g).map((w) => w[F.ov] as number).sort((a, b) => b - a).slice(0, n);
    const avg = xs.length < n ? 0 : xs.reduce((a, b) => a + b, 0) / n;
    if (avg < low) { low = avg; best = g; }
  }
  return best;
}

/** Ein Transferfenster der Welt (Sommer: volle Stärke, Winter: `scale` < 1). */
function runWindow(c: Ctx, scale: number): void {
  const loans = storeOf(c.g).l;
  // 1) Herausragende Spieler wechseln zu stärkeren Vereinen (Ablöse), der Verkäufer kauft Ersatz.
  for (const w of [...c.byClub.values()].flat()) {
    const club = c.clubs.get(w[F.club] as string);
    const age = c.year - (w[F.born] as number);
    const lead = scale < 1 ? 10 : 9;
    // Arme Vereine verkaufen eher, reiche halten ihre Stars (Kaufkraft).
    const sell = 0.6 * scale * Math.max(0.6, Math.min(1.35, 1.45 - 0.45 * powerOf(c, club.id)));
    if (!club || age < 19 || age > 30 || (w[F.ov] as number) < club.strength + lead || loans[w[F.id] as string] || c.moved.has(w[F.id] as string) || c.r() > sell) continue;
    const want = (w[F.ov] as number) - 4;
    const to = pickRoomy(c, richIn(c, club, want, want + 10, 0.6), w[F.ov] as number);
    if (!to) continue;
    const fee = valueOf(w, c.year) * (0.9 + c.r() * 0.6) * (to.strength > club.strength + 8 ? 1.15 : 1);
    if (!relocate(c, w, club, to, fee, '')) continue;
    if (c.r() < 0.75) buyPlayer(c, club, grp(w), (w[F.ov] as number) - 3);
  }
  // 1b) Verstärkung: Erstligisten holen je Fenster einen Spieler auf Stammplatz-Niveau (der Kader wird danach nachgeführt).
  for (const club of c.list) if (club.level === 1 && c.r() < 0.45 * scale) buyPlayer(c, club, weakestUnit(c, club.id), club.strength + 1);
  // 2) Routiniers ohne Stammplatz eine Stufe tiefer (meist ablösefrei), junge Ergänzungsspieler auf Leihe.
  for (const [cid, l] of [...c.byClub.entries()]) {
    const club = c.clubs.get(cid);
    if (!club) continue;
    const pros = l.filter((w) => !w[F.youth]).sort((a, b) => (b[F.ov] as number) - (a[F.ov] as number));
    pros.forEach((w, rank) => {
      const id = w[F.id] as string;
      if (c.moved.has(id) || loans[id]) return;
      const age = c.year - (w[F.born] as number);
      // Gute Spieler ohne Stammplatz (Häufung bei Topvereinen) suchen einen Verein, bei dem sie spielen.
      if (age >= 19 && age <= 29 && rank >= 12 && (w[F.ov] as number) >= club.strength - 4 && c.r() < 0.5 * scale) {
        const to = pickRoomy(c, clubsIn(c, club, (w[F.ov] as number) - 6, (w[F.ov] as number) + 1, 0.5), w[F.ov] as number);
        if (to) { relocate(c, w, club, to, valueOf(w, c.year) * (0.8 + c.r() * 0.3), ''); return; }
      }
      if (age >= 30 && age <= 33 && rank >= 13 && c.r() < 0.22 * scale) {
        const to = pick(clubsIn(c, club, club.strength - 15, club.strength - 4, 0.85), c.r);
        if (to) relocate(c, w, club, to, c.r() < 0.6 ? 0 : valueOf(w, c.year) * 0.4, '');
      } else if (age >= 18 && age <= (c.year >= 1995 ? 23 : 21) && rank >= 15 && (w[F.ov] as number) < club.strength - 5 && c.r() < 0.2 * scale * loanFrequency(c.year)) {
        // Leihen je Epoche (data/loanRules.ts `loanFrequency`: 1975 selten → ab 2005 Alltag); ins Ausland erst ab den 90ern nennenswert.
        const to = pick(clubsIn(c, club, club.strength - 18, club.strength - 6, c.year < 1990 ? 0.97 : c.year < 2005 ? 0.9 : 0.8), c.r);
        if (!to) return;
        // Ohne schwächeren Verein im eigenen Land (kleine Ligen) meist keine Leihe statt sofort ins Ausland.
        if (to.country !== club.country && c.r() < (c.year < 1990 ? 0.9 : c.year < 2005 ? 0.65 : 0.4)) return;
        if (!relocate(c, w, club, to, 0, 'l')) return;
        loans[id] = [club.id, scale < 1 ? c.year : c.year + 1];
      }
    });
  }
}

function context(g: Game, pool: Tup[], clubs: Map<string, ClubLite>, year: number, r: () => number, date: () => string): Ctx {
  const byClub = new Map<string, Tup[]>();
  for (const w of pool) { const k = w[F.club] as string; const l = byClub.get(k); if (l) l.push(w); else byClub.set(k, [w]); }
  const pw = new Map<string, number>();
  for (const x of clubs.values()) pw.set(x.id, clubPower(g, x, year));
  const ovs = new Set(Object.values(g.world?.countries ?? {}).filter((x) => x.ovs).map((x) => x.name));
  return { g, year, r, clubs, list: [...clubs.values()].sort((a, b) => b.strength - a.strength), byClub, date, moved: new Set(), pw, ovs, memo: new Map(), ovsOf: new Map(), pow13: new Map(), crowd: [], allowed: new Map() };
}

/** Sommerfenster (aus `worldPoolSeason`, nach Entwicklung/Karriereende, vor dem Nachführen der Kader). */
export function worldSummerWindow(g: Game, pool: Tup[], clubs: Map<string, ClubLite>, year: number, r: () => number): void {
  const st = storeOf(g);
  const c = context(g, pool, clubs, year, r, () => dateIn(year, 6, 1, 61, r));
  // Leih-Rückkehrer zum 1.7.
  const byId = new Map(pool.map((w) => [w[F.id] as string, w]));
  for (const [pid, [owner, back]] of Object.entries(st.l)) {
    const w = byId.get(pid);
    if (!w) { delete st.l[pid]; continue; }
    if (back > year) continue;
    delete st.l[pid];
    const from = clubs.get(w[F.club] as string), to = clubs.get(owner);
    if (!from || !to || from.id === to.id) continue;
    const l = c.byClub.get(from.id); if (l) { const i = l.indexOf(w); if (i >= 0) l.splice(i, 1); }
    (c.byClub.get(to.id) ?? c.byClub.set(to.id, []).get(to.id)!).push(w);
    move(w, to.id);
    log(g, `${year}-07-01`, w, year, from.id, to.id, 0, 'b');
  }
  runWindow(c, 1);
  overseasMarket(c);
  pruneOld(st, year);
}

/** Winterfenster: am 5.1. einmal je Winter (Aufruf `worldPoolWinter` in game/worldPool.ts aus day.ts). */
export function worldWinterWindow(g: Game, pool: Tup[], clubs: Map<string, ClubLite>, today: string): boolean {
  if (today.slice(5) !== '01-05') return false;
  const year = Number(today.slice(0, 4));
  const st = storeOf(g);
  if (st.w === year || !clubs.size) return false;
  st.w = year;
  let a = (year * 2654435761) >>> 0;
  const r = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  runWindow(context(g, pool, clubs, year, r, () => dateIn(year, 0, 5, 26, r)), 0.25);
  return true;
}

// -----------------------------------------------------------------------------
// Lesen (Vereinsprofil › Transfers)
// -----------------------------------------------------------------------------
/** Saisons mit Wechseln der Weltspieler. */
export const worldTransferSeasons = (g: Game): string[] => Object.keys(g.worldTransfers?.s ?? {});

/** Wechsel eines Vereins in einer Saison (nur bis heute), aufgeteilt wie bei deutschen Vereinen. */
export function worldTransfersOf(g: Game, clubId: string, season: string, out: ClubTransferSeason): void {
  const st = g.worldTransfers;
  const e = st?.s[season];
  const ci = e ? st!.c.indexOf(clubId) : -1;
  if (!e || ci < 0 || !e.r) return;
  const today = g.calendar.currentDate;
  const t0 = seasonStart(season);
  const me = ci.toString(36);
  for (const row of e.r.split(';')) {
    const f = row.split('|');
    if (f[6] !== me && f[7] !== me) continue;
    const date = new Date(t0 + parseInt(f[0], 36) * DAY).toISOString().slice(0, 10);
    if (date > today) continue;
    const toMe = f[7] === me;
    const kind = f[9] === 'l' ? 'loan' : f[9] === 'b' ? 'back' : undefined;
    const r: ClubTransferRow = {
      date, pid: f[1], name: decName(f[2]), pos: f[3], ov: parseInt(f[4], 36), age: parseInt(f[5], 36),
      other: st!.c[parseInt(toMe ? f[6] : f[7], 36)] ?? '', fee: parseInt(f[8], 36) * 1000, kind,
    };
    if (kind === 'loan') (toMe ? out.loanedIn : out.loanedOut).push(r);
    else (toMe ? out.ins : out.outs).push(r);
  }
}

/** Wechsel aller Saisons mit Ablöse (für Rekordtransfers im Reiter „Historie“). */
export function worldTransferRecords(g: Game, clubId: string): { ins: ClubTransferRow[]; outs: ClubTransferRow[] } {
  const all: ClubTransferSeason = { ins: [], outs: [], loanedIn: [], loanedOut: [] };
  for (const s of worldTransferSeasons(g)) worldTransfersOf(g, clubId, s, all);
  const top = (xs: ClubTransferRow[]) => xs.filter((x) => x.fee > 0 && !x.kind).sort((a, b) => b.fee - a.fee).slice(0, 3);
  return { ins: top(all.ins), outs: top(all.outs) };
}
