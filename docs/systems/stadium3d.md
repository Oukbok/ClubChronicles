# Stadion in 3D

Plan in acht Etappen (Wunsch Pascal 13.12.2026): Die gezeichnete Stadionansicht wird durch ein 3D-Modell ersetzt.
Stand: Etappe 1 (Bauregeln, `engine/stadiumRules.ts`), Etappe 2 (3D-Grundlage) und Etappe 3 (Ausbau im Modell) sind
eingebaut. Die gezeichnete Stadionansicht ist entfernt (kein Rückfall, Entscheidung Pascal); übrig sind nur
`views/club/stadium/tierGeometry.ts` für das kleine Stadion im Geländebild und `venues.ts` (Plätze im Umfeld als Daten).
Etappe 4 (Ausstattung sichtbar), Etappe 5 (Stile), Etappe 6 (Baustellen, Ausweichstadion), Etappe 7 (Spieltagsansicht) und Etappe 8 (Grundstück, Veranstaltungen) sind ebenfalls eingebaut. Damit ist der Plan umgesetzt. Noch nicht im Modell: Zuschauer (Etappe 7), zugekaufte
Grundstücke (Etappe 8).

## Aufbau (`src/stadium3d/`)
- `layout.ts` – reine Rechnung ohne three.js. Einheiten Meter, Ursprung Feldmitte, Haupttribüne bei +y, Nord bei −x.
  Die Tribünen stehen an einer Vorderkante (Rechteck mit runden Ecken; mit Laufbahn größer und runder, `dimOf`).
  `frameOf(dim, block, t)` = Punkt und Richtung nach außen auf dieser Kante, `profileOf(block, logenband)` = Querschnitt
  (Ränge mit Stufentiefe 0,75 m, oben steiler; ein oberer Rang ragt bis 8 m über den unteren; Band dazwischen 2,6 m,
  mit Logen 4,2 m), `sectionsOf` = Abschnitte zwischen den Treppen.
- `build.ts` – `buildStadium({ blocks, track, primary })` baut daraus die Körper: je Block eine Gruppe
  (`userData.blockId`, für das Anklicken ab Etappe 3), je Material ein Netz. Ränge als Stufenkörper, Sitzreihen als
  Farbbänder (Stehränge ohne), Logenband als Glas, Außenwand mit Pfeilern, Dach auf Stützen (Teildach mit Pfosten,
  volles Dach an Kragträgern), Tore. Kein DOM, läuft im Test unter Node.
- `acc.ts` – sammelt Dreiecke je Material (Querschnitt entlangziehen, Balken, Quader) und macht daraus Netze.
- `venues.ts` – Umfeld: zehn Plätze (Kassen, Buden, Fanshop, Megastore, Parkplätze, Haltestelle, Hospitality,
  Vereinsheim, Fan-Zone, Museum) als kleine Bauten, die mit der Stufe wachsen (Stufe 0 = Bauplatz), und Bäume. Lage fest
  hinter der größtmöglichen Tribüne (`MAX_DEPTH`): beim Ausbau verschiebt sich nichts, auch die Kamera nicht (Wunsch Pascal).
- `clubBuildings.ts` – die Vereinsbauten am Stadion (Wunsch Pascal 14.12.2026: „deutlich besser und realistischer“): Kassen,
  Fanshop, Megastore, Parkplatz/Parkhaus, Hospitality, Vereinsheim, Museum, Fan-Zone mit Fenstern, Türen, Vordächern,
  Schriftband und Wappen (Schild) in Vereinsfarbe, Attika und Dachtechnik, Möbeln, Fahnen und Bäumen davor. Aussehen je
  Epoche (`eraOf`: bis 1985 Putz/Klinker/Holzfenster, bis 2000 Fertigteil/Blech, bis 2015 Glas/dunkle Paneele, danach
  Glas/Holz/Vereinsfarbe), Größe nach der Stufe aus `groundsCatalog.ts` (Parkplatz 1 Schotter, 2 Asphalt, 3–4 Parkhaus;
  Hospitality 1 Zelt, 2 Business-Club, 3 Premium mit Dachterrasse; Vereinsheim 1–3; Megastore 1 Laden, 2–3 Kaufhaus
  mit Portal und Leinwand). Buden und Haltestelle bleiben in `venues.ts`. Bilder: `GPU=1 node tests/venue-shots.mjs
  <ordner> <jahr,jahr> <stufe> [bau,bau]` (Testseite `showVenues`).
- `entryGate.ts` – Eingangstor in jeder Lücke des Grenzzauns (Pascal 14.12.2026, ersetzt das Modell `gate`): zwei Kassenhäuschen, je drei Drehkreuze, freie Zufahrt; 1970er Ziegel mit Stahlportal und Gittertoren, 1990er Putz mit Fachwerkträger, ab 2001 Vordach mit Schriftband und hüfthohen Sperren. Autos: `cars.ts` (`parkedCar`, Form und Lack je Epoche).
- `lettering.ts` – Schriftzüge an Gebäuden (Pascal 14.12.2026): Strichschrift 4 × 6 (A–Z, 0–9), `letters(acc, wand, text, mitte, unten, höhe, abstand, material, maxBreite)`; `signBand(..., label)` schreibt den Namen statt angedeuteter Balken (TICKETS, FANSHOP, MEGASTORE, MUSEUM, BUSINESS CLUB, CLUBHAUS, FAN ZONE, STADION, KASSE 1–3).
- `equipment.ts` – Ausstattung: Banden siehe `adboards.ts`, Anzeigetafeln an ihren Orten (über der Rückwand bzw. auf dem Dach, ohne Tribüne frei auf dem
  Bauplatz), Videowürfel an Seilen unter dem Dach, Flutlicht nach Stufe des Geländemoduls `floodlight` (vier Masten in
  den Ecken; sind beide Geraden voll überdacht, stattdessen ein Lichtband an der Dachkante), Trainerbänke, Eckfahnen.
  Leuchtende Flächen über `Palette.glow` (Eigenleuchten des Materials).
- `styleParts.ts` – Stile: Fassade (`buildFacade`) und Dach (`buildRoof`) eines Blocks je Stillinie und Epoche,
  Tabelle `STYLE_SPECS` (Dachart: flach, Giebel, Fachwerk, Pylonen, Masten, Ring, Welle, Faltdach; Fassade: Ziegel,
  Ziegelbögen, Rippen, V-Stützen, Blech, Glas, Lamellen, Medienfassade, Rautengitter, Erdwall, Hülle). Die Ränge sind in
  allen Stilen gleich. `StadiumInput.styles` nennt je Block die Kurzform (z. B. `C3`).
