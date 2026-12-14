// =============================================================================
// Zurufe von der Seitenlinie (nur Textmodus, nur menschlich gecoachte Teams –
// die KI ruft nichts, ihre Balance bleibt unverändert).
// Regeln (Wunsch Pascal 6.12.2026): 12 Zurufe, je Halbzeit 3, keine Pause – ein
// neuer Zuruf ersetzt den laufenden. Wirkung klein (kluger Einsatz ≈ +1–2 Punkte
// je Saison), Nachteile spürbar (Kraft, Konter, Karten), Wiederholung schwächer.
// Eine Stelle für Dauer, Kontingent, Wiederholungsregel und Wirkung: Engine
// (`tacticMods` in team.ts), Textmodus (Seitenlinie/Stage) und Wiki
// (data/wikiSideline.ts) lesen alles von hier. Messung: scripts/shoutbench.mjs.
// =============================================================================
import type { MatchSim } from './sim';
import type { TeamState } from './state';
import type { TacticMods } from './team';
import type { ShoutId, Side } from './types';

import { decSep } from '../../i18n';
/** So viele Minuten wirkt ein Zuruf (Nachspielzeit zählt nicht mit). */
export const SHOUT_MINUTES = 15;
/** So viele Zurufe je Halbzeit (Verlängerung zählt als eine Halbzeit). */
export const SHOUTS_PER_HALF = 3;
/** Jede Wiederholung desselben Zurufs unter den letzten drei kostet so viel Wirkung. */
export const SHOUT_REPEAT_MALUS = 0.35;
export const SHOUT_REPEAT_WINDOW = 3;
/** Untergrenze der Wirkung (Anteil der normalen Stärke). */
export const SHOUT_MIN_POWER = 0.2;
/** Zufall je Zuruf: 0,85–1,15. */
export const SHOUT_LUCK = 0.3;
/** „Alles nach vorn!“ erst ab dieser Minute (und nur bei Rückstand). */
export const SHOUT_LATE_MINUTE = 75;

/** Zurufe mit Knopftext, Plus und Minus (Stichworte, müssen ganz in die Zeile passen – Wunsch Pascal 7.12.2026). */
export const SHOUT_LIST: [ShoutId, string, string, string][] = [
  ['druck', 'Mehr Druck!', 'Angriff', 'Abwehr, Kraft'],
  ['ruhe', 'Ruhe reinbringen', 'Kontrolle', 'weniger Angriffe'],
  ['kompakt', 'Kompakt stehen', 'Abwehr', 'Angriff'],
  ['fluegel', 'Über die Flügel', 'Flanken', 'Kontrolle'],
  ['konzentration', 'Konzentration!', 'weniger Fehler', 'Tempo'],
  ['zweikampf', 'Zweikämpfe annehmen', 'Zweikämpfe', 'Karten, Kraft'],
  ['pressen', 'Früh stören!', 'Ballgewinne', 'Konteranfälligkeit, Kraft'],
  ['tempo', 'Tempo machen!', 'mehr Angriffe', 'Fehler, Kraft'],
  ['zeit', 'Zeit von der Uhr nehmen', 'Kontrolle', 'Angriffe, Gelb'],
  ['ruhig', 'Ruhig bleiben!', 'weniger Karten', 'Zweikämpfe'],
  ['kopfhoch', 'Kopf hoch!', 'alles etwas', 'nur bei Rückstand'],
  ['allesvorn', 'Alles nach vorn!', 'Angriff stark', 'Abwehr, Kraft'],
];
export const shoutLabel = (id: ShoutId): string => SHOUT_LIST.find(([x]) => x === id)?.[1] ?? id;

/**
 * Wirkung bei voller Stärke: Wert c → Faktor (1 + c × Stärke) auf den Mannschaftswert (nie unter 0,1).
 * Gemessen mit scripts/shoutbench.mjs (je 3000 Spiele 1978/1995/2020): klug eingesetzt +0,04…+0,07 Punkte
 * je Spiel, immer derselbe Zuruf oder Zufall −0,04…−0,16 (Kraft, Konter, Karten).
 */
