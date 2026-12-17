// =============================================================================
// GELÄNDE — Karte der Grundstücke rund um das Stadion (Plan „Ein Gelände für
// alles“, 12/2026, Etappe 1; Wunsch Pascal: Stadion und Vereinsgelände werden
// eine Welt, Bauplätze kommen aus der Nachbarschaft, auf einer Seite ein Wald,
// der gekauft und gerodet wird).
//
// Um das Stammgrundstück (Stadion + Vorplatz) liegen 28 Grundstücke: je Seite
// vier in der ersten Reihe an der Ringstraße und drei in der zweiten dahinter.
// Was dort steht (Wald, Brachland, Kleingärten, Wohnhäuser, Gewerbe, Wohnblock),
// ob und ab wann es zu kaufen ist, steht je Verein und Lage fest (aus der
// Vereins-ID, nichts Zufälliges zur Laufzeit).
//
// Diese Datei ist reine Regel ohne Spielstand-Zugriff: Karte, Nachbarschaft,
// Preise, Räumung, Belegung der Fläche durch Gebäude, Übernahme der alten
// Zwölf-Grundstücke-Karte (engine/groundsPlots.ts). Spielablauf und 3D folgen
// in den nächsten Etappen (docs/systems/land.md).
// =============================================================================
import type { GroundsLocation } from '../types/grounds';
import { LAND_PARCEL, LOCATIONS } from '../data/groundsCatalog';
import { mdScale } from './grounds';

/** Tiefe einer Grundstücksreihe in Metern: ein Trainingsplatz in Stadionmaß (105 m) passt mit der langen Seite hinein. */
export const ROW_DEPTH = 116;
export type LandSide = 'north' | 'east' | 'south' | 'west';
export type LandKind = 'wald' | 'brache' | 'garten' | 'haeuser' | 'gewerbe' | 'wohnblock';
/** Das Stammgrundstück als Nachbar der ersten Reihe. */
export const HOME = 'home';

export interface LandPlotDef {
  id: string;
  side: LandSide;
  row: 1 | 2;
  /** Größe in Parzellen (je rund 1.000 m²). */
  size: number;
  /** Lage entlang der Seite als Anteil der Seitenlänge (−1 … 1) und Abstand von der Ringstraße in Metern. */
  u0: number; u1: number; v0: number; v1: number;
  /** Angrenzende Grundstücke (und `home` für die erste Reihe). */
  next: string[];
}

export const LAND_SIDES: LandSide[] = ['north', 'east', 'south', 'west'];
export const SIDE_NAME: Record<LandSide, string> = { north: 'Nord', east: 'Ost', south: 'Süd', west: 'West' };
const ROW1 = [3, 4, 4, 3], ROW2 = [5, 6, 5];

function makePlots(): LandPlotDef[] {
  const out: LandPlotDef[] = [];
  for (const side of LAND_SIDES) {
    const s = side[0];
    const row = (sizes: number[], r: 1 | 2) => sizes.map((size, i) => ({
      id: `${s}${r}${'abcd'[i]}`, side, row: r, size, u0: -1 + (2 * i) / sizes.length, u1: -1 + (2 * (i + 1)) / sizes.length,
      v0: r === 1 ? 4 : ROW_DEPTH + 12, v1: r === 1 ? ROW_DEPTH + 4 : 2 * ROW_DEPTH + 12, next: [] as string[],
    }));
    const a = row(ROW1, 1), b = row(ROW2, 2);
    a.forEach((p, i) => { p.next.push(HOME); if (a[i - 1]) p.next.push(a[i - 1].id); if (a[i + 1]) p.next.push(a[i + 1].id); });
    b.forEach((p, i) => { if (b[i - 1]) p.next.push(b[i - 1].id); if (b[i + 1]) p.next.push(b[i + 1].id); });
    // erste und zweite Reihe grenzen aneinander, wo sie sich entlang der Seite überlappen
    for (const p of a) for (const q of b) if (Math.min(p.u1, q.u1) - Math.max(p.u0, q.u0) > 0.01) { p.next.push(q.id); q.next.push(p.id); }
    out.push(...a, ...b);
  }
  return out;
}
export const LAND_PLOTS: LandPlotDef[] = makePlots();
export const LAND_BY_ID: Record<string, LandPlotDef> = Object.fromEntries(LAND_PLOTS.map((p) => [p.id, p]));

