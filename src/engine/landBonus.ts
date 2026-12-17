// =============================================================================
// NACHBAR-BONI IM VEREINSVIERTEL (Konzept „Vereinsviertel“, Wunsch Pascal
// 17.12.2026: Planen soll Spaß machen, keine Strafen, nur Boni).
//
// Zwei Gebäude helfen sich, wenn sie auf demselben oder auf angrenzenden eigenen
// Grundstücken stehen. Anlagen auf dem Vorplatz (z. B. Parkplätze) gelten als
// Nachbarn der ersten Reihe. Wirkung: Aufschlag auf die Monatseinnahme eines
// Gebäudes, auf die Fan-Stimmung oder auf die Auslastung. Kein Spielstandfeld:
// alles folgt aus `land.sites` und den Stufen.
// =============================================================================
import type { ClubGrounds, GroundsModuleKey } from '../types/grounds';
import { GROUNDS_BY_KEY } from '../data/groundsCatalog';
import { HOME, LAND_BY_ID } from './landMap';

export interface BonusDef {
  id: string;
  /** Gebäude, das den Bonus bekommt, und seine möglichen Partner. */
  a: string; b: string[];
  title: string;
  text: string;
  /** Aufschlag auf die Monatseinnahme von `a` (Anteil). */
  monthly?: number;
  /** Punkte Fan-Stimmung. */
  mood?: number;
  /** Anteil Auslastung. */
  att?: number;
}

export const BONUSES: BonusDef[] = [
  { id: 'hotelTraining', a: 'hotel', b: ['trainingCenter', 'performanceCenter'], title: 'Gastmannschaften übernachten',
    text: 'Mannschaften im Trainingslager wohnen im Hotel und trainieren nebenan.', monthly: 0.2 },
  { id: 'hallParking', a: 'eventHall', b: ['parking', 'busPark'], title: 'Besucher parken nebenan',
    text: 'Konzert- und Messegäste finden direkt neben der Halle einen Parkplatz.', monthly: 0.15 },
  { id: 'hallMobility', a: 'eventHall', b: ['mobility'], title: 'Mit Rad und Bahn zur Halle',
    text: 'Leihräder und Ladesäulen neben der Halle bringen zusätzliche Besucher.', monthly: 0.08 },
  { id: 'officeHotel', a: 'office', b: ['hotel'], title: 'Geschäftsreisende',
    text: 'Mieter im Geschäftshaus bringen ihre Gäste im Hotel nebenan unter und zahlen dafür mehr Miete.', monthly: 0.1 },
  { id: 'officeHall', a: 'office', b: ['eventHall'], title: 'Messen nebenan',
    text: 'Firmen mieten Büros neben der Halle, in der ihre Messen stattfinden.', monthly: 0.1 },
  { id: 'solarNeighbour', a: 'solar', b: ['eventHall', 'hotel', 'office'], title: 'Strom für die Nachbarn',
    text: 'Der Solarpark liefert direkt ins Nachbargebäude, das spart Netzentgelte.', monthly: 0.25 },
  { id: 'bolzYouth', a: 'bolzplatz', b: ['youthAcademy', 'nlz'], title: 'Talente aus dem Viertel',
    text: 'Die Jugendtrainer sehen die Kinder auf dem Bolzplatz spielen; das Viertel steht hinter dem Verein.', mood: 0.3 },
  { id: 'storeParking', a: 'megastore', b: ['parking', 'busPark', 'mobility'], title: 'Einkaufen vor dem Anpfiff',
    text: 'Wer neben dem Megastore parkt, geht vor dem Spiel noch schnell hinein.', monthly: 0.12 },
  { id: 'fanHouseBolz', a: 'fanProject', b: ['bolzplatz'], title: 'Treffpunkt für die Jugend',
    text: 'Das Fanhaus neben dem Bolzplatz holt junge Fans von der Straße; die Szene wird ruhiger.', mood: 0.4 },
  { id: 'fanHouseBus', a: 'fanProject', b: ['busPark'], title: 'Fanbetreuung am Busparkplatz',
    text: 'Die Sozialarbeiter empfangen die Gästefans gleich am Bus; das entspannt den Spieltag.', mood: 0.3 },
  { id: 'mobilityPark', a: 'mobility', b: ['parking', 'busPark'], title: 'Umsteigen am Parkplatz',
    text: 'Wer mit dem Auto kommt, steigt am Parkplatz aufs Leihrad um; die Anreise wird leichter.', att: 0.004 },
];

