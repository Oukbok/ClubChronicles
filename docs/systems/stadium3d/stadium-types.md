# Stadion in 3D – Stadiontypen je Epoche, Flutlicht, Fotoqualität (hifi), Logen/VIP/Sitzfarben

Teil von `docs/systems/stadium3d.md` (Index).

## Stadien der Siebziger und Flutlicht (14.12.2026)
- Auftrag Pascal: je Epoche zehn Stadien bauen, er wählt fünf, jedes auch als gewachsenes Stadion aus verschieden großen,
  teils überdachten Blöcken zeigen. Vorschläge liegen in `PROPOSALS_70` (`styleParts.ts`, Kurzform „X0“–„X9“), Testseite
  `showSeventies(i, grown, az, el, zoom)`, Bilder `node tests/stadium3d-shots.mjs test-output/stadium3d siebziger`.
- Gewählt für die Epoche „bis 1987“: A Backstein und Giebel (unverändert), B Betonschüssel mit auskragendem Betondach
  (`cantilever`), C Stahlfachwerk über dem Dach mit Blechwänden in Vereinsfarbe, D Erdwall mit Tribüne unter Ziegeldach,
  E Tonnendächer aus Blech (`barrel`). Texte in `engine/stadiumStyles.ts`. Noch ungenutzt, für spätere Epochen gedacht:
  Dächer `tent`, `vault`, Fassaden `arcade`, `timber`.
- Flutlichtmast: Wunsch Pascal „cleane Flutlichtmasten und Lichter“. Das fertige Modell `floodlight.glb` ist entfernt,
  `mast()` in `equipment.ts` rechnet einen schlanken, nach oben verjüngten Stahlmast mit Lampenfeld im Raster
  (Spalten 4 + Stufe, Reihen 2 + Stufe) und Wartungsbühne.

## Stadien der Epoche ab 1988 (14.12.2026)
- Zehn Vorschläge in `PROPOSALS_88` (Kurzform „Y0“–„Y9“), Testseite `showProposal('Y', i, grown)`, Bilder mit dem Filter `achtziger`.
- Pascals Wahl (01, 03, 06, 07, 09) als Epoche 1 der Linien: A weißes Raumfachwerk über Ziegelsockel mit Bögen (`grid`),
  B schräge Betonrippen (unverändert), C Pylonen mit Blechwänden in Vereinsfarbe, D Dach am Stahlbogen mit Putzfassade
  und Stufengiebeln (`arch`, `postmodern`), E Treppentürme aus Beton mit Trägerrost (`grid`, `towers`).
- Tragwerke über mehrere Blöcke: `buildRoof` bekommt `run` (zusammenhängende überdachte Blöcke derselben Seite im selben
  Stil, aus `build.ts`); Bogen und großer Fachwerkträger (`goalpost`) zeichnet nur der erste Block der Reihe über alle.

## Stadien der Epoche ab 2003 (14.12.2026)
- Zehn Vorschläge `PROPOSALS_03` (Kurzform „Z0“ … „Z9“, Testseite `showProposal('Z', …)`, Bilder `node tests/stadium3d-shots.mjs <ordner> nuller`).
  Pascal wählte 01, 03, 04, 06, 08: Linie A Ziegelbögen mit Glasband, C hohe Masten, D runde weiße Hülle (alle drei wie bisher),
  neu B „Wellendach über Lamellen“ (`wave` + `lamella`) und E „Stahlbögen über Glasfassade“ (`arch` + `glass`).
- Anzeige im 3D-Modell (`equipment.ts`): `ledcube` = LED-Videowände und Würfel zusammen, `modcube` = moderner breiter Würfel
  mit Laufband darunter. Seit 15.12.2026 im Spiel wählbar (Freigabe Pascal): `BOARD_KINDS` „Videowände plus Würfel“ ab 2010 und „Großer Videowürfel“ ab 2018,
  beide wie der Würfel (`isCube`: Ort „center“, volles Dach über beiden Geraden); bei `ledcube` stehen die Wände hinter beiden Toren;
  Bilder mit dem Filter `anzeige`.
- Epoche ab 2022: zehn Vorschläge `PROPOSALS_22` (Kurzform „W0“ … „W9“, Bilder mit dem Filter `zwanziger`); Pascals Wahl steht noch aus.
- Epoche ab 2030: zehn Vorschläge `PROPOSALS_30` (Kurzform „V0“ … „V9“, Bilder mit dem Filter `dreissiger`); Pascals Wahl steht noch aus.

## Acht Stillinien ab 2022, Flutlicht-Rückseite (15.12.2026)
- Pascals Wahl: ab 2022 die Vorschläge 01–06, 08, 10, für die 2030er 02–08, 10 („mehr als 5 zur Auswahl im Spiel“). Die fünf Linien
  A–E decken je fünf davon ab (2030er A und B seit 18.12.2026 ohne Grün: A Glasdach auf Holzrippen, B Aluminium-Welle auf V-Stützen); dazu drei neue Linien **F Holzbau**, **G Faltwerk**,
  **H Raumfachwerk & Glas**. Sie sind erst ab der Epoche 2022 wählbar (`styleLinesFor(epoch, keep)`, `LATE_LINES_FROM`);
  für ältere Epochen tragen sie Text und Bauweise der verwandten Linie (A, C, E), damit jeder Block gezeichnet werden kann.
  `StadiumBlock.style` nimmt zusätzlich 'F' | 'G' | 'H' (optionales Feld, keine Migration).
