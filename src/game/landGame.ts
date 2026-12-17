// =============================================================================
// GELÄNDE — Spielablauf der Grundstücke rund um das Stadion (Plan „Ein Gelände
// für alles“, Etappe 2b). Regeln: engine/landMap.ts. Besitz: `club.grounds.land`
// (optional; fehlt = noch nichts gekauft).
//
// Kauf, Rodung und Verkauf laufen über das 3D-Modell unter Verein › Stadion & Gelände
// (views/club/stadium/PlotPanel.tsx). Ein Grundstück zählt erst zur bebaubaren
// Fläche (`grounds.area`), wenn es geräumt bzw. gerodet ist. Die zwölf inneren
// Grundstücke der alten Karte (engine/groundsPlots.ts) bleiben bis zum
// Zusammenlegen der Menüs daneben bestehen.
// =============================================================================
import { Game } from './state';
import { Club } from '../types';
import { ClubGrounds } from '../types/grounds';
import {
  BuyCheck, LAND_BY_ID, LAND_KINDS, LandPlot, LandState, SELL_SHARE, buyPlot, canSell, checkBuy, emptyLand, isReady, landDaily, landDemand, landMapOf, landPrice,
  orderClearing, statusOf, woodClearCost, grantLand,
} from '../engine/landMap';
import { INFRA_AREA } from '../data/groundsCatalog';
import { areaUsed, pushLog } from '../engine/grounds';
import { CAMPUS, syncSites } from '../engine/landSites';
import { formatMoney, yearOf } from '../engine/economy';
import { book } from '../engine/finances';
import { checkBudget, noteBudgetSpend } from './budgetPlan';
import { ensureClubGrounds } from './groundsGame';
import { CityPlot, cityMapAt } from '../engine/landCity';
import { cpi } from '../data/privateLife';
import {
  RENT_KINDS, RENT_NAME, RentKind, buildProgress, isRentKind, rentBuildOffer, rentBuyOffer, rentClearCost, rentOf, rentSellPrice,
} from '../engine/landRent';

export const landOf = (gr: ClubGrounds): LandState => gr.land ?? emptyLand();
const addDaysG = (d: string, n: number) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10);
const cpiOf = cpi;

export { CAMPUS } from '../engine/landSites';
const infraLevel = (club: Club, key: string) => Math.max(0, Math.min(5, Math.round((club.infrastructure as unknown as Record<string, number>)[key] ?? 1)));
/** Parzellen, die eine Einrichtung auf ihrer heutigen Stufe braucht. */
export const campusNeed = (club: Club, key: string) => INFRA_AREA[key]?.[infraLevel(club, key)] ?? 0;

/**
 * Besitz anlegen und alle Gebäude auf Stand bringen. Beim ersten Mal bekommt der
 * Bestand an Einrichtungen sein Land zugeteilt; danach gilt die eine Flächenrechnung
 * aus engine/landSites.ts (Vorplatz + Grundstücke). Idempotent.
 */
export function ensureLand(club: Club, gr: ClubGrounds, today: string): LandState {
  const st = (gr.land ??= emptyLand());
  if (!st.granted) {
    const needs = CAMPUS.map((c) => ({ key: c.key, parcels: campusNeed(club, c.key), prefer: c.prefer })).filter((n) => n.parcels > 0);
    grantLand(landMapFor(club, gr, today), needs, today, [], st); st.granted = true;
  }
  syncSites(club, gr);
  return st;
}
/**
 * Karte des Vereins an einem Tag: die Stadt entwickelt sich (engine/landCity.ts), eigene
 * Grundstücke behalten die Art beim Kauf, an die Stadt zurückverkaufte bleiben Brachland.
 * Ohne Tag: die Grundkarte von 1975 mit denselben Ausnahmen.
 */
export function landMapFor(club: Club, gr: ClubGrounds, today?: string): CityPlot[] {
  const st = gr.land, base = landMapOf(club.id, gr.location);
  const map: CityPlot[] = today ? cityMapAt(club.id, gr.location, today) : base.map((p) => ({ ...p }));
  if (!st) return map;
  return map.map((p, i) => {
    const h = st.plots[p.id];
    if (h) return { ...p, kind: h.kind ?? base[i].kind, plan: undefined, works: undefined, builtYear: h.rent?.built ?? (h.kind && h.kind !== base[i].kind ? p.builtYear : undefined) };
    const back = st.returned?.[p.id];
    if (back) return { ...p, kind: back, saleYear: back === 'wohnblock' ? null : p.saleYear ?? 1975, plan: undefined, works: undefined, builtYear: back === 'brache' ? undefined : p.builtYear };
    return p;
  });
}
/** Nachfrage rund um das Stadion dieses Vereins (hebt die Preise). */
export const demandOf = (club: Club) => landDemand(club.stadium.capacity, club.reputation);