export const SHOUT_FX: Record<ShoutId, [keyof TacticMods, number][]> = {
  druck: [['att', 0.3], ['rate', 0.45], ['def', -0.1], ['exposed', 0.375], ['drain', 1.2]],
  ruhe: [['ctrl', 0.25], ['errors', -0.75], ['rate', -0.375], ['att', -0.075]],
  kompakt: [['def', 0.225], ['exposed', -0.5], ['att', -0.2], ['rate', -0.2]],
  fluegel: [['cross', 1.5], ['att', 0.075], ['ctrl', -0.1]],
  konzentration: [['errors', -1.125], ['cards', -1], ['def', 0.075], ['rate', -0.125]],
  zweikampf: [['duel', 0.3], ['def', 0.1], ['foul', 1.25], ['cards', 0.875], ['injury', 0.5], ['drain', 0.36]],
  pressen: [['ctrl', 0.175], ['def', 0.075], ['exposed', 0.5], ['foul', 0.375], ['drain', 0.96]],
  tempo: [['rate', 0.375], ['att', 0.1], ['errors', 0.625], ['drain', 0.48]],
  zeit: [['rate', -0.75], ['ctrl', 0.2], ['att', -0.25], ['cards', 0.75]],
  ruhig: [['foul', -0.875], ['cards', -1.25], ['duel', -0.15]],
  kopfhoch: [['att', 0.125], ['def', 0.125], ['ctrl', 0.125], ['errors', -0.375]],
  allesvorn: [['att', 0.5], ['rate', 0.75], ['def', -0.3], ['exposed', 1], ['drain', 0.72]],
};
/** Faktor eines Zuruf-Werts bei Stärke p (nie unter 0,1). */
export const shoutFactor = (c: number, p: number): number => Math.max(0.1, 1 + c * p);

/** Halbzeit für das Kontingent: 1, 2 (ab der Pause), 3 = Verlängerung. */
export function shoutHalf(sim: MatchSim): number {
  if (sim.phase === 'halftime') return 2;
  if (sim.phase === 'et_break' || sim.phase === 'et_half' || sim.period >= 3) return 3;
  return sim.period;
}
/** Noch übrige Zurufe in dieser Halbzeit. */
export function shoutsLeft(sim: MatchSim, side: Side): number {
  const t = sim.team(side);
  return t.shoutHalf === shoutHalf(sim) ? Math.max(0, SHOUTS_PER_HALF - t.shoutsUsed) : SHOUTS_PER_HALF;
}

/** Wie oft dieser Zuruf unter den letzten drei schon vorkam. */
export const shoutRepeats = (t: TeamState, id: ShoutId): number =>
  t.shoutHistory.slice(-SHOUT_REPEAT_WINDOW).filter((s) => s === id).length;

/** Anteil der Wirkung nach Wiederholungen (vor Kapitän und Zufall): 1, 0,65, 0,3, 0,2. */
export const repeatFactor = (repeats: number): number => Math.max(SHOUT_MIN_POWER, 1 - repeats * SHOUT_REPEAT_MALUS);

/** Führungsstärke des Kapitäns auf dem Platz (ohne Kapitän 55). */
export function captainLead(t: TeamState): number {
  const cap = t.players.find((m) => m.id === t.captainId && m.onPitch);
  return cap ? cap.p.attributes.leadership : 55;
}
/** Kapitänsfaktor: Führung 50 = 1,0; 25 = 0,9; 75 = 1,1. */
export const leadFactor = (lead: number): number => 0.8 + lead / 250;

/** Warum ein Zuruf gerade nicht geht (null = er geht). */
export type ShoutBlock = 'phase' | 'quota' | 'lead' | 'behind' | 'late' | 'active';
export const SHOUT_BLOCK_TEXT: Record<ShoutBlock, string> = {
  phase: 'nicht jetzt', quota: 'keine Rufe mehr', lead: 'nur bei Führung', behind: 'nur bei Rückstand',
  late: `ab ${SHOUT_LATE_MINUTE}. bei Rückstand`, active: 'läuft schon',
};

/** Prüft Spielphase, Kontingent und Lage (Führung/Rückstand nach Gesamtstand). */
export function shoutBlock(sim: MatchSim, side: Side, id: ShoutId): ShoutBlock | null {
  const t = sim.team(side);
  if (sim.phase !== 'play' && sim.phase !== 'halftime' && sim.phase !== 'et_break' && sim.phase !== 'et_half') return 'phase';
  if (t.shout === id && sim.minute < t.shoutUntil) return 'active';
  if (shoutsLeft(sim, side) <= 0) return 'quota';
  const d = sim.effDiff(side);
  if (id === 'zeit' && !(d > 0)) return 'lead';
  if (id === 'kopfhoch' && !(d < 0)) return 'behind';
  if (id === 'allesvorn' && (!(d < 0) || sim.minute < SHOUT_LATE_MINUTE)) return 'late';
  return null;
}

