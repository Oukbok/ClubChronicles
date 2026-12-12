# Starspieler der Fußballgeschichte (früher „Ausnahmetalente“, „Legenden 2.0“) – Recherche

Stilles Feature (Wunsch Pascal): Die 152 besten und berühmtesten Spieler (132 + 20 Verteidiger/Torhüter, 11/2026), die zwischen 1975 und 2026 auf dem
Platz standen, laufen in jedem Spielstand unbemerkt mit (Option beim Spielstart, Standard „an“). Im Spiel und in
allen UI-sichtbaren Daten stehen **nur verfremdete Namen**; diese Datei ist die einzige Stelle mit den Vorbildern.
Daten: `src/data/legends/` (Format `types.ts`), Ablauf `src/game/legendsGame.ts`, Erzeugung `src/game/legendFactory.ts`,
zufällige Starspieler `src/game/starGen.ts`, Vereine `src/game/starPlace.ts`, Regeln `src/data/starRules.ts`.
Messung und Entscheidungen 11/2026: Abschnitt „Starspieler weltweit“ am Ende.
**Jahrgangslisten (30.11.2026, Wunsch Pascal):** dazu ~10 bekannte Spieler je Geburtsjahrgang 1955–2008 (458 weitere,
zusammen 610) – Vorbilder in `legends-jahrgaenge.md`; Sterne, Startverein, Export/Import und DDR-Flucht im Abschnitt
„Starspieler 2“ am Ende.

## Auswahlkriterien
1. **Aktiv 1975–2026**: mindestens eine Saison als Profi in diesem Zeitraum (Zoff, Maier, Beckenbauer, Cruyff,
   G. Müller spielten bis 1979–1984; Yamal, Musiala, Wirtz, Bellingham sind die jüngsten).
2. **Rang**: Ballon d'Or (Sieger/Podium), FIFA-Weltfußballer, WM-/EM-Titel als prägender Spieler,
   Europapokal-Sieger mit tragender Rolle, Torschützenkönig großer Turniere, IFFHS-/„FIFA 100“-Listen,
   Ballon-d'Or-Dream-Team 2020.
3. **Schwerpunkt Deutschland/Europa** (30 Deutsche inkl. 2 aus der DDR), dazu die Weltstars Südamerikas
   (Brasilien 8, Argentinien 3, Uruguay 1) und Afrikas (Liberia, Kamerun, Elfenbeinküste, Ägypten).
4. **Gestaffelte Potenziale**: 99 nur für Maradona/Messi, 97–98 für die prägenden Weltstars
   (Beckenbauer, Cruyff, Platini, van Basten, Zidane, Ronaldo, C. Ronaldo, G. Müller), 88–96 für den Rest.
5. **Verdeckte Werte nach der echten Karriere**: Konstanz (Leistungsschwankung), Nervenstärke (Endspiele,
   Elfmeter), Verletzungsanfälligkeit (van Basten, Ronaldo Nazário, Robben, Sammer hoch; C. Ronaldo,
   Lewandowski sehr niedrig), Entwicklungstempo (frühe Durchbrüche: Yamal, Mbappé, Rooney, Ronaldo),
   Professionalität (C. Ronaldo, Lewandowski, Lahm, Kimmich hoch; Sócrates, Romário, Ronaldinho niedrig),
   Frühreife/Langlebigkeit (Spätentwickler Klose, Drogba, van Dijk; lange Karrieren Maldini, Zoff, Modrić,
   Ibrahimović; früher Abbau van Basten, Sammer).

Quellen: Ballon-d'Or-Ergebnislisten 1975–2025 (France Football), FIFA-Weltfußballer 1991–2025,
Kader der WM/EM-Sieger 1974–2024, Torjägerlisten Bundesliga/WM, Spielerbiografien (Wikipedia, kicker-Archiv,
Transfermarkt für Verletzungshistorie und Einsatzjahre). Geburtsdaten nach Wikipedia.

## Verfremdung der Namen
- Nachname mindestens 3 Änderungen (Levenshtein, ohne Akzente) vom echten Nachnamen entfernt und enthält ihn nicht.
- Vorname weicht ab (mindestens 2 Änderungen); kein echtes Namenspaar.
- Geprüft in `tests/legends-test.ts` gegen die Tabelle unten (Spalte „Vorbild“).

