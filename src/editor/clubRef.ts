// =============================================================================
// Vereine für die Auswahl im Editor (Umbau 12/2026: Vereine mit Wappen statt IDs).
// Ein Verzeichnis aller Vereins-IDs, die Laufbahnen und Startvereine nennen dürfen:
// Startvereine des Datensatzes (Deutschland/DDR), Weltdaten (Datensatz bzw. eingebaut)
// und Vereine außerhalb Europas (`w_ct_<land>_<key>`, data/world/continents).
// Zwischenspeicher je Datensatz; EditorApp verwirft ihn bei jeder Änderung
// (`touchClubIndex`), damit ein umbenannter Verein sofort mit neuem Namen erscheint.
// =============================================================================
import type { Club } from '../types';
import type { Dataset } from '../data/dataset/schema';
import { builtinWorldData, realClubName, type RealClub } from '../data/world';
import { WORLD_COUNTRIES } from '../data/world/countries';
import { CT_COUNTRIES, ctClub } from '../data/world/continents';
import { leagueTownClub } from '../data/world/leagues';

export interface ClubRef {
  id: string;
  name: string;
  short: string;
  city: string;
  colors: { primary: string; secondary: string };
  /** Flaggen-Schlüssel (components/competition/CountryFlag) = deutscher Ländername. */
  flag: string;
  /** Land für Anzeige und Gruppierung. */
  country: string;
  /** Spielklasse, soweit bekannt (Startvereine). */
  league: string;
}

let cache: { ds: Dataset; n: number; map: Map<string, ClubRef> } | null = null;
let gen = 0;

/** Nach einer Änderung am Datensatz: Verzeichnis neu aufbauen (beim nächsten Zugriff). */
export function touchClubIndex(): void { gen++; }

const col = (c: { primary?: string; secondary?: string; colors?: { primary?: string; secondary?: string } | [string, string] }) => {
  if (Array.isArray(c.colors)) return { primary: c.colors[0], secondary: c.colors[1] };
  return { primary: c.primary ?? c.colors?.primary ?? '#888888', secondary: c.secondary ?? c.colors?.secondary ?? '#FFFFFF' };
};

/** Alle Vereine des Datensatzes nach ID (Reihenfolge: Deutschland, DDR, Weltdaten nach Land, Übersee). */
export function clubIndex(ds: Dataset): Map<string, ClubRef> {
  if (cache && cache.ds === ds && cache.n === gen) return cache.map;
  const map = new Map<string, ClubRef>();
  type Start = { id: string; name: string; shortName?: string; short?: string; city?: string; primary?: string; secondary?: string; colors?: { primary?: string; secondary?: string } };
  const put = (list: Start[], flag: string, country: string, league: string) => {
    for (const c of list) if (!map.has(c.id)) map.set(c.id, { id: c.id, name: c.name, short: c.shortName ?? c.short ?? c.name.slice(0, 3), city: c.city ?? '', colors: col(c), flag, country, league });
  };
  const s = ds.clubs;
  put(s.tier1 as Start[], 'Deutschland', 'Deutschland', '1. Liga');
  put(s.secondNord as Start[], 'Deutschland', 'Deutschland', '2. Liga Nord');
  put(s.secondSued as Start[], 'Deutschland', 'Deutschland', '2. Liga Süd');
  put(s.ddrOberliga as Start[], 'DDR', 'DDR', '1. Liga');
  put(s.ddrLiga as Start[], 'DDR', 'DDR', '2. Liga');
  const world = { ...builtinWorldData(), ...(ds.worldData ?? {}) } as Record<string, { clubs: Start[] }>;
  const order = WORLD_COUNTRIES.map((w) => w.cc);
  for (const cc of Object.keys(world).sort((a, b) => order.indexOf(a) - order.indexOf(b))) {
    const w = WORLD_COUNTRIES.find((x) => x.cc === cc);
    // Name wie im Spiel: eingebaute Namen in Landessprache (data/clubNames), eigene unverändert.
    const local = (world[cc]?.clubs ?? []).filter((x) => !/-ii$/.test(x.id)).map((x) => ({ ...x, name: realClubName({ ...(x as unknown as RealClub), rename: undefined }, 0, cc) || x.name }));
    put(local, w?.key ?? cc, w?.name ?? cc, '');
  }
  for (const c of CT_COUNTRIES) {
    for (const x of c.clubs) {
      const id = `w_ct_${c.cc}_${x.key}`;
      if (!map.has(id)) map.set(id, { id, name: x.name, short: x.short, city: x.city, colors: col(x), flag: c.key, country: c.key, league: '' });
    }
  }
  cache = { ds, n: gen, map };
  return map;
}

/** Verein zur ID (auch Städtevereine der übrigen Ligen außerhalb Europas); undefined = unbekannt. */
export function clubRef(ds: Dataset, id: string | undefined): ClubRef | undefined {
  if (!id) return undefined;
  const hit = clubIndex(ds).get(id);
  if (hit) return hit;
  const ct = ctClub(id);
  if (ct) return { id, name: ct.club.name, short: ct.club.short, city: ct.club.city, colors: col(ct.club), flag: ct.country.key, country: ct.country.key, league: '' };
  // Städtevereine europäischer Ligen ohne Weltdaten (Laufbahnen der echten Kader 2022–2026).
  const t = leagueTownClub(id);
  return t ? { id, name: t.club.name, short: t.club.short, city: t.club.city, colors: col(t.club), flag: t.def.key, country: t.def.key, league: '' } : undefined;
}

/** Vorschau-Objekt für <ClubCrest> (eigenes Wappen aus dem Datensatz zuerst). */
export function crestClub(ds: Dataset, r: ClubRef): Club {
  return { id: r.id, name: r.name, shortName: r.short, city: r.city, colors: r.colors, customCrest: ds.crests?.[r.id] } as unknown as Club;
}
