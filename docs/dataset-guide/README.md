# Club Chronicles – building datasets (with or without an AI agent)

A **dataset** decides what a new game of Club Chronicles starts with: clubs of every country,
which clubs play in which league in every season 1975–2025, star players with their careers,
names, competitions, crests, kits, rules and economy. It is **one JSON file** (`<id>.chronicle`; older files end in `.pitchside` or `.fm1975`).

This folder is written for modders **and for their AI agents** (Claude, ChatGPT, Copilot …):
hand the agent these files and it knows how to write a file the game accepts.

| File | For |
|---|---|
| [`AGENT_GUIDE.md`](AGENT_GUIDE.md) | The instructions for an AI agent: rules, every field it may touch, examples, self-check. Give this file to the agent first. |
| [`REFERENCE.md`](REFERENCE.md) | All fixed codes and IDs: country keys, positions, player types, face groups, competition keys, start clubs. Generated from the game code. |
| [`PROMPTS.md`](PROMPTS.md) | Ready-made prompts for common jobs (new country season, current squads of star players, crests). |
| [`examples/`](examples/) | Small, valid snippets to copy: a club, a season, a star player, a star player file. |
| `../specs/DATASET_SPEC.md` | The complete technical format (German), for everything the guide only touches. |
| `../specs/WORLD_DATA_SPEC.md` | Clubs and seasons per country in detail (German). |

## The short way

1. Open the editor (`/editor/` – in the game: main menu › Datensätze › Editor öffnen).
2. **Datensätze › Neu (vom Standard)**, then **Exportieren**. You get a complete file
   (≈ 3 MB) with every built-in club, season and star player.
3. Give the agent that file, `AGENT_GUIDE.md`, `REFERENCE.md` and your wish
   (see `PROMPTS.md`). The agent changes **only** what you asked for and returns the whole file.
4. Check the result:
   - in the editor: **Datensätze › Importieren**, then **Prüfen** (left sidebar), or
   - with the repository: `node scripts/run-ts.mjs scripts/check-dataset.ts my-dataset.chronicle`
5. **Im Spiel verwenden** – new games start with your dataset.

Smaller jobs need no full file:

- **Star players only:** the editor exchanges star player lists as their own file
  (format `club-chronicles-stars`, see `examples/star-file.json`): Spieler › Starspieler › Regeln & Datei › Importieren.
- **Crests only:** Bilder › Grafikpakete takes a ZIP of images named after the club ID
  (`eng-liverpool-rot.png`, later crests `eng-liverpool-rot@1999.png`) and exports the list of all club IDs.

## Rules everyone has to keep

- **Invented names only.** No real club, player, sponsor, competition or association names –
  clubs are named after their city (plus colour or district when a city has more than one),
  in the local language if you like („Milano Rossa“, „Lisboa Verde“).
- **Never change the ID of a built-in club or star player.** Saved games, crests, kits and
  careers point to them. New entries get new IDs.
- Leagues need an **even** number of clubs.
- The editor's **Prüfen** must show no errors (warnings are hints).
