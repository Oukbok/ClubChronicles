# Club Chronicles – Arbeitsanleitung für Claude

Browser-/Desktop-Fußballmanager **„Club Chronicles“** (Repo Oukbok/ClubChronicles, früher FM1975): Start 1975, Verein über Jahrzehnte mit sich ändernden Regeln führen. React 18 + TypeScript, esbuild, kein Backend. Spielstände über `SaveBackend` (`engine/saveStore.ts`: Browser IndexedDB, Desktop Dateien), Einstellungen in localStorage.
- **Unsichtbare Kennungen nie umbenennen** (Spielstände hängen daran): Speicherschlüssel `fm1975*`/`fm1980_*`, IndexedDB-Namen, `app://fm1975/`, Live-Adresse, NSIS-`guid`. Im Spiel keine echten Marken wie „Football Manager“/„FM“. Name, Logo, Endungen, Benutzerordner → `docs/systems/rules.md` › Name und Kennungen.
- Live: https://fm1975.pas-franke.workers.dev – Cloudflare Workers baut jeden Push auf `main` (`npm run build`, Ausgabe `dist`).

## Befehle
- `npm run check` – Typprüfung, **0 Fehler**. `npm run build` – Build nach `dist/`. `npm run dev` – http://localhost:5173.
- `npm run test:ui` Rauchtest, `test:popups` Fenstergrößen, `test:walk` Saison wie ein Spieler, `test:season [n]` Saison ohne UI, `test:savecompat` Spielstand-Kompatibilität, `test:audit` Seiten-Check in 4 Größen, `test:newgame-repro`.
- `node scripts/sim.mjs <n>` Balance-Bericht, `node scripts/matchbench.mjs [n]` Match-Engine.
- **Alle weiteren Befehle, Test-Vorlagen (`node scripts/make-test-saves.mjs`, 1980–2030), Umgebungsvariablen → `docs/systems/commands.md`**; system-eigene Tests in der jeweiligen `docs/systems/`-Datei.

## Wo liegt was (nur die betroffene Datei lesen, nicht breit suchen)
Alles unter `docs/systems/`:
- `architecture.md` App, Modul-Zustand/IDs, Shell, Navigation, Suche, Speicherort · `workflow.md` Weiter-Knopf, Fensterkette, Spielstandformat, Test-Vorlagen, Laden/Speichern · `rules.md` feste Vorgaben (Namen, Schriften, Farben, Look) · `design.md` Optik-Details, Knöpfe, Listen, Hover
- `game.md` src/game: Saisonwechsel, Wettbewerbe, Mitarbeiter, Stadion/Gelände-Logik, Sponsoring, Kabine, Briefing, Halle, Trainingslager
- `squad.md` Kader, Meldung, Rollen, Kadergröße · `transfers.md` Transfermarkt, Scouting, Leihen · `youth.md` Jugend, zweite Mannschaft, Spielerfamilien · `national.md` Nationalmannschaften · `negotiation.md` Verhandlungstisch · `agents.md` Spielerberater · `staff.md` Mitarbeiter, Delegation
- `stadium3d.md` Stadion in 3D (Index, Details in `stadium3d/`) · `land.md` Gelände, Stadt, Immobilien, Vereinsviertel
- `finance.md` Finanzen, Geld-Regeln, Gehälter · `media.md` Presse, Fotos, Vorschau, Spielbericht, Pressekonferenzen · `knowledge.md` Wissenssystem · `players.md` Spielerwerte 2.0 · `development.md` Training, Entwicklung · `injuries.md` Verletzungen, Medizincheck
- `awards.md` Ehrungen, Vitrine, Museum · `fans.md` Fans, Rivalitäten · `career.md` Manager-Fähigkeiten, Privatleben, Karriere, Generationswechsel · `competitions.md` Ligen, Pokale, Europapokal, Relegation · `world.md` Realismus, Welt, Startjahr, DDR, Vereinsnamen · `world-leagues.md` Ligaansehen, Auslandsligen, tiefere Ligen, Amateurebenen
- `engine.md` src/engine + src/data · `i18n.md` Sprachschicht (de/en/es/fr/pt/it) · `screens.md` Seiten, Spielstart, Zentrale, Chronik, Co-Trainer · `components.md` Profile, Infokarte, Wappen · `kits.md` Trikots · `matchday.md` Aufstellung, Taktik, Spieltag · `multiplayer.md` Hot Seat · `names.md` Namen, Gesichter · `stars.md` Starspieler, echte Kader · `dataset.md` Datensätze, Editor · `desktop.md` Electron, Steam (`docs/steam.md`)
- `src/types/index.ts` alle zentralen Typen (groß, gezielt greppen). `src/styles/NN-bereich.css` CSS, Reihenfolge = Kaskade, Tokens in `00-base.css`. `docs/specs/` verbindliche Formeln. `docs/research/` nur bei Bedarf.

