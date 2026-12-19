// =============================================================================
// EHEMALIGE SPIELER: eingefrorene Profile nach dem Karriereende (Wunsch Pascal 12/2026)
// -----------------------------------------------------------------------------
// Bisher verschwand ein Spieler beim Karriereende aus dem Spielstand (game/squads.ts,
// Weltpool game/worldPool.ts). Auszeichnungen und Bestenlisten behalten aber seine ID –
// dort fehlten dann Gesicht und Link. Jetzt bleibt von jedem bemerkenswerten Spieler der
// Stand seines letzten Tages als Spieler erhalten (`game.former`):
//   • `p` – voller Spieler (Werte, Statistik, Spiele, Entwicklung) mit `retiredOn`
//     (`leftAbroad`: ohne Weltspieler-Eintrag ins Ausland gewechselt).
//   • `w` – Weltspieler: der Eintrag aus dem Pool + Jahr des Karriereendes.
//   • `a` – Kennungswechsel (Verkauf ins Ausland, Verein verlässt die Spielerliga): alte → neue ID,
//     damit Ehrungen mit der alten ID weiter den Spieler finden.
// Bemerkenswert = geehrt (Kristallstern, Die Besten der Saison, Torjägerstern, Elf der
// Saison, Bestenlisten im Liga-Archiv) oder die Archiv-Regel (Spitzenstärke ≥ 78, 250
// Einsätze, eigener Verein, game/archive.ts). Höchstens MAX_FULL volle Profile.
// Anzeige/Profil: game/formerProfile.ts. Alte Spielstände: wer schon fort ist, bekommt
// ein Profil mit „Karriereende“ und den bekannten Eckdaten, ohne Werte.
// =============================================================================
import type { Player } from '../types';
import type { Game } from './state';
import type { WP } from './worldPool';
import { eachSpot, idOfRef, refOfId, worldStore } from './worldAwardsStore';

/** `leftAbroad`: nicht Karriereende, sondern ins Ausland gewechselt (ohne Weltspieler-Eintrag). */
export type RetiredPlayer = Player & { retiredOn: string; leftAbroad?: boolean };

export interface FormerState {
  v: 1;
  p: Record<string, RetiredPlayer>;
  w: Record<string, [WP, number]>;
  a: Record<string, string>;
}

type G = Game & { former?: FormerState; seasonAwards?: unknown; goldenBall?: unknown; extraAwards?: unknown; leagueArchive?: { seasons: { people?: Record<string, unknown> }[] } };

const MAX_FULL = 3000;
export const MAX_WORLD = 6000;

export const formerState = (g: Game): FormerState | undefined => (g as G).former;
const ensure = (g: Game): FormerState => ((g as G).former ??= { v: 1, p: {}, w: {}, a: {} });

// -----------------------------------------------------------------------------
// Geehrte Spieler (IDs aus allen Ehrungen und Bestenlisten)
// -----------------------------------------------------------------------------

/** Angaben zu einem Geehrten aus den Ehrungen (für Spieler, von denen sonst nichts mehr bleibt). */
export interface HonourRef { n: string; nat?: string; pos?: string; age?: number; born?: number; year?: number; c?: string; cn?: string }
type HonourMap = Map<string, HonourRef> & { wnum?: Set<number> };

const honourCache = new WeakMap<Game, { key: string; map: Map<string, HonourRef> }>();

/** Jahr aus Saison („2022/23“) oder Jahreszahl. */
const yearOf = (s: unknown): number | undefined => {
  const n = typeof s === 'number' ? s : typeof s === 'string' ? Number(s.slice(0, 4)) : NaN;
  return Number.isFinite(n) && n > 1800 ? n : undefined;
};

/** Alle Objekte `{ p, n }` (Ehrungseinträge) einsammeln; `year` = Jahr der umgebenden Saison. */
function walk(o: unknown, year: number | undefined, out: Map<string, HonourRef>): void {
  if (Array.isArray(o)) { for (const x of o) walk(x, year, out); return; }
  if (!o || typeof o !== 'object') return;
  const r = o as Record<string, unknown>;
  const y = yearOf(r.year) ?? yearOf(r.season) ?? yearOf(r.s) ?? year;
  if (typeof r.p === 'string' && typeof r.n === 'string') {
    const prev = out.get(r.p);
    // Neuester Eintrag gewinnt (Verein, Alter zuletzt)
    if (!prev || (y ?? 0) >= (prev.year ?? 0)) {
      out.set(r.p, {
        n: r.n, nat: typeof r.nat === 'string' ? r.nat : prev?.nat, pos: typeof r.pos === 'string' ? r.pos : prev?.pos,
        age: typeof r.a === 'number' ? r.a : prev?.age, born: prev?.born, year: y, c: typeof r.c === 'string' ? r.c : prev?.c, cn: typeof r.cn === 'string' ? r.cn : prev?.cn,
      });
    }
    return;
  }
  for (const [k, v] of Object.entries(r)) if (k !== 'wv' && v && typeof v === 'object') walk(v, y, out);
}

