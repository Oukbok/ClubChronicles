// =============================================================================
// STATISTIKEN › NATIONALTEAMS (Wunsch Pascal, #36): Nationalmannschaft des
// Heimatlandes (Stärke, Weltrangliste, Termine), Aufgebot, deine Nationalspieler,
// laufendes/letztes Turnier (Gruppen + K.-o.), Länderspiele/Sieger. Drittes Menü
// Übersicht | Weltrangliste (national/WorldRankingView.tsx, Daten ranking.ts).
// Logik: game/national/ (nationalGame.ts, pool.ts, tournament.ts, ranking.ts).
// =============================================================================
import { KIND_NAME, KIND_SHORT } from '../../data/continentalCups';
import { QualificationBox, runningCampaignOf } from './national/QualificationBox';
import type { TournamentKind } from '../../data/nationalTeams';
import { HOME_LEAGUE_TEXT } from '../../game/national/fill';
import { LinkedText } from '../../ui/LinkedText';
import { Fragment, useState } from 'react';
import { SubTabsPage, useSubTab } from '../../ui/SubTabs';
import { worldRank } from '../../game/national/ranking';
import WorldRankingView from './national/WorldRankingView';
import type { Game } from '../../game/state';
import { currentSquad, nationMatches, nationalSeason, natName, relevantTournament, upcoming } from '../../game/national/nationalGame';
import { allStrengths } from '../../game/national/pool';
import { STAGE_LABEL, groupTable, isGroupStage, isLaterGroup, type NtMatch, type Tournament } from '../../game/national/tournament';
import { extraLabel } from '../../game/national/bracket';
import RoundsBracket from '../../components/competition/RoundsBracket';
import type { RoundLite, TieLite } from '../../game/competitionView';
import { homeNat } from '../../game/registrationGame';
import { clubNameOf } from '../../game/careerState';
import { worldClubInfo } from '../../game/worldPool';
import { DashBox, DashPage, Empty, KV } from '../../ui/DashPage';
import { vColor } from '../../ui/format';
import { NatFlag, NatName } from '../../components/competition/CountryFlag';
import { PlayerLink } from '../../components/playerMenu/PlayerLink';
import { ClubLink } from '../../components/club/ClubLink';
import PosBadge from '../../components/PosBadge';
import type { Position } from '../../types';
import type { Screen } from '../../shell/navigation';
import { activeJob } from '../../game/national/nationalJob';
import { tr } from '../../i18n';

const fmtD = (d: string) => `${d.slice(8, 10)}.${d.slice(5, 7)}.${d.slice(0, 4)}`;
const tName = (t: { kind: TournamentKind; year: number }) => `${KIND_NAME[t.kind]} ${t.year}`;

function Score({ m, today }: { m: NtMatch; today: string }) {
  if (m.date > today) return <span className="nt-score off">–:–</span>;
  return <span className="nt-score">{m.ga}:{m.gb}{extraLabel(m.extra)}</span>;
}

export function MatchLine({ m, today, label }: { m: NtMatch; today: string; label?: string }) {
  // Sieger dezent Navy hinterlegt (Wunsch Pascal 12.12.2026); Gruppenspiele ohne Sieger-Hervorhebung.
  const w = label || m.date > today || isGroupStage(m.stage) ? null : m.ga > m.gb ? m.a : m.gb > m.ga ? m.b : m.pw ?? null;
  return (
    <div className="nt-mrow">
      <span className="nt-date">{m.date.slice(8, 10)}.{m.date.slice(5, 7)}.</span>
      <span className={`nt-team r ${w === m.a ? 'won' : ''}`}><NatName nat={m.a}>{natName(m.a)}</NatName> <NatFlag nat={m.a} /></span>
      <Score m={m} today={today} />
      <span className={`nt-team ${w === m.b ? 'won' : ''}`}><NatFlag nat={m.b} /> <NatName nat={m.b}>{natName(m.b)}</NatName>{m.pw && m.date <= today ? ` (${natName(m.pw)})` : ''}</span>
      {label && <span className="nt-lab">{label}</span>}
    </div>
  );
}

