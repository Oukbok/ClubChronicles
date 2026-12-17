# Spielerwerte, Positionen, Persönlichkeit (Umbau 12/2026)

Dauerhafte Beschreibung des Systems „Spielerwerte 2.0“ (Wunsch Pascal 01.12.2026: „Speichere dieses System irgendwo ab, damit es immer nachlesbar bleibt“). Grundlage ist das Konzept `konzepte/spielerwerte-und-positionen.md` (Projektordner) mit Pascals Entscheidungen. Umsetzung in Teilen; dieser Text beschreibt nur, was im Code **steht**. Offene Teile stehen am Ende.

## Grundsätze (Entscheidungen Pascal)

- Eigene Begriffe statt der eines bekannten Manager-Spiels: **Spielgespür** (Spiel lesen), **Laufwege** (Angriff ohne Ball), **Ablaufen** (Torwart kommt heraus), **Vorzeigeprofi** (Merkmal). „Rolle“ nur für die taktische Rolle auf einer Position; der Stand im Kader heißt **Kaderstatus**.
- Mehr als eine 99 ist eine Ausnahme. Stärke-Zahlen der Weltspitze bleiben (Nr. 1 ≈ 91–93, Nr. 10 ≈ 89).
- Persönlichkeit ändert sich nur mit Grund (Bewertungsrunde oder Nachricht in der Zentrale).
- Verdeckte Werte nie als Zahl; Merkmale ohne Zahlen.

## Teil 1 – Fuß, Schusskraft, Teambonus, Profil, Kaderstatus, Spielertyp (umgesetzt)

| Thema | Regel | Code |
|---|---|---|
| Starker Fuß | Zählt **nicht** in Positionseignung oder Vertrautheit. Seitenwechsel (RV → LV) kostet über `sideFactor` 15 % Lerntempo/Verwandtschaft, unabhängig vom Fuß. | `engine/positions.ts` `positionSuitability`, `engine/positionSkill.ts` `sideFactor` |
| Fuß im Spiel | Erwarteter Anteil schwacher Fuß je Aktion (Pass 22 %, Flanke zentral 30 % / starke Seite 10 % / andere Seite 60 %, Schuss zentral 30 % / starke Seite 35 % / andere Seite 20 %) × 12 % Abzug. Beidfüßig = kein Abzug. Kein Zufall → Zufallsfolge unverändert. | `engine/match/skills.ts` `footF`, `WEAK_FOOT` |
| Schusskraft | Jeder Schuss außer Kopfball/Elfmeter: Torchance × (1 + (Schusskraft − 72) / 300), begrenzt 0,85 … 1,12. | `engine/match/actions.ts` `powF`, `traits.ts` `REF.power` |
| Teambonus | Führungsspieler wirkt nur auf seinen Mannschaftsteil (TW/Abwehr → Abwehr, Mittelfeld → Kontrolle, Angriff → Angriff), Bronze 0,5 / Silber 1 / Gold 2 %, je Teil höchstens 3 %. | `engine/teamBoost.ts` `teamBoostOf`, `unitOfGroup` |
| Profil | Werte ohne Einfluss auf die gewählte Position grau (`pp-tier-none`); Kern dunkelgrün, wichtig hellgrün. | `components/player/SkillsPanel.tsx`, `28-positions.css` |
| Kaderstatus | Anzeige-Begriff für die Kader-Rolle (Schlüssel im Spielstand bleiben `role…`). | `engine/squadRoles.ts`, `data/wikiRoles.ts` |
| Spielertyp | Typ je Positionsrolle nach Werten **über dem Erwartbaren** (Stärke + Gewicht der Position) und Körper: Abwehrturm ≥ 185 cm, Kopfballungeheuer ≥ 186, Brecher ≥ 185, Wandspieler ≥ 182, Strafraumbeherrscher ≥ 188, Wusler ≤ 176, Dribbelkünstler ≤ 182; mitspielender Torwart erst ab 1992. Ohne klaren Typ: neutrale Positionsbezeichnung. Bei fremden Spielern erst mit Kenntnis. | `engine/playerType.ts`, Anzeige `components/player/shared.tsx` `playerTypeLabel` |

