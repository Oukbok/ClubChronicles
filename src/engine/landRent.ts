// =============================================================================
// GELÄNDE — IMMOBILIEN ZUM VERMIETEN (Wunsch Pascal 17.12.2026: „Immobilien nur
// kaufen oder auf freien Grundstücken solche bauen. Die Miete soll sich nach einem
// realistischen Zeitraum erst rentieren und mit der Inflation des Spiels skalieren.“)
//
// Zwei Wege:
//  • Kaufen und vermieten: Wohnhäuser, Gewerbe oder ein Wohnblock bleiben stehen.
//    Der Verein zahlt nur den Wert des Gebäudes mit Grund (80 % des Preises für
//    „kaufen und räumen“, ohne Entschädigung und Abriss). Später lässt sich das
//    Grundstück doch räumen (der Rest von 20 % des heutigen Preises).
//  • Auf eigenem, leerem Bauland ein Mietobjekt bauen: Wohnhäuser, Mietshaus
//    (ab 4 Parzellen) oder Gewerbehof. Baukosten = Wertzuwachs des Grundstücks.
//
// Miete netto (nach Instandhaltung und Leerstand): Wohnhäuser 5 %, Mietshaus 5,5 %,
// Gewerbe 6,5 % des Werts im Kaufjahr. Sie steigt jedes Jahr mit den Verbraucher-
// preisen des Spiels (`cpi`, data/privateLife.ts) – nicht mit den Fußballgeldern.
// So rentiert sich ein Kauf nach etwa 13–18 Jahren, ein Neubau auf eigenem Land
// nach etwa 10–14 (das Land gehört schon dem Verein).
// Reine Regel ohne Spielstand-Zugriff; Ablauf in game/landGame.ts.
// =============================================================================
import type { GroundsLocation } from '../types/grounds';
import { cpi } from '../data/privateLife';
import { LAND_KINDS, LandHolding, LandKind, LandPlot, emptyLand, landPrice } from './landMap';

export type RentKind = 'haeuser' | 'wohnblock' | 'gewerbe';
export const RENT_KINDS: RentKind[] = ['haeuser', 'wohnblock', 'gewerbe'];
export const isRentKind = (k: LandKind): k is RentKind => (RENT_KINDS as LandKind[]).includes(k);
/** Netto-Mietrendite im Kaufjahr. */
export const RENT_YIELD: Record<RentKind, number> = { haeuser: 0.05, wohnblock: 0.055, gewerbe: 0.065 };
/** Anteil am Preis „kaufen und räumen“, den ein Kauf zum Vermieten kostet. */
export const RENT_SHARE = 0.8;
/** Erlös beim Verkauf eines Mietobjekts: Anteil am heutigen Wert (Makler, Steuern, Abschlag). */
export const RENT_SELL_SHARE = 0.9;
/** Bauzeit eines eigenen Mietobjekts in Tagen. */
export const BUILD_DAYS: Record<RentKind, number> = { haeuser: 300, wohnblock: 420, gewerbe: 270 };
/** Mindestgröße des Grundstücks in Parzellen. */
export const BUILD_MIN: Record<RentKind, number> = { haeuser: 3, wohnblock: 4, gewerbe: 3 };
export const RENT_NAME: Record<RentKind, string> = { haeuser: 'Wohnhäuser', wohnblock: 'Mietshaus', gewerbe: 'Gewerbehof' };
export const RENT_DESC: Record<RentKind, string> = {
  haeuser: 'Reihen- und Doppelhäuser mit Gärten, vermietet an Familien. Ruhige, sichere Miete.',
  wohnblock: 'Ein Mietshaus mit vielen Wohnungen. Etwas mehr Rendite, braucht ein großes Grundstück.',
  gewerbe: 'Halle, Büros und Hof für Handwerk und Handel. Die höchste Rendite der drei.',
};

/** Jahresmiete netto (nominal) im Jahr `year`. */
export const rentOf = (r: { base: number }, year: number) => Math.round(r.base * cpi(year));
/** Jahresmiete im Jahr `year` in Preisen von 1975 umrechnen (für `RentHolding.base`). */
export const rentBase = (annual: number, year: number) => annual / cpi(year);

/**
 * Nach wie vielen Jahren die Miete den Einsatz eingespielt hat, wenn sie mit den
 * Verbraucherpreisen wächst (ab dem Jahr `year`, volle Jahre, höchstens 60).
 */
export function paybackYears(cost: number, base: number, year: number): number {
  let sum = 0;
  for (let n = 1; n <= 60; n++) { sum += base * cpi(year + n - 1); if (sum >= cost) return n; }
  return 60;
}

/** Kauf zum Vermieten: Preis aus dem Preis „kaufen und räumen“ und die Jahresmiete im Kaufjahr. */
export function rentBuyOffer(buyPrice: number, kind: RentKind, year: number) {
  const price = Math.max(10000, Math.round((buyPrice * RENT_SHARE) / 10000) * 10000);
  const annual = Math.round(price * RENT_YIELD[kind]);
  return { price, annual, base: rentBase(annual, year), payback: paybackYears(price, rentBase(annual, year), year) };
}

/** Wert eines Grundstücks dieser Art (ohne Aufschlag für weitere Käufe). */
const value = (location: GroundsLocation, plot: LandPlot, kind: LandKind, year: number, demand: number) => landPrice(location, emptyLand(), { ...plot, kind }, year, demand);

/** Eigenes Mietobjekt bauen: Baukosten, Bauzeit, Jahresmiete nach Fertigstellung. */
export function rentBuildOffer(location: GroundsLocation, plot: LandPlot, kind: RentKind, year: number, demand = 1) {
  const cost = Math.max(20000, Math.round(((value(location, plot, kind, year, demand) - value(location, plot, 'brache', year, demand)) * 0.9) / 10000) * 10000);
  const annual = Math.round(value(location, plot, kind, year, demand) * RENT_SHARE * RENT_YIELD[kind]);
  return { cost, days: BUILD_DAYS[kind], annual, base: rentBase(annual, year), payback: paybackYears(cost, rentBase(annual, year), year), ok: plot.size >= BUILD_MIN[kind] };
}

/** Ein Mietobjekt doch räumen: Entschädigung und Abriss (der Rest zum Preis „kaufen und räumen“). */
export function rentClearCost(location: GroundsLocation, plot: LandPlot, kind: LandKind, year: number, demand = 1): number {
  return Math.max(10000, Math.round((value(location, plot, kind, year, demand) * (1 - RENT_SHARE)) / 10000) * 10000);
}
/** Verkaufserlös eines Mietobjekts heute. */
export function rentSellPrice(location: GroundsLocation, plot: LandPlot, kind: LandKind, year: number, demand = 1): number {
  return Math.round((value(location, plot, kind, year, demand) * RENT_SHARE * RENT_SELL_SHARE) / 10000) * 10000;
}
/** Baufortschritt 0–1. */
export function buildProgress(h: LandHolding, kind: LandKind, today: string): number {
  if (!h.buildEnd) return 1;
  const total = isRentKind(kind) ? BUILD_DAYS[kind] : LAND_KINDS[kind].days, left = (Date.parse(h.buildEnd) - Date.parse(today)) / 86400000;
  return Math.max(0, Math.min(1, 1 - left / total));
}
