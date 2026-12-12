// =============================================================================
// QUALIFIKATION UND NATIONENLIGA (Wunsch Pascal 12/2026: „alle Wettbewerbe für
// Nationalmannschaften der Welt“, historisch je Epoche inkl. Qualifikation).
// -----------------------------------------------------------------------------
// Eine Kampagne (`QualCampaign`, optional in `NationalState.quals`) = Gruppen mit
// Hin- und Rückspielen eines Verbandes:
//   • Q  – Qualifikation für WM (je Verband, Plätze nach `wmQuota`), EM und die
//          Kontinentalturniere mit Qualifikation (Afrika, Asien, Nord-/Mittelamerika).
//          Gastgeber sind gesetzt. Weiter: die besten `spots` nach Platz, Punkten je
//          Spiel, Tordifferenz je Spiel (Gruppensieger vor Zweiten …).
//   • NL – Nationenliga (Europa ab 2018, Nord-/Mittelamerika ab 2019): Ligen A–D nach
//          der letzten Ausgabe (Auf-/Abstieg, `NationalState.nlSeed`), sonst nach Stärke;
//          die Gruppensieger der Liga A spielen die Endrunde (data/continentalCups.ts).
// Gespielt wird in den Länderspielfenstern (nationalGame.ts `startWindow`): je Termin
// und Kampagne höchstens ein Spieltag, jede Nation höchstens ein Spiel; wer frei ist,
// spielt ein Freundschaftsspiel. Was bis zum Stichtag (`until`) nicht gespielt ist,
// wird dann nachgeholt (gleich ausgerechnet). Beginnt das Spiel mitten in einer
// Kampagne, sind die bisherigen Spieltage beim ersten Tag schon ausgespielt.
// Gruppengröße passt sich den Terminen an (Hin- und Rück, sonst nur Hinspiele).
// =============================================================================
import type { Game } from '../state';
import { intlWindowPlan } from '../../data/intlCalendar';
import { NATION_BY_CODE, confOf, tournamentsOfYear, wmQuota, type Conf, type TournamentDef, type TournamentKind } from '../../data/nationalTeams';
import { KIND_CONF, KIND_SHORT, cupsStartingIn, nationsLeagueYear } from '../../data/continentalCups';
import { addDaysISO } from '../../engine/trainingPlan';
import { hashStr, mulberry32, simNationGoals } from '../../engine/leagues';
import { natSalt } from './rngSalt';
import { activeNations } from './pool';
import { qualify, type NtMatch } from './tournament';

/** Spiel einer Kampagne: Spieltag `r`, Datum/Ergebnis erst nach dem Spiel. */
export interface QualFix { r: number; a: string; b: string; d?: string; ga?: number; gb?: number }
export interface QualGroup { name: string; teams: string[] }
export interface QualCampaign {
  /** „WM 1978|UEFA“, „EM 1980|UEFA“, „NL 2018|UEFA“ … */
  key: string;
  mode: 'Q' | 'NL';
  /** Ziel: Turnierart und -jahr (NL/NN: Jahr der Ligaphase). */
  kind: TournamentKind; year: number; conf: Conf;
  /** Bezeichnung der Spiele („WM-Qualifikation“, „Nationenliga“). */
  label: string;
  from: string; until: string;
  /** Q: Plätze für das Turnier. */
  spots: number;
  /** Q, Europa: historischer Modus – direkt qualifiziert sind die ersten `top` jeder Gruppe und die
   *  `best` besten Nächstplatzierten; die folgenden `po` Nächstplatzierten spielen Hin und Rück
   *  um die übrigen Plätze (optional; ohne = Gruppensieger bzw. Beste nach Platz). */
  top?: number; best?: number; po?: number;
  /** Q: ohne Qualifikation dabei (Titelverteidiger: WM bis 2002, Afrika bis 2012), optional. */
  auto?: string[];
  groups: QualGroup[];
  fx: QualFix[];
  done?: boolean;
  /** Q: qualifiziert · NL: Endrundenteilnehmer (Sieger Liga A). */
  qualified?: string[];
}
/** Setzliste der Nationenliga je Art (Ligen nach Auf-/Abstieg der letzten Ausgabe). */
export type NlSeed = Partial<Record<'NL' | 'NN', string[][]>>;
interface QualState { quals?: QualCampaign[]; nlSeed?: NlSeed; salt?: number }

