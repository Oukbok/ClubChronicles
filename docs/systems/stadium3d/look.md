# Stadion in 3D – Look, Grafikstufen, Rasen/Tore/Tunnel, fertige Modelle, Kamera, Leistung der Seite

Teil von `docs/systems/stadium3d.md` (Index).

## Look (12/2026, Wunsch Pascal: „weniger Minecraft, realistischer“)
Keine Bilddateien, alles wird beim Öffnen gezeichnet oder gebaut.
- **Oberflächen** (`stadium3d/look.ts`): kleine helle Kacheln auf einem Canvas (Ortbeton mit Schalungsfugen, Fertigteilplatten,
  Ziegelverband, Trapezblech, Dachbahnen, Dachziegel, einzelne Sitze, Bohlen, Glasband mit Pfosten, Asphalt, Pflaster, Wiese,
  Laub), multipliziert mit der Materialfarbe aus `palette.ts` (Farben bleiben dort). `TILE_OF` ordnet Materialien zu.
  Dafür trägt jede Fläche Textur-Koordinaten in Metern: `Acc.sweep` legt u entlang der Tribüne und v über den Querschnitt
  (Sitze und Fugen laufen mit der Reihe, auch in den Kurven), alle anderen Flächen werden eben abgewickelt (`Acc.tri`).
  `build.ts` bleibt ohne DOM; `viewer.ts` hängt die Kacheln nach dem Bauen an (`Surfaces.apply`).
- **Licht** (`viewer.ts`, Werte `LIGHT`/`SKY` in `palette.ts`): Himmel als Verlauf, Dunst (`Fog`) schluckt den Rand der
  Landschaft, Umgebungslicht aus dem Himmel (`skyEnvironment`, gibt Glas und Blech etwas zu spiegeln), farbtreue
  Tonwertkurve (`NeutralToneMapping`), Schattenkarte 4096. Flutlicht hat eine begrenzte Reichweite.
- **Weiche Schatten in Ecken und Fugen** (Umgebungsverdeckung, `GTAOPass` aus three): nur im Stand, beim Drehen und
  Zoomen wird ohne gezeichnet und 140 ms später nachgezogen. Nur mit echter Grafikkarte (Software-Renderer brauchen
  Sekunden je Bild und lassen sie aus, deshalb auch die meisten Tests); Schalter `localStorage fm_stadium_quality` =
  `high` | `low`, im Code `ViewerOptions.ao`.
- **Kleinteile** (`details.ts`): Geländer an jeder Rangkante, Zugänge (Mundlöcher) in Rängen ab 16 Reihen,
  Trainerbänke, Spielertunnel, Eckfahnen. **Pflanzen** (`plants.ts`): Laubbäume aus unregelmäßigen Ballen, Nadelbäume aus
  Kegeln, drei Grüntöne; Pflanzbeete auf dem Vorplatz (`venues.ts`).
- **Umgebung** (`surroundings.ts`, nur mit Grundstücksgrenze, also auf der Stadionseite): Ringstraße mit Gehwegen,
  Laternen und vier Zufahrten zu den Toren, zwei Reihen Wohnhäuser mit Gärten und einzelnen Wohnblöcken, Baumbestand.
  Fest je Lage, keine echten Orte. Standbilder (Ausweichstadion, Vorschauen) bleiben ohne Umgebung.
- Bilder in voller Güte: `node tests/stadium-look-shots.mjs [ordner]` (Übersicht, nah, Abend); Beispielstadien
  `node tests/stadium3d-shots.mjs` (dort ist die Nachbearbeitung fest an).

## Grafikstufen (12/2026, Vorgabe Pascal: „der Browser soll kein Hindernis sein, am Ende läuft das Spiel als Programm“)
Ausgelegt wird für den Desktop-PC mit Grafikkarte; die einfache Stufe ist nur der Rückfall.
- **Wahl:** `ViewerOptions.quality` (`high` | `low`); fehlt sie, entscheidet `viewer.ts` selbst: echte Grafikkarte = `high`,
  Software-Renderer = `low`. Schalter für Tests und Notfälle: `localStorage fm_stadium_quality`. Das Canvas trägt `data-quality`.
  Der Viewer gibt die Stufe als `StadiumInput.detail` an `build.ts` weiter (Node-Tests bauen ohne Angabe die einfache Stufe).