export interface LandKindDef {
  name: string;
  /** Preisfaktor je Parzelle (Brachland = 1; enthält Entschädigung und Abriss). */
  factor: number;
  /** Dauer der Räumung in Tagen. */
  days: number;
  /** Anwohnerprotest 0–3 (wirkt später auf Genehmigung und Stimmung). */
  protest: number;
  desc: string;
  clear: string;
}
export const LAND_KINDS: Record<LandKind, LandKindDef> = {
  wald: { name: 'Wald', factor: 0.8, days: 45, protest: 1, desc: 'Ein Waldstück. Es kostet nichts, solange es steht; gerodet wird erst auf deinen Auftrag.', clear: 'Die Bäume werden gefällt, die Stämme abgefahren, der Boden eingeebnet.' },
  brache: { name: 'Brachland', factor: 1, days: 14, protest: 0, desc: 'Ungenutztes Land: Unkraut, Schutt, ein alter Schuppen. Niemand muss weichen.', clear: 'Der Schutt wird abgefahren, die Fläche planiert.' },
  garten: { name: 'Kleingärten', factor: 1.4, days: 30, protest: 1, desc: 'Eine Kleingartenkolonie. Die Pächter bekommen eine Entschädigung und Ersatzland.', clear: 'Die Lauben werden abgebaut, die Pächter entschädigt.' },
  haeuser: { name: 'Wohnhäuser', factor: 2.4, days: 120, protest: 2, desc: 'Wohnhäuser mit Gärten. Der Verein kauft die Häuser, entschädigt die Bewohner und lässt abreißen.', clear: 'Die Häuser werden gekauft und abgerissen, die Bewohner ziehen um.' },
  gewerbe: { name: 'Gewerbe', factor: 3, days: 180, protest: 0, desc: 'Werkstatt und Halle mit Hof. Der Betrieb verlangt Ablöse für Gebäude, Maschinen und den Umzug.', clear: 'Der Betrieb zieht um, Halle und Hof werden abgerissen.' },
  wohnblock: { name: 'Wohnblock', factor: 3.2, days: 240, protest: 3, desc: 'Ein Mietshaus mit vielen Wohnungen. Zu haben nur mit Zustimmung der Stadt und gegen Ersatzwohnungen.', clear: 'Die Mieter ziehen in Ersatzwohnungen, der Block wird abgerissen.' },
};
/** Rodung eines eigenen Waldstücks: Anteil am Kaufpreis (der Holzverkauf ist schon abgezogen). */
export const WOOD_CLEAR_SHARE = 0.15;
/** Aufpreis für ein Grundstück, das (noch) nicht zum Verkauf steht. */
export const PREMIUM = 1.5;
/** Erlös beim Verkauf eines leeren Grundstücks, Anteil am aktuellen Preis. */
export const SELL_SHARE = 0.7;

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

/** Mischung je Lage und Seite: [Art, Gewicht]. Die Westseite ist der Wald (in der Innenstadt nur die zweite Reihe: Stadtpark). */
type Mix = [LandKind, number][];
const MIX: Record<GroundsLocation, Record<LandSide, Mix>> = {
  innenstadt: {
    north: [['haeuser', 45], ['wohnblock', 45], ['gewerbe', 10]], east: [['gewerbe', 55], ['wohnblock', 25], ['haeuser', 20]],
    south: [['gewerbe', 40], ['brache', 30], ['garten', 30]], west: [['garten', 50], ['brache', 30], ['haeuser', 20]],
  },
  stadtteil: {
    north: [['haeuser', 70], ['wohnblock', 15], ['garten', 15]], east: [['gewerbe', 60], ['brache', 25], ['haeuser', 15]],
    south: [['garten', 45], ['brache', 40], ['gewerbe', 15]], west: [['wald', 85], ['brache', 15]],
  },
  stadtrand: {
    north: [['haeuser', 55], ['garten', 25], ['brache', 20]], east: [['brache', 60], ['gewerbe', 40]],
    south: [['brache', 60], ['garten', 40]], west: [['wald', 100]],
  },
};