## Liste (ID | Vorbild | Name im Spiel | Geburt | Land | Position | Potenzial)
| ID | Vorbild | Name im Spiel | Geburt | Land | Pos | Pot |
|---|---|---|---|---|---|---|
| brueckenhauer | Franz Beckenbauer | Ferdl Brückenhauer | 1945-09-11 | GER | LIB | 98 |
| muellner | Gerd Müller | Gerold Möllinger | 1945-11-03 | GER | MS | 97 |
| meierling | Sepp Maier | Hias Meierling | 1944-02-28 | GER | TW | 91 |
| breitwieser | Paul Breitner | Bertl Breitwieser | 1951-09-05 | GER | ZM | 92 |
| rummenhoff | Karl-Heinz Rummenigge | Kalle Rummenhoff | 1955-09-25 | GER | RA | 95 |
| schusterle | Bernd Schuster | Benno Schustrow | 1959-12-22 | GER | OM | 92 |
| schuhmeister | Toni Schumacher | Hartl Schuhmeister | 1954-03-06 | GER | TW | 90 |
| littbaske | Pierre Littbarski | Piet Littbaskow | 1960-04-16 | GER | RA | 88 |
| matthesius | Lothar Matthäus | Lutz Matthesius | 1961-03-21 | GER | ZM | 95 |
| vellmer | Rudi Völler | Rolf Völlrath | 1960-04-13 | GER | MS | 89 |
| brehmker | Andreas Brehme | Anselm Brehmhorst | 1960-11-09 | GER | LV | 89 |
| klinsberger | Jürgen Klinsmann | Jörg Klinsberger | 1964-07-30 | GER | MS | 90 |
| kohlhaas | Jürgen Kohler | Jochen Kohlhaas | 1965-10-06 | GER | IV | 89 |
| haeslinger | Thomas Häßler | Timo Häslinger | 1966-05-30 | GER | OM | 88 |
| sammler | Matthias Sammer | Mattes Sambrecht | 1967-09-05 | DDR | LIB | 91 |
| moerlein | Andreas Möller | Achim Mörlein | 1967-09-02 | GER | OM | 88 |
| kirschtner | Ulf Kirsten | Udo Kirschtner | 1965-12-04 | DDR | MS | 87 |
| kahnert | Oliver Kahn | Ole Kahrmann | 1969-06-15 | GER | TW | 92 |
| ballacher | Michael Ballack | Marek Ballacher | 1976-09-26 | DDR | ZM | 91 |
| klosinski | Miroslav Klose | Mirko Klosinski | 1978-06-09 | GER | MS | 89 |
| lahmberg | Philipp Lahm | Pit Lammert | 1983-11-11 | GER | RV | 92 |
| schweinsberger | Bastian Schweinsteiger | Benni Schwanstetter | 1984-08-01 | GER | ZM | 91 |
| neuerer | Manuel Neuer | Emil Neuhauer | 1986-03-27 | GER | TW | 94 |
| muellerheim | Thomas Müller | Tobi Möllerath | 1989-09-13 | GER | HS | 91 |
| kroske | Toni Kroos | Tilo Krosnik | 1990-01-04 | GER | ZM | 93 |
| oezilhan | Mesut Özil | Mert Özkilan | 1988-10-15 | GER | OM | 90 |
| huemmler | Mats Hummels | Max Hümmler | 1988-12-16 | GER | IV | 90 |
| kimmerich | Joshua Kimmich | Jonas Kimmerling | 1995-02-08 | GER | DM | 91 |
| musalla | Jamal Musiala | Jamiro Mosallek | 2003-02-26 | GER | OM | 93 |
| wuertzner | Florian Wirtz | Falk Würtzner | 2003-05-03 | GER | OM | 93 |
| kruijfken | Johan Cruyff | Joop Kruijfken | 1947-04-25 | NED | HS | 98 |
| krolsma | Ruud Krol | Rinus Kroolman | 1949-03-24 | NED | LIB | 89 |
| gullitsen | Ruud Gullit | Ruben Gulliksen | 1962-09-01 | NED | OM | 94 |
| bastelen | Marco van Basten | Mauro van Bastijnsen | 1964-10-31 | NED | MS | 97 |
| rijkhaart | Frank Rijkaard | Floris Rijkhaven | 1962-09-30 | NED | DM | 92 |
| bergkamper | Dennis Bergkamp | Daan Bergkemper | 1969-05-10 | NED | HS | 92 |
| robbema | Arjen Robben | Arno Robbertsma | 1984-01-23 | NED | RA | 92 |
| dijkhuis | Virgil van Dijk | Vincent van Deikhuizen | 1991-07-08 | NED | IV | 92 |
| platanis | Michel Platini | Marcel Platanier | 1955-06-21 | FRA | OM | 97 |
| papinaud | Jean-Pierre Papin | Jean-Luc Pappineau | 1963-11-05 | FRA | MS | 90 |
| cantonelli | Éric Cantona | Émile Cantonelli | 1966-05-24 | FRA | HS | 90 |
| zidaneau | Zinédine Zidane | Zinou Zadirane | 1972-06-23 | FRA | OM | 97 |
| henrion | Thierry Henry | Thibault Henrion | 1977-08-17 | FRA | MS | 94 |
| riberac | Franck Ribéry | Frédo Ribérault | 1983-04-07 | FRA | LA | 91 |
| benzemal | Karim Benzema | Kamel Benzemoun | 1987-12-19 | FRA | MS | 93 |
| mbappou | Kylian Mbappé | Kelyan Mbabanté | 1998-12-20 | FRA | MS | 96 |
| zoffoli | Dino Zoff | Elio Zaffetti | 1942-02-28 | ITA | TW | 91 |
| rossari | Paolo Rossi | Pino Rossetto | 1956-09-23 | ITA | MS | 90 |
| baresini | Franco Baresi | Fulvio Baressano | 1960-05-08 | ITA | LIB | 94 |
| maldinetti | Paolo Maldini | Pietro Maldinetti | 1968-06-26 | ITA | LV | 95 |
| baggiani | Roberto Baggio | Rodolfo Baggiani | 1967-02-18 | ITA | HS | 94 |
| pierro | Alessandro Del Piero | Alessio Del Piani | 1974-11-09 | ITA | HS | 91 |
| cannavelli | Fabio Cannavaro | Flavio Cannavelli | 1973-09-13 | ITA | IV | 90 |
| pirlotti | Andrea Pirlo | Amedeo Pirlanti | 1979-05-19 | ITA | DM | 92 |
| buffari | Gianluigi Buffon | Gianpaolo Buffardi | 1978-01-28 | ITA | TW | 93 |
| gonzalvo | Raúl González | Rubén Garzalvo | 1977-06-27 | ESP | MS | 92 |
| hernando | Xavi Hernández | Ivo Hermandaro | 1980-01-25 | ESP | ZM | 94 |
| iniestra | Andrés Iniesta | Adrián Iniestrada | 1984-05-11 | ESP | ZM | 94 |
| casillero | Iker Casillas | Ibai Casillero | 1981-05-20 | ESP | TW | 92 |
| ramoso | Sergio Ramos | Sebas Rambosio | 1986-03-30 | ESP | IV | 92 |
| cascanto | Rodrigo Cascante | Rodolfo Escalante | 1996-06-22 | ESP | DM | 92 |
| yamali | Lamine Yamal | Lamar Yamarou | 2007-07-13 | ESP | RA | 96 |
| keeghan | Kevin Keegan | Kieran Keighley | 1951-02-14 | ENG | HS | 91 |
| dalgleash | Kenny Dalglish | Kendall Dalgreave | 1951-03-04 | SCO | HS | 91 |
| linacre | Gary Lineker | Garth Linacre | 1960-11-30 | ENG | MS | 89 |
| shearwood | Alan Shearer | Alec Shearwood | 1970-08-13 | ENG | MS | 90 |
| beckford | David Beckham | Darren Beckwell | 1975-05-02 | ENG | RM | 89 |
| gerrardson | Steven Gerrard | Stewart Garradine | 1980-05-30 | ENG | ZM | 91 |
| rooneham | Wayne Rooney | Warren Rooneham | 1985-10-24 | ENG | HS | 91 |
| kaneford | Harry Kane | Harvey Kaynesford | 1993-07-28 | ENG | MS | 93 |
| bellingworth | Jude Bellingham | Jed Bellingworth | 2003-06-29 | ENG | OM | 93 |
| figueiro | Luís Figo | Lucas Figueiró | 1972-11-04 | POR | RA | 93 |
| ronalvo | Cristiano Ronaldo | Cristóvão Ronalves | 1985-02-05 | POR | LA | 98 |
| zicao | Arthur Zico | Arturzinho Zicardo | 1953-03-03 | BRA | OM | 94 |
| sofocles | Sócrates Brasileiro | Doutor Sófocles | 1954-02-19 | BRA | OM | 91 |
| romarinho | Romário Faria | Romarinho Sousela | 1966-01-29 | BRA | MS | 94 |
| ronaldao | Ronaldo Nazário | Reinaldão Nazarbes | 1976-09-18 | BRA | MS | 98 |
| rivalto | Rivaldo Ferreira | Rivaldinho Pereirinha | 1972-04-19 | BRA | OM | 93 |
| ronaldelo | Ronaldinho Gaúcho | Rodolfinho Gaudério | 1980-03-21 | BRA | OM | 96 |
| kaquinho | Ricardo Kaká | Ricardinho Kaquinho | 1982-04-22 | BRA | OM | 93 |
| neimarcos | Neymar Santos | Neimarcos Santinho | 1992-02-05 | BRA | LA | 94 |
| kempelli | Mario Kempes | Marcelo Kempelli | 1954-07-15 | ARG | MS | 90 |
| maradano | Diego Maradona | Dario Maradorro | 1960-10-30 | ARG | OM | 99 |
| messini | Lionel Messi | Leandro Mesquino | 1987-06-24 | ARG | RA | 99 |
| weahson | George Weah | Gordon Wehabo | 1966-10-01 | LBR | MS | 92 |
| schewtschenkow | Andrij Schewtschenko | Oleh Schewtschuk | 1976-09-29 | UKR | MS | 93 |
| laudrupsen | Michael Laudrup | Mogens Laudsgaard | 1964-06-15 | DEN | OM | 92 |
| simonsgaard | Allan Simonsen | Arne Simonsgaard | 1952-12-15 | DEN | HS | 89 |
| bonialek | Zbigniew Boniek | Zdzisław Bonieczko | 1956-03-03 | POL | OM | 89 |
| lewadowiak | Robert Lewandowski | Radosław Lewadowiak | 1988-08-21 | POL | MS | 94 |
| stoitschew | Hristo Stoitschkow | Kiril Stoikanow | 1966-02-08 | BUL | LA | 91 |
| modrinic | Luka Modrić | Lovro Modrovac | 1985-09-09 | CRO | ZM | 93 |
| ibrahimagic | Zlatan Ibrahimović | Zoran Ibrahimbegić | 1981-10-03 | SWE | MS | 91 |
| nedvidek | Pavel Nedvěd | Petr Nedvídek | 1972-08-30 | CZE | LM | 91 |
| haalvik | Erling Haaland | Eirik Haalvik | 2000-07-21 | NOR | MS | 95 |
| salahi | Mohamed Salah | Mahmoud Selhawi | 1992-06-15 | EGY | RA | 92 |
| bruynck | Kevin De Bruyne | Kasper De Bruyckere | 1991-06-28 | BEL | OM | 93 |
| etoumbe | Samuel Eto'o | Salomon Etoumbé | 1981-03-10 | CMR | MS | 91 |
| drogbeni | Didier Drogba | Désiré Drogbeni | 1978-03-11 | CIV | MS | 90 |
| suarte | Luis Suárez | Lucio Soarelli | 1987-01-24 | URU | MS | 93 |
| rivelao | Roberto Rivellino | Rivelão Batistela | 1946-01-01 | BRA | OM | 92 |
| bestwood | George Best | Geordie Besdale | 1946-05-22 | NIR | RA | 94 |
| deynarski | Kazimierz Deyna | Kazimir Deov | 1947-10-23 | POL | ZM | 90 |
| renselink | Rob Rensenbrink | Ruud Renselink | 1947-07-22 | NED | LA | 90 |
| lattowski | Grzegorz Lato | Grzesław Latski | 1950-04-08 | POL | RA | 89 |
| neeskamp | Johan Neeskens | Joop Neeskamp | 1951-09-15 | NED | ZM | 91 |
| millard | Roger Milla | Rogatien Mildou | 1952-05-20 | CMR | MS | 88 |
| blochnenko | Oleg Blochin | Oleksij Blochnenko | 1952-11-05 | UKR | LA | 92 |
| passarola | Daniel Passarella | Danilo Passaroni | 1953-05-25 | ARG | IV | 91 |
| sounesby | Graeme Souness | Gregor Sounderby | 1953-05-06 | SCO | ZM | 89 |
| falconi | Paulo Roberto Falcão | Paulinho Falconi | 1953-10-16 | BRA | ZM | 91 |
| pfaffaert | Jean-Marie Pfaff | Jean-Luc Pfeau | 1953-12-04 | BEL | TW | 89 |
| bradigan | Liam Brady | Lorcan Bradigan | 1956-02-13 | IRL | ZM | 88 |
| robshaw | Bryan Robson | Brendan Robshaw | 1957-01-11 | ENG | ZM | 89 |
| dasajew | Rinat Dassajew | Rustam Dastanow | 1957-06-13 | RUS | TW | 91 |
| elkjaersen | Preben Elkjær | Palle Elkheim | 1957-09-11 | DEN | MS | 89 |
| sanchiz | Hugo Sánchez | Humberto Santchero | 1958-07-11 | MEX | MS | 91 |
| prudhommeau | Michel Preud'homme | Mikaël Prudhommeau | 1959-01-24 | BEL | TW | 90 |
| bilanow | Ihor Belanow | Ihnat Bilenkow | 1960-09-25 | UKR | MS | 89 |
| valderrosa | Carlos Valderrama | Carlitos Valdecasa | 1961-09-02 | COL | ZM | 89 |
| francescotti | Enzo Francescoli | Enrico Francelotti | 1961-11-12 | URU | OM | 91 |
| butraguero | Emilio Butragueño | Emiliano Butracero | 1963-07-22 | ESP | MS | 90 |
| pelewa | Abédi Pelé | Abdul Pelangwa | 1964-11-05 | GHA | OM | 89 |
| hagescu | Gheorghe Hagi | Gheorghiță Hagescu | 1965-02-05 | ROU | OM | 92 |
| stojkovac | Dragan Stojković | Dragiša Stojanovac | 1965-03-03 | YUG | OM | 90 |
| sukerac | Davor Šuker | Darko Šuković | 1968-01-01 | CRO | MS | 90 |
| batistini | Gabriel Batistuta | Gabino Batistini | 1969-02-01 | ARG | MS | 92 |
| laudsholm | Brian Laudrup | Bjarne Laudsholm | 1969-02-22 | DEN | LA | 89 |
| nakaoka | Hidetoshi Nakata | Hidetaka Nakamori | 1977-01-22 | JPN | OM | 88 |
| owensby | Michael Owen | Mitchell Oweworth | 1979-12-14 | ENG | MS | 91 |
| seonheung | Son Heung-min | Heung-jin Seon | 1992-07-08 | KOR | LA | 91 |
| vinicinho | Vinícius Júnior | Vinicinho Paixão | 2000-07-12 | BRA | LA | 93 |
| figuermonte | Elías Figueroa | Eladio Figuermonte | 1946-10-25 | CHI | IV | 90 |
| tomaszkiewicz | Jan Tomaszewski | Jacek Tomaszkiewicz | 1948-01-09 | POL | TW | 88 |
| scirelli | Gaetano Scirea | Gaudenzio Scirelli | 1953-05-25 | ITA | LIB | 91 |
| stieleck | Uli Stielike | Udo Stieleck | 1954-11-15 | GER | LIB | 89 |
| nkondalo | Thomas N'Kono | Théophile N'Kondalo | 1955-07-20 | CMR | TW | 89 |
| foerstemann | Karlheinz Förster | Kurt-Heinz Förstemann | 1958-07-25 | GER | IV | 89 |
| schmeelbach | Peter Schmeichel | Preben Schmeelbach | 1963-11-18 | DEN | TW | 92 |
| kafunde | Cafu | Celso Kafundé | 1970-06-07 | BRA | RV | 92 |
| saarloos | Edwin van der Sar | Egbert van der Saarloos | 1970-10-29 | NED | TW | 91 |
| thurassin | Lilian Thuram | Lucien Thurassin | 1972-01-01 | FRA | RV | 91 |
| carlito | Roberto Carlos | Renildo Carlito | 1973-04-10 | BRA | LV | 92 |
| nestorini | Alessandro Nesta | Alessio Nestorini | 1976-03-19 | ITA | IV | 92 |
| puyarri | Carles Puyol | Carmel Puyarri | 1978-04-13 | ESP | IV | 90 |
| terrance | John Terry | Jack Terrance | 1980-12-07 | ENG | IV | 90 |
| vidakov | Nemanja Vidić | Nenad Vidakov | 1981-10-21 | SRB | IV | 89 |
| secharek | Petr Čech | Pavel Šecharek | 1982-05-20 | CZE | TW | 91 |
| courtelaine | Thibaut Courtois | Thierry Courtelaine | 1992-05-11 | BEL | TW | 92 |
| diavolo | Rúben Dias | Rodrigo Diavolo | 1997-05-14 | POR | IV | 90 |
| hakkouri | Achraf Hakimi | Akram Hakkouri | 1998-11-04 | MAR | RV | 89 |
| gvardanic | Joško Gvardiol | Josip Gvardanić | 2002-01-23 | CRO | IV | 90 |

