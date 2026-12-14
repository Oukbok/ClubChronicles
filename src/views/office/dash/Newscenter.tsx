// =============================================================================
// ZENTRALE – Newscenter (Mitte): Nachrichtenliste gruppiert nach Heute/Gestern/
// Diese Woche/Älter, Lesebereich der gewählten Nachricht mit Entscheidungen
// (EventChoices), Sprungzielen und Gesicht des betroffenen Spielers.
// Daten: g.messages (engine/messages.ts) – dieselben wie Zentrale › Nachrichten.
// =============================================================================
import { LinkedText } from '../../../ui/LinkedText';
import { ovSpan, spanText } from '../../../game/knowledge';
import { PlayerMorale } from '../../../components/status';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { openContractScreen } from '../../../screens/contract/contractOpen';
import { JUMP_DECISION_EVENT, oldestPendingDecision } from '../../../engine/messages';
import PlayerAvatar, { preloadFace } from '../../../components/PlayerAvatar';
import { preloadImage } from '../../../ui/imagePreload';
import { CATEGORY_META, unreadCount } from '../../../engine/messages';
import type { Game } from '../../../game/state';
import type { Screen } from '../../../shell/navigation';
import type { InboxMessage } from '../../../types';
import { WD_FULL, vColor } from '../../../ui/format';
import { EventChoices, hasEventChoices } from '../EventChoices';
import { msgLinks, type MsgLink } from './msgLinks';
import { presetSubTab } from '../../../ui/SubTabs';
import { useClubProfile } from '../../../components/club/ClubLink';
import { msgGroup, msgPlayer, msgPlayers, ownGames, type MsgGroup } from './data';
import PosBadge from '../../../components/PosBadge';
import { InboxFilterBar, matchesFilter, needsDecision, type InboxFilter } from '../inboxFilter';
import { hashStr, messagePoses, pressPhotoFor } from '../../../data/pressPhotos';
import { newsPhotoFor } from '../../../data/newsPhotos';
import { messagePlayerPhoto } from '../../../game/playerPhotos';
import { personOf } from '../../../game/person';
import { t as tt } from '../../../i18n';
import { useListArrowKeys } from '../../../ui/listArrowKeys';


/** Rahmen des Newscenters je Jahrzehnt (Wunsch Pascal 12/2026, Variante A): bis 1979 die Akte,
 *  dann Röhrengerät, grauer Monitor, Laptop, Flachbildschirm, Tablet. Bilder images/dossier/frames/,
 *  Bilder ganz in Originalproportion; Lage der Bildschirmfläche und Raster in styles/31-dossier.css
 *  (`.dz-news-slot[data-frame]`, Werte aus scripts/newscenter-frames.py). */
export function newsFrame(iso: string): string | undefined {
  const y = +iso.slice(0, 4);
  return y < 1980 ? undefined : String(Math.min(2020, Math.floor(y / 10) * 10));
}

const dmy = (iso: string) => `${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(0, 4)}`;
const wd = (iso: string) => WD_FULL[new Date(iso.slice(0, 10) + 'T00:00:00Z').getUTCDay()];

