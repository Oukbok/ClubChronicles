// =============================================================================
// LIGARUF JE LAND — Entwicklung der Ligen (frei oder historisch)
// -----------------------------------------------------------------------------
// Jedes Hintergrund-Land (engine/world.ts) bekommt einen Ligaruf 0–100. Er bestimmt
// das Landesniveau (`countryLevel` = repBase + REP_LEVEL_K × rep) und damit die
// Zielstärke aller Vereine des Landes – also Europapokal-Erfolg, Koeffizient und
// Startplätze. Beim Anlegen wird `repBase` so gewählt, dass das Niveau im Startjahr
// genau dem bisherigen entspricht (gleicher Start wie ohne Option).
//
// Saisonwechsel (aus advanceWorldSeason, nach den Koeffizienten, vor der Stärke):
//   1. Frei (beide Modi): Die Länder werden nach der Fünfjahreswertung gereiht (dein
//      Heimatland zählt mit). Rang k „verdient“ den k-höchsten Ruf, den es in diesem
//      Jahr historisch gab (die Rufleiter bleibt so breit wie in der Geschichte – wer
//      oben steht, entscheidet allein der Europapokal). Der Ruf geht 20 % des Wegs
//      dorthin (in den ersten Jahren anteilig weniger, solange die Wertung noch keine
//      fünf Saisons hat), dazu 2 % zurück zur eigenen Grundgröße beim Start und ein
//      kleiner Zufall (Wirtschaft, Generationen).
//   2. Lebendige Geschichte (Standard, `standard`): kleine Auf-/Abwertung am Saisonende – STD_PULL = 10 %
//      der Abweichung zur Zielkurve, höchstens STD_MAX_STEP = 2 Ruf-Punkte je Saison – für ALLE Länder gleich.
//      Keine Überraschungsländer mehr (Wunsch Pascal 30.11.2026); ein in alten Spielständen gesetztes
//      `WorldCountry.repSurprise` wird ignoriert. `pickSurprises` bleibt nur für alte Tests/Werkzeuge.
//   3. Nur Historisch: Danach wird ein Teil der Abweichung zur historischen Zielkurve
//      (data/leagueReputation.ts) abgebaut – HIST_PULL = 30 % (mindestens ein Viertel:
//      20 Punkte über der Kurve → mindestens −5, netto nach Schritt 1), symmetrisch auch nach oben.
// Skala (Wunsch Pascal 11/2026): Zielkurve und Leiter sind gestaucht (beste Liga ≈ 90,
// data/leagueReputation.ts SKALA); bis 100 kommt nur, wer mehrere Jahre fast alle Europapokale
// gewinnt (Zuschlag `dominanceBonus`, engine/leagueRepTitles.ts – auf verdienten Ruf und Zielkurve).
// Das Landesniveau rechnet mit dem wieder aufgespreizten Wert (`expandRep`).
// Das Heimatland (volle Kader) wird nie verändert: Es zählt nur für die Reihung, seine
// Stärke kommt aus den echten Kadern.
// =============================================================================
import { expandRep, repTargetAt } from '../data/leagueReputation';
import { dominanceBonus, HOME_TITLE_KEY } from './leagueRepTitles';
import { historicFade } from '../data/historicStrength';
import { coefSum, legacyCountryLevel, REP_LEVEL_K, type WorldCountry, type WorldState } from './world';

export type LeagueRepMode = 'free' | 'standard' | 'historic';

/** Anteil des Wegs zum „verdienten“ Ruf je Saison (bei voller Fünfjahreswertung). */
export const FREE_PULL = 0.2;
/** Rückzug zur Grundgröße des Landes beim Start je Saison. */
export const STRUCT_PULL = 0.02;
/** Zufall je Saison (Standardabweichung in Ruf-Punkten). */
export const REP_NOISE = 1;
/** Historisch: Anteil der Abweichung zur Zielkurve, der je Saison abgebaut wird (≥ 0,25). */
export const HIST_PULL = 0.3;
/** Historisch: so viel der Abweichung wird je Saison mindestens abgebaut – netto, nach dem freien Schritt. */
export const MIN_SHARE = 0.25;

