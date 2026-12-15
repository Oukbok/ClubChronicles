// =============================================================================
// TRAININGSGRUPPEN DES EIGENEN VEREINS (Wahl Pascal 15.12.2026, Mockup 02 „Einstellungen in den Karten“)
// -----------------------------------------------------------------------------
// Der Wochenplan gilt für alle; die Gruppen bestimmen, wie jeder Mannschaftsteil ihn umsetzt.
// Fünf Gruppen: Torhüter, Abwehr, Mittelfeld, Angriff, Reha (verletzt oder Fitness unter 50).
// Je Gruppe: Leitung (ein Mitglied des Trainerteams, sonst leitet der Cheftrainer nebenbei),
// Härte (Schonen/Normal/Hart → Lernreiz, Belastung, Verletzungsrisiko) und Schwerpunkt
// (ein Bereich steigt schneller, die übrigen um genau so viel langsamer – Nullsumme).
// Mehr als 8 Spieler je Trainer senken den Lernreiz.
// Gespeichert im Bündel des geführten Vereins (`clubMgmt(g).trainGroups`, gehört dem Menschen).
// Wirkung im Tagestraining: game/trainingWeek.ts → engine/weeklyTraining.ts (`TrainAdj`).
// =============================================================================
import type { AttributeKey, Player } from '../types';
import type { Game } from './state';
import { yearOf } from '../engine/economy';
import { effectiveOf, effectShare, type StaffMember } from '../engine/staffPeople';
import { roleName, type CoachSkill } from '../engine/staffSkills';
import type { TrainAdj } from '../engine/weeklyTraining';
import { clubMgmt } from './clubMgmt';
import { ensureStaff } from './staffGame';

export type TGroupId = 'tw' | 'abwehr' | 'mittelfeld' | 'angriff' | 'reha';
export type Hardness = 'schonen' | 'normal' | 'hart';
export interface TGroupSet {
  /** Mitarbeiter-ID, 'chef' = Cheftrainer nebenbei, fehlt = automatisch. */
  lead?: string;
  hard?: Hardness;
  /** Schlüssel aus FOCUS_OPTIONS, fehlt = keiner. */
  focus?: string;
}
export type TrainGroupsState = Partial<Record<TGroupId, TGroupSet>>;

/** Unter dieser Fitness trainiert ein Spieler in der Reha-Gruppe (Verletzungsrisiko steigt, engine/trainingPlan.ts). */
export const LOW_FITNESS = 50;
/** Ab so vielen Spielern je Trainer sinkt der Lernreiz. */
export const GROUP_SIZE = 8;

interface GroupDef { id: TGroupId; title: string; skill: CoachSkill; roles: string[]; positions?: string[] }
export const GROUP_DEFS: GroupDef[] = [
  { id: 'tw', title: 'Torhüter', skill: 'torwart', roles: ['torwarttrainer', 'cotrainer'], positions: ['TW'] },
  { id: 'abwehr', title: 'Abwehr', skill: 'taktik', roles: ['cotrainer', 'konditionstrainer', 'athletiktrainer'], positions: ['LIB', 'IV', 'RV', 'LV'] },
  { id: 'mittelfeld', title: 'Mittelfeld', skill: 'technik', roles: ['cotrainer', 'konditionstrainer', 'athletiktrainer'], positions: ['DM', 'ZM', 'RM', 'LM', 'OM'] },
  { id: 'angriff', title: 'Angriff', skill: 'technik', roles: ['cotrainer', 'konditionstrainer', 'athletiktrainer'] },
  { id: 'reha', title: 'Reha', skill: 'medizin', roles: ['reha_trainer', 'physio_haupt', 'masseur', 'athletiktrainer', 'konditionstrainer', 'mannschaftsarzt'] },
];
const DEF_BY_ID = Object.fromEntries(GROUP_DEFS.map((d) => [d.id, d])) as Record<TGroupId, GroupDef>;

