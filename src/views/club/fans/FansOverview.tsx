// =============================================================================
// Verein › Fans › Überblick im Foto-Stil (Wahl Pascal 12.12.2026, Mockup foto/05-fans-runde2
// Variante 3 „Leitbild + Heimspiele“): links das Leitbild als Fotobühne mit Balken,
// oben rechts die letzten Heimspiele als Fotokarten, darunter Rivalitäten und Mitglieder.
// =============================================================================
import { yearOf, economyScale } from '../../../engine/economy';
import { PHILOSOPHY_INFO, PHILOSOPHY_LABEL, fanEra } from '../../../engine/environment';
import { ensureEnvironment } from '../../../game/environmentGame';
import { expectedAttendance } from '../../../engine/finances';
import { rivalViews } from '../../../game/rivalryGame';
import { h2hOf } from '../../../game/clubRecords';
import type { Game } from '../../../game/state';
import type { Match } from '../../../types';
import ClubCrest from '../../../components/ClubCrest';
import { DashBox, DashPage, KV } from '../../../ui/DashPage';
import { fmtDM } from '../../../ui/format';
import { PhotoBar, PhotoCard, PhotoStage, photoFor } from '../../../ui/photo/PhotoKit';
import type { PressMotif } from '../../../data/pressPhotos';
import { avg, ownLeagueMatches, resultFor } from '../../shared';
import { rivalLabel } from './RivalryTab';

import { decSep } from '../../../i18n';
type FansTab = 'overview' | 'rivals' | 'scene';
const HOME_CARDS = 6;
const HOME_MOTIFS: PressMotif[] = ['torjubel', 'fans', 'stadion', 'zweikampf', 'torschuss', 'kopfball'];

function moodText(mood: number, fresh: boolean): string {
  if (fresh && mood === 55) return 'Gespannt auf die neue Saison.';
  return mood >= 70 ? 'Begeistert – die Kurve steht hinter der Mannschaft.'
    : mood >= 45 ? 'Zufrieden, aber anspruchsvoll.' : mood >= 25 ? 'Unruhig – erste Pfiffe sind zu hören.' : 'Verärgert – die Fans fordern Konsequenzen.';
}

export function FansOverview({ g, onTab }: { g: Game; onTab: (t: FansTab) => void }) {
  const club = g.clubs[g.managedClubId];
  const year = yearOf(g.calendar.currentDate);
  const env = ensureEnvironment(g);
  const era = fanEra(year);
  const played = ownLeagueMatches(g, 'finished');
  const mood = Math.round(env.fanMood);
  const bars: [string, number, string][] = [
    ['Leitbild erfüllt', env.identity, `${env.identity} %`],
    ['Tradition', env.tradition, `${env.tradition}`],
    ['Stimmung', mood, `${mood}`],
    ['Medien-Druck', Math.round(env.mediaPressure), `${Math.round(env.mediaPressure)}`],
  ];
  return (
    <DashPage>
      <DashBox title="Leitbild der Fans" bare rows={2} className="pk-box" info="leitbild">
        <PhotoStage src={photoFor(year, { news: ['fan-relations'], press: ['fans'] }, `fans|${club.id}`)} cap="Leitbild der Fans"
          title={PHILOSOPHY_LABEL[env.philosophy]} sub={PHILOSOPHY_INFO[env.philosophy]} className="fo2-stage">
          <div className="pk-hr" />
          {bars.map(([k, v, t]) => <div key={k} className="fo2-bar"><span>{k}</span><PhotoBar v={v / 100} /><b>{t}</b></div>)}
          <span className="fo2-mood">{moodText(mood, played.length === 0)}</span>
          <div className="pk-hr" />
          <span className="pk-sub fo2-era">Fankultur der Epoche: {era.name}. {era.text}</span>
        </PhotoStage>
      </DashBox>
      <HomeGames g={g} played={played} year={year} />
      <Rivals g={g} year={year} onTab={onTab} />
      <Members g={g} year={year} />
    </DashPage>
  );
}