## Feste Vorgaben von Pascal (Details → `rules.md`, `design.md`)
- Ordner/Dateinamen englisch; IDs/Schlüssel in Code und Spielständen bleiben deutsch.
- Keine Emojis – nur `<Icon>` (`components/iconPaths.ts`), schlichte Linien über `currentColor`.
- Schriften: Sofia Sans Semi Condensed (`--font-display`), Archivo (`--font-ui`), Roboto Serif (`--np-serif`, Zeitungen); nur lokal aus `fonts/`.
- Keine echten Vereins-/Marken-/Personennamen (`npm run test:realnames`, `test:names`); Verbände/Wettbewerbe neutral (Weltverband, 1. Liga, Meisterliga …).
- Alle Farben über Tokens, keine festen hex/rgba. Einziger Akzent = Vereinsfarbe (`ui/clubAccent.ts`), ohne Verein `--accent-fallback`. Hell = Look „Saphir-Lack“ (`38-sapphire.css`): statt Holz ein Foto je Bereich und Jahrzehnt (`ui/backdrop.ts`, Auswahl links im Footer). Dark Mode als Option: Grund-Tokens „Nachtholz“ (`35-dark.css`), darüber Look „Obsidian-Glas“ (`37-obsidian.css`).
- Währung DM bis 2001, EUR ab 2002. Datum **immer UTC**. Geld: Konto nominal, Preisschilder in 1975-Basis (`fmtPrice`), Gehälter nur über `fmtWage`/`fmtStaffWage` (→ `finance.md`).
- Jede Unterseite = `<DashPage>` mit `DashBox`en, Seite scrollt nie. Neue Seiten in `MENU_STRUCTURE`, Kopf `PageHead`, drittes Menü `ui/SubTabs.tsx`. **Seitenraster** (Wunsch Pascal 17.12.2026): jede Seite denselben Inhaltsbereich wie Kader › Kader (oben Platz fürs dritte Menü), Ränder nur über `--page-top`/`--page-bottom`/`--page-side` (`00-base.css`), Prüfung `npm run test:contentarea`. Text in einer Box nie weiter außen als der Text im Kopfband darüber: Einrückung nur über `--box-px` (Box-Köpfe) / `--band-px` (kleine Kopfbänder), Prüfung `BANDS=1`. Große Popups `modal modal-xl` + `mx-head`/`mx-body`. Szenen-Seiten über `isScene` (`shell/GameShell.tsx`).
- Fenster/Boxen haben feste Größe (kein `height: auto`, Inhalt scrollt intern), nach einem Klick verschiebt sich nichts.
- Umschalter = Segmentleiste (`ui/Seg.tsx`), nie natives `<select>` (immer `ui/Select.tsx`), keine Kreise/Kästchen, keine kleinen Knöpfe.
- Kein farbiger Rand links/oben an Boxen; keine Verläufe aus Vereinsfarben. Akzent nur für Auswahl/aktiven Reiter/eigenen Verein/Hauptknopf. Werte monochrom; verdeckte Werte nie als Zahl.
- i-Hilfen nur über `<InfoTip>` (Texte `data/infoTexts.ts`), öffnen sofort; alle übrigen Hover mit Ladekreis (`ui/hoverRing.ts`), kein Browser-Tooltip.
- Spielertabellen einheitlich nach `views/transfers/MarketTable.tsx` (`FaceThumb`, `PosBadge`, `.mk-ov`, Sterne).
- Alle Vereine werden simuliert. „Ist Mensch“ nur über `isHumanClub` (`game/humanData.ts`); Daten des menschlichen Managers gebündelt je Manager. Änderungen minimal und nicht-destruktiv.
- **Wiki-Pflicht:** neue/geänderte Mechanik → Artikel in `src/data/wiki.ts`.

## Arbeitsweise
- Vor dem Commit: `npm run check` (0 Fehler) + `npm run build`; bei UI-Änderungen `npm run test:ui`, bei Fenstern `npm run test:popups`. Push-Hook `.githooks/pre-push` prüft Konfliktmarken und Typfehler.
- **Spielstandformat ändern:** neue Felder nur optional, Umstellung als idempotente `migrate…` in `game/loadMigrations.ts` (`SAVE_VERSION` in `engine/save.ts`); danach `test:savecompat` + `test:season`.
- Neue Bildwünsche in `docs/images/IMAGES.md` eintragen, immer mit gezeichnetem Ersatz.
- Dateien < 600 Zeilen; neue Seite = neue Datei unter `src/views/<bereich>/`.
- **Diese Datei ist nur ein Index** (Ziel < 16k Zeichen, sie wird jede Sitzung geladen): kein Verlauf („Wunsch Pascal am …“), keine Details. Neue Systeme ausführlich in `docs/systems/`, hier höchstens eine Zeile. Regeln für Agenten: `docs/arbeitsregeln.md`.

## Offene Wünsche (Backlog)
- Gesichtsbilder erzeugen (Anleitung `docs/images/IMAGES.md` Abschnitt 2); Gesichter auch im Trainerteam/Vorstand (`PlayerAvatar staff`).
- Desktop: Code-Splitting unter `app://` (`desktop/main.cjs`, `corsEnabled` + JS-MIME) mit echter Electron-Fassung prüfen.
