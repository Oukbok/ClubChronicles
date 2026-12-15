import { useState } from 'react';
import { yearOf } from '../../engine/economy';
import { Game } from '../../game/state';
import { DashBox, DashPage, KV } from '../../ui/DashPage';
import Seg from '../../ui/Seg';
import KitImage, { crestSrcOf } from '../../components/kit/KitImage';
import { KIT_CUTS, kitStyleInfo } from '../../data/kitStudio';
import { defaultKit } from '../../data/kits';
import {
  FABRIC_LABEL, FIT_LABEL, KIT_ERAS, NUMBER_LABEL, TRIM_LABEL, kitBuild, keeperKit, nameOnBack, type KitWhich,
} from '../../data/kitEra';
import { KitStage } from './kits/KitStage';
import { THIRD_FROM, thirdKit } from '../../data/kitLaunchDesign';
import { canDesignNextKits, kitPlanOf } from '../../game/kitLaunch';
import { KitPlanModal } from './kits/KitPlanModal';

// =============================================================================
// VEREIN › TRIKOTS — Trikot-Baukasten je Jahrzehnt (Wunsch Pascal 12/2026)
// Links das Trikot mit Hose und Stutzen (Heim, Auswärts, Torwart) aus dem Trikot-Studio,
// rechts was das Trikot dieser Epoche ausmacht und wie es früher aussah.
// Daten: data/kitEra.ts, 3D: src/kit3d/.
// =============================================================================
const WHICH: { v: KitWhich; label: string }[] = [
  { v: 'home', label: 'Heim' }, { v: 'away', label: 'Auswärts' }, { v: 'third', label: 'Ausweich' }, { v: 'keeper', label: 'Torwart' },
];

export function KitsView({ g }: { g: Game }) {
  const club = g.clubs[g.managedClubId];
  const now = yearOf(g.calendar.currentDate);
  const [pick, setWhich] = useState<KitWhich>('home');
  const [year, setYear] = useState(now);
  const [planOpen, setPlanOpen] = useState(false);
  const plan = kitPlanOf(g);
  const canPlan = canDesignNextKits(g);
  // Ausweichtrikots erst ab 1993 (data/kitLaunchDesign.ts THIRD_FROM)
  const which: KitWhich = pick === 'third' && year < THIRD_FROM ? 'home' : pick;
  const options = WHICH.filter((o) => o.v !== 'third' || year >= THIRD_FROM);
  const b = kitBuild(club, which, year); // ohne Memo: Club.kits ändert sich an Ort und Stelle (game/kitLaunch.ts)

  // Aufdruck: Spieler mit der 10 (Torwart: 1), sonst der erste im Kader
  const squad = club.playerIds.map((id) => g.players[id]).filter(Boolean);
  const want = which === 'keeper' ? 1 : 10;
  const star = squad.find((p) => p.shirtNumber === want) ?? squad.find((p) => which === 'keeper' ? p.naturalPosition === 'TW' : p.naturalPosition !== 'TW');
  const brust = club.commerce?.deals?.find((d) => d.slot === 'brust');
  const print = {
    number: star?.shirtNumber ?? want,
    name: star?.lastName ?? null,
    crest: crestSrcOf(club),
    // Brustsponsor nur im laufenden Jahr (früherer Sponsor ist nicht bekannt)
    sponsor: year === now && brust ? { name: brust.partner, industry: brust.industry, year: Number(brust.since.slice(0, 4)) } : null,
  };
  const decades = KIT_ERAS.map((e) => Math.max(e.from, 1970) + 5).filter((y) => y <= now + 1);
  const cut = KIT_CUTS.find((c) => c.key === b.kit.cut)?.label ?? b.kit.cut;

  return (
    <DashPage>
      <DashBox title={`Trikots ${year}`} span={2} rows={2} flush className="kb-box">
        <div className="kb-stage">
          {/* große Auswahl mit Trikotbild statt kleiner Leiste im Box-Kopf (Wunsch Pascal 15.12.2026) */}
          <div className="kb-pick">
            <Seg<KitWhich> size="l" value={which} onChange={setWhich} aria-label="Trikot"
              options={options.map((o) => ({ v: o.v, label: (
                <span className="kb-pick-l">
                  <KitImage kit={kitBuild(club, o.v, year).kit} crest={null} size={30} />{o.label}
                </span>
              ) }))} />
          </div>
          <KitStage build={b} print={print} />
          {(year !== now || canPlan) && (
            <div className="kb-stage-bar">
              {year !== now && <button className="b3 b3-s" onClick={() => setYear(now)}>Zurück nach {now}</button>}
              {canPlan && plan && (
                <button className="b3 b3-primary" onClick={() => setPlanOpen(true)}>
                  Trikots {plan.season} gestalten{plan.own && Object.keys(plan.own).length ? ' (Entwurf gespeichert)' : ''}
                </button>
              )}
            </div>
          )}
        </div>
      </DashBox>
      <DashBox title={`Baukasten der ${b.era.label}`} span={1} rows={1}>
        <div className="kb-facts">
          <KV k="Schnitt" v={cut} />
          <KV k="Muster" v={kitStyleInfo(b.kit.style).label} />
          <KV k="Passform" v={`${FIT_LABEL[b.era.fit]}, Hose ${b.era.shorts}`} />
          <KV k="Stoff" v={FABRIC_LABEL[b.era.fabric]} />
          <KV k="Ausrüster" v={<span translate="no">{b.outfitter.name}</span>} />
          <KV k="Zierde" v={TRIM_LABEL[b.trim]} />
          <KV k="Rückennummer" v={NUMBER_LABEL[b.era.numberStyle]} />
          <KV k="Name auf dem Rücken" v={nameOnBack(b) ? 'Ja' : b.era.nameFrom < 9999 ? `ab ${b.era.nameFrom}` : 'Nein'} />
          <div className="dnote">{b.era.note}</div>
        </div>
      </DashBox>
      <DashBox title="Im Lauf der Zeit" span={1} rows={1}>
        <div className="kb-years">
          {decades.map((y) => (
            <button key={y} className={`kb-year ${y === year ? 'on' : ''}`} onClick={() => setYear(y)} title={`Trikot ${y} ansehen`}>
              <KitImage kit={which === 'keeper' ? keeperKit(club, y) : which === 'third' ? (y >= THIRD_FROM ? thirdKit(club, y) : defaultKit(club, 'home', y)) : defaultKit(club, which, y)} crest={null} size={58} />
              <span>{y}</span>
            </button>
          ))}
        </div>
        <div className="dnote">Erzeugte Trikots je Epoche. Eigene Trikots gestaltest du im Vereins-Editor.</div>
      </DashBox>
      {planOpen && <KitPlanModal g={g} onClose={() => setPlanOpen(false)} />}
    </DashPage>
  );
}