function HomeGames({ g, played, year }: { g: Game; played: Match[]; year: number }) {
  const club = g.clubs[g.managedClubId];
  const cap = club.stadium.capacity;
  const home = played.filter((m) => m.homeClubId === club.id && m.result);
  const last = home.slice(-HOME_CARDS).reverse();
  const next = ownLeagueMatches(g, 'scheduled').filter((m) => m.homeClubId === club.id).slice(0, HOME_CARDS - last.length);
  const exp = expectedAttendance(club, undefined, year);
  const avgAtt = home.length ? Math.round(avg(home.map((m) => m.result!.attendance))) : exp;
  const right = `${home.length ? 'Ø' : 'erwartet'} ${avgAtt.toLocaleString('de-DE')} · ${Math.round((avgAtt / Math.max(1, cap)) * 100)} %`;
  return (
    <DashBox title="Heimspiele" span={2} right={right} info="auslastung">
      <div className="fo2-cards" style={{ gridTemplateColumns: `repeat(${HOME_CARDS}, minmax(0, 1fr))` }}>
        {last.map((m, i) => {
          const opp = g.clubs[m.awayClubId];
          const att = m.result!.attendance;
          const r = resultFor(m, club.id);
          return (
            <PhotoCard key={m.id} src={photoFor(yearOf(m.date), { press: [HOME_MOTIFS[i % HOME_MOTIFS.length]] }, `home|${m.id}`)}
              title={opp?.name ?? '—'} tag={r === 'W' ? 'Sieg' : r === 'D' ? 'Remis' : 'Niederlage'}
              big={<span className="fo2-big">{opp && <ClubCrest club={opp} size={44} />}{m.result!.homeGoals}:{m.result!.awayGoals}</span>}
              lines={[`${att.toLocaleString('de-DE')} · ${Math.round((att / Math.max(1, cap)) * 100)} %`, <PhotoBar key="b" v={att / Math.max(1, cap)} />]} />
          );
        })}
        {next.map((m, i) => {
          const opp = g.clubs[m.awayClubId];
          return (
            <PhotoCard key={m.id} dim src={photoFor(year, { press: [HOME_MOTIFS[(last.length + i) % HOME_MOTIFS.length]] }, `home|${m.id}`)}
              title={opp?.name ?? '—'} tag="demnächst"
              big={<span className="fo2-big">{opp && <ClubCrest club={opp} size={44} />}</span>}
              lines={[`erwartet ${exp.toLocaleString('de-DE')}`, <PhotoBar key="b" v={exp / Math.max(1, cap)} />]} />
          );
        })}
      </div>
    </DashBox>
  );
}

function Rivals({ g, year, onTab }: { g: Game; year: number; onTab: (t: FansTab) => void }) {
  const list = rivalViews(g);
  const top = list.slice(0, 2);
  return (
    <DashBox title="Rivalitäten" info="rivalitaet" right={list.length > 2 ? `${list.length}` : undefined}>
      {top.length ? (
        <div className="fo2-cards" style={{ gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' }}>
          {top.map((r, i) => {
            const opp = g.clubs[r.clubId];
            const games = h2hOf(g, r.clubId);
            let w = 0, d = 0, l = 0;
            for (const x of games) { if (x[4] > x[5]) w++; else if (x[4] === x[5]) d++; else l++; }
            return (
              <PhotoCard key={r.clubId} onClick={() => onTab('rivals')} src={photoFor(year, { press: [i ? 'fans' : 'zweikampf'] }, `rival|${r.clubId}`)}
                title={r.name} big={opp ? <ClubCrest club={opp} size={60} /> : undefined}
                lines={[rivalLabel(r), games.length ? `${games.length} Duelle · ${w} S ${d} U ${l} N` : 'noch kein Duell']} />
            );
          })}
        </div>
      ) : (
        <PhotoStage src={photoFor(year, { press: ['zweikampf'] }, `rival|none|${g.managedClubId}`)} title="Noch kein Rivale"
          sub="Derbys, Finals und Spielerwechsel schreiben die Geschichte." className="fo2-none" />
      )}
    </DashBox>
  );
}

function Members({ g, year }: { g: Game; year: number }) {
  const env = ensureEnvironment(g);
  const hist = (env.history ?? []).slice(-5).map((h) => ({ k: h.season.length > 5 ? h.season.slice(2) : h.season, v: h.members, now: false }));
  const cols = [...hist, { k: 'jetzt', v: env.members, now: true }];
  const max = Math.max(1, ...cols.map((c) => c.v));
  const min = Math.min(...cols.map((c) => c.v));
  // Säulen ab 35 % Höhe, damit kleine Unterschiede sichtbar bleiben
  const hOf = (v: number) => (max === min ? 100 : 35 + ((v - min) / (max - min)) * 65);
  const trend = env.memberTrend * 1200;
  return (
    <DashBox title="Mitglieder" info="mitglieder">
      <div className="fo2-mem">
        <div className="fo2-mem-k">
          <div><b>{env.members.toLocaleString('de-DE')}</b><span>Mitglieder</span></div>
          <div><b className="fo2-small">{`${trend >= 0 ? '+' : ''}${trend.toFixed(1).replace('.', decSep())} %`}</b><span>Trend / Jahr</span></div>
        </div>
        <div className="fo2-cols">
          {cols.map((c) => (
            <div key={c.k} className={`fo2-col ${c.now ? 'now' : ''}`}>
              <span className="fo2-col-v">{c.v.toLocaleString('de-DE')}</span>
              <i style={{ height: `${hOf(c.v)}%` }} />
              <span className="fo2-col-k">{c.k}</span>
            </div>
          ))}
        </div>
        <KV k="Beiträge / Jahr" v={fmtDM(env.members * 40 * economyScale(year))} />
      </div>
    </DashBox>
  );
}