## Starspieler weltweit (Stand 29.11.2026, Entscheidungen Pascal)

**Entscheidungen:** „Ausnahmetalente“ heißen Starspieler; Jahrhunderttalente (Liste ab Potenzial 98: 6 Einträge, im Spiel
Potenzial 95–96) nur 1–2 je Geburtsjahrzehnt, Lücken füllt der Zufall. Jeder Starspieler entsteht mit 15 in der Jugend eines
Vereins seines Heimatlandes (Jugendqualität, fast immer 1. Liga), Übersee wächst unsichtbar auf und wechselt mit 18–24 nach
Europa, Ostblock bis zur Öffnung 1988–1990 nur im eigenen Land (Ausnahme seltene Flucht mit Nachricht/Sperre). Bis 16 folgt er
der Kurve seines Vorbilds, mit 17 halb, ab 18 frei; keine feste Spitze. Zusätzlich 20–25 zufällige Starspieler je Jahrgang
(Potenzial 84–90, Länder nach Stärke/Epoche, alle Positionen) und sehr selten Stars in Jugendcamps. Nichts wird gelöscht:
Verkäufe ins Ausland/unterklassig, Bosman-Abgänge, Spieler abgestiegener/aufgestiegener Vereine und aufgelöster Staaten
spielen als Weltspieler weiter. KI-Vereine kaufen echte Weltspieler, Topvereine im Ausland kaufen Leistungsträger der KI.

