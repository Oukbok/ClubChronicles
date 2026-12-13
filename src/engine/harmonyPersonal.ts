// =============================================================================
// HARMONIE – Baustein „Persönliches“ (Teil von engine/harmony.ts)
// -----------------------------------------------------------------------------
// Wie gut zwei Spieler als Menschen miteinander können (0–100, Grundwert 50 = neutral; seit 12/2026,
// vorher 60 – das hob jedes Paar ohne Besonderheit Richtung „Gut“).
// Jede Ursache ist ein benannter Faktor mit Punkten und einem kurzen deutschen
// Satz – die Oberfläche zeigt die Sätze, nie die Punkte.
//
//  Sprache      gleiche Muttersprache, die nicht Landessprache ist: +10
//               („Landsleute“); keine gemeinsame Sprache: bis −25. Wer im Land
//               spielt, lernt die Sprache – nach rund zwei Jahren ist der Abzug weg
//               (verwandte Sprachen und anpassungsfähige Spieler schneller).
//               Es zählt NUR die Sprache, kein anderes Merkmal der Herkunft.
//  Mentor       Erfahrener (ab 30) und Junger (bis 22) auf verwandter Position,
//               der Ältere mit Vorbild-Charakter, der Junge lernwillig: +12.
//  Charakter    aus vorhandenen Werten, nichts wird zusätzlich gespeichert:
//               Professionalität/Ehrgeiz (`development`), Persönlichkeit
//               (engine/persona.ts), Führung, Teamwork, Aggressivität, Nervenstärke.
//               Zwei Alphatiere −10 · Musterprofi + Lebemann −12 · zwei Hitzköpfe −8
//               · zwei ruhige, ähnlich ernsthafte Typen +8 · zwei Mannschaftsspieler +6
//               · dazu eine feste persönliche Note je Paar (−10 … +10, ab ±4: man mag sich
//               oder eben nicht).
//  Sofort-Draht seltene Paare (≈ 4–10 %) liegen vom ersten Tag an auf einer Wellenlänge: +14 und
//               das Zusammenspiel startet hoch (engine/harmony.ts `SPARK_PLAY`) – sofort „Gut“.
//  Konkurrenz   gleiche Position, ähnlich stark, beide ehrgeizig – und nicht beide
//               in der Elf: −8. Kapitän und ein Führungsspieler, der die Binde
//               selbst will: −6.
//  Ereignisse   Freundschaft (+18, verblasst über Jahre auf +8) und Streit (−30,
//               klingt bis zu seinem Ende ab) kommen aus engine/harmony.ts.
// =============================================================================
import { hasTrait } from './playerTraits';
import type { Player } from '../types';
import { POSITION_GROUPS } from '../types';
import { makePersona } from './persona';
import { languageOf } from './dressingRoom';
import { hash01 } from './transferMarket';

const clamp = (v: number, lo: number, hi: number) => (v < lo ? lo : v > hi ? hi : v);

/** Ein Faktor des Persönlichen: Punkte (±) und der Satz dazu. */
export interface HarmonyFactor { key: string; pts: number; text: string }

/** Grundwert des Persönlichen ohne jede Besonderheit. */
export const PERSONAL_BASE = 50;
/** Jahre im Land, bis eine fremde Sprache sitzt (Anpassungsfähigkeit 50). */
export const LANGUAGE_YEARS = 2;

