# Gelände: Grundstücke rund um das Stadion

Plan „Ein Gelände für alles“ (Wunsch Pascal 13.12.2026): Stadion und Vereinsgelände werden eine Welt, alle Gebäude stehen auf einem Gelände, Bauplätze kauft der Verein aus der Nachbarschaft, auf einer Seite liegt ein Wald, der gekauft und gerodet wird. Der Umbau läuft in sechs Etappen.

## Haltestelle am Haupttor (17.12.2026)
Wunsch Pascal („die öffentlichen Verkehrsmittel scheinen nicht mehr integriert zu sein“): Seit der Karte mit zwei Grundstücksreihen
lag die Hauptstraße mit Bus und Straßenbahn über 170 m hinter dem Stadion. Jetzt biegt die Linie (`stadium3d/transit.ts`) an beiden
Enden der Südseite über einen **Zubringer** von der Hauptstraße auf die **Ringstraße** und hält direkt vor dem Haupttor:
Haltestellenplatz `STOP_PLAZA` (Zaun dort eingerückt, `land.ts` `buildLand(…, stop)`; Park und alte Grundstücke halten ihn frei),
erhöhter Bahnsteig mit Wartehallen, Bänken, Bäumchen und Fahrradständer. Stufe 1 Busse, ab Stufe 2 Straßenbahn mit Gleisen in der
Fahrbahn und Oberleitung (auf der Hauptstraße weiter im Gleisbett), ab Stufe 3 Bahnsteig gegenüber mit Zebrastreifen und
U-Bahn-Abgang am Platz. Fahrgäste gehen durchs Tor auf den Torweg. Fahrzeuge fahren über Zwischenpunkte (`Actor.via` mit `oneWay`,
`actors.ts` `routeOf`), Kurven gerundet. Klickziel „ÖPNV“ ist mit Gelände die Haltestellen-Stele (`venues.ts`) statt des alten
Bahnsteigs am Stadion. Bilder: `node tests/stadium3d-shots.mjs test-output/stadium3d leute` (`leute_bus/tram/ubahn/schleife`).

## Autos auf der Ringstraße und Fußweg vom Bahnhof (17.12.2026)
Pascal: „korrigiere alle Transportmittel und der Rest ist ok, wie du es vorschlägst“. **Autos** (`stadium3d/traffic.ts`
`ringTraffic`, aus `surroundings.ts`) fahren auf beiden Spuren rund um das Gelände, Rechtsverkehr (Südseite innen in +u), drei je
Spur, am Spieltag vier, Form und Lack je Epoche wie die geparkten (`cars.ts` `carRig`). Sie halten nie; damit sie nie durch eine
Bahn, einen Bus oder Fußgänger auf der Fahrbahn fahren, laufen Linie und Fußgänger in einem gemeinsamen Umlauf P (Gegenrichtung der
Linie mit angeglichener Geschwindigkeit) und die Autos in P/m; je Auto wird eine Phase gesucht, die über den ganzen Umlauf frei
bleibt (`schedule`, `freePhase`), sonst fährt es nicht. **Fußweg ab Stufe 4:** vom Bahnhof am Gehweg der Hauptstraße zur
**Unterführung** am westlichen Zubringer (zwei Treppenhäuser mit Glasdach), am Zubringer (stadionseitiger Gehweg) hinauf, an der
Ringstraße entlang zum **Überweg** vor dem Haltestellenplatz und durchs Tor; blaue **Wegweiser** an jeder Abzweigung. Die Gruppe
geht im Umlauf n · P; ihr Zeitpunkt ist so gewählt, dass auf dem Überweg keine Bahn fährt. Fußgänger mit Zeitfenster blenden auf
höchstens 2,5 m ein und aus (`people.ts`). Zebrastreifen überdecken den Mittelstrich. Test: `npm run test:stadium3d`
(„Ringstraße Stufe …: … Zusammenstöße“).

