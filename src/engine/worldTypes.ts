// Typen und Konstanten der Hintergrund-Welt (engine/world.ts).
import { EuroCompId } from '../data/europe';

/** Ursachen einer Ruf-Veränderung: [Jahr, Europapokal, Titelserie, Geschichte, Grundgröße, Zufall]. */
export type RepWhy = [year: number, eu: number, dom: number, hist: number, base: number, luck: number];

export interface WorldCountry {
  name: string;
  origin: string;
  /** Grundniveau 1975 (Trends werden je Jahr addiert). */
  base: number;
  tier1: number;
  tier2: number;
  /** Liga-Ebenen: [1. Liga, 2. Ebene] mit Vereins-IDs; die 2. Ebene bei mehreren Staffeln Staffel für Staffel hintereinander (`groups`). */
  tiers: string[][];
  /**
   * Staffelgrößen der 2. Ebene in Reihenfolge (Summe = `tiers[1].length`), nur bei mehreren Staffeln
   * (Frankreich bis 1992/93, Portugal bis 1989/90 …; engine/worldSecond.ts). Fehlt = eingleisig (alte Spielstände).
   */
  groups?: number[];
  /** Ungenutzte Städte für Nachrücker. */
  spareCities: string[];
  /** Letzte Endtabelle der 1. Liga (IDs nach Platz). */
  lastTable: string[];
  lastChampion?: string;
  lastCupWinner?: string;
  /** Koeffizienten-Punkte der letzten fünf Saisons (neueste zuletzt). */
  coef: number[];
  /** Meistertitel je Verein (für Chronik/Übersicht). */
  titles: Record<string, number>;
  active: boolean;
  /** Unterbau (Wunsch Pascal): Amateurvereine, die mit den Letzten der 2. Liga tauschen. Optional (alte Spielstände). */
  pool?: string[];
  /** Ligaruf 0–100 (engine/leagueRep.ts, Option „Entwicklung der Ligen“). Fehlt = Landesniveau aus COUNTRY_TRENDS (alte Spielstände). */
  rep?: number;
  /** Landesniveau = repBase + REP_LEVEL_K × rep (beim Anlegen so gewählt, dass das Niveau unverändert bleibt). */
  repBase?: number;
  /** Ligaruf beim Anlegen (Grundgröße des Landes, Option „Frei“). */
  repStart?: number;
  /** Ligaruf der letzten Saisonwechsel (neueste zuletzt, höchstens 10). */
  repHist?: number[];
  /**
   * Ursachen der letzten Saisonwechsel (neueste zuletzt, höchstens 10; engine/leagueRep.ts): [Jahr des Saisonendes,
   * Europapokal, Titelserie, Lenkung Geschichte, Grundgröße, Zufall] in Ruf-Punkten. Fehlt in älteren Spielständen.
   */
  repWhy?: RepWhy[];
  /** Überraschungsland (nur „Lebendige Geschichte“, engine/leagueRep.ts): Verschiebung der Zielkurve in Ruf-Punkten. */
  repSurprise?: number;
  /**
   * Tiefere Ebenen (Wunsch Pascal, engine/worldDeep.ts): [Ebene 3, Ebene 4] mit allen Staffeln hintereinander
   * (`ids`) und den Staffelgrößen (`groups`). Fehlt = nur 1./2. Ebene (alte Spielstände, kleinere Länder).
   * Diese Vereine haben keine Weltspieler-Kader (Spielstand klein).
   */
  deep?: DeepTier[];
  /** Simulierte Tiefe 2–4 nach Rang der Länderwertung (data/world/deepStructure.ts); fehlt = noch nicht festgelegt. */
  depth?: number;
  /**
   * Übersee-Liga (game/overseasLeagues.ts): Landeskürzel der Kontinentaldaten (z. B. 'bra'). Nur 1. Liga,
   * Vereine = Kontinentalvereine `w_ct_…`; nicht in Fünfjahreswertung/Europapokal/Ligaruf-Reihung.
   */
  ovs?: string;
  /** Erste Ligen aller Länder (data/world/leagues): Saison (Startjahr) der letzten Besetzung (Auf-/Abstieg nur einmal je Saison). */
  lg?: number;
}

