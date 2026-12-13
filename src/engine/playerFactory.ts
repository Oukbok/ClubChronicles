// =============================================================================
// Spielerfabrik: erzeugt Profis mit Herkunft, positionsgerechten Werten,
// verdecktem Charakter und verdecktem Potenzial. Genutzt von der Weltgenerierung
// (1975) und vom Nachrücken neuer Spieler in späteren Jahren (Regens).
// =============================================================================
import { Player, Position, PlayerAttributes, AttributeKey, createEmptyStats, potentialToStars, clampStars } from '../types';
import { originNat } from '../data/origins';
import { wageForOverall } from './economy';
import { marketValueFor } from './clubEconomy';
import { weightsFor, positionSuitability, footForSide } from './positions';
import { eraPosition } from '../data/formations';
import { ensurePositionSkill } from './positionSkill';
import { initialExperience } from './experience';
import { bornWorkRate, groupOf } from './attributeAging';
import { shapeByCareer } from './careerShape';
import { refreshOverall } from './development';
import { pickOrigin, Origin } from '../data/origins';
import { nameAndFace } from '../data/ethnicity';
import { exceptionalPotential, getTalentSupply, POT_CAP } from './talent';
import { joinName } from './nickname';

export interface NewPlayerSpec {
  id: string;
  clubId: string;
  pos: Position;
  age: number;
  /** Ziel-Gesamtstärke heute. */
  strength: number;
  /** Spieljahr (für Herkunftsmischung, Geburtsjahr, Vertrag). */
  year: number;
  /** Heutiges Datum (ISO). */
  date: string;
  rng: () => number;
  shirt?: number;
  /** Nur einheimische Herkunft (z. B. Nachwuchs). */
  domestic?: boolean;
  origin?: Origin;
  /** Fest vorgegebenes Potenzial (Weltspieler, Starspieler) – sonst gewürfelt. */
  potential?: number;
  /** Vor dem Laufbahn-Vorlauf (Starspieler: Charakter, Körperuhr, Potenzial, Paradewerte des Eintrags). */
  prepare?: (p: Player) => void;
  /** Schwerpunkte des Spielertyps auf die Werte des jungen Spielers (Starspieler), danach altert er mit ihnen. */
  lift?: (a: PlayerAttributes) => void;
}

const ALL_KEYS: AttributeKey[] = [
  'fitness', 'stamina', 'speed', 'acceleration', 'strength', 'jumping', 'agility', 'balance',
  'technique', 'firstTouch', 'shooting', 'shotPower', 'longShots', 'passing', 'longPassing', 'crossing',
  'dribbling', 'ballControl', 'heading', 'tackling', 'marking', 'positioning', 'interceptions',
  'experience', 'vision', 'composure', 'concentration', 'decisions', 'leadership', 'workRate', 'aggression',
  'teamwork', 'flair', 'reflexes', 'handling', 'kicking', 'aerialReach', 'oneOnOnes', 'communication',
  'penalties', 'freeKicks', 'corners',
  // Spielerwerte 2.0 (12/2026)
  'offTheBall', 'rushingOut',
];
const GK_ONLY: AttributeKey[] = ['reflexes', 'handling', 'kicking', 'aerialReach', 'oneOnOnes', 'communication', 'rushingOut'];
const OUTFIELD_ATTACK: AttributeKey[] = ['shooting', 'dribbling', 'longShots', 'crossing', 'shotPower', 'flair', 'offTheBall'];

const clamp = (v: number, lo = 1, hi = 99) => Math.max(lo, Math.min(hi, Math.round(v)));

/**
 * Positionsgerechte Attribute: Schlüsselwerte der Position liegen über dem
 * Grundniveau, fachfremde darunter. Danach wird so verschoben, dass die
 * Positionsstärke genau die Zielstärke trifft.
 */
