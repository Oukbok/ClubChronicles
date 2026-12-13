# Wo im Spiel Text steht – Landkarte für neue Sprachen

Stand 13.12.2026. Diese Liste nennt **jeden Ort, an dem angezeigter Text entsteht**, das zugehörige Wörterbuch
und die Prüfung dafür. Wer eine neue Sprache anlegt, arbeitet sie von oben nach unten ab. Grundlagen der
Sprachschicht (deutscher Text = Schlüssel, Muster, `t()`/`tr()`/`tx()`): `docs/systems/i18n.md`.

## 1. Wörterbücher (`src/i18n/locales/<sprache>/`)

Eine neue Sprache braucht dieselben Dateien wie `en` (Schlüssel identisch, Stand 13.12.2026 rund 37.000 Einträge).
Nach jeder neuen Datei `node scripts/i18n/index-gen.mjs <sprache>`.

| Datei(en) | Quelle der deutschen Texte | Einträge (en) | Besonderheit |
|---|---|---|---|
| `common`, `ui`, `ui-extra`, `shell` | `src/ui/`, `src/shell/`, Kopfleiste, Menü (`MENU_STRUCTURE`) | 790 | Einzelwörter, Knöpfe |
| `components` | `src/components/` (Profile, Taktik, Aufstellung, Fenster) | 1.980 | |
| `screens` | `src/screens/` (Spielstart, Textmodus, Nächstes Spiel, Einstellungen) | 1.620 | |
| `views-*` (11 Dateien) | `src/views/<bereich>/` je Menübereich | 3.480 | |
| `editor` | `src/editor/` (Oberfläche des Datensatz-Editors) | 1.300 | Datensatz-Inhalte siehe 6 |
| `game-*` (11 Dateien) | `src/game/` – Meldungen im Postfach, Kalender, Presse, Verhandlungen | 6.170 | Sätze mit Lücken `{0}`, oft erst beim Anzeigen übersetzt |
| `game-engine` | `src/engine/` (Spielereignisse, Finanzposten, Verletzungen) | 1.500 | |
| `data-*` (6 Dateien) | `src/data/` (Info-Texte `infoTexts.ts`, Trainingslager, Vereinsgelände, Spielerprofil-Tipps, Geldgeber) | 4.420 | |
| `mgr-skills` | `src/game/managerSkills/` | 116 | |
| `briefings` | `src/data/briefings/` (Saison-Briefing, Artikel je Ereignis) | 2.680 | Titel und Text getrennte Schlüssel |
| `wiki` | `src/data/wiki*.ts` | 4.280 | jeder Absatz/Listenpunkt/Zelle ein Schlüssel; Prüfung `node tests/i18n-wiki.mjs` |
| `ticker`, `ticker-more` | `src/data/ticker/` (Live-Ticker, Auslosung, Halle) | 4.280 | Grammatik-Regeln: `?flag`/`!flag`, `{slot}`, `[a\|b]`, `#symbol#` müssen erhalten bleiben |
| `press`, `press-more` | `src/data/pressConf/pool/*.json`, `src/game/press/` (Zeitung) | 5.130 | Platzhalter `{gegner}`, `{spieler}` … unverändert |
| `code-terms` | fest im Code stehende Wörter, je Sprache anders gebeugt | 200 | Schlüssel mit Zusatz: `LV@pos`, `Achtelfinale@round`, `Deutschland@in`, `…@money` |
| `terms` | Einzelwörter aus dem Klicktest (Tabellenköpfe, Etiketten) | 840 | |
| `source-rest` | zusammengesetzte Sätze und Absender aus Spielständen (dieser Abgleich) | 680 | |

## 2. Texte, die der Code zusammensetzt

Diese Stellen bauen Sätze aus Stücken. Sie brauchen in jeder Sprache **eigene Muster-Einträge**
(ganzer Satz mit Lücken), weil Wortstellung und Beugung nicht übertragbar sind.

- Spielereignisse im Spielbericht: `engine/match/finish.ts` („Großchance für {0}: {1} vergibt.“, „Tor für {0} durch {1} (Vorlage {2}), …“).
- Begründungen der Ehrungen: `engine/seasonAwards.ts`, `engine/goldenBall.ts`, `engine/coachAward.ts` (Stücke mit „ – “ verbunden, Einzahl/Mehrzahl „1 Tor“/„{0} Tore“).
- Charakter-Entwicklung: `engine/characterGrowth.ts` („{0} steigt – jetzt {1} ({2})“); Auf-/Abwertungen `engine/ratingEvents.ts` („Name: Attribut +1, …“).
- Vorfälle im Stadion: `game/groundsGame.ts`; Steuerbescheid `game/clubTaxGame.ts`; Spielabsagen `game/fixtureWatch.ts`.
- Auslosungen und Kalender: `game/cupDraw.ts`, `game/euroSetup.ts`, `data/drawHistory.ts` (`roundArticle` = Artikel je Runde über `…@round`).
- Leih- und Kaufangebote: `game/loanMarket.ts`, `game/aiOffers.ts`, `game/incomingOffers.ts`; KI-Transfermeldungen `game/aiClubs.ts`, `game/aiContracts.ts`.
- Pressekonferenz-Nachhall: `game/pressConf/apply.ts` (Zitat in „…“ bleibt wörtlich, Rest Muster).
- Amateure im Pokal `game/reserveCup.ts`, Amateurligen `game/amateurLeagues.ts`, Trainerkarussell `game/coachCarousel.ts`.
- Datum und Zahlen: `ui/format.ts`, `engine/calendar.ts` (Gebietsschema je Sprache `NUM_LOCALE`), Geld `engine/moneyText.ts`, Mehrzahl-Endungen `PLURAL` in `i18n/index.ts`.
- Länder mit Präposition („in Jugoslawien“): `code-terms.json` `<Land>@in`.