/** Zuruf geben; ersetzt einen laufenden. false, wenn er gerade nicht geht (`shoutBlock`). */
export function giveShout(sim: MatchSim, side: Side, id: ShoutId): boolean {
  if (shoutBlock(sim, side, id)) return false;
  const t = sim.team(side);
  const half = shoutHalf(sim);
  if (t.shoutHalf !== half) { t.shoutHalf = half; t.shoutsUsed = 0; }
  t.shoutsUsed++;
  const repeats = shoutRepeats(t, id);
  t.shoutPower = Math.max(SHOUT_MIN_POWER, repeatFactor(repeats) * leadFactor(captainLead(t)) * (1 - SHOUT_LUCK / 2 + sim.rng() * SHOUT_LUCK));
  t.shout = id;
  t.shoutUntil = sim.minute + SHOUT_MINUTES;
  t.shoutHistory.push(id);
  t.dirty = true;
  sim.emit('shout', { side, value: id, detail: repeats >= 2 ? 'stumpf' : t.shoutPower > 1 ? 'zuendet' : undefined });
  return true;
}

export interface ShoutStatus {
  /** Wirkender Zuruf oder null. */
  active: ShoutId | null;
  /** Restminuten des wirkenden Zurufs. */
  left: number;
  /** Letzte Minute mit Wirkung + 1 (Zuruf endet zu Beginn dieser Minute). */
  until: number;
  /** Übrige Zurufe in dieser Halbzeit. */
  remaining: number;
  /** Wirkung des aktiven Zurufs (1 = normal). */
  power: number;
}

export function shoutStatus(sim: MatchSim, side: Side): ShoutStatus {
  const t = sim.team(side);
  const active = t.shout && sim.minute < t.shoutUntil ? t.shout : null;
  return {
    active, left: active ? t.shoutUntil - sim.minute : 0, until: t.shoutUntil,
    remaining: shoutsLeft(sim, side), power: active ? t.shoutPower : 0,
  };
}

/** Zustand eines Zurufs für das Statusfeld: blau wählbar, grün aktiv, rot gesperrt, rosa wählbar mit Abschlag. */
export type ShoutState = 'ready' | 'active' | 'blocked' | 'weak';
export interface ShoutOption { id: ShoutId; state: ShoutState; block: ShoutBlock | null; left: number; factor: number }
export function shoutOption(sim: MatchSim, side: Side, id: ShoutId): ShoutOption {
  const t = sim.team(side);
  const block = shoutBlock(sim, side, id);
  const factor = repeatFactor(shoutRepeats(t, id));
  if (block === 'active') return { id, state: 'active', block, left: t.shoutUntil - sim.minute, factor };
  if (block) return { id, state: 'blocked', block, left: 0, factor };
  return { id, state: factor < 1 ? 'weak' : 'ready', block: null, left: 0, factor };
}

/** Mannschaftswerte in Worten (Wiki, Tooltips). */
export const FX_LABEL: Partial<Record<keyof TacticMods, string>> = {
  att: 'Angriffsstärke', def: 'Abwehrstärke', ctrl: 'Spielkontrolle', rate: 'Zahl der Angriffe', foul: 'Fouls',
  drain: 'Energieverbrauch', cross: 'Flankenspiel', exposed: 'Konteranfälligkeit', counter: 'Konterstärke',
  errors: 'Fehler', cards: 'Kartenrisiko', duel: 'Zweikampfstärke', injury: 'Verletzungsrisiko',
};

/** „+7 %“, „−3,5 %“ (Anteil → Prozent mit deutschem Komma). */
export function pctText(v: number, sep: string = decSep()): string {
  const p = Math.round(v * 1000) / 10;
  return `${p > 0 ? '+' : p < 0 ? '−' : '±'}${String(Math.abs(p)).replace('.', sep)} %`;
}

/** Wirkung eines Zurufs bei voller Stärke in Worten, z. B. „Angriffsstärke +30 %, …“ (Faktor nie unter 0,1).
 *  `sep` fest ',' für deutsche Quelltexte (Wiki-Schlüssel), sonst Trennzeichen der Sprache. */
export const shoutFxText = (id: ShoutId, sep?: string): string =>
  SHOUT_FX[id].map(([k, c]) => `${FX_LABEL[k] ?? k} ${pctText(shoutFactor(c, 1) - 1, sep)}`).join(', ');
