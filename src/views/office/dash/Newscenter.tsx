// =============================================================================
// ZENTRALE – Newscenter (Mitte): Nachrichtenliste „Stapel“ (Wahl Pascal 17.12.2026, Mockup 04):
// oben „Wartet auf dich“ (offene Entscheidungen), darunter nach Heute/Gestern/Diese Woche/Älter,
// gleichartige Meldungen zu einer Zeile mit Anzahl gestapelt (dash/newsRows.ts). Lesebereich in
// dash/NewsReader.tsx.
// Daten: g.messages (engine/messages.ts) – dieselben wie Zentrale › Nachrichten.
// =============================================================================
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { JUMP_DECISION_EVENT, oldestPendingDecision } from '../../../engine/messages';
import { preloadFace } from '../../../components/PlayerAvatar';
import { preloadImage } from '../../../ui/imagePreload';
import { CATEGORY_META, unreadCount } from '../../../engine/messages';
import type { Game } from '../../../game/state';
import type { Screen } from '../../../shell/navigation';
import type { InboxMessage } from '../../../types';
import { msgGroup, msgPlayer, msgPlayers, ownGames, type MsgGroup } from './data';
import { InboxFilterBar, matchesFilter, type InboxFilter } from '../inboxFilter';
import { hashStr, messagePoses, pressPhotoFor } from '../../../data/pressPhotos';
import { isBadNews, newsPhotoFor } from '../../../data/newsPhotos';
import { messagePlayerPhoto } from '../../../game/playerPhotos';
import { personOf } from '../../../game/person';
import { buildNewsRows, shortDay, type NewsRow } from './newsRows';
import { NewsReader } from './NewsReader';
import { useListArrowKeys } from '../../../ui/listArrowKeys';


/** Rahmen des Newscenters je Jahrzehnt (Wunsch Pascal 12/2026, Variante A): bis 1979 die Akte,
 *  dann Röhrengerät, grauer Monitor, Laptop, Flachbildschirm, Tablet. Bilder images/dossier/frames/,
 *  Bilder ganz in Originalproportion; Lage der Bildschirmfläche und Raster in styles/31-dossier.css
 *  (`.dz-news-slot[data-frame]`, Werte aus scripts/newscenter-frames.py). */
export function newsFrame(iso: string): string | undefined {
  const y = +iso.slice(0, 4);
  return y < 1980 ? undefined : String(Math.min(2020, Math.floor(y / 10) * 10));
}


