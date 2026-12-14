// =============================================================================
// Bausteine des Spielberichts „Stadionfoto“ (Variante 9, Wunsch Pascal 12/2026):
// Torkarten mit Pressefoto (schwarzweiß, weil die Trikotfarben auf den Fotos fest
// sind), Ereignisliste ohne gespeicherten Ticker (fremde/ältere Spiele) im Stil
// der Textmodus-Liste, Torschützen je Seite.
// =============================================================================
import { useState, type ReactNode } from 'react';
import ClubCrest from '../../../components/ClubCrest';
import Icon from '../../../components/Icon';
import SubIcon from '../../../components/SubIcon';
import MatchBall from '../../../components/match/MatchBall';
import { PlayerLink } from '../../../components/playerMenu/PlayerLink';
import { goalPhoto, pressPhoto, type GoalPhotoKind, type PressMotif } from '../../../data/pressPhotos';
import type { MatchEventExt } from '../../../engine/match/types';
import type { Game } from '../../../game/state';
import type { Club, Match } from '../../../types';
import { useWheelX } from '../../../ui/useWheelX';

const GOAL_TYPES = new Set(['goal', 'own_goal', 'penalty_goal']);
export const goalsOf = (m: Match) => (m.events as MatchEventExt[]).filter((e) => GOAL_TYPES.has(e.type));

export const minLabel = (e: MatchEventExt) => (e.stoppage ? `${e.minute}'+${e.stoppage}` : `${e.minute}'`);

/** Torschützen einer Seite für die Bauchbinde („Geenen 77' · Rocha 85' (E)“). */
export function scorerText(g: Game, m: Match, clubId: string): string {
  return goalsOf(m).filter((e) => e.clubId === clubId).map((e) => {
    const p = e.playerId ? g.players[e.playerId] ?? g.youthPlayers?.[e.playerId] : null;
    const tag = e.type === 'penalty_goal' ? ' (E)' : e.type === 'own_goal' ? ' (ET)' : '';
    return `${p?.lastName ?? '?'} ${minLabel(e)}${tag}`;
  }).join(' · ');
}

/** Motive je Torart: Elfmeter → Torwart, Kopfball → Kopfball, Eigentor → Zweikampf, sonst Schuss/Jubel. */
/** Torfoto-Arten je Tor (eigene Torfotos je Epoche); Feldtore ohne erkannte Art nehmen Abstauber/Konter/Distanz gemischt. */
function goalKinds(e: MatchEventExt): GoalPhotoKind[] {
  if (e.type === 'penalty_goal') return ['penalty'];
  if (e.type === 'own_goal') return ['owngoal'];
  const how = e.how ?? (/kopf/i.test(e.commentary ?? '') ? 'header' : undefined);
  if (how === 'shot' || !how) return ['tapin', 'counter', 'longshot'];
  return [how];
}

/** Ersatz, falls für eine Epoche keine Torfotos vorliegen: allgemeine Pressefotos nach Torart. */
function motifsFor(e: MatchEventExt): PressMotif[] {
  if (e.type === 'penalty_goal') return ['torwart'];
  if (e.type === 'own_goal') return ['zweikampf'];
  if (e.how === 'header' || /kopf/i.test(e.commentary ?? '')) return ['kopfball'];
  return ['torschuss', 'torjubel'];
}

const HOW_TEXT: Record<string, string> = { header: 'Kopfball', longshot: 'Distanzschuss', freekick: 'Freistoß', tapin: 'Abstauber', counter: 'Konter', shot: 'Torschuss' };

function howText(g: Game, e: MatchEventExt): string {
  if (e.type === 'penalty_goal') return 'Elfmeter';
  if (e.type === 'own_goal') return 'Eigentor';
  const a = e.secondaryPlayerId ? g.players[e.secondaryPlayerId] ?? g.youthPlayers?.[e.secondaryPlayerId] : null;
  const how = HOW_TEXT[e.how ?? (/kopf/i.test(e.commentary ?? '') ? 'header' : 'shot')];
  if (a) return how === 'Torschuss' ? `Vorlage ${a.lastName}` : `${how}, Vorlage ${a.lastName}`;
  return how;
}

