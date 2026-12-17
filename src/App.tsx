import { applyDataset } from './data/dataset/apply';
import { BUILTIN_ID } from './data/dataset/builtin';
import { cachedDataset, hydrateDatasets, onDatasetsChanged } from './data/dataset/storage';
import { hydrateClubOverrides } from './data/clubOverrides';
import { setCurrencyDate, yearOf } from './engine/economy';
import { AppSettings, initSaveStore, loadGame, loadSettings, pruneBuiltinSlots, saveSettings } from './engine/save';
import { desktopApi } from './engine/saveStore';
import { Game } from './game/state';
import { MainMenu, preloadNewGameScreen } from './screens/MainMenu';
import { preloadEarlyParts } from './shell/lazyParts';
import { NewGameOptions } from './types';
import { DisplayFrame, applyDisplayMode } from './ui/DisplayFrame';
import { setDisplayYear, setWagePeriod } from './ui/format';
import { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { lazyNamed } from './ui/lazyNamed';
import { installClickSound } from './ui/clickSound';
import { syncAchievementsToSteam } from './ui/achievements';
import { pullWorkshop } from './data/dataset/workshop';
import { installEllipsisTitles } from './ui/ellipsisTitle';
import { installTitleTips } from './ui/titleTips';
import { installStableTables } from './ui/stableTables';
import { preloadUiTextures } from './ui/imagePreload';
import { applyDesk } from './ui/desk';
import { applyTheme } from './ui/theme';
import { applyGfx3d } from './ui/gfx3d';
import { setCompetitionDate } from './data/competitions/overrides';
import { isChunkLoadError, reloadAfterChunkError, takePendingLoad } from './ui/chunkReload';
import { pressFreqOf, setPressFreq } from './game/pressConf/freq';
import { setCoachGuide } from './game/coachGuide';

// Code-Splitting (scripts/build.mjs): Das Hauptmenü startet ohne die Spiel-Shell, ohne
// Laden-Nachrüstungen und ohne den Spielaufbau. Diese Stücke werden geladen, sobald sie
// gebraucht werden, und im Leerlauf nach dem Start schon vorgeladen.
const shell = lazyNamed(() => import('./shell/GameShell'), 'GameShell');
const GameShell = shell.component;
const loadShell = shell.preload;
const loadMigrations = () => import('./game/loadMigrations');
const loadNewGame = () => import('./game/newGame');
// Bilder des Spielstands vorwärmen (shell/warmImages.ts): Zentrale erscheint ohne Nachladen.
const loadWarm = () => import('./shell/warmImages');

// =============================================================================
// ROOT: Startmenü ⇄ Spiel
// =============================================================================
installClickSound();
installEllipsisTitles(); // gekürzte Texte zeigen beim Zeigen den vollen Text
installTitleTips(); // alle title-Hover mit Ladekreis statt Browser-Tooltip (Wunsch Pascal 12/2026)
installStableTables();

export default function App() {
  const gameRef = useRef<Game | null>(null);
  const [inGame, setInGame] = useState(false);
  const [, setTick] = useState(0);
  const rerender = useCallback(() => setTick((t) => t + 1), []);
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  // Spielstände aus IndexedDB (engine/saveStore.ts) laden, alte localStorage-Stände umziehen;
  // höchstens 4 s warten, dann mit dem weiter, was da ist.
  const [storeReady, setStoreReady] = useState(false);
  useEffect(() => {
    let alive = true;
    const t = setTimeout(() => { if (alive) setStoreReady(true); }, 4000);
    initSaveStore().then(() => pruneBuiltinSlots()).catch(() => {}).finally(() => { if (alive) { clearTimeout(t); setStoreReady(true); } });
    return () => { alive = false; clearTimeout(t); };
  }, []);
  const [currentSlot, setCurrentSlot] = useState<string | null>(null);
  // Desktop-Fassung: Rückfrage beim Schließen des Fensters nur, solange ein Spiel läuft.
  useEffect(() => { desktopApi()?.setInGame(inGame).catch(() => {}); }, [inGame]);

  // Spielweiten Vereins-Override-Store (IndexedDB) einmalig beim Start laden und
  // danach neu rendern, damit hochgeladene Wappen/Trikots nach dem asynchronen
  // Laden erscheinen.
  useEffect(() => { hydrateClubOverrides().then(rerender).catch(() => {}); }, [rerender]);
  // Eigene Datensätze (IndexedDB) in den Zwischenspeicher laden.
  // Speichert der Editor (anderes Fenster) einen Datensatz oder wechselt den aktiven, neu einlesen.
  useEffect(() => {
    hydrateDatasets().then(rerender).catch(() => {});
    // Steam (nur Desktop mit Steam, sonst nichts): Erfolge nachtragen, abonnierte Workshop-Datensätze holen.
    syncAchievementsToSteam();
    void pullWorkshop().catch(() => {});
    return onDatasetsChanged(() => { hydrateDatasets().then(rerender).catch(() => {}); });
  }, [rerender]);

  // --- Neues Spiel starten ---
  const startGame = useCallback(async (opts: NewGameOptions, prebuilt?: Game) => {
    // Gewählten Datensatz anwenden (Vereine, Ligen, Geschichte …), dann das Spiel erzeugen
    // (bzw. das im Assistenten für „Willkommen beim Verein“ schon erzeugte übernehmen).
    const ds = cachedDataset(opts.datasetId);
    applyDataset(ds);
    const g0 = prebuilt ?? (await loadNewGame()).createNewGame(opts);
    g0.datasetId = ds?.meta.id ?? BUILTIN_ID;
    g0.datasetName = ds?.meta.name ?? 'Standard (1975)';
    // Interview-Häufigkeit: Vorgabe aus den Einstellungen geht an den Manager im neuen Spiel.
    setPressFreq(g0, pressFreqOf(settings.pressConf));
    // Begleitete erste Saison: Co-Trainer-Hinweise (game/coachGuide.ts), Wahl im Assistenten.
    setCoachGuide(g0, opts.coachGuide !== false && !opts.nationalOnly);
    const calendar = g0.calendar;
    setDisplayYear(yearOf(calendar.currentDate));
    setCurrencyDate(calendar.currentDate);
    await (await loadWarm()).warmGameImages(g0).catch(() => {});
    setCompetitionDate(calendar.currentDate);
    gameRef.current = g0;
    setCurrentSlot(null);
    setInGame(true);
    rerender();
  }, [rerender, settings.pressConf]);

  // --- Spiel laden ---
  // Scheitert das Laden, erscheint eine Meldung (vorher brach es still ab). Fehlen Programmteile,
  // weil inzwischen eine neue Fassung veröffentlicht wurde, lädt die Seite neu und lädt dann weiter.
  const [loadErr, setLoadErr] = useState<string | null>(null);
  const doLoad = useCallback(async (slot: string) => {
    setLoadErr(null);
    try {
      const s = await loadGame<Game>(slot);
      if (!s) throw new Error('Der Spielstand wurde nicht gefunden.');
      (await loadMigrations()).prepareLoadedGame(s.game);
      // Spieltempo aus den Einstellungen (nicht das im Spielstand gespeicherte).
      s.game.calendar.speedMs = loadSettings().speedMs;
      await (await loadWarm()).warmGameImages(s.game).catch(() => {});
      gameRef.current = s.game;
      setCurrentSlot(slot);
      setInGame(true);
      rerender();
    } catch (e) {
      if (isChunkLoadError(e) && reloadAfterChunkError(e, slot)) return;
      console.error('Laden fehlgeschlagen', e);
      setLoadErr(isChunkLoadError(e)
        ? 'Es gibt eine neue Fassung des Spiels. Bitte die Seite neu laden (Strg+F5) und den Spielstand erneut laden.'
        : `Der Spielstand konnte nicht geladen werden: ${e instanceof Error ? e.message : String(e)}`);
    }
  }, [rerender]);
  // Nach dem Neuladen wegen neuer Fassung: begonnenes Laden fortsetzen.
  useEffect(() => {
    if (!storeReady) return;
    const slot = takePendingLoad();
    if (slot) void doLoad(slot);
  }, [storeReady, doLoad]);

  // --- Spiel verlassen (zurück ins Menü) ---
  const exitToMenu = useCallback(() => {
    setInGame(false);
    rerender();
  }, [rerender]);

  const updateSettings = useCallback((s: AppSettings) => {
    setSettings(s);
    saveSettings(s);
    if (gameRef.current) gameRef.current.calendar.speedMs = s.speedMs;
    // Anzeige-Modus direkt im Klick-Kontext anwenden (Fullscreen-API benötigt
    // eine Nutzer-Geste — der "Speichern"-Klick zählt als solche).
    applyDisplayMode(s.displayMode);
    // 3D-Grafik: bei neuer Stufe die erhaltene Stadionansicht verwerfen (sie wird mit der neuen Stufe neu aufgebaut)
    if (applyGfx3d(s)) void import('./views/club/stadium/Stadium3D').then((m) => m.dropKeptStadium()).catch(() => undefined);
  }, []);

  // Anzeige-Modus beim Start bestmöglich wiederherstellen (ohne Nutzer-Geste
  // kann der Browser Vollbild ablehnen — das wird sauber abgefangen).
  useEffect(() => {
    applyDisplayMode(settings.displayMode);
    // Spiel-Stücke im Leerlauf vorladen, damit „Neues Spiel“/„Laden“ nicht warten.
    const t = setTimeout(() => { loadShell().catch(() => {}); loadMigrations().catch(() => {}); loadNewGame().catch(() => {}); preloadNewGameScreen().catch(() => {}); preloadEarlyParts(); loadWarm().catch(() => {}); preloadUiTextures(); }, 400);
    return () => clearTimeout(t);
    // nur einmal beim Mounten
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => { applyDesk(settings.desk); }, [settings.desk]); // Tischplatte (styles/31-desk.css)
  useEffect(() => { applyTheme(settings.colorMode); }, [settings.colorMode]);
  useEffect(() => { applyGfx3d(settings); }, []); // eslint-disable-line react-hooks/exhaustive-deps -- 3D-Grafik beim Start (ui/gfx3d.ts) // Hell/Dunkel (styles/35-dark.css)
  setWagePeriod(settings.wagePeriod); // Gehaltsanzeige landesüblich/Jahr/Monat/Woche (vor dem Rendern der Seiten)
  const content = !storeReady ? <div className="menu-bg" /> : (!inGame || !gameRef.current) ? (
    <MainMenu
      settings={settings}
      onNewGame={startGame}
      onLoad={doLoad}
      onUpdateSettings={updateSettings}
    />
  ) : (
    <Suspense fallback={<div className="lazy-screen" role="status"><span className="lazy-note">Lädt …</span></div>}>
    <GameShell
      game={gameRef.current}
      rerender={rerender}
      currentSlot={currentSlot}
      setCurrentSlot={setCurrentSlot}
      settings={settings}
      onExit={exitToMenu}
      onLoad={doLoad}
      onUpdateSettings={updateSettings}
    />
    </Suspense>
  );

  return (
    <DisplayFrame resolution={settings.resolution} uiScale={settings.uiScale} fontLift={!!settings.fontLift}>
      {content}
      {loadErr && (
        <div className="load-error" role="alert">
          <span>{loadErr}</span>
          <button className="b3 b3-s" onClick={() => setLoadErr(null)}>OK</button>
        </div>
      )}
    </DisplayFrame>
  );
}