/** Eine tiefere Ebene eines Hintergrund-Landes: Staffeln hintereinander + Größen. */
export interface DeepTier { ids: string[]; groups: number[] }

export interface WorldClubMeta {
  country: string;
  /** Größe 0..1 (Einzugsgebiet, Tradition, Wirtschaftskraft) – wächst mit Erfolg. */
  size: number;
  /** Natürliche Größe (Stadt, Tradition): dahin kehrt `size` langsam zurück. */
  home: number;
  /** Ursprüngliche natürliche Größe (erste Saison, optional): `home` driftet um sie herum (Realismus 12/2026). */
  home0?: number;
  /** Generationen-Zyklus: goldene und magere Jahre (langsamer Zufallsprozess). */
  cycle: number;
}

export interface WorldSeasonRecord {
  season: string;
  champions: Record<string, string>;
  cupWinners: Record<string, string>;
  /** Abschluss-Reihenfolge der 1. Liga je Land (nur die letzten WORLD_TABLES_KEEP Saisons; optional). */
  tables?: Record<string, string[]>;
  /** Auslandsligen der Saison je Land [1. Liga, 2. Liga bzw. deren Staffeln 1…k] mit allen Ergebnissen (game/worldLeagues.ts; nur die letzten WORLD_TABLES_KEEP Saisons). */
  divs?: Record<string, (LeanDiv | null)[]>;
  /** Tiefere Ebenen der Saison je Land: [Ebene 3, Ebene 4] → Staffeln (engine/worldDeep.ts; nur die letzten WORLD_DEEP_KEEP Saisons). */
  deep?: Record<string, LeanDiv[][]>;
  /** Landespokale der Saison je Land mit allen Runden (game/worldCups.ts; nur die letzten WORLD_TABLES_KEEP Saisons). */
  cups?: Record<string, LeanCup>;
  /** Ligapokale der Saison je Land (data/nationalCups/leagueCups.ts), wie `cups`. */
  lcups?: Record<string, LeanCup>;
  /** Ligapokalsieger je Land. */
  lcupWinners?: Record<string, string>;
  /** Torschützenlisten der Auslandsligen, Schlüssel `Land|Index` (0 = 1. Liga, 1… = Staffeln der 2. Ebene): [Name, Verein, Position, Tore] (nur die letzten WORLD_TABLES_KEEP Saisons). */
  scorers?: Record<string, [string, string, string, number][]>;
  /** Alle Einzelwertungen (beste zehn) je `Land|Ebene` bzw. `Land|cup` (game/worldScorers.ts packStats). */
  pstats?: Record<string, WorldPackedStats>;
  /** Relegation/Play-offs der Saison je Land (game/relegationWorld.ts; nur die letzten WORLD_TABLES_KEEP Saisons). */
  rel?: Record<string, import('../game/relegationCore').RelRecord[]>;
}

/** Zeile einer Wertung: alt [Name, Verein, Position, Wert, Gesicht, Geburtsjahr], kompakt [Nummer in `p`, Wert]. */
export type WorldStatRow = [string, string, string, number, string, number] | [number, number];
/** Bestenlisten einer Liga: Wertung → Zeilen; `p` = Spieler [Name, Verein, Position, Gesicht, Geburtsjahr] (kompaktes Format). */
export interface WorldPackedStats {
  p?: [string, string, string, string, number][];
  goals?: WorldStatRow[]; assists?: WorldStatRow[]; scorer?: WorldStatRow[]; yellow?: WorldStatRow[]; red?: WorldStatRow[]; clean?: WorldStatRow[];
}

/**
 * Schlanke Liga einer Saison: Vereine in Spielplan-Reihenfolge und alle Ergebnisse als Zeichenkette
 * (je Spiel zwei Zeichen Heim-/Gasttore, Basis 36, Spieltag für Spieltag in der Reihenfolge der
 * Paarungen). Spielplan und Termine ergeben sich daraus (kein gespeicherter Spielplan).
 */