/** Lebendige Geschichte: Anteil der Abweichung zur (verschobenen) Zielkurve je Saison. */
export const STD_PULL = 0.1;
/** Lebendige Geschichte: höchstens so viel Auf-/Abwertung je Saison durch die Lenkung (Ruf-Punkte). */
export const STD_MAX_STEP = 2;
/** Lebendige Geschichte: Zahl der Überraschungsländer und Spanne ihrer Kurvenverschiebung. */
export const SURPRISE_COUNT = 3;
export const SURPRISE_SHIFT: [number, number] = [8, 14];

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}
function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const gauss = (r: () => number) => Math.sqrt(-2 * Math.log(r() || 1e-9)) * Math.cos(2 * Math.PI * r());

/** Ligaruf eines Landes anlegen (historischer Wert im Jahr, Niveau bleibt unverändert). */
export function initCountryRep(c: WorldCountry, year: number): void {
  if (c.rep != null && c.repBase != null) return;
  const t = repTargetAt(c.name, year);
  c.repBase = legacyCountryLevel(c, year) - REP_LEVEL_K * expandRep(t);
  c.rep = Math.round(t * 10) / 10;
  c.repStart = c.rep;
  c.repHist = [];
}

/** Alle aktiven Länder mit Ligaruf versehen (Spielstart). */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function initLeagueRep(w: WorldState, year: number, _mode?: LeagueRepMode, _salt = ''): void {
  for (const c of Object.values(w.countries)) if (c.active) initCountryRep(c, year);
}

/**
 * Überraschungsländer (nur „Lebendige Geschichte“): zwei Aufsteiger aus dem Mittelfeld (Rang 6–24 der
 * historischen Kurve im Startjahr) und ein Absteiger aus der Spitze (Rang 2–9). Feste Saat je Spiel.
 */
export function pickSurprises(w: WorldState, year: number, salt: string): string[] {
  const rows = Object.values(w.countries).filter((c) => c.active && !c.ovs)
    .map((c) => ({ c, t: repTargetAt(c.name, year) }))
    .sort((a, b) => b.t - a.t || a.c.name.localeCompare(b.c.name));
  if (rows.some((x) => x.c.repSurprise != null)) return rows.filter((x) => x.c.repSurprise).map((x) => x.c.name);
  const r = rng(hash(`surprise|${year}|${salt}`));
  const draw = (lo: number, hi: number, taken: Set<string>) => {
    const pool = rows.slice(lo, hi).filter((x) => !taken.has(x.c.name));
    return pool.length ? pool[Math.floor(r() * pool.length)].c : null;
  };
  const taken = new Set<string>();
  const out: string[] = [];
  for (let i = 0; i < SURPRISE_COUNT; i++) {
    const down = i === SURPRISE_COUNT - 1;
    const c = down ? draw(1, 9, taken) : draw(5, 24, taken);
    if (!c) continue;
    taken.add(c.name);
    const shift = SURPRISE_SHIFT[0] + r() * (SURPRISE_SHIFT[1] - SURPRISE_SHIFT[0]);
    c.repSurprise = Math.round((down ? -shift : shift) * 10) / 10;
    out.push(c.name);
  }
  return out;
}

/** Verdienter Ruf je Land aus der Fünfjahreswertung (Rang k → k-höchster historischer Ruf des Jahres). */
export function earnedReputation(w: WorldState, year: number, homeKey: string | null): Record<string, number> {
  const rows = Object.values(w.countries).filter((c) => c.active && !c.ovs)
    .map((c) => ({ key: c.name, coef: coefSum(c.coef), rep: c.rep ?? repTargetAt(c.name, year) }));
  if (homeKey && !w.countries[homeKey]) rows.push({ key: homeKey, coef: coefSum(w.germanCoef), rep: repTargetAt(homeKey, year) });
  rows.sort((a, b) => b.coef - a.coef || b.rep - a.rep || a.key.localeCompare(b.key));
  const ladder = rows.map((x) => repTargetAt(x.key, year)).sort((a, b) => b - a);
  const out: Record<string, number> = {};
  // Leiter gestaucht (beste Liga ≈ 90); die letzten Punkte bis 100 nur über Dominanz (engine/leagueRepTitles.ts).
  rows.forEach((x, i) => { out[x.key] = Math.min(100, ladder[i] + dominanceBonus(w, x.key === homeKey ? HOME_TITLE_KEY : x.key)); });
  return out;
}