## Teil 2a – Paradewerte, Deckel, Aufwertung nach Gründen (umgesetzt)

**Paradewerte** (`engine/attrCaps.ts` `paradeAttrsOf`, Feld `Player.paradeAttrs`): 0–2 je Spieler (10 % keiner, 60 % einer, 30 % zwei), beim ersten Gebrauch fest aus der ID und den höchsten unter den fünf wichtigsten Werten der Stammposition. Nur Paradewerte erreichen 99 und wachsen bevorzugt (× 1,8). Im Profil **nicht** markiert. Datensatz-Starspieler: Feld `parade` (Editor › Ausnahmetalente, Profilnamen oder Schlüssel, `data/attrNames.ts` `attrKeyOf`).

**Deckel** (`attrCap`): übrige Werte höchstens Potenzial + 4 und 95; Werte ohne Bedeutung für die Position wachsen nebenbei (`naturalDrift`) höchstens bis 90. Professionalität (dieselben Stufen wie im Charakter-Reiter, `profTier` = `levelOf` aus `data/characterWords.ts`):

| Professionalität | höchster Einzelwert | Stärke-Wand (darüber 20 % Tempo) |
|---|---|---|
| sehr niedrig | 88 | 82 |
| niedrig | 91 | 86 |
| mittel | 95 (Paradewert 99) | 89 |
| hoch | 99 | 92 |
| sehr hoch | 99 | keine |

Paradewerte erreichen ab „mittel“ die 99. Straßenfußballer (darunter): Paradewert in Dribbling oder Kreativität (flair) mindestens bis 97. Die Stärke-Wand sitzt in `eliteBrake` (`profOverallFactor`). Bestehende Werte werden nie gesenkt.

**Punktkosten** (`pointCost`): bis 74 → 1, 75–84 → 1,5, 85–89 → 2,5, 90–94 → 4, ab 95 → 7. Die Wahl teilt durch die Kosten; hohe Werte werden seltener gewählt.

**Aufwertung nach Gründen** (`engine/attrGrowth.ts` `pickGrowthKey`, aufgerufen von `development.ts` `applyOverallChange`): je Punkt Score = Gewicht × Alterskurve × (1 + 0,6 × Trainingsanteil) × (1 + 0,8 × Einsatzanteil) × Luft bis zum Deckel × Zufall / Kosten × Parade × 0,55^(schon in dieser Runde gewachsen). Gründe:
- `training`: Akkumulator `attributeProgress` (Wochentraining); nach jeder Aufwertung halbiert.
- `spiele`: `development.posMinutes` (Minuten je Position seit der letzten Bewertung, `notePosMinutes` aus `addPositionMinutes`), ab 270 Minuten; nach jeder Runde gelöscht.
- `alter`: `growthMul` (engine/attributeAging.ts).
- `rest`: kleiner Rest.

Anzeige: `RatingResult.gains` / `RatingLogEntry.gains` → Bewertungsrunde rechts unten „Was sich verändert hat“ (`screens/rating/RatingBoard.tsx` `ChangesBox`, `.rv-gains`) und Profil › Wettbewerbe › Bewertungen (`DevelopmentParts.tsx`), Texte `components/player/gainText.ts`.

**Messung:** `NINES=1 node scripts/sim.mjs 20` druckt je Saison die 99er je Stärke-Band (`tests/simNines.ts`). Ergebnis 20 Saisons ab 1975 (Stand Teil 2b, Paradewerte ab Professionalität „mittel“ bis 99): Stärke 85+ mit mindestens einer 99 vorher 64–100 %, jetzt 0–11 % (je Saison 0–1 Spieler in der 1. Liga), mit zwei 99ern vorher 64–100 %, jetzt 0 %; alle Spieler vorher ≈ 24–29 %, jetzt ≤ 0,5 %; Ø Liga (≈ 71–73), Top 10 (≈ 87–89) und Zahl der 85er (9–22) unverändert. Ziel laut Konzept: 85+ höchstens 15 % mit einer 99, höchstens 3 % mit zwei.

## Teil 2b – Werteset (umgesetzt)