const yearOf = (iso: string) => parseInt(iso.slice(0, 4), 10);
const iso = (y: number, m: number, d: number) => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

/** Bezeichnung der Qualifikationsspiele. */
export const qualLabel = (kind: TournamentKind) => (kind === 'WM' || kind === 'EM' ? `${kind}-Qualifikation` : kind === 'NL' || kind === 'NN' ? 'Nationenliga' : `Qualifikation ${KIND_SHORT[kind]}`);

/** Vorlauf: ab wann gespielt wird, Stichtag 40 Tage vor dem Anpfiff. */
function windowOf(def: TournamentDef, conf: Conf, prevEnd: string | null): { from: string; until: string } {
  const y = def.year;
  const until = addDaysISO(def.start, -40);
  let from: string;
  if (def.kind === 'WM') from = conf === 'CONMEBOL' && y >= 1998 ? iso(y - 3, 7, 1) : conf === 'UEFA' && y >= 2022 ? iso(y - 1, 3, 1) : iso(y - 2, 7, 1);
  else if (def.kind === 'EM') from = y >= 2020 ? iso(y - 1, 3, 1) : iso(y - 2, 7, 1);
  else if (def.kind === 'AS') from = addDaysISO(def.start, -730);
  else from = prevEnd ? addDaysISO(prevEnd, 20) : addDaysISO(def.start, -640);
  return { from, until };
}

/** Geschätzte Termine (Fenster-Spiele) zwischen zwei Tagen. */
function datesBetween(from: string, until: string): number {
  let n = 0;
  for (let y0 = yearOf(from) - 1; y0 <= yearOf(until); y0++) {
    for (const w of intlWindowPlan(y0)) {
      if (w.friendly) continue;
      const d = iso(w.year, w.month, w.from);
      if (d >= from && d <= until) n += w.games;
    }
  }
  return n;
}

/** Spielrunden „jeder gegen jeden“ (Kreisverfahren), optional mit Rückrunde. */
function rounds(teams: string[], double: boolean): [string, string][][] {
  const l: (string | null)[] = [...teams];
  if (l.length % 2) l.push(null);
  const n = l.length;
  const out: [string, string][][] = [];
  for (let k = 0; k < n - 1; k++) {
    const rd: [string, string][] = [];
    for (let i = 0; i < n / 2; i++) { const a = l[i], b = l[n - 1 - i]; if (a && b) rd.push(k % 2 ? [b, a] : [a, b]); }
    out.push(rd);
    l.splice(1, 0, l.pop()!);
  }
  return double ? [...out, ...out.map((rd) => rd.map(([a, b]) => [b, a] as [string, string]))] : out;
}

/** Gruppen bilden: `seeded` nach Stärke, Töpfe schlangenförmig; Spielplan je Gruppe. */
function drawGroups(seeded: string[], nGroups: number, names: (i: number) => string, r: () => number, dates: number): { groups: QualGroup[]; fx: QualFix[] } {
  const groups: QualGroup[] = Array.from({ length: nGroups }, (_, i) => ({ name: names(i), teams: [] }));
  for (let pot = 0; pot * nGroups < seeded.length; pot++) {
    const chunk = seeded.slice(pot * nGroups, (pot + 1) * nGroups);
    const order = pot === 0 ? chunk : [...chunk].sort(() => r() - 0.5);
    order.forEach((c, i) => groups[i].teams.push(c));
  }
  const fx: QualFix[] = [];
  for (const gr of groups) {
    const k = gr.teams.length + (gr.teams.length % 2);
    const double = 2 * (k - 1) <= Math.max(dates, 2);
    rounds(gr.teams, double).forEach((rd, i) => rd.forEach(([a, b]) => fx.push({ r: i, a, b })));
  }
  return { groups, fx };
}

/** Anzahl Gruppen für n Teams und `spots` Plätze bei `dates` Terminen:
 *  viele Plätze → Gruppen mit Erstem und Zweitem (n/spots ≤ 4), sonst je Platz eine Gruppe;
 *  zu große Gruppen → doppelt so viele Gruppen, die Sieger spielen Entscheidungsspiele. */
/**
 * Europa-Qualifikation wie historisch: Gruppen und wer direkt bzw. über Entscheidungsspiele
 * weiterkommt (EM 1976: acht Gruppensieger im Viertelfinale, Hin und Rück, um vier Plätze).
 * Plätze aus den Entscheidungsspielen der Nationenliga (EM 2021/2024) füllt das Turnier mit den Besten auf.
 */
