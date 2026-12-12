// =============================================================================
// WM/EM-Archiv + Daten für Wettbewerbe › Weltmeisterschaft / Europameisterschaft
// (Wunsch Pascal 12/2026). Ein beendetes Turnier wird schlank aufbewahrt
// (`NationalState.past`, optional: Gruppen, Spiele ohne Torschützen, Ergebnisse,
// Torjäger-Top 10; Aufgebote/Namen/Stärken fallen weg) – höchstens PAST_MAX Turniere je Art
// (WM, EM und die Kontinentalturniere aus data/continentalCups.ts).
// Ausgaben vor dem Spielstart kommen aus data/nationalHistory.ts (nur Endspiel),
// ältere Spielstände ohne `past` zeigen ihre Turniere aus `archive` (nur Ergebnis).
// =============================================================================
import { t as tt, tr } from '../../i18n';
import type { Game } from '../state';
import { HISTORIC_TOURNAMENTS } from '../../data/nationalHistory';
import { HISTORIC_CUPS } from '../../data/continentalHistory';
import { CUPS, cupsStartingIn } from '../../data/continentalCups';
import { tournamentsOfYear, type TournamentKind } from '../../data/nationalTeams';
import { FINAL_GROUP, isGroupStage, isLaterGroup, type NtGroup, type NtMatch, type Tournament } from './tournament';
import { extraLabel, isSecondGroup, koRuleOf } from './bracket';
import { hostPick, nationalState, type NationalState } from './nationalGame';
import { natTournamentName } from '../../data/competitions/overrides';
import { homeNat } from '../registrationGame';

/** Schlankes beendetes Turnier (gespeichert in `NationalState.past`). */
export interface PastTournament {
  kind: TournamentKind; year: number; place: string; hosts: string[];
  start: string; end: string; teams: string[];
  groups: NtGroup[]; matches: NtMatch[];
  winner: string; runnerUp: string;
  result: Record<string, string>;
  /** Torjäger: [Name, Nation, Tore], beste 10. */
  top: [string, string, number][];
}
const PAST_MAX = 16;

/** Torjäger eines Turniers (nur Spiele bis `upTo`). */
export function tournamentScorers(t: Tournament, upTo: string): [string, string, number][] {
  const n = new Map<string, number>();
  for (const m of t.matches) if (m.date <= upTo) for (const [id] of m.scorers ?? []) n.set(id, (n.get(id) ?? 0) + 1);
  const natOf = (id: string) => Object.entries(t.squads).find(([, ids]) => ids.includes(id))?.[0] ?? '';
  return [...n.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10).map(([id, k]) => [t.names[id]?.[0] ?? '', natOf(id), k]);
}

/** Beendetes Turnier ins Archiv (idempotent). */
export function archiveTournament(st: NationalState, t: Tournament): void {
  const past = (st.past ??= []);
  if (past.some((p) => p.kind === t.kind && p.year === t.year)) return;
  past.push({
    kind: t.kind, year: t.year, place: t.place, hosts: t.hosts, start: t.start, end: t.end, teams: t.teams,
    groups: t.groups, matches: t.matches.map(({ scorers: _s, ...m }) => m),
    winner: t.winner, runnerUp: t.runnerUp, result: t.result, top: tournamentScorers(t, t.end),
  });
  const same = past.filter((p) => p.kind === t.kind);
  if (same.length > PAST_MAX) { const drop = new Set(same.slice(0, same.length - PAST_MAX)); st.past = past.filter((p) => !drop.has(p)); }
}

/** Archiviertes Turnier in der Form, die TournamentBox erwartet. */
export const pastAsTournament = (p: PastTournament): Tournament => ({
  ...p, nominate: p.start, strength: {}, squads: {}, names: {}, out: {}, done: true,
});

