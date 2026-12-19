// Reihenfolge = Kaskade (wie frueher in einer Datei). Neue Bereiche hinten anhaengen.
import './00-base.css';
import './01-misc-widgets.css';
import './02-startmenu.css';
import './03-squad-table.css';
import './04-news.css';
import './05-wiki.css';
import './06-training.css';
import './07-rating-ceremony.css';
import './08-lineup-match.css';
import './09-finances.css';
import './10-youth.css';
import './11-facilities.css';
import './12-cup.css';
import './13-staff-marketing-calendar.css';
import './14-navigation.css';
import './15-header-menu.css';
import './16-player-modal.css';
import './17-club-modal.css';
import './18-header.css';
import './19-dashboard.css';
import './20-club-editor.css';
import './21-player-profile.css';
import './22-pages.css';
import './23-match-screen.css';
import './24-newgame.css';
import './24-newgame-steps.css';
import './25-theme.css';
import './26-winter.css';
import './26-grounds.css';
import './27-briefing.css';
import './28-season-intro.css';
import './28-stadium.css';
import './28-plan-tiles.css'; // Stadion-Planer: Wert-Kacheln ‹ ›, Zahlenfeld Logen (Wahl Pascal 14.12.2026)
import './28-fans.css';
import './28-draw.css';
import './28-indoor.css';
import './28-transfer2.css';
import './28-subtabs.css'; // drittes Menü (ui/SubTabs.tsx)
import './28-pool.css'; // Transfermarkt › Spielerpool/Scouting
import './28-registration.css'; // Kader › Kader: Registrierung (Box + Popup)
import './28-estimate.css'; // geschätzte Werte fremder Spieler (Spannen)
import './28-market.css'; // Transfermarkt › Transfermarkt (Spielertabelle)
import './28-playerlist.css'; // Spielerlisten nach dem Design-Vorbild (components/playerList/)
import './28-squadviews.css'; // Aufstellung › Kaderliste: Ansichten + Umschalter (Mockups 12/2026)
import './28-marketinfo.css'; // Transfermarkt › Spielerinfo-Box rechts neben der Tabelle
import './28-watchlists.css'; // Transfermarkt › Beobachtung (eigene Listen)
import './28-national.css'; // Wettbewerbe › Nationalteams
import './28-nationscup.css'; // Wettbewerbe › Weltmeisterschaft / Europameisterschaft
import './28-ranking.css'; // Weltrangliste (Länderprofil + Wettbewerbe › Nationalteams)
import './28-private.css'; // Privat (Familie, Freizeit, Vermögen)
import './28-private-wealth.css'; // Privat › Vermögen: Fotobühnen mit Betragsfeld
import './28-private-leisure.css'; // Privat › Freizeit: Planung, Fenster
import './28-briefing2.css'; // Zentrale › Briefing (Archiv im Zeitungslayout)
import './28-briefing-article.css'; // Zentrale › Briefing: Artikel im Popup
import './28-briefing-window.css'; // Saison-Briefing-Fenster „Seitenreiter“
import './28-sponsor.css';
import './28-sponsor-events.css'; // Sponsor-Ereignisse: Stimmung, Partner & Ereignisse, Fenster 04–07 (Wahl Pascal 15.12.2026)
import './28-positions.css';
import './28-leagues.css';
import './28-worldcups.css'; // Wettbewerbe › International › Welt
import './28-calendar.css';
import './28-calpage.css'; // Kalenderseite (Zentrale › Kalender): Heute, Kürzel, ruhige Flächen
import './28-calplan.css'; // Kalender › Planungs-Popup (calendar/PlanModal.tsx)
import './28-meeting.css'; // Kabine › Mannschaftsversammlung (squad/dressingRoom/MeetingModal.tsx)
import './28-result-stage.css'; // Ergebnis-Fenster „Foto-Glas“ (calendar/plans/ResultStage.tsx)
import './28-halftime-talk.css'; // Textmodus › Halbzeit: Kabinenansprache (match/changes/HalftimeTalkPage.tsx)
import './28-dressing-room.css';
import './28-training.css';
import './28-training3.css';
import './28-icons.css';
import './28-camp.css';
import './28-camp2.css';
import './28-camp3.css'; // Trainingslager-Planer: Prüfliste, Kalender mit Terminen, Reisegruppe
import './28-photo.css'; // Foto-Stil: Fotobühne, Fotokarten (ui/photo/PhotoKit.tsx)
import './28-marketing-cards.css'; // Finanzen › Marketing: Werbekanäle als Fotokarten
import './28-club-overview.css'; // Verein › Verein im Foto-Stil
import './28-training4.css'; // Training im Foto-Stil (views/training/trainingKit.tsx)
import './28-training-staff.css'; // Training › Trainerteam + Mitarbeitermarkt (views/training/staff/)
import './28-training-groups.css'; // Training › Trainingsplan › Trainingsgruppen (views/training/plan/GroupsTab.tsx)
import './28-youthcomp.css';
import './28-euro2.css';
import './28-status2.css';
import './28-misc.css';
import './28-opponent.css';
import './28-fixtures.css';
import './28-engine.css';
import './28-tactics.css'; // Taktik-Seite: Tafel, Anweisungen, Eingespieltheit
import './28-tactic-wizard.css'; // Taktik: „Neue Taktik erstellen“ (Grundidee, Offensiv, Defensiv) + Feld mit Punkten
import './28-tactics-r4.css'; // Taktik-Seite Runde 4: Kacheln, Übersicht, Fenster je Anweisung und je Spieler
import './28-staff.css'; // Mitarbeiter: Stellenplan, Arbeitsmarkt, Profil, Verhandlung
import './28-press.css';
import './28-rows.css';
import './28-ratings.css';
import './28-dash2.css';
import './28-profile2.css';
import './28-profile-tabs.css'; // Spielerprofil-Reiter im Foto-Stil (components/player/TabStage.tsx)
import './28-retired.css'; // Ehemalige Spieler mit Eckdaten (components/player/RetiredStubModal.tsx)
import './28-stepboxes.css';
import './28-playercard.css'; // Spieler-Infokarte (components/playerCard/)
import './28-transfer3.css';
import './28-prematch.css';
import './28-pressconf.css'; // Pressekonferenz (screens/pressConf/)
import './28-textmode2.css';
import './28-report.css'; // Spielbericht im Textmodus-Look (views/matchday/report/)
import './28-awards.css';
import './28-gala.css';
import './28-gala-programme.css'; // Gala ab 1990 als Programmheft (Wahl Pascal 12.12.2026)
import './28-promises.css';
import './28-talk.css';
import './28-trophies.css';
import './28-trophy3d.css'; // Pokale in 3D (trophy3d/)
import './28-merch.css';
import './28-ledger.css';
import './28-credit.css';
import './28-tickets.css';
import './28-budget.css';
import './28-pyramid.css';
import './28-leaguerep.css';
import './28-coef.css'; // Wettbewerbe › International › Fünfjahreswertung
import './28-reprank.css'; // Wettbewerbe › International › Ruf
import './28-country.css'; // Länderprofil (components/country/)
import './28-natjob.css'; // Nationaltrainer: Seite, Widgets, Kopfleisten-Umschalter, Assistent
import './28-faces.css';
import './28-career.css';
import './28-career-binder.css'; // Karriere › Bilanz als Ringmappe
import './28-linechart.css';
import './28-honours.css';
import './28-legacy.css'; // Museum, Vermächtnis (views/club/legacy/)
import './28-mgrskills.css'; // Manager-Fähigkeiten (views/private/SkillsView.tsx)
import './28-leadermark.css';
import './28-negotiation.css'; // Verhandlungstisch: Spieler, Vereine, Mitarbeiter (screens/negotiation/)
import './28-loans.css'; // Transfermarkt › Leihen
import './28-scoutx.css'; // Scouting 2.0: Software & Abos, Scouts im Ausland, Jugendcamps
import './28-refusal.css'; // Absage-Fenster: Spieler viel zu gut für den Verein
import './28-search.css'; // Suche in der Kopfleiste (shell/search/)
import './28-gameover.css'; // Spielende nach dem Abstieg aus der untersten Liga (screens/GameOverScreen.tsx)
import './28-lazy.css';
import './28-empty.css'; // einheitlicher leerer Zustand (ui/DashPage.tsx Empty)
import './29-look.css'; // ruhige Gesamtoptik
import './29-buttons.css'; // Knopf-System + Auswahlliste (Tokens --btn-*/--sel-*)
import './30-theme.css'; // Grundlage: Look „Ruhig Flutlicht“ (nur Tokens)
import './28-kits.css'; // Trikots: KitImage + Trikot-Editor (.kt-*)
import './31-dossier.css'; // Look „Akte 1975“ (Papier, Dunkelblau, Vereinsfarbe als Akzent)
import './31-desk.css'; // Tischplatte: Holz als Seitenhintergrund, Boxen als Papier (ui/desk.ts)
import './31-saves.css'; // Spielstände: gemeinsames Fenster Laden/Speichern (components/SaveBrowser.tsx)
import './31-settings.css'; // Einstellungen: Papierfenster mit Reitern (screens/SettingsScreen.tsx)
import './31-achievements.css'; // Erfolge (screens/AchievementsScreen.tsx) + Hinweis im Spiel
import './31-coachguide.css'; // Begleitete erste Saison: Co-Trainer-Karte unten rechts (shell/CoachGuideCard.tsx)
import './31-rating.css'; // Auf- und Abwertungsrunde: Papierfenster „Analyse“ (screens/rating/)
import './31-profiles.css'; // Vereins-/Länderprofil im Aufbau des Spielerprofils (.cmx-modal)
import './31-profile-page.css'; // Profile als eigene Seite statt Fenster (ui/profilePage.ts)
import './32-scroll.css'; // Bildlaufleisten außerhalb des Inhalts (scrollbar-gutter + Rand)
import './33-picked.css'; // gewählte Auswahl-Boxen: Navy gefüllt, Schrift hell (Tokens --pick-on-*)
import './33-row-highlight.css'; // markierte Zeilen + eigener Verein: Navy gefüllt (Wahl Pascal 11.12.2026)
import './33-unified-screens.css'; // Neues Spiel, Saisonauftakt, Auslosung im Spiel-Look (Wahl Pascal 12.12.2026)
import './33-compact.css'; // kleine Flächen (Steam Deck, 1366×768) über [data-ui] am Spielrahmen
import './33-hotseat.css'; // Hot Seat: Übergabe-Bildschirm + „Am Zug“ (shell/HotSeatHandoff.tsx)
import './33-tables.css'; // Tabellen einpassen: enge Zellen, Kurzköpfe, Spalten nach data-pri (ui/stableTables.ts)
import './33-tabbars.css'; // Reiterleisten als Segmentleiste (Wahl Pascal 15.12.2026, Mockup 01)
import './35-dark.css'; // Dark Mode „Nachtholz“, nur mit data-theme="dark" an <html> (ui/theme.ts)
import './37-obsidian.css'; // Dark Mode „Obsidian-Glas“ über Nachtholz (Wahl Pascal 17.12.2026, Mockup 01e)
import './38-sapphire.css'; // Heller Look „Saphir-Lack“: Foto je Bereich, Navy-Lack, Glanzknöpfe (Wahl Pascal 17.12.2026, Mockup 21)
import './39-negotiation-look.css'; // Verhandlungstisch im Hauptdesign (Saphir-Tisch, Wahl Pascal 19.12.2026)
import './36-form-marks.css'; // Form-Marken S/U/N einheitlich (Wahl Pascal 13.12.2026, Mockup 04)
import './36-newscenter.css'; // Newscenter „Stapel“: Liste mit „Wartet auf dich“ + gestapelten Meldungen, Lesebereich (Wahl Pascal 17.12.2026)
import './34-compact-fonts.css'; // zuletzt, erzeugt: node scripts/compact-fonts.mjs (läuft im Build)
