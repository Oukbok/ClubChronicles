// =============================================================================
// GELÄNDE — EINE FLÄCHENRECHNUNG (Neuplanung 14.12.2026, Wunsch Pascal: „Plane
// die Gebäude um das Stadion von Grund auf neu“). Vorher gab es zwei Rechnungen
// nebeneinander: die abstrakte Zahl `grounds.area` und die sichtbaren Parzellen
// der Grundstücke. Ein freies Grundstück konnte deshalb „keine Fläche frei“ melden.
//
// Jetzt gilt für den Verein des Spielers genau eine Rechnung mit zwei Orten:
//   • Stadiongrundstück (Vorplatz): `LandState.home` Parzellen. Hier stehen die
//     Anlagen rund ums Stadion (Parkplätze, Vereinsheim, Museum, Fan-Zone …),
//     solange Platz ist.
//   • Eigene Grundstücke der Nachbarschaft: jede Parzelle gehört sichtbar zu
//     einem Gebäude (`LandState.sites`) oder ist frei.
// Jedes Gebäude steht ganz an einem Ort. Trainingszentrum, Nachwuchs, Medizin
// und Reha stehen immer auf Grundstücken. Alles andere steht auf dem Vorplatz,
// außer der Spieler wählt ein Grundstück oder der Vorplatz ist voll: dann wird
// auf einem Grundstück gebaut. `grounds.area` wird nur noch abgeleitet
// (Vorplatz + bebaubare Grundstücke) und bleibt für KI-Vereine die alte Zahl.
// Regeln ohne Zugriff auf den Spielablauf. Test: tests/land-test.ts.
// =============================================================================
import type { Club, FacilityKey } from '../types';
import { FACILITY_BY_KEY } from './infrastructure';
import type { ClubGrounds } from '../types/grounds';
import { GROUNDS_BY_KEY, GROUNDS_MODULES, INFRA_AREA } from '../data/groundsCatalog';
import { LAND_BY_ID, LandSide, LandState, PlotStatus, SIDE_NAME, placeOptions, placeSite, releaseSite, siteParcels, statusOf, usedOn } from './landMap';

/** Einrichtungen, die immer auf einem Grundstück stehen, mit bevorzugter Seite. */
export const CAMPUS: { key: string; prefer?: LandSide }[] = [
  { key: 'trainingCenter', prefer: 'west' }, { key: 'youthAcademy', prefer: 'west' }, { key: 'nlz', prefer: 'west' }, { key: 'performanceCenter', prefer: 'west' },
  { key: 'medical', prefer: 'east' }, { key: 'rehaCenter', prefer: 'east' },
];
const CAMPUS_SIDE = Object.fromEntries(CAMPUS.map((c) => [c.key, c.prefer])) as Record<string, LandSide | undefined>;
/** Steht nur auf eigenen Grundstücken: Einrichtungen des Campus und das Vereinsviertel (`GroundsModuleDef.plot`). */
export const isCampus = (key: string) => key in CAMPUS_SIDE || !!GROUNDS_BY_KEY[key as keyof typeof GROUNDS_BY_KEY]?.plot;
/** „Heute“ für die Regeln der Karte: jede laufende Räumung zählt als nicht fertig (fertige trägt `landDaily` täglich aus). */
const NOW = '';

const infraLevel = (club: Club, key: string) => Math.max(0, Math.min(5, Math.round((club.infrastructure as unknown as Record<string, number>)[key] ?? 1)));
const moduleArea = (key: string, level: number) => GROUNDS_BY_KEY[key as keyof typeof GROUNDS_BY_KEY]?.levels[level - 1]?.area ?? 0;

export interface Consumer { key: string; kind: 'facility' | 'module'; /** Parzellen heute (laufende Bauvorhaben zählen schon mit). */ need: number }

/** Alles, was Fläche braucht, mit dem heutigen Bedarf. */
export function consumers(club: Club, gr: ClubGrounds): Consumer[] {
  const out: Consumer[] = [];
  for (const [key, arr] of Object.entries(INFRA_AREA)) out.push({ key, kind: 'facility', need: arr[infraLevel(club, key)] ?? 0 });
  for (const m of GROUNDS_MODULES) {
    const cur = moduleArea(m.key, gr.modules[m.key]?.level ?? 0);
    const proj = gr.projects.find((p) => p.module === m.key);
    out.push({ key: m.key, kind: 'module', need: Math.max(cur, proj ? moduleArea(m.key, proj.targetLevel) : 0) });
  }
  return out;
}
export const needOf = (club: Club, gr: ClubGrounds, key: string) => consumers(club, gr).find((c) => c.key === key)?.need ?? 0;

const readyLots = (st: LandState) => Object.keys(st.plots).filter((id) => LAND_BY_ID[id] && ['ready', 'built'].includes(statusOf(st, id, NOW)));