export interface LandPlot extends LandPlotDef {
  kind: LandKind;
  /** Jahr, ab dem das Grundstück zum Verkauf steht (`null` = nur mit Zustimmung der Stadt: Wohnblock). */
  saleYear: number | null;
}

const cache = new Map<string, LandPlot[]>();
/** Zwischenspeicher leeren (Tests, neues Spiel). */
export function clearLandCache(): void { cache.clear(); }

/**
 * Karte eines Vereins. Fest aus Vereins-ID und Lage. Immer dabei: ein Stück
 * Brachland in der ersten Reihe im Süden (günstiger Einstieg) und Wald in der
 * zweiten Reihe im Westen. Etwa zwei Drittel stehen ab 1975 zum Verkauf, die
 * übrigen kommen zwischen 1981 und 2020 auf den Markt.
 */
export function landMapOf(clubId: string, location: GroundsLocation): LandPlot[] {
  const ck = `${clubId}|${location}`;
  const hit = cache.get(ck);
  if (hit) return hit;
  const out: LandPlot[] = LAND_PLOTS.map((p) => {
    const mix = MIX[location][p.side];
    let r = hash(`land:${clubId}:${p.id}`) % mix.reduce((a, m) => a + m[1], 0);
    let kind: LandKind = mix[0][0];
    for (const [k, w] of mix) { if (r < w) { kind = k; break; } r -= w; }
    if (p.side === 'west' && p.row === 2) kind = 'wald';
    const h = hash(`sale:${clubId}:${p.id}`) % 100;
    return { ...p, kind, saleYear: kind === 'wohnblock' ? null : h < 66 ? 1975 : 1981 + (hash(`when:${clubId}:${p.id}`) % 40) };
  });
  const entry = out.find((p) => p.id === (hash(`entry:${clubId}`) % 2 ? 's1b' : 's1c'))!;
  entry.kind = 'brache'; entry.saleYear = 1975;
  // Im Westen ist immer ein Stück der ersten Reihe sofort zu haben – der Weg zum Trainingsgelände
  const west = out.filter((p) => p.side === 'west' && p.row === 1);
  if (!west.some((p) => p.saleYear === 1975)) west[hash(`west:${clubId}`) % west.length].saleYear = 1975;
  cache.set(ck, out);
  return out;
}

