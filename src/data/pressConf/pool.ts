// =============================================================================
// PRESSEKONFERENZ — Fragenpool (Ausbau 12/2026, Wunsch Pascal: Fragen und Antworten ×10)
// -----------------------------------------------------------------------------
// Alle Fragen liegen als JSON in data/pressConf/pool/ (englische Schlüssel, Texte
// Deutsch; Format: types.ts `PressQuestionDef`, Beschreibung docs/systems/media.md).
// Ein Datensatz kann Fragen ergänzen oder per gleicher id ersetzen (`pressQuestions`)
// und eingebaute abschalten (`removed`: `press:<id>`), Editor › Pressekonferenzen.
// =============================================================================
import type { PcQuestionT, PressQuestionDef } from '../../game/pressConf/types';
import { compileQuestion } from '../../game/pressConf/conditions';
import classicPre from './pool/classic-pre.json';
import classicPost from './pool/classic-post.json';
import classicEra from './pool/classic-era.json';
import dayForm from './pool/day-form.json';
import dayOpponent from './pool/day-opponent.json';
import daySquad from './pool/day-squad.json';
import dayClub from './pool/day-club.json';
import dayTable from './pool/day-table.json';
import dayCoach from './pool/day-coach.json';
import cupEurope from './pool/cup-europe.json';
import postWin from './pool/post-win.json';
import postLoss from './pool/post-loss.json';
import postSpecial from './pool/post-special.json';
import era1975 from './pool/era-1975.json';
import era1990 from './pool/era-1990.json';
import era2010 from './pool/era-2010.json';
import dayExtra from './pool/day-extra.json';
// Ausbau 12.12.2026 (Wunsch Pascal: „sehr ausführlich“): Epochen 1980er/2000er/ab 2027, Spielverlauf, Alltag je Medienzeit
import era1980 from './pool/era-1980.json';
import era2000 from './pool/era-2000.json';
import era2030 from './pool/era-2030.json';
import postMore from './pool/post-more.json';
import dayMore from './pool/day-more.json';

/** Eingebaute Fragen je Datei (Reihenfolge = Anzeige im Editor). */
export const BUILTIN_PRESS_FILES: Record<string, PressQuestionDef[]> = {
  'classic-pre': classicPre, 'classic-post': classicPost, 'classic-era': classicEra,
  'day-form': dayForm, 'day-opponent': dayOpponent, 'day-squad': daySquad, 'day-club': dayClub, 'day-table': dayTable, 'day-coach': dayCoach, 'day-extra': dayExtra, 'day-more': dayMore,
  'cup-europe': cupEurope, 'post-win': postWin, 'post-loss': postLoss, 'post-special': postSpecial, 'post-more': postMore,
  'era-1975': era1975, 'era-1980': era1980, 'era-1990': era1990, 'era-2000': era2000, 'era-2010': era2010, 'era-2030': era2030,
} as unknown as Record<string, PressQuestionDef[]>;

export const BUILTIN_PRESS: PressQuestionDef[] = Object.values(BUILTIN_PRESS_FILES).flat();

let own: PressQuestionDef[] = [];
let removed = new Set<string>();
let compiled: PcQuestionT[] | null = null;

/** Datensatz: eigene/geänderte Fragen (gleiche id ersetzt) und abgeschaltete eingebaute (`press:<id>`). */
export function setPressOverride(list: PressQuestionDef[] | undefined, removedKeys: string[] | undefined): void {
  own = Array.isArray(list) ? list.filter((q) => q && typeof q.id === 'string' && Array.isArray(q.ask) && Array.isArray(q.answers) && q.answers.length >= 3) : [];
  removed = new Set((removedKeys ?? []).filter((k) => k.startsWith('press:')).map((k) => k.slice(6)));
  compiled = null;
}

/** Fragen, wie sie im Spiel gelten (eingebaut + Datensatz). */
export function activePressDefs(): PressQuestionDef[] {
  const byId = new Map<string, PressQuestionDef>();
  for (const q of BUILTIN_PRESS) if (!removed.has(q.id)) byId.set(q.id, q);
  for (const q of own) byId.set(q.id, q);
  return [...byId.values()];
}

/** Laufzeit-Fragen (übersetzt, zwischengespeichert). */
export function pressPool(): PcQuestionT[] {
  return (compiled ??= activePressDefs().map(compileQuestion));
}
