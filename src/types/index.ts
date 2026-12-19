import type { CupRoundV2 } from './euro2';
// =============================================================================
// Club Chronicles — Zentrale Typ-Definitionen
// 1. Liga Saison 1980/81
// =============================================================================
// Dieses Modul enthält ALLE TypeScript-Interfaces und Types des Spiels.
// Gruppen: Spieler, Verein, Match, Liga, Kalender, Training, Transfer, GameState.
// =============================================================================

// -----------------------------------------------------------------------------
// 1. POSITIONS-SYSTEM
// -----------------------------------------------------------------------------

/**
 * Spielpositionen, seitengenau wie im Football Manager (Libero bleibt für frühe Epochen).
 * TW  = Torwart
 * LIB = Libero (letzter Mann)
 * IV  = Innenverteidiger (in Libero-Systemen als Vorstopper/Manndecker)
 * RV/LV = Rechter/Linker Verteidiger
 * DM  = Defensives Mittelfeld
 * ZM  = Zentrales Mittelfeld
 * RM/LM = Rechter/Linker Mittelfeldspieler
 * OM  = Offensives Mittelfeld / Spielmacher
 * RA/LA = Rechtsaußen/Linksaußen
 * HS  = Hängende Spitze / zweiter Stürmer
 * MS  = Mittelstürmer
 * Alte Kürzel (Spielstände/Datensätze vor Positionen 2.0): VS → IV, AV → RV/LV, FL → RA/LA
 * (Umrechnung `game/positions2Migration.ts`, Einlesen `normalizePosition` in `engine/positions.ts`).
 */
export type Position =
  | 'TW'
  | 'LIB'
  | 'IV'
  | 'RV'
  | 'LV'
  | 'DM'
  | 'ZM'
  | 'RM'
  | 'LM'
  | 'OM'
  | 'RA'
  | 'LA'
  | 'HS'
  | 'MS';

/** Grobe Positionsgruppen für Taktik & Match-Engine. */
export type PositionGroup = 'GK' | 'DEF' | 'MID' | 'ATT';

/** Bevorzugter Fuß eines Spielers. */
export type PreferredFoot = 'left' | 'right' | 'both';

/** Zuordnung Position -> Positionsgruppe. */
export const POSITION_GROUPS: Record<Position, PositionGroup> = {
  TW: 'GK',
  LIB: 'DEF',
  IV: 'DEF',
  RV: 'DEF',
  LV: 'DEF',
  DM: 'MID',
  ZM: 'MID',
  RM: 'MID',
  LM: 'MID',
  OM: 'MID',
  RA: 'ATT',
  LA: 'ATT',
  HS: 'ATT',
  MS: 'ATT',
};

/**
 * Positionsvertrautheit (0–100) eines Spielers: wächst durch Einsätze und
 * Positionstraining, sinkt nach langer Pause langsam (nie unter 50 % des Höchstwerts).
 * Rechnung in `engine/positionSkill.ts`.
 */
export interface PositionSkill {
  /** Aktuelle Vertrautheit je Position (eine Nachkommastelle). */
  v: Partial<Record<Position, number>>;
  /** Höchstwert – nur gespeichert, wo er über dem aktuellen Wert liegt. */
  pk?: Partial<Record<Position, number>>;
  /** Letzter Einsatz/Training je Position (Tage seit 1970, UTC). */
  used?: Partial<Record<Position, number>>;
  /** Tag der Erzeugung (Tage seit 1970) – gilt als letzter Einsatz, solange `used` fehlt. */
  t0: number;
  /** Positionstraining: Zielposition (eine je Spieler). */
  train?: Position;
}

/** Alle Positionen als Array (für Iteration / Auswahl). */
export const ALL_POSITIONS: Position[] = [
  'TW', 'LIB', 'IV', 'RV', 'LV', 'DM', 'ZM', 'RM', 'LM', 'OM', 'RA', 'LA', 'HS', 'MS',
];

// -----------------------------------------------------------------------------
// 2. SPIELER-ATTRIBUTE
// -----------------------------------------------------------------------------

/**
 * Vollständiger Attribut-Satz eines Spielers.
 * Alle Werte auf einer Skala von 1–99 (sofern nicht anders vermerkt).
 */
export interface PlayerAttributes {
  // --- Physisch ---
  /** Aktuelle Fitness / Frische (0–100, dynamisch, sinkt durch Spiele/Training). */
  fitness: number;
  /** Ausdauer / Kondition (maximale Belastbarkeit). */
  stamina: number;
  /** Schnelligkeit / Antritt. */
  speed: number;
  /** Beschleunigung. */
  acceleration: number;
  /** Körperliche Stärke / Zweikampfwucht. */
  strength: number;
  /** Sprungkraft. */
  jumping: number;
  /** Beweglichkeit / Agilität. */
  agility: number;
  /** Balance / Standfestigkeit. */
  balance: number;

  // --- Technisch ---
  /** Allgemeine Technik / Ballkontrolle. */
  technique: number;
  /** Erste Ballannahme. */
  firstTouch: number;
  /** Abschluss / Torschuss. */
  shooting: number;
  /** Schusskraft. */
  shotPower: number;
  /** Distanzschuss. */
  longShots: number;
  /** Passspiel (kurz). */
  passing: number;
  /** Langer Ball / Flanken. */
  longPassing: number;
  /** Crossing / Flankengenauigkeit. */
  crossing: number;
  /** Dribbling. */
  dribbling: number;
  /** Ballkontrolle unter Druck. */
  ballControl: number;
  /** Kopfball. */
  heading: number;

  // --- Defensiv ---
  /** Tackling / Zweikampf defensiv. */
  tackling: number;
  /** Zweikampfverhalten (Marking / Manndeckung). */
  marking: number;
  /** Stellungsspiel defensiv. */
  positioning: number;
  /** Abfangen von Pässen (Interceptions). */
  interceptions: number;

  // --- Mental ---
  /** Erfahrung (0–100, wächst mit Einsätzen/Alter). */
  experience: number;
  /** Spielübersicht / Vision. */
  vision: number;
  /** Nervenstärke / Ruhe am Ball. */
  composure: number;
  /** Konzentration. */
  concentration: number;
  /** Entscheidungsfindung. */
  decisions: number;
  /** Führungsqualität / Leadership. */
  leadership: number;
  /** Arbeitseinsatz / Work Rate. */
  workRate: number;
  /** Aggressivität. */
  aggression: number;
  /** Teamwork / Mannschaftsdienlichkeit. */
  teamwork: number;
  /** Kreativität / Flair. */
  flair: number;
  /**
   * Laufwege (Spielerwerte 2.0, 12/2026): Freilaufen, Starts in den Rücken der Abwehr,
   * Strafraumbesetzung. Alte Spielstände: game/loadMigrations.ts `migrateValueSet2`.
   */
  offTheBall: number;

  // --- Torwart-spezifisch ---
  /** Reflexe (nur relevant für TW). */
  reflexes: number;
  /** Fangsicherheit / Handling (TW). */
  handling: number;
  /** Abschlag / Abwurf (TW). */
  kicking: number;
  /** Strafraumbeherrschung (TW). */
  aerialReach: number;
  /** Eins-gegen-Eins (TW). */
  oneOnOnes: number;
  /** Kommandostärke / Organisation der Abwehr (TW). */
  communication: number;
  /** Ablaufen (TW, 12/2026): Steilpässe hinter die Abwehr vor dem Stürmer erreichen. */
  rushingOut: number;

  // --- Standardsituationen ---
  /** Elfmeter. */
  penalties: number;
  /** Freistöße. */
  freeKicks: number;
  /** Eckbälle. */
  corners: number;
}

/** Namen aller Attribut-Schlüssel (für dynamischen Zugriff / Training). */
export type AttributeKey = keyof PlayerAttributes;

// -----------------------------------------------------------------------------
// 3. VERLETZUNGS-SYSTEM
// -----------------------------------------------------------------------------

/** Schweregrad einer Verletzung. */
export type InjurySeverity = 'minor' | 'moderate' | 'severe' | 'critical';

/** Art der Verletzung. */
export type InjuryType =
  | 'muscle'      // Muskelverletzung / Zerrung
  | 'ligament'    // Bänderverletzung
  | 'bone'        // Knochenbruch
  | 'bruise'      // Prellung
  | 'concussion'  // Gehirnerschütterung
  | 'fatigue'     // Überlastung / Erschöpfung
  | 'illness';    // Krankheit

/** Eine einzelne Verletzung eines Spielers. */
export interface Injury {
  id: string;
  type: InjuryType;
  severity: InjurySeverity;
  /** Menschlich lesbare Bezeichnung (z.B. "Muskelfaserriss Oberschenkel"). */
  description: string;
  /** ISO-Datum, an dem die Verletzung eintrat. */
  startDate: string;
  /** ISO-Datum der voraussichtlichen Rückkehr. */
  expectedReturnDate: string;
  /** Verbleibende Ausfalltage (dynamisch heruntergezählt). */
  daysRemaining: number;
  /** Gesamtdauer in Tagen. */
  totalDays: number;
  /** Diagnose aus dem Verletzungskatalog (data/injuryCatalog.ts); fehlt = alte Verletzung. */
  code?: string;
  /** Gewählte Behandlung (Id aus dem Katalog). */
  treat?: string;
  /** Rückfall einer früheren Verletzung. */
  recur?: boolean;
  /** Früher zurückgeholt (höhere Rückfallgefahr). */
  early?: boolean;
  /** Bleibender Verlust an Schnelligkeit/Antritt/Beweglichkeit (Punkte, wirkt bei der Rückkehr). */
  loss?: number;
  /** Karriereende nach dieser Verletzung (Spieler hört im Sommer auf). */
  ends?: boolean;
  /** Eigener Verein: vom Mannschaftsarzt schon gemeldet (game/injuryDaily.ts). */
  told?: boolean;
  /** Eigener Verein: „Früher zurückholen“ schon angeboten. */
  offer?: boolean;
  /** Ob die Verletzung im Training (true) oder Spiel (false) entstand. */
  fromTraining: boolean;
  /** Optionaler dauerhafter Attribut-Malus nach Genesung (z.B. Speed -2). */
  permanentImpact?: Partial<Record<AttributeKey, number>>;
}

// -----------------------------------------------------------------------------
// 4. SPIELER-STATISTIKEN
// -----------------------------------------------------------------------------

/** Saison-/Karriere-Statistiken eines Spielers. */
export interface PlayerStats {
  /** Einsätze (Spiele mit mind. einer Minute). */
  appearances: number;
  /** Einsätze in der Startelf. */
  starts: number;
  /** Einwechslungen. */
  substituteAppearances: number;
  /** Gespielte Minuten insgesamt. */
  minutesPlayed: number;
  /** Tore. */
  goals: number;
  /** Vorlagen / Assists. */
  assists: number;
  /** Gelbe Karten. */
  yellowCards: number;
  /** Gelb-Rote Karten. */
  yellowRedCards: number;
  /** Rote Karten. */
  redCards: number;
  /** Zu Null gespielte Spiele (relevant für TW/Abwehr). */
  cleanSheets: number;
  /** Gehaltene Elfmeter (TW). */
  penaltiesSaved: number;
  /** Verschossene Elfmeter. */
  penaltiesMissed: number;
  /** Durchschnittsnote 0–10 (10 Weltklasse, 5 Durchschnitt, 0 Totalausfall; engine/gradeScale.ts). */
  averageRating: number;
  /** Summe aller Einzelnoten (zur Neuberechnung des Durchschnitts). */
  ratingSum: number;
  /** Anzahl bewerteter Spiele. */
  ratedMatches: number;
  /** Einzelwerte der Match-Engine 2 (optional, alte Spielstände ohne):
   *  [Schüsse, aufs Tor, Pässe, angekommen, Zweikämpfe, gewonnen]. */
  detail?: number[];
  /** Erweiterte Zähler (12/2026, Ereignisse der Bewertungsrunde), Indizes siehe `EXT`. Alte Stände ohne. */
  ext?: number[];
}

/** Indizes in `PlayerStats.ext`. */
export const EXT = {
  goalFoot: 0, goalDist: 1, goalHead: 2, spGoal: 3, astPass: 4, astCross: 5, astLong: 6, astSet: 7,
  dribbles: 8, dribblesOk: 9, aerials: 10, aerialsWon: 11, crosses: 12, crossesOk: 13, errors: 14, tackles: 15,
  keyPasses: 16, saves: 17, conceded: 18, derbyApps: 19, derbyHero: 20, bigGames: 21, penScored: 22, penMissedBig: 23, penSavedAll: 24,
} as const;
export const EXT_LEN = 25;

/** Erzeugt eine leere Statistik. */
// -----------------------------------------------------------------------------
// SPIELER-VERLAUF (Profil: Spiele, Stationen, Transfers, Verletzungen, Attribute)
// -----------------------------------------------------------------------------
export interface MatchLogEntry {
  date: string;
  competition: 'Liga' | 'Pokal' | 'Europapokal';
  opponent: string;
  home: boolean;
  /** Ergebnis aus Sicht des Spielers, z. B. "2:1". */
  score: string;
  minutes: number;
  goals: number;
  assists: number;
  /** Note 0–10 (höher = besser). */
  rating: number;
  card?: 'Gelb' | 'Gelb-Rot' | 'Rot';
  /** Gespielte Position (seit den farbigen Positionsetiketten; ältere Einträge ohne). */
  pos?: Position;
}
export interface CareerStation {
  season: string;
  clubId: string;
  clubName: string;
  appearances: number;
  goals: number;
  assists: number;
  averageRating: number;
}
export interface TransferRecord { date: string; fromClub: string; toClub: string; fee: number; /** Leihe/Rückkehr (fehlt = fester Wechsel bzw. alter Eintrag). */ kind?: 'loan' | 'back' }
export interface InjuryRecord { date: string; type: InjuryType; severity: InjurySeverity; description: string; days: number; fromTraining: boolean; /** Diagnose (data/injuryCatalog.ts). */ code?: string; /** Rückfall. */ recur?: boolean }
export interface AttributeSnapshot { date: string; label: string; attributes: Partial<Record<AttributeKey, number>>; }
/** Wochen-Messpunkt fürs Spielerprofil (game/profileWeeks.ts): Datum, Stärke, Form, Frische, Fitness, Moral (0–100). */
export interface WeekPoint { d: string; ov: number; f: number; fr: number; fi: number; m: number }
/** Stärke je Monat, kompakt (game/ovHistory.ts): ein Zeichen je Wert. */
export interface OvMonthly { /** erster Monat 'YYYY-MM' von m */ s: string; m: string; /** Jahreswerte ab Jahr sy (älter als 10 Jahre) */ sy?: number; y?: string }
/** Monats-Messpunkt (eigener Kader): Datum, Stärke, Attribute in der Reihenfolge von `profileWeeks.ak`. */
export interface MonthPoint { d: string; ov: number; a: number[] }
export interface PlayerHistory {
  matches?: MatchLogEntry[];
  stations?: CareerStation[];
  transfers?: TransferRecord[];
  injuries?: InjuryRecord[];
  attributeSnapshots?: AttributeSnapshot[];
  /** Wochenverlauf (nur eigener Kader, höchstens 52 Punkte, game/profileWeeks.ts). */
  weeks?: WeekPoint[];
  /** Monatsverlauf der Attribute (nur eigener Kader, höchstens 120 Punkte, game/profileWeeks.ts). */
  months?: MonthPoint[];
  /** Stärke je Monat aller Spieler (game/ovHistory.ts). */
  ovm?: OvMonthly;
  /** Wechsel der Stammposition (z. B. Libero → IV, game/liberoEra.ts) fürs Entwicklungsdiagramm. */
  posChanges?: { d: string; from: Position; to: Position }[];
}

export function createEmptyStats(): PlayerStats {
  return {
    appearances: 0,
    starts: 0,
    substituteAppearances: 0,
    minutesPlayed: 0,
    goals: 0,
    assists: 0,
    yellowCards: 0,
    yellowRedCards: 0,
    redCards: 0,
    cleanSheets: 0,
    penaltiesSaved: 0,
    penaltiesMissed: 0,
    averageRating: 0,
    ratingSum: 0,
    ratedMatches: 0,
  };
}