| Wert | Schlüssel | Regel |
|---|---|---|
| **Laufwege** (neu) | `offTheBall` | Freilaufen, Start in den Rücken der Abwehr, Strafraumbesetzung. Engine: Timing gegen die Abseitslinie (`timingSkill`) und Freilaufen im Strafraum (`boxSkill`), jeweils `offTheBall − 8` statt Entscheidungen (Laufwege liegen bei Angreifern als Positionswert ~8 über den Entscheidungen; so bleibt die Torzahl gleich). Ticker `b_steilpass_offball`, `b_konter_offball`. Gewicht: MS 1,8 (statt Stellungsspiel), HS 1,6 (statt Ballkontrolle), RA/LA 1,2, OM 1,1, RM/LM 0,8. |
| **Ablaufen** (neu, TW) | `rushingOut` | Steilpässe vor dem Stürmer erreichen. Engine: Eins gegen Eins 15 %. Ticker `o_saved_rushout`. Gewicht TW 0,8, ab 1992 × 1,5. Rolle „Mitspielender Torwart“ und Typ „Mitspielender Torwart“ lesen es. |
| **Spielgespür** | `interceptions` (Schlüssel bleibt) | früher „Abfangen“; das Spiel lesen. Steht im Profil unter Mental. |
| Ballkontrolle | `ballControl` (Schlüssel bleibt, ohne Wirkung) | aufgelöst: Engine liest Ballannahme, Gewichte → Ballannahme (ZM, OM) bzw. Laufwege (HS); Migration: je ein Drittel in Ballannahme und Dribbling. Nicht mehr angezeigt. |
| Führungsqualitäten, Lauffreudigkeit, Aggressivität | `leadership`, `workRate`, `aggression` | Persönlichkeit: nicht mehr in den Positionsgewichten, im Profil im Reiter Charakter (fünf Stufen), Wirkung im Spiel unverändert. |
| Erfahrung, Fitness | `experience`, `fitness` | keine Fähigkeiten mehr in der Liste (Erfahrung im Reiter Allgemein, Fitness im Kopf). |

**Einheitliche Namen** (`types/index.ts` `ATTRIBUTE_LABELS_DE` = Profil `data/attrNames.ts`): Kraft, Beweglichkeit, Abschluss, Fernschuss, Lange Bälle, Deckung, Spielgespür, Übersicht (vision), Kreativität (flair), Ruhe, Entscheidungen, Lauffreudigkeit, Spieleröffnung (kicking), Hohe Bälle (aerialReach), Kommunikation, Ecken, Laufwege, Ablaufen. Alte Namen versteht `attrKeyOf` weiter (Datensätze).

**Migration** `game/valueSet2Migration.ts` (`migrateValueSet2`, aus `loadMigrations.ts`, idempotent über `offTheBall`): Laufwege = Stellungsspiel (MS) bzw. 0,4 Abschluss + 0,3 Entscheidungen + 0,3 Antritt, bei Positionen mit Laufwege-Gewicht zu 60 % zum Schnitt der übrigen Positionswerte gezogen; Ablaufen TW = 0,5 Eins-gegen-Eins + 0,3 Antritt + 0,2 Entscheidungen (ebenso gezogen), Feldspieler 5–19; danach `refreshOverall`. Messung: Stärke Ø −0,2 bis −0,3, fast alle ±1.

**Erzeugung:** `offTheBall`/`rushingOut` am Ende der Erzeugung (Zufallsfolge der übrigen Werte gleich): `engine/youth.ts`, `data/generate.ts`, `engine/playerFactory.ts` (`ALL_KEYS`, `GK_ONLY`).

**Balance:** `SAVE=public/saves/test-1990.txt node scripts/matchbench.mjs 300` (neu: fester Spielstand statt neuer Welt) vorher/nachher gleich (Tore je Epoche ±0,1, Favoritenquote gleich).

## Doppelte Systeme (Prüfung 12/2026)

