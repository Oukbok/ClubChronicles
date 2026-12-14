// =============================================================================
// STADION – VERANSTALTUNGEN (Wunsch Pascal 14.12.2026): Die Qualität des Stadions
// entscheidet, wie viele Anfragen für fremde Veranstaltungen kommen.
// -----------------------------------------------------------------------------
// • Veranstaltungswert 0–100 (`eventQuality`): Größe, Modernität (Komfort gegen
//   den Stand der Technik des laufenden Jahres, engine/stadiumStandard.ts), Dach,
//   Logen/VIP, Anzeigetafel und Anreise. Teile, die es in der Epoche noch nicht gibt
//   (Logen vor 1985, VIP vor 1980), zählen nicht mit.
// • Zwei Fenster je Jahr: Sommerpause (Anfragen am 1. Mai, Termine Ende Mai bis
//   Ende Juli) und Winterpause (Anfragen am 1. November, Termine in der Pause der
//   eigenen Liga; ohne Pause nur Feiern in den Logen im Dezember).
// • Je Art (`EVENT_KINDS`): ab welchem Jahr, in welchen Ländern, was das Stadion
//   braucht (Plätze, Laufbahn, Dach, Logen, Videowand, Mindestwert) und wie oft
//   sie kommt. Erwartung = Grundrate (Epoche) × Land × Qualität; gezogen wird
//   mit festem Zufall je Verein/Jahr/Fenster.
// • Miete zwischen Spieltags- und Vermarktungs-Skala (geometrisches Mittel von
//   `revenueScale('matchday'/'commercial')`; Konzertmiete ≈ 12 % der Kartenerlöse:
//   1985 rund 140.000 DM, 2025 rund 600.000 € je Abend in einem 60.000er-Stadion),
//   dazu ein Aufschlag für gute Stadien. Veranstaltungen auf dem
//   Rasen kosten einmal je Fenster neuen Rollrasen.
// Reine Rechenlogik – Ablauf in game/stadiumEvents.ts, Anzeige
// views/club/stadium/EventsPanel.tsx. Beträge in 1975-Basis.
// =============================================================================
import type { Club } from '../types';
import { revenueScale } from './economy';
import { blockCapacity, roofShare, vipAreaBoxes, loungesAvailable, vipAvailable, videoWall } from './stadiumBlocks';
import { BOARD_KINDS, boardComfort, extrasOf, isCube } from './stadiumExtras';
import { stadiumComfort, standardCap } from './stadiumStandard';
import { hash, poisson, rng } from './worldRandom';

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const r500 = (v: number) => Math.round(v / 500) * 500;

// ----------------------------------------------------------------------------- Veranstaltungswert
export type QualityPartKey = 'size' | 'modern' | 'roof' | 'hosp' | 'board' | 'access';
export interface QualityPart { key: QualityPartKey; name: string; value: number; weight: number }
export interface EventQuality { score: number; parts: QualityPart[]; capacity: number; roof: number; lounges: number; video: boolean; track: boolean }

/** Logen-Zahl, die in der Epoche als „gut ausgestattet“ gilt. */
const loungeNorm = (year: number) => (year < 1985 ? 12 : year < 1998 ? 30 : year < 2015 ? 60 : 90);

