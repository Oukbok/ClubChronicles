# Stadion in 3D – Umfeld: Häuser, Leute, Wege, Gärten, Verkehr, Gelände-Animationen, Vegetation, Wetter

Teil von `docs/systems/stadium3d.md` (Index).

## Häuser je Epoche und Stadt außen herum (14.12.2026, Wünsche Pascal)
- **Häuser je Epoche** (`houses.ts` `houseStyle`, `HOUSE_MODELS`): Jede Parzelle hat ein festes Jahr zwischen 1979 und 2036, in dem
  dort neu gebaut wird. Davor steht ein Haus der Siebziger (oder ein Altbau), danach das Haus seiner Zeit: Bungalow (bis 1988),
  Reihenhaus (bis 2003), Würfelhaus mit Flachdach (danach). Wohnblöcke ab 2016 zur Hälfte als Neubau-Wohnhaus. Das Jahr kommt
  über `StadiumInput.year` (der Betrachter setzt sein `opts.year`). Fehlt ein Modell, bleibt das gerechnete Haus.
- Modelle aus Tripo (eigene Aufträge, erfundene Häuser): `house70`, `terrace90`, `cube10`, `flats20`, `kiosk` (Buden des
  Caterings, `venues.ts`). Noch ohne Farbe und deshalb nicht eingebaut: Altbau (`houseOld`), Bungalow (`bungalow80`),
  Wohnblock (`block60`), Fichte, Linde, Anzeigetafel, Bagger. Namen in `props.ts` `MODELS` ergänzen, sobald die Datei da ist.
- **Aufbereitung**: `prep_model.py` verschweißt jetzt die Nähte vor dem Verkleinern (sonst Splitter), glättet nur bis 40° und
  kann mit `dach=<Anteil>` eine Dachplatte einlegen (das erzeugte Würfelhaus hatte ein eingesunkenes Dach, `dach 0.94`).
- **Unkaufbare Gebiete** (`surroundings.ts`, `neighbourhood.ts` `quarter`): hinter den beiden Grundstücksreihen läuft im
  Norden, Osten und Westen eine Außenstraße, dahinter ein 104 m tiefer Streifen aus Vierteln, gezeichnet wie fremde Grundstücke.
  Ihre Art folgt der Lage (viele Wohnblöcke und Gewerbe auf der Karte = Stadt, viel Wald und Gärten = Rand). Im Süden liegt der
  Streifen hinter Straße und Bahndamm. Sie sind keine `PlotView`, also weder anklickbar noch zu kaufen.
- Bilder: `node tests/stadium3d-shots.mjs test-output/stadium3d epoche`.

## Leute (14.12.2026, Wunsch Pascal: besser aussehen und sich bewegen, ohne die Grafikkarte zu belasten)
- `stadium3d/people.ts` `People`: runde Figuren aus Rumpf, Kopf, Haaren, Ober- und Unterschenkeln, Armen. Beim Gehen schwingen
  Beine und Arme gegengleich, das Knie beugt sich im Vorschwung, der Körper wippt; Stehende wiegen sich leicht.
- **Sechs Netze für alle** (`InstancedMesh`, ein Material): Hemd, Hose, Haut und Haar kommen als Farbe je Figur
  (`setColorAt`). Vorher sechs Netze je Hemdfarbe. `Actor.shirt` (Hex) setzt die Hemdfarbe direkt, sonst gilt `tint`.
- **Fahrgäste** (`Actor.ride`): nur im Zeitfenster `from`–`to` des Umlaufs ihres Wagens zu sehen; sie steigen aus, sobald er
  hält, gehen ihren Weg und verschwinden am Ziel. `transit.ts` `alight` (Bus: Gehweg an der Haltebucht, Straßenbahn: vom
  Bahnsteig zum Gehweg, Zug: Bahnsteig → Treppe → Vorplatz) und `waiting` (Wartende je Haltestelle). Am Spieltag
  (`StadiumInput.crowd` gesetzt) dreimal so viele, zwei Drittel im Hemd der Vereinsfarbe.
- **Straßenbahn**: eigenes Gleisbett mit Schwellen in der Straßenmitte (Hauptstraße jetzt 22 m breit), Bahnsteige zwischen
  Gleis und Fahrspur; Wagen dicht gekuppelt mit Faltenbalg (`actors.ts`).