## U-Bahn (14.12.2026)
Ab Verkehrsstufe 3 (Kombiticket) steht am Haltestellenplatz vor dem Haupttor (früher an der Hauptstraße) ein **U-Bahn-Abgang** (`stadium3d/transit.ts`): Treppe mit
Brüstung, Glasdach und blauer Säule ohne Schrift. Im Takt einer gedachten Bahn kommt ein Schwung Leute herauf und verteilt sich
über den Gehweg (`alight` mit einem Wagen ohne Modell), am Spieltag dreimal so viele. Der Katalog der Verkehrsanbindung
(`data/groundsCatalog.ts`, vier Stufen) bleibt unverändert – eine eigene Ausbaustufe „U-Bahn“ wäre eine Regeländerung mit
Umstellung der Spielstände und wartet auf Pascals Ja. Bild: `node tests/stadium3d-shots.mjs test-output/stadium3d leute` (`leute_ubahn.png`).

## Etappe 1: Karte und Regeln (`src/engine/landMap.ts`)

Reine Regeln ohne Zugriff auf den Spielstand. Noch **nicht** im Spiel verdrahtet: bis Etappe 2 gilt weiter die Zwölf-Grundstücke-Karte aus `engine/groundsPlots.ts`.

- **Karte:** 28 Grundstücke `LAND_PLOTS`, je Seite (Nord, Ost, Süd, West) vier in der ersten Reihe an der Ringstraße (3/4/4/3 Parzellen) und drei in der zweiten (5/6/5), zusammen 120 Parzellen. IDs `<seite><reihe><a–d>`, z. B. `w1b`. `next` nennt die Nachbarn; die erste Reihe grenzt zusätzlich an `home` (Stammgrundstück mit Stadion und Vorplatz).
- **Arten** `LAND_KINDS`: Wald ×0,8 (45 Tage Rodung), Brachland ×1 (14), Kleingärten ×1,4 (30), Wohnhäuser ×2,4 (120), Gewerbe ×3 (180), Wohnblock ×3,2 (240, nur mit Zustimmung der Stadt).
- **Karte je Verein** `landMapOf(clubId, lage)`: fest aus Vereins-ID und Lage. Westseite = Wald (Stadtrand ganz, Stadtteil überwiegend, Innenstadt nur die zweite Reihe als Stadtpark). Immer ein Stück Brachland im Süden als Einstieg und im Westen ein sofort kaufbares Stück. Rund zwei Drittel stehen 1975 zum Verkauf, der Rest kommt 1981–2020 auf den Markt.
- **Kauf** `checkBuy`/`buyPlot`: nur Land, das an eigenes grenzt (Schalter `adjacentOnly`), nicht zum Verkauf stehendes mit 50 % Aufpreis. Preis `landPrice` = Grundpreis der Lage × Größe × Art, zweite Reihe −10 %, +8 % je eigenem Grundstück, × Nachfrage `landDemand` (1 bis 1,6 aus Stadiongröße und Ansehen).
- **Räumung und Rodung:** nach dem Kauf läuft die Räumung (`clearEnd`), erst danach ist das Grundstück Bauland. Wald bleibt stehen (`wooded`), bis `orderClearing` ihn roden lässt (Kosten `woodClearCost`). `landDaily` schließt ab, `clearProgress` liefert den Fortschritt für Baustelle und Animation.
- **Gebäude:** `LandState.sites` hält je Gebäude, wie viele Parzellen es auf welchem Grundstück belegt. `fitSite` bringt Neubau und Ausbau zusammenhängend unter (ein bis drei aneinander grenzende Grundstücke, bevorzugte Seite), `releaseSite` gibt beim Abriss frei.
- **Verkauf** `canSell`: nur leer und nur, wenn das übrige Land erreichbar bleibt.
- **Ausgangslage und alte Spielstände** `grantLand`: legt früher gekaufte Grundstücke auf passende neue und gibt jedem vorhandenen Gebäude seinen Platz; fehlt Fläche, kommt Land ohne Kosten dazu.

