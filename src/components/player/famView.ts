// Positionsvertrautheit fremder Spieler als Schätzung (Wunsch Pascal: „mit einem weißen Bereich im
// Balken, der unbekannt ist – wie bei den Sternen“). Sicher ist die Stufe der Untergrenze; reicht die
// Spanne in eine höhere Stufe, zeigt ein weißer Anteil (`--star-est`) das Unbekannte. Spanne aus
// game/knowledge.ts `famSpan` (eigene Spieler und Stammposition genau).
import { t, tr } from '../../i18n';
import type { Span } from '../../game/knowledge';
import { skillTier, TIER_DE, type SkillTier } from '../../engine/positionSkill';

export interface FamView {
  /** sichere Stufe (Untergrenze) */
  tier: SkillTier;
  /** höchste mögliche Stufe */
  top: SkillTier;
  /** Stufe noch unsicher */
  unsure: boolean;
  /** sicherer Anteil in % (Untergrenze gegen Obergrenze) für den weißen Rest */
  sure: number;
  /** „Gut“ bzw. „Solide bis gut“ */
  label: string;
}

export function famView(s: Span): FamView {
  const tier = skillTier(s.lo), top = skillTier(s.hi);
  const unsure = tier !== top;
  const sure = s.hi > 0 ? Math.round(Math.max(15, Math.min(85, (s.lo / s.hi) * 100))) : 100;
  return { tier, top, unsure, sure: unsure ? sure : 100, label: unsure ? t('{0} bis {1}', tr(TIER_DE[tier]), tr(TIER_DE[top]).toLowerCase()) : TIER_DE[tier] };
}

/** Inline-Stil für den weißen Rest (CSS-Variable `--fam-sure`). */
export const famStyle = (f: FamView): Record<string, string> | undefined => (f.unsure ? { ['--fam-sure']: `${f.sure}%` } : undefined);