export interface LandSummary {
  /** Stadiongrundstück: Parzellen gesamt und belegt. */
  home: number; homeUsed: number;
  /** Bebaubare eigene Grundstücke: Parzellen gesamt und belegt. */
  lots: number; lotsUsed: number;
  /** Bedarf von Gebäuden, die noch keinen Platz haben (Einrichtung gewachsen, Land fehlt). */
  waiting: number;
  free: number;
}

/** Stand der Flächen. Ohne umgestellte Karte (KI, alter Stand) zählt alles zum Stadiongrundstück. */
export function landSummary(club: Club, gr: ClubGrounds): LandSummary {
  const st = gr.land, cons = consumers(club, gr);
  if (st?.home == null) { const used = cons.reduce((a, c) => a + c.need, 0); return { home: gr.area, homeUsed: used, lots: 0, lotsUsed: 0, waiting: 0, free: Math.max(0, gr.area - used) }; }
  let homeUsed = 0, waiting = 0;
  for (const c of cons) {
    const have = siteParcels(st, c.key);
    if (have > 0 || isCampus(c.key)) waiting += Math.max(0, c.need - have);
    else homeUsed += c.need;
  }
  const ids = readyLots(st);
  const lots = ids.reduce((a, id) => a + LAND_BY_ID[id].size, 0), lotsUsed = ids.reduce((a, id) => a + usedOn(st, id), 0);
  return { home: st.home, homeUsed, lots, lotsUsed, waiting, free: Math.max(0, st.home - homeUsed) + (lots - lotsUsed) };
}

/**
 * Einmalige Umstellung auf die eine Rechnung: Das Stadiongrundstück bekommt die
 * bisherige Fläche ohne die gekauften Grundstücke und ohne das, was schon auf
 * zugeteilten Grundstücken steht. Niemand verliert etwas: freie Parzellen
 * zugeteilter Grundstücke kommen als nutzbare Fläche dazu.
 */
function convert(club: Club, gr: ClubGrounds, st: LandState) {
  let bought = 0, onFixed = 0;
  for (const [id, h] of Object.entries(st.plots)) {
    if (!LAND_BY_ID[id]) continue;
    if (h.fixed) onFixed += usedOn(st, id);
    else if (h.counted) bought += LAND_BY_ID[id].size;
  }
  st.home = 0;
  const homeUsed = landSummary(club, gr).homeUsed;
  st.home = Math.max(homeUsed, gr.area - bought - onFixed);
}

/**
 * Gebäude und Flächen auf Stand bringen (idempotent): Einrichtungen auf Grundstücken
 * wachsen oder schrumpfen mit ihrer Stufe, abgerissene geben ihre Parzellen frei,
 * `grounds.area` folgt der Summe. Wächst etwas ohne Platz (Ausbau an anderer
 * Stelle im Spiel), wartet der Mehrbedarf (`LandSummary.waiting`).
 */
export function syncSites(club: Club, gr: ClubGrounds): void {
  const st = gr.land;
  if (!st?.granted) return;
  if (st.home == null) convert(club, gr, st);
  for (const key of Object.keys(st.sites)) if (!Object.keys(st.sites[key]).every((id) => st.plots[id])) {
    for (const id of Object.keys(st.sites[key])) if (!st.plots[id]) delete st.sites[key][id];
    if (!Object.keys(st.sites[key]).length) delete st.sites[key];
  }
  const cons = consumers(club, gr).sort((a, b) => Number(isCampus(b.key)) - Number(isCampus(a.key)) || b.need - a.need);
  for (const c of cons) {
    const have = siteParcels(st, c.key);
    if (have > c.need) releaseSite(st, c.key, c.need);
    else if (c.need > have && (have > 0 || isCampus(c.key))) {
      const from = Object.keys(st.sites[c.key] ?? {});
      const opt = placeOptions(st, c.need - have, NOW, { from: from.length ? from : undefined, prefer: CAMPUS_SIDE[c.key] })[0];
      if (opt) placeSite(st, c.key, opt.use);
    }
  }
  gr.area = st.home! + readyLots(st).reduce((a, id) => a + LAND_BY_ID[id].size, 0);
}

export interface Room { ok: boolean; /** Wo gebaut wird: Stadiongrundstück oder Grundstück → Parzellen. */ home?: boolean; use?: Record<string, number>; reason?: string }

/**
 * Passt das Gebäude mit `need` Parzellen (Stand nach dem Bau)? `lot` = vom Spieler
 * gewähltes Grundstück. Reihenfolge: steht es schon auf Grundstücken, wächst es
 * dort oder daneben; ein gewähltes Grundstück gilt; sonst Vorplatz, und wenn der
 * voll ist, das am besten passende eigene Grundstück.
 */