/** K.-o.-Reihenfolge im Baum (Spiel um Platz 3 steht darunter als Zeile). */
const KO_ORDER = ['R32', 'R16', 'QF', 'SF', 'F'];

/** K.-o.-Spiele als Runden für den Turnierbaum (Wahl Pascal 12.12.2026: Turnierseiten wie Turnierbäume 02).
 *  Runden, die noch nicht feststehen, bleiben leer („offen“) – keine Vorschau auf Weiterkommen. */
function koRounds(t: Tournament, shown: string[], today: string, home: string, mine?: string): RoundLite[] {
  const rounds: RoundLite[] = KO_ORDER.filter((s) => t.matches.some((m) => m.stage === s)).map((s, i) => {
    const ties: TieLite[] = shown.includes(s) ? t.matches.filter((m) => m.stage === s).map((m, k) => {
      const played = m.date <= today;
      const w = !played ? null : m.ga > m.gb ? m.a : m.gb > m.ga ? m.b : m.pw ?? null;
      return {
        id: `${s}-${k}`, home: m.a, away: m.b, hg: played ? m.ga : null, ag: played ? m.gb : null,
        dec: m.extra === 'iE' ? 2 : m.extra ? 1 : 0, winner: w, date: m.date,
        mine: [m.a, m.b].includes(home) || (!!mine && [m.a, m.b].includes(mine)),
      };
    }) : [];
    return { index: i, name: STAGE_LABEL[s], drawn: ties.length > 0, ties };
  });
  // Von hinten ordnen: die beiden Begegnungen, deren Sieger sich in der nächsten Runde treffen, stehen nebeneinander.
  for (let r = rounds.length - 2; r >= 0; r--) {
    const next = rounds[r + 1].ties;
    if (!next.length) continue;
    const pos = (t: TieLite) => {
      const k = next.findIndex((n) => n.home === t.winner || n.away === t.winner);
      return k < 0 ? 999 : k * 2 + (next[k].home === t.winner ? 0 : 1);
    };
    rounds[r].ties = [...rounds[r].ties].sort((a, b) => pos(a) - pos(b));
  }
  return rounds;
}