// --- Charakter ----------------------------------------------------------------
/** Stabile Charakterwerte eines Spielers (0–100), abgeleitet aus vorhandenen Daten. */
export interface Character {
  /** Professionalität (Einstellung, Lebenswandel). */
  prof: number;
  ehrgeiz: number;
  /** Alphatier: Führung, Rampenlicht, Ehrgeiz. */
  alpha: number;
  /** Temperament: Aggressivität gegen Nervenstärke. */
  temper: number;
  team: number;
}
const charCache = new WeakMap<Player, { s: number; c: Character }>();
/** Charakter eines Spielers (zwischengespeichert, solange die Grundwerte gleich bleiben). */
export function characterOf(p: Player): Character {
  const a = p.attributes;
  const stamp = a.leadership * 1e6 + a.aggression * 1e4 + a.composure * 100 + a.teamwork;
  const hit = charCache.get(p);
  if (hit && hit.s === stamp) return hit.c;
  const pe = p.persona?.v === 1 ? p.persona : makePersona(p); // nur lesen: nichts wird am Spieler gespeichert
  const prof = p.development?.professionalism ?? Math.round(30 + hash01(`hprof|${p.id}`) * 50);
  const c: Character = {
    prof,
    ehrgeiz: pe.ehrgeiz,
    alpha: a.leadership * 0.5 + pe.rampenlicht * 0.3 + pe.ehrgeiz * 0.2,
    temper: a.aggression * 0.6 + (100 - a.composure) * 0.4,
    team: a.teamwork,
  };
  charCache.set(p, { s: stamp, c });
  return c;
}

// --- Sprache --------------------------------------------------------------------
/** Sprachen mit kurzem Weg zueinander (lernen sich schneller). */
const NEAR: string[][] = [
  ['Deutsch', 'Niederländisch', 'Skandinavisch'],
  ['Spanisch', 'Portugiesisch', 'Italienisch', 'Französisch'],
  ['Serbokroatisch', 'Slowenisch', 'Mazedonisch'],
  ['Tschechisch', 'Slowakisch', 'Polnisch'],
  ['Russisch', 'Ukrainisch'],
];
const near = (x: string, y: string) => NEAR.some((g) => g.includes(x) && g.includes(y));
/** Sprachraum zu einem Länderkürzel (kleine Tabelle `LANG` in engine/dressingRoom.ts). */
export const languageOfNat = (nat: string): string => languageOf({ nationality: nat } as Player);

/**
 * Wie gut spricht der Spieler die Landessprache (0–1)? Muttersprachler 1; sonst wächst es
 * mit den Jahren im Land (`years`), verwandte Sprachen starten bei 0,45.
 */
export function speaks(p: Player, land: string, years: number): number {
  const own = languageOf(p);
  if (own === land || p.languages?.includes(land)) return 1;
  const adapt = p.development?.adaptability ?? 50;
  // Sprachtalent (engine/playerTraits.ts): lernt die Landessprache in der Hälfte der Zeit.
  const need = clamp(LANGUAGE_YEARS * (1.5 - adapt / 100), 0.8, 3) * (hasTrait(p, 'sprachtalent') ? 0.5 : 1);
  const start = near(own, land) ? 0.45 : 0;
  return clamp(start + (1 - start) * years / need, 0, 1);
}

// --- Verwandte Position ----------------------------------------------------------
function relatedPosition(a: Player, b: Player): boolean {
  if (a.naturalPosition === b.naturalPosition) return true;
  if (POSITION_GROUPS[a.naturalPosition] === POSITION_GROUPS[b.naturalPosition]) return true;
  return a.secondaryPositions?.includes(b.naturalPosition) || b.secondaryPositions?.includes(a.naturalPosition) || false;
}
/** Positionen, auf denen üblich nur einer spielt (Konkurrenz statt Nebeneinander). */
const SINGLE = new Set(['TW', 'LIB', 'LV', 'RV', 'DM', 'OM', 'HS', 'LM', 'RM', 'LA', 'RA']);