const UEFA_PLAN: Record<string, { groups: number; top: number; best?: number; po?: number }> = {
  'EM 1976': { groups: 8, top: 0, po: 8 }, 'EM 1980': { groups: 7, top: 1 }, 'EM 1984': { groups: 7, top: 1 }, 'EM 1988': { groups: 7, top: 1 },
  'EM 1992': { groups: 7, top: 1 }, 'EM 1996': { groups: 8, top: 1, best: 6, po: 2 }, 'EM 2000': { groups: 9, top: 1, best: 1, po: 8 },
  'EM 2004': { groups: 10, top: 1, po: 10 }, 'EM 2008': { groups: 7, top: 2 }, 'EM 2012': { groups: 9, top: 1, best: 1, po: 8 },
  'EM 2016': { groups: 9, top: 2, best: 1, po: 8 }, 'EM 2021': { groups: 10, top: 2 }, 'EM 2024': { groups: 10, top: 2 },
  'WM 1978': { groups: 9, top: 1 }, 'WM 1982': { groups: 7, top: 2 }, 'WM 1986': { groups: 7, top: 1, best: 6 }, 'WM 1990': { groups: 7, top: 1, best: 6 },
  'WM 1994': { groups: 6, top: 2 }, 'WM 1998': { groups: 9, top: 1, best: 1, po: 8 }, 'WM 2002': { groups: 9, top: 1, best: 1, po: 8 },
  'WM 2006': { groups: 8, top: 1, best: 2, po: 6 }, 'WM 2010': { groups: 9, top: 1, po: 8 }, 'WM 2014': { groups: 9, top: 1, po: 8 },
  'WM 2018': { groups: 9, top: 1, po: 8 }, 'WM 2022': { groups: 10, top: 1, po: 6 }, 'WM 2026': { groups: 12, top: 1, po: 8 },
};
/** Direkt Qualifizierte nach Platz (Anzeige: Plätze markieren). */
export function directCount(q: QualCampaign): number {
  if (q.top != null) return q.top * q.groups.length + (q.best ?? 0);
  return q.groups.length <= q.spots ? q.spots : q.groups.length;
}

function groupCount(n: number, spots: number, dates: number, single?: boolean): number {
  if (single || n <= 6) return 1;
  const ratio = n / spots;
  let G = ratio <= 4 ? Math.max(1, Math.ceil(spots / 2)) : spots;
  if (ratio > 7) while (n / G > 6 && G < n / 3) G *= 2;
  // Zu wenig Termine selbst für Hinspiele: kleinere Gruppen.
  while (Math.ceil(n / G) - 1 > Math.max(2, dates) && G < n / 3) G = G >= spots ? G * 2 : G + 1;
  return G;
}

/** Stufe der Entscheidungsspiele (Spieltag-Nummer ab PO_R). */
export const PO_R = 1000;

// -----------------------------------------------------------------------------
// Tabellen
// -----------------------------------------------------------------------------
export interface QualRow { c: string; p: number; w: number; d: number; l: number; gf: number; ga: number; pts: number }
/** Tabelle einer Gruppe (nur gespielte Spiele bis `upTo`). */
export function qualTable(q: QualCampaign, gr: QualGroup, upTo = '9999'): QualRow[] {
  const inGroup = new Set(gr.teams);
  const three = q.year >= 1995;
  const rows = new Map(gr.teams.map((c) => [c, { c, p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0 }]));
  for (const f of q.fx) {
    if (f.ga == null || f.gb == null || !f.d || f.d > upTo || f.r >= PO_R || !inGroup.has(f.a)) continue;
    const A = rows.get(f.a), B = rows.get(f.b);
    if (!A || !B) continue;
    A.p++; B.p++; A.gf += f.ga; A.ga += f.gb; B.gf += f.gb; B.ga += f.ga;
    if (f.ga > f.gb) { A.w++; B.l++; A.pts += three ? 3 : 2; } else if (f.ga < f.gb) { B.w++; A.l++; B.pts += three ? 3 : 2; } else { A.d++; B.d++; A.pts++; B.pts++; }
  }
  return [...rows.values()].sort((x, y) => y.pts - x.pts || (y.gf - y.ga) - (x.gf - x.ga) || y.gf - x.gf || x.c.localeCompare(y.c));
}