**Messung:** eigener Messtreiber außerhalb des Repos (wie `tests/sim.ts`, eigener Verein vom Autopiloten geführt), je Saison
alle Starspieler (Liste + zufällig) mit Ort (volle Kader, Weltspieler, Weltjugend), Stärke, Verein/Land, dazu Spieler ≥ 85/90/93
weltweit (volle Kader + Weltspieler) und in der Spielerliga, Kristallstern, größte Häufung je Verein, Verschwundene (nicht mehr
auffindbar vor dem 30. Geburtstag, ohne Karriereende), Spielstandgröße. „vorher“ = Stand main vor dieser Arbeit (alle Stars in
der Spielerliga), „nachher“ = diese Fassung. Läufe: A 1975 Gladbach (Seed 1975), B 1975 Bayern (Seed 7, nur nachher), C 1975
Frankfurt (Seed 42, nur nachher), D 1995 Gladbach, E 2010 Frankfurt, F England 1975 Derby, G 3. Liga 2010 Erfurt, H DDR 1980 Jena.

| Lauf | Saisons | ≥ 90 Welt Ø (max) | ≥ 93 Welt Ø | ≥ 85 Welt Ø | ≥ 90 Spielerliga Ø | ≥ 85 Spielerliga Ø | Kristallstern an Starspieler | Häufung je Verein Ø (max) | verschwunden < 30 | Spielstand am Ende |
|---|---|---|---|---|---|---|---|---|---|---|
| A vorher | 45 | 2,3 (8) | 0,2 | 54 | 1,6 | 16,2 | 26/45 | 5,6 (10) | 10 | 22,4 Mio. Zeichen (2020) |
| A nachher | 50 | 5,8 (10) | 2,3 | 78 | 1,8 | 14,8 | 38/50 | 11,0 (16) | 2 | 25,8 Mio. (2025) |
| B nachher | 40 | 4,3 (8) | 1,8 | 66 | 1,3 | 15,8 | 31/40 | 12,1 (20) | 1 | 23,6 Mio. |
| C nachher | 40 | 4,8 (9) | 1,4 | 60 | 2,0 | 15,9 | 28/40 | 11,4 (17) | 2 | 23,7 Mio. |
| D vorher (1995) | 30 | 2,2 (7) | 0,0 | 81 | 0,8 | 17,0 | 17/30 | 6,5 (10) | 6 | 20,9 Mio. |
| D nachher | 30 | 4,5 (9) | 1,6 | 92 | 1,2 | 16,4 | 13/30 | 9,4 (13) | 2 | 23,7 Mio. |
| E vorher (2010) | 25 | 3,5 (6) | 0,3 | 68 | 2,2 | 13,0 | 10/25 | 4,4 (9) | 2 | 20,4 Mio. |
| E nachher | 30 | 3,7 (8) | 1,1 | 92 | 1,1 | 15,0 | 12/30 | 7,9 (11) | 1 | 25,5 Mio. |
| F vorher (England) | 30 | 2,6 (5) | 0,2 | 55 | 1,7 | 20,0 | 14/30 | 6,4 (11) | 3 | 19,6 Mio. |
| F nachher | 40 | 4,0 (7) | 1,8 | 61 | 1,1 | 16,4 | 26/40 | 11,5 (17) | 1 | 24,7 Mio. |
| G vorher (3. Liga 2010) | 15 | 1,5 (4) | 0,1 | 63 | 0,5 | 3,6 | 2/15 | 2,0 (5) | 18 | 16,6 Mio. |
| G nachher | 25 | 3,2 (6) | 1,4 | 88 | 0,0 | 0,0 | 5/25 | 7,3 (10) | 0 | 20,2 Mio. |
| H vorher (DDR 1980) | 20 | 2,5 (7) | 0,1 | 45 | 1,6 | 9,2 | 2/20 | 2,1 (5) | 4 | 16,9 Mio. |
| H nachher | 30 | 3,9 (6) | 1,7 | 61 | 0,9 | 8,5 | 13/30 | 11,1 (18) | 3 | 23,3 Mio. |

