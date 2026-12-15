// =============================================================================
// Pitchside Legacy — Wochen-Trainingsplaner-Engine
// -----------------------------------------------------------------------------
// Vorgefertigte Trainingsblöcke (decken ALLE Fähigkeitsbereiche ab), ein
// 7×3-Wochenplan (Mo..So, je Einheit 1 / Einheit 2 / Extraeinheit) sowie die
// tägliche Anwendung auf den Kader:
//   • FITNESS: 2 durchschnittliche Einheiten/Tag ≈ leichte Regeneration. Höhere
//     Intensität kostet mehr Fitness, die Extraeinheit belastet zusätzlich.
//     Wenig/kein Training = stärkere Regeneration.
//   • ENTWICKLUNG: Gezieltes Training füllt einen VERSTECKTEN Akkumulator je
//     Attribut in 0.1-Schritten. Sichtbar wird ein +1 erst bei Erreichen von
//     1.0 (siehe engine/development.ts). Junge Spieler mit viel Potenzial
//     wachsen schneller (Alters- & Potenzialfaktor).
// =============================================================================

import { hasTrait, rehabStep } from './playerTraits';
import { healInjury } from './injuries';
import { Club, Player, AttributeKey, TrainingBlock, WeeklyTrainingPlan, DaySlots } from '../types';
import { recoverFreshness } from './form';
import { addDayReiz } from './attrTraining';

// -----------------------------------------------------------------------------
// FITNESS-MODELL (Konstanten)
// -----------------------------------------------------------------------------
/** Tägliche Grund-Regeneration (Fitness-Punkte), bevor Trainingskosten abgezogen werden. */
export const DAILY_BASE_RECOVERY = 10;
/** Multiplikator der Belastung einer Extraeinheit (dritter Slot). */
export const EXTRA_SLOT_MULTIPLIER = 1.3;
/** Basis-Lernrate je Attribut und Einheit (in Attribut-Punkten, 0.1-gerundet). */
const BASE_GAIN = 0.11;

/** Fitness-Kosten-Basis je Intensitätsstufe (dient als Referenz für Block-Load). */
export const INTENSITY_LOAD: Record<TrainingBlock['intensity'], number> = {
  low: 2,
  medium: 3.5,
  high: 6,
};

/** Lerntempo-Faktor je Intensität (höhere Intensität = etwas schnelleres Lernen). */
const INTENSITY_LEARN: Record<TrainingBlock['intensity'], number> = {
  low: 0.7,
  medium: 1.0,
  high: 1.3,
};

