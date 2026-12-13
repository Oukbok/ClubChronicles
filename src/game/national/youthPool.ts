// =============================================================================
// JUGEND- UND OLYMPIATEAMS (Wunsch Pascal 12/2026: weitere Länderturniere „mit
// Jugendturnieren“). Aufgebot nach Altersgrenze des Turniers (data/moreCups.ts
// `age`/`over`): echte Spieler der Spielwelt (volle Spieler, Weltspieler, auch
// Weltjugend unter 17) des Jahrgangs, dazu – falls zu wenige – erzeugte Spieler der
// heimischen Liga (fest je Nation/Jahrgang wie game/national/fill.ts, ID `nf~…~y…`).
// Stärke: A-Team-Stärke minus Abschlag je Altersklasse plus feste Note je Nation und
// Ausgabe (Jugendteams folgen nicht genau der A-Rangfolge). Olympia bis 1988 mit
// A-Teams, aber Staatsamateure des Ostblocks vorn, Profis des Westens nicht dabei.
// Keine Abstellung, keine A-Länderspiele, keine Weltrangliste.
// =============================================================================
import type { Position } from '../../types';
import type { Game } from '../state';
import { NATION_BY_CODE, baseStrength, confOf, type TournamentDef } from '../../data/nationalTeams';
import { WP_FIELD as W } from '../worldPool';
import { hashStr } from '../../engine/leagues';
import { allStrengths, candidatesByNation, nationFor, pickSquad, type Cand } from './pool';
import { HOME_LEAGUE, fillName } from './fill';

const yearOf = (iso: string) => parseInt(iso.slice(0, 4), 10);
const h01 = (s: string) => (hashStr(s) % 100000) / 100000;

/** Abschlag zur A-Nationalmannschaft je Altersgrenze. */
const dropFor = (age: number) => (age <= 17 ? 9 : age <= 20 ? 7 : age <= 22 ? 5 : 4);
/** Ostblock mit Staatsamateuren (Olympia bis 1988). */
const STATE_AMATEURS = new Set(['URS', 'GDR', 'POL', 'TCH', 'HUN', 'YUG', 'BUL', 'ROU']);

/** Aufgebotsgröße eines Jugend-/Olympiaturniers. */
export const ageSquadSize = (def: TournamentDef) => (def.kind === 'U21' ? 23 : 18);

/** Stärke aller Nationen für ein Jugend-/Olympiaturnier. */
export function ageStrengths(g: Game, date: string, def: TournamentDef): Map<string, number> {
  const senior = allStrengths(g, date);
  const out = new Map<string, number>();
  for (const [nat, s] of senior) {
    const note = (h01(`${def.kind}|${def.year}|${nat}|jg`) - 0.5) * 6;
    if (!def.age) {
      // Olympia mit A-Teams (bis 1988): Profis aus Westeuropa und Südamerika fehlen.
      const conf = NATION_BY_CODE[nat] ? confOf(NATION_BY_CODE[nat], def.year) : null;
      const adj = STATE_AMATEURS.has(nat) ? 4 : conf === 'UEFA' || conf === 'CONMEBOL' ? (def.year <= 1980 ? -9 : -5) : -2;
      out.set(nat, Math.round((s + adj + note / 2) * 10) / 10);
    } else out.set(nat, Math.round((s - dropFor(def.age) + note) * 10) / 10);
  }
  return out;
}

/** Erzeugte Jugendspieler einer Nation (drei je Jahrgang). */
function youthFill(nat: string, year: number, minAge: number, maxAge: number): Cand[] {
  const def = NATION_BY_CODE[nat];
  const base = def ? baseStrength(def, year) : 55;
  const out: Cand[] = [];
  const FIELD: Position[] = ['IV', 'IV', 'RV', 'LV', 'DM', 'ZM', 'ZM', 'OM', 'RM', 'LM', 'RA', 'LA', 'MS', 'MS'];
  for (let age = minAge; age <= maxAge; age++) {
    const born = year - age;
    for (let k = 0; k < 4; k++) {
      const id = `nf~${nat}~${born}~y${k}`;
      const pos: Position = k === 0 && (born % 2 === 0) ? 'TW' : FIELD[hashStr(`${id}|p`) % FIELD.length];
      const peak = base - 7.5 + h01(`${id}|s`) * 8;
      const ov = Math.max(20, Math.round(peak - (24 - age) * 1.6));
      out.push({ id, name: '', nat, pos, ov, age, clubId: HOME_LEAGUE, full: false, fill: true });
    }
  }
  return out;
}

/** Aufgebot nach Altersgrenze (Olympia ab 1996 mit `over` älteren Spielern). */
export function pickAgeSquad(g: Game, nat: string, date: string, def: TournamentDef, exclude?: (c: Cand) => boolean): Cand[] {
  const size = ageSquadSize(def);
  if (!def.age) return pickSquad(g, nat, date, size, exclude);
  const year = yearOf(date);
  const limit = def.age;
  const minAge = Math.max(15, limit - 4);
  const all = (candidatesByNation(g, date).get(nat) ?? []).filter((c) => !exclude?.(c));
  const young: Cand[] = all.filter((c) => c.age <= limit && !c.fill);
  // Unter 17: volle Spieler und Weltjugend (candidatesByNation beginnt erst mit 17).
  if (minAge < 17) {
    for (const p of Object.values(g.players)) {
      if (!p.clubId || p.age < minAge || p.age >= 17 || nationFor(p.nationality, year) !== nat) continue;
      young.push({ id: p.id, name: p.fullName, nat, pos: p.naturalPosition, ov: p.overall, age: p.age, clubId: p.clubId, full: true });
    }
    for (const w of g.worldPool?.p ?? []) {
      const age = year - w[W.born];
      if (age < minAge || age >= 17 || nationFor(w[W.nat], year) !== nat) continue;
      young.push({ id: w[W.id], name: `${w[W.first]} ${w[W.last]}`.trim(), nat, pos: w[W.pos], ov: w[W.ov], age, clubId: w[W.club], full: false });
    }
  }
  const gkN = young.filter((c) => c.pos === 'TW').length;
  if (young.length < size + 4 || gkN < 2) {
    const fill = youthFill(nat, year, minAge, limit).sort((a, b) => b.ov - a.ov);
    const gks = fill.filter((c) => c.pos === 'TW').slice(0, Math.max(0, 3 - gkN));
    const field = fill.filter((c) => c.pos !== 'TW').slice(0, Math.max(0, size + 4 - young.length - gks.length));
    young.push(...gks, ...field);
  }
  const older = (def.over ?? 0) > 0 ? all.filter((c) => c.age > limit).slice(0, def.over) : [];
  const sorted = young.sort((a, b) => b.ov - a.ov);
  const gk = sorted.filter((c) => c.pos === 'TW').slice(0, 2);
  const field = sorted.filter((c) => c.pos !== 'TW').slice(0, size - gk.length - older.length);
  return [...gk, ...older, ...field].map((c) => (c.name ? c : { ...c, name: fillName(nat, c.id) }));
}
