// Suche in der Kopfleiste: eine Trefferzeile (Vorschau und „Alle Ergebnisse“) – Gesicht/Wappen/
// Flagge/Symbol, Name, zweite Angabe mit Vereinswappen, rechts die Art. Wie im Spiel: Gesichter
// über FaceThumb, Wappen über ClubCrest (Ausland: Farbschild), Flaggen über CountryFlag (noLink).
import ClubCrest from '../../components/ClubCrest';
import FaceThumb from '../../components/FaceThumb';
import Icon from '../../components/Icon';
import type { IconName } from '../../components/iconPaths';
import { CountryFlag } from '../../components/competition/CountryFlag';
import { clubView } from '../../game/clubProfile';
import type { Game } from '../../game/state';
import { ColorShield } from '../../views/stats/competition/parts';
import { StrengthValue } from '../../components/playerList/PlayerListCells';
import { knowledgeView, potentialSpan, starSpan } from '../../game/knowledge';
import { StarRating } from '../../components/StarRating';
import type { KnowCtx } from '../../game/playerPool';
import type { SearchEntry, SearchKind } from './searchCore';
import type { ReactNode } from 'react';

export const KIND_LABEL: Record<SearchKind, string> = {
  player: 'Spieler', club: 'Verein', staff: 'Mitarbeiter', comp: 'Wettbewerb', country: 'Land', page: 'Seite', wiki: 'Wiki',
};
const KIND_ICON: Partial<Record<SearchKind, IconName>> = { staff: 'whistle', comp: 'trophy', page: 'menu', wiki: 'wiki' };

/** Wappen jedes Vereins: voller/simulierter Verein mit Wappen, Ausland Farbschild. */
export function SearchCrest({ g, id, size }: { g: Game; id: string; size: number }) {
  if (g.clubs[id] || g.simClubs?.[id]) return <ClubCrest club={clubView(g, id, Number(g.season.slice(0, 4))) as never} size={size} />;
  const v = clubView(g, id);
  return <ColorShield c1={v.colors.primary} c2={v.colors.secondary} size={size} />;
}

function Lead({ g, e }: { g: Game; e: SearchEntry }) {
  if (e.kind === 'player') {
    const p = g.players[e.id] ?? g.youthPlayers?.[e.id];
    const who = p ?? (e.face ? { id: e.id, face: e.face[0], dateOfBirth: `${e.face[1]}-07-01`, age: e.age ?? 25, fullName: e.name } : null);
    return <span className="srch-lead face"><FaceThumb p={who} club={e.clubId ? g.clubs[e.clubId] : undefined} size={30} /></span>;
  }
  if (e.kind === 'club') return <span className="srch-lead"><SearchCrest g={g} id={e.id} size={30} /></span>;
  if (e.kind === 'country') return <span className="srch-lead"><CountryFlag country={e.id} height={18} noLink /></span>;
  if (e.kind === 'comp' && e.flag) return <span className="srch-lead"><CountryFlag country={e.flag} height={18} noLink /></span>;
  return <span className="srch-lead ico"><Icon name={(e.icon as IconName | undefined) ?? KIND_ICON[e.kind] ?? 'menu'} size={20} /></span>;
}

/** Stärke vor dem Positions-Chip: eigene Spieler genau, fremde als Spanne nach Kenntnis
 *  (game/knowledge.ts, wie Transfermarkt/Spielerpool – nie der wahre Wert fremder Spieler). */
function Strength({ g, id, ctx }: { g: Game; id: string; ctx: KnowCtx }) {
  const est = knowledgeView(g, id, ctx);
  // Potenzial als Sterne wie im Transfermarkt: eigene/vereinslose über potentialSpan (Kenntnis
  // des eigenen Kaders), fremde aus derselben Schätzung wie die Stärke.
  const p = g.players[id] ?? g.youthPlayers?.[id];
  const span = p && (est?.exact || !p.clubId) ? potentialSpan(g, p) : est ? starSpan(est) : null;
  return <>
    <span className="srch-stars">{span && <StarRating lo={span[0]} hi={span[1]} size={15} label="Potenzial" />}</span>
    <span className="srch-ov" title="Stärke">{est ? <StrengthValue e={est} /> : '–'}</span>
  </>;
}

export function SearchRow({ g, e, active, onPick, onHover, extra, ctx }: {
  g: Game; e: SearchEntry; active?: boolean; onPick: (e: SearchEntry) => void; onHover?: () => void;
  /** Zusatzspalte vor der Art. */
  extra?: ReactNode;
  /** Kenntnis-Kontext (knowCtx) – mit ihm zeigen Spielerzeilen die Stärke. */
  ctx?: KnowCtx;
}) {
  const mine = e.clubId === g.managedClubId && (e.kind === 'player' || e.kind === 'club');
  return (
    <div role="option" aria-selected={!!active} className={`srch-row${active ? ' on' : ''}${mine ? ' mine' : ''}`} data-kind={e.kind}
      onMouseDown={(ev) => ev.preventDefault()} onClick={() => onPick(e)} onMouseMove={onHover}>
      <Lead g={g} e={e} />
      <span className="srch-main">
        <span className="srch-name"><span className="srch-name-t">{e.name}</span>{e.tag && <span className="srch-tag">{e.tag}</span>}</span>
        <span className="srch-sub">
          {e.clubId && e.kind !== 'club' && <SearchCrest g={g} id={e.clubId} size={16} />}
          {e.kind === 'club' && e.flag && <CountryFlag country={e.flag} height={11} noLink />}
          <span className="srch-sub-t">{e.sub}</span>
        </span>
      </span>
      {extra}
      <span className="srch-kind">
        {ctx && e.kind === 'player' && <Strength g={g} id={e.id} ctx={ctx} />}
        {e.pos && <span className="srch-pos">{e.pos}</span>}
        {e.age != null && <span className="srch-age">{e.age} J.</span>}
        <span className="srch-kind-t">{KIND_LABEL[e.kind]}</span>
      </span>
    </div>
  );
}