- Typ `C3` (Stahl ab 2022) = die Probe „moderne Arena“ im Spiel (Wunsch Pascal 17.12.2026): Leuchtstreifen hinter einem nach
  oben ausgestellten Rautengitter, Farbe nach dem Winkel um die Spielfeldmitte im Regenbogen (`hifi/epoch34.ts` `rainbowAt`,
  24 Töne `rgb0` … `rgb23` in palette.ts), Druckring oben, Kissendach. Prüfbilder `SET=arena node tests/stadium-hifi-shots.mjs`.
- `palette.ts` – Farben des neutralen Stils (Modelloptik, bewusst kein Fotorealismus). Die fünf Stillinien (Etappe 5)
  ersetzen diese Tabelle je Block. Sitzfarbe = Vereinsfarbe.
- `viewer.ts` – `StadiumViewer`: Szene (Rasen mit Linien als Canvas-Bild, Vorplatz, Sonne mit Schatten), Kamera (linke
  Maustaste dreht, Mausrad zoomt, Höhenwinkel und Abstand begrenzt), gezeichnet wird nur bei Änderungen. Anklicken per
  Strahl (`pick`; Klick = kaum bewegt, sonst Drehen), Hervorhebungen über `setMarks` (Auswahl, ganze Tribüne, geplant,
  im Bau, gedimmt = nicht anklickbar) als Material-Varianten, Beschriftungspunkte je Bild (`onLabels`).
  `stadiumStill(input, breite, höhe)` liefert ein Standbild (später Ausweichstadion).
- `views/club/stadium/Stadium3D.tsx` – React-Hülle der Stadionseite: lädt `viewer.ts` erst beim Öffnen nach (eigenes
  Stück im Build, rund 0,6 MB), reicht Klicks an `StadiumView` weiter, legt Beschriftungen (Block unter der Maus, Plätze)
  als HTML über das Canvas.

## Im Spiel
Verein › Stadion zeigt das Modell. Tribüne anklicken öffnet den Planer bei dieser Tribüne, ein Platz im Umfeld sein
Ausbau-Fenster, die Kassen den Kartenverkauf. **Knopfleiste unten** (Wahl Pascal 15.12.2026, Mockup 02 „Kacheln mit Kennzahl“,
`views/club/stadium/StadiumBar.tsx`): acht gleich breite Kacheln, Name + echter Wert darunter – Stadion planen (Plätze/Komfort, nach dem
Bau die Rückmeldung), Vorher/Nachher, Ansicht (Auswahlliste, filtert was anklickbar ist; die Bedienhilfe steht als Erklärung daran),
Spieltag (Anstoß/Wetter), Gelände (eigene Grundstücke), Veranstaltungen (offene/zugesagte Anfragen), Kartenverkauf (Ø Zuschauer,
Auslastung), **Budget ändern** (freies Infrastruktur-Budget, öffnet das Saisonbudget-Fenster `finance/budget/BudgetModal.tsx`).
Kein langer Hinweistext mehr in der Leiste. Mockups im Projektordner `stadium-bar-mockups/`.
**Tribünenauswahl im Planer** (Wahl Pascal 15.12.2026, Mockup 01 Ring + Stufen, Leiste aus Mockup 05): Grundriss
`views/club/stadium/StandPicker.tsx` mit allen Tribünen und vier runden Kurven (im Code eine Gruppe `corners`, Name „Kurven“),
gewählt = lila (auch im Modell, `TINT.sel`). Klick = nur diese, Strg = einzeln dazu/weg, Shift = Bereich auf dem Ring
(Haupt→Kurve NW→Nord→NO→Gegen→SO→Süd→SW, kürzester Weg), sind alle im Bereich schon gewählt, werden sie abgewählt
(`stadium/standSelect.ts`). Knopf „Ganzes Stadion auswählen“, ein Kasten `.pln-sel` für alle Gewählten. Kennzahlenleiste im
Planer immer „heute › Entwurf“ + farbige Änderung (`.sv-kpi-two`). Querschnitt `StandSection.tsx` zeichnet Ränge als Stufen.
Tests `tests/stadium-planner.mjs`, `tests/planner-overlap.mjs`; Mockups `stadium-stand-select/`.
**Klick aufs Stadion verwandelt nichts** (Pascal 17.12.2026): Klick auf eine Tribüne bei geschlossenem Planer öffnet immer Schritt 1 „Vorhaben“ im
Umbau des heutigen Stadions, ein gemerkter Neubau-Entwurf bleibt gespeichert, ist aber erst über „Stadion planen“ › Vorhaben
wieder zu sehen (`openStand(…, fromView)`). Der gemerkte Entwurf (localStorage `fm_stadium_plan`) gilt nur für denselben Verein,
Manager, Startjahr, Baujahr und dieselbe Platzzahl – sonst tauchte in den Test-Vorlagen (gleicher Verein/Manager) ein fremder
Entwurf auf. Test `node tests/stadium-click-stable.mjs` (`PLAN=new` legt vorher einen Neubau-Entwurf an).

## Stile (Etappe 5)
`engine/stadiumStyles.ts`: fünf Linien (A Backstein & Giebel, B Sichtbeton, C Stahl, D Geschwungene Schale, E Glaskasten)
mal fünf Epochen (bis 1987, ab 1988, ab 2003, ab 2022, ab 2030). Die Linie steht in `StadiumBlock.style` (optional), die
Epoche folgt aus `StadiumBlock.look` (Jahr). Fehlt die Linie, gilt die zur früheren Bauweise passende (B, C, E, E, E) –
alte Spielstände brauchen keine Umstellung. Rein optisch (Entscheidung Pascal): keine Wirkung auf Komfort, Haltbarkeit
oder Plätze; ein Stilwechsel kostet wie bisher der Wechsel der Bauweise 25 DM je Platz. Regeln: Neubau = ein Stil für
das ganze Stadion (`RebuildSpec.style`, Wahl im Neubau-Fenster); beim Umbau darf jede Tribüne abweichen; ältere
Epochen sind nur wählbar, solange noch Teile aus dieser Zeit stehen (`epochChoices`). Die vier „Bauweisen“ in
`engine/stadiumStandard.ts` (`LOOKS`) bleiben für den Bestand der Logik (Komfort-Obergrenze hängt am Baujahr, nicht am Stil).

## Baustellen und Ausweichstadion (Etappe 6)
- `engine/stadiumSites.ts` `siteView(blocks, blockProject, heute)`: je Block der Stand der Baustelle. `scaffold` = Bestand
  eingerüstet (alles gleichzeitig; in Etappen nur die laufende Etappe), `rising` = abgeräumt, der Zielblock wächst Rang
  für Rang (Abriss & Ausweichstadion; Neubau in zwei Hälften, die fertige erste Hälfte wird schon im Zielzustand
  gezeigt). Reine Anzeige, keine Wirkung auf das Spiel.