- **Hoch:** jeder Sitz einzeln mit Sitzfläche und Lehne (`seats.ts`, ein Instanz-Netz je Block und Sitzart, nicht anklickbar –
  der Klick trifft die Stufe dahinter), Zuschauer mit Schultern und rundem Kopf und bis 130.000 statt 70.000 Figuren (`crowd.ts`),
  Kacheln in doppelter Auflösung, weiche Schatten in Ecken und Fugen dauerhaft, am Abend Lichtschein um Flutlicht, Tafeln und
  LED-Banden (`UnrealBloomPass`, Leuchtstärken werden abends angehoben). Kommt die Grafikkarte beim Drehen nicht mit
  (fünf Bilder in Folge über 55 ms), zeichnet der Viewer beim Bewegen ohne Nachbearbeitung und zieht im Stand nach.
- **Einfach:** Farbband je Sitzreihe, Quader-Figuren, keine Nachbearbeitung.
- Stufen unter Sitzen haben ein eigenes, dunkleres Material (`deck`), damit die Sitzfarbe aus der Ferne kräftig bleibt.
- **Mittel** (Runde 3, 17.12.2026): wie Hoch, aber Bildschärfe höchstens 1, Schattenkarte 2048 und ohne GTAO.
- **Einstellung** (Runde 3): Einstellungen › Anzeige › 3D-Grafik › Qualität (`AppSettings.graphics3d`, `ui/stadiumQuality.ts`):
  Automatisch/Hoch/Mittel/Niedrig. Automatisch misst beim ersten unsichtbaren Vorladen einmal (`viewer.bench()`, Median von 9 Bildern
  mit `gl.finish`); über 30 ms je Bild geht es eine Stufe herunter, gemerkt je Grafikkarte (`fm_stadium_auto`). Software-Renderer = Niedrig.
  `fm_stadium_quality` in localStorage bleibt der Schalter für Tests.
- Offen: WebGPU, feinere Dachtragwerke, beleuchtete Fenster am Abend.
- Bilder aus der Nähe: `node tests/stadium3d-shots.mjs <ordner> near`.

## Rasen, Tore, Eckfahnen, Spielertunnel (14.12.2026, Wunsch Pascal: realistischer Rasen, ordentliche Assets)
- **Rasen** (`turf.ts`): Fototextur „Grass 005“ von ambientCG (CC0), auf 1024 px verkleinert in `images/stadium3d/surfaces/`
  (`grass-color.jpg`, `grass-normal.jpg`). Seit 15.12.2026 (Wunsch Pascal) liegt dieselbe Fotostruktur auch auf allem Rasen außerhalb des Feldes
  (`grassDetail` in `turf.ts`: Materialien `bank` und `lawn` sowie der Boden der Landschaft, in Weltkoordinaten, drei Maßstäbe + Normalen). Das gezeichnete Feldbild (`pitchTexture`, Mähstreifen `GROUND.grassA/B`, Linien) bleibt;
  das Foto liegt per Shader als Halmstruktur darüber (fein je 2 m, grob je 23 m gegen Wiederholung), Linien nur schwach, dazu die
  Normalenkarte. Ohne Bilder wie vorher. Testseite: `setSurfaceBase('surfaces/')`, die Testserver liefern `/surfaces/`.
- **Tore** (`goals.ts`, `buildGoalModels`): runde Pfosten/Latte (12 cm), Netzbügel, Netz als Rautenmasche mit Durchsicht (Canvas-
  Bild, hinten durchhängend). **Eckfahnen** (`buildCornerFlags`): Stange 1,5 m, Fahne in Vereinsfarbe. Ersetzen die Balken aus
  `build.ts`/`equipment.ts`/`details.ts`.