/** Geehrte Spieler: ID → Angaben (zwischengespeichert je Tag und Umfang der Ehrungen). */
export function honourIndex(g: Game): Map<string, HonourRef> {
  const gg = g as G;
  const arch = gg.leagueArchive?.seasons ?? [];
  const len = (x: unknown, k: string) => ((x as Record<string, unknown[]> | undefined)?.[k]?.length ?? 0);
  const key = `${g.calendar.currentDate}|${arch.length}|${len(gg.goldenBall, 'years')}|${len(gg.seasonAwards, 'seasons')}|${len(gg.extraAwards, 'shoe')}|${len(gg.extraAwards, 'xi')}`;
  const c = honourCache.get(g);
  if (c && c.key === key) return c.map;
  const map = new Map<string, HonourRef>();
  walk(gg.goldenBall, undefined, map);
  walk(gg.seasonAwards, undefined, map);
  walk(gg.extraAwards, undefined, map);
  // Bestenlisten im Liga-Archiv: people = ID → [Name, Verein, Position]
  for (const s of arch as { season?: string; people?: Record<string, [string, string, string]> }[]) {
    for (const [id, x] of Object.entries(s.people ?? {})) {
      if (!map.has(id)) map.set(id, { n: x[0], c: x[1], pos: x[2], year: yearOf(s.season) });
    }
  }
  // Auszeichnungen der Auslandsligen (Zahl = Weltspieler wp<base36>, game/worldAwardsStore.ts)
  const wv = worldStore(g);
  const wnum = new Set<number>();
  if (wv) {
    for (const s of Object.values(wv.s)) for (const l of Object.values(s)) eachSpot(l, (a, i) => { if (typeof a[i] === 'number') wnum.add(a[i] as number); });
    for (const [k, v] of Object.entries(wv.gone ?? {})) {
      const id = idOfRef(Number(k));
      if (id && !map.has(id)) map.set(id, { n: v[0], pos: v[2], born: v[1] });
    }
  }
  (map as HonourMap).wnum = wnum;
  honourCache.set(g, { key, map });
  return map;
}

/** Ist der Spieler irgendwo geehrt (Ehrungen, Bestenlisten, Auslands-Auszeichnungen)? */
export function isHonoured(g: Game, id: string): boolean {
  const m = honourIndex(g) as HonourMap;
  if (m.has(id)) return true;
  const r = refOfId(id);
  return typeof r === 'number' && !!m.wnum?.has(r);
}

/** Geehrt unter dieser oder einer früheren Kennung (Kennungswechsel, z. B. Camp-Kind → Weltspieler). */
function honouredAny(g: Game, id: string): boolean {
  if (isHonoured(g, id)) return true;
  const a = formerState(g)?.a;
  if (!a) return false;
  for (const from in a) if (a[from] === id && isHonoured(g, from)) return true;
  return false;
}

// -----------------------------------------------------------------------------
// Einfrieren
// -----------------------------------------------------------------------------

/** Wie die Archiv-Regel (game/archive.ts) – plus jeder Geehrte. */
function notable(g: Game, p: Player): boolean {
  const peak = Math.max(p.overall, ...(p.development?.abilityHistory ?? []).map((h) => h.ability));
  return peak >= 78 || (p.careerStats?.appearances ?? 0) >= 250 || p.clubId === g.managedClubId || honouredAny(g, p.id);
}

/**
 * Letzter Tag als Spieler: Stand einfrieren (Werte, Statistik, Entwicklung), wenn der Spieler
 * bemerkenswert ist. Aufruf direkt vor dem Entfernen aus `game.players`.
 */
export function freezeRetired(g: Game, p: Player, date: string, why: 'retired' | 'abroad' = 'retired'): void {
  if (!p || !notable(g, p)) return;
  const st = ensure(g);
  const copy = JSON.parse(JSON.stringify(p)) as RetiredPlayer;
  copy.retiredOn = date;
  if (why === 'abroad') copy.leftAbroad = true;
  // Laufende Zustände des Kaders gelten nicht mehr
  delete (copy as Partial<Player>).injury;
  copy.transferListed = false;
  delete (copy as Partial<Player> & { loanListed?: boolean }).loanListed;
  st.p[p.id] = copy;
  delete st.a[p.id];
  const ids = Object.keys(st.p);
  if (ids.length > MAX_FULL) {
    // Unauffälligste fremde Karrieren zuerst entfernen (eigene und geehrte bleiben)
    const score = (x: RetiredPlayer) => (x.clubId === g.managedClubId ? 1000 : 0) + (isHonoured(g, x.id) ? 500 : 0) + x.overall;
    ids.sort((a, b) => score(st.p[a]) - score(st.p[b]));
    for (const id of ids.slice(0, ids.length - MAX_FULL)) delete st.p[id];
  }
}

/** Weltspieler verlassen den Pool: Geehrte mit Jahr des Karriereendes festhalten. */
export function freezeWorldGone(g: Game, gone: WP[], year: number): void {
  if (!gone.length) return;
  let st: FormerState | undefined;
  for (const w of gone) {
    const id = w[0];
    if (g.players[id] || !honouredAny(g, id)) continue;
    st ??= ensure(g);
    st.w[id] = [[...w] as WP, year];
  }
  if (st) {
    const ids = Object.keys(st.w);
    if (ids.length > MAX_WORLD) {
      ids.sort((a, b) => st!.w[a][1] - st!.w[b][1]);
      for (const id of ids.slice(0, ids.length - MAX_WORLD)) delete st.w[id];
    }
  }
}

/** Neue Kennung (Verkauf ins Ausland, Kader in die Welt): alte ID zeigt auf die neue. */
export function aliasPlayer(g: Game, from: string, to: string): void {
  if (!from || !to || from === to) return;
  const st = ensure(g);
  st.a[from] = to;
  // Ketten verkürzen (a → b, b → c ⇒ a → c)
  for (const k of Object.keys(st.a)) if (st.a[k] === from) st.a[k] = to;
}

/** Aktuelle Kennung eines Spielers (folgt Kennungswechseln). */
export function currentPlayerId(g: Game, id: string): string {
  const a = formerState(g)?.a;
  let cur = id;
  for (let i = 0; a && a[cur] && i < 8; i++) cur = a[cur];
  return cur;
}
