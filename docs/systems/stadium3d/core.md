# Stadion in 3D – Aufbau, Spiel-Anbindung, Etappen 5–8, Bibliothek, Tests

Teil von `docs/systems/stadium3d.md` (Index).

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