/** `mine` = Nation des Nationaltrainers (Etikett „Dein Team“). `tree`: K.-o.-Runde als Turnierbaum unter den Gruppen. */
export function TournamentBox({ t, today, home, mine, tree }: { t: Tournament; today: string; home: string; mine?: string; tree?: boolean }) {
  const ko = t.matches.filter((m) => !isGroupStage(m.stage));
  // Eine K.-o.-Runde (oder die Finalrunde) erscheint erst, wenn die Runde davor komplett gespielt ist (keine Vorschau auf Weiterkommen).
  const order = ['G', ...new Set(ko.map((m) => m.stage))];
  const isPre = (m: NtMatch) => /^G\d/.test(m.stage);
  // Erste K.-o.-Runde erst nach allen Gruppenspielen (auch Zwischen-/Finalrunde).
  const doneUpTo = (st: string) => t.matches.filter((m) => (st === 'G' ? isGroupStage(m.stage) : m.stage === st)).every((m) => m.date <= today);
  const stages = order.slice(1).filter((_, i) => doneUpTo(order[i]));
  const pending = order.slice(1).find((st) => !stages.includes(st));
  const preDone = t.matches.filter(isPre).every((m) => m.date <= today);
  const frFirst = t.matches.find((m) => /^(FR|ZR)\d/.test(m.stage));
  const groups = t.groups.filter((gr) => !isLaterGroup(gr.name) || preDone);
  const single = t.groups.length === 1;
  // Wer aus der Gruppe weiterkommt (Teilnehmer der ersten Runde danach), ist dezent Navy hinterlegt (Wunsch Pascal 12.12.2026).
  const next = stages[0] ? t.matches.filter((m) => m.stage === stages[0]) : [];
  const adv = new Set(next.flatMap((m) => [m.a, m.b]));
  return (
    <div className={`nt-tourn ${t.groups.length ? '' : 'ko-only'} ${tree && stages.length ? 'nt-tree' : ''}`}>
      {groups.length > 0 && <div className="nt-groups">
        {groups.map((gr) => (
          <div key={gr.name} className="nt-group">
            <div className="dsec">{isLaterGroup(gr.name) ? gr.name.replace(/ ([A-Z])$/, ', Gruppe $1') : single ? 'Tabelle' : `Gruppe ${gr.name}`}</div>
            {groupTable(t, gr, today).map((r, i) => (
              <div key={r.c} className={`nt-grow ${r.c === home || r.c === mine ? 'me' : ''} ${adv.has(r.c) ? 'adv' : ''}`}>
                <span className="rl-rank">{i + 1}</span><NatFlag nat={r.c} /><span className="nt-gname"><NatName nat={r.c}>{natName(r.c)}</NatName>{r.c === mine && <i className="ntj-tag">Dein Team</i>}</span>
                <span>{r.p}</span><span>{r.gf}:{r.ga}</span><b>{r.pts}</b>
              </div>
            ))}
          </div>
        ))}
      </div>}
      {tree && stages.length > 0 ? (
        <div className="nt-ko nt-ko-tree">
          <RoundsBracket rounds={koRounds(t, stages.filter((s) => s !== 'P3'), today, home, mine)}
            renderTeam={(id) => <span className="cmp-team nt-btm"><NatFlag nat={id} /><NatName nat={id}>{natName(id)}</NatName></span>} />
          {/* Spiel um Platz 3 klein unten in der Finalspalte (Mockup Turnierseiten 03); der Sieger steht im Foto links. */}
          {stages.includes('P3') && (() => {
            const n = koRounds(t, [], today, home, mine).length;
            return <div className="nt-p3" style={{ width: `${100 / Math.max(1, n)}%` }}>
              <RoundsBracket rounds={koRounds({ ...t, matches: t.matches.filter((m) => m.stage === 'P3').map((m) => ({ ...m, stage: 'F' })) }, ['F'], today, home, mine).map((r) => ({ ...r, name: STAGE_LABEL.P3 }))}
                renderTeam={(id) => <span className="cmp-team nt-btm"><NatFlag nat={id} /><NatName nat={id}>{natName(id)}</NatName></span>} />
            </div>;
          })()}
        </div>
      ) : <div className="nt-ko">
        {stages.map((s) => (
          <div key={s}>
            <div className="dsec">{STAGE_LABEL[s]}</div>
            {ko.filter((m) => m.stage === s).map((m, i) => <MatchLine key={i} m={m} today={today} />)}
          </div>
        ))}
        {!preDone && frFirst && <div className="dnote">{frFirst.stage.startsWith('ZR') ? 'Zwischenrunde' : 'Finalrunde'} ab {fmtD(frFirst.date)} – Teilnehmer nach Abschluss der Vorrunde.</div>}
        {pending && <div className="dnote">{STAGE_LABEL[pending]} ab {fmtD(t.matches.find((m) => m.stage === pending)!.date)} – Paarungen nach Abschluss der Runde davor.</div>}
        {today > t.end && <div className="nt-champ"><NatFlag nat={t.winner} height={20} /> {t.result[t.winner]}: <b><NatName nat={t.winner}>{natName(t.winner)}</NatName></b></div>}
      </div>}
    </div>
  );
}

export function NationalView({ g, onGoto }: { g: Game; onGoto?: (s: Screen) => void }) {
  const [tab, setTab] = useSubTab<'overview' | 'ranking'>('nationalteams', 'overview');
  return (
    <SubTabsPage tabs={[{ id: 'overview', label: 'Übersicht' }, { id: 'ranking', label: 'Weltrangliste' }]} active={tab} onSelect={setTab}>
      {tab === 'ranking' ? <WorldRankingView g={g} /> : <NationalOverview g={g} onGoto={onGoto} />}
    </SubTabsPage>
  );
}

