// =============================================================================
// Aufstellung › Kaderliste: Ansichten Übersicht / Leistung / Karriere (Wunsch Pascal 12.12.2026,
// Mockups 02 + 05 + 06, Umschalter 09 = Reiterleiste über der Tabelle, SquadViewSwitch.tsx).
//   Übersicht: Alter · Zustand (Frische, Fitness, Moral) · Note · Stärke · Potenzial-Sterne
//   Leistung:  Einsätze (Startelf + eingewechselt) · Spielanteil · Tore/Vorlagen (TW: zu null) · Ø-Note
//   Karriere:  Alter · Spiele · Tore · Vorlagen · Länderspiele · Note der Laufbahn
// Keine Spalte „Eig.“ mehr: die Stärke zeigt in der Startelf die Stärke auf der aufgestellten
// Position, auf Bank/Reserve die Gesamtstärke (SquadList.tsx).
// =============================================================================
import type { ReactNode } from 'react';
import type { Player, PlayerStats } from '../../types';
import { NatFlagTip } from '../competition/CountryFlag';
import { ScoutStarBar } from '../../views/shared';
import { PlayerFitness, PlayerFreshness, PlayerMorale } from '../status';
import type { ListRow } from './SquadList';

import { decSep } from '../../i18n';
/** Ansicht der Kaderliste (Reiter). */
export type SquadView = 'over' | 'perf' | 'career';
export const VIEW_TABS: { k: SquadView; label: string }[] = [
  { k: 'over', label: 'Übersicht' }, { k: 'perf', label: 'Leistung' }, { k: 'career', label: 'Karriere' },
];

export interface Ctx { maxMin: number; strength: (r: ListRow) => ReactNode }
export interface Col {
  k: string; label: string; title: string; w: string; cls?: string;
  cell: (r: ListRow, c: Ctx) => ReactNode;
  sort?: (r: ListRow) => number;
}

const S = (p: Player): PlayerStats => p.seasonStats;
const C = (p: Player): PlayerStats => p.careerStats ?? p.seasonStats;
const dash = <span className="sqv-dim">–</span>;
const num = (n: number) => (n ? n.toLocaleString('de-DE') : dash);
const grade = (st: PlayerStats) => (st?.ratedMatches ? st.averageRating.toFixed(1).replace('.', decSep()) : null);
const isGk = (p: Player) => p.naturalPosition === 'TW';
const apps = (st: PlayerStats) => st?.appearances ?? 0;
const byGrade = (st: PlayerStats) => (st?.ratedMatches ? -st.averageRating : 1);

/** Stärke: Wert kommt aus SquadList (Positionsstärke in der Startelf, sonst Gesamtstärke). */
export const strengthCol = (sort: (r: ListRow) => number): Col => ({
  k: 'st', label: 'Stärke', title: 'Stärke – in der Startelf auf der aufgestellten Position, sonst die volle Stärke', w: 'pl-w-ov', cls: 'ctr',
  cell: (r, c) => c.strength(r), sort,
});

const COL_AGE: Col = { k: 'age', label: 'Alter', title: 'Alter', w: 'sqv-w-age', cls: 'ctr', cell: (r) => <span className="mk-num">{r.p.age}</span>, sort: (r) => r.p.age };
const COL_STATE: Col = {
  k: 'state', label: 'Zustand', title: 'Frische · Fitness · Moral', w: 'sqv-w-state', cls: 'ctr',
  cell: (r) => <span className="sqv-state"><PlayerFreshness p={r.p} size={15} /><PlayerFitness p={r.p} size={15} /><PlayerMorale p={r.p} size={15} /></span>,
  sort: (r) => -(r.p.frische ?? 100),
};
const COL_NOTE: Col = { k: 'note', label: 'Note', title: 'Durchschnittsnote der Saison', w: 'sqv-w-note', cls: 'ctr', cell: (r) => <span className="mk-num">{grade(S(r.p)) ?? dash}</span>, sort: (r) => byGrade(S(r.p)) };
const COL_POT: Col = { k: 'pot', label: 'Pot.', title: 'Potenzial (Sterne)', w: 'sqv-w-pot', cls: 'ctr', cell: (r) => <span className="sqv-pot"><ScoutStarBar p={r.p} /></span>, sort: (r) => -r.p.potentialStars };

