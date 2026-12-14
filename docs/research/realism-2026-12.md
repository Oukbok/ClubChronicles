# Realismus-Prüfung 12/2026 – Abarbeitung

Grundlage: Prioliste aus der 50-Jahre-Prüfung (Projektordner `konzepte/realismus-check-2026-12.md`).
Messung mit `node scripts/sim.mjs` (A = Standard, Seed 1975, 50 Saisons; C = Historisch, Seed 42, 50 Saisons;
M = Manager-Autopilot, Seed 1975, 35 Saisons; jeweils `CLUB=fra BAL=1 TRANSFERS=1`) und den Skripten
`tests/realism-*.ts` (Befehle in `docs/systems/commands.md`).

## Geändert

### Nationalturniere (P1)
- Zufall hing nur an Turnier + Jahr → in jedem Spielstand dieselben Sieger. Neu: jeder Spielstand würfelt
  beim ersten Turnier einen eigenen Salt (`game/national/rngSalt.ts`, optionales Feld `salt` im
  Nationalteam- und Qualifikationszustand, alte Stände bekommen ihn beim nächsten Zugriff).
- Länderspiele rechnen mit `simNationGoals` (`engine/leagues.ts`, Faktor `NT_DIFF_K` 2,6): Stärke zählt
  mehr als im Vereinsspiel (keine Kaderrotation, eingespielte Spitzenteams), neutraler Platz ohne Heimvorteil.
- `tests/realism-tourney.ts` (WM/EM 300–400-mal mit anderem Salt):

| | Sieger aus Top 4 | Sieger aus Top 8 |
|---|---|---|
| vorher | ≈ 28 % | ≈ 50 % |
| nachher | 41–58 % | 74–87 % |

  Real (WM 1974–2022): Top 4 der Rangliste ≈ 55 %, Top 8 ≈ 85 %. Einzelne Überraschungen bleiben gewollt
  (Lauf A nachher: zweimal Kolumbien).

### Aufsteiger (P1)
- Vorher Ø Platz 15,8–16,4, 64–84 % sofort wieder unten.
- Neu: Aufsteiger (neues Feld `Club.promotedSeason`) bekommen in der ersten Saison mindestens den Ruf des
  unteren Liga-Fünftels, Transferbudget plus Vorschuss (20 % Umsatz, auch bei leerem Konto), bis zu vier
  Zugänge mehr im Sommer und einen im Winter, und planen den Kader auf die Mitte der neuen Liga
  (Median der Top-11-Stärken, `assessSquad(..., levelFloor)`), Weltkäufe/Auslandskäufe mit +8 Zug.
- Nachher: Ø Platz 14,3–15,3 (A), 14,7–16,4 (C), 14,2–15,0 (M); auf Platz 16 oder schlechter ≈ 48 %
  (A), Rückstand Top 11 auf die Liga sinkt von 8,5 → 5,2 (A) bzw. 10,1 → 2,5 (C) Punkte.
  Real Bundesliga: Aufsteiger Ø Platz ≈ 13,5, ≈ 35 % steigen direkt ab – Richtung stimmt, Rest offen.

### Ablösen (P2)
- Käufe aus dem Ausland (`starMarket.ts` `buyWorldPlayer`, `worldBuysFromLeague`) liefen ohne Deckel
  (Langlauf: bis 636 Mio. €). Jetzt `softCap` + `frenzy` wie im Inlandsmarkt (`engine/transferMarket.ts`).
- Höchste Ablöse ab 2000 im Schnitt 94–100 % der Rekordkurve, Spitzen 107–134 % (vorher 170 %, Spitzen 300 %).

## Bewusst nicht geändert
- **Eigener Verein / Geldberg:** Einnahmen des eigenen Vereins liegen 2009 nur ≈ 20 % über dem stärksten
  KI-Verein (`realism-income.ts`: Fanartikel doppelt, sonst ähnlich; dazu Spielerverkäufe). Der Kontostand
  wächst, weil der Autopilot nach Titeln Stars verkauft und kaum zukauft. Pascal (12.12.2026): keine
  Teuerung/Grenze für reiche Vereine. Die Titel des eigenen Vereins schwanken stark je Lauf
  (A: 19 → 14, C: 9 → 14, M: 9 → 9; München Rot in C 24-mal Meister) und hängen eher am Spielerglück
  als am Geld.