| Bereich | bestehend | Umgang |
|---|---|---|
| Mentor | `engine/harmonyPersonal.ts` (Mentor-Harmonie zwischen Spielern), `randomEvents` Ereignis `mentor` | Teil 4 baut „Mentor zuweisen“ **auf** der Harmonie-Verbindung auf; das Zufallsereignis wird an die Zuweisung gekoppelt statt eigenständig zu bleiben. |
| Persönlichkeit | Charakterwerte `development.professionalism/ambition/adaptability` u. a. (`game/characterView.ts`) und verdeckte `engine/persona.ts` (Loyalität, Geld, Heimat …) | Bleiben getrennt: Charakter = Leistung/Entwicklung, Persona = Wünsche/Wechsel. Neue Merkmale (Teil 4) lesen beide, ersetzen keins. |
| Teambonus | `engine/teamBoost.ts` | einziges System für Führungsspieler; Merkmale wie „Führungsspieler“ nutzen es. |
| Verdeckte Werte | `game/hiddenTraits.ts` (Verletzungsanfälligkeit, Tempo, Frühreife, Langlebigkeit) | bleiben; Merkmale sind sichtbar und haben eigene Texte. |
| Charakter-Zeile im Profilkopf vs. Merkmale | Profilkopf „Charakter“ (Persona-Kurzbild, z. B. „Bodenständiger Karrierist“) und Reiter Charakter › Merkmale (`engine/playerTraits.ts`) | beide lesen dieselbe Persona; die Kopfzeile ist ein Schlagwort, die Merkmale haben Wirkung. Später prüfen, ob die Kopfzeile aus den Merkmalen gebaut werden soll (nicht im Profilkopf geändert, anderer Thread). |
| Spielertyp | `engine/playerType.ts` (Profil) und `LEGEND_TYPES` (Datensatz-Starspieler, Erzeugung) | `LEGEND_TYPES` steuert nur die Erzeugung; angezeigt wird immer `playerTypeOf`. |

## Teil 3 – Positionen: fünf Stufen, milde Kurve, Vielseitigkeit (umgesetzt)

| Stufe | Vertrautheit | Faktor (`famFactor`) | Anzeige |
|---|---|---|---|
| Natürlich | 90–100 | 1,00 | `--fam-1` |
| Gut | 75–89 | 0,95–0,99 | `--fam-2` |
| Solide | 60–74 | 0,90–0,94 | `--fam-3` |
| Notlösung | 40–59 | 0,78–0,89 | neutral, Rand `--text-4` |
| Ungeeignet | < 40 | 0,40–0,77 | neutral |

- Stufen: `engine/positionSkill.ts` `SkillTier` (`'natural' | 'good' | 'ok' | 'emergency' | 'none'`), `TIER_MIN`, `TIER_DE`, `SKILL_TIERS`. Die Kurve: `engine/positions.ts` `FAM_POINTS` (stückweise linear).
- **Vielseitigkeit** `versatilityOf(p)` fest aus der ID (nicht gespeichert): Spezialist 20 %, Normal 60 %, Allrounder 20 %, Torhüter immer Normal. Steuert in `generatePositionSkill` die Stufe je Kandidaten-Rang (Tabelle `plan`) und in `similarityRate` das Lerntempo (Allrounder × 1,3, Spezialist × 0,7). Sichtbar wird der Typ mit den Merkmalen (Teil 4).
- Ergebnis (`tests/positions-test.ts`, neue Welt 1975): Ø 2,1 Positionen mindestens gut, 3,55 mindestens solide (Spezialist 1,9 · Normal 3,5 · Allrounder 5,8).
- Alte Spielstände: Vertrautheiten bleiben, nur die Kurve ist milder – vorhandene Nebenpositionen werden sofort brauchbarer. Neue Spieler (Jugend, Weltspieler) bekommen die neue Erzeugung.
- Folgen: `benchPick` `MIN_FAM` 0,9 (= solide); Positionsetiketten zeigen Einblendung ab „solide“ (`fallbackPositions`); Spielersuche „Vertrautheit min.“ vergleicht jetzt die Vertrautheit selbst statt des Faktors.

## Teil 4a – Merkmale (umgesetzt)

