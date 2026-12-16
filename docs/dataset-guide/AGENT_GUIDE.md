# Guide for AI agents: writing Club Chronicles datasets

You are helping a player build a **dataset** for the football management game *Club Chronicles*.
A dataset is one JSON file (extension `.chronicle`, plain JSON, UTF-8; older files may end in `.pitchside` or `.fm1975`). All keys and fixed values are English
(`version: 2`); the game's interface is German, so labels in `REFERENCE.md` are German, codes are not. Older files with
German keys (`version: 1`) are still read and converted automatically – always write the English form. Read this guide completely
before you change anything. Codes and IDs you may use are listed in `REFERENCE.md`.

## 1. How to work

1. **Start from a complete file.** Ask the player for an export of the editor
   (Datensätze › Neu (vom Standard) › Exportieren) or of their own dataset. Never write a dataset from
   scratch: missing parts silently fall back to the built-in data, and the game rejects files without
   `format`, `version`, `meta` and at least 6 clubs in `clubs.tier1`.
2. **Edit with a script, not by hand.** The file is about 3 MB. Load it (Python `json`, Node `JSON.parse`),
   change only the parts the task names, write it back as UTF-8 JSON. Keep every other key untouched,
   including images (`data:image/...` strings).
3. **Change `meta`.** Give the dataset its own `meta.id` (only `a-z 0-9 _ -`, never `builtin`), a `meta.name`,
   optionally `meta.author` and `meta.description`, and set `meta.updated` to today (`YYYY-MM-DD`).
4. **Check** (section 9), then hand back the whole file plus a short list of what you changed and what
   you were unsure about.

## 2. Rules you must never break

- **Invented names only.** No real club, player, coach, sponsor, stadium, association or competition names,
  no club nicknames or brand parts (no "Real", "AC", "Inter", "United", "City", "Ajax", "Juventus",
  "Borussia", "Rangers", sponsor names …). Clubs are named after their **city**; when a city has
  several clubs add a colour or district ("Liverpool Rot", "London Nord"). Local language is welcome
  ("Milano Rossa", "Sevilla Verde", "Lisboa Verde"). Players get invented first and last names that fit
  their country and birth year.
- **IDs of existing entries are permanent.** Never rename the `id` of a club or star player that is
  already in the file – saved games, crests, kits and careers reference them. New entries get new IDs.
- **IDs:** lower case `a-z`, digits, `-` and `_` only. Clubs: `<cc>-<slug>`, e.g. `ita-sondrio`.
- **Every league has an even number of clubs.** Odd counts drop the last club in the game.
- **Dates** `YYYY-MM-DD`. **Seasons** are keyed by their start year: `"1990"` = season 1990/91.
- **Colours** `#RRGGBB`.
- **Money:** prices in the dataset tables are in DM of 1975 (the game scales them with inflation);
  transfer fees in star player careers are in euros (as transfer databases show them, also before 2002).
- Do not delete top-level parts. An **empty list** means "use the built-in list" (exception:
  `names.blocked`, which stays empty).

## 3. Top-level structure

```
{
  "format": "club-chronicles-dataset", "version": 2,
  "meta": { "id", "name", "author?", "description?", "created", "updated?" },
  "clubs": { "tier1", "secondNorth", "secondSouth", "gdrTier1", "gdrTier2" },   // start clubs 1975/76 (Germany, GDR)
  "worldData": { "<cc>": { "clubs": [...], "seasons": { "<year>": {...} } } }, // clubs + leagues of every country, 1975–2025
  "legendsV2": [...],        // star players with careers
  "playerPhotos": [...],     // own portraits and photos (images)
  "crests": {}, "crestEras": {}, "kits": {},   // per club ID
  "competitions": {},        // names, trophies, rules per period
  "names": { "origins", "mix", "blocked" },    // name pools for generated players
  "europe", "timeline", "leagues", "facilities", "staff", "marketing", "economy", "history",
  "amateurPools", "formationEras"
}
```

Everything not described below: see `docs/specs/DATASET_SPEC.md`. Leave it alone unless the task asks for it.

## 4. Clubs of a country – `worldData[cc].clubs`

`cc` = country key from `REFERENCE.md` (`ger`, `eng`, `ita`, `esp`, …). Every country works the same way.

```json
{ "id": "ita-sondrio", "name": "Sondrio Azzurra", "short": "SON", "city": "Sondrio",
  "colors": { "primary": "#1F5FAD", "secondary": "#FFFFFF" },
  "founded": 1912, "stadium": "Stadio delle Alpi Retiche", "capacity": 9500,
  "rename": [[2003, "Sondrio Calcio Azzurra"]] }
```

| Field | Required | Meaning |
|---|---|---|
| `id` | yes | `<cc>-<slug>`, unique in the whole file, never changed later. Built-in IDs use German slugs (`ita-rom-rot-gelb`) – keep them as they are |
| `name` | yes | invented name (see rules) |
| `short` | yes | usually 3 capital letters, shown in tables |
| `city` | yes | the city; German exonyms are used in the built-in data (Mailand, Rom, Lissabon) |
| `colors` | yes | `primary`, `secondary` as `#RRGGBB` |
| `founded`, `stadium`, `capacity` | no | used when this country is the player's home country; empty = "Stadion <city>", capacity from reputation |
| `rename` | no | later names: `[[startYear, name], …]` ascending; a name applies from 1 July of that year |