export type EditionSource = 'live' | 'past' | 'record' | 'history' | 'plan';
export interface Edition {
  kind: TournamentKind; year: number; name: string; place: string; hosts: string[];
  start?: string; end?: string; teamCount: number;
  source: EditionSource;
  /** volles Turnier (Gruppen/K.-o.) – bei `live` und `past` */
  t?: Tournament;
  winner?: string; runnerUp?: string; score?: string;
  /** Abschneiden des Heimatlandes (nur im Spiel gespielt) */
  home?: string;
  top: [string, string, number][];
}

const finalScore = (t: Tournament): string | undefined => {
  const f = t.matches.find((m) => m.stage === 'F');
  if (!f) return undefined;
  const w = f.ga > f.gb || f.pw === f.a ? [f.ga, f.gb] : [f.gb, f.ga];
  return `${w[0]}:${w[1]}${extraLabel(f.extra)}`;
};

/** Alle Ausgaben eines Turniers, neueste zuerst (kommende nur die nächste). */
export function tournamentEditions(g: Game, kind: TournamentKind): Edition[] {
  const st = nationalState(g);
  const today = g.calendar.currentDate;
  const home = homeNat(g);
  const startYear = g.startYear ?? parseInt(g.season.slice(0, 4), 10);
  const out = new Map<number, Edition>();
  const name = (y: number) => natTournamentName(kind, y);
  // Vor dem Start: echte Geschichte (wird von Spieldaten überschrieben).
  // (Ausgaben, die beim Spielstart noch laufen oder bevorstehen – z. B. Südamerika 1975 ab Mitte Juli –, spielt das Spiel selbst.)
  const upcoming = (h: { kind: TournamentKind; year: number }) => (CUPS.find((c) => c.kind === h.kind && c.year === h.year)?.end ?? '') >= today;
  for (const h of [...HISTORIC_TOURNAMENTS, ...HISTORIC_CUPS]) if (h.kind === kind && h.year <= startYear && !upcoming(h)) {
    out.set(h.year, { kind, year: h.year, name: name(h.year), place: h.place, hosts: h.hosts, teamCount: h.teams, source: 'history', winner: h.winner, runnerUp: h.runnerUp, score: h.score, top: [] });
  }
  for (const a of st.archive) if (a.kind === kind) {
    out.set(a.year, { kind, year: a.year, name: name(a.year), place: a.place, hosts: out.get(a.year)?.hosts ?? [], teamCount: out.get(a.year)?.teamCount ?? 0, source: 'record', winner: a.winner, runnerUp: a.runnerUp, home: a.home, top: a.topScorer ? [a.topScorer] : [] });
  }
  for (const p of st.past ?? []) if (p.kind === kind) {
    const t = pastAsTournament(p);
    out.set(p.year, { kind, year: p.year, name: name(p.year), place: p.place, hosts: p.hosts, start: p.start, end: p.end, teamCount: p.teams.length, source: 'past', t, winner: p.winner, runnerUp: p.runnerUp, score: finalScore(t), home: p.result[home] ?? 'nicht qualifiziert', top: p.top });
  }
  const cur = [st.tourn, ...(st.cups ?? [])].filter((x) => x && x.kind === kind && today >= x.nominate).pop();
  if (cur) {
    const over = today > cur.end;
    out.set(cur.year, {
      kind, year: cur.year, name: name(cur.year), place: cur.place, hosts: cur.hosts, start: cur.start, end: cur.end, teamCount: cur.teams.length,
      source: over ? 'past' : 'live', t: cur, winner: over ? cur.winner : undefined, runnerUp: over ? cur.runnerUp : undefined, score: over ? finalScore(cur) : undefined,
      home: over ? (cur.result[home] ?? 'nicht qualifiziert') : cur.teams.includes(home) ? 'dabei' : 'nicht qualifiziert', top: tournamentScorers(cur, today),
    });
  }
  // Nächste geplante Ausgabe (noch ohne Aufgebote).
  const y = parseInt(today.slice(0, 4), 10);
  for (let k = 0; k <= 4; k++) {
    const def = kind === 'WM' || kind === 'EM' ? tournamentsOfYear(y + k, hostPick).find((d) => d.kind === kind) : cupsStartingIn(y + k, hostPick).find((d) => d.kind === kind);
    if (!def || def.end < today) continue;
    if (!out.has(def.year)) out.set(def.year, { kind, year: def.year, name: name(def.year), place: def.place || '', hosts: def.hosts, start: def.start, end: def.end, teamCount: def.teams, source: 'plan', top: [] });
    break;
  }
  return [...out.values()].sort((a, b) => b.year - a.year);
}