/** Rangfolge über alle Gruppen: Platz, Punkte je Spiel, Tordifferenz je Spiel, Tore. */
export function qualRanking(q: QualCampaign, upTo = '9999'): { c: string; place: number; group: string }[] {
  const all: { c: string; place: number; group: string; ppg: number; gd: number; gf: number }[] = [];
  for (const gr of q.groups) qualTable(q, gr, upTo).forEach((x, place) => all.push({ c: x.c, place, group: gr.name, ppg: x.p ? x.pts / x.p : 0, gd: x.p ? (x.gf - x.ga) / x.p : 0, gf: x.gf }));
  return all.sort((a, b) => a.place - b.place || b.ppg - a.ppg || b.gd - a.gd || b.gf - a.gf);
}

// -----------------------------------------------------------------------------
// Anlegen
// -----------------------------------------------------------------------------
const stOf = (st: unknown) => st as QualState;

/** Kampagnen anlegen, deren Vorlauf begonnen hat (täglich, billig). */
export function planCampaigns(g: Game, st: unknown, today: string, strength: () => Map<string, number>, hostPick: (k: TournamentKind, y: number) => string, holderOf?: (k: TournamentKind, before: string) => string): void {
  const S = stOf(st);
  const quals = (S.quals ??= []);
  const y = yearOf(today);
  const have = new Set(quals.map((q) => q.key));
  const defs: TournamentDef[] = [];
  for (let k = 0; k <= 4; k++) {
    defs.push(...tournamentsOfYear(y + k, hostPick));
    defs.push(...cupsStartingIn(y + k, hostPick).filter((d) => d.kind === 'AF' || d.kind === 'AS' || d.kind === 'NA'));
  }
  let str: Map<string, number> | null = null;
  for (const def of defs) {
    const confs: [Conf, number][] = def.kind === 'WM'
      ? (Object.entries(wmQuota(def.teams, def.year)) as [Conf, number][]).map(([c, n]) => [c, n - def.hosts.filter((h) => NATION_BY_CODE[h] && confOf(NATION_BY_CODE[h], def.year) === c).length])
      : [[KIND_CONF[def.kind]!, def.teams - (def.hostQ ? 0 : def.hosts.length)]];
    for (const [conf, spots0] of confs) {
      const key = `${def.kind} ${def.year}|${conf}`;
      if (have.has(key) || spots0 <= 0 || today >= addDaysISO(def.start, -40)) continue;
      const prev = def.kind === 'WM' || def.kind === 'EM' ? null : prevEnd(def, hostPick);
      const { from, until } = windowOf(def, conf, prev);
      if (today < from || today >= until) continue;
      // Titelverteidiger ohne Qualifikation (WM bis 2002, Afrikameisterschaft bis 2012).
      const holder = holderOf && ((def.kind === 'WM' && def.year <= 2002) || (def.kind === 'AF' && def.year <= 2012)) ? holderOf(def.kind, def.start) : '';
      const auto = holder && !def.hosts.includes(holder) && NATION_BY_CODE[holder] && confOf(NATION_BY_CODE[holder], def.year) === conf ? [holder] : [];
      const spots = spots0 - auto.length;
      if (spots <= 0) continue;
      str ??= strength();
      const q = newCampaign(def, conf, spots, from, until, str, auto, natSalt(S));
      if (!q) continue;
      quals.push(q); have.add(key);
      if (from < today) backfill(q, from, today, str, natSalt(S));
    }
  }
  // Nationenliga: Ligaphase im Herbst (Europa 1.9.–30.11., Nord-/Mittelamerika 1.9.–30.11.).
  for (const kind of ['NL', 'NN'] as const) {
    if (!nationsLeagueYear(kind, y)) continue;
    const key = `${kind} ${y}|${KIND_CONF[kind]}`;
    const from = iso(y, 8, 25), until = iso(y, 11, 30);
    if (have.has(key) || today < iso(y, 6, 1) || today >= until) continue;
    str ??= strength();
    const q = newLeague(S, kind, y, from, until, str);
    if (q) { quals.push(q); have.add(key); if (from < today) backfill(q, from, today, str, natSalt(S)); }
  }
}