Built-in club names are shown in the game in the local language automatically. A name you write is shown
exactly as written.

## 5. Leagues per season – `worldData[cc].seasons`

```json
"2020": {
  "t1": ["eng-manchester-blau", "eng-manchester-rot", "eng-liverpool-rot", "…"],
  "t2": ["eng-norwich", "eng-watford", "…"],
  "cup": "eng-leicester", "cupFinalist": "eng-london-west",
  "euro": { "cl": ["eng-manchester-blau", "…"], "el": ["…"], "ecl": ["…"] },
  "note": "season interrupted, finished in summer"
}
```

| Field | Meaning |
|---|---|
| `t1` | top division **in final-table order** (first = champion). Required. |
| `t2` | second division (first group when it has two groups), order of the final table if known |
| `t2b` | second group of the second division (e.g. North/South) |
| `cup`, `cupFinalist` | national cup winner and runner-up (club IDs of this country) |
| `euro` | this country's clubs in the European competitions **of this season**: `ec` champions' cup (until 1991), `cl` champions' league (from 1992), `cwc` cup winners' cup (until 1998), `uefa` (until 2008), `el` (from 2009), `ecl` third competition (from 2021) |
| `note` | free text, not shown |

Rules: every ID must exist in `clubs` of the same country (Germany may use GDR club IDs from 1991 on);
a club appears in at most one of `t1`/`t2`/`t2b` per season; sizes are even. The game builds the
leagues of any start year from this data; club strength comes from the **previous** season's table,
the overall level of a country from `europe.countries[].base` and `europe.trends`.

## 6. Germany and the GDR at the 1975/76 start – `clubs`

Only for a start in 1975 in Germany or the GDR. Lists `tier1` (18 clubs), `secondNorth`, `secondSouth`
(20 each), `gdrTier1`, `gdrTier2`. Same IDs as in `worldData.ger` / `worldData.gdr`.

- `tier1`: `{ id, name, shortName, city, founded, primary, secondary, reputation (1–99), stadium, capacity }`
- `secondNorth`/`secondSouth`: `{ id, name, shortName, city, primary, secondary, strength (≈ 40–80) }`
- `gdrTier1`/`gdrTier2`: `{ id, name, shortName, city, strength, colors: { primary, secondary }, tier: 101 | 102, group: "northeast" }`

Keep `worldData.ger.seasons["1975"]` (`t1`, `t2`, `t2b`) the same set of IDs as `tier1`, `secondNorth`,
`secondSued` – otherwise the 1975 start uses the season data instead. When you rename a German or GDR club,
change the name in both places.

## 7. Star players – `legendsV2`

Star players appear in every new game at the right age and club. Their **career** decides where they
play on the start date of a game.

```json
{
  "id": "rossetti", "firstName": "Dario", "lastName": "Rossetti", "birth": "1981-03-14",
  "country": "ITA", "pos": "AM", "pos2": ["CM", "ST"], "foot": "right", "type": "artist",
  "stars": 4.5, "potential": 95, "height": 178, "maturity": 0.2, "longevity": 0.4,
  "hidden": { "consistency": 80, "nerves": 85, "injury": 30, "tempo": 70, "professionalism": 85, "ambition": 80, "adaptability": 65 },
  "persona": { "loyalty": 70, "money": 50, "home": 75, "adventure": 35, "spotlight": 60, "family": 60 },
  "career": [
    { "from": "1997-07-01", "club": "ita-rom-rot-gelb", "youth": true },
    { "from": "1999-07-01", "club": "ita-rom-rot-gelb", "to": "2004-06-30" },
    { "from": "2002-01-15", "club": "ita-perugia", "kind": "loan" },
    { "from": "2002-07-01", "club": "ita-rom-rot-gelb", "kind": "back" },
    { "from": "2009-07-01", "club": "esp-madrid-weiss", "fee": 25000000, "to": "2013-06-30" },
    { "from": "2016-07-01", "club": "-" }
  ]
}
```

