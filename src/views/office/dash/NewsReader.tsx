// =============================================================================
// ZENTRALE – Lesebereich des Newscenters (Wahl Pascal 17.12.2026, Mockup 04 „Stapel“):
// Absenderkopf mit Symbol, Betreff, Vorspann, Foto, Text, Spielerkarten, Entscheidung
// mit Frist und große Sprungknöpfe. Ein Stapel gleichartiger Meldungen zeigt eine
// Zeitleiste; ein Klick darauf öffnet die einzelne Meldung.
// =============================================================================
import { LinkedText } from '../../../ui/LinkedText';
import { ovSpan, spanText } from '../../../game/knowledge';
import { PlayerMorale } from '../../../components/status';
import { openContractScreen } from '../../../screens/contract/contractOpen';
import PlayerAvatar from '../../../components/PlayerAvatar';
import Icon from '../../../components/Icon';
import { CATEGORY_META } from '../../../engine/messages';
import type { Game } from '../../../game/state';
import type { Screen } from '../../../shell/navigation';
import type { InboxMessage, MessageCategory } from '../../../types';
import { WD_FULL } from '../../../ui/format';
import { EventChoices, hasEventChoices } from '../EventChoices';
import { msgLinks, type MsgLink } from './msgLinks';
import { presetSubTab } from '../../../ui/SubTabs';
import { useClubProfile } from '../../../components/club/ClubLink';
import { msgPlayers, ownGames } from './data';
import PosBadge from '../../../components/PosBadge';
import { bodyWithoutLead, impactOf, shortDay, stackEntry, type NewsRow } from './newsRows';
import { READER_FACES, readerPhoto } from './Newscenter';


/** Ruhiges Liniensymbol je Kategorie im Absenderkopf (keine Symbole in der Liste). */
const CAT_ICON: Record<MessageCategory, string> = {
  transfer: 'transfers', injury: 'medCross', match: 'matchball', board: 'politics', contract: 'contracts',
  training: 'training', media: 'megaphone', cup: 'trophy', milestone: 'star', general: 'mail',
};

const dmy = (iso: string) => `${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(0, 4)}`;
const wd = (iso: string) => WD_FULL[new Date(iso.slice(0, 10) + 'T00:00:00Z').getUTCDay()];

function SenderHead({ g, m, sub }: { g: Game; m: InboxMessage; sub?: string }) {
  const pending = m.actionRequired && !m.eventRef?.resolved && !m.resultText;
  return (
    <div className="dz-rsender">
      <span className="dz-rsico"><Icon name={CAT_ICON[m.category] ?? 'mail'} size={22} /></span>
      <span className="dz-rsname">
        <b><LinkedText g={g} text={m.from} /></b>
        <span>{sub ?? `${CATEGORY_META[m.category]?.label ?? ''}${pending ? ' · Entscheidung nötig' : ''}`}</span>
      </span>
      <span className="dz-rsdate"><span>{wd(m.date)}</span><b>{dmy(m.date)}</b></span>
    </div>
  );
}