export function makePositionAttributes(pos: Position, strength: number, age: number, rng: () => number): PlayerAttributes {
  const w = weightsFor(pos) as Partial<Record<AttributeKey, number>>;
  const noise = (s: number) => (rng() + rng() + rng() - 1.5) * s; // ~normalverteilt
  const gk = pos === 'TW';
  const a = {} as PlayerAttributes;
  for (const k of ALL_KEYS) {
    let v: number;
    if (k === 'fitness') v = 88 + rng() * 12;
    else if (GK_ONLY.includes(k)) v = gk ? strength + 2 + noise(8) : 8 + rng() * 18;
    else if (gk && OUTFIELD_ATTACK.includes(k)) v = 18 + rng() * 22;
    else {
      const wk = w[k] ?? 0;
      v = strength + (wk > 0 ? 2 + wk * 2.5 : -9) + noise(10);
    }
    (a as any)[k] = clamp(v);
  }
  // Erfahrung = Laufbahn: Alter UND Niveau (engine/experience.ts initialExperience).
  a.experience = clamp(initialExperience(age, strength, noise(6)), 5, 95);
  // Einsatzwille angeboren, bei starken Spielern fast immer hoch (engine/attributeAging.ts).
  a.workRate = bornWorkRate(a.workRate, Math.max(0, Math.min(1, (strength - 45) / 45)), noise(8));
  // Junge Spieler: körperlich frisch, Spielverständnis noch im Aufbau (die Feinjustierung unten hält
  // die Zielstärke). Ältere als 21 formt createPlayer danach über den Laufbahn-Vorlauf (engine/careerShape.ts).
  for (const k of Object.keys(a) as AttributeKey[]) {
    if (k === 'experience' || k === 'fitness' || GK_ONLY.includes(k)) continue;
    const g = groupOf(k);
    const d = g === 'tempo' ? (age >= 29 ? -(age - 28) * 2.2 : age <= 20 ? 1 : 0)
      : g === 'kraft' ? (age >= 31 ? -(age - 30) * 1.6 : age <= 20 ? -3 : 0)
      : g === 'kopf' ? Math.max(-5, Math.min(6, (age - 24) * 0.8)) : 0;
    if (d) (a as any)[k] = clamp(a[k] + d);
  }
  // Feinjustierung auf die Zielstärke.
  const probe = { attributes: a, naturalPosition: pos, secondaryPositions: [], overall: strength } as unknown as Player;
  const delta = strength - positionSuitability(probe, pos);
  if (delta !== 0) for (const k of Object.keys(w) as AttributeKey[]) (a as any)[k] = clamp(a[k] + delta);
  return a;
}

/** Verdecktes Charakter-Set (1–100). */
export function makePersonality(rng: () => number) {
  const tri = () => Math.round(20 + (rng() + rng() + rng()) / 3 * 75);
  return { professionalism: tri(), ambition: tri(), adaptability: tri() };
}

/** Weiche Potenzialgrenze erzeugter Spieler: darüber bleibt nur ELITE_KEEP der Luft (Weltklasse ≥85 ist selten). */
const ELITE_SOFT = 82;
const ELITE_KEEP = 0.5;

/** Grundpotenzial abhängig von Alter und heutiger Stärke (OVR-Skala). */
export function rollBasePotential(age: number, strength: number, rng: () => number): number {
  const headroomByAge = age <= 17 ? 18 : age <= 19 ? 14 : age <= 21 ? 10 : age <= 23 ? 6 : age <= 26 ? 3 : 1;
  const u = (rng() + rng() + rng()) / 3; // 0..1, mittig
  // Je näher an der Weltspitze, desto weniger Luft nach oben.
  const room = Math.pow(Math.max(0, 99 - strength) / 25, 0.9);
  let pot = strength + headroomByAge * (0.2 + u * 1.2) * room;
  // Weltklasse ist selten: oberhalb von ELITE_SOFT zählt nur ein Teil der Luft nach oben.
  if (pot > ELITE_SOFT) pot = ELITE_SOFT + (pot - ELITE_SOFT) * ELITE_KEEP * getTalentSupply();
  // Seltenes Ausnahmetalent: derselbe Ausreißer-Schwanz wie in den Akademien (engine/talent.ts).
  if (age <= 20 && rng() < 0.012 * getTalentSupply()) pot = Math.max(pot, exceptionalPotential(rng));
  return clamp(pot, strength, Math.max(strength, POT_CAP));
}

function birthDate(age: number, year: number, rng: () => number): string {
  return `${year - age}-${String(1 + Math.floor(rng() * 12)).padStart(2, '0')}-${String(1 + Math.floor(rng() * 28)).padStart(2, '0')}`;
}

