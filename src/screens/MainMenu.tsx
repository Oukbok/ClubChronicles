import { AppSettings, SaveMeta, listSaves, storageAvailable } from '../engine/save';
import { tr } from '../i18n';
import { desktopApi } from '../engine/saveStore';
import { versionLabel } from '../engine/appVersion';
import { NewGameOptions } from '../types';
import type { Game } from '../game/state';
import { LoadGameScreen } from './LoadGameScreen';
import { SettingsScreen } from './SettingsScreen';
import { AchievementsScreen } from './AchievementsScreen';
import { Suspense, useCallback, useState } from 'react';
import { EditorFrame } from './EditorFrame';
import { lazyNamed } from '../ui/lazyNamed';
import { useBusy } from '../ui/useBusy';
import { CalendarEngine } from '../engine/calendar';

// Assistent „Neues Spiel“ und Datensatz-Verwaltung werden erst beim Öffnen geladen (Code-Splitting).
const newGameScreen = lazyNamed(() => import('./NewGameScreen'), 'NewGameScreen');
const NewGameScreen = newGameScreen.component;
/** Vom Hauptmenü aus im Leerlauf vorladen (App.tsx). */
export const preloadNewGameScreen = newGameScreen.preload;
const loading = <div className="lazy-page" role="status"><span className="lazy-note">Lädt …</span></div>;

// =============================================================================
// STARTBILDSCHIRM (Menü) – „Glanz“ (Mockup 6, Wunsch Pascal 3.12.2026):
// Tribünenfoto mit drei Epochen, links dunkel verlaufen; Wappen + Schriftzug,
// Flutlicht glüht und flackert leicht, Dunst zieht, Bild zoomt langsam;
// rechts die Karte „Weiterspielen“ mit dem zuletzt gespeicherten Stand.
// =============================================================================

/** Flutlichter im Tribünenbild (x/y in % des 16:9-Bildes, s = Größe). */
const LAMPS: [number, number, number][] = [
  [33.2, 27.2, 1], [34.5, 27.2, 1], [49.6, 27.2, 1], [50.4, 27.2, 1], [64.4, 27.2, 1], [65.7, 27.2, 1],
  [76, 16.2, 1.3], [77.5, 16.2, 1.3], [79, 16.2, 1.3], [80.5, 16.2, 1.3],
  [89.3, 16.2, 1.3], [90.8, 16.2, 1.3], [92.6, 16.2, 1.3], [94, 16.2, 1.3],
  [0.6, 35, 0.8], [7.6, 35, 0.8], [17.2, 35, 0.8],
];
export type MenuView = 'main' | 'new' | 'multi' | 'load' | 'settings' | 'editor' | 'achievements';

