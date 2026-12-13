# Spielnoten fair über alle Positionen (13.12.2026)

Auftrag Pascal: Haben Spieler auf unterschiedlichen Positionen die gleichen Chancen auf gute und schlechte Noten? Wenn nicht: anpassen.

## Messung
`node scripts/run-ts.mjs tests/gradeFairBench.ts 800 new,1980,1990,2000,2010,2020,2030`
- 7 Stände (Spielstart 1975 und Test-Vorlagen 1980–2030), je 800 Spiele zwischen Vereinen ähnlicher Stärke, 82.600 Noten.
- Gewertet: Startelf mit voller Spielzeit (Kurzeinsätze bleiben absichtlich nahe 5, Platzverweise verzerren).
- **Stärke** = Positionsstärke relativ zum Schnitt der 22 Startspieler des Spiels. **Rest** = Abweichung der Note von der gemeinsamen Erwartung für diese Stärke (je Stand) – der Vor- oder Nachteil einer Position bei gleicher Stärke.
- Gegenprobe mit anderen Zufallszahlen: `SEED=99` (gleiche Ergebnisse innerhalb ±0,06).

## Vorher (main, 9b6f9018)
| Pos. | Mittel | Rest | ≥ 7,5 | ≤ 3,0 | Note je Stärkepunkt | +2 besser / −2 schlechter als erwartet |
|---|---|---|---|---|---|---|
| TW | 5,20 | **−0,35** | 4,4 % | **6,5 %** | **0,054** | 4,0 % / **12,3 %** |
| IV | 5,69 | **+0,25** | 11,2 % | 3,1 % | 0,100 | 9,6 % / 4,7 % |
| AV | 5,48 | −0,06 | 9,4 % | 4,8 % | 0,133 | 6,4 % / 8,1 % |
| DM | 5,51 | +0,12 | 5,0 % | 0,9 % | 0,088 | 4,2 % / 1,4 % |
| ZM | 5,50 | −0,03 | 5,7 % | 1,0 % | 0,098 | 4,3 % / 2,4 % |
| OM | 5,44 | +0,01 | 7,0 % | 1,3 % | 0,087 | 6,3 % / 2,9 % |
| RM/LM | 5,35 | +0,14 | 7,3 % | 3,6 % | 0,125 | 6,8 % / 2,7 % |
| RA/LA | 5,48 | +0,01 | 8,2 % | 0,7 % | 0,090 | 6,9 % / 2,7 % |
| ST | 5,29 | +0,02 | 8,6 % | 1,7 % | 0,063 | 9,1 % / 3,9 % |

Befund:
- **Torwart klar benachteiligt:** bei gleicher Stärke 0,35 schlechter, dreimal so oft ein Absturz wie ein Ausreißer nach oben, und seine eigene Stärke zählte kaum (ein Weltklasse-Torwart lag im Schnitt bei 5,5, ein gleich starker Innenverteidiger bei 6,6). Ursache: Gegentore zählten doppelt (Szene + Mannschaft), Paraden waren der einzige Weg nach oben, sein Können wirkte in der Engine nur über wenige Schüsse.
- **Innenverteidiger leicht bevorzugt** (+0,25, viele Zweikampfpunkte).
- **Defensives/zentrales Mittelfeld ohne Ausreißer:** kaum sehr gute, kaum sehr schlechte Noten (Streuung 1,06–1,10 statt 1,33).
- Spanne zwischen den Positionen: Rest 0,60 Noten, Anteil ≥ 7,5 um 6,8 %-Punkte, Anteil ≤ 3,0 um 5,8 %-Punkte.

## Änderungen
1. **Torwart – verhinderte Tore** (`actions.ts`, `MPlayer.gkPrev`): je Schuss auf sein Tor die Torwahrscheinlichkeit gegen den Torwart der anderen Seite minus die gegen ihn (ohne Zufallszahl, Spielverlauf unverändert). Gewicht 2,5 Punkte je verhindertem Tor (ein Tor bringt dem Schützen ≈ 1,8).
2. **Torwart – abgefangene Flanken** (`attack.ts`, `setpieces.ts`, `MPlayer.claims`): 0,08 je Flanke.
3. **Torwart – Gegentore** zählen weniger doppelt: Szene −0,2 statt −0,3 (Fernschuss −0,35 statt −0,45, Großchance −0,1 statt −0,15), Mannschaftsanteil −0,08 statt −0,2 je Tor.
4. **Abwehr:** je Gegentor −0,11 statt −0,16, zu null +0,55 statt +0,5.
5. **Angreifer (RA/LA/HS/MS):** −0,5, wenn die eigene Mannschaft gar nicht trifft (Gegenstück zum Zu-null).
6. **Ausgleich je Position** `POS_CAL` in `rating.ts` (ersetzt den Ausgleich je Mannschaftsteil): Punkte + Streckung des Kontos je TW/IV/AV/DM/ZM/OM/RM-LM/RA-LA/ST, eingemessen mit dem Vorschlag des Bench (`CAL=…`).