- `stadium3d/sites.ts`: Gerüst mit Schutznetz, Bauzaun, Turmdrehkran, Baugrund, Stützen des nächsten Rangs.
  `StadiumInput.sites` reicht die Baustellen an `buildStadium`.
- Ausweichstadion (`game/stadiumBuild.ts` `awayVenues`): Angebote städtisches Stadion (55 % der eigenen Plätze, Miete 0,30 DM
  je Platz und Monat in 1975-Basis), bis zu zwei Nachbarvereine der Region (höchstens 85 % der eigenen Plätze, 0,50 DM)
  und ein Partnerverein außerhalb der Region im selben Land (höchstens die eigenen Plätze, 0,35 DM, Fanstimmung −2
  zusätzlich). Wahl im Entwurf unter Bauablauf; gespeichert in `BlockProject.away` (`rentBase`, `kind` optional – alte
  Projekte rechnen mit der alten Formel). Das Bild je Angebot ist ein Standbild aus dem Modell
  (`views/club/stadium/VenueStill.tsx`): ein Stadion passender Größe, kein Abbild eines bestimmten Stadions.

## Spieltagsansicht (Etappe 7)
- `stadium3d/crowd.ts` `buildCrowd`: jeder Zuschauer zwei Quader (Rumpf, Kopf), alle zusammen zwei `InstancedMesh`
  (zwei Zeichenaufrufe). Füllung je Block nach `CrowdInput.rate`/`byBlock`, Verteilung fest über eine Streufunktion
  (kein Flackern beim Neuaufbau). Farben: Vereinsfarbe, Zweitfarbe, Alltagsfarben; `fanBlocks` fast nur Vereinsfarben,
  `awayBlocks` Farbe der Gäste. Deckel `MAX_FIGURES` 70 000, darüber wird gleichmäßig ausgedünnt. Baustellen-Blöcke
  bleiben leer. Zuschauer sind nicht anklickbar (der Block dahinter schon) und bekommen keine Markierung.
- `StadiumViewer.setNight(true)`: dunkler Himmel, Sonne und Grundlicht fast aus, vier Strahler aus den Ecken auf das Feld.
- Seite: Schalter „Spieltag“ (`.sv-matchday`, gemerkt in `fm_stadium_matchday`), Auslastung =
  `stadium.averageAttendanceRate`, Fankurve/Gästeblock aus `stadium.fans`; Abend nur mit Flutlicht (Modul `floodlight`).
  Aus beim Planen und im Neubau.

## Grundstück und Veranstaltungen (Etappe 8)
- `stadium3d/land.ts` `buildLand`: Zaun an der Grundstücksgrenze (64 m hinter der größtmöglichen Tribüne, Tor je Seite) und
  je zugekauftem Nachbargrundstück (`ClubGrounds.plots`, Kauf unter Verein › Vereinsgelände) eine eingezäunte Fläche an
  einer von zwölf festen Lagen. `StadiumInput.land` = Anzahl; fehlt es (Standbilder), wird nichts davon gebaut.
- Veranstaltungen (Umbau 14.12.2026, Wunsch Pascal: Qualität des Stadions entscheidet über die Anfragen):
  `engine/stadiumEvents.ts` `eventQuality` = Veranstaltungswert 0–100 aus Größe (Plätze/60.000), Modernität (Komfort ÷
  `standardCap(Jahr)`), Dach, Logen & VIP (ab 1980, Logen-Norm je Epoche), Anzeigetafel (gegen die beste der Epoche) und
  Verkehrsanbindung (ÖPNV/Parkplätze). 14 Arten `EVENT_KINDS` je Fenster (Sommer: Konzert, Sportfest, Speedway bis 1995,
  Länderspiel, Endspiel, Rugby, Football, Boxen, Public Viewing ab 2006, Firmenveranstaltungen; Winter: Weihnachtsfeiern,
  Eishockey ab 2008, Motorsport-Show und Konzert nur unter vollem Dach) mit Jahr, Ländern, Mindestplätzen/-wert;
  Erwartung = Rate(Jahr) × Land × Markt (`eventMarket`: Ostblock vor 1990 0,3, kleine Märkte 0,45–0,75) × (0,25 + 1,5 ×
  Qualität über Mindestwert). Miete in 1975-Basis × 0,55 × √(revenueScale matchday × commercial); neuer Rollrasen
  einmal je Fenster (25.000 Basis). Messung `npm run test:stadiumevents`: altes Stadion ≈ 1,5 % vom Umsatz, Neubau ≈ 6 % (1985)
  bis 9–11 % (2005–2025).
  Ablauf `game/stadiumEvents.ts`: Anfragen am 1. Mai (Termine 20.5.–31.7.) und 1. November (Winterpause der Liga, sonst
  nur Weihnachtsfeiern bis 22.12.), Frist drei Wochen, „Geschäftsstelle sagt zu“ (`StadiumEventsState.auto`); am Termin
  Buchung `stadium_events` → Bilanz-Zeile „Veranstaltungen im Stadion“ (`ClubFinances.income.events`), am Ende des
  Fensters Rollrasen und Abrechnung im Postfach; Baustelle = keine Anfragen, Zusagen fallen aus. Alte Schalter →
  `migrateStadiumEvents`. Fenster `views/club/stadium/EventsPanel.tsx`, Screenshots `tests/stadium-events-shots.mjs`.
- Tests: `npm run test:stadium` (Angebote je Jahr, Abrechnung genau einmal), `node tests/stadium3d-shots.mjs … land`.

## Bibliothek
three.js 0.187.0 (MIT-Lizenz, Weitergabe mit einem verkauften Spiel erlaubt), Typen `@types/three` nur für die Prüfung.

## Tests
- `npm run test:stadium3d` – Körper ohne Browser: Vorderkante lückenlos (auch mit Laufbahn), Querschnitte, Größe,
  Zahl der Dreiecke (größtes Stadion rund 120.000).
- `node tests/stadium3d-shots.mjs [ordner] [beispiel]` – Bilder von fünf Beispielstadien aus drei Blickwinkeln ohne
  Spiel (`tests/stadium3d-page.ts`), prüft WebGL-Start und Standbild.
- `node tests/stadium-shots.mjs` – Durchgang im Spiel: Blöcke und Plätze im Modell anklicken, planen, bauen, drehen.
- Oberflächentests klicken über `tests/stadium3d-click.mjs` (`clickStadium(page, { block })`, nutzt `canvas.stadium.screenOf`).
- Der Virenschutz von Windows hat am 13.12.2026 ein Stück des verkleinerten Builds fälschlich gelöscht
  (`youthRecruitEvents`). Lokal hilft `DEBUG_BUILD=1 npm run build` (unverkleinert).