Test: `npm run test:land` (`tests/land-test.ts`).

## Etappe 2a: Nachbarschaft im 3D-Modell

- `stadium3d/neighbourhood.ts` zeichnet jedes Grundstück nach Art und Zustand (`PlotView`: fremd, Räumung mit Fortschritt, eigener Wald, Bauland, bebaut); `stadium3d/houses.ts` liefert die detaillierteren Wohnhäuser (einzelne Fenster, Tür mit Vordach, Schornstein, Gaube, Garage, Auto, Zaun), Wohnblöcke mit Balkonen, Schuppen und Lauben.
- `StadiumInput.plots` schaltet die Karte ein (sonst die alten namenlosen Häuserreihen); `views/club/stadium/plotViews.ts` übersetzt Karte und Besitz. Im Spiel zeigt Verein › Stadion die Karte des Vereins, noch ohne Besitz.
- Kamera: rechte Maustaste oder Umschalt + Ziehen verschiebt den Blickpunkt (`StadiumViewer.px/pz`).
- Bilder: `node tests/stadium3d-shots.mjs test-output/stadium3d plots`.
- **Gewerbe** (Wunsch Pascal 17.12.2026 „deutlich schöner“): `stadium3d/trade.ts` baut einen geordneten Betrieb statt Asphalt mit Kisten – zur Straße Baumreihe, Hecke, Weg zur Verwaltung, Besucherparkplatz mit Stellplätzen, Baumscheiben und Leuchten, dahinter die Halle (ab 78 m Breite zwei Hallen mit Gasse), seitlich der Lieferhof mit Schranke, Pförtner, Rampen und angedockten Aufliegern, hinten Container, Paletten und eine Baumreihe, Stahlzaun nur an Seiten und Hof. Bauart je Grundstück aus dem Spieljahr minus bis 28 Jahre (`tradeStyle`): `brick` Backstein-Shedhalle mit Lisenen, Sprossenfenstern, Sägezahndach mit Glas, Schornstein, Silo, Putzbüro (vor 1968); `steel` Trapezblech-Halle mit Farbband in der Hausfarbe, Lichtbändern im flachen Satteldach, Büro mit Fensterbändern, Tank (bis 2002); `modern` Logistikhalle Anthrazit/Silber mit Attika, Solarfeld oder Lichtkuppeln, Glaskopf mit Gründach, Fahnen, Firmenstein ohne Schrift, Fahrradunterstand. Hausfarbe fest je Grundstück (`ACCENT`), keine Schriftzüge. Neues Material `cladDark`. Je Grundstück 6–20 Tsd. Dreiecke (Innenstadt-Übersicht +4,5 %).

## Etappe 2b: Besitz, Kauf und Rodung

- Spielstand: `club.grounds.land?: LandState` (optional, fehlt = nichts gekauft; keine Migration nötig).
- Ablauf `game/landGame.ts`: `buyLandPlot`, `clearLandWood`, `sellLandPlot` (Saisonbudget „infra“, Buchung unter Einrichtungen), `landDailyClub` in `groundsDaily`: ein geräumtes Grundstück erhöht `grounds.area` um seine Größe (`LandHolding.counted`), der Mensch bekommt eine Nachricht.
- Modell: Grundstücke sind anklickbar (`Target.plot`, Treffer über die Lage `StadiumModel.plots`, Rahmen in Vereinsfarbe), Fenster `views/club/stadium/PlotPanel.tsx`.
- Übergang: Die zwölf inneren Grundstücke der alten Karte (`engine/groundsPlots.ts`, Verein › Vereinsgelände) bleiben bis Etappe 6 daneben bestehen; beide erhöhen `grounds.area`. KI-Vereine kaufen weiter abstrakt.

## Etappe 3: Einrichtungen auf dem Gelände