// -----------------------------------------------------------------------------
// TRAININGSBLÖCE — decken alle Fähigkeitsbereiche ab
// -----------------------------------------------------------------------------
export const TRAINING_BLOCKS: TrainingBlock[] = [
  {
    id: 'ausdauerlauf',
    name: 'Ausdauerlauf',
    icon: 'trEndurance',
    category: 'conditioning',
    intensity: 'high',
    load: 6,
    attributes: { stamina: 1.0, fitness: 0.3, workRate: 0.3 },
    description: 'Lange Läufe für die Grundlagenausdauer. Hart, aber die Basis jeder Saison.',
  },
  {
    id: 'kondition',
    name: 'Konditionszirkel',
    icon: 'trCircuit',
    category: 'conditioning',
    intensity: 'medium',
    load: 3.5,
    attributes: { stamina: 0.7, fitness: 0.4, strength: 0.3, workRate: 0.2 },
    description: 'Intervall- und Zirkeltraining für Ausdauer und allgemeine Fitness.',
  },
  {
    id: 'sprinttraining',
    name: 'Sprinttraining',
    icon: 'trSpeed',
    category: 'speed',
    intensity: 'high',
    load: 5.5,
    attributes: { speed: 0.9, acceleration: 1.0, agility: 0.4 },
    description: 'Kurze, explosive Sprints für Antritt und Höchstgeschwindigkeit.',
  },
  {
    id: 'beweglichkeit',
    name: 'Beweglichkeit & Balance',
    icon: 'trAgility',
    category: 'speed',
    intensity: 'medium',
    load: 3,
    attributes: { agility: 0.8, balance: 0.8, acceleration: 0.3 },
    description: 'Koordinations- und Wendigkeitsübungen für Agilität und Balance.',
  },
  {
    id: 'krafttraining',
    name: 'Krafttraining',
    icon: 'trStrength',
    category: 'strength',
    intensity: 'high',
    load: 5.5,
    attributes: { strength: 1.0, jumping: 0.5, aggression: 0.2 },
    description: 'Gewichte und Athletik für Körperkraft und Zweikampfstärke.',
  },
  {
    id: 'technik',
    name: 'Technikschulung',
    icon: 'trTechnique',
    category: 'technique',
    intensity: 'medium',
    load: 3,
    attributes: { technique: 1.0, firstTouch: 1.0, ballControl: 0.8, dribbling: 0.6 },
    description: 'Ballführung und Annahme unter Druck.',
  },
  {
    id: 'dribbling',
    name: 'Dribbling & Finten',
    icon: 'trDribbling',
    category: 'technique',
    intensity: 'medium',
    load: 3,
    attributes: { dribbling: 1.0, ballControl: 0.6, firstTouch: 0.4, flair: 0.5, agility: 0.3 },
    description: 'Eins-gegen-eins, Finten und enge Ballführung.',
  },
  {
    id: 'passspiel',
    name: 'Passspiel',
    icon: 'trPassing',
    category: 'passing',
    intensity: 'medium',
    load: 3,
    attributes: { passing: 1.0, longPassing: 0.6, vision: 0.5, firstTouch: 0.3 },
    description: 'Kurz- und Langpassspiel, Spielaufbau und Übersicht.',
  },
  {
    id: 'flanken',
    name: 'Flankentraining',
    icon: 'trCrossing',
    category: 'passing',
    intensity: 'low',
    load: 2,
    attributes: { crossing: 1.0, longPassing: 0.4, technique: 0.3 },
    description: 'Flanken aus Halbfeld und Grundlinie, Timing der Hereingaben.',
  },
  {
    id: 'torschuss',
    name: 'Abschlusstraining',
    icon: 'trShooting',
    category: 'shooting',
    intensity: 'medium',
    load: 3.5,
    attributes: { shooting: 1.0, shotPower: 0.7, longShots: 0.5, composure: 0.3, offTheBall: 0.3 },
    description: 'Torschüsse aus allen Lagen, Laufwege in den Strafraum, Abschlussstärke und Kaltschnäuzigkeit.',
  },
  {
    id: 'kopfball',
    name: 'Kopfballtraining',
    icon: 'trHeading',
    category: 'heading',
    intensity: 'medium',
    load: 3.5,
    // Kopfball zählt in der Wochenwirkung halb Offensive, halb Defensive (engine/trainingPlan.ts AREA_SHARE).
    attributes: { heading: 1.0, jumping: 0.4, marking: 0.25, offTheBall: 0.25 },
    description: 'Kopfbälle in Offensive und Defensive, Timing der Sprünge.',
  },
  {
    id: 'verteidigung',
    name: 'Zweikampf & Verteidigung',
    icon: 'trDefending',
    category: 'defending',
    intensity: 'high',
    load: 5,
    attributes: { tackling: 1.0, marking: 0.8, interceptions: 0.7, positioning: 0.4, aggression: 0.3 },
    description: 'Tackling, Deckung und Spielgespür — die Kunst des Verteidigens.',
  },
  {
    id: 'taktik',
    name: 'Taktik & Positionsspiel',
    icon: 'trTactics',
    category: 'tactics',
    intensity: 'low',
    load: 2,
    attributes: { positioning: 0.8, offTheBall: 0.4, decisions: 0.8, teamwork: 0.7, concentration: 0.5 },
    description: 'Verschieben im Verbund, Laufwege und Entscheidungsfindung.',
  },
  {
    id: 'spielform',
    name: 'Spielform (Match Practice)',
    icon: 'trMatch',
    category: 'matchplay',
    intensity: 'high',
    load: 5,
    attributes: {
      teamwork: 0.7, decisions: 0.6, positioning: 0.5, passing: 0.4,
      composure: 0.4, workRate: 0.3, firstTouch: 0.3, offTheBall: 0.3, interceptions: 0.3,
    },
    description: 'Trainingsspiele unter Wettkampfbedingungen — bringt vieles gleichzeitig.',
  },
  {
    id: 'torwart',
    name: 'Torwarttraining',
    icon: 'trGoalkeeper',
    category: 'goalkeeping',
    intensity: 'medium',
    load: 3.5,
    attributes: {
      reflexes: 1.0, handling: 0.8, oneOnOnes: 0.6, aerialReach: 0.5,
      kicking: 0.4, communication: 0.3, rushingOut: 0.4,
    },
    description: 'Reflexe, Fangsicherheit, hohe Bälle und Ablaufen für Torhüter.',
  },
  {
    id: 'standards',
    name: 'Standardsituationen',
    icon: 'trSetpiece',
    category: 'setpieces',
    intensity: 'low',
    load: 2,
    attributes: { freeKicks: 1.0, corners: 0.8, penalties: 0.8, crossing: 0.4 },
    description: 'Freistöße, Ecken und Elfmeter — Punkte aus ruhenden Bällen.',
  },
  {
    id: 'mental',
    name: 'Mentaltraining',
    // Sportpsychologie im Profialltag erst ab den 2000ern (Rolle Sportpsychologe in data/staff.ts ab 2003).
    unlockYear: 2003,
    icon: 'trMental',
    category: 'mental',
    intensity: 'low',
    load: 1.5,
    attributes: { composure: 0.8, concentration: 0.8, decisions: 0.6, leadership: 0.4 },
    description: 'Konzentration, Nervenstärke und Führungsqualitäten im Kopf.',
  },
  {
    id: 'regeneration',
    name: 'Regeneration',
    icon: 'trRecovery',
    category: 'recovery',
    intensity: 'low',
    load: -4,
    attributes: {},
    description: 'Auslaufen, Massage, Physio. Kein Lerneffekt, aber starke Erholung.',
  },
  {
    id: 'halle',
    name: 'Hallentraining',
    // Hallenfußball mit Profis 1976–2004 (data/indoorHistory.ts); volle Wirkung nur Nov–Jan,
    // sonst halber Lerneffekt (game/trainerTeam.ts blockFactorFn), Hallenform-Bonus: game/indoorRecords.ts.
    unlockYear: 1976,
    untilYear: 2004,
    icon: 'trIndoor',
    category: 'technique',
    intensity: 'medium',
    load: 3,
    attributes: { technique: 0.4, firstTouch: 0.6, dribbling: 0.4, agility: 0.3, acceleration: 0.2 },
    description: 'Fünf gegen fünf mit Bande auf engem Raum: etwas Technik, Ballannahme, Wendigkeit und Antritt. '
      + 'Nov.–Jan. volle Wirkung und Hallenform fürs nächste Turnier (je Einheit der letzten 14 Tage +0,5 Hallenstärke, höchstens +2); sonst halber Lerneffekt.',
  },
  // --- Spätere Epochen ---------------------------------------------------------
  {
    id: 'pressing',
    name: 'Pressing & Umschalten',
    // Sacchis AC Mailand (ab 1987) machte das Pressing populär, in Deutschland u. a. Rangnick in den 90ern.
    unlockYear: 1988,
    icon: 'trPressing',
    category: 'tactics',
    intensity: 'high',
    load: 5,
    attributes: { workRate: 0.7, teamwork: 0.5, interceptions: 0.4, tackling: 0.2, positioning: 0.3, stamina: 0.3, offTheBall: 0.2, decisions: 0.2 },
    description: 'Gemeinsames Anlaufen, Ballgewinn und schnelles Umschalten in die Spitze.',
  },
  {
    id: 'videoanalyse',
    name: 'Videoanalyse',
    // Systematische Videoanalyse ab den 90ern (Prozone 1995, Amisco 1996; Rolle Videoanalyst ab 1993).
    unlockYear: 1993,
    icon: 'trVideo',
    category: 'analysis',
    intensity: 'low',
    load: 0.5,
    attributes: { decisions: 0.8, positioning: 0.7, vision: 0.5, concentration: 0.4 },
    description: 'Szenen des letzten Spiels und des Gegners. Kaum Belastung, mehr Spielverständnis.',
  },
  {
    id: 'athletik',
    name: 'Athletik & Stabilisation',
    // Funktionelles Athletiktraining: DFB 2004 mit US-Fitnesstrainern (Verstegen), danach in der Liga Standard.
    unlockYear: 2004,
    icon: 'trAthletics',
    category: 'athletics',
    intensity: 'medium',
    load: 3.5,
    attributes: { strength: 0.6, balance: 0.7, jumping: 0.4, agility: 0.3, acceleration: 0.2, stamina: 0.3 },
    description: 'Rumpf, Stabilität und Sprungkraft – beugt Verletzungen vor.',
  },
];

