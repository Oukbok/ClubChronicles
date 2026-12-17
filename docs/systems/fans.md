# Fans, Rivalitäten & Fanszene (12/2026)

Ergänzt das Vereinsumfeld (`engine/environment.ts`, `game/environmentGame.ts`: Stimmung, Mitglieder, Leitbild, feste Derbygegner `findRivals`). Nur der eigene Verein; alles in optionalen Feldern von `g.environment` (`feuds`, `scene`, `favs`, `fanScan`, `feudTies`), angelegt beim ersten Aufruf von `ensureFanState` – keine Migration nötig, Vereinswechsel setzt `g.environment` ohnehin zurück (`careerSwitch.ts`).

## Rivalitäten aus der Spielgeschichte
- Rechnung `engine/rivalry.ts`: `Feud` (Hitze 0–100, Ursprung, Spitze, bis 8 Anlässe), `addFeudEvent` (Grundwert je Anlass `FEUD_HEAT` × Skala × Sättigung `1 − heat/140`, höchstens 8 Rivalitäten), `coolFeuds` (Saison ohne Anlass: × 0,75 − 3, Sockel 20 nach Spitze ≥ 70, vergessen unter 12), Stufen Spannung < 40 ≤ Rivalität < 70 ≤ Erzfeind, `feudWeight` (Gewicht eines Spiels für die Stimmung).
- Anlässe in `game/rivalryGame.ts`:
  - täglich `fansDaily` (day.ts, nach `groundsDaily`): Finals und Pokal-Aus ab Viertelfinale in Landespokal/Europapokalen (`scanCups`, ausgewertete Begegnungen in `feudTies`), Liga-Ergebnisse mit ≥ 4 Toren Unterschied (`scanLeague`), Zugänge, die anderswo ≥ 6 Jahre waren (`scanArrivals`, über `history.transfers`/`stations`), Abgänge von Publikumslieblingen (`scanDepartures`, Abgleich mit `env.favs`; verliehen = kein Abgang; fehlt der Spieler: `retiredPlayer` → Abschied, sonst Ausland).
  - Saisonwechsel `fansSeasonChange` (aus `environmentSeasonChange`, Tabelle der alten Saison liegt noch vor): Titel-/Aufstiegsrennen (Platz 1/2 ≤ 3 Punkte), danach Abkühlen, Fanszene weiterentwickeln.
- Wirkung: `rivalWeight` gewichtet Derbys in `monthlyEnvironmentUpdate`; `isRivalOfMine` → Hochrisikospiel/Ausschreitungen in `groundsGame.ts` `scanMatches` und Polizeiwarnung in `clubEventsGame.ts`; `archFoes` (≥ 70) stehen in `playerWishesGame.ts` `rivalsOf` vorn – in beide Richtungen (Erzrivalen-Ablehnung, Versprechen „kein Verkauf an Rivalen“).
- Nachrichten bei neuer Stufe (Rivalität/Erzfeind), bei Abgang/Abschied eines Lieblings.

## Fanszene je Epoche
- Rechnung `engine/fanScene.ts`: Gruppen `fanclub`/`hools`/`ultras`/`familie`/`online`; Gewichte je Jahr und Land `eraWeights` (Ultras-Start `ultrasFrom`: Italien 1968, Südeuropa/Südamerika 1984, Mitteleuropa 1995, Britische Inseln 2012, Rest 2000; Hooligan-Stärke je Land), erfundene Namen `groupName` (Stadt/Farbe/Jahr, keine echten Gruppen), Monatsschritt `stepScene` (Zielwert je Gruppe `groupTarget`), Beitrag zur Stimmung `sceneMood` (±6), Risiko-Faktor `sceneRisk` (0,7–1,8), Anzeige `groupMoodWord`, `upcomingShift`.
- Monat `fansMonthly` (aus `monthlyEnvironmentUpdate`): Eingaben Stehplatzpreis gegen Referenz, Investor/Mehrheitseigner, Namensrechte, Ausschreitungen des Vormonats (`grounds.log`), Stadionkomfort gegen Anspruch; Ereignisse höchstens alle 3 Monate (Choreo, Stimmungsboykott, Polizeiwarnung Hooligans bis 2007, Fanclub-Jubiläum im August).
- Saisonwechsel `evolveScene`: Anteile wandern 35 % Richtung Epoche, neue Gruppe ab Gewicht 0,04 (Nachricht), Auflösung unter 0,02 (Fanclubs nie).