export function roomFor(club: Club, gr: ClubGrounds, key: string, need: number, lot?: string | null): Room {
  const st = gr.land;
  const cur = needOf(club, gr, key);
  if (st?.home == null) {
    const used = consumers(club, gr).reduce((a, c) => a + c.need, 0);
    return used - cur + need <= gr.area ? { ok: true, home: true } : { ok: false, reason: 'Keine Fläche frei – Grundstück kaufen oder etwas abreißen' };
  }
  const have = siteParcels(st, key);
  const onLots = (n: number, from?: string[]) => placeOptions(st, n, NOW, { from, prefer: CAMPUS_SIDE[key] })[0];
  const parcels = (n: number) => `${n} ${n === 1 ? 'freie Parzelle' : 'zusammenhängende freie Parzellen'}`;
  if (have > 0) {
    if (need <= have) return { ok: true, use: {} };
    const opt = onLots(need - have, Object.keys(st.sites[key]));
    return opt ? { ok: true, use: opt.use } : { ok: false, reason: `Neben dem Gebäude fehlt Platz: Es braucht ${parcels(need - have)} auf seinem oder einem angrenzenden eigenen Grundstück.` };
  }
  if (need <= 0) return { ok: true, home: true };
  if (lot) {
    const opt = onLots(need, [lot]);
    return opt ? { ok: true, use: opt.use } : { ok: false, reason: `Das gewählte Grundstück reicht nicht: Es braucht ${parcels(need)}, auch mit den angrenzenden eigenen Grundstücken.` };
  }
  const sum = landSummary(club, gr);
  if (!isCampus(key) && sum.homeUsed - cur + need <= sum.home) return { ok: true, home: true };
  const opt = onLots(need);
  if (opt) return { ok: true, use: opt.use };
  return { ok: false, reason: isCampus(key)
    ? `Kein eigenes Grundstück hat ${parcels(need)}. Kaufe ein Grundstück in der Nachbarschaft.`
    : `Der Vorplatz ist voll und kein eigenes Grundstück hat ${parcels(need)}. Kaufe ein Grundstück in der Nachbarschaft oder reiße etwas ab.` };
}

/** Ergebnis von `roomFor` eintragen (nach dem Start des Baus). */
export function settle(club: Club, gr: ClubGrounds, key: string, room: Room): void {
  if (gr.land && room.ok && room.use && Object.keys(room.use).length) placeSite(gr.land, key, room.use);
  syncSites(club, gr);
}

/** Vom Spieler gewähltes Grundstück für den nächsten Bau (Fenster des Grundstücks → „Hier bauen“). Kein Spielstandfeld. */
let chosenLot: string | null = null;
export const chooseLot = (id: string | null) => { chosenLot = id; };
export const chosen = () => chosenLot;

/** Wo ein Gebäude steht, als Text („Vorplatz“, „Grundstück West“). */
export function placeName(gr: ClubGrounds, key: string): string {
  const ids = Object.keys(gr.land?.sites[key] ?? {});
  if (!ids.length) return isCampus(key) ? 'noch kein Platz' : 'Vorplatz des Stadions';
  const sides = [...new Set(ids.map((id) => SIDE_NAME[LAND_BY_ID[id].side]))];
  return `${ids.length > 1 ? 'Grundstücke' : 'Grundstück'} ${sides.join(' und ')}`;
}
/** Text zu einem geplanten Standort. */
export function roomName(room: Room): string {
  if (!room.ok) return '';
  if (room.home) return 'Vorplatz des Stadions';
  const ids = Object.keys(room.use ?? {});
  if (!ids.length) return 'am bisherigen Standort';
  return `Grundstück ${[...new Set(ids.map((id) => SIDE_NAME[LAND_BY_ID[id].side]))].join(' und ')}`;
}

/** Namen der Gebäude auf einem Grundstück (Schlüssel aus `sites`). */
export function siteKeysOn(st: LandState, id: string): string[] {
  return Object.entries(st.sites).filter(([, s]) => s[id] > 0).map(([k]) => k);
}

/** Anzeigename eines Gebäudes (Einrichtung oder Anlage, auf seiner heutigen Stufe). */
export function buildingName(gr: ClubGrounds, key: string): string {
  const m = GROUNDS_BY_KEY[key as keyof typeof GROUNDS_BY_KEY];
  if (m) return m.levels[(gr.modules[m.key]?.level ?? 0) - 1]?.name ?? m.name;
  return (FACILITY_BY_KEY[key as FacilityKey]?.name ?? key).split(' / ')[0];
}
/**
 * Name eines Grundstücks (Wunsch Pascal 14.12.2026): Was dem Verein gehört und bebaut ist,
 * heißt nach dem, was darauf steht, nicht mehr „Wald“ oder „Wohnhäuser“.
 */
export function lotName(gr: ClubGrounds, id: string, kindName: string, state: PlotStatus): string {
  if (state === 'foreign') return kindName;
  if (state === 'clearing' || state === 'building') return 'Baustelle';
  if (state === 'rental') return `${kindName} (vermietet)`;
  if (state === 'wood') return 'Vereinswald';
  const keys = gr.land ? siteKeysOn(gr.land, id) : [];
  const side = SIDE_NAME[LAND_BY_ID[id].side];
  if (!keys.length) return `Bauland ${side}`;
  if (keys.length > 2) return `Vereinsgelände ${side}`;
  return keys.map((k) => buildingName(gr, k)).join(' und ');
}
