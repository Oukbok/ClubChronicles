// =============================================================================
// ZUFÄLLIGE STARSPIELER (Wunsch Pascal 11/2026: Stars kommen vor allem aus der Liste
// realer Vorbilder, ~10 je Geburtsjahrgang; zufällige nur noch als wenige Überraschungen,
// für Jahrgänge mit zu wenigen Einträgen und für die Zukunft nach den realen Jahrgängen;
// Jahrhunderttalente zusätzlich sehr selten – zusammen mit der Liste 1–2 je Jahrzehnt)
// -----------------------------------------------------------------------------
// Ein zufälliger Starspieler ist ein Eintrag im Format der Liste (LegendDef), der
// fest aus Spielstand-Salz + Jahrgang + Nummer entsteht (`genDef`) – nichts davon
// muss gespeichert werden, bis er erscheint. Land nach Fußballstärke und Epoche
// (data/starRules.ts `STAR_NATIONS`), Positionen ausgewogen, Name passend zur
// Herkunft (data/ethnicity.ts). Potenzial auf der Spielskala (`gamePot`, Sterne `STAR_POT`): Überraschungen
// 85–92 (meist 4 Sterne), Lückenfüller wie die Liste (2,5–4,5 Sterne), Jahrhunderttalente 96–99.
// Kennungen: `g<Jahr>_<n>` (Starspieler), `c<Jahr>_<n>` (Jahrhunderttalent),
// Jahr = Jahrgang mit 15 (Spawn-Jahr).
// =============================================================================
import type { Position } from '../types';
import { LEGENDS, gameToDataPot, isCentury, legendGamePot, starPotRange, starsOf, type LegendDef, type LegendType } from '../data/legends';
import { ORIGINS } from '../data/origins';
import { nameAndFace } from '../data/ethnicity';
import { STAR_EXTRA, STAR_NATIONS, STAR_POSITIONS, STARS_TARGET, starNationWeight } from '../data/starRules';
import { COUNTRY_ORIGIN, hashStr, seededRng } from './legendFactory';

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

function pickW<T>(list: [T, number][], r: () => number): T {
  const total = list.reduce((a, [, w]) => a + w, 0);
  let x = r() * total;
  for (const [v, w] of list) { x -= w; if (x <= 0) return v; }
  return list[list.length - 1][0];
}

const TYPES: Partial<Record<Position, LegendType[]>> = {
  TW: ['reflex', 'mitspielend'], LIB: ['libero'], IV: ['vorstopper', 'vorstopper', 'libero'], RV: ['aussen'], LV: ['aussen'],
  DM: ['abraeumer', 'antreiber'], ZM: ['antreiber', 'regisseur'], RM: ['dribbler', 'antreiber'], LM: ['dribbler', 'antreiber'],
  OM: ['regisseur', 'kuenstler'], RA: ['dribbler', 'sprinter'], LA: ['dribbler', 'sprinter'], HS: ['kuenstler', 'torjaeger'],
  MS: ['torjaeger', 'wandspieler', 'sprinter'],
};
const POS2: Partial<Record<Position, Position[]>> = { IV: ['DM'], RV: ['RM'], LV: ['LM'], DM: ['ZM'], ZM: ['DM', 'OM'], OM: ['ZM', 'HS'], RA: ['LA'], LA: ['RA'], HS: ['MS', 'OM'], MS: ['HS'] };
/** Jahrhunderttalente: eher Spielgestalter und Angreifer, ganz selten Abwehr/Torwart. */
const CENTURY_POS: [Position, number][] = [['TW', 0.3], ['IV', 0.8], ['LIB', 0.3], ['DM', 0.6], ['ZM', 1.2], ['OM', 2], ['RA', 1.2], ['LA', 1.2], ['HS', 1], ['MS', 2]];

const tri = (r: () => number) => r() + r() - 1;
/** Jahrhunderttalent: 96 (60 %), 97 (25 %), 98 (10 %), 99 (5 %). */
const centuryPot = (v: number) => 96 + (v < 0.4 ? 1 : 0) + (v < 0.15 ? 1 : 0) + (v < 0.05 ? 1 : 0);
const roll = (r: () => number, lo: number, hi: number) => Math.round(lo + r() * (hi - lo));

/** Sterne der Jahrgangslisten (list5–10): 2,5 ★ 8 %, 3 ★ 30 %, 3,5 ★ 30 %, 4 ★ 25 %, 4,5 ★ 7 % → Potenzial in der Spanne. */
const LIST_SHARE: [number, number][] = [[2.5, 0.08], [3, 0.30], [3.5, 0.30], [4, 0.25], [4.5, 0.07]];
function listLikePot(u: number): number {
  let lo = 0;
  for (const [st, w] of LIST_SHARE) {
    if (u < lo + w || st === 4.5) {
      const [a, b] = starPotRange(st);
      return Math.min(b, a + Math.floor(((u - lo) / w) * (b - a + 1)));
    }
    lo += w;
  }
  return 85;
}