## Publikumslieblinge / Identifikationsfigur
- Nur mit besonderer Leistung (Wunsch Pascal 12/2026): `favReasons` = ≥ 6 Spielzeiten am Stück und ≥ 150 Einsätze (`clubMerit` aus den Stationen, `MERIT_MIN_APPS`) plus ein Verdienst – `meritReasons` (Notenschnitt ≥ 5,9, ≥ 60 Tore, ≥ 300 Einsätze) in `engine/playerTraits.ts`, dazu Kapitän (`tactics.captainId`) oder großer Titel in der Zeit (`titlesOf`, Meister/Landespokal/Europapokal). Test-Vorlage 25 Jahre: 15 von 108 Spielern mit ≥ 6 Jahren. `favKindOf`: Identifikationsfigur = zusätzlich ≥ 8 Spielzeiten und Loyalität ≥ 80 (das Merkmal verlangt dieselben Verdienste ohne Kapitän/Titel), sonst Publikumsliebling. Gewicht 1 bzw. ½. Zugänge zählen nur als „Idol abgeworben“, wenn sie beim alten Verein dieselben Verdienste hatten.
- Stimmung: `favMood` +1,5 je Gewicht (max +4,5) über `fansMoodBonus` im Zielwert; Gruppenlaune Fanclubs/Ultras.
- Abgang: Rivale −12, anderer Verein im Land −6 (+ Rivalität), Ausland −4, vereinslos −3, Karriereende +3 (× Gewicht).

## Oberfläche
- Verein › Fans hat drei Reiter (`ui/SubTabs.tsx`, Schlüssel `fans-tab`): Überblick (`views/club/fans/FansOverview.tsx`, Foto-Stil seit 12.12.2026: Leitbild-Bühne, Heimspiele als Fotokarten, die zwei heißesten Rivalen, Mitglieder-Säulen), Rivalitäten (`views/club/fans/RivalryTab.tsx`: Liste mit Hitze-Balken, Geschichte, direkter Vergleich `h2hOf`), Fanszene (`views/club/fans/FanSceneTab.tsx`). CSS `styles/28-fans.css` (`.fx-*`).
- i-Hilfen `rivalitaet`, `direkterVergleich`, `fanszene`, `publikumsliebling`; Wiki `environment-rivals`.

## Test
`npm run test:fans` (`tests/fans-test.ts`): Hitze/Abkühlen, Szene je Epoche/Land, Namen, Finale → Rivalität, Idol zum Rivalen → Stimmung/Erzfeind/Spielerwünsche, Saisonwechsel, eine Saison im Tageslauf.

## Im 3D-Stadion
Die Spieltagsansicht (Verein › Stadion › Spieltag) zeigt Schals, Fahnen, Choreos und Pyro nach Fanszene, Epoche und Rivalität mit dem nächsten Heimgegner (`game/stadiumFans.ts`, `engine/fanDisplay.ts`) → `docs/systems/stadium3d.md` Abschnitt „Fans und Choreos“.

## Offen
- Rivalitäten nur aus Sicht des eigenen Vereins (KI-Vereine untereinander nicht).
- Abstiegsduelle/Relegation erzeugen noch keine Rivalität.
- Pressekonferenzen (eigener Thread) können `rivalViews`/`env.scene` für Fragen nutzen.


## Aus CLAUDE.md übernommen (17.12.2026)
Diese Zeilen standen bis 17.12.2026 in CLAUDE.md und gelten weiter.

- Fans, Rivalitäten & Fanszene: Rivalitäten aus der Spielgeschichte, Fanszene je Epoche, Publikumslieblinge/Identifikationsfigur → `docs/systems/fans.md`
