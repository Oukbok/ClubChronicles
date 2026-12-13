import ClubCrest from '../components/ClubCrest';
import { recentForm } from '../game/clubProfile';
import { ClubLink } from '../components/club/ClubLink';

import { getFormation } from '../data/formations';
import { Game } from '../game/state';
import { Screen } from '../shell/navigation';
import { DashBox, DashPage, Empty, KV, Kpi, Meter } from '../ui/DashPage';
import { fmtDateShort } from '../ui/format';
import {
  FormDots, MatchRow, PlayerRow, avg, ownLeagueMatches, squadOf, tableRow,
} from './shared';
import { smoothArea, smoothPath, type Pt } from '../ui/smoothPath';
import { bestEleven } from '../game/knownMoney';
import { EstAvg, EstValue } from '../components/EstValue';
import { ovSpan, shownPlayer } from '../game/knowledge';

// =============================================================================
// KATEGORIE-ÜBERSICHTEN (Verein; Spieltag nur noch als Altbestand)
// Sechs Boxen im Raster der Zentrale; ein Klick auf eine Box führt zur passenden
// Unterseite. Kader, Jugend, Transfermarkt, Finanzen (→ Konto), Statistiken und Privat haben keine
// eigene Übersicht mehr (Wunsch Pascal), ihr Hauptpunkt öffnet die erste Unterseite.
// =============================================================================
export const TAC_STYLE_DE: Record<string, string> = {
  defensive: 'Defensiv', balanced: 'Ausgewogen', attacking: 'Offensiv', counter: 'Konter', veryAttacking: 'Sehr offensiv',
};