- **Personalquote** (`AI_WAGE_QUOTA` 0,71): Kern der KI-Haushalte, Änderung würde die ganze Wirtschaft verschieben.
- **Auswärtssiege**: Sache der Match Engine (eigener Strang).
- **Ausländeranteil**: Test-Vorlagen 1990 10 %, 2000 32 %, 2010 46 %, 2020 50 % – passt zur Bundesliga
  (≈ 15/35/45/55 %), nur 1980er etwas niedrig.
- **Junge Weltklasse**: Weltpool hat Talente mit 20 Jahren und 85; erstes ≥ 85 im Schnitt mit 27–28 Jahren,
  Jahrhunderttalente (Potenzial ≥ 92) in den Läufen keine. Offen, aber ohne klare Ursache.

## Offen
- Aufsteiger noch etwa einen Platz zu schlecht.
- München Rot (KI) in Lauf C 24 Titel in 50 Jahren (real ≈ 30), Frankfurt Rot als eigener Verein 9–14.
- `npm run test:ai` scheitert auch auf main (Taktikstil Hamburg Blau, seit PR #421).

## Runde 2 (PR #561) und Runde 3 (13./14.12.2026)
Messung je 50 Saisons (A = standard/Seed 1975, C = historisch/Seed 42) bzw. 15 Saisons ab 1995 (M95).
- **Torhüter:** Karriereende über `careerAge` (Torhüter 2 Jahre später), auch Ankündigung und KI-Verträge;
  Weltpool entwickelt Torhüter ab 28 mit dem gleichen Versatz. Karriereende TW 1980er 33,4 → 36,1.
- **Weltpool:** Angleichung an die Vereinsstärke zieht Ausnahmespieler (≥ Ø + 6, bis 31) nicht mehr runter.
- **Aufsteiger:** Maßstab war der Median *aller* Ligen (Fehler) → jetzt Median der neuen Liga
  (`floorOf(tier)`); Vorschuss 25 % vom Umsatz bzw. 80 % des Liga-Medians; Gehaltsrahmen im Aufstiegsjahr
  ebenso; Mindest-Ruf 25-%-Perzentil. Ø Platz 15,4 → 15,1 (A), M95 15,7 → 15,1, Rückstand Top 11 8,0 → 6,5.
- **Auslandsligen:** Vereinsgröße `home` kehrt langsam zur Ausgangsgröße zurück (`home0`), Kurven für
  Nizza, Metz, Reims, Alicante, Cesena, Estoril (Serienmeister wie Estoril 14×, Nizza 8× verschwinden).
- **Zuschauer:** Kurve nach echten Bundesliga-Schnitten × 1,06. 1975–84 20,7k → 22,6k (real 23,6k),
  2005–14 ≈ 40–44k (real 42,3k).
- **Trainerentlassungen:** Schwelle Druck 72 → 67 (Runde 2) → 63 (Runde 3). Entlassungen je Saison
  A 3,1–4,5 → 4,4–6,6; M95 4,3/5,8 → 6,6/4,6 (real 1963–2017 Ø 7,5 während der Saison).
- **Ausländer (Runde 3):** `pAbroad` 1995–2004 0,5 → 0,6, ab 2005 0,55 → 0,66. M95 2005–14 43 → 45 %
  (real über 50 % seit 2008/09) – kleine Wirkung, Rest hängt an Meldung/Angebot.

### Offen nach Runde 3
- **Aufsteiger** ≈ 1,5 Plätze zu schwach (Ø 15 statt 13,6). Hauptbremse: Spielerwille (`clubAppeal`
  „Verein unter seinem Niveau“, 57 von 62 Wunschspielern sagen ab) und Zweitliga-Simvereine, deren Stärke
  sich kaum ändert.
- **Realismus „Frei“:** Investoren übernehmen viele deutsche KI-Vereine (München, Köln, Braunschweig …),
  Umsätze 2025 bis 1,7 Mrd., Ligaumsatz 6,3 Mrd. – deutlich zu hoch, eigener Strang.
- **Personalquote** 60–65 % (real ≈ 41–50 %): nicht geändert, hängt an `marketWage` (gleich für Mensch und KI).
- **Ausländeranteil** ab 2008 noch ≈ 5–8 Punkte unter real.
- `test:history` (Liverpool Rot fehlt) und `test:leaguerep` (`cup.season`) scheitern auch auf main.
