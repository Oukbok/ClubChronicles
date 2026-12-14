// =============================================================================
// ANSEHEN ALLER LIGEN (Wunsch Pascal 11/2026: Wettbewerbe › Ligensystem › Ligaansehen)
// -----------------------------------------------------------------------------
// Eine Zeile je höchster Liga (Europa, Übersee, Heimatland): Ansehen 0–100 aus `WorldCountry.rep`
// (engine/leagueRep.ts bzw. game/overseasLeagues.ts), ohne Option „Entwicklung der Ligen“ bzw. für das
// Heimatland die historische Zielkurve (data/leagueReputation.ts); Veränderung zur Vorsaison und über
// fünf Saisons aus `repHist`, sonst aus der Kurve; Kaufkraft als Stufe (game/worldInvestors.ts).
// Nur Anzeige – liest den Spielstand.
// =============================================================================
import type { Game } from './state';
import { homeCountryKey } from './state';
import { seasonStartYear } from '../data/timeline';
import { repTargetAt } from '../data/leagueReputation';
import { COUNTRY_BY_KEY } from '../data/world/countries';
import { leagueName } from '../data/leagueNames';
import { activeInvestors, leaguePower } from './worldInvestors';
import { overseasRep } from './overseasLeagues';
import { homeLeagueRep } from './leagueRepGame';
import { lowerTierReps } from './leagueRepTiers';
import type { TierStatus } from '../data/tierStatus';

export interface LeagueRepRow {
  /** Zeilenschlüssel: Land (1. Liga) bzw. `Land#Ebene`. */
  key: string;
  /** Hintergrund-Schlüssel des Landes (Flagge, Länderprofil). */
  country: string;
  /** Ebene 1–4. */
  tier: number;
  /** Profi-Status der Ebene (1. Liga = Profis). */
  status: TierStatus;
  /** Ländername für die Anzeige. */
  land: string;
  league: string;
  rep: number;
  /** Veränderung zur Vorsaison (null = unbekannt). */
  d1: number | null;
  /** Veränderung über fünf Saisons. */
  d5: number | null;
  /** Kaufkraft-Stufe 1–5. */
  money: 1 | 2 | 3 | 4 | 5;
  overseas: boolean;
  /** Heimatland (alle Ebenen). */
  home: boolean;
  /** Liga des eigenen Vereins (markierte Zeile). */
  own: boolean;
}

/** Kaufkraft je Ebene tiefer (Anteil der Ebene darüber; englische 2. Liga ≈ ein Drittel der 1. Liga an Umsatz). */
const LOWER_MONEY = 0.35;

export const MONEY_LABEL = ['', 'sehr gering', 'gering', 'mittel', 'hoch', 'sehr hoch'] as const;
const moneyStep = (v: number): LeagueRepRow['money'] => (v >= 1.6 ? 5 : v >= 1.1 ? 4 : v >= 0.7 ? 3 : v >= 0.45 ? 2 : 1);
const r1 = (v: number) => Math.round(v * 10) / 10;

export function leagueRepRows(g: Game): LeagueRepRow[] {
  const year = seasonStartYear(g.season);
  const homeKey = homeCountryKey(g);
  const out: LeagueRepRow[] = [];
  const ownTier = g.leagues?.playerDivision?.tier ?? 1;
  const add = (key: string, rep: number, hist: number[] | undefined, overseas: boolean, home: boolean, maxTier: number) => {
    const h = hist ?? [];
    const curve = (y: number) => (overseas ? overseasRep(g, key, y) : repTargetAt(key, y));
    const d1 = h.length >= 2 ? rep - h[h.length - 2] : curve(year) - curve(year - 1);
    const d5 = h.length >= 6 ? rep - h[h.length - 6] : curve(year) - curve(year - 5);
    const cc = COUNTRY_BY_KEY[key]?.cc ?? key;
    const land = COUNTRY_BY_KEY[key]?.name ?? key;
    const pw = leaguePower(g, key, year);
    out.push({ key, country: key, tier: 1, status: 'pro', land, league: leagueName(cc, 1, year), rep: r1(rep), d1: r1(d1), d5: r1(d5), money: moneyStep(pw), overseas, home, own: home && ownTier === 1 });
    if (maxTier < 2) return;
    // Untere Ebenen (game/leagueRepTiers.ts): gleiche Regel für heute, Vorjahr und vor fünf Jahren.
    const now = lowerTierReps(cc, rep, pw, year, maxTier);
    const p1 = lowerTierReps(cc, rep - d1, leaguePower(g, key, year - 1), year - 1, maxTier);
    const p5 = lowerTierReps(cc, rep - d5, leaguePower(g, key, year - 5), year - 5, maxTier);
    now.forEach((x, i) => {
      const tier = i + 2;
      out.push({ key: `${key}#${tier}`, country: key, tier, status: x.status, land, league: leagueName(cc, tier, year), rep: r1(x.rep), d1: r1(x.rep - p1[i].rep), d5: r1(x.rep - p5[i].rep), money: moneyStep(pw * LOWER_MONEY ** (tier - 1)), overseas, home, own: home && tier === ownTier });
    });
  };
  for (const c of Object.values(g.world?.countries ?? {})) {
    if (!c.active || c.name === homeKey || !c.tiers[0]?.length) continue;
    const maxTier = c.tiers[1]?.length ? 2 + (c.deep ?? []).filter((d) => d.ids.length).length : 1;
    add(c.name, c.rep ?? (c.ovs ? overseasRep(g, c.name, year) : repTargetAt(c.name, year)), c.rep != null ? c.repHist : undefined, !!c.ovs, false, maxTier);
  }
  add(homeKey, homeLeagueRep(g, year), undefined, false, true, homeMaxTier(g));
  return out.sort((a, b) => b.rep - a.rep || a.land.localeCompare(b.land, 'de'));
}

/** Zahl der Ebenen im Heimatland (eigene Ligen unter 100, ohne Unterbau; DDR zählt nicht). */
function homeMaxTier(g: Game): number {
  const lg = g.leagues;
  if (!lg?.playerDivision) return 1;
  const tiers = [lg.playerDivision, ...(lg.otherDivisions ?? [])].map((d) => d.tier).filter((t) => t >= 1 && t < 100);
  return Math.min(4, Math.max(1, ...tiers));
}

/** Aktive Investoren (Box neben der Tabelle). */
export const investorRows = (g: Game) => activeInvestors(g, seasonStartYear(g.season));