- `game/landGame.ts` `ensureLand`: teilt dem Bestand einmal Land zu (`LandState.granted`, Grundstücke `fixed` und `counted`, `grounds.area` bleibt gleich) und hält `LandState.sites` für `CAMPUS` (Trainingszentrum, Jugendakademie, NLZ, Leistungszentrum im Westen; Medizin, Reha im Osten) auf dem Stand der Stufen (`INFRA_AREA`). Wächst eine Einrichtung, belegt sie freies eigenes Bauland; fehlt es, bleibt das Bild auf dem alten Stand (die Flächenprüfung des Ausbaus läuft weiter über `grounds.area`).
- `stadium3d/campus.ts`: Aussehen je Stufe 1–5 (Plätze, Zäune, Flutlicht, Tribüne, Häuser, Halle); `PlotView.sites`.
- `PlotPanel` listet die Einrichtungen eines Grundstücks und öffnet `FacilityDetail`.
- Bilder: `node tests/stadium3d-shots.mjs test-output/stadium3d campus`.

## Etappe 5 (erster Teil): kleine Animationen

- Bauteile melden Darsteller als `Actor` über `Acc.actors` (`acc.ts`): Trainingsspieler, Torhüter und Trainer (`drills.ts` `session`), Bagger, Kipper und Arbeiter bei Räumungen (`neighbourhood.ts`), Besucher zwischen Toren und Läden (`build.ts`). `StadiumModel.actors`.
- `stadium3d/actors.ts` baut daraus Figuren (InstancedMesh je Farbe) und Fahrzeuge und bewegt sie in `update(t)`; Arten `tram` und `train` sind für Etappe 4 vorbereitet.
- `viewer.ts`: Schleife mit rund 25 Bildern je Sekunde, nur in der hohen Grafikstufe (`ViewerOptions.animate`, aus mit localStorage `fm_stadium_anim` = 0), pausiert beim Ziehen und im verdeckten Fenster; kommt die Nachbearbeitung nicht mit, läuft die Animation ohne sie weiter. `poseAt(t)` für Tests, `canvas.dataset.actors`.
- Feinschliff (12/2026): Figuren aus Rumpf, Kopf, Beinen und Armen, die beim Gehen schwingen (je Teil ein InstancedMesh), Bälle im Training (`kind: 'ball'`, `lift` = Flughöhe), Fahrzeuge mit Rädern, Türen, Zierstreifen, Scheinwerfern, Stromabnehmer.
- Offen: Kräne der Stadionbaustellen drehen, Schalter in den Einstellungen, Training nach Trainingsplan.
- Test: `node tests/stadium3d-shots.mjs test-output/stadium3d anim` (zwei Zeitpunkte müssen sich unterscheiden).

## Platzmaße (Wunsch Pascal 13.12.2026)

- Trainingsplätze haben Stadionmaß (`PITCH_X` × `PITCH_Y` = 105 × 68 m aus `layout.ts`), lange Seite in die Tiefe (`campus.ts` `fullPitch`, gedrehter Rahmen `turned`); Strafraum 16,5 × 40,32 m. Je 72 m Breite ein Platz, also zwei Parzellen. Ausnahme: Jugend auf einer Parzelle = Kleinfeld 55 × 35 m.
- Dafür sind beide Grundstücksreihen 116 m tief (`ROW_DEPTH` in `landMap.ts`; vorher 60 und 70 m). Straßen, Bäume und Verkehr rechnen mit `ROW_DEPTH`.

## Etappe 4 (sichtbarer Teil): Verkehr

- `stadium3d/transit.ts` `buildTransit`: Hauptstraße und Bahndamm südlich der zweiten Grundstücksreihe (nur mit Nachbarschaft, aus `surroundings.ts`). Stufe des Moduls `transit`: 1 Haltebucht und Busse, 2 Straßenbahn mit Oberleitung und Haltestelle, 3 zweite Bahn, 4 Stadion-Bahnhof am Damm, an dem der Regionalzug hält. Fahrzeuge sind Darsteller (`bus`, `tram`, `train`, `Actor.lift` für den Damm).
- Keine neue Regel, kein Spielstandfeld. Offen: eigene Stufe U-Bahn (Frage an Pascal im Plan), Bahnhof als kaufbares Grundstück.
- Test: `node tests/stadium3d-shots.mjs test-output/stadium3d transit`.