export interface RentBuild { kind: RentKind; name: string; cost: number; days: number; annual: number; payback: number; ok: boolean }
export interface PlotOffer extends BuyCheck {
  plot: CityPlot; clearCost: number; sellPrice: number; sellable: boolean;
  /** Kaufen und vermieten (nur Wohnhäuser, Gewerbe, Wohnblock). */
  rent?: { price: number; annual: number; payback: number; ok: boolean };
  /** Eigenes Mietobjekt: Miete heute, Räumungskosten. */
  rental?: { annual: number; earned: number; cost: number; payback: number; clearCost: number; years: number };
  /** Leeres Bauland: Mietobjekte, die hier gebaut werden können. */
  builds: RentBuild[];
}

/** Alles, was das Fenster zu einem Grundstück wissen muss. */
export function plotOffer(club: Club, gr: ClubGrounds, id: string, today: string): PlotOffer | null {
  const map = landMapFor(club, gr, today), plot = map.find((p) => p.id === id);
  if (!plot) return null;
  const year = yearOf(today), st = landOf(gr), demand = demandOf(club), status = statusOf(st, id, today);
  let chk = checkBuy(map, gr.location, st, id, year, { demand });
  if (plot.works && chk.ok) chk = { ...chk, ok: false, reason: 'Die Stadt baut hier gerade – erst nach der Fertigstellung wieder zu haben.' };
  const ready = isReady(st, id, today), h = st.plots[id];
  const rentK = isRentKind(plot.kind) ? plot.kind : null;
  const rb = rentK && status === 'foreign' ? rentBuyOffer(chk.price, rentK, year) : null;
  const empty = status === 'ready' && usedOnPlot(st, id) === 0 && !h?.fixed;
  return {
    ...chk, plot,
    clearCost: rentK && h?.rent ? rentClearCost(gr.location, plot, plot.kind, year, demand) : woodClearCost(gr.location, plot, year),
    sellPrice: h?.rent ? rentSellPrice(gr.location, plot, plot.kind, year, demand)
      : Math.round((landPrice(gr.location, { plots: Object.fromEntries(Object.entries(st.plots).filter(([k]) => k !== id)), sites: {} }, plot, year, demand) * SELL_SHARE) / 10000) * 10000,
    sellable: canSell(st, id) && status !== 'clearing' && status !== 'building' && (st.home != null || !ready || areaUsed(club, gr) <= gr.area - plot.size),
    rent: rb ? { ...rb, ok: chk.ok } : undefined,
    rental: h?.rent ? {
      annual: rentOf(h.rent, year), earned: h.rent.earned, cost: h.rent.cost, payback: paybackLeft(h.rent, year),
      clearCost: rentClearCost(gr.location, plot, plot.kind, year, demand), years: Math.max(0, year - yearOf(h.since)),
    } : undefined,
    builds: empty ? RENT_KINDS.map((k) => ({ kind: k, name: RENT_NAME[k], ...rentBuildOffer(gr.location, plot, k, year, demand) })) : [],
  };
}
const usedOnPlot = (st: LandState, id: string) => Object.values(st.sites).reduce((a, s) => a + (s[id] ?? 0), 0);
/** Jahre, bis die Miete den Einsatz eingespielt hat (0 = schon geschafft). */
function paybackLeft(r: { base: number; cost: number; earned: number }, year: number): number {
  let sum = r.earned;
  for (let n = 0; n < 60; n++) { if (sum >= r.cost) return n; sum += rentOf(r, year + n); }
  return 60;
}

type Res = { ok: boolean; text: string };
function pay(g: Game, club: Club, today: string, amount: number, label: string): string | null {
  if (club.finances.balance < amount) return 'Kontostand zu niedrig.';
  const block = checkBudget(g, 'infra', amount);
  if (block) return block;
  noteBudgetSpend(g, 'infra', amount);
  book(club.finances, today, -amount, 'facilities', label, true);
  return null;
}