// -----------------------------------------------------------------------------
// Besitz und Zustand
// -----------------------------------------------------------------------------
/** Ein eigenes Grundstück. */
export interface LandHolding {
  /** Kaufdatum (ISO, UTC). */
  since: string;
  /** Ende der laufenden Räumung oder Rodung (ISO). Fehlt: nichts läuft. */
  clearEnd?: string;
  /** Der Wald steht noch (nur Art `wald`): kein Bauland, bis gerodet ist. */
  wooded?: boolean;
  /** Die Fläche ist bereits zu `grounds.area` gezählt (game/landGame.ts). */
  counted?: boolean;
  /** Zugeteiltes Stammland für den Bestand an Gebäuden: gehört zur Grundfläche und ist nicht verkäuflich. */
  fixed?: boolean;
  /** Art beim Kauf (die Stadt entwickelt sich weiter, engine/landCity.ts). Fehlt (alte Stände): Art der Grundkarte. */
  kind?: LandKind;
  /** Mietobjekt (engine/landRent.ts): das Gebäude bleibt stehen bzw. wurde vom Verein gebaut und ist vermietet. */
  rent?: RentHolding;
  /** Ende des Baus eines eigenen Mietobjekts (ISO). Fehlt: nichts im Bau. */
  buildEnd?: string;
}
/** Vermietetes Grundstück. */
export interface RentHolding {
  /** Jahresmiete (netto) in Preisen von 1975; gezahlt wird sie × Verbraucherpreise des Jahres. */
  base: number;
  /** Eingesetztes Geld (Kaufpreis bzw. Baukosten, nominal). */
  cost: number;
  /** Bisher eingenommene Miete (nominal). */
  earned: number;
  /** Vom Verein gebaut: Jahr der Fertigstellung (für das 3D-Bild). */
  built?: number;
}
/** Besitz des Vereins: Grundstücke und wie viele Parzellen jedes Gebäude worauf belegt. */
export interface LandState {
  plots: Record<string, LandHolding>;
  /** Gebäude-Schlüssel → Grundstück → belegte Parzellen. */
  sites: Record<string, Record<string, number>>;
  /** Das Land für den Bestand an Gebäuden wurde einmal zugeteilt (game/landGame.ts `ensureLand`). */
  granted?: boolean;
  /** Parzellen des Stadiongrundstücks (Vorplatz). Gesetzt = eine Flächenrechnung für Vorplatz und Grundstücke (engine/landSites.ts). */
  home?: number;
  /** Wieder verkaufte Grundstücke → Art danach (leeres Land: Brachland, Mietobjekt: sein Gebäude), game/landGame.ts `landMapFor`. */
  returned?: Record<string, LandKind>;
  /** Bis zu diesem Tag (ISO) sind Nachrichten der Stadt gemeldet (game/landBoard.ts). */
  cityDay?: string;
  /** Nächster Tag, an dem der Vorstand einen Vorschlag machen darf (game/landBoard.ts). */
  boardNext?: string;
}
export const emptyLand = (): LandState => ({ plots: {}, sites: {} });

export type PlotStatus = 'foreign' | 'clearing' | 'wood' | 'ready' | 'built' | 'building' | 'rental';
export const isOwned = (st: LandState, id: string) => !!st.plots[id];
/** Auf dem Grundstück belegte Parzellen. */
export function usedOn(st: LandState, id: string): number {
  let n = 0;
  for (const s of Object.values(st.sites)) n += s[id] ?? 0;
  return n;
}
export function statusOf(st: LandState, id: string, today: string): PlotStatus {
  const h = st.plots[id];
  if (!h) return 'foreign';
  if (h.clearEnd && h.clearEnd > today) return 'clearing';
  if (h.buildEnd && h.buildEnd > today) return 'building';
  if (h.rent) return 'rental';
  if (h.wooded) return 'wood';
  return usedOn(st, id) > 0 ? 'built' : 'ready';
}
/** Bebaubar: gekauft, geräumt, kein stehender Wald. */
export const isReady = (st: LandState, id: string, today: string) => { const s = statusOf(st, id, today); return s === 'ready' || s === 'built'; };
/** Freie Parzellen eines bebaubaren Grundstücks (sonst 0). */
export const freeOn = (st: LandState, id: string, today: string) => (isReady(st, id, today) ? LAND_BY_ID[id].size - usedOn(st, id) : 0);
/** Gesamte eigene Fläche in Parzellen (ohne Stammgrundstück). */
export const ownedParcels = (st: LandState) => Object.keys(st.plots).reduce((a, id) => a + (LAND_BY_ID[id]?.size ?? 0), 0);

const addDays = (d: string, n: number) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10);

// -----------------------------------------------------------------------------
// Kaufen, roden, verkaufen
// -----------------------------------------------------------------------------
/** Grenzt das Grundstück an eigenes Land (oder über die Ringstraße an das Stammgrundstück)? */
export function isAdjacent(st: LandState, id: string): boolean {
  return LAND_BY_ID[id]?.next.some((n) => n === HOME || isOwned(st, n)) ?? false;
}

/**
 * Kaufpreis (nominal): Grundpreis je Parzelle der Lage × Größe × Art-Faktor,
 * zweite Reihe 10 % günstiger, +8 % je bereits gekauftem Grundstück, × `demand`
 * (Nachfrage rund um ein großes, erfolgreiches Stadion, 1 = keine), auf 10.000 gerundet.
 */