- Flutlichtmast: Lampengehäuse 1 m tief, Scheinwerfer nur noch als Fläche auf der Feldseite. Vorher lagen helle Lampenkästen
  18 cm vor einer 25 cm dünnen Rückwand und schimmerten aus der Ferne als Punkte durch (Tiefenpuffer). Bild: Filter `flutlicht`.

## Fotoqualität – Probe-Tribüne (`src/stadium3d/hifi/`, Wunsch Pascal 15.12.2026)
Vorlage Pascals: eine Tribüne in drei Ausbaustufen (ohne Dach, kleines Kragdach, großes Fachwerkdach) in Fotoqualität.
Noch **nicht im Spiel**, nur Probe zum Vergleichen; Entscheidung über den Ausbau aufs ganze Stadion offen.
- `geo.ts` – Teile je Material sammeln (`Parts`: Quader, Balken, Doppel-T-Träger, Rohre, Querschnitt-Körper `extrudeX`),
  Textur-Koordinaten in Metern (`boxUV`), ein Zeichenaufruf je Material.
- `pbr.ts` – Materialien ohne Bilddateien aus nahtlosem Rauschen: Sichtbeton (Poren, Wolken, Schalungsfugen; Farbe,
  Rauheit, Normalen), verzinkter Stahl, Trapezblech, Kunststoff der Sitzschalen (Klarlack).
- `seatShell.ts` – geformte Sitzschale mit Mulde, gewölbter Lehne, 2 cm Wandstärke und Stahlfuß; Entfernungsstufen
  nah (≈ 870 Dreiecke mit Fuß), mittel (20), fern (Farbband je Reihe).
- `standProbe.ts` – `buildStandProbe(stufe, materialien)`: 12 Reihen Fertigteile auf Schrägbalken und Stützen, Rückwand,
  Seitenwange mit Stabgeländer, Treppe mit Zwischenstufen und Handläufen, Trapezblech als echte Rippen, Fachwerkbinder.
- Licht der Probe (`tests/stand-probe-page.ts`): Raum-Umgebungslicht (PMREM), Sonne mit weichem Schatten, GTAO.
- Bilder: `node tests/stand-probe-shots.mjs [ordner] [nur-bild]` (`GPU=1` echte Grafikkarte).
- `arenaProbe.ts` – zweite Probe „moderne Arena am Abend“ (Vorlage Pascals Luftbild): Superellipse-Grundriss, zwei Ränge mit
  Publikum als Textur, Logenband, Glasfassade mit leuchtendem Farbband, Rautengitter aus Rohren (nach oben ausgestellt),
  Druckring als Dreiecksfachwerk, Kissendach zwischen Rippen, Strahlerband, Promenade auf Stelzen mit Treppen. Rund 80.000
  Dreiecke, 34 Zeichenaufrufe mit Stadt. Bilder `node tests/arena-probe-shots.mjs` (Dämmerung, Flutlicht, Leuchtschein).

## Fotoqualität im Spiel – 25 Stadiontypen (Wunsch Pascal 16.12.2026)
- Je Epoche fünf Typen, einer je Linie A–E (Texte `STYLE_TEXT` in `engine/stadiumStyles.ts`). Fassade und Dach baut `hifi/types.ts` `buildTyped` aus `hifi/epoch0.ts` … `epoch34.ts`; Stile ohne neuen Typ (F–H) baut weiter `styleParts.ts`. `specOf` trägt die Kurzform (`key`).
- Baukasten `hifi/kit.ts` (Querschnitt d/z, t entlang des Blocks): Fachwerke, Rohre (`cyl`), Bogenreihen (`arcade`), Glasfassaden mit Pfosten, Plattenfugen, Geländer, Rinnen, Trapezblech-Rippen (`ribs`/`wallRibs`).
- Rippen und feine Teile landen in `Acc.detail` und werden je Block als eigene Gruppe nur bis 70 m vom Rand der Hüllkugel gezeigt (`detailLod`, sonst Moiré). Stahl wird in der hohen Stufe als Doppel-T bzw. Rohr gezeichnet (`Acc.hifi`).
- Oberflächen der hohen Stufe `hifi/surfaces.ts` (Beton, Stahl verzinkt hell, Blech matt, Kunststoff), Sitzschalen mit Entfernungsstufe in 10-m-Abschnitten (`seats.ts`, `SEAT_NEAR`).
- Prüfbilder: `SET=e0 … e4 node tests/stadium-hifi-shots.mjs [ordner] [filter]`. Vorschaubilder für die Stil-Kachel im Planer: seit 17.12.2026 `node tests/planner-previews.mjs style` (ganzes Stadion im Stil, siehe „Vorschaubilder der Planer-Kacheln“); `SET=cards` (einzelner Block) ist alt.

