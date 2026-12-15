// =============================================================================
// Verhandlung mit beiden Sponsoren (Wunsch Pascal 15.12.2026, Mockup 07): Beim
// Abwerbeangebot sitzen bisheriger Partner und Herausforderer am selben Tisch und
// können sich überbieten; der Verein stellt beiden dieselbe Forderung (pro Jahr,
// Laufzeit, Prämie Meister, Pflichtreise). Höchstens drei Runden. Jede Firma hat eine
// verdeckte Obergrenze und Geduld: zu hohe Forderungen kosten Geduld, bei leerer
// Geduld steigt sie aus. „Annehmen“ beim Ereignis = sicher, „Verhandeln“ = vielleicht
// mehr. Bei der vorzeitigen Verlängerung sitzt nur der bisherige Partner am Tisch.
// Ereignisse: game/sponsorEvents.ts. Oberfläche: views/finance/sponsor/BiddingModal.tsx.
// =============================================================================
import { SLOT_BY_ID } from '../data/sponsorCatalog';
import { hashStr, mulberry32 } from '../engine/leagues';
import type { SponsorDealOffer, SponsorIndustry } from '../types/sponsor';
import { log, signDirect, syncLegacy } from './sponsorGame';
import { dealOf, replaceDeal, sponsorEventById, type SponsorEvent } from './sponsorEvents';
import { moodOf, nudgeMood } from './sponsorMood';
import type { Game } from './state';

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
export const BID_ROUNDS = 3;

export interface BidFirm {
  side: 'old' | 'new';
  partner: string;
  industry: SponsorIndustry;
  country: string;
  /** Aktuelles Gebot pro Jahr (1975-Basis). */
  value: number;
  years: number;
  /** Prämie Meister (1975-Basis). */
  title: number;
  /** Gebot enthält eine Pflichtreise (Trainingslager/Sommertour) des Partners. */
  camp: boolean;
  /** Geduld 0–1; bei 0 steigt die Firma aus. */
  patience: number;
  /** Verdeckte Obergrenze pro Jahr (1975-Basis). */
  ceiling: number;
  out?: boolean;
  reply: string;
}
export interface BidDemand { value: number; years: number; title: number; camp: boolean }
export interface BidState {
  round: number;
  firms: BidFirm[];
  /** Gebote je Runde (Start = Runde 0), Reihenfolge wie `firms`; ausgestiegen = null. */
  hist: (number | null)[][];
}

const hasCamp = (o: { clauses: { kind: string }[] }) => o.clauses.some((x) => x.kind === 'camp');

/** Verhandlung eröffnen (Knopf „Verhandeln“ bei Abwerbeangebot oder Verlängerung). */
export function startBid(g: Game, id: string): BidState | null {
  const e = sponsorEventById(g, id);
  const c = e && g.clubs[e.clubId];
  const d = e && dealOf(g, e);
  if (!e || !c || !d || e.status !== 'open' || (e.kind !== 'poach' && e.kind !== 'extend') || !e.offer) return null;
  if (e.bid) return e.bid;
  const rng = mulberry32(hashStr(`bid|${e.id}`));
  const m = moodOf(g, c, d).mood / 100;
  const firms: BidFirm[] = [];
  if (e.kind === 'extend') {
    const o = e.offer;
    firms.push({ side: 'old', partner: d.partner, industry: d.industry, country: d.country, value: o.annualValue, years: o.years, title: o.bonuses.title ?? 0,
      camp: hasCamp(o), patience: 0.45 + m * 0.5, ceiling: o.annualValue * (1.04 + m * 0.14 + rng() * 0.03), reply: 'Wir sind gespannt, was Sie sich vorstellen.' });
  } else {
    const ch = e.offer;
    firms.push({ side: 'old', partner: d.partner, industry: d.industry, country: d.country, value: d.annualValue, years: Math.max(3, d.yearsLeft), title: d.bonuses.title ?? 0,
      camp: hasCamp(d), patience: 0.35 + m * 0.6,
      ceiling: Math.max(ch.annualValue * (0.94 + m * 0.2), d.annualValue * (1.1 + m * 0.3)) * (0.97 + rng() * 0.06),
      reply: m >= 0.6 ? 'Wir wollen den Platz behalten und reden gern.' : 'Wir hören uns an, was Sie verlangen.' });
    firms.push({ side: 'new', partner: ch.partner, industry: ch.industry, country: ch.country, value: ch.annualValue, years: ch.years, title: ch.bonuses.title ?? 0,
      camp: hasCamp(ch), patience: 0.5 + ch.interest * 0.4, ceiling: ch.annualValue * (1.04 + ch.interest * 0.14 + rng() * 0.05),
      reply: 'Unser Angebot steht. Über Details lässt sich reden.' });
  }
  e.bid = { round: 0, firms, hist: [firms.map((f) => f.value)] };
  e.seen = true;
  return e.bid;
}