## Planer (12/2026, ersetzt Block-Popover, Entwurfs-Box und Neubau-Fenster)
Wunsch Pascal: Neubau und Umbau Schritt für Schritt, nicht mehr „fummelig“ je Block. Ein festes Fenster links
(`views/club/stadium/Planner.tsx`, CSS `.pln-*`), Zustand in `usePlanner.ts` (localStorage `fm_stadium_plan`).
- Schritte Umbau: Vorhaben → Tribünen → Ausstattung → Bauablauf → Prüfen. Neubau: Vorhaben (mit Vorgabe) → Tribünen → Prüfen.
- Geplant wird je Tribüne (`engine/stadiumStands.ts`, reine Funktionen Blöcke → Blöcke): Größe auf einer Leiter mit
  zwölf Stufen (`LADDER`, `setStandStep`), Plätze unten/oben, Platzangebot, Dach, VIP (`none|mid|all`), Logen
  (Mittelblock zuerst), Stil; Ecken gemeinsam (`setCorners`). Jede Bedienung ergibt ein Stadion nach den Bauregeln
  (Test in `tests/stadium-test.ts`, Abschnitt „Planer je Tribüne“).
- Bedienung „Wert-Kacheln“ (Wahl Pascal 14.12.2026, Mockup 04, ersetzt die kleinen Pillen): `views/club/stadium/PlanTiles.tsx`,
  CSS `28-plan-tiles.css`. Je Wahl eine Kachel `CycleTile` (Wert groß, Pfeile ‹ › als `.b3.b3-xl`, kein Umlauf, Punkte
  in Lila, Kurztext), Stil als große Kachel mit Linienzeichnung (`StyleTile`, `StyleArt`), Logen als Zahlenfeld zum
  Eintippen mit Minus/Plus und „Max.“ (`NumberField`). Gilt in Tribünen, Ecken und der Neubau-Vorgabe. Feste Höhen,
  nichts verschiebt sich. Tests wählen über `pickTile(scope, label, wert)` aus `tests/stadium3d-click.mjs`.
- Umbau: Entwurf = `putInPlan(blocks, {}, design)`, gebaut über `startStadiumBuild`. Neubau: Vorgabe aus
  `rebuildBlocks` (Platzarten, Dach, VIP, Stil) + `templateBlocks` (rundes Stadion nahe der Wunschzahl), danach frei
  je Tribüne; gebaut über `startRebuild(g, spec, financing, years, custom)`, Rechnung `summarizeNew` in `planModel.ts`.
- Klick auf einen Block im Modell = `openStand(standOf(id))`; die offene Tribüne ist im Modell hervorgehoben (`group`).
- `RebuildPanel` ist nur noch die Info „Bausubstanz“ (Klick auf die Kennzahl Stadion-Komfort) mit „Neubau planen“.
- **Bild-Kacheln im Planer** (Wunsch Pascal 15.12.2026): `CycleTile` mit `art` (Linienzeichnung aus `views/club/stadium/PlanArt.tsx`: Platzart, Platzangebot, Dach, VIP, Kurven, Stehplätze hinter den Toren) oder `chip` (Bauzeit als Text) zeigt großes Symbol + Name und Vorschaubilder statt Punkten (`.pt-pictile`). Mehrere Tribünen: Größe rastet auf eine Stufe ein (`sizeTo`), Platzart eines Rangs gilt mit gewählten Kurven auch für deren Rang (`setCornerTierSeat`). Gästeblock über mehrere Tribünen (`FanStands.aways`, `awayStands`; `away` = erste). Seit Wahl 02 (15.12.2026) zeigen die Zeichnungen Bilder `images/stadium-planner/*.webp` (seit 17.12.2026 aus dem 3D-Modell statt KI-Bilder, siehe „Vorschaubilder der Planer-Kacheln“) (Komponente `Photo` in `PlanArt.tsx`, Ersatz bei fehlender Datei = Linienzeichnung); Kacheln mit Bild sind 318 px hoch (`.pt-pictile:has(.pt-photo)`), Bild 200 × 150, Vorschaubilder 62 × 46. Stil-Kachel (`StyleTile`, `StyleArt`) nimmt Fotos `images/stadium-planner/style-<Linie>-<Bauzeit>.webp` (Bauzeit = 1975/1988/2003/2022/2030), nur wenn in `STYLE_PHOTOS` (PlanTiles.tsx) eingetragen (alle Linien der Epoche, ab 2022 auch F–H).
- **Vorschaubilder der Planer-Kacheln** (Wunsch Pascal 17.12.2026: beim Durchklicken verschiebt sich das Stadion nicht, nur die Tribünen ändern sich; Stil = ganzes Stadion im Stil): alle Bilder kommen aus dem 3D-Modell, `node tests/planner-previews.mjs [filter]` (Testseite `tests/planner-preview-page.ts`; PNG 800 × 600 nach `test-output/planner-previews/`, dazu 400 × 300 webp über Pillow nach `images/stadium-planner/<name>.webp`; Filter z. B. `style-C-2022,goal`, `WEBP=0` nur PNGs). Ersetzt `SET=cards` in stadium-hifi-shots.mjs; nach jeder Änderung eines Stadiontyps dessen Bild neu machen. Je Bildsatz dasselbe Stadion und eine feste Kamera (nie aus der Hüllbox rechnen, sonst rutscht der Ausschnitt): Gesamtansicht (Kurven, Dach, Stil; Stil je Epoche gleiches Grundstadion), hoch über der Gegengerade (Stehplätze hinter den Toren, Hintertortribünen ohne Dach), vom Feld auf die Haupttribüne (VIP), Nahansicht eines Unterrangs (Platzart, Platzangebot). Park und Umgebung sind ausgeblendet, Grund hellgrau `#e9eaec`.
- Platzangebot im 3D-Modell: `StadiumTier.space` ändert den Sitzabstand (`seatPitch` in seats.ts, auch für die Zuschauer in crowd.ts): eng 0,45 m, normal 0,5 m, großzügig 0,56 m.
- **Kein Ruckeln nach Änderungen:** `viewer.set` gibt das alte Modell erst nach dem ersten Bild des neuen frei (`trash`), der Vorplatz behält sein Material – sonst übersetzt three.js die Shader nach jeder Planer-Änderung neu.
- **Komfort 0–100 und Baujahr je Tribüne** (Wunsch Pascal 15.12.2026): jeder Block hat optional `StadiumBlock.built` (fehlt = `stadium.built`); fertige Umbauten setzen es über `stampBuilt` (nur wenn Ränge, Dach, VIP oder Logen sich ändern). `stadiumComfort` rechnet Obergrenze und Komfort als Mittel der Blöcke nach Plätzen (`blockComfortOf`), Anzeige als `score` 0–100 gegen `standardCap(laufendes Jahr)` (`comfortScore`); die Engine rechnet weiter mit den Rohwerten. Je Tribüne `standComfortScore` (Planer-Kopf, Liste „Tribünen“ im Popover Bausubstanz). `planModel.same()` ignoriert `built`.
- Anzeigetafeln stehen im Stadion: ohne Dach auf Pfosten hinter der letzten Reihe, unter einem Dach flach an der
  Rückwand unter der Dachkante (`stadium3d/equipment.ts` `board(…, under)`), nie auf dem Dach.
