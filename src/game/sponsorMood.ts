// =============================================================================
// Stimmung der Sponsoren (Wunsch Pascal 15.12.2026, Mockup 02): Jeder Partner des
// eigenen Vereins hat eine Stimmung 0–100, angezeigt nur in Worten (verärgert …
// begeistert) mit fünf lila Segmenten und den Gründen in Worten. Monatlich aus
// Abschneiden gegen die Erwartung, Fanstimmung, Fernsehpräsenz, Pflichtreisen,
// Fan-Kritik an umstrittenen Partnern, Kürzungen und dem Ruf des Vereins bei
// Sponsoren. Begeisterte Partner verlängern vorzeitig, verärgerte wollen weniger
// zahlen (game/sponsorEvents.ts).
// =============================================================================
import { expectedPosition } from '../engine/environment';
import { yearOf } from '../engine/economy';
import { tvPresence } from '../engine/sponsorship';
import { industryImage } from '../data/sponsorCatalog';
import type { Club } from '../types';
import type { SponsorDeal, SponsorMoodReason } from '../types/sponsor';
import { clubMgmt } from './clubMgmt';
import { humanDataPeek } from './humanData';
import type { Game } from './state';

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

export const MOOD_WORDS = ['verärgert', 'enttäuscht', 'abwartend', 'zufrieden', 'begeistert'] as const;
export type MoodWord = (typeof MOOD_WORDS)[number];

/** Stufe 1–5 (Segmente) aus der Stimmung 0–100. */
export function moodLevel(m: number): number {
  return m < 22 ? 1 : m < 42 ? 2 : m < 60 ? 3 : m < 78 ? 4 : 5;
}
export function moodWord(m: number): MoodWord {
  return MOOD_WORDS[moodLevel(m) - 1];
}

/** Ruf des Vereins bei Sponsoren 0–100 (game/sponsorEvents.ts), 50 = neutral. */
export function sponsorRep(g: Game): number {
  return humanDataPeek(g)?.sponsorEvents?.rep ?? 50;
}

const strength = (v: number) => (Math.abs(v) >= 12 ? 3 : Math.abs(v) >= 6 ? 2 : 1);

/** Zielstimmung und Gründe eines Vertrags (ohne Trägheit). */
export function moodTarget(g: Game, c: Club, d: SponsorDeal): { target: number; why: SponsorMoodReason[] } {
  const year = yearOf(g.calendar.currentDate);
  const parts: { t: string; v: number }[] = [];
  const add = (t: string, v: number) => { if (Math.abs(v) >= 1.5) parts.push({ t, v }); };
  // Abschneiden gegen die Erwartung (erst nach ein paar Spieltagen aussagekräftig).
  const rows = g.table?.rows ?? [];
  const row = rows.find((r) => r.clubId === c.id);
  if (row && row.played >= 4 && rows.length > 1) {
    const exp = expectedPosition(c.boardExpectation ?? '', rows.length);
    const diff = (exp - row.position) / (rows.length - 1);
    add(`Platz ${row.position}, Erwartung Platz ${exp}`, clamp(diff * 70, -25, 22));
  }
  // Abstieg seit dem Abschluss.
  const tier = c.finances.leagueTier ?? 1;
  if (d.tier && tier > d.tier) add('Abstieg seit dem Abschluss', -14);
  // Fanstimmung (volle Stadien, gute Bilder).
  const fan = clubMgmt(g).environment?.fanMood;
  if (fan != null) add(fan >= 50 ? 'Gute Stimmung im Umfeld' : 'Unruhe im Umfeld', clamp((fan - 50) * 0.22, -9, 9));
  // Fernsehpräsenz: Sichtbarkeit ist das, wofür der Partner zahlt.
  const tv = tvPresence(c, year);
  add(tv >= 0.6 ? 'Viel Fernsehpräsenz' : 'Wenig Fernsehpräsenz', clamp((tv - 0.55) * 24, -6, 8));
  // Pflichtreisen dieses Vertrags.
  for (const o of c.commerce?.campObligations ?? []) {
    if (o.dealId !== d.id || o.season !== g.season) continue;
    if (o.status === 'done') add('Pflichtreise erfüllt', 8);
    if (o.status === 'missed') add('Pflichtreise verpasst', -20);
  }
  // Umstrittener Partner: Fans kritisieren, der Partner fühlt sich nicht willkommen.
  const img = industryImage(d.industry, year, d.country);
  if (img > 0) add('Fans kritisieren den Partner', -img * 3.5);
  // Kürzungen aus Klauseln treffen den Verein, nicht den Partner – aber das Verhältnis kühlt ab.
  if (d.placeCut) add('Mindestplatzierung verfehlt', -8);
  // Ruf des Vereins bei Sponsoren (Treue, Härte in Krisen).
  const rep = sponsorRep(g);
  add(rep >= 50 ? 'Guter Ruf bei Sponsoren' : 'Ruf bei Sponsoren angekratzt', (rep - 50) * 0.18);
  // Nachwirkung von Entscheidungen.
  if (d.moodAdj) add(d.moodAdj > 0 ? 'Letzte Entscheidung kam gut an' : 'Letzte Entscheidung verärgerte', d.moodAdj);
  const target = clamp(56 + parts.reduce((a, p) => a + p.v, 0), 3, 97);
  const why = parts.sort((a, b) => Math.abs(b.v) - Math.abs(a.v)).slice(0, 5)
    .map((p) => ({ t: p.t, v: Math.sign(p.v) * strength(p.v) }));
  return { target, why };
}

/** Monatlich: Stimmung aller Verträge des Vereins nachziehen (Trägheit), Nachwirkungen abklingen lassen. */
export function updateSponsorMoods(g: Game, c: Club): void {
  for (const d of c.commerce?.deals ?? []) {
    const { target, why } = moodTarget(g, c, d);
    d.mood = d.mood == null ? Math.round(target) : Math.round(d.mood + (target - d.mood) * 0.35);
    d.moodWhy = why;
    if (d.moodAdj) { d.moodAdj = Math.round(d.moodAdj * 0.75); if (Math.abs(d.moodAdj) < 2) d.moodAdj = undefined; }
  }
}

/** Stimmung zur Anzeige (fehlt sie noch: Zielwert). */
export function moodOf(g: Game, c: Club, d: SponsorDeal): { mood: number; why: SponsorMoodReason[] } {
  if (d.mood != null) return { mood: d.mood, why: d.moodWhy ?? [] };
  const t = moodTarget(g, c, d);
  return { mood: Math.round(t.target), why: t.why };
}

/** Stimmung um `delta` verschieben (Entscheidung), wirkt als Nachwirkung weiter. */
export function nudgeMood(d: SponsorDeal, delta: number): void {
  d.mood = clamp((d.mood ?? 55) + delta, 0, 100);
  d.moodAdj = clamp((d.moodAdj ?? 0) + delta * 0.6, -20, 20);
}