Häufung „vorher“ zählt nur die Spielerliga (dort waren alle Stars), „nachher“ alle Vereine der Welt.

**Lauf A je Jahrzehnt (nachher):** neu = erstmals erschienen (L Liste / G zufällig / C Jahrhunderttalent), Herkunft
D/Westeuropa/Ostblock/Übersee, Positionen TW/Abwehr/Mittelfeld/Sturm, Ø je Saison.

| Jahrzehnt | neu L/G/C | Herkunft | Positionen | ≥ 85 Welt | ≥ 90 Welt (davon Stars) | ≥ 93 Welt | ≥ 90 / ≥ 85 Spielerliga | Kristallstern Star | Wo erwachsene Stars spielen |
|---|---|---|---|---|---|---|---|---|---|
| 1970er | 52/103/2 | 23/96/27/11 | 20/45/41/51 | 46 | 3,0 (2,2) | 0,2 | 1,0 / 14,0 | 3/5 | Spielerliga 19 %, England 14 %, Niederlande 11 % |
| 1980er | 29/223/2 | 19/142/35/58 | 20/71/83/80 | 53 | 7,3 (7,1) | 3,0 | 3,4 / 14,7 | 7/10 | England 27 %, Spanien 17 %, Italien 13 %, Spielerliga 10 % |
| 1990er | 28/238/1 | 30/149/27/61 | 25/81/80/81 | 54 | 4,2 (3,6) | 2,0 | 1,6 / 15,2 | 10/10 | Spanien 23 %, England 22 %, Italien 17 % |
| 2000er | 22/228/3 | 26/129/22/76 | 23/62/90/78 | 81 | 7,3 (6,5) | 2,9 | 2,3 / 14,2 | 8/10 | England 25 %, Italien 24 %, Spanien 17 % |
| 2010er | 14/229/0 | 13/151/15/64 | 17/74/70/82 | 112 | 6,6 (6,3) | 3,1 | 0,8 / 15,9 | 7/10 | England 26 %, Spanien 23 %, Italien 14 % |
| 2020er (bis 2025) | 1/125/1 | 6/79/8/34 | 13/36/41/37 | 118 | 4,0 (2,8) | 0,5 | 0,7 / 13,8 | 3/6 | England 28 %, Spanien 23 % |

Zum Vergleich vorher je Jahrzehnt: ≥ 90 Welt 1,7–3,0, ≥ 93 Welt 0–0,3, Stars nur in der Spielerliga, nach 2030 keine neuen.

**Befunde:**
- Keine Inflation: weltweit 3–7 Spieler ≥ 90 je Saison (nie mehr als 10), fast alle Starspieler; ≥ 85 weltweit +10–40 %.
  Spitzenwerte 93–95; Jahrhunderttalente erreichen in 5–6 von 7–9 Fällen 93+, normale Listen-Stars meist 88–92,
  zufällige nur selten 90 (8–35 von 600–1150). Spielerliga: ≥ 85 und ≥ 90 unverändert (keine Masseneinwanderung).
- Herkunft: Jugend im Heimatland, ~90 % der zufälligen Stars in einer 1. Liga; Ostblock nie vor der Öffnung im Westen
  außer durch Flucht (in den Läufen 0–4 Stars je Lauf; seit der Messung trifft die Flucht alle guten Spieler gleich
  wahrscheinlich und ist mit 50 % je Jahr seltener).
- Verschwundene vor 30: 0–3 je Lauf (vorher 2–18); bekannte Wege gefunden und behoben (Abstieg unter die simulierten
  Ebenen, Aufsteiger ohne Übernahme, aufgelöste Staaten, Jugend nach Abstieg, Verkäufe ins Ausland).
- Häufung: Spitzenvereine im Ausland sammeln bis 16–20 Starspieler (viele zufällige im Bereich 80–86). Weiche Gegenmittel
  (Gehaltsgefüge bei Wechseln, Stammplatzsuche, Abwerbung der Jugend nur bis drei Ausnahmetalente) wirken, eine Grenze
  gibt es nicht. Weltvereine haben noch keine Gehälter – offen bis zum Gehaltsmodell der Welt.

**Nachtrag Gehälter (29.11.2026):** `buyWorldPlayer` prüft jetzt den Gehaltsspielraum des Käufers wie jeder andere
KI-Kauf (`aiCanPay` aus aiClubs.ts mit der Mindestforderung aus `willJoin`, inkl. Deckel für überzogene Forderungen).
Weltvereine haben weiter kein Gehaltsbudget (offene Frage). Die Prüfung greift: in 15 Saisons (Lauf A) scheiterten 49
von 88 Gehaltsprüfungen (je Kaufversuch bis zu drei Kandidaten), 39 Weltspieler-Käufe kamen zustande. Abgelehnte Käufe werden meist durch erzeugte Zugänge ersetzt,
deshalb ändert sich die Zahl der Stars in der Spielerliga kaum. Messung mit gleichem Seed, vorher = main 9dadf58,
Ø je Saison („Stars“ = Starspieler in vollen Kadern der Spielerliga, ≥ 85/90 = alle Spieler der Spielerliga):