- Bilder: `node tests/stadium3d-shots.mjs test-output/stadium3d leute`.

## Häuser mit Fassadenbild (12/2026)
Wunsch Pascal 14.12.2026: Die aus Bildern erzeugten 3D-Häuser hatten schiefe Fenster und Türen. Häuser entstehen deshalb so: Die Form wird gerechnet (`stadium3d/facadeHouses.ts`, `skinned`: Wände, Satteldach mit Überstand, Schornstein, Gauben – alle Kanten exakt gerade), die Fassade ist ein gerade von vorn erzeugtes Bild in `images/stadium3d/facades/<name>.jpg` (im Spiel `assets/stadium3d/facades/`). Je Bild gibt es ein Material (`fx…` in `palette.ts`), `look.ts` (`applyFacades`) legt das Bild darauf. `SKINS` nennt je Bild die wahre Wandgröße in Metern, einen Streifen freier Wand (`plain`, für Seitenwände und Giebel) und eine Fensterachse (`col`, Mitte der Seitenwand). Seit 14.12.2026 (Wunsch Pascal: mehr Vielfalt) 17 Bilder: sechs Wohnhäuser, sechs Altbauten, fünf Wohnblöcke (zwei davon Plattenbau mit Flachdach, `flat`); die Variante ist je Parzelle fest gewählt (`HOUSE_SKINS`/`OLD_SKINS`/`BLOCK_SKINS` in `houses.ts`), das Dach je Haus aus `roofs`. Die freie Wand der Seiten wird in wahrer Größe gekachelt und abwechselnd gespiegelt; `plain` darf deshalb keine Fensterläden oder Rahmen anschneiden. Die alten GLB-Modelle dieser Typen werden nicht mehr benutzt. Neue Variante = neues Bild + Name in `FX` (`palette.ts`) + Eintrag in `SKINS` und in der Liste des Haustyps. Bilder ohne Schriftzüge wählen. Bilder vor dem Einbau auf gerade Linien prüfen. Probebilder: `node tests/stadium3d-shots.mjs test-output/stadium3d haeuser`.

Die Außenhülle `stadium3d/hull.ts` (Glasgitter, Lichtfassade, Ringe; `StadiumInput.hull`) ist eine Probe und im Spiel noch nicht angeschlossen (Bilder: Filter `huelle`).

Herausgezoomt flimmerten flach übereinander liegende Flächen gestreift: Die vordere Schnittebene der Kamera wandert deshalb mit der Entfernung (`viewer.ts` `place`).

## Wege der Leute auf dem Vorplatz (12/2026)
Wunsch Pascal 14.12.2026: Figuren sollen auf Wegen gehen, nicht durch Gebäude. Ein Darsteller kann Zwischenpunkte haben (`Actor.via`, `acc.ts`); `people.ts` führt die Figur über alle Punkte und dreht sie an Knicken weich mit. Die Leute zwischen Toren und Einrichtungen (`build.ts`) gehen vom Tor auf einen Rundweg (`stadium3d/paths.ts` `promenade`: fester Abstand 31–36 m hinter der größtmöglichen Tribüne, gleiche Form wie der Vorplatz, zwischen Pflanzbeeten und Baumreihe), dort den kürzeren Weg entlang und enden vor der Einrichtung. Test in `npm run test:stadium3d` (kein Wegpunkt näher als 27 m), Bilder: `node tests/stadium3d-shots.mjs test-output/stadium3d wege`.