- **Spielertunnel** `tunnel.glb` (Tripo, Bild-zu-3D aus einer im Tripo-Bildwerkzeug erzeugten Vorlage, Auftrag 428b2d3b…):
  4 m breit, 2,8 m hoch, 1 m lang; `Prop.stretch` streckt ihn je Stadion von der Tribüne bis kurz vor die Seitenlinie, Rot der
  Textur = Vereinsfarbe. Die Innenseiten der Tripo-Textur waren verschmiert: `scripts/stadium3d/tunnel/tunfix.mjs` legt sie auf
  saubere Stellen der Außenhaut (Wand rot, Dach weiß), `tunprep.mjs` bringt Maße und Textur (1024 px). Ohne Modell: gezeichnetes Vordach.
  **Tunnelmund** (Wunsch Pascal 14.12.2026: eigener Eingang): Betonkörper in der Mitte von main_m über den unteren Reihen
  (6 m breit, `tunnelMouth`/`inTunnelMouth` in `layout.ts`), dunkle Tür 4 × 2,85 m mit Stahlrahmen, Abdeckplatte, Geländer;
  Sitze (`seats.ts`) und Zuschauer (`crowd.ts`) entfallen dort.
- **Werbebanden** (`adboards.ts`, ersetzt die Kästen aus `equipment.ts`): je Art eigenes Bauteil – Holz (bemalte Tafel mit
  Maserung auf Holzpfosten), Druck (Tafel im Alurahmen), Prisma (Lamellen), LED (dunkles Gehäuse, leicht geneigt, leuchtendes
  Bild mit Bildpunkt-Raster). Motive aus einem Canvas-Atlas (12 je Art): Farbflächen, Zeichen und Balken wie eine Wortmarke,
  ab und zu in Vereinsfarbe – keine Schrift, keine Marken. Nicht anklickbar.
- **Anzeigetafeln** (`scoreboards.ts`): `equipment.ts` baut Gehäuse und meldet die Bildflächen (`Acc.screens`, Ecken vom Feld
  aus gesehen), hier entsteht der Inhalt: Handtafel (grün, Klapp-Zahlen, gemalte Uhr), Glühbirnen-Matrix (gelb, 5×7-Ziffern,
  Minutenleiste), Video/LED (Übertragungsbild mit Spielstand-Leiste). Videowürfel: vier LED-Flächen, Unterseite geschlossen.
  Stand derzeit fest 1:0. Prüfbild hoch hängender Teile: `window.peek(x, y, z, tx, ty, tz)` auf der Testseite.
- **Video** vom Finaltag: `node tests/final-video.mjs [ordner] [walkout|award]` (Bild für Bild über `poseAt`, Kamerafahrt, ffmpeg);
  mit `GPU=1` auf einem PC mit Grafikkarte (Cloud ohne Grafikkarte ≈ 6 s je Bild).

## Fertige Modelle (13.12.2026, Wunsch Pascal: realistische Strukturen)
Modelle liegen als kleine GLB-Dateien in `images/stadium3d/models/` (im Spiel `assets/stadium3d/models/`): `gate` (nicht mehr benutzt, Tor jetzt `entryGate.ts`), `dugout` (Trainerbänke, `details.ts`) und die Häuser/Kiosk.
Fahrzeuge seit 17.12.2026 nur noch gerechnet (Pascal: Straßenbahn „sieht ganz schlecht aus“, dann „korrigiere alle Transportmittel“; die Tripo-Dateien `train`, `tram`, `bus`, `car` hatten verschmierte Texturen und sind gelöscht): Straßenbahn `tramModel.ts` (Niederflurbahn, drei Teile mit Gelenken), Regionalzug `trainModel.ts` (drei Wagen, Drehgestelle, Streifen und Türen in Linienfarbe, Führerstände mit Schrägscheibe, Stromabnehmer), Stadtbus `busModel.ts` (12 m, drei Doppeltüren rechts, Frontscheibe, Zielanzeige), Autos `cars.ts` (`parkedCar`, fahrend `carRig`). Wagenkästen in Lack (`carWhite`), nicht in Putz (`shell` hat eine Körnung).

