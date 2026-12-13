// =============================================================================
// Starspieler der Fußballgeschichte – Erzeugung eines Spielers aus einem
// Datensatz-Eintrag (data/legends/types.ts). Ergebnis ist ein ganz normaler
// Spieler ohne jede Markierung: verfremdeter Name, echtes Geburtsdatum, Land,
// Position, Fuß, Größe, Spielertyp (Attribut-Schwerpunkte), Potenzial,
// Körperuhr (Frühreife/Langlebigkeit) und verdeckte Werte. Entwicklung danach
// über die normalen Systeme (engine/development.ts, engine/youth.ts).
// Ablauf/Zeitpunkt/Verein: game/legendsGame.ts.
// =============================================================================
import { attrKeyOf } from '../data/attrNames';
import type { AttributeKey, Player, PlayerAttributes, Position } from '../types';
import { natAt } from '../data/nationEras';
import { clampStars, potentialToStars } from '../types';
import { LEGEND_TYPES, COUNTRY_FACE, COUNTRY_ORIGIN, legendGamePot, type LegendDef } from '../data/legends/types';
import { ORIGINS, type Origin } from '../data/origins';
import { createPlayer } from '../engine/playerFactory';
import { generateYouthPlayer } from '../engine/youth';
import { baseMarketValue as youthMarketValue } from '../engine/youthShared';
import { applyOverallChange, ensureDevFields, refreshOverall } from '../engine/development';
import { ensurePositionSkill } from '../engine/positionSkill';
import { updateScoutEstimate } from '../engine/scouting';
import { wageForOverall } from '../engine/economy';
import { marketValueFor } from '../engine/clubEconomy';
import { originClubOf } from '../engine/persona';
import { youngTop } from '../engine/talent';
import { expectedStrength } from '../engine/ageCurve';
import { seasonYearOf } from '../engine/match/era';
import { joinName, legendShownName } from '../engine/nickname';

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

