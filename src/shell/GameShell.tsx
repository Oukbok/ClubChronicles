// =============================================================================
// SPIEL-SHELL (In-Game UI): nur Oberfläche. Der Tagesablauf liegt komplett in
// game/day.ts (`processDay`); hier: Zeitlauf-Takt, Fensterkette (usePopupQueue +
// PopupLayer), Kopfleiste (HeaderBar), Routing der Seiten (ScreenRouter).
// =============================================================================
import { BackdropPicker } from './BackdropPicker';
import { saveCardOf } from '../game/saveCard';
import { setMastersScoring } from '../game/indoorMasters';
import { Fragment, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { useLang } from '../i18n/useLang';
import { ClubProfileProvider } from '../components/club/ClubProfileContext';
import { PlayerMenuProvider } from '../components/playerMenu/PlayerContextMenu';
import { CountryProfileProvider } from '../components/country/CountryProfileContext';
import { CalendarEngine } from '../engine/calendar';
import { JUMP_DECISION_EVENT, pendingDecisions } from '../engine/messages';
import { AppSettings, nextFreeSlot, saveGame } from '../engine/save';
import { processDay as processGameDay } from '../game/day';
import { createOwnMatchSim, findOwnMatchDue, quickSimOwnMatch } from '../game/ownMatch';
import { clearMatchOpen, ironmanOf, ironmanWeeklyDue, markMatchOpen, noteMatchFinishedOnLoad, openMatchOnLoad } from '../game/ironman';
import { startNextSeason } from '../game/season';
import { Game } from '../game/state';
import { setEventFrequency } from '../engine/randomEvents';
import { setWikiOpener } from '../ui/InfoTip';
import { setScreenOpener } from '../ui/screenOpener';
import { applyClubAccent } from '../ui/clubAccent';
import { setPhotoClubColors } from '../data/clubPhotos';
import { setCrestDate } from '../data/dataset/apply';
import { setPortraitGame } from '../game/playerPortraits';
import { warmSquadFaces } from './warmImages';
import { fmtDateFull } from '../ui/format';
import { HeaderBar } from './HeaderBar';
import { GameOverScreen, preloadEarlyParts, preloadShellParts } from './lazyParts';
import { warmPoolMarket } from '../game/poolMarket';
import { isLowMemoryDevice } from '../ui/lowMemory';
import { OverlayLoading } from './LazyFallback';
import PlayerTalkHost from './PlayerTalkHost';
import { NEUTRAL_SCREENS, Screen, menuFor, screensOf } from './navigation';
import { AreaHead } from './AreaHead';
import { setViewMode, useViewMode } from './viewMode';
import { activeJob, nationalJob } from '../game/national/nationalJob';
import { isNationalOnly } from '../game/national/nationalOnly';
import { natName } from '../game/national/nationalGame';
import { reportSeen } from '../game/oppReport';
import { nationAccent } from '../views/national/natColors';
import { PopupLayer } from './PopupLayer';
import { ScreenRouter } from './ScreenRouter';
import { chainFlags, usePopupQueue } from './usePopupQueue';
import { usePressConf } from './usePressConf';
import { useScreenHistory } from './useScreenHistory';
import { CoachGuideCard } from './CoachGuideCard';
import { CONTRACT_SCREEN_EVENT, ContractOpenReq } from '../screens/contract/contractOpen';
import { setCompetitionDate } from '../data/competitions/overrides';
import { AchievementToast } from './AchievementToast';
import { AchievementsScreen } from '../screens/AchievementsScreen';
import { clubMgmt } from '../game/clubMgmt';
import { personOf } from '../game/person';
import { humanRoster, isHotSeat, type HumanDueReason } from '../game/hotseat';
import { switchActiveHuman } from '../game/humanData';
import { HotSeatHandoff } from './HotSeatHandoff';
import { StadiumPreload } from '../views/club/stadium/StadiumPreload';
import { dropStadiumViewer } from '../views/club/stadium/Stadium3D';

/**
 * Automatisierte Oberflächentests (Playwright setzt navigator.webdriver): die Sperre „Weiter“
 * bei offenen Entscheidungen greift dort nicht, sonst bliebe jeder Zeitlauf-Test hängen.
 * `localStorage.fmTestMail = '1'` schaltet sie für den eigenen Test (tests/mailbtn-shots.mjs) wieder ein.
 */
function automatedRun(): boolean {
  try { return typeof navigator !== 'undefined' && !!navigator.webdriver && localStorage.getItem('fmTestMail') !== '1'; } catch { return false; }
}

/** Gegnerbericht vor dem Spiel auch in automatisierten Tests? Nur mit `localStorage.fmTestReport = '1'` (tests/season-walk.mjs). */
function reportInTests(): boolean {
  try { return typeof navigator === 'undefined' || !navigator.webdriver || localStorage.getItem('fmTestReport') === '1'; } catch { return true; }
}

export function GameShell({ game, rerender, currentSlot, setCurrentSlot, settings, onExit, onLoad, onUpdateSettings }: {
  game: Game; rerender: () => void; currentSlot: string | null;
  setCurrentSlot: (s: string | null) => void; settings: AppSettings; onExit: () => void;
  onLoad: (slot: string) => unknown; onUpdateSettings: (s: AppSettings) => void;
}) {
  // Seitenwahl + Verlauf Zurück/Vorwärts (Alt+←/→), Chronik-Fenster (shell/useScreenHistory.ts).
  // Sprachwechsel im Spiel: Kopf und Seite bauen sich neu auf (Fragment key), Seitenwahl und offene Fenster bleiben.
  const lang = useLang();
  const nav = useScreenHistory(game.calendar.currentDate);
  const { screen, setScreen, chronicleOpen, setChronicleOpen } = nav;
  // i-Hilfen: „Mehr im Wiki“ öffnet den Artikel (ui/InfoTip.tsx)
  const [wikiArticle, setWikiArticle] = useState<{ id: string; n: number } | null>(null);
  useEffect(() => setWikiOpener((id) => { setWikiArticle((w) => ({ id, n: (w?.n ?? 0) + 1 })); setScreen('wiki'); }), []);
  // Knöpfe in leeren Zuständen (ui/DashPage.tsx `Empty` mit `action`) wechseln die Seite.
  useEffect(() => setScreenOpener(setScreen), []); // eslint-disable-line react-hooks/exhaustive-deps
  // Häufigkeit der Zufallsereignisse (Einstellung) – hier statt in App.tsx, damit das Hauptmenü ohne Spiel-Code startet.
  useEffect(() => { setEventFrequency(settings.eventFrequency); }, [settings.eventFrequency]);
  // Masters-Qualifikation (Einstellung): sofort setzen, damit Wettbewerbe › Halle und das Masters-Feld dieselbe Wertung nutzen.
  setMastersScoring(settings.indoorScoring);
  // Nachgeladene Seiten/Fenster im Leerlauf vorladen (shell/lazyParts.ts).
  useEffect(() => { preloadEarlyParts(); return preloadShellParts(); }, []);
  const [running, setRunning] = useState(false);
  // Spielerpool im Leerlauf vorrechnen, sobald die Zeit steht (game/poolMarket.ts, Wunsch Pascal: Seite lädt schnell).
  const poolDay = game.calendar.currentDate;
  useEffect(() => {
    if (running || isLowMemoryDevice()) return undefined; // Sparmodus: erst beim Öffnen der Seite (ui/lowMemory.ts)
    let cancel = () => {};
    const t = window.setTimeout(() => { cancel = warmPoolMarket(game); }, 1500);
    return () => { clearTimeout(t); cancel(); };
  }, [running, poolDay, game]);
  const [saveMsg, setSaveMsg] = useState('');
  const [showSettings, setShowSettings] = useState(false);
  const [achOpen, setAchOpen] = useState(false); // Erfolge (screens/AchievementsScreen.tsx)
  const [saveLoadMode, setSaveLoadMode] = useState<'save' | 'load' | null>(null);
  // Vereins-Editor (kosmetisch): über das Zahnrad-Menü UND „Bearbeiten“ im Vereinsüberblick.
  const [clubEditorOpen, setClubEditorOpen] = useState(false);

  const g = game;
  setCompetitionDate(g.calendar.currentDate); // Namen der Wettbewerbe (Datensatz)
  setCrestDate(g.calendar.currentDate); // spätere Wappen aus dem Datensatz (vor dem Rendern der Kinder)
  setPortraitGame(g); // hochgeladene Spielerbilder aus dem Datensatz (game/playerPortraits.ts)
  useEffect(() => () => setPortraitGame(null), []);
  // Vorgeladenes Stadion (StadiumPreload) beim Verlassen des Spiels freigeben
  useEffect(() => () => dropStadiumViewer(), []);
  // Gesichter des eigenen Kaders im Leerlauf vorladen (shell/warmImages.ts, begrenzt).
  useEffect(() => warmSquadFaces(g), [g]);
  const myClub = g.clubs[g.managedClubId];
  // Look „Akte“: Vereinsfarbe (bzw. Zweitfarbe, wenn nah am Dunkelblau) als Akzent (ui/clubAccent.ts).
  // Ansicht Verein ↔ Nationalteam (shell/viewMode.ts): ohne laufende Amtszeit immer Verein.
  const job = activeJob(g);
  const vm = useViewMode();
  // Nur Nationaltrainer (game/national/nationalOnly.ts): immer Ansicht Nationalteam, auch zwischen zwei Ämtern.
  const natOnly = isNationalOnly(g);
  const view = natOnly ? 'national' : job ? vm : 'club';
  const menu = menuFor(view);
  // Nationalteam-Sicht: Landesfarbe statt Vereinsfarbe als Akzent.
  const accentNat = job?.nat ?? (natOnly ? nationalJob(g)?.nat : undefined);
  useEffect(() => { applyClubAccent(view === 'national' && accentNat ? nationAccent(accentNat) : myClub?.colors); }, [view, accentNat, myClub?.colors?.primary, myClub?.colors?.secondary]);
  // Vereinsfarben-Fotos (data/clubPhotos.ts): eigener Verein, in der Ansicht Nationalteam keiner.
  setPhotoClubColors(view === 'national' ? null : myClub?.colors);
  const q = usePopupQueue(g, settings, rerender, setRunning);
  // Seite gehört zur anderen Ansicht (Sprung aus Kalender/Nachricht) → Ansicht mitnehmen.
  useEffect(() => {
    if (!job || natOnly || NEUTRAL_SCREENS.includes(screen)) return;
    const inNat = screensOf(menuFor('national')).has(screen), inClub = screensOf(menuFor('club')).has(screen);
    if (view === 'club' && inNat && !inClub) setViewMode('national');
    else if (view === 'national' && !inNat && inClub) setViewMode('club');
  }, [screen, view, !!job]); // eslint-disable-line react-hooks/exhaustive-deps
  const switchView = (v: 'club' | 'national') => { setViewMode(v); setScreen(v === 'national' ? 'nationalteam' : 'dashboard'); };
  // Verhandlungstisch (screens/contract/): von überall per Ereignis geöffnet, hält die Zeit an.
  const [contractReq, setContractReq] = useState<(ContractOpenReq & { n: number }) | null>(null);
  useEffect(() => {
    let n = 0;
    const on = (e: Event) => { const d = (e as CustomEvent<ContractOpenReq>).detail; if (d) { setRunning(false); setContractReq({ ...d, n: ++n }); } };
    window.addEventListener(CONTRACT_SCREEN_EVENT, on);
    return () => window.removeEventListener(CONTRACT_SCREEN_EVENT, on);
  }, []);

  // --- Speichern ---
  // Ironman (game/ironman.ts): immer derselbe Platz, das Spiel speichert selbst.
  const iron = ironmanOf(g);
  const doSave = useCallback((slot?: string, name?: string): Promise<boolean> => {
    const useSlot = iron ? iron.slot : slot ?? currentSlot ?? nextFreeSlot();
    if (useSlot !== currentSlot) setCurrentSlot(useSlot); // Slot sofort festhalten (Speichern läuft asynchron)
    const clubLabel = natOnly ? `Nationaltrainer ${natName(nationalJob(g)?.nat ?? '')}` : myClub.name;
    return saveGame(useSlot, {
      name: !iron && name && name.trim() ? name.trim() : `${clubLabel} · ${g.season}`,
      managerName: personOf(g).manager.name, clubName: clubLabel, clubId: g.managedClubId,
      season: g.season, gameDate: g.calendar.currentDate, ...(iron ? { ironman: true } : {}),
      card: natOnly ? undefined : saveCardOf(g),
    }, g).then((ok) => {
      if (ok) setCurrentSlot(useSlot);
      setSaveMsg(ok ? 'Spiel gespeichert' : 'Speichern fehlgeschlagen');
      setTimeout(() => setSaveMsg(''), 2500);
      return ok;
    });
  }, [currentSlot, g, myClub, setCurrentSlot, iron]);

  // --- Einen Tag verarbeiten (game/day.ts); Rückrufe merken Fenster vor ---
  // Ironman: Saisonende speichert immer, dazu jeder Montag (einmal je Spieltag).
  const { dayUi } = q;
  const ironDayRef = useRef('');
  // Hot Seat (game/hotseat.ts): Zug an einen anderen Menschen – erst Übergabe-Bildschirm, dann sein Spiel.
  const [handoff, setHandoff] = useState<HumanDueReason | 'pass' | null>(null);
  const passTurn = useCallback((id: string, reason: HumanDueReason | 'pass') => {
    setRunning(false);
    switchActiveHuman(g, id);
    q.setPrematchClosed(null);
    setHandoff(reason);
    setScreen('dashboard');
    rerender();
  }, [g, rerender]); // eslint-disable-line react-hooks/exhaustive-deps
  const processDay = useCallback((): boolean => {
    const ok = processGameDay(g, { ...dayUi(() => { if (settings.autosave || iron) void doSave(); }), onHumanDue: (id, reason) => passTurn(id, reason) });
    if (!ok) setRunning(false);
    if (iron && ironmanWeeklyDue(g) && ironDayRef.current !== g.calendar.currentDate) {
      ironDayRef.current = g.calendar.currentDate;
      void doSave();
    }
    return ok;
  }, [g, dayUi, settings.autosave, doSave, iron, passTurn]);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => { processDay(); rerender(); }, g.calendar.speedMs);
    return () => clearInterval(id);
  }, [running, processDay, rerender, g.calendar.speedMs]);

  const drawOpenRef = useRef(false);
  const spaceDueRef = useRef<(() => void) | null>(null);
  const runningRef = useRef(running);
  runningRef.current = running;
  const jumpToDecision = () => { setScreen('dashboard'); setTimeout(() => window.dispatchEvent(new Event(JUMP_DECISION_EVENT)), 0); };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !q.liveMatchId && !q.textMatch && !g.briefing?.pending && !clubMgmt(g).budget?.pending && !drawOpenRef.current && !document.querySelector('.vt-root')) {
        const tag = (e.target as HTMLElement)?.tagName;
        if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
        e.preventDefault();
        // Eigenes Spiel heute fällig (Vorschau per Esc geschlossen oder abgeschaltet): Leertaste darf
        // nicht „Weiter“ setzen – processGameDay hält am Spieltag sofort an, es passierte nichts.
        if (!runningRef.current && spaceDueRef.current) { spaceDueRef.current(); return; }
        // Offene Entscheidung: Leertaste springt wie der rote Brief zur Nachricht (Wunsch Pascal).
        if (!runningRef.current && !automatedRun() && pendingDecisions(personOf(g).messages ?? []).length > 0) { jumpToDecision(); return; }
        setRunning((r) => (r ? false : automatedRun() || pendingDecisions(personOf(g).messages ?? []).length === 0));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [q.liveMatchId, q.textMatch]);
  useEffect(() => { drawOpenRef.current = q.drawQueue.length > 0 || q.campQueue.length > 0 || !!q.twKey || !!q.indoorDue; }, [q.drawQueue, q.campQueue, q.twKey, q.indoorDue]);

  const seasonOver = CalendarEngine.isSeasonOver(g.calendar);
  // Eigenes Spiel heute fällig → Vorschau bzw. „Schnell simulieren“ / „Textmodus“ statt „Weiter“.
  const due = !running && !seasonOver && !q.textMatch && !natOnly ? findOwnMatchDue(g) : null;
  const quickSim = () => {
    if (!due) return;
    quickSimOwnMatch(g, due);
    processDay();
    if (iron) { clearMatchOpen(g); void doSave(); } // Ironman: Ergebnis sofort festhalten
    rerender();
  };
  const startText = () => {
    if (!due) return;
    // Ironman: vor dem Anstoß speichern und das Spiel als laufend vermerken – wer mittendrin
    // aussteigt, findet es beim Laden fertig simuliert vor (game/ironman.ts).
    if (iron) { markMatchOpen(g, due.matchId); void doSave(); }
    const sim = createOwnMatchSim(g, due, true);
    if (sim) q.setTextMatch({ sim, info: due });
  };
  const finishText = () => {
    processDay(); q.setTextMatch(null);
    if (iron) { clearMatchOpen(g); void doSave(); }
    rerender();
  };
  // Ironman beim Start/Laden: Platz festhalten, neues Spiel gleich speichern, abgebrochenes Spiel nachspielen.
  useEffect(() => {
    if (!iron) return;
    const d = findOwnMatchDue(g);
    if (d && openMatchOnLoad(g, d.matchId)) {
      quickSimOwnMatch(g, d);
      processDay();
      clearMatchOpen(g);
      noteMatchFinishedOnLoad(g, d.label);
      void doSave();
      rerender();
    } else if (currentSlot !== iron.slot) void doSave();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  // Spielende im Ironman: Stand mit dem Abschluss festhalten (kein Laden eines älteren Stands).
  useEffect(() => { if (iron && g.over) void doSave(); }, [!!g.over]); // eslint-disable-line react-hooks/exhaustive-deps
  // Ironman: Verlassen speichert zuerst (statt „Nicht gespeicherter Fortschritt geht verloren“).
  const exitGame = () => { if (iron) void doSave().then(onExit); else onExit(); };
  // Vorschau „Nächstes Spiel“ (screens/prematch/): ersetzt die zwei Knöpfe, solange sie eingeschaltet ist.
  const prematchOn = settings.prematchScreen !== false;
  const flags0 = chainFlags(q, due, prematchOn);
  // Gegnerbericht vor dem Spiel (screens/prematch/OppReportWindow.tsx): kommt vor der Vorschau, einmal je Spiel.
  // Automatisierte Tests sehen ihn nur mit localStorage.fmTestReport = '1' (sonst warten sie auf die Vorschau).
  const reportFirst = !!due && settings.oppReportFirst !== false && !reportSeen(g, due.matchId) && reportInTests()
    && chainFlags(q, due, true).showPrematch && q.prematchClosed !== due.matchId;
  // Pressekonferenz (shell/usePressConf.ts): nach allen anderen Pausen-Fenstern, vor der Vorschau.
  const pcFree = flags0.chainBase && !flags0.drawOn && !flags0.campOn && !q.indoorDue && !q.twKey && !q.promisesDue
    && !(q.galaDue && q.showAwards) && !(q.awardsDue && q.showAwards) && !q.planDue && !running;
  const pc = usePressConf(g, settings, due, pcFree, setRunning);
  const flags = { ...flags0, showPrematch: flags0.showPrematch && !pc.conf && !reportFirst, showOppReport: reportFirst && !pc.conf, pcConf: pc.conf, closePc: pc.close };
  // Leertaste am Spieltag: geschlossene Vorschau wieder öffnen (die Vorschau selbst startet dann per
  // Leertaste); ohne Vorschau gleich in der zuletzt gewählten Spielart anpfeifen. Offene Vorschau
  // bzw. offene Pausen-Fenster behandeln die Taste selbst.
  spaceDueRef.current = !due ? null
    : flags.showPrematch || flags.showOppReport || !flags.chainBase || pc.conf ? () => {}
    : prematchOn ? () => q.setPrematchClosed(null)
    : () => { if ((settings.lastMatchMode ?? 'text') === 'sim') quickSim(); else startText(); };
  // Wichtige Nachrichten (offene Entscheidungen): „Weiter“ gesperrt, Knopf verweist auf die Nachrichten.
  const mustRead = !running && !seasonOver && !automatedRun() && pendingDecisions(personOf(g).messages ?? []).length > 0;

  // Szenen-Seiten (gezeichnetes Bild füllt alles unter der Menüleiste): ohne Footer und Hintergrundfoto.
  const isScene = screen === 'stadium' || screen === 'facilities';
  // Kalender-Overlay (CalendarOverlay.tsx): nur solange die Zeit läuft und kein Popup offen ist.
  const calLive = running && !q.textMatch && !q.liveMatchId && !q.ratingCeremony && !q.popupHold && !q.devReveal
    && q.drawQueue.length === 0 && !showSettings && !saveLoadMode && !clubEditorOpen && !q.indoorDue && !contractReq;

  // Spielende nach dem Abstieg aus der untersten Liga (game/relegationGame.ts): nur noch der Abschluss-Bildschirm.
  if (g.over) return <Suspense fallback={<OverlayLoading />}><GameOverScreen g={g} onExit={onExit} onLoad={onLoad} ironman={!!iron} /></Suspense>;

  return (
    // Vereinsprofil: jeder <ClubLink> im Spiel öffnet es (components/club/ClubProfileContext.tsx).
    <ClubProfileProvider g={g} onChange={rerender}>
    <PlayerMenuProvider g={g} onChange={rerender} onGoto={(s) => setScreen(s as Screen)}>
    {/* Länderprofil: jede Flagge öffnet es (components/country/CountryProfileContext.tsx). */}
    <CountryProfileProvider g={g} onChange={rerender} onGoto={(s) => setScreen(s as Screen)}>
    <div className={`app-shell ${screen === 'dashboard' ? 'shell-zentrale' : ''} shell-dashlike ${isScene ? 'shell-scene' : ''} ${calLive ? 'cal-live' : ''}`}>
      <Fragment key={`top-${lang}`}>
      <HeaderBar g={g} settings={settings} onSettings={onUpdateSettings} screen={screen} setScreen={setScreen} saveMsg={saveMsg} running={running} seasonOver={seasonOver}
        hotseat={isHotSeat(g) ? { roster: humanRoster(g), onPass: (id) => passTurn(id, 'pass') } : undefined}
        due={due} prematchOn={prematchOn} mustRead={mustRead} cats={menu} view={view} natCode={job?.nat} onView={switchView} natOnly={natOnly ? accentNat ?? '' : undefined}
        menu={{
          settings: () => setShowSettings(true), wiki: () => setScreen('wiki'), achievements: () => setAchOpen(true),
          save: () => (iron ? void doSave() : setSaveLoadMode('save')), load: () => setSaveLoadMode('load'), exit: exitGame,
          ironman: !!iron,
        }}
        onOpenPrematch={() => q.setPrematchClosed(null)} onQuickSim={quickSim} onStartText={startText}
        onReadMail={jumpToDecision}
        onContinue={() => {
          if (seasonOver) { startNextSeason(g); setRunning(false); rerender(); }
          else setRunning((r) => !r);
        }} />

      {/* Bereichskopf: Name des Bereichs, Unterseiten als Reiter, Kennzahlen, Datum (shell/AreaHead.tsx) */}
      <AreaHead g={g} menu={menu} screen={screen} setScreen={setScreen} dateLabel={fmtDateFull(g.calendar.currentDate)} onBack={nav.onBack} onForward={nav.onForward} />

      <main className="app-main">
        <ScreenRouter view={view} screen={screen} g={g} rerender={rerender} setScreen={setScreen} wikiArticle={wikiArticle}
          onWatch={(id) => q.setLiveMatchId(id)} onReplayDraw={q.replayDraw}
          onOpenEditor={() => setClubEditorOpen(true)} onPause={() => setRunning(false)} />
      </main>

      {/* Persistenter Footer auf allen Seiten außer Szenen-Seiten. */}
      {/* Stadion & Gelände unbemerkt vorladen, solange die Zeit steht (views/club/stadium/StadiumPreload.tsx) */}
      {!isScene && !isHotSeat(g) && <StadiumPreload key={g.managedClubId} g={g} idle={!running && !q.textMatch && !q.liveMatchId && !q.popupHold} />}
      {!isScene && (
        <footer className="dashx-foot">
          {/* Links nur das Bildsymbol für den Hintergrund (heller Look, shell/BackdropPicker.tsx); kein Spielname, Chronik nur über das Menü (Wunsch Pascal 17.12.2026). */}
          <span className="dashx-foot-l">
            {settings.colorMode !== 'dunkel' && <BackdropPicker settings={settings} onSettings={onUpdateSettings} year={new Date(g.calendar.currentDate).getUTCFullYear()} />}
          </span>
          <span className="dashx-foot-c">SAISON {g.season}</span>
          <span className="dashx-foot-r" />
        </footer>
      )}

      </Fragment>

      <PopupLayer g={g} settings={settings} onSettings={onUpdateSettings} rerender={rerender} q={q} f={flags} due={due}
        calLive={calLive} canContinue={!seasonOver && !mustRead} setRunning={setRunning} quickSim={quickSim} startText={startText} finishText={finishText} setScreen={setScreen}
        w={{
          chronicleOpen, closeChronicle: () => setChronicleOpen(false),
          showSettings, closeSettings: () => setShowSettings(false),
          saveLoadMode, closeSaveLoad: () => setSaveLoadMode(null),
          clubEditorOpen, closeClubEditor: () => setClubEditorOpen(false),
          currentSlot, doSave, onLoad,
          contractReq, closeContract: () => { setContractReq(null); rerender(); },
        }} />
      <Fragment key={`side-${lang}`}>
      {/* Spielergespräch von überall (Spielerprofil, Rechtsklick-Menü): views/squad/talk/talkOpen.ts */}
      <PlayerTalkHost g={g} onChange={rerender} />
      {/* Begleitete erste Saison: Hinweise des Co-Trainers unten rechts (game/coachGuide.ts). */}
      <CoachGuideCard g={g} screen={screen} running={running || view !== 'club'} setScreen={(s) => setScreen(s as Screen)} />
      {/* Erfolge: Prüfung nach jedem Tag + Hinweis beim Freischalten, Liste über Menü › Erfolge. */}
      <AchievementToast g={g} slot={currentSlot} onOpen={() => setAchOpen(true)} />
      {handoff && <HotSeatHandoff g={g} reason={handoff} onGo={() => setHandoff(null)} />}
      {achOpen && <div className="modal-overlay stw-overlay" onClick={() => setAchOpen(false)}><AchievementsScreen g={g} onBack={() => setAchOpen(false)} /></div>}
      </Fragment>
    </div>
    </CountryProfileProvider>
    </PlayerMenuProvider>
    </ClubProfileProvider>
  );
}