// ---- Leistung (Saison, alle Wettbewerbe) ----
const COL_APPS: Col = {
  k: 'apps', label: 'Sp.', title: 'Einsätze: Startelf + eingewechselt', w: 'sqv-w-apps2', cls: 'ctr',
  cell: (r) => { const st = S(r.p); return apps(st) ? <span className="sqv-apps"><b>{apps(st)}</b><small>{st.starts}+{st.substituteAppearances}</small></span> : dash; },
  sort: (r) => -apps(S(r.p)),
};
/** Spielanteil: Minuten im Verhältnis zum Spieler mit den meisten Minuten (≈ alle Spiele durchgespielt). */
const COL_SHARE: Col = {
  k: 'share', label: 'Spielanteil', title: 'Gespielte Minuten im Verhältnis zum Spieler mit den meisten Minuten', w: 'sqv-w-share',
  cell: (r, c) => {
    const m = S(r.p)?.minutesPlayed ?? 0; const pct = c.maxMin ? Math.round((m / c.maxMin) * 100) : 0;
    return <span className="sqv-share" title={`${m.toLocaleString('de-DE')} Minuten`}><span className="sqv-bar"><i style={{ width: `${pct}%` }} /></span><span className="mk-num">{pct}%</span></span>;
  },
  sort: (r) => -(S(r.p)?.minutesPlayed ?? 0),
};
const COL_SCORER: Col = {
  k: 'goals', label: 'T / V', title: 'Tore / Vorlagen (Torwart: Spiele zu null)', w: 'sqv-w-scorer', cls: 'ctr',
  cell: (r) => {
    const st = S(r.p);
    if (isGk(r.p)) return st?.cleanSheets ? <span className="sqv-cs">{st.cleanSheets}<small>zu null</small></span> : dash;
    return (st?.goals || st?.assists) ? <span className="mk-num sqv-scorer"><b>{st.goals}</b><span>/</span>{st.assists}</span> : dash;
  },
  sort: (r) => (isGk(r.p) ? -(S(r.p)?.cleanSheets ?? 0) : -((S(r.p)?.goals ?? 0) + (S(r.p)?.assists ?? 0))),
};
const COL_GRADE_BAR: Col = {
  k: 'note', label: 'Ø-Note', title: 'Durchschnittsnote der Saison (0–10)', w: 'sqv-w-gradebar',
  cell: (r) => { const st = S(r.p); const t = grade(st); if (!t) return dash;
    return <span className="sqv-gbar"><b className="mk-num">{t}</b><span className="sqv-bar"><i style={{ width: `${st.averageRating * 10}%` }} /></span></span>; },
  sort: (r) => byGrade(S(r.p)),
};

// ---- Karriere ----
const COL_C_APPS: Col = { k: 'capps', label: 'Spiele', title: 'Pflichtspiele in der Laufbahn', w: 'sqv-w-min', cls: 'ctr', cell: (r) => <b className="mk-num">{num(apps(C(r.p)))}</b>, sort: (r) => -apps(C(r.p)) };
const COL_C_GOALS: Col = { k: 'cgoals', label: 'Tore', title: 'Tore in der Laufbahn', w: 'sqv-w-n', cls: 'ctr', cell: (r) => <span className="mk-num">{num(C(r.p)?.goals ?? 0)}</span>, sort: (r) => -(C(r.p)?.goals ?? 0) };
const COL_C_AST: Col = { k: 'cast', label: 'Vorl.', title: 'Vorlagen in der Laufbahn', w: 'sqv-w-n', cls: 'ctr', cell: (r) => <span className="mk-num">{num(C(r.p)?.assists ?? 0)}</span>, sort: (r) => -(C(r.p)?.assists ?? 0) };
const COL_C_INTL: Col = {
  k: 'intl', label: 'Länderspiele', title: 'Länderspiele (Tore)', w: 'sqv-w-intl', cls: 'ctr',
  cell: (r) => r.p.intl?.caps ? <span className="sqv-intl"><NatFlagTip nat={r.p.nationality} height={12} /><b className="mk-num">{r.p.intl.caps}</b><small>({r.p.intl.goals})</small></span> : dash,
  sort: (r) => -(r.p.intl?.caps ?? 0),
};
const COL_C_GRADE: Col = { k: 'cnote', label: 'Note', title: 'Durchschnittsnote der Laufbahn', w: 'sqv-w-grade', cls: 'ctr', cell: (r) => <span className="mk-num">{grade(C(r.p)) ?? dash}</span>, sort: (r) => byGrade(C(r.p)) };

/** Spalten je Ansicht hinter „Pos.“ und „Spieler“. */
export function viewCols(view: SquadView, st: Col): Col[] {
  switch (view) {
    case 'perf': return [COL_APPS, COL_SHARE, COL_SCORER, COL_GRADE_BAR, st];
    case 'career': return [COL_AGE, COL_C_APPS, COL_C_GOALS, COL_C_AST, COL_C_INTL, COL_C_GRADE];
    default: return [COL_AGE, COL_STATE, COL_NOTE, COL_POT, st]; // Stärke ganz rechts wie in „Leistung“: bleibt beim Wechsel stehen
  }
}