/** Grundstück der Nachbarschaft kaufen. Räumung beginnt sofort, Wald bleibt bis zum Rodungsauftrag stehen. */
export function buyLandPlot(g: Game, id: string): Res {
  const club = g.clubs[g.managedClubId], today = g.calendar.currentDate, year = yearOf(today);
  const gr = ensureClubGrounds(club, today);
  const o = plotOffer(club, gr, id, today);
  if (!o) return { ok: false, text: 'Dieses Grundstück gibt es nicht.' };
  if (!o.ok) return { ok: false, text: o.reason ?? 'Nicht zu kaufen.' };
  const kind = LAND_KINDS[o.plot.kind];
  const err = pay(g, club, today, o.price, `Grundstückskauf: ${kind.name} (${o.plot.size} Parzellen)`);
  if (err) return { ok: false, text: err };
  const st = (gr.land ??= emptyLand());
  buyPlot(landMapFor(club, gr), st, id, today);
  return { ok: true, text: o.plot.kind === 'wald'
    ? `Wald gekauft für ${formatMoney(o.price, year)}. Er bleibt stehen, bis du die Rodung beauftragst.`
    : `${kind.name} gekauft für ${formatMoney(o.price, year)}. ${kind.clear} In ${kind.days} Tagen ist das Grundstück Bauland.` };
}

/** Wohnhäuser, Gewerbe oder Wohnblock kaufen und vermieten: das Gebäude bleibt stehen. */
export function buyRentalPlot(g: Game, id: string): Res {
  const club = g.clubs[g.managedClubId], today = g.calendar.currentDate, year = yearOf(today);
  const gr = ensureClubGrounds(club, today);
  const o = plotOffer(club, gr, id, today);
  if (!o?.rent) return { ok: false, text: 'Hier steht nichts, was sich vermieten ließe.' };
  if (!o.ok) return { ok: false, text: o.reason ?? 'Nicht zu kaufen.' };
  const err = pay(g, club, today, o.rent.price, `Immobilienkauf: ${LAND_KINDS[o.plot.kind].name} (${o.plot.size} Parzellen)`);
  if (err) return { ok: false, text: err };
  const st = (gr.land ??= emptyLand());
  st.plots[id] = { since: today, kind: o.plot.kind, rent: { base: o.rent.annual / cpiOf(year), cost: o.rent.price, earned: 0, built: o.plot.builtYear } };
  if (st.returned) delete st.returned[id];
  return { ok: true, text: `${LAND_KINDS[o.plot.kind].name} gekauft für ${formatMoney(o.rent.price, year)} und vermietet. Die Miete bringt im ersten Jahr ${formatMoney(o.rent.annual, year)} und steigt mit den Preisen; nach etwa ${o.rent.payback} Jahren hat sie den Kauf eingespielt.` };
}

/** Auf eigenem, leerem Bauland ein Mietobjekt bauen. */
export function buildRentalPlot(g: Game, id: string, kind: RentKind): Res {
  const club = g.clubs[g.managedClubId], today = g.calendar.currentDate, year = yearOf(today);
  const gr = ensureClubGrounds(club, today);
  const o = plotOffer(club, gr, id, today), b = o?.builds.find((x) => x.kind === kind);
  if (!o || !b || !gr.land) return { ok: false, text: 'Hier lässt sich gerade kein Mietobjekt bauen.' };
  if (!b.ok) return { ok: false, text: `Ein ${b.name} braucht ein größeres Grundstück.` };
  if (areaUsed(club, gr) > gr.area - o.plot.size && gr.land.home == null) return { ok: false, text: 'Die Fläche wird für Gebäude des Vereins gebraucht.' };
  const err = pay(g, club, today, b.cost, `Bau Mietobjekt: ${b.name} (${o.plot.size} Parzellen)`);
  if (err) return { ok: false, text: err };
  const h = gr.land.plots[id];
  if (h.counted) { gr.area -= o.plot.size; h.counted = false; }
  h.kind = kind; h.buildEnd = addDaysG(today, b.days);
  h.rent = { base: b.annual / cpiOf(year), cost: b.cost, earned: 0, built: yearOf(h.buildEnd) };
  syncSites(club, gr);
  return { ok: true, text: `Bau beauftragt: ${b.name} für ${formatMoney(b.cost, year)}. Fertig in ${b.days} Tagen, danach bringt die Miete etwa ${formatMoney(b.annual, year)} im Jahr.` };
}

