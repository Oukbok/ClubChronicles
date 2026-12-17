# Verletzungen & Medizin

Wunsch Pascal 12/2026: echte Diagnosen mit echten Häufigkeiten, Ursachen, Behandlungen je Epoche, Rückfällen und Entscheidungen. Häufigkeit „echt wie in den Studien“ (Pascal, 5.12.2026).

## Wo liegt was
- `src/data/injuryCatalog.ts` – Katalog: je Diagnose Art (`InjuryType`), Körperteil, Häufigkeit `n` (Anzahl in der UEFA-Studie der Spitzenvereine 2001–2017), Ausfalltage [Median, Mittel], Rückfallquote %, Anteil im Spiel, Hergang, Behandlungen je Epoche (`eras`, erste = Empfehlung des Arztes; `careerEnd`, `loss`, `re`, `est` = Schätzung ohne Studie gleicher Methode). Quellenliste mit Kürzeln oben in der Datei. `eraFrequency`: Hamstring +4 %/Jahr 2001–2022, Gehirnerschütterung vor 2014 halb so oft erkannt.
- `src/engine/injuries.ts` – `pickDiagnosis` (gewichtet nach n × Epoche × Spiel/Training × Alter), `sampleDays` (Log-Normal aus Median/Mittel), `buildInjury`/`rollInjury`, `changeTreatment`, `trainingRisk` (0,47 % je Spieler und Trainingstag: 4,1/1000 h × 1,4 h × 213/260 Einheiten), `healInjury` (Rückkehr: bleibender Verlust `loss` auf Antritt/Schnelligkeit/Beweglichkeit, Karriereende `injuryCareerEnd`, Rückfall vormerken `injuryRecur` mit Wahrscheinlichkeit r/(1−r), 69 % in 60 Tagen), `dueRecurrence`, `recurWord`. `setInjuryRateScale` (Standard 1 = echt).
- Match-Engine `engine/match/actions.ts` `maybeInjury`: Diagnose + Tage mit `sim.rng` (Spielfeld weiß, ob er weiterspielt), `sim.injuryInfo`; Abgleich `MATCH_INJURY_K` → ≈ 0,45 Verletzungen je Mannschaft und Spiel. `finish.ts` baut daraus die Verletzung; `createMatchInjury(severity)` nur noch Rückfall.
- Eigenes Training `game/trainingWeek.ts` (Faktor aus Tagesbelastung `dailyInjuryRisk` in `engine/trainingPlan.ts`, 1 = Belastung 9), Belastungs-Philosophie `game/staffGame.ts`, Trainingslager, Halle, Länderspiele (4,1 % je Spieler und Spiel) – alle über `rollInjury`.
- `src/game/injuryDaily.ts` (täglich aus `game/day.ts`): KI-Training Mo–Fr (gesenkt durch ihr medizinisches Personal), Rückfälle, Meldungen des Mannschaftsarztes (ab 15 Tagen einzeln mit Diagnose/Hergang/Behandlung/Rückkehr/Rückfallgefahr; Entscheidung `verletzung_behandlung`, wenn die Epoche zwei Behandlungen kennt; kürzere montags im „Arztbericht“), „Früher zurückholen“ (`verletzung_frueh`, ab 21 Tagen, bei ≈ 25 % Rest; halbiert den Rest, Rückfall ×1,8).
- Heilen an drei Stellen (`engine/training.ts` `dailyRecovery`, `engine/weeklyTraining.ts`, Reha-Bonus in `game/day.ts`) immer über `healInjury`.
- Karriereende: `game/squads.ts` `retireChance` (auch `injury.ends` bei langen Ausfällen über den Sommer).
- Anzeige: Spielerprofil › Details (Diagnose, Behandlung, Rückkehr, Rückfallgefahr; Verlauf markiert Rückfälle). Wiki `injuries-medicine`.
- Neue Felder (alle optional, kein Umbau alter Stände nötig): `Injury.code/treat/recur/early/loss/ends/told/offer`, `InjuryRecord.code/recur`, `Player.injuryRecur/injuryCareerEnd`. Alte Verletzungen ohne `code` laufen einfach aus.

