// =============================================================================
// TRAINING › TRAININGSPLAN — vier Reiter nach Vorbild EA Fussball Manager:
//   Mannschaftstraining – Wochenraster mit Belastung, Bausteinliste in Reitern, Trainingsinfo
//   Individuelle Spieler – Trainingsziel (Zusatzposition), Fortschritt, Förderspieler
//   Trainingsgruppen     – fünf Gruppen mit Leitung, Härte, Schwerpunkt (game/trainingGroups.ts)
//   Jugendspieler        – Jugend im Profitraining (dauerhaft/befristet), Lernreiz, Abzug
//   Langfristig          – Saisonverlauf je Woche, Vorlagen vormerken, Philosophie
// Teile in views/training/plan/, Kacheln in planParts.tsx, CSS 28-training3.css.
// =============================================================================
import { useState } from 'react';
import { SubTabsPage, useSubTab } from '../../ui/SubTabs';
import { Game } from '../../game/state';
import { Screen } from '../../shell/navigation';
import { GroupsTab } from './plan/GroupsTab';
import { LongTermTab } from './plan/LongTermTab';
import { PLAN_TABS, PlanTab } from './plan/model';
import { PlayersTab } from './plan/PlayersTab';
import { TeamTab } from './plan/TeamTab';
import { YouthTab } from './plan/YouthTab';

export function TrainingPlanView({ g, onChange, onGoto }: { g: Game; onChange: () => void; onGoto?: (s: Screen) => void }) {
  const [tab, setTab] = useSubTab<PlanTab>('training.plan', 'team');
  const [, setTick] = useState(0);
  const refresh = () => { setTick((t) => t + 1); onChange(); };
  return (
    <SubTabsPage className="tr3-page" tabsClassName="tr3-tabs" tabs={PLAN_TABS} active={tab} onSelect={setTab}>
      {tab === 'team' && <TeamTab g={g} refresh={refresh} onTab={setTab} />}
      {tab === 'players' && <PlayersTab g={g} refresh={refresh} />}
      {tab === 'groups' && <GroupsTab g={g} refresh={refresh} onGoto={(s) => onGoto?.(s)} />}
      {tab === 'youth' && <YouthTab g={g} refresh={refresh} />}
      {tab === 'long' && <LongTermTab g={g} refresh={refresh} />}
    </SubTabsPage>
  );
}
