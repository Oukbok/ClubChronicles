# Leistung & Speicher über lange Karrieren

Wunsch Pascal (Nachtauftrag, Ziel Steam-Release mit 50+ Jahren): Rechenzeit je Tag und Saisonwechsel, Größe des Spielstands, Ladezeit und schwere Seiten messen, die teuersten Stellen verbessern – **ohne ein einziges Spielergebnis zu verändern**.

## Messwerkzeuge

- `node scripts/run-ts.mjs tests/perf-bench.ts [saisons=60]` – spielt wie `tests/sim.ts` (Seed 1975, Mönchengladbach automatisch) und schreibt je Saison: Rechenzeit je Tag (Ø/p95/max), Saisonwechsel, CPU-Zeit des Prozesses, Heap (mit `node --expose-gc` nach voller GC), Teilschritte von `processDay`/`startNextSeason` aus einem V8-CPU-Profil (`DRILL=f,g` schlüsselt weitere Funktionen auf, `CALLERS=f` zeigt Aufrufer, `DUMPPROF=pfad` speichert Profile für die DevTools, `PROF=0` ohne Profil), Größe des Spielstands je Feld nach `SIZES=1,10,20,40,60` Jahren (JSON, gzip, lz-string wie die Vorlagen, dazu stringify/parse) und mit `FP=1` einen Fingerabdruck je Saison (Tabelle, Kontostand, Spielerzahl, Europapokalsieger).
- `npm run build && SAVE=… node tests/page-bench.mjs` – lädt einen Spielstand im Browser (Playwright) und öffnet jede Unterseite zweimal (kalt/warm), gemessen vom Klick bis zum ersten Bild ohne Platzhalter, dazu die längste Aufgabe. `DIST=…` anderer Build, `THROTTLE=4` gedrosselte CPU.
- `node tests/startup-bench.mjs` – Ladezeit bis Hauptmenü und bis zum laufenden Spiel (Vorlage „Test 3 Jahre“).

**Messbedingungen:** Rechner mit 2 Kernen, auf dem parallel andere Aufgaben liefen (Last 2–9). Wanduhr-Zeiten schwanken deshalb stark; verglichen wird vor allem die **CPU-Zeit** je Saison, gemessen mit altem und neuem Stand **gleichzeitig** (gleiche Last für beide). Vorher = Commit `bd1f36d` (main), nachher = Branch `night/perf`.

## Nachtauftrag 12/2026: Laden, Speicher, Seitenwechsel (Test-Vorlagen 25/50 Jahre)

Messung `npm run build && node tests/perf-browser.mjs [läufe]` (Chromium, 1920 × 1080, frischer Kontext je Stand; die Vorlage wird wie „Spiel laden › Test-Vorlagen“ untergeschoben, als .txt und als gzip). Je Stand: Hauptmenü sichtbar, JS-Heap im Menü (nach GC), Laden bis zur Spieloberfläche, Heap nach dem Laden, RSS des Seitenprozesses, Summe aller 55 Unterseiten kalt/warm. `PAGES=0` ohne Seiten, `RUN=ms` lässt die Zeit laufen (Weiter/Simulieren/Fenster schließen), `PROFILE=…`/`RUNPROF=…` CPU-Profil, `HEAPPROF=…` Heap-Stichproben nach dem Laden, `GZ=0` ohne gzip-Fassung. Tage/Saisonwechsel ohne UI ab einer Vorlage mit Fingerabdruck und Hash des ganzen Spielstands: Messtreiber wie `perf-bench`, gleicher Startwert.

| Kennzahl (vorher → nachher) | 25 Jahre | 50 Jahre |
|---|---|---|
| Hauptmenü sichtbar | 0,91 → 0,60 s | 0,87 → 0,55 s |
| JS-Heap im Hauptmenü | 62 → 40 MB | 62 → 40 MB |
| Vorlage laden bis Spieloberfläche | 9,0 → 2,9 s | 10,1 → 3,3 s |
| JS-Heap nach dem Laden | 249 → ≈ 230 MB | 277 → ≈ 255 MB |
| 55 Unterseiten, warm (Summe) | 3,2 → 2,1 s | 3,3 → 2,5 s |
| 55 Unterseiten, kalt (Summe) | 5,1 → 3,3 s | 5,4 → 4,1 s |

Was die Zeit kostete und was geändert wurde (Ergebnisse unverändert):

