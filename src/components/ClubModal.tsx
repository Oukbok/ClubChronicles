// =============================================================================
// ClubModal — Vereinsprofil im Football-Manager-Stil (großes Popup mit Reitern)
//   Kopf (immer sichtbar): Wappen | Name, Stadt, Liga | Platz, Ø Stärke, Ansehen
//   Reiter: Übersicht · Kader · Jugend · Verein · Transfers · Historie (in src/components/club/) · Erfolge (views/club/trophies/)
// Geöffnet wird es überall über <ClubLink> (club/ClubProfileContext.tsx).
// =============================================================================
import { isDdrClub } from '../game/ddrHome';
import { CountryFlag } from './competition/CountryFlag';
import { LinkedText } from '../ui/LinkedText';
import { useEffect, useRef, useState } from 'react';
import { buildClubProfile } from '../game/clubProfile';
import { Game, homeCountryKey } from '../game/state';
import { startTalk } from '../game/transferTalks';
import { materializeWorldPlayer } from '../game/worldPool';
import { fmtRep } from '../ui/format';
import { clubAccent } from '../ui/clubAccent';
import { openContractScreen } from '../screens/contract/contractOpen';
import ClubCrest from './ClubCrest';
import Icon from './Icon';
import PlayerModal from './PlayerModal';
import ClubTab from './club/ClubTab';
import TransfersTab from './club/TransfersTab';
import HistoryTab from './club/HistoryTab';
import OverviewTab from './club/OverviewTab';
import SquadTab from './club/SquadTab';
import YouthTab from './club/YouthTab';
import { HonourStrip } from '../views/club/honours/HonoursView';
import { TrophyCabinet } from '../views/club/trophies/TrophyCabinet';
import { EstAvg } from './EstValue';
import { useCloseOnAction } from '../ui/closeProfiles';
import { useProfilePage } from '../ui/profilePage';
import { ProfileTalkBar } from '../ui/ProfileTalkBar';

export type ClubTabKey = 'overview' | 'squad' | 'youth' | 'club' | 'transfers' | 'history' | 'trophies';
const TABS: [ClubTabKey, string][] = [['overview', 'Übersicht'], ['squad', 'Kader'], ['youth', 'Jugend'], ['club', 'Verein'], ['transfers', 'Transfers'], ['history', 'Historie'], ['trophies', 'Erfolge']];

