// =============================================================================
// GALA KRISTALLSTERN — Bausteine: Pokal, Flagge, Gesicht (freigestellt, optional als Umriss),
// Nominiertenkarte, Ranglistenzeile, Hinweis und Kennzahlen. CSS 28-gala.css (.gl-*).
// =============================================================================
import type { CSSProperties } from 'react';
import { PlayerLink } from '../../components/playerMenu/PlayerLink';
import PlayerAvatar, { hasFacePhoto } from '../../components/PlayerAvatar';
import { GB_TITLE_LABEL } from '../../engine/goldenBall';
import type { GBEntry } from '../../game/goldenBallGame';
import type { Game } from '../../game/state';
import type { Club, Player } from '../../types';
import { TeamName } from '../../views/stats/competition/parts';
import PosBadge from '../../components/PosBadge';
import { NatFlag } from '../../components/competition/CountryFlag';
import { awardPerson } from '../../views/stats/awards/AwardParts';
import { CrystalStarTrophy } from '../../components/awards/CrystalStarTrophy';
import { Trophy3D } from '../../components/trophy3d/Trophy3D';
import { POS_NAME } from '../../game/press/context';
import { juryPoints } from './galaSteps';

import { decSep } from '../../i18n';
export const fmtNote = (v: number) => v.toFixed(2).replace('.', decSep());

/** Der Kristallstern: Foto mit gezeichnetem Rückfall (components/awards/CrystalStarTrophy.tsx);
 *  `live` = drehbar in 3D (Bühne der Gala, trophy3d/), Foto bis zum Laden und ohne WebGL. */
export function GoldenBallTrophy({ size = 180, live = false, year = 2007 }: { size?: number; live?: boolean; year?: number }) {
  if (live) return <Trophy3D className="gl-t3d" design="stern" year={year} fallback={<CrystalStarTrophy size={size} />} />;
  return <CrystalStarTrophy size={size} />;
}

/** Staatsangehörigkeit als Landesflagge. */
export function NatTag({ nat, height = 16 }: { nat: string; height?: number }) {
  return <NatFlag nat={nat} height={height} />;
}

/** Freigestelltes Gesicht in Höhe h (Foto 512:600 bzw. Zeichnung), optional als dunkler Umriss. */
export function StageFace({ g, e, h, sil = false, reveal = false, className = '' }: { g: Game; e: GBEntry; h: number; sil?: boolean; reveal?: boolean; className?: string }) {
  const p = awardPerson(g, e.p) ?? ({ id: e.p, fullName: e.n } as Player);
  const c = g.clubs[e.c] ?? (g.euroClubs?.[e.c] ? ({ colors: g.euroClubs[e.c].colors, shortName: g.euroClubs[e.c].shortName } as unknown as Club) : undefined);
  const photo = hasFacePhoto(p);
  const size = photo ? Math.round(h * 512 / 600) : h;
  return (
    <span className={`gl-face ${sil ? 'sil' : ''} ${reveal ? 'unsil' : ''} ${className}`} style={{ height: h }}>
      <PlayerAvatar key={p.id} player={p} club={c} size={size} />
    </span>
  );
}

/** Ein Satz, der den Finalisten beschreibt, ohne den Platz zu verraten. */
export function finalistHint(e: GBEntry): string {
  const pos = POS_NAME[e.pos] ?? 'Spieler';
  const t = e.tt?.length ? GB_TITLE_LABEL[e.tt[0]] : e.pos === 'TW' ? `${e.cs} Spiele zu null` : `${e.gl} Tore`;
  return `${pos} · ${t}`;
}

export function statLine(e: GBEntry): string {
  return e.pos === 'TW' ? `${e.ap} Spiele · Note ${fmtNote(e.g)} · ${e.cs} zu null` : `${e.ap} Spiele · Note ${fmtNote(e.g)} · ${e.gl} Tore · ${e.as} Vorlagen`;
}

export function kpis(e: GBEntry): { k: string; v: string }[] {
  const keeper = e.pos === 'TW';
  return [
    { k: 'Spiele', v: String(e.ap) },
    { k: 'Note', v: fmtNote(e.g) },
    keeper ? { k: 'Zu null', v: String(e.cs) } : { k: 'Tore', v: String(e.gl) },
    keeper ? { k: 'Stärke', v: String(e.ov) } : { k: 'Vorlagen', v: String(e.as) },
  ];
}

/** Karte der Nominierten (Papier auf der Bühne). */
export function NomineeCard({ g, e, season, mine, style, className = '' }: { g: Game; e: GBEntry; season: string; mine: boolean; style?: CSSProperties; className?: string }) {
  return (
    <article className={`gl-ncard ${mine ? 'mine' : ''} ${className}`} style={style}>
      <div className="gl-ncard-ph"><StageFace g={g} e={e} h={200} /></div>
      <div className={`gl-ncard-nm ${e.n.length > 17 ? 'long' : ''}`}><PlayerLink id={e.p}>{e.n}</PlayerLink></div>
      <div className="gl-ncard-mt"><NatTag nat={e.nat} /><PosBadge pos={e.pos} /><span>{e.a} Jahre</span></div>
      <div className="gl-ncard-cl"><TeamName g={g} id={e.c} season={season} size={22} /></div>
    </article>
  );
}

/** Zeile der Rangliste (Platz, Gesicht, Flagge, Name, Verein, Punkte). */
export function RankRow({ g, e, rank, season, mine, drop }: { g: Game; e: GBEntry; rank: number; season: string; mine: boolean; drop?: boolean }) {
  return (
    <div className={`gl-row ${mine ? 'mine' : ''} ${drop ? 'drop' : ''}`}>
      <span className="gl-rk">{rank}</span>
      <span className="gl-row-face"><StageFace g={g} e={e} h={46} /></span>
      <NatTag nat={e.nat} />
      <span className="gl-row-n"><PlayerLink id={e.p}>{e.n}</PlayerLink></span>
      <span className="gl-row-c"><TeamName g={g} id={e.c} season={season} size={18} /></span>
      <span className="gl-row-p">{juryPoints(e)}<small>Pkt.</small></span>
    </div>
  );
}

export function EmptyRow({ rank, label }: { rank: number; label: string }) {
  return <div className="gl-row empty"><span className="gl-rk">{rank}</span><span /><span /><span className="gl-row-n">{label}</span><span /><span /></div>;
}
