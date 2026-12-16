"""Example: add a new club to a dataset and put it into a league season.

Usage: python3 add_club_example.py my-dataset.chronicle out.chronicle
Loads the whole file, changes only worldData.ita, writes everything back.
"""
import json
import sys

src, dst = sys.argv[1], sys.argv[2]
with open(src, encoding="utf-8") as f:
    ds = json.load(f)

ds["meta"]["id"] = "my-italy"
ds["meta"]["name"] = "Italy with Sondrio"

ita = ds["worldData"]["ita"]
with open("club.json", encoding="utf-8") as f:
    club = json.load(f)
if any(c["id"] == club["id"] for w in ds["worldData"].values() for c in w["clubs"]):
    sys.exit(f"ID {club['id']} already exists")
ita["clubs"].append(club)

# Season 2005/06: Sondrio replaces the last club of the second division (keeps the size even).
row = ita["seasons"]["2005"]
row["t2"][-1] = club["id"]

with open(dst, "w", encoding="utf-8") as f:
    json.dump(ds, f, ensure_ascii=False, separators=(",", ":"))
print("written", dst)