/** Eine Forderung an alle Firmen am Tisch senden (eine Runde). */
export function sendDemand(g: Game, id: string, dem: BidDemand): string | null {
  const e = sponsorEventById(g, id);
  const b = e?.bid;
  if (!e || !b || e.status !== 'open') return 'Keine Verhandlung offen.';
  if (b.round >= BID_ROUNDS) return 'Alle Runden sind gespielt – jetzt annehmen oder abbrechen.';
  const def = SLOT_BY_ID[e.slot];
  const years = clamp(dem.years, def.years[0], Math.max(def.years[1], 6));
  const live = b.firms.filter((f) => !f.out);
  const before = new Map(live.map((f) => [f, f.value]));
  for (const f of live) {
    const others = live.filter((x) => x !== f).map((x) => before.get(x) ?? 0);
    const best = others.length ? Math.max(...others) : 0;
    // Was die Forderung die Firma kostet: weniger Pflichtreise und höhere Prämie kosten etwas, längere Laufzeit gefällt.
    const eff = dem.value * (dem.camp || !f.camp ? 1 : 1.04) + Math.max(0, dem.title - f.title) * 0.2;
    const effY = eff * (1 - 0.01 * clamp(years - f.years, -3, 3));
    const over = effY / f.ceiling - 1;
    if (over <= 0) {
      f.value = Math.round(Math.max(f.value, dem.value) / 500) * 500; f.years = years; f.title = Math.max(f.title, dem.title); f.camp = f.camp && dem.camp;
      f.patience = clamp(f.patience - 0.05, 0, 1);
      f.reply = 'Einverstanden – so würden wir unterschreiben.';
      continue;
    }
    f.patience = clamp(f.patience - (0.12 + over * 1.6), 0, 1);
    if (f.patience <= 0) { f.out = true; f.reply = 'Das geht zu weit. Wir ziehen uns zurück.'; continue; }
    let v = f.value + (Math.min(f.ceiling, dem.value) - f.value) * (0.45 + 0.4 * f.patience);
    if (best > v && best < f.ceiling) v = Math.min(f.ceiling, best * 1.015);
    f.value = Math.round(Math.max(f.value, v) / 500) * 500;
    f.years = years;
    f.title = Math.round(f.title + Math.max(0, dem.title - f.title) * 0.5);
    f.reply = over > 0.15 ? 'Das ist weit weg von dem, was wir zahlen können.' : best > f.value ? 'Mehr geht kaum noch. Überlegen Sie gut.' : 'Wir haben noch etwas Luft. Aber wir warten nicht ewig.';
  }
  b.round += 1;
  b.hist.push(b.firms.map((f) => (f.out ? null : f.value)));
  if (b.firms.every((f) => f.out)) {
    const c = g.clubs[e.clubId];
    e.status = 'done'; e.bid = undefined; e.seen = true;
    e.outcome = e.kind === 'poach' ? 'Beide sind ausgestiegen – es bleibt beim bisherigen Vertrag.' : 'Der Partner lässt die Verlängerung fallen.';
    const d = dealOf(g, e);
    if (d) nudgeMood(d, -6);
    if (c) log(c, g.calendar.currentDate, `${e.partner}: ${e.outcome}`);
  }
  return null;
}

/** Gebot einer Firma annehmen. */
export function acceptBid(g: Game, id: string, side: 'old' | 'new'): string | null {
  const e = sponsorEventById(g, id);
  const c = e && g.clubs[e.clubId];
  const d = e && dealOf(g, e);
  const f = e?.bid?.firms.find((x) => x.side === side);
  if (!e || !c || !d || !f || e.status !== 'open') return 'Keine Verhandlung offen.';
  if (f.out) return `${f.partner} ist ausgestiegen.`;
  const today = g.calendar.currentDate;
  const close = (text: string) => { e.status = 'done'; e.outcome = text; e.bid = undefined; e.seen = true; log(c, today, `${e.partner}: ${text}`); return null; };
  const terms = (o: SponsorDealOffer): SponsorDealOffer => ({
    ...o, annualValue: f.value, years: f.years, bonuses: { ...o.bonuses, title: f.title || undefined },
    clauses: f.camp ? o.clauses.map((x) => ({ ...x })) : o.clauses.filter((x) => x.kind !== 'camp'),
  });
  if (e.kind === 'extend') {
    const err = signDirect(g, c, terms(e.offer!), today);
    if (err) return err;
    nudgeMood(d, 4);
    return close(`Nach Verhandlung verlängert: ${f.years} weitere Jahre ab der nächsten Saison.`);
  }
  if (side === 'new') {
    const err = replaceDeal(g, c, d, terms(e.offer!), today);
    if (err) return err;
    return close(`${f.partner} übernimmt die Fläche nach der Verhandlung sofort.`);
  }
  // Bisheriger Partner bleibt zu neuen Bedingungen, gültig ab sofort.
  d.annualValue = f.value;
  d.yearsTotal = d.yearsTotal - d.yearsLeft + f.years; d.yearsLeft = f.years; d.next = undefined;
  d.bonuses = { ...d.bonuses, title: f.title || undefined };
  if (!f.camp) {
    d.clauses = d.clauses.filter((x) => x.kind !== 'camp');
    c.commerce!.campObligations = (c.commerce!.campObligations ?? []).filter((o) => o.dealId !== d.id || o.status !== 'open');
  }
  nudgeMood(d, 8);
  syncLegacy(c);
  return close(`${d.partner} bleibt nach der Verhandlung zu neuen Bedingungen, gültig ab sofort.`);
}

/** Verhandlung abbrechen: alles bleibt, wie es ist. */
export function cancelBid(g: Game, id: string): void {
  const e = sponsorEventById(g, id);
  const c = e && g.clubs[e.clubId];
  if (!e || !c || e.status !== 'open') return;
  e.status = 'done'; e.bid = undefined; e.seen = true;
  e.outcome = e.kind === 'poach' ? `Verhandlung abgebrochen, ${e.partner} bleibt wie bisher.` : 'Verhandlung abgebrochen, der Vertrag läuft wie bisher.';
  log(c, g.calendar.currentDate, `${e.partner}: ${e.outcome}`);
}

export type { SponsorEvent };