/**
 * Ligaruf am Saisonwechsel fortschreiben. `year` = Kalenderjahr des Saisonendes (= Startjahr der
 * neuen Saison), `homeKey` = Hintergrund-Schlüssel des Heimatlandes (wird nie verändert).
 */
export function seasonLeagueRep(w: WorldState, year: number, mode: LeagueRepMode, homeKey: string | null): void {
  for (const c of Object.values(w.countries)) if (c.active) initCountryRep(c, year);
  const earned = earnedReputation(w, year, homeKey);
  for (const c of Object.values(w.countries)) {
    if (!c.active || c.rep == null || c.ovs) continue; // Übersee-Ligen: game/overseasLeagues.ts
    const r = rng(hash(`rep|${year}|${c.name}`));
    const full = Math.min(5, c.coef.length) / 5;
    // Ursachen getrennt festhalten (Anzeige Ligaansehen › „Was das Ansehen bewegt“, Wunsch Pascal 14.12.2026).
    const domB = earned[c.name] != null ? dominanceBonus(w, c.name) : 0;
    const eu = FREE_PULL * full * ((earned[c.name] ?? c.rep) - domB - c.rep);
    const dom = FREE_PULL * full * domB;
    const base = STRUCT_PULL * ((c.repStart ?? c.rep) - c.rep);
    const luck = gauss(r) * REP_NOISE;
    const v0 = c.rep + eu + dom + base + luck;
    let v = v0;
    if (mode === 'standard') {
      // Kleine Auf-/Abwertung aller Länder Richtung Kurve, höchstens ±STD_MAX_STEP.
      const fade = historicFade(year);
      const target = clamp(repTargetAt(c.name, year) + dominanceBonus(w, c.name), 0, 100);
      v += clamp((target - v) * STD_PULL * fade, -STD_MAX_STEP, STD_MAX_STEP);
    } else if (mode === 'historic') {
      // Nach den echten Daten (2025) läuft die Lenkung aus (Halbwertszeit 25 Jahre, historicFade) –
      // sonst bliebe die Rangordnung von 2025 bis 2075 eingefroren.
      const fade = historicFade(year);
      const target = Math.min(100, repTargetAt(c.name, year) + dominanceBonus(w, c.name));
      v -= (v - target) * HIST_PULL * fade;
      // Zusage: Mindestens ein Viertel der Abweichung vom Saisonbeginn wird tatsächlich abgebaut –
      // auch wenn das Land gerade alles gewinnt (20 über der Kurve → mindestens −5).
      const dev0 = c.rep - target;
      if (dev0 > 0) v = Math.min(v, c.rep - dev0 * MIN_SHARE * fade);
      else if (dev0 < 0) v = Math.max(v, c.rep - dev0 * MIN_SHARE * fade);
    }
    const before = c.rep;
    c.rep = Math.round(clamp(v, 0, 100) * 10) / 10;
    (c.repHist ??= []).push(c.rep);
    while (c.repHist.length > 10) c.repHist.shift();
    // Lenkung Richtung Geschichte = alles nach den eigenen Ursachen, dazu Rundung/Grenzen.
    const hist = c.rep - before - (eu + dom + base + luck);
    const r1 = (x: number) => Math.round(x * 10) / 10;
    (c.repWhy ??= []).push([year, r1(eu), r1(dom), r1(mode === 'free' ? 0 : hist), r1(base), r1(luck + (mode === 'free' ? hist : 0))]);
    while (c.repWhy.length > 10) c.repWhy.shift();
  }
}