- **Vorlagen als gzip** (`scripts/build.mjs` `splitTestSaves`, `engine/save.ts` `fetchBuiltinGzip`): lz-string auszupacken kostete 3–4 s je Vorlage. Der Build legt zusätzlich `dist/saves/<name>.json.gz` an (`index.json` nennt sie unter `gz`), das Spiel packt sie mit dem eingebauten `DecompressionStream` aus (Rückfall: .txt bzw. Stücke). Die .txt-Dateien in `public/saves/` bleiben unverändert (Werkzeuge, Tests). Die gerade kopierte Vorlage übernimmt `loadGame` direkt, statt sie aus IndexedDB erneut zu lesen und zu parsen.
- **Einzelne Zeile des Spielerpools** (`game/playerPool.ts` `poolRowOf`): Vorschau, Newscenter und Profile fragen einzelne fremde Spieler ab; dafür entstand bisher jeden Tag die Liste aller ≈ 147 000 Spieler der Welt. Jetzt wird nur die eine Zeile gebaut (Weltjugend über `worldYouthPoolRow`), gleiche Werte, gleiche Reihenfolge bei doppelten IDs – geprüft an allen 147 260 IDs des 50-Jahre-Stands.
- **Weltpool-Abgleich je Aufgabe** (`game/worldPool.ts` `ensureWorldPool`, `worldPoolBusy`, `worldClubsNow`): Jede Abfrage glich den ganzen Weltpool ab (≈ 10–16 ms). In derselben synchronen Aufgabe genügt ein Abgleich, solange der Pool sichtbar gleich ist (Array, Länge, Zähler, Weltjugend-Stand). Tagesablauf, Saisonwechsel, Laden und Spielstart laufen in `worldPoolBusy` und gleichen wie bisher bei jeder Abfrage ab.
- **Newscenter** (`game/messagePlayers.ts`): je Nachricht und Kaderspieler wurde ein regulärer Ausdruck neu übersetzt – jetzt nur, wenn der Nachname überhaupt im Text steht, und zwischengespeichert (≈ 0,2 s je Zeichnen der Liste).
- **Starspieler-Liste** (`data/legends/index.ts`, `data/dataset/builtin.ts`, `apply.ts`): die ≈ 27 000 Einträge lagen dreifach im Speicher (eingebaute Liste, Kopie als aktive Liste, Schnappschuss des eingebauten Datensatzes) und wurden beim Anwenden noch einmal kopiert. Die aktive Liste teilt bis zum ersten `applyDataset` die Einträge mit der eingebauten, der Schnappschuss hält sie nicht selbst, beim eingebauten Datensatz entfällt die zweite Kopie.
- **Kennungen der Starspieler** (`game/legendsGame.ts` `cache`): jede Abfrage zählte alle ≈ 27 000 Schlüssel von `legends2.done` (im Saisonwechsel zehntausende Male, Weltjugend fragt je Spieler). Gültigkeit jetzt über `done`-Objekt + Änderungszähler; jede Stelle, die einen Eintrag hinzufügt oder löscht, zählt `bumpStars` hoch (auch `youthCamps.ts`).
- **Speicher des vorgerechneten Spielerpools** (`game/marketView.ts`, `game/worldYouth.ts`): Empfehlungen, Sternspannen und leere Etiketten sind geteilte Objekte; Weltjugend-Zeilen tragen Name/Gesicht als Getter auf dem Prototyp (`YouthPoolRow`) statt zwei eigener Funktionen je Zeile.

Prüfung „gleiche Ergebnisse“: 420 Tage + Saisonwechsel ab der 25-Jahre-Vorlage und 260 Tage ab der 50-Jahre-Vorlage – Fingerabdruck und SHA-1 des ganzen Spielstands vorher/nachher gleich; `test:season`, `test:newgame-repro` Ausgabe identisch mit main; `test:savecompat` grün.

Verbleibende große Posten (nicht umgesetzt):
- **8,4 MB JavaScript beim Start**, davon 4,7 MB echte Kader (`data/legends/squads/`), 0,9 MB Weltsaisons, 0,3 MB Pressekonferenzen. Nachladen erst vor dem ersten Spiel ginge, braucht aber eine sichere Reihenfolge vor dem ersten `builtinDataset()` (Schnappschuss) und eine Eager-Fassung für die Node-Tests.
- **Spielerpool im Leerlauf vorgerechnet** (`game/poolMarket.ts` `warmPoolMarket`): hält Zeilen + Marktdaten aller Spieler der Welt (≈ 60–80 MB Heap), jeden Tag neu. Für schwache Geräte (iPhone) könnte man das Vorrechnen abschalten.
- **Spielstand 50 Jahre = 57 MB JSON** (IndexedDB unkomprimiert): größte Felder `world.history` 9,5 MB (davon Bestenlisten `pstats` je Saison), `worldTransfers.s` 8,4 MB, `former.p` 6,9 MB (614 eingefrorene Profile à ≈ 11 KB), `worldPool` 7,3 MB.
- Saisonwechsel 50 Jahre ≈ 4–5 s (Sommerfenster der Welt 1,5 s, Weltjugend 0,7 s, Auslandsstatistik 0,8 s); Tag Ø ≈ 60–70 ms, p95 ≈ 200 ms.
- `nameIndex` (verlinkte Namen in Texten) baut täglich einen Index über ≈ 80 000 Namen (≈ 0,3 s).

## Runde 2 (Nacht 12./13.12.2026): Speicher im laufenden Spiel

Messung wie oben (`tests/perf-browser.mjs`), neu: `RUN=ms` spielt jetzt über Auslosungen, Gala, Auf-/Abwertungsrunde hinweg (erster sichtbarer Treffer je Knopf), danach `runHeapMB`; `HEAPEVERY=ms` Heap/RSS zwischendurch, `HEAPPROF` bis Ende des Laufs, `HEAPSNAP=pfad` Heap-Schnappschuss (gestreamt), `MEMDUMP=1` Chromium-Speicher je Bereich (memory-infra), `IMGLIST=1` geladene Bilder mit Pixelgröße, `PAGEFILTER=regex` + `PASSES=n` einzelne Seiten wiederholt, `LOWMEM=1|0` Sparmodus erzwingen. Ohne UI: `tests/load-hash.ts` (Vorlage laden, n Tage, Hash des ganzen Stands). Heap-Stichproben mit Funktionsnamen: `DEBUG_BUILD=1 npm run build` (ohne Minify) und `DIST=` auf eine Kopie.

| Vorlage (Heap nach GC) | main | neu | neu im Sparmodus |
|---|---|---|---|
| 2030: nach dem Laden | 298 MB | 226 MB | 195 MB |
| 2030: nach 55 Unterseiten | 328 MB | 256 MB | 248 MB |
| 2030: RSS Seitenprozess nach dem Laden | ≈ 860 MB | ≈ 815 MB | ≈ 725 MB |
| 2000: nach dem Laden | 264 MB | 193 MB | – |
| 2030: Dez. 2030 → Juli 2031 durchgespielt | 335 → 343 MB | 261 → 272 MB | – |

