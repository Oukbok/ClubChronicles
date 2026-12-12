// =============================================================================
// ZENTRALE – rechte Spalte (Wunsch Pascal, ersetzt Übersicht + Vereinsnachrichten):
// Nächstes Spiel · Teamstatus · Unsere Besten · Transferbudget · Gehaltsbudget (dash/BudgetWidgets.tsx;
// ersetzen seit 12/2026 den Zeitgeist). Freier Platz verteilt sich gleichmäßig auf die Boxen (28-dash2.css),
// damit die Spalte bündig mit dem Newscenter endet.
// =============================================================================
import { ClubLink } from '../../../components/club/ClubLink';
import FaceThumb from '../../../components/FaceThumb';
import PosBadge from '../../../components/PosBadge';
import { PlayerLink } from '../../../components/playerMenu/PlayerLink';
import type { Game } from '../../../game/state';
import type { Screen } from '../../../shell/navigation';
import { fmtDateFull } from '../../../ui/format';
import type { Player } from '../../../types';
import { Crest, clubShort } from '../press/parts';
import { ownGames } from './data';
import { TeamWidget, Widget } from './LeftWidgets';
import { TransferBudgetWidget, WageBudgetWidget } from './BudgetWidgets';
import { cupName } from '../../../data/competitions/overrides';
import { recentForm } from '../../../game/clubProfile';

import { decSep } from '../../../i18n';
type Go = (s: Screen) => void;
const stop = (e: { stopPropagation: () => void }) => e.stopPropagation();
const COMP_LABEL = (k: 'Liga' | 'Pokal' | 'Europa') => (k === 'Pokal' ? cupName() : k === 'Liga' ? 'Liga' : 'Europapokal');

// ------------------------------------------------------------- Nächstes Spiel
type Res = 'W' | 'D' | 'L';
// Form aus allen Wettbewerben – dieselbe Quelle wie Vereinsprofil und „Nächstes Spiel“ (game/clubProfile.ts).
const formOf = (g: Game, clubId: string): Res[] => recentForm(g, clubId);
function Form({ list }: { list: Res[] }) {
  if (!list.length) return <span className="dz-dim">–</span>;
  return <span className="dz-form">{list.map((r, i) => <i key={i} className={`dz-fr dz-fr-${r}`} title={{ W: 'Sieg', D: 'Remis', L: 'Niederlage' }[r]}>{{ W: 'S', D: 'U', L: 'N' }[r]}</i>)}</span>;
}

function NextMatchWidget({ g, onGoto }: { g: Game; onGoto: Go }) {
  const today = g.calendar.currentDate;
  const next = ownGames(g).find((x) => x.gf == null && x.date >= today);
  const me = g.managedClubId;
  const pos = (id: string) => g.table.rows.find((r) => r.clubId === id)?.position;
  return (
    <Widget title="Nächstes Spiel" to="fixtures" onGoto={onGoto} right={next ? COMP_LABEL(next.comp) : undefined} className="dz-next">
      {!next ? <div className="dz-empty">Kein Spiel angesetzt.</div> : (
        <>
          <div className="dz-nm">
            <span className="dz-nm-crest" onClick={stop}><Crest g={g} id={next.opp} size={64} /></span>
            <div className="dz-nm-main">
              <div className="dz-nm-teams" onClick={stop}>
                {next.home
                  ? <><span className="me">{clubShort(g, me)}</span> – <ClubLink id={next.opp}>{clubShort(g, next.opp)}</ClubLink></>
                  : <><ClubLink id={next.opp}>{clubShort(g, next.opp)}</ClubLink> – <span className="me">{clubShort(g, me)}</span></>}
              </div>
              <div className="dz-nm-date">{fmtDateFull(next.date)}</div>
              <div className="dz-dim">{next.home ? 'Heimspiel' : 'Auswärtsspiel'}</div>
            </div>
          </div>
          {/* Form je Verein in einer Zeile (Wunsch Pascal, Vorschlag 1): Name links, Form rechts; in der Liga mit Tabellenplatz. */}
          <div className="dz-nm-cmp">
            {[me, next.opp].map((id) => (
              <div key={id} className="dz-nm-row" onClick={stop}>
                <span className="dz-nm-club">
                  {id === me ? <span className="me">{clubShort(g, id)}</span> : <ClubLink id={id}>{clubShort(g, id)}</ClubLink>}
                  {next.comp === 'Liga' && pos(id) ? <span className="dz-dim"> · {pos(id)}.</span> : null}
                </span>
                <Form list={formOf(g, id)} />
              </div>
            ))}
          </div>
        </>
      )}
    </Widget>
  );
}

// ------------------------------------------------------------- Unsere Besten
function BestWidget({ g, onGoto }: { g: Game; onGoto: Go }) {
  const club = g.clubs[g.managedClubId];
  const squad = club.playerIds.map((id) => g.players[id]).filter((p): p is Player => !!p);
  const rated = squad.filter((p) => (p.seasonStats?.ratedMatches ?? 0) >= 3);
  const byNote = rated.length >= 3;
  const top = byNote
    ? [...rated].sort((a, b) => b.seasonStats.averageRating - a.seasonStats.averageRating).slice(0, 3)
    : [...squad].sort((a, b) => b.overall - a.overall).slice(0, 3);
  const scorer = [...squad].sort((a, b) => (b.seasonStats?.goals ?? 0) - (a.seasonStats?.goals ?? 0))[0];
  const fmtN = (v: number) => v.toFixed(2).replace('.', decSep());
  return (
    <Widget title="Unsere Besten" to="squad" onGoto={onGoto} right={byNote ? 'nach Saisonnote' : 'nach Stärke'} className="dz-best">
      {top.map((p, i) => (
        <div key={p.id} className="dz-bp" data-pid={p.id} onClick={stop}>
          <span className="dz-bp-rank">{i + 1}</span>
          <FaceThumb p={p} club={club} size={34} />
          <span className="dz-bp-name"><PlayerLink id={p.id}>{p.fullName}</PlayerLink><PosBadge p={p} single compact /></span>
          <span className="dz-bp-val">
            {byNote ? <b>{fmtN(p.seasonStats.averageRating)}</b>
              : <><b>{p.overall}</b><small>Stärke</small></>}
          </span>
        </div>
      ))}
      {scorer && (scorer.seasonStats?.goals ?? 0) > 0 && (
        <div className="dz-kv dz-best-scorer" onClick={stop}><span>Torjäger</span><b><PlayerLink id={scorer.id}>{scorer.fullName}</PlayerLink> · {scorer.seasonStats.goals} Tore</b></div>
      )}
    </Widget>
  );
}

export function RightColumn({ g, onGoto }: { g: Game; onGoto: Go }) {
  return (
    <div className="dz-col dz-right">
      <NextMatchWidget g={g} onGoto={onGoto} />
      <TeamWidget g={g} onGoto={onGoto} />
      <BestWidget g={g} onGoto={onGoto} />
      <TransferBudgetWidget g={g} onGoto={onGoto} />
      <WageBudgetWidget g={g} onGoto={onGoto} />
    </div>
  );
}
