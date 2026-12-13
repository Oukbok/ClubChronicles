// Kopf links im Spielerprofil (Vorbild EA Fussball Manager): Rückennummer + Name groß, Verein,
// Wappen links oben, freigestellter Kopf schräg rechts unten davor (ohne Kasten), daneben Steckbrief – Stärke, Potenzial (Scout-Spanne), Nation,
// Tabelle der sechs besten Positionen (Eignung), Fuß, Spielertyp, Charakter (Einschätzung).
import ProfileMarks from './ProfileMarks';
import { NatFlag, NatLink } from '../competition/CountryFlag';
import type { Player, Club, Position } from '../../types';
import PlayerAvatar from '../PlayerAvatar';
import ClubCrest from '../ClubCrest';
import { ClubLink, useClubProfile } from '../club/ClubLink';
import { ScoutStarBar } from '../../views/shared';
import { personaOf, personaTopTraits, TRAIT_LABEL } from '../../engine/persona';
import { isCampGuess, ovSpan, personaKnown, suitSpan } from '../../game/knowledge';
import { EstValue } from '../EstValue';
import { POSITION_NAMES_DE } from '../../engine/positions';
import { RestTip } from '../../ui/RestTip';
import { PROFILE_TIP, TRAIT_TIP } from '../../data/profileTips';
import { famSpan } from '../../game/knowledge';
import { famView } from './famView';
import { playerTypeLabel } from './shared';
import { nationName } from './profileData';
import { worldClubInfo } from '../../game/worldPool';

/** Fuß: starker Fuß zuerst, z. B. „Rechts · links schwach“ (Fußstärken gibt es nicht als Zahl). */
export function footText(p: Player): { strong: string; weak: string } {
  if (p.preferredFoot === 'both') return { strong: 'Beidfüßig', weak: '' };
  return p.preferredFoot === 'left'
    ? { strong: 'Links', weak: 'rechts schwach' }
    : { strong: 'Rechts', weak: 'links schwach' };
}

/** Plätze für die besten Positionen im Kopf; der fünfte gehört der gewählten Position. */
const HEAD_TOP = 4;