- Durchgang wie ein Spieler: `node tests/stadium-planner.mjs [ordner]` plant mehrere Stadien (Umbau, Klick im Modell,
  Neubau 42.000 und 85.000) und prüft in jedem Schritt: Fenster ganz im Bild, feste Größe, nichts abgeschnitten,
  Knöpfe unten erreichbar. `VIEW=1366x768`, `SAVE=public/saves/test-1980.txt`, `BUILD=1` baut den Neubau wirklich.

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

## Neubau aus einem Guss (13.12.2026, Wunsch Pascal)
`rebuildBlocks` nimmt `fitUniform` (engine/stadiumRules.ts) statt `fitStructure`: alle vier Tribünen dieselben Ränge, alle Ecken
gleich (bevorzugt geschlossen); nur wenn es über 1,5 % genauer ist, weichen die Geraden im obersten Rang um eine Größe ab.
Im Modell (`build.ts`): haben alle 14 Blöcke dieselben Reihen (`ring`), läuft das Logenband rundum (`ringBand`) und Dach und
Fassade stehen auf der Höhe der höchsten Tribüne (`ringTop`; Stehränge sind flacher als Sitzränge). Bild: `node tests/stadium3d-shots.mjs <ordner> neubau`.

## Fertige Modelle (13.12.2026, Wunsch Pascal: realistische Strukturen)
Modelle liegen als kleine GLB-Dateien in `images/stadium3d/models/` (im Spiel `assets/stadium3d/models/`):
Fahrzeuge seit 17.12.2026 nur noch gerechnet (Pascal: Straßenbahn „sieht ganz schlecht aus“, dann „korrigiere alle Transportmittel“; die Tripo-Dateien `train`, `tram`, `bus`, `car` hatten verschmierte Texturen und sind gelöscht): Straßenbahn `tramModel.ts` (Niederflurbahn, drei Teile mit Gelenken), Regionalzug `trainModel.ts` (drei Wagen, Drehgestelle, Streifen und Türen in Linienfarbe, Führerstände mit Schrägscheibe, Stromabnehmer), Stadtbus `busModel.ts` (12 m, drei Doppeltüren rechts, Frontscheibe, Zielanzeige), Autos `cars.ts` (`parkedCar`, fahrend `carRig`). Der Flutlichtmast ist seit 14.12.2026 wieder gerechnet (siehe unten).
`gate` (nicht mehr benutzt, Tor jetzt `entryGate.ts`), `dugout` (Trainerbänke, `details.ts`).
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

## Kamera (Wunsch Pascal 13.12.2026)
- Linke Maustaste gedrückt verschiebt den Blickpunkt, rechte Maustaste (oder Umschalt + Ziehen) dreht, das Mausrad zoomt.
- Der Zoom reicht bis ins Stadion (`ZOOM_IN` in `viewer.ts`, rund 12 m Abstand): nah herangezoomt sinkt der Blickpunkt auf Augenhöhe, der Höhenwinkel geht bis fast waagerecht. Das gilt auch im Planer, das Modell zeigt dort den Entwurf.
- Bilder: `node tests/stadium3d-shots.mjs test-output/stadium3d innen`.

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

## Fans und Choreos (13.12.2026, Wunsch Pascal)
In der Spieltagsansicht zeigt die Kurve, was zur Epoche, zum Land, zur Fanszene und zur Rivalität mit dem nächsten Heimgegner passt.
Keine echten Gruppen, keine Schrift, keine Wappen: alle Motive sind Farbfelder in den Vereinsfarben.
- **Regeln** `engine/fanDisplay.ts` (ohne three): `fanDisplay({ year, cc, scene, rivalHeat, rate, seed })` → Anteil Schals (Strick bis 1994,
  danach bedruckt), Fähnchen, Schwenkfahnen und Stangenlänge (lang bis 1991), Zaunfahnen, Doppelhalter (ab `ultrasFrom(cc)` + 4 Jahre),
  Choreo (`mosaic` Papptafeln, `sheet` Blockfahne über den Unterrang, `streamers` Folienbahnen; Wahrscheinlichkeit nach Ultra-Anteil, Derby
  ≥ 40 ×1,5, Erzfeind ≥ 70 ×2,2), Bengalos/Rauch (Verbot je Land und Jahr `pyroBan`: Britische Inseln nach 1985 nie), Papierschnipsel
  (bis 1995, Süden mehr), Vorsänger (`capo`) und Trommeln. Fest je Spiel über `seed` (Spiel-ID).
- **Daten aus dem Spiel** `game/stadiumFans.ts` `matchdayFans(g, rate)`: nächstes Heimspiel (Gegner, Farben), Hitze aus `feudHeat`
  (fester Derbygegner mindestens 55), Fanszene aus `g.environment.scene`. Nur lesen, nichts im Spielstand.
- **3D** `stadium3d/fans.ts` `buildFans` aus den Figuren von `crowd.ts` (`figs`: Ort, Blickrichtung, Block, Lage `t`, Reihe `rf`):
  Arme + Schal oder Tafel als Instanz-Netze, Fahnen (Stange + Tuch je Motiv), Doppelhalter, Zaunfahnen (ein Netz mit Motiv-Atlas),
  Blockfahne über die Reihen des Unterrangs. Motive `stadium3d/fanTextures.ts` als `DataTexture` (Bau läuft auch unter Node).
  Bengalos, Rauch (Bengalo-Rauch rötlich, Rauchtöpfe in Vereinsfarben) und Papier `stadium3d/fanFx.ts` als `Points` mit eigenem Shader.
- **Bewegung** `stadium3d/fanShader.ts`: je Instanz `aFan` (0 Zuschauer, 1 Heimkurve, 2 Gäste); die Grafikkarte rechnet Hüpfen, Wippen,
  Wehen und Schwenken aus `uTime`, `uJumpHome`/`uJumpAway`, `uSing`. `StadiumModel.fans.tick(t)` (im Viewer-Takt), `viewer.celebrate(1|2)`
  = Torjubel (7 s voll, 5 s abklingen, Papier rieselt). Ohne Animation (einfache Stufe) steht alles in Ruhe.