/** Ende der vorigen Ausgabe derselben Art (für den Vorlauf der Kontinentalturniere). */
function prevEnd(def: TournamentDef, hostPick: (k: TournamentKind, y: number) => string): string | null {
  for (let y = def.year - 1; y >= def.year - 5; y--) {
    const p = cupsStartingIn(y, hostPick).find((d) => d.kind === def.kind) ?? cupsStartingIn(y + 1, hostPick).find((d) => d.kind === def.kind && d.year !== def.year && d.end < def.start);
    if (p && p.end < def.start) return p.end;
  }
  return null;
}

function newCampaign(def: TournamentDef, conf: Conf, spots: number, from: string, until: string, str: Map<string, number>, auto: string[] = [], salt = 0): QualCampaign | null {
  const y = def.year;
  const teams = activeNations(y).filter((c) => activeNations(yearOf(from)).includes(c) && confOf(NATION_BY_CODE[c], y) === conf && (def.hostQ || !def.hosts.includes(c)) && !auto.includes(c))
    .sort((a, b) => (str.get(b) ?? 0) - (str.get(a) ?? 0));
  if (teams.length <= spots) return null; // alle dabei – keine Qualifikation
  const dates = datesBetween(from, until);
  const r = mulberry32(hashStr(`${def.kind}${def.year}|${conf}|quali|${salt}`));
  const plan = conf === 'UEFA' ? UEFA_PLAN[`${def.kind} ${y}`] : undefined;
  const G = plan && teams.length >= plan.groups * 3 ? plan.groups : groupCount(teams.length, spots, dates, conf === 'CONMEBOL' && def.kind === 'WM' && y >= 1998);
  const { groups, fx } = drawGroups(teams, G, (i) => String(i + 1), r, dates);
  return { key: `${def.kind} ${def.year}|${conf}`, mode: 'Q', kind: def.kind, year: y, conf, label: qualLabel(def.kind), from, until, spots, groups, fx, ...(auto.length ? { auto } : {}), ...(plan && G === plan.groups ? { top: plan.top, best: plan.best, po: plan.po } : {}) };
}

/** Nationenliga: Ligen A–D (Europa) bzw. A–C (Nord-/Mittelamerika). */
function newLeague(S: QualState, kind: 'NL' | 'NN', y: number, from: string, until: string, str: Map<string, number>): QualCampaign | null {
  const conf = KIND_CONF[kind]!;
  const teams = activeNations(y).filter((c) => confOf(NATION_BY_CODE[c], y) === conf).sort((a, b) => (str.get(b) ?? 0) - (str.get(a) ?? 0));
  if (teams.length < 8) return null;
  const sizes = kind === 'NL' ? (y === 2018 ? [12, 12, 15] : [16, 16, 16]) : [12, 16];
  const seed = S.nlSeed?.[kind];
  // Ligen: nach der letzten Ausgabe (Auf-/Abstieg), neue Nationen hinten, Ausgeschiedene raus.
  const order = seed ? [...seed.flat().filter((c) => teams.includes(c)), ...teams.filter((c) => !seed.flat().includes(c))] : teams;
  const leagues: string[][] = [];
  let i = 0;
  for (const n of sizes) { leagues.push(order.slice(i, i + n)); i += n; }
  leagues.push(order.slice(i));
  const r = mulberry32(hashStr(`${kind}${y}|liga|${natSalt(S)}`));
  const groups: QualGroup[] = [], fx: QualFix[] = [];
  leagues.forEach((l, li) => {
    if (!l.length) return;
    const letter = String.fromCharCode(65 + li);
    const per = kind === 'NN' && li === 0 ? 3 : 4;
    const nG = Math.max(1, Math.round(l.length / per));
    const sorted = [...l].sort((a, b) => (str.get(b) ?? 0) - (str.get(a) ?? 0));
    const d = drawGroups(sorted, nG, (k) => `${letter}${k + 1}`, r, 6);
    groups.push(...d.groups); fx.push(...d.fx);
  });
  return { key: `${kind} ${y}|${conf}`, mode: 'NL', kind, year: y, conf, label: 'Nationenliga', from, until, spots: 4, groups, fx };
}

// -----------------------------------------------------------------------------
// Spielen
// -----------------------------------------------------------------------------
function playFix(f: QualFix, date: string, S: (c: string) => number, r: () => number): void {
  // Wie in der Endrunde: Stärke wirkt deutlich (sonst qualifizieren sich Außenseiter zu oft), mit Heimvorteil.
  const res = simNationGoals(S(f.a), S(f.b), false, r);
  f.d = date; f.ga = res.home; f.gb = res.away;
}