// -----------------------------------------------------------------------------
// 5. VERTRAGS-SYSTEM
// -----------------------------------------------------------------------------

/** Vertrag eines Spielers bei einem Verein. */
export interface Contract {
  /** Wochengehalt in DM. */
  weeklyWage: number;
  /** ISO-Datum des Vertragsendes. */
  expiryDate: string;
  /** Ablösesumme / geschätzter Marktwert in DM. */
  transferValue: number;
  /** Optionale Ausstiegsklausel in DM. */
  releaseClause?: number;
  /** Torprämie je Pflichtspieltor (1975-Basis, Vertragsverhandlung 2.0). */
  goalBonus?: number;
  /** Einsatzprämie je Pflichtspiel (1975-Basis, game/contractClausesGame.ts). */
  appearanceBonus?: number;
  /** Zu-null-Prämie je Spiel ohne Gegentor (1975-Basis). */
  cleanSheetBonus?: number;
  /** Titelprämie je Meisterschaft/Staffelsieg bzw. Pokalsieg (1975-Basis). */
  titleBonus?: number;
  /** Klassenerhalt-Prämie (1975-Basis). */
  stayBonus?: number;
  /** Gestaffeltes Gehalt: Steigerung je Saison (Anteil); `raisedFor` = zuletzt angewandt. */
  annualRaise?: number;
  raisedFor?: string;
  /** Festgeschriebene Ablöse nach Vertragsende (vor Bosman, 1975-Basis). */
  fixedFee?: number;
  /** Verlängerungsoption um ein Jahr (Verein bzw. Spieler entscheidet). */
  option?: 'club' | 'player';
  /** Gehaltskürzung nach einem Abstieg (Anteil). */
  relegationCut?: number;
  /** Schon gebuchte Einsätze/Tore/Zu-null-Spiele der Saison (Prämien). */
  bonusPaid?: { season: string; apps: number; goals: number; cs: number };
  /** Unterschrift: Datum, Handgeld, Provision (Anzeige). */
  signed?: { date: string; signing?: number; agent?: number };
  /** Zufriedenheit des Spielers mit dem Vertrag (0–100). */
  satisfaction: number;
  /** Vertragsgespräche der laufenden Saison (Verhandlung, game/contracts.ts; `neg` = Gespräch 2.0, game/contractTalk.ts). */
  talks?: { season: string; attempts: number; blockedUntil?: string; neg?: import('../game/contractTalk').NegState };
  /** Vorvertrag bei einem anderen Verein (ab Bosman): Wechsel zum Vertragsende. */
  preContractClubId?: string;
  /** Treueprämie (1975-Basis), fällig bei Vertragsende, wenn er bis dahin bleibt (game/playerWishesGame.ts). */
  loyaltyBonus?: number;
  /** Gehaltssteigerung (Anteil) bei Europapokal-Platz am Saisonende. */
  successRaise?: number;
  /** Zusage: kein Verkauf an einen Rivalen. */
  noRivalSale?: boolean;
  /** Rückkaufoption des abgebenden Vereins (1975-Basis, gilt bis `until`). */
  buyBack?: { clubId: string; fee: number; until: string };
  /** KI-Vereine: Spieler hat eine vorzeitige Verlängerung abgelehnt (Saison, game/aiContracts.ts) – Bosman-Verkaufskandidat. */
  refused?: string;
  /** KI-Vereine: Vertrag läuft bewusst aus (Altstar, game/aiContracts.ts). */
  aiLetGo?: boolean;
}

// -----------------------------------------------------------------------------
// 6. SPIELER-ENTWICKLUNG
// -----------------------------------------------------------------------------

/** Entwicklungsdaten & Potenzial eines Spielers. */
export interface PlayerDevelopment {
  /** Aktuelle Gesamtstärke (Current Ability, 1–100). */
  currentAbility: number;
  /** Potenzielle Gesamtstärke (Potential Ability, 1–100). */
  potentialAbility: number;
  /** Höchste jemals erreichte Stärke der Karriere (Teambonus, engine/teamBoost.ts). */
  peakOverall?: number;
  /**
   * Entwicklungstempo-Faktor (0.5 langsam ... 2.0 schnell).
   * Beeinflusst wie schnell Attribute durch Training/Spiele wachsen.
   */
  growthRate: number;
  /** Verletzungsanfälligkeit (0–100, höher = anfälliger). */
  injuryProneness: number;
  /** Konstanz / Consistency (0–100, Charakter – sichtbar, game/characterView.ts). */
  consistency: number;
  /** Nervenstärke / Big-Match-Temperament (0–100, Charakter – sichtbar). */
  bigMatchTemperament: number;
  /** Attribut-Veränderung der letzten Bewertungsperiode (für UI-Pfeile). */
  lastRatingChange: number;
  /** Historie der Gesamtstärke (für Entwicklungsdiagramme). */
  abilityHistory: { date: string; ability: number }[];
  /**
   * Summe der in der laufenden Saison bereits gutgeschriebenen Potenzial-Sterne
   * (nur Zuwächse). Dient dazu, den Anstieg auf max. +0.5 Sterne pro Saison zu
   * begrenzen. Wird bei der großen Saison-Bewertung zurückgesetzt.
   */
  seasonStarChange?: number;
  // --- Entwicklung 2.0 (optional für alte Spielstände; verdeckt außer den Charakterwerten) ---
  /** Angeborenes Grundpotenzial (OVR-Skala, verdeckt). */
  basePotential?: number;
  /** Entfaltung −6 … +6: verschiebt das wahre Potenzial je nach Bedingungen (verdeckt). */
  unfold?: number;
  /**
   * Charakter (1–100, sichtbar im Profil-Reiter „Charakter“, game/characterView.ts): Professionalität,
   * Ehrgeiz, Anpassungsfähigkeit. Optional nur für alte Spielstände – beim Laden fest gesetzt
   * (engine/development.ts `fillCharacter`, game/loadMigrations.ts).
   */
  professionalism?: number;
  ambition?: number;
  /**
   * Entwicklungstempo 0–100 (verdeckt). Fehlt es, gilt ein fester Wert aus der
   * Spieler-ID (engine/talent.ts `tempoOf`). `growthRate` ist nur noch Altbestand.
   */
  tempo?: number;
  /** Feste Körperuhr statt der Ableitung aus der ID: Frühreife `m` und Langlebigkeit `l` (−1 … +1). */
  clock?: { m: number; l: number };
  adaptability?: number;
  /** Angesammelte Entwicklungspunkte (OVR-Einheiten) bis zur nächsten Bewertungsrunde. */
  devPoints?: number;
  /** Ursachen der Entwicklungspunkte seit der letzten Bewertung (nur eigener Kader, engine/devLog.ts). */
  devLog?: import('../engine/devLog').DevLog;
  /** Letzte Bewertungen mit Begründung (nur eigener Kader, Reiter Entwicklung). */
  ratingLog?: import('../engine/devLog').RatingLogEntry[];
  /** Gleitende Einsatzminuten (Pflichtspiele, gewichtet) für den Spielpraxis-Faktor. */
  recentMinutes?: number;
  /** Minutenstand beim letzten Wochenabschluss (zur Differenzbildung). */
  lastMinutesSeen?: number;
  /** Gleitende, gewichtete Einsatzminuten in der zweiten Mannschaft (U23, game/youthInvest.ts). */
  reserveMinutes?: number;
  /** Fester Schätzfehler der Scouts (Sterne, −0,5 … +0,5). */
  scoutBias?: number;
  /** Verborgenes Juwel: entfaltet mit `boostAge` einen Schub von `boost` Potenzialpunkten. */
  gem?: { boostAge: number; boost: number; done?: boolean };
  /** Fördervertrag (Jugend): schützt vor Abwerbung, bis zur Saison (Startjahr) gültig. */
  protectedUntil?: number;
  /**
   * VERSTECKTER Entwicklungs-Akkumulator je Attribut (in 0.1-Schritten).
   * Training füllt diese Werte kontinuierlich auf. Ein sichtbarer +1 auf das
   * Attribut erfolgt ERST, wenn der Akkumulator 1.0 erreicht (danach −1.0).
   * Der sichtbare Attributwert bleibt bis dahin unverändert.
   */
  attributeProgress?: Partial<Record<AttributeKey, number>>;
  /** Einsatzminuten je Position seit der letzten Bewertung (Aufwertung nach Gründen, engine/attrGrowth.ts). */
  posMinutes?: Partial<Record<Position, number>>;
  /** Charakter-Entwicklung (engine/characterGrowth.ts): gesammelte Prägung seit der letzten Bewertung,
   *  ihr Hauptgrund je Wert und die bisher angewandte Summe (Grenze ±25 über die Jugend). */
  charPend?: Partial<Record<'professionalism' | 'ambition' | 'adaptability' | 'consistency' | 'bigMatchTemperament', number>>;
  charSrc?: Partial<Record<'professionalism' | 'ambition' | 'adaptability' | 'consistency' | 'bigMatchTemperament', string>>;
  charShift?: Partial<Record<'professionalism' | 'ambition' | 'adaptability' | 'consistency' | 'bigMatchTemperament', number>>;
  /**
   * Versteckter OVR-Akkumulator. Jeder sichtbare Attribut-Zuwachs speist diesen
   * Wert (~0.34 je Attribut-Punkt); erreicht er 1.0, steigt der sichtbare OVR
   * um +1 (danach −1.0). Macht OVR-Aufwertungen an das Training gekoppelt.
   */
  ovrProgress?: number;
  /**
   * Training von unten (engine/attrTraining.ts, 12/2026): Konto je Wert (−1 … +1, ganze Punkte zahlen
   * sofort aus), Trainingsreiz der laufenden Woche `tR` (eigener Verein, täglich) und der Vorwoche `tP`,
   * Zuwachs der Saison je Wert `tS` (Sättigung), Rückstand nach Verletzung `tB` (kommt schnell zurück),
   * Protokoll der sichtbaren Änderungen `tLog` (nur eigener Kader).
   */
  tAcc?: Partial<Record<AttributeKey, number>>;
  tR?: Partial<Record<AttributeKey, number>>;
  tP?: Partial<Record<AttributeKey, number>>;
  tS?: Partial<Record<AttributeKey, number>>;
  tB?: Partial<Record<AttributeKey, number>>;
  tLog?: import('../engine/attrTraining').AttrChange[];
  /** Schwerpunkt im Training (nur eigener Kader, Training › Individuelle Spieler): dieser Wert steigt schneller, die übrigen zusammen um so viel langsamer. */
  tF?: AttributeKey;
  /** Zählerstand bei der letzten Bewertungsrunde (Ereignisse zählen nur seither, engine/ratingEvents.ts). */
  evSnap?: Record<string, number>;
  /** Saison, in der `tS` zuletzt zurückgesetzt wurde (Startjahr). */
  tSY?: number;
}

// -----------------------------------------------------------------------------
// 7. SPIELER
// -----------------------------------------------------------------------------

/** Ein Versprechen an einen Spieler (Transferverhandlung). */
export interface PlayerPromise {
  type: 'stammplatz' | 'kapitaen' | 'europa' | 'titel' | 'stars' | 'entwicklung' | 'freigabe' | 'umzug' | 'wunschposition' | 'keinRivale';
  madeOn: string;
  /** Saison, in der es eingelöst werden muss. */
  season: string;
  result?: 'kept' | 'broken';
}

/** Moral-/Formzustand eines Spielers. */
export type PlayerMorale =
  | 'very_low'
  | 'low'
  | 'okay'
  | 'good'
  | 'excellent';

/** Länderspielbilanz eines Spielers (Nationalmannschaften, Wunsch Pascal #36). */
export interface PlayerIntl {
  caps: number;
  goals: number;
  /** Jahr des letzten Einsatzes. */
  last?: string;
  /** Turniere: „WM 1990“, Ergebnis der Nation, Einsätze, Tore. */
  tourn?: { t: string; res: string; apps: number; goals: number }[];
  /** Marktwert-Schub nach einem Turnier (klingt über 2,5 Jahre ab). */
  boost?: { v: number; year: number };
}

/** Verfügbarkeitsstatus eines Spielers. */
export type PlayerAvailability =
  | 'available'   // einsatzbereit
  | 'injured'     // verletzt
  | 'suspended'   // gesperrt
  | 'ill'         // krank
  | 'international'; // abgestellt (Nationalmannschaft)

/**
 * Ein Spieler mit allen Attributen, Positionen, Verträgen, Stats & Entwicklung.
 */
export interface Player {
  id: string;
  firstName: string;
  lastName: string;
  /** Vollständiger Anzeigename. */
  fullName: string;
  /**
   * Bürgerlicher Name eines Spielers mit Spitznamen (engine/nickname.ts): dann ist `firstName` leer und
   * `lastName`/`fullName` der Spitzname. Fehlt = kein Spitzname.
   */
  birthName?: string;
  /** Rückennummer im Verein. */
  shirtNumber: number;
  /** Nationalität (ISO-Ländercode oder Klartext, z.B. "GER"). */
  nationality: string;
  /** ISO-Geburtsdatum. */
  dateOfBirth: string;
  /** Alter in Jahren (abgeleitet vom aktuellen Spieldatum). */
  age: number;
  /** Körpergröße in cm. */
  height: number;
  /** Gewicht in kg. */
  weight: number;
  /** Bevorzugter Fuß. */
  preferredFoot: PreferredFoot;

  /** Länderspiele (optional, game/national/nationalGame.ts). */
  intl?: PlayerIntl;
  /** Arbeitserlaubnis beim Wechsel ins Heimatland (engine/workPermit.ts): Jahr, Weg, Kurzgrund, Verein (ESC-Platz zählt dort). */
  permit?: { y: number; r: string; t: string; c: string };

  /** Natürliche Hauptposition. */
  naturalPosition: Position;
  /** Weitere Positionen, auf denen der Spieler eingesetzt werden kann. */
  secondaryPositions: Position[];
  /**
   * Positionsbasierte Ratings: Eignung/Stärke je Position (0–100).
   * Auf der Naturposition am höchsten, auf fremden Positionen reduziert.
   */
  positionRatings: Partial<Record<Position, number>>;
  /** Positionsvertrautheit je Position (optional, Nachrüstung in `engine/positionSkill.ts`). */
  positionSkill?: PositionSkill;

  /** Vollständiger Attribut-Satz. */
  attributes: PlayerAttributes;
  /** Gesamt-Overall-Rating (0–100, abgeleitet aus Attributen & Position). */
  overall: number;

  /** Aktuelle Form (0–100, kurzfristig). */
  form: number;
  /**
   * Frische / aktuell verfügbare Kraft (0–100). Unabhängig von der Fitness
   * (= Ausdauer/Durchhaltevermögen in `attributes.fitness`): Die Frische sinkt
   * nach Spielen STARK und erholt sich über mehrere Tage. Niedrige Frische
   * senkt die physische Leistung im Spiel. Startwert 100.
   */
  frische: number;
  /** Moral. */
  morale: PlayerMorale;
  /** Moral 0–100 (nur eigener Verein, Kabine: engine/dressingRoom.ts); `morale` ist die daraus abgeleitete Stufe. */
  moraleScore?: number;
  /** Verfügbarkeit. */
  availability: PlayerAvailability;
  /** Aktuelle Verletzung (falls vorhanden). */
  injury: Injury | null;
  /** Restliche Spielsperren (Anzahl Spiele). */
  suspensionMatches: number;
  /** Grund der laufenden Sperre für das Kartensymbol: Platzverweis oder Gelbsperre/Gelb-Rot (fehlt = Rot). */
  suspensionCause?: 'red' | 'yellow';
  /** Gesammelte Gelbe Karten in der Saison (für Sperren-Logik). */
  yellowCardCount: number;

  /** ID des aktuellen Vereins. */
  clubId: string;
  /** Vertrag. */
  contract: Contract;
  /** Entwicklungsdaten. */
  development: PlayerDevelopment;
  /**
   * Paradewerte (0–2): nur diese Werte können 99 erreichen (engine/attrCaps.ts). Fehlt das Feld,
   * wird es beim ersten Gebrauch aus ID und besten Kernwerten festgelegt; Datensatz-Starspieler
   * können es vorgeben. Im Profil nicht markiert (Wunsch Pascal).
   */
  paradeAttrs?: AttributeKey[];
  /** Mentor aus dem eigenen Kader (Rechtsklick „Mentor zuweisen“, engine/characterGrowth.ts). Optional. */
  mentorId?: string;

