// =============================================================================
// Verein › Erfolge › Museum (Wunsch Pascal 12/2026): Erinnerungsstücke des Vereins.
// Links oben der Stand des Museums (Gebäude aus dem Vereinsgelände, Wert der Sammlung,
// Wirkung), links unten die Vereinslegenden und ihre Söhne (game/families.ts), rechts
// die Vitrine mit allen Stücken. Daten game/legacy/museum.ts, CSS 28-legacy.css.
// =============================================================================
import type { Game } from '../../../game/state';
import { collectionPoints, memorabiliaOf, museumBuilt, museumPullOf, MUSEUM_PULL_POINTS, type Exhibit, type ExhibitKind } from '../../../game/legacy/museum';
import { familiesOf, type FamilyKid } from '../../../game/families';
import { DashBox, DashPage, Empty } from '../../../ui/DashPage';
import Icon, { type IconName } from '../../../components/Icon';
import { PlayerLink } from '../../../components/playerMenu/PlayerLink';
import { levelDef } from '../../../engine/grounds';
import { useState } from 'react';
import { Trophy3D, TrophyStill } from '../../../components/trophy3d/Trophy3D';
import { museumTrophyDesign } from '../../../trophy3d/designs';

const KIND_ICON: Record<ExhibitKind, IconName> = {
  ball: 'matchball', trikot: 'squad', pokal: 'trophy', schal: 'fans', karte: 'ticket', plakette: 'captain', wimpel: 'pin',
};

/** Quellen mit Wert (Anzeige; Werte wie in game/legacy/museum.ts). */
const SOURCES: [string, number][] = [
  ['Meisterschaft, Pokal der Landesmeister, Transatlantik-Pokal', 5],
  ['Europapokal (andere), Legende mit Weltklasse', 4],
  ['Landespokal, Legende mit 300 Spielen', 3],
  ['Aufstieg, Gipfelpokal, Spieler der Saison, Rekordsieg, erstes Europapokalspiel, Legende', 2],
  ['Jugend- und Hallentitel', 1],
];

/** Pokal-Nachbildungen zeigen den Pokal des Wettbewerbs in 3D: Standbild, ein Klick lässt ihn drehen. */
function TileObject({ x, live, onLive }: { x: Exhibit; live: boolean; onLive: () => void }) {
  const icon = <Icon name={KIND_ICON[x.k]} size={44} />;
  if (x.k !== 'pokal') return <div className="mus-obj">{icon}</div>;
  const { design, year } = museumTrophyDesign(x.id);
  return (
    <div className="mus-obj mus-obj-3d" title={live ? undefined : 'Klicken zum Drehen'} onClick={onLive}>
      {live ? <Trophy3D className="mus-t3d" design={design} year={year} fallback={icon} /> : <TrophyStill design={design} year={year} fallback={icon} />}
    </div>
  );
}

function Tile({ x, live, onLive }: { x: Exhibit; live: boolean; onLive: () => void }) {
  return (
    <div className={`mus-tile v${x.v}`}>
      <TileObject x={x} live={live} onLive={onLive} />
      <div className="mus-label">
        <b>{x.pid ? <PlayerLink id={x.pid} mark={false}>{x.t}</PlayerLink> : x.t}</b>
        <span className="mus-season">{x.s}</span>
        <p>{x.d}</p>
        <span className="mus-val" aria-label={`Wert ${x.v} von 5`}>{[1, 2, 3, 4, 5].map((i) => <i key={i} className={i <= x.v ? 'on' : ''} />)}</span>
      </div>
    </div>
  );
}

function sonLine(g: Game, k: FamilyKid | undefined): string {
  if (!k) return 'kein Sohn im Fußball';
  const year = Number(g.calendar.currentDate.slice(0, 4));
  if (!k.id) {
    const join = Math.max(year + (Number(g.calendar.currentDate.slice(5, 7)) >= 7 ? 1 : 0), k.b + 7);
    return k.b > year ? `Nachwuchs unterwegs – kommt etwa ${join} in die Jugend` : `Sohn ${k.first} (${year - k.b}) kommt ${join} in die Jugend`;
  }
  const p = g.youthPlayers[k.id] ?? g.players[k.id];
  if (!p) return `Sohn ${k.first} hat aufgehört`;
  if (p.clubId !== k.c) return `Sohn ${p.fullName} spielt woanders`;
  return p.isYouth ? `Sohn ${p.fullName} spielt in der Jugend` : `Sohn ${p.fullName} ist Profi`;
}

