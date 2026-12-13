// =============================================================================
// JUGENDSPIELER IM PROFITRAINING (Wunsch Pascal: „Ja, sie trainieren auch mit“,
// „… permanent mit der 1. Mannschaft trainieren“, „kleiner Malus, wenn zu viele“)
// -----------------------------------------------------------------------------
// Mittraining = der Jugendspieler bleibt im Jugend-Topf (g.youthPlayers +
// club.youthPlayerIds), spielt weiter in seiner Jugendmannschaft und ist bei den
// Profis NICHT spielberechtigt (kein Einsatz, nicht in der Aufstellung). Er
// trainiert nur mit – für 1/2/4 Wochen (unter dem Mindestalter von „Verfügbar
// machen“) oder dauerhaft bis auf Widerruf (Training › Trainingsplan › Jugend).
// Gespeichert im optionalen `g.youthProTraining` (ID → Beginn/Ende), nur eigener
// Verein; KI-Vereine wählen ihre Mittrainierenden jede Woche neu aus dem Spielstand
// (game/youthProTrainingAi.ts, nichts gespeichert).
//
// Wirkung:
//  • Jugendspieler: Zuschlag auf den Jugend-Akkumulator (`proTrainingGrowth`, kleiner
//    als „Verfügbar machen“ ohne Spielpraxis, engine/youthWeekly.ts `playerBonus`).
//    Die Reifegrenze (`maxRating`) bleibt – schneller hin, nicht höher hinaus.
//  • Profis: ab mehr als `PRO_TRAINING_FREE` Jugendspielern im Training (mit- und
//    abgestellt zusammen) je weiterem −`PRO_TRAINING_STEP`, höchstens −`PRO_TRAINING_CAP`
//    (`youthCrowdFactor` → blockFactorFn in trainerTeam.ts und Ursache
//    `jugend_mittraining` in devContextFor, game/staffGame.ts).
// =============================================================================
import type { Club, Player } from '../types';
import type { Game } from './state';
import { addDaysISO } from '../engine/trainingPlan';
import { makeMessage, pushMessage } from '../engine/messages';
import { calledUpYouth, youthCallMinAge } from './youthCall';
import { clubMgmt } from './clubMgmt';
import { personOf } from './person';

export interface ProTrainingEntry {
  /** Beginn (ISO). */
  since: string;
  /** Erster Tag wieder nur in der Jugend (ISO); fehlt = dauerhaft bis auf Widerruf. */
  until?: string;
}

/** Jüngste Mittrainierende (B-Jugend). */
export const PRO_TRAINING_MIN_AGE = 15;
/** So viele Jugendspieler (mit- und abgestellt) trainieren ohne Abzug mit. */
export const PRO_TRAINING_FREE = 3;
/** Abzug am Profitraining je weiterem Jugendspieler. */
export const PRO_TRAINING_STEP = 0.02;
/** Höchstabzug. */
export const PRO_TRAINING_CAP = 0.08;
/** Höchstens so viele Jugendspieler gleichzeitig im Profitraining (inkl. Abgestellter). */
export const PRO_TRAINING_MAX = 8;

export const PRO_TRAINING_WEEKS: { weeks: 1 | 2 | 4; label: string }[] = [
  { weeks: 1, label: '1 Woche' }, { weeks: 2, label: '2 Wochen' }, { weeks: 4, label: '4 Wochen' },
];

const ownClub = (g: Game) => g.clubs[g.managedClubId];

/** Eigene Jugendspieler, die gerade nur mittrainieren (im Jugend-Topf). */
export function proTrainees(g: Game): Player[] {
  const map = clubMgmt(g).youthProTraining;
  const club = ownClub(g);
  if (!map || !club) return [];
  const out: Player[] = [];
  for (const id of club.youthPlayerIds) { const p = g.youthPlayers[id]; if (p && map[id]) out.push(p); }
  return out;
}

/** Alle Jugendspieler im Profitraining des eigenen Vereins: mittrainierend + abgestellt. */
export function proTrainingCount(g: Game): { trainees: number; called: number; total: number } {
  const trainees = proTrainees(g).length;
  const called = calledUpYouth(g).length;
  return { trainees, called, total: trainees + called };
}

/** Abzug am Profitraining bei n Jugendspielern (0 … PRO_TRAINING_CAP). */
export function crowdMalus(n: number): number {
  return Math.min(PRO_TRAINING_CAP, Math.max(0, n - PRO_TRAINING_FREE) * PRO_TRAINING_STEP);
}

/** Faktor auf das Training der Profis des eigenen Vereins (1 = kein Abzug). */
export function youthCrowdFactor(g: Game): number {
  return 1 - crowdMalus(proTrainingCount(g).total);
}

/** Ende als Text: „dauerhaft“, „noch 9 Tage“. */
export function proTrainingLeft(g: Game, id: string): string {
  const e = clubMgmt(g).youthProTraining?.[id];
  if (!e) return '';
  if (!e.until) return 'dauerhaft';
  const d = Math.round((Date.parse(e.until + 'T00:00:00Z') - Date.parse(g.calendar.currentDate + 'T00:00:00Z')) / 86400000);
  return d <= 1 ? 'letzter Tag' : `noch ${d} Tage`;
}

/** Darf er (noch) in Pflichtspielen der Profis eingesetzt werden? Nur Anzeige. */
export function proTrainingEligible(g: Game, p: Player): boolean {
  return p.age >= youthCallMinAge(g.calendar.currentDate);
}