  /**
   * Potenzial-Sterne (1.0–5.0 in 0.25-Schritten).
   * Bestimmen über {@link starsToPotential} die maximal erreichbare Gesamtstärke
   * (Softcap). Grobe Einordnung:
   *  - 1.0–1.75 ★  → 3.-Liga-Niveau (max. ~60–65 OVR)
   *  - 2.0–2.75 ★  → 2.-Liga-Niveau (max. ~66–72 OVR)
   *  - 3.0–3.75 ★  → 1. Liga (max. ~73–82 OVR)
   *  - 4.0–4.75 ★  → Top-1. Liga (max. ~83–89 OVR)
   *  - 5.0 ★       → absolutes Ausnahmetalent (max. ~90–99 OVR)
   */
  potentialStars: number;

  /** Statistiken der aktuellen Saison. */
  seasonStats: PlayerStats;
  /** Kumulierte Karriere-Statistiken. */
  careerStats: PlayerStats;

  /** Kumulierte Trainingsbelastung (für Überbelastungs-Logik). */
  trainingLoad: number;
  /** Markierung: im aktuellen Transferfenster gelistet / gewünscht. */
  transferListed: boolean;

  /** Verlauf für das Spielerprofil (Spiele, Stationen, Transfers, Verletzungen, Attribute). Optional = alte Spielstände. */
  history?: PlayerHistory;
  /** Versprechen beim Wechsel (game/promises.ts). */
  promises?: PlayerPromise[];
  /** Gelernte Fremdsprachen (game/languages.ts); fehlt = nur die Muttersprache. */
  languages?: string[];
  /** Laufender Sprachkurs seit (ISO, game/languages.ts); fehlt = keiner. */
  langCourse?: string;
  /** Rolle im Kader mit Messung und Zufriedenheit (nur eigener Verein, game/squadRolesGame.ts). */
  role?: import('../engine/squadRoles').PlayerRole;
  /** Weiterverkaufsbeteiligung des abgebenden Vereins (Anteil 0–0,3). */
  sellOn?: { clubId: string; pct: number };
  /** Persönlichkeit (verdeckt, engine/persona.ts). Optional → wird beim Lesen erzeugt. */
  persona?: import('../engine/persona').PlayerPersona;
  /** Teambonus als Führungsspieler (engine/teamBoost.ts), nur über die Bewertungsrunde. */
  teamBoost?: import('../engine/teamBoost').TeamBoost;
  /** Leihe mit Kaufoption: Stammverein, Ende, Kaufoption (1975-Basis). */
  loan?: {
    fromClubId: string; until: string; optionFee: number; wage: number;
    /** Leihe ohne Kaufoption (KI-Leihen, game/aiLoans.ts). */ noOption?: boolean;
    /** Stammverein ist ein Weltverein (Leihe aus dem Ausland bzw. höherklassig, game/aiLoansIn.ts). */ world?: boolean;
    /** Bedingungen und Bilanz der Leihe (engine/loanDeal.ts); fehlt = alte Leihe ohne Zusatzbedingungen. */
    deal?: import('../engine/loanDeal').LoanDeal;
  };
  /** Zur Leihe angeboten (eigener Verein, game/loanMarket.ts). */
  loanListed?: boolean;
  /** Herkunft (Namens-/Gesichtsgruppe), siehe data/origins.ts. */
  origin?: string;
  face?: string;

  // --- Jugendsystem (nur bei Jugendspielern gesetzt) ---
  /** Markierung: Spieler gehört der Jugendakademie an (noch kein A-Kader). */
  isYouth?: boolean;
  /** Eintritt in die Jugend des Vereins (ISO) – für „Eigengewächs“ (game/clubHonours.ts). */
  youthJoined?: string;
  /**
   * Seit wann beim ersten Verein seiner Historie (ISO; Wunsch Pascal 12/2026, Spielerprofil › Historie).
   * Gesetzt aus dem Datensatz (Starspieler „Im Startverein seit“); fehlt = erzeugt (game/careerSince.ts).
   */
  clubSince?: string;
  /** Hochgezogen in den Profikader (ISO). */
  youthPromoted?: string;
  /** Zeitweise bei den Profis („Verfügbar machen“, game/youthCall.ts); fehlt = nicht abgestellt. */
  youthCall?: import('../game/youthCall').YouthCall;
  /** Folgevertrag (Profivertrag ab 1. Juli) eines Jugendspielers im letzten A-Jugend-Jahr (game/youthFollowUp.ts); fehlt = keiner. */
  followUp?: { wage: number; date: string };
  /** Vater, wenn der Spieler Sohn einer Vereinslegende ist (game/families.ts); fehlt = keiner. */
  father?: import('../game/families').FatherRef;
  /** Karriereende angekündigt am (ISO; eigener Verein, game/calendarPlans.ts `retireAnnounceMonthly`): Er hört im Sommer auf. */
  retireAnnounced?: string;
  /** Vorgemerkter Rückfall (engine/injuries.ts `healInjury`): Diagnose c bricht am Tag d wieder auf. */
  injuryRecur?: { c: string; d: string };
  /** Karriereende wegen einer Verletzung (ISO der Rückkehr): hört im Sommer auf (game/squads.ts). */
  injuryCareerEnd?: string;
  /** Medizincheck eines KI-Käufers hat ein verdecktes Problem übersehen (game/aiMedical.ts): Verein c, Tag d; die Presse meldet den Fehlkauf, wenn es aufbricht. */
  medMiss?: { c: string; d: string };
  /**
   * Scouting-Einschätzung des Potenzials als Sterne-RANGE (Minimum).
   * Solange der Spieler jung/unerfahren ist, liefert das Scouting nur einen
   * Bereich [min…max] statt des exakten {@link potentialStars}. Der Bereich
   * verengt sich mit der Entwicklung, bis er (bei Beförderung/Reife) exakt wird.
   */
  scoutedPotentialMin?: number;
  /** Scouting-Einschätzung des Potenzials als Sterne-RANGE (Maximum). */
  scoutedPotentialMax?: number;
}

// -----------------------------------------------------------------------------
// 7b. JUGEND-ALTERSKLASSEN (deutsche Jugendfußball-Systematik)
// -----------------------------------------------------------------------------

/**
 * Deutsche Jugend-Altersklassen von der jüngsten (G/Bambini) bis zur ältesten (A).
 * Kinder treten mit 7 Jahren in die G-Jugend (Bambini) ein und rücken jedes Jahr
 * bzw. alle zwei Jahre eine Klasse auf, bis sie am Ende der A-Jugend (mit 20) den
 * Sprung in den Profikader schaffen oder den Verein verlassen.
 *
 * Reale deutsche Systematik (Saison-Altersklassen):
 *   G-Jugend/Bambini = U7 (bis 7 J.) · F = U9 (8–9 J.) · E = U11 (10–11 J.)
 *   D = U13 (12–13 J.) · C = U15 (14–15 J.) · B = U17 (16–17 J.) · A = U19 (18–19 J.)
 */
export type YouthAgeClass = 'G' | 'F' | 'E' | 'D' | 'C' | 'B' | 'A';

/** Reihenfolge der Altersklassen von jung → alt. */
export const YOUTH_AGE_CLASS_ORDER: YouthAgeClass[] = ['G', 'F', 'E', 'D', 'C', 'B', 'A'];

/** Eintrittsalter in die Jugendakademie (G-Jugend/Bambini, U7). */
export const YOUTH_ENTRY_AGE = 7;

/** Alter, ab dem ein Talent die Jugend verlässt (Ende A-Jugend + 1). */
export const YOUTH_GRADUATE_AGE = 20;

/**
 * Leitet aus dem Alter die Jugend-Altersklasse ab (Ableitung, nicht gespeichert).
 * Zuordnung nach deutscher Jugendfußball-Systematik:
 *   G/Bambini = ≤7 (U7) · F = 8–9 (U9) · E = 10–11 (U11) · D = 12–13 (U13)
 *   C = 14–15 (U15) · B = 16–17 (U17) · A = 18–19 (U19).
 * Ab 20 Jahren (`null`) gehört der Spieler nicht mehr in die Jugend.
 */
export function youthAgeClass(age: number): YouthAgeClass | null {
  if (age <= 7) return 'G';
  if (age <= 9) return 'F';
  if (age <= 11) return 'E';
  if (age <= 13) return 'D';
  if (age <= 15) return 'C';
  if (age <= 17) return 'B';
  if (age <= 19) return 'A';
  return null;
}

/** Deutscher Anzeigename je Altersklasse. */
export const YOUTH_AGE_CLASS_LABEL: Record<YouthAgeClass, string> = {
  G: 'G-Jugend (Bambini)', F: 'F-Jugend', E: 'E-Jugend', D: 'D-Jugend', C: 'C-Jugend', B: 'B-Jugend', A: 'A-Jugend',
};

/** Kurzbeschreibung der Altersspanne je Klasse (für die UI). */
export const YOUTH_AGE_CLASS_RANGE: Record<YouthAgeClass, string> = {
  G: 'U7 · bis 7 Jahre',
  F: 'U9 · 8–9 Jahre',
  E: 'U11 · 10–11 Jahre',
  D: 'U13 · 12–13 Jahre',
  C: 'U15 · 14–15 Jahre',
  B: 'U17 · 16–17 Jahre',
  A: 'U19 · 18–19 Jahre',
};

// -----------------------------------------------------------------------------
// 8. STADION
// -----------------------------------------------------------------------------

/** Stadion eines Vereins. */
export interface Stadium {
  name: string;
  /** Zuschauerkapazität. */
  capacity: number;
  /** Durchschnittliche Auslastung diese Saison (0–1). */
  averageAttendanceRate: number;
  /** Standard-Ticketpreis in DM. */
  ticketPrice: number;
  /** Zustand / Ausbaustufe (0–100). */
  condition: number;
  /** Logen/VIP-Bereiche (moderne Ausbaustufen); bringen Einnahmen je Heimspiel. */
  vipBoxes?: number;
  /** Ursprünglicher Stadionname (solange Namensrechte verkauft sind). */
  baseName?: string;
  /** Tribünenblöcke (eigener Verein, engine/stadiumBlocks.ts). Fehlt bei KI-Vereinen. */
  blocks?: StadiumBlock[];
  /** Laufender Blockumbau. */
  blockProject?: BlockProject;
  /** Preismix bei Einführung der Blöcke (Bezug für den Ticket-Faktor). */
  priceBase?: number;
  /** Platzkategorien: Preise, Zuschauerpotenzial, Kontingente (engine/seating.ts). Fehlt in alten Spielständen. */
  seating?: StadiumSeating;
  /** Baujahr der Bausubstanz (eigener Verein): bestimmt die Komfort-Obergrenze, neu gesetzt nur durch einen Neubau. */
  built?: number;
  /** Stand der Bauregeln der Blöcke (2 = vier Ausbaugrößen je Rang, Bau je Tribüne; engine/stadiumRules.ts). */
  rules?: number;
  /** Jahr des letzten Hinweises „Stadion veraltet“. */
  agedNote?: number;
  /** Ausstattung: Anzeigetafel, Banden, Laufbahn (eigener Verein; fehlt = abgeleitet, engine/stadiumExtras.ts). */
  extras?: import('../engine/stadiumExtras').StadiumExtras;
  /** Fan-Tribünen: Gästeblock und Fankurve (eigener Verein; fehlt = automatisch). */
  fans?: import('../engine/stadiumExtras').FanStands;
  /** Fremdveranstaltungen (engine/stadiumEvents.ts, game/stadiumEvents.ts): Anfragen, Zusagen, Einstellung. */
  events?: StadiumEventsState;
  /** Gestaltung: Sitzfarben je Tribüne, Schriftzüge (engine/stadiumLook.ts); fehlt = Voreinstellung aus dem Datensatz bzw. Vereinsfarbe. */
  look?: StadiumLook;
}

/** Gestaltung eines Stadions (rein optisch): Farbkennungen aus engine/stadiumLook.ts SEAT_COLORS (`club`, `club2`, `red` …). */
export interface StadiumLook {
  /** Sitzfarbe je Tribüne (fehlt = Vereinsfarbe). */
  seats?: Partial<Record<BlockSide, string>>;
  /** Schriftzug in den Sitzen der Haupt- bzw. Gegentribüne (höchstens 18 Zeichen) und seine Farbe (fehlt = Zweitfarbe). */
  text?: Partial<Record<'main' | 'opposite', { text: string; color?: string }>>;
}

/** Anfrage für eine Fremdveranstaltung im Stadion (engine/stadiumEvents.ts). Beträge nominal. */
export interface StadiumEventRequest {
  id: string;
  kind: import('../engine/stadiumEvents').StadiumEventKind;
  window: 'summer' | 'winter';
  /** Jahr des Fensters (Winter: Jahr des Novembers). */
  year: number;
  date: string;
  /** Antwort bis (danach gilt die Anfrage als abgesagt). */
  until: string;
  fee: number;
  /** Termine im Paket (Firmen-/Weihnachtsfeiern). */
  count?: number;
  status: 'open' | 'yes' | 'no' | 'lapsed' | 'done' | 'cancelled';
}
export interface StadiumEventsState {
  /** Geschäftsstelle sagt jede Anfrage gleich zu. */
  auto?: boolean;
  requests?: StadiumEventRequest[];
  /** Erzeugte Fenster („1985-summer“). */
  gen?: string[];
  /** Abgerechnete Fenster (Rasen erneuert, Abrechnung verschickt). */
  closed?: string[];
  /** Alte Schalter (bis 12/2026), beim Laden in `auto` übernommen. */
  athletics?: boolean; concerts?: boolean; lastYear?: number;
}

/** Platzkategorie im Stadion (data/seatingCatalog.ts). */
export type SeatCat = 'steh' | 'sitz' | 'dach' | 'premium' | 'business' | 'loge' | 'gast';
export type SeatNums = Partial<Record<SeatCat, number>>;

/** Verkauf eines Heimspiels je Kategorie (eigener Verein, letzte Spiele). */
export interface SeatMatchLog {
  date: string;
  opponent: string;
  sold: SeatNums;
  cap: SeatNums;
  /** Erlös nominal je Kategorie. */
  rev: SeatNums;
  /** Kartenverkauf (engine/tickets.ts): Schlüssel „Datum|Gegner“, Prognose-Spanne je Kategorie am Spieltag, Preiskategorie. */
  key?: string;
  fc?: Partial<Record<SeatCat, [number, number]>>;
  priceCat?: TicketPriceCat;
}

/** Preiskategorie eines Heimspiels (Kartenverkauf). */
export type TicketPriceCat = 'normal' | 'top' | 'rabatt';
/** Acht Tribünen des Kartenverkaufs (Gruppierung der 14 Blöcke, engine/tickets.ts). */
export type StandId = 'haupt' | 'ecke1' | 'tor1' | 'ecke2' | 'gegen' | 'ecke3' | 'tor2' | 'ecke4';
/** Name einer Tribüne (game/standNames.ts). Sponsorwert in 1975-Basis wie NamingRights.annualValue. */
export type StandName =
  | { kind: 'legend'; legendId: string; name: string; since: string }
  | { kind: 'sponsor'; sponsor: string; name: string; annualValue: number; fromYear: number; untilYear: number };
export interface ClubLegend { id: string; name: string; since: string; apps: number; goals: number }

/** Einstellungen des Kartenverkaufs (eigener Verein, optional). */
export interface TicketSettings {
  /** Preise je Tribüne und Kategorie (1975-Basis); fehlt = Preis der Kategorie. */
  stand?: Partial<Record<StandId, SeatNums>>;
  /** Preiskategorie je Heimspiel (Schlüssel „Datum|Gegner“); fehlt = automatisch. */
  match?: Record<string, TicketPriceCat>;
  /** Topzuschlag und Rabatt in Prozent. */
  topPct: number;
  rabattPct: number;
  /** Automatischer Topzuschlag gegen die n besten Mannschaften der Tabelle (0 = aus). */
  autoTop: number;
  /** Automatischer Rabatt gegen unterklassige Gegner. */
  autoRabatt: boolean;
  /** Vereine mit Topzuschlag (vom Spielablauf gepflegt). */
  topIds?: string[];
  /** Schärfe der Prognose durch Mitarbeiter 0–0,55 (vom Spielablauf gepflegt). */
  staff?: number;
}