export function eventQuality(club: Club, year: number): EventQuality {
  const st = club.stadium;
  const blocks = st.blocks ?? [];
  const capacity = blocks.length ? blocks.reduce((s, b) => s + blockCapacity(b), 0) : st.capacity;
  const x = extrasOf(club, year);
  const roof = blocks.length ? roofShare(blocks) : clamp(((club.infrastructure?.stadium ?? 1) - 1) / 4, 0, 1);
  const lounges = blocks.reduce((s, b) => s + (b.lounges ?? 0), 0) + vipAreaBoxes(club);
  const comfort = stadiumComfort(club, year);
  const modern = comfort ? clamp((comfort.comfort / standardCap(year) - 0.5) / 0.45, 0, 1) : clamp(((club.infrastructure?.stadium ?? 1) - 1) / 4, 0, 1);
  const bestBoard = Math.max(...BOARD_KINDS.filter((k) => year >= k.from && (k.until == null || year < k.until)).map((k) => k.value));
  const gm = club.grounds?.modules as unknown as Record<string, { level?: number }> | undefined;
  const access = clamp(0.35 + ((gm?.transit?.level ?? 0) / 4) * 0.4 + ((gm?.parking?.level ?? 0) / 4) * 0.25, 0, 1);
  const parts: QualityPart[] = [
    { key: 'size', name: 'Größe', value: clamp(Math.pow(capacity / 60000, 0.8), 0, 1), weight: 0.25 },
    { key: 'modern', name: 'Modernität', value: modern, weight: 0.25 },
    { key: 'roof', name: 'Überdachung', value: roof, weight: 0.15 },
    { key: 'board', name: 'Anzeigetafel', value: bestBoard > 0 ? clamp(boardComfort(x) / bestBoard, 0, 1) : 0, weight: 0.1 },
    { key: 'access', name: 'Verkehrsanbindung', value: access, weight: 0.1 },
  ];
  if (vipAvailable(year)) parts.splice(3, 0, { key: 'hosp', name: 'Logen & VIP', value: clamp(lounges / loungeNorm(year), 0, 1), weight: 0.15 });
  const w = parts.reduce((s, p) => s + p.weight, 0);
  const score = Math.round((parts.reduce((s, p) => s + p.value * p.weight, 0) / w) * 100);
  return { score, parts, capacity, roof, lounges, video: videoWall(year) && (x.board === 'video' || x.board === 'led' || isCube(x.board)) && x.spots.length > 0, track: x.track };
}

/** Kurzurteil zum Veranstaltungswert. */
export function qualityLabel(score: number): string {
  return score >= 80 ? 'Erste Adresse' : score >= 65 ? 'Sehr gefragt' : score >= 50 ? 'Gefragt' : score >= 35 ? 'Mittelmaß' : 'Kaum gefragt';
}

// ----------------------------------------------------------------------------- Arten
export type EventWindow = 'summer' | 'winter';
export type StadiumEventKind =
  | 'concert' | 'athletics' | 'speedway' | 'national' | 'final' | 'rugby' | 'gridiron' | 'boxing'
  | 'viewing' | 'corporate' | 'xmas' | 'hockey' | 'indoorShow' | 'winterConcert';

export interface EventKindDef {
  kind: StadiumEventKind;
  name: string;
  text: string;
  window: EventWindow;
  from: number; until?: number;
  /** Erwartete Anfragen je Fenster bei Wert 100 in einem großen Markt (nach Jahr). */
  rate: (year: number) => number;
  /** Länder (Schlüssel wie `WorldCountryDef.key`) mit eigenem Faktor; fehlt das Land: `otherCountries`. */
  countries?: Record<string, number>;
  otherCountries?: number;
  minCap?: number; minScore?: number;
  needs?: { track?: boolean; roof?: number; lounges?: number; video?: boolean; evenYear?: boolean; winterBreak?: boolean };
  /** Miete (1975-Basis, vor Qualitätsaufschlag) aus Plätzen und Logen. */
  fee: (cap: number, lounges: number) => number;
  /** Braucht der Rasen danach Erneuerung? */
  pitch?: boolean;
  /** Fanstimmung je Termin (Konzerte im Strafraum mögen nicht alle). */
  mood?: number;
  /** Höchstens so viele Anfragen je Fenster (ein Turnier, ein Endspiel …). */
  max?: number;
}

const RUGBY = { Frankreich: 1, England: 0.8, Wales: 1.2, Schottland: 0.9, Irland: 0.9, Italien: 0.5, Argentinien: 0.6, Suedafrika: 1, Südafrika: 1, Neuseeland: 1.2, Australien: 1, Rumaenien: 0.3, Georgien: 0.4 };
const HOCKEY = { Deutschland: 1, Schweden: 1, Finnland: 1, Schweiz: 1, Oesterreich: 0.8, Tschechien: 1, Slowakei: 0.7, Russland: 0.8, Lettland: 0.5, Kanada: 1.5, USA: 1.5, Norwegen: 0.5, Daenemark: 0.4 };
const SPEEDWAY = { England: 1, Polen: 1.3, Schweden: 1, Daenemark: 1, Deutschland: 0.5, Tschechoslowakei: 0.6, Tschechien: 0.5, Australien: 0.6 };
/** Länder, in denen der Markt für Großveranstaltungen früh groß war. */
const BIG_MARKET = new Set(['Deutschland', 'England', 'Frankreich', 'Italien', 'Spanien', 'Niederlande', 'Belgien', 'Schweiz', 'Oesterreich', 'Schweden', 'Daenemark', 'Norwegen', 'USA', 'Kanada', 'Japan', 'Australien', 'Schottland', 'Irland']);
const EAST = new Set(['DDR', 'Sowjetunion', 'Polen', 'Ungarn', 'Tschechoslowakei', 'Rumaenien', 'Bulgarien', 'Albanien', 'Jugoslawien']);