export function landPrice(location: GroundsLocation, st: LandState, plot: { size: number; kind: LandKind; row: 1 | 2 }, year: number, demand = 1): number {
  const base = LOCATIONS[location].landPrice / LAND_PARCEL;
  const v = base * plot.size * LAND_KINDS[plot.kind].factor * (plot.row === 2 ? 0.9 : 1) * Math.pow(1.08, Object.keys(st.plots).length) * demand * mdScale(year);
  return Math.max(10000, Math.round(v / 10000) * 10000);
}
/** Nachfrage aus Stadiongröße und Ansehen: 1 (kleiner Verein) bis 1,6 (80.000 Plätze, Spitzenverein). */
export function landDemand(capacity: number, reputation: number): number {
  const c = Math.max(0, Math.min(1, (capacity - 15000) / 65000)), r = Math.max(0, Math.min(1, (reputation - 50) / 45));
  return Math.round((1 + 0.35 * c + 0.25 * r) * 100) / 100;
}

export interface BuyCheck { ok: boolean; reason?: string; price: number; premium: boolean; days: number }
export interface BuyOptions { demand?: number; /** Zustimmung der Stadt liegt vor (Wohnblock). */ cityOk?: boolean; /** Regel „nur angrenzendes Land“ (Standard an). */ adjacentOnly?: boolean }

/** Ob und zu welchem Preis das Grundstück heute zu kaufen ist. Nicht zum Verkauf stehende kosten den Aufpreis. */
export function checkBuy(map: LandPlot[], location: GroundsLocation, st: LandState, id: string, year: number, o: BuyOptions = {}): BuyCheck {
  const p = map.find((x) => x.id === id);
  const fail = (reason: string, price = 0): BuyCheck => ({ ok: false, reason, price, premium: false, days: 0 });
  if (!p) return fail('Dieses Grundstück gibt es nicht.');
  if (isOwned(st, id)) return fail('Das Grundstück gehört dem Verein bereits.');
  const premium = p.saleYear == null || year < p.saleYear;
  const price = landPrice(location, st, p, year, o.demand) * (premium ? PREMIUM : 1);
  const days = p.kind === 'wald' ? 0 : LAND_KINDS[p.kind].days;
  if (p.saleYear == null && !o.cityOk) return { ok: false, reason: 'Nur mit Zustimmung der Stadt zu haben.', price, premium, days };
  if (o.adjacentOnly !== false && !isAdjacent(st, id)) return { ok: false, reason: 'Grenzt nicht an eigenes Land – erst ein Grundstück davor kaufen.', price, premium, days };
  return { ok: true, price, premium, days };
}