/**
 * Hallentraining über 2004 hinaus (Wahl „Durchgängig“ bzw. Comeback bei „Halb historisch“,
 * game/indoorMode.ts `syncIndoorMode` – gesetzt beim Laden, Spielstart und täglich).
 */
let hallBlockOpen = false;
export function setHallBlockOpen(open: boolean): void { hallBlockOpen = open; }
export const hallBlockIsOpen = (): boolean => hallBlockOpen;

/** Ab wann ein Block im Trainingsplan zur Verfügung steht. */
export function blockAvailable(b: TrainingBlock, year: number): boolean {
  if (b.id === 'halle' && hallBlockOpen) return year >= (b.unlockYear ?? 0);
  return year >= (b.unlockYear ?? 0) && year <= (b.untilYear ?? 9999);
}

/** Schneller Zugriff auf einen Block per ID. */
export const BLOCKS_BY_ID: Record<string, TrainingBlock> = Object.fromEntries(
  TRAINING_BLOCKS.map((b) => [b.id, b]),
);

/** Deutsche Labels der Intensitätsstufen (für die UI). */
export const INTENSITY_LABELS: Record<TrainingBlock['intensity'], string> = {
  low: 'niedrig',
  medium: 'mittel',
  high: 'hoch',
};

// -----------------------------------------------------------------------------
// STANDARD-WOCHENPLAN
// -----------------------------------------------------------------------------
/**
 * Erstellt einen sinnvollen Standard-Wochenplan:
 *  - Mo–Fr je zwei Einheiten (ausgewogene Mischung), keine Extraeinheiten.
 *  - Fr etwas lockerer (Standards/Taktik) zur Spieltagsvorbereitung.
 *  - Sa Spielformen light, So Regeneration.
 * Der Manager kann alles frei umstellen.
 */
