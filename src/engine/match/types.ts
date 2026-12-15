// =============================================================================
// Typen der Spiel-Engine (Simulation, Live-Ereignisse, Spielbericht).
// =============================================================================
import type { TraitKey } from '../playerTraits';
import type { InjurySeverity, MatchEvent, MatchResult, Player, Position, PositionGroup } from '../../types';
import type { Why } from './traits';

export type Side = 'home' | 'away';
export const other = (s: Side): Side => (s === 'home' ? 'away' : 'home');

/** Grundausrichtung im Spiel: -2 Mauern … +2 Alles nach vorne. */
export type Mentality = -2 | -1 | 0 | 1 | 2;
export const MENTALITY_LABEL: Record<Mentality, string> = {
  [-2]: 'Mauern', [-1]: 'Defensiv', 0: 'Normal', 1: 'Offensiv', 2: 'Alles nach vorne',
};

/** Zurufe von der Seitenlinie (kurz wirksam, Abklingzeit, nutzen sich ab). */
export type ShoutId = 'druck' | 'ruhe' | 'kompakt' | 'fluegel' | 'konzentration' | 'zweikampf'
  | 'pressen' | 'tempo' | 'zeit' | 'ruhig' | 'kopfhoch' | 'allesvorn';
/** Halbzeitansprache. */
export type TeamTalk = 'loben' | 'analyse' | 'predigt' | 'mut' | 'druck';
/** Mannschaftsteil für die Halbzeitansprache (Torwart gehört zu keinem). */
export type TalkUnit = 'def' | 'mid' | 'att';

/** Ein Spieler während des Spiels. */
export interface MPlayer {
  p: Player;
  id: string;
  side: Side;
  pos: Position;
  group: PositionGroup;
  /** Positionsstärke auf der gespielten Position (1–99). */
  base: number;
  /** Tagesform-Faktor (Form, Moral, Fitness, Frische), ~0.85–1.08. */
  cond: number;
  /** Energie im Spiel (100 = frisch; Anzeige „Energie“). */
  energy: number;
  onPitch: boolean;
  started: boolean;
  minuteIn: number;
  minuteOut: number | null;
  sentOff: boolean;
  injured: boolean;
  /** Zeitstrafe (Chronik, fiktiv „Blaue Karte“): so viele Spielminuten noch draußen; fehlt = keine. */
  sinBin?: number;
  // --- Zähler ---
  goals: number;
  ownGoals: number;
  assists: number;
  yellow: number;
  yellowRed: number;
  red: number;
  shots: number;
  shotsOnTarget: number;
  xg: number;
  bigMissed: number;
  keyPasses: number;
  passes: number;
  passesOk: number;
  duels: number;
  duelsWon: number;
  tackles: number;
  saves: number;
  errors: number;
  distance: number;
  /** Leistungspunkte für die Note (positiv = gut). */
  impact: number;
  // --- Einzelduelle (engine/match/skills.ts) ---
  /** Zwischenspeicher Eignungsfaktor und der `base`, für die er gilt. */
  fitF?: number;
  /** Tagesleistung (Konstanz), je Spiel gewürfelt; 1 = normal. */
  day?: number;
  /** Merkmale (engine/playerTraits.ts, match/traitMods.ts) und ihr aktueller Faktor auf `day`. */
  trt?: ReadonlySet<TraitKey>;
  trf?: number;
  /** Zwischengespeicherte Fähigkeiten (skills.ts, refreshSkills). */
  sk?: number[];
  skg?: number[];
  fitBase?: number;
  /** Flanken (geschlagen / angekommen), Dribblings (versucht / gelungen), Luftduelle (geführt / gewonnen). */
  crosses?: number;
  crossesOk?: number;
  dribbles?: number;
  dribblesOk?: number;
  aerials?: number;
  aerialsWon?: number;
  /** Torwart: abgefangene Flanken/Hereingaben und verhinderte Tore gegenüber einem üblichen Torwart (Summe der Torwahrscheinlichkeiten, rating.ts). */
  claims?: number;
  gkPrev?: number;
  // --- Seitenlinie (Textmodus, engine/match/sideline.ts) ---
  /** Minute, seit der sich der Ersatzspieler aufwärmt (null = sitzt). */
  warmSince?: number | null;
  /** Halbzeit (period), in der zuletzt ein Einzelgespräch geführt wurde (0 = keins). */
  talked?: number;
  // --- Rolle (engine/tacticRoles.ts; gesetzt in state.ts assignRoles) ---
  /** Rollen-ID und Position, für die sie gesetzt wurde. */
  role?: string;
  roleKey?: string;
  /** Beteiligungs-Gewichte (Angriff, Abwehr, Pass, Flügel, Flügelabwehr, Luft, Luftabwehr). */
  rf?: readonly number[];
  /** Faktoren auf den Anteil an Angriff/Kontrolle/Abwehr der Mannschaft. */
  ru?: readonly number[];
  /** Energieverbrauch der Rolle und Leistungsfaktor aus der Passung. */
  rd?: number;
  rfit?: number;
  // --- Einzelanweisungen und Deckung (engine/match/instr.ts; ohne Anweisung: Faktoren 1, Rest leer) ---
  /** Anweisungen, wie die Engine sie rechnet (fehlt = alles Normal). */
  ins?: import('../playerInstr').Instr;
  /** Wofür `ins` bestimmt wurde (Rolle, Position, Wahl des Nutzers). */
  insKey?: string;
  /** Beteiligung an Angriff / Abwehr / Passspiel und Energieverbrauch aus den Anweisungen. */
  aF: number; dF: number; pF: number; xd: number;
  /** Anteil an Angriff/Kontrolle/Abwehr der Mannschaft aus „Position“ (fehlt = 1). */
  iu?: readonly number[];
  /** Bewacht: Beteiligung am Ball, Energie (auch als Bewacher), Verletzungsrisiko, eng (0–1), hart (0–1), Bewacher. */
  mkF: number; md: number; hurtF: number; mkT: number; mkH: number;
  mkBy?: MPlayer;
  /** Bewacher: sein Gegenspieler. */
  mkOn?: MPlayer;
  /** Harmonie-Faktor aus den Nachbar-Verbindungen (engine/harmony.ts, 0,97 … 1,03; fehlt = 1). */
  hf?: number;
  /** Formations-Slot, auf dem der Spieler zuletzt stand (für gemeinsame Minuten als Nachbarn). */
  slot?: string;
  /** Ergebnis des letzten Spielergesprächs (Anzeige im Wechsel-Bildschirm): Art, Wirkung, Leistung in %. */
  talkRes?: { kind: PlayerTalk; res: 'gut' | 'neutral' | 'schlecht'; pct: number; period: number; unit?: TalkUnit };
}