export default function ClubModal({ g, clubId, nonce, onChange, onClose, onBack, zIndex }: {
  g: Game; clubId: string; nonce: number; onChange: () => void; onClose: () => void; onBack?: () => void; zIndex?: number;
}) {
  const [tab, setTab] = useState<ClubTabKey>('overview');
  const [selPlayer, setSelPlayer] = useState<string | null>(null);
  const [talkErr, setTalkErr] = useState<string | null>(null);
  // Aktion öffnet eine neue Ansicht (Gespräch, Verhandlungstisch): Profil schließen (ui/closeProfiles.ts).
  useCloseOnAction(onClose);

  // Wird dieser Verein erneut geöffnet (z. B. aus seinem Spielerprofil), Unterfenster schließen.
  useEffect(() => { setSelPlayer(null); }, [nonce]);

  // Escape schließt zuerst das oberste Unterfenster; als Seite nur, wenn kein Profil darüber liegt.
  const pgTop = useRef<() => boolean>(() => true);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (selPlayer) setSelPlayer(null); else if (pgTop.current()) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, selPlayer]);

  const d = buildClubProfile(g, clubId);
  // Weltspieler (Kader aus dem Weltpool) sind nur Ansichten – erst die Verhandlung legt sie an.
  const player = selPlayer ? g.players[selPlayer] ?? g.youthPlayers[selPlayer] ?? d.squad.find((p) => p.id === selPlayer) ?? null : null;
  const onTalk = (pid: string) => {
    if (!g.players[pid]) materializeWorldPlayer(g, pid);
    const r = startTalk(g, pid);
    if (typeof r === 'string') { setTalkErr(r); return; }
    setTalkErr(null); onChange(); openContractScreen({ kind: 'transfer', talkId: r.id });
  };
  const props = { g, d, openPlayer: setSelPlayer };
  const accent = clubAccent(d.colors);
  // Landesflagge im Kopf (Klick öffnet das Länderprofil): Ausland aus dem Profil, DDR-Vereine bis zur Einheit, sonst Heimatland.
  // Profil als eigene Seite (ui/profilePage.ts): Bereichskopf zeigt „Vereinsprofil“, Zurück = voriger Verein bzw. Schließen.
  const root = useRef<HTMLDivElement>(null);
  const pg = useProfilePage('club', d.name, onBack ?? onClose, root);
  pgTop.current = pg.isTop;
  const flagKey = d.foreign?.countryKey ?? (isDdrClub(g, clubId) && g.calendar.currentDate < '1990-10-03' ? 'DDR' : homeCountryKey(g));

  return (
    <div ref={root} className={`modal-overlay cmx-overlay${pg.cls}`} onClick={pg.mode === 'popup' ? onClose : undefined} style={{ zIndex, ...pg.style }}>
      {pg.mode === 'talk' && <ProfileTalkBar label={pg.talkLabel} />}
      <div className="modal modal-xl cmx-modal" data-mine={d.isPlayerClub ? '' : undefined} onClick={(e) => e.stopPropagation()}
        style={{ ['--club' as string]: d.colors.primary, ['--pp-club' as string]: accent.accent, ['--pp-club-rgb' as string]: accent.rgb }}>
        {/* Kopf wie im Spielerprofil (Wunsch Pascal 12/2026): dezent in der Vereinsfarbe getönt,
            Name groß in Sofia Sans, Kennzahlen als Beschriftung über dem Wert; kein Etikett „dein Verein“. */}
        <div className="cmx-head">
          <ClubCrest club={d.crestClub} size={84} />
          <div className="cmx-id">
            <h2 className="cmx-name">{d.name}</h2>
            <div className="cmx-land"><CountryFlag country={flagKey} height={14} />
              {/* Stadt ist kein Vereinslink (der Verein ist dieses Profil); Liga mit klickbarem Land. */}
              <span className="cmx-land-txt"><span data-nolink>{[d.city, d.founded ? `gegründet ${d.founded}` : null].filter(Boolean).join(' · ')}</span>
              {d.divisionLabel && <>{d.city || d.founded ? ' · ' : ''}<LinkedText g={g} text={d.divisionLabel} /></>}</span></div>
            <HonourStrip g={g} clubId={clubId} />
          </div>
          <div className="pp2-keyrow cmx-keys">
            <div className="pp2-kv"><span>Platz</span><b className="pp2-big">{d.tablePosition != null ? `${d.tablePosition}.` : '–'}</b></div>
            <div className="pp2-kv"><span>Ø Stärke (Elf)</span><b className="pp2-big"><EstAvg e={d.eleven} fallback={d.strength} /></b></div>
            <div className="pp2-kv"><span>Ansehen</span><b className="pp2-big">{fmtRep(d.reputation)}</b></div>
          </div>
        </div>
        <div className="pp2-actions cmx-actions">
          {onBack && <button type="button" className="cmx-back" onClick={onBack} title="Zurück zum vorherigen Verein"><Icon name="swap" size={16} /> Zurück</button>}
          <button type="button" className="pp2-round pp2-close cmx-close" onClick={onClose} title="Schließen"><Icon name="close" size={18} /></button>
        </div>

        <nav className="tabs pp-tabs pp2-tabs cmx-tabs">
          {TABS.map(([t, l]) => <button key={t} className={`tab ${tab === t ? 'active' : ''}`} onClick={() => setTab(t)}>{l}</button>)}
        </nav>

        <div className={`mx-body mx-grid cmx-body ${tab === 'transfers' ? 'cmx-trgrid' : ''}`}>
          {tab === 'overview' && <OverviewTab {...props} />}
          {tab === 'squad' && <SquadTab {...props} onTalk={onTalk} talkErr={talkErr} />}
          {tab === 'youth' && <YouthTab {...props} onChange={onChange} onTalk={onTalk} talkErr={talkErr} />}
          {tab === 'club' && <ClubTab {...props} />}
          {tab === 'transfers' && <TransfersTab {...props} />}
          {tab === 'history' && <HistoryTab {...props} />}
          {tab === 'trophies' && <TrophyCabinet g={g} clubId={clubId} className="tro-cab-modal" />}
        </div>
      </div>

      {/* Unterfenster: Klicks nicht zum Vereins-Overlay durchreichen (würde alles schließen). */}
      <div className="cmx-sub" onClick={(e) => e.stopPropagation()}>
      {player && (
        <PlayerModal player={player} club={g.clubs[player.clubId]} squad={d.squad}
          today={g.calendar.currentDate} season={g.season} onClose={() => setSelPlayer(null)} />
      )}
      </div>
    </div>
  );
}