Baufahrzeuge `workModels.ts`: Dreiachs-Kipper (`truckRig`, Fahrerhaus mit Spiegeln, Kippmulde mit Ladung) und Kettenbagger (`diggerRig`, Laufwerk fest, Oberwagen `arm` schwenkt in actors.ts). Licht: fahrende Fahrzeuge haben Scheinwerfer `lamp` vorn und Rücklichter `ledRed` hinten (leuchten am Abend über `pal.glow`); Bahnen zeigen am hinteren Führerstand rot. Geparkte Autos (`parkedCar` ohne `lit`) bleiben dunkel (`adWhite`/`adRed`).

NaN-Schutz `safeNormals.ts` (17.12.2026): flach gerechnete Normalen (`cross(dFdx, dFdy)`) waren in streifend gesehenen Bildpunkten 0 → NaN; der Bloom am Abend machte daraus einen bildgroßen weißen Fleck. Die Shader-Bausteine `normal_fragment_begin`, `normalmap_pars_fragment` und `opaque_fragment` werden beim Laden des Betrachters abgesichert (NaN-Licht → schwarz). Neue eigene Shader mit `normalize(cross(dFdx…))` ebenso absichern (Beispiel `turf.ts`).
- **Ablauf:** `props.ts` lädt sie einmal (`loadModels`, nur hohe Grafikstufe; `viewer.ts` baut danach neu auf). Bauteile fragen
  `available.has(name)` und melden dann ein `Prop` (`acc.props`, Ort, Drehung, Maßstab) statt ihrer gerechneten Fassung; fehlt eine
  Datei oder WebGL, bleibt alles wie bisher. `buildProps` zeichnet je Modell ein `InstancedMesh`.
