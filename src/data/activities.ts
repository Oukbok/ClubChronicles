// =============================================================================
// Club Chronicles — Monats-Kalender: planbare Aktivitäten
// =============================================================================
// Der Manager kann an FREIEN Tagen (kein Pflichtspiel, kein Spieltag, keine
// Kollision mit anderen Planungen) Aktivitäten einplanen:
//
//   • Trainingslager   — mehrtägig, kostet Geld, hebt Fitness/Form/Teamgeist
//   • Freundschaftsspiel— 1 Tag, kleiner Erlös, hebt Fitness/Form
//   • Teambuilding-Event— kurz, hebt Moral/Form/Teamgeist
//
// Kosten werden bei der PLANUNG sofort gebucht (skaliert via economyScale). Die
// EFFEKTE werden erreicht, sobald das Enddatum im Kalender erreicht ist
// (App.processDay), und wirken über die bestehenden Form-/Fitness-/Moral-
// Mechaniken. Alle Datumsberechnungen laufen in UTC.
// =============================================================================

import { seqId } from '../engine/idSeq';

export type ActivityType = 'camp' | 'friendly' | 'teambuilding'
  // Kalender › Planen (Wunsch Pascal 12/2026, game/calendarPlans.ts): Wirkung über `PlannedActivity.plan`.
  | 'benefit' | 'farewell' | 'youthday' | 'sponsorday' | 'fanvisit'
  // Sommertournee und Weihnachtsfeier (Wunsch Pascal 8.12.2026, game/clubTrips.ts).
  | 'tour' | 'xmas';

/** Statische Definition eines Aktivitätstyps. */
export interface ActivityDef {
  type: ActivityType;
  name: string;
  desc: string;
  /** Dauer in Tagen (min/max). */
  minDays: number;
  maxDays: number;
  /** Grundkosten (DM, Basis 1975) pro Tag. */
  costPerDayBase: number;
  /** Effekt-Kennzahlen (pro Aktivität, nicht pro Tag). */
  fitness: number;   // Fitness-Punkte auf den Kader
  form: number;      // Form-Punkte
  morale: number;    // Moral-Schub (Stufen-Wahrscheinlichkeit)
  /** Kleiner Erlös (DM, Basis 1975) — nur Freundschaftsspiel. */
  incomeBase?: number;
}

export const ACTIVITY_DEFS: Record<ActivityType, ActivityDef> = {
  camp: {
    type: 'camp', name: 'Trainingslager',
    desc: 'Mehrtägiges Trainingslager: intensive Arbeit an Fitness und Zusammenhalt.',
    minDays: 3, maxDays: 10, costPerDayBase: 2700,
    fitness: 12, form: 5, morale: 1,
  },
  friendly: {
    type: 'friendly', name: 'Freundschaftsspiel',
    desc: 'Testspiel an einem freien Termin: Spielpraxis, etwas Fitness & Erlös.',
    minDays: 1, maxDays: 1, costPerDayBase: 0,
    fitness: 5, form: 4, morale: 0, incomeBase: 7000,
  },
  teambuilding: {
    type: 'teambuilding', name: 'Teambuilding-Event',
    desc: 'Kurzes Event für den Teamgeist: hebt Moral und Form.',
    minDays: 1, maxDays: 2, costPerDayBase: 1800,
    fitness: 0, form: 3, morale: 1,
  },
  benefit: { type: 'benefit', name: 'Benefizspiel', desc: 'Spiel für einen guten Zweck oder einen Verein in Not.', minDays: 1, maxDays: 1, costPerDayBase: 0, fitness: 3, form: 2, morale: 0 },
  farewell: { type: 'farewell', name: 'Abschiedsspiel', desc: 'Abschied für einen verdienten Spieler.', minDays: 1, maxDays: 1, costPerDayBase: 0, fitness: 0, form: 0, morale: 0 },
  youthday: { type: 'youthday', name: 'Jugendsichtungstag', desc: 'Talente der Region auf dem Vereinsgelände.', minDays: 1, maxDays: 1, costPerDayBase: 0, fitness: 0, form: 0, morale: 0 },
  sponsorday: { type: 'sponsorday', name: 'Sponsorentermin', desc: 'Treffen mit Sponsoren und Interessenten.', minDays: 1, maxDays: 1, costPerDayBase: 0, fitness: 0, form: 0, morale: 0 },
  tour: { type: 'tour', name: 'Sommertournee', desc: 'Reise mit Testspielen in der Vorbereitung: Antrittsgeld gegen Müdigkeit und Risiken.', minDays: 4, maxDays: 12, costPerDayBase: 0, fitness: 0, form: 0, morale: 0 },
  xmas: { type: 'xmas', name: 'Weihnachtsfeier', desc: 'Feier im Dezember: Stimmung und Zusammenhalt, mit Risiko.', minDays: 1, maxDays: 1, costPerDayBase: 0, fitness: 0, form: 0, morale: 0 },
  fanvisit: { type: 'fanvisit', name: 'Fanclubbesuche', desc: 'Topspieler besuchen Fanclubs in der Region.', minDays: 1, maxDays: 1, costPerDayBase: 0, fitness: 0, form: 0, morale: 0 },
};

/** Eine konkret eingeplante Aktivität im Spielstand. */
export interface PlannedActivity {
  id: string;
  type: ActivityType;
  /** Start- und Enddatum (ISO, UTC, inklusive). */
  startDate: string;
  endDate: string;
  label: string;
  /** Bereits gebuchte Gesamtkosten (DM, ära-gerecht zum Planungszeitpunkt). */
  cost: number;
  /** Ob der Effekt beim Erreichen des Enddatums bereits angewandt wurde. */
  applied: boolean;
  /** Details aus dem Planungs-Popup (Gegner, Ziel, Zweck …, game/calendarPlans.ts); fehlt = alte Planung ohne Details. */
  plan?: import('../game/calendarPlans').PlanMeta;
}

/** Aktivitäts-ID: laufende Nummer des Spielstands (engine/idSeq.ts). */
export function activityId(): string {
  return seqId('act_');
}

// -----------------------------------------------------------------------------
// Datums-Helfer (durchgehend UTC)
// -----------------------------------------------------------------------------
/** Fügt `n` Tage zu einem ISO-Datum hinzu (UTC). */
export function addDaysUTC(iso: string, n: number): string {
  const d = new Date(iso + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** Alle ISO-Tage von start bis end (inklusive), UTC. */
export function daysInRange(startISO: string, endISO: string): string[] {
  const out: string[] = [];
  let cur = startISO;
  let guard = 0;
  while (cur <= endISO && guard < 400) {
    out.push(cur);
    cur = addDaysUTC(cur, 1);
    guard++;
  }
  return out;
}

/** Grundkosten (Basisjahr) einer Aktivität über die gegebene Tagesspanne. */
export function activityCostBase(type: ActivityType, days: number): number {
  const def = ACTIVITY_DEFS[type];
  const d = Math.max(def.minDays, Math.min(def.maxDays, days));
  return def.costPerDayBase * d;
}

/** Erlös (Basisjahr) einer Aktivität (nur Freundschaftsspiel > 0). */
export function activityIncomeBase(type: ActivityType): number {
  return ACTIVITY_DEFS[type].incomeBase ?? 0;
}