const isModule = (key: string) => !!GROUNDS_BY_KEY[key as GroundsModuleKey];

/** Grundstücke eines Gebäudes; ein gebautes Umfeld-Modul ohne Grundstück steht auf dem Vorplatz (`home`). */
function placesOf(gr: ClubGrounds, key: string): string[] {
  const on = Object.entries(gr.land?.sites[key] ?? {}).filter(([, n]) => n > 0).map(([id]) => id);
  if (on.length) return on;
  return isModule(key) && (gr.modules[key as GroundsModuleKey]?.level ?? 0) > 0 ? [HOME] : [];
}
const near = (p: string, q: string) => p === q || (p !== HOME && LAND_BY_ID[p]?.next.includes(q)) || (q !== HOME && LAND_BY_ID[q]?.next.includes(p));
const touch = (ps: string[], qs: string[]) => ps.some((p) => qs.some((q) => near(p, q)));

export interface ActiveBonus { def: BonusDef; partner: string; plots: string[] }

/** Boni, die heute wirken: `a` steht auf einem eigenen Grundstück und ein Partner daneben (je Bonus einmal). */
export function activeBonuses(gr: ClubGrounds): ActiveBonus[] {
  if (!gr.land) return [];
  const out: ActiveBonus[] = [];
  for (const def of BONUSES) {
    const pa = placesOf(gr, def.a).filter((p) => p !== HOME);
    if (!pa.length) continue;
    for (const b of def.b) {
      const pb = placesOf(gr, b);
      if (pb.length && touch(pa, pb)) { out.push({ def, partner: b, plots: pb.filter((p) => p !== HOME) }); break; }
    }
  }
  return out;
}

/** Welche Boni ein Gebäude `key` auf dem Grundstück `plot` auslösen würde (für sich selbst oder für einen Nachbarn). */
export function bonusesAt(gr: ClubGrounds, key: string, plot: string): ActiveBonus[] {
  if (!gr.land) return [];
  const out: ActiveBonus[] = [];
  for (const def of BONUSES) {
    if (def.a === key) {
      for (const b of def.b) {
        const pb = placesOf(gr, b);
        if (pb.length && touch([plot], pb)) { out.push({ def, partner: b, plots: pb.filter((p) => p !== HOME) }); break; }
      }
    } else if (def.b.includes(key)) {
      const pa = placesOf(gr, def.a).filter((p) => p !== HOME);
      if (pa.length && touch(pa, [plot]) && !activeBonuses(gr).some((x) => x.def.id === def.id)) out.push({ def, partner: def.a, plots: pa });
    }
  }
  return out;
}

/** Aufschlag auf die Monatseinnahme eines Gebäudes. */
export function monthlyBonus(gr: ClubGrounds, key: string): { def: BonusDef; pct: number }[] {
  return activeBonuses(gr).filter((x) => x.def.a === key && x.def.monthly).map((x) => ({ def: x.def, pct: x.def.monthly! }));
}

/** Name eines Gebäudes oder einer Einrichtung für Texte. */
export const BONUS_NAMES: Record<string, string> = {
  trainingCenter: 'Trainingszentrum', performanceCenter: 'Leistungszentrum', youthAcademy: 'Jugendakademie', nlz: 'Nachwuchsleistungszentrum',
  parking: 'Parkplatz', busPark: 'Busparkplatz', mobility: 'Mobilitätsstation', hotel: 'Vereinshotel', office: 'Geschäftshaus',
  eventHall: 'Veranstaltungshalle', solar: 'Solarpark', bolzplatz: 'Bolzplatz', megastore: 'Megastore', fanProject: 'Fanhaus',
};