/** Ein Mietobjekt doch räumen lassen: danach ist das Grundstück Bauland. */
export function clearRentalPlot(g: Game, id: string): Res {
  const club = g.clubs[g.managedClubId], today = g.calendar.currentDate, year = yearOf(today);
  const gr = ensureClubGrounds(club, today);
  const o = plotOffer(club, gr, id, today), h = gr.land?.plots[id];
  if (!o?.rental || !h || statusOf(gr.land!, id, today) !== 'rental') return { ok: false, text: 'Hier gibt es nichts zu räumen.' };
  const err = pay(g, club, today, o.rental.clearCost, `Räumung Mietobjekt (${o.plot.size} Parzellen)`);
  if (err) return { ok: false, text: err };
  const kind = LAND_KINDS[o.plot.kind];
  delete h.rent;
  h.clearEnd = addDaysG(today, kind.days);
  return { ok: true, text: `Räumung beauftragt für ${formatMoney(o.rental.clearCost, year)}. ${kind.clear} In ${kind.days} Tagen ist das Grundstück Bauland.` };
}

/** Miete eines Monats buchen (monatlich aus game/groundsGame.ts). Gibt die Summe zurück. */
export function landRentMonthly(club: Club, gr: ClubGrounds, today: string, track: boolean): number {
  const st = gr.land;
  if (!st) return 0;
  const year = yearOf(today);
  let sum = 0;
  for (const [id, h] of Object.entries(st.plots)) {
    if (!h.rent || statusOf(st, id, today) !== 'rental') continue;
    const amt = Math.round(rentOf(h.rent, year) / 12);
    if (amt <= 0) continue;
    h.rent.earned += amt; sum += amt;
    book(club.finances, today, amt, 'property_rent', `Miete: ${LAND_KINDS[h.kind ?? 'haeuser'].name} (${LAND_BY_ID[id]?.size ?? 0} Parzellen)`, track);
  }
  return sum;
}

/** Eigenes Waldstück roden lassen. */
export function clearLandWood(g: Game, id: string): Res {
  const club = g.clubs[g.managedClubId], today = g.calendar.currentDate, year = yearOf(today);
  const gr = ensureClubGrounds(club, today);
  const o = plotOffer(club, gr, id, today);
  if (!o || !gr.land || statusOf(gr.land, id, today) !== 'wood') return { ok: false, text: 'Hier gibt es nichts zu roden.' };
  const err = pay(g, club, today, o.clearCost, `Rodung (${o.plot.size} Parzellen)`);
  if (err) return { ok: false, text: err };
  orderClearing(gr.land, id, today);
  return { ok: true, text: `Rodung beauftragt für ${formatMoney(o.clearCost, year)}. In ${LAND_KINDS.wald.days} Tagen ist das Grundstück Bauland.` };
}

/** Leeres Grundstück wieder verkaufen (70 % des aktuellen Preises). */
export function sellLandPlot(g: Game, id: string): Res {
  const club = g.clubs[g.managedClubId], today = g.calendar.currentDate, year = yearOf(today);
  const gr = ensureClubGrounds(club, today);
  const o = plotOffer(club, gr, id, today);
  if (!o || !gr.land || !o.sellable) return { ok: false, text: 'Dieses Grundstück lässt sich nicht verkaufen.' };
  if (gr.land.plots[id].counted) gr.area -= o.plot.size;
  const sold = gr.land.plots[id];
  delete gr.land.plots[id];
  // Leeres Land bleibt Brachland; ein Mietobjekt behält sein Gebäude (der Käufer vermietet weiter)
  (gr.land.returned ??= {})[id] = sold.rent ? sold.kind ?? o.plot.kind : 'brache';
  syncSites(club, gr);
  book(club.finances, today, o.sellPrice, 'facilities', `Grundstücksverkauf (${o.plot.size} Parzellen)`, true);
  return { ok: true, text: `Grundstück verkauft für ${formatMoney(o.sellPrice, year)}.` };
}

/**
 * Täglich je Verein: fertige Räumungen und Rodungen übernehmen, die Fläche wächst
 * um die Größe des Grundstücks. Gibt die fertig gewordenen Grundstücke zurück.
 */
export function landDailyClub(club: Club, gr: ClubGrounds, today: string): LandPlot[] {
  if (!gr.land) return [];
  const map = landMapFor(club, gr, today), out: LandPlot[] = [];
  landDaily(gr.land, today);
  for (const [id, h] of Object.entries(gr.land.plots)) {
    if (h.counted || !isReady(gr.land, id, today) || !LAND_BY_ID[id]) continue;
    h.counted = true; gr.area += LAND_BY_ID[id].size;
    const p = map.find((x) => x.id === id);
    if (p) { out.push(p); pushLog(gr, { date: today, kind: 'info', text: `Grundstück geräumt (${LAND_KINDS[p.kind].name}, ${p.size} Parzellen): jetzt Bauland.` }, true); }
  }
  syncSites(club, gr);
  return out;
}
