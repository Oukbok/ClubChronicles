# Desktop-Fassung (Electron)

Aus `CLAUDE.md` ausgelagert (12/2026), Inhalt unverändert. Inhalt: Fenster, Spielstände als Dateien, Version, Befehle/CI.

## Desktop-Fassung (Electron, Ordner `desktop/` – Windows + Linux/Steam Deck, Ziel Steam)

- Alles Nähere in `docs/desktop.md` (Bauen, GitHub-Build + Herunterladen, Testen, Spielstand-Ordner, Fenster/Sicherheit, Patch-Ablauf, Steam anbinden). Eigene `desktop/package.json` + `package-lock.json` (Electron, electron-builder); `desktop/node_modules` und `desktop/release` nie einchecken. Name „Club Chronicles“ (seit 6.12.2026, Fenster, Verknüpfung, `productName`, Programmsymbol = Taktiktafel). Benutzerordner `Club Chronicles` (`desktop/userdir.cjs`): beim ersten Start wird der jüngste alte Ordner (`Pitchside`, `Legacy FC`, sonst `1975 A Football Manager`) kopiert (alter bleibt als Sicherung), Test `npm run test:userdir`.
- `desktop/main.cjs` (Fenster 1920×1080, kleiner Arbeitsbereich → maximiert, `app://fm1975/`, CSP im Protokoll-Handler, F11/Alt+Enter, kein Menüband im Release, Einzelinstanz, Rückfrage beim Schließen im Spiel, sperrt Netz-Anfragen), `preload.cjs` (`window.clubChroniclesDesktop`), `saves.cjs` (Dateien `<userData>/saves/<slot>.fm1975save` gzip + `.bak` + `.meta.json`, atomar), `sync-version.cjs`.
- Im Spiel: `desktopApi()` aus `engine/saveStore.ts` (null im Browser) – genutzt in `engine/save.ts` (Speicherort, Umzug IndexedDB/localStorage → Dateien), `ui/DisplayFrame.tsx` (Vollbild), `App.tsx` (`setInGame`), `screens/MainMenu.tsx` (Beenden, Spielstand-Ordner). Neue Desktop-Funktion: `preload.cjs` + `ipcMain` in `main.cjs` + `DesktopApi`-Typ.
- **Version**: einzige Quelle `package.json` → `scripts/build.mjs` setzt `__APP_VERSION__`/`__APP_BUILD__` (Git-Kurzhash · Datum) → `engine/appVersion.ts` → Hauptmenü unten links (`.st-version`), `dist/version.json`; Desktop übernimmt sie mit `npm run sync`. Änderungen je Version in `CHANGELOG.md`.
- Befehle: `cd desktop && npm ci && npm run dist:win | dist:linux | dist:dir | dist:win:zip | start`; `npm run test:desktop` (Hauptordner; Dateiablage immer, App-Teil nur mit Build/Electron, sonst übersprungen; ≈ 1 min). CI `.github/workflows/desktop.yml` (jeder Push auf main außer Doku, Tag `v*`, von Hand; Artefakte Windows-Installer/-Portable/Linux, 14 Tage). App-Teil des Tests braucht `playwright` (`npm i --no-save playwright`).
- **Steam** (12/2026, aus bis zur App-ID): `desktop/steam.cjs` (App-ID aus `desktop/steam.json`/Umgebung, `steamworks.js` optional, Testbetrieb `CLUB_CHRONICLES_STEAM_FAKE`), Brücke `engine/steamBridge.ts`; Erfolge `game/achievements/` + `ui/achievements.ts` (Startbildschirm/Zahnrad › Erfolge, Hinweis `shell/AchievementToast.tsx`), Workshop für Datensätze `data/dataset/workshop.ts` + Editor › Datensätze (`editor/sections/home/WorkshopBar.tsx`). Anleitung `docs/steam.md`, Tests `npm run test:steam`, `npm run test:achievements`, `tests/achievements-shots.mjs`.


## Aus CLAUDE.md übernommen (17.12.2026)
Diese Zeilen standen bis 17.12.2026 in CLAUDE.md und gelten weiter.

- Electron-Hülle für Windows/Linux/Steam Deck; Spielstände als Dateien, Version aus `package.json`. Anleitung `docs/desktop.md`, Überblick → `docs/systems/desktop.md`.