## Medizincheck vor dem Transfer (12/2026)
- `src/game/medicalCheck.ts`: nach der Einigung mit dem Verein (bzw. zu Beginn eines ablösefreien Wechsels) `ensureMedical` → Befund `TransferTalk.medical` (optional). Stufe `medTierOf`: bis 1982 Vereinsarzt, 1983–1999 Röntgen/Ultraschall, 2000–2011 MRT, ab 2012 Komplettcheck; ohne `mannschaftsarzt` eine Stufe weniger. Trefferquote `FIND` je Stufe für vorgemerkten Rückfall (`injuryRecur`), drohendes Karriereende (`injuryCareerEnd`), Anfälligkeit (`estimateHidden` aus game/hiddenTraits.ts), dazu ±0,12 aus Fachwissen Medizin (`teamSkill`). Aktuelle Verletzung sieht jeder, Vorgeschichte (Ausfälle ≥ 21 Tage in drei Jahren) 1975 nur ab 60 Tagen. Kein Zufall (hash01 aus Gespräch/Spieler).
- Entscheidung: `acceptMedical`, `renegotiateAfterMedical` (einmal, Risiko ≥ 2, Ablöse −12/−25 %, Chance nach `hardness`), Abbruch `cancelTalk`. `medicalPending` hält nur neue Gespräche an (alte mit `pRound` > 0 laufen weiter).
- Oberfläche `screens/negotiation/MedicalTalk.tsx` (Schritt „Medizincheck“ in `TransferFlow.tsx`, `NegFrame kind="medical"`, CSS `.vt-med-*` in `28-negotiation.css`). Test `npm run test:medreport`, Bild `transfer_5b_medizincheck` in `tests/negotiation-shots.mjs`. Wiki `medical-check`, i-Hilfe `medizincheck`. Fachwissen-Zuschlag `medSkillBonus` (Skala 1–99 über `effectShare`, ±0,12; vorher fälschlich immer +0,12 aus der alten 0–20-Rechnung); die Untersuchung selbst ist `examinePlayer` (für dich und die KI).
- **Medizincheck der KI-Vereine** `game/aiMedical.ts` (12/2026): `aiMedical(g, p, käufer, ablöse, 'buy'|'loan')` vor jedem KI-Kauf im Inland (`aiClubs.ts` buyDomestic, `aiStarMarket.ts`, Bosman-Verkäufe `aiContracts.ts`), vor KI-Leihen in der Liga (`aiLoans.ts`, Absage → Weltverein) und beim Verkauf deiner Spieler an KI-Vereine (`aiOffers.ts` `sell`: Ablöse −12 % oder geplatzt, Text in der Antwort). Stufe `medTierOf` mit echtem Stab (`staffIndex`, je Tag zwischengespeichert; ohne Stab nach Ruf), Zuschlag aus Fachwissen Medizin. Zusätzlich anfälliger Körper (wahrer Wert ≥ `PRONE` 45, etwa das anfälligste Zehntel) mit der Anfälligkeits-Trefferquote der Stufe. Risiko 3 → Abbruch, Risiko 2 → Leihe ab; Kauf 60 % −12 %, sonst 70 % Abbruch. Fester Schlüssel (hash01), keine Zufallsfolge verschoben. Übersehenes → `Player.medMiss` (optional, Verein + Tag); bricht innerhalb eines Jahres ein Rückfall auf oder fällt er ≥ 28 Tage aus (Trainingsverletzungen/Rückfälle in `injuryDaily.ts`), meldet die Sportpresse den Fehlkauf (`pushWire`). Zähler `aiSquadLog` medDrops/medCuts/medMissed (Sim `AI=1`, ca. 1–5 Fälle je Saison). Test `npm run test:aimedical`.

## Messung
`BAL=1 node scripts/sim.mjs 4` (Zeile `BAL Verletzungen`): 1975–1979 ≈ 39 je Verein und Saison (~40 % im Spiel, 0,42 je Mannschaft und Spiel), Schweregrade 22/22/38/17 % (Studie 17/26/38/18), Rückfälle 11–15 % (Studie 12–13 %), Kreuzband ≈ 0,4 je Verein (Studie 0,43), 2–3 Verletzte je Verein gleichzeitig. Weniger Verletzungen je Saison als die Studie (≈ 46), weil die Studienvereine ≈ 59 Spiele je Saison hatten.

## Offen
- Kein eigener Schalter für die Häufigkeit (nur Verletzungen an/aus); `setInjuryRateScale` ist vorbereitet.
- Krankheiten (Grippewelle) bleiben als Vereinsereignis (`game/clubEventsGame.ts`).
- Fitspritze/Schmerzmittel der 70er/80er, Wahl des Operateurs, Kosten von Operationen: noch nicht.


## Aus CLAUDE.md übernommen (17.12.2026)
Diese Zeilen standen bis 17.12.2026 in CLAUDE.md und gelten weiter.

- Verletzungen & Medizin: Katalog echter Diagnosen mit Quellen, Häufigkeit wie in den Studien, Behandlung je Epoche, Rückfälle, Arzt-Entscheidungen, Medizincheck vor Transfers (`game/medicalCheck.ts`) → `docs/systems/injuries.md`
