// =============================================================================
// Rechtsklick-Menü für Spieler (wie später in der Desktop-Fassung).
// Jedes Element mit `data-pid` (Spielerzeilen, Gesichter, PlayerRow …) öffnet
// per Rechtsklick – auf Touch-Geräten per langem Druck – ein Kontextmenü mit
// den passenden Aktionen: Profil, Vertrag, Wünsche, Medizin, Transferliste,
// Verhandlung, Verein, Scouting, Beobachten (game/watchlist.ts). Das Browser-Menü wird dort unterdrückt, sonst nicht.
// Provider in GameShell (innerhalb des ClubProfileProvider).
// =============================================================================
import { isLastYearYouth } from '../../game/youthFollowUp';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { PlayerProfileCtx, type PlayerProfileApi } from './PlayerLink';
import { nextProfileZ } from '../../ui/stackZ';
import { createPortal } from 'react-dom';
import PlayerModal, { type Tab } from '../PlayerModal';
import RetiredStubModal from '../player/RetiredStubModal';
import { hasProfile, profileOf } from '../../game/formerProfile';
import { useClubProfile } from '../club/ClubLink';
import { openContractScreen } from '../../screens/contract/contractOpen';
import { startTalk, talkBlocker } from '../../game/transferTalks';
import { minorBlockerAt } from '../../game/talentTransfer';
import { toggleLoanListed } from '../../game/loanMarket';
import { startLoanTalk } from '../../game/loanTalks';
import { knowledgeView } from '../../game/knowledge';
import { activeJob, cancelScouting, queuedJob } from '../../game/scoutingGame';
import { PIDSEL_CLEAR } from '../../ui/useMultiSelect';
import { DEFAULT_LIST_NAME, listLabel, listOf, moveToList, unwatch } from '../../game/watchlist';
import { isWorldId, materializeWorldPlayer, worldClubs, worldEntry, worldEntryFast, worldPreviewPlayer, WP_FIELD } from '../../game/worldPool';
import type { Game } from '../../game/state';
import type { Player } from '../../types';
import Icon from '../Icon';
import type { IconName } from '../iconPaths';
import PosBadge from '../PosBadge';
import { openScoutOrder, ScoutOrderHost } from '../scouting/ScoutOrder';
import { RefusalHost } from '../transfer/RefusalPopup';
import { MentorHost, openMentorPicker } from '../player/MentorModal';
import { MENTOR_MAX_AGE, MENTOR_MIN_YOUNG } from '../../engine/characterGrowth';
import { YOUTH_CALL_MODES, callUpYouth, endYouthCall, youthCallBlocker, youthCallLeft, youthCallMinAge } from '../../game/youthCall';
import { PRO_TRAINING_WEEKS, endProTraining, proTrainingBlocker, proTrainingLeft, startProTraining } from '../../game/youthProTraining';
import { modalHost } from '../../ui/modalHost';
import { clubMgmt } from '../../game/clubMgmt';

interface MenuState { pid: string; x: number; y: number; /** Mehrfachauswahl (ui/useMultiSelect.ts) */ group?: string[] }
interface Item { label: string; icon: IconName; run: () => void; sep?: boolean; danger?: boolean; /** Gesperrt mit Grund (Tooltip). */ block?: string | null; /** Untermenü (klappt unter dem Punkt auf). */ sub?: Item[]; open?: boolean }

const LONG_PRESS_MS = 550;

function playerOf(g: Game, id: string): Player | undefined {
  return g.players[id] ?? g.youthPlayers?.[id];
}

/** Angaben für einen Scouting-Auftrag (voller Spieler oder Weltspieler). */
export function scoutArgs(g: Game, id: string): { id: string; name: string; clubName: string; abroad: boolean; youth: boolean } | null {
  const p = playerOf(g, id);
  if (p) {
    if (p.clubId === g.managedClubId) return null;
    return { id, name: p.fullName, clubName: g.clubs[p.clubId]?.name ?? '', abroad: !!p.clubId && !g.clubs[p.clubId], youth: !!p.isYouth || p.age <= 18 };
  }
  const wp = isWorldId(id) ? worldEntry(g, id) : undefined;
  if (!wp) return null;
  const wc = worldClubs(g).get(wp[WP_FIELD.club]);
  return { id, name: `${wp[WP_FIELD.first]} ${wp[WP_FIELD.last]}`.trim(), clubName: wc?.name ?? '', abroad: wc?.country !== 'Deutschland', youth: !!wp[WP_FIELD.youth] };
}