## Logen, VIP-Bereich, Sitzfarben und Schriftzüge (Wunsch Pascal 17.12.2026)
- **Logenebene** (Wunsch Pascal 17.12.2026, Vorbild Frankfurt; `Profile.balcony`, `layout.ts` `balconyAt`): eigenes Geschoss über dem **vollständigen** Unterrang – Stufe 1,1 m, Balkon mit `BALCONY_ROWS` = 2 Reihen Ledersesseln (`seatVip`, `lounges.ts` `balconySeats`, auch Zuschauer in `crowd.ts`), Glasbrüstung, Gang, dann Glasfront der Logen (Boden `zr`, Decke `zc`). Der Rang darüber beginnt erst über der Logendecke (`zc + SLAB + 0,6`), das Stadion wird dadurch höher. Tribünen mit nur einem Rang: Balkon + Logenreihe hinter der obersten Stufe (`Profile.box`).
- **Logen** (`stadium3d/lounges.ts`): je Loge des Blocks (`lounges`, max. 6 je Block) ein verglaster Raum – helles Glas `loungeGlass`, warm leuchtende Rückwand `loungeLit`, Trennwände, Theke, Hängeleuchten; Glaswände zwischen den Logen über den Balkon. Abschnitte ohne Loge bleiben dunkles Glas. Lage: `loungeSlots` (5 m breit, mittig bzw. links und rechts vom Business-Club).
- **VIP-Bereich** (`b.vip`): Business-Club in der Mitte (`VIP_SPAN` = ±22 % des Blocks, Glasfront mit Band in Vereinsfarbe, Tische), davor der Balkon mit Handlauf und Glaskanten in Vereinsfarbe. Nur ohne Logenebene gilt noch `inVipZone` (obere Hälfte des Unterrangs).
- **Sitzmaterial je Sitz** (`stadium3d/seatLook.ts` `seatMatAt`): VIP/Logenplatz → Business → Schriftzug → Farbe der Tribüne (`seatMain` … `seatCurve`, `SIDE_SEAT` in palette.ts). Gilt für einzelne Sitze (seats.ts) und die Farbbänder der einfachen Stufe (build.ts, Läufe gleicher Farbe).
- **Gestaltung** (`Stadium.look`, engine/stadiumLook.ts): Sitzfarbe je Tribüne (Kennungen `club`, `club2`, `red` …) und Schriftzug je Gerade (≤ 18 Zeichen, Pixelschrift 5 × 7 `engine/seatFont.ts`, oberster gemeinsamer Rang, nur ohne Stehplätze, `textBlocked`). Planer-Schritt „Gestaltung“ (`views/club/stadium/PlanLook.tsx`), wirkt sofort, kostenlos. Voreinstellung aus dem Datensatz `RealClub.look` (Editor › Vereine › Karteikarte), solange `Stadium.look` fehlt (`stadiumLookOf`).
- Prüfbilder: `SET=vip node tests/stadium-hifi-shots.mjs test-output/vip` (Testseite `showVip`: Logen/VIP je Epoche, Nahaufnahmen, ein Rang, Schriftzüge).

## Nachträge zu Runde 3 (17.12.2026)
- **Spielerfiguren** (`ceremonyModels.ts`): Hautmodelle bekommen ihre Hüllkugel aus der Ruhe-Geometrie. Sonst rechnet three sie beim ersten Bild über alle Knochen aus (0,4 s am Stück mit 22 Trainingsspielern) – das war der Rest-Hänger beim Spieltag nach dem Vorladen. Shader-Fehlerprüfung aus (`checkShaderErrors`, an mit `localStorage fm_debug_shaders=1`): das Protokoll abzufragen wartet unter ANGLE auf die fertige Übersetzung.
- **Kaufbare Grundstücke** (fremd, an eigenes Land grenzend) tragen im Modus Gelände/Alles einen gelben Streifen am Rand (`Marks.plotsBuyable`, `plotFrame`; die weißen Ränder in `venues.ts` sind leere Bauplätze der Vorplatz-Gebäude).
- **Einstellungen › Anzeige › 3D-Grafik:** zusätzlich Lichtkegel des Flutlichts Aus/Dezent/Kräftig (`AppSettings.cones3d` → `fm_stadium_cones`, Kräftig zeigt sie auch bei klarer Luft) und Kleine Animationen (`anim3d` → `fm_stadium_anim`); `setStadiumExtras` in `ui/stadiumQuality.ts`, eine Änderung baut das vorgehaltene Stadion beim nächsten Öffnen neu auf.
- **Andere Fassung vorübersetzen** (`StadiumPreload.tsx`, Phasen 0/1/2, `Stadium3D` `onWarmed`): ist das Stadion fertig, zeigt der unsichtbare Betrachter kurz die andere Fassung (Spieltag bzw. Alltag, mit deren Wetter) und kehrt zurück – so liegen auch deren Shader, Bilder und Formen auf der Grafikkarte. Spieltag an nach Vorladen 0,35–0,41 s → 0,09–0,18 s (Pascals PC, 2560×1440).
- Finaltag-Karte 300 px hoch, Zeilen schrumpfen nicht mehr (Text wurde abgeschnitten).