- **Grafikstufen:** einfach ohne Arme, halb so viele Fahnen, wenig Rauch, keine Lichter; hoch mit flackernden Punktlichtern an den Bengalos.
- **Fertige Modelle** (Tripo3D, Konto Pascal, KI-erzeugt, 14.12.2026 neu aus Vorlagebildern): `fanPodium` (Vorsänger-Podest, 1,4 m breit, Deck 1,25 m = `CAPO_DECK`, Leiter zum Feld), `fanCapo` (Vorsänger mit Megafon und Schal, 1,95 m bis zur Hand, blickt zur Kurve), `fanDrum` (Trommel, 0,75 m) über `props.ts`, mit Farbtextur. Alles, was in der Textur Signalrot ist (Jacke, Schalstreifen, Kessel, Geländer), wird über `Prop.paint` in der Vereinsfarbe gezeigt (`clubKeyMaterial` in crowdModels.ts, gleicher Farbschlüssel wie die Zuschauer). Die frühere Einfärbung je Fläche (`PAINT`) ist entfallen (Pascal: sah schlecht aus). Vorderseite nach der Aufbereitung entlang x, daher `PODIUM_TURN`/`CAPO_TURN`. Fehlen sie, entfällt nur das. Rohdateien in Pascals Downloads, Aufträge in Tripo (Bild-zu-3D).
- **Zuschauer als Modelle** (`crowdModels.ts`, Wunsch Pascal 14.12.2026, nur Qualität „hoch“): 20 Tripo-Figuren `crowd01`–`crowd20` (15 stehend, 5 sitzend mit Stuhl), je ≈ 2.000 Dreiecke, Textur 1024 px, Blick +z, Boden 0. Die `NEAR_MAX` der Kamera nächsten Figuren (`CrowdLod.update` in `viewer.place`, neu bei 2,5 m Kamerabewegung) zeigen ein Modell, die schlichte Figur aus crowd.ts (samt Arme/Schal aus fans.ts, `hideFigs`) wird dafür ausgeblendet. Kleidung in Signalrot wird zur Farbe der Figur (Heim/Zweit/Gäste/Alltag); Maß ist der Rotanteil, damit Haut nicht mitgefärbt wird.
  - **Zweite Runde** (Wunsch Pascal 14.12.2026, Bild-zu-3D aus selbst erzeugten Vorlagen): `crowd21`–`crowd55`, jede Figur hat eine Art (`CrowdKind`): `vip` (21–24 Herr im Anzug sitzend, 25–28 Dame im Kamelmantel stehend, 29–32 Sakko sitzend), `ultra` (33–40 vermummt: Sturmhaube, Halstuch oder Kapuze mit Schal vor dem Gesicht), `jersey` (41–43 sitzend mit Schal, 44–55 stehend im Trikot), dazu `kid` (crowd09, crowd19) und `normal`. Aussortiert: drei Ultras ohne Beine, ein Sitzender mit zwei Extra-Stühlen. Dritte Runde (Pascal 14.12.2026): `crowd56`–`crowd65` VIP im Pullover über dem Hemd mit Schal (56/63 Herr stehend, 59–61 Dame stehend, übrige sitzend), aus 50 000 Flächen auf ≈ 4.900 Dreiecke (bei 2.000 verschmieren die Gesichter). Vierte Runde (Pascal 14.12.2026, 50 weitere): `crowd66`–`crowd115` – 66–79 Trikot stehend, 80–85 Trikot sitzend, 86–95 Alltagskleidung stehend (Kapuzenpulli, Daunenjacke, Lederjacke mit Schal …), 96–103 Alltagskleidung sitzend, 104–111 vermummte Ultras, 112–115 ältere Fans; Textur 512 px (spart Grafikspeicher, ≈ 1,4 MB je Modell statt 5,6 MB), Vorlagebilder 9:16 aus Tripo (Sitzende ausdrücklich auf *einem* Stuhl, sonst malt das Bild eine Bank mit). Tripo-Aufträge in project-files fans-3d/tripo-fans50-ids.json. Schals der einfachen Figuren: schmales Band mit zwei hängenden Enden (`scarfGeometry` in fans.ts, vorher breiter Kasten, wirkte wie eine Tafel).
  - **Bildkarten statt einfacher Figuren** (Wunsch Pascal 14.12.2026, „alte Modelle ganz raus“): `crowdImpostors.ts` rendert jedes geladene Tripo-Modell einmal von vorn in einen Atlas (128×256 px je Zelle, `bakeCrowdCards` in `viewer.ts`, sobald die Modelle geladen sind). Jede Figur außerhalb der nahen 3000 ist eine Karte aus 2 Dreiecken (alphaTest, gleicher Farbschlüssel und gleiches Modell wie im Nah-LOD, gleiche Sprung-/Sing-Animation). Sobald die Karten stehen, sind die einfachen Kastenfiguren und ihre Arme unsichtbar (`simpleArms(false)`); ohne Modelle (niedrige Stufe, Ladefehler) bleiben sie als Rückfall.
  - **Verteilung** (`crowdLod`, `CrowdMix` aus `FanDisplay.jerseys`/`masked`): VIP-Plätze (Rang `business`/`komfort` oder Mitte des Unterrangs eines `vip`-Blocks, `Fig.vip` in crowd.ts) zu 60 % schick; Fanblock/Gästeblock: Anteil `masked` vermummt, dann `jerseys` im Trikot, nur 2 % Kinder; übrige Plätze: Trikots × 0,35, 6 % Kinder, 4 % schick. Fehlt eine Art in der Haltung (stehend/sitzend), nimmt sie die nächste (ultra → Trikot → normal).
  - `fanDisplay`: `jerseys` 6 % (70er) → 50 % (ab 2000) + Fanclubs − Hooligans; `masked` nur mit Ultraszene (> 3 Jahre), ab 2000 stärker, Derby × 1,3, höchstens 30 %. Fahnen 14.12.2026 vermehrt (Schwenkfahnen × 1,6/1,3/1,1, Fähnchen bis 4,5), Doppelhalter höchstens 8 (Pascal: „mehr Fahnen als diese Plakate“).
- **Regeln für Tripo-Modelle (Pascal 14.12.2026):** immer ein gutes Vorlagebild (Tripo-Bildwerkzeug, freigestellt, ohne Logos), bei Bauteilen gerade Linien prüfen; fertiges Modell vor dem Einbau selbst prüfen (schiefe Linien, verschmierte Texturen → neu).
- **Seite:** `views/club/StadiumView.tsx` reicht `fans` an `Stadium3D`, Knopf „Tor!“ (`.sv-goal`) neben „Spieltag“.
- **Torszene:** dieselbe Rechnung nutzbar – `buildCrowd(…, anim)` + `buildFans(dim, blocks, profiles, figs, input, high)`, je Bild `tick`, beim Tor `celebrate`.
- Tests: `npm run test:fandisplay` (Regeln je Epoche/Land, Bau in beiden Stufen, Torjubel), Bilder `node tests/stadium3d-shots.mjs <ordner> fans`.


