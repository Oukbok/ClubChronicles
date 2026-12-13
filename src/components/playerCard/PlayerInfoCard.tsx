// =============================================================================
// Spieler-Infokarte (Wunsch Pascal, zusammengesetzt aus den Mockups A/B/C im Design des Spiels):
// schwebendes Fenster, so groß wie der Inhalt, Schrift wie die Seiten.
//   Kopf      dunkelblaue Leiste: Nummer + Name, rechts Kaderrolle · Verein (A)
//   Steckbrief Wappen hinter dem Gesicht, Stärke/Potenzial/Alter/Nation, Positionstabelle
//             nach Eignung eingefärbt (B)
//   Fähigkeiten alle Attribute gruppiert wie im Spielerprofil, ohne Schlüsselstriche (C)
//   Zustand & Vertrag  Moral/Form/Zufriedenheit als Kacheln, Marktwert/Gehalt/Vertrag (C)
// Zeigt nie mehr als das Profil: Potenzial als Spanne aus dem Wissenssystem (game/knowledge.ts,
// dieselbe wie im Transfermarkt), Charakter erst ab derselben Kenntnis wie im Profil, verdeckte Werte gar nicht.
// Reine Anzeige – geöffnet über PlayerCardFloat.tsx; CSS `styles/28-playercard.css`.
// =============================================================================
import { LeaderName } from '../player/LeaderMark';
import type { Club, Player } from '../../types';
import type { Game } from '../../game/state';
import PlayerAvatar from '../PlayerAvatar';
import ClubCrest from '../ClubCrest';
import { NatFlag, NatName } from '../competition/CountryFlag';
import { ScoutStarBar, squadOf } from '../../views/shared';
import { fmtPrice, fmtWage, condColor } from '../../ui/format';
import { worldClubInfo } from '../../game/worldPool';
import { expectedRole, ROLE_DE } from '../../engine/loanDeal';
import { FormIcon, MoraleIcon, form100, playerMorale100, statusLevel, statusWord } from '../status';
import { bestPositions, nationName } from '../player/profileData';
import { utcDate } from '../player/shared';
import { CardAttributes, CardPositions } from './PlayerCardParts';
import { ovSpan, shownPlayer } from '../../game/knowledge';
import { EstValue } from '../EstValue';
import { valueSpan, wageSpan } from '../../game/knownMoney';
import { EstMoney } from '../EstMoney';
import PlayerCardMock from './PlayerCardMock';

// Größe: so groß wie der Inhalt (Wunsch Pascal), Schrift in derselben Größe wie die Seite
// dahinter – die Karte wächst nur mit der UI-Skalierung (kein eigener Zoom mehr).

/** Rolle im eigenen Kader (nach Stärke in der Positionsgruppe), Jugend/Leihe gesondert. */
function roleOf(g: Game | undefined, p: Player): string {
  if (p.isYouth) return 'Jugendspieler';
  if (!g) return '—';
  const squad = squadOf(g, p.clubId);
  if (!squad.some((x) => x.id === p.id)) return '—';
  return ROLE_DE[expectedRole(p, squad)];
}

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return <div className="pc-fact"><span>{label}</span><b>{children}</b></div>;
}

export default function PlayerInfoCard({ p: real, g }: { p: Player; g?: Game }) {
  const mv = (() => { try { return localStorage.getItem('pcMock'); } catch { return null; } })();
  if (mv === 'a' || mv === 'b' || mv === 'c' || mv === 'd') return <PlayerCardMock p={real} g={g} v={mv} />;
  // Fremde Spieler: Schätzung (game/knowledge.ts `shownPlayer`) – Stärke/Attribute/Eignung als Spanne.
  const p = shownPlayer(g, real);
  const club: Club | undefined = g?.clubs[p.clubId];
  const world = !club && g && p.clubId ? worldClubInfo(g, p.clubId) : undefined;
  const clubName = club?.name ?? world?.name ?? 'Vereinslos';
  const best = bestPositions(p).slice(0, 5);
  const c = p.contract;
  const mor = playerMorale100(p);
  const frm = form100(p);
  const sat = Math.round(c.satisfaction ?? 60);
  const role = roleOf(g, p);

  return (
    <div className="pc-card">
      {/* Kopf (Mockup A): Nummer + Name, rechts Rolle · Verein */}
      <header className="pc-bar">
        <h2 className="pc-name">{p.shirtNumber ? <span className="pc-no">{p.shirtNumber}</span> : null}<LeaderName p={p}>{p.fullName}</LeaderName></h2>
        <span className="pc-bar-right">
          {p.transferListed && <span className="pc-tag">Transferliste</span>}
          {p.loan && <span className="pc-tag">{p.loan.fromClubId === g?.managedClubId ? 'Verliehen' : 'Leihe'}</span>}
          {role !== '—' && <>{role} · </>}{clubName}
        </span>
      </header>

      {/* Steckbrief (Mockup B): Wappen hinter dem Gesicht, Eckdaten, Positionen nach Eignung */}
      <section className="pc-top">
        <div className="pc-portrait">
          {club && <span className="pc-crest"><ClubCrest club={club} size={104} /></span>}
          <span className="pc-face"><PlayerAvatar key={p.id} player={p} club={club} size={130} priority /></span>
        </div>
        <div className="pc-keys">
          <div className="pc-k"><span>Stärke</span><b className="pc-ovr"><EstValue s={ovSpan(p)} /></b></div>
          <div className="pc-k"><span>Potenzial</span><ScoutStarBar p={p} g={g} size={19} /></div>
          <div className="pc-k"><span>Alter</span><b>{p.age} Jahre</b></div>
          <div className="pc-k"><span>Nation</span><b className="pc-nat"><NatFlag nat={p.nationality} height={15} /><NatName nat={p.nationality}>{nationName(p.nationality)}</NatName></b></div>
        </div>
      </section>
      <CardPositions p={p} best={best} />

      {/* Fähigkeiten (Mockup C), ohne Markierung der Schlüsselwerte */}
      <div className="pc-boxhead">Fähigkeiten</div>
      <div className="pc-body"><CardAttributes p={p} /></div>

      {/* Zustand & Vertrag (Mockup C) */}
      <div className="pc-boxhead">Zustand &amp; Vertrag</div>
      <section className="pc-state">
        <div className="pc-tiles">
          <div className="pc-tile"><span>Moral</span><b><MoraleIcon value={mor} size={20} />{statusWord('moral', statusLevel('moral', mor))}</b></div>
          <div className="pc-tile"><span>Form</span><b><FormIcon value={frm} size={20} />{statusWord('form', statusLevel('form', frm))}</b></div>
          <div className="pc-tile"><span>Zufriedenheit</span><b className="pc-sat" style={{ color: condColor(sat) }}>{sat}</b><em>mit dem Vertrag</em></div>
        </div>
        <div className="pc-money">
          <Fact label="Marktwert"><EstMoney s={valueSpan(g, real)} kind="price" /></Fact>
          <Fact label="Gehalt"><EstMoney s={wageSpan(g, real)} kind="wage" /></Fact>
          <Fact label="Vertrag bis">{utcDate(c.expiryDate)}</Fact>
        </div>
      </section>
    </div>
  );
}