## Folgende Etappen

3b Umfeld-Module (Parkplätze, Museum, Hotel …) auf die Grundstücke · 4 Verkehr (Bus, Straßenbahn, U-Bahn, Regionalbahnhof) · 5 Animationen · 6 Menü zusammenlegen, alte Ansicht entfernen.

## Nachträge 13.12.2026
- **Verkehr in einer Richtung** (Wunsch Pascal): `Actor.oneWay` (+ `stop`, `pause`) fährt von a nach b und beginnt wieder bei a (`actors.ts` `oneWay`). `transit.ts`: Rechtsverkehr, Busspur an der Haltebucht −u mit Halt, Gegenspur +u; je Gleis eine Richtung für Straßenbahn und Zug; `stopPhase` stellt haltende Wagen zur Zeit 0 an ihren Halt.
- **Bälle nur zwischen zwei Spielern**: die Übungen in `drills.ts` stellen je Ball ein Paar auf, das sich anschaut (Pässe, hoher Ball), oder schießen aufs Tor, in dem ein Torwart steht.
- **Jeder Platz ein anderes Training** (Wunsch Pascal 15.12.2026): `drills.ts` `session` wechselt große Übungen (gemischt, Spielform auf halbem Platz, Torschuss) und kleine (Torwarttraining, Steigerungsläufe mit Leiter und Hürden, Rondo) ab; über alle Plätze eines Geländes keine doppelt, kleine beginnen mit Torwarttraining. Torhüter (`Actor.keeper`, Hemd aus `shirt`, Blick `face`, Sprung `rest`) und Trainer im Trainingsanzug sind fertige Spielerfiguren (`trainingSquad.ts`). Torwart- und Schussübung liegen am hinteren Tor, das Kabinenhaus und Fangzaun nicht verdecken. Tempo höchstens 2,3 m/s (Geh-Aufnahme, Test in `stadium3d-test.ts`). Bilder: `GPU=1 node tests/drill-shots.mjs <ordner> <zeit,…> <stufe> <az_el_zoom_px_pz,…>`.
- **Hier könnte stehen** (`PlotPanel.tsx`): je Einrichtung aus `INFRA_AREA` die höchste Stufe, die auf die freien Parzellen des Grundstücks passt; Erklärung `gelaendeMoeglich`.

## Etappe 6: ein Reiter „Stadion & Gelände“ (13.12.2026, Wunsch Pascal)
- Der Reiter **Vereinsgelände** ist entfallen (`shell/navigation.tsx`); der Bildschirm `facilities` zeigt dieselbe Seite wie `stadium` mit offener Gelände-Übersicht (`ScreenRouter`, `StadiumView startGrounds`). Links von anderen Seiten: `ui/groundsRequest.ts` (`requestGrounds()`, dann `onGoto('stadium')`).
- Knopf **Gelände** in der Leiste der Stadionseite öffnet `views/club/stadium/GroundsOverview.tsx`: Lage & Wirkung und Bauliste (`GroundsPanel`), von dort jede Einrichtung, jedes Umfeld-Modul und die alten Nachbargrundstücke (`PlotDetail`).
- Entfernt: `views/club/FacilitiesView.tsx`, `tests/grounds-shots.mjs`. Die gezeichnete Anlage (`grounds/GroundsScene.tsx`, `isoKit.tsx`, `SurroundLayer.tsx`, `CampusLots.tsx`, `PlotBuildings.tsx`, Zeichenteil von `PlotLayer.tsx`) wird nicht mehr angezeigt und kann in einem Aufräum-Schritt gelöscht werden (`GroundKey`, `isPlotKey` vorher umziehen).
- Offen: die zwölf alten inneren Grundstücke (`engine/groundsPlots.ts`) in die Karte mit 28 Grundstücken überführen (braucht eine Spielstand-Migration).
- Test: `node tests/land-click.mjs` (Knopf Gelände, Bauliste, Modul, zurück, Reiter fehlt).

