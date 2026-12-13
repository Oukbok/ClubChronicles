import type { Game } from '../../game/state';
import { TeamStaffView } from './staff/TeamStaffView';

// =============================================================================
// TRAINING › TRAINERTEAM — Seite „Mitarbeiter“ + Fenster „Mitarbeitermarkt“
// (views/training/staff/, Wunsch Pascal 13.12.2026). Verein › Mitarbeiter nutzt
// weiter views/staff/StaffPage.tsx.
// =============================================================================
export function TrainerTeamView({ g, onChange }: { g: Game; onChange: () => void }) {
  return <TeamStaffView g={g} onChange={onChange} />;
}