`engine/playerTraits.ts` `traitsOf(p)`: höchstens drei, wichtigste zuerst, **nicht gespeichert** – immer aus Persona (`engine/persona.ts`), Charakter (`development`), Persönlichkeits-Attributen, Vielseitigkeit und ID abgeleitet (ändert sich ein Wert, ändert sich das Merkmal). Gegensätze in `EXCLUDES`. Verteilung (`tests/traits-test.ts`, Welt 1975): 27 % keins, 36 % eins, 22 % zwei, 15 % drei; alle 24 kommen vor. Anzeige: Reiter Charakter › Merkmale (`components/player/TraitChips.tsx`, Erklärung nach 1 s, Texte ohne Zahlen in `data/traitTexts.ts`); fremde Spieler erst ab Scouting-Kenntnis (`characterViewOf` ≠ unbekannt).

| Merkmal | Quelle | Wirkung im Code |
|---|---|---|
| Gierig / Genügsam | Persona Geld ≥ 76 / ≤ 22 | `playerWishes.ts` `wageDemand` × 1,12 / × 0,92 (mit Persona ≈ +25 % / −15 %) |
| Vereinstreu | Loyalität ≥ 76 | Verlängerung × 0,9 (`wageDemand`, `moving = false`); Rivalen-Ablehnung über Persona |
| Identifikationsfigur | Loyalität ≥ 80 + 8 Spielzeiten am Stück (`seasonsAtClub`) + Verdienst (`meritReasons`: ≥ 150 Einsätze und Notenschnitt ≥ 5,9 / 60 Tore / 300 Einsätze) | Fan-Stimmung, Abgang verärgert die Fans, Wechsel zum Rivalen → Rivalität (`game/rivalryGame.ts`, siehe `fans.md`) |
| Legionär, Heimatverbunden, Familienmensch, Medienliebling | Persona Abenteuer/Heimat/Familie/Rampenlicht | Wirkung über die Persona in `playerWishes`/Wunschvereinen (kein zweites System) |
| Karrierist | Ehrgeiz ≥ 78 | Training × 1,05 (`weeklyTraining.ts`) |
| Trainingsweltmeister | Professionalität ≥ 64, Nervenstärke < 45 | Training × 1,10; unter Druck −3 % (`match/skills.ts` `nerveF`) |
| Großes-Spiel-Typ | Nervenstärke ≥ 88 | macht `nerveF` sichtbar (keine Zusatzwirkung) |
| Kämpfer | Lauffreudigkeit ≥ 76, Aggressivität ≥ 70 | ab 70. Min. bei Rückstand +3 % (`match/traitMods.ts`) |
| Schönwetterfußballer | Kreativität ≥ 70, Lauffreudigkeit < 48 | Regen/Schnee oder Rückstand −3 % |
| Edeljoker | ID-Zufall (Angreifer 9 %) | Startelf −2 %, 20 Min. nach Einwechslung +5 %; keine „Unruhe auf der Bank“ (`dressingRoom.ts`) |
| Mentalitätsmonster | Führung ≥ 72, Nervenstärke ≥ 80 | bei Rückstand Mitspieler +1 % |
| Spezialist / Allrounder | `versatilityOf` | Lerntempo × 0,7 / × 1,3 (Teil 3) |
| Standardspezialist | Freistoß/Ecke/Elfmeter ≥ 80 | Schützenwahl über den Wert selbst |
| Hitzkopf | Aggressivität ≥ 72, Professionalität < 45 | Rot × 2 (`match/actions.ts` `card`) |
| Vorzeigeprofi | Professionalität ≥ 80 | Reha ≈ 15 % schneller (`rehabStep`); Vorbild-Wirkung in Teil 4b |
| Lebemann, Mentor, Unruhestifter | Charakter + Persona | Vorbild/Mentor-Wirkung in Teil 4b |
| Sprachtalent | Anpassung ≥ 78 | Sprache in halber Zeit (`harmonyPersonal.ts` `speaks`) |

Im Spiel: `match/traitMods.ts` hängt die Merkmale an `MPlayer.trt` und führt je Minute den Faktor `trf` auf `m.day` nach. Matchbench mit gleichem Spielstand: Tore/Spiel −0,05 gegenüber main, Rest im Rauschen.

## Teil 4b – Charakter nur mit Grund, Mentor, Jugendtrainer (umgesetzt)

