# Real squads of the top 100 clubs, 1975–2021

Wish Pascal 8.12.2026: real squads of the world's top 100 clubs for every season since 1975, no generated extra players there.
Club list: `src/data/legends/squads/realClubs.ts`. In-game: `src/game/realSquads.ts`.

1. `tm-scrape.cjs` – reads squad + performance pages per club and season from Transfermarkt (slow, pauses; resumes).
   Writes `club-<tmId>.json` and `progress.json` into its output folder. Run only on Pascal's PC (raw data with real names never goes into the repo).
2. `export.ts` – work data from the repo (origins, countries, existing entries with careers, club strength per start year, TM club map).
3. `process.ts` – ratings, names (only resembling the real ones, `names.ts`), careers → `src/data/legends/squads/hist-*.ts`, `hist.ts`, `histPatch.ts`.
   The real-name mapping goes to the work folder only.

```
WORK=../tm-work node scripts/run-ts.mjs scripts/squads/historic/export.ts
WORK=../tm-work node scripts/run-ts.mjs scripts/squads/historic/process.ts "C:/Club Chronicles/tm-data"
```

Name rule (Wish Pascal 12.12.2026): the real name must never occur in full in the invented one (`scripts/names/realInFake.ts`).
Check all squads: `REAL_NAME_MAPS="<tm-work>/names-mapping.tsv,<tm-work>/names-existing.tsv" node scripts/run-ts.mjs tests/real-in-fake-test.ts`,
fix: `MAPS=… OUT=<folder outside the repo> node scripts/run-ts.mjs scripts/names/fix-real-in-fake.ts`.

Careers before 2022 for existing squad players (13.12.2026): `histPatch.ts` carries a third field with the career 1975–2021 from the TM squads.
`withHistoryCareer` (src/data/legends/squads/index.ts) puts only the stations before the first existing station in front, applied last.
Without it the 5,356 players of the squads from 2022 on started in 2016 and were missing from the real squads 2010–2015.
Thin club seasons (13.12.2026): where TM lists fewer than 16 players (checked on TM: the pages are really empty, e.g. Brazil/Argentina 1975–1984),
process.ts bridges a missing year for players at the same club the season before and after (279 player years).