export function Newscenter({ g, onGoto, onWatch, onChange, openPlayer }: {
  g: Game; onGoto: (s: Screen) => void; onWatch: (id: string) => void; onChange: () => void; openPlayer: (id: string) => void;
}) {
  const msgs = personOf(g).messages ?? [];
  const [filter, setFilter] = useState<InboxFilter>('all');
  const today = g.calendar.currentDate;
  const [selId, setSelId] = useState<string | null>(() => startSelection(g, msgs));
  const list = msgs.filter((m) => matchesFilter(m, filter));
  // Wahl Pascal 17.12.2026 (Mockup 04): oben „Wartet auf dich“, darunter gleichartige Meldungen gestapelt.
  const { wait, rows } = buildNewsRows(list);
  const flat = [...wait, ...rows];
  // Auswahl: eine Nachricht (Stapel-Zeile markiert, Lesebereich zeigt die Meldung) oder ein ganzer
  // Stapel (`stack:…`, Lesebereich zeigt die Zeitleiste).
  let selRow = selId ? flat.find((r) => r.id === selId) ?? null : null;
  let sel: InboxMessage | null = selRow ? selRow.msgs[0] : (selId ? msgs.find((m) => m.id === selId) ?? null : null);
  if (sel && !selRow) selRow = flat.find((r) => r.msgs.includes(sel!)) ?? null;
  if (!sel && flat[0]) { selRow = flat[0]; sel = flat[0].msgs[0]; }
  const stackOpen = !!selRow?.stack && selRow.id === (selId ?? flat[0]?.id);
  const curId = selRow?.id ?? null;
  // Wunsch Pascal 12/2026: nach jedem neuen Tag ist die oberste Zeile (im gewählten Filter)
  // gewählt; eine andere Wahl des Spielers gilt bis zum nächsten Tag, auch nach Seitenwechsel.
  const dayRef = useRef(today);
  useEffect(() => {
    if (dayRef.current === today) return;
    dayRef.current = today;
    setSelId(flat[0]?.id ?? null);
  }, [today]);
  const pickId = stackOpen ? selRow!.id : sel?.id;
  useEffect(() => { if (pickId) lastPick.set(g, { day: today, id: pickId }); }, [g, pickId, today]);
  const unread = unreadCount(msgs);
  // Nachbarn der gewählten Zeile vorladen (Foto + Gesichter): Durchklicken ohne Nachladen.
  const selIdx = selRow ? flat.indexOf(selRow) : -1;
  useEffect(() => {
    if (selIdx < 0) return;
    const t = setTimeout(() => { for (const d of [1, -1, 2, 3]) preloadReader(g, flat[selIdx + d]?.msgs[0]); }, 60);
    return () => clearTimeout(t);
  }, [g, curId, filter]);

  // Roter Brief „Nachrichten“ (GameShell): zur ältesten Nachricht springen, die eine Entscheidung verlangt.
  useEffect(() => {
    const jump = () => {
      const m = oldestPendingDecision(personOf(g).messages ?? []);
      if (!m) return;
      setFilter('all'); setSelId(m.id);
      if (!m.read) { m.read = true; onChange(); }
      requestAnimationFrame(() => document.getElementById(rowDomId(m.id))?.scrollIntoView({ block: 'center' }));
    };
    jump();
    window.addEventListener(JUMP_DECISION_EVENT, jump);
    return () => window.removeEventListener(JUMP_DECISION_EVENT, jump);
  }, [g]);

  // Wunsch Pascal 12/2026: jede gewählte Nachricht gilt sofort als gelesen – auch die automatisch
  // gewählte beim Öffnen der Zentrale oder nach Filterwechsel; ein offener Stapel gilt als ganz gelesen.
  // Layout-Effekt: der Zähler „ungelesen“ stimmt schon im ersten sichtbaren Bild. „Als ungelesen“
  // bleibt bestehen, solange dieselbe Auswahl gilt (Effekt hängt nur an der Auswahl).
  useLayoutEffect(() => {
    const shown = stackOpen ? selRow!.msgs : sel ? [sel] : [];
    if (shown.some((m) => !m.read)) { shown.forEach((m) => (m.read = true)); onChange(); }
  }, [pickId]);

  const pick = (id: string) => setSelId(id);
  const allRead = () => { msgs.forEach((m) => (m.read = true)); onChange(); };
  const shownMsgs = stackOpen ? selRow!.msgs : sel ? [sel] : [];
  const markUnread = () => { if (shownMsgs.some((m) => m.read)) { shownMsgs.forEach((m) => (m.read = false)); onChange(); } };
  // Wunsch Pascal 14.12.2026: Pfeil hoch/runter blättert durch die Liste (gewählt = gelesen, Liste scrollt mit).
  useListArrowKeys(flat.map((r) => r.id), curId, pick, (id) => document.getElementById(rowDomId(id)));

  // Wunsch Pascal: keine angeschnittene Zeile unten – Höhe der Liste = ganze Zeilen,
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
      const trs = inner.querySelectorAll('tbody tr');
      const row = trs[trs.length - 1]?.getBoundingClientRect().height ?? 0;
      const scale = outer.getBoundingClientRect().height / (outer.offsetHeight || 1); // UI-Skalierung herausrechnen
      if (!row || !avail) return;
      // Zeilen einzeln aufaddieren (Überschriften und zweizeilige Zeilen sind unterschiedlich hoch),
      // sonst ragt unten eine halbe Zeile ins Bild (Wunsch Pascal 12/2026).
      const max = avail * scale + 0.5;
      let used = 0, n = 0;
      for (const tr of trs) {
        const rh = tr.getBoundingClientRect().height;
        if (used + rh > max) break;
        used += rh; n++;
      }
      if (n === trs.length) used += Math.floor((max - used) / row) * row;
      const h = Math.max(used, trs[0]?.getBoundingClientRect().height ?? row) / scale;
      setFitH((o) => (Math.abs(o - h) > 0.5 ? h : o));
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(outer);
    return () => ro.disconnect();
  }, [flat.length > 0]);

  let lastGroup: MsgGroup | null = null;
  const frame = newsFrame(today);
  const rowTr = (r: NewsRow) => {
    const m = r.msgs[0];
    const isUnread = r.msgs.some((x) => !x.read);
    const grp = msgGroup(m, today);
    const head = grp !== lastGroup;
    lastGroup = grp;
    return [
      head && <tr key={`g-${grp}`} className="dz-ngrp"><td colSpan={3}>{grp}</td></tr>,
      <tr key={r.id} id={rowDomId(r.id)} className={`dz-msg ${isUnread ? 'unread' : ''} ${r === selRow ? 'me' : ''} ${r.stack ? 'stack' : ''}`}
        data-player={msgPlayer(g, m) ? '1' : '0'} data-nolink onClick={() => pick(r.id)}>
        <td className="dz-nsubj"><i className="dz-ndot" /><span>{r.title}</span>{r.stack && <b className="dz-ncount" title={`${r.msgs.length} gleichartige Meldungen`}>{r.msgs.length}</b>}</td>
        <td className="dz-ncol-cat">{CATEGORY_META[m.category]?.label ?? m.category}</td>
        <td className="dz-ncol-date">{shortDay(m.date, today)}</td>
      </tr>,
    ];
  };
  return (
    <div className="dz-news-slot" data-frame={frame}>
    <section className="dz-news" data-frame={frame}>
      <div className="dz-nh">
        <span className="dz-nh-title">Newscenter</span>
        <span className="dz-nh-count">{unread > 0 ? `${unread} ungelesen` : 'Alles gelesen'}</span>
        <span className="dz-nh-act">
          <button className="b3" onClick={allRead} disabled={unread === 0} title="Alle Nachrichten als gelesen markieren">Alle gelesen</button>
          <button className="b3" onClick={markUnread} disabled={!shownMsgs.some((m) => m.read)} title="Gewählte Nachricht wieder als ungelesen markieren">Als ungelesen</button>
        </span>
      </div>
      <InboxFilterBar msgs={msgs} value={filter} onChange={setFilter} />

      <div className="dz-nbody">
        <div className="dz-nlist" ref={listRef}>
          <div className="dz-nlist-in" ref={innerRef} style={fitH ? { height: fitH } : undefined}>
          <table className="dtable rl-sm dz-ntable">
            <colgroup><col /><col className="dz-ncol-cat" /><col className="dz-ncol-date" /></colgroup>
            <tbody>
              {flat.length === 0 && <tr><td colSpan={3} className="dz-dim" style={{ textAlign: 'center' }}>Keine Nachrichten.</td></tr>}
              {wait.length > 0 && <tr className="dz-ngrp dz-wait-h"><td colSpan={3}>Wartet auf dich <b className="dz-wait-n">{wait.length}</b></td></tr>}
              {wait.map((r) => {
                const m = r.msgs[0];
                return (
                  <tr key={r.id} id={rowDomId(r.id)} className={`dz-msg dz-wait ${m.read ? '' : 'unread'} ${r === selRow ? 'me' : ''}`}
                    data-player={msgPlayer(g, m) ? '1' : '0'} data-nolink onClick={() => pick(r.id)}>
                    <td className="dz-nsubj" colSpan={3}>
                      <i className="dz-ndot" />
                      <span className="dz-nl1">{m.subject}</span>
                      <span className="dz-nl2"><span>{m.from} · {CATEGORY_META[m.category]?.label ?? m.category}</span>{m.eventRef?.deadline && <b>{`bis ${m.eventRef.deadline.slice(5, 10).split('-').reverse().join('.')}.`}</b>}</span>
                    </td>
                  </tr>
                );
              })}
              {rows.flatMap(rowTr)}
            </tbody>
          </table>
          </div>
        </div>
        <NewsReader g={g} row={selRow} m={sel} stackOpen={stackOpen} onGoto={onGoto} onWatch={onWatch} onChange={onChange} openPlayer={openPlayer} onPick={pick} />
      </div>

      <div className="dz-nfoot">
        <span className="dz-dim">{list.length} von {msgs.length} Nachrichten · es bleiben die letzten 80 erhalten.</span>
      </div>
    </section>
    </div>
  );
}

