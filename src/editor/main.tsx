// Einstieg des Datensatz-Editors (eigene Seite unter /editor/, gebaut als zweiter
// esbuild-Einstieg). Nutzt die Design-Tokens und Bausteine des Spiels (Papier, Dunkelblau,
// eine Akzentfarbe, Knöpfe, Gesichter, Sterne) plus eigene Editor-Styles (Umbau 12/2026).
import React from 'react';
import ReactDOM from 'react-dom/client';
import '../styles/00-base.css';
import '../styles/28-kits.css';
import '../styles/28-faces.css';
import '../styles/28-market.css';
import '../styles/29-look.css';
import '../styles/29-buttons.css';
import '../styles/30-theme.css';
import '../styles/31-dossier.css';
import './editor.css';
import './styles/theme.css';
import './styles/frame.css';
import './styles/records.css';
import './styles/clubs.css';
import './styles/world.css';
import './styles/pool.css';
import './styles/photos.css';
import './styles/europe.css';
import './styles/rules.css';
import './styles/leagues.css';
import './styles/origins.css';
import './styles/press.css';
import './styles/start.css';
import './styles/pick.css';
import './styles/check.css';
import './styles/changes.css';
import '../styles/35-dark.css';
import EditorApp from './EditorApp';
import { initI18n } from '../i18n';
import { loadSettings, SETTINGS_KEY } from '../engine/save';
import { applyTheme } from '../ui/theme';

// Darstellung Hell/Dunkel wie im Spiel (ui/theme.ts); ändert sie sich im Spiel, zieht der Editor nach.
// Nur auf die Einstellungen hören: loadSettings prüft den Speicher mit einem Schreibtest
// (storageAvailable), der in jedem anderen Fenster wieder ein storage-Ereignis auslöst. Zwei offene
// Editoren (Tab + Editor im Spiel) schaukelten sich so endlos auf und froren das Spiel ein.
applyTheme(loadSettings().colorMode);
window.addEventListener('storage', (e) => { if (e.key === null || e.key === SETTINGS_KEY) applyTheme(loadSettings().colorMode); });

// Sprache wie im Spiel (src/i18n).
void initI18n(loadSettings().language).finally(() => ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <EditorApp />
  </React.StrictMode>,
));
