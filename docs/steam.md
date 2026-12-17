# Steam: Erfolge und Workshop (Desktop-Fassung)

Stand 12/2026: **vorbereitet, aber aus**, weil es noch keine Steam-App-ID gibt. Ohne App-ID, ohne laufenden
Steam-Client oder ohne das Paket `steamworks.js` läuft das Spiel genau wie vorher; Erfolge werden trotzdem
im Spiel gezählt und beim ersten Start mit Steam dort nachgetragen.

## Aufbau
- `desktop/steam.cjs` (Hauptprozess): App-ID suchen, `steamworks.js` laden, Steam starten (vor `app.whenReady`,
  wegen des Overlays), Erfolge freischalten, Workshop veröffentlichen/aktualisieren, abonnierte Gegenstände lesen.
  `desktop/main.cjs` meldet die Kanäle `fm:steam:*` an, `desktop/preload.cjs` reicht sie als
  `window.clubChroniclesDesktop.steam` durch.
- `src/engine/steamBridge.ts` (Spiel): `steamApi()`, `steamStatus()`, `steamUnlock()`; findet die Brücke auch aus
  dem Editor-Rahmen (`parent`/`opener`). Im Browser immer „aus“.
- Paket: `steamworks.js` 0.4.0 als optionale Abhängigkeit in `desktop/package.json` (fertige Binärdateien für
  Windows/Linux, `asarUnpack`, macOS-Dateien werden nicht mitgepackt).

## App-ID eintragen (wenn es sie gibt)
Reihenfolge, die erste gefundene gilt:
1. Umgebungsvariable `CLUB_CHRONICLES_STEAM_APPID` (Tests, eigene Builds)
2. `SteamAppId` – setzt der Steam-Client selbst beim Start über Steam
3. `desktop/steam.json`, Feld `appId` (heute `0` = keine) – **hier die echte App-ID eintragen**
4. `steam_appid.txt` im Arbeitsordner bzw. neben der .exe (nur zum Testen außerhalb von Steam)

Im Release-Build startet `restartAppIfNecessary` das Spiel über Steam neu, wenn es direkt gestartet wurde
(nicht, solange eine `steam_appid.txt` daneben liegt).

## Erfolge
- Liste: `src/game/achievements/list.ts` (28 Erfolge in vier Gruppen; `api` = Steam-Schlüssel, **nach dem
  Eintragen bei Steam nie ändern**). Prüfung: `src/game/achievements/check.ts` liest nur den Spielstand
  (Amtszeiten, Vereinsbuch, Spielplan, Pokal-/Europapokalsieger der laufenden Saison, Nationaltrainer,
  Generationen) – gezählt wird nur, was in deiner Amtszeit geschah.
- Ablage: `src/ui/achievements.ts`, localStorage `fm1975_achievements` (gehört dem Spieler, nicht dem
  Spielstand – wie bei Steam). Geprüft wird in der Oberfläche nach jedem Tag (`shell/AchievementToast.tsx`,
  Hinweis unten rechts), nie im Tagesablauf; Test-Vorlagen (`vorlage-*`) schalten nichts frei.
- Anzeige: Startbildschirm › Erfolge und im Spiel Zahnrad › Erfolge (`screens/AchievementsScreen.tsx`,
  CSS `31-achievements.css`).
- Bei Steam eintragen (Steamworks › Stats & Achievements): je Erfolg API-Name, Name und Beschreibung
  (Englisch, Deutsch als weitere Sprache), „Hidden“ wie in der Tabelle, zwei Symbole 256 × 256 (erreicht,
  nicht erreicht; Bildwunsch in `docs/images/IMAGES.md`). Tabelle neu erzeugen:
  `node scripts/run-ts.mjs scripts/steam-achievements.ts` (Markdown) bzw. `--csv`.