| Field | Meaning |
|---|---|
| `id` | unique, `a-z0-9_-` (usually the last name) |
| `firstName`, `lastName` | invented (civil name) |
| `nickname` | optional, invented: the name the player is known by (typical for Brazil and Portugal, e.g. a diminutive of the first name). Replaces first and last name in lists, live ticker and press; the profile shows both. Empty = automatic for Brazil/Portugal/Spain at the usual rate, `-` = none. Never use the real nickname of a real player. |
| `birth` | `YYYY-MM-DD` |
| `country` | code from `REFERENCE.md` (`GER`, `BRA`, …; `DDR` = East Germany until 1990) |
| `pos`, `pos2` | main position and up to three more (codes in `REFERENCE.md`) |
| `foot` | `right`, `left`, `both` |
| `type` | player type id (`REFERENCE.md`) – must fit the position |
| `stars` | 0.5 – 5 in steps of 0.5. 3 = regular in a top division, 3.5 = good top-division player, 4–4.5 = international star, 5 = once in a century. Use 5 very rarely. |
| `potential` | 50–99; the editor fits it to `stars` automatically (table in `REFERENCE.md`) |
| `height` | cm |
| `maturity`, `longevity` | −1 … 1: early/late developer, early decline / plays long |
| `hidden` | 0–100 each: consistency, nerves, injury (high = injury-prone), tempo (development speed), professionalism, ambition, adaptability |
| `persona` | optional, 0–100 each: `loyalty`, `money`, `home` (home ties), `adventure`, `spotlight`, `family` |
| `parade` | optional: up to two attributes that may reach 99 (attribute keys, e.g. `["heading"]`) |
| `ratings` | optional: strength at the start of each season, e.g. `{"2023": 81, "2024": 83}` (30–99; between entries linear, outside the nearest entry plus the age curve) |
| `strengths` / `weaknesses` | optional: attribute keys clearly above / below the player's level (e.g. `["speed", "acceleration"]`) |
| `squad` | optional: `true` = squad player of a real squad (2022 on): appears only at game start through his `career`, never as a random youth star |
| `career` | stations in time order, see below |
| `club`, `since`, `spawnYear`, `clubIf`, `ownOk`, `face` | optional special cases, see `DATASET_SPEC.md`; normally leave them out |

**Career stations** – each station is the move **to** a club:

- `from`: date of the move (`YYYY-MM-DD`; a year alone means 1 July).
- `club`: club ID from `worldData` or `clubs` (any country). Clubs outside Europe: `w_ct_<cc>_<key>` as
  offered by the editor's club picker – if unsure, use the closest European club ID you have, or add the club
  to `worldData`. `"-"` = end of career (last station).
- `fee`: transfer fee in euros (number), optional.
- `kind`: `"loan"` for a loan, `"back"` for the return from a loan (a loan without a return needs `to`).
- `to`: contract end (`YYYY-MM-DD`), optional.
- `wage`: gross salary per year at this club in euros, optional (empty = calculated from the player's strength). Applies when the game starts during this station.
- `youth`: `true` for youth stations.

On a game's start date the player stands at the club of the last station before that date. Earlier moves
become his transfer history; later moves do not happen – from the start on he moves freely.

A star player list can also travel as its own file (`examples/star-file.json`):
`{ "format": "club-chronicles-stars", "version": 2, "legends": [ … ], "photos": [ … ] }` – the editor imports it
under Spieler › Starspieler › Regeln & Datei.

## 8. Other parts you may be asked to change

- **Competitions** (`competitions`): key → list of periods `{ "from": 1975, "to": 9999, "name": "…", "short": "…" }`
  without gaps or overlaps. Keys in `REFERENCE.md`. Use neutral invented names (e.g. "Meisterliga", "Landespokal").
- **Kits** (`kits[clubId]`): `{ "home": { "primary", "secondary", "pattern" }, "away": { … } }`, `pattern` ∈
  `solid`, `stripes`, `hoops`, `sash`, `mittelstreifen`, `halves`. Only used when both kits are set.
- **Crests** (`crests[clubId]`, later ones in `crestEras[clubId]` as `[{ "from": year, "crest": dataUrl }]`):
  PNG/SVG data URLs. Prefer the editor's graphics packs (Bilder › Grafikpakete) over writing images into JSON.
- **Name pools** (`names.origins`): `{ id, nationality, face, first[], last[], firstByEra? }` – first names by
  birth year in `firstByEra: [[fromBirthYear, [names…]], …]`. `face` from `REFERENCE.md`.
- **Amateur pools** (`amateurPools[cc]`): ordered list of towns `{ "town": "…" }` from which invented clubs are
  created below the real clubs (lower leagues, replacements). Real towns of the country in local spelling, no club
  names; towns that already have a club in `worldData[cc].clubs` are skipped. Germany (`ger`) also needs
  `"region": "north" | "west" | "south" | "northeast"`. A country left out keeps the built-in list.
- **Country level** (`europe.countries[].base`, `europe.trends[country]` as `[[year, delta], …]`): how strong a
  country's clubs are compared with Germany (≈ 68).

## 9. Self-check before you hand the file back

- [ ] `format` is `club-chronicles-dataset` (older files: `pitchside-dataset` or `fm1975-dataset`, still accepted), `version` is 1, `meta.id` is new and valid.
- [ ] No real names anywhere you wrote text.
- [ ] No existing ID changed; every new ID unique and in `a-z0-9_-`.
- [ ] Every ID in seasons, careers, crests and kits exists.
- [ ] League sizes even; each club at most once per season.
- [ ] `t1` in final-table order; season keys are start years.
- [ ] Careers in time order, loans returned or with `to`, retirement `"-"` last.
- [ ] The file is valid JSON and still contains all other parts.
- [ ] Run `node scripts/run-ts.mjs scripts/check-dataset.ts <file>` if you have the repository – 0 errors –
      or tell the player to import the file and press **Prüfen** in the editor.

Report back: what you changed (counts per part), sources or assumptions, anything uncertain.