/** Kauf eintragen: Räumung beginnt sofort; Wald bleibt stehen, bis `orderClearing` ihn roden lässt. */
export function buyPlot(map: LandPlot[], st: LandState, id: string, today: string): void {
  const p = map.find((x) => x.id === id)!;
  st.plots[id] = p.kind === 'wald' ? { since: today, wooded: true, kind: p.kind } : { since: today, clearEnd: addDays(today, LAND_KINDS[p.kind].days), kind: p.kind };
  if (st.returned) delete st.returned[id];
}
/** Kosten der Rodung eines eigenen Waldstücks (nominal). */
export function woodClearCost(location: GroundsLocation, plot: LandPlot, year: number): number {
  return Math.max(5000, Math.round((landPrice(location, emptyLand(), plot, year) * WOOD_CLEAR_SHARE) / 5000) * 5000);
}
/** Rodung beauftragen. */
export function orderClearing(st: LandState, id: string, today: string): boolean {
  const h = st.plots[id];
  if (!h?.wooded || (h.clearEnd && h.clearEnd > today)) return false;
  h.clearEnd = addDays(today, LAND_KINDS.wald.days);
  return true;
}
/** Täglich: abgeschlossene Räumungen und Rodungen übernehmen. Gibt die fertig gewordenen Grundstücke zurück. */
export function landDaily(st: LandState, today: string): string[] {
  const done: string[] = [];
  for (const [id, h] of Object.entries(st.plots)) {
    if (h.clearEnd && h.clearEnd <= today) { delete h.clearEnd; delete h.wooded; done.push(id); }
    if (h.buildEnd && h.buildEnd <= today) delete h.buildEnd;
  }
  return done;
}
/** Fortschritt der laufenden Räumung 0–1 (für Baustelle und Animation). */
export function clearProgress(map: LandPlot[], st: LandState, id: string, today: string): number {
  const h = st.plots[id], p = map.find((x) => x.id === id);
  if (!h?.clearEnd || !p) return 1;
  const total = LAND_KINDS[p.kind].days, left = (Date.parse(h.clearEnd) - Date.parse(today)) / 86400000;
  return Math.max(0, Math.min(1, 1 - left / total));
}
/** Verkaufen geht nur leer; ein Grundstück der ersten Reihe bleibt, solange ein eigenes der zweiten Reihe nur über es erreichbar ist. */
export function canSell(st: LandState, id: string): boolean {
  if (!isOwned(st, id) || usedOn(st, id) > 0 || st.plots[id].fixed) return false;
  const rest: LandState = { plots: { ...st.plots }, sites: st.sites };
  delete rest.plots[id];
  return Object.keys(rest.plots).every((x) => reachable(rest, x));
}
function reachable(st: LandState, id: string, seen = new Set<string>()): boolean {
  if (seen.has(id)) return false;
  seen.add(id);
  return LAND_BY_ID[id].next.some((n) => n === HOME || (isOwned(st, n) && reachable(st, n, seen)));
}

// -----------------------------------------------------------------------------
// Gebäude auf den Grundstücken
// -----------------------------------------------------------------------------
/** Parzellen, die ein Gebäude belegt. */
export const siteParcels = (st: LandState, key: string) => Object.values(st.sites[key] ?? {}).reduce((a, n) => a + n, 0);

export interface PlaceOption { /** Grundstück → Parzellen. */ use: Record<string, number>; /** Seite des Hauptgrundstücks. */ side: LandSide; /** Parzellen, die danach auf den genutzten Grundstücken frei bleiben. */ spare: number }

/**
 * Wo `need` Parzellen zusammenhängend Platz finden: ein Grundstück allein oder
 * zwei bis drei aneinander grenzende eigene. `from` = Grundstücke, auf denen das
 * Gebäude schon steht (Ausbau: nur dort und daneben). Beste zuerst: wenig Rest,
 * wenige Grundstücke, bevorzugte Seite.
 */
export function placeOptions(st: LandState, need: number, today: string, o: { from?: string[]; prefer?: LandSide } = {}): PlaceOption[] {
  if (need <= 0) return [];
  const free = (id: string) => freeOn(st, id, today);
  const out: PlaceOption[] = [];
  const seen = new Set<string>();
  const starts = o.from?.length ? o.from : Object.keys(st.plots);
  const grow = (ids: string[]) => {
    const key = [...ids].sort().join('+');
    if (seen.has(key)) return;
    seen.add(key);
    const total = ids.reduce((a, id) => a + free(id), 0);
    if (total >= need) {
      const use: Record<string, number> = {};
      let left = need;
      for (const id of ids) { const n = Math.min(left, free(id)); if (n > 0) use[id] = n; left -= n; }
      out.push({ use, side: LAND_BY_ID[ids[0]].side, spare: total - need });
      return;
    }
    if (ids.length >= 3) return;
    for (const id of ids) for (const n of LAND_BY_ID[id].next) if (n !== HOME && !ids.includes(n) && free(n) > 0) grow([...ids, n]);
  };
  for (const id of starts) if (free(id) > 0 || o.from?.includes(id)) grow([id]);
  const rank = (p: PlaceOption) => Object.keys(p.use).length * 100 + p.spare + (o.prefer && p.side !== o.prefer ? 40 : 0);
  return out.sort((a, b) => rank(a) - rank(b) || Object.keys(a.use)[0].localeCompare(Object.keys(b.use)[0]));
}
/** Gebäude eintragen bzw. um die Parzellen aus `use` vergrößern. */
export function placeSite(st: LandState, key: string, use: Record<string, number>): void {
  const s = (st.sites[key] ??= {});
  for (const [id, n] of Object.entries(use)) s[id] = (s[id] ?? 0) + n;
}
/** Gebäude entfernen (Abriss) oder auf `keep` Parzellen verkleinern. */
export function releaseSite(st: LandState, key: string, keep = 0): void {
  const s = st.sites[key];
  if (!s) return;
  let over = siteParcels(st, key) - keep;
  for (const id of Object.keys(s).reverse()) {
    if (over <= 0) break;
    const n = Math.min(over, s[id]);
    s[id] -= n; over -= n;
    if (s[id] <= 0) delete s[id];
  }
  if (!Object.keys(s).length) delete st.sites[key];
}
/**
 * Bedarf eines Gebäudes decken (Neubau oder Ausbau auf `need` Parzellen insgesamt).
 * Gibt die fehlenden Parzellen zurück (0 = untergebracht).
 */
