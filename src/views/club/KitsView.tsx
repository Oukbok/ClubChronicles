import { useMemo, useState } from 'react';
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

// =============================================================================
// VEREIN › TRIKOTS — Trikot-Baukasten je Jahrzehnt (Wunsch Pascal 12/2026)
// Links die Ausrüstung in 3D an einer Puppe (Heim, Auswärts, Torwart; vorn/hinten),
// rechts was das Trikot dieser Epoche ausmacht und wie es früher aussah.
// Daten: data/kitEra.ts, 3D: src/kit3d/.
// =============================================================================
const WHICH: { v: KitWhich; label: string }[] = [
  { v: 'home', label: 'Heim' }, { v: 'away', label: 'Auswärts' }, { v: 'keeper', label: 'Torwart' },
];

export function KitsView({ g }: { g: Game }) {
  const club = g.clubs[g.managedClubId];
  const now = yearOf(g.calendar.currentDate);
  const [which, setWhich] = useState<KitWhich>('home');
  const [year, setYear] = useState(now);
  const [side, setSide] = useState<'front' | 'back'>('front');
  const b = useMemo(() => kitBuild(club, which, year), [club, which, year]);

  // Aufdruck: Spieler mit der 10 (Torwart: 1), sonst der erste im Kader
  const squad = club.playerIds.map((id) => g.players[id]).filter(Boolean);
  const want = which === 'keeper' ? 1 : 10;
  const star = squad.find((p) => p.shirtNumber === want) ?? squad.find((p) => which === 'keeper' ? p.naturalPosition === 'TW' : p.naturalPosition !== 'TW');
  const print = {
    number: star?.shirtNumber ?? want,
    name: star?.lastName ?? null,
    crest: crestSrcOf(club),
    // Brustsponsor nur im laufenden Jahr (früherer Sponsor ist nicht bekannt)
    sponsor: year === now ? club.commerce?.shirtSponsor?.name ?? null : null,
  };
  const decades = KIT_ERAS.map((e) => Math.max(e.from, 1970) + 5).filter((y) => y <= now + 1);
  const cut = KIT_CUTS.find((c) => c.key === b.kit.cut)?.label ?? b.kit.cut;

  return (
    <DashPage>
      <DashBox title={`Trikots ${year}`} span={2} rows={2} flush className="kb-box"
        right={<Seg<KitWhich> size="s" value={which} options={WHICH} onChange={setWhich} aria-label="Trikot" />}>
        <div className="kb-stage">
          <KitStage build={b} print={print} side={side} />
          <div className="kb-stage-bar">
            <Seg<'front' | 'back'> size="s" value={side} onChange={setSide} aria-label="Ansicht"
              options={[{ v: 'front', label: 'Vorn' }, { v: 'back', label: 'Hinten' }]} />
            {year !== now && <button className="btn btn-s" onClick={() => setYear(now)}>Zurück nach {now}</button>}
          </div>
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
              <KitImage kit={which === 'keeper' ? keeperKit(club, y) : defaultKit(club, which, y)} crest={null} size={58} />
              <span>{y}</span>
            </button>
          ))}
        </div>
        <div className="dnote">Erzeugte Trikots je Epoche. Eigene Trikots gestaltest du im Vereins-Editor.</div>
      </DashBox>
    </DashPage>
  );
}
