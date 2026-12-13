// =============================================================================
// Spieler-Infokarte (Wunsch Pascal; Aufbau seit 13.12.2026 Variante C „Kennzahlenband“ aus
// playercard-mockups/): feste Größe, sieht für jeden Spieler gleich aus.
//   Kopf        dunkelblaue Leiste: Nummer + Name (Spitzname, daneben klein der bürgerliche Name), rechts Ausfall (rot) · Kaderstatus · Verein
//   Steckbrief  Wappen hinter dem Gesicht, Stärke/Potenzial/Alter/Nation, daneben drei feste
//               Positionsplätze (freie Plätze gestrichelt)
//   Band        Kaderstatus, Fuß, Größe, Einsätze, Tore (TW: zu null), Ø-Note, Status
//   Fähigkeiten alle Attribute gruppiert wie im Spielerprofil (feste Höhe, Torwart = längste Spalte)
//   Zustand & Vertrag  Fitness/Frische/Moral/Form + Zufriedenheit als Kästchen, Marktwert/Gehalt/Vertrag
// Zeigt nie mehr als das Profil: Potenzial als Spanne aus dem Wissenssystem (game/knowledge.ts,
// dieselbe wie im Transfermarkt), verdeckte Werte gar nicht.
// Reine Anzeige – geöffnet über PlayerCardFloat.tsx; CSS `styles/28-playercard.css`.
// =============================================================================
import type { ReactNode } from 'react';
import { LeaderName } from '../player/LeaderMark';
import type { Club, Player } from '../../types';
import type { Game } from '../../game/state';
import PlayerAvatar from '../PlayerAvatar';
import ClubCrest from '../ClubCrest';
import Icon from '../Icon';
import { NatFlag, NatName } from '../competition/CountryFlag';
import { ScoutStarBar } from '../../views/shared';
import { worldClubInfo } from '../../game/worldPool';
import { fitness100, form100, freshness100, playerMorale100, statusLevel, statusWord, type StatusKind } from '../status';
import { bestPositions, nationName } from '../player/profileData';
import { footLabel, utcDate } from '../player/shared';
import { CardAttributes, CardPositions } from './PlayerCardParts';
import { ovSpan, shownPlayer } from '../../game/knowledge';
import { EstValue } from '../EstValue';
import { valueSpan, wageSpan } from '../../game/knownMoney';
import { EstMoney } from '../EstMoney';
import { LevelBoxes } from '../../ui/StepBoxes';
import { ROLE_DEF } from '../../engine/squadRoles';
import { roleDemandFor } from '../../game/squadRolesGame';
import { fmtGrade } from '../../engine/gradeScale';

/** Kaderstatus wie im Spielerprofil: eigener Profi = seine Rolle, fremder Spieler = Rolle in deinem Kader. */
function roleOf(g: Game | undefined, p: Player): string {
  if (p.isYouth) return 'Jugendspieler';
  if (!g || !g.clubs[g.managedClubId]) return '–';
  if (p.clubId === g.managedClubId) return p.role ? ROLE_DEF[p.role.r].label : '–';
  return ROLE_DEF[roleDemandFor(g, p, g.clubs[g.managedClubId]).base].label;
}

/** Ausfall: Wort für Band/Kopf und Erklärung (Diagnose, Dauer). */
function availOf(p: Player): { ok: boolean; word: string; detail: string } {
  const days = p.injury?.daysRemaining != null ? `noch ${p.injury.daysRemaining} Tage` : '';
  if (p.availability === 'injured') return { ok: false, word: 'Verletzt', detail: [p.injury?.description, days].filter(Boolean).join(' · ') };
  if (p.availability === 'ill') return { ok: false, word: 'Krank', detail: days };
  if (p.availability === 'suspended') return { ok: false, word: 'Gesperrt', detail: p.suspensionMatches === 1 ? '1 Spiel' : `${p.suspensionMatches} Spiele` };
  return { ok: true, word: 'Fit', detail: '' };
}

function Key({ label, big, children }: { label: string; big?: boolean; children: ReactNode }) {
  return <div className="pc-k"><span>{label}</span><b className={big ? 'pc-ovr' : undefined}>{children}</b></div>;
}
function Cell({ label, bad, title, children }: { label: string; bad?: boolean; title?: string; children: ReactNode }) {
  return <div className={`pc-cell${bad ? ' bad' : ''}`} title={title}><span>{label}</span><b>{children}</b></div>;
}
function Row({ label, children }: { label: string; children: ReactNode }) {
  return <div className="pc-row"><span>{label}</span><b>{children}</b></div>;
}
function Level({ label, level, word }: { label: string; level: number; word: ReactNode }) {
  return <div className="pc-lv"><span>{label}</span><LevelBoxes level={level} size="s" /><em>{word}</em></div>;
}
function Status({ kind, label, v }: { kind: Exclude<StatusKind, 'kraft'>; label: string; v: number }) {
  const l = statusLevel(kind, v);
  return <Level label={label} level={l} word={statusWord(kind, l)} />;
}