## Gärten (14.12.2026)
Wunsch Pascal: Gärten und Rasenflächen in der Qualität der neuen Häuser. `src/stadium3d/gardens.ts` baut je Wohnhaus-Parzelle (Aufruf aus `house()` in `houses.ts`): Plattenweg zur Tür, Blumenrabatten an der Hauswand, Sträucher, Terrasse mit Tisch, Stühlen und manchmal Sonnenschirm, Staudenbeet an der Grenze, Gemüsebeet oder Sandkasten, Obstbäume, Trittplatten zum Schuppen. Grenze zum Nachbarn: Hecke (vorn niedrig, hinten hoch) oder Holzzaun. Alles fest je Parzelle über `hash`. Neue Materialien `flowerRed/Yellow/White/Pink/Violet`, `paved` (Kachel `slabs`), `sand`; `lawn` trägt die Kachel `turf` (feine Halme, dezente Mähstreifen). Garagen gibt es jetzt auch neben Häusern mit Fassadenbild. Probebilder: `node tests/stadium3d-shots.mjs test-output/stadium3d haeuser`.
Kleingärten und Wohnblöcke: Kleingartenkolonie (Wunsch Pascal 17.12.2026 „schöner“) = `neighbourhood.ts` `allotments()`: Außenhecke mit Tor und Schild, gepflasterter Hauptweg, Gartenwege quer, Parzellen etwa 12 × 25 m beidseits der Wege, vorn am Eingang ein Vereinsheim mit Terrasse, Sandkasten, Schaukel, Fahne und Schaukasten (`clubYard`). `gardens.ts` `allotment()` je Parzelle: Hecke oder Lattenzaun mit Törchen (manchmal Rosenbogen), Holzzaun (Staketen oder Jägerzaun) zum Nachbarn, gerader Plattenweg vom Törchen zur Laube, Laube (`laube`, verschiedene Farben/Dächer, Veranda mit Tisch und Stühlen), Gemüse- und Blumenbeete, Sonnenblumen, Liege, Obstbäume (`fruit`), Rabatte, Beerensträucher, Gewächshaus (`glasshouse`, ~35 %), Kompost, Regentonne. Kosten etwa +90 Tsd. Dreiecke je Kolonie; `blockGreen()` gibt den Wohnblöcken Gehweg und Eingangswege mit Beeten und Bank, Hecke zur Straße, Baumreihe, Spielplatz mit Sandkasten und Schaukel, Wäschestangen und Strauchgruppen. Probebilder `haeuser_block`, `haeuser_klein`.

## Rechtsverkehr (14.12.2026)
Pascal: Busse und Straßenbahnen fuhren sichtbar links. Ursache: auf der Südseite zeigt +u nach Westen, die Spur an der Haltebucht lief nach Osten; dazu zeigte das Busmodell mit der Front nach −z. Jetzt fährt die Spur an der Haltebucht nach +u, die Gegenspur nach −u, die Gleise genauso, und das Busmodell wird gedreht (`actors.ts`). Test in `tests/stadium3d-test.ts`: bei Gegenverkehr liegt jedes Fahrzeug rechts vom entgegenkommenden.

## Gelände: Animationen beim Ziehen, Trainingsplatz (14.12.2026)
- Fehler Pascal „beim Scrollen halten alle Animationen an“: die Schleife in `viewer.ts` pausierte, solange gezogen wurde
  (`this.drag`). Sie läuft jetzt beim Ziehen, Drehen und Zoomen weiter.
- Trainingsplatz (`campus.ts`): Mittelkreis als geschlossener Ring aus 48 Stücken mit Anstoßpunkt (vorher 16 gleich
  gerichtete Striche), Tore über `goalFrame` mit Bodenrahmen und Streben nach hinten (große und kleine Tore).
- Spieler im Training sind die Tripo-Spieler des Finaltags: `Actor.player` (0 Vereinstrikot, 1 Leibchen) kennzeichnet sie,
  `trainingSquad.ts` führt sie über `CeremonyModels` (gehen, stehen); `viewer.ts` lädt die Figuren nach und baut dann nur
  die Darsteller neu. Ohne Modelle bleiben die einfachen Figuren aus `people.ts`. Tempo der Läufer 1,25 bis 2,15 m/s,
  weil die Aufnahme ein Gehen ist.

