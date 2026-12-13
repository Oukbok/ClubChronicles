# Match Engine gegen echte Ligastatistiken (12/2026)

Nachtauftrag Pascal 12.12.2026 (Punkt 4): Torverteilung, Ergebnisse, Karten, Heimvorteil und Auswärtssiege je
Epoche mit echten Daten vergleichen und nachjustieren.

## Quelle

engsoccerdata (J. Curley, `github.com/jalapic/engsoccerdata`, `data-raw/<land>.csv`, Stand Saison 2024/25):
alle Erstligaspiele von Deutschland, England, Italien, Spanien, Frankreich, Niederlande ab 1970, Portugal,
Griechenland, Türkei, Belgien, Schottland ab 1994. Geisterspiele (15.5.2020–30.6.2021) getrennt gezählt.

## Echte Werte je Epoche (Saisonbeginn, 1. Liga)

| Land | Epoche | Tore | Heim % | Remis % | Ausw. % | 0:0 % | Heimtore/Auswärtstore |
|---|---|---|---|---|---|---|---|
| Deutschland | 1975–84 | 3,41 | 56,7 | 24,2 | 19,1 | 5,1 | 1,74 |
| Deutschland | 1985–94 | 2,93 | 49,2 | 29,4 | 21,4 | 8,2 | 1,57 |
| Deutschland | 1995–2004 | 2,87 | 48,5 | 25,8 | 25,8 | 6,9 | 1,45 |
| Deutschland | 2005–14 | 2,87 | 45,1 | 25,5 | 29,4 | 6,8 | 1,29 |
| Deutschland | 2015–23 | 3,05 | 45,7 | 24,5 | 29,8 | 5,7 | 1,30 |
| Deutschland | 2024/25 | 3,13 | 38,6 | 25,2 | 36,3 | 7,2 | 1,09 |
| Deutschland | Geisterspiele | 3,05 | 39,9 | 25,8 | 34,3 | – | – |
| England | 1975–84 / 2015–23 | 2,65 / 2,84 | 49,9 / 45,4 | 27,0 / 23,5 | 23,1 / 31,2 | | |
| Italien | 1975–84 / 2015–23 | 2,09 / 2,72 | 43,4 / 43,2 | 38,7 / 25,2 | 18,0 / 31,6 | | |
| Spanien | 1975–84 / 2015–23 | 2,59 / 2,65 | 59,0 / 46,2 | 25,2 / 25,9 | 15,9 / 27,9 | | |
| Frankreich | 1975–84 / 2015–23 | 2,80 / 2,66 | 56,1 / 44,0 | 25,9 / 26,3 | 17,9 / 29,7 | | |

Heimtore/Auswärtstore je Land und Jahrzehnt: `src/data/worldGoals.ts` (`HOME`).

## Befunde vorher (main 18aa33e)

- **1. Liga, ganze Saisons** (Langlauf `GOALS=1 node scripts/sim.mjs 51`, zwei Seeds; Ligasaisons mit den Kadern der
  Test-Stände `tests/leaguebench.ts`): Heimsiege in jeder Epoche 2–5 Punkte zu niedrig, Auswärtssiege 3–7 Punkte zu
  hoch (1970er 26 % statt 19 %), Remis 1975–84 nur 21–22 % statt 24 %.
- **Auslandsligen**: Das Poisson-Modell rechnete überall und immer mit 1,45 : 1,10 Toren (Heim/Auswärts = 1,32).
  Ergebnis: Spanien/Frankreich der 70er 45–47 % Heimsiege statt 56–61 %, heute dagegen überall gut 46 %.
- **Karten, Elfmeter**: mit echten Kadern (leaguebench) passend – Rot 0,05–0,06 bis 1990, 0,15–0,20 danach (echt
  0,14–0,21), Elfmeter 73–81 % verwandelt (echt 75–81 %). matchbench zeigt hier Abweichungen, weil es immer die
  Kader von 1975 spielt (schwächere Schützen, andere Zweikampfwerte) – dort nicht nachjustiert.

## Änderungen

- `engine/match/era.ts` `homeAdvantage` 2,05/1,76/1,50/1,28/1,26/1,18 → 2,55/2,05/1,62/1,55/1,50/1,32.
  Schiedsrichter-Faktor (Gelb für Gäste, `actions.ts`) 0,6 → 0,4 und Ballbesitz der Heimelf (`sim.ts` `homeCtrl`)
  0,35 → 0,25, damit Karten und Ballbesitz trotz des höheren Werts gleich bleiben.
- Remis 1975–84: bei Gleichstand nach der 60. Minute Angriffsrate × 0,8 statt × 0,9 (Zwei-Punkte-Regel).
- Auslandsligen: `worldMatchGoals(…, homeR)` mit dem Verhältnis aus `worldHomeRatio(land, jahr)`; Summe der
  Erwartungstore bleibt 2,55, das Torniveau `goalF` gilt unverändert. Pokale, Amateur- und Reserveligen rechnen
  weiter mit 1,32.

## Ergebnis (Langlauf 51 Saisons, Mittel aus zwei Seeds; alt → neu, echt)

| 1. Liga | Heim % | Remis % | Ausw. % | echt |
|---|---|---|---|---|
| 1975–79 | 51,8 → 54,5 | 22,1 → 24,1 | 26,1 → 21,4 | 57 / 24 / 19 |
| 1980er | 50,5 → 52,5 | 23,1 → 23,1 | 26,4 → 24,4 | 54 / 26 / 20 |
| 1990er | 45,9 → 48,7 | 26,6 → 25,4 | 27,6 → 25,9 | 46 / 30 / 24 |
| 2000er | 43,5 → 46,5 | 25,5 → 24,4 | 31,1 → 29,0 | 47 / 25 / 28 |
| 2010er | 41,6 → 46,8 | 26,1 → 23,2 | 32,4 → 30,0 | 46 / 24 / 30 |
| 2020er | 41,6 → 42,5 | 23,8 → 26,1 | 34,4 → 31,4 | 44 / 25 / 31 |

| Auslandsliga, Heimsiege % | 1970er alt → neu (echt) | 2020er alt → neu (echt) |
|---|---|---|
| Spanien | 45,1 → 58,4 (61) | 43,6 → 44,7 (45) |
| Frankreich | 47,3 → 57,3 (57) | 44,9 → 43,1 (43) |
| England | 44,8 → 49,5 (49) | 46,2 → 44,0 (43) |
| Italien | 44,3 → 45,8 (43) | 45,6 → 43,1 (41) |
| Niederlande | 45,8 → 51,5 (49) | 48,1 → 46,6 (44) |

Tore je Spiel bleiben im Rahmen (ein Lauf schwankt je Jahrzehnt um ±0,1–0,2). Favorit gegen Außenseiter
(`tests/gapbench.ts`, Stand 2020) unverändert: Unterschied 20 → 84 % Siege, 3,4:0,6.

## Offen

- Remis 1990–94 (Zwei-Punkte-Regel) mit 25 % weiter unter den echten 29–30 %.
- Geisterspiele 2020/21 (echt 40 % Heimsiege) sind nur Chronik-Text: Zuschauer und Heimvorteil laufen normal weiter.
- Serie A der 70er/80er mit 37–39 % Remis kann das Poisson-Modell nicht abbilden (28 %).