export function MuseumView({ g }: { g: Game }) {
  const club = g.clubs[g.managedClubId];
  const items = [...memorabiliaOf(club)].sort((a, b) => b.s.localeCompare(a.s) || b.v - a.v);
  const pts = collectionPoints(club);
  const built = museumBuilt(club);
  const lvl = club?.grounds?.modules?.museum?.level ?? 0;
  const bName = built ? levelDef('museum', lvl)?.name ?? 'Vereinsmuseum' : null;
  const year = Number(g.calendar.currentDate.slice(0, 4));
  const pull = Math.round(museumPullOf(club) * 100);
  const kids = new Map(familiesOf(g).kids.map((k) => [k.f, k]));
  const legends = items.filter((x) => x.k === 'trikot' && x.pid);
  const [live, setLive] = useState<string | null>(null);
  return (
    <DashPage className="mus-dash">
      <DashBox title="Museum" info="museum">
        <div className="mus-stat">
          <div><b>{items.length}</b><span>Stücke</span></div>
          <div><b>{pts}</b><span>Wertpunkte</span></div>
          <div><b>{built ? `+${pull} %` : '–'}</b><span>Besucher</span></div>
        </div>
        <p className="mus-note">
          {built ? `${bName}: Die Sammlung steigert Einnahmen und Ausstrahlung des Museums – voll ab ${MUSEUM_PULL_POINTS} Wertpunkten (bis zum Doppelten).`
            : year >= 2004 ? 'Noch kein Museum. Es lässt sich jetzt im Vereinsgelände bauen – die Stücke ziehen dann sofort Besucher.'
              : 'Bis es Vereinsmuseen gibt (ab 2004 im Vereinsgelände), lagern die Stücke im Archiv. Das Museum startet dann mit voller Vitrine.'}
        </p>
        <div className="mus-src">
          <span className="mus-src-h">So kommen Stücke dazu</span>
          {SOURCES.map(([t, v]) => <div key={t}><span>{t}</span><span className="mus-val">{[1, 2, 3, 4, 5].map((i) => <i key={i} className={i <= v ? 'on' : ''} />)}</span></div>)}
        </div>
      </DashBox>
      <DashBox title="Vitrine" span={2} rows={2} flush right={items.length ? `${items.length} Stücke` : undefined}>
        {items.length ? <div className="mus-grid sb-out">{items.map((x) => <Tile key={x.id} x={x} live={live === x.id} onLive={() => setLive(x.id)} />)}</div>
          : <Empty>Noch keine Erinnerungsstücke. Titel, Aufstiege, Rekordsiege, das erste Europapokalspiel und die Trikots deiner Legenden landen hier.</Empty>}
      </DashBox>
      <DashBox title="Legenden und ihre Söhne" flush right={legends.length ? `${legends.length}` : undefined}>
        {legends.length ? (
          <div className="mus-legends sb-out">
            {legends.map((x) => (
              <div key={x.id} className="mus-leg">
                <b><PlayerLink id={x.pid!} mark={false}>{x.t.replace(/^Trikot von /, '').replace(/ \(Nr\. \d+\)$/, '')}</PlayerLink></b>
                <span>Abschied {x.s.slice(0, 4)}{x.s.length > 4 ? `/${x.s.slice(5)}` : ''}</span>
                <em>{sonLine(g, kids.get(x.pid!))}</em>
              </div>
            ))}
          </div>
        ) : <Empty compact>Eine Vereinslegende hat mindestens 150 Pflichtspiele für dich bestritten. Beim Abschied kommt ihr Trikot ins Museum – und manchmal Jahre später ihr Sohn in die Jugend.</Empty>}
      </DashBox>
    </DashPage>
  );
}