/** Markt für Großveranstaltungen je Land und Jahr (1 = großer westlicher Markt). */
export function eventMarket(country: string, year: number): number {
  if (EAST.has(country) && year < 1990) return 0.3; // Staatsbetrieb: wenige, staatlich gelenkte Veranstaltungen
  if (BIG_MARKET.has(country)) return 1;
  return year < 1990 ? 0.45 : year < 2005 ? 0.6 : 0.75;
}

export const EVENT_KINDS: EventKindDef[] = [
  {
    kind: 'concert', name: 'Konzert', window: 'summer', from: 1975, minCap: 20000, minScore: 25, pitch: true, mood: -1,
    text: 'Ein großer Abend mit Bühne im Strafraum. Die Miete ist hoch, danach braucht der Platz neuen Rollrasen.',
    rate: (y) => (y < 1980 ? 0.4 : y < 1990 ? 1.5 : y < 2005 ? 2.6 : y < 2015 ? 3.6 : 4.8),
    countries: { England: 1.2, USA: 1.3 }, fee: (c) => c * 1.3,
  },
  {
    kind: 'athletics', max: 2, name: 'Leichtathletik-Sportfest', window: 'summer', from: 1975, needs: { track: true },
    text: 'Ein Abend-Sportfest auf der Laufbahn. Der Veranstalter zahlt Miete, der Rasen bleibt heil.',
    rate: (y) => (y < 1995 ? 1.2 : y < 2010 ? 0.8 : 0.5), fee: (c) => 4000 + c * 0.25,
  },
  {
    kind: 'speedway', name: 'Speedway-Rennen', window: 'summer', from: 1975, until: 1996, needs: { track: true }, pitch: false,
    text: 'Motorradrennen auf der Aschenbahn rund um das Feld. Laut, aber beliebt, und der Rasen bleibt unberührt.',
    rate: () => 0.9, countries: SPEEDWAY, otherCountries: 0, fee: (c) => 3000 + c * 0.18,
  },
  {
    kind: 'national', max: 2, name: 'Länderspiel', window: 'summer', from: 1975, minCap: 30000, minScore: 40,
    text: 'Die Nationalmannschaft trägt ein Freundschaftsspiel vor einem Turnier bei dir aus. Der Fußballbund zahlt Miete und einen Anteil an den Karten.',
    rate: (y) => (y < 1990 ? 0.35 : 0.45), otherCountries: 1, fee: (c) => c * 0.9,
  },
  {
    kind: 'final', max: 1, name: 'Endspiel', window: 'summer', from: 1975, minCap: 35000, minScore: 60,
    text: 'Ein Endspiel auf neutralem Platz, etwa ein Pokalfinale oder ein Europapokal-Endspiel. Bringt Miete und Ansehen für die Stadt.',
    rate: () => 0.22, otherCountries: 1, fee: (c) => c * 1.6,
  },
  {
    kind: 'rugby', name: 'Rugby-Länderspiel', window: 'summer', from: 1975, minCap: 25000, minScore: 30, pitch: true,
    text: 'Ein Rugby-Spiel auf deinem Rasen. Gute Miete, aber die Gedränge hinterlassen Spuren auf dem Platz.',
    rate: () => 0.7, countries: RUGBY, otherCountries: 0, fee: (c) => c * 0.8,
  },
  {
    kind: 'gridiron', max: 2, name: 'Football-Gastspiel', window: 'summer', from: 1990, minCap: 40000, minScore: 55, pitch: true,
    text: 'Zwei Profi-Teams aus Übersee spielen American Football bei dir. Hohe Miete, viel Aufmerksamkeit, der Rasen leidet.',
    rate: (y) => (y < 2007 ? 0.12 : y < 2020 ? 0.25 : 0.45), countries: { USA: 3, Kanada: 2, England: 1.5, Deutschland: 1.3 }, otherCountries: 0.3,
    fee: (c) => c * 2,
  },
  {
    kind: 'boxing', max: 1, name: 'Boxkampf unter freiem Himmel', window: 'summer', from: 1975, minCap: 30000, minScore: 35,
    text: 'Ein Titelkampf im Ring auf dem Spielfeld. Selten, aber gut bezahlt.',
    rate: (y) => (y < 1990 ? 0.12 : y < 2005 ? 0.06 : 0.1), otherCountries: 1, fee: (c) => c * 1.1,
  },
  {
    kind: 'viewing', max: 1, name: 'Public Viewing', window: 'summer', from: 2006, minCap: 15000, needs: { video: true, evenYear: true },
    text: 'Die Spiele des großen Turniers auf der Videowand, mehrere Abende vor vollen Rängen. Miete plus Anteil an Getränken und Essen.',
    rate: () => 0.85, otherCountries: 1, fee: (c) => c * 0.7,
  },
  {
    kind: 'corporate', name: 'Firmenveranstaltungen', window: 'summer', from: 1985, needs: { lounges: 6 },
    text: 'Tagungen, Sommerfeste und Empfänge in Logen und Business-Bereich. Kleine Beträge, aber viele Termine.',
    rate: () => 1, otherCountries: 1, fee: (_c, l) => 900 + l * 120,
  },
  {
    kind: 'xmas', name: 'Weihnachtsfeiern', window: 'winter', from: 1985, needs: { lounges: 6 },
    text: 'Firmen buchen Logen und Business-Bereich für ihre Weihnachtsfeiern. Der Rasen bleibt unberührt.',
    rate: () => 1, otherCountries: 1, fee: (_c, l) => 1200 + l * 160,
  },
  {
    kind: 'hockey', max: 1, name: 'Eishockey unter freiem Himmel', window: 'winter', from: 2008, minCap: 30000, minScore: 50, pitch: true, needs: { winterBreak: true },
    text: 'Eine Eisfläche auf dem Spielfeld für ein Freiluftspiel im Winter. Großes Fest, danach muss der Rasen neu.',
    rate: () => 0.3, countries: HOCKEY, otherCountries: 0, fee: (c) => c * 1.2,
  },
  {
    kind: 'indoorShow', name: 'Motorsport-Show', window: 'winter', from: 1992, minCap: 30000, minScore: 55, pitch: true, needs: { roof: 0.9, winterBreak: true },
    text: 'Supercross oder Rallye-Show unter dem geschlossenen Dach. Lohnend, aber Erde und Reifen ruinieren den Rasen.',
    rate: () => 0.45, otherCountries: 1, fee: (c) => c * 1,
  },
  {
    kind: 'winterConcert', name: 'Konzert im Winter', window: 'winter', from: 1998, minCap: 30000, minScore: 60, pitch: true, mood: -1, needs: { roof: 0.9, winterBreak: true },
    text: 'Unter dem geschlossenen Dach geht ein Konzert auch im Winter. Hohe Miete, danach neuer Rollrasen.',
    rate: (y) => (y < 2010 ? 0.5 : 0.9), otherCountries: 1, fee: (c) => c * 1.3,
  },
];
export const kindDef = (k: StadiumEventKind): EventKindDef => EVENT_KINDS.find((d) => d.kind === k)!;