export function createPlayer(spec: NewPlayerSpec): Player {
  const { rng, age, strength, year, date } = spec;
  const pos = eraPosition(spec.pos, year); // ab 1996 keine neuen Liberos (data/formations.ts)
  const origin = spec.origin ?? pickOrigin(year, rng, spec.domestic);
  // Ethnie fest aus der ID, Name passend dazu (data/ethnicity.ts; gleiche Zufallszahlen wie makeName).
  const { firstName, lastName, face, birthName } = nameAndFace(origin, rng, year - age, spec.id);
  const attributes = makePositionAttributes(pos, strength, age, rng);
  const probe = { attributes, naturalPosition: pos, secondaryPositions: [] } as unknown as Player;
  const overall = positionSuitability(probe, pos);
  const pers = makePersonality(rng);
  const basePotential = Math.max(overall, rollBasePotential(age, overall, rng));
  const scoutBias = Math.round((rng() - 0.5) * 4) / 4; // −0,5 … +0,5 Sterne
  const stars = potentialToStars(basePotential);
  const player: Player = {
    id: spec.id,
    firstName, lastName, fullName: joinName(firstName, lastName), ...(birthName ? { birthName } : {}),
    shirtNumber: spec.shirt ?? 0,
    nationality: originNat(origin, year, spec.id), // aufgelöste Staaten nur, solange sie bestehen (data/nationEras.ts)
    origin: origin.id, face,
    dateOfBirth: birthDate(age, year, rng), age,
    height: pos === 'TW' ? 182 + Math.floor(rng() * 14) : 168 + Math.floor(rng() * 24),
    weight: 64 + Math.floor(rng() * 24),
    preferredFoot: footForSide(pos, rng() < 0.72 ? 'right' : (rng() < 0.8 ? 'left' : 'both'), spec.id),
    naturalPosition: pos, secondaryPositions: [],
    positionRatings: { [pos]: overall },
    attributes, overall,
    form: 45 + Math.floor(rng() * 30), frische: 100, morale: 'good', availability: 'available',
    injury: null, suspensionMatches: 0, yellowCardCount: 0,
    clubId: spec.clubId,
    contract: {
      weeklyWage: Math.round(wageForOverall(overall, year) * (0.85 + rng() * 0.3)),
      expiryDate: `${year + 1 + Math.floor(rng() * 4)}-06-30`,
      transferValue: 0, satisfaction: 55 + Math.floor(rng() * 35),
    },
    development: {
      currentAbility: overall, potentialAbility: basePotential,
      growthRate: 0.8 + rng() * 0.5,
      injuryProneness: 5 + Math.floor(rng() * 45), consistency: 35 + Math.floor(rng() * 55),
      bigMatchTemperament: 35 + Math.floor(rng() * 55), lastRatingChange: 0,
      abilityHistory: [{ date, ability: overall }],
      seasonStarChange: 0,
      basePotential, unfold: 0, ...pers, devPoints: 0, recentMinutes: 0, lastMinutesSeen: 0, scoutBias,
    },
    potentialStars: clampStars(stars),
    seasonStats: createEmptyStats(), careerStats: createEmptyStats(),
    trainingLoad: 0, transferListed: false,
  };
  // Marktwert gleich auf der Rekordkurve (wie refreshMarketValues zum Saisonstart). Früher stand hier
  // Stärke² × 1000 – nominal ohne Kurve: ein 75er war bis zum nächsten Saisonstart ≈ 8 Mio. statt ≈ 0,15 Mio. wert.
  if (spec.potential != null) { player.development.basePotential = Math.max(overall, spec.potential); player.development.potentialAbility = player.development.basePotential; player.potentialStars = clampStars(potentialToStars(player.development.basePotential)); }
  spec.prepare?.(player);
  // Werte nach Alter: Laufbahn-Vorlauf mit den Alterskurven des Spiels (engine/careerShape.ts); Stärke bleibt.
  const shaped = shapeByCareer(player, year, rng, (s, a) => { const x = makePositionAttributes(pos, s, a, rng); spec.lift?.(x); return x; });
  if (!shaped && spec.lift) { spec.lift(player.attributes); refreshOverall(player); } // Ausgleich auf die Zielstärke macht der Aufrufer
  player.development.basePotential = Math.max(player.overall, player.development.basePotential ?? 0);
  player.development.potentialAbility = Math.max(player.overall, player.development.potentialAbility);
  player.contract.transferValue = marketValueFor(player, year);
  ensurePositionSkill(player, date); // Positionsvertrautheit (engine/positionSkill.ts)
  return player;
}