| API-Name | Englisch (Steam) | Deutsch | verdeckt |
|---|---|---|---|
| `ACH_FIRST_WIN` | **First Win** – Win your first league match. | **Der erste Sieg** – Gewinne dein erstes Ligaspiel. |  |
| `ACH_FIRST_SEASON` | **One Season In** – Complete a full season. | **Eine Saison im Amt** – Bring eine ganze Saison zu Ende. |  |
| `ACH_BIG_WIN` | **Goal Fest** – Win a league match by five goals or more. | **Schützenfest** – Gewinne ein Ligaspiel mit fünf Toren Unterschied. |  |
| `ACH_UNBEATEN_15` | **Unbeaten Run** – Go 15 league matches in a row without defeat in one season. | **Ungeschlagen** – Bleib in 15 Ligaspielen einer Saison in Folge ohne Niederlage. |  |
| `ACH_PROMOTION` | **Going Up** – Win promotion to a higher division. | **Aufstieg!** – Steig mit deinem Verein in eine höhere Liga auf. |  |
| `ACH_LEAGUE_TITLE` | **Champions** – Win the top-flight league title. | **Meister** – Gewinne die Meisterschaft der höchsten Liga. |  |
| `ACH_CUP_WIN` | **Cup Winners** – Win the national cup. | **Pokalsieger** – Gewinne den Landespokal. |  |
| `ACH_DOUBLE` | **The Double** – Win the league and the national cup in the same season. | **Das Double** – Gewinne Meisterschaft und Landespokal in derselben Saison. |  |
| `ACH_THREE_IN_ROW` | **Three in a Row** – Win the league title three seasons in a row. | **Seriensieger** – Werde dreimal in Folge Meister. |  |
| `ACH_EURO_TITLE` | **European Glory** – Win a European club competition. | **Europas Bühne** – Gewinne einen Europapokal. |  |
| `ACH_EC_TITLE` | **Kings of Europe** – Win the European Champions' Cup. | **Die Königsklasse** – Gewinne den Pokal der Landesmeister bzw. die Meisterliga. |  |
| `ACH_TREBLE` | **The Treble** – Win the league, the national cup and the Champions' Cup in one season. | **Das Triple** – Meisterschaft, Landespokal und Pokal der Landesmeister in einer Saison. | ja |
| `ACH_WORLD_CLUB` | **On Top of the World** – Win the Transatlantic Cup or the Club World Tournament. | **Die Welt erobert** – Gewinne den Transatlantik-Pokal oder das Klub-Weltturnier. |  |
| `ACH_INDOOR` | **Indoor Kings** – Win an indoor final. | **Hallenkönig** – Gewinne ein Hallenfinale. |  |
| `ACH_YOUTH_TITLE` | **Talent Factory** – Win a title with one of your youth teams. | **Talentschmiede** – Gewinne einen Titel mit einer Jugendmannschaft. |  |
| `ACH_FROM_BELOW` | **From the Bottom** – Win the league with a club you took over in the second tier or below. | **Von ganz unten** – Werde Meister mit einem Verein, den du in der 2. Liga oder tiefer übernommen hast. |  |
| `ACH_TITLES_10` | **Trophy Collector** – Win ten major trophies (league, cup, Europe, world). | **Trophäensammler** – Gewinne zehn große Titel (Liga, Pokal, Europa, Welt). |  |
| `ACH_SEASONS_10` | **A Decade** – Manage for ten seasons. | **Ein Jahrzehnt** – Bleib zehn Saisons im Amt. |  |
| `ACH_SEASONS_25` | **Silver Jubilee** – Manage for 25 seasons. | **Silberjubiläum** – Bleib 25 Saisons im Amt. |  |
| `ACH_SEASONS_50` | **Half a Century** – Play 50 seasons. | **Ein halbes Jahrhundert** – Spiele 50 Saisons. |  |
| `ACH_ONE_CLUB` | **One-Club Manager** – Stay at the same club for 15 seasons. | **Vereinstreue** – Bleib 15 Saisons beim selben Verein. |  |
| `ACH_NATIONAL_COACH` | **National Duty** – Take charge of a national team. | **Nationaltrainer** – Übernimm eine Nationalmannschaft. |  |
| `ACH_NATIONAL_TITLE` | **Glory for the Nation** – Win a major tournament with your national team. | **Titel für das Land** – Gewinne mit deiner Nationalmannschaft ein großes Turnier. |  |
| `ACH_WORLD_CUP` | **World Champions** – Win the World Cup as national coach. | **Weltmeister** – Gewinne als Nationaltrainer die Weltmeisterschaft. | ja |
| `ACH_GENERATION` | **The Legacy Lives On** – Hand over the club to the next generation. | **Das Vermächtnis lebt** – Übergib den Verein an die nächste Generation. |  |
| `ACH_MILLENNIUM` | **Into the Millennium** – Start before 2000 and reach the 2000/01 season. | **Ins neue Jahrtausend** – Starte vor 2000 und erlebe die Saison 2000/01. |  |
| `ACH_PRESENT_DAY` | **Present Day** – Start in 1975 and play on into the 2025/26 season. | **In der Gegenwart** – Starte 1975 und spiele bis in die Saison 2025/26. |  |
| `ACH_REUNIFICATION` | **Through the Turning Point** – Start with an East German club and reach the 1991/92 season. | **Über die Wende** – Starte mit einem Verein im Osten und erlebe die Saison 1991/92. |  |

