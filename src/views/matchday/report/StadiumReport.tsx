// =============================================================================
// SPIELBERICHT „Stadionfoto“ (Variante 9 der Mockups, Wunsch Pascal 12/2026):
// Papierfenster mit Navy-Kopf wie die Vorschau „Nächstes Spiel“. Oben das
// Stadionfoto der Epoche (data/prematchImages.ts, sonst gezeichnetes Stadion) mit
// Spielinfos, Spieler des Spiels, Zeitleiste und dem Ergebnis als Bauchbinde.
// Darunter je Tor eine Karte mit Pressefoto (schwarzweiß – die Trikotfarben auf
// den Fotos sind fest), die Ereignisliste mit Reitern und rechts Statistik,
// Aufstellungen. Eigene Spiele mit gespeichertem Ticker zeigen
// dessen Szenen (TickerFeed), sonst die Spielereignisse (EventFeed).
// =============================================================================
import { useEffect, useMemo, useRef, useState } from 'react';
import ClubCrest from '../../../components/ClubCrest';
import FaceThumb from '../../../components/FaceThumb';
import PlayerAvatar from '../../../components/PlayerAvatar';
import { hasReportTable, ReportTable } from './ReportTable';
import Icon from '../../../components/Icon';
import { WeatherGlyph } from '../../../components/WeatherGlyph';
import { ClubLink } from '../../../components/club/ClubLink';
import { LeaderMark } from '../../../components/player/LeaderMark';
import { PlayerLink, usePlayerProfile } from '../../../components/playerMenu/PlayerLink';
import { stadiumKindOf, stadiumPhoto } from '../../../data/prematchImages';
import { eraRules } from '../../../engine/match/era';
import type { MatchEventExt, MatchResultExt, Side } from '../../../engine/match/types';
import { extrasOf } from '../../../engine/stadiumExtras';
import { unpackLines, type MatchTicker } from '../../../game/matchTicker';
import { firstLegFor } from '../../../game/ownMatch';
import type { Game } from '../../../game/state';
import { StadiumBackdrop } from '../../../screens/prematch/PrematchStage';
import { AggNote, TimelineView, type Mark } from '../../../screens/match/board/Stage';
import { stageColors } from '../../../screens/match/board/teamColors';
import { TickerFeed, type FeedSource } from '../../../screens/match/board/TickerList';
import type { Match } from '../../../types';
import { fmtDateFull } from '../../../ui/format';
import { EventFeed, GoalCards, scorerText } from './reportCards';
import { ClubFlag, LineupSplit, StatTable, WEATHER } from './reportParts';

import { decSep } from '../../../i18n';
type RTab = 'stats' | 'lineups';

function marksOf(m: Match): Mark[] {
  const out: Mark[] = [];
  (m.events as MatchEventExt[]).forEach((e, i) => {
    const side: Side = e.clubId === m.homeClubId ? 'home' : 'away';
    const kind: Mark['kind'] | null = e.type === 'goal' || e.type === 'own_goal' || e.type === 'penalty_goal' ? 'goal'
      : e.type === 'yellow_card' ? 'card-y' : e.type === 'yellow_red_card' || e.type === 'red_card' ? 'card-r'
        : e.type === 'substitution' ? 'sub' : e.type === 'injury' ? 'injury' : null;
    if (kind) out.push({ min: e.minute, side, kind, seq: i + 1 });
  });
  return out;
}

/** Zwischenstände nach 90 Minuten, nach Verlängerung und im Elfmeterschießen (Stufenleiste). */
export function scoreSteps(m: Match, hg: number, ag: number, pens?: { home: number; away: number } | null): [string, string][] {
  const et = m.events.findIndex((e) => e.type === 'extra_time_start');
  let r90 = { home: 0, away: 0 };
  for (const e of et < 0 ? [] : m.events.slice(0, et)) if (e.scoreAfter && (e.type === 'goal' || e.type === 'own_goal' || e.type === 'penalty_goal')) r90 = e.scoreAfter;
  return [['90. Min.', `${r90.home}:${r90.away}`], ['n. V.', `${hg}:${ag}`], ...(pens ? [['i. E.', `${pens.home}:${pens.away}`] as [string, string]] : [])];
}