export function Newscenter({ g, onGoto, onWatch, onChange, openPlayer }: {
  g: Game; onGoto: (s: Screen) => void; onWatch: (id: string) => void; onChange: () => void; openPlayer: (id: string) => void;
}) {
  const msgs = personOf(g).messages ?? [];
  const [filter, setFilter] = useState<InboxFilter>('all');
  const today = g.calendar.currentDate;
  const [selId, setSelId] = useState<string | null>(() => startSelection(g, msgs));
  const list = msgs.filter((m) => matchesFilter(m, filter));
  const sel = (selId && msgs.find((m) => m.id === selId)) || list[0] || null;
  // Wunsch Pascal 12/2026: nach jedem neuen Tag ist die oberste Nachricht (im gewählten Filter)
  // gewählt; eine andere Wahl des Spielers gilt bis zum nächsten Tag, auch nach Seitenwechsel.
  const dayRef = useRef(today);
  useEffect(() => {
    if (dayRef.current === today) return;
    dayRef.current = today;
    setSelId(list[0]?.id ?? null);
  }, [today]);
  useEffect(() => { if (sel) lastPick.set(g, { day: today, id: sel.id }); }, [g, sel?.id, today]);
  const unread = unreadCount(msgs);
  // Nachbarn der gewählten Nachricht vorladen (Foto + Gesichter): Durchklicken ohne Nachladen.
  const selIdx = sel ? list.indexOf(sel) : -1;
  useEffect(() => {
    if (selIdx < 0) return;
    const t = setTimeout(() => { for (const d of [1, -1, 2, 3]) preloadReader(g, list[selIdx + d]); }, 60);
    return () => clearTimeout(t);
  }, [g, sel?.id, filter]);

  // Roter Brief „Nachrichten“ (GameShell): zur ältesten Nachricht springen, die eine Entscheidung verlangt.
  useEffect(() => {
    const jump = () => {
      const m = oldestPendingDecision(personOf(g).messages ?? []);
      if (!m) return;
      setFilter('all'); setSelId(m.id);
      if (!m.read) { m.read = true; onChange(); }
      requestAnimationFrame(() => document.getElementById(`dz-msg-${m.id}`)?.scrollIntoView({ block: 'center' }));
    };
    jump();
    window.addEventListener(JUMP_DECISION_EVENT, jump);
    return () => window.removeEventListener(JUMP_DECISION_EVENT, jump);
  }, [g]);

  // Wunsch Pascal 12/2026: jede gewählte Nachricht gilt sofort als gelesen – auch die automatisch
  // gewählte beim Öffnen der Zentrale oder nach Filterwechsel. Layout-Effekt: der Zähler
  // „ungelesen“ stimmt schon im ersten sichtbaren Bild. „Als ungelesen“ bleibt bestehen,
  // solange dieselbe Nachricht gewählt ist (Effekt hängt nur an der Auswahl).
  useLayoutEffect(() => {
    if (sel && !sel.read) { sel.read = true; onChange(); }
  }, [sel?.id]);

  const open = (m: InboxMessage) => { setSelId(m.id); if (!m.read) { m.read = true; onChange(); } };
  const allRead = () => { msgs.forEach((m) => (m.read = true)); onChange(); };
  const markUnread = () => { if (sel && sel.read) { sel.read = false; onChange(); } };
  // Wunsch Pascal 14.12.2026: Pfeil hoch/runter blättert durch die Liste (gewählt = gelesen, Liste scrollt mit).
  useListArrowKeys(list.map((m) => m.id), sel?.id, (id) => { const m = list.find((x) => x.id === id); if (m) open(m); },
    (id) => document.getElementById(`dz-msg-${id}`));

  // Wunsch Pascal: keine angeschnittene Zeile unten – Höhe der Liste = Kopf + ganze Zeilen,
  // beim Scrollen rasten die Zeilen ein (scroll-snap, CSS .dz-nlist-in).
  const listRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const [fitH, setFitH] = useState(0);
  useLayoutEffect(() => {
    const outer = listRef.current, inner = innerRef.current;
    if (!outer || !inner) return;
    const fit = () => {
      const cs = getComputedStyle(outer);
      const avail = outer.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
      const head = inner.querySelector('thead')?.getBoundingClientRect().height ?? 0;
      const trs = inner.querySelectorAll('tbody tr');
      const row = trs[1]?.getBoundingClientRect().height ?? trs[0]?.getBoundingClientRect().height ?? 0;
      const scale = outer.getBoundingClientRect().height / (outer.offsetHeight || 1); // UI-Skalierung herausrechnen
      if (!row || !avail) return;
      // Zeilen einzeln aufaddieren: Gruppenanfänge sind etwas höher (Trennlinie), sonst ragt unten
      // eine halbe Zeile ins Bild (Wunsch Pascal 12/2026)
      const max = avail * scale + 0.5;
      let used = head, n = 0;
      for (const tr of trs) {
        const rh = tr.getBoundingClientRect().height;
        if (used + rh > max) break;
        used += rh; n++;
      }
      if (n === trs.length) used += Math.floor((max - used) / row) * row;
      const h = Math.max(used, head + (trs[0]?.getBoundingClientRect().height ?? row)) / scale;
      setFitH((o) => (Math.abs(o - h) > 0.5 ? h : o));
      inner.style.scrollPaddingTop = `${head / scale}px`;
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(outer);
    return () => ro.disconnect();
  }, [list.length > 0]);

  let lastGroup: MsgGroup | null = null;
  const frame = newsFrame(today);
  return (
    <div className="dz-news-slot" data-frame={frame}>
    <section className="dz-news" data-frame={frame}>
      <div className="dz-nh">
        <span className="dz-nh-title">Newscenter</span>
        <span className="dz-nh-count">{unread > 0 ? `${unread} ungelesen` : 'Alles gelesen'}</span>
        <span className="dz-nh-act">
          <button className="b3" onClick={allRead} disabled={unread === 0} title="Alle Nachrichten als gelesen markieren">Alle gelesen</button>
          <button className="b3" onClick={markUnread} disabled={!sel?.read} title="Gewählte Nachricht wieder als ungelesen markieren">Als ungelesen</button>
        </span>
      </div>
      <InboxFilterBar msgs={msgs} value={filter} onChange={setFilter} />

      <div className="dz-nbody">
        <div className="dz-nlist" ref={listRef}>
          <div className="dz-nlist-in" ref={innerRef} style={fitH ? { height: fitH } : undefined}>
          <table className="dtable rl-sm dz-ntable">
            <thead><tr><th className="dz-ncol-grp">Eingang</th><th>Thema</th><th className="dz-ncol-date">Datum</th><th className="dz-ncol-cat">Kategorie</th></tr></thead>
            <tbody>
              {list.length === 0 && <tr><td colSpan={4} className="dz-dim" style={{ textAlign: 'center' }}>Keine Nachrichten.</td></tr>}
              {list.map((m) => {
                const grp = msgGroup(m, today);
                const head = grp !== lastGroup;
                lastGroup = grp;
                return (
                  <tr key={m.id} id={`dz-msg-${m.id}`} className={`dz-msg ${m.read ? '' : 'unread'} ${sel?.id === m.id ? 'me' : ''} ${head ? 'grp-start' : ''}`}
                    data-player={msgPlayer(g, m) ? '1' : '0'} data-nolink onClick={() => open(m)}>
                    <td className="dz-ncol-grp">{head ? grp : ''}</td>
                    <td className="dz-nsubj">{needsDecision(m) && <i className="dz-act lead" title="Entscheidung nötig">Entscheidung</i>}<span>{m.subject}</span></td>
                    <td className="dz-ncol-date">{dmy(m.date)}</td>
                    <td className="dz-ncol-cat">{CATEGORY_META[m.category]?.label ?? m.category}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          </div>
        </div>
        <Reader g={g} m={sel} onGoto={onGoto} onWatch={onWatch} onChange={onChange} openPlayer={openPlayer} />
      </div>

      <div className="dz-nfoot">
        <span className="dz-dim">{list.length} von {msgs.length} Nachrichten · es bleiben die letzten 80 erhalten.</span>
      </div>
    </section>
    </div>
  );
}

/**
 * Foto im Lesebereich: eigenes Spielerfoto aus dem Datensatz (passende Pose → allgemein) vor dem
 * generischen Pressefoto; bei offener Entscheidung keins (Text und Wahl sollen ohne Scrollen passen).
 * Auch fürs Vorladen (`preloadReader`, shell/warmImages.ts).
 */
export function readerPhoto(g: Game, m: InboxMessage, game?: ReturnType<typeof ownGames>[number]): { own: { src: string; pid: string } | null; photo: string | null } {
  const deciding = !!m.choices?.length && !!m.eventRef && !m.eventRef.resolved && !m.resultText;
  if (deciding) return { own: null, photo: null };
  const res = game ?? (m.category === 'match' && m.relatedId ? ownGames(g).find((x) => x.matchId === m.relatedId) : undefined);
  const won = !!res && res.gf != null && res.ga != null && res.gf > res.ga;
  const own = messagePlayerPhoto(g, m, (keeper) => messagePoses(m, { won, keeper }));
  if (own) return { own, photo: own.src };
  // Spielgeschehen, Verletzungen und Wechsel zeigen Pressefotos; alles andere das Bild des Absenders
  // (Geschäftsstelle, Arzt, Scouting … – Gerät und Büro je Jahrzehnt), sonst Pressefoto, sonst Posteingang.
  // Vorstand: Pressefoto und Vorstandszimmer wechseln sich ab.
  const pressFirst = ['match', 'cup', 'injury', 'transfer', 'contract'].includes(m.category)
    || (m.category === 'board' && hashStr(m.id) % 2 === 0);
  // Trikots passend zum eigenen Verein (Wunsch Pascal 14.12.2026: kein lila Trikot bei Frankfurt Rot).
  const colors = g.clubs[g.managedClubId]?.colors;
  const photo = pressFirst
    ? pressPhotoFor(m, { won, colors }) ?? newsPhotoFor(m)
    : newsPhotoFor(m) ?? pressPhotoFor(m, { won, colors }) ?? newsPhotoFor(m, { fallbackInbox: true });
  return { own, photo };
}

/** Höchstzahl Gesichter unter einer Nachricht (z. B. alle abgestellten Nationalspieler). */
const READER_FACES = 12;

/** Bilder einer Nachricht vorab laden und dekodieren (Foto + Gesichter), damit der Lesebereich ohne Nachladen wechselt. */
export function preloadReader(g: Game, m: InboxMessage | null | undefined): Promise<unknown> {
  if (!m) return Promise.resolve();
  const faces = msgPlayers(g, m, READER_FACES);
  return Promise.all([preloadImage(readerPhoto(g, m).photo), ...faces.map((f) => preloadFace(f))]);
}

/** Zuletzt gewählte Nachricht je Spiel und Tag (überlebt Seitenwechsel, nicht den nächsten Tag). */
const lastPick = new WeakMap<Game, { day: string; id: string }>();

/** Auswahl beim Öffnen der Zentrale: am selben Tag die Wahl des Spielers, an einem neuen Tag die
 *  oberste Nachricht, direkt nach dem Laden wie `initialMessage`. */
function startSelection(g: Game, msgs: InboxMessage[]): string | null {
  const p = lastPick.get(g);
  if (!p) return initialMessage(msgs)?.id ?? null;
  if (p.day === g.calendar.currentDate && msgs.some((m) => m.id === p.id)) return p.id;
  return msgs[0]?.id ?? null;
}

/** Nachricht, die die Zentrale nach dem Laden zeigt (Startwahl von `Newscenter` ohne frühere Wahl). */
export const initialMessage = (msgs: InboxMessage[]) => oldestPendingDecision(msgs) ?? msgs.find((m) => !m.read) ?? msgs[0];

function Reader({ g, m, onGoto, onWatch, onChange, openPlayer }: {
  g: Game; m: InboxMessage | null; onGoto: (s: Screen) => void; onWatch: (id: string) => void; onChange: () => void; openPlayer: (id: string) => void;
}) {
  const clubApi = useClubProfile();
  if (!m) return <div className="dz-read dz-read-empty">Wähle links eine Nachricht aus.</div>;
  const faces = msgPlayers(g, m, READER_FACES);
  const p = faces[0] ?? null;
  // Namen im Text als Links (Wunsch Pascal): volle Namen überall, Nachnamen der Spieler der Nachricht und des eigenen Kaders.
  const people = [...faces, ...(g.clubs[g.managedClubId]?.playerIds ?? []).map((id) => g.players[id]).filter(Boolean)];
  const game = !p && m.relatedId ? ownGames(g).find((x) => x.matchId === m.relatedId) : undefined;
  const matchId = game ? m.relatedId! : null;
  // Sprungknöpfe nach Inhalt der Nachricht (dash/msgLinks.ts) – nie auf eine leere Seite.
  const links = msgLinks(g, m, faces).filter((l) => !l.club || clubApi?.canOpen(l.club));
  const go = (l: MsgLink) => {
    if (l.club) { clubApi?.open(l.club); return; }
    if (l.player) { openPlayer(l.player); return; }
    if (l.tab) presetSubTab(l.tab[0], l.tab[1]);
    if (l.screen) onGoto(l.screen);
  };
  const { own, photo } = readerPhoto(g, m, game);
  return (
    <article className="dz-read" key={m.id}>
      <div className="dz-rdate"><span>{wd(m.date)}</span> {dmy(m.date)}</div>
      <h3 className="dz-rsubj"><LinkedText g={g} text={m.subject} people={people} /></h3>
      <div className="dz-rmeta">{tt('Von')} <LinkedText g={g} text={m.from} /> · {CATEGORY_META[m.category]?.label}{m.actionRequired && !m.eventRef?.resolved && !m.resultText ? ' · Entscheidung nötig' : ''}</div>
      <div className="dz-rtext">
        {m.shortText && m.shortText !== m.bodyText && <p className="dz-rlead"><LinkedText g={g} text={m.shortText} people={people} /></p>}
        {photo && <img className={`dz-rphoto${own ? ' own' : ''}`} src={photo} alt={own ? (g.players[own.pid] ?? g.youthPlayers[own.pid])?.fullName ?? '' : ''} decoding="async" draggable={false} />}
        <p className="dz-rbody"><LinkedText g={g} text={m.bodyText} people={people} /></p>
        {/* Gesichter hängen unten an der Nachricht (Wunsch Pascal): im Lesefluss, scrollen mit, nie über dem Text. */}
        {faces.length > 0 && (
          <div className={`dz-rfaces n${Math.min(faces.length, 4)}`}>
            {faces.map((f) => {
              const fx = m.moraleFx?.find((x) => x.pid === f.id);
              return (
                <button key={f.id} className="dz-rface" onClick={() => openPlayer(f.id)} title={`${f.fullName} – Spielerprofil öffnen`}>
                  <PlayerAvatar key={f.id} player={f} club={g.clubs[f.clubId]} size={faces.length > 2 ? 84 : 100} priority />
                  <span className="dz-rface-name">{f.fullName}</span>
                  <span className="dz-rface-sub"><PosBadge p={f} single /><span>{f.age} J. · Stärke {spanText(ovSpan(f, g))}</span></span>
                  {f.clubId === g.managedClubId && !f.isYouth && (
                    <span className="dz-rface-mor">Moral <PlayerMorale p={f} size={16} showValue />
                      {fx && <span className={`dz-rface-fx ${fx.d > 0 ? 'pos' : fx.d < 0 ? 'neg' : ''}`}>{fx.d > 0 ? '+' : ''}{fx.d}</span>}
                    </span>
                  )}
                  {fx && <span className="dz-rface-w">{fx.w}</span>}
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
          {matchId && <button className="b3" onClick={() => onWatch(matchId)}>Spielbericht</button>}
          {p && faces.length === 1 && <button className="b3" onClick={() => openPlayer(p.id)}>Spielerprofil</button>}
          {p && m.category === 'contract' && p.clubId === g.managedClubId && !p.isYouth && g.players[p.id] && (
            <button className="b3" onClick={() => openContractScreen({ kind: 'renew', pid: p.id })}>Neuen Vertrag verhandeln</button>
          )}
          {links.map((l) => <button key={l.label} className="b3" title={l.title} onClick={() => go(l)}>{l.label}</button>)}
        </div>
      </div>
    </article>
  );
}
