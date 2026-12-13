// =============================================================================
// STADION – VERANSTALTUNGEN (Stadion in 3D, Etappe 8). Das Stadion verdient
// auch ohne Fußball Geld: ein Leichtathletik-Sportfest (nur mit Laufbahn) und
// Konzerte im Sommer (ab 1978, ab 20.000 Plätzen; mit den Jahren mehr Termine).
// Konzerte bringen am meisten, ruinieren aber den Rasen (Kosten für neuen
// Rollrasen) und die Fans murren ein wenig. Abgerechnet wird einmal im Jahr im
// Juli (game/stadiumEvents.ts). Beträge in 1975-Basis.
// =============================================================================
import type { Club } from '../types';
import { extrasOf } from './stadiumExtras';

export type StadiumEventKey = 'athletics' | 'concerts';
export const CONCERT_FROM = 1978;
export const CONCERT_MIN_CAP = 20000;

export interface StadiumEventOffer {
  key: StadiumEventKey;
  name: string;
  text: string;
  /** Möglich in diesem Jahr und Stadion; sonst steht in `why`, was fehlt. */
  available: boolean; why?: string;
  /** Termine je Sommer, Einnahme und Kosten zusammen (1975-Basis), Wirkung auf die Fanstimmung. */
  count: number; incomeBase: number; costBase: number; mood: number;
}

/** Konzerte je Sommer: erst einzelne große Abende, später ganze Tourneen. */
export const concertsPerYear = (year: number): number => (year < CONCERT_FROM ? 0 : year < 1990 ? 1 : year < 2005 ? 2 : 3);
const r500 = (v: number) => Math.round(v / 500) * 500;

export function stadiumEventOffers(club: Club, year: number): StadiumEventOffer[] {
  const st = club.stadium;
  const cap = st.capacity + (st.blockProject?.capacityLoss ?? 0);
  const track = extrasOf(club, year).track;
  const n = concertsPerYear(year);
  const fee = r500(cap * 0.6);
  return [
    {
      key: 'athletics', name: 'Leichtathletik-Sportfest', count: 1, incomeBase: r500(4000 + cap * 0.25), costBase: 0, mood: 0,
      text: 'Ein Abend-Sportfest auf der Laufbahn in der Sommerpause. Der Veranstalter zahlt Miete, der Rasen bleibt heil.',
      available: track, why: track ? undefined : 'nur mit Laufbahn',
    },
    {
      key: 'concerts', name: 'Konzerte', count: Math.max(1, n), incomeBase: fee * Math.max(1, n), costBase: r500(fee * 0.2) * Math.max(1, n), mood: -1,
      text: 'Große Konzerte in der Sommerpause. Die Miete ist hoch, aber danach braucht der Platz neuen Rollrasen, und manchen Fans gefällt die Bühne im Strafraum nicht.',
      available: n > 0 && cap >= CONCERT_MIN_CAP,
      why: n === 0 ? `ab ${CONCERT_FROM}` : cap < CONCERT_MIN_CAP ? `ab ${CONCERT_MIN_CAP.toLocaleString('de-DE')} Plätzen` : undefined,
    },
  ];
}