/** Schwerpunkte je Gruppe: Bereich und die Werte, die schneller steigen. */
export const FOCUS_OPTIONS: Record<TGroupId, { k: string; label: string; attrs: AttributeKey[] }[]> = {
  tw: [
    { k: 'reflexe', label: 'Reflexe', attrs: ['reflexes', 'oneOnOnes', 'agility'] },
    { k: 'strafraum', label: 'Strafraum', attrs: ['aerialReach', 'rushingOut', 'communication', 'handling'] },
    { k: 'spielaufbau', label: 'Spielaufbau', attrs: ['kicking', 'passing', 'firstTouch'] },
  ],
  abwehr: [
    { k: 'defensive', label: 'Defensive', attrs: ['tackling', 'marking', 'interceptions', 'positioning'] },
    { k: 'kopfball', label: 'Kopfball', attrs: ['heading', 'jumping', 'strength'] },
    { k: 'spielaufbau', label: 'Spielaufbau', attrs: ['passing', 'longPassing', 'firstTouch', 'composure'] },
    { k: 'tempo', label: 'Schnelligkeit', attrs: ['speed', 'acceleration', 'agility'] },
  ],
  mittelfeld: [
    { k: 'pass', label: 'Passspiel', attrs: ['passing', 'longPassing', 'vision', 'crossing'] },
    { k: 'technik', label: 'Technik', attrs: ['technique', 'firstTouch', 'ballControl', 'dribbling'] },
    { k: 'defensive', label: 'Defensive', attrs: ['tackling', 'marking', 'interceptions', 'positioning'] },
    { k: 'ausdauer', label: 'Ausdauer', attrs: ['stamina', 'workRate'] },
  ],
  angriff: [
    { k: 'abschluss', label: 'Torabschluss', attrs: ['shooting', 'shotPower', 'longShots', 'offTheBall', 'composure'] },
    { k: 'technik', label: 'Technik', attrs: ['technique', 'firstTouch', 'ballControl', 'dribbling'] },
    { k: 'kopfball', label: 'Kopfball', attrs: ['heading', 'jumping', 'strength'] },
    { k: 'tempo', label: 'Schnelligkeit', attrs: ['speed', 'acceleration', 'agility'] },
  ],
  reha: [
    { k: 'aufbau', label: 'Aufbau', attrs: ['stamina', 'strength', 'balance'] },
    { k: 'kopf', label: 'Spielverständnis', attrs: ['decisions', 'concentration', 'composure'] },
  ],
};

export const HARDNESS: { v: Hardness; label: string; learn: number; load: number; risk: number }[] = [
  { v: 'schonen', label: 'Schonen', learn: 0.85, load: 0.7, risk: 0.6 },
  { v: 'normal', label: 'Normal', learn: 1, load: 1, risk: 1 },
  { v: 'hart', label: 'Hart', learn: 1.15, load: 1.25, risk: 1.45 },
];
const HARD_BY = Object.fromEntries(HARDNESS.map((h) => [h.v, h])) as Record<Hardness, (typeof HARDNESS)[number]>;
/** Lernreiz, wenn der Cheftrainer die Gruppe nebenbei leitet. */
export const SIDE_LEAD = 0.95;

const state = (g: Game): TrainGroupsState => (clubMgmt(g).trainGroups ??= {});
const hardOf = (s: TGroupSet | undefined, id: TGroupId): Hardness => s?.hard ?? (id === 'reha' ? 'schonen' : 'normal');

/** Gruppe eines Spielers: verletzt oder angeschlagen → Reha, sonst nach Position. */
export function groupOfPlayer(p: Player): TGroupId {
  if (p.injury || (p.attributes.fitness ?? 100) < LOW_FITNESS) return 'reha';
  for (const d of GROUP_DEFS) if (d.positions?.includes(p.naturalPosition)) return d.id;
  return 'angriff';
}

const skillOf = (m: StaffMember, sk: CoachSkill, year: number) => Math.round(effectiveOf(m.skills?.[sk] ?? 0, m, year));

/** Leitung aller Gruppen: feste Wahl zuerst, dann der Beste freie je Gruppe (Torhüter, Reha, Abwehr …). */
export function groupLeads(g: Game): Record<TGroupId, StaffMember | null> {
  const st = state(g);
  const staff = ensureStaff(g);
  const year = yearOf(g.calendar.currentDate);
  const out = {} as Record<TGroupId, StaffMember | null>;
  const used = new Set<string>();
  for (const d of GROUP_DEFS) {
    const id = st[d.id]?.lead;
    const m = id && id !== 'chef' ? staff.find((x) => x.id === id && d.roles.includes(x.roleId)) : undefined;
    if (m && !used.has(m.id)) { out[d.id] = m; used.add(m.id); }
  }
  for (const id of ['tw', 'reha', 'abwehr', 'mittelfeld', 'angriff'] as TGroupId[]) {
    if (id in out) continue;
    if (st[id]?.lead === 'chef') { out[id] = null; continue; }
    const d = DEF_BY_ID[id];
    let best: StaffMember | null = null;
    for (const m of staff) {
      if (used.has(m.id) || !d.roles.includes(m.roleId)) continue;
      if (!best || skillOf(m, d.skill, year) > skillOf(best, d.skill, year)) best = m;
    }
    out[id] = best;
    if (best) used.add(best.id);
  }
  return out;
}

export interface GroupView {
  id: TGroupId; title: string; skill: CoachSkill; players: Player[];
  lead: StaffMember | null; leadVal: number; leadRole: string; hard: Hardness; focus: string;
  learn: number; load: number; risk: number;
}