export function MainMenu({ settings, onNewGame, onLoad, onUpdateSettings }: {
  settings: AppSettings;
  onNewGame: (o: NewGameOptions, prebuilt?: Game) => void;
  onLoad: (slot: string) => unknown;
  onUpdateSettings: (s: AppSettings) => void;
}) {
  const [view, setView] = useState<MenuView>('main');
  const closeEditor = useCallback(() => setView('main'), []);
  const [saves, setSaves] = useState<SaveMeta[]>(() => listSaves());
  const refreshSaves = () => setSaves(listSaves());
  // Weiterspielen: bis das Spiel geladen ist gesperrt, mit Ladekreis (wie im Fenster Spiel laden).
  const [busy, run] = useBusy();

  // Neues Spiel: eigener Vollbild-Assistent statt schmaler Menüspalte.
  // Multiplayer (Hot Seat, game/hotseat.ts): derselbe Assistent mit Mitspielern.
  if (view === 'new' || view === 'multi') {
    return (
      <div className="menu-bg ng-host">
        <Suspense fallback={loading}>
          <NewGameScreen key={view} multi={view === 'multi'} defaults={settings} onBack={() => setView('main')} onStart={onNewGame} onSettings={onUpdateSettings} />
        </Suspense>
      </div>
    );
  }

  const desktop = desktopApi();
  const last = saves[0]; // listSaves() ist nach Speicherzeit sortiert, neuester zuerst
  const quit = () => {
    if (desktop) { desktop.quit(); return; }
    // "Spiel verlassen": Tab/Fenster schließen; sonst Hinweis.
    window.open('', '_self');
    window.close();
    setTimeout(() => alert(tr('Du kannst den Tab jetzt schließen. Dein Fortschritt ist gespeichert, sofern du gespeichert hast.')), 50);
  };

  return (
    <div className="st-start">
      <div className="st-img">
        <img src="assets/start-grandstand.webp" alt="" draggable={false} />
        <div className="st-rays" />
        <div className="st-glow">
          {LAMPS.map(([x, y, sz], i) => (
            <i key={i} style={{ left: `${x}%`, top: `${y}%`, ['--s' as string]: sz, animationDelay: `${(i * 0.73) % 5}s` }} />
          ))}
        </div>
        <div className="st-haze" />
      </div>
      <div className="st-scrim" />
      <div className="st-vignette" />
      <div className="st-grain" />

      {view === 'main' && <>
        {/* Spiellogo „Club Chronicles“ (Pascal 16.12.2026): rundes Bild mit Schriftring. */}
        <img className="st-brand" src="assets/start/club-chronicles-logo.webp" alt="Club Chronicles" draggable={false} />
        <nav className="st-menu" aria-label="Hauptmenü">
          <button className="st-btn" data-tone="new" onClick={() => setView('new')}>Neues Spiel</button>
          <button className="st-btn" data-tone="multi" onClick={() => setView('multi')}>Multiplayer</button>
          <button className="st-btn" data-tone="load" onClick={() => { refreshSaves(); setView('load'); }}>
Spiel laden</button>
          <button className="st-btn" data-tone="settings" onClick={() => setView('settings')}>Einstellungen</button>
          <button className="st-btn" data-tone="data" onClick={() => setView('editor')}>Datensatz-Editor</button>
          <button className="st-btn" data-tone="ach" onClick={() => setView('achievements')}>Erfolge</button>
          <button className="st-btn" data-tone="quit" onClick={quit}>Beenden</button>
        </nav>
        {last && (
          <div className="st-continue">
            <div className="k">Zuletzt gespielt</div>
            <div className="c">{last.clubName}</div>
            <div className="d">Saison {last.season} · {CalendarEngine.formatDate(last.gameDate)}</div>
            <div className="d">Manager: {last.managerName}</div>
            <button className="go" disabled={busy !== null} aria-busy={busy !== null} onClick={() => void run(last.slot, () => onLoad(last.slot))}>
              {busy ? <><span className="ld-spin" aria-hidden /> Lädt …</> : 'Weiterspielen'}
            </button>
          </div>
        )}
        {!storageAvailable() && <div className="st-note">Speichern/Laden ist in dieser Umgebung nicht verfügbar (localStorage gesperrt).</div>}
        <div className="st-version">
          <span>{versionLabel()}</span>
          {desktop && <button onClick={() => { desktop.saves.openFolder(); }}>Spielstand-Ordner öffnen</button>}
        </div>
      </>}

      {view === 'editor' && <EditorFrame onClose={closeEditor} />}
      {view !== 'main' && view !== 'editor' && (
        <div className="st-sub" onClick={(e) => { if (e.target === e.currentTarget) setView('main'); }}>
          {view === 'load' && (
            <LoadGameScreen onBack={() => { refreshSaves(); setView('main'); }} onLoad={onLoad} />
          )}
          {view === 'achievements' && <AchievementsScreen onBack={() => setView('main')} />}
          {view === 'settings' && (
            <SettingsScreen settings={settings} onBack={() => setView('main')} onSave={onUpdateSettings} />
          )}
        </div>
      )}
    </div>
  );
}
