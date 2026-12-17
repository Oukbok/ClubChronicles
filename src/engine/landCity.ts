// =============================================================================
// GELÄNDE — DIE STADT ENTWICKELT SICH (Wunsch Pascal 17.12.2026: „Die Stadt
// entwickelt sich bitte auch weiter“). Grundstücke, die nicht dem Verein gehören,
// wandeln sich über die Jahrzehnte: Brachland wird bebaut, Kleingärten weichen
// Wohnhäusern, alte Betriebe schließen (Strukturwandel) und auf ihrem Gelände
// entstehen Wohnungen oder neues Gewerbe, in der Innenstadt werden Häuser zu
// Wohnblöcken. Wald bleibt Wald.
//
// Fest je Verein und Lage (aus der Vereins-ID), nichts Zufälliges zur Laufzeit.
// Jede Änderung hat drei Termine: Ankündigung (1. März des Vorjahres), Baubeginn
// (1. September des Vorjahres) und Fertigstellung (1. Juli). Zwischen Ankündigung
// und Baubeginn kann der Verein das Grundstück noch zum alten Preis kaufen; dann
// fällt der Bau der Stadt aus. Während der Bauzeit ist es nicht zu haben.
//
// Eigene Grundstücke behalten die Art, mit der sie gekauft wurden (`LandHolding.kind`),
// zurückgegebene werden Brachland (game/landGame.ts `landMapFor`).
// =============================================================================
import type { GroundsLocation } from '../types/grounds';
import { LandKind, LandPlot, landMapOf } from './landMap';

export interface CityChange { plot: string; from: LandKind; to: LandKind; year: number }
/** Termine einer Änderung, die im Jahr `year` fertig wird. */
export const cityDates = (year: number) => ({ announce: `${year - 1}-03-01`, start: `${year - 1}-09-01`, done: `${year}-07-01` });

/** Grundstück zu einem Tag: Art wie heute, dazu eine angekündigte oder laufende Änderung der Stadt. */
export interface CityPlot extends LandPlot {
  /** Angekündigt, Bau noch nicht begonnen (noch zu kaufen). */
  plan?: CityChange;
  /** Die Stadt baut gerade (nicht zu kaufen). */
  works?: CityChange & { progress: number };
  /** Jahr, in dem die heutige Bebauung fertig wurde (nur nach einer Änderung der Stadt; für das 3D-Bild). */
  builtYear?: number;
}

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
const rnd = (s: string) => hash(s) / 4294967296;
function pick(mix: [LandKind, number][], r: number): LandKind {
  let t = r * mix.reduce((a, m) => a + m[1], 0);
  for (const [k, w] of mix) { if (t < w) return k; t -= w; }
  return mix[mix.length - 1][0];
}

/** Was auf Brachland entsteht, je Lage. */
const ON_WASTE: Record<GroundsLocation, [LandKind, number][]> = {
  innenstadt: [['wohnblock', 50], ['gewerbe', 30], ['haeuser', 20]],
  stadtteil: [['haeuser', 45], ['gewerbe', 35], ['wohnblock', 20]],
  stadtrand: [['haeuser', 55], ['gewerbe', 45]],
};
/** Was nach einem geschlossenen Betrieb entsteht. */
const AFTER_TRADE: Record<GroundsLocation, [LandKind, number][]> = {
  innenstadt: [['wohnblock', 55], ['gewerbe', 25], ['haeuser', 20]],
  stadtteil: [['wohnblock', 35], ['haeuser', 35], ['gewerbe', 30]],
  stadtrand: [['haeuser', 45], ['gewerbe', 55]],
};

const cache = new Map<string, CityChange[]>();
export function clearCityCache(): void { cache.clear(); }

/**
 * Alle Änderungen der Stadt für einen Verein, nach Jahr sortiert. Ausgenommen:
 * Wald und das günstige Einstiegs-Brachland im Süden (es bleibt der erste Kauf).
 */
export function cityChanges(clubId: string, location: GroundsLocation): CityChange[] {
  const ck = `${clubId}|${location}`;
  const hit = cache.get(ck);
  if (hit) return hit;
  const base = landMapOf(clubId, location), out: CityChange[] = [];
  const entry = hash(`entry:${clubId}`) % 2 ? 's1b' : 's1c';
  for (const p of base) {
    if (p.kind === 'wald' || p.id === entry) continue;
    const r = (i: number) => rnd(`city:${clubId}:${p.id}:${i}`);
    const add = (to: LandKind, year: number, from: LandKind) => out.push({ plot: p.id, from, to, year });
    if (p.kind === 'brache') {
      if (r(1) < 0.7) add(pick(ON_WASTE[location], r(2)), 1978 + Math.floor(r(3) * 45), 'brache');
    } else if (p.kind === 'garten') {
      if (r(1) < 0.35) add(location === 'innenstadt' ? 'wohnblock' : 'haeuser', 1984 + Math.floor(r(3) * 47), 'garten');
    } else if (p.kind === 'gewerbe') {
      if (r(1) < 0.45) {
        const y = 1980 + Math.floor(r(3) * 27);
        add('brache', y, 'gewerbe');
        if (r(4) < 0.75) add(pick(AFTER_TRADE[location], r(5)), y + 4 + Math.floor(r(6) * 12), 'brache');
      }
    } else if (p.kind === 'haeuser') {
      if (r(1) < (location === 'innenstadt' ? 0.3 : location === 'stadtteil' ? 0.12 : 0)) add('wohnblock', 1988 + Math.floor(r(3) * 48), 'haeuser');
    }
  }
  out.sort((a, b) => a.year - b.year || a.plot.localeCompare(b.plot));
  cache.set(ck, out);
  return out;
}

/** Karte der Stadt an einem Tag (ISO): Arten nach allen fertigen Änderungen, dazu Ankündigung bzw. Baustelle. */
export function cityMapAt(clubId: string, location: GroundsLocation, today: string): CityPlot[] {
  const changes = cityChanges(clubId, location);
  return landMapOf(clubId, location).map((p) => {
    const q: CityPlot = { ...p };
    for (const c of changes) {
      if (c.plot !== p.id) continue;
      const d = cityDates(c.year);
      if (d.done <= today) { q.kind = c.to; q.builtYear = c.to === 'brache' ? undefined : c.year; continue; }
      if (d.start <= today) q.works = { ...c, progress: Math.min(1, (Date.parse(today) - Date.parse(d.start)) / (Date.parse(d.done) - Date.parse(d.start))) };
      else if (d.announce <= today) q.plan = c;
      break;
    }
    // Ein Wohnblock steht nur mit Zustimmung der Stadt zum Verkauf (wie auf der Grundkarte)
    if (q.kind === 'wohnblock') q.saleYear = null;
    return q;
  });
}

/** Änderungen, deren Ankündigung oder Fertigstellung in (`from`, `to`] fällt (für das Newscenter). */
export function cityNews(clubId: string, location: GroundsLocation, from: string, to: string): { change: CityChange; what: 'announce' | 'done' }[] {
  const out: { change: CityChange; what: 'announce' | 'done' }[] = [];
  for (const c of cityChanges(clubId, location)) {
    const d = cityDates(c.year);
    if (d.announce > from && d.announce <= to) out.push({ change: c, what: 'announce' });
    if (d.done > from && d.done <= to) out.push({ change: c, what: 'done' });
  }
  return out;
}