export function createDefaultWeeklyPlan(): WeeklyTrainingPlan {
  const d = (slot1: string | null, slot2: string | null, extra: string | null = null): DaySlots => ({
    slot1, slot2, extra,
  });
  return {
    days: [
      d('kondition', 'passspiel'),        // Mo
      d('krafttraining', 'technik'),      // Di
      d('sprinttraining', 'torschuss'),   // Mi
      d('verteidigung', 'spielform'),     // Do
      d('taktik', 'standards'),           // Fr
      d('technik', 'regeneration'),       // Sa
      d('regeneration', null),            // So
    ],
  };
}

// -----------------------------------------------------------------------------
// FITNESS-VORSCHAU
// -----------------------------------------------------------------------------
/** Belastung eines einzelnen Tages (Summe der Slot-Kosten, Extra ×1.3). */
export function dayLoad(day: DaySlots): number {
  let load = 0;
  const s1 = day.slot1 ? BLOCKS_BY_ID[day.slot1] : null;
  const s2 = day.slot2 ? BLOCKS_BY_ID[day.slot2] : null;
  const ex = day.extra ? BLOCKS_BY_ID[day.extra] : null;
  if (s1) load += s1.load;
  if (s2) load += s2.load;
  if (ex) load += ex.load * EXTRA_SLOT_MULTIPLIER;
  return load;
}

/**
 * Erwartete Fitness-Veränderung eines Tages (für die UI-Vorschau).
 * Positiv = Regeneration, negativ = Ermüdung.
 */
export function expectedFitnessDelta(day: DaySlots): number {
  return Math.round((DAILY_BASE_RECOVERY - dayLoad(day)) * 10) / 10;
}

// -----------------------------------------------------------------------------
// ENTWICKLUNGS-FAKTOREN
// -----------------------------------------------------------------------------
/** Altersfaktor: junge Spieler lernen deutlich schneller. */
export function ageFactor(age: number): number {
  if (age <= 20) return 1.5;
  if (age <= 23) return 1.2;
  if (age <= 27) return 1.0;
  if (age <= 30) return 0.7;
  if (age <= 33) return 0.4;
  return 0.2;
}

/**
 * Potenzialfaktor: je größer der Abstand zwischen aktueller und maximaler
 * Stärke (Kopffreiheit), desto schneller das Wachstum. 0.1..1.0.
 */
export function potentialFactor(p: Player): number {
  const headroom = p.development.potentialAbility - p.development.currentAbility;
  return Math.max(0.1, Math.min(1, headroom / 20));
}