/** Platzkategorien eines Stadions. */
export interface StadiumSeating {
  /** Zuschauerpotenzial (Personen je Heimspiel bei Zuspruch 1 und Nachfrage 1975). */
  market: number;
  /** Preise je Kategorie in 1975-Basis (Anzeige × Preis-Skala); Business je Platz, Loge je Loge und Spiel. */
  prices: SeatNums;
  /** Kontingente je Kategorie (KI-Vereine; eigener Verein: aus den Blöcken abgeleitet). */
  caps?: SeatNums;
  /** Letzte Heimspiele (eigener Verein, höchstens 8). */
  log?: SeatMatchLog[];
  /** Saisonbilanz je Kategorie (eigener Verein, nominal). */
  season?: { id: string; games: number; rev: SeatNums; sold: SeatNums };
  prevSeason?: { id: string; games: number; rev: SeatNums; sold: SeatNums };
  /** Kartenverkauf: Tribünenpreise, Preiskategorien je Spiel (fehlt in alten Spielständen). */
  tickets?: TicketSettings;
}

/** Platzart eines Rangs. */
export type SeatType = 'steh' | 'bank' | 'schale' | 'komfort' | 'business';
/** Überdachung eines Blocks. */
export type RoofType = 'none' | 'partial' | 'full';
/** 14 Blöcke: je drei auf Haupt- (West) und Gegengerade (Ost), je zwei hinter den Toren, vier Kurven in den Ecken. */
export type BlockId = 'main_n' | 'main_m' | 'main_s' | 'opp_n' | 'opp_m' | 'opp_s' | 'north_w' | 'north_e' | 'south_w' | 'south_e'
  | 'curve_nw' | 'curve_ne' | 'curve_sw' | 'curve_se';
/** Seite eines Blocks (Kurven = Ecken). */
export type BlockSide = 'main' | 'opposite' | 'north' | 'south' | 'curve';

/** Ein Rang (Unter-, Mittel-, Oberrang) eines Blocks. */
export interface StadiumTier {
  seat: SeatType;
  /** Reihen (Tiefe des Rangs): eine der vier Ausbaugrößen 8/16/26/36 (engine/stadiumRules.ts; alte Spielstände 3–36 bis zur Umstellung). */
  rows: number;
  /** Platzangebot: eng (+10 % Plätze) oder großzügig (−10 %, mehr Komfort); fehlt = normal. */
  space?: 'tight' | 'wide';
}

/** Ein Tribünenblock (Haupttribüne, Gegengerade, Kurven). */
export interface StadiumBlock {
  id: BlockId;
  tiers: StadiumTier[];
  roof: RoofType;
  /** VIP-Bereich mit Business-Club. */
  vip: boolean;
  /** Logen (Lounges) über dem Block. */
  lounges: number;
  /** Anzeigetafel (hinter dem Tor und in den Kurven). */
  scoreboard?: boolean;
  /** Bauweise: Jahr, in dessen Look der Block gebaut ist (fehlt = Baujahr des Stadions; engine/stadiumStandard.ts). */
  look?: number;
  /** Baujahr dieses Blocks (letzter Umbau; fehlt = Baujahr des Stadions). Setzt seine Komfort-Obergrenze (engine/stadiumStandard.ts). */
  built?: number;
  /** Stillinie A–E (fehlt = Linie der früheren Bauweise; engine/stadiumStyles.ts). Rein optisch. */
  style?: 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G' | 'H';
}

/** Laufender Umbau eines Blocks. */
export interface BlockProject {
  blockId: BlockId;
  target: StadiumBlock;
  /** Weitere Blöcke im selben Umbau (ganze Seite). */
  more?: StadiumBlock[];
  startDate: string;
  finishDate: string;
  /** Kosten nominal. */
  cost: number;
  financing: 'cash' | 'loan';
  /** Während des Baus gesperrte Plätze. */
  capacityLoss: number;
  /** Kompletter Neubau: alle 14 Blöcke neu, bei Fertigstellung neues Baujahr (`Stadium.built`). */
  rebuild?: boolean;
  /** Neue Ausstattung (Anzeigetafel, Banden, Laufbahn) bei Fertigstellung (engine/stadiumExtras.ts). */
  extras?: import('../engine/stadiumExtras').StadiumExtras;
  /** Bauablauf: alles gleichzeitig (fehlt), in Etappen oder Abriss mit Ausweichstadion. */
  mode?: 'parallel' | 'stages' | 'away';
  /** Etappen: Blöcke und Fertigstellung je Etappe (die erste offene ist gesperrt). */
  stages?: { ids: BlockId[]; finish: string; done?: boolean }[];
  /** Ausweichstadion: Name und Plätze während der Bauzeit. */
  away?: { name: string; capacity: number; /** Miete je Monat in 1975-Basis (fehlt = alte Formel) und Art des Angebots. */ rentBase?: number; kind?: 'city' | 'neighbour' | 'partner' };
}

/** Kredit eines Vereins (Beträge nominal). */
export interface ClubLoan {
  id: string;
  purpose: string;
  principal: number;
  remaining: number;
  /** Monatliche Rate (Zins + Tilgung, nominal). */
  monthlyRate: number;
  /** Jahreszins (z. B. 0.075). */
  annualRate: number;
  startDate: string;
  months: number;
  paidMonths: number;
  /** Zweck (engine/credit.ts); fehlt = Stadionkredit (alle älteren Kredite). */
  kind?: import('../engine/credit').LoanKind;
  /** Endfällig: monatlich nur Zinsen, Rückzahlung am Ende (Fan-Anleihe, endfälliges Darlehen). */
  bullet?: boolean;
  /** Geldgeber (Hausbank, Fan-Anleihe, Altlast …). */
  lender?: string;
}

/** Laufendes Stadion-Bauprojekt. */
export interface StadiumProject {
  targetLevel: number;
  addCapacity: number;
  addBoxes: number;
  startDate: string;
  /** Fertigstellung (ISO, jeweils 1. Juli). */
  finishDate: string;
  /** Baukosten (nominal). */
  cost: number;
  financing: 'cash' | 'loan';
  /** Während der Bauzeit gesperrte Plätze. */
  capacityLoss: number;
}

/** Verkaufte Stadion-Namensrechte. */
export interface NamingRights {
  sponsor: string;
  arenaName: string;
  /** Jahreswert in 1975-Basis (Buchung mit der Vermarktungs-Skala). */
  annualValue: number;
  fromYear: number;
  /** Läuft zum 30. Juni dieses Jahres aus. */
  untilYear: number;
}

/** Rechtsform & Anteilseigner (ab 1998 Ausgliederung möglich). */
export interface ClubCorporate {
  /** Jahr der Ausgliederung in eine Kapitalgesellschaft. */
  since: number;
  /** Anteil eines Investors in Prozent (max. 49 wegen 50+1). */
  investorShare: number;
  investorName?: string;
  /** Eingenommenes Kapital (nominal, Summe). */
  capitalRaised: number;
  /** Bisher ausgeschüttete Dividenden (nominal, Summe). */
  dividendsPaid?: number;
  /** Sponsoren als Anteilseigner mit Sitz im Aufsichtsrat (game/corporateGame.ts). */
  partners?: CorporatePartner[];
  /** Börsengang (game/creditGame.ts): Jahr, Anteil im Streubesitz (%), Ausgabewert je Prozent (nominal). */
  listed?: { since: number; float: number; issuePerPct: number };
  /** Mehrheitseigner (Investor über 50 %, nur ohne 50+1-Regel; game/majorityOwner.ts). Fehlt = keiner. */
  owner?: MajorityOwnerState;
}

/** Art des Mehrheitseigners: Renditeinvestor (Gewinn, Sparkurs), Mäzen (Erfolg, Stars), Spekulant (Wertsteigerung, Verkäufe). */
export type OwnerKind = 'rendite' | 'maezen' | 'spekulant';
/** Forderung des Mehrheitseigners für eine Saison (Prüfung am 29.6.). */
export interface OwnerDemand {
  kind: 'platz' | 'gewinn' | 'sparkurs';
  season: string;
  /** Platz (platz) bzw. Wochen-Gehaltssumme in 1975-Basis (sparkurs); gewinn: 0. */
  target: number;
}
export interface MajorityOwnerState {
  kind: OwnerKind;
  /** Zufriedenheit 0–100. */
  mood: number;
  since: string;
  demand?: OwnerDemand;
  /** Verfehlte Forderungen in Folge (ab 2 Ultimatum, bei 3 zieht der Eigner Geld ab). */
  strikes: number;
  /** Letzte Einmischung (Datum). */
  meddled?: string;
  /** Saison der letzten Kürzung bzw. Kapitalspritze. */
  cutSeason?: string;
  boostSeason?: string;
}

/** Strategischer Partner: Sponsor hält Anteile an der Profi-Gesellschaft. */
export interface CorporatePartner {
  name: string;
  /** Werbefläche des Sponsorvertrags beim Einstieg (z. B. 'brust'). */
  slot: string;
  share: number;
  since: number;
  /** Gezahlter Kaufpreis (nominal, Summe). */
  paid: number;
}

/** Frühere Ausgliederung, die wieder in den e. V. zurückgeführt wurde. */
export interface CorporateEpisode { since: number; until: number; capitalRaised: number; dividendsPaid: number }

// -----------------------------------------------------------------------------
// 9. VEREINS-FINANZEN
// -----------------------------------------------------------------------------

/** Ein einzelner Finanz-Buchungssatz (für Historie). */
export interface FinanceTransaction {
  id: string;
  /** ISO-Datum. */
  date: string;
  /** Positiv = Einnahme, negativ = Ausgabe (in DM). */
  amount: number;
  category: FinanceCategory;
  description: string;
}

/** Kategorien für Einnahmen/Ausgaben. */
export type FinanceCategory =
  | 'ticket_sales'
  | 'tv_money'
  | 'sponsorship'
  | 'merchandise'
  | 'transfer_income'
  | 'prize_money'
  | 'wages'
  | 'transfer_expense'
  | 'stadium_maintenance'
  | 'training_facilities'
  | 'staff_wages'
  | 'catering'
  | 'advertising'
  | 'commercial'
  | 'membership'
  | 'matchday'
  | 'facilities'
  | 'operations'
  /** Miete für Fremdveranstaltungen im Stadion (engine/stadiumEvents.ts). */
  | 'stadium_events'
  /** Mieteinnahmen aus eigenen Immobilien rund um das Stadion (engine/landRent.ts). */
  | 'property_rent'
  /** Zinsen (Kredite, Überziehung, Fan-Anleihe). */
  | 'interest'
  /** Ertragsteuern auf den Gewinn der Vorsaison (engine/clubTax.ts). */
  | 'taxes'
  /** Finanzierung ohne Ergebniswirkung: Kreditauszahlung, Tilgung (engine/credit.ts, Seite Bilanz). */
  | 'financing'
  | 'other';

/** Finanzielle Situation eines Vereins. */
export interface ClubFinances {
  /** Aktueller Kontostand in DM. */
  balance: number;
  /** Verfügbares Transferbudget in DM. */
  transferBudget: number;
  /** Wöchentliches Gehaltsbudget in DM. */
  wageBudget: number;
  /** Aktuell verwendete Gehaltssumme pro Woche in DM. */
  currentWageBill: number;
  /**
   * Gehaltsrahmen der KI für Spieler (Woche, 1975-Basis), gesetzt im KI-Haushalt zum Saisonstart
   * (engine/clubEconomy.ts runAiEconomy, engine/wageModel.ts). Fehlt = noch kein Rahmen (keine Prüfung).
   */
  aiWageFrame?: number;

  // --- Einnahmen (Saison bislang, in DM) ---
  income: {
    ticketSales: number;
    tvMoney: number;
    /** Trikotsponsoring (ab dem tiefen Finanzsystem NUR noch Trikot). */
    sponsorship: number;
    merchandise: number;
    transferIncome: number;
    prizeMoney: number;
    /** Catering/Wuerstchenbuden (Heimspiel-Pro-Kopf + evtl. Monatspacht). */
    catering: number;
    /** Bandenwerbung (monatliche Vertragsrate). */
    advertising: number;
    /** Vermarktung & Hospitality (Logen, Lizenzen, Partner) – Finanzen 2.0, monatlich. */
    commercial?: number;
    /** Mitgliedsbeitraege (monatlich). */
    membership: number;
    /** Miete für Fremdveranstaltungen im Stadion (Konzerte, Länderspiele …), engine/stadiumEvents.ts. */
    events?: number;
    /** Mieteinnahmen aus Immobilien rund um das Stadion (engine/landRent.ts). */
    rent?: number;
    /** Programmhefte & sonstige Spieltagserloese (pro Heimspiel). */
    matchday: number;
    other: number;
  };

  // --- Ausgaben (Saison bislang, in DM) ---
  expenses: {
    wages: number;
    transferExpense: number;
    stadiumMaintenance: number;
    trainingFacilities: number;
    staffWages: number;
    /** Monatliche Gebaeude-Fixkosten aller Einrichtungen (inkl. Catering). */
    facilities: number;
    /** Betrieb & Vermarktung: Wareneinsatz Fanartikel, Sponsoren-Betreuung, Verwaltung (engine/sponsorship.ts). */
    operations?: number;
    /** Zinsen für Kredite, Fan-Anleihen und Überziehung (fehlt in alten Ständen = 0). */
    interest?: number;
    /** Ertragsteuern auf den Gewinn der Vorsaison (engine/clubTax.ts; fehlt in alten Ständen = 0). */
    taxes?: number;
    other: number;
  };

  /** Steuerlicher Verlustvortrag (nominal, engine/clubTax.ts); fehlt = 0. */
  taxLoss?: number;

  /** Finanzierung der laufenden Saison ohne Ergebniswirkung (Kreditauszahlung `in`, Tilgung `out`; optional). */
  financing?: { in: number; out: number };

  /** Buchungshistorie. */
  transactions: FinanceTransaction[];

  /**
   * Monats-Stützpunkte des Kontostands (für den Verlaufs-Graphen).
   * Wird zu jedem Monatsabschluss ergänzt. Nur für den Manager-Verein geführt.
   */
  balanceHistory?: { date: string; balance: number }[];
  /** Kontostand je Monatsabschluss über alle Jahre (kompakt, engine/monthLog.ts; Diagramm „Max“). Nur Manager-Verein. */
  balanceLog?: import('../engine/monthLog').MonthLog;
  /** ISO-Monat (YYYY-MM) des letzten gebuchten Monatsabschlusses. */
  lastMonthlyBooking?: string;
  /** Zentrale TV-Vermarktung: Jahresbetrag der laufenden Saison (nominal, engine/clubEconomy.ts). */
  tvAnnual?: number;
  /** Vermarktung & Hospitality: Jahresbetrag der laufenden Saison (nominal). */
  commercialAnnual?: number;
  /** Liga-Ebene der laufenden Saison (1 = 1. Liga), gesetzt zum Saisonstart; fehlt = 1. */
  leagueTier?: number;
  /** Saisonbilanzen vergangener Spielzeiten (neueste zuletzt, max. 30). */
  seasonHistory?: SeasonFinanceRecord[];
  /** Finanzielles Fairplay (ab 2011) und Lizenzauflagen. */
  ffp?: { warnings: number; banSeason?: string; note?: string; forcedRelegation?: string };
}

/** Abgeschlossene Saisonbilanz eines Vereins. */
export interface SeasonFinanceRecord {
  season: string;
  income: ClubFinances['income'];
  expenses: ClubFinances['expenses'];
  revenue: number;
  result: number;
  balanceEnd: number;
  /** Gehaltsquote (Spieler + Stab) am Umsatz ohne Transfers. */
  wageRatio: number;
  /** Kreditauszahlungen / Tilgungen der Saison (optional, ab Kredite 2.0). */
  financing?: { in: number; out: number };
  /** Offene Restschuld aller Kredite am Saisonende (optional, ab 12/2026; Finanzen › Bilanz › Kennzahlen). */
  debtEnd?: number;
}