/** Titel je Nation (nur Ausgaben mit Sieger), meiste zuerst. */
export function titleCounts(eds: Edition[]): { nat: string; titles: number; finals: number; years: number[] }[] {
  const m = new Map<string, { nat: string; titles: number; finals: number; years: number[] }>();
  const row = (nat: string) => m.get(nat) ?? (m.set(nat, { nat, titles: 0, finals: 0, years: [] }), m.get(nat)!);
  for (const e of eds) {
    if (e.winner) { const r = row(e.winner); r.titles++; r.years.push(e.year); }
    if (e.runnerUp) row(e.runnerUp).finals++;
  }
  return [...m.values()].sort((a, b) => b.titles - a.titles || b.finals - a.finals || a.nat.localeCompare(b.nat));
}

/** Modus in Worten aus dem Turnieraufbau. */
export function modeText(e: Edition): string {
  const t = e.t;
  const n = t ? t.teams.length : e.teamCount;
  if (!t) return n ? tt('{0} Mannschaften', n) : '';
  const ko = t.matches.filter((m) => !isGroupStage(m.stage));
  const first = ko.find((m) => m.stage !== 'P3')?.stage;
  const firstName: Record<string, string> = { R32: 'Sechzehntelfinale', R16: 'Achtelfinale', QF: 'Viertelfinale', SF: 'Halbfinale', F: 'Finale' };
  const rule = koRuleOf({ kind: e.kind, year: e.year, teams: n }, 'SF');
  const extra = [t.spread ? tr('Hin- und Rückspiele') : '', ko.length ? (rule === 'gG' ? tr('Golden Goal') : rule === 'sG' ? tr('Silver Goal') : rule === 'iE' ? tr('bei Gleichstand direkt Elfmeterschießen') : '') : ''];
  const p3 = t.matches.some((m) => m.stage === 'P3') ? tr('Spiel um Platz 3') : '';
  const teams = tt('{0} Mannschaften', n);
  const join = (...xs: string[]) => xs.filter(Boolean).join(', ');
  if (!t.groups.length) return join(teams, tt('K.-o. ab dem {0}', tr(firstName[first ?? ''] ?? 'Halbfinale')), p3, ...extra);
  const pre = t.groups.filter((gr) => !isLaterGroup(gr.name));
  const zr = t.groups.filter((gr) => isSecondGroup(gr.name));
  if (pre.length === 1 && !ko.length) return join(teams, tr('jeder gegen jeden'), ...extra);
  const sizes = [...new Set(pre.map((gr) => gr.teams.length))].sort((a, b) => a - b).join(` ${tr('bzw.')} `);
  const byes = n - pre.reduce((a, gr) => a + gr.teams.length, 0);
  const stage = t.groups.some((gr) => gr.name === FINAL_GROUP) ? tr('Finalrunde jeder gegen jeden') : first ? tr(firstName[first] ?? first) : tr('K.-o.');
  const then = zr.length ? tt('Zwischenrunde in {0} Gruppen à {1}, dann {2}', zr.length, zr[0].teams.length, stage) : stage;
  const seeded = byes ? ' ' + tt('({0} gesetzt)', byes === 1 ? tr('Titelverteidiger') : tt('{0} Mannschaften', byes)) : '';
  return join(teams, tt('{0} Gruppen à {1}', pre.length, sizes) + seeded, tt('dann {0}', then), p3, ...extra);
}