const known = (g: Game, id: string) => !!playerOf(g, id) || !!worldEntryFast(g, id);

export function PlayerMenuProvider({ g, onChange, onGoto, children }: {
  g: Game; onChange: () => void; onGoto?: (screen: string) => void; children: ReactNode;
}) {
  const [menu, setMenu] = useState<MenuState | null>(null);
  const [profile, setProfile] = useState<{ pid: string; tab: Tab; z?: number } | null>(null);
  const [note, setNote] = useState<string | null>(null);
  /** Aufgeklapptes Untermenü (Beschriftung des Punkts). */
  const [subOpen, setSubOpen] = useState<string | null>(null);
  const clubApi = useClubProfile();
  const press = useRef<{ t: number; x: number; y: number } | null>(null);

  const openAt = useCallback((target: EventTarget | null, x: number, y: number): boolean => {
    const el = (target as Element | null)?.closest?.('[data-pid]');
    const pid = el?.getAttribute('data-pid');
    if (!pid || !known(g, pid)) return false;
    setNote(null);
    setSubOpen(null);
    // Rechtsklick auf eine Zeile der Mehrfachauswahl → Gruppenmenü
    const ids = el?.closest('[data-pidsel]')?.getAttribute('data-pidsel')?.split(',').filter((id) => known(g, id));
    setMenu(ids && ids.length > 1 && ids.includes(pid) ? { pid, x, y, group: ids } : { pid, x, y });
    return true;
  }, [g]);

  useEffect(() => {
    const onCtx = (e: MouseEvent) => { if (openAt(e.target, e.clientX, e.clientY)) e.preventDefault(); };
    const onDown = (e: PointerEvent) => {
      if (e.pointerType !== 'touch') return;
      const { clientX: x, clientY: y, target } = e;
      const t = window.setTimeout(() => { if (openAt(target, x, y)) navigator.vibrate?.(10); }, LONG_PRESS_MS);
      press.current = { t, x, y };
    };
    const cancel = (e: PointerEvent) => {
      const p = press.current; if (!p) return;
      if (e.type === 'pointermove' && Math.hypot(e.clientX - p.x, e.clientY - p.y) < 10) return;
      clearTimeout(p.t); press.current = null;
    };
    document.addEventListener('contextmenu', onCtx);
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('pointerup', cancel);
    document.addEventListener('pointercancel', cancel);
    document.addEventListener('pointermove', cancel);
    return () => {
      document.removeEventListener('contextmenu', onCtx);
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('pointerup', cancel);
      document.removeEventListener('pointercancel', cancel);
      document.removeEventListener('pointermove', cancel);
    };
  }, [openAt]);

  const p = menu ? playerOf(g, menu.pid) : undefined;
  // Weltspieler (game/worldPool.ts) und Jugend der Weltvereine (`wy…`, game/worldYouth.ts):
  // kein volles Profil, nur Scouting/Verhandlung/Verein. Vorher nur `wp…` – Rechtsklick auf
  // Weltjugend (Spielerpool › Jugend) öffnete ein leeres Menü, „n scouten“ ließ sie weg.
  const wp = menu && !p && isWorldId(menu.pid) ? worldEntry(g, menu.pid) : undefined;
  const est = menu && (p || wp) && !(p && p.clubId === g.managedClubId) ? knowledgeView(g, p ?? menu.pid) : null;
  const ovText = est && !est.exact ? `${est.ovLo}–${est.ovHi}` : String(est?.ov ?? p?.overall ?? '');
  const mine = !!p && p.clubId === g.managedClubId;
  const club = p ? g.clubs[p.clubId] : undefined;
  const close = () => setMenu(null);

  const items: Item[] = [];
  const group = menu?.group;
  if (group) {
    const clearSel = () => { window.dispatchEvent(new Event(PIDSEL_CLEAR)); close(); };
    const open = group.filter((id) => !activeJob(g, id) && queuedJob(g, id) < 0 && scoutArgs(g, id));
    const running = group.filter((id) => activeJob(g, id) || queuedJob(g, id) >= 0);
    items.push({
      label: open.length ? `${open.length} Spieler scouten …` : 'Alle werden schon gescoutet',
      icon: 'watchlist',
      run: () => {
        if (!open.length) { setNote('Für alle ausgewählten Spieler ist schon ein Scout unterwegs oder vorgemerkt.'); return; }
        // Ziel wählen (components/scouting/ScoutOrder.tsx): ein Scout, nacheinander, Dauer-Prognose
        const players = open.map((id) => scoutArgs(g, id)).filter((a): a is NonNullable<typeof a> => !!a);
        close();
        openScoutOrder({ players, done: (m) => { if (m) window.dispatchEvent(new Event(PIDSEL_CLEAR)); } });
      },
    });
    if (running.length) items.push({
      label: `${running.length} Auftr${running.length === 1 ? 'ag' : 'äge'} abbrechen`, icon: 'close',
      run: () => { for (const id of running) cancelScouting(g, id); onChange(); clearSel(); },
    });
    // Beobachtungslisten (game/watchlist.ts): neue in die Standardliste, beobachtete heraus.
    const own = (id: string) => playerOf(g, id)?.clubId === g.managedClubId;
    const toWatch = group.filter((id) => !own(id) && !listOf(g, id));
    const watched = group.filter((id) => listOf(g, id));
    if (toWatch.length) items.push({
      label: `${toWatch.length} Spieler beobachten`, icon: 'watchlist', sep: true,
      run: () => { const e = moveToList(g, toWatch); onChange(); if (e) setNote(e); else clearSel(); },
    });
    if (watched.length) items.push({
      label: `Beobachtung beenden (${watched.length})`, icon: 'close', sep: !toWatch.length,
      run: () => { unwatch(g, watched); onChange(); clearSel(); },
    });
    items.push({ label: 'Auswahl aufheben', icon: 'close', sep: true, run: clearSel });
  } else if (p && menu) {
    const show = (tab: Tab) => () => { setProfile({ pid: p.id, tab, z: nextProfileZ() }); close(); };
    items.push({ label: 'Spielerprofil', icon: 'squad', run: show('overview') });
    items.push({ label: 'Entwicklung', icon: 'training', run: show('development') });
    items.push(mine && !p.isYouth
      ? { label: 'Vertrag verlängern', icon: 'contracts', run: () => { openContractScreen({ kind: 'renew', pid: p.id }); close(); } }
      : { label: 'Vertrag & Marktwert', icon: 'contracts', run: show('contract') });
    items.push({ label: 'Medizin', icon: 'facilities', run: show('medical') });
    if (mine && !p.isYouth) {
      items.push({
        label: p.transferListed ? 'Von der Transferliste nehmen' : 'Auf die Transferliste setzen', icon: 'transfers', sep: true,
        run: () => { p.transferListed = !p.transferListed; onChange(); close(); },
      });
      if (!p.loan) items.push({
        label: p.loanListed ? 'Nicht mehr zur Leihe anbieten' : 'Zur Leihe anbieten', icon: 'swap',
        run: () => { const e = toggleLoanListed(g, p.id); onChange(); if (e) setNote(e); else close(); },
      });
      if (onGoto) items.push({ label: 'Zur Aufstellung', icon: 'lineup', run: () => { onGoto('lineup'); close(); } });
    }
    if (mine && p.age <= MENTOR_MAX_AGE && p.age >= MENTOR_MIN_YOUNG) {
      // Mentor zuweisen (game/mentorGame.ts, Wunsch Pascal 12/2026): optional, prägt den Charakter.
      const m = p.mentorId ? g.players[p.mentorId] : undefined;
      items.push({ label: m ? `Mentor: ${m.lastName} …` : 'Mentor zuweisen …', icon: 'squad', sep: true, run: () => { close(); openMentorPicker(p.id); } });
    }
    if (mine && isLastYearYouth(g, p)) {
      // Letzter A-Jugend-Jahrgang: Folgevertrag am Verhandlungstisch (game/youthFollowUp.ts).
      items.push(p.followUp
        ? { label: 'Profivertrag ab 1. Juli unterschrieben', icon: 'contracts', sep: true, run: show('contract') }
        : { label: 'Profivertrag anbieten', icon: 'contracts', sep: true, run: () => { openContractScreen({ kind: 'renew', pid: p.id }); close(); } });
    }
    if (mine && p.isYouth) {
      // Jugendspieler zeitweise zu den Profis (game/youthCall.ts, Wunsch Pascal).
      const block = youthCallBlocker(g, p);
      const active = !!p.youthCall;
      const today = g.calendar.currentDate;
      const young = !active && p.age < youthCallMinAge(today);
      const train = clubMgmt(g).youthProTraining?.[p.id];
      if (!young) {
        const label = active ? `Verfügbar (${youthCallLeft(p, today)})` : 'Verfügbar machen';
        items.push({
          label, icon: 'lineup', sep: true, open: subOpen === label,
          run: () => { if (block) { setNote(block); return; } setSubOpen((o) => (o === label ? null : label)); },
          sub: YOUTH_CALL_MODES.map((m) => ({
            label: m.mode === 'spiel' ? '1 Spiel – nächstes Pflichtspiel' : m.label, icon: 'hourglass' as IconName,
            run: () => { const e = callUpYouth(g, p.id, m.mode); onChange(); if (e) setNote(e); else close(); },
          })),
        });
      } else {
        // Unter dem Mindestalter: nur Training, ohne Spielberechtigung (game/youthProTraining.ts).
        const tBlock = proTrainingBlocker(g, p);
        const label = train ? `Profitraining (${proTrainingLeft(g, p.id)})` : 'Mit den Profis trainieren';
        items.push({
          label, icon: 'training', sep: true, open: subOpen === label,
          run: () => { if (tBlock) { setNote(tBlock); return; } setSubOpen((o) => (o === label ? null : label)); },
          sub: PRO_TRAINING_WEEKS.map((w) => ({
            label: `${w.label} – nur Training`, icon: 'hourglass' as IconName,
            run: () => { const e = startProTraining(g, p.id, w.weeks); onChange(); if (e) setNote(e); else close(); },
          })),
        });
      }
      items.push(train && !train.until
        ? { label: 'Profitraining beenden', icon: 'close', sep: young, run: () => { endProTraining(g, p.id); onChange(); close(); } }
        : {
          label: 'Dauerhaft mit den Profis trainieren', icon: 'training', sep: false,
          run: () => { const e = startProTraining(g, p.id); onChange(); if (e) setNote(e); else close(); },
        });
      if (train?.until) items.push({ label: 'Profitraining beenden', icon: 'close', run: () => { endProTraining(g, p.id); onChange(); close(); } });
      if (active) items.push({
        label: 'Zurück in die Jugend schicken', icon: 'youth',
        run: () => { endYouthCall(g, p, g.calendar.currentDate, 'Du hast ihn zurück in die Jugend geschickt.', true); onChange(); close(); },
      });
      if (active && onGoto) items.push({ label: 'Zur Aufstellung', icon: 'lineup', run: () => { onGoto('lineup'); close(); } });
    }
    if (!mine && !p.isYouth && club) {
      items.push({
        label: 'Transferverhandlung', icon: 'negotiations', sep: true, block: talkBlocker(g, p),
        run: () => {
          const r = startTalk(g, p.id);
          if (typeof r === 'string') { setNote(r); return; }
          onChange(); close(); openContractScreen({ kind: 'transfer', talkId: r.id });
        },
      });
      items.push({
        label: 'Leihe anfragen', icon: 'swap',
        run: () => {
          const r = startLoanTalk(g, p.id);
          if (typeof r === 'string') { setNote(r); return; }
          onChange(); close(); openContractScreen({ kind: 'loan', talkId: r.id });
        },
      });
    }
    if (club && clubApi?.canOpen(club.id)) items.push({ label: `Verein: ${club.name}`, icon: 'shield', sep: mine, run: () => { clubApi.open(club.id); close(); } });
    if (!mine) scoutItem(p.id, p.fullName, g.clubs[p.clubId]?.name ?? '', !!p.clubId && !g.clubs[p.clubId], !!p.isYouth || p.age <= 18);
    if (!mine) watchItem(p.id);
  } else if (wp && menu) {
    const wc = worldClubs(g).get(wp[WP_FIELD.club]);
    const name = `${wp[WP_FIELD.first]} ${wp[WP_FIELD.last]}`.trim();
    items.push({ label: 'Spielerprofil', icon: 'squad', run: () => { setProfile({ pid: wp[WP_FIELD.id], tab: 'overview', z: nextProfileZ() }); close(); } });
    scoutItem(wp[WP_FIELD.id], name, wc?.name ?? '', wc?.country !== 'Deutschland', !!wp[WP_FIELD.youth]);
    watchItem(wp[WP_FIELD.id]);
    items.push({
      label: 'Transferverhandlung', icon: 'negotiations', sep: true, block: minorBlockerAt(g, Number(g.season.slice(0, 4)) - wp[WP_FIELD.born], wp[WP_FIELD.club] ?? ''),
      run: () => {
        const mp = materializeWorldPlayer(g, wp[WP_FIELD.id]);
        if (!mp) { setNote('Spieler nicht gefunden.'); return; }
        const block = talkBlocker(g, mp);
        const r = block ?? startTalk(g, mp.id);
        if (typeof r === 'string') { setNote(r); return; }
        onChange(); close(); openContractScreen({ kind: 'transfer', talkId: r.id });
      },
    });
    if (wc && clubApi?.canOpen(wc.id)) items.push({ label: `Verein: ${wc.name}`, icon: 'shield', run: () => { clubApi.open(wc.id); close(); } });
  }
  function watchItem(id: string) {
    const l = listOf(g, id);
    items.push(l
      ? { label: `Beobachtung beenden (${l.name})`, icon: 'close', run: () => { unwatch(g, [id]); onChange(); close(); } }
      : { label: `Beobachten (${listLabel(DEFAULT_LIST_NAME)})`, icon: 'watchlist', run: () => { const e = moveToList(g, [id]); onChange(); if (e) setNote(e); else close(); } });
  }
  function scoutItem(id: string, name: string, clubName: string, abroad: boolean, youth: boolean) {
    const job = activeJob(g, id);
    const waiting = queuedJob(g, id) >= 0;
    items.push({
      label: job ? 'Scout ist unterwegs' : waiting ? 'Scouting vorgemerkt' : 'Scout schicken …', icon: 'watchlist', sep: true,
      run: () => {
        if (job || waiting) { setNote(job ? 'Ein Scout beobachtet ihn bereits (Transfermarkt › Scouting).' : 'Er ist vorgemerkt – ein Scout fährt los, sobald einer frei ist.'); return; }
        // Ziel wählen (components/scouting/ScoutOrder.tsx)
        close();
        openScoutOrder({ id, name, clubName, abroad, youth });
      },
    });
  }

  // Menü im Bild halten.
  const W = 290, H = 44 + items.reduce((n, it) => n + 1 + (it.open ? it.sub?.length ?? 0 : 0), 0) * 38 + (note ? 60 : 0);
  const left = menu ? Math.min(menu.x, window.innerWidth - W - 8) : 0;
  const estTop = menu ? Math.min(menu.y, window.innerHeight - H - 8) : 0;
  // Tatsächliche Höhe nachmessen (Untermenü, umbrechende Texte): Menü bleibt ganz im Bild.
  const boxRef = useRef<HTMLDivElement>(null);
  const [fixTop, setFixTop] = useState<number | null>(null);
  useLayoutEffect(() => {
    const el = boxRef.current;
    if (!el || !menu) { setFixTop(null); return; }
    const h = el.offsetHeight;
    const want = Math.max(8, Math.min(menu.y, window.innerHeight - h - 8));
    setFixTop((cur) => (cur === want ? cur : want));
  });
  const top = fixTop ?? estTop;

  // Profil: aktiver Spieler, sonst ehemaliger (eingefroren bzw. nur Eckdaten, game/formerProfile.ts)
  const prof = profile ? (playerOf(g, profile.pid) ? { p: playerOf(g, profile.pid) } : profileOf(g, profile.pid)) : undefined;
  const pp = prof?.p;
  const stub = prof?.stub;
  // Profil-API für <PlayerLink> (jeder Spielername öffnet das Profil)
  const profileApi = useMemo<PlayerProfileApi>(() => ({
    open: (pid, tab = 'general') => { if (playerOf(g, pid) || hasProfile(g, pid)) { setMenu(null); setProfile({ pid, tab, z: nextProfileZ() }); } },
    // Auch Weltspieler (Ehrungen, Bestenlisten): Vorschau-Profil wie im Spielerpool; nach dem
    // Karriereende das eingefrorene Profil bzw. die Eckdaten (Wunsch Pascal 12/2026).
    canOpen: (pid) => !!pid && (known(g, pid) || hasProfile(g, pid)),
    boostOf: (pid) => playerOf(g, pid)?.teamBoost,
  }), [g]);
  const squad = pp ? (g.clubs[pp.clubId]?.playerIds ?? []).map((id) => g.players[id]).filter(Boolean) as Player[] : undefined;

  return (
    <PlayerProfileCtx.Provider value={profileApi}>
      {children}
      <ScoutOrderHost g={g} onChange={onChange} />
      <RefusalHost />
      <MentorHost g={g} onChange={onChange} />
      {menu && (p || wp || group) && createPortal(
        <div className="pcm-layer" onMouseDown={close} onContextMenu={(e) => { e.preventDefault(); close(); }}>
          <div ref={boxRef} className="pcm" role="menu" style={{ left, top, width: W }} onMouseDown={(e) => e.stopPropagation()}
            onKeyDown={(e) => { if (e.key === 'Escape') close(); }}>
            {group ? (
              <div className="pcm-head">
                <span className="pcm-name">{group.length} Spieler ausgewählt</span>
                <span className="pcm-sub">Strg/Umschalt</span>
              </div>
            ) : <div className="pcm-head">
              {p ? <PosBadge p={p} single /> : <PosBadge pos={wp![WP_FIELD.pos]} />}
              <span className="pcm-name">{p ? p.fullName : `${wp![WP_FIELD.first]} ${wp![WP_FIELD.last]}`.trim()}</span>
              <span className="pcm-sub">{p ? p.age : Number(g.season.slice(0, 4)) - wp![WP_FIELD.born]} J. · {ovText}</span>
            </div>}
            {items.map((it, i) => (
              <div key={it.label} className={`pcm-group${it.sep ? ' sep' : ''}`}>
                <button type="button" role="menuitem" autoFocus={i === 0} aria-haspopup={it.sub ? 'menu' : undefined} aria-expanded={it.sub ? !!it.open : undefined}
                  className={`pcm-item${it.sub ? ' has-sub' : ''}${it.open ? ' open' : ''}`} onClick={() => { if (!it.block) it.run(); }} aria-disabled={!!it.block || undefined} title={it.block ?? undefined}>
                  <Icon name={it.icon} size={16} /> <span>{it.label}</span>
                  {it.sub && <Icon name="navDown" size={14} className="pcm-caret" />}
                </button>
                {it.open && it.sub && (
                  <div className="pcm-subs" role="menu">
                    {it.sub.map((s, j) => (
                      <button key={s.label} type="button" role="menuitem" autoFocus={j === 0} className="pcm-item pcm-subitem" onClick={s.run}>
                        <Icon name={s.icon} size={14} /> <span>{s.label}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
            {note && <div className="pcm-note">{note}</div>}
          </div>
        </div>,
        document.body,
      )}
      {pp && createPortal(
        <PlayerModal key={`${pp.id}-${profile!.tab}`} player={pp} club={g.clubs[pp.clubId]} squad={squad}
          today={g.calendar.currentDate} season={g.season} initialTab={profile!.tab} zIndex={profile!.z} onClose={() => setProfile(null)} />,
        modalHost(),
      )}
      {stub && createPortal(<RetiredStubModal g={g} s={stub} zIndex={profile!.z} onClose={() => setProfile(null)} />, modalHost())}
    </PlayerProfileCtx.Provider>
  );
}
