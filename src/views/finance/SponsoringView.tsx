// =============================================================================
// Finanzen › Sponsoring (Vorbild EA Fussball Manager): vier Reiter
//   Hauptsponsor     – Einnahmen je Art, Brustvertrag, Trikot mit Logos, Bewegung am Sponsorenmarkt
//   Partner & Ereignisse – alle Verträge mit Stimmung/Laufzeit, Ereignisse (Wahl Pascal 15.12.2026)
//   Namensrechte     – Stadion-Draufsicht mit Tribünen, Stadionname
//   Sponsoren-Pyramide – Premium / Neben / Lokal mit Logo-Kacheln, Angebote
//   Bandenwerbung    – Spielfeldrand der Epoche, Verträge, Angebote
// Linksklick öffnet die Karteikarte, Rechtsklick das Kontextmenü (sponsor/useSponsorUi).
// Rechnung unverändert: engine/sponsorship.ts, game/sponsorGame.ts, game/clubBusiness.ts.
// =============================================================================
import { useState } from 'react';
import { SubTabsPage, useSubTab } from '../../ui/SubTabs';
import { Game } from '../../game/state';
import { Screen } from '../../shell/navigation';
import { BoardsTab } from './sponsor/BoardsTab';
import { MainTab } from './sponsor/MainTab';
import { PartnersTab } from './sponsor/PartnersTab';
import { SponsorEventModal } from './sponsor/SponsorEventModal';
import { openSponsorEvents } from '../../game/sponsorEvents';
import { NamingTab } from './sponsor/NamingTab';
import { PyramidTab } from './sponsor/PyramidTab';
import { spContext, type SpTab } from './sponsor/model';
import { useSponsorUi } from './sponsor/useSponsorUi';

const TABS: { id: SpTab; label: string }[] = [
  { id: 'haupt', label: 'Hauptsponsor' },
  { id: 'partner', label: 'Partner & Ereignisse' },
  { id: 'namen', label: 'Namensrechte' },
  { id: 'pyramide', label: 'Sponsoren-Pyramide' },
  { id: 'banden', label: 'Bandenwerbung' },
];

export function SponsoringView({ g, onGoto, onChange }: { g: Game; onGoto: (s: Screen) => void; onChange: () => void }) {
  const [tab, setTab] = useSubTab<SpTab>('finanzen.sponsoring', 'haupt');
  const [, force] = useState(0);
  const changed = () => { force((x) => x + 1); onChange(); };
  const ui = useSponsorUi(g, changed, onGoto);
  const ctx = spContext(g);
  const [openEv, setOpenEv] = useState<string | null>(null);
  const counts: Partial<Record<SpTab, number>> = {
    haupt: ctx.offers.filter((o) => o.slot === 'brust' || o.slot === 'ausruester' || o.slot === 'aermel').length,
    pyramide: ctx.offers.filter((o) => ['premium', 'trainingswear', 'digital', 'copartner', 'krypto', 'regional', 'jugend'].includes(o.slot)).length,
    banden: ctx.offers.filter((o) => o.slot === 'banden' || o.slot === 'wetten').length,
    partner: openSponsorEvents(g).length,
  };
  return (
    <SubTabsPage className="sp3-page" tabsClassName="sp3-tabs" active={tab} onSelect={setTab}
      tabs={TABS.map((t) => ({ ...t, count: counts[t.id] || undefined }))}>
      {tab === 'haupt' && <MainTab ctx={ctx} ui={ui} onTab={setTab} onGoto={onGoto} onOpenEvent={setOpenEv} />}
      {tab === 'partner' && <PartnersTab ctx={ctx} onOpen={setOpenEv} />}
      {tab === 'namen' && <NamingTab ctx={ctx} ui={ui} />}
      {tab === 'pyramide' && <PyramidTab ctx={ctx} ui={ui} />}
      {tab === 'banden' && <BoardsTab ctx={ctx} ui={ui} />}
      {ui.layer}
      {openEv && <SponsorEventModal g={g} id={openEv} onClose={() => setOpenEv(null)} onChange={changed} />}
    </SubTabsPage>
  );
}