/** Kurzes Einzelgespräch mit einem Spieler im Spiel (Wechsel-Bildschirm). */
export type PlayerTalk = 'loben' | 'fordern' | 'beruhigen' | 'mut';

export type ChanceKind = 'big' | 'normal' | 'long' | 'header' | 'freekick' | 'penalty' | 'counter' | 'solo';
export type ShotOutcome = 'goal' | 'saved' | 'wide' | 'over' | 'post' | 'blocked';
export type BuildKind = 'kurzpass' | 'konter' | 'flanke' | 'steilpass' | 'dribbling' | 'weit' | 'fehler' | 'ecke' | 'freistoss' | 'elfer' | 'abpraller' | 'gegenpressing';
export type Zone = 'def' | 'mid' | 'att';

export type SimEventKind =
  | 'kickoff' | 'halftime' | 'second_half' | 'fulltime'
  | 'et_start' | 'et_half' | 'et_second' | 'et_end'
  | 'flow' | 'attack_fail' | 'regain' | 'chance' | 'corner' | 'foul' | 'card' | 'offside'
  | 'injury' | 'sub' | 'mentality' | 'shout' | 'talk' | 'var' | 'stoppage'
  | 'shootout_start' | 'shootout_kick' | 'shootout_end'
  | 'reshape' | 'warmup' | 'ptalk';

/** Ein Ereignis der Live-Simulation (reicher als das gespeicherte MatchEvent). */
export interface SimEvent {
  seq: number;
  minute: number;
  /** Nachspielzeit-Minute (z. B. 2 bei 90+2). */
  stoppage?: number;
  period: 1 | 2 | 3 | 4 | 5;
  kind: SimEventKind;
  side?: Side;
  player?: string;
  other?: string;
  assist?: string;
  keeper?: string;
  build?: BuildKind;
  zone?: Zone;
  chance?: {
    type: ChanceKind;
    xg: number;
    outcome: ShotOutcome;
    big: boolean;
    ownGoal?: boolean;
    /** Tor nach Videobeweis aberkannt. */
    disallowed?: boolean;
    /** Torwart vorher mit Parade (Nachschuss). */
    rebound?: boolean;
    /** Entstehung aus einer Standardsituation (Ecke, Freistoß-Flanke, direkter Freistoß). */
    sp?: 'corner' | 'freekick';
    /** Flache Hereingabe (sonst hoch), nur bei Flanken. */
    low?: boolean;
  };
  card?: 'yellow' | 'yellowRed' | 'red';
  /** Ballverlust: wie der Angriff endete (Duell-Art) – für den Kommentar. */
  fail?: 'intercept' | 'tackle' | 'aerial' | 'claim' | 'cross_blocked' | 'race' | 'recycle' | 'longball';
  /** Entscheidendes Attribut des Duells davor (engine/match/traits.ts, nur Kommentar; nur mit live/trace). */
  why?: Why;
  /** Abwehraktion im Duell davor (P4, für 3D; nur mit live/trace). */
  defAct?: DefAction;
  /** Entscheidendes Attribut beim Abschluss (Nervenstärke, Schusskraft, Reflexe …; nur Kommentar). */
  fin?: Why;
  severity?: InjurySeverity;
  /** Grund für Fehlversuch / VAR / Ansage (frei). */
  detail?: string;
  /** Neue Ausrichtung / Zuruf / Ansprache. */
  value?: string | number;
  /** Elfmeterschießen. */
  shootout?: { scored: boolean; home: number; away: number; round: number; saved?: boolean };
  /** Spielstand nach dem Ereignis. */
  score: [number, number];
}