/** Trainingsgruppe eines Spielers (game/trainingGroups.ts): Lernreiz, Belastung, Verletzungsrisiko, Schwerpunkt. */
export interface TrainAdj { learn: number; load: number; risk: number; focus?: AttributeKey[]; /** Form je Trainingstag (Motto), 0 = keine. */ form?: number }

// -----------------------------------------------------------------------------
// TÄGLICHE ANWENDUNG DES TRAININGS
// -----------------------------------------------------------------------------
/**
 * Wendet den Tagesplan auf den Kader eines Vereins an:
 *  - Schreibt den Trainingsreiz je Wert gut (Wochenkonto, engine/attrTraining.ts).
 *  - Passt die Fitness gemäß Fitness-Modell an (Grund-Regeneration − Belastung).
 *  - Kleiner Form-Effekt je nach Auslastung.
 * An Spieltagen wird NICHT trainiert (isMatchDay = true → nur Countdown/Regen
 * bleibt der Match-Engine überlassen; hier passiert nichts).
 *
 * @returns Anzahl der angewandten Einheiten (0 bei Spieltag/leer).
 */
export function applyDailyTraining(
  club: Club,
  players: Record<string, Player>,
  day: DaySlots,
  isMatchDay: boolean,
  /** Optional: Lernfaktor je Block (Trainerteam, Epoche) – Standard 1. */
  blockFactor?: (b: TrainingBlock) => number,
  /** Optional: eigener Tagesplan je Spieler (Folgetag: Regeneration bzw. Training, engine/attrTraining.ts). */
  dayFor?: (p: Player) => DaySlots | null,
  /** Optional: Trainingsgruppe je Spieler (eigener Verein, game/trainingGroups.ts). */
  adj?: (p: Player) => TrainAdj | null,
): number {
  if (isMatchDay) return 0;

  const units = [day.slot1, day.slot2, day.extra].filter(Boolean).length;
  const dayLoadAll = dayLoad(day);

  for (const pid of club.playerIds) {
    const p = players[pid];
    if (!p) continue;

    // Verletzte Spieler trainieren nicht — nur Verletzungs-Countdown.
    if (p.injury || p.availability === 'injured') {
      if (p.injury) {
        p.injury.daysRemaining -= rehabStep(p);
        if (p.injury.daysRemaining <= 0) {
          healInjury(p);
          p.attributes.fitness = 70;
        }
      }
      continue;
    }

    // --- Trainingsreiz je Wert (Training von unten, engine/attrTraining.ts) ---
    // Abgestellte Jugendspieler (game/youthCall.ts) lernen über die Jugendentwicklung.
    const own = dayFor?.(p) ?? day;
    const a = adj?.(p) ?? null;
    if (!p.youthCall) addDayReiz(p, own, blockFactor, a);
    const raw = own === day ? dayLoadAll : dayLoad(own);
    // Härte der Gruppe verschiebt nur echte Belastung (Erholung bleibt Erholung).
    const totalLoad = a && raw > 0 ? raw * a.load : raw;

    // --- Fitness anpassen (Grund-Regeneration − Tagesbelastung) ---
    const delta = DAILY_BASE_RECOVERY - totalLoad;
    p.attributes.fitness = Math.max(15, Math.min(100, p.attributes.fitness + delta));
    // --- Frische erholt sich täglich: je müder, desto mehr; Regeneration/frei mehr, hartes Training weniger ---
    recoverFreshness(p, totalLoad);
    // Trainingslast steigt mit der Belastung, sinkt bei Erholung.
    p.trainingLoad = Math.max(0, p.trainingLoad + Math.round(totalLoad) - DAILY_BASE_RECOVERY + 5);

    // --- Kleiner Form-Effekt ---
    if (totalLoad <= 0) {
      // reiner Erholungstag: leichte Drift zur Mitte
      p.form = Math.max(0, Math.min(100, p.form + (50 - p.form) * 0.04));
    } else if (totalLoad > 12 && p.attributes.fitness < 45) {
      p.form = Math.max(0, Math.min(100, p.form - 1.2)); // Überlastung schadet
    } else {
      p.form = Math.max(0, Math.min(100, p.form + 0.3 + (a?.form ?? 0))); // sinnvolles Training hilft (+ Motto der Gruppe)
    }
  }

  return units;
}