/** Marke eines Vereins: Bekanntheit regional, national, international (je 0–100). */
export interface ClubBrand {
  regional: number;
  national: number;
  international: number;
}

// -----------------------------------------------------------------------------
// 9b. VEREINSGELÄNDE / INFRASTRUKTUR
// -----------------------------------------------------------------------------

/** Ausbaubare Einrichtungen des Vereinsgeländes. */
export type FacilityKey =
  | 'stadium'        // Stadion (Kapazität → Stadioneinnahmen)
  | 'trainingCenter' // Trainingszentrum (Entwicklungs-/Lernrate)
  | 'youthAcademy'   // Jugendakademie (Anzahl/Qualität der Talente)
  | 'medical'        // Medizinische Abteilung (Regeneration/Reha)
  | 'merchandising'  // Fanshop / Merchandising (Fanartikel-Einnahmen)
  | 'catering'       // Catering / Wuerstchenbuden (Spieltags-Erloese)
  // --- Zukunfts-Einrichtungen (epochengerecht freigeschaltet) ---
  | 'rehaCenter'       // Reha-Zentrum (ab 1990): zusätzl. Reha & Regeneration
  | 'nlz'              // Nachwuchsleistungszentrum (ab 1998): schnelleres Jugendwachstum
  | 'performanceCenter'// Leistungszentrum (ab 2003): höhere Trainingsqualität
  | 'dataCenter';      // Datenanalyse-Zentrum (ab 2013): präziseres Scouting

/**
 * Infrastruktur eines Vereins: je Einrichtung eine Ausbaustufe (1–5).
 * Stufe 1 = Grundausstattung, Stufe 5 = Spitzenniveau. Die Effekte wirken real
 * in den jeweiligen Engines (siehe engine/infrastructure.ts).
 */
export interface ClubInfrastructure {
  stadium: number;
  trainingCenter: number;
  youthAcademy: number;
  medical: number;
  merchandising: number;
  /** Catering / Wuerstchenbuden (Stufe 1–5; ab 1975 verfuegbar). */
  catering?: number;
  /** Zukunfts-Einrichtungen (Stufe 1 = Grundausbau ohne Effekt; optional/nachrüstbar). */
  rehaCenter?: number;
  nlz?: number;
  performanceCenter?: number;
  dataCenter?: number;
  /** Jahr (UTC) der letzten Jugend-Nachwuchsrunde (für den jährlichen Rhythmus). */
  lastYouthIntakeYear?: number;
}

// -----------------------------------------------------------------------------
// 10. VEREIN
// -----------------------------------------------------------------------------

/** Kapitän und Standards mit eigener Reihenfolge (Ecken von links und rechts getrennt). */
export type TakerKind = 'captain' | 'penalty' | 'fkDirect' | 'fkCross' | 'cornerL' | 'cornerR';

/** Grundausrichtung / Taktik eines Vereins. */
/** Mentalität mit Ball; im Spiel von links nach rechts: Konter, Defensiv, Ausgewogen, Offensiv, Sehr offensiv (`veryAttacking`, Wunsch Pascal 12.12.2026). */
export type TacticStyle = 'defensive' | 'balanced' | 'attacking' | 'counter' | 'veryAttacking';

/** Taktische Aufstellung (Formation im Libero-System). */
export interface Tactics {
  /** Formationsbezeichnung, z.B. "1-3-3-3" oder "Libero-4-4-2". */
  formation: string;
  /** Eigene Formation gegen den Ball (engine/defShape.ts); fehlt = wie mit Ball. */
  defFormation?: string;
  /** Mentalität mit Ball (Angriffe, Risiko, Konter). */
  style: TacticStyle;
  /** Mentalität gegen den Ball (Wunsch Pascal; fehlt = aus `style` abgeleitet, `defStyleOf` in engine/tacticEra.ts). */
  defStyle?: 'defensive' | 'balanced' | 'attacking';
  /** Mannschaftsteil-Ausrichtung: Pressinghöhe (0–100). */
  pressing: number;
  /** Tempo / Spielgeschwindigkeit (0–100). */
  tempo: number;
  /** Defensive Linie (0–100, tief bis hoch). */
  defensiveLine: number;
  /** Zugewiesene Startelf (Spieler-IDs, positionsgeordnet). */
  startingXI: string[];
  /** Ersatzbank (Spieler-IDs). */
  substitutes: string[];
  /** Kapitän (Spieler-ID). */
  captainId: string | null;
  /** Elfmeterschütze (Spieler-ID). */
  penaltyTakerId: string | null;
  /** Freistoßschütze (Spieler-ID). */
  freeKickTakerId: string | null;
  /** Eckenschütze (Spieler-ID). */
  cornerTakerId: string | null;
  /** Reihenfolgen für Kapitän und Standards (Wunsch Pascal; engine/setPieceOrder.ts): spielt der Erste
   *  nicht oder ist ausgewechselt, übernimmt der Nächste. Fehlt die Liste, gelten die Einzel-IDs oben. */
  takers?: Partial<Record<TakerKind, string[]>>;

  // --- Erweiterte Aufstellung & Taktik (optional; alte Spielstände ohne) ---
  /** Zuordnung Formations-Slot-ID → Spieler-ID (maßgeblich für die Startelf). */
  lineupMap?: Record<string, string>;
  /** Zuordnung Spieler-ID → tatsächlich gespielte Position (für die Engine). */
  assignedPositions?: Record<string, Position>;
  /** Zweikampfhärte (0=zurückhaltend … 100=kompromisslos). */
  tackleHardness?: number;
  /** Einsatz der Mannschaft (0=schonend … 50=normal … 100=volle Kraft). */
  effort?: number;
  /** Abseitsfalle aktiv? */
  offsideTrap?: boolean;
  /** Fokus der Breite: 0=über die Mitte … 100=über die Flügel. */
  widthFocus?: number;
  /** Aufbauspiel: kurz (Ballbesitz), lang (direkt) oder gemischt (dazwischen). */
  buildup?: 'short' | 'mixed' | 'long';
  /** Flankenart: hoch (Kopfball), flach (Rückraum/Fuß) oder gemischt (Standard). */
  crossStyle?: 'high' | 'low' | 'mixed';
  /** Eigene Lage einzelner Formations-Slots (Slot-ID → Koordinaten in % + abgeleitete Position). */
  slotLayout?: Record<string, { x: number; y: number; position: Position }>;
  /** Aufstellung: gezogene Spieler rasten auf feste Positionsfelder ein (Standard aus, Wunsch Pascal). */
  snapToGrid?: boolean;
  /** Deckungsart (engine/tacticEra.ts): Manndeckung oder Raumdeckung (ab 1981); fehlt = Standard der Zeit. */
  marking?: 'man' | 'zone';
  /** Gegenpressing nach Ballverlust (ab 2008). */
  counterPress?: boolean;
  /** Rollen je Formations-Slot (Slot-ID → Rollen-ID, engine/tacticRoles.ts); fehlt = Grundrolle. */
  roles?: Record<string, string>;
  /** Einzelanweisungen je Formations-Slot (engine/playerInstr.ts); fehlender Wert = Vorgabe der Rolle bzw. Normal. */
  playerInstr?: Record<string, PlayerInstr>;
  /** Gegenspieler im Fokus für das kommende Spiel (engine/playerInstr.ts); wird nach dem Spiel geleert. */
  oppFocus?: OppFocus;
}

/**
 * Einzelanweisungen eines Spielers (Wunsch Pascal), kompakt: −1 / 0 / +1 je Anweisung, fehlend = Vorgabe der Rolle.
 * pa Passspiel (sicher/riskant) · dr Dribbling · sh Schüsse · ls Fernschüsse · ru Läufe in die Tiefe ·
 * po Position (halten/frei; Torwart: Linie/mitspielen) · pr Anlaufen · tk Zweikampf (fair/hart) · mk Deckung (1 = Mann).
 */
export type PlayerInstrKey = 'pa' | 'dr' | 'sh' | 'ls' | 'ru' | 'po' | 'pr' | 'tk' | 'mk';
export type PlayerInstr = Partial<Record<PlayerInstrKey, -1 | 0 | 1>>;
/** Gegenspieler im Fokus: eng decken, hart angehen oder beides. */
export interface OppFocus { playerId: string; mode: 'tight' | 'hard' | 'both' }

/** Einfaches Muster eines Trikots (alte Stände, Rückfall-Zeichnung JerseySVG ohne WebGL). */
export type KitPattern =
  | 'solid'
  | 'stripes'
  | 'hoops'
  | 'sash'
  | 'mittelstreifen'
  | 'halves';

/** Schnitt eines Trikots (Vorlagen aus dem Trikot-Studio, `data/kitStudio.ts`). */
export type KitCut = 'crew' | 'vneck' | 'polo';

/** Muster des Trikot-Studios (Reihenfolge = Nummer im Shader, Liste `KIT_STYLES` in `data/kitStudio.ts`). */
export type KitStyle =
  | 'einfarbig' | 'streifen' | 'mittelstreifen' | 'ringel' | 'wellen' | 'schaerpe' | 'nadelstreifen'
  | 'brustring' | 'schulterkeile' | 'tannen' | 'verlaufsstreifen' | 'kanten' | 'zweigeteilt' | 'geviertelt'
  | 'karo' | 'diagonalstreifen' | 'chevron' | 'kreuz' | 'farbverlauf' | 'rauten' | 'abstrakt'
  // ab hier nur im Spiel (nicht im Godot-Studio), Wunsch Pascal 14.12.2026: ~50 Muster
  | 'doppelstreifen' | 'seitenbahnen' | 'brustband' | 'schulterjoch' | 'diagonalgeteilt' | 'bogen' | 'punkte'
  | 'pixel' | 'zickzack' | 'tarnung' | 'marmor' | 'splitter' | 'gitter' | 'waben' | 'trikolore' | 'querbahnen'
  | 'saum' | 'fischgrat' | 'feinringel' | 'pfeil' | 'strahlen' | 'grossewelle' | 'auslaufstreifen' | 'kreise'
  | 'quergeteilt' | 'schulterbahn' | 'seitenstreifen' | 'vichy' | 'linienraster';

/**
 * Kosmetisches Trikot-Design. Grundlage: Grundfarbe + Zweitfarbe + einfaches Muster (alte Stände).
 * Alle weiteren Felder kommen aus dem Trikot-Studio und sind optional – fehlen sie, leitet
 * `resolveKit` (data/kits.ts) sie aus `pattern` bzw. den Standardwerten ab (abwärtskompatibel).
 */
export interface Kit {
  /** Grundfarbe (Studio: Farbe 1). */
  primary: string;
  /** Musterfarbe (Studio: Farbe 2). */
  secondary: string;
  /** Einfaches Muster (alte Stände; bei Studio-Mustern das nächstliegende einfache Muster). */
  pattern: KitPattern;
  /** Schnitt (fehlt = Rundhals). */
  cut?: KitCut;
  /** Studio-Muster (fehlt = aus `pattern`). */
  style?: KitStyle;
  /** Akzentfarbe (Paspel, Verlauf, Linien; Studio: Farbe 3). */
  accent?: string;
  /** Kragen, Bündchen, Ärmel. */
  collar?: string;
  cuff?: string;
  sleeve?: string;
  /** Ärmel in eigener Farbe · Muster nur auf dem Rumpf · Ärmel getauscht · Muster spiegeln. */
  sleeveOwn?: boolean;
  sleevePlain?: boolean;
  sleeveSwap?: boolean;
  flip?: boolean;
  /** Regler: Anzahl (1–24), Breite (0–1), Winkel (Grad), Versatz/Höhe (0–1), Welle (0–2). */
  count?: number;
  width?: number;
  angle?: number;
  offset?: number;
  wave?: number;
  /** Epoche der Vorlage (erstes Jahr des Jahrzehnts, data/kitTemplates.ts; 0/fehlt = laufende Saison). */
  era?: number;
  /** Lange Ärmel (Torwart). */
  long?: boolean;
}

// -----------------------------------------------------------------------------
// 10b. KOMMERZ / VERTRAEGE (Trikotsponsoring, Banden, Catering)
// -----------------------------------------------------------------------------

/** Betriebsform der Catering-/Wuerstchenbuden. */
export type CateringMode = 'eigenbetrieb' | 'umsatz' | 'verpachtung';

/**
 * Ein laufender Vermarktungs-Vertrag (Trikot oder Banden). `annualValue` wird in
 * 1975-DM-Basis gespeichert und bei jeder Buchung mit `economyScale(year)`
 * skaliert, damit ein Mehrjahresvertrag real konstant bleibt (nominal mitwaechst).
 */
export interface SponsorContract {
  /** Sponsor-/Vermarkter-Name. */
  name: string;
  /** NOMINAL DM/Jahr in 1975-Basis. */
  annualValue: number;
  /** Laufzeit gesamt (Saisons). */
  yearsTotal: number;
  /** Restlaufzeit (Saisons). */
  yearsLeft: number;
}

/** Ein Vertragsangebot (je Saison neu erzeugt). */
export interface SponsorOffer {
  name: string;
  /** NOMINAL DM/Jahr in 1975-Basis. */
  annualValue: number;
  /** Laufzeit (Saisons). */
  years: number;
}

/** Kommerz-Zustand eines Vereins (Vertraege, Angebote, Catering-Modus). */
export interface ClubCommerce {
  /** Aktiver Trikotsponsor (optional). */
  shirtSponsor?: SponsorContract;
  /** Aktiver Bandenwerbe-Partner (optional). */
  banden?: SponsorContract;
  /** Betriebsform der Wuerstchenbuden (Default 'verpachtung'). */
  cateringMode: CateringMode;
  /** Catering-Jahresvertrag des eigenen Vereins (game/cateringGame.ts): feste Summe für eine Saison, nominal. */
  cateringDeal?: { season: string; caterer: string; annual: number };
  /** Aktuelle Trikot-Angebote (je Saison neu). */
  shirtOffers?: SponsorOffer[];
  /** Aktuelle Banden-Angebote (je Saison neu). */
  bandenOffers?: SponsorOffer[];
  // --- Sponsoring 2.0 (engine/sponsorship.ts, game/sponsorGame.ts) ---------------------
  /** Version der Sponsoring-Daten (fehlt = alter Stand → migrateSponsorship). */
  sponsorV?: number;
  /** Laufende Verträge aller Werbeflächen. `shirtSponsor`/`banden` bleiben als Spiegel. */
  deals?: import('./sponsor').SponsorDeal[];
  /** Offene Angebote (nur eigener Verein). */
  dealOffers?: import('./sponsor').SponsorDealOffer[];
  /** Pflichtreisen aus Sponsor-Klauseln (Schnittstelle Trainingslager). */
  campObligations?: import('./sponsor').CampObligation[];
  /** Liga-Ebene der Vorsaison (Abstiegsklauseln). */
  lastTier?: number;
  /** Chronik der Sponsor-Ereignisse (eigener Verein, max. 30). */
  sponsorLog?: import('./sponsor').SponsorLogEntry[];
}

/** Ein 1. Liga-Verein. */
export interface Club {
  /** Gastverein (game/worldSquad.ts): Sim-Verein, für ein eigenes Pflichtspiel bis zum Saisonwechsel voll angelegt; zählt nicht zur Spielerliga. */
  guest?: true;
  /** Eingespieltheit (engine/cohesion.ts): eingeübte Anweisungen, Formationen, Stammelf; fehlt = neutral. */
  cohesion?: import('../engine/cohesion').Cohesion;
  /** Harmonie zwischen Spielern (engine/harmony.ts): gemeinsame Spielzeit je Paar, Freundschaften, Streit; fehlt = geschätzt. */
  harmony?: import('../engine/harmony').HarmonyStore;
  id: string;
  name: string;
  /** Kurzname / Abkürzung (z.B. "FCB"). */
  shortName: string;
  /** Stadt. */
  city: string;
  /** Gründungsjahr. */
  founded: number;
  /** Vereinsfarben (Hex-Codes). */
  colors: {
    primary: string;
    secondary: string;
  };
  /**
   * Optionales benutzerdefiniertes Wappen als Data-URL (base64, PNG).
   * Wenn gesetzt, zeigt <ClubCrest> dieses Bild statt des generierten Wappens.
   * Rein kosmetisch; fehlt in Altständen → generiertes Wappen (abwärtskompatibel).
   */
  customCrest?: string;
  /**
   * Optionale benutzerdefinierte Trikots (Heim/Auswärts). Rein kosmetisch.
   * Fehlt in Altständen → aus `colors` abgeleitet (abwärtskompatibel).
   */
  kits?: {
    home: Kit;
    away: Kit;
    /** Ausweichtrikot (jährliche Trikotvorstellung, game/kitLaunch.ts). Fehlt = erzeugt (`thirdKit`). */
    third?: Kit;
  };
  /** Ansehen / Reputation (0–100). */
  reputation: number;

