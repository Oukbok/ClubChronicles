// =============================================================================
// Wettbewerbe › Ligensystem › Ligen der Welt: höchste Liga jedes anderen Landes mit Spieltag,
// Tabellenführer und Ligaruf ± Vorsaison (Wunsch Pascal: verständlich statt bloßer Zeilen);
// ein Klick öffnet die Liga unter Wettbewerbe › Liga. Daten game/competitionCountry.ts.
// =============================================================================
import { t, tr } from '../../i18n';
import { useMemo } from 'react';
import { leagueName } from '../../data/leagueNames';
import { CountryFlag } from '../../components/competition/CountryFlag';
import { worldLeagueOverview } from '../../game/competitionCountry';
import { leagueRepLabel } from '../../game/leagueRepGame';
import type { Game } from '../../game/state';
import { DashBox, DashPage, Empty } from '../../ui/DashPage';
import { presetCompetition } from './competition/CompetitionPage';
import { TeamName } from './competition/parts';

export function WorldLeaguesPage({ g, onGoto }: { g: Game; onGoto?: (screen: 'table') => void }) {
  const today = g.calendar.currentDate;
  const rows = useMemo(() => worldLeagueOverview(g), [g, g.season, today]); // eslint-disable-line react-hooks/exhaustive-deps
  const withRep = rows.some((r) => r.rep);
  return (
    <DashPage>
      <DashBox title="Ligen der Welt" info="ligenDerWelt" span={3} rows={2} flush className="lsv-box" right={`${rows.length} Länder`}>
        {rows.length ? <div className="lsv-wrap">
          <div className={`lsv-row lsv-headrow ${withRep ? 'rep' : ''}`}>
            <span className="lsv-land">Land</span>
            <span className="lsv-league">Liga</span>
            <span className="lsv-md" title="Gespielte von allen Spieltagen der höchsten Liga">Spieltag</span>
            <span className="lsv-lead">Tabellenführer</span>
            {withRep && <span className="lsv-rep" title={t('Ligaruf 0–100 (Ligen {0}) und Veränderung zur Vorsaison', tr(leagueRepLabel(g.leagueRepMode)).toLowerCase())}>Ligaruf ±</span>}
          </div>
          <div className="lsv-list">
            {rows.map((r) => (
              <button key={r.cc} type="button" className={`lsv-row ${withRep ? 'rep' : ''}`} data-cc={r.cc} title={`${r.name}: Tabelle und Begegnungen unter Wettbewerbe › Liga öffnen`}
                onClick={() => { presetCompetition(g.season, `w:${r.key}`); onGoto?.('table'); }}>
                <span className="lsv-land"><CountryFlag country={r.key} height={14} /><span className="lsv-name">{r.name}</span></span>
                <span className="lsv-league" title={r.groups > 1 ? `2. Ebene in ${r.groups} Staffeln – jede Staffel wird Spieltag für Spieltag simuliert` : undefined}>{r.league}{r.groups > 1 && <small className="lsv-groups">{leagueName(r.cc, 2)} {r.groups} Staffeln</small>}</span>
                <span className="lsv-md">{r.md}<small>/{r.total}</small></span>
                <span className="lsv-lead">{r.leader ? <TeamName g={g} id={r.leader} season={g.season} size={14} /> : <span className="muted">noch kein Spiel</span>}</span>
                {withRep && (
                  <span className="lsv-rep" title={r.rep ? `Ligaruf ${r.rep.rep.toFixed(0)} – historisch um diese Zeit ${r.rep.hist.toFixed(0)}` : undefined}>
                    {r.rep ? <><b>{r.rep.rep.toFixed(0)}</b><small className={r.rep.delta == null || Math.abs(r.rep.delta) < 0.5 ? '' : r.rep.delta > 0 ? 'up' : 'down'}>{r.rep.delta == null ? '' : `${r.rep.delta > 0 ? '+' : r.rep.delta < 0 ? '−' : '±'}${Math.abs(r.rep.delta).toFixed(0)}`}</small></> : '–'}
                  </span>
                )}
              </button>
            ))}
          </div>
          <div className="lsv-foot">{withRep ? 'Nach Ligaruf sortiert.' : 'Alphabetisch.'} Klick auf ein Land öffnet die Tabelle unter Wettbewerbe › Liga.</div>
        </div> : <Empty icon="stats">Keine Auslandsligen in diesem Spielstand.</Empty>}
      </DashBox>
    </DashPage>
  );
}