/** Zufälliger Starspieler `n` des Spawn-Jahrgangs `year` (mit 15). Immer gleich je Salz. */
export function genDef(salt: string, year: number, n: number, century = false): LegendDef {
  const id = `${century ? 'c' : 'g'}${year}_${n}`;
  const r = seededRng(`star|${salt}|${id}`);
  const nations = STAR_NATIONS.map((row) => [row[0], starNationWeight(row, year)] as [string, number]).filter(([, w]) => w > 0);
  // Jahrhunderttalente kommen aus den großen Fußballnationen (Gewicht quadriert).
  const country = pickW(century ? nations.map(([c, w]) => [c, w * w] as [string, number]) : nations, r);
  let pos = pickW(century ? CENTURY_POS : STAR_POSITIONS, r);
  if (pos === 'LIB' && year >= 1995) pos = 'IV';
  const born = year - 15;
  const birth = `${born}-${String(1 + Math.floor(r() * 12)).padStart(2, '0')}-${String(1 + Math.floor(r() * 28)).padStart(2, '0')}`;
  const origin = ORIGINS[COUNTRY_ORIGIN[country] ?? ''] ?? ORIGINS.ger;
  const nf = nameAndFace(origin, seededRng(`${id}|${salt}|name`), born, `${id}${salt}`);
  // Potenzial (Spielskala, Sterne `STAR_POT`): Überraschungen (die ersten `extraCount`) 85 + Ausreißer-
  // Schwanz bis 92 (meist 4 Sterne, selten 4,5); Lückenfüller (statt fehlender Listeneinträge, nach den
  // realen Jahrgängen alle): Sterne verteilt wie die Liste; Jahrhunderttalente 96–99 (meist 96–97).
  // Gleiche Zahl an Würfen wie bisher – Namen, Länder und Werte bleiben je Salz gleich.
  const u = century ? 0 : r();
  const pot = century ? centuryPot(r()) : n >= extraCount(salt, year) ? listLikePot(u) : Math.round(clamp(85 - Math.log(Math.max(1e-6, 1 - u)) * 2, 85, 92));
  const types = TYPES[pos] ?? ['antreiber'];
  const foot = pos === 'LV' || pos === 'LA' || pos === 'LM' ? (r() < 0.8 ? 'left' : 'right') : r() < 0.2 ? 'left' : r() < 0.06 ? 'both' : 'right';
  const d: LegendDef = {
    id, firstName: nf.civil?.firstName ?? nf.firstName, lastName: nf.civil?.lastName ?? nf.lastName, ...(nf.nickname ? { nickname: nf.nickname } : {}), birth, country, face: nf.face, pos, foot, type: types[Math.floor(r() * types.length)],
    // Datensatz-Skala nur zur Einordnung (Editor/Bericht); gerechnet wird mit `gamePot`.
    potential: gameToDataPot(Math.min(pot, 95)), gamePot: pot,
    height: pos === 'TW' ? roll(r, 184, 197) : pos === 'IV' ? roll(r, 180, 194) : roll(r, 168, 190),
    maturity: clamp(0.25 + tri(r) * 0.6, -1, 1), longevity: clamp(tri(r) * 0.8, -1, 1),
    hidden: { consistency: roll(r, 62, 92), nerves: roll(r, 62, 94), injury: roll(r, 10, 55), tempo: roll(r, 60, 92), professionalism: roll(r, 55, 95), ambition: roll(r, 62, 96), adaptability: roll(r, 50, 90) },
    persona: { loyalitaet: roll(r, 25, 90), geld: roll(r, 25, 85), heimat: roll(r, 25, 90), abenteuer: roll(r, 20, 85), rampenlicht: roll(r, 30, 90), familie: roll(r, 30, 85) },
  };
  const p2 = POS2[pos];
  if (p2) d.pos2 = p2.slice(0, 1 + Math.floor(r() * p2.length));
  if (century) d.century = true;
  d.stars = starsOf(d); // nach allen Würfen: bestehende Spielstände behalten dieselben Einträge
  return d;
}

let listCache: { n: number; first: LegendDef | undefined; per: Map<number, number> } | null = null;
/** Einträge der aktiven Liste je Geburtsjahr (zwischengespeichert, bis der Datensatz die Liste ersetzt). */
export function listPerBirthYear(year: number): number {
  if (!listCache || listCache.n !== LEGENDS.length || listCache.first !== LEGENDS[0]) {
    const per = new Map<number, number>();
    for (const d of LEGENDS) { if (d.squad) continue; const y = Number(d.birth.slice(0, 4)); per.set(y, (per.get(y) ?? 0) + 1); }
    listCache = { n: LEGENDS.length, first: LEGENDS[0], per };
  }
  return listCache.per.get(year) ?? 0;
}