/** DOM-ID einer Listenzeile (Stapel-Schlüssel enthalten Leer- und Sonderzeichen). */
const rowDomId = (id: string) => `dz-msg-${id.replace(/[^\w-]/g, '_')}`;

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
  // Schlechte Nachrichten (Strafe, Ausschreitungen …) nie mit Vorstands-Pressefotos (Handschlag, Spatenstich),
  // sondern mit dem Bild des Absenders (Wunsch Pascal 19.12.2026).
  const bad = isBadNews(m) && m.category === 'board';
  const pressFirst = ['match', 'cup', 'injury', 'transfer', 'contract'].includes(m.category)
    || (m.category === 'board' && !bad && hashStr(m.id) % 2 === 0);
  // Trikots passend zum eigenen Verein (Wunsch Pascal 14.12.2026: kein lila Trikot bei Frankfurt Rot).
  const colors = g.clubs[g.managedClubId]?.colors;
  const photo = pressFirst
    ? pressPhotoFor(m, { won, colors }) ?? newsPhotoFor(m)
    : newsPhotoFor(m) ?? (bad ? null : pressPhotoFor(m, { won, colors })) ?? newsPhotoFor(m, { fallbackInbox: true });
  return { own, photo };
}

/** Höchstzahl Gesichter unter einer Nachricht (z. B. alle abgestellten Nationalspieler). */
export const READER_FACES = 12;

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