## Vegetation (15.12.2026, Wunsch Pascal: passende, hochwertige Bäume und Grün im Stadion und Umfeld)
- Ordner `src/stadium3d/flora/`: `species.ts` (17 Baumarten mit Form/Höhe/Laub je Jahreszeit, Klima aus Breite/Länge `climateOf`, Jahreszeit aus Datum und Halbkugel `seasonOf`, Mischungen je Klima für Park/Allee/Garten), `geometry.ts` (Kronen aus verformten Ballen mit weichen Normalen und Schatten in den Eckfarben, Blattbüschel-Karten mit Alphatest am Rand, Äste für den Winter; Strauch, Hecke), `instances.ts` (Pflanzen als Instanzen je Art/Variante, ein InstancedMesh je Teil; Wind- und Schnee-Shader über `floraWeather`; ab 330 m einfache Form), `textures.ts` (Blatt-, Rinden-, Hecken-, Blütenbilder im Canvas, nur im Viewer), `grounds.ts` (Allee am Vorplatzrand, Baumgruppen mit Sträuchern, Haine in den Ecken, Hecke innen am Zaun; Beete je Epoche `plazaBed`).
- `Acc.plants` sammelt Pflanzen statt Dreiecken: `plants.ts` `tree()`/`blob()` und `acc.box` mit Hecken-Material legen Instanzen an, `acc.group()` hängt `buildFlora` an. Alte Aufrufer (Häuser, Gärten, Wald, Campus) bekommen so automatisch die neuen Arten.
- Eingabe `StadiumInput.geo` (Stadt, `cityGeo`) und `date` (Spieldatum, von der Stadionseite monatsgenau, damit das Modell nicht täglich neu baut); `setFloraContext` am Anfang von `buildStadium`.
- Pflanzen-Meshes tragen `userData.flora`, sind nicht anklickbar (`raycast` leer); Tests zählen ihre Grundform nicht in die Höhe (`tests/stadium3d-test.ts`). Testseite `window.showFlora(geo, date, …)` zeigt alle Arten nebeneinander.
- Leistung (Ruckeln 15.12.2026): drei Entfernungsstufen ab Stadionmitte (`NEAR` 190 m volle Form mit Schatten, bis `FAR` 330 m einfache Form ohne Schatten, dahinter Fernform: Zwanzigflächner, keine Blattkarten, Strauch = ein Ballen); Heckenstücke außerhalb `NEAR` bis 8 m lang; Hüllkugeln aus den Instanzen (`computeBoundingSphere`), damit Kamera und Sonnenschatten Unsichtbares weglassen. Messung auf der Testseite `window.perf(flora, frames, hide)` (Zeichenaufrufe, Dreiecke je Bild): Umfeld 2025 von 30,5 auf 4,2 Mio. Dreiecke.
- Winter ohne Spieltag (Wunsch Pascal 15.12.2026): `winterWeather` (views/club/stadium/matchWeather.ts) setzt Dez.–Feb. in gemäßigtem/nördlichem Klima Schneefall um 13:30, auch beim Planen (Pascal: Ansicht soll beim Planen nicht wechseln).
- Park statt Vorplatz (Wunsch Pascal 15.12.2026, Vorlagen aus Gemini in project-files `vegetation-3d/gemini/`): `src/stadium3d/park.ts`.
  Umlauf `apronOutline` = 10 m hinter jeder Tribüne einzeln (Seiten +x/+y/−x/−y und vier Kurven, Baustellen zählen mit Zieltiefe;
  `StadiumModel.apron` = Umriss, viewer.ts zeichnet ihn als Fläche mit Loch unter dem Feld, bis 1989 Asphalt, danach Platten).
  Dahinter `parkLawn` (Wiesenkachel + Fotorasen, Mähstreifen 4 m über `grassDetail(…, stripe)`), Wege zu den Toren, Vorplätze der
  Plätze bis auf die Promenade (`PROMENADE` 26–42 m hinter `MAX_DEPTH`, dort laufen die Besucher), Baumgürtel zwischen Umlauf und
  Promenade, Parkweg rundum (`roundRect` + Welle, in den Ecken ausgewölbt) mit Bänken/Laternen, je Ecke Teich (`water`, Schilf,
  ab 1990 Steg), Rondell oder Spielwiese mit Solitärbaum. Wege bis 1989 `gravel`/`asphalt`, danach `pad`. `buildPark` gibt ein
  erweitertes `free` zurück, damit Allee/Gruppen/Haine (grounds.ts) Wege und Anlagen meiden. Buden/Läden (SPOTS) unverändert.
  Zwischen Grenze und Ringstraße (`outerPark`, aufgerufen aus land.ts): Parkrasen, Spazierweg mit Bänken/Laternen, Baumgruppen;
  zugekaufte Grundstücke und Torzufahrten bleiben frei. Seit 17.12.2026 (Pascal): kein Grenzzaun und keine Hecke mehr (land.ts nur Tore),
  Zaun und Tore an der Ringstraße (`FENCE_OUT` in land.ts); der Torweg geht von der Promenade bis zur Innenkante des Tors, erst dort beginnt die kurze Zufahrt zur Ringstraße (`GATE_PATH_END` in surroundings.ts, Wunsch Pascal: Straße endet sauber, wo der Weg beginnt),
  Gebäude (SPOTS `at`, `FAR_OUT` 64) über den ganzen Raum verteilt mit Zuweg zur Promenade, Besucher gehen bis zum Eingang (`front:`-Anker),
  zugekaufte Grundstücke rücken an die nächste freie Stelle neben den Gebäuden (`Block`); äußerer Weg als geschlossene Runde (weicht Grundstücken zur Straße hin aus), Eckwege innerer Parkweg → Eckanlage → Runde, dichtere Gruppen. Leistung: 5,3 Mio. Dreiecke (vorher 4,2). Prüfbilder `test-output/veg-shots.mjs` (era75, era2025, cornerA–D, pond).

