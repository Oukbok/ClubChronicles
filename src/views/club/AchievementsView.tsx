// =============================================================================
// Verein › Erfolge: Reiter „Vereinspokale“ (Vitrine, trophies/TrophyCabinet.tsx)
// und „Ruhmeshalle“ (Spieler-Archiv, stats/HallOfFameView.tsx), „Auszeichnungen“
// (Vereinsauszeichnungen Bronze/Silber/Gold, honours/HonoursView.tsx), „Museum“
// (legacy/MuseumView.tsx).
// =============================================================================
import { SubTabsPage, useSubTab } from '../../ui/SubTabs';
import type { Game } from '../../game/state';
import { HallOfFameView } from '../stats/HallOfFameView';
import { TrophyCabinet } from './trophies/TrophyCabinet';
import { HonoursView } from './honours/HonoursView';
import { MuseumView } from './legacy/MuseumView';

type Tab = 'pokale' | 'ruhm' | 'auszeichnungen' | 'museum';

export function AchievementsView({ g }: { g: Game }) {
  const [tab, setTab] = useSubTab<Tab>('verein.erfolge', 'pokale');
  return (
    <SubTabsPage className="tro-page" tabsClassName="tro-tabs" active={tab} onSelect={setTab}
      tabs={[{ id: 'ruhm', label: 'Ruhmeshalle' }, { id: 'pokale', label: 'Vereinspokale' }, { id: 'auszeichnungen', label: 'Auszeichnungen' }, { id: 'museum', label: 'Museum' }]}>
      {tab === 'pokale' ? <TrophyCabinet g={g} clubId={g.managedClubId} className="tro-cab-page" />
        : tab === 'museum' ? <MuseumView g={g} />
        : tab === 'auszeichnungen' ? <HonoursView g={g} clubId={g.managedClubId} /> : <HallOfFameView g={g} />}
    </SubTabsPage>
  );
}