  /** Spieler-IDs im Kader. */
  playerIds: string[];
  /** Spieler-IDs in der Jugendakademie (nicht im A-Kader). */
  youthPlayerIds: string[];
  /** Nachwuchs-Investitionen (Bausteine, Etat, Ruf; engine/youthAcademy.ts). Optional für alte Spielstände. */
  youthInvest?: import('../engine/youthAcademy').YouthInvest;
  /** Kabine: Teamstimmung, Kapitän/Mannschaftsrat, Konflikte, Gespräche (engine/dressingRoom.ts). */
  dressingRoom?: import('../engine/dressingRoom').DressingRoomState;
  /** Ausbaustufen des Vereinsgeländes. */
  infrastructure: ClubInfrastructure;
  /** Stadion. */
  stadium: Stadium;
  /** Finanzen. */
  finances: ClubFinances;
  /** Taktik & Aufstellung. */
  tactics: Tactics;
  /** Trainingsplan-ID / eingebetteter Trainingsplan. */
  trainingSchedule: TrainingSchedule;

  /** Ob dies der vom Nutzer verwaltete Verein ist. */
  isPlayerControlled: boolean;
  /** Saison, in der der Verein in die Spielerliga aufgestiegen ist (optional, game/season.ts 5a; KI-Aufstiegssommer in game/aiClubs.ts). */
  promotedSeason?: string;
  /** KI-Stärke bei Management-Entscheidungen (0–100), nur für KI-Vereine. */
  aiManagerSkill: number;

  /** Saison-Ziel (Erwartung des Vorstands). */
  boardExpectation: string;
  /** Vorstandsvertrauen in den Trainer (0–100). */
  boardConfidence: number;

  /** Kommerz/Vertraege (Trikot, Banden, Catering). Optional → Migration. */
  commerce?: ClubCommerce;
  /** Marke (Finanzen 2.0): treibt Sponsoring und Fanartikel. Optional → wird nachgerüstet. */
  brand?: ClubBrand;
  /** Mitglieder (nur eigener Verein, aus dem Vereinsumfeld); bestimmt die Beiträge. */
  members?: number;
  /** Kredite (Stadionbau u. a.). */
  loans?: ClubLoan[];
  /** Aufrufe an die Fans (Spendenaufruf/Fan-Anleihe) je Saison, neueste zuletzt (game/creditGame.ts; optional). */
  fanAppeals?: { season: string; kind: 'spende' | 'anleihe'; ok: boolean; amount: number }[];
  /** Laufender Stadionausbau. */
  stadiumProject?: StadiumProject;
  /** Verkaufte Stadion-Namensrechte. */
  namingRights?: NamingRights;
  /** Tribünennamen: nach Vereinslegenden oder Sponsoren (game/standNames.ts, nur eigener Verein). */
  standNames?: Partial<Record<StandId, StandName>>;
  /** Ernannte Vereinslegenden (game/standNames.ts). */
  clubLegends?: ClubLegend[];
  /** Kapitalgesellschaft / Investor (ab 1998). */
  corporate?: ClubCorporate;
  /** Abgeschlossene Ausgliederungen (Rückführung in den e. V.). */
  corporateHistory?: CorporateEpisode[];
  /** Punktabzug (Lizenzauflage wegen Überschuldung) für eine Saison. */
  pointDeduction?: { season: string; points: number; reason: string };
  /** KI-Trainer (nur KI-Vereine; der eigene Verein hat keinen – das bist du). */
  coach?: ClubCoach;
  /** Frühere Trainer des Vereins (älteste zuerst). */
  coachHistory?: CoachHistoryEntry[];
  /** Stadionumfeld (Vereinsgelände 2.0, engine/grounds.ts). Optional → migrateGrounds. */
  grounds?: import('./grounds').ClubGrounds;
  /** Erinnerungsstücke fürs Vereinsmuseum (game/legacy/museum.ts); fehlt = keine. */
  memorabilia?: import('../game/legacy/museum').Memorabilia;
  /** Fanartikel des eigenen Vereins: Sortiment, Lager, Preise, Statistik (game/merchGame.ts). Fehlt bei KI-Vereinen. */
  merchShop?: import('./merch').MerchShop;
}

/** Spielstil eines KI-Trainers (bestimmt Ausrichtung/Formation der KI). */
export type CoachStyle = 'offensiv' | 'ausgewogen' | 'defensiv' | 'konter';
/** Kaderphilosophie eines KI-Trainers: Jugend hochziehen, einkaufen oder beides. */
export type CoachPhilosophy = 'jugend' | 'einkauf' | 'ausgewogen';

/** Trainer eines KI-Vereins (game/coachCarousel.ts, engine/aiManager.ts). */
export interface ClubCoach {
  id: string;
  name: string;
  age: number;
  nationality: string;
  style: CoachStyle;
  philosophy: CoachPhilosophy;
  /** Ansehen 0–100. */
  reputation: number;
  /** Im Amt seit (ISO-Datum). */
  since: string;
  /** Lieblingsformation (ID aus data/formations.ts). */
  preferredFormation?: string;
  /** Druck vom Vorstand 0–100. */
  pressure: number;
  /** Ligabilanz der abgeschlossenen Saisons im Amt (game/coachRecord.ts); fehlt bei alten Spielständen. */
  rec?: CoachRecord;
  /** War schon Person auf dem Arbeitsmarkt (Co-Trainer, dein früherer Cheftrainer): Fähigkeiten bleiben erhalten (engine/staffGen.ts). */
  sm?: import('../engine/staffGen').StaffSnapshot;
}

/** Ligabilanz eines Trainers: Siege/Remis/Niederlagen, Titel. */
export interface CoachRecord { w: number; d: number; l: number; titles?: number; /** Spiele bis zu diesem Datum sind enthalten. */ upTo?: string }

/** Eintrag der Trainerhistorie eines Vereins. */
export interface CoachHistoryEntry {
  name: string;
  from: string;
  to: string;
  reason: 'entlassen' | 'ruhestand' | 'abgeworben' | 'vertragsende';
  /** Ligabilanz in dieser Amtszeit (fehlt bei alten Einträgen). */
  rec?: CoachRecord;
  /** Eintrag gehört zu dir als Trainer (game/careerGame.ts). */
  human?: boolean;
}

// -----------------------------------------------------------------------------
// 11. MATCH-SYSTEM
// -----------------------------------------------------------------------------

/** Typ eines Match-Events. */
export type MatchEventType =
  | 'kickoff'
  | 'goal'
  | 'own_goal'
  | 'penalty_goal'
  | 'penalty_missed'
  | 'penalty_saved'
  | 'yellow_card'
  | 'yellow_red_card'
  | 'red_card'
  | 'substitution'
  | 'injury'
  | 'chance'          // Torchance ohne Tor
  | 'save'            // Torwartparade
  | 'corner'
  | 'free_kick'
  | 'offside'
  | 'foul'
  | 'half_time'
  | 'full_time'
  | 'extra_time_start' // Beginn der Verlängerung (Pokal)
  | 'extra_time_half'  // Seitenwechsel in der Verlängerung
  | 'extra_time_end'   // Ende der Verlängerung
  | 'shootout_start'   // Beginn des Elfmeterschießens
  | 'shootout_goal'    // verwandelter Elfmeter im Schießen
  | 'shootout_miss'    // verschossener/gehaltener Elfmeter im Schießen
  | 'shootout_end'     // Ende des Elfmeterschießens
  | 'commentary';     // reiner Kommentar-Text

/** Ein Ereignis innerhalb eines Spiels (Text-Event für den Live-Ticker). */
export interface MatchEvent {
  id: string;
  /** Spielminute (0–90+). */
  minute: number;
  type: MatchEventType;
  /** Betroffener Verein (ID). */
  clubId: string;
  /** Hauptbeteiligter Spieler (ID), z.B. Torschütze. */
  playerId?: string;
  /** Sekundär beteiligter Spieler (ID), z.B. Vorlagengeber / eingewechselt. */
  secondaryPlayerId?: string;
  /** Ausformulierter Kommentar-Text. */
  commentary: string;
  /** Zwischenstand nach diesem Event (Heim:Auswärts). */
  scoreAfter?: { home: number; away: number };
}

/** Endergebnis / Zusammenfassung eines Spiels. */
export interface MatchResult {
  homeGoals: number;
  awayGoals: number;
  /** Ballbesitz Heim in Prozent (0–100). */
  homePossession: number;
  homeShots: number;
  awayShots: number;
  homeShotsOnTarget: number;
  awayShotsOnTarget: number;
  homeCorners: number;
  awayCorners: number;
  homeFouls: number;
  awayFouls: number;
  homeYellowCards: number;
  awayYellowCards: number;
  homeRedCards: number;
  awayRedCards: number;
  /** Zuschauerzahl. */
  attendance: number;
  /** Spieler des Spiels (ID). */
  manOfTheMatchId?: string;
}

/** Status eines Spiels. */
export type MatchStatus = 'scheduled' | 'in_progress' | 'finished';

/** Ein einzelnes Spiel (Begegnung). */
export interface Match {
  id: string;
  /** Spieltag (1–34). */
  matchday: number;
  /** ISO-Datum des Spiels. */
  date: string;
  /** Heimverein (ID). */
  homeClubId: string;
  /** Auswärtsverein (ID). */
  awayClubId: string;
  status: MatchStatus;
  /** Ergebnis (null bis gespielt). */
  result: MatchResult | null;
  /** Chronologische Liste der Text-Events (null bis gespielt/simuliert). */
  events: MatchEvent[];
  /** Ob am Spiel ein vom Nutzer kontrollierter Verein beteiligt ist. */
  involvesPlayerClub: boolean;
  /** Verlegt/abgesagt (game/fixtureWatch.ts): Ursprungstermin, Grund, Anzahl Absagen. */
  moved?: MatchMove;
}

/** Grund einer Spielverlegung: Wetter (Nachholspiel) oder Terminkonflikt (Wochenendverlegung). */
export type MatchMoveReason = 'schnee' | 'frost' | 'nebel' | 'regen' | 'europapokal' | 'pokal' | 'termin';

export interface MatchMove {
  /** Ursprünglicher Termin laut Spielplan. */
  orig: string;
  why: MatchMoveReason;
  /** Tag der Entscheidung (Absage/Verlegung). */
  on: string;
  /** Anzahl der Wetter-Absagen. */
  n: number;
  /** Nachholspiel unter der Woche (nach Absage). */
  makeup?: boolean;
}

// -----------------------------------------------------------------------------
// 12. LIGA-SYSTEM
// -----------------------------------------------------------------------------

/** Punktesystem: 2-Punkte-Regel (historisch bis 1994/95) oder 3-Punkte-Regel. */
export type PointSystem = '2-point' | '3-point';

/** Eine Zeile in der Ligatabelle. */
export interface LeagueTableRow {
  clubId: string;
  /** Aktueller Tabellenplatz (1–18). */
  position: number;
  /** Vorheriger Platz (für Auf-/Abstiegs-Pfeile). */
  previousPosition: number;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  /** Tordifferenz (goalsFor - goalsAgainst). */
  goalDifference: number;
  points: number;
  /** Punktabzug (bereits in `points` eingerechnet). */
  deduction?: number;
  /** Letzte 5 Ergebnisse (neueste zuletzt). */
  form: ('W' | 'D' | 'L')[];
}

/** Die komplette Ligatabelle. */
export interface LeagueTable {
  season: string;
  pointSystem: PointSystem;
  rows: LeagueTableRow[];
  /** ISO-Datum der letzten Aktualisierung. */
  lastUpdated: string;
}

/** Der komplette Spielplan der Liga. */
export interface Fixtures {
  /** Alle Spiele der Saison. */
  matches: Match[];
  /** Aktueller/nächster Spieltag. */
  currentMatchday: number;
  /** Gesamtzahl der Spieltage (34). */
  totalMatchdays: number;
}

// -----------------------------------------------------------------------------
// 13. KALENDER-SYSTEM
// -----------------------------------------------------------------------------

/** Typ eines Kalender-Events. */
export type EventType =
  | 'matchday'          // Spieltag
  | 'training'          // Trainingstag
  | 'transfer_window_open'
  | 'transfer_window_close'
  | 'transfer_deadline'
  | 'rating_update'     // periodische Neubewertung der Spieler
  | 'contract_expiry'   // Vertragsende
  | 'board_review'      // Vorstandssitzung / Zielüberprüfung
  | 'injury_return'     // Rückkehr eines Spielers
  | 'season_start'
  | 'season_end'
  | 'winter_break'      // Winterpause
  | 'press_conference'
  | 'cup_matchday'      // Landespokal-Runde
  | 'euro_matchday'     // Europapokal-Runde (ec/cwc/uefa)
  | 'super_cup'         // Supercup / Ligapokal / Europäischer Supercup (game/superCupGame.ts)
  | 'cup_draw'          // Auslosung einer Pokal-/Europapokalrunde (game/cupDraw.ts)
  | 'custom';

/** Ein Ereignis im Spielkalender. */
export interface CalendarEvent {
  id: string;
  /** ISO-Datum, an dem das Event stattfindet. */
  date: string;
  type: EventType;
  title: string;
  description: string;
  /** Optional zugehörige Match-ID (bei Spieltagen). */
  matchId?: string;
  /** Optional: Index der Pokalrunde (bei type 'cup_matchday' / 'euro_matchday'). */
  cupRoundIndex?: number;
  /** Optional: Europapokal-Wettbewerb (bei type 'euro_matchday'). */
  euroComp?: 'ec' | 'cwc' | 'uefa';
  /** Optional: Spieltermin innerhalb der Runde (0 = Hinspiel/1. Spieltag, 1 = Rückspiel/Wiederholung …). */
  leg?: number;
  /** Optional zugehörige Club-ID. */
  clubId?: string;
  /** Optional zugehörige Player-ID. */
  playerId?: string;
  /** Ob das Event bereits verarbeitet wurde. */
  processed: boolean;
  /** Ob das Event Aufmerksamkeit des Nutzers erfordert (z.B. Aufstellung). */
  requiresAction: boolean;
}

/**
 * Der Spielkalender mit Auto-Advance.
 * 1 Tag pro Sekunde, Start/Stop per Leertaste (isRunning).
 */
export interface GameCalendar {
  /** Aktuelles Spieldatum (ISO). */
  currentDate: string;
  /** Saison-Startdatum (ISO), z.B. 1980-08-15. */
  seasonStartDate: string;
  /** Saison-Enddatum (ISO), z.B. 1981-06-13. */
  seasonEndDate: string;
  /** Ob der Auto-Advance-Timer läuft (gesteuert per Leertaste). */
  isRunning: boolean;
  /** Geschwindigkeit in Millisekunden pro Tag (Default 1000 = 1 Tag/Sek). */
  speedMs: number;
  /** Alle Kalender-Events (chronologisch). */
  events: CalendarEvent[];
  /** Datum, bis zu dem der Nutzer vorspulen möchte (optional). */
  advanceUntil?: string;
  /**
   * Merker: Der Vorlauf wurde für eine Aktion (Spieltag, große Bewertung,
   * Saisonende …) angehalten, OHNE das Datum weiterzuschalten. So bleibt die
   * Zentrale auf dem korrekten Tag (z.B. AM Spieltag) stehen. Der Tageswechsel
   * wird beim Fortsetzen des Vorlaufs nachgeholt, damit jeder Tag genau einmal
   * verarbeitet wird.
   */
  pendingAdvance?: boolean;
}