| Lauf | Saisons | Stars Spielerliga vorher → nachher | davon ≥ 80 | ≥ 85 Spielerliga | ≥ 90 Spielerliga | ≥ 85 Welt | ≥ 90 Welt |
|---|---|---|---|---|---|---|---|
| A 1975 Gladbach | 30 | 25,4 → 28,9 | 19,7 → 23,1 | 15,7 → 15,7 | 2,2 → 1,4 | 61,4 → 58,9 | 5,6 → 4,9 |
| F England 1975 Derby | 30 | 29,0 → 32,3 | 23,8 → 25,6 | 16,7 → 18,0 | 0,8 → 1,5 | 64,1 → 59,2 | 4,1 → 4,2 |
| E 2010 Frankfurt | 20 | 26,6 → 25,9 | 23,4 → 21,7 | 15,4 → 16,1 | 1,1 → 1,5 | 84,6 → 81,2 | 3,5 → 2,6 |

Kein spürbarer Effekt auf die Spielerliga: Unterschiede in beide Richtungen, im Rahmen des Zufalls (ein Lauf je Fassung).
- Spielstand: +3–5 Mio. Zeichen nach 30–50 Jahren (mehr Weltspieler, weil niemand mehr gelöscht wird), ≈ +13 %.

## Starspieler 2 (30.11.2026, Entscheidungen Pascal)

1. **Bekannte Gesichter:** ~10 reale Vorbilder je Geburtsjahrgang 1955–2008 (`list5–10.ts`, Vorbilder in
   `legends-jahrgaenge.md`), alle Kontinente und Positionen. Zufällige Starspieler nur noch als 2–3 Überraschungen je
   Jahrgang plus die Lücke bis 10 Einträge (`genCount`); nach den realen Jahrgängen also ~12–13 zufällige je Jahrgang.
2. **Sterne** (1–5, halbe Schritte) legen das Potenzial zum Karrierestart fest (Spielskala `STAR_POT`): 2,5 → 82–83,
   3 → 84–85, 3,5 → 86–87, 4 → 88–90, 4,5 → 91–94, 5 = Jahrhunderttalent → 93–97 (Spitze um 95). Ältere Einträge behalten
   ihr Potenzial (Sterne daraus abgeleitet). Auf-/Abwertungen über die normale Entfaltung bleiben.
3. **Editor:** Liste nach jeder Spalte sortierbar (Sterne, Startverein …), Startverein = Datensatz- oder Weltdaten-Verein
   (Übersee wechselt im üblichen Alter dorthin), Export/Import als Datei `fm1975-starspieler` mit optionalen Spielerbildern.
4. **Flucht aus dem Ostblock – DDR häufiger.** Fußball stellte die meisten Republikflüchtlinge des DDR-Leistungssports
   (Stasi-Akten, Ausstellung „Im Objektiv der Staatsmacht“ des Bundesarchivs): Norbert Nachtweih und Jürgen Pahl 1976
   (U21-Spiel in der Türkei), Lutz Eigendorf 1979 (Freundschaftsspiel BFC – Kaiserslautern), Trainer Jörg Berger 1979
   (Jugoslawien), Falko Götz und Dirk Schlegel 1983 (Europapokal in Belgrad, ein Jahr Sperre), Frank Lippmann 1986
   (Uerdingen) u. a. – etwa ein bekannter Fall alle ein bis zwei Jahre; fast alle gingen in die Bundesliga (gleiche Sprache,
   automatisch Bundesbürger). Polen, Ungarn und die ČSSR ließen ältere Spieler ab Ende der 1970er legal ins westliche Ausland
   wechseln (z. B. Deyna 1978, Nyilasi 1983, Panenka 1981), Fluchten waren dort seltener; die Sowjetunion öffnete 1988.
   Umsetzung (`FLIGHT`/`FLIGHT_WEIGHT` in data/starRules.ts, game/starFlight.ts): je Saison ein Wurf DDR (0,5) und ein Wurf
   übriger Ostblock (0,3, Gewicht je Land); beim BRD-Start (DDR ohne Kader) ein unsichtbarer DDR-Starspieler (Gewicht 0,12)
   oder ein Oberliga-Spieler ohne Namen, der neu bei einem Verein der Bundesrepublik auftaucht; Sperre ein Jahr.
   Prüfung (`tests/star-extra-checks.ts`, 4 Spielstände × 15 Jahre): DDR 31, übriger Ostblock 12 Fälle (≈ 0,5 bzw. 0,2 je Saison),
   davon 3 DDR-Starspieler. Quellen: bpb „Die Mauer muss weg“ (Fußball in der DDR), Bundesarchiv „Im Objektiv der Staatsmacht –
   Surveilling sports traitors“, Biografien der genannten Spieler.

**Messung Starspieler 2** (Messtreiber außerhalb des Repos wie oben, gleiche Seeds; „vorher“ = Läufe `new_*` vom 29.11.,
„nachher“ = diese Fassung; E2 = nachher mit Lückenfüllern im Sternemix der Liste, der endgültige Stand):

| Lauf | Saisons | ≥ 90 Welt Ø (max) | ≥ 93 Welt Ø | ≥ 85 Welt Ø | ≥ 90 Spielerliga Ø | ≥ 85 Spielerliga Ø | Kristallstern an Starspieler | Häufung je Verein Ø (max) | verschwunden < 30 |
|---|---|---|---|---|---|---|---|---|---|
| A 1975 Gladbach vorher | 50 | 5,8 (10) | 2,3 | 78 | 1,8 | 14,8 | 38/50 | 11,0 (16) | 2 |
| A nachher | 50 | 4,5 (8) | 1,6 | 66 | 1,4 | 14,5 | 22/50 | 7,9 (12) | 3 |
| D 1995 Gladbach vorher | 30 | 4,5 (9) | 1,6 | 92 | 1,2 | 16,4 | 13/30 | 9,4 (13) | 2 |
| D nachher | 30 | 5,1 (11) | 1,9 | 87 | 1,2 | 15,1 | 11/30 | 9,0 (14) | 2 |
| E 2010 Frankfurt vorher | 30 | 3,7 (8) | 1,1 | 92 | 1,1 | 15,0 | 12/30 | 7,9 (11) | 1 |
| E2 nachher | 30 | 3,0 (10) | 0,8 | 93 | 0,9 | 15,0 | 12/30 | 7,7 (11) | 1 |

