// =============================================================================
// DATEN JE MENSCHLICHEM MANAGER (Projektregel 12/2026, Vorbereitung Mehrspieler):
// Neue Systeme legen alles, was dem Menschen gehört (Sammlungen, Vermächtnis …),
// gebündelt unter `game.humans[<id>]` ab statt lose im Spielstand. Heute gibt es
// genau einen Menschen (`HUMAN_ID`). Optionales Feld, alte Spielstände brauchen nichts.
// =============================================================================
import type { Game, PersonFields } from './state';

/** Kennung des (heute einzigen) menschlichen Managers. */
export const HUMAN_ID = 'h1';

/** Bündel eines Menschen: persönliche Spielstand-Felder (`PersonFields`, Zugriff `personOf(g)`) und Sammlungen. */
export interface HumanBundle extends Partial<PersonFields> {
  /**
   * Verein dieses Menschen (Mehrspieler, docs/systems/multiplayer.md). Nur für Menschen gesetzt, die gerade nicht
   * am Zug sind; der Verein des Menschen am Zug steht in `g.managedClubId` (`switchActiveHuman` tauscht).
   */
  clubId?: string;
  /** Vermächtnis: Amtszeiten der Generationen (game/legacy/generations.ts). */
  legacy?: import('./legacy/generations').LegacyState;
  /**
   * Grundidee der Taktik (components/tactics/tacticBase.ts): beim „Neue Taktik erstellen“ oder Laden gesetzt.
   * Im Alltag weichen die Anweisungen höchstens eine Stufe davon ab. Fehlt sie, ist alles frei (alte Stände).
   */
  tacticBase?: TacticBase;
  /** Häufigkeit der Pressekonferenzen/Interviews (game/pressConf/freq.ts). Fehlt = „occasional“ (alte Stände). */
  pressFreq?: 'off' | 'occasional' | 'frequent';
  /** Sommertourneen und Weihnachtsfeiern (game/clubTrips.ts), höchstens 60 Einträge. */
  trips?: import('./clubTrips').TripLog[];
  /** Manager-Fähigkeiten: Stufen 1–10, Punktekonto, XP, Meilensteine (game/managerSkills/state.ts). */
  skills?: import('./managerSkills/state').MgrSkillState;
  /** Aufgaben, die der Stab übernimmt (game/delegation.ts). Fehlt = alles selbst (alte Stände). */
  delegate?: Partial<Record<import('./delegation').DelegTask, import('./delegation').DelegMode>>;
  /**
   * Startphase Sponsoring (game/sponsorStart.ts): Bis `until` darf der Mensch alle vom Vorgänger übernommenen
   * Sponsorverträge des Vereins `clubId` neu verhandeln oder ohne Ablöse auflösen. Fehlt = keine Startphase.
   */
  sponsorStart?: { clubId: string; until: string };
  /**
   * Sponsor-Ereignisse (game/sponsorEvents.ts): offene/erledigte Ereignisse des eigenen Vereins, Ruf bei Sponsoren,
   * Einmal-je-Saison-Merker. Fehlt = noch keine (alte Stände).
   */
  sponsorEvents?: import('./sponsorEvents').SponsorEventState;
  /**
   * Voll bekannte Spieler (game/potentialKnowledge.ts): Spieler-ID → Verein, bei dem der Mensch ihn voll kennt.
   * Kader beim Spielstart (als kenne man den Verein schon länger) und jeder Neuzugang (vorher gescoutet).
   * Gilt nur, solange der Spieler bei diesem Verein ist. Fehlt = noch nicht nachgetragen (alte Stände).
   */
  known?: Record<string, string>;
  /**
   * Gegnerbericht vor dem nächsten Spiel (game/oppReport.ts): zuletzt gezeigter Bericht (Spiel-ID) und ob er
   * gelesen wurde (nur dann Bonus im Spiel). Fehlt = noch keiner gezeigt.
   */
  oppReport?: { matchId: string; read: boolean };
  /** Trikotvorstellungen zum Saisonstart (game/kitLaunch.ts). Fehlt = noch keine. */
  kitLaunch?: import('./kitLaunch').KitLaunchState;
  /** Begleitete erste Saison: Co-Trainer-Hinweise (game/coachGuide.ts). Fehlt = keine Hinweise (alte Stände). */
  guide?: import('./coachGuide').CoachGuideState;
}

/** Grundidee der Taktik eines Menschen (nur für den Verein `clubId`). */
export interface TacticBase {
  clubId: string;
  name: string;
  /** Spielidee (Vorlage aus components/tactics/instructions.ts `PRESETS`), leer = eigene Idee. */
  ideaId?: string;
  /** Anweisungen der Mannschaft (wie `InstrPatch`). */
  patch: Partial<import('../types').Tactics>;
  formation: string;
  date: string;
}