// -----------------------------------------------------------------------------
// 14. TRAINING-SYSTEM
// -----------------------------------------------------------------------------

/** Schwerpunkt einer Trainingseinheit. */
export type TrainingFocus =
  | 'fitness'
  | 'technique'
  | 'tactics'
  | 'strength'
  | 'standards'   // Standardsituationen (Ecken, Freistöße, Elfmeter)
  | 'shooting'
  | 'defending'
  | 'passing'
  | 'recovery'    // Regeneration (niedrige Belastung)
  | 'rest';       // Ruhetag

/** Intensität einer Trainingseinheit. */
export type TrainingIntensity = 'low' | 'medium' | 'high' | 'very_high';

/** Eine einzelne Trainingseinheit (typischerweise pro Tag). */
export interface TrainingSession {
  id: string;
  /** Wochentag (0 = Montag ... 6 = Sonntag). */
  dayOfWeek: number;
  focus: TrainingFocus;
  intensity: TrainingIntensity;
  /** Belastungswert dieser Einheit (beeinflusst Fitness/Überlastung). */
  loadValue: number;
  /** Optionaler Attribut-Fokus für gezieltes Training. */
  targetAttributes?: AttributeKey[];
}

/** Der Wochen-Trainingsplan eines Vereins. */
export interface TrainingSchedule {
  /** 7 Einheiten (Mo–So). */
  sessions: TrainingSession[];
  /** Gesamt-Wochenintensität (abgeleitet). */
  weeklyIntensity: number;
  /**
   * Überbelastungs-Warnung: true, wenn kumulierte Last einen Grenzwert
   * überschreitet und Verletzungsrisiko steigt.
   */
  overloadWarning: boolean;
  /** Qualität der Trainingsanlagen (0–100), beeinflusst Effektivität. */
  facilitiesQuality: number;
}

/** Ergebnis eines Trainingsdurchlaufs für einen Spieler (für Rückmeldungen). */
export interface TrainingReport {
  playerId: string;
  date: string;
  /** Attribut-Veränderungen dieser Einheit/Periode. */
  attributeChanges: Partial<Record<AttributeKey, number>>;
  /** Veränderung der Fitness. */
  fitnessChange: number;
  /** Ob durch das Training eine Verletzung entstand. */
  injuryOccurred: boolean;
  /** Kurze Textnotiz. */
  note: string;
}

// -----------------------------------------------------------------------------
// 14b. WOCHEN-TRAININGSPLANER (vorgefertigte Trainingsblöcke, 7×3 Slots)
// -----------------------------------------------------------------------------

/** Thematische Kategorie eines vorgefertigten Trainingsblocks. */
export type TrainingBlockCategory =
  | 'conditioning'  // Ausdauer / Kondition
  | 'speed'         // Schnelligkeit / Antritt
  | 'strength'      // Kraft / Athletik
  | 'technique'     // Technik / Ballkontrolle
  | 'passing'       // Passspiel / Spielaufbau
  | 'shooting'      // Torschuss / Abschluss
  | 'defending'     // Verteidigung / Zweikampf
  | 'tactics'       // Taktik / Positionsspiel
  | 'goalkeeping'   // Torwarttraining
  | 'setpieces'     // Standardsituationen
  | 'heading'       // Kopfball
  | 'mental'        // Mentaltraining
  | 'matchplay'     // Spielformen / Match Practice
  | 'analysis'      // Video-/Spielanalyse
  | 'athletics'     // Athletik & Stabilisation
  | 'recovery';     // Regeneration

/** Intensität eines Trainingsblocks (bestimmt Fitness-Kosten & Lerntempo). */
export type BlockIntensity = 'low' | 'medium' | 'high';

/**
 * Ein vorgefertigter Trainingsblock, den der Manager in einen Slot ziehen/legen
 * kann. Jeder Block deckt bestimmte Attribute (mit Gewichtung 0..1) ab und hat
 * eine Intensität sowie einen Belastungswert (Fitness-Kosten-Basis).
 */
export interface TrainingBlock {
  id: string;
  name: string;
  /** Icon-Name aus components/iconPaths.ts. */
  icon: string;
  /** Erst ab diesem Jahr im Trainingsplan verfügbar (fehlt = schon 1975). */
  unlockYear?: number;
  /** Nur bis einschließlich dieses Jahres verfügbar (fehlt = immer; z. B. Hallentraining bis 2004). */
  untilYear?: number;
  category: TrainingBlockCategory;
  intensity: BlockIntensity;
  /** Belastungswert (Fitness-Kosten-Basis pro Einheit, 0..10). */
  load: number;
  /** Abgedeckte Attribute mit Gewichtung (0..1, 1 = Hauptfokus). */
  attributes: Partial<Record<AttributeKey, number>>;
  /** Kurzbeschreibung für die UI. */
  description: string;
}

/** Die drei Trainings-Slots eines Tages (Block-IDs oder null = frei). */
export interface DaySlots {
  /** Einheit 1 (Vormittag). */
  slot1: string | null;
  /** Einheit 2 (Nachmittag). */
  slot2: string | null;
  /** Extraeinheit (zusätzliche Belastung). */
  extra: string | null;
}

/**
 * Wochen-Trainingsplan: 7 Tage (Index 0 = Montag … 6 = Sonntag), je 3 Slots.
 * An Tagen mit Pflichtspiel wird nicht trainiert (Slots gesperrt).
 */
export interface WeeklyTrainingPlan {
  days: DaySlots[];
  /** Optional: vorgemerkte Wochenvorlagen (Montag ISO → Vorlagen-ID), Training › Langfristig (game/trainingSeason.ts). */
  schedule?: Record<string, string>;
}

// -----------------------------------------------------------------------------
// 14c. ENTWICKLUNGS-ERGEBNISSE (Auf-/Abwertungs-Screen)
// -----------------------------------------------------------------------------

/** Richtung einer Wertveränderung. */
export type DevDirection = 'up' | 'down';

/** Eine einzelne sichtbare Wertveränderung eines Spielers. */
export interface DevelopmentResult {
  /** Betroffenes Attribut, oder 'overall' für eine OVR-Änderung. */
  attribute: AttributeKey | 'overall';
  /** Deutscher Anzeigename des Attributs. */
  attributeLabel: string;
  oldValue: number;
  newValue: number;
  direction: DevDirection;
}

/**
 * Zusammengefasste Entwicklung EINES Spielers für die Auf-/Abwertungs-Präsentation
 * (Trommelwirbel-Screen). Bündelt alle Änderungen eines Bewertungslaufs.
 */
export interface PlayerDevReveal {
  playerId: string;
  /** Alle Einzelveränderungen (mind. eine). */
  changes: DevelopmentResult[];
  /** Netto-OVR-Richtung: >0 Aufwertung, <0 Abwertung, 0 gemischt/neutral. */
  netOvr: number;
  /** Begründungstext (aus dem Ereignis-Katalog). */
  reason: string;
  /** Selten: nicht beeinflussbares Lebensereignis (statt Trainings-Grund). */
  isLifeEvent: boolean;
}

// -----------------------------------------------------------------------------
// 15. TRANSFER-SYSTEM
// -----------------------------------------------------------------------------

/** Status eines Transferfensters. */
export type TransferWindowStatus = 'closed' | 'open';

/** Status eines Transferangebots. */
export type TransferStatus =
  | 'pending'      // wartet auf Antwort
  | 'accepted'     // Vereine einig
  | 'rejected'     // abgelehnt
  | 'negotiating'  // in Verhandlung
  | 'withdrawn'    // zurückgezogen
  | 'completed';   // abgeschlossen (Spieler gewechselt)

/** Ein Transferfenster (Zeitraum). */
export interface TransferWindow {
  status: TransferWindowStatus;
  /** ISO-Startdatum. */
  openDate: string;
  /** ISO-Enddatum (Deadline). */
  closeDate: string;
  /** Bezeichnung, z.B. "Sommer 1980" oder "Winter 1981". */
  label: string;
}

/** Ein Transferangebot zwischen zwei Vereinen. */
export interface TransferOffer {
  id: string;
  /** Betroffener Spieler (ID). */
  playerId: string;
  /** Verein, der abgibt (ID). */
  sellingClubId: string;
  /** Verein, der kauft (ID). */
  buyingClubId: string;
  /** Gebotene Ablösesumme in DM. */
  fee: number;
  /** Angebotenes Wochengehalt an den Spieler in DM. */
  proposedWage: number;
  /** Vertragslaufzeit in Jahren. */
  contractLength: number;
  status: TransferStatus;
  /** ISO-Datum des Angebots. */
  date: string;
  /** Ob der Nutzer der Initiator ist. */
  initiatedByPlayer: boolean;
  /** Optionale Gegenforderung / Verhandlungsnotiz. */
  counterOffer?: number;
  /** Ablauf-/Antwortfrist (ISO-Datum). */
  expiryDate: string;
}

// -----------------------------------------------------------------------------
// 16. NACHRICHTEN / INBOX
// -----------------------------------------------------------------------------

/** Kategorie einer Inbox-Nachricht. */
export type MessageCategory =
  | 'transfer'
  | 'injury'
  | 'match'
  | 'board'
  | 'contract'
  | 'training'
  | 'media'
  | 'cup'
  | 'milestone'
  | 'general';

/**
 * Eine Nachricht/E-Mail in der Inbox ("Nachrichten") des Nutzers.
 * Wird in der Liste als Betreff + Kurztext angezeigt und öffnet beim Anklicken
 * eine ausführliche E-Mail-Detailansicht (Absender, Betreff, Datum, Fließtext).
 */
export interface InboxMessage {
  id: string;
  /** ISO-Datum, an dem die Nachricht eintraf. */
  date: string;
  category: MessageCategory;
  /** Absender (z.B. "Sportdirektor", "Pressestelle", "Mannschaftsarzt"). */
  from: string;
  /** Betreffzeile. */
  subject: string;
  /** Kurztext / Vorschau in der Listenansicht. */
  shortText: string;
  /** Ausführlicher Fließtext für die Detailansicht. */
  bodyText: string;
  /** Gelesen-Status (für Ungelesen-Badge). */
  read: boolean;
  /** Ob eine Entscheidung / Aktion erforderlich ist. */
  actionRequired?: boolean;
  /** Optionale verknüpfte Entität (Spieler/Verein/Angebot). */
  relatedId?: string;
  /** Entscheidungsmöglichkeiten (Zufallsereignisse, engine/randomEvents.ts). */
  choices?: MessageChoice[];
  /** Verknüpftes Ereignis inkl. Frist und Ergebnis. */
  eventRef?: MessageEventRef;
  /** Ergebnis nach der Entscheidung (wird unter dem Text angezeigt). */
  resultText?: string;
  /** Moral-Reaktion der beteiligten Spieler auf die Entscheidung (game/messagePlayers.ts). */
  moraleFx?: { pid: string; d: number; w: string }[];
  /** Auswirkung auf einen Blick (Geld, Moral, Fans …), steht in gesammelten Meldungen vorn in der Zeile (Wunsch Pascal 19.12.2026). */
  impact?: MsgImpact[];
}

/** Eine Auswirkung einer Meldung: Bezeichnung („Moral“, „Kosten“) + Wert („+2“, „−12.000 €“). */
export interface MsgImpact { label: string; value: string; tone?: 'pos' | 'neg' }

export interface MessageChoice { id: string; label: string; hint?: string }

export interface MessageEventRef {
  type: string;
  playerId?: string;
  /** Datum, bis zu dem entschieden werden kann (danach Standardwahl). */
  deadline: string;
  defaultChoice?: string;
  resolved?: string;
  data?: Record<string, number | string>;
}

// -----------------------------------------------------------------------------
// 16a. Verband-POKAL (K.-o.-Wettbewerb)
// -----------------------------------------------------------------------------

/** Wie eine Pokalbegegnung entschieden wurde. */
export type CupTieDecision = 'regular' | 'aet' | 'penalties';

/** Eine einzelne K.-o.-Begegnung (Single-Leg) im Landespokal. */
export interface CupTie {
  id: string;
  /** Index der Runde (0 = 1. Hauptrunde). */
  round: number;
  /** Heimverein (ID) — der zuerst gezogene Verein hat Heimrecht. */
  homeClubId: string;
  /** Auswärtsverein (ID). */
  awayClubId: string;
  /** ISO-Datum der Begegnung. */
  date: string;
  /** Ob die Begegnung bereits ausgespielt wurde. */
  played: boolean;
  /** Ob der vom Nutzer gesteuerte Verein beteiligt ist. */
  involvesPlayerClub: boolean;
  /** Vollständiges Match-Objekt (mit Events) nach dem Spiel, sonst null. */
  match: Match | null;
  /** Tore Heim nach regulärer Zeit + evtl. Verlängerung (null bis gespielt). */
  homeGoals: number | null;
  /** Tore Auswärts nach regulärer Zeit + evtl. Verlängerung. */
  awayGoals: number | null;
  /** Art der Entscheidung. */
  decision: CupTieDecision | null;
  /** Ergebnis des Elfmeterschießens (falls decision === 'penalties'). */
  penalties: { home: number; away: number } | null;
  /** Sieger der Begegnung (Club-ID), null bis entschieden. */
  winnerClubId: string | null;
  /** Europapokal 2.0: Hin-/Rückspiel bzw. Landespokal: erstes Spiel + Wiederholung (types/euro2.ts). */
  legs?: import('./euro2').CupLeg[];
  /** Entschieden durch die Auswärtstorregel. */
  awayGoalsWin?: boolean;
}

/** Eine Runde im Landespokal (z.B. Achtelfinale). */
export interface CupRound extends CupRoundV2 {
  /** Index der Runde (0-basiert). */
  index: number;
  /** Anzeigename der Runde (z.B. "Achtelfinale"). */
  name: string;
  /** ISO-Datum, an dem die Runde ausgetragen wird. */
  date: string;
  /** Ob die Auslosung dieser Runde bereits erfolgt ist. */
  drawn: boolean;
  /** Alle Begegnungen dieser Runde. */
  ties: CupTie[];
  /** Termin der Auslosung (game/cupDraw.ts); fehlt in alten Spielständen = Auslosung direkt nach der Vorrunde. */
  drawDate?: string;
  /** Ablauf der Ziehung (Kugeln, Töpfe) für Show und Wiederholung. */
  draw?: import('./draw').DrawRecord;
}

/** Gesamtzustand des Landespokal-Wettbewerbs einer Saison. */
export interface CupState {
  /** Saison-Bezeichnung, z.B. "1980/81". */
  season: string;
  /** Deterministischer Seed für alle Auslosungen. */
  seed: number;
  /** IDs aller Teilnehmer (Bundesligisten + Amateurvereine). */
  participantIds: string[];
  /** IDs der eigens generierten Amateur-/Unterklassevereine. */
  amateurClubIds: string[];
  /** Alle Runden (chronologisch). */
  rounds: CupRound[];
  /** Index der aktuell laufenden/nächsten Runde. */
  currentRoundIndex: number;
  /** Preisgeld pro Runde in DM (pro gewonnener Begegnung). */
  prizeByRound: number[];
  /** Pokalsieger (Club-ID) am Saisonende, sonst null. */
  winnerClubId: string | null;
  /** Europapokal 2.0 / Wiederholungsspiele: Modus ab dieser Saison (fehlt = alter Modus bis Saisonende). */
  v2?: 1;
  /** Statistik aller Spiele dieses Wettbewerbs (Bestenlisten): Spieler-ID → Tupel. */
  xstats?: Record<string, import('./euro2').XTuple>;
  /** Namen der Kurzkader-Spieler ausländischer Vereine: ID → [Name, Verein, Position]. */
  xpeople?: Record<string, [string, string, string]>;
}

// -----------------------------------------------------------------------------
// 16b. MANAGER-PROFIL & NEUES-SPIEL-OPTIONEN
// -----------------------------------------------------------------------------

/** Bevorzugte taktische Grundhaltung des Managers (Selbsteinschätzung). */
export type ManagerStyle = 'defensive' | 'balanced' | 'attacking';