export default function PlayerInfoCard({ p: real, g }: { p: Player; g?: Game }) {
  // Fremde Spieler: Schätzung (game/knowledge.ts `shownPlayer`) – Stärke/Attribute/Eignung als Spanne.
  const p = shownPlayer(g, real);
  const club: Club | undefined = g?.clubs[p.clubId];
  const world = !club && g && p.clubId ? worldClubInfo(g, p.clubId) : undefined;
  const clubName = club?.name ?? world?.name ?? 'Vereinslos';
  const best = bestPositions(p).slice(0, 3);
  const c = p.contract;
  const sat = Math.round(c.satisfaction ?? 60);
  const role = roleOf(g, p);
  const av = availOf(p);
  const s = p.seasonStats;
  const gk = p.naturalPosition === 'TW';

  return (
    <div className="pc-card">
      <header className="pc-bar">
        <h2 className="pc-name">{p.shirtNumber ? <span className="pc-no">{p.shirtNumber}</span> : null}<LeaderName p={p}>{p.fullName}</LeaderName>
          {/* Spitzname (engine/nickname.ts): fullName ist der Spitzname, bürgerlicher Name klein daneben wie im Profil */}
          {p.birthName && <span className="pc-civil" translate="no">{p.birthName}</span>}</h2>
        <span className="pc-bar-right">
          {!av.ok && <span className="pc-bad"><Icon name="medCross" size={14} />{av.word}</span>}
          {p.transferListed && <span className="pc-tag">Transferliste</span>}
          {p.loan && <span className="pc-tag">{p.loan.fromClubId === g?.managedClubId ? 'Verliehen' : 'Leihe'}</span>}
          {clubName}
        </span>
      </header>

      <section className="pc-top">
        <div className="pc-portrait">
          {club && <span className="pc-crest"><ClubCrest club={club} size={104} /></span>}
          <span className="pc-face"><PlayerAvatar key={p.id} player={p} club={club} size={130} priority /></span>
        </div>
        <div className="pc-top-right">
          <div className="pc-keys">
            <Key label="Stärke" big><EstValue s={ovSpan(p)} /></Key>
            <div className="pc-k"><span>Potenzial</span><ScoutStarBar p={p} g={g} size={19} /></div>
            <Key label="Alter">{p.age} Jahre</Key>
            <Key label="Nation"><span className="pc-nat"><NatFlag nat={p.nationality} height={15} /><NatName nat={p.nationality}>{nationName(p.nationality)}</NatName></span></Key>
          </div>
          <div className="pc-posrow"><span className="pc-pl">Positionen</span><CardPositions p={p} best={best} /></div>
        </div>
      </section>

      <section className="pc-band">
        <Cell label="Kaderstatus">{role}</Cell>
        <Cell label="Fuß">{footLabel(p)}</Cell>
        <Cell label="Größe">{p.height} cm</Cell>
        <Cell label="Einsätze">{s?.appearances ?? 0}</Cell>
        {gk ? <Cell label="Zu null">{s?.cleanSheets ?? 0}</Cell> : <Cell label="Tore">{s?.goals ?? 0}</Cell>}
        <Cell label="Ø-Note">{s?.ratedMatches ? fmtGrade(s.averageRating) : '–'}</Cell>
        <Cell label="Status" bad={!av.ok} title={av.detail || undefined}>{av.word}</Cell>
      </section>

      <div className="pc-boxhead">Fähigkeiten</div>
      <div className="pc-body"><CardAttributes p={p} /></div>

      <div className="pc-boxhead">Zustand &amp; Vertrag</div>
      <section className="pc-state">
        <div>
          <Status kind="fitness" label="Fitness" v={fitness100(p)} />
          <Status kind="frische" label="Frische" v={freshness100(p)} />
          <Status kind="moral" label="Moral" v={playerMorale100(p)} />
          <Status kind="form" label="Form" v={form100(p)} />
        </div>
        <div>
          <Row label="Marktwert"><EstMoney s={valueSpan(g, real)} kind="price" /></Row>
          <Row label="Gehalt"><EstMoney s={wageSpan(g, real)} kind="wage" /></Row>
          <Row label="Vertrag bis">{utcDate(c.expiryDate)}</Row>
          <Level label="Zufrieden" level={Math.max(1, Math.min(5, Math.ceil(sat / 20)))} word={sat} />
        </div>
      </section>
    </div>
  );
}
