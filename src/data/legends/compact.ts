// =============================================================================
// Kurzform für Starspieler der Jahrgangslisten (list5.ts …, Wunsch Pascal 11/2026: ~10 bekannte
// Spieler je Geburtsjahrgang). Statt sieben Charakter- und sechs Persönlichkeitswerten trägt ein
// Eintrag Sterne und ein paar Merkmal-Buchstaben; die Zahlen entstehen fest aus der Kennung
// (gleich in jedem Spielstand), die Buchstaben verschieben sie wie bei der echten Karriere:
//   e früh fertig · l Spätentwickler · L lange Karriere · k früher Abbau
//   i verletzungsanfällig · r robust · p sehr professionell · u Lebemann (wenig professionell)
//   n nervenstark · c sehr konstant · v launisch · t treu/heimatverbunden · w Wandervogel
//   g geldorientiert · s Rampenlicht · a sehr ehrgeizig · f Familienmensch
// Gesicht (`face`, optional): sonst typisch fürs Land (types.ts `COUNTRY_FACE`).
// Potenzial: fest gewählt in der Bezugsspanne der Sterne (types.ts `STAR_REF`, alte Skala – Spielwert
// `legendGamePot` legt ihn verhältnisgleich in die Spanne `STAR_POT`).
// =============================================================================
import { intern } from './intern';
import type { Position } from '../../types';
import { gameToDataPot, starRefRange, type LegendDef, type LegendType } from './types';

function hashOf(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function rngOf(key: string): () => number {
  let a = hashOf(key) || 1;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** Kompakter Eintrag: Sterne + Merkmale (siehe Kopf). `pos2` mit Leerzeichen getrennt. */
export function S(
  id: string, firstName: string, lastName: string, birth: string, country: string, pos: Position, pos2: string,
  foot: 'R' | 'L' | 'B', type: LegendType, stars: number, height: number, traits = '', face?: string,
): LegendDef {
  const r = rngOf(`legend|${id}`);
  const roll = (lo: number, hi: number) => Math.round(lo + r() * (hi - lo));
  const has = (c: string) => traits.includes(c);
  // 5 Sterne wie bis 11/2026 mit fünf Stufen gewürfelt (gleiche Zahlen wie bisher; 97 ergibt wie 96 das Höchste).
  const [lo, hi] = stars >= 5 ? [93, 97] : starRefRange(stars);
  const gp = lo + Math.floor(r() * (hi - lo + 1));
  const century = stars >= 5;
  const h = {
    consistency: roll(70, 86), nerves: roll(70, 88), injury: roll(18, 38), tempo: roll(64, 86),
    professionalism: roll(66, 86), ambition: roll(72, 90), adaptability: roll(56, 84),
  };
  const pe = { loyalitaet: roll(35, 75), geld: roll(35, 70), heimat: roll(35, 75), abenteuer: roll(30, 70), rampenlicht: roll(35, 75), familie: roll(40, 75) };
  let maturity = (r() - 0.5) * 0.4, longevity = (r() - 0.5) * 0.4;
  if (has('e')) { maturity += 0.6; h.tempo += 8; }
  if (has('l')) { maturity -= 0.6; h.tempo -= 6; }
  if (has('L')) longevity += 0.6;
  if (has('k')) longevity -= 0.6;
  if (has('i')) h.injury += 35;
  if (has('r')) h.injury -= 12;
  if (has('p')) { h.professionalism += 12; h.consistency += 4; }
  if (has('u')) { h.professionalism -= 28; h.consistency -= 6; }
  if (has('n')) h.nerves += 10;
  if (has('c')) h.consistency += 10;
  if (has('v')) h.consistency -= 16;
  if (has('t')) { pe.loyalitaet += 25; pe.heimat += 22; pe.abenteuer -= 15; }
  if (has('w')) { pe.loyalitaet -= 18; pe.abenteuer += 25; h.adaptability += 8; }
  if (has('g')) pe.geld += 25;
  if (has('s')) pe.rampenlicht += 25;
  if (has('a')) h.ambition += 8;
  if (has('f')) pe.familie += 20;
  const k = (v: number) => clamp(Math.round(v), 3, 97);
  const d: LegendDef = {
    id, firstName, lastName, birth, country, pos, foot: foot === 'L' ? 'left' : foot === 'B' ? 'both' : 'right', type,
    potential: gameToDataPot(gp - (century ? 1 : 0)), stars, height,
    maturity: Math.round(clamp(maturity, -1, 1) * 100) / 100, longevity: Math.round(clamp(longevity, -1, 1) * 100) / 100,
    hidden: { consistency: k(h.consistency), nerves: k(h.nerves), injury: k(h.injury), tempo: k(h.tempo), professionalism: k(h.professionalism), ambition: k(h.ambition), adaptability: k(h.adaptability) },
    persona: { loyalitaet: k(pe.loyalitaet), geld: k(pe.geld), heimat: k(pe.heimat), abenteuer: k(pe.abenteuer), rampenlicht: k(pe.rampenlicht), familie: k(pe.familie) },
  };
  const p2 = pos2.split(/\s+/).filter(Boolean).map(intern) as Position[];
  if (p2.length) d.pos2 = p2;
  if (face) d.face = face;
  return d;
}