## Neuplanung 14.12.2026: eine Flächenrechnung (`engine/landSites.ts`)
Anlass (Pascal): Ein freies Grundstück meldete „Keine Fläche frei“, das Fenster zeigte „3 von 4 Parzellen belegt“ und zugleich „0 frei“. Ursache: zwei Rechnungen nebeneinander (abstrakte Zahl `grounds.area` und sichtbare Parzellen); freie Parzellen zugeteilter Grundstücke zählten nirgends.

**Regeln**
- Zwei Orte: **Vorplatz des Stadions** (`LandState.home` Parzellen) und **eigene Grundstücke** (jede Parzelle gehört sichtbar zu einem Gebäude in `LandState.sites` oder ist frei).
- Jedes Gebäude steht ganz an einem Ort. Trainingszentrum, Jugend, NLZ, Leistungszentrum, Medizin und Reha (`CAMPUS`) stehen immer auf Grundstücken. Alles andere (Parkplätze, Vereinsheim, Museum, Megastore, Fan-Zone, Hospitality, Fanshop, Catering …) steht auf dem Vorplatz, außer der Spieler wählt ein Grundstück oder der Vorplatz ist voll.
- Ausbau: Ein Gebäude auf Grundstücken wächst auf seinem oder einem angrenzenden eigenen Grundstück (`placeOptions` mit `from`). Ein Gebäude vom Vorplatz zieht beim Ausbau auf ein gewähltes Grundstück um und macht den Vorplatz frei.
- `roomFor(club, gr, key, need, lot?)` entscheidet und nennt bei Ablehnung, was fehlt; `settle` trägt ein; `syncSites` gleicht ab (Stufen, Abriss, abgelehnte Bauvorhaben) und setzt `grounds.area` = Vorplatz + bebaubare Grundstücke. `landSummary` liefert alle Zahlen für die Anzeige.
- Umstellung einmalig in `syncSites` (`home` fehlt): Vorplatz = bisherige Fläche ohne gekaufte Grundstücke und ohne das, was auf zugeteilten Grundstücken steht. Niemand verliert Fläche, freie Parzellen zugeteilter Grundstücke kommen dazu. Die zwölf alten inneren Grundstücke stecken damit im Vorplatz; ihr Kauf-Fenster ist entfallen. KI-Vereine und Stände ohne Karte rechnen weiter mit `grounds.area`.
- Kein Pflichtfeld im Spielstand: `LandState.home` ist optional.

**Bedienung**
- Grundstück anklicken (`PlotPanel`): Der Titel nennt, was darauf steht (`lotName`: „Trainingszentrum“, „Vereinsgelände West“, „Bauland Nord“, „Baustelle“, „Vereinswald“), darunter die frühere Art. Abschnitt **Hier bauen** listet, was auf dieses Grundstück passt; „Planen“ öffnet das Gebäude, der Bau landet auf diesem Grundstück (`chooseLot`, kein Spielstandfeld).
- Jedes Gebäude-Fenster zeigt den **Standort** heute und für die nächste Stufe.
- Gelände-Übersicht: zwei Balken (Vorplatz, eigene Grundstücke) und die Liste der eigenen Grundstücke mit freien Parzellen.
- Modell: Anlagen des Umfelds auf einem Grundstück werden dort gezeichnet (`campus.ts` nutzt `venues.ts` `venue`), ihr Platz auf dem Vorplatz entfällt.
- Tests: `npm run test:land` (Abschnitt „Eine Flächenrechnung“), `node tests/land-click.mjs` (eigenes Grundstück, „Hier bauen“, Standort, keine falsche Meldung).
- Offen: Umzug eines bestehenden Gebäudes ohne Ausbau; Kauf-Fenster der KI bleibt abstrakt.