export function StadiumReport({ g, match: m, label, ticker: t, onClose, onContinue }: {
  g: Game; match: Match; label: string; ticker: MatchTicker | null; onClose: () => void;
  /** Knopf „Weiter“ unten rechts: schließt den Bericht und lässt die Zeit laufen (wie die Kopfleiste). */
  onContinue?: () => void;
}) {
  const [tab, setTab] = useState<RTab>('stats');
  const api = usePlayerProfile();
  const r = m.result as MatchResultExt;
  const rep = r.report;
  const H = g.clubs[m.homeClubId], A = g.clubs[m.awayClubId];
  const year = rep?.year ?? Number(m.date.slice(0, 4));
  const av = eraRules(year).stats;
  const lines = useMemo(() => (t ? unpackLines(t) : []), [t]);
  const history = useMemo(() => lines.slice().reverse(), [lines]);
  const colors = useMemo(() => stageColors(H, A), [H, A]);
  const statColors = useMemo(() => stageColors(H, A, 'light'), [H, A]);
  // Esc schließt – nur, wenn kein anderes Fenster (z. B. Spielerprofil) darüber liegt.
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || e.defaultPrevented) return;
      const all = document.querySelectorAll('.modal-overlay, [role="dialog"]');
      const top = all[all.length - 1];
      if (top && root.current && (top === root.current || root.current.contains(top))) onClose();
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [onClose]);

  const who = useMemo(() => {
    const map = new Map<string, { side: Side; pos: string }>();
    for (const s of ['home', 'away'] as Side[]) for (const e of rep?.lineups[s] ?? []) map.set(e.id, { side: s, pos: e.pos });
    return map;
  }, [rep]);
  const mySide: Side = t?.me ?? (m.awayClubId === g.managedClubId ? 'away' : 'home');
  const src: FeedSource = {
    club: (s) => (s === 'home' ? H : A),
    who: (id) => who.get(id),
    goalsBefore: (id) => t?.sg[id] ?? 0,
    lastName: (id) => g.players[id]?.lastName ?? lines.find((l) => l.scorerId === id)?.scorer ?? '',
  };

  const aet = m.events.some((e) => e.type === 'extra_time_start');
  const tie = m.events.find((e) => e.type === 'shootout_end');
  const len = aet ? 120 : 90;
  const steps = aet ? scoreSteps(m, r.homeGoals, r.awayGoals, tie?.scoreAfter) : null;
  const motm = r.manOfTheMatchId ? g.players[r.manOfTheMatchId] : null;
  const motmEntry = r.manOfTheMatchId ? [...(rep?.lineups.home ?? []), ...(rep?.lineups.away ?? [])].find((e) => e.id === r.manOfTheMatchId) : undefined;
  const motmClub = motm ? (rep?.lineups.home.some((e) => e.id === motm.id) ? H : A) : null;
  const fl = t?.fl ?? firstLegFor(g, m.date, m.homeClubId, m.awayClubId);
  // Reiter „Einzelwerte“ entfernt (Wunsch Pascal 8.12.2026), Noten stehen in den Aufstellungen
  const tabs: [RTab, string][] = [['stats', 'Statistik'], ['lineups', 'Aufstellungen']];
  const photo = H ? stadiumPhoto(stadiumKindOf(H.stadium?.capacity ?? 0, extrasOf(H, year).track, year), year) : null;
  const clubs = { [m.homeClubId]: H, [m.awayClubId]: A };
  const showTable = hasReportTable(g);
  const tickHead = <span className="mrs-tkhead"><b>{r.homeGoals}:{r.awayGoals}</b>{tie?.scoreAfter ? ` i. E. ${tie.scoreAfter.home}:${tie.scoreAfter.away}` : aet ? ' n. V.' : ''}</span>;

  const Band = ({ side }: { side: Side }) => {
    const c = side === 'home' ? H : A;
    const rank = t?.rank[side === 'home' ? 0 : 1];
    return (
      <ClubLink id={c.id} className={`mrs-bt ${side} ${c.id === g.managedClubId ? 'mine' : ''}`}>
        <span className="mrs-bt-c"><ClubCrest club={c} size={68} /></span>
        <span className="mrs-bt-t">
          <span className="mrs-bt-n"><ClubFlag g={g} id={c.id} date={m.date} height={18} /><span>{c.name}</span>{rank ? <small>({rank}.)</small> : null}</span>
          <span className="mrs-bt-g">{scorerText(g, m, c.id) || ' '}</span>
        </span>
        <i className="mrs-bt-line" style={{ ['--club' as string]: c.colors?.primary }} />
      </ClubLink>
    );
  };

  return (
    <div ref={root} className="modal-overlay mrs-root" onClick={onClose}>
      <div className="mrs" role="dialog" aria-label="Spielbericht" onClick={(e) => e.stopPropagation()}>
        <header className="mrs-head">
          <span className="mrs-t">Spielbericht</span>
          <span className="mrs-c">{label}</span>
          <span className="mrs-d">{fmtDateFull(m.date)}</span>
          <button type="button" className="mrs-close" onClick={onClose} aria-label="Schließen" title="Esc"><Icon name="close" size={22} /></button>
        </header>

        <section className="mrs-hero pm-dark">
          {photo ? <div className="mrs-hero-ph" style={{ backgroundImage: `url(${photo})` }} aria-hidden /> : <StadiumBackdrop year={year} capacity={H?.stadium?.capacity ?? 0} />}
          <div className="mrs-hero-veil" aria-hidden />
          {/* Kopf flach (Wunsch Pascal 12/2026): Infos + Hin-/Rückspiel in einer Zeile,
              Zeitleiste und Spieler des Spiels nebeneinander, darunter die Bauchbinde. */}
          <div className="mrs-top">
            <div className="mrs-tags">
              {H?.stadium?.name && <span>{H.stadium.name}</span>}
              {rep?.weather && <span><WeatherGlyph w={rep.weather} size={22} />{WEATHER[rep.weather] ?? rep.weather}</span>}
              <span>{r.attendance.toLocaleString('de-DE')} Zuschauer</span>
              {t && <span className="on">{t.w ? 'Im Textmodus verfolgt' : 'Simuliert'}</span>}
            </div>
            {fl && <div className="mrs-agg"><AggNote fl={fl} hs={r.homeGoals} as={r.awayGoals} homeName={H.shortName ?? H.name} awayName={A.shortName ?? A.name} done={{ pens: tie?.scoreAfter ?? null }} /></div>}
          </div>
          <div className={`mrs-mid ${motm ? '' : 'solo'}`}>
            <div className="mrs-tl"><div className="mrs-zoom"><TimelineView len={len} now={len} momentum={rep?.momentum ?? []} marks={marksOf(m)} colors={colors} /></div></div>
            {motm && (
              <div className="mrs-potm">
                {/* Wappen schräg versetzt hinter dem Kopf wie im Spielerprofil (Wunsch Pascal
                    12/2026, components/player/ProfileHead.tsx .pp2-portrait) – über ClubCrest,
                    also auch KI-Wappen und Wappen je Epoche. */}
                <div className="mrs-potm-p">
                  {motmClub && <div className="mrs-potm-crest"><ClubCrest club={motmClub} size={82} /></div>}
                  <div className="mrs-potm-f"><PlayerAvatar player={motm} club={motmClub ?? undefined} size={96} priority /></div>
                </div>
                <div className="mrs-potm-t">
                  <span className="mrs-potm-k">Spieler des Spiels</span>
                  <PlayerLink id={motm.id} className="mrs-potm-n" mark={false}>{motm.firstName} {motm.lastName}<LeaderMark p={motm} /></PlayerLink>
                  <span className="mrs-potm-s">{motmClub?.name}{motmEntry ? <> · Note <b>{motmEntry.grade.toFixed(1).replace('.', decSep())}</b></> : null}</span>
                </div>
              </div>
            )}
          </div>
          <div className="mrs-band">
            <Band side="home" />
            {steps ? (
              /* Stufenleiste (Wahl Pascal 7.12.2026): 90 Minuten, Verlängerung, Elfmeter –
                 das Feld, das entschieden hat, steht groß auf Papier. */
              <div className="mrs-score mrs-steps">
                {steps.map(([k, v], i) => (
                  <span key={k} className={`mrs-step ${i === steps.length - 1 ? 'on' : ''}`}><small>{k}</small><b>{v}</b></span>
                ))}
              </div>
            ) : (
              <div className="mrs-score">
                <span className="mrs-score-k">Endstand</span>
                <span className="mrs-score-v">{r.homeGoals}:{r.awayGoals}</span>
                <span className="mrs-score-k">{rep ? `HZ ${rep.halftime[0]}:${rep.halftime[1]}` : ' '}</span>
              </div>
            )}
            <Band side="away" />
          </div>
        </section>

        <div className="mrs-low">
          <div className="mrs-goals"><GoalCards g={g} m={m} year={year} clubs={clubs} shots={[r.homeShots, r.awayShots]} /></div>
          <div className={`mrs-feed mrs-zoom ${showTable ? 'with-table' : ''}`}>
            {t ? <TickerFeed src={src} history={history} current={null} revealing={false} mySide={mySide} head={tickHead}
              onPlayer={(id) => { if (api?.canOpen(id)) api.open(id); }} />
              : <EventFeed m={m} clubs={clubs} mySide={mySide} head={tickHead} />}
            {/* Tabelle rechts neben dem Ticker (Wunsch Pascal 12/2026) */}
            {showTable && <ReportTable g={g} teams={[m.homeClubId, m.awayClubId]} />}
          </div>
          <div className="mrs-side">
            <div className="mrs-tabs" role="tablist">
              {tabs.map(([id, l]) => <button key={id} role="tab" aria-selected={tab === id} className={tab === id ? 'on' : ''} onClick={() => setTab(id)}>{l}</button>)}
            </div>
            <div className="mrs-teams">
              {([H, A] as const).map((c, i) => (
                <ClubLink key={c.id} id={c.id} className={`mrs-team ${i ? 'away' : ''} ${c.id === g.managedClubId ? 'mine' : ''}`}>
                  <ClubCrest club={c} size={28} /><span>{c.name}</span>
                </ClubLink>
              ))}
            </div>
            <div className="mrs-side-body">
              <div className="mrs-zoom">
                {tab === 'stats' && <StatTable r={r} hs={rep?.home} as={rep?.away} av={av} colors={statColors} />}
                {tab !== 'stats' && (rep ? (
                  <LineupSplit g={g} home={rep.lineups.home} away={rep.lineups.away} detail={false} av={av} subSlots={eraRules(year).maxSubs} />
                ) : <div className="mr-empty">Für dieses Spiel liegen keine Aufstellungen vor.</div>)}
              </div>
            </div>
            {onContinue && (
              <div className="mrs-foot">
                <div className="mrs-zoom">
                  <button type="button" className="hd-continue" onClick={() => { onClose(); onContinue(); }} title="Bericht schließen und weiterspielen">
                    <span className="hd-continue-ico" aria-hidden="true"><svg viewBox="0 0 24 24" width="45" height="45"><path d="M8 5.5v13l11-6.5z" fill="currentColor" /></svg></span>
                    <span className="hd-continue-txt"><span className="hd-continue-lbl">Weiter</span></span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