// ----------------------------------------------------------------------------- Erwartung
export interface KindOutlook {
  def: EventKindDef;
  /** Erwartete Anfragen je Fenster (0 = keine). */
  expected: number;
  /** Miete je Termin (1975-Basis, mit Qualitätsaufschlag). */
  feeBase: number;
  /** Was fehlt, wenn keine Anfrage kommen kann (leer = möglich). */
  why?: string;
}

/** Erwartete Anfragen je Art für ein Fenster. `hasBreak`: Pause im Winter lang genug für Veranstaltungen auf dem Rasen. */
export function eventOutlook(club: Club, year: number, country: string, window: EventWindow, hasBreak = true, q = eventQuality(club, year)): KindOutlook[] {
  const out: KindOutlook[] = [];
  const market = eventMarket(country, year);
  for (const d of EVENT_KINDS) {
    if (d.window !== window || year < d.from || (d.until != null && year >= d.until)) continue;
    const cf = d.countries?.[country] ?? d.otherCountries ?? 1;
    if (cf <= 0) continue;
    const n = d.needs ?? {};
    let why: string | undefined;
    if (n.track && !q.track) why = 'nur mit Laufbahn';
    else if (n.lounges && (!loungesAvailable(year) && !vipAvailable(year) || q.lounges < n.lounges)) why = `ab ${n.lounges} Logen`;
    else if (n.video && !q.video) why = 'nur mit Videowand';
    else if (n.roof && q.roof < n.roof) why = 'nur unter vollem Dach';
    else if (n.winterBreak && !hasBreak) why = 'nur mit Winterpause';
    else if (d.minCap && q.capacity < d.minCap) why = `ab ${d.minCap.toLocaleString('de-DE')} Plätzen`;
    else if (d.minScore && q.score < d.minScore) why = `ab Veranstaltungswert ${d.minScore}`;
    const tournament = !n.evenYear || year % 2 === 0;
    const rel = clamp((q.score - (d.minScore ?? 0)) / (100 - (d.minScore ?? 0)), 0, 1);
    let expected = why || !tournament ? 0 : d.rate(year) * cf * market * (0.25 + 1.5 * rel);
    if (d.kind === 'corporate' || d.kind === 'xmas') expected *= clamp(q.lounges / loungeNorm(year), 0.3, 1.6) * 3;
    else if (d.max) expected = Math.min(expected, d.max * 0.9);
    const premium = 0.75 + 0.5 * q.score / 100;
    out.push({ def: d, expected: Math.round(expected * 100) / 100, feeBase: r500(d.fee(q.capacity, q.lounges) * premium), why: why ?? (!tournament ? 'nur in Turnierjahren' : undefined) });
  }
  return out;
}