## Finaltag: Pokal-Podest, Einlaufen, Siegerehrung (14.12.2026, Wunsch Pascal)
„Bei Finalspielen soll der Pokal auf einem Podest am Spielfeldrand stehen, an dem die Spieler beim Einlaufen vorbeilaufen, und bei
der Siegerehrung recken die Spieler auf einer großen Bühne den Pokal in die Luft.“
- **Ablauf** `engine/finalCeremony.ts` (ohne three, auch für die 3D-Torszene nutzbar): `ceremonyLayout(year, frontY)` = Epoche
  (`classic` bis 1989: Tisch mit weißem Tuch, Holzpodest; `tv` bis 2005: Sockel, Fernsehbühne mit Rückwand und Konfetti; `show`:
  Glassockel, große Bühne mit Lichtwand, Konfettikanonen, Funkenfontänen), Lage des Podests (Mitte zwischen Tunnelmund und
  Seitenlinie), Bühne vor der Haupttribüne (Front zur Haupttribüne, hinten ein Podest für die zweite Reihe), Einlaufkinder ab 1996.
  `walkoutScript` (Schiedsrichter vorn, beide Teams links und rechts am Podest vorbei, Reihe vor der Haupttribüne, Kapitäne innen,
  winken) und `awardScript` (Sieger über die Treppen auf die Bühne, klatschen; Präsident übergibt dem Kapitän, der reckt den Pokal,
  alle springen, danach Recken in Wellen; Verlierer seitlich applaudieren) liefern je Zeitpunkt Ort, Blickrichtung, Haltung
  (`stand`, `clap`, `wave`, `armsUp`, `jump`, `hold`, `lift`, `hand`) mit Übergang und den Ort des Pokals.
- **3D** `stadium3d/ceremony.ts` `CeremonyView` (Podest, Bühne, Konfetti/Funken als `Points`-Shader, Pokal aus `trophy3d`
  `trophyObject` in echter Größe `TROPHY_H`) und `stadium3d/ceremonyFigures.ts` (Spieler aus runden Teilen wie `people.ts`, acht
  `InstancedMesh` für alle, Trikot/Hose/Stutzen je Figur, Arme als Richtung je Haltung). Viewer: `setCeremony(input | null)`,
  `playCeremony('walkout' | 'award')` (Kamera gleitet an einen festen Platz, beim Recken jubelt die Kurve des Siegers über
  `fans.celebrate`); ohne Animation (einfache Stufe) zeigt der Knopf den Höhepunkt als Standbild. Canvas `data-ceremony`.
- **Spiel** `game/finalCeremony.ts`: `finalDayOf(g)` sucht im Kalender 21 Tage voraus bzw. 4 Tage zurück das Endspiel des eigenen
  Vereins (Landespokal letzte Runde, bei Hin-/Rückspiel nur das Rückspiel; Europapokal-Finale; Supercup/Weltpokal „Finale“), Pokal
  über `shapeOf` wie in der Vitrine, nach dem Spiel den Sieger. `ceremonyInput` = Trikots (`kitBuild`, Ausweichtrikot bei ähnlichen
  Farben), Sieger. Vor dem Spiel ist der eigene Verein Sieger der Vorschau. Nichts im Spielstand.
- **Seite** Verein › Stadion › Spieltag: Karte `views/club/stadium/FinalCard.tsx` (`.sv-final`, feste Größe) oben rechts mit
  „Einlaufen“ und „Siegerehrung“; ohne Endspiel Schalter „Vorschau“.
- Tests: `npm run test:ceremony` (alle laufen dicht am Podest vorbei, niemand durch das Podest, Reihe, alle Sieger auf der Bühne,
  Kapitän reckt den Pokal über den Kopf, niemand schwebt), Bilder `node tests/stadium3d-shots.mjs <ordner> finale`, im Spiel
  `node tests/final-ceremony-shots.mjs [ordner]` (`QUALITY=high` am PC mit Grafikkarte zeigt die Bewegung).
- Offen: dieselbe Zeremonie in der 3D-Torszene mit den Mixamo-/Tripo-Spielern; Finale auf neutralem Platz zeigt das eigene Stadion.

- Seit 14.12.2026 (Wunsch Pascal: neueste Grafiken, Tripo in guter Qualität): Bühne und Podest je Epoche als Tripo-Modell (`stadium3d/ceremonyProps.ts`, `images/stadium3d/models/ceremony/stage-*.glb`, `podium-*.glb`); die gezeichnete Fassung bleibt als Ersatz (niedrige Qualität, Modell fehlt). Treppen, Reihen und hinteres Podest aus `STAGE_FIT` (engine/finalCeremony.ts), Spieler stehen über ein Höhenraster aus dem Modell auf den Stufen. Figuren = Tripo-Spieler der Torszene mit Mixamo-Bewegungen (`ceremonyModels.ts`), Trikots aus dem Baukasten. Schiedsrichter immer dunkel (Teile des Hemds liegen im Material der Hose). Trainerbank `dugout.glb` neu aus Tripo. Herkunft und Aufbereitung: `scripts/stadium3d/ceremony/README.md`.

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

## Gelände: Animationen beim Ziehen, Trainingsplatz (14.12.2026)
- Fehler Pascal „beim Scrollen halten alle Animationen an“: die Schleife in `viewer.ts` pausierte, solange gezogen wurde
  (`this.drag`). Sie läuft jetzt beim Ziehen, Drehen und Zoomen weiter.
- Trainingsplatz (`campus.ts`): Mittelkreis als geschlossener Ring aus 48 Stücken mit Anstoßpunkt (vorher 16 gleich
  gerichtete Striche), Tore über `goalFrame` mit Bodenrahmen und Streben nach hinten (große und kleine Tore).
- Spieler im Training sind die Tripo-Spieler des Finaltags: `Actor.player` (0 Vereinstrikot, 1 Leibchen) kennzeichnet sie,
  `trainingSquad.ts` führt sie über `CeremonyModels` (gehen, stehen); `viewer.ts` lädt die Figuren nach und baut dann nur
  die Darsteller neu. Ohne Modelle bleiben die einfachen Figuren aus `people.ts`. Tempo der Läufer 1,25 bis 2,15 m/s,
  weil die Aufnahme ein Gehen ist.

