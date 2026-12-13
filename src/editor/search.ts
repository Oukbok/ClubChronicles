// =============================================================================
// GLOBALE SUCHE + PFAD → BEREICH (Wunsch Pascal: QoL für Modder)
// Durchsucht alle Texte und IDs des Datensatzes; `targetFor` übersetzt einen
// Pfad im Datensatz in Bereich + Sprungziel (auch für „Änderungen“).
// =============================================================================
import { Dataset } from '../data/dataset/schema';
import { rowKey, Sec, Target } from './nav';
import { compDef } from '../data/competitions/registry';

export type Path = (string | number)[];

export interface Hit { sec: Sec; target: Target; path: Path; value: string; label: string }

const TOP: Record<string, Sec> = {
  meta: 'general', clubs: 'clubs', crests: 'clubs', kits: 'clubs', crestEras: 'clubs', europe: 'europe', timeline: 'timeline',
  leagues: 'leagues', facilities: 'facilities', staff: 'staff', marketing: 'marketing', names: 'names', legendsV2: 'legends', legends: 'legends', backstory: 'legends', formationEras: 'formations', playerPhotos: 'photos',
  worldData: 'world', amateurPools: 'pool', poolTowns: 'pool', economy: 'economy', history: 'history', competitions: 'competitions', leagueTiers: 'leagues', leagueSizes: 'leagues',
};

/** Wert am Pfad (Zahlen = Listenindex). */
export function at(root: unknown, path: Path): unknown {
  let cur: unknown = root;
  for (const k of path) { if (cur == null || typeof cur !== 'object') return undefined; cur = (cur as Record<string, unknown>)[k as string]; }
  return cur;
}

/** Bereich und Sprungziel zu einem Pfad im Datensatz. */
export function targetFor(ds: Dataset, path: Path, text?: string): { sec: Sec; target: Target } {
  const [top, a, b, c] = path;
  let sec = TOP[String(top)] ?? 'general';
  const t: Target = { text };
  // Letztes Listenelement mit Schlüssel auf dem Pfad = Zeile.
  for (let i = 1; i <= path.length; i++) {
    if (typeof path[i - 1] === 'number') { const k = rowKey(at(ds, path.slice(0, i))); if (k) t.id = k; }
  }
  if (top === 'crests' || top === 'kits' || top === 'crestEras') t.id = String(a);
  if (top === 'clubs') {
    t.tab = String(a);
    if (a === 'ddrOberliga' || a === 'ddrLiga') t.cc = 'gdr';
  }
  if (top === 'worldData') {
    t.cc = String(a);
    if (b === 'clubs') { sec = 'clubs'; t.tab = 'all'; }
    else if (b === 'seasons') { t.tab = 'seasons'; t.year = Number(c); }
  }
  if (top === 'amateurPools') { t.cc = String(a); const town = at(ds, ['amateurPools', a, b, 'town']); if (typeof town === 'string') t.id = town; }
  if (top === 'leagueTiers' || top === 'leagueSizes') t.cc = String(a);
  if (top === 'europe') {
    if (a === 'firstSeasonGerman') t.id = 'Deutschland';
    else if (a === 'countries' && typeof b === 'number') t.id = (at(ds, ['europe', 'countries', b, 'name']) as string) ?? t.id;
    else if (a === 'trends' || a === 'levels') t.id = String(b);
    else if (a === 'exclusions' && typeof b === 'number') t.id = (at(ds, ['europe', 'exclusions', b, 'country']) as string) ?? t.id;
    else if (a === 'splits' && typeof b === 'number') t.id = (at(ds, ['europe', 'splits', b, 'from']) as string) ?? t.id;
  }
  if (top === 'competitions') {
    t.id = String(a);
    const from = at(ds, ['competitions', a, b, 'from']);
    if (typeof b === 'number' && typeof from === 'number') t.year = from;
  }
  // Kaderspieler der echten Kader haben einen eigenen Bereich.
  if (top === 'legendsV2' && typeof a === 'number' && ds.legendsV2?.[a]?.squad) sec = 'squadPlayers';
  if (top === 'names') t.tab = a === 'mix' ? 'mix' : a === 'blocked' ? 'blocked' : 'origins';
  return { sec, target: t };
}

const WORDS: Record<string, string> = {
  clubs: 'Vereine', tier1: '1. Liga 1975', secondNord: '2. Liga Nord 1975', secondSued: '2. Liga Süd 1975', ddrOberliga: 'DDR-Oberliga 1975', ddrLiga: 'DDR-Liga 1975',
  worldData: 'Weltdaten', seasons: 'Saisons', europe: 'Europa', countries: 'Länder', timeline: 'Chronik', leagues: 'Ligasystem', reforms: 'Reformen',
  facilities: 'Einrichtungen', staff: 'Mitarbeiter', marketing: 'Marketing', names: 'Namen', origins: 'Herkünfte', legendsV2: 'Starspieler', playerPhotos: 'Spielerbilder & Fotos', photos: 'Fotos', portrait: 'Spielerbild', pose: 'Art', legendId: 'Legenden-ID', born: 'Geburtsjahr',
  amateurPools: 'Amateur-Pool', poolTowns: 'Amateur-Pool', region: 'Region', competitions: 'Wettbewerbe', trophy: 'Trophäe', trophyImg: 'Trophäenbild', slots: 'Startplätze', legs: 'Hin/Rück', stageNames: 'Rundennamen', from: 'von', to: 'bis', held: 'ausgetragen', economy: 'Wirtschaft', history: 'Zeitabschnitte', crests: 'Wappen', crestEras: 'Spätere Wappen', kits: 'Trikots',
  name: 'Name', shortName: 'Kürzel', short: 'Kürzel', city: 'Stadt', primary: 'Farbe 1', secondary: 'Farbe 2', colors: 'Farben', strength: 'Stärke',
  reputation: 'Ansehen', capacity: 'Plätze', stadium: 'Stadion', founded: 'Gegründet', title: 'Titel', year: 'Jahr', season: 'Saison',
  firstName: 'Vorname', lastName: 'Nachname', nickname: 'Spitzname', potential: 'Potenzial', first: 'Vornamen', last: 'Nachnamen', town: 'Stadt', group: 'Region',
  pos: 'Position', pos2: 'Weitere Positionen', foot: 'Fuß', height: 'Größe', stars: 'Sterne', birth: 'Geburtsdatum', country: 'Land', club: 'Verein', career: 'Laufbahn', since: 'Im Verein seit', parade: 'Paradewerte',
};