/**
 * Zahl zufälliger Starspieler des Spawn-Jahrgangs (Wunsch Pascal 11/2026: Stars kommen vor allem
 * aus der Liste realer Vorbilder): zusammen mit der Liste `STARS_TARGET` + `STAR_EXTRA` je
 * Geburtsjahrgang. Fehlen Einträge, füllen zufällige die Lücke (nach den realen Jahrgängen der
 * ganze Jahrgang); stehen mehr als `STARS_TARGET` in der Liste (z. B. eigene Stars im Editor),
 * entstehen entsprechend weniger Überraschungen, ab `STARS_TARGET` + `STAR_EXTRA` keine mehr.
 * Einträge der Liste selbst sind nie begrenzt (Wunsch Pascal 30.11.2026).
 */
export function genCount(salt: string, year: number): number {
  return Math.max(0, STARS_TARGET + extraCount(salt, year) - listPerBirthYear(year - 15));
}

/** Zahl der Überraschungen (`STAR_EXTRA`) des Spawn-Jahrgangs, fest je Salz. */
export function extraCount(salt: string, year: number): number {
  const [lo, hi] = STAR_EXTRA;
  return lo + (hashStr(`starcount|${salt}|${year}`) % (hi - lo + 1));
}

/** Jahrhunderttalente der Liste je Geburtsjahrzehnt (für die Lücke, die zufällige füllen). */
function listCenturies(decade: number): number {
  return LEGENDS.filter((d) => isCentury(d) && Math.floor(Number(d.birth.slice(0, 4)) / 10) * 10 === decade).length;
}

/**
 * Zufällige Jahrhunderttalente des Spawn-Jahrgangs: nur in Geburtsjahrzehnten, in denen die
 * Liste keines hat – dann eines (fest gewähltes Jahr) und mit 40 % ein zweites. So bleiben es
 * zusammen 1–2 je Jahrzehnt.
 */
export function genCenturyCount(salt: string, year: number): number {
  const born = year - 15, decade = Math.floor(born / 10) * 10;
  if (listCenturies(decade) > 0) return 0;
  const h = hashStr(`century|${salt}|${decade}`);
  const first = decade + (h % 10), second = decade + ((h >>> 8) % 10);
  const two = ((h >>> 16) % 100) < 40;
  return (born === first ? 1 : 0) + (two && born === second && second !== first ? 1 : 0);
}

/**
 * Erzeugter Ersatz für einen weggelassenen Starspieler (Wahl beim Spielstart, game/starAmount.ts):
 * gleiche Stärke (Sterne, Potenzial, Jahrhunderttalent), gleicher Jahrgang, gleiches Land und gleiche
 * Position; Name, Charakter und Werte neu. So bleibt die Zahl der Top- und Mittelklassespieler gleich.
 * Immer gleich je Salz und Eintrag.
 */
export function replaceDef(salt: string, orig: LegendDef): LegendDef {
  const id = `r_${orig.id}`;
  const born = Number(orig.birth.slice(0, 4));
  const base = genDef(`${salt}|${id}`, born + 15, 999);
  const r = seededRng(`repl|${salt}|${id}`);
  const origin = ORIGINS[COUNTRY_ORIGIN[orig.country] ?? ''] ?? ORIGINS.ger;
  const nf = nameAndFace(origin, seededRng(`${id}|${salt}|name`), born, `${id}${salt}`);
  const pot = legendGamePot(orig);
  const types = TYPES[orig.pos] ?? [orig.type];
  const d: LegendDef = {
    ...base, id, firstName: nf.civil?.firstName ?? nf.firstName, lastName: nf.civil?.lastName ?? nf.lastName, nickname: nf.nickname, face: nf.face, country: orig.country,
    birth: `${born}${base.birth.slice(4)}`, pos: orig.pos, pos2: orig.pos2, foot: orig.foot,
    type: types[Math.floor(r() * types.length)], potential: orig.potential, gamePot: pot, stars: orig.stars ?? starsOf(orig),
    height: orig.height ?? base.height, maturity: orig.maturity, longevity: orig.longevity,
  };
  // Gleicher Jugendverein wie das Vorbild (Startverein oder Jugendstation der Laufbahn), damit sich die Stars
  // genauso auf Länder und Ligen verteilen; die übrige Laufbahn schreibt das Spiel neu.
  const youth = orig.club || orig.career?.find((st) => st.youth && st.club.length > 1)?.club;
  if (youth) { d.club = youth; if (orig.clubIf) d.clubIf = orig.clubIf; } else delete d.club;
  if (isCentury(orig)) d.century = true; else delete d.century;
  return d;
}
