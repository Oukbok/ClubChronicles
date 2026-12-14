# Ansehen der unteren Ligen (Recherche 14.12.2026)

Wunsch Pascal: Die Tabelle Wettbewerbe › Liga › Ligaansehen soll auch 2.–4. Ligen zeigen
(„Deutschlands 2. Liga ist höher angesehen als die 1. Liga in Somalia“). Umsetzung `game/leagueRepTiers.ts`,
Status je Land/Epoche `data/tierStatus.ts`, Test `npm run test:leaguerep-tiers`.

## Messlatte: Opta Power Rankings (Ligen nach durchschnittlicher Vereinsstärke)
- Oktober 2024 (theanalyst.com/articles/strongest-leagues-world-football-opta-power-rankings): deutsche
  2. Liga weltweit Platz 17, italienische 2. Liga Platz 19, saudische 1. Liga bis Platz 33 (gleichauf mit
  Griechenland); englische 2. Liga mit allen Vereinen gezählt in den Top 10, im Schnitt hinter der MLS.
- Juni 2025 (theanalyst.com/articles/strongest-leagues-in-the-world-opta-power-rankings-june-2025):
  englische 2. Liga Platz 6 (alle Vereine gezählt), italienische 2. Liga Platz 18 – beste 2. Liga außerhalb
  Englands, vor den ersten Ligen Schwedens und der Türkei.
- Zahlen für 3./4. Ligen veröffentlicht Opta nicht; dafür Gegenprobe mit den Vereinsstärken im Spiel
  (Vorlage 2030: England Ebene 2/3/4 = 71,5/64,6/60,0, Deutschland 68,9/55,3/49,7, Italien 65,5/59,9/53,9).

## Profi-Status je Land und Epoche (Auswahl, Quellen in data/tierStatus.ts)
- England: alle vier Ebenen Profiligen (Football League seit 1920/21).
- Deutschland: 2. Liga 1974–81 zweigleisig (Halbprofis gezählt), ab 1981 eingleisig Profis; Amateur-Oberligen
  mit Vertragsamateuren (Halbprofis); 3. Liga seit 2008 Profiliga; Regionalliga Halbprofis.
- Italien: Serie C bis 1981 „semiprofessionismo“, danach Lega Pro (Profis) bis 2014; Serie D Amateure.
- Spanien: Segunda B 1977–2021 Halbprofis, Primera/Segunda Federación ab 2021.
- Frankreich: Division 2 bis 1993 offen für Amateurvereine (Halbprofis), danach Profis; National Halbprofis.
- Niederlande/Belgien/Portugal/Türkei/Griechenland/Schottland/Sowjetunion: eigene Epochen in der Datei;
  übrige Länder: 2. Ebene Halbprofis bei 1. Liga ab 60 Ansehen, sonst Amateure; ab 3. Ebene Amateure.

## Regel
Ansehen(Ebene n) = Ansehen(Ebene n−1) × (0,66 + 0,075 × Kaufkraft, gedeckelt bei 2,5) × Status
(Profis 1, Halbprofis 0,93, Amateure 0,85). Kaufkraft = `leaguePower` des Landes im Jahr, dadurch wandert
der Abstand mit der Epoche (englische 2. Liga 1980 ≈ 62, 2030 ≈ 76). Ergebnis Vorlage 2030: englische
2. Liga Platz 9, deutsche 2. Liga Platz 15, italienische 2. Liga Platz 22, deutsche 3. Liga ≈ 54,
Regionalliga ≈ 40; 1980: deutsche 2. Liga ≈ 60 (Platz 29).
Nur Anzeige – wirkt (noch) auf nichts im Spiel.