/** Grund, warum er nicht mittrainieren kann (null = möglich). */
export function proTrainingBlocker(g: Game, p: Player | undefined): string | null {
  const club = ownClub(g);
  if (!p || !club || p.clubId !== club.id || !p.isYouth) return 'Nur Spieler deiner Jugend.';
  if (clubMgmt(g).youthProTraining?.[p.id]) return null;
  if (!club.youthPlayerIds.includes(p.id) && !p.youthCall) return 'Spieler nicht in der Jugend gefunden.';
  if (p.age < PRO_TRAINING_MIN_AGE) return `Mittraining bei den Profis erst ab ${PRO_TRAINING_MIN_AGE} Jahren.`;
  if (p.injury) return 'Er ist verletzt.';
  const n = proTrainingCount(g);
  if (n.total >= PRO_TRAINING_MAX && !p.youthCall) return `Höchstens ${PRO_TRAINING_MAX} Jugendspieler gleichzeitig im Profitraining.`;
  return null;
}

/** Mittraining beginnen bzw. Dauer ändern (weeks fehlt = dauerhaft). Rückgabe: Fehlertext oder null. */
export function startProTraining(g: Game, id: string, weeks?: 1 | 2 | 4): string | null {
  const p = g.youthPlayers[id] ?? g.players[id];
  const block = proTrainingBlocker(g, p);
  if (block) return block;
  const today = g.calendar.currentDate;
  const map = (clubMgmt(g).youthProTraining ??= {});
  const until = weeks ? addDaysISO(today, weeks * 7) : undefined;
  const cur = map[id];
  map[id] = until ? { since: cur?.since ?? today, until } : { since: cur?.since ?? today };
  return null;
}

/** Mittraining beenden. */
export function endProTraining(g: Game, id: string): void {
  if (!clubMgmt(g).youthProTraining?.[id]) return;
  delete clubMgmt(g).youthProTraining[id];
  if (!Object.keys(clubMgmt(g).youthProTraining).length) delete clubMgmt(g).youthProTraining;
}

/**
 * Täglich: Ende der befristeten Mittrainings (Nachricht), Einträge ohne Spieler
 * in der eigenen Jugend entfernen (hochgezogen, verkauft, zu alt, Vereinswechsel).
 */
export function proTrainingDaily(g: Game, today: string): void {
  const map = clubMgmt(g).youthProTraining;
  if (!map) return;
  const club = ownClub(g);
  for (const [id, e] of Object.entries(map)) {
    const p = g.youthPlayers[id] ?? g.players[id];
    const mine = !!p && !!club && p.clubId === club.id && p.isYouth && (club.youthPlayerIds.includes(id) || !!p.youthCall);
    if (!mine) { delete map[id]; continue; }
    if (e.until && today >= e.until) {
      delete map[id];
      pushMessage(personOf(g).messages, makeMessage({
        date: today, category: 'training', from: 'Leiter Jugendakademie', relatedId: id,
        subject: `${p!.fullName} wieder im Jugendtraining`,
        shortText: 'Die vereinbarte Zeit im Profitraining ist um.',
        bodyText: `${p!.fullName} (${p!.age} Jahre) trainiert wieder nur mit seiner Jugendmannschaft. `
          + 'Du kannst ihn jederzeit per Rechtsklick oder unter Training › Trainingsplan › Jugendspieler wieder mittrainieren lassen.',
      }));
    }
  }
  if (!Object.keys(map).length) delete clubMgmt(g).youthProTraining;
}

/** Stärke der Profis (Ø der besten 16) als Bezug für den Lernreiz. */
export function proSquadLevel(g: Game, club: Club): number {
  const top = club.playerIds.map((id) => g.players[id]).filter((p): p is Player => !!p && !p.youthCall)
    .map((p) => p.overall).sort((a, b) => b - a).slice(0, 16);
  return top.length ? top.reduce((s, v) => s + v, 0) / top.length : 60;
}

/**
 * Zuschlag auf das Jugendwachstum (Anteil) fürs reine Mittrainieren – für alle gleich
 * (Wunsch Pascal 13.12.2026: „Alle sollen profitieren“, kein Vorteil mehr für Talente
 * nahe am Kader). Rund 70 % des Trainingsreizes von „Verfügbar machen“, ohne Spielpraxis.
 * `squadAvg` bleibt nur der Schnittstelle wegen.
 */
export const PRO_TRAINING_GROWTH = 0.14;
export function proTrainingGrowth(p: Player, _squadAvg?: number): number {
  return p.injury ? 0 : PRO_TRAINING_GROWTH;
}

/** Abzug am Profitraining als Wort (Wunsch Pascal: Wort statt Zahl; ab dem 4. „Minimal“). */
export function crowdMalusWord(m: number): string {
  if (m <= 0) return 'Keiner';
  if (m <= PRO_TRAINING_STEP + 1e-9) return 'Minimal';
  if (m <= PRO_TRAINING_STEP * 2 + 1e-9) return 'Gering';
  if (m < PRO_TRAINING_CAP - 1e-9) return 'Spürbar';
  return 'Deutlich';
}

/** Zuschläge je Spieler für die Jugendentwicklung des eigenen Vereins (Sonntag, day.ts). */
export function ownProTrainingBonus(g: Game): ((p: Player) => number) | undefined {
  const club = ownClub(g);
  const map = clubMgmt(g).youthProTraining;
  if (!club || !map || !Object.keys(map).length) return undefined;
  const avg = proSquadLevel(g, club);
  return (p) => (map[p.id] ? proTrainingGrowth(p, avg) : 0);
}
