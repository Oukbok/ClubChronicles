# Real squads 2022–2026 of all European first leagues

Wish Pascal 12.12.2026: real squads for every club of every European first league (54 leagues, seasons 2022/23–2026/27;
calendar-year leagues 2022–2026). Same way as the historic squads (`../historic/`): Transfermarkt read slowly on Pascal's PC,
own ratings, names only resembling the real ones. Raw data with real names never goes into the repo.

1. `eu-scrape.cjs` – reads the club lists of all 54 leagues (`leagues.json`), builds `jobs.json` and then the squad and
   performance pages of every club season (`club-<tmId>.json`). Run only on Pascal's PC (`C:\Club Chronicles\squads-eu`, kept alive by a
   supervisor and the Windows task "Pitchside-Europa").
2. Club mapping TM club → game club: `tm2game-eu.json` in the work folder (built from `docs/research/legend-careers.md`, the club
   names of the earlier squads and the cities; clubs whose town is not in the game get `?`).
3. `export.ts` – work data from the repo (origins, countries, existing entries, club strength per start year 2022–2026).
4. `process.ts` – ratings, names, careers → `src/data/legends/squads/europe-*.ts` (new players), `europePatch.ts` (seasons
   2022+ of players already in the dataset), `europeClubs.ts` (clubs whose real squad replaces generated players at start).

```
WORK=<work folder> node scripts/run-ts.mjs scripts/squads/europe/export.ts
WORK=<work folder> node scripts/run-ts.mjs scripts/squads/europe/process.ts <folder with club-*.json>
```

Malta (added 13.12.2026): Transfermarkt files the Maltese first league as `MT1N` only from 2024/25 on; 2022/23 and 2023/24 are under
`MAL1` (the scraper's `MT1N` pages for those seasons show the current season and were skipped). Both seasons were read separately
(`MAL1-2022`, `MAL1-2023` in `leagues.json`, club files merged into `club-<tmId>.json`). Club map additions: Sirens → `mlt-st-paul-s-bay`,
Gudja → `mlt-gudja`, Santa Lucia → `mlt-santa-lucija`, Zebbug Rangers → `mlt-zebbug`, Pietà → `mlt-pieta`, Melita (St. Julian's) → `mlt-san-giljan`.
Only the Malta-related lines of a fresh run were taken over (the rest of the files stays as in PR #537).
