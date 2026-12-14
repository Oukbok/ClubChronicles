# Einflüsse auf das Ligaansehen (Stand 14.12.2026)

Wunsch Pascal 14.12.2026: alle Faktoren auflisten, die das Ansehen einer Liga bewegen, und im 50-Jahre-Lauf prüfen.
Die Prüfung läuft automatisch in `tests/sim.ts`, sobald der Spielstand „Entwicklung der Ligen“ hat (`REALISM=…` oder
`LEAGUEREP=…`); `scripts/make-test-saves.mjs` startet seit 14.12.2026 mit `REALISM=standard` (Standard im Spielstart).
Bericht: Konsole „=== PRÜFUNG LIGAANSEHEN ===“ und `test-output/league-rep-check.md` (`tests/simLeagueRepCheck.ts`).

## 1. Erste Ligen der Hintergrund-Welt (Europa) – je Saisonwechsel (`engine/leagueRep.ts` `seasonLeagueRep`)
Nur mit der Option „Entwicklung der Ligen“ (Realismus Historisch / Lebendige Geschichte / Frei). Ohne Option gilt die Kurve.

| Nr. | Einfluss | Wirkung je Saison | Code |
| --- | --- | --- | --- |
| 1 | **Europapokal** | Die Länder werden nach der Fünfjahreswertung gereiht; Rang k „verdient“ den k-höchsten echten Ruf des Jahres. Das Ansehen geht 20 % des Wegs dorthin (in den ersten vier Jahren anteilig weniger). | `earnedReputation`, `FREE_PULL` |
| 2 | **Titelserie** | Zuschlag bis +10 auf den verdienten Ruf, wenn ein Land über fünf Saisons im Schnitt mehr als 30 % der Titelgewichte holt (Landesmeister 1, Pokalsieger 0,6, Verbandspokal 0,6); voll ab 80 %. | `engine/leagueRepTitles.ts` `dominanceBonus` |
| 3 | **Geschichte** | Lebendige Geschichte: 10 % der Abweichung zur echten Kurve, höchstens ±2 je Saison. Historisch: 30 %, mindestens ein Viertel der Abweichung. Frei: keine. Nach 2025 läuft die Lenkung aus (Halbwertszeit 25 Jahre). | `STD_PULL`, `STD_MAX_STEP`, `HIST_PULL`, `MIN_SHARE`, `historicFade` |
| 4 | **Größe des Landes** | 2 % des Abstands zurück zum Ansehen beim Spielstart. | `STRUCT_PULL` |
| 5 | **Wirtschaft und Generationen** | Zufall, Streuung 1 Punkt. | `REP_NOISE` |

Festgehalten je Saison in `WorldCountry.repWhy` (Anzeige „Was das Ansehen bewegt“).

## 2. Heimatland (`game/leagueRepGame.ts` `homeLeagueRep`)
6. **Kurve + Titelserie**: echte Kurve des Landes plus Zuschlag 2 (eigene Europapokaltitel zählen unter `__home__`).
   Die Kurve endet 2025 – danach bewegt sich das Heimatland nur über Titelserien.

## 3. Übersee-Ligen (Brasilien, Argentinien, Mexiko, USA, Japan, China, Saudi-Arabien)
7. **Kurve** (`data/leagueReputation.ts`) – nicht in der Fünfjahreswertung.
8. **Ligaprogramm**: staatliches Geld für die ganze Liga (China 2015–2020 bis +14, Saudi-Arabien ab 2023 bis +18), über zwei
   Jahre ansteigend (`game/worldInvestors.ts` `leagueProgram`).

## 4. Untere Ligen (`game/leagueRepTiers.ts`, nur Anzeige)
9. **Ansehen der Liga darüber**: Ebene n = Ebene n−1 × Anteil.
10. **Kaufkraft**: Anteil 0,66 + 0,075 × Kaufkraft (höchstens 0,95); Kaufkraft der Ebene = Land × 0,35^(Ebene−1).
11. **Status**: Profis × 1, Halbprofis × 0,93, Amateure × 0,85 – je Land und Epoche (`data/tierStatus.ts`).

## 5. Kaufkraft (`leaguePower`)
12. Kurve je Land und Jahr (`data/worldInvestors.ts` `LEAGUE_ECON`) plus Ligaprogramm. Wirkt auf untere Ligen (10) und die Spalte Kaufkraft.

## Was das Ansehen bewirkt
- **Stärke im Land**: Landesniveau = Grundwert + Faktor × Ansehen (`countryLevel`) → Zielstärke aller Vereine → Europapokal → wieder Punkt 1.
- Startplätze im Europapokal folgen der Fünfjahreswertung (nicht direkt dem Ansehen).

## Prüfungen im Langlauf (`tests/simLeagueRepCheck.ts`)
1 Europapokal (Zusammenhang Wertung ↔ Punkte), 2 Titelserie (nur mit Titeln), 3 Geschichte (Abstand zur Kurve, Schrittgröße),
4 Größe (Richtung, höchstens 2 %), 5 Zufall (Mittel 0, Streuung ≈ 1), 6 Ursachen ergeben die Veränderung,
7 Wirkung aufs Landesniveau, 8 Heimatland, 9 Ligaprogramm Übersee, 10 untere Ligen, 11 Kaufkraft, 12 Anzeige.