- **Grundsatz:** Charakterwerte (`development.professionalism/ambition/adaptability/consistency/bigMatchTemperament`) ändern sich nur (1) in der Bewertungsrunde mit einer Zeile „… steigt (Mentor X)“ in Bewertung und Profil-Protokoll (`development.ts` `runRatingCeremony` → `applyCharacterRound`), Jugendspieler mit einer Nachricht der Jugendabteilung (`game/mentorGame.ts` `youthCharacterRound`), oder (2) durch Ereignisse mit Zentrale-Nachricht (`engine/randomEvents.ts`, `game/dressingRoomEvents.ts`, `game/trainingCampGame.ts` – unverändert).
- **Sammeln:** `engine/characterGrowth.ts`, monatlich `game/mentorGame.ts` `monthlyCharacter` (nur eigener Verein) in `development.charPend` mit Grund `charSrc`; angewandt in ganzen Punkten, höchstens eine Stufe je Runde, insgesamt ±25 je Wert (`charShift`).
- **Mentor (optional):** `Player.mentorId`, Rechtsklick „Mentor zuweisen …“ und Reiter Charakter › Mentor (`components/player/MentorModal.tsx`): Spieler 15–21, Mentoren Profis ab 24 aus dem eigenen Kader; je Mentor einer, mit Merkmal Mentor drei. Liste mit Eignung (Charakter-Gewinn, Positionsnähe, Führung, Merkmale), Positionsnähe in Worten und „Er lernt“ (+/− je Charakterwert). Prägung Δ = (Mentor − Junge) × 0,012 × Prägbarkeit (15–17: 1 · 18–19: 0,7 · 20–21: 0,4) × Nähe × Gewicht (Professionalität/Ehrgeiz 1,2, Konstanz/Nervenstärke 0,6); Vorzeigeprofi × 2 auf Professionalität, Merkmal Mentor × 1,3. In beide Richtungen.
- **Jugendtrainer:** Spieler bis 19 des eigenen Vereins: Professionalität wird langsam zu `youthCoachTarget` gezogen (40 + Niveau × 0,35, höchstens 72), nie darüber – nicht inflationär. Messung `tests/mentor-test.ts`: Niveau 85, 40 → 53 in vier Jahren.
- **Ein System:** Die Harmonie-Paarung „Mentor“ (`engine/harmonyPersonal.ts`) zählt einen zugewiesenen Mentor stärker (16 statt 12 Punkte, ohne Positionsbedingung); das Zufallsereignis „Routinier nimmt einen Jungen unter seine Fittiche“ (`randomEvents.ts`) wählt zuerst seine zugewiesenen Schützlinge. Verlässt der Mentor den Verein, löst sich die Zuweisung mit Nachricht.
- i-Hilfe `mentor` in `data/infoTexts.ts` erklärt die Hebel.

## Teil 5a – 12 neue Rollen (umgesetzt)

- `engine/tacticRoles.ts` (eine Rollenliste für Eigen- und KI-Vereine, kein zweites System): Schienenspieler (RV/LV/RM/LM, ab 1986), Inverser Außenverteidiger (RV/LV, ab 2017), Halbverteidiger (IV, ab 2010), Kompromissloser Verteidiger (IV), Abkippender Sechser (DM, ab 2008), Box-to-Box (ZM, ab 1990), Halbraumspieler (ZM, ab 2010), Defensiver Flügel (RM/LM), Pressing-Zehner (OM, ab 2008), Raumdeuter (RA/LA/HS, ab 2010), Falsche Neun (MS, ab 2008), Pressingstürmer (MS, ab 2008). Wirkung wie alle Rollen über `rf` (Beteiligung), `ru` (Anteil an Angriff/Kontrolle/Abwehr), `rd` (Energie), Eignung über `keys`; Vorgaben für Einzelanweisungen in `engine/playerInstr.ts` `ROLE_INSTR`.
- `threeBack`: Schienenspieler und Halbverteidiger nur mit ≥ 3 IV/LIB auf dem Platz sinnvoll, sonst Faktor `THREE_BACK_PENALTY` 0,97 (`match/state.ts` `assignRoles`); die KI wählt sie in der Viererkette nicht (`autoRole(…, threeBack)`).
- Textmodus: `data/ticker/roles.ts` (`role_<id>`, je ≥ 10 Sätze; alle 45 Rollen, die 33 Grund- und älteren Rollen in `rolesClassic.ts`, Epochenbegriffe wie Libero/Manndecker/Sechser mit Jahresgrenze), in ruhigen Phasen (`narrator.ts` `roleLine`).
- Test: `node scripts/run-ts.mjs tests/tactic-roles-test.ts` (KI-Anteil der neuen Rollen, Dreierketten-Regel, Sätze je Rolle).