export function hashStr(s: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
/** Deterministischer Zufall (mulberry32) aus einem Schlüssel. */
export function seededRng(key: string): () => number {
  let a = hashStr(key);
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Alter an einem Datum (UTC, ganze Jahre). */
export function ageOn(birth: string, date: string): number {
  const [by, bm, bd] = birth.split('-').map(Number);
  const [y, m, d] = date.split('-').map(Number);
  return y - by - (m < bm || (m === bm && d < bd) ? 1 : 0);
}

export { COUNTRY_ORIGIN } from '../data/legends/types';
export function originFor(def: LegendDef): Origin {
  return ORIGINS[COUNTRY_ORIGIN[def.country] ?? ''] ?? ORIGINS.ger;
}

/** Potenzial eines Eintrags auf der Spielskala (zufällige Starspieler tragen es direkt). */
/** Jahrhunderttalente der Liste einen Punkt höher (Wunsch Pascal: deutlich über 90 möglich). */
export const defPotential = (def: LegendDef): number => legendGamePot(def);

/**
 * Stärke eines Starspielers in der Jugend (15–18) nach dem Vorbild: knapp unter der
 * altersgerechten Obergrenze (engine/youth.ts). `r` 0…1 = Umfeld.
 */
export function youthTargetOf(pot: number, age: number, m: number, r: number): number {
  const v = pot * (0.63 + 0.035 * (Math.max(15, age) - 15) + 0.07 * m) * (0.86 + r * 0.05);
  return Math.round(Math.min(v, youngTop(age) - 2));
}

/** Kennung im Spiel: unauffällig (Hash statt Name). */
export function legendPlayerId(def: LegendDef, clubId: string, salt: string, youth: boolean, year: number): string {
  const h = hashStr(`${def.id}|${salt}`).toString(36);
  return youth ? `${clubId}_y_${year}x${h}` : `${clubId}_r${year}_x${h}`;
}

/**
 * Stärke eines fertigen Profis in einem Alter – dieselbe Alterskurve wie im laufenden Spiel
 * (engine/ageCurve.ts, Wunsch Pascal 12/2026): bis 24 altersgerechter Reifegrad (Frühreife),
 * danach knapp unter dem Potenzial, ab Ende 20 der Abbau, den das Spiel bis zu diesem Alter
 * erzeugt hätte – verschoben durch Epoche, Langlebigkeit und Position (Torhüter später).
 * `noise` (0…1) = Umfeld der bisherigen Karriere (bis −2,5 Punkte).
 */
export function legendStrengthAt(def: LegendDef, age: number, noise: number, date?: string): number {
  const rated = date ? ratedStrength(def, seasonYearOf(date)) : null;
  if (rated != null) return rated;
  const pot = defPotential(def);
  const year = Number(def.birth.slice(0, 4)) + age;
  const s = expectedStrength(pot, age, { year, maturity: def.maturity, longevity: def.longevity, gk: def.pos === 'TW' });
  return Math.round(clamp(Math.min(s, youngTop(age)) - noise * 2.5, 40, pot));
}

/**
 * Stärke aus dem Feld `ratings` (Stärke je Saison) für das Saisonjahr `year`: genauer Eintrag, sonst linear
 * zwischen zwei Einträgen, davor/danach der nächste Eintrag verschoben um die Alterskurve. Ohne Einträge null.
 */
export function ratedStrength(def: LegendDef, year: number): number | null {
  const pts = Object.entries(def.ratings ?? {}).map(([y, v]) => [Number(y), Number(v)] as const)
    .filter(([y, v]) => Number.isFinite(y) && Number.isFinite(v) && v > 0).sort((a, b) => a[0] - b[0]);
  if (!pts.length) return null;
  const hit = pts.find(([y]) => y === year);
  if (hit) return clamp(Math.round(hit[1]), 30, 99);
  const after = pts.find(([y]) => y > year), before = [...pts].reverse().find(([y]) => y < year);
  if (before && after) return clamp(Math.round(before[1] + (after[1] - before[1]) * (year - before[0]) / (after[0] - before[0])), 30, 99);
  const [y0, v0] = before ?? after!;
  const by = Number(def.birth.slice(0, 4));
  const curve = (y: number) => expectedStrength(defPotential(def), y - by, { year: y, maturity: def.maturity, longevity: def.longevity, gk: def.pos === 'TW' });
  return clamp(Math.round(v0 + curve(year) - curve(y0)), 30, 99);
}

/** Stärken/Schwächen des Eintrags als Fähigkeitsschlüssel. */
function attrList(v: string[] | undefined): AttributeKey[] {
  return [...new Set((v ?? []).map(attrKeyOf).filter((k): k is AttributeKey => !!k))];
}

/**
 * Spielertyp: Schwerpunkt-Attribute anheben, dazu Stärken deutlich heben und Schwächen senken
 * (danach wird auf die Zielstärke ausgeglichen).
 */
function applyType(p: Player, def: LegendDef, rng: () => number, lift: number): void {
  const t = LEGEND_TYPES.find((x) => x.id === def.type);
  const a = p.attributes as unknown as Record<string, number>;
  for (const k of t?.attrs ?? []) a[k] = clamp(Math.round((a[k] ?? 50) + lift * (0.7 + rng() * 0.6)), 1, 99);
  for (const k of attrList(def.strengths)) a[k] = clamp(Math.round((a[k] ?? 50) + lift * (1.4 + rng() * 0.5)), 1, 99);
  for (const k of attrList(def.weaknesses)) a[k] = clamp(Math.round((a[k] ?? 50) - lift * (1.6 + rng() * 0.5)), 1, 99);
}

/** Verdeckte Werte, Körperuhr, Potenzial und Persönlichkeit aus dem Eintrag übernehmen. */
function applyHidden(p: Player, def: LegendDef): void {
  const d = p.development, h = def.hidden;
  d.consistency = clamp(h.consistency, 1, 99);
  d.bigMatchTemperament = clamp(h.nerves, 1, 99);
  d.injuryProneness = clamp(h.injury, 0, 100);
  d.tempo = clamp(h.tempo, 0, 100);
  d.growthRate = 0.5 + d.tempo / 100 * 1.5; // Altbestand, gleiche Skala wie die Einschätzung früher
  d.professionalism = clamp(h.professionalism, 1, 99);
  d.ambition = clamp(h.ambition, 1, 99);
  d.adaptability = clamp(h.adaptability, 1, 99);
  d.clock = { m: clamp(def.maturity, -1, 1), l: clamp(def.longevity, -1, 1) };
  d.basePotential = defPotential(def);
  d.potentialAbility = d.basePotential;
  // Keine feste Spitze (Wunsch Pascal): Entfaltung/Spätzünder können ihn darüber heben, Rückschläge darunter.
  delete (d as { potCap?: number }).potCap;
  d.unfold = 0;
  delete d.gem;
  const pe = def.persona;
  const o = originClubOf(p.id);
  p.persona = {
    v: 1, ehrgeiz: Math.round(clamp(h.ambition, 3, 97)),
    loyalitaet: Math.round(clamp(pe?.loyalitaet ?? 55, 3, 97)), geld: Math.round(clamp(pe?.geld ?? 50, 3, 97)),
    heimat: Math.round(clamp(pe?.heimat ?? 55, 3, 97)), abenteuer: Math.round(clamp(pe?.abenteuer ?? 50, 3, 97)),
    rampenlicht: Math.round(clamp(pe?.rampenlicht ?? 50, 3, 97)), familie: Math.round(clamp(pe?.familie ?? 50, 3, 97)),
    homeClubId: o.homegrown ? o.clubId : undefined, originClubId: o.clubId ?? (p.clubId || undefined),
  };
}

/** Name, Herkunft, Körper und Positionen übernehmen. */
function applyIdentity(p: Player, def: LegendDef, date: string): void {
  const origin = originFor(def);
  const nm = legendShownName(def); // Spitzname aus dem Datensatz ersetzt Vor- und Nachname
  p.firstName = nm.first; p.lastName = nm.last; p.fullName = joinName(nm.first, nm.last);
  if (nm.birthName) p.birthName = nm.birthName; else delete p.birthName;
  p.dateOfBirth = def.birth; p.age = ageOn(def.birth, date);
  p.nationality = def.country === 'DDR' ? 'GER' : natAt(def.country, Number(date.slice(0, 4)), p.id); // Jugoslawien & Co. nur, solange sie bestehen
  p.origin = origin.id;
  p.face = def.face ?? COUNTRY_FACE[def.country] ?? origin.face;
  if (def.height) { p.height = def.height; p.weight = Math.round(def.height - 105 + (def.pos === 'TW' ? 4 : 0)); }
  p.preferredFoot = def.foot;
  p.naturalPosition = def.pos;
  // Paradewerte aus dem Datensatz (engine/attrCaps.ts); leer = automatisch beim ersten Gebrauch.
  const parade = (def.parade ?? []).map(attrKeyOf).filter((k): k is AttributeKey => !!k).slice(0, 2);
  if (parade.length) p.paradeAttrs = [...new Set(parade)];
  p.secondaryPositions = (def.pos2 ?? []).filter((x) => x !== def.pos) as Position[];
  delete p.positionSkill;
  ensurePositionSkill(p, date);
  // Nebenpositionen des Eintrags sind vertraut (mindestens „gut“), wie bei Datensatz-Positionen üblich.
  for (const pos of def.pos2 ?? []) if (p.positionSkill && pos !== def.pos) p.positionSkill.v[pos] = Math.max(p.positionSkill.v[pos] ?? 0, 82);
}

/**
 * Nach dem Anheben der Schwerpunkt-Werte zurück auf die Zielstärke – ohne Alterung: der Ausgleich
 * verteilt sich wie bei einem 25-Jährigen (sonst träfe er bei Älteren fast nur Tempo und Ausdauer,
 * die das Alter über engine/careerShape.ts schon abgebaut hat).
 */
function settleTo(p: Player, target: number): void {
  const age = p.age;
  p.age = Math.min(age, 25);
  refreshOverall(p);
  applyOverallChange(p, target - p.overall);
  p.age = age;
  refreshOverall(p);
}

/**
 * Haken für die Erzeugung (engine/playerFactory.ts): Charakter, Körperuhr, Potenzial und Paradewerte
 * des Eintrags vor dem Laufbahn-Vorlauf, Spielertyp auf die Werte des jungen Spielers – so altert
 * ein Sprinter mit seinem Tempo, statt es mit 34 nachträglich zurückzubekommen.
 */
export function legendHooks(def: LegendDef, id: string): { potential: number; prepare: (p: Player) => void; lift: (a: PlayerAttributes) => void } {
  return {
    potential: defPotential(def),
    prepare: (p) => {
      applyHidden(p, def);
      const parade = (def.parade ?? []).map(attrKeyOf).filter((k): k is AttributeKey => !!k).slice(0, 2);
      if (parade.length) p.paradeAttrs = [...new Set(parade)];
    },
    lift: (a) => applyType({ attributes: a } as Player, def, seededRng(`${id}|typ`), 6),
  };
}

export interface LegendMake {
  clubId: string;
  date: string;
  salt: string;
  /** Akademie-Stufe des Vereins (nur Jugend). */
  academyLevel?: number;
}

/** Jugendspieler (15–19) beim Verein `clubId`. */
export function makeLegendYouth(def: LegendDef, m: LegendMake): Player {
  const year = Number(m.date.slice(0, 4));
  const age = clamp(ageOn(def.birth, m.date), 7, 19);
  const id = legendPlayerId(def, m.clubId, m.salt, true, year);
  const seed = id.slice(m.clubId.length + 3);
  const p = generateYouthPlayer(m.clubId, seed, m.date, Math.max(1, m.academyLevel ?? 2), age, { positions: [def.pos] });
  p.id = id;
  const rng = seededRng(`${id}|typ`);
  applyIdentity(p, def, m.date);
  applyHidden(p, def);
  applyType(p, def, rng, 6);
  // Ausgangsstärke: knapp unter der altersgerechten Obergrenze der Jugend (engine/youth.ts).
  const target = youthTargetOf(defPotential(def), age, def.maturity, rng());
  refreshOverall(p);
  applyOverallChange(p, target - p.overall);
  refreshOverall(p);
  p.development.abilityHistory = [{ date: m.date, ability: p.overall }];
  const stars = clampStars(potentialToStars(defPotential(def)));
  p.potentialStars = stars;
  const w = age <= 15 ? 1.0 : age <= 17 ? 0.75 : 0.5;
  p.scoutedPotentialMin = clampStars(stars - w * (0.5 + rng()));
  p.scoutedPotentialMax = clampStars(stars + w * rng());
  // Wie jedes Jugendtalent (engine/youthShared.ts) – vorher Stärke² × 400 (60er ≈ 1,4 Mio. Basis, 8 × zu hoch).
  p.contract.transferValue = youthMarketValue(p);
  return p;
}

/**
 * Weltspieler bzw. Weltjugendlichen, der zum vollen Spieler wird (Verhandlung, Aufstieg seines
 * Vereins), mit den Merkmalen seines Eintrags versehen: Geburtsdatum, Körper, Fuß, Positionen,
 * Charakter, Körperuhr, Spielertyp. Stärke und Potenzial bleiben die des Weltspielers.
 */
export function decorateLegend(p: Player, def: LegendDef, date: string, ov: number, pot: number, lifted = false): void {
  const nat = p.nationality;
  applyIdentity(p, def, date);
  p.nationality = nat;
  applyHidden(p, def);
  // Spielertyp: schon im Laufbahn-Vorlauf angehoben (worldPool.ts `buildWorldPlayer` mit `legendHooks`).
  if (!lifted) applyType(p, def, seededRng(`${p.id}|typ`), 6);
  settleTo(p, ov);
  refreshOverall(p);
  p.development.basePotential = Math.max(pot, p.overall);
  p.development.potentialAbility = p.development.basePotential;
}

/** Profi beim Verein `clubId` (Startkader 1975 oder Wechsel). `noise` 0…1 = Karriereumfeld. */
export function makeLegendPro(def: LegendDef, m: LegendMake, noise: number): Player {
  const year = Number(m.date.slice(0, 4));
  const age = ageOn(def.birth, m.date);
  const id = legendPlayerId(def, m.clubId, m.salt, false, year);
  const rng = seededRng(`${id}|pro`);
  const target = legendStrengthAt(def, age, noise, m.date);
  const p = createPlayer({ id, clubId: m.clubId, pos: def.pos, age, strength: target, year, date: m.date, rng, origin: originFor(def), ...legendHooks(def, id) });
  applyIdentity(p, def, m.date);
  applyHidden(p, def);
  settleTo(p, target);
  refreshOverall(p);
  // Erfahrung nach Alter (createPlayer würfelt sie unabhängig davon).
  p.attributes.experience = clamp(Math.max(p.attributes.experience, 20 + (age - 17) * 5), 1, 95);
  ensureDevFields(p);
  p.development.abilityHistory = [{ date: m.date, ability: p.overall }];
  p.potentialStars = clampStars(potentialToStars(Math.max(p.overall, defPotential(def))));
  // Stärke je Saison über dem Sterne-Potenzial: Potenzial nie unter der Stärke.
  p.development.basePotential = Math.max(p.development.basePotential ?? 0, p.overall);
  p.development.potentialAbility = Math.max(p.development.potentialAbility ?? 0, p.development.basePotential);
  p.contract.weeklyWage = Math.round(wageForOverall(p.overall, year) * (0.95 + rng() * 0.2));
  p.contract.expiryDate = `${year + 2 + Math.floor(rng() * 3)}-06-30`;
  p.contract.transferValue = marketValueFor(p, year);
  updateScoutEstimate(p, 0.2, false);
  return p;
}
