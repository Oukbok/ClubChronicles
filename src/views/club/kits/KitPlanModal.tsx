// =============================================================================
// Trikots der nächsten Saison selbst gestalten (Wunsch Pascal 15.12.2026)
// Nach der Rückrunden-Frage (game/kitLaunch.ts „Selbst gestalten“) aus Verein › Trikots geöffnet.
// Gleicher Trikot-Editor wie im Vereins-Editor (components/kit/KitDesigner.tsx), gespeichert wird
// aber im Spielstand je Manager (`humans[…].kitLaunch.plan.own`); vorgestellt im Juli.
// =============================================================================
import { useState } from 'react';
import type { Kit } from '../../../types';
import type { Game } from '../../../game/state';
import KitDesigner from '../../../components/kit/KitDesigner';
import KitImage, { crestSrcOf } from '../../../components/kit/KitImage';
import Seg from '../../../ui/Seg';
import { defaultKit } from '../../../data/kits';
import { decadeOf } from '../../../data/kitTemplates';
import { THIRD_FROM, thirdKit, type KitSlot } from '../../../data/kitLaunchDesign';
import { kitPlanOf, setOwnKit, SLOT_LABEL } from '../../../game/kitLaunch';

export function KitPlanModal({ g, onClose }: { g: Game; onClose: () => void }) {
  const club = g.clubs[g.managedClubId];
  const plan = kitPlanOf(g);
  const year = Number((plan?.season ?? g.season).slice(0, 4)) + (plan ? 0 : 1);
  const slots: KitSlot[] = year >= THIRD_FROM ? ['home', 'away', 'third'] : ['home', 'away'];
  const base = (slot: KitSlot): Kit => ({ ...(slot === 'third' ? thirdKit(club, year) : defaultKit(club, slot, year)), era: decadeOf(year) });
  const [draft, setDraft] = useState<Record<KitSlot, Kit>>(() => {
    const d = {} as Record<KitSlot, Kit>;
    for (const s of slots) d[s] = plan?.own?.[s] ?? base(s);
    return d;
  });
  const [slot, setSlot] = useState<KitSlot>('home');
  const crest = crestSrcOf(club);
  const save = () => {
    for (const s of slots) setOwnKit(g, s, draft[s]);
    onClose();
  };
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal modal-xl ce-modal" onClick={(e) => e.stopPropagation()}>
        <div className="ce-header">
          <h2 className="ce-title">Trikots {plan?.season ?? ''} gestalten</h2>
          <Seg<KitSlot> size="s" value={slot} onChange={setSlot} className="ce-tabs" aria-label="Trikot"
            options={slots.map((s) => ({ v: s, label: <span className="ce-tab-l"><KitImage kit={draft[s]} crest={crest} size={30} />{SLOT_LABEL[s]}</span> }))} />
          <button className="modal-close" onClick={onClose}>×</button>
        </div>
        <div className="ce-body ce-body-kit">
          <KitDesigner key={slot} value={draft[slot]} crest={crest} reset={base(slot)} clubColors={club.colors}
            onChange={(k) => setDraft((d) => ({ ...d, [slot]: k }))} />
        </div>
        <div className="ce-foot">
          <span className="ce-foot-note">Der Ausrüster fertigt deine Entwürfe zur Trikotvorstellung Anfang Juli.</span>
          <button className="b3" onClick={onClose}>Schließen</button>
          <button className="b3 b3-primary" onClick={save}>Entwürfe übernehmen</button>
        </div>
      </div>
    </div>
  );
}