## Teil 5b – Textmodus mit mindestens zehn Varianten je Szene, misslungenes Tackling (umgesetzt)

- Zusatz-Varianten in eigenen Dateien, angehängt über `withMore` (kein zweiter Erzähler): `data/ticker/chancesMore.ts` (Chancen, Tore, Duelle, Wortschatz), `situationsMore.ts` (Fouls, Karten, Wechsel, Zurufe, Ansprachen, Videobeweis, Spielabschnitte, Elfmeterschießen), `attrDuelsMore.ts` (Sätze je entscheidendem Wert), `indoorMore.ts` (Hallen-Textmodus, `screens/indoor/indoorScript.ts`). Zusammengesetzt in `narrator.ts` `tickerGrammar()`. Taktik-Anweisungen: Zusätze in `tacticsMore.ts` (angehängt in `tactics.ts`). Auslosung (`draw.ts`): je Szene ≥ 10 Varianten in jeder Epoche, auch Gruppen-/Ligaphasen-Sätze (`group_*`, `league_*`, früher fest in `screens/draw/drawScript.ts`).
- Prüfung `node scripts/run-ts.mjs tests/ticker-variants-test.ts`: jede Szene (Symbol) ≥ 10 Varianten, nur bekannte Slots und Symbole, keine doppelten Sätze; Auslosung je Epoche und Landespokal ja/nein; ausgenommen sind nur ungenutzte Wortbausteine in `lexicon.ts`. Epochenbegriffe weiter mit `npm run test:texts`.
- Misslungenes Tackling (`match/attack.ts` `dribbling`): Gewinnt der Verteidiger das Duell, trifft er mit `foulP(def, 0,07)` den Mann statt den Ball – Foul (`detail: 'tackle'`, Text `foul_tackle`), im Strafraum Elfmeter. Ausgleich: der geschlagene Verteidiger foult seltener (Grundwert 0,2 → 0,13). Matchbench 1000 Spiele je Epoche: Fouls, Gelb, Rot unverändert; Elfmeter je Spiel +0,02–0,04 (jetzt in allen Epochen im Soll).

## Teil 3 (Rest) – Profilkopf mit allen Positionen ab „solide“ (umgesetzt)

- `components/player/profileData.ts` `bestPositions`: alle Positionen, deren sicher bekannte Vertrautheit (`famSpan(...).lo`) mindestens „Solide“ ist, dazu immer die Stammposition; beste Eignung zuerst, höchstens 8 (`MAX_HEAD_POSITIONS`). Gemessen beim Spielstart: 1–7 Positionen, Median 3. Gilt für Profilkopf, Feld und Spieler-Infokarte (dort höchstens 5).

## Offen (nächste Teile)

- **2c:** drei Stufen je Position (Kern ×3, Wichtig ×1,5, Ergänzend ×0,5) – optional. Skala-Streckung von Pascal am 01.12.2026 abgelehnt.
- **4 (Rest):** KI-Vereine weisen keine Mentoren zu. (Fan-Effekte der Identifikationsfigur umgesetzt 12/2026 → `fans.md`.)


## Aus CLAUDE.md übernommen (17.12.2026)
Diese Zeilen standen bis 17.12.2026 in CLAUDE.md und gelten weiter.

- Spielerwerte 2.0 (Umbau 12/2026): Paradewerte/Deckel, Aufwertung nach Gründen, Fuß nur im Spiel, Spielertyp, Kaderstatus, doppelte Systeme, offene Teile → `docs/systems/players.md`