Ladezeit und Seitenwechsel unverändert (Spielerpool einzeln gemessen: kalt ≈ 460 ms, warm ≈ 210–300 ms in beiden). Über eine halbe Saison wächst der Heap nur mit dem Spielstand (kein Leck).

Geändert (Spielergebnisse unverändert: Hash des ganzen Spielstands gleich wie main für neues Spiel 120 Tage `tests/state-hash.ts` und Vorlage 2030 + 60 Tage; `test:savecompat` grün, `test:season` wie main):
- **Starspieler nicht doppelt** (`data/dataset/apply.ts` `builtinLegendCopies`, `builtin.ts` `builtinDataset(shareLegends)`): Beim Laden/Spielstart legte `applyDataset` für den eingebauten Datensatz eine JSON-Kopie aller 46 705 Starspieler an (≈ 40 MB). Jetzt bleiben Einträge, an denen Ergänzen/Anpassen nichts ändert (alle), die eingebauten Objekte selbst; nur abweichende würden kopiert. Geprüft mit tief eingefrorenen Einträgen über `test:season` (kein Schreibzugriff im Spiel). Anwenden 0,5 → 0,16 s. Einziger Unterschied zur Kopie: `-0` statt `0` bei `maturity`/`longevity` von ≈ 1 100 Einträgen (rechnerisch gleich, Hash gleich).
- **Marktdaten des Spielerpools gepackt** (`game/packedMarketInfo.ts`): ≈ 150 000 MarketInfo-Objekte (je ≈ 450 Byte) liegen als Float64Array + geteilte Verweise; `get` baut das Objekt bei Bedarf mit denselben Werten und derselben Feldreihenfolge (alle 150 290 Zeilen der Vorlage 2030 mit `isDeepStrictEqual` geprüft). `sortRows` (`views/transfers/MarketTable.tsx`) rechnet den Sortierwert einmal je Zeile (gleiche Reihenfolge, 16 Sortierungen geprüft). Der alte Zwischenspeicher wird freigegeben, bevor der neue entsteht.
- **Sparmodus** (`ui/lowMemory.ts`, automatisch bei `navigator.deviceMemory` ≤ 4 und auf iPhone/iPad; von Hand `localStorage.fm1975_lowMemory` = '1'/'0'): kein Vorrechnen des Spielerpools im Leerlauf (erst beim Öffnen, beim Verlassen freigegeben), 24 statt 96 gehaltene Gesichter/Fotos, 120 statt 240 Miniaturen, nur die vier Papier-Texturen der Zentrale vorgeladen. Desktop/Steam unverändert.

Verbleibende große Posten (2030, nach dem Laden):
- **Spielstand selbst ≈ 112 MB Heap**: `world.history` ≈ 34 MB (Bestenlisten `pstats` je Saison), `worldPool.p` ≈ 27 MB, `clubTransfers.s` ≈ 18 MB, `worldTransfers.s` ≈ 17 MB, `former.p` ≈ 14 MB. Kleiner nur über ein anderes Format im Spielstand (Migration).
- **Dekodierte Bilder** (Chromium `cc/image_memory` ≈ 270 MB nach dem Laden, nicht im JS-Heap): Papier-Texturen (13 Stück, ≈ 50 MB dekodiert, vom Hauptmenü vorgeladen), Gesichter/Pressefotos der LRU-Liste, Startbild. Auf dem Desktop bewusst gehalten (keine Ladezeiten); im Sparmodus reduziert.
- Zeilen des Spielerpools selbst (`poolRows`, Weltjugend) ≈ 17 MB, Nationalteam-Kandidaten je Tag ≈ 6 MB.

## Runde 3 (Nacht 13./14.12.2026): Speicher im Spiel, Spielwoche und Saisonwechsel

Messung ohne UI mit den Test-Vorlagen: `node scripts/run-ts.mjs tests/save-bench.ts 0` bündelt, dann `SAVE=public/saves/test-2030.txt node --expose-gc --max-old-space-size=6000 test-output/save-bench.mjs 300` (run-ts gibt Node-Schalter nicht weiter). Lädt die Vorlage, spielt n Tage mit Manager-Autopilot wie die Oberfläche (Saisonwechsel am Saisonende), meldet Wochen, Saisonwechsel, `DAYS` (Summe, p50/p95/max), Heap. Schalter: `HASH=1` (Hash des ganzen Stands am Ende, vorher/nachher gleich), `TOPDAYS=n` langsamste Tage, `PROF=1` (`TOP`, `PROFOUT`), `PROFDAYS=datum,…` Profil je Tag nach `/tmp/perf/`, `PROFSEASON=1` Profil des Saisonwechsels, `HEAPEVERY`, `SNAPAT`/`HEAPSNAP`. Heap-Schnappschüsse > 512 MB auswerten: `node tests/heapsnap-report.mjs datei` (Dominatorbaum, größte Teilbäume mit Pfad, je Konstruktor; `TREE=n`, `DUPES=1`). Im Browser: `perf-browser.mjs` mit `MENUSNAP=pfad`.

| Browser, Vorlage 2030 (Heap nach GC) | vorher | nachher |
|---|---|---|
| Hauptmenü: JS-Heap | 81,9 MB | 57,7 MB |
| Hauptmenü: Quelltext im Heap | 19,2 MB | 5,8 MB |
| im Spiel nach dem Laden | 250,9 MB | 218,4 MB |
| RSS Seitenprozess im Spiel | ≈ 842 MB | ≈ 771 MB |

| Ohne UI (Node, 300 Tage inkl. Saisonwechsel) | vorher | nachher |
|---|---|---|
| 2030: Kristallstern-Gala (20.12.) | 767 ms | 383 ms |
| 2000: Kristallstern-Gala | 616 ms | 303 ms |
| 2030: Winter-Transferfenster der Welt (5.1.) | 681 ms | 520 ms |
| 2030: Saisonwechsel | 3,36 s | 3,2 s (schwankt ± 0,3 s) |
| 2030: Spielwoche im Mittel | 430 ms | 421 ms |