Befunde: keine Inflation – weltweit 3–5 Spieler ≥ 90 je Saison, ≥ 93 unter 2; die 610 Listen-Stars erreichen meist 84–89,
nur ~25 von ~590 kommen über 90 (Lauf A), Jahrhunderttalente 1–2 je Jahrzehnt (A: 9 erschienen, 8 ≥ 90, 5 ≥ 93).
Weniger zufällige Stars kosten etwas Breite (≥ 85 Welt Lauf A 78 → 66), Häufung bei Spitzenvereinen geht zurück
(11,0 → 7,9). Nach den realen Jahrgängen (Lauf E, 2030er) hielten Lückenfüller mit 84–90 die Spitze zu dünn
(≥ 90 Welt 1,8); mit dem Sternemix der Liste 3,3 (vorher 3,9). Spielstand unverändert groß (≈ 25 Mio. Zeichen nach 50 Jahren).

## Starspieler 3 (30.11.2026, Wünsche Pascal)

1. **Sterne → Potenzial neu** (Spielskala, `STAR_POT`): 5 ★ = Jahrhunderttalent **96–99** (gewünscht 96–100; die Spielskala
   endet bei 99 – Attribute, `truePotential` und der Speicher der Weltjugend kennen keine 100), 4,5 ★ 90–95, 4 ★ 85–89,
   3,5 ★ 83–84, 3 ★ 81–82, 2,5 ★ 79–80, 2 ★ 77–78, 1,5 ★ 75–76, 1 ★ 72–74. Das Feld `potential` der Liste, der Editor-Datensätze
   und Dateien bleibt unverändert (alte Skala, Bezugsspanne `STAR_REF`); `legendGamePot` legt seine Lage in der Bezugsspanne
   verhältnisgleich in die neue Spanne – die Abstufung innerhalb einer Sternestufe bleibt. Ergebnis der eingebauten Liste
   (610): 5 ★ 6 Einträge mit 98–99, 4,5 ★ 38 mit 90–93, 4 ★ 153 mit 85/87/89, 3,5 ★ 186 mit 83–84, 3 ★ 180 mit 81–82,
   2,5 ★ 47 mit 79–80. Zufällige Jahrhunderttalente 96–99 (60/25/10/5 %), Überraschungen 85–92 (meist 4 ★).
   Starspieler im Weltpool wachsen jetzt bis Potenzial − 1 (vorher Deckel 93 für alle Weltspieler; normale Weltspieler
   unverändert).
2. **Keine festen Vereine:** die eingebaute Liste trägt keinen Startverein (Test); im Editor bleibt das Feld optional, das
   Formular zeigt den aktuellen Namen des gewählten Vereins.
3. **Umbenannte Vereine im Editor:** Die Vorschlagsliste aller Vereins-IDs war nur an Zahl/Länge der IDs gebunden und zeigte
   nach einer Umbenennung den alten Namen; Änderungen an deutschen/DDR-Vereinen in den Weltdaten (Ligen je Saison) kamen nicht
   bei den Startvereinen an (Startverein-Auswahl der Starspieler, Spielstart 1975) und wurden bei der nächsten Änderung eines
   Startvereins sogar zurückgedreht. Jetzt: Spiegelung in beide Richtungen (`mirrorStart`/`mirrorWorld`), Umbenennungen
   `rename` eines Vereins entfallen, sobald sein Name im Editor geändert wird (sonst käme ab dem Umbenennungsjahr der alte
   Name zurück). Test in `tests/editor-qol.mjs` (Abschnitt 7).
4. **Breite der Weltspitze – Recherche.** Für Bewertungen auf der EA-Skala (Maßstab des Spiels) gibt es Zahlen nur für die
   letzten gut zehn Jahre: FIFA 14 (2013) 4 Spieler ≥ 90, 12 ≥ 88, die Nr. 50 hat 85 (≈ 55–60 Spieler ≥ 85, Sportskeeda
   „Official FIFA 14 ratings: Top 50“); FIFA 19 (2018) 15 ≥ 90, 41 ≥ 88, die Nr. 100 hat 85 (≥ 100 Spieler ≥ 85, Goal.com
   Top 100); FIFA 23 (2022) 10 ≥ 90, 30 ≥ 88, 91 ≥ 85 (footballtransfers.com Top 100); EA FC 24 (2023) 8 Männer ≥ 90,
   25 ≥ 88 (earlygame.com Top 100). Für die 1970er–90er gibt es keine vergleichbaren Bewertungen; der Profifußball war
   kleiner (Ostblock und Übersee kaum im Westen, weniger Vollprofis), plausibel sind deutlich weniger Spieler auf diesem
   Niveau. Maßstab also: heute etwa 55–100 Spieler ≥ 85 und 4–15 ≥ 90, früher weniger.
   Die Breite im Spiel (Messung unten, Lauf A auf dem aktuellen Stand) liegt mit 57–75 je Jahrzehnt bis 2000 und 91–120 ab
   2010 in diesem Rahmen – die von Pascal genannten 66 stammen aus einem älteren Stand; auf dem aktuellen main sind es 81.
   **Entscheidung:** realistisch, deshalb keine zusätzliche Anhebung. Die Zahl zufälliger Stars hängt jetzt an der Liste:
   je Geburtsjahrgang entstehen zusammen mit der Liste `STARS_TARGET` + `STAR_EXTRA` = 10 + 3–4 Starspieler (`genCount`);
   bei der eingebauten Liste (meist 10–12 je Jahrgang) also wie bisher 2–3 Überraschungen, nach den realen Jahrgängen
   13–14 zufällige, bei vielen eigenen Stars eines Jahrgangs entsprechend weniger bis keine.
5. **Keine Grenze für eigene Stars:** Einträge der Liste werden nie begrenzt (nur die zufälligen). Prüfung
   `tests/star-extra-checks.ts` Abschnitt 5: 200 Fünf-Sterne-Stars im Geburtsjahrgang 1961 erscheinen alle mit Potenzial
   ≥ 96, dazu keine zufälligen; `legendById` jetzt mit Index statt Suche durch die Liste.

**Messung Starspieler 3** (Messtreiber außerhalb des Repos wie oben; „vorher“ = main 3b04282 unverändert, „nachher“ =
diese Fassung, gleicher Seed; Ø je Saison, Stars = Starspieler aus Liste/Zufall):