/** Mannschaftsstatistik eines Spiels. */
export interface TeamStats {
  shots: number;
  shotsOnTarget: number;
  xg: number;
  bigChances: number;
  corners: number;
  fouls: number;
  yellow: number;
  red: number;
  offsides: number;
  possession: number; // Minutenanteil-Summe
  passes: number;
  passesOk: number;
  duels: number;
  duelsWon: number;
  distance: number;
  saves: number;
  // Ab Engine 2 (Einzelduelle); in alten Berichten fehlend.
  crosses?: number;
  crossesOk?: number;
  aerials?: number;
  aerialsWon?: number;
  /** Torwart: abgefangene Flanken/Hereingaben und verhinderte Tore gegenüber einem üblichen Torwart (Summe der Torwahrscheinlichkeiten, rating.ts). */
  claims?: number;
  gkPrev?: number;
  dribbles?: number;
  dribblesOk?: number;
  /** Konter (Gegenstöße nach Ballgewinn). */
  counters?: number;
}

export interface LineupEntry {
  id: string;
  pos: Position;
  in: number;
  out: number | null;
  started: boolean;
  grade: number;
  goals: number;
  assists: number;
  card?: 'Gelb' | 'Gelb-Rot' | 'Rot';
  /** Einzelwerte (Engine 2): [Schüsse, aufs Tor, Pässe, angekommen, Zweikämpfe, gewonnen, Flanken, angekommen,
   *  Dribblings, gelungen, Luftduelle, gewonnen, Balleroberungen, Schlüsselpässe, Paraden]. */
  st?: number[];
}

/** Ausführlicher Bericht (nur für Spiele mit Beteiligung des eigenen Vereins gespeichert). */
export interface MatchReport {
  year: number;
  home: TeamStats;
  away: TeamStats;
  lineups: { home: LineupEntry[]; away: LineupEntry[] };
  /** Druckphasen: je Minute -1 (Gast) … +1 (Heim). */
  momentum: number[];
  weather?: string;
  halftime: [number, number];
  /** Wurde das Spiel im Textmodus verfolgt? */
  watched?: boolean;
}

export type MatchResultExt = MatchResult & { report?: MatchReport };
/** Torart eines Feldtors (nur Anzeige: Torkarten-Foto und Text im Spielbericht). Elfmeter/Eigentor stehen im Typ. */
export type GoalHow = 'header' | 'longshot' | 'freekick' | 'tapin' | 'counter' | 'shot';
export type MatchEventExt = MatchEvent & { stoppage?: number; xg?: number; big?: boolean; how?: GoalHow };

export interface MatchOutcome {
  result: MatchResultExt;
  events: MatchEventExt[];
  decision: 'regular' | 'aet' | 'penalties';
  penalties: { home: number; away: number } | null;
  homeWins: boolean;
}

/**
 * Abwehraktion je Szene für die 3D-Darstellung (Plan „Spieler entscheiden nach ihren Werten“, P4, 12/2026):
 * Die Engine legt fest, ob der Verteidiger draufgeht (tackle/slide), nebenher läuft und stellt (jockey),
 * Schulter an Schulter rempelt (shoulder) oder den Schuss blockt (block); die 3D-Szene zeigt es nur.
 * `t` = Zeitpunkt in der Szene (s ab Szenenbeginn). Wird ab P4 an den Ereignissen gesetzt.
 */
export interface DefAction {
  defender: string;
  t: number;
  style: 'tackle' | 'slide' | 'jockey' | 'shoulder' | 'block';
  success: boolean;
}
