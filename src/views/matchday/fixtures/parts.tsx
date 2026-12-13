// =============================================================================
// Bausteine für Aufstellung › Spielplan (Mockup Pascal): Leiste „Nächstes
// Pflichtspiel“ mit Fanbild, Saisonbilanz-Kacheln, Kürzel für den Spieltag.
// CSS `.fxp-*` in 28-fixtures.css.
// =============================================================================
import ClubCrest from '../../../components/ClubCrest';
import { ClubLink } from '../../../components/club/ClubLink';
import Icon from '../../../components/Icon';
import { fanPhoto, fanPhotoMono } from '../../../data/fixtureImages';
import { clubPhoto } from '../../../data/clubPhotos';
import { CalendarEngine } from '../../../engine/calendar';
import type { Game } from '../../../game/state';
import { oppName, type NextOpp } from '../../../game/opponentView';
import type { OwnComp } from '../../../game/ownCompetitions';
import { TrophyImage } from '../../club/trophies/TrophyImage';

/** Gezeichnete Fankurve (Rückfall ohne Foto): Köpfe/Schultern in Reihen, nur Grautöne. */
function CrowdArt() {
  const rows = [0, 1, 2, 3, 4];
  return (
    <svg className="fxp-crowd" viewBox="0 0 300 110" preserveAspectRatio="xMidYMid slice" aria-hidden>
      {rows.map((r) => {
        const y = 18 + r * 22, n = 22 + r * 2, w = 300 / n;
        return (
          <g key={r} opacity={0.35 + r * 0.14}>
            {Array.from({ length: n }, (_, i) => {
              const x = i * w + (r % 2 ? w / 2 : 0) + ((i * 7 + r * 3) % 5) - 2;
              const up = (i * 13 + r * 5) % 9 === 0;
              return (
                <g key={i}>
                  <ellipse cx={x} cy={y + 14} rx={w * 0.48} ry={9} />
                  <circle cx={x} cy={y + 1} r={w * 0.26} />
                  {up && <line x1={x + w * 0.3} y1={y + 6} x2={x + w * 0.6} y2={y - 12} strokeWidth={2.6} strokeLinecap="round" />}
                </g>
              );
            })}
          </g>
        );
      })}
    </svg>
  );
}

/** Leiste „Nächstes Pflichtspiel“: Fanbild | Termin/Ort | Heim – Ergebnis – Gast | Gegner ansehen. */
export function FixtureStrip({ g, nx, onOpponent }: { g: Game; nx: NextOpp | null; onOpponent: () => void }) {
  const year = +g.calendar.currentDate.slice(0, 4);
  // Fankurve in den Farben des eigenen Vereins (data/clubPhotos.ts); ohne Bild das Pressefoto mit Farbschleier.
  const own = clubPhoto(year, g.clubs[g.managedClubId]?.colors, 'fans');
  const photo = own ?? fanPhoto(year, nx ? `${nx.date}|${nx.opp}` : g.calendar.currentDate);
  const pic = (
    <div className={`fxp-photo ${!own && fanPhotoMono(year) ? 'mono' : ''}`}>
      {photo ? <img src={photo} alt="" /> : <CrowdArt />}
      {!own && <span className="fxp-tint" />}
    </div>
  );
  if (!nx) return <div className="fxp-strip">{pic}<div className="fxp-when"><span className="fxp-kicker">Nächstes Pflichtspiel</span><span className="fxp-none">Kein weiteres Pflichtspiel angesetzt.</span></div></div>;
  const me = g.managedClubId;
  const homeId = nx.home ? me : nx.opp, awayId = nx.home ? nx.opp : me;
  const host = g.clubs[homeId];
  const place = host ? [host.stadium?.name, host.city].filter(Boolean).join(', ') : '';
  const crest = (id: string) => g.clubs[id] ? <ClubCrest club={g.clubs[id]} size={66} /> : <span className="fxp-nocrest" />;
  return (
    <div className="fxp-strip">
      {pic}
      <div className="fxp-when">
        <span className="fxp-kicker">Nächstes Pflichtspiel – {nx.kind === 'liga' && nx.matchday ? `${nx.matchday}. Spieltag` : nx.comp}</span>
        <span className="fxp-date"><Icon name="schedule" size={24} />{CalendarEngine.formatDate(nx.date).replace(/^(\w+),/, '$1,')}</span>
        {place && <span className="fxp-place"><Icon name="pin" size={18} />{place}</span>}
      </div>
      <span className="fxp-slash" />
      <div className="fxp-match">
        <ClubLink id={homeId} className="fxp-team home">{crest(homeId)}<b>{oppName(g, homeId)}</b></ClubLink>
        <span className="fxp-score">–:–</span>
        <ClubLink id={awayId} className="fxp-team away"><b>{oppName(g, awayId)}</b>{crest(awayId)}</ClubLink>
      </div>
      <span className="fxp-slash" />
      <button className="fxp-go" onClick={onOpponent}><Icon name="watchlist" size={20} />Gegner ansehen</button>
    </div>
  );
}


const STATE_DE: Record<OwnComp['state'], string> = { live: 'Im Rennen', out: 'Ausgeschieden', won: 'Gewonnen', wait: 'Noch nicht gestartet' };

/** Eine Zeile „Wettbewerbe dieser Saison“: Trophäe | Name + Stand + Runden | letztes/nächstes Spiel. */
export function CompRow({ c }: { c: OwnComp }) {
  const n = c.steps?.n ?? 0;
  const at = c.steps?.at ?? 0;
  const liga = c.key === 'liga';
  return (
    <div className={`fxp-comp s-${c.state}`}>
      <div className="fxp-trophy"><TrophyImage shape={c.shape} img={c.img} /></div>
      <div className="fxp-cmain">
        <div className="fxp-cname">{c.name}</div>
        <div className="fxp-cstat"><span className={`fxp-pill s-${c.state}`}>{liga && c.state === 'live' ? 'Läuft' : STATE_DE[c.state]}</span><b>{c.status}</b></div>
        {n > 0 && (liga
          ? <div className="fxp-prog"><i style={{ width: `${(100 * at) / n}%` }} /><span>{at} von {n} Spielen</span></div>
          : <div className="fxp-steps">{Array.from({ length: n }, (_, i) => <i key={i} className={i < at ? 'done' : i === at ? (c.state === 'out' ? 'lost' : c.state === 'won' ? 'done' : c.state === 'live' ? 'now' : '') : ''} />)}</div>)}
      </div>
      <div className="fxp-cside">
        {c.last && <div className="fxp-cline"><span className="fxp-clab">Zuletzt</span><ClubLink id={c.last.oppId}>{c.last.opp}</ClubLink><em className={`fxp-res r-${c.last.res}`}>{c.last.score}</em></div>}
        {c.next && <div className="fxp-cline"><span className="fxp-clab">Nächstes</span><ClubLink id={c.next.oppId}>{c.next.opp}</ClubLink><em className="fxp-res">{c.next.home ? 'Heim' : 'Ausw.'}</em></div>}
        {!c.last && !c.next && <div className="fxp-cline none">{c.state === 'wait' ? 'Auslosung steht noch aus' : ''}</div>}
      </div>
    </div>
  );
}