export default function ProfileHead({ p, club, tag, best, sel, onSelect }: {
  p: Player; club?: Club; tag?: string;
  best: { pos: Position; value: number }[];
  sel: Position; onSelect: (pos: Position) => void;
}) {
  const g = useClubProfile()?.game;
  const mine = !!g && p.clubId === g.managedClubId;
  // Wie der Reiter „Charakter“: ist der Spieler dort mindestens grob bekannt, kennt man auch seinen Typ.
  const known = mine || personaKnown(g, p);
  // Charakter als Marken (Wunsch Pascal 12/2026, orange): die prägenden Antriebe, stärkster zuerst.
  // Jede Marke hat ihre eigene Erklärung (TRAIT_TIP); die Zeile selbst erklärt „Charakter“ allgemein.
  const charTraits = g && known ? personaTopTraits(personaOf(p)) : null;
  const character = charTraits
    ? <span className="char-chips">{charTraits.length
      ? charTraits.map((t) => <RestTip key={t} as="span" className="char-chip" tip={TRAIT_TIP[t]}>{TRAIT_LABEL[t]}</RestTip>)
      : <RestTip as="span" className="char-chip neutral" tip={TRAIT_TIP.ausgeglichen}>Ausgeglichen</RestTip>}</span>
    : g ? 'noch unbekannt' : '—';
  const foot = footText(p);
  // Vier beste Positionen, fünfter Platz = gewählte Position, falls sie nicht darunter ist.
  const top = best.slice(0, HEAD_TOP);
  const slots = top.some((b) => b.pos === sel) ? top : [...top, { pos: sel, value: suitSpan(p, sel).mid }];
  return (
    <div className="pp2-id">
      <div className="pp2-title">
        <h2 className="pp2-name"><span className="pp2-nametext">{p.shirtNumber ? <span className="pp2-no">{p.shirtNumber}.</span> : null}{p.fullName}</span><ProfileMarks p={p} club={club} g={g} /></h2>
        <div className="pp2-club">
          {club ? <ClubLink id={club.id}>{club.name}</ClubLink>
            : p.clubId && g && worldClubInfo(g, p.clubId) ? <ClubLink id={p.clubId}>{worldClubInfo(g, p.clubId)!.name}</ClubLink> : isCampGuess(p) ? 'Jugendcamp' : 'Vereinslos'}
          {tag && <span className="pp-tag">{tag}</span>}
          {/* Spitzname: bürgerlicher Name daneben (engine/nickname.ts) */}
          {p.birthName && <span className="pp2-civil"><span>bürgerlich</span> <span translate="no">{p.birthName}</span></span>}
        </div>
      </div>
      <div className="pp2-idbody">
        <div className="pp2-portrait">
          {club && <div className="pp2-crest"><ClubCrest club={club} size={124} /></div>}
          <div className="pp2-face"><PlayerAvatar key={p.id} player={p} club={club} size={160} priority /></div>
        </div>
        <div className="pp2-facts">
          <div className="pp2-keyrow">
            <RestTip className="pp2-kv" tip={PROFILE_TIP.staerke}><span>Stärke</span><b className="pp2-big"><EstValue s={ovSpan(p)} color={false} /></b></RestTip>
            <RestTip className="pp2-kv" tip={PROFILE_TIP.potenzial}><span>Potenzial</span><b><ScoutStarBar p={p} g={g} size={22} /></b></RestTip>
            <div className="pp2-kv"><span>Alter</span><b>{p.age} Jahre</b></div>
            <div className="pp2-kv"><span>Nation</span><b><NatLink nat={p.nationality} name={nationName(p.nationality)} /></b></div>
          </div>
          {/* Positionen mit Eignungsbalken (Wunsch Pascal 12/2026): Kürzel und Stärke nebeneinander, darunter ein Balken
              in der Farbe der Vertrautheit (natürlich = dunkelgrün), Länge = Stärke auf der Position. Fünf Plätze, links
              beginnend: die vier besten Positionen, der fünfte bleibt frei für die gewählte Position, wenn sie nicht dazugehört.
              Gewählte Position dunkelblau. Bei fremden Spielern Spanne (heller Teil des Balkens = Unsicherheit). */}
          <div className="pp2-postable">
            <span className="pp2-posth">Position</span>
            {slots.map((b, i) => {
              const s = suitSpan(p, b.pos);
              return (
                <button key={b.pos} type="button" style={{ gridColumn: i + 2 }}
                  className={`pp2-poscell psk-${famView(famSpan(p, b.pos)).tier}${b.pos === sel ? ' on' : ''}${i === HEAD_TOP ? ' extra' : ''}`}
                  onClick={() => onSelect(b.pos)} aria-label={POSITION_NAMES_DE[b.pos]} title={POSITION_NAMES_DE[b.pos]}>
                  <span className="pp2-pos-code">{b.pos}</span>
                  <b className="pp2-pos-val"><EstValue s={s} color={false} /></b>
                  <i className="pp2-pos-bar">
                    {!s.exact && <em className="pp2-pos-rng" style={{ width: `${Math.max(0, Math.min(100, s.hi))}%` }} />}
                    <em className="pp2-pos-fill" style={{ width: `${Math.max(0, Math.min(100, s.exact ? s.mid : s.lo))}%` }} />
                  </i>
                </button>
              );
            })}
          </div>
          <div className="pp2-fl"><span>Fuß</span><b>{foot.strong}{foot.weak && <em> · {foot.weak}</em>}</b></div>
          <div className="pp2-fl"><span>Spielertyp</span><b>{playerTypeLabel(p, g ? Number(g.calendar.currentDate.slice(0, 4)) : undefined, known)}</b></div>
          {/* Kein eigener Teambonus-Eintrag mehr (Wunsch Pascal 6.12.2026): das Führungsspieler-Zeichen steht hervorgehoben
              hinter dem Namen (ProfileMarks/LeaderMark). So hat der Kopf für jeden Spieler dieselbe Höhe. */}
          <RestTip className="pp2-fl" tip={PROFILE_TIP.charakter}><span>Charakter</span><b className={charTraits ? 'pp2-fl-chips' : 'dim'}>{character}</b></RestTip>
        </div>
      </div>
    </div>
  );
}
