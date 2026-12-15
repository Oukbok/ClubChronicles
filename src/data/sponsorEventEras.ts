// =============================================================================
// Sponsor-Ereignisse je Epoche (Wunsch Pascal 15.12.2026, Konzept „Sponsoren
// vorzeitig verlängern“): wie oft Partner von sich aus verlängern, Konkurrenten
// abwerben oder Firmen in Schieflage geraten. Spielablauf: game/sponsorEvents.ts.
//
// Grundidee: In den 1970ern war Trikotwerbung jung und die Firmen klein – selten
// Bewegung. Ab den 1990ern (Privatfernsehen, Vermarkter) und erst recht ab 2005
// (Weltmarken, Golf-Staaten, Wettanbieter) wird der Markt hektisch.
// =============================================================================
import type { SponsorIndustry, SponsorSlotId } from '../types/sponsor';

export interface SponsorEra {
  from: number;
  /** Faktor auf alle Ereignis-Chancen (1 = Gegenwart). */
  pace: number;
  /** Höchster Aufschlag eines Abwerbeangebots (Anteil). */
  poachMax: number;
}

export const SPONSOR_ERAS: SponsorEra[] = [
  { from: 1970, pace: 0.25, poachMax: 0.25 },
  { from: 1983, pace: 0.4, poachMax: 0.3 },
  { from: 1992, pace: 0.65, poachMax: 0.4 },
  { from: 2000, pace: 0.85, poachMax: 0.5 },
  { from: 2008, pace: 1, poachMax: 0.6 },
];

export function sponsorEra(year: number): SponsorEra {
  let e = SPONSOR_ERAS[0];
  for (const x of SPONSOR_ERAS) if (year >= x.from) e = x;
  return e;
}

/** Wirtschaftskrisen: Partner dieser Branchen geraten in Schieflage (Jahre einschließlich). */
export interface SponsorCrisis { from: number; to: number; industries: SponsorIndustry[]; cause: string }

export const SPONSOR_CRISES: SponsorCrisis[] = [
  { from: 1975, to: 1975, industries: ['auto', 'chemie'], cause: 'Die Ölkrise drückt auf die Verkäufe.' },
  { from: 1980, to: 1982, industries: ['bau', 'auto', 'elektronik'], cause: 'Hohe Zinsen und die zweite Ölkrise treffen das Geschäft.' },
  { from: 1993, to: 1993, industries: ['bau', 'auto', 'chemie'], cause: 'Nach dem Einheitsboom bricht die Konjunktur ein.' },
  { from: 2001, to: 2002, industries: ['online', 'telekom', 'tech', 'airline'], cause: 'Die Internetblase ist geplatzt, die Werbebudgets schrumpfen.' },
  { from: 2008, to: 2009, industries: ['bank', 'versicherung', 'auto'], cause: 'Die Finanzkrise zwingt den Konzern zum Sparen.' },
  { from: 2020, to: 2021, industries: ['airline', 'handel', 'logistik'], cause: 'Die Pandemie legt das Geschäft lahm.' },
  { from: 2022, to: 2023, industries: ['energie', 'chemie', 'krypto'], cause: 'Energiepreise und Zinswende kosten den Partner viel Geld.' },
];

export function crisisFor(industry: SponsorIndustry, year: number): SponsorCrisis | undefined {
  return SPONSOR_CRISES.find((c) => year >= c.from && year <= c.to && c.industries.includes(industry));
}

/** Flächen, um die Konkurrenten werben (große, sichtbare Verträge). */
export const POACH_SLOTS: SponsorSlotId[] = ['brust', 'ausruester', 'aermel', 'premium', 'copartner', 'banden'];