export function fitSite(st: LandState, key: string, need: number, today: string, prefer?: LandSide): number {
  const extra = need - siteParcels(st, key);
  if (extra <= 0) return 0;
  const from = Object.keys(st.sites[key] ?? {});
  const opt = placeOptions(st, extra, today, { from: from.length ? from : undefined, prefer })[0];
  if (!opt) return extra;
  placeSite(st, key, opt.use);
  return 0;
}

// -----------------------------------------------------------------------------
// Ausgangslage und Übernahme alter Spielstände
// -----------------------------------------------------------------------------
export interface SiteNeed { key: string; parcels: number; prefer?: LandSide }

/**
 * Land für einen Bestand an Gebäuden bereitstellen: `owned` (bereits gekaufte Arten
 * der alten Karte, Größe in Parzellen) wird auf passende neue Grundstücke gelegt,
 * dann bekommt jedes Gebäude seinen Platz. Reicht die Fläche nicht, kommt das
 * nächstgelegene günstige Grundstück geschenkt dazu (niemand verliert etwas).
 * Alles ist sofort Bauland. Fest je Verein.
 */
export function grantLand(map: LandPlot[], needs: SiteNeed[], today: string, owned: { kind: LandKind; size: number }[] = [], st: LandState = emptyLand()): LandState {
  const take = (id: string) => { st.plots[id] = { since: today, counted: true, fixed: true }; };
  const cost = (p: LandPlot) => LAND_KINDS[p.kind].factor * p.size + (p.saleYear == null ? 100 : 0);
  for (const o of [...owned].sort((a, b) => b.size - a.size)) {
    const cand = map.filter((p) => !isOwned(st, p.id) && isAdjacent(st, p.id))
      .sort((a, b) => Number(b.kind === o.kind) - Number(a.kind === o.kind) || Math.abs(a.size - o.size) - Math.abs(b.size - o.size) || a.id.localeCompare(b.id));
    if (cand[0]) take(cand[0].id);
  }
  for (const n of [...needs].sort((a, b) => b.parcels - a.parcels)) {
    let guard = 0;
    while (fitSite(st, n.key, n.parcels, today, n.prefer) > 0 && guard++ < LAND_PLOTS.length) {
      const have = Object.keys(st.sites[n.key] ?? {});
      const cand = map.filter((p) => !isOwned(st, p.id) && isAdjacent(st, p.id))
        .sort((a, b) => Number(have.some((h) => LAND_BY_ID[h].next.includes(b.id))) - Number(have.some((h) => LAND_BY_ID[h].next.includes(a.id)))
          || Number(b.side === n.prefer) - Number(a.side === n.prefer) || cost(a) - cost(b) || a.id.localeCompare(b.id));
      if (!cand[0]) break;
      take(cand[0].id);
    }
  }
  return st;
}
