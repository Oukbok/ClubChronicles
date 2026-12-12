import ClubCrest from '../components/ClubCrest';
import { recentForm } from '../game/clubProfile';
import { ClubLink } from '../components/club/ClubLink';

import { STAFF_BY_ID, staffMonthlyTotal } from '../data/staff';
import { economyScale, yearOf } from '../engine/economy';
import { expectedAttendanceRate } from '../engine/finances';
import { CorporateBox } from './finance/businessBoxes';
import { priceOf, seatPriceScale } from '../engine/seating';
import { FACILITIES, facilityAvailable, MAX_LEVEL } from '../engine/infrastructure';
import { getFormation } from '../data/formations';
import { Game } from '../game/state';
import { Screen } from '../shell/navigation';
import { DashBox, DashPage, Empty, KV, Kpi, Meter } from '../ui/DashPage';
import { fmtDMfull, fmtDateShort, condBar, fmtRep, fmtStaffWageShort } from '../ui/format';
import {
  FormDots, MatchRow, PlayerRow, avg, ownLeagueMatches, squadOf, tableRow,
} from './shared';
import { smoothArea, smoothPath, type Pt } from '../ui/smoothPath';
import { bestEleven } from '../game/knownMoney';
import { EstAvg, EstValue } from '../components/EstValue';
import { ovSpan, shownPlayer } from '../game/knowledge';
import { LevelBoxes } from '../ui/StepBoxes';
import { clubMgmt } from '../game/clubMgmt';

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

// --- VEREIN -----------------------------------------------------------------
export function VereinDashboard({ g, onGoto, onChange, onOpenKits }: { g: Game; onGoto: (s: Screen) => void; onChange: () => void; onOpenKits?: () => void }) {
  const myClub = g.clubs[g.managedClubId];
  const infra = myClub.infrastructure as unknown as Record<string, number>;
  const year = yearOf(g.calendar.currentDate);
  const staff = (clubMgmt(g).hiredStaff ?? []).map((id) => STAFF_BY_ID[id]).filter(Boolean);
  const staffCost = staffMonthlyTotal(clubMgmt(g).hiredStaff ?? [], economyScale(year));
  const facs = FACILITIES.filter((f) => facilityAvailable(f, year));
  const homeGames = g.fixtures.filter((m) => m.homeClubId === myClub.id && m.result).slice(-6);
  const avgAtt = homeGames.length ? Math.round(avg(homeGames.map((m) => m.result!.attendance))) : 0;
  return (
    <DashPage>
      <CorporateBox g={g} onChange={onChange} />

      <DashBox title="Vereinsprofil" info="ansehen" icon="stadium">
        <div style={{ display: 'flex', gap: 16, alignItems: 'center', marginBottom: 8 }}>
          <ClubCrest club={myClub} size={84} />
          <div><div style={{ fontSize: 22, fontWeight: 900 }}><ClubLink id={myClub.id}>{myClub.name}</ClubLink></div><div className="dnote">gegründet {myClub.founded} · {myClub.city}</div></div>
        </div>
        <Meter label="Ansehen" value={myClub.reputation} text={fmtRep(myClub.reputation)} />
        <KV k="Vereinsfarben" v={<span className="dswatch"><i style={{ background: myClub.colors.primary }} /><i style={{ background: myClub.colors.secondary }} /></span>} />
        {/* Trikots & Wappen gestalten (Wunsch Pascal 6.12.2026: hier statt „Editor“ im Zahnrad-Menü) */}
        {onOpenKits && <div className="vd-kits"><button type="button" className="b3 b3-xl b3-wide vd-kits-btn" onClick={onOpenKits}>Trikots & Wappen gestalten</button></div>}
      </DashBox>

      <DashBox title="Mitarbeiter" info="mitarbeiter" icon="staff" onClick={() => onGoto('staff')} right={fmtStaffWageShort(staffCost)}>
        {staff.length ? staff.slice(0, 8).map((s) => (
          <div key={s.id} className="dlist-row"><span className="grow">{s.name}</span><span className="meta">{s.effect}</span></div>
        )) : <Empty icon="staff">Noch keine Mitarbeiter angestellt.</Empty>}
      </DashBox>

      <DashBox title="Vereinsgelände" info="einrichtungen" icon="facilities" onClick={() => onGoto('facilities')}>
        {facs.slice(0, 8).map((f) => (
          <div key={f.key} className="dlist-row">
            <span className="grow">{f.name}</span>
            <LevelBoxes level={infra[f.key] ?? 0} of={MAX_LEVEL} size="s" title={`Stufe ${infra[f.key] ?? 0} von ${MAX_LEVEL}`} />
          </div>
        ))}
      </DashBox>

      <DashBox title="Stadion" info="auslastung" icon="stadium" onClick={() => onGoto('stadium')} right={myClub.stadium.name}>
        <div className="dkpis">
          <Kpi value={myClub.stadium.capacity.toLocaleString('de-DE')} label="Plätze" />
          <Kpi value={`${Math.round(expectedAttendanceRate(myClub, undefined, yearOf(g.calendar.currentDate)) * 100)} %`} label="Auslastung" />
        </div>
        <KV k="Stehplatz" v={fmtDMfull(priceOf(myClub, 'steh', yearOf(g.calendar.currentDate)) * seatPriceScale(myClub, yearOf(g.calendar.currentDate)))} />
        <Meter label="Zustand" value={myClub.stadium.condition} color={condBar(myClub.stadium.condition)} />
      </DashBox>

      <DashBox title="Fans" info="fanStimmung" icon="fans" onClick={() => onGoto('fans')}>
        <KV k="Ø Zuschauer (letzte Heimspiele)" v={avgAtt ? avgAtt.toLocaleString('de-DE') : '–'} />
        {homeGames.slice(-5).reverse().map((m) => (
          <Meter key={m.id} label={g.clubs[m.awayClubId]?.name ?? '—'} value={m.result!.attendance} max={myClub.stadium.capacity} text={m.result!.attendance.toLocaleString('de-DE')} />
        ))}
        {!homeGames.length && <Empty icon="fans">Noch kein Heimspiel.</Empty>}
      </DashBox>
    </DashPage>
  );
}