## 3. Texte, die im Spielstand gespeichert werden

Postfach (`humans[*].messages`), Zeitung (`newsWire`), Kalender (`calendar.events`), Transferticker (`aiMarket.news`),
Spielereignisse (`fixtures`, `cup`, `euroCups`), Vereinsprotokolle (`clubs[*]…log`), Ehrungen, Karriere (`mgmt`).
Die meisten werden **deutsch gespeichert und beim Anzeigen übersetzt** (Sprache jederzeit umstellbar); einige
entstehen mit `t()` gleich in der Spielsprache und bleiben nach dem Umschalten so (Vertragsgespräch, Live-Ticker,
gekürzte Briefing-Sätze). Neue Meldungen möglichst deutsch speichern und einen Muster-Eintrag anlegen.

## 4. Was nicht übersetzt wird

Personen-, Vereins-, Orts- und Stadionnamen, erfundene Sponsoren (`engine/clubBusiness.ts`), Fanclubnamen
(`engine/fanScene.ts`), Zeitungsnamen (`game/press/calendar.ts`), Landesnamen der Ligastufen im Ausland
(„Promoción“, „Nacompetitie“), alte Attributnamen für den Import (`data/attrNames.ts`), Quellenangaben
(`data/reserveRules.ts`), Platzhalterorte der Reformen (`data/reforms.ts`). Stichwörter der Wiki-Suche
(`keywords` in `data/wiki*.ts`, klein geschrieben) sind derzeit nur deutsch: für eine gute Suche je Sprache
eigene Stichwörter ergänzen.

## 5. Bilder mit Schrift

Logo und Schriftzug sind sprachneutral. Pressefotos, Zeitungsrahmen und Mockups enthalten keinen lesbaren Text;
neue Bilder ohne eingebrannte Wörter anlegen (`docs/images/IMAGES.md`).

## 6. Datensatz

Datei-Schlüssel und Daten sind immer englisch. Anzeigetexte eines Datensatzes (Wettbewerbsnamen, Pressefragen,
Beschreibungen) stehen im Feld `i18n` (Sprache → Grundtext → Fassung) und liegen im Spiel über den Wörterbüchern
(`setContentTexts`); im Editor „Sprache der Inhalte“. Anleitungen für KI-Agenten: `docs/dataset-guide/` (englisch).

## 7. Außerhalb des Spiels

Steam-Shopseite (Projektordner `steam-shop/`), Erfolge (`game/achievements/`, Texte in `game-*`), Desktop-Hülle
(`desktop/`, Fenstertitel und Menü), Fehlermeldungen des Speicherns (`engine/save.ts`).

## 8. Prüfen einer Sprache

1. `I18N_LANG=<sprache> node tests/i18n-coverage.mjs` – klickt alle Seiten und sammelt sichtbare deutsche Reste.
2. `node tests/i18n-wiki.mjs`, `npm run test:pressconf` – Wiki und Pressekonferenz vollständig.
3. **Spielstand-Abgleich** (findet, was kein Klick erreicht: seltene Meldungen, zusammengesetzte Sätze):
   - Simulation sammelt alle Texte: `HARVEST=/tmp/de.json MANAGER=1 HUMAN=1 node scripts/sim.mjs 12`
     (deutsch gespielt; mit `I18N_LANG=<sprache>` in der Zielsprache gespielt; `START=1992` bzw. `START=2012` für spätere Epochen).
   - Abgleich: `node scripts/run-ts.mjs tests/i18n-harvest-check.ts /tmp/de.json <sprache> --skip=matchTickers`
     schreibt `test-output/i18n/harvest-missing.json` (`missing` = keine Fassung, `half` = noch deutsche Wörter).
   - Stand Englisch 13.12.2026: englisch gespielt 2 offene Zeilen, deutsch gespielte Stände zusammen rund 40
     (Namen mit „den“/„van der“, gekürzte Briefing-Sätze alter Stände).
4. `npm run i18n:check` listet Texte im Code ohne Eintrag (viele Fehlalarme: Namen, CSS, IDs).

## 9. Stand Spanisch, Französisch, Portugiesisch

`source-rest.json` und `terms.json` gibt es seit 13.12.2026 auch für `es`, `fr`, `pt` (gleiche Schlüssel wie `en`,
ohne die, die in der Sprache schon in einer anderen Datei stehen). Der Spielstand-Abgleich (Abschnitt 8, Schritt 3)
meldet für alle drei dieselben Reste wie für Englisch. Neue Schlüssel in `en/source-rest.json` oder `en/terms.json`
immer in allen Sprachen nachziehen; `tests/i18n-harvest-check.ts` kennt je Sprache Wörter, die dort kein Deutsch
sind (`OWN`, z. B. portugiesisch „das“).