function NationalOverview({ g, onGoto }: { g: Game; onGoto?: (s: Screen) => void }) {
  const job = activeJob(g);
  const today = g.calendar.currentDate;
  const year = parseInt(today.slice(0, 4), 10);
  const st = nationalSeason(g);
  const home = homeNat(g);
  const strength = allStrengths(g);
  const wr = worldRank(g, home);
  const squad = currentSquad(g, home).sort((a, b) => (a.pos === 'TW' ? 0 : 1) - (b.pos === 'TW' ? 0 : 1) || b.ov - a.ov);
  const games = nationMatches(g, home);
  const season = games.filter((m) => m.date >= `${g.season.slice(0, 4)}-07-01`);
  const rec = season.reduce((a, m) => { const gf = m.a === home ? m.ga : m.gb, ga = m.a === home ? m.gb : m.ga; return gf > ga ? { ...a, w: a.w + 1 } : gf < ga ? { ...a, l: a.l + 1 } : { ...a, d: a.d + 1 }; }, { w: 0, d: 0, l: 0 });
  const next = upcoming(g);
  const club = g.clubs[g.managedClubId];
  const awayIds = new Set(Object.keys(st.away));
  const inSquad = new Set(squad.map((c) => c.id));
  const mine = club.playerIds.map((id) => g.players[id]).filter((p) => p && (p.intl?.caps || awayIds.has(p.id) || inSquad.has(p.id)))
    .sort((a, b) => (b.intl?.caps ?? 0) - (a.intl?.caps ?? 0));
  const t0 = relevantTournament(g, home);
  // Kein Turnier mit der eigenen Nation: laufende Qualifikation/Nationenliga zeigen.
  const qual = t0 && t0.teams.includes(home) && today <= t0.end ? null : runningCampaignOf(g, home);
  const t = qual ? null : t0;
  const [tab, setTab] = useState<'spiele' | 'sieger'>('spiele');
  const coach = home === 'GER' ? 'der Bundestrainer' : 'der Nationaltrainer';
  const cName = (id: string) => g.clubs[id]?.name ?? worldClubInfo(g, id)?.name ?? clubNameOf(g, id);

  return (
    <DashPage className="nt-page">
      <DashBox title={<>Nationalmannschaft <NatName nat={home}>{natName(home)}</NatName></>} info="nationalteams" right={<>{job?.nat === home && <i className="ntj-tag">Dein Team</i>} <NatFlag nat={home} height={18} /></>}>
        <KV k="Stärke" v={<b style={{ color: vColor(strength.get(home) ?? 0) }}>{Math.round(strength.get(home) ?? 0)}</b>} strong />
        <KV k="Weltrangliste" info="weltrangliste" v={wr ? `${wr.rank}. von ${wr.of} · ${wr.pts} Punkte` : '–'} />
        <KV k="Trainer" v={job?.nat === home ? 'du' : coach} />
        {job && onGoto && <div className="ntj-actions"><button type="button" className="b3 b3-s b3-primary" onClick={() => onGoto('nationalteam')}>Dein Nationalteam: {natName(job.nat)}</button></div>}
        <KV k="Saisonbilanz" v={season.length ? `${rec.w} S · ${rec.d} U · ${rec.l} N` : 'noch kein Länderspiel'} />
        <div className="dsec">Nächste Termine</div>
        {next.length ? next.map((x) => <div key={x.date + x.text} className="nt-next"><span>{fmtD(x.date)}</span><LinkedText g={g} text={x.shown} />{x.hosts?.map((h) => <Fragment key={h}> <NatFlag nat={h} /></Fragment>)}</div>) : <div className="dnote">Keine Termine.</div>}
      </DashBox>

      <DashBox title={t && !t.done && t.squads[home] ? `Aufgebot ${KIND_SHORT[t.kind]} ${t.year}` : 'Aufgebot'} right={`${squad.length}`}>
        <div className="nt-list">
          {squad.map((c) => (
            <div key={c.id} className="nt-prow" data-pid={c.full ? c.id : undefined}>
              <PosBadge pos={c.pos as Position} />
              <span className="nt-pname">{c.full ? <PlayerLink id={c.id}>{c.name}</PlayerLink> : c.name}</span>
              <span className="nt-club">{c.clubId ? <ClubLink id={c.clubId}>{cName(c.clubId)}</ClubLink> : <span className="muted">{HOME_LEAGUE_TEXT}</span>}</span>
              <b style={{ color: vColor(c.ov) }}>{c.ov}</b>
            </div>
          ))}
        </div>
      </DashBox>

      <DashBox title="Deine Nationalspieler" right={`${mine.length}`}>
        {mine.length ? (
          <div className="nt-list">
            {mine.map((p) => {
              const span = st.away[p.id];
              // Beim Turnier kein Enddatum zeigen (verriete das Abschneiden).
              const atT = span?.includes('|');
              const until = span && !atT ? span : null;
              return (
                <div key={p.id} className="nt-prow" data-pid={p.id}>
                  <NatFlag nat={p.nationality} />
                  <span className="nt-pname"><PlayerLink id={p.id}>{p.fullName}</PlayerLink></span>
                  <span className="nt-club">{atT ? (today >= span!.split('|')[0] ? `beim Turnier (${natName(p.nationality)})` : 'für das Turnier nominiert') : until ? `abgestellt bis ${until.slice(8, 10)}.${until.slice(5, 7)}.` : p.intl?.caps ? `${p.intl.caps} Spiele · ${p.intl.goals} Tore` : 'im Aufgebot, noch ohne Einsatz'}</span>
                </div>
              );
            })}
          </div>
        ) : <Empty icon="international">Noch kein Nationalspieler in deinem Kader.</Empty>}
      </DashBox>

      <DashBox title={t ? <span className="kv-flag">{tName(t)} <LinkedText g={g} text={tr(t.place)} />{t.hosts.map((h) => <NatFlag key={h} nat={h} />)}</span> : qual ? (qual.mode === 'NL' ? `${KIND_NAME[qual.kind]} ${qual.year}/${String(qual.year + 1).slice(2)}` : `Qualifikation ${KIND_NAME[qual.kind]} ${qual.year}`) : 'Turnier'} span={2}>
        {t ? <TournamentBox t={t} today={today} home={home} mine={job?.nat} />
          : qual ? <QualificationBox g={g} kind={qual.kind} year={qual.year} home={home} mine={job?.nat} only={home} />
          : <Empty icon="trophy">{next.find((x) => /meisterschaft/.test(x.text))?.text ?? 'Kein Turnier angesetzt.'} – Aufgebote und Spielplan 25 Tage vor dem Anpfiff.</Empty>}
      </DashBox>

      <DashBox title="Länderspiele" right={<span className="nt-tabs">{([['spiele', 'Spiele'], ['sieger', 'Sieger']] as const).map(([k, l]) => (
          <button key={k} className={`rad ${tab === k ? 'on' : ''}`} onClick={() => setTab(k)}>{l}</button>))}</span>}>
        {tab === 'spiele' && (games.length ? <div className="nt-list">{games.slice(0, 20).map((m, i) => <MatchLine key={i} m={m} today={today} label={m.label} />)}</div>
          : <Empty icon="schedule">Noch keine Länderspiele.</Empty>)}
        {tab === 'sieger' && (st.archive.length ? (
          <div className="nt-list">
            {[...st.archive].reverse().map((a) => (
              <div key={a.kind + a.year} className="nt-arow">
                <span className="nt-date">{KIND_SHORT[a.kind]} {a.year}</span>
                <span className="nt-pname"><NatFlag nat={a.winner} /> <NatName nat={a.winner}>{natName(a.winner)}</NatName></span>
                <span className="nt-club">vor <NatFlag nat={a.runnerUp} /> <NatName nat={a.runnerUp}>{natName(a.runnerUp)}</NatName> · <NatName nat={home}>{natName(home)}</NatName>: {a.home}</span>
              </div>
            ))}
          </div>
        ) : <Empty icon="trophy">Seit deinem Start noch kein Turnier ausgespielt.</Empty>)}
        <div className="dnote mt8">Stand {year}: Stärke = Startelf aus den Spielern der Spielwelt, ergänzt um die Grundstärke des Landes.</div>
      </DashBox>
    </DashPage>
  );
}
