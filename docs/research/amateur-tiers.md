# Amateurebenen in den Top-Ligen (Recherche 14.12.2026)

Wunsch Pascal (14.12.2026): Amateur- und Drittliga-Ebenen wie in Deutschland für alle Top-Ligen
spielbar; darunter ein Amateur-Pool mit „imaginären Spielen“, Aufstieg per Zufall gewichtet nach der
Stärke der 1. Mannschaft – nur wenn es eine Liga gibt, in der Amateure spielen dürfen.

## Umsetzung im Spiel

- **Welche Länder:** Rang 1–8 der Länderwertung bis zur 4. Ebene, Rang 9–14 bis zur 3. Ebene
  (`data/world/deepStructure.ts`, vorher 1–5 / 6–7). Strukturdaten jetzt für alle Länder, die
  1975–2025 irgendwann auf Rang 1–14 standen (`data/leagueTiers.ts`): zusätzlich Schottland, Türkei,
  Griechenland, Österreich, Schweiz, Schweden, Norwegen, Dänemark, Tschechoslowakei/Tschechien,
  Jugoslawien, Rumänien, Polen, Ukraine. DDR: eigene Bezirksligen (unverändert).
- **Amateur-Pool:** alle Vereine unter der untersten angezeigten Liga. Aufsteiger per Los, gewichtet
  mit exp(Stärke / 4) (`engine/amateurLottery.ts`): +4 Stärke ≈ 2,7-fache Chance. Gilt in der
  Hintergrund-Welt (2.–4. Ebene) und im Heimatland außerhalb Deutschlands. Deutschland behält seine
  Amateurligen-Tabellen mit Vorrang der Meister (`game/amateurLeagues.ts`).
- **Zugang je Land/Epoche** (`data/amateurAccess.ts`, Aufsteiger je Staffel der aufnehmenden Ebene,
  0 = geschlossen). Neue Vereine kommen in geschlossene Ligen nur, wenn eine Liga aufgestockt wird
  (entspricht der Wahl/Aufnahme in echt).
- **Heimatland ohne 2. Liga in den Weltdaten** (Schottland, Türkei, Österreich, Schweden, UdSSR/Russland …):
  die 2. Ebene entsteht aus `data/leagueTiers.ts` wie die 3./4. (`game/homeDeep.ts` `secondLevel`);
  vorher stand die 3. Ebene direkt unter der 1. Liga.
- **Zweite Mannschaften im Ausland:** nicht umgesetzt (Vereine der Ebenen 3/4 haben keine Kader).
  Recherche unten für eine spätere Runde.

## Ergebnisse je Land