const idHash = new WeakMap<Player, number>();
function hashOf(p: Player): number {
  let h = idHash.get(p);
  if (h === undefined) {
    h = 2166136261;
    for (let i = 0; i < p.id.length; i++) { h ^= p.id.charCodeAt(i); h = Math.imul(h, 16777619); }
    h >>>= 0;
    idHash.set(p, h);
  }
  return h;
}
/** Persönliche Note eines Paars (−14 … +14, meist nahe 0), fest aus beiden IDs, unabhängig von der Reihenfolge. */
function chemistry(a: Player, b: Player): number {
  const x = hashOf(a), y = hashOf(b);
  let t = (Math.imul(x ^ y, 0x9e3779b1) + Math.imul(x + y, 0x85ebca6b)) | 0;
  t = Math.imul(t ^ (t >>> 15), 0x2c1b3c6d); t ^= t >>> 12;
  const u = (t >>> 0) % 1000 / 1000;
  t = Math.imul(t ^ (t >>> 13), 0x297a2d39); t ^= t >>> 16;
  const v = (t >>> 0) % 1000 / 1000;
  return Math.round((u + v - 1) * 14);
}
/** Zweiter fester Zufall je Paar (0–1) für den „Sofort-Draht“, unabhängig von der persönlichen Note. */
function sparkRoll(a: Player, b: Player): number {
  const x = hashOf(a), y = hashOf(b);
  let t = (Math.imul(x ^ y, 0x7feb352d) + Math.imul(x + y, 0x846ca68b) + 0x5bd1e995) | 0;
  t = Math.imul(t ^ (t >>> 16), 0x21f0aaad); t ^= t >>> 15;
  t = Math.imul(t ^ (t >>> 15), 0x735a2d97); t ^= t >>> 15;
  return (t >>> 0) % 10000 / 10000;
}
/**
 * Sofort-Draht (Wunsch Pascal 13.12.2026: „Es soll auch passieren, dass Spieler sich super verstehen und direkt
 * miteinander harmonieren“): seltene Paare, die vom ersten Training an auf einer Wellenlänge liegen. Fest je Paar:
 * Grundchance {@link SPARK_BASE}, Landsleute in der Fremde und zwei Mannschaftsspieler etwas öfter; nie zwischen
 * zwei Alphatieren oder zwei Hitzköpfen.
 */
export const SPARK_BASE = 0.04;
export const SPARK_PTS = 14;

export interface PersonalInput {
  a: Player;
  b: Player;
  /** Sprache des Landes, in dem der Verein spielt. */
  land: string;
  /** Jahre im Land (≈ Jahre im Verein + frühere Stationen im Land). */
  yearsA: number;
  yearsB: number;
  /** Kapitän des Vereins. */
  captainId?: string | null;
  /** Stehen beide in der Elf (dann keine Konkurrenz um den Platz)? */
  bothPlay?: boolean;
}

/**
 * Faktoren des Persönlichen ohne Ereignisse (Freundschaft/Streit kommen in engine/harmony.ts dazu).
 * Reihenfolge stabil; die Sätze nennen Nachnamen, wo es eine Richtung gibt.
 */
