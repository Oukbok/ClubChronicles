// =============================================================================
// Training › Trainingsplan – Anzeigedaten der vier Reiter (nichts wird gespeichert):
// Bausteingruppen (= Fachgebiet des Trainerteams, das sie anleitet), Leitung je Fach.
// Trainingsgruppen: game/trainingGroups.ts.
// =============================================================================
import type { Player, TrainingBlock } from '../../../types';
import type { Game } from '../../../game/state';
import { yearOf } from '../../../engine/economy';
import { ensureStaff } from '../../../game/staffGame';
import { skillForBlock } from '../../../game/trainerTeam';
import { CoachSkill, SKILL_LABEL } from '../../../engine/staffSkills';
import { effectiveOf, StaffMember } from '../../../engine/staffPeople';

export type PlanTab = 'team' | 'players' | 'groups' | 'youth' | 'long';
export const PLAN_TABS: { id: PlanTab; label: string }[] = [
  { id: 'team', label: 'Mannschaftstraining' },
  { id: 'players', label: 'Individuelle Spieler' },
  { id: 'groups', label: 'Trainingsgruppen' },
  { id: 'youth', label: 'Jugendspieler' },
  { id: 'long', label: 'Langfristig' },
];

/** Bausteingruppe = Reiter rechts und Farbe der Kachel (Tokens --trc-*). */
export type BlockKind = 'fit' | 'tech' | 'tac' | 'misc';
export const KIND_TABS: { id: BlockKind; label: string; skill: CoachSkill | null }[] = [
  { id: 'fit', label: 'Fitness', skill: 'fitness' },
  { id: 'tech', label: 'Technik', skill: 'technik' },
  { id: 'tac', label: 'Taktik', skill: 'taktik' },
  { id: 'misc', label: 'Sonstiges', skill: null },
];
export function blockKind(b: TrainingBlock | null | undefined): BlockKind {
  if (!b) return 'misc';
  const s = skillForBlock(b);
  return s === 'fitness' ? 'fit' : s === 'technik' ? 'tech' : s === 'taktik' ? 'tac' : 'misc';
}

/** Bestes Mitglied des Trainerteams in einem Fachgebiet (Methodenstand berücksichtigt). */
export function leaderFor(g: Game, skill: CoachSkill): { m: StaffMember; v: number } | null {
  const year = yearOf(g.calendar.currentDate);
  let best: { m: StaffMember; v: number } | null = null;
  for (const m of ensureStaff(g)) {
    const raw = m.skills?.[skill] ?? 0;
    const v = Math.round(effectiveOf(raw, m, year));
    if (v > 0 && (!best || v > best.v)) best = { m, v };
  }
  return best;
}
export function leaderText(g: Game, skill: CoachSkill): string {
  const l = leaderFor(g, skill);
  return l ? `${l.m.name} · ${SKILL_LABEL[skill]} ${l.v}` : `niemand vom Fach (${SKILL_LABEL[skill]})`;
}

const POS_ORDER = ['TW', 'LIB', 'IV', 'RV', 'LV', 'DM', 'ZM', 'RM', 'LM', 'OM', 'RA', 'LA', 'HS', 'MS'];
export const byPosition = (a: Player, b: Player) =>
  (POS_ORDER.indexOf(a.naturalPosition) - POS_ORDER.indexOf(b.naturalPosition)) || b.overall - a.overall;