| Land | Ebene 3/4 (Auszug) | Zugang aus dem Amateurbereich | Zweite Mannschaften |
|---|---|---|---|
| England | Third/Fourth Division, ab 2004 League One/Two | Football League bis 1986 geschlossen (Wiederwahl; abgewählt nur 1977, 1978), ab 1986/87 1, ab 2002/03 2 Absteiger in die Conference | nein |
| Schottland | 1975–94 Second Division (14) als 3. Ebene, darunter Highland/East/South (Non-League); 1994 Third Division, 2013 League One/Two | geschlossen bis 2014 – Neulinge nur durch Wahl (1994 zwei, 2000 zwei, 2002, 2008); ab 2014/15 Pyramiden-Play-off Highland/Lowland → League Two | ab 2018 B-Teams im Ligapokal, nicht im Ligasystem |
| Spanien | 2B (2 → 4 Gruppen), Tercera (bis 18 Gruppen), ab 2021 1./2. RFEF | offen, ca. 4 je Tercera-Gruppe aus der Regional Preferente | ja, Filiales bis zur 2. Liga, nie mit der 1. Mannschaft in einer Liga |
| Italien | Serie C1/C2 (1978–2014), Serie D (Interregionale) | offen: je Serie-D-Gruppe 1 Aufsteiger, Eccellenza → Serie D ca. 4 je Gruppe | nur Juventus U23/Next Gen ab 2018 (Serie C) |
| Frankreich | D3 (6 × 16), D4 (8 × 14, 1978–93), National, CFA/N2 | offen, 2–3 je Gruppe aus den Division d'Honneur/Régional 1 | ja, Réserves bis National 2 |
| Niederlande | Hoofdklasse/Topklasse/Tweede Divisie | Eerste Divisie 1971–2010 für Amateure geschlossen (Weltdaten), darunter offen | Jong-Teams ab 2013 in der Eerste Divisie |
| Belgien | Derde Klasse, Bevordering, ab 2016 Amateurklassen | offen, 2–3 je Gruppe | U23 ab 2022 in der Challenger Pro League |
| Portugal | III Divisão, 2B, CNS, Liga 3/CdP | offen, Distritais → 3. bzw. 4. Ebene | B-Teams ab 2012 in der 2. Liga |
| UdSSR/Russland | Vtoraya Liga/PFL in Zonen | Aufnahme aus der Amateurmeisterschaft (KFK/LFL) auf Antrag bzw. Lizenz, wenige je Zone | ja (Dubl/Farm-Teams in der PFL) |
| Türkei | 3. Lig 1967–79 und ab 1984 (9–12 Gruppen), ab 2001 4. Ebene; 2. Lig in Gruppen | offen: 5–12 Amateure je Saison in die 3. Lig (2003–2016) | nein |
| Griechenland | Gamma Ethniki ab 1977 (ab 1983 profi, 2 Gruppen), Delta Ethniki 1983–2013, ab 2013 Gamma amateur | offen über die Lokalverbände (FCA) | B-Teams 2022–2024 in der Super League 2 |
| Österreich | Regionalliga Ost/Mitte/West (Mitte ab 1994), ab 2026 vier Staffeln | offen, je Landesliga-Meister einer | Amateure/Juniors in der Regionalliga und 2. Liga |
| Schweiz | 1. Liga (3 Gruppen) bis 2012, dann Promotion League + 1. Liga Classic | offen | U21 in der Promotion League |
| Schweden | Division 3 (bis 1986), Division 2 (1987–2005), ab 2006 Division 1 (2) + Division 2 (6 × 14) | offen, Gruppensieger je Staffel | nein |
| Norwegen | 3. divisjon (bis 1990), ab 1991 2. divisjon (6 → 8 → 4 → 2 Gruppen) | offen, 3. divisjon-Sieger | ja, Reserveteams bis zur 2. divisjon |
| Dänemark | 3. division (bis 1990), 2. division (1 → 2 → 3 Gruppen), ab 2021 3. division | offen aus der Danmarksserien | Reserveteams 2005–2010 in der 2. division |
| Tschechoslowakei/Tschechien | 2. ČNL/SNL (1977–93), ab 1991 ČFL + MSFL, darunter Divize (5) | offen, Divize-Sieger steigen auf | B-Teams ab 2019 in ČFL/MSFL |
| Jugoslawien | Republikligen (regional), 1988–91 Zwischenrepublikligen | offen | nein |
| Rumänien | Divizia C (12 → 8 Serien), Liga III ab 2006 | offen, Kreismeister über Aufstiegsspiele | ja, „II“-Teams in Liga III |
| Polen | III liga (8 → 4 Gruppen), ab 2008 II/III liga neu | offen, Woiwodschaftsligen | Rezerwy in III/IV liga |
| Ukraine | Druha Liha (1–3 Gruppen) | Aufnahme aus der Amateurmeisterschaft über Lizenz („Attestation“) | ja, Dubl-Teams in der Druha Liha |

## Quellen (abgerufen 14.12.2026, dazu die Quellen im Kopf von `data/leagueTiers.ts`)

- Türkei: https://en.wikipedia.org/wiki/TFF_3._Lig, https://en.wikipedia.org/wiki/TFF_2._Lig
- Griechenland: https://en.wikipedia.org/wiki/Gamma_Ethniki
- Österreich: https://en.wikipedia.org/wiki/Austrian_Regionalliga
- Schweiz: https://en.wikipedia.org/wiki/Promotion_League
- Schweden: https://en.wikipedia.org/wiki/Swedish_football_league_system, https://en.wikipedia.org/wiki/Division_2_(Swedish_football)
- Norwegen: https://en.wikipedia.org/wiki/Norwegian_Second_Division
- Dänemark: https://en.wikipedia.org/wiki/Danish_2nd_Division
- Tschechien: https://en.wikipedia.org/wiki/Bohemian_Football_League
- England/Schottland: https://en.wikipedia.org/wiki/Football_League_re-election, Scottish Professional Football League
  (Pyramiden-Play-off ab 2014/15), Wahl von Ross County/Inverness (1994), Elgin/Peterhead (2000), Gretna (2002), Annan (2008).

## Vereinfachungen

- Zahlen gerundet je Staffel; im Spiel höchstens vier Staffeln je Ebene, regional verschiedene Größen = 16.
- Team-Größen einiger Epochen geschätzt, wo die Artikel nur Staffelzahlen nennen (Türkei 3. Lig 1984–2001,
  Rumänien Divizia C, Polen III liga vor 2008, Griechenland Delta Ethniki).
- Aufstiegsrunden/Play-offs der Amateure sind im Los enthalten (die Zahl ist die mittlere Zahl der Aufsteiger).
- Spielstand: +650 Vereine ohne Kader in der Welt, Hintergrund-Welt nach 30 Saisons ca. 1,6 statt 1,2 MB JSON,
  Saisonwechsel der Welt ca. +30 ms (`tests/amateur-tiers-test.ts` gibt die Größe aus).