/** Bisherige Spieltage einer mitten im Lauf angelegten Kampagne (Spielstart) gleich ausspielen. */
function backfill(q: QualCampaign, from: string, today: string, str: Map<string, number>, salt: number): void {
  const total = Math.max(1, Date.parse(q.until) - Date.parse(from));
  const share = Math.max(0, Math.min(1, (Date.parse(today) - Date.parse(from)) / total));
  const maxR = Math.max(...q.fx.map((f) => f.r)) + 1;
  const upTo = Math.floor(maxR * share);
  const r = mulberry32(hashStr(`${q.key}|vorher|${salt}`));
  const span = Math.max(1, Math.round((Date.parse(today) - Date.parse(from)) / 864e5) - 2);
  for (const f of q.fx) if (f.r < upTo) playFix(f, addDaysISO(from, Math.floor((f.r + 0.5) / Math.max(1, upTo) * span)), (c) => str.get(c) ?? 60, r);
}

/** Termin im Länderspielfenster: je Kampagne höchstens ein Spieltag, jede Nation höchstens ein Spiel.
 *  Liefert die Spiele (Stufe = Bezeichnung der Kampagne); `busy` sammelt die belegten Nationen. */
export function playCampaignDate(st: unknown, date: string, strength: (c: string) => number, r: () => number, busy: Set<string>): NtMatch[] {
  const S = stOf(st);
  const out: NtMatch[] = [];
  const prio = (q: QualCampaign) => (q.kind === 'WM' ? 0 : q.kind === 'EM' ? 1 : q.mode === 'NL' ? 3 : 2);
  const open = (S.quals ?? []).filter((q) => !q.done && q.from <= date && date < q.until).sort((a, b) => prio(a) - prio(b));
  for (const q of open) {
    const left = q.fx.filter((f) => f.ga == null);
    if (!left.length) continue;
    const r0 = Math.min(...left.map((f) => f.r));
    for (const f of left) {
      if (f.r !== r0 || busy.has(f.a) || busy.has(f.b)) continue;
      busy.add(f.a); busy.add(f.b);
      playFix(f, date, strength, r);
      out.push({ date, stage: q.label, a: f.a, b: f.b, ga: f.ga!, gb: f.gb! });
    }
  }
  return out;
}

/** Stichtag: Rest nachholen, Qualifizierte festhalten, Nationenliga: Auf-/Abstieg. */
export function finishCampaigns(st: unknown, today: string, strength: () => Map<string, number>): void {
  const S = stOf(st);
  let str: Map<string, number> | null = null;
  for (const q of S.quals ?? []) {
    if (q.done || today < q.until) continue;
    const left = q.fx.filter((f) => f.ga == null);
    if (left.length) {
      str ??= strength();
      const r = mulberry32(hashStr(`${q.key}|nachgeholt|${natSalt(st)}`));
      for (const f of left) playFix(f, q.until, (c) => str!.get(c) ?? 60, r);
    }
    finalize(S, q, () => (str ??= strength()));
  }
  // Alte Kampagnen aufräumen (Turnier längst vorbei).
  if (S.quals) S.quals = S.quals.filter((q) => !q.done || q.until >= addDaysISO(today, -400));
}

