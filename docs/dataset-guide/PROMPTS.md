# Prompts for AI agents

Attach `AGENT_GUIDE.md`, `REFERENCE.md` and your exported dataset file, then use one of these prompts
(replace the parts in angle brackets). Each prompt asks for the whole file back plus a change list.

## Current season of a country

> Read AGENT_GUIDE.md and REFERENCE.md. In the attached dataset, update `worldData.<cc>` for the season
> <2025> (= <2025/26>): first and second division in final-table order (for a running season: current
> table), cup winner and runner-up, and this country's clubs in the European competitions. Add clubs that are
> missing as new entries with invented city-based names in the local language, colours of the real club
> and an estimated stadium and capacity. Do not change existing IDs. Return the complete file and a list of
> added clubs and changed seasons.

## A whole new country history

> Read AGENT_GUIDE.md and REFERENCE.md. Fill `worldData.<cc>` for every season from <1975> to <2025>:
> all clubs that played in the top division (and second division if you know it) with invented city-based
> names, and per season `t1` in final-table order, `cup`, `cupFinalist` and `euro`. Work season by
> season, keep league sizes even, keep the existing built-in clubs and their IDs. Note uncertain seasons
> in your change list.

## Star players of one country

> Read AGENT_GUIDE.md and REFERENCE.md. Add <30> star players from <country>, born <1960–2005>, with
> invented names that fit the country and birth year, to `legendsV2`. Give each a realistic career with
> club IDs from the dataset (add missing clubs to `worldData`), contract ends and fees in euros. Use
> `stars` sparingly: most between 3 and 4, at most two above 4.5. Return the complete file, or only a
> star player file (`"format": "club-chronicles-stars"`) if I ask for that.

## Rename clubs into the local language

> Read AGENT_GUIDE.md. In `worldData.<cc>`, rename the clubs I list (or all clubs) into invented
> local-language names in the style "<city> <colour>" ("Milano Rossa", "Lisboa Verde"). Keep IDs, colours and
> seasons. No real club names or nicknames. Return the complete file and a table old name → new name.

## Competition names of my own world

> Read AGENT_GUIDE.md and REFERENCE.md. Add `competitions` periods so that <the European champions'
> competition> is called <"…"> from <1992> on and the national cup of the home country is called <"…">.
> Periods must cover 1975–9999 without gaps. Return the complete file.

## Check only

> Read AGENT_GUIDE.md. Check the attached dataset against section 9 (self-check) without changing it:
> list real-looking names, unknown IDs, odd league sizes, careers out of order and anything else that
> breaks the rules.
