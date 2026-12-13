// =============================================================================
// STADIONUMFELD: die Plätze rund ums Stadion (Kassen, Würstchenbuden, Fanshop,
// Megastore, Parkplätze, Haltestelle, Hospitality, Vereinsheim, Fan-Zone, Museum)
// mit ihrem aktuellen Ausbau. Logik: engine/grounds.ts und engine/infrastructure.ts.
// Lage und Aussehen im 3D-Modell: src/stadium3d/venues.ts.
// =============================================================================
import type { Club } from '../../../types';
import type { GroundsModuleKey } from '../../../types/grounds';

export type VenueGroup = 'gastro' | 'handel' | 'anreise' | 'vip' | 'tickets';
export type VenueKey = 'catering' | 'merchandising' | 'tickets' | GroundsModuleKey;
export interface Venue {
  key: VenueKey;
  name: string;
  group: VenueGroup;
  /** Einrichtung (infrastructure), Umfeld-Modul (grounds) oder Ticketverkauf (Preise). */
  kind: 'facility' | 'grounds' | 'tickets';
  level: number;
  max: number;
}

export const VENUE_GROUPS: { key: VenueGroup; name: string }[] = [
  { key: 'gastro', name: 'Gastronomie' }, { key: 'handel', name: 'Handel' }, { key: 'anreise', name: 'Anreise' }, { key: 'vip', name: 'Hospitality' },
];

const lvl = (club: Club, k: GroundsModuleKey) => club.grounds?.modules[k]?.level ?? 0;
const GM = (k: GroundsModuleKey) => ({ megastore: 3, hospitality: 3, parking: 4, vereinsheim: 3, fanZone: 2, museum: 2, transit: 4 } as Record<string, number>)[k] ?? 3;

/** Alle Plätze rund ums Stadion mit aktuellem Ausbau. */
export function venuesOf(club: Club, year: number): Venue[] {
  const v: Venue[] = [
    { key: 'tickets', name: 'Kassen', group: 'tickets', kind: 'tickets', level: 1, max: 1 },
    { key: 'catering', name: 'Würstchenbuden', group: 'gastro', kind: 'facility', level: club.infrastructure?.catering ?? 1, max: 5 },
    { key: 'merchandising', name: 'Fanshop', group: 'handel', kind: 'facility', level: club.infrastructure?.merchandising ?? 1, max: 5 },
    { key: 'megastore', name: 'Megastore', group: 'handel', kind: 'grounds', level: lvl(club, 'megastore'), max: GM('megastore') },
    { key: 'parking', name: 'Parkplätze', group: 'anreise', kind: 'grounds', level: lvl(club, 'parking'), max: GM('parking') },
    { key: 'transit', name: 'ÖPNV', group: 'anreise', kind: 'grounds', level: lvl(club, 'transit'), max: GM('transit') },
    { key: 'hospitality', name: 'Hospitality', group: 'vip', kind: 'grounds', level: lvl(club, 'hospitality'), max: GM('hospitality') },
    { key: 'vereinsheim', name: 'Vereinsheim', group: 'gastro', kind: 'grounds', level: lvl(club, 'vereinsheim'), max: GM('vereinsheim') },
    { key: 'fanZone', name: 'Fan-Zone', group: 'gastro', kind: 'grounds', level: lvl(club, 'fanZone'), max: GM('fanZone') },
    { key: 'museum', name: 'Museum', group: 'handel', kind: 'grounds', level: lvl(club, 'museum'), max: GM('museum') },
  ];
  void year;
  return v;
}