function finalize(S: QualState, q: QualCampaign, str: () => Map<string, number>): void {
  q.done = true;
  if (q.mode === 'Q') {
    const rank = qualRanking(q);
    let direct: string[] = [];
    let left: string[];
    if (q.top != null) {
      // Historischer Modus: Erste `top` je Gruppe + `best` beste Nächste direkt, die folgenden `po` in die Entscheidungsspiele.
      const next = rank.filter((x) => x.place === q.top);
      direct = [...rank.filter((x) => x.place < q.top!).map((x) => x.c), ...next.slice(0, q.best ?? 0).map((x) => x.c)];
      left = next.slice(q.best ?? 0, (q.best ?? 0) + (q.po ?? 0)).map((x) => x.c);
      const want = Math.max(0, q.spots - direct.length);
      if (!left.length || want === 0) { q.qualified = direct.slice(0, q.spots); return; }
      q.spots = direct.length + Math.min(want, Math.floor(left.length / 2));
    } else {
      if (q.groups.length <= q.spots) { q.qualified = rank.slice(0, q.spots).map((x) => x.c); return; }
      // Mehr Gruppen als Plätze: Gruppensieger spielen Entscheidungsspiele (Hin und Rück), bis die Plätze stehen.
      left = rank.filter((x) => x.place === 0).map((x) => x.c);
    }
    const target = q.spots - direct.length;
    const S0 = str();
    const r = mulberry32(hashStr(`${q.key}|po|${natSalt(S)}`));
    let lvl = 0;
    while (left.length > target) {
      const pairs = Math.min(left.length - target, Math.floor(left.length / 2));
      const keep = left.slice(0, left.length - 2 * pairs), play = left.slice(left.length - 2 * pairs);
      const next = [...keep];
      for (let i = 0; i < pairs; i++) {
        const a = play[i], b = play[play.length - 1 - i];
        const f1: QualFix = { r: PO_R + lvl, a, b }, f2: QualFix = { r: PO_R + lvl, a: b, b: a };
        playFix(f1, q.until, (c) => S0.get(c) ?? 60, r); playFix(f2, q.until, (c) => S0.get(c) ?? 60, r);
        q.fx.push(f1, f2);
        const ta = f1.ga! + f2.gb!, tb = f1.gb! + f2.ga!;
        next.push(ta > tb ? a : tb > ta ? b : f2.gb! > f1.gb! ? a : f1.gb! > f2.gb! ? b : r() < 0.5 + ((S0.get(a) ?? 60) - (S0.get(b) ?? 60)) / 60 ? a : b);
      }
      left = next; lvl++;
    }
    q.qualified = [...direct, ...left];
    return;
  }
  // Nationenliga: Sieger Liga A in die Endrunde; Auf-/Abstieg für die nächste Ausgabe.
  const letters = [...new Set(q.groups.map((gr) => gr.name[0]))];
  const tabs = letters.map((L) => q.groups.filter((gr) => gr.name[0] === L).map((gr) => qualTable(q, gr).map((x) => x.c)));
  q.qualified = tabs[0].map((t) => t[0]).slice(0, 4);
  const leagues = tabs.map((gs) => gs.flat());
  for (let k = 0; k + 1 < tabs.length; k++) {
    const down = tabs[k].map((t) => t[t.length - 1]);
    const up = tabs[k + 1].map((t) => t[0]);
    leagues[k] = [...leagues[k].filter((c) => !down.includes(c)), ...up];
    leagues[k + 1] = [...down, ...leagues[k + 1].filter((c) => !up.includes(c))];
  }
  (S.nlSeed ??= {})[q.kind as 'NL' | 'NN'] = leagues;
}

// -----------------------------------------------------------------------------
// Ergebnis für das Turnier
// -----------------------------------------------------------------------------
/** Kampagnen eines Turniers („WM 1978“). */
export const campaignsFor = (st: unknown, kind: TournamentKind, year: number) => (stOf(st).quals ?? []).filter((q) => q.kind === kind && q.year === year);

/** Teilnehmerfeld aus den Kampagnen (Gastgeber + Qualifizierte), aufgefüllt/gekürzt auf die Turniergröße.
 *  null = für dieses Turnier gibt es keine Kampagne (alter Weg: `qualify`). */
export function campaignField(st: unknown, def: TournamentDef, today: string, strength: () => Map<string, number>): string[] | null {
  const kind = def.kind;
  const qs = kind === 'NL' || kind === 'NN' ? campaignsFor(st, kind, def.year) : campaignsFor(st, kind, def.year).filter((q) => q.mode === 'Q');
  if (!qs.length) return null;
  if (qs.some((q) => !q.done)) {
    // Stichtag noch nicht erreicht (z. B. Turnier vorgezogen): jetzt abschließen.
    for (const q of qs) if (!q.done) q.until = today < q.until ? today : q.until;
    finishCampaigns(st, today, strength);
  }
  if (kind === 'NL' || kind === 'NN') return qs[0].qualified ?? null;
  const str = strength();
  const field = def.hostQ ? [] : [...def.hosts.filter((h) => str.has(h))];
  for (const q of qs) for (const c of [...(q.auto ?? []), ...(q.qualified ?? [])]) if (!field.includes(c) && str.has(c)) field.push(c);
  if (field.length > def.teams) return field.slice(0, def.teams);
  if (field.length < def.teams) for (const c of qualify(def, str, yearOf(today))) { if (field.length >= def.teams) break; if (!field.includes(c)) field.push(c); }
  return field;
}