/**
 * Profil des vom Nutzer gesteuerten Managers.
 * Wird bei "Neues Spiel" angelegt und im Speicherstand mitgeführt.
 */
export interface ManagerProfile {
  /** Vollständiger Name des Managers/Trainers. */
  name: string;
  /** Selbstgewählte Nationalität. */
  nationality: string;
  /** Geburtsjahr (für Alter/Immersion). */
  birthYear: number;
  /** Bevorzugter Spielstil. */
  style: ManagerStyle;
  /** Kurze Trainer-Vita / Hintergrund (Immersion). */
  background: ManagerBackground;
  /** Optionaler Avatar-/Initialen-Seed. */
  avatarSeed: string;
  /** Profilbild aus der Galerie im Spielstart (`<gruppe>/<epoche>/<nr>`, components/faces/managerFaces.ts). */
  faceKey?: string;
  /** Hochgeladenes eigenes Profilbild (Data-URL 512 × 600). */
  faceUpload?: string;
  /** Stand der Managerbilder, zu dem `faceKey` gehört (2 = 20 Männer 01–20 + 20 Frauen 21–40, 12/2026); fehlt = alter Satz. */
  faceSet?: number;
  // --- Profilangaben aus dem Assistenten „Neues Spiel“ (optional, ohne Spielwirkung) ---
  firstName?: string;
  lastName?: string;
  /** Geburtsdatum (ISO, UTC). */
  birthDate?: string;
  nationality2?: string;
  /** Lieblingsverein / „Niemals trainieren würde ich“ (Vereins-IDs). */
  favoriteClubId?: string;
  avoidClubId?: string;
  /** Spielmodus beim Start: Verein frei gewählt oder Karriere über Angebote. */
  startMode?: 'manager' | 'career' | 'young';
  /** Junger Manager: Hintergrundgeschichte (data/privateLife.ts STORIES). */
  story?: string;
  /** Geschlecht (Privatleben, Generationswechsel); fehlt = 'm'. */
  sex?: 'm' | 'w';
  /** Manager-Fähigkeiten aus dem Spielstart (Stufen je Fähigkeit, game/managerSkills/). */
  skills?: Partial<Record<string, number>>;
}

/** Trainer-Hintergrund (beeinflusst Startbedingungen leicht / rein narrativ). */
export type ManagerBackground = 'legend' | 'ex_pro' | 'tactician' | 'youth_coach' | 'rookie' | 'outsider';

/** Schwierigkeitsgrad eines neuen Spiels. */
export type Difficulty = 'easy' | 'normal' | 'hard';

/** Gesammelte Optionen für ein neues Spiel (aus dem Erstellungs-Screen). */
export interface NewGameOptions {
  managedClubId: string;
  /** Begleitete erste Saison (game/coachGuide.ts); fehlt = an. App.tsx legt den Zustand an. */
  coachGuide?: boolean;
  manager: ManagerProfile;
  difficulty: Difficulty;
  /** Realistische Kader (an) oder zufälligere Streuung (aus). */
  realisticSquads: boolean;
  /** Verletzungen aktiviert. */
  injuriesEnabled: boolean;
  /** Auto-Advance-Geschwindigkeit in ms/Tag. */
  speedMs: number;
  /** Datensatz (data/dataset), Standard „builtin“. */
  datasetId?: string;
  /** Entwicklung der anderen Vereine (game/historicSteer.ts), Standard 'off'. */
  historyMode?: 'off' | 'medium' | 'strong';
  /** Entwicklung der Ligen (game/leagueRepGame.ts): Ligaruf historisch gelenkt oder frei; fehlt = bisheriges Landesniveau. */
  leagueRepMode?: 'free' | 'standard' | 'historic';
  /** Realismus (game/realism.ts): historic/standard/free – gemeinsame Einstellung, aus der der Assistent historyMode/leagueRepMode ableitet. */
  realism?: 'historic' | 'standard' | 'free';
  /** Starspieler (game/legendsGame.ts), Standard an. */
  legends?: boolean;
  /** Menge der vorgefertigten Starspieler (game/starAmount.ts); fehlt = alle. Weggelassene ersetzt ein erzeugter Star gleicher Stärke. */
  starAmount?: 'all' | 'most' | 'some' | 'none';
  /** Zukünftige Regeländerungen (fiktive Chronik ab 2027/28, data/timeline.ts), Standard an. */
  futureRules?: boolean;
  /** Hallenturniere in Deutschland (game/indoorMode.ts): fehlt = historisch. */
  indoorMode?: 'historic' | 'semi' | 'always';
  /** Ironman (game/ironman.ts): ein einziger Spielstand, kein Neuladen. Fehlt = aus. */
  ironman?: boolean;
  /** Startjahr (Saison-Start, 1975–2025), Standard 1975 (game/newGame.ts, Weltdaten). */
  startYear?: number;
  /** Heimatland (Code aus data/world/countries.ts), Standard 'ger'. */
  country?: string;
  /** Abgelöst, wird ignoriert: alle Auslandsligen laufen Spieltag für Spieltag (game/worldLeagues.ts). */
  fullCountries?: string[];
  /** Abgelöst, wird ignoriert (siehe `fullCountries`). */
  fullAll?: boolean;
  /** Privatleben (game/private/), Standard an. */
  privateLife?: boolean;
  /** Zusätzlich Nationaltrainer dieser Nation (Kürzel aus data/nationalTeams.ts, game/national/nationalJob.ts). */
  nationalTeam?: string;
  /** Entlassung als Nationaltrainer möglich, Standard an. */
  nationalSackable?: boolean;
  /** Nur Nationaltrainer, ohne Verein (game/national/nationalOnly.ts); `managedClubId` ist dann ein
   *  unsichtbarer Platzhalter-Verein, den die KI führt. Verlangt `nationalTeam`. */
  nationalOnly?: boolean;
  /** Hot Seat (game/hotseat.ts): weitere Menschen mit eigenem Verein (gleiche Liga). */
  extraHumans?: { clubId: string; manager: ManagerProfile; privateLife?: boolean }[];
}

// -----------------------------------------------------------------------------
// 17. UI-STATE / NAVIGATION
// -----------------------------------------------------------------------------

/** Verfügbare Bildschirme / Screens der App. */
export type ScreenName =
  | 'setup'         // Spielerstellung (Verein & Punktesystem wählen)
  | 'dashboard'
  | 'squad'         // Kader
  | 'player'        // Spielerdetail
  | 'tactics'       // Taktik / Aufstellung
  | 'training'
  | 'transfers'
  | 'league_table'
  | 'fixtures'      // Spielplan
  | 'match'         // Live-Match / Ergebnis
  | 'finances'
  | 'calendar'
  | 'inbox'
  | 'club';         // Vereinsinfo

/** UI-/Navigations-Zustand. */
export interface UIState {
  /** Aktuell angezeigter Screen. */
  currentScreen: ScreenName;
  /** Aktuell ausgewählter Spieler (für Detailansicht). */
  selectedPlayerId: string | null;
  /** Aktuell ausgewähltes Match (für Match-Ansicht). */
  selectedMatchId: string | null;
  /** Aktuell ausgewählter Verein (für Vereinsansicht). */
  selectedClubId: string | null;
  /** Ob ein modales Fenster offen ist. */
  modalOpen: boolean;
  /** Bezeichnung des offenen Modals (falls vorhanden). */
  activeModal: string | null;
  /** Anzahl ungelesener Inbox-Nachrichten (für Badge). */
  unreadMessages: number;
  /** Ob die Erstkonfiguration abgeschlossen ist. */
  setupComplete: boolean;
}

// -----------------------------------------------------------------------------
// 18. SPIEL-EINSTELLUNGEN (Setup)
// -----------------------------------------------------------------------------

/** Bei der Spielerstellung gewählte Einstellungen. */
export interface GameSettings {
  /** Gewähltes Punktesystem (2- oder 3-Punkte-Regel). */
  pointSystem: PointSystem;
  /** ID des vom Nutzer gewählten Vereins. */
  managedClubId: string;
  /** Name des Managers/Trainers. */
  managerName: string;
  /** Saison-Bezeichnung, z.B. "1980/81". */
  season: string;
  /** Schwierigkeitsgrad. */
  difficulty: 'easy' | 'normal' | 'hard';
  /** Auto-Advance-Geschwindigkeit in ms pro Tag. */
  calendarSpeedMs: number;
}

// -----------------------------------------------------------------------------
// 19. ZENTRALER GAME-STATE
// -----------------------------------------------------------------------------

/**
 * Der zentrale, alles zusammenhaltende Spielzustand.
 * Wird persistiert (Save/Load) und via Context/Reducer verwaltet.
 */
export interface GameState {
  /** Version des Speicherstands (für Migrationen). */
  version: string;
  /** Ob ein Spiel initialisiert wurde. */
  initialized: boolean;

  /** Gewählte Einstellungen. */
  settings: GameSettings;

  /** Alle Vereine, indiziert per ID. */
  clubs: Record<string, Club>;
  /** Alle Spieler, indiziert per ID. */
  players: Record<string, Player>;

  /** Ligatabelle. */
  leagueTable: LeagueTable;
  /** Spielplan. */
  fixtures: Fixtures;

  /** Kalender mit Auto-Advance. */
  calendar: GameCalendar;

  /** Aktives/aktuelle Transferfenster. */
  currentTransferWindow: TransferWindow;
  /** Alle Transferangebote (aktiv & historisch). */
  transferOffers: TransferOffer[];

  /** Inbox-Nachrichten. */
  inbox: InboxMessage[];

  /** UI-/Navigationszustand. */
  ui: UIState;

  /** ID des vom Nutzer verwalteten Vereins (Convenience-Referenz). */
  managedClubId: string;

  /** Zeitstempel des letzten Speicherns (ISO). */
  lastSaved: string;
}

// -----------------------------------------------------------------------------
// 20. REDUCER-ACTIONS (optional, für State-Management)
// -----------------------------------------------------------------------------

/** Union aller möglichen State-Aktionen (Erweiterung durch spätere Phasen). */
export type GameAction =
  | { type: 'INITIALIZE_GAME'; payload: { settings: GameSettings; clubs: Record<string, Club>; players: Record<string, Player>; fixtures: Fixtures } }
  | { type: 'ADVANCE_DAY' }
  | { type: 'SET_CALENDAR_RUNNING'; payload: boolean }
  | { type: 'SET_CALENDAR_SPEED'; payload: number }
  | { type: 'NAVIGATE'; payload: ScreenName }
  | { type: 'SELECT_PLAYER'; payload: string | null }
  | { type: 'SELECT_MATCH'; payload: string | null }
  | { type: 'SELECT_CLUB'; payload: string | null }
  | { type: 'PLAY_MATCH'; payload: { matchId: string } }
  | { type: 'UPDATE_TACTICS'; payload: { clubId: string; tactics: Tactics } }
  | { type: 'UPDATE_TRAINING'; payload: { clubId: string; schedule: TrainingSchedule } }
  | { type: 'MAKE_TRANSFER_OFFER'; payload: TransferOffer }
  | { type: 'RESPOND_TRANSFER_OFFER'; payload: { offerId: string; status: TransferStatus } }
  | { type: 'MARK_MESSAGE_READ'; payload: string }
  | { type: 'UPDATE_LEAGUE_TABLE'; payload: LeagueTable }
  | { type: 'OPEN_MODAL'; payload: string }
  | { type: 'CLOSE_MODAL' }
  | { type: 'LOAD_GAME'; payload: GameState }
  | { type: 'RESET_GAME' };

// -----------------------------------------------------------------------------
// 21. POTENZIAL-SYSTEM (Stern-basiert)
// -----------------------------------------------------------------------------

/** Rundet einen Sternwert auf das nächste 0.25-Raster. */
export function roundToQuarter(x: number): number {
  return Math.round(x * 4) / 4;
}

/** Begrenzt einen Sternwert auf [1.0, 5.0] und rastet ihn auf 0.25-Schritte. */
export function clampStars(x: number): number {
  return Math.max(1, Math.min(5, roundToQuarter(x)));
}

/**
 * Bänder für die Umrechnung Sterne ⇄ maximale Gesamtstärke.
 * [Stern-Min, Stern-Max, Rating-Min, Rating-Max]
 */
const STAR_BANDS: [number, number, number, number][] = [
  [1.0, 1.75, 60, 65],
  [2.0, 2.75, 66, 72],
  [3.0, 3.75, 73, 82],
  [4.0, 4.75, 83, 89],
  [5.0, 5.0, 90, 99],
];

/**
 * Wandelt Potenzial-Sterne in die maximal erreichbare Gesamtstärke (Softcap) um.
 * Innerhalb eines Bandes wird linear interpoliert; 5.0 Sterne erreichen 99.
 */
export function starsToPotential(stars: number): number {
  const s = clampStars(stars);
  for (const [smin, smax, rmin, rmax] of STAR_BANDS) {
    if (s >= smin && s <= smax) {
      if (smax === smin) return rmax; // 5.0 → Höchstwert
      const frac = (s - smin) / (smax - smin);
      return Math.round(rmin + frac * (rmax - rmin));
    }
  }
  return 60;
}

/**
 * Inverse von {@link starsToPotential}: leitet aus einer maximal erreichbaren
 * Gesamtstärke die passenden Potenzial-Sterne (0.25-Raster) ab.
 */
export function potentialToStars(maxRating: number): number {
  const r = Math.max(50, Math.min(99, Math.round(maxRating)));
  for (const [smin, smax, rmin, rmax] of STAR_BANDS) {
    if (r >= rmin && r <= rmax) {
      if (rmax === rmin) return smin;
      const frac = (r - rmin) / (rmax - rmin);
      return clampStars(smin + frac * (smax - smin));
    }
  }
  // Unterhalb aller Bänder (Rating < 60) → Minimum
  return r < 60 ? 1.0 : 5.0;
}

/** Deutsche Anzeigenamen aller Attribute (für Training, Entwicklung & UI). */
export const ATTRIBUTE_LABELS_DE: Record<AttributeKey, string> = {
  fitness: 'Fitness', stamina: 'Ausdauer', speed: 'Schnelligkeit', acceleration: 'Antritt',
  strength: 'Kraft', jumping: 'Sprungkraft', agility: 'Beweglichkeit', balance: 'Balance',
  technique: 'Technik', firstTouch: 'Ballannahme', shooting: 'Abschluss', shotPower: 'Schusskraft',
  longShots: 'Fernschuss', passing: 'Passspiel', longPassing: 'Lange Bälle', crossing: 'Flanken',
  dribbling: 'Dribbling', ballControl: 'Ballkontrolle', heading: 'Kopfball',
  tackling: 'Tackling', marking: 'Deckung', positioning: 'Stellungsspiel', interceptions: 'Spielgespür',
  experience: 'Erfahrung', vision: 'Übersicht', composure: 'Ruhe', concentration: 'Konzentration',
  decisions: 'Entscheidungen', leadership: 'Führungsqualitäten', workRate: 'Lauffreudigkeit', aggression: 'Aggressivität',
  teamwork: 'Teamwork', flair: 'Kreativität', offTheBall: 'Laufwege',
  reflexes: 'Reflexe', handling: 'Fangsicherheit', kicking: 'Spieleröffnung', aerialReach: 'Hohe Bälle',
  oneOnOnes: 'Eins-gegen-Eins', communication: 'Kommunikation', rushingOut: 'Ablaufen',
  penalties: 'Elfmeter', freeKicks: 'Freistöße', corners: 'Ecken',
};

/**
 * Rendert Potenzial-Sterne als Text, z.B. 3.0 → "★★★☆☆", 3.5 → "★★★⯨☆".
 * Volle Sterne: ★  · Halbe Sterne: ⯨  · Leere Sterne: ☆
 */
export function renderStars(stars: number): string {
  const s = Math.max(0, Math.min(5, stars));
  const full = Math.floor(s);
  const half = s - full >= 0.25 ? 1 : 0;
  const empty = 5 - full - half;
  return '★'.repeat(full) + (half ? '⯨' : '') + '☆'.repeat(Math.max(0, empty));
}

// =============================================================================
// Ende der Typ-Definitionen
// =============================================================================