## Training mit echten Fußball-Bewegungen (17.12.2026, Pascal: „die Bälle warpen nur herum“, „Animationen krass basic“)
- Bewegungen: 26 Feldspieler- und 19 Torwart-Aufnahmen der Torszene (Pass, Annahme, Schuss, Kopfball, Paraden, Fangen,
  Abwurf, Laufen) als Skelett-GLB `images/stadium3d/models/training/moves.glb`/`moves-gk.glb` (ohne Mesh, Hüftweg
  herausgerechnet). Erzeugen: `scripts/stadium3d/training/` (`build-moves.mjs` → `measure-moves.mjs` → `gen-data.mjs`,
  Quelle = Torszene `public/match3d/tripo*/player.glb`, `_v2`-Fassungen aus Cascadeur werden bevorzugt). Gemessene Daten
  (Dauer, Weg, Drehung, Kontaktpunkt/-zeit, Abwurfpunkt, Laufgeschwindigkeit) stehen in `trainingMoves.data.ts`.
- `trainingMoves.ts` rechnet die Aufnahmen im Browser auf die Finaltag-Figuren um (`addTrainingMoves`, im Betrachter nach
  `loadCeremonyModels`).
- `drillPlay.ts` = Drehbuch: Figuren (`Fig`: hold/go/play/touch/close) und Ball (`Ball`: rest/roll/fly/hand/foot) als
  Schleifen. `touch` stellt die Figur so hin, dass der gemessene Kontaktpunkt der Aufnahme genau zur Kontaktzeit am Ball
  ist; der Ball bewegt sich nur nach Fuß-/Handkontakt (Rollen gebremst, Flug als Parabel). Was über das Schleifenende
  hinausgeht, läuft am Anfang weiter.
- Übungen in `drills.ts`: gemischt (Passpaare, Dribbling durch Stangen, Laufgruppe), Spielform mit Torabschluss,
  Torschuss nach Zuspiel, Torwarttraining (Schüsse auf vier Höhen, Abwurf), Sprint, Rondo.
- Test `npm run test:drillplay`: keine Sprünge von Spielern (> 9 m/s) oder Ball (> 32 m/s), jeder Stoß mit Fuß/Hand am Ball.
  Bilder: `node tests/drill-shots.mjs`, Testseite `window.drillSpots(t)` nennt die Lage der Figuren.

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
  A–E decken je fünf davon ab (A in den 2030ern neu „Holzring mit Gründach“); dazu drei neue Linien **F Holzbau**, **G Faltwerk**,
  **H Raumfachwerk & Glas**. Sie sind erst ab der Epoche 2022 wählbar (`styleLinesFor(epoch, keep)`, `LATE_LINES_FROM`);
  für ältere Epochen tragen sie Text und Bauweise der verwandten Linie (A, C, E), damit jeder Block gezeichnet werden kann.
  `StadiumBlock.style` nimmt zusätzlich 'F' | 'G' | 'H' (optionales Feld, keine Migration).
- Flutlichtmast: Lampengehäuse 1 m tief, Scheinwerfer nur noch als Fläche auf der Feldseite. Vorher lagen helle Lampenkästen
  18 cm vor einer 25 cm dünnen Rückwand und schimmerten aus der Ferne als Punkte durch (Tiefenpuffer). Bild: Filter `flutlicht`.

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

## Anzeigen kombinieren, Videoring, Videoring am Dach (15.12.2026)
- Wunsch Pascal: verschiedene Anzeigen nebeneinander, gleicher Typ tauscht. Drei Typen (`boardGroup`): `tafel` (hand, elektro),
  `wand` (video, led, **ring** = Bildband rund ums Stadion an der Rückwand), `mitte` (cube, modcube, **halo** = Videoring an der
  Innenkante des Dachs, Bild nach außen zu den Rängen). Gespeichert in `StadiumExtras.boards` (optional); lesen nur über
  `boardsOf`, schreiben über `withBoards` (`board`/`spots` tragen weiter die wertvollste Anzeige). Die alte Art `ledcube`
  wird beim Lesen in LED-Wände plus Würfel zerlegt und nicht mehr angeboten.
- Voraussetzungen (`boardNeeds`): Würfel = volles Dach über beiden Geraden; ring = Ränge auf allen Blöcken; halo = volles Dach
  über allen Blöcken, Höhen höchstens 2 m auseinander (`haloAllowed`). Je Typ bis zwei Orte, ein Ort nur einmal. Komfort = beste Anzeige.
- 3D: `EquipmentInput.boards`, Bänder über `ribbon()` in equipment.ts. Bilder: Filter `ringe`.
- Nachprüfung 15.12.2026: `viewer.still()` liest die ganze Zeichenfläche aus (`toDataURL`) und ist nur für Bilder gedacht. Drei
  Rückrufe (Modelle, Rasenstruktur, Fassaden) nutzten es zum Neuzeichnen und blockierten die Stadionseite beim Laden (im
  Test ohne Grafikkarte 40 s, Rauchtest brach ab); sie rufen jetzt `render()`. Preise der Ringe gesenkt (1,1 / 1,5 Mio. Basis).
- Prüfung der Anzeigen in allen 40 Stilen (Filter `stilanzeigen`, `sa<Stil>`; Testseite `showStyleBoards`): Sattel- und Tonnendächer
  (Epoche 0 der Linien A, D, E, F, H) enden weiter hinten und tiefer. `roofEdge()` in styleParts.ts gibt die Innenkante je Dachart;
  daran hängen der Videoring am Dach und das Flutlicht-Lichtband (beide schwebten dort vorher frei in der Luft).

## Ausstattung beim Neubau (15.12.2026)
- Wunsch Pascal: Anzeigen auch beim Neubau wählen. Planer-Schritt „Ausstattung“ auch für `kind === 'new'` (ohne Fan-Tribünen).
  Ausgangspunkt ist `freshExtras(club, blocks, year)` (Tafel/Banden der Zeit, keine Laufbahn, im Baupreis enthalten); der Aufpreis
  kommt aus `planExtras(freshExtras, Wahl)` in `rebuildPlanFor(g, spec, custom, extras)`. `startRebuild` legt die Wahl in
  `blockProject.extras`, bei der Eröffnung wird sie `stadium.extras` (ohne Wahl wie bisher abgeleitet).
- Dachring-Sperre (Meldung Pascal, Stand 2030): `haloAllowed` rechnete je Block mit eigenem Logenband, das 3D-Modell legt das Dach
  bei rundum gleichen Rängen aber als Ring auf die höchste Tribüne. Jetzt `roofHeights()` wie build.ts; `haloNeeds()` nennt die
  betroffenen Tribünen, der Planer zeigt den Grund offen unter den Kacheln (`.spx-why`). Die Ausstattung nutzt im Ring die gemeinsame Höhe.
- Preise der Anzeigen gesenkt (Pascal 15.12.2026): Videowand 60.000, LED 45.000, Würfel 110.000, großer Würfel und Videoring 220.000,
  Dachring 330.000 (1975-Basis); 2025 sind das rund 2,7 / 2 / 5 / 10 / 15 Mio. €.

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

