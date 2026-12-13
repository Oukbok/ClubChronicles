// =============================================================================
// STATISTIKEN › INTERNATIONAL › WELT (Wunsch Pascal): Weltpokal, Klub-WM,
// Interkontinentalpokal und die Kontinentalpokale der anderen Kontinente.
// Seit 13.12.2026 wie die Pokalseiten (Seiten-Check Runde 3, Mockup 01-welt-pokale/01):
// links oben die Trophäe mit dem Sieger, rechts daneben der Wettbewerb (Auswahl im Kopf) mit
// Finale groß bzw. Gruppen und Turnierbaum, daneben Modus und Teilnehmer; unten Siegerliste,
// Rekordsieger und die übrigen Weltpokale mit ihrem letzten Sieger. Daten: game/worldCupsView.ts.
// =============================================================================
import { useMemo, useState } from 'react';
import type { Game } from '../../../game/state';
import { WORLD_COMP_OPTIONS, worldCompAbout, worldCompSeasons, worldCompSnapshot, worldCompWinners, worldPlanText, type WorldCompKey } from '../../../game/worldCupsView';
import { foreignCountry } from '../../../game/competitionView';
import { homeCountryKey } from '../../../game/state';
import { DashBox, DashPage, Empty, KV } from '../../../ui/DashPage';
import { PhotoStage } from '../../../ui/photo/PhotoKit';
import { trophyPhoto } from '../../../data/trophyImages';
import { compClubName } from '../../../game/competitionView';
import Select from '../../../ui/Select';
import Icon from '../../../components/Icon';
import RoundsBracket from '../../../components/competition/RoundsBracket';
import { GroupTables } from '../../../components/competition/GroupTables';
import { TeamFlagCtx, TeamName } from '../competition/parts';
import { clubView } from '../../../game/clubProfile';
import { useSubTab } from '../../../ui/SubTabs';

