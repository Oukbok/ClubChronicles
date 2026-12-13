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