export interface LeanDiv {
  ids: string[]; r: string;
  /** Saison im Kalenderjahr (Februar bis November dieses Jahres, data/world/leagues `cal`); fehlt = August bis Mai der Saison. */
  y?: number;
}
/** Laufende Saison einer Auslandsliga: dazu gespielte Spieltage `md` von `n`. */
export interface WorldLiveDiv extends LeanDiv { md: number; n: number }
/**
 * Schlanker Landespokal: Teilnehmer (sortiert) und alle Ergebnisse als Zeichenkette – je Spiel drei Zeichen
 * (Heimtore, Gasttore nach Verlängerung, Entscheidung 0 regulär / 1 n. V. / 2, 3 Elfmeterschießen Heim/Gast).
 * Jede Runde wird neu gelost; die Auslosung ergibt sich fest aus Land, Saison und Runde (kein gespeicherter Baum).
 */
export interface LeanCup {
  ids: string[]; r: string;
  /**
   * Format des Landes beim Anlegen (game/worldCups.ts `fmtCode`): gesetzte Vereine, Hin-/Rückspiel-Runden,
   * Wiederholungsspiele, Rundenzähler. Fehlt = alter Modus (ein Spiel, Verlängerung + Elfmeterschießen).
   * Bei gesetzten Vereinen stehen sie vorne in `ids`.
   */
  f?: string;
}
/** Laufender Landespokal: gespielte Runden `rd` von `n`. */
export interface WorldLiveCup extends LeanCup { rd: number; n: number }
export interface WorldLive {
  season: string; divs: Record<string, WorldLiveDiv>; cups?: Record<string, WorldLiveCup>;
  /** Laufende Ligapokale je Land. */
  lcups?: Record<string, WorldLiveCup>;
  /** Relegation/Play-offs je Land, entschieden nach dem letzten Spieltag (game/relegationWorld.ts); fehlt = noch nicht. */
  rel?: Record<string, import('../game/relegationCore').RelRecord[]>;
}

/** So viele Saisons behält die Welt-Historie die Abschluss-Reihenfolge (Spielstand-Größe). */
export const WORLD_TABLES_KEEP = 10;
/** So viele Saisons behält die Welt-Historie die Ergebnisse der tieferen Ebenen (viele Staffeln, Spielstand-Größe). */
export const WORLD_DEEP_KEEP = 3;

export interface WorldState {
  version: 1;
  countries: Record<string, WorldCountry>;
  meta: Record<string, WorldClubMeta>;
  /** Koeffizient Deutschlands (gleiche Wertung, für die Rangliste). */
  germanCoef: number[];
  /** Europapokal-Starter der aktuellen Saison (ausländische IDs je Wettbewerb). */
  participants: Record<EuroCompId, string[]> | null;
  history: WorldSeasonRecord[];
  /** Laufende Saison aller Auslandsligen, Spieltag für Spieltag (game/worldLeagues.ts). */
  live?: WorldLive;
  /**
   * Kalenderjahr-Ligen (game/worldLeagues.ts): zuletzt beendete Saison je Land, bis der Saisonwechsel im Sommer sie als
   * Endtabelle an die Welt gibt. Fehlt = keine.
   */
  calDone?: Record<string, LeanDiv>;
  /** Endplätze aller Auslandsvereine über die ganze Geschichte (engine/worldPlaces.ts); fehlt = alter Spielstand vor der Nachrüstung. */
  places?: import('./worldPlaces').WorldPlaces;
  /** Titelanteile im Europapokal der letzten fünf Saisons je Land (engine/leagueRepTitles.ts); fehlt = noch keine gezählt. */
  repTitles?: import('./leagueRepTitles').RepTitleSeason[];
  /** Skala des Ligarufs: 2 = gestaucht (data/leagueReputation.ts SKALA); fehlt = alter Spielstand, Umrechnung in migrateLeagueRep. */
  repV?: 2;
  nextId: number;
}

/** Auslandsverein (Europa-Simulation) statt deutscher Verein? */
/** Auslandsverein (Europapokal `eu_`, Weltdaten `w_`, andere Kontinente `w_ct_`). */
export const isForeignId = (id: string) => id.startsWith('eu_') || id.startsWith('w_');
