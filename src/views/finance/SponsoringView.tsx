// =============================================================================
// Finanzen › Sponsoring: Reiter nach Kategorien (Wahl Pascal 17.12.2026, Mockups
// sponsor-overview-mockups/runde2): Übersicht · Trikot · Premium · Nebensponsoren ·
// Lokal · Stadion. Ein roter Punkt am Reiter zeigt einen freien Platz.
//   Übersicht   Kennzahlen + alle Flächen auf einen Blick (sponsor/OverviewTab)
//   Kategorie   Verträge links, rechts Angebote und Ereignisse der Kategorie
//               (sponsor/CategoryTab; Stadion mit Name/Tribünen, sponsor/StadiumParts)
// Linksklick öffnet die Karteikarte, Rechtsklick das Kontextmenü (sponsor/useSponsorUi).
// Rechnung unverändert: engine/sponsorship.ts, game/sponsorGame.ts, game/clubBusiness.ts.
// =============================================================================
import { useState } from 'react';
import { SubTabsPage, useSubTab } from '../../ui/SubTabs';
import { Game } from '../../game/state';
import { Screen } from '../../shell/navigation';
import { CategoryTab } from './sponsor/CategoryTab';
import { OverviewTab } from './sponsor/OverviewTab';
import { SponsorEventModal } from './sponsor/SponsorEventModal';
import { stadiumExtra } from './sponsor/StadiumParts';
import type { StadiumSel } from './sponsor/StadiumDetail';
import { CATS, freeCount, spContext, type SpTab } from './sponsor/model';
import { useSponsorUi } from './sponsor/useSponsorUi';

const OLD: Record<string, SpTab> = { haupt: 'trikot', partner: 'uebersicht', namen: 'stadion', pyramide: 'premium' };

export function SponsoringView({ g, onGoto, onChange }: { g: Game; onGoto: (s: Screen) => void; onChange: () => void }) {
  const [raw, setTab] = useSubTab<SpTab>('finanzen.sponsoring', 'uebersicht');
  const tab = OLD[raw] ?? raw;
  const [, force] = useState(0);
  const changed = () => { force((x) => x + 1); onChange(); };
  const [openEv, setOpenEv] = useState<string | null>(null);
  const [stSel, setStSel] = useState<StadiumSel>('naming');
  const ui = useSponsorUi(g, changed, onGoto, setOpenEv);
  const ctx = spContext(g);
  const tabs = [
    { id: 'uebersicht' as SpTab, label: 'Übersicht' },
    ...CATS.map((c) => {
      const n = freeCount(ctx, c.id);
      return { id: c.id as SpTab, label: c.name, dot: n > 0, title: n ? `${n === 1 ? 'Ein Platz' : `${n} Plätze`} frei` : undefined };
    }),
  ];
  return (
    <SubTabsPage className="sp3-page" tabsClassName="sp3-tabs" active={tab} onSelect={setTab} tabs={tabs}>
      {tab === 'uebersicht' ? <OverviewTab ctx={ctx} ui={ui} onTab={setTab} />
        : <CategoryTab key={tab} ctx={ctx} ui={ui} cat={tab} onOpenEvent={setOpenEv} extra={tab === 'stadion' ? stadiumExtra(ctx, ui, stSel, setStSel) : undefined} />}
      {ui.layer}
      {openEv && <SponsorEventModal g={g} id={openEv} onClose={() => setOpenEv(null)} onChange={changed} />}
    </SubTabsPage>
  );
}
