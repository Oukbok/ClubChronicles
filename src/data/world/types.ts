// =============================================================================
// Weltdaten 1975–2025: echte (verfremdete) Vereine und Ligazusammensetzung je Saison.
// Format und Regeln: docs/specs/WORLD_DATA_SPEC.md. Echte Namen nur in docs/research/world-clubs-<cc>.md.
// =============================================================================
export type EuroComp = 'ec' | 'cwc' | 'uefa' | 'cl' | 'el' | 'ecl';

export interface RealClub {
  /** `<cc>-<slug>` aus dem verfremdeten Namen; nie ändern (Spielstände). Deutschland: vorhandene IDs. */
  id: string;
  /** Verfremdeter Name (Stadt [+ Farbe]). */
  name: string;
  /** Drei Großbuchstaben. */
  short: string;
  /** Deutscher Ortsname, wo üblich. */
  city: string;
  colors: { primary: string; secondary: string };
  /** Spätere (verfremdete) Namen ab Jahr. */
  rename?: [number, string][];
  /** Optional (Datensatz/Editor): Gründungsjahr, Stadion und Plätze – gelten, wenn der Verein im Heimatland
   *  des Spielers spielt. Fehlt = Stadtname/Ansehen bestimmen sie (game/worldCompose.ts `toTier1Seed`). */
  founded?: number;
  stadium?: string;
  capacity?: number;
  /** Optional: Gestaltung des Stadions (Sitzfarben je Tribüne, Schriftzüge), Voreinstellung im Spiel (engine/stadiumLook.ts). */
  look?: import('../../types').StadiumLook;
}

export interface SeasonRow {
  /** 1. Liga in Reihenfolge der Abschlusstabelle (Platz 1 = Meister). */
  t1: string[];
  /** 2. Liga (Top-8-Länder, DDR), Reihenfolge wenn bekannt. */
  t2?: string[];
  /** Zweite Staffel der 2. Liga (z. B. 2. Bundesliga Süd bis 1980/81). */
  t2b?: string[];
  cup?: string;
  cupFinalist?: string;
  /** Teilnehmer des Landes an den Europapokalen DIESER Saison. */
  euro?: Partial<Record<EuroComp, string[]>>;
  note?: string;
}