// --- SPIELTAG ---------------------------------------------------------------
export function SpieltagDashboard({ g, onGoto, onWatch }: {
  g: Game; onGoto: (s: Screen) => void; onWatch: (id: string) => void;
}) {
  const myId = g.managedClubId;
  const myClub = g.clubs[myId];
  const t = myClub.tactics;
  const upcoming = ownLeagueMatches(g, 'scheduled');
  const played = ownLeagueMatches(g, 'finished');
  const next = upcoming[0];
  const oppId = next ? (next.homeClubId === myId ? next.awayClubId : next.homeClubId) : null;
  const opp = oppId ? g.clubs[oppId] : null;
  const oppRow = oppId ? tableRow(g, oppId) : undefined;
  const oppSquad = oppId ? squadOf(g, oppId) : [];
  const mySquad = squadOf(g);
  const xi = t.startingXI.map((id) => g.players[id]).filter(Boolean);
  const name = (id: string | null) => (id && g.players[id] ? g.players[id].lastName : '—');
  return (
    <DashPage>
      <DashBox title="Nächstes Spiel" icon="dashBall" onClick={() => onGoto('fixtures')}
        right={next ? `${next.matchday}. Spieltag` : undefined}>
        {next && opp ? (
          <>
            <div className="dvs">
              <ClubLink id={next.homeClubId} block className="dvs-side"><ClubCrest club={g.clubs[next.homeClubId]} size={72} /><b>{g.clubs[next.homeClubId].name}</b></ClubLink>
              <div className="dvs-mid">VS<span>{fmtDateShort(next.date).dmy}</span></div>
              <ClubLink id={next.awayClubId} block className="dvs-side"><ClubCrest club={g.clubs[next.awayClubId]} size={72} /><b>{g.clubs[next.awayClubId].name}</b></ClubLink>
            </div>
            <KV k="Spielort" v={next.homeClubId === myId ? `Heimspiel · ${myClub.stadium.name}` : `Auswärts · ${opp.stadium.name}`} />
          </>
        ) : <Empty icon="schedule">Kein weiteres Ligaspiel in dieser Saison.</Empty>}
      </DashBox>

      <DashBox title="Gegner-Analyse" icon="watchlist" right={opp?.shortName}>
        {opp ? (
          <>
            <div className="dkpis">
              <Kpi value={oppRow ? `${oppRow.position}.` : '–'} label="Platz" />
              <Kpi value={<EstAvg e={bestEleven(g, oppSquad)} color={false} />} label="Ø Stärke Elf" sub={`wir: ${bestEleven(g, mySquad).avg}`} />
              <Kpi value={oppRow ? `${oppRow.goalsFor}:${oppRow.goalsAgainst}` : '–'} label="Tore" />
            </div>
            {(() => { const f = recentForm(g, opp.id); return f.length > 0 && <KV k="Form" v={<FormDots form={f} />} />; })()}
            <div className="dsec">Gefährlichste Spieler</div>
            {oppSquad.map((p) => shownPlayer(g, p)).sort((a, b) => b.overall - a.overall).slice(0, 3).map((p) => <PlayerRow key={p.id} p={p} value={<EstValue s={ovSpan(p)} color={false} />} />)}
          </>
        ) : <Empty icon="watchlist">Kein Gegner angesetzt.</Empty>}
      </DashBox>

      <DashBox title="Aufstellung" icon="lineup" onClick={() => onGoto('lineup')}
        right={<span style={{ color: xi.length === 11 ? 'var(--green)' : 'var(--red)' }}>{getFormation(t.formation).label} · {xi.length}/11</span>}>
        {xi.length ? (
          <div className="dgrid2">
            {xi.map((p) => <PlayerRow key={p.id} p={p} value={p.overall} />)}
          </div>
        ) : <Empty icon="lineup">Noch keine Startelf festgelegt.</Empty>}
      </DashBox>

      <DashBox title="Taktik" info="mentalitaet" icon="tactics" onClick={() => onGoto('tactics')} right={TAC_STYLE_DE[t.style] ?? t.style}>
        <Meter label="Tempo" value={t.tempo} />
        <Meter label="Pressing" value={t.pressing} />
        <Meter label="Abwehrlinie" value={t.defensiveLine} />
        <KV k="Spielaufbau" v={t.buildup === 'long' ? 'Lange Bälle' : t.buildup === 'mixed' ? 'Gemischt' : 'Kurzpassspiel'} />
        <KV k="Kapitän" v={name(t.captainId)} />
        <KV k="Elfmeter · Freistoß · Ecke" v={`${name(t.penaltyTakerId)} · ${name(t.freeKickTakerId)} · ${name(t.cornerTakerId)}`} />
      </DashBox>

      <DashBox title="Letzte Ergebnisse" icon="stats" onClick={() => onGoto('fixtures')}>
        {played.length ? [...played].reverse().slice(0, 7).map((m) => (
          <MatchRow key={m.id} g={g} m={m} onClick={() => onWatch(m.id)} />
        )) : <Empty icon="stats">Noch kein Spiel absolviert.</Empty>}
      </DashBox>

      <DashBox title="Spielplan" icon="schedule" onClick={() => onGoto('fixtures')} right={`${upcoming.length} offen`}>
        {upcoming.length ? upcoming.slice(0, 7).map((m) => <MatchRow key={m.id} g={g} m={m} />) : <Empty icon="schedule">Saison beendet.</Empty>}
      </DashBox>
    </DashPage>
  );
}

/** Einfache Verlaufslinie (z. B. Kontostand). */
export function Sparkline({ values, height = 120 }: { values: number[]; height?: number }) {
  if (values.length < 2) return <div className="dnote">Der Verlauf erscheint nach den ersten Monatsabschlüssen.</div>;
  const W = 400, H = height, pad = 6;
  const min = Math.min(...values, 0), max = Math.max(...values, 1);
  const x = (i: number) => pad + (i * (W - 2 * pad)) / (values.length - 1);
  const y = (v: number) => H - pad - ((v - min) / Math.max(1, max - min)) * (H - 2 * pad);
  const pts: Pt[] = values.map((v, i) => [x(i), y(v)]);
  const path = smoothPath(pts);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="dspark" preserveAspectRatio="none">
      {min < 0 && <line x1={0} x2={W} y1={y(0)} y2={y(0)} stroke="var(--red)" strokeDasharray="4 4" strokeWidth="1" />}
      <path d={smoothArea(pts, H)} style={{ fill: "rgba(var(--ink-rgb), 0.07)" }} />
      <path d={path} fill="none" stroke="var(--text-2)" strokeWidth="2" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
