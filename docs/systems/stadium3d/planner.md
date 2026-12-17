# Stadion in 3D – Planer, Neubau, Ausstattung, Anzeigen/Videoring

Teil von `docs/systems/stadium3d.md` (Index).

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
- **Vorschaubilder der Planer-Kacheln** (Wunsch Pascal 17.12.2026: beim Durchklicken verschiebt sich das Stadion nicht, nur die Tribünen ändern sich; Stil = ganzes Stadion im Stil): alle Bilder kommen aus dem 3D-Modell, `node tests/planner-previews.mjs [filter]` (Testseite `tests/planner-preview-page.ts`; PNG 800 × 600 nach `test-output/planner-previews/`, dazu 400 × 300 webp über Pillow nach `images/stadium-planner/<name>.webp`; Filter z. B. `style-C-2022,goal`, `WEBP=0` nur PNGs). Ersetzt `SET=cards` in stadium-hifi-shots.mjs; nach jeder Änderung eines Stadiontyps dessen Bild neu machen. Je Bildsatz dasselbe Stadion und eine feste Kamera (nie aus der Hüllbox rechnen, sonst rutscht der Ausschnitt): Gesamtansicht (Kurven, Dach, Stil; Stil je Epoche gleiches Grundstadion), hoch über der Gegengerade (Stehplätze hinter den Toren, Hintertortribünen ohne Dach), vom Feld auf die Haupttribüne (VIP), Nahansicht eines Unterrangs (Platzart, Platzangebot). Ausstattung (Planer-Schritt 3, `Tile` mit `photo` in PlanExtras.tsx, Kachel mit Bild 172 px hoch, `.spx-pic`): `board-<Art>` (Tafel/Videowand/Videoring naher Blick auf die Nordtribüne, „Keine“ = `board-none-wall`; Würfel/Dachring weiter Blick über das Feld, „Keine“ = `board-none`), `ads-<Art>` (Banden an der Gegengerade), `track-0/1` (Gesamtansicht). Park und Umgebung sind ausgeblendet, Grund hellgrau `#e9eaec`.
- **Kleine Stadionpläne** (Orte der Anzeigen in PlanExtras.tsx `SpotMap`, Fankurve/Gästeblock in PlanFans.tsx): gleicher Ring wie die Tribünenauswahl, runde Kurven als Viertelringe, Feld mit Linien; Form aus `stadiumRing.ts` (`stadiumRing`, `pitchLines`). Wunsch Pascal 17.12.2026: Tribünen gehen ineinander über, keine Kästen.
- Platzangebot im 3D-Modell: `StadiumTier.space` ändert den Sitzabstand (`seatPitch` in seats.ts, auch für die Zuschauer in crowd.ts): eng 0,45 m, normal 0,5 m, großzügig 0,56 m.
- **Kein Ruckeln nach Änderungen:** `viewer.set` gibt das alte Modell erst nach dem ersten Bild des neuen frei (`trash`), der Vorplatz behält sein Material – sonst übersetzt three.js die Shader nach jeder Planer-Änderung neu.
- **Komfort 0–100 und Baujahr je Tribüne** (Wunsch Pascal 15.12.2026): jeder Block hat optional `StadiumBlock.built` (fehlt = `stadium.built`); fertige Umbauten setzen es über `stampBuilt` (nur wenn Ränge, Dach, VIP oder Logen sich ändern). `stadiumComfort` rechnet Obergrenze und Komfort als Mittel der Blöcke nach Plätzen (`blockComfortOf`), Anzeige als `score` 0–100 gegen `standardCap(laufendes Jahr)` (`comfortScore`); die Engine rechnet weiter mit den Rohwerten. Je Tribüne `standComfortScore` (Planer-Kopf, Liste „Tribünen“ im Popover Bausubstanz). `planModel.same()` ignoriert `built`.
- Anzeigetafeln stehen im Stadion: ohne Dach auf Pfosten hinter der letzten Reihe, unter einem Dach flach an der
  Rückwand unter der Dachkante (`stadium3d/equipment.ts` `board(…, under)`), nie auf dem Dach.
- Durchgang wie ein Spieler: `node tests/stadium-planner.mjs [ordner]` plant mehrere Stadien (Umbau, Klick im Modell,
  Neubau 42.000 und 85.000) und prüft in jedem Schritt: Fenster ganz im Bild, feste Größe, nichts abgeschnitten,
  Knöpfe unten erreichbar. `VIEW=1366x768`, `SAVE=public/saves/test-1980.txt`, `BUILD=1` baut den Neubau wirklich.

## Neubau aus einem Guss (13.12.2026, Wunsch Pascal)
`rebuildBlocks` nimmt `fitUniform` (engine/stadiumRules.ts) statt `fitStructure`: alle vier Tribünen dieselben Ränge, alle Ecken
gleich (bevorzugt geschlossen); nur wenn es über 1,5 % genauer ist, weichen die Geraden im obersten Rang um eine Größe ab.
Im Modell (`build.ts`): haben alle 14 Blöcke dieselben Reihen (`ring`), läuft das Logenband rundum (`ringBand`) und Dach und
Fassade stehen auf der Höhe der höchsten Tribüne (`ringTop`; Stehränge sind flacher als Sitzränge). Bild: `node tests/stadium3d-shots.mjs <ordner> neubau`.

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