| Lauf | Saisons | ≥ 85 Welt | davon Stars | ≥ 90 Welt Ø (max) | davon Stars | ≥ 93 Welt | Jahrhunderttalente ≥ 93 | zufällige Stars ≥ 90 | Spitze |
|---|---|---|---|---|---|---|---|---|---|
| A 1975 Gladbach vorher | 50 | 81,0 | 24,8 | 4,9 (8) | 4,0 | 1,8 | 5 von 9 | 1 von 146 | 94 |
| A nachher | 50 | 73,8 | 18,5 | 6,3 (12) | 4,5 | 2,9 | 8 von 9 | 7 von 144 | 97 |

Lauf A je Jahrzehnt, ≥ 85 Welt vorher → nachher: 1970er 63 → 61, 1980er 75 → 70, 1990er 57 → 52, 2000er 78 → 68,
2010er 100 → 91, 2020er 120 → 109; ≥ 90 Welt: 3,6 → 3,6, 6,3 → 7,8, 3,9 → 4,8, 6,0 → 6,2, 4,6 → 8,1, 4,0 → 6,0.
Zwischenstufen (gleicher Seed): nur neue Sterne mit 2–3 Überraschungen ≥ 85 Welt 76,6 (Stars 17,7), mit 5–6
Überraschungen 77,7 (Stars 22,4) – die Gesamtbreite hängt kaum an der Zahl der Überraschungen (die Liga-Balance gleicht aus),
nur ihr Star-Anteil.

**Befunde:** Die Spitze steigt wie gewünscht: Jahrhunderttalente erreichen jetzt 95–97 (vorher 93–94), 8 von 9 kommen über
93. Keine Inflation in der Breite: ≥ 85 weltweit −9 % (weniger 3–3,5-Sterne-Stars über 85), ≥ 90 im Schnitt 6,3 statt 4,9;
in 7 von 50 Saisons stehen 10–12 Spieler ≥ 90 (1980er-Generation, Mitte der 2010er, dort auch Nicht-Stars in England) –
EA hatte 2018 15. Jahrhunderttalente bleiben selten (9 in 50 Jahren, unverändert). Spielstand unverändert groß.

## Starspieler 4 (12/2026): Sterne unter 4 nach Liga-Ebenen (Wunsch Pascal)

„Spieler unter 4 Sternen sollen deutlich niedrigeres Potenzial haben können; 1 ★ = Spieler für die untersten Ligen.“
4–5 ★ bleiben (85–89, 90–95, 96–99). Neu: halbe Sterne ab **0,5 ★**; die Spannen darunter liegen auf den
gemessenen Stärkebereichen der Ligen.

**Messung** (Vorlagen `public/saves`, Stand 1.12.2026; „XI“ = Ø der elf stärksten Profis je Verein,
Spieler = die 18 stärksten je Verein; Messtreiber außerhalb des Repos, liest die Vorlagen direkt):

| Ebene | Vorlage | XI Ø (Spanne) | Spieler P10 / P50 / P90 / max |
| --- | --- | --- | --- |
| 1. Liga | Spanien 2005 | 78,5 (68–84) | 67 / 76 / 84 / 90 |
| 1. Liga | Italien 1985 | 77,5 (72–84) | 66 / 75 / 83 / 90 |
| 1. Liga | England 1992 | 77,5 (70–84) | 66 / 75 / 83 / 87 |
| 1. Liga | Deutschland 2025 | 77,2 (70–85) | 67 / 74 / 84 / 89 |
| 1. Liga | Frankreich 2000 | 76,1 (68–83) | 65 / 73 / 83 / 90 |
| 1. Liga | DDR-Oberliga 1980 | 72,8 (66–79) | 62 / 70 / 78 / 86 |
| 2. Liga | Deutschland 1977 | 68,8 (63–75) | 58 / 66 / 74 / 80 |
| 2. Liga | Niederlande 2020 | 67,3 (64–72) | 57 / 64 / 72 / 77 |
| 3. Liga | Deutschland 2010 | 65,3 (62–68) | 56 / 62 / 70 / 81 |
| 3. Ebene | Regionalliga 2004 | 64,5 (62–68) | 55 / 61 / 69 / 72 |
| 3. Ebene | England 1995 | 62,8 (59–66) | 53 / 59 / 68 / 72 |
| 3. Ebene | Regionalliga 1995 | 60,4 (57–65) | 51 / 57 / 65 / 69 |
| 4. Liga | Regionalliga 2015 | 55,7 (52–61) | 45 / 53 / 60 / 65 |
| 5. Ebene | Oberliga (nur Sim-Stärke) | ≈ 50 (geschätzt: Sim-Stärke 44–48 + ≈ 8–10 Abstand Sim ↔ XI) | – |

**Sterne → Potenzial → typische Liga** (`STAR_POT` in `src/data/legends/types.ts`; Potenzial = Höchststärke der Karriere):

| Sterne | Potenzial | typische Liga |
| --- | --- | --- |
| 5 ★ | 96–99 | Jahrhunderttalent, Weltspitze |
| 4,5 ★ | 90–95 | Weltklasse (über dem Maximum jeder Liga) |
| 4 ★ | 85–89 | Spitzenspieler einer großen 1. Liga |
| 3,5 ★ | 80–84 | gute Erstligaspieler (P90 einer großen 1. Liga) |
| 3 ★ | 75–79 | Stammspieler einer 1. Liga (P50 der großen Ligen) |
| 2,5 ★ | 71–74 | schwächere 1. Liga, Spitze der 2. Liga |
| 2 ★ | 66–70 | 2. und 3. Liga |
| 1,5 ★ | 61–65 | 3. und 4. Liga |
| 1 ★ | 55–60 | unterste Profi-/Regionalebene (4. Liga) |
| 0,5 ★ | 50–54 | Amateure (Oberliga und darunter) |

Folgen: Die Liste behält ihre Sternezahlen (2,5 ★ 47, 3 ★ 180, 3,5 ★ 186 Einträge) – ihr Spielwert sinkt
mit (vorher 2,5 ★ 79–80, 3 ★ 81–82, 3,5 ★ 83–84). Zufällige Lückenfüller verteilen sich wie die Liste
(`LIST_SHARE` in `starGen.ts`, 2,5–4,5 ★). Unter 2,5 ★ (Potenzial < 71, nur eigene Einträge im Editor)
wächst ein Starspieler eher bei Vereinen der passenden Ebene auf (`youthWeightOf` in `starPlace.ts`:
2 ★ um die 2./3. Liga, 1,5 ★ um die 3., 1 ★ ab der 4. Ebene). 0,5 ★ hat im alten Feld `potential` die
Bezugsspanne 72–74 (`STAR_REF`).
