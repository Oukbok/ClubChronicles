// =============================================================================
// Starspieler-Datenbank als eigene Datei (Wunsch Pascal 11/2026: die Community soll eigene
// Starspieler-Listen mit Gesichtern und Vereinsangaben erstellen und weitergeben können).
// Format `club-chronicles-stars` Version 2 (englisch wie die Datensatz-Datei, data/dataset/english.ts):
//   { format, version, created, legends: LegendDef[], photos?: PlayerPhotoSet[] }
// Alte Dateien `pitchside-stars`, `fm1975-stars` (Version 2) und `fm1975-starspieler` (Version 1, deutsche Werte) werden weiter gelesen.
// `legends` = genau das Format des Datensatz-Felds `legendsV2` (data/legends/types.ts),
// `photos` = Spielerbild/Fotos je Eintrag (`PlayerPhotoSet` mit `legendId`, optional).
// Import: gleiche ID = ersetzen, neue anhängen (oder ganze Liste ersetzen); Bilder ziehen mit.
// Vereine: `club` = Vereins-ID des Datensatzes oder der Weltdaten (Auswahl im Editor).
// =============================================================================
import type { Dataset, PlayerPhotoSet } from '../data/dataset/schema';
import { BUILTIN_LEGENDS, LEGEND_COUNTRIES, fitPotentialToStars, type LegendDef } from '../data/legends';
import { builtinWorldData } from '../data/world';
import { CT_COUNTRIES, ctClub } from '../data/world/continents';
import { LEAGUE_DEFS, leagueClubsOf, leagueTownClub } from '../data/world/leagues';
import { FILE_VERSION, POS, fromFileForm, legendForm, photoForm } from '../data/dataset/english';

/** Freie Foto-ID „foto<n>“ (wie sections/Photos.tsx, ohne Oberflächen-Abhängigkeit). */
function nextPhotoId(list: PlayerPhotoSet[]): string {
  const used = new Set(list.map((x) => x.id));
  let n = list.length + 1;
  while (used.has(`foto${n}`)) n++;
  return `foto${n}`;
}

export const STAR_FILE_FORMAT = 'club-chronicles-stars';
const OLD_STAR_FORMAT = 'fm1975-starspieler';
/** Kennung von Version 2 bis 12/2026 (Spielname „1975“). */
const OLD_STAR_FORMAT_V2 = 'fm1975-stars';
/** Kennung bis 16.12.2026 (Spielname „Pitchside Legacy“), gleicher Inhalt. */
const OLD_STAR_FORMAT_V3 = 'pitchside-stars';

export interface StarFile {
  format: typeof STAR_FILE_FORMAT | typeof OLD_STAR_FORMAT | typeof OLD_STAR_FORMAT_V2 | typeof OLD_STAR_FORMAT_V3;
  version: number;
  created?: string;
  legends: LegendDef[];
  photos?: PlayerPhotoSet[];
}

/** Datei-Inhalt der aktuellen Liste (`withPhotos` = Spielerbilder/Fotos der Einträge mitnehmen). */
export function exportStars(ds: Dataset, withPhotos: boolean, date = ''): StarFile {
  const legends: LegendDef[] = JSON.parse(JSON.stringify(Array.isArray(ds.legendsV2) ? ds.legendsV2 : BUILTIN_LEGENDS));
  const ids = new Set(legends.map((l) => l.id));
  for (const l of legends) legendForm(l as never, 'en');
  const out: StarFile = { format: STAR_FILE_FORMAT, version: FILE_VERSION, legends };
  if (date) out.created = date;
  if (withPhotos) {
    const photos: PlayerPhotoSet[] = JSON.parse(JSON.stringify((ds.playerPhotos ?? []).filter((p) => p.legendId && ids.has(p.legendId) && (p.portrait || p.photos?.length))));
    for (const p of photos) photoForm(p as never, 'en');
    if (photos.length) out.photos = photos;
  }
  return out;
}

export interface StarImportResult { ok: boolean; error?: string; added: number; replaced: number; skipped: number; photos: number }

const validRow = (l: unknown): l is LegendDef => {
  const x = l as LegendDef;
  return !!x && typeof x.id === 'string' && /^[a-z0-9_-]+$/.test(x.id) && typeof x.firstName === 'string' && typeof x.lastName === 'string'
    && /^\d{4}-\d{2}-\d{2}$/.test(x.birth ?? '') && typeof x.pos === 'string' && (Number.isFinite(x.potential) || Number.isFinite(x.stars))
    && !!x.hidden && typeof x.hidden === 'object';
};