- **Herkunft:** mit Tripo3D aus Textvorgaben erzeugt (bezahlter Tarif, Konto Pascal; für Steam als KI-erzeugter Inhalt anzugeben).
  Rohdateien außerhalb des Repos unter `C:\Club Chronicles\stadium-assets\raw\`.
- **Aufbereitung:** `blender -b -P scripts/stadium3d/prep_model.py -- <roh.glb> <ziel.glb> <länge m> [dreiecke] [textur] [farbton]`
  (Dreiecke verringern, **Farbe neu backen**, echte Maße, lange Seite entlang y, Boden auf 0; `farbton` dreht die Farbe – der Zug ist
  damit von Rot auf Türkis gedreht, damit er keiner echten Bahngesellschaft gleicht).
- **Nicht übernommen:** Linde, Kiosk, Anzeigetafel und Bagger – dünne oder durchsichtige Teile zerfallen beim Verkleinern und
  sahen schlechter aus als die gerechneten Fassungen (der gerechnete Bagger schwenkt außerdem).
- Testseite: `tests/stadium3d-shots.mjs` liefert die Modelle unter `/models/`, `window.cam(az, el, zoom, px, pz)` für Nahaufnahmen.

- **Farbe backen (14.12.2026, Pascal: „der Bus sieht dreckig aus“):** Das einfache Verkleinern zerriss die Bemalung an den Nähten
  (schwarze und weiße Fetzen auf Dach und Seiten). `prep_model.py` gibt dem verkleinerten Netz jetzt eine neue Abwicklung und
  überträgt die Farbe vom Original (Cycles, „selected to active“, Käfig 3 % der Diagonale). Ergebnis: eine Farbtextur je Modell.
  Bus 12 000 Dreiecke, Straßenbahn und Zug 14 000 (Textur 1024), Auto 5 000 (512). Der Zug bleibt mit `farbton 0.5` türkis.

## Kamera (Wunsch Pascal 13.12.2026)
- Linke Maustaste gedrückt verschiebt den Blickpunkt, rechte Maustaste (oder Umschalt + Ziehen) dreht, das Mausrad zoomt.
- Der Zoom reicht bis ins Stadion (`ZOOM_IN` in `viewer.ts`, rund 12 m Abstand): nah herangezoomt sinkt der Blickpunkt auf Augenhöhe, der Höhenwinkel geht bis fast waagerecht. Das gilt auch im Planer, das Modell zeigt dort den Entwurf.
- Bilder: `node tests/stadium3d-shots.mjs test-output/stadium3d innen`.

## Leistung der Seite Stadion & Gelände (15.12.2026, Pascal: „recht träge“)
Gemessen auf Pascals PC (RTX 3080 Ti, Chrome/ANGLE D3D11): Die Grafikkarte schafft die Szene auch in 4K; die Hänger kamen aus dem Hauptprogramm.
- Treffertest (Überfahren/Klick, `pick`) prüft nur `pickables` = Kinder des Modells ohne `userData.noPick` (Nachbarschaft `la.group`, Zuschauer, Fans, Bildkarten). Grundstücke trifft der Strahl am Boden. Überfahren höchstens ein Test je Bild (`hoverAt`/`hoverRaf`). 19 → 1,6 ms je Test.
- Shader im Hintergrund: nach jedem `set()` übersetzt `warm()` alle Programme mit `compileAsync` (KHR_parallel_shader_compile), bis dahin bleibt das letzte Bild stehen (`warming`, Rückfall 15 s). Wichtig: mit Nachbearbeitung im Farbraum des Zwischenbilds (`composer.readBuffer` als Ziel), sonst entsteht die falsche Fassung; Schattenart `PCFShadowMap` (three ersetzt `PCFSoftShadowMap` beim Zeichnen, der Schlüssel passte nicht); abgedimmte Blöcke/Plätze (Variante `dim`, durchsichtig) werden mitübersetzt. Beim Drehen, Zoomen und Verschieben zeichnet die Ansicht immer schnell: derselbe Composer mit ausgeschaltetem GTAO (GTAO zeichnet die ganze Szene ein zweites Mal, die Szene ist vertex-lastig), 140 ms nach der letzten Bewegung einmal in voller Güte. Nicht direkt aufs Canvas (sonst neue sRGB-Shader beim ersten Klick).
- Runde 2 (16.12.2026, Pascals PC 2560×1440): `warm()` übersetzt in Etappen (ein compileAsync je Bild: Szene, dim-Varianten, Normalen für GTAO, Tiefe für die Schattenkarte ohne Nebel und je Material ein MeshDepthMaterial wie `WebGLShadowMap.getDepthMaterial`, Vollbild-Materialien der Durchgänge außer OutputPass auf Dreieck ohne Normalen). Flutlicht an/aus (`setConditions`) übersetzt neu (`warmGen`: nur der letzte Aufruf gibt frei). Danach Bilder (`uploadTextures`) und Geometrien (`uploadGeometry`, Häppchen auf Ebene 31 ins Zwischenbild, Lichter mit auf die Ebene) vorab hochladen. Zuschauer-Atlas wird nach dem Öffnen im Leerlauf gebacken (`prebake`, `bakeCrowdAtlas(…, budget)`). Ergebnis: Spieltag an 4,2 s → 0,6 s, erstes Bild nach Aufbau 0,9 s → 0,1 s, Zoomen/Verschieben 0 Hänger. Rest: Öffnen ~0,9 s (Aufbau `buildStadium` ~350 ms + React), Spieltag an ~0,45 s Aufbau. Messung: `__s3dSet` (atlas/build/set/stage/compile/first/newProgs/newGeo/newTex), `NEU`-Zeilen = Programme, die erst beim ersten Bild entstanden, mit Schlüsselunterschied.
- Flutlicht-Kegel (`weather3d/surfaces.ts`) NaN-sicher: an der Kegelspitze war die Normale 0, unter ANGLE/D3D11 wurde das NaN und GTAO/Bloom machten die ganze Leinwand durchsichtig (Holz der Tischplatte sichtbar) – auch auf main, bei Spieltag mit Flutlicht.
- Bilder vorab: nach dem Übersetzen lädt `uploadTextures` alle noch nicht hochgeladenen Bilder der Szene (Materialien und Uniforms, auch unsichtbare Entfernungsstufen) mit `renderer.initTexture` hoch, ≤ 6 ms je Bild; erst danach endet `warming`. Sonst hängt das erste Bild beim Erscheinen 1–2 s und das erste Herauszoomen lädt nach. Messung: `window.__s3dTex` = [Bilder, ms], Abschnitt „Erstes Zoom/Verschieben“ in `tests/stadium-page-perf.mjs`, `window.__s3dSet` = Zeiten je Aufbau (Atlas, Aufbau, Übersetzen).
- Schattenkarte nur bei Änderungen (`shadowMap.autoUpdate = false`, `shadowDirty`): `render(fast, cameraOnly)` – Drehen, Zoomen, Hover und Hervorhebungen lassen sie stehen; Animationstakt, Aufbau, Licht setzen sie neu.
- Animationsschleife zeichnet Anfragen von `render()` mit (`looping`/`pending`), vorher zwei Bilder je Anzeigebild.
- Öffnen: Modelle (`loadModels`) lädt `Stadium3D.tsx` vor dem ersten Aufbau (höchstens 2,5 s), `modelsSettled()` verhindert den zweiten Aufbau; Zuschauer-Atlas nur mit `crowd`; Schneedecke (`PitchSnow`) zeichnet ihr Bild erst beim ersten Schnee; Ladehinweis bis zum ersten Bild.
- Messen: `node tests/stadium3d-perf.mjs` (Testseite: Aufbau, Treffertest, Bildrate `FPS=1`, Öffnen `OPEN=2025`, Profil `PROF=2025`, neue Shader `PROGS=1`), `node tests/stadium-page-perf.mjs` (echtes Spiel nach `npm run build`: Hänger beim Öffnen, Überfahren, Drehen, Zoomen, Tribünenklick, Spieltag; `GPU=1 CHANNEL=chrome` echte Grafikkarte, `DESKTOP=1` Electron, `HIGH=1` hohe Stufe erzwingen, `PROFCLICK=1` neue Shader beim Klick). Zeiten je Bild über `window.__s3dProf = []`.

- Runde 3 (17.12.2026, Pascal: „vorladen, sodass der Spieler es nicht merkt“):
  - **Vorladen im Leerlauf:** `views/club/stadium/StadiumPreload.tsx` (in `GameShell`, nicht auf Szenen-Seiten, nicht im Hot Seat) baut nach 3 s ohne laufende Zeit, Spiel oder Fenster das Stadion unsichtbar (`.s3d-preload` außerhalb des Bildes) mit denselben Eingaben wie die Seite (`stadium/sceneBase.ts`, gleicher Schlüssel). Nicht bei Stufe Niedrig/Software.
  - **Viewer bleibt im Speicher:** `Stadium3D.tsx` hält einen Viewer modulweit (`kept`); beim Verlassen der Seite wird das Canvas abgehängt und pausiert (`setPaused`), beim nächsten Öffnen wieder eingehängt – kein Aufbau, keine Shader. Freigabe beim Verlassen des Spiels (`dropStadiumViewer`) oder Wechsel der Grafikstufe.
  - **Aufbau in Etappen:** `buildStadiumSteps` (Generator, `build.ts`) mit 8 ms je Bild; das alte Modell bleibt so lange stehen. `set(input, true)` baut sofort (Vergleichsansicht, Planer-Vergleich).
  - **Modell-Speicher:** zwei Modelle (`models`, nie das aktuelle verdrängt); `prebuild` baut die andere Fassung (Spieltag an/aus, Prop `also`) im Hintergrund vor, Spieltag schaltet dann ohne Aufbau um.
  - **GTAO aus der Tiefe** des Composer-Zwischenbilds (`depthTexture`, keine zweite Szene für Normalen) in halber Auflösung.
  - **Nachbarschaft in Kacheln** (`Acc.group(mats, 200)`): große Netze je Material in 200-m-Kacheln, kleine Kacheln wieder zusammen, damit Teile außerhalb des Bildes nicht gezeichnet werden.
  - Messen: `__s3dSet` hat zusätzlich `build`/`slice`/`wall`; Zählung Netze/Dreiecke je Gruppe ohne Browser über ein kleines Skript mit `buildStadiumSteps`.
