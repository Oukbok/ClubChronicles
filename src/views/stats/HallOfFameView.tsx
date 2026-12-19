import { Fragment, useState } from 'react';
import { MAX_LEGENDS } from '../../game/standNames';
import { LegendsModal } from '../club/legacy/LegendsModal';
import { ClubLink } from '../../components/club/ClubLink';
import { Game } from '../../game/state';
import { ClubByName } from '../../ui/LinkedText';
import { PlayerLink } from '../../components/playerMenu/PlayerLink';
import type { ArchivedPlayer } from '../../game/archive';
import { DashBox, DashPage, Empty, KV } from '../../ui/DashPage';
import { vColor } from '../../ui/format';
import { recordBook, type TitleKind } from '../../game/clubRecords';
import { compClubName } from '../../game/competitionView';
import PosBadge from '../../components/PosBadge';

/** Vereine mit den meisten Titeln einer Art (inkl. Historie ab 1963/64, game/clubPool.ts). */
function titleLeaders(g: Game, kind: TitleKind): { id: string; n: number; last: string }[] {
  const titles = recordBook(g)?.titles ?? {};
  return Object.entries(titles)
    .map(([id, list]) => { const own = list.filter(([k]) => k === kind); return { id, n: own.length, last: own.map(([, s]) => s).sort().pop() ?? '' }; })
    .filter((x) => x.n > 0)
    .sort((a, b) => b.n - a.n || b.last.localeCompare(a.last));
}

// =============================================================================
// RUHMESHALLE — Karrieren nach dem Karriereende (Spieler-Archiv)
// =============================================================================
function Row({ a, value, sub }: { a: ArchivedPlayer; value: React.ReactNode; sub?: React.ReactNode }) {
  return (
    <div className="dlist-row">
      <PosBadge pos={a.pos} />
      <span className="grow"><PlayerLink id={a.id}>{a.name}</PlayerLink><span className="muted"> · {sub ?? `${a.born}–${a.retired}`}</span></span>
      <span className="val">{value}</span>
    </div>
  );
}

export function HallOfFameView({ g }: { g: Game }) {
  const [legOpen, setLegOpen] = useState(false);
  const [, tick] = useState(0);
  const legends = g.clubs[g.managedClubId]?.clubLegends ?? [];
  const all = g.archive ?? [];
  const byPeak = [...all].sort((a, b) => b.peak - a.peak || b.apps - a.apps).slice(0, 60);
  const mine = all.filter((a) => a.lastClubId === g.managedClubId).sort((a, b) => b.apps - a.apps || b.peak - a.peak);
  const worldClass = all.filter((a) => a.peak >= 85).sort((a, b) => b.peak - a.peak || b.apps - a.apps);
  const topScorer = [...all].sort((a, b) => b.goals - a.goals)[0];
  const mostApps = [...all].sort((a, b) => b.apps - a.apps)[0];

  return (
    <DashPage>
      <DashBox title="Größte Karrieren" icon="trophy" span={2} rows={2} flush right={`${all.length} archiviert`}>
        {byPeak.length ? (
          <table className="dtable rl-players">
            <thead><tr>
              <th>Spieler</th><th className="ctr">Pos</th><th className="num">Jahre</th><th className="num">Spitze</th>
              <th className="num">Einsätze</th><th className="num">Tore</th><th>Stationen</th>
            </tr></thead>
            <tbody>
              {byPeak.map((a) => (
                <tr key={a.id}>
                  <td className="nowrap rl-name"><PlayerLink id={a.id}>{a.name}</PlayerLink></td>
                  <td className="ctr"><PosBadge pos={a.pos} /></td>
                  <td className="num nowrap">{a.born}–{a.retired}</td>
                  <td className="num" style={{ color: vColor(a.peak), fontWeight: 800 }}>{a.peak}</td>
                  <td className="num">{a.apps}</td>
                  <td className="num">{a.goals}</td>
                  <td className="muted" style={{ maxWidth: 360, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{a.clubs.map((c, i) => <Fragment key={i}>{i ? ' → ' : ''}<ClubByName g={g} name={c} /></Fragment>)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : <Empty icon="trophy">Noch hat keine bemerkenswerte Karriere geendet. Nach jedem Saisonwechsel kommen Spieler hinzu.</Empty>}
      </DashBox>

      <DashBox title="Vereinslegenden" icon="dashVerein" right={`${legends.length} von ${MAX_LEGENDS} ernannt`}>
        <div className="hof-leg">
          <div className="hof-leg-list sb-out">
            {legends.map((l) => (
              <div key={l.id} className="dlist-row"><span className="grow"><PlayerLink id={l.id}>{l.name}</PlayerLink><span className="muted"> · ernannt {l.since.slice(0, 4)}</span></span><span className="val">{l.apps} Sp.</span></div>
            ))}
            {!legends.length && <p className="dnote">Noch keine Vereinslegende ernannt.</p>}
            {mine.length > 0 && <div className="dsec">Karriere bei uns beendet</div>}
            {mine.slice(0, 8).map((a) => <Row key={a.id} a={a} value={`${a.apps} Sp.`} />)}
          </div>
          <button type="button" className="b3 b3-xl" onClick={() => setLegOpen(true)}>Vereinslegenden ernennen</button>
        </div>
        {legOpen && <LegendsModal g={g} onClose={() => setLegOpen(false)} onChange={() => tick((x) => x + 1)} />}
      </DashBox>

      <DashBox title="Rekorde & Weltklasse" icon="chronicle">
        {(() => {
          const m = titleLeaders(g, 'meister')[0];
          const p = titleLeaders(g, 'pokal')[0];
          const d = titleLeaders(g, 'ddr')[0];
          return <>
            {m && <KV k="Rekordmeister (seit 1963/64)" v={<><ClubLink id={m.id}>{compClubName(g, m.id, g.season)}</ClubLink> ({m.n})</>} />}
            {p && <KV k="Rekord-Pokalsieger" v={<><ClubLink id={p.id}>{compClubName(g, p.id, g.season)}</ClubLink> ({p.n})</>} />}
            {d && <KV k="DDR-Rekordmeister" v={<><ClubLink id={d.id}>{compClubName(g, d.id, g.season)}</ClubLink> ({d.n})</>} />}
          </>;
        })()}
        {topScorer ? <KV k="Meiste Tore" v={`${topScorer.name} (${topScorer.goals})`} /> : null}
        {mostApps ? <KV k="Meiste Einsätze" v={`${mostApps.name} (${mostApps.apps})`} /> : null}
        <div className="dsec">Weltklasse im Ruhestand – Spitze 85+ ({worldClass.length})</div>
        {worldClass.length ? worldClass.slice(0, 5).map((a) => <Row key={a.id} a={a} value={<span style={{ color: vColor(a.peak) }}>{a.peak}</span>} sub={<ClubByName g={g} name={a.clubs[a.clubs.length - 1]} />} />)
          : <Empty icon="youth">Noch kein Weltklassespieler im Ruhestand.</Empty>}
      </DashBox>
    </DashPage>
  );
}