/** Lernfaktor aus Leitung und Gruppengröße (ohne Härte). */
function leadFactor(val: number | null, n: number): number {
  const base = val == null ? SIDE_LEAD : Math.min(1.1, 0.95 + effectShare(val) * 0.1);
  const size = n > GROUP_SIZE ? Math.max(0.85, 1 - 0.025 * (n - GROUP_SIZE)) : 1;
  return base * size;
}

export function groupViews(g: Game, squad: Player[]): GroupView[] {
  const st = state(g);
  const leads = groupLeads(g);
  const year = yearOf(g.calendar.currentDate);
  const by: Record<TGroupId, Player[]> = { tw: [], abwehr: [], mittelfeld: [], angriff: [], reha: [] };
  for (const p of squad) by[groupOfPlayer(p)].push(p);
  return GROUP_DEFS.map((d) => {
    const m = leads[d.id];
    const val = m ? skillOf(m, d.skill, year) : 0;
    const hard = hardOf(st[d.id], d.id);
    const h = HARD_BY[hard];
    const focus = FOCUS_OPTIONS[d.id].some((f) => f.k === st[d.id]?.focus) ? st[d.id]!.focus! : '';
    // Reha: Verletzte trainieren nicht; die Härte gilt nur für die Angeschlagenen.
    const trainees = by[d.id].filter((p) => !p.injury).length;
    return {
      id: d.id, title: d.title, skill: d.skill, players: by[d.id], lead: m, leadVal: val,
      leadRole: m ? roleName(m.roleId) : 'Cheftrainer',
      hard, focus, learn: leadFactor(m ? val : null, trainees) * h.learn, load: h.load, risk: h.risk,
    };
  });
}

/** Anpassung je Spieler fürs Tagestraining (eigener Verein). */
export function groupAdjFn(g: Game, squad: Player[]): (p: Player) => TrainAdj | null {
  const views = Object.fromEntries(groupViews(g, squad).map((v) => [v.id, v])) as Record<TGroupId, GroupView>;
  return (p) => {
    const v = views[groupOfPlayer(p)];
    if (!v) return null;
    const f = v.focus ? FOCUS_OPTIONS[v.id].find((x) => x.k === v.focus) : undefined;
    return { learn: v.learn, load: v.load, risk: v.risk, focus: f?.attrs };
  };
}

// --- Einstellen -----------------------------------------------------------------
export function setGroupLead(g: Game, id: TGroupId, lead: string | undefined): void {
  const st = state(g);
  // Ein Trainer leitet höchstens eine Gruppe: wer ihn vorher fest hatte, geht zurück auf „automatisch“.
  if (lead && lead !== 'chef') for (const d of GROUP_DEFS) if (d.id !== id && st[d.id]?.lead === lead) delete st[d.id]!.lead;
  const s = (st[id] ??= {});
  if (lead) s.lead = lead; else delete s.lead;
}
export function setGroupHard(g: Game, id: TGroupId, hard: Hardness): void { (state(g)[id] ??= {}).hard = hard; }
export function setGroupFocus(g: Game, id: TGroupId, focus: string): void {
  const s = (state(g)[id] ??= {});
  if (focus) s.focus = focus; else delete s.focus;
}

/** Wer die Gruppe leiten kann (für die Auswahl): Mitglieder der passenden Stellen. */
export function leadCandidates(g: Game, id: TGroupId): { m: StaffMember; val: number }[] {
  const d = DEF_BY_ID[id];
  const year = yearOf(g.calendar.currentDate);
  return ensureStaff(g).filter((m) => d.roles.includes(m.roleId))
    .map((m) => ({ m, val: skillOf(m, d.skill, year) }))
    .sort((a, b) => b.val - a.val);
}

// --- Wörter (keine Prozente, Regel Pascal 13.12.2026) ------------------------------
export function learnWord(f: number): string {
  return f >= 1.12 ? 'sehr hoch' : f >= 1.03 ? 'hoch' : f >= 0.96 ? 'mittel' : f >= 0.88 ? 'gering' : 'sehr gering';
}
/** 0 gering, 1 mittel, 2 hoch. */
export const loadLevel = (load: number, avg = false): 0 | 1 | 2 => (load < (avg ? 0.85 : 0.9) ? 0 : load > (avg ? 1.15 : 1.1) ? 2 : 1);
export const LOAD_WORD = ['gering', 'mittel', 'hoch'] as const;
/** `avg` = Mittel mehrerer Gruppen (Woche gesamt): erst „erhöht“, wenn mehr als eine Gruppe hart trainiert. */
export function riskWord(r: number, avg = false): string { return r < (avg ? 0.8 : 0.85) ? 'gering' : r > (avg ? 1.25 : 1.15) ? 'erhöht' : 'normal'; }