/** Datei einlesen. `replace` = ganze Liste ersetzen, sonst gleiche ID ersetzen und neue anhängen. */
export function importStars(ds: Dataset, text: string, replace: boolean): StarImportResult {
  const res: StarImportResult = { ok: false, added: 0, replaced: 0, skipped: 0, photos: 0 };
  let f: StarFile;
  try { f = JSON.parse(text); } catch { return { ...res, error: 'Die Datei ist kein gültiges JSON.' }; }
  if (f && !Array.isArray(f) && (f.format === OLD_STAR_FORMAT_V2 || f.format === OLD_STAR_FORMAT_V3)) f.format = STAR_FILE_FORMAT;
  // Auch eine nackte Liste (Array) oder ein ganzer Datensatz mit `legendsV2` wird angenommen.
  // Englisch (Version 2, neues Format) → innere Form; alte deutsche Dateien bleiben, wie sie sind.
  const english = !Array.isArray(f) && typeof f?.version === 'number' && f.version >= FILE_VERSION;
  if (english && f.format !== STAR_FILE_FORMAT && f.format !== OLD_STAR_FORMAT) fromFileForm(f);
  else if (english) { for (const l of Array.isArray(f.legends) ? f.legends : []) legendForm(l as never, 'de'); for (const p of Array.isArray(f.photos) ? f.photos : []) photoForm(p as never, 'de'); }
  else if (Array.isArray(f) && f.some((l) => POS.de[(l as LegendDef)?.pos])) for (const l of f) legendForm(l as never, 'de');
  const raw = Array.isArray(f) ? f : f?.format === STAR_FILE_FORMAT || f?.format === OLD_STAR_FORMAT ? f.legends : (f as unknown as Dataset)?.legendsV2;
  if (!Array.isArray(raw)) return { ...res, error: 'Keine Starspieler-Liste gefunden (Format „club-chronicles-stars“).' };
  if (!Array.isArray(ds.legendsV2)) ds.legendsV2 = JSON.parse(JSON.stringify(BUILTIN_LEGENDS));
  const list = ds.legendsV2!;
  if (replace) list.splice(0, list.length);
  const byId = new Map(list.map((l, i) => [l.id, i]));
  for (const l of raw) {
    if (!validRow(l)) { res.skipped++; continue; }
    const row: LegendDef = JSON.parse(JSON.stringify(l));
    if (Number.isFinite(row.stars)) fitPotentialToStars(row); else delete row.stars;
    if (!Number.isFinite(row.potential)) { res.skipped++; continue; }
    const at = byId.get(row.id);
    if (at != null) { list[at] = row; res.replaced++; } else { byId.set(row.id, list.length); list.push(row); res.added++; }
  }
  const photos = Array.isArray((f as StarFile).photos) ? (f as StarFile).photos! : Array.isArray((f as unknown as Dataset).playerPhotos) ? (f as unknown as Dataset).playerPhotos! : [];
  if (photos.length) {
    ds.playerPhotos ??= [];
    for (const p of photos) {
      if (!p || typeof p.legendId !== 'string' || !byId.has(p.legendId)) continue;
      const copy: PlayerPhotoSet = { ...JSON.parse(JSON.stringify(p)), photos: Array.isArray(p.photos) ? JSON.parse(JSON.stringify(p.photos)) : [] };
      const i = ds.playerPhotos.findIndex((x) => x.legendId === p.legendId);
      if (i >= 0) { copy.id = ds.playerPhotos[i].id; ds.playerPhotos[i] = copy; } else { copy.id = nextPhotoId(ds.playerPhotos); ds.playerPhotos.push(copy); }
      res.photos++;
    }
  }
  res.ok = true;
  return res;
}

/** Aktueller Name eines Vereins (Startvereine, sonst Weltdaten des Datensatzes bzw. eingebaut, sonst Übersee); leer = unbekannt. */
export function starClubName(ds: Dataset, id: string): string {
  const c = ds.clubs;
  const start = [...c.tier1, ...c.secondNord, ...c.secondSued, ...c.ddrOberliga, ...c.ddrLiga].find((x) => x.id === id);
  if (start) return start.name;
  const world = { ...builtinWorldData(), ...(ds.worldData ?? {}) } as Record<string, { clubs: { id: string; name: string }[] }>;
  for (const w of Object.values(world)) { const x = (w.clubs ?? []).find((k) => k.id === id); if (x) return x.name; }
  return ctClub(id)?.club.name ?? leagueTownClub(id)?.club.name ?? ''; // Vereine außerhalb Europas (w_ct_…), Städtevereine
}

/** Alle gültigen Vereins-IDs für das Feld „Startverein“ (Prüfung im Editor). */
export function starClubIds(ds: Dataset): Set<string> {
  const c = ds.clubs;
  const ids = new Set([...c.tier1, ...c.secondNord, ...c.secondSued, ...c.ddrOberliga, ...c.ddrLiga].map((x) => x.id));
  const world = { ...builtinWorldData(), ...(ds.worldData ?? {}) } as Record<string, { clubs: { id: string }[] }>;
  for (const w of Object.values(world)) for (const x of w.clubs ?? []) ids.add(x.id);
  for (const c of CT_COUNTRIES) for (const x of c.clubs) ids.add(`w_ct_${c.cc}_${x.key}`); // Kontinentalvereine (Laufbahnen)
  for (const d of LEAGUE_DEFS) for (const x of leagueClubsOf(d)) ids.add(`w_ct_${d.cc}_${x.key}`); // Städtevereine (echte Kader Europas 2022–2026)
  return ids;
}

export const starCountryLabel = (code: string): string => LEGEND_COUNTRIES[code] ?? code;