## Wetter und Tageszeit (12/2026, `src/weather3d/`)
Gemeinsamer Baustein für alle 3D-Szenen (Stadion, 3D-Torszene), ohne Abhängigkeit vom Stadion.
- `conditions.ts` – reine Rechnung: `sceneConditions({ weather, date, time, minute, lat, lon, floodlight, heated, seed })` → Phase
  (Tag/Dämmerung/Nacht), Sonnenhöhe und -richtung (Näherung mit Deklination, Zeitgleichung, MEZ/Sommerzeit ab 1980), Bewölkung,
  Regen, Schnee, Nebel, Wind, Nässe, Schneedecke (Feld nur ohne Rasenheizung), Temperatur (Atemwolken unter 7 °C), Flutlicht an.
  Wetter = `Weather` der Match-Engine, also dasselbe wie in der Vorschau. `CLEAR_DAY`/`CLEAR_NIGHT` = bisheriger Tag/Abend.
- `rig.ts` – `WeatherRig` (Gruppe in die Szene hängen, `set(cond)`, vor jedem Bild `update(t, camera, halbeBildhöhe, figuren)`),
  `lightingOf(cond)` (Sonnenfarbe/-stärke, Schattenstärke, Fülllicht, Dunstfarbe), `fogRange`, `compass` (Nord = −x, Ost = −z;
  andere Szenen drehen mit `northAngle`). Teile: `sky.ts` (Kuppel mit Wolken im Shader), `precip.ts` (Regen als Striche, Schnee als
  Punkte in einem Kasten vor der Kamera, Lage rechnet der Shader), `surfaces.ts` (Nässe/Schnee auf Materialien, umkehrbar;
  Schneedecke des Felds mit freien Linien; Lichtkegel), `breath.ts` (Atemwolken an Mundpositionen, für Nahaufnahmen).
- Stadion: `StadiumViewer.setConditions(cond | null)` (`setNight` bleibt als Kurzform). Animiert wird nur bei Regen/Schnee und mit
  Animationen an; niedrige Stufe: weniger Teilchen, Niederschlag steht still, keine Lichtkegel/Atemwolken.
- Spiel: `views/club/stadium/matchWeather.ts` (nächstes Heimspiel: Wetter `forecastWeather`, Anstoß `kickoffOf`, Lage `cityGeo`,
  Flutlicht-Modul, `hasHeating`), Auswahl `WeatherPick.tsx` und „Tor!“ in der Spieltag-Karte oben rechts (`FinalCard.tsx`, nur mit „Spieltag“; bis 15.12.2026 in der Leiste).
- Tests: `npm run test:weather3d` (Sonnenstand, Phasen, Flutlicht, Schnee/Heizung), Bilder `node tests/stadium3d-shots.mjs [ordner] weather`,
  im Spiel `node tests/stadium-shots.mjs` (Schritt 9b/9c).
