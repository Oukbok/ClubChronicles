// =============================================================================
// Charakter und Einstellung eines Spielers – Anzeige-Daten (reine Funktionen).
// =============================================================================
// Wunsch Pascal: Professionalität, Ehrgeiz, Anpassungsfähigkeit, Konstanz und
// Nervenstärke sind NICHT mehr verdeckt. Wie genau du sie siehst, hängt allein
// vom vorhandenen Kenntnisstand ab – nichts wird zusätzlich gespeichert:
//   - eigener Spieler (auch verliehen) und eigene Jugend: genau;
//   - fremder Spieler: Bekanntheit wie die Spalte „Kenntnis“ im Transfermarkt
//     (game/playerPool.ts `knowledge`):
//       k ≥ EXACT_FROM  → genau (eine Stufe),
//       k ≥ ROUGH_FROM  → grobe Einschätzung (zwei benachbarte Stufen, die wahre
//                          Stufe liegt immer darin; welche Nachbarstufe, ist fest je
//                          Spieler und Wert),
//       sonst           → unbekannt (level = null).
// Werte 1–100 in `Player.development`; Stufen 1–5 über `levelOf`
// (data/characterWords.ts). Fehlende Werte alter Spielstände setzt
// game/loadMigrations.ts beim Laden fest (`fillCharacter`) – hier nur derselbe
// Ersatz als Sicherheitsnetz.
//
// API für weitere Oberflächen (z. B. Spielerinfo-Box im Transfermarkt):
//   characterOf(g, playerId)        → CharacterEntry[] (fünf Einträge, feste Reihenfolge)
//   characterViewOf(g, player)      → { entries, accuracy, source, knowledge }
// =============================================================================
import { isGerman, t, tr } from '../i18n';
import type { Player } from '../types';
import type { Game } from './state';
import { hash01 } from '../engine/transferMarket';
import { BIG_MATCH_FALLBACK, CONSISTENCY_FALLBACK } from '../engine/development';
import {
  CHARACTER_INFO, CHARACTER_KEYS, CHARACTER_LABEL, LEVEL_WORDS, levelOf, type CharacterKey,
} from '../data/characterWords';
import { KNOW, knowledgeOf } from './knowledge';
import { worldPreviewPlayer } from './worldPool';

export type { CharacterKey };
export type CharacterLevel = 1 | 2 | 3 | 4 | 5;

/** Ab dieser Bekanntheit grobe Einschätzung (= „bekannt“ in `knowWord`). */
export const ROUGH_FROM = KNOW.rough;
/** Ab dieser Bekanntheit genau (= „genau bekannt“ in `knowWord`). */
export const EXACT_FROM = KNOW.exact;

export interface CharacterEntry {
  /** Feld in `Player.development`. */
  key: CharacterKey;
  /** Beschriftung, z. B. „Nervenstärke“. */
  label: string;
  /** Stufe 1–5 (bei grober Einschätzung die untere); `null` = unbekannt. */
  level: CharacterLevel | null;
  /** Nur bei grober Einschätzung: obere Stufe (= level + 1). */
  levelHi?: CharacterLevel;
  /** In Worten: „hoch“, „mittel bis hoch“ oder „unbekannt“. */
  word: string;
  /** Ein Satz: wofür der Wert im Spiel verwendet wird (Tooltip). */
  info: string;
}

export type CharacterAccuracy = 'genau' | 'grob' | 'unbekannt';

export interface CharacterView {
  entries: CharacterEntry[];
  accuracy: CharacterAccuracy;
  /** Wer urteilt: eigenes Trainerteam oder Scouts. */
  source: 'Trainerteam' | 'Scouts';
  /** Bekanntheit 0–1 (1 = eigener Spieler). */
  knowledge: number;
}

/** Wahrer Wert 1–100 (Ersatz wie engine/development.ts `fillCharacter`). */
export function characterValue(p: Player, key: CharacterKey): number {
  const d = p.development;
  const v = d?.[key];
  if (typeof v === 'number') return v;
  if (key === 'consistency') return CONSISTENCY_FALLBACK;
  if (key === 'bigMatchTemperament') return BIG_MATCH_FALLBACK;
  return 50;
}

/** Gehört der Spieler (noch) zu deinem Verein? Verliehene Spieler zählen mit. */
export function isOwnPlayer(g: Game, p: Player): boolean {
  return p.clubId === g.managedClubId || p.loan?.fromClubId === g.managedClubId;
}

/** Bekanntheit 0–1 aus Sicht deines Vereins – dieselbe Zahl wie die Spalte „Kenntnis“ (game/knowledge.ts). */
export function characterKnowledge(g: Game, p: Player): number {
  if (isOwnPlayer(g, p)) return 1;
  return knowledgeOf(g, p);
}

function accuracyOf(k: number): CharacterAccuracy {
  return k >= EXACT_FROM ? 'genau' : k >= ROUGH_FROM ? 'grob' : 'unbekannt';
}

/** Ein Eintrag bei gegebener Genauigkeit. */
export function characterEntry(p: Player, key: CharacterKey, accuracy: CharacterAccuracy): CharacterEntry {
  const base = { key, label: CHARACTER_LABEL[key], info: CHARACTER_INFO[key] };
  if (accuracy === 'unbekannt') return { ...base, level: null, word: 'unbekannt' };
  const lv = levelOf(characterValue(p, key));
  if (accuracy === 'genau') return { ...base, level: lv, word: LEVEL_WORDS[lv - 1] };
  // Grob: zwei benachbarte Stufen, die wahre liegt darin (Richtung fest je Spieler und Wert).
  const up = lv === 1 || (lv < 5 && hash01(`${p.id}|char|${key}`) < 0.5);
  const lo = (up ? lv : lv - 1) as CharacterLevel;
  const hi = (lo + 1) as CharacterLevel;
  return { ...base, level: lo, levelHi: hi, word: isGerman() ? `${LEVEL_WORDS[lo - 1]} bis ${LEVEL_WORDS[hi - 1]}` : t('{0} bis {1}', tr(LEVEL_WORDS[lo - 1]), tr(LEVEL_WORDS[hi - 1]).toLowerCase()) };
}

/** Alle fünf Werte eines Spielers aus Sicht deines Vereins (ohne Spielstand: unbekannt). */
export function characterViewOf(g: Game | undefined, p: Player): CharacterView {
  const own = !!g && isOwnPlayer(g, p);
  const k = !g ? 0 : characterKnowledge(g, p);
  const accuracy = accuracyOf(k);
  return {
    entries: CHARACTER_KEYS.map((key) => characterEntry(p, key, accuracy)),
    accuracy, source: own ? 'Trainerteam' : 'Scouts', knowledge: k,
  };
}

/**
 * Charakterwerte eines Spielers nach ID (volle Spieler, Jugend, Weltspieler).
 * Unbekannte ID → leere Liste.
 */
export function characterOf(g: Game, playerId: string): CharacterEntry[] {
  const p = g.players[playerId] ?? g.youthPlayers?.[playerId] ?? worldPreviewPlayer(g, playerId);
  return p ? characterViewOf(g, p).entries : [];
}