export function personalFactors(x: PersonalInput): HarmonyFactor[] {
  const { a, b } = x;
  const out: HarmonyFactor[] = [];
  const ca = characterOf(a), cb = characterOf(b);

  // Sprache
  const la = languageOf(a), lb = languageOf(b);
  if (la === lb) {
    if (la !== x.land) out.push({ key: 'landsleute', pts: 10, text: 'Sprechen dieselbe Muttersprache – das verbindet in der Fremde.' });
  } else {
    const comm = Math.min(speaks(a, x.land, x.yearsA), speaks(b, x.land, x.yearsB));
    if (comm < 0.98) {
      const pts = -Math.round(25 * (1 - comm));
      const who = speaks(a, x.land, x.yearsA) <= speaks(b, x.land, x.yearsB) ? a : b;
      if (pts) out.push({ key: 'sprache', pts, text: comm < 0.4 ? 'Noch keine gemeinsame Sprache.' : `${who.lastName} lernt die Sprache noch – vieles geht über Zeichen.` });
    }
  }

  // Mentor
  const [old, young] = a.age >= b.age ? [a, b] : [b, a];
  if (young.mentorId === old.id) {
    // Zugewiesener Mentor (Rechtsklick „Mentor zuweisen“, engine/characterGrowth.ts): stärker, ohne Positionsbedingung.
    out.push({ key: 'mentor', pts: 16, text: `${old.lastName} ist der Mentor des jungen ${young.lastName}.` });
  } else if (old.age >= 30 && young.age <= 22 && relatedPosition(old, young)) {
    const co = characterOf(old), cy = characterOf(young);
    if (co.prof >= 55 && (old.attributes.leadership >= 60 || co.team >= 65) && cy.prof >= 40) {
      out.push({ key: 'mentor', pts: 12, text: `${old.lastName} nimmt den jungen ${young.lastName} unter seine Fittiche.` });
    }
  }

  // Charakter
  if (ca.alpha >= 68 && cb.alpha >= 68 && ca.ehrgeiz >= 60 && cb.ehrgeiz >= 60) {
    out.push({ key: 'alpha', pts: -10, text: 'Zwei Alphatiere – beide wollen den Ton angeben.' });
  }
  const [hi, lo] = ca.prof >= cb.prof ? [a, b] : [b, a];
  const ph = Math.max(ca.prof, cb.prof), pl = Math.min(ca.prof, cb.prof);
  if (ph >= 70 && pl <= 40) out.push({ key: 'profi', pts: -12, text: `${hi.lastName} lebt für den Beruf, ${lo.lastName} nimmt es lockerer – das reibt sich.` });
  if (ca.temper >= 68 && cb.temper >= 68) out.push({ key: 'hitzkopf', pts: -8, text: 'Zwei Hitzköpfe – da fliegen schnell die Fetzen.' });
  else if (ca.temper <= 42 && cb.temper <= 42 && Math.abs(ca.prof - cb.prof) <= 15) out.push({ key: 'ruhig', pts: 8, text: 'Zwei ruhige Typen, die sich ohne viele Worte verstehen.' });
  if (ca.team >= 75 && cb.team >= 75) out.push({ key: 'team', pts: 6, text: 'Beide stellen sich in den Dienst der Mannschaft.' });
  // Sofort-Draht – ersetzt die persönliche Note
  const clash = out.some((f) => f.key === 'alpha' || f.key === 'hitzkopf' || f.key === 'profi');
  const spark = SPARK_BASE + (la === lb && la !== x.land ? 0.04 : 0) + (ca.team >= 70 && cb.team >= 70 ? 0.02 : 0);
  const chem = chemistry(a, b);
  if (!clash && sparkRoll(a, b) < spark) out.push({ key: 'draht', pts: SPARK_PTS, text: 'Haben vom ersten Training an einen Draht zueinander – die beiden finden sich blind.' });
  // persönliche Note: fest je Paar, unabhängig von der Reihenfolge
  else if (chem >= 4) out.push({ key: 'chemie', pts: Math.min(10, chem), text: 'Verstehen sich auch abseits des Platzes gut.' });
  else if (chem <= -4) out.push({ key: 'chemie', pts: Math.max(-10, chem), text: 'Werden privat nicht warm miteinander.' });

  // Konkurrenz
  if (!x.bothPlay && a.naturalPosition === b.naturalPosition && SINGLE.has(a.naturalPosition)
    && Math.abs(a.overall - b.overall) <= 4 && ca.ehrgeiz >= 55 && cb.ehrgeiz >= 55 && a.age >= 20 && b.age >= 20) {
    out.push({ key: 'konkurrenz', pts: -8, text: 'Konkurrenten um denselben Platz in der Elf.' });
  }
  if (x.captainId && (x.captainId === a.id || x.captainId === b.id)) {
    const other = x.captainId === a.id ? b : a, co = x.captainId === a.id ? cb : ca;
    if (co.alpha >= 74 && other.age >= 27) out.push({ key: 'binde', pts: -6, text: `${other.lastName} sähe die Kapitänsbinde lieber am eigenen Arm.` });
  }
  return out;
}

/** Persönliches (0–100) aus den Faktoren. */
export const personalValue = (fs: readonly HarmonyFactor[]): number =>
  Math.round(clamp(PERSONAL_BASE + fs.reduce((s, f) => s + f.pts, 0), 0, 100));