/** Neuer Rollrasen nach Veranstaltungen auf dem Feld (einmal je Fenster, 1975-Basis vor Skala). */
export const RETURF_BASE = 25000;
/** Nominaler Betrag aus 1975-Basis (Spieltags-Skala, siehe Kopf). */
export const eventMoney = (base: number, year: number): number => Math.round(base * 0.55 * Math.sqrt(revenueScale('matchday', year) * revenueScale('commercial', year)));

// ----------------------------------------------------------------------------- Ziehung
export interface DrawnRequest { kind: StadiumEventKind; feeBase: number; date: string; /** Termine im Paket (Firmen-/Weihnachtsfeiern). */ count: number }

/**
 * Anfragen eines Fensters ziehen (fester Zufall je Verein/Jahr/Fenster). `days`: mögliche Termine
 * (ohne eigene Pflichtspiele), aufsteigend. Firmen- und Weihnachtsfeiern werden zu einem Paket je Fenster.
 */
export function drawRequests(club: Club, year: number, country: string, window: EventWindow, days: string[], hasBreak: boolean): DrawnRequest[] {
  if (!days.length) return [];
  const r = rng(hash(`${club.id}|${year}|${window}|events`));
  const out: DrawnRequest[] = [];
  const used = new Set<string>();
  for (const o of eventOutlook(club, year, country, window, hasBreak)) {
    if (!o.expected) continue;
    const pack = o.def.kind === 'corporate' || o.def.kind === 'xmas';
    const n = pack ? poisson(o.expected, r) : Math.min(o.def.max ?? 8, poisson(o.expected, r));
    if (!n) continue;
    if (pack) {
      const pool = o.def.kind === 'xmas' ? days.filter((d) => d.slice(5) >= '12-01' && d.slice(5) <= '12-20') : days;
      const from = pool.length ? pool : days;
      out.push({ kind: o.def.kind, feeBase: o.feeBase * n, date: from[Math.floor(r() * from.length)], count: n });
      continue;
    }
    for (let i = 0; i < n; i++) {
      let d = days[Math.floor(r() * days.length)];
      for (let t = 0; t < 6 && used.has(d); t++) d = days[Math.floor(r() * days.length)];
      used.add(d);
      out.push({ kind: o.def.kind, feeBase: Math.round(o.feeBase * (0.85 + r() * 0.3) / 500) * 500, date: d, count: 1 });
    }
  }
  return out.sort((a, b) => a.date.localeCompare(b.date));
}