/** Torkarten: je Tor ein Foto (fest je Spiel und Tor, keine doppelten Fotos in einem Bericht). */
export function GoalCards({ g, m, year, clubs, shots }: { g: Game; m: Match; year: number; clubs: Record<string, Club | undefined>; shots: [number, number] }) {
  const goals = goalsOf(m);
  // Mehr als drei Tore: Leiste blättert seitwärts, auch mit dem Mausrad (Wunsch Pascal 8.12.2026)
  const wheelRef = useWheelX<HTMLDivElement>(goals.length > 3);
  if (!goals.length) {
    // Trikots in den Farben des eigenen Vereins, sonst der Heimelf (data/pressPhotoKits.ts)
    const own = clubs[g.managedClubId] ?? clubs[m.homeClubId];
    const pic = pressPhoto(year, ['abpfiff'], `${m.id}|nil`, own?.colors) ?? pressPhoto(year, ['abpfiff'], `${m.id}|nil`);
    return (
      <div className="mrs-gcs"><div className="mrs-gc nil">
        <div className="mrs-gc-ph" style={pic ? { backgroundImage: `url(${pic})` } : undefined}><b>0:0</b></div>
        <div className="mrs-gc-tx"><div><div className="mrs-gc-w">Keine Tore</div>
          <div className="mrs-gc-h">{shots[0] + shots[1]} Torschüsse, keiner fand den Weg ins Netz.</div></div></div>
      </div></div>
    );
  }
  const used = new Set<string>();
  const cards = goals.map((e) => {
    // Erst Fotos mit Trikots in den Farben des Torschützen-Vereins (Wunsch Pascal 14.12.2026), dann beliebige.
    const colors = clubs[e.clubId]?.colors;
    let pic: string | null = null;
    for (const c of colors ? [colors, null] : [null]) {
      for (let k = 0; k < 6; k++) {
        const seed = `${m.id}|${e.id}|${k}`;
        pic = goalPhoto(year, goalKinds(e), seed, c) ?? pressPhoto(year, motifsFor(e), seed, c) ?? pressPhoto(year, ['torjubel'], seed, c);
        if (!pic || !used.has(pic)) break;
      }
      if (pic && !used.has(pic)) break;
    }
    if (pic) used.add(pic);
    return { e, pic };
  });
  return (
    <div ref={wheelRef} className={`mrs-gcs ${cards.length > 3 ? 'many' : ''}`} >
      {cards.map(({ e, pic }) => {
        const club = clubs[e.clubId];
        const p = e.playerId ? g.players[e.playerId] ?? g.youthPlayers?.[e.playerId] : null;
        return (
          <div key={e.id} className={`mrs-gc ${e.clubId === g.managedClubId ? 'mine' : ''}`}>
            <div className="mrs-gc-ph" style={pic ? { backgroundImage: `url(${pic})` } : undefined}>
              <b>{minLabel(e)}</b>{e.scoreAfter && <em>{e.scoreAfter.home}:{e.scoreAfter.away}</em>}
            </div>
            <div className="mrs-gc-tx">
              {club && <ClubCrest club={club} size={26} />}
              <div><div className="mrs-gc-w"><PlayerLink id={e.playerId}>{p ? p.lastName : 'Unbekannt'}</PlayerLink></div>
                <div className="mrs-gc-h">{howText(g, e)}</div></div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

type Filter = 'alles' | 'highlights' | 'tore' | 'wechsel' | 'karten';
const FILTERS: [Filter, string][] = [['alles', 'Alles'], ['highlights', 'Highlights'], ['tore', 'Tore'], ['wechsel', 'Wechsel'], ['karten', 'Karten']];
const CARD_T = new Set(['yellow_card', 'yellow_red_card', 'red_card']);
const PHASE_T = new Set(['half_time', 'extra_time_start', 'shootout_start', 'shootout_end']);
const SHOWN = new Set([...GOAL_TYPES, ...CARD_T, ...PHASE_T, 'penalty_missed', 'penalty_saved', 'substitution', 'injury', 'chance', 'shootout_goal', 'shootout_miss']);

function keep(e: MatchEventExt, f: Filter): boolean {
  if (f === 'alles') return true;
  if (f === 'tore') return GOAL_TYPES.has(e.type);
  if (f === 'wechsel') return e.type === 'substitution';
  if (f === 'karten') return CARD_T.has(e.type);
  return e.type !== 'chance' || !!e.big;
}

/** Ereignisliste aus den Spielereignissen (ohne gespeicherten Ticker), gleiche Optik wie die Textmodus-Liste. */
export function EventFeed({ m, clubs, mySide, head }: { m: Match; clubs: Record<string, Club | undefined>; mySide: string; head?: ReactNode }) {
  const [f, setF] = useState<Filter>('alles');
  const list = (m.events as MatchEventExt[]).filter((e) => SHOWN.has(e.type) && keep(e, f)).slice().reverse();
  return (
    <div className="ms-panel tm-ticker">
      <div className="tm-tabs" role="tablist">
        {FILTERS.map(([id, l]) => <button key={id} role="tab" aria-selected={f === id} className={f === id ? 'on' : ''} onClick={() => setF(id)}>{l}</button>)}
        {head}
      </div>
      <div className="tm-tk-body">
        {list.map((e) => {
          const goal = GOAL_TYPES.has(e.type);
          const club = clubs[e.clubId];
          const side = e.clubId === m.homeClubId ? 'home' : 'away';
          return (
            <div key={e.id} className={`tm-tk-row ${goal ? 'goal' : ''} ${PHASE_T.has(e.type) ? 'phase' : ''} ${side === mySide ? 'own' : 'opp'}`}>
              <span className="tm-tk-min">{e.type === 'half_time' ? 'HZ' : minLabel(e)}</span>
              <span className="tm-tk-ico">
                {goal ? <MatchBall size={28} className="tk" /> : CARD_T.has(e.type) ? <i className={`ms-card ${e.type === 'yellow_card' ? 'y' : 'r'}`} />
                  : e.type === 'substitution' ? <SubIcon size={24} /> : e.type === 'injury' ? <Icon name="injury" size={24} />
                  : PHASE_T.has(e.type) ? <Icon name="whistle" size={24} /> : null}
              </span>
              <span className="tm-tk-crest">{club && !PHASE_T.has(e.type) && <ClubCrest club={club} size={32} />}</span>
              <div className="tm-tk-txt"><div className={`tm-tk-line ${goal ? 'k-goal' : ''}`}>{e.commentary}</div></div>
            </div>
          );
        })}
        {!list.length && <div className="tm-ev-empty">Keine Ereignisse in dieser Auswahl.</div>}
      </div>
    </div>
  );
}