/** Lesbare Beschriftung eines Pfads („Vereine › frankfurt-rot › Name“). */
export function pathLabel(ds: Dataset, path: Path): string {
  const parts: string[] = [];
  for (let i = 0; i < path.length; i++) {
    const k = path[i];
    if (path[0] === 'competitions' && i === 1) { const d = compDef(String(k)); parts.push(d ? `${d.label}${d.sub ? ` (${d.sub})` : ''}` : String(k)); continue; }
    if (path[0] === 'competitions' && typeof k === 'number') {
      const o = at(ds, path.slice(0, i + 1)) as { from?: number; to?: number } | undefined;
      if (o?.from != null) { parts.push(`${o.from}–${o.to != null && o.to < 9999 ? o.to : 'offen'}`); continue; }
    }
    if (typeof k === 'number') {
      const o = at(ds, path.slice(0, i + 1)) as Record<string, unknown> | undefined;
      const nm = o && typeof o === 'object' ? (o.name ?? o.title ?? (o.firstName ? `${o.firstName} ${o.lastName ?? ''}` : undefined)) : undefined;
      parts.push(String(nm ?? rowKey(o) ?? `#${k + 1}`));
    } else parts.push(WORDS[k] ?? k);
  }
  return parts.join(' › ');
}

function seasonsText(ys: number[]): string {
  const u = [...new Set(ys)].sort((a, b) => a - b);
  return u.length > 4 ? `${u.length} Saisons (${u[0]}–${u[u.length - 1]})` : `Saison ${u.join(', ')}`;
}

/** Volltextsuche über den Datensatz (Groß-/Kleinschreibung egal, Bilder übersprungen). */
export function searchDataset(ds: Dataset, query: string, limit = 120): { hits: Hit[]; more: boolean } {
  const q = query.trim().toLowerCase();
  const hits: Hit[] = [];
  if (q.length < 2) return { hits, more: false };
  let more = false;
  const walk = (v: unknown, path: Path) => {
    if (hits.length >= limit) { more = true; return; }
    if (typeof v === 'string') {
      if (v.startsWith('data:')) return;
      if (v.toLowerCase().includes(q)) push(path, v);
      return;
    }
    if (typeof v === 'number') { if (String(v) === q) push(path, String(v)); return; }
    if (!v || typeof v !== 'object') return;
    if (Array.isArray(v)) { v.forEach((x, i) => walk(x, [...path, i])); return; }
    for (const [k, x] of Object.entries(v)) {
      // Schlüssel von Wappen/Trikots sind Vereins-IDs.
      if (path.length === 1 && ['crests', 'kits', 'crestEras'].includes(String(path[0])) && k.toLowerCase().includes(q)) push([...path, k], k);
      walk(x, [...path, k]);
    }
  };
  // Ligalisten je Saison: ein Treffer je Land und Wert (statt einer Zeile je Saison).
  const seasonHits = new Map<string, Hit & { years: number[] }>();
  const push = (path: Path, value: string) => {
    if (path[0] === 'worldData' && path[2] === 'seasons') {
      const k = `${path[1]}|${value}`;
      const y = Number(path[3]);
      const prev = seasonHits.get(k);
      if (prev) { prev.years.push(y); prev.label = `Ligen je Saison › ${path[1]} › ${seasonsText(prev.years)}`; return; }
      if (hits.length >= limit) { more = true; return; }
      const { sec, target } = targetFor(ds, path, value);
      const h = { sec, target, path, value, label: `Ligen je Saison › ${path[1]} › ${y}`, years: [y] };
      seasonHits.set(k, h);
      hits.push(h);
      return;
    }
    if (hits.length >= limit) { more = true; return; }
    const { sec, target } = targetFor(ds, path, value);
    hits.push({ sec, target, path, value, label: pathLabel(ds, path) });
  };
  // Starspieler zuletzt: tausende Laufbahnen verweisen auf Vereins-IDs und würden die Trefferliste sonst füllen,
  // bevor der Verein selbst gefunden ist.
  const keys = Object.keys(ds).filter((k) => k !== 'format' && k !== 'version' && k !== 'legends');
  for (const k of [...keys.filter((k) => k !== 'legendsV2'), ...keys.filter((k) => k === 'legendsV2')]) walk((ds as unknown as Record<string, unknown>)[k], [k]);
  // Genaue Treffer zuerst, eine gleichlautende ID (Verein selbst) vor Verweisen darauf (z. B. Laufbahnen).
  const rank = (h: Hit) => (h.value.toLowerCase() !== q ? 2 : h.path[h.path.length - 1] === 'id' ? 0 : 1);
  hits.sort((a, b) => rank(a) - rank(b));
  return { hits, more };
}