Spielwoche im Mittel kaum schneller: die Tage verteilen sich auf viele kleine Posten (Spiele der Sim-Ligen, Training, Nationalteams, KI-Transfers/Leihen); spürbar sind die Spitzentage, und die sind entschärft. Der Tageslauf wird ohnehin über `speedMs` (300–1600 ms je Tag) getaktet.

Geändert (Ergebnis gleich: `HASH=1` für 2030 und 2000 nach 300 Tagen wie main, `tests/state-hash.ts` neues Spiel gleich; `test:savecompat`, `test:season`, `test:world`, `test:squads`, `test:realsquads`, `test:templates`, `test:ui` grün):
- **Teil 1 (PR #551):** Weltpool-Abgleich (`game/worldPool.ts`): Verein je Lauf gleicher Vereine nachschlagen, Trikotnummern nur für Vereine mit fehlenden Nummern, `removeWorldEntry` in einem Durchgang.
- **Teil 2 (PR #556):** Echte Kader ab 2022 und 1975–2021 (≈ 40 MB Quelltext) nicht mehr im Bundle, sondern als `dist/data/squads-<hash>.json` (Register `data/legends/squads/raw.ts`, im Browser `squadRaw.browser.ts` per Top-Level-Await, Node direkt). Rohzeilen werden nach dem Aufbau freigegeben; gleiche Texte (Vereine, Daten, Positionen, Namen) der Laufbahnen nur einmal (`data/legends/intern.ts`). Quelltext lag als Zwei-Byte-String im Heap (ein Zeichen über U+00FF genügt).
- **Teil 3 (PR #568):** Transferprotokoll der Welt einbytig: Zeichen über U+00FF als `¦xxxx` (`worldTransfers.ts` `oneByte`/`decName`), alte Stände stellt `migrateWorldTransferNames` beim Laden um (idempotent). ≈ 17 → 8 MB.
- **Teil 4 (PR #568):** Sommerfenster der Welt: Vereinsindex statt `indexOf`, Potenzen in `pickRoomy` einmal je Fenster, `clubsIn` ohne Kopie.
- **Teil 5:** Kristallstern-Kandidaten in `withLeanMemo` (ein Kaderdurchlauf über den Weltpool statt einer je erster Liga); Transferfenster der Welt: erlaubte Vereine je Land einmal je Fenster (`allowedFor`), danach nur Binärsuche im Stärkefenster.

Weiter offen (gemessen, nicht umgesetzt): Saisonwechsel 2030 ≈ 3,2 s – Sommerfenster der Welt ≈ 1,4–1,9 s, `withLeanMemo`-Abschnitt ≈ 0,6 s, Weltjugend, `adoptWorldSquad`; täglich `syncWorldPool` (an 20 von 24 Tagen mit Abgängen, ≈ 7 ms/Tag), Nationalteams (`allStrengths`, `candidatesByNation`), `trainWeek`, KI-Leihen aus dem Ausland (`borrowFromWorld`). Spielstand ≈ 88 MB Heap (`world.history` 22, `former` 12,6, `clubTransfers` 11,8 MB) nur mit Formatänderung.

## Ergebnis Rechenzeit

Gleichzeitiger Lauf vorher/nachher, 25 Saisons ohne Profil (`PROF=0`):

| Kennzahl | vorher | nachher | Änderung |
|---|---|---|---|
| CPU je Saison (inkl. Saisonwechsel) | 6,87 s | 5,00 s | **−27 %** |
| Tag Ø (Wanduhr, unter Last) | 27,4 ms | 20,9 ms | −24 % |
| Tag p95 (Median der Saisons) | 108 ms | 72 ms | −33 % |
| langsamster Tag (Median der Saisons) | 650 ms | 361 ms | −44 % |
| Saisonwechsel (Median) | 1848 ms | 1006 ms | **−46 %** |
| Heap nach GC (Median) | 89 MB | 92 MB | +3 MB (Zwischenspeicher) |

CPU je Saison über 62 Saisons (gleichzeitiger Lauf mit Profil, ohne die fünf Saisons mit Größenmessung):

| Jahrzehnt | vorher | nachher | Änderung |
|---|---|---|---|
| 1970er | 8,87 s | 6,77 s | −24 % |
| 1980er | 7,88 s | 6,12 s | −22 % |
| 1990er | 9,28 s | 6,28 s | −32 % |
| 2000er | 9,48 s | 7,54 s | −20 % |
| 2010er | 8,68 s | 6,84 s | −21 % |
| 2020er | 8,82 s | 6,39 s | −28 % |
| 2030er | 8,76 s | 6,59 s | −25 % |
| gesamt (57 Saisons) | 8,83 s | 6,65 s | **−25 %** |

Die Rechenzeit wächst über die Jahrzehnte kaum (Spielerzahl bleibt bei ≈ 700–900 vollen Spielern, Weltpool ≈ 26 000); 60 Jahre laufen ohne UI in rund 6–7 Minuten CPU.

Teilschritte (ms je Saison, Mittel über 62 Saisons, Profil):

| Teilschritt | vorher | nachher | was geändert wurde |
|---|---|---|---|
| `processDayEvents` (Spieltage, Fenster, Bewertungen) | 3691 | 2976 | KI-Formationswahl, Europapokal-Hintergrundspiele |
| `nationalDaily` (Nationalteams, Weltrangliste) | 2574 | 1093 | Aufgebote ohne Vollsortierung |
| `ensureWorldPool` (montags) | 693 | 434 | nur prüfen statt neu aufbauen |
| `aiClubsDaily` (Saisonstart der KI) | 590 | 308 | KI-Formationswahl |
| `updateAges` | 446 | 359 | ohne Date-Objekte |
| `fixtureWatchDaily` | 426 | 421 | Termine je Verein einmal am Tag (Anteil klein) |
| `worldPoolSeason` (Saisonwechsel) | 793 | 384 | Überzählige einmal herausnehmen |
| Auslandsstatistik im Saisonwechsel (Bestenlisten + Die Besten + Goldener Schuh) | 973 | ≈ 635 | einmal je Liga, schnelleres Hashen |

Größter verbleibender Block ist die Match-Engine der eigenen Liga (`simulate` ≈ 1,0–1,1 s je Saison, `src/engine/match/` – bewusst nicht angefasst, anderer Branch).

## Ergebnis Spielstand

Größe nach N Jahren (Ende der Saison, alles im Spielstand; IndexedDB speichert das JSON **unkomprimiert**):

| nach | JSON vorher | JSON nachher | gzip vorher → nachher | lz-string (Vorlagen) vorher → nachher |
|---|---|---|---|---|
| 1 Jahr | 8,31 MB | 8,31 MB | 1,25 → 1,25 MB | 1,99 → 1,99 MB |
| 10 Jahre | 16,64 MB | 15,62 MB | 3,22 → 3,08 MB | 4,39 → 4,17 MB |
| 20 Jahre | 18,89 MB | 17,48 MB | 3,71 → 3,52 MB | 5,03 → 4,74 MB |
| 40 Jahre | 24,63 MB | 22,14 MB | 4,79 → 4,46 MB | 6,50 → 5,98 MB |
| 60 Jahre | 28,64 MB | **25,08 MB** (−12 %) | 5,53 → 5,10 MB | 7,53 → 6,82 MB |

Größte Felder nach 60 Jahren (KB JSON, vorher → nachher): `world` 5270 → 4460 (Welt-Historie 10 Saisons), `players` 4172, `leagueResults` 4039 → **1209**, `youthPlayers` 2565, `worldPool` 2412, `fixtures` 1821 (laufende Saison), `leagueArchive` 1302, `youthComps` 1229, `worldTransfers` 1132, `leagues` 1007, `clubs` 732, `clubTransfers` 574.

Geändert (verlustfrei, alte Spielstände werden beim Laden umgestellt):

- **Ergebnisse je Spieltag** (`game/leagueResults.ts`): je Liga und Saison Vereine und Termine einmal, je Spiel 12 Zeichen statt eines Tupels mit Datum und zwei IDs – ≈ 70 % kleiner (20-Jahre-Stand 1058 → 329 KB, alle 85 Ligen nachgeprüft gleich). Lesen nur über `resultsFor`, alte Tupel-Listen packt `migrateLeagueResults`.
- **Bestenlisten der Auslandsligen** (`WorldSeasonRecord.pstats`): Spieler einmal je Liga in einer Tabelle, Zeilen nur noch [Nummer, Wert]; die doppelte Torschützenliste `scorers` entfällt, wo Bestenlisten vorliegen (sie wird nur gelesen, wenn `pstats` fehlt). Welt-Historie 4303 → 3531 KB am 20-Jahre-Stand, 942 Wertungen nachgeprüft gleich (`migrateWorldStats`).

Wachsende Felder – alle großen Archive haben bereits eine Obergrenze: Welt-Historie (Details 10 Saisons, tiefe Ligen 3), Ergebnisse je Spieltag 40, Jugendwettbewerbe 50, Liga-Archiv 100, Vereins-Historie 200, Auszeichnungen/Goldener Ball 80, Spieler-Archiv 4000 Einträge, Transferprotokoll 8 Fenster, Weltwechsel ausgedünnt. **Ohne Obergrenze**, bewusst so gewünscht und klein: Transferarchiv je Verein `clubTransfers` (≈ 10 KB je Saison, „dauerhaftes Archiv“) und Platzierungen der Auslandsvereine `world.places` (≈ 6 KB je Saison, ein Zeichen je Saison und Verein). Nach 100 Jahren wären das zusammen ≈ 1,6 MB – keine Begrenzung nötig.

## Ladezeit und Seiten im Browser

- `startup-bench` (Vorlage „Test 3 Jahre“, je 2 × 3 Läufe abwechselnd): Hauptmenü ≈ 1,4–1,7 s, Spiel geladen ≈ 1,7–2,1 s vorher wie nachher (Schwankung durch Last größer als jeder Unterschied). Statisch geladenes JS beim Start unverändert 1913 KiB (gemessen über die Importe von `app.js`; der Wert „JS beim Start“ des Skripts schwankt mit dem Vorladen im Leerlauf).
- `page-bench` mit einem Spielstand nach 20 Jahren (Dezember 1994, `DUMP=… node scripts/sim.mjs 20`): Laden bis zur Spieloberfläche ≈ 1,9–2,3 s. Fast alle Seiten öffnen in unter 60 ms. Die schwersten (warm, mehrere Läufe, unter Last): Transfers › Spielerpool 250–460 ms (29 000 Spieler der Welt mit geschätzten Werten), Transfermarkt 140–300 ms, Beobachtung 125–220 ms, Jugend › Jugendwettbewerbe ≈ 110 ms, Verein › Stadion ≈ 100 ms (Zeichnung). Keine Seite hängt spürbar; der Alt-Spielstand wird im neuen Build ohne Fehler umgestellt.

## Bilder ohne Ladezeit (Wunsch Pascal: Zentrale/Newscenter, Steam-Fassung)

Messung `npm run build && node tests/image-load-probe.mjs` (`RUNS=3`, `CPU=4` gedrosselt, `DIST=…` anderer Build; frischer Browser-Kontext, lokaler Server wie die Desktop-Fassung). Gemessen wird je Bild-Frame, wann das letzte sichtbare Bild der Seite noch fehlte (img nicht geladen, Gesicht ohne `.loaded`, Wappen wechselt noch auf die zentrierte Fassung, CSS-Textur noch unterwegs) – „Verzögerung“ = Zeit vom Erscheinen der Seite bis zum endgültigen Bild. Spielstand Vorlage „Test 3 Jahre“, 1920×1080, Median aus 3 Läufen:

| Verzögerung nach Erscheinen | vorher | nachher | vorher 4× CPU | nachher 4× CPU |
|---|---|---|---|---|
| Zentrale nach „Laden“ | 741 ms | 0 ms | 1637 ms | 0 ms |
| Kader › Kader (25 Gesichter) | 191 ms | 0 ms | 394 ms | 0 ms |
| Zentrale erneut | 0 ms | 0 ms | 0 ms | 0 ms |
| Nachricht wechseln (Foto/Gesichter, 24 Nachrichten) | Median 18 / max 123 ms | 3 / 11 ms | 46 / 122 ms | 15 / 30 ms |

Ursachen vorher: Gesichter (Platzhalter bis `onLoad`, dann Einblenden), Wappen erst im Original und ~0,7 s später in der zentrierten Fassung (`ui/crestTrim.ts`), Pressefoto `loading="lazy"`. Die Zentrale erscheint nach „Laden“ unverändert schnell (ungedrosselt 1,8 → 1,7 s ab Klick); gedrosselt wartet das Laden höchstens `WARM_CAP_MS` = 600 ms länger, die Messwerte schwanken dort stark (Erscheinen 5,0–6,7 s je Lauf).

Was läuft:
- `ui/imagePreload.ts`: `preloadImage` = unsichtbares `<img>` + `decode()`. Akten-Texturen `UI_TEXTURES` (müssen den CSS-Adressen aus `31-dossier.css` exakt entsprechen, Prüfung `npm run test:images`) lädt das Hauptmenü im Leerlauf (`preloadUiTextures` aus App.tsx) und hält sie. Gesichter/Fotos liegen in einer begrenzten Liste (`LRU_MAX` 96) – nicht alle Hunderte Gesichter bleiben im Speicher; was herausfällt, darf der Browser verwerfen.
- `shell/warmImages.ts`: `warmGameImages` beim Laden/Starten eines Spiels, bevor die Zentrale erscheint (App.tsx, höchstens 600 ms): Texturen, zentrierte Wappen der eigenen Liga (`warmCrest`, ≈ 2,7 ms je Wappen), Gesichter des eigenen Kaders, Foto + Gesichter der ersten Nachricht. `warmSquadFaces` danach im Leerlauf (Kader + Jugend, höchstens 60).
- Newscenter: `readerPhoto`/`preloadReader` – beim Wählen einer Nachricht werden die Nachbarn (+1, −1, +2, +3) vorgeladen; Pressefoto ohne `lazy`, feste Seitenverhältnisse (`aspect-ratio`) gab es schon (kein Layoutsprung).
- `PlayerAvatar.preloadFace` dekodiert jetzt vor dem Markieren als fertig und lädt die Trikotmaske mit.
- Desktop (`desktop/main.cjs`): Spiel kommt weiter lokal über `app://`; Bilder und Stücke unter `assets/`/`chunks/` mit `Cache-Control: immutable` (nur Speicher-Cache der Sitzung, kein Festplatten-Cache für eigene Protokolle → nach einem Steam-Update keine alten Bilder). Web: `public/_headers` (Cloudflare) – `chunks/*` ein Jahr, `assets/*` einen Tag + `stale-while-revalidate` 30 Tage (Namen ohne Hash).
- Größe: Bilder, die das Spiel nicht mehr zeigt (früherer Büro-/Stadion-Hintergrund 3,5 + 0,4 MB, Zuschauerfoto 1,9 MB, Trikot 0,7 MB, `menu-bg-3.jpg`), wurden zunächst nicht mehr nach `dist` kopiert und sind inzwischen ganz gelöscht (Wunsch Pascal, November 2026; tote CSS-Adressen entfernt): `dist/assets` 73 → 66 MB. Hauptmenü-Bild als WebP über `scripts/optimize-images.mjs` (Chromium aus Playwright, keine neue Abhängigkeit; 471 → 243 KB, Original bleibt, Vergleich 1:1 ohne sichtbaren Unterschied, mittlere Abweichung ≈ 2,4/255).
- Pro Lauf lädt die Probe jetzt 104 statt 50 Bilddateien (6,1 statt 3,2 MB, lokal) – das Vorladen holt Texturen, Kadergesichter und Nachbar-Nachrichten im Voraus.

Offen: Wappen sind 256-px-PNG (≈ 90 KB); WebP würde ≈ die Hälfte sparen, Pfade stehen aber auch in Datensätzen.

## Gesichts-Miniaturen (Wunsch Pascal: kleine Köpfe nicht als 512 × 600 dekodieren)

Gesichter liegen als 512 × 600 WebP unter `images/faces/`, wurden aber auch als 17–34-px-Kopf in Listen (`FaceThumb`, Statistik-Boxen, Kader, Transfermarkt, Spielbericht, „Unsere Besten“) voll geladen und dekodiert (≈ 1,2 MB Bildspeicher je Gesicht).

- **Miniaturen** `images/faces-sm/` – gleiche Pfade, 128 × 150 (¼, gleicher Ausschnitt, Transparenz), WebP Qualität 0,9, ≈ 6,4 KB je Bild. Erzeugt mit `node scripts/face-thumbs.mjs` (Chromium aus Playwright wie `optimize-images.mjs`, 512 → 256 → 128 in Halbierungsschritten; ≈ 45 s für alle 1215, sonst nur geänderte Quellen: SHA-1 der Quelle in `images/faces-sm/manifest.json`, verwaiste werden gelöscht; `--all` alles neu, `--check` nur prüfen). `scripts/faces-register.mjs` ruft es am Ende mit auf. **Im Repo eingecheckt**, weil der Build auf Cloudflare/GitHub weder Chromium noch PIL hat; der Build kopiert sie wie alle Bilder, das Manifest steht in `NOT_SHIPPED`. `npm run test:images` meldet fehlende, veraltete (Quelle geändert) und verwaiste Miniaturen.
- **Auswahl** `components/PlayerAvatar.tsx`: `thumbFits(px)` = Anzeigebreite × max(2, Pixeldichte) ≤ 128 → bis 64 px (Retina 2×) die Miniatur (`thumbSrc`: `assets/faces/` → `assets/faces-sm/`, Trikotmaske ebenso), größer (Profil 160, Infokarte 116, Gespräch 146, Newscenter 84/100, Verhandlung 84 …) das Original. Fehlt eine Miniatur (404), fällt die Anzeige auf das Original zurück. Box, Seitenverhältnis und `--face-shift` bleiben gleich – Lage und Größe jeder Gesichts-Box vorher/nachher identisch (Zentrale 3, Kader 25, Statistik 90, Transfermarkt 60 Boxen), Screenshots 2× pixelgleich bis auf Glättung (mittlere Abweichung ≤ 0,03/255, kein Pixel > 16/255).
- **Eigene Porträts** (Datensatz, Data-URL): in kleinen Darstellungen einmal per Canvas auf 128 × 150 verkleinert (Ausschnitt wie `object-fit: cover`), als Blob-Adresse zwischengespeichert (höchstens 200); bis dahin das Original, danach zeichnet die Anzeige einmal neu (schon dekodiert, kein Aufblitzen). Prüfung in `tests/dataset-lib.mjs` (Kaderliste: Blob, 128 px).
- **Vorladen**: `preloadFace(…, small)` und `preloadImage(…, { small })` mit eigener Liste `LRU_SMALL_MAX` 240; `warmGameImages`/`warmSquadFaces` laden Kader + Jugend als Miniaturen (Zentrale „Unsere Besten“, Kader-Listen). Newscenter und Profil-Blättern laden weiter Originale.
- Unverändert groß: Auszeichnungen-Köpfe (`AwardFace`, Box ≈ 55 px, Größe über CSS) – ließen sich später auch umstellen.

Messung `npm run build && node tests/face-thumb-probe.mjs` (`DIST=…` vorher, `RUNS=3`, `SHOTS=…`): Vorlage „Test 3 Jahre“, 1920 × 1080, frischer Kontext; Zentrale → Kader › Kader → Wettbewerbe › Liga → Transfers › Transfermarkt; Bildspeicher über Chromium-Speicherabzug (Tracing „memory-infra“: `discardable` + `cc/image_memory` + Skia). Median aus 3 Läufen:

| | vorher | nachher |
|---|---|---|
| Bildspeicher nach dem Laden des Spielstands | 467 MB | 273 MB |
| Bildspeicher nach den vier Seiten | 662 MB | 285 MB |
| davon `discardable` / `cc/image_memory` | 448 / 213 MB | 196 / 89 MB |
| Gesichtsdateien geladen (149 Stück) | 5,9 MB | 1,0 MB (148 Miniaturen) |
| Gesichter fertig ab Klick: Kader (25) | 169–241 ms | 187–208 ms |
| Wettbewerbe › Liga (70 sichtbare) | 387–772 ms | 490–559 ms |
| Transfermarkt (19 sichtbare) | 641–1141 ms | 698–801 ms |

Die Ladezeiten hängen vor allem an der Rechenzeit der Seiten und schwanken unter Last stark (mehrere Läufe, Spannweite der Mediane); die Bilder selbst sind in beiden Fällen im ersten oder zweiten Bild der Seite fertig. Deutlich ist der Speicher: ≈ −190 MB schon nach dem Laden (Kadergesichter werden als Miniaturen vorgewärmt) und ≈ −375 MB nach vier Listen-Seiten. `image-load-probe`: Kader/Zentrale weiter 0 ms Verzögerung, geladene Bilddaten im Lauf 6,1 → 4,5 MB. Paket: `dist` +7,6 MB (1215 Miniaturen; `dist/assets` 67 → 75 MB, Gesichter-Originale 48 MB). Screenshots vorher/nachher `node tests/facethumb-shots.mjs [ordner]` (`DIST=…`, `SCALE=2`, `SWEEP=1` prüft auf allen Unterseiten: Miniatur nie > 64 px, kein Original ≤ 64 px).

## Was die Optimierungen tun (Ergebnisse unverändert)

- **Aufgebote der Nationalteams** (`game/national/pool.ts` `pickSquad`): die Wertung (Stärke + Note des Bundestrainers aus `hashStr`) wurde in jedem Vergleich der Sortierung neu gerechnet – jetzt einmal je Kandidat, dann nur die besten 3 Torhüter bzw. Feldspieler ausgewählt (gleiche Reihenfolge wie die stabile Sortierung, Gleichstand → frühere Stelle). Nation je Kürzel und Note je Jahr zwischengespeichert.
- **KI-Formationswahl** (`engine/aiManager.ts` `chooseFormation`, `engine/lineupAI.ts`): 33 Systeme fragten dieselbe Positionseignung je Spieler immer neu ab und bauten jedes Mal eine Ersatzbank, die niemand brauchte – jetzt `suitabilityMemo` und `noBench`.
- **Weltspieler** (`game/worldPool.ts`): montags wird nur geprüft, ob jemand ohne Verein in der Welt ist (meist nicht) statt den Pool neu aufzubauen; im Saisonwechsel werden Überzählige einmal am Ende statt je Verein über den ganzen Pool herausgenommen.
- **Europapokal-Hintergrundspiele** (`engine/euroLight.ts` `withWorldRosters`): Kader der Weltspieler je Spieltag über einen Vereins-Index statt zweimal je Spiel den ganzen Pool zu filtern.
- **Auslandsstatistik im Saisonwechsel** (`game/worldScorers.ts` `withLeanMemo`): Bestenlisten, Die Besten der Saison und Goldener Schuh verteilen dieselben Tore auf dieselben Kader – einmal je Liga. Der Zufall je Tor bleibt `mulberry32(hashStr(Schlüssel))`, der feste Schlüsselanfang wird aber nur einmal gehasht (FNV-1a läuft weiter, an 200 000 Schlüsseln geprüft gleich); Sortieren mit festem `Intl.Collator('de')`, reine Saisonzeilen ohne Sortieren.
- **Terminwart** (`game/fixtureWatch.ts`): Pokal-/Europapokal-/Hallentermine je Verein einmal am Tag (Verlegungen ändern nur Ligatermine).
- **Alter** (`engine/development.ts` `updateAges`): täglich für alle Spieler ohne zwei Date-Objekte je Spieler (Tag ≤ 28, sonst wie bisher).

Neue Zwischenspeicher sind in `game/resetModuleState.ts` eingetragen (`clearWorldRosters`, `clearLeanMemo`, Note des Bundestrainers in `clearNationalCache`).

## Prüfung „gleiche Ergebnisse“

- Fingerabdruck je Saison (`FP=1`) über **62 Saisons** vorher und nachher identisch; zweiter, gleichzeitiger Lauf über 25 Saisons ebenfalls.
- `node scripts/sim.mjs 20` (kompletter Balance-Bericht aller 20 Saisons) Zeile für Zeile identisch.
- `npm run test:newgame-repro` und `npm run test:season`: Ausgabe vorher/nachher identisch (gleiche Fingerabdrücke), alle Prüfungen bestanden.
- Außerdem grün: `test:world` (angepasst: prüft die Torschützen jetzt in `pstats`), `test:national`, `test:worldpool`, `test:goldenball`, `test:awards`, `test:euro2`, `test:leagues`, `test:ai`, `test:schedule`, `test:saves`, `test:continents`; `npm run check` 0 Fehler, `npm run build`.

## Nächste Kandidaten (nicht umgesetzt)

- Match-Engine der eigenen Liga (größter Einzelposten, eigener Branch).
- Spielerpool-Seite: geschätzte Werte für alle 29 000 Spieler bei jedem Öffnen (`marketInfoRows`, ≈ 80–230 ms); ein Zwischenspeicher über Seitenwechsel bräuchte einen sicheren Schlüssel (Scouting-Stab, Software, Berichte, Gespräche).
- `candidatesByNation` (≈ 0,5 s je Saison): baut an jedem Länderspiel-/Monatsersten alle Kandidaten neu; ein Zwischenspeicher bräuchte eine Änderungsmarke am Weltpool.
- Speichern: IndexedDB hält das JSON unkomprimiert (25 MB nach 60 Jahren, `JSON.stringify` einige 100 ms im Hauptthread). Für die Steam-Fassung (Electron) lohnt es, Spielstände komprimiert (gzip ≈ 5 MB) und außerhalb des Hauptthreads zu schreiben – das ist der Punkt, an dem echte Builds statt Browser-Tests sinnvoll werden.

## Jugend der Weltvereine (game/worldYouth.ts, 29.11.2026)
Messung: 40 Saisonwechsel nur der Welt (`worldPoolSeason`, neues Spiel 1975, gleicher Seed), vorher = origin/main.

| nach Jahren | worldPool + worldYouth JSON (gzip) vorher | nachher | worldTransfers JSON vorher → nachher |
|---|---|---|---|
| 0 | 2327 KB (523) | 2047 + 306 = 2353 KB (458 + 105) | – |
| 20 | 2355 KB (621) | 2246 + 339 = 2585 KB (592 + 111) | 623 → 810 KB |
| 40 | 2378 KB (640) | 2262 + 344 = 2606 KB (607 + 112) | 686 → 984 KB |

- Rund 20 000 Jugendspieler (U19/U17) kosten ≈ 310–345 KB JSON (3 Zahlen je Spieler, Namen fest aus der Nummer); die früheren 3 Jugend-Tupel je Weltkader (≈ 290 KB) entfallen. Nach 40 Jahren +228 KB JSON (+79 KB gzip) für Pool + Jugend; das Transferprotokoll der Welt wächst um ≈ 300 KB, weil mehr junge Talente wechseln bzw. verliehen werden.
- `worldPoolSeason` Ø 721 ms statt 974 ms: die Jugend selbst ≈ 100–300 ms, dafür ist die Namensbildung für Spieler mit abweichender Ethnie jetzt zwischengespeichert (`heritageLasts` in data/ethnicity.ts – gleiche Ergebnisse, `originsWithLast` lief vorher für jeden Nachnamen der Liste).
- Spielerpool (`poolRows`): +20 000 Zeilen, aber zwischengespeichert bis sich die Jugend ändert (Name/Gesicht als Getter, erst beim Anzeigen gebildet): kalt ≈ 200 ms wie vorher, danach ≈ 35–80 ms je Tag.
- Volle `perf-bench`-Läufe (40 Saisonen) vorher/nachher parallel brachen am Speicherlimit des Rechners ab (OOM, beide Läufe); nicht wiederholt.
