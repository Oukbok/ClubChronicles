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
  orderClearing, statusOf, woodClearCost, LandSide, fitSite, grantLand, releaseSite, siteParcels,
} from '../engine/landMap';
import { INFRA_AREA } from '../data/groundsCatalog';
import { areaUsed, pushLog } from '../engine/grounds';
import { formatMoney, yearOf } from '../engine/economy';
import { book } from '../engine/finances';
import { checkBudget, noteBudgetSpend } from './budgetPlan';
import { ensureClubGrounds } from './groundsGame';

export const landOf = (gr: ClubGrounds): LandState => gr.land ?? emptyLand();

/** Einrichtungen, die auf dem Gelände stehen (Fläche aus INFRA_AREA), mit bevorzugter Seite. */
export const CAMPUS: { key: string; prefer?: LandSide }[] = [
  { key: 'trainingCenter', prefer: 'west' }, { key: 'youthAcademy', prefer: 'west' }, { key: 'nlz', prefer: 'west' }, { key: 'performanceCenter', prefer: 'west' },
  { key: 'medical', prefer: 'east' }, { key: 'rehaCenter', prefer: 'east' },
];
const infraLevel = (club: Club, key: string) => Math.max(0, Math.min(5, Math.round((club.infrastructure as unknown as Record<string, number>)[key] ?? 0)));
/** Parzellen, die eine Einrichtung auf ihrer heutigen Stufe braucht. */
export const campusNeed = (club: Club, key: string) => INFRA_AREA[key]?.[infraLevel(club, key)] ?? 0;

/**
 * Besitz anlegen und die Einrichtungen auf das Gelände stellen. Beim ersten Mal
 * bekommt der Bestand sein Land zugeteilt (zählt zur Grundfläche des Vereins, die
 * bebaubare Fläche ändert sich nicht). Danach wächst eine Einrichtung nur noch
 * auf eigenem, freiem Bauland weiter; passt sie nicht, bleibt ihr Bild auf dem
 * bisherigen Stand. Idempotent.
 */
export function ensureLand(club: Club, gr: ClubGrounds, today: string): LandState {
  const st = (gr.land ??= emptyLand());
  const needs = CAMPUS.map((c) => ({ key: c.key, parcels: campusNeed(club, c.key), prefer: c.prefer })).filter((n) => n.parcels > 0);
  if (!st.granted) { grantLand(landMapFor(club, gr), needs, today, [], st); st.granted = true; }
  for (const c of CAMPUS) {
    const need = campusNeed(club, c.key);
    if (siteParcels(st, c.key) > need) releaseSite(st, c.key, need);
    else if (need > 0) fitSite(st, c.key, need, today, c.prefer);
  }
  return st;
}
export const landMapFor = (club: Club, gr: ClubGrounds): LandPlot[] => landMapOf(club.id, gr.location);
/** Nachfrage rund um das Stadion dieses Vereins (hebt die Preise). */
export const demandOf = (club: Club) => landDemand(club.stadium.capacity, club.reputation);

export interface PlotOffer extends BuyCheck { plot: LandPlot; clearCost: number; sellPrice: number; sellable: boolean }

/** Alles, was das Fenster zu einem Grundstück wissen muss. */
export function plotOffer(club: Club, gr: ClubGrounds, id: string, today: string): PlotOffer | null {
  const map = landMapFor(club, gr), plot = map.find((p) => p.id === id);
  if (!plot) return null;
  const year = yearOf(today), st = landOf(gr);
  const chk = checkBuy(map, gr.location, st, id, year, { demand: demandOf(club) });
  const ready = isReady(st, id, today);
  return {
    ...chk, plot,
    clearCost: woodClearCost(gr.location, plot, year),
    sellPrice: Math.round((landPrice(gr.location, { plots: Object.fromEntries(Object.entries(st.plots).filter(([k]) => k !== id)), sites: {} }, plot, year, demandOf(club)) * SELL_SHARE) / 10000) * 10000,
    sellable: canSell(st, id) && statusOf(st, id, today) !== 'clearing' && (!ready || areaUsed(club, gr) <= gr.area - plot.size),
  };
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
  delete gr.land.plots[id];
  book(club.finances, today, o.sellPrice, 'facilities', `Grundstücksverkauf (${o.plot.size} Parzellen)`, true);
  return { ok: true, text: `Grundstück verkauft für ${formatMoney(o.sellPrice, year)}.` };
}

/**
 * Täglich je Verein: fertige Räumungen und Rodungen übernehmen, die Fläche wächst
 * um die Größe des Grundstücks. Gibt die fertig gewordenen Grundstücke zurück.
 */
export function landDailyClub(club: Club, gr: ClubGrounds, today: string): LandPlot[] {
  if (!gr.land) return [];
  const map = landMapFor(club, gr), out: LandPlot[] = [];
  landDaily(gr.land, today);
  for (const [id, h] of Object.entries(gr.land.plots)) {
    if (h.counted || !isReady(gr.land, id, today) || !LAND_BY_ID[id]) continue;
    h.counted = true; gr.area += LAND_BY_ID[id].size;
    const p = map.find((x) => x.id === id);
    if (p) { out.push(p); pushLog(gr, { date: today, kind: 'info', text: `Grundstück geräumt (${LAND_KINDS[p.kind].name}, ${p.size} Parzellen): jetzt Bauland.` }, true); }
  }
  return out;
}
