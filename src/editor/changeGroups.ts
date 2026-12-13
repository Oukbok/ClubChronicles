// =============================================================================
// Gruppen für Editor › Änderungen (Wahl Pascal 13.12.2026, Mockup 09/02 „Baum und Vergleich“).
// Bei Tausenden Änderungen (ganze Ligen umgeschrieben) braucht der Baum Zwischenstufen:
// Kaderspieler › Land › Liga › Verein › Spieler, Starspieler › Land › Spieler.
// Außerdem: Startvereine stehen in „Vereine“ und gespiegelt in den Weltdaten (clubMirror.ts) –
// der Spiegel zählt nur einmal (`isMirrorEcho`).
// =============================================================================
import type { Dataset } from '../data/dataset/schema';
import { builtinWorldData } from '../data/world';
import { CAREER_END, type LegendDef } from '../data/legends';
import { clubRef } from './clubRef';
import { legendCountry } from './sections/legendBits';
import type { Path } from './search';

/** Name, wie die Liste ihn zeigt (Spitzname zuerst). */
const legendName = (l: LegendDef) => (l.nickname || `${l.firstName} ${l.lastName}`.trim() || l.id);

/** Aktueller Verein eines Kaderspielers: fester Verein oder jüngste bekannte Station der Laufbahn
 *  („?“ = unbekannt und Karriereende überspringen). */
function lastClub(ds: Dataset, l: LegendDef) {
  if (l.club && clubRef(ds, l.club)) return clubRef(ds, l.club);
  const st = l.career ?? [];
  for (let i = st.length - 1; i >= 0; i--) {
    const id = st[i].club;
    if (!id || id === CAREER_END || id === '?') continue;
    const r = clubRef(ds, id);
    if (r) return r;
  }
  return undefined;
}

/** Spielklasse eines Vereins der Weltdaten in der jüngsten Saison (1. / 2. Liga), sonst leer. */
function leagueOf(ds: Dataset, cache: Map<string, Map<string, string>>, cc: string, id: string): string {
  let m = cache.get(cc);
  if (!m) {
    m = new Map();
    const w = ds.worldData?.[cc] ?? builtinWorldData()[cc];
    const ys = Object.keys(w?.seasons ?? {}).map(Number).sort((a, b) => b - a);
    const s = ys.length ? w!.seasons[String(ys[0])] : undefined;
    for (const x of s?.t1 ?? []) m.set(x, '1. Liga');
    for (const x of [...(s?.t2 ?? []), ...(s?.t2b ?? [])]) if (!m.has(x)) m.set(x, '2. Liga');
    cache.set(cc, m);
  }
  return m.get(id) ?? '';
}

/** Kennung des Landes in den Weltdaten zu einer Vereins-ID (aus der Zuordnung der Weltdaten). */
function worldCc(ds: Dataset, index: Map<string, string>, id: string): string {
  if (!index.size) {
    const world = { ...builtinWorldData(), ...(ds.worldData ?? {}) };
    for (const [cc, w] of Object.entries(world)) for (const c of w?.clubs ?? []) if (!index.has(c.id)) index.set(c.id, cc);
  }
  return index.get(id) ?? '';
}

/** Baut die Gruppenschritte vor dem Eintrag. Liefert null, wenn der Pfad nicht gruppiert wird. */
export function makeGrouper(ds: Dataset): (path: Path, parts: string[]) => string[] | null {
  const leagues = new Map<string, Map<string, string>>();
  const ccIndex = new Map<string, string>();
  return (path, parts) => {
    if (path[0] !== 'legendsV2' || typeof path[1] !== 'number') return null;
    const l = ds.legendsV2?.[path[1]];
    if (!l) return null;
    const rest = parts.slice(2); // ohne „Starspieler › Name“
    const nat = legendCountry(l.country) || '(ohne Land)';
    if (!l.squad) return [nat, legendName(l), ...rest];
    const ref = lastClub(ds, l);
    if (!ref) return [nat, '(ohne Verein)', legendName(l), ...rest];
    const league = ref.league || leagueOf(ds, leagues, worldCc(ds, ccIndex, ref.id), ref.id) || '';
    return [ref.country || nat, ...(league ? [league] : []), ref.name, legendName(l), ...rest];
  };
}

const MIRRORED = new Set(['name', 'short', 'shortName', 'city', 'colors', 'primary', 'secondary', 'rename']);

/** IDs der Startvereine (Deutschland/DDR), die selbst geändert sind. */
export function changedStartIds(ds: Dataset, paths: Path[]): Set<string> {
  const out = new Set<string>();
  for (const p of paths) {
    if (p[0] !== 'clubs' || typeof p[2] !== 'number') continue;
    const list = (ds.clubs as unknown as Record<string, { id: string }[]>)[String(p[1])];
    const id = list?.[p[2]]?.id;
    if (id) out.add(id);
  }
  return out;
}

/** Änderung in den Weltdaten, die nur der Spiegel eines geänderten Startvereins ist. */
export function isMirrorEcho(ds: Dataset, start: Set<string>, path: Path): boolean {
  if (path[0] !== 'worldData' || path[2] !== 'clubs' || typeof path[3] !== 'number') return false;
  const id = ds.worldData?.[String(path[1])]?.clubs?.[path[3]]?.id;
  return !!id && start.has(id) && (path.length === 4 || MIRRORED.has(String(path[4])));
}