export function NewsReader({ g, row, m, stackOpen, onGoto, onWatch, onChange, openPlayer, onPick }: {
  g: Game; row: NewsRow | null; m: InboxMessage | null; stackOpen: boolean; onGoto: (s: Screen) => void; onWatch: (id: string) => void;
  onChange: () => void; openPlayer: (id: string) => void; onPick: (id: string) => void;
}) {
  const clubApi = useClubProfile();
  if (!m) return <div className="dz-read dz-read-empty">Wähle links eine Nachricht aus.</div>;
  const go = (l: MsgLink) => {
    if (l.club) { clubApi?.open(l.club); return; }
    if (l.player) { openPlayer(l.player); return; }
    if (l.tab) presetSubTab(l.tab[0], l.tab[1]);
    if (l.screen) onGoto(l.screen);
  };
  const faces = msgPlayers(g, m, READER_FACES);
  const links = msgLinks(g, m, faces).filter((l) => !l.club || clubApi?.canOpen(l.club));

  // ---- Stapel: Zeitleiste aller gleichartigen Meldungen --------------------------------------
  if (row?.stack && stackOpen) {
    const same = row.msgs.every((x) => x.subject === row.msgs[0].subject);
    const oldest = row.msgs[row.msgs.length - 1];
    return (
      <article className="dz-read dz-read-stack" key={row.id}>
        <SenderHead g={g} m={m} sub={`${CATEGORY_META[m.category]?.label ?? ''} · ${row.msgs.length} Meldungen`} />
        <h3 className="dz-rsubj">{row.title}<span className="dz-rsubj-n">{row.msgs.length} Meldungen seit {dmy(oldest.date)}</span></h3>
        <div className="dz-rtext">
          <div className="dz-rtl">
            {row.msgs.map((x, i) => {
              const e = stackEntry(x, same);
              const fx = impactOf(x);
              return (
                <button key={x.id} type="button" className={`dz-rtl-i${i === 0 ? ' new' : ''}${x.read ? '' : ' unread'}`} onClick={() => onPick(x.id)}
                  title="Meldung öffnen">
                  <span className="dz-rtl-d">{shortDay(x.date, g.calendar.currentDate, true)}</span>
                  <i className="dz-rtl-p" />
                  <span className="dz-rtl-t">
                    {/* Auswirkung vorn, nie abgeschnitten (Wunsch Pascal 19.12.2026); der Text darf danach kürzen. */}
                    <span className="dz-rtl-h">
                      {fx.map((f) => (
                        <span key={f.label} className="dz-rtl-fx"><span>{f.label}</span><b className={f.tone ?? ''}>{f.value}</b></span>
                      ))}
                      <b><LinkedText g={g} text={e.title} /></b>
                    </span>
                    {e.sub && <span><LinkedText g={g} text={e.sub} /></span>}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
        <div className="dz-rfoot">
          <div className="dz-rlinks">
            {links.map((l) => <button key={l.label} className="b3 dz-rbtn" title={l.title} onClick={() => go(l)}>{l.label}</button>)}
          </div>
        </div>
      </article>
    );
  }

  // ---- Einzelne Meldung -------------------------------------------------------------------
  const p = faces[0] ?? null;
  // Namen im Text als Links (Wunsch Pascal): volle Namen überall, Nachnamen der Spieler der Nachricht und des eigenen Kaders.
  const people = [...faces, ...(g.clubs[g.managedClubId]?.playerIds ?? []).map((id) => g.players[id]).filter(Boolean)];
  const game = !p && m.relatedId ? ownGames(g).find((x) => x.matchId === m.relatedId) : undefined;
  const matchId = game ? m.relatedId! : null;
  const { own, photo } = readerPhoto(g, m, game);
  const lead = m.shortText && m.shortText !== m.bodyText ? m.shortText : '';
  const body = lead ? bodyWithoutLead(m) : m.bodyText;
  return (
    <article className="dz-read" key={m.id}>
      <SenderHead g={g} m={m} />
      <h3 className="dz-rsubj"><LinkedText g={g} text={m.subject} people={people} /></h3>
      <div className="dz-rtext">
        {lead && <p className="dz-rlead"><LinkedText g={g} text={lead} people={people} /></p>}
        {photo && <img className={`dz-rphoto${own ? ' own' : ''}`} src={photo} alt={own ? (g.players[own.pid] ?? g.youthPlayers[own.pid])?.fullName ?? '' : ''} decoding="async" draggable={false} />}
        {body && <p className="dz-rbody"><LinkedText g={g} text={body} people={people} /></p>}
        {/* Spieler als Karten im Lesefluss (Wahl 04): links bündig, umbrechend, nie über dem Text. */}
        {faces.length > 0 && (
          <div className="dz-rfaces">
            {faces.map((f) => {
              const fx = m.moraleFx?.find((x) => x.pid === f.id);
              return (
                <button key={f.id} className="dz-rface" onClick={() => openPlayer(f.id)} title={`${f.fullName} – Spielerprofil öffnen`}>
                  <PlayerAvatar key={f.id} player={f} club={g.clubs[f.clubId]} size={58} priority />
                  <span className="dz-rface-txt">
                    <span className="dz-rface-name">{f.fullName}</span>
                    <span className="dz-rface-sub"><PosBadge p={f} single /><span>{f.age} J. · Stärke {spanText(ovSpan(f, g))}</span></span>
                    {f.clubId === g.managedClubId && !f.isYouth && (
                      <span className="dz-rface-mor">Moral <PlayerMorale p={f} size={16} showValue />
                        {fx && <span className={`dz-rface-fx ${fx.d > 0 ? 'pos' : fx.d < 0 ? 'neg' : ''}`}>{fx.d > 0 ? '+' : ''}{fx.d}</span>}
                        {fx && <span className="dz-rface-w">{fx.w}</span>}
                      </span>
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>
      {/* Entscheidung außerhalb des Textscrollers: immer sichtbar, egal wie lang Text/Foto sind. */}
      {hasEventChoices(m) && <div className="dz-rdecide"><EventChoices g={g} msg={m} onDone={onChange} row /></div>}
      <div className="dz-rfoot">
        <div className="dz-rlinks">
          {row?.stack && <button className="b3 dz-rbtn" onClick={() => onPick(row.id)}>Alle {row.msgs.length} Meldungen</button>}
          {matchId && <button className="b3 dz-rbtn" onClick={() => onWatch(matchId)}>Spielbericht</button>}
          {p && faces.length === 1 && <button className="b3 dz-rbtn" onClick={() => openPlayer(p.id)}>Spielerprofil</button>}
          {p && m.category === 'contract' && p.clubId === g.managedClubId && !p.isYouth && g.players[p.id] && (
            <button className="b3 dz-rbtn wide" onClick={() => openContractScreen({ kind: 'renew', pid: p.id })}>Neuen Vertrag verhandeln</button>
          )}
          {links.map((l) => <button key={l.label} className="b3 dz-rbtn" title={l.title} onClick={() => go(l)}>{l.label}</button>)}
        </div>
      </div>
    </article>
  );
}