## Stadt, Immobilien, Vorstand (17.12.2026, Wunsch Pascal)
- **Die Stadt entwickelt sich** (`engine/landCity.ts`): fremde Grundstücke wandeln sich fest je Verein (Brachland wird bebaut, Kleingärten → Wohnhäuser, Betriebe schließen → Brachland → Wohnungen/neues Gewerbe, Innenstadt Häuser → Wohnblock; Wald und Einstiegs-Brachland nie). Termine je Änderung: Ankündigung 1.3. Vorjahr, Baubeginn 1.9. Vorjahr (ab da nicht kaufbar), fertig 1.7. `cityMapAt(club, lage, tag)` liefert Art, `plan`, `works` (mit Fortschritt) und `builtYear`. `game/landGame.ts` `landMapFor(club, gr, tag)` legt eigenes Land darüber: Art beim Kauf (`LandHolding.kind`, fehlt in alten Ständen = Grundkarte), wieder verkauftes über `LandState.returned` (leer → Brachland, Mietobjekt → sein Gebäude).
- **Immobilien** (`engine/landRent.ts`): Wohnhäuser/Gewerbe/Wohnblock „kaufen und vermieten“ für 80 % des Preises „kaufen und räumen“; auf leerem eigenem Bauland Wohnhäuser / Mietshaus (ab 4 Parzellen) / Gewerbehof bauen (ganzes Grundstück, Bauzeit 300/420/270 Tage, Kosten = Wertzuwachs × 0,9). Netto-Rendite 5 / 5,5 / 6,5 % im Kaufjahr, danach × `cpi` (Verbraucherpreise, `data/privateLife.ts`, nicht `economyScale`): Kauf eingespielt nach 13–18 Jahren, Neubau nach 10–14. `LandHolding.rent` {base (1975-Preise), cost, earned, built}, `buildEnd`; Status `building`/`rental` (kein Bauland, zählt nicht zu `grounds.area`). Räumen = Rest 20 % des Werts, Verkauf 90 % des Werts. Monatliche Buchung `landRentMonthly` (Kategorie `property_rent`, Bilanzzeile „Mieteinnahmen“, `income.rent`).
- **Vorstand und Stadt im Newscenter** (`game/landBoard.ts`, täglich für den eigenen Verein): Ankündigung/Fertigstellung der Stadt; grenzt ein angekündigter Neubau an eigenes Land und ist noch kaufbar, schreibt der Vorstand und rät zum Kauf. Höchstens alle 240 Tage ein Vorschlag des Vorstands: leeres eigenes Bauland (≥ 270 Tage) mit Mietobjekt bebauen oder Immobilie mit der kürzesten Amortisation kaufen (nur bei Kontostand ≥ 2× bzw. 3× Preis). Beim ersten Lauf kein Nachholen (`cityDay`).
- **3D** (`neighbourhood.ts`): `PlotView.works` = Ziel der Stadt-Baustelle, `rising()` zeigt Bodenplatte, wachsenden Rohbau mit Gerüst, Turmdrehkran (Hallen: Stahlskelett, Dach schließt sich); Abriss weiter über `clearing()`. `built` = Baujahr → Häuser (`houseStyle`), Block (`tower`, ab 1995 modern) und Halle (`tradeStyle`) in der Bauart dieses Jahres. Mietobjekt: Schild in Vereinsfarbe an der Straße. Prüfbild-Funktion `showCity(tag, lage, …, "id:art:baujahr")` in `tests/stadium3d-page.ts`.
- Tests in `npm run test:land` (Stadt, Miete, Kauf/Räumen/Bau/Verkauf, alter Stand). Wiki `property-rent`, i-Hilfen `gelaendeMiete`, `gelaendeMietbau`.