type G = Game & { humans?: Record<string, HumanBundle>; /** Mensch am Zug (Mehrspieler); fehlt = `HUMAN_ID`. */ activeHuman?: string };

/** Alte flache Spielstände und neue Spiele: Felder der Person und des Vereins in die Bündel (game/person.ts, game/clubMgmt.ts). */

/** Daten eines Menschen (legt das Bündel bei Bedarf an). */
export function humanData(g: Game, id: string = HUMAN_ID): HumanBundle {
  const all = ((g as G).humans ??= {});
  return (all[id] ??= {});
}

/** Nur lesen, ohne anzulegen (Anzeigen). */
export function humanDataPeek(g: Game, id: string = HUMAN_ID): HumanBundle | undefined {
  return (g as G).humans?.[id];
}

// -----------------------------------------------------------------------------
// WER IST MENSCH? (Mehrspieler Schritt 1, docs/systems/multiplayer.md)
// Spiel-Logik, die KI-Vereine von menschlich geführten trennt, fragt immer hier –
// nie über `=== g.managedClubId`. Mit einem Menschen ist das genau dasselbe.
// -----------------------------------------------------------------------------

/** Alle menschlichen Manager (heute genau einer). */
export function humanIds(g: Game): string[] {
  const all = (g as G).humans;
  const ids = all ? Object.keys(all) : [];
  return ids.includes(HUMAN_ID) ? ids : [HUMAN_ID, ...ids];
}

/** Manager, der gerade am Zug ist (fehlt `activeHuman` = der erste, `HUMAN_ID`). */
export function activeHumanId(g: Game): string {
  return (g as G).activeHuman ?? HUMAN_ID;
}

/**
 * Zug an einen anderen Menschen geben: `g.managedClubId`, `personOf(g)` und `clubMgmt(g)` zeigen danach
 * auf ihn. Der Verein des bisherigen Menschen wandert in sein Bündel (`clubId`), der des neuen kommt heraus.
 */
export function switchActiveHuman(g: Game, id: string): void {
  const cur = activeHumanId(g);
  if (id === cur) return;
  const next = (g as G).humans?.[id];
  if (!next?.clubId) throw new Error(`Mensch ${id} hat keinen Verein`);
  humanData(g, cur).clubId = g.managedClubId;
  g.managedClubId = next.clubId;
  delete next.clubId;
  if (id === HUMAN_ID) delete (g as G).activeHuman; else (g as G).activeHuman = id;
  retagOwnFixtures(g);
}

/** Markierung „eigenes Spiel“ (Spielplan, Pokal, Europapokal) auf den Verein des Menschen am Zug setzen. */
export function retagOwnFixtures(g: Game): void {
  const mid = g.managedClubId;
  const own = (t: { homeClubId: string; awayClubId: string; involvesPlayerClub: boolean }) => { t.involvesPlayerClub = t.homeClubId === mid || t.awayClubId === mid; };
  for (const m of g.fixtures ?? []) own(m);
  for (const r of g.cup?.rounds ?? []) for (const t of r.ties) own(t);
  for (const cup of Object.values(g.euroCups ?? {})) for (const r of cup?.rounds ?? []) for (const t of r.ties) own(t);
}

/** `fn` aus Sicht eines Menschen ausführen (Tagesablauf je Mensch), danach wieder wie vorher. */
export function withHuman<T>(g: Game, id: string, fn: () => T): T {
  const before = activeHumanId(g);
  if (id === before) return fn();
  switchActiveHuman(g, id);
  try { return fn(); } finally { switchActiveHuman(g, before); }
}

/** `fn` für jeden Menschen ausführen, jeweils aus seiner Sicht (der Mensch am Zug zuerst). */
export function forEachHuman(g: Game, fn: (id: string) => void): void {
  const first = activeHumanId(g);
  fn(first);
  for (const id of humanIds(g)) if (id !== first) withHuman(g, id, () => fn(id));
}

/** Vereine, die ein Mensch führt: der Verein am Zug zuerst. */
export function humanClubIds(g: Game): string[] {
  const out: string[] = g.managedClubId ? [g.managedClubId] : [];
  const all = (g as G).humans;
  if (all) for (const k in all) { const c = all[k].clubId; if (c && !out.includes(c)) out.push(c); }
  return out;
}

/** Führt ein Mensch diesen Verein? (Statt `id === g.managedClubId` in der Spiel-Logik.) */
export function isHumanClub(g: Game, clubId: string | null | undefined): boolean {
  if (clubId === g.managedClubId) return true;
  const all = (g as G).humans;
  if (!all || !clubId) return false;
  for (const k in all) if (all[k].clubId === clubId) return true;
  return false;
}