## Workshop für Datensätze
- Editor › Datensätze: Leiste „Steam-Workshop“ (nur Desktop-Fassung; ohne Steam gesperrt mit Grund):
  „Im Workshop veröffentlichen …“ (Titel, Beschreibung, Hinweis zur Fassung, Sichtbarkeit) lädt die Datei wie
  „Exportieren“ hoch (englisch, `.chronicle`, mit Bildern) samt Vorschaubild 512 × 512
  (`editor/sections/home/workshopPreview.ts`). Ungespeicherte Arbeitskopie wird vorher gespeichert. Ein zweites
  Veröffentlichen aktualisiert denselben Gegenstand (Nummer je Datensatz in localStorage
  `fm1975_workshop_items`). „Abonnierte holen“ liest abonnierte Gegenstände in die Bibliothek.
- Abonnierte Datensätze holt das Spiel auch beim Start (`App.tsx` → `pullWorkshop`, `data/dataset/workshop.ts`):
  neue und geänderte (Zeitstempel) kommen in die Bibliothek, gleiche ID wie ein vorhandener Datensatz → eigene
  ID; Herkunft in `fm1975_workshop_subs`. Eigene Gegenstände werden nicht doppelt eingelesen.
- Bei Steam einschalten (Steamworks › Workshop › General): „Enable ugc upload“, Speicherkontingent je Nutzer
  (Datensätze mit Bildern bis einige Hundert MB), Sichtbarkeit des Workshops, Schlagwort `Dataset`; danach
  Workshop-Seite gestalten und veröffentlichen. Steam verlangt beim ersten Hochladen die Zustimmung zur
  Workshop-Vereinbarung – das Spiel öffnet dann die Seite des Gegenstands im Steam-Client.

## Testen
- `npm run test:steam` – `desktop/steam.cjs` ohne Electron: ohne App-ID aus, App-ID-Quellen, Testbetrieb mit
  Ersatz (`CLUB_CHRONICLES_STEAM_FAKE=<ordner>`: Erfolge in `achievements.json`, Workshop in `workshop/<nr>/`).
- `npm run test:achievements` – Liste, neues Spiel, Vorlage nach 25 Jahren, Ablage.
- `npm run build && node tests/achievements-shots.mjs [ordner]` – Screenshots Erfolge (Start, Spiel mit Hinweis),
  Editor mit Steam-Ersatz (Veröffentlichen), ohne App-ID (gesperrt), Browser (keine Leiste).
- Echte Desktop-Fassung im Testbetrieb: `CLUB_CHRONICLES_STEAM_FAKE=/tmp/steam npm start` (im Ordner `desktop/`).
- Mit echtem Steam (sobald es die App-ID gibt): `steam_appid.txt` mit der App-ID neben die .exe, Steam-Client
  starten, Spiel starten – Overlay mit Umschalt+Tab, Erfolge im Steam-Profil.