## Vereinsviertel (17.12.2026, Wunsch Pascal: Konzept „Vereinsviertel“)
- Sieben Module mit `plot: true` in `data/groundsCatalog.ts` (Kategorie `viertel`): Busparkplatz Gästefans, Bolzplatz, Vereinshotel, Geschäftshaus, Veranstaltungshalle, Solarpark, Mobilitätsstation. Wirkung über die üblichen Effekte (`perMatch`, `monthly`, `mood`, `att`, `risk`, `transitCap`); `busPark`/`mobility` zusätzlich in `engine/grounds.ts` (Zuschauer-Anteile, Spieltagsposten, ÖPNV-Kapazität).
- `isCampus(key)` (`engine/landSites.ts`) gilt auch für `plot`-Module: nie auf dem Vorplatz, nur auf eigenen Grundstücken. Kein neues Spielstandfeld (Stufen in `gr.modules`, Ort in `land.sites`).
- 3D: `stadium3d/quarter.ts` (`quarterBuilding`, aus `campus.ts`), je Stufe und Bauzeit; ganze Ansicht ≈ 3,2 Mio. Dreiecke. Prüfbilder: `w.showQuarter(year, level, az, el, zoom, px, pz, spec)` in `tests/stadium3d-page.ts`.
- Vorstand (`game/landBoard.ts`): schlägt zuerst ein verfügbares Viertel-Gebäude vor, wenn freies eigenes Land passt und der Kontostand die doppelten Baukosten deckt (neueste Erfindung zuerst), danach Mietobjekt/Immobilie.
- Planer (17.12.2026): Nachbar-Boni `engine/landBonus.ts` (`BONUSES`, `activeBonuses`, `bonusesAt`; Nachbarn = gleiches oder angrenzendes Grundstück, Vorplatz-Module zählen als `home` neben der ersten Reihe). Wirkung in `engine/grounds.ts`: eigene Monatszeile „Nachbarn: …“ (`monthlyItems`), Stimmung (`groundsMoodParts`), Auslastung (`groundsAttendanceParts`). PlotPanel: drei Vorschläge mit Stern (passt, Boni, Viertel-Gebäude, günstig), Bonus-Zeilen je Gebäude, Abschnitt „Nachbarn helfen sich“. 3D-Vorschau beim Überfahren: `Marks.plotPreview` → `viewer.plotGhost()` baut nur das geplante Gebäude (`buildCampus(..., only)`) in Geist-Tönung, Partner-Grundstücke gelb umrandet (kaufbare Streifen dann aus). Prüfbilder: Test-Vorlage 2020 laden, Grundstück w1c.
- Letzte Bausteine (17.12.2026): **Abriss** `demolishRefund` (`engine/grounds.ts`) = Baukosten der obersten Stufe heute × 0,25 × Zustand (min. 0,3), höchstens 50 % der Baukosten im `builtYear`, Buchung „Abriss …: Verwertung“ in `demolishGrounds`, Betrag auf dem Knopf (`GroundsDetail`). **Megastore** (Stufe 2–3) und **Fanprojekt** Stufe 2 auf Grundstücken als eigene Häuser in `quarter.ts` (`megastore`, `fanHouse`; Stufe 1 ohne Fläche → kein Modell). Boni `storeParking`, `fanHouseBolz`, `fanHouseBus`. **Ziehen**: Zeilen in *Hier bauen* sind `draggable` (Daten `application/x-cc-building`), `Stadium3D` meldet `onPlotDrag`/`onPlotDrop` über `viewer.pick`, `StadiumView.dropOn` öffnet den Bau auf dem Zielgrundstück (nur eigene, bebaubare). Prüfskripte (nicht im Repo) `test-output/drag-test.mjs`, `planner-shots.mjs`.
- Übersetzungen (17.12.2026): Texte von Gelände, Immobilien und Vereinsviertel (Oberfläche, Vorstand, Boni, Katalog, Wiki `property-rent`/`club-quarter`) in `src/i18n/locales/<sprache>/land.json` für en/es/fr/pt/it. Neue Texte dort ergänzen; Prüfung `node scripts/i18n/extract.mjs`, `I18N_LANG=<sprache> node tests/i18n-wiki.mjs`.