export function WorldCupsView({ g, onWatch }: { g: Game; onWatch?: (matchId: string) => void }) {
  const [key, setKey] = useSubTab<WorldCompKey>('wcx-comp', g.season >= '2005' ? 'cwc' : 'wp');
  const seasons = useMemo(() => worldCompSeasons(g, key), [g, key, g.season]); // eslint-disable-line react-hooks/exhaustive-deps
  const [seasonSel, setSeason] = useState<string | null>(null);
  const season = seasonSel && seasons.includes(seasonSel) ? seasonSel : seasons[0] ?? '';
  const snap = useMemo(() => (season ? worldCompSnapshot(g, key, season) : null), [g, key, season, g.calendar.currentDate]); // eslint-disable-line react-hooks/exhaustive-deps
  const winners = useMemo(() => worldCompWinners(g, key), [g, key, g.season]); // eslint-disable-line react-hooks/exhaustive-deps
  const idx = seasons.indexOf(season);
  const year = Number(g.season.slice(0, 4));
  const home = homeCountryKey(g);
  const country = (id: string) => foreignCountry(g, id) ?? home;
  const club = (id: string) => { const v = clubView(g, id, year); return { name: v.name, short: v.shortName, crest: v as never }; };
  const sections = [...new Set(WORLD_COMP_OPTIONS.map((o) => o.section))];
  const label = WORLD_COMP_OPTIONS.find((o) => o.key === key)?.label ?? 'Welt';
  const name = (id: string, s = snap?.nameSeason ?? g.season) => compClubName(g, id, s);
  // Rekordsieger: Titel je Verein über alle bekannten Jahre (auch vor dem Spielstart).
  const record = useMemo(() => {
    const m = new Map<string, { n: number; last: string }>();
    for (const w of winners) if (w.winner) { const e = m.get(w.winner) ?? { n: 0, last: w.season }; e.n++; m.set(w.winner, e); }
    return [...m.entries()].sort((a, b) => b[1].n - a[1].n || b[1].last.localeCompare(a[1].last)).slice(0, 12);
  }, [winners]);
  // Übrige Welt- und Kontinentalpokale mit ihrem letzten Sieger (Klick wechselt den Wettbewerb).
  const others = useMemo(() => WORLD_COMP_OPTIONS.filter((o) => o.key !== key && o.section !== 'Pokalsieger & weitere Pokale')
    .map((o) => ({ o, last: worldCompWinners(g, o.key).find((w) => w.winner) })), [g, key, g.season]); // eslint-disable-line react-hooks/exhaustive-deps
  const prev = winners.find((w) => w.winner && w.season < season);
  const shape = key === 'wp' || key === 'cwc' || key === 'icup' ? 'welt' : WORLD_COMP_OPTIONS.find((o) => o.key === key)?.section === 'Kontinente' ? 'henkel' : 'cwc';
  const onlyFinal = !!snap && !snap.groups && snap.rounds.length <= 1;

  const header = (
    <span className="cmp-select">
      <Select className="dselect wcx-comp" width={230} popWidth={280} value={key} onChange={(v) => { setKey(v as WorldCompKey); setSeason(null); }} title="Wettbewerb">
        {sections.map((sec) => (
          <optgroup key={sec} label={sec}>{WORLD_COMP_OPTIONS.filter((o) => o.section === sec).map((o) => <option key={o.key} value={o.key}>{o.label}</option>)}</optgroup>
        ))}
      </Select>
      {/* Liste neueste zuerst: „vorherige Saison“ = weiter hinten */}
      <button className="b3 b3-icon" disabled={idx < 0 || idx >= seasons.length - 1} onClick={() => setSeason(seasons[idx + 1])} title="Vorherige Saison" aria-label="Vorherige Saison"><Icon name="navPrev" size={18} /></button>
      <Select className="dselect cmp-season" width={120} popWidth={200} value={season} onChange={(v) => setSeason(v)} title="Saison">
        {seasons.length ? seasons.map((s) => <option key={s} value={s}>{s}</option>) : <option value="">–</option>}
      </Select>
      <button className="b3 b3-icon" disabled={idx <= 0} onClick={() => setSeason(seasons[idx - 1])} title="Nächste Saison" aria-label="Nächste Saison"><Icon name="navNext" size={18} /></button>
    </span>
  );

  return (
    <TeamFlagCtx.Provider value>
      <DashPage className="wcx-page">
        <DashBox title={label} bare className="pk-box wcx-trophy">
          <PhotoStage src={trophyPhoto(shape)} shade="left" align="center" className="cmp-trophy"
            cap={`${label}${season ? ` ${season}` : ''}`}
            title={snap?.winner ? name(snap.winner) : snap?.live ? 'Das Turnier läuft' : 'Kein Sieger bekannt'}
            sub={<>
              {snap?.winner && <span className="cmp-trophy-l">Sieger{snap.score && snap.runnerUp ? ` · Finale ${snap.score} gegen ${name(snap.runnerUp)}` : ''}</span>}
              {prev?.winner && <span className="cmp-trophy-l">Vorjahressieger {name(prev.winner, prev.season)}</span>}
            </>} />
        </DashBox>

        <DashBox title={snap?.title ?? label} right={header} className="wcx-main" info="weltpokal">
          {!snap ? <Empty icon="international">{seasons.length ? 'Für diese Auswahl liegen keine Daten vor.' : worldCompAbout(key)}</Empty> : (
            <div className="wcx-split">
              <div className="cmp-scroll wcx-scroll">
                {snap.note && <div className="dnote wcx-note">{snap.note}.</div>}
                {onlyFinal && snap.winner && snap.runnerUp ? (
                  <div className="wcx-final">
                    <span className="wcx-final-tag">Finale {snap.season}</span>
                    <TeamFlagCtx.Provider value={false}><div className="wcx-final-row">
                      <div className="wcx-final-team"><TeamName g={g} id={snap.winner} season={snap.nameSeason} size={120} /><small>Sieger</small></div>
                      <b className="wcx-final-score">{snap.score ?? '–'}</b>
                      <div className="wcx-final-team"><TeamName g={g} id={snap.runnerUp} season={snap.nameSeason} size={120} /><small>Finalist</small></div>
                    </div></TeamFlagCtx.Provider>
                  </div>
                ) : <>
                  {snap.groups && <GroupTables groups={snap.groups} club={club} highlightId={g.managedClubId}
                    zones={snap.zones ?? (snap.groups[0]?.rows.length === 4 && snap.teams.length === 8 ? [{ from: 1, to: 1, label: 'Finale', kind: 'adv' }, { from: 2, to: 2, label: 'Spiel um Platz 3', kind: 'po' }] : [{ from: 1, to: 2, label: 'Achtelfinale', kind: 'adv' }])} />}
                  {snap.rounds.length > 0 && <div className="wcx-bracket"><RoundsBracket rounds={snap.rounds}
                    renderTeam={(id) => (id ? <TeamName g={g} id={id} season={snap.nameSeason} size={18} /> : <span className="rb-open">offen</span>)}
                    onTie={onWatch ? (t) => t.matchId && onWatch(t.matchId) : undefined} /></div>}
                </>}
              </div>
              <div className="wcx-facts">
                <div className="dsec">Modus {snap.season}</div>
                <KV k="Modus" v={snap.mode} />
                {/* Feste Zeilen (Wunsch Pascal 12/2026): auch ohne Sieger stehen alle drei, damit nichts springt. */}
                <KV k="Sieger" v={snap.winner ? <TeamName g={g} id={snap.winner} season={snap.nameSeason} size={18} /> : snap.live ? 'steht noch aus' : '–'} strong={!!snap.winner} />
                <KV k="Finalist" v={snap.runnerUp ? <TeamName g={g} id={snap.runnerUp} season={snap.nameSeason} size={18} /> : '–'} />
                <KV k="Finale" v={snap.score ?? '–'} />
                <div className="dsec">Teilnehmer ({snap.teams.length})</div>
                <div className="wcx-teams">
                  {[...snap.teams].sort((a, b) => country(a).localeCompare(country(b))).map((id) => (
                    <div key={id} className={`wcx-team ${id === g.managedClubId ? 'me' : ''}`}><TeamName g={g} id={id} season={snap.nameSeason} size={16} /></div>
                  ))}
                </div>
              </div>
            </div>
          )}
          {!snap && seasons.length === 0 && <div className="dnote">{worldPlanText(year)}</div>}
        </DashBox>

        <DashBox title="Siegerliste" className="wcx-side" right={winners.length ? `${winners.filter((w) => w.winner).length} ${winners.filter((w) => w.winner).length === 1 ? "Austragung" : "Austragungen"}` : undefined}>
          {winners.length ? (
            <div className="nt-list wcx-winners">
              {winners.map((w) => (
                <div key={w.season + (w.name ?? '')} className={`nt-arow ${w.winner === g.managedClubId || w.runnerUp === g.managedClubId ? 'me' : ''} ${w.pre ? 'wcx-pre' : ''}`}
                  title={w.pre ? 'Vor deinem Spielstart (echte Geschichte)' : undefined}>
                  <span className="nt-date">{w.season}</span>
                  {w.winner ? <span className="nt-pname"><TeamName g={g} id={w.winner} season={w.season} size={14} /></span>
                    : <span className="nt-pname">{w.note ?? 'ausgefallen'}</span>}
                  <span className="nt-club">{w.score ?? (w.pre ? 'Geschichte' : '')}{w.name ? ` · ${w.name}` : ''}</span>
                </div>
              ))}
            </div>
          ) : <Empty icon="trophy">Noch keine Sieger seit deinem Start.</Empty>}
        </DashBox>

        <DashBox title="Rekordsieger" className="wcx-side" right={record.length ? 'alle Jahre' : undefined}>
          {record.length ? (
            <div className="wcx-record">
              {record.map(([id, e]) => (
                <div key={id} className={`wcx-rec-row ${id === g.managedClubId ? 'me' : ''}`}>
                  <span className="wcx-rec-name"><TeamName g={g} id={id} season={e.last} size={18} /></span>
                  <span className="wcx-rec-bar"><i style={{ width: `${(e.n / record[0][1].n) * 100}%` }} /></span>
                  <b className="wcx-rec-n">{e.n}</b>
                </div>
              ))}
            </div>
          ) : <Empty icon="trophy">Noch kein Sieger.</Empty>}
        </DashBox>

        <DashBox title="Weitere Weltwettbewerbe" className="wcx-side" right="Klick wechselt">
          <div className="wcx-others">
            {others.map(({ o, last }) => (
              <button key={o.key} type="button" className="wcx-other" onClick={() => { setKey(o.key); setSeason(null); }}>
                <span className="wcx-other-l">{o.label}</span>
                <span className="wcx-other-w">{last?.winner ? <TeamName g={g} id={last.winner} season={last.season} size={16} /> : 'noch kein Sieger'}</span>
              </button>
            ))}
          </div>
        </DashBox>
      </DashPage>
    </TeamFlagCtx.Provider>
  );
}