## Nachher
| Pos. | Mittel | Rest | ≥ 7,5 | ≤ 3,0 | Note je Stärkepunkt | +2 besser / −2 schlechter als erwartet |
|---|---|---|---|---|---|---|
| TW | 5,64 | +0,01 | 7,2 % | 2,5 % | 0,081 | 5,0 % / 5,5 % |
| IV | 5,50 | +0,00 | 7,4 % | 3,0 % | 0,096 | 5,5 % / 5,2 % |
| AV | 5,60 | −0,01 | 8,9 % | 2,6 % | 0,122 | 5,4 % / 5,6 % |
| DM | 5,43 | −0,01 | 7,7 % | 2,9 % | 0,102 | 6,3 % / 4,6 % |
| ZM | 5,60 | +0,00 | 9,3 % | 2,0 % | 0,109 | 6,3 % / 4,2 % |
| OM | 5,48 | −0,01 | 8,2 % | 1,1 % | 0,092 | 6,7 % / 3,3 % |
| RM/LM | 5,27 | +0,02 | 7,1 % | 5,1 % | 0,131 | 6,2 % / 4,7 % |
| RA/LA | 5,53 | −0,01 | 8,4 % | 0,8 % | 0,091 | 6,5 % / 3,6 % |
| ST | 5,32 | +0,00 | 6,9 % | 1,2 % | 0,058 | 7,2 % / 3,5 % |

- Spanne: Rest 0,60 → **0,03**, Streuung bei gleicher Stärke 1,06–1,38 → **1,23–1,26**, „2 Punkte über Erwartung“ 4,0–9,6 % → **5,0–7,2 %**, „2 Punkte darunter“ 1,4–12,3 % → **3,3–5,6 %**.
- Unterschiede im rohen Mittel (TW 5,64, RM/LM 5,27) kommen aus der Stärke: Torhüter sind im Schnitt die stärksten Spieler ihrer Elf, Außenbahnspieler im Mittelfeld die schwächsten. Bei gleicher Stärke liegen alle gleich.
- Gesamtverteilung (`tests/gradeBench.ts`) bleibt im Zielbereich: 1975 Mittel 5,17 → 5,20, 2020 5,15 → 5,16, ≥ 9 unter 0,2 %.

## Bleibt offen (bewusst)
- **Stärke zählt nicht überall gleich stark** (Note je Stärkepunkt TW 0,081 und ST 0,058 gegen AV/RM 0,12–0,13): Ein Weltklasse-Torwart liegt im Saisonschnitt etwa 0,3–0,4 unter einem gleich starken Außenverteidiger. Ursache in der Engine: Torwart-Können ändert nur wenige Tore je Spiel, Stürmer-Noten hängen am Zufall der Tore. Ein höheres Gewicht der verhinderten Tore (4 statt 2,5) hob die Steigung auf 0,10, bestrafte aber vor allem schwache Torhüter (mehr Abstürze) und half Weltklasse-Torhütern kaum – deshalb nicht übernommen.
- Stürmer haben etwas mehr Ausreißer nach oben als nach unten (Tore sind seltene große Ereignisse) – gewollt, Tore sollen zählen.

## Folgewirkungen
- **Die Besten der Saison, Elf der Saison:** werten je Position bzw. Kategorie (Spieler der Saison über den z-Wert innerhalb der Kategorie) – unverändert fair, Torhüter jetzt mit realistischeren Noten.
- **Kristallstern** (`engine/goldenBall.ts`): Torhüter gewinnen ihn praktisch nie (Tore/Vorlagen zählen dort stark, wie beim echten Vorbild); ihr Notenschnitt steigt um ≈ 0,4, das ändert daran wenig.
- **Form** (`engine/form.ts`, neutral bei 5,4): Torhüter rutschten vorher im Schnitt leicht ab (5,20 < 5,4), jetzt wie andere Stammspieler.
- **Marktwert:** nutzt keine Noten. **Elf der Woche** gibt es im Spiel nicht.
- **Geschätzte Noten der Auslandsligen** (`game/leanGrades.ts`) lernen ihren Maßstab je Mannschaftsteil aus der voll simulierten Liga und passen sich selbst an.
