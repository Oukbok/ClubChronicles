// =============================================================================
// HARMONIE – Spielablauf und Schnittstelle für die Oberfläche
// (Rechnung: engine/harmony.ts + engine/harmonyPersonal.ts, Nachbarn: engine/lineupLinks.ts)
// -----------------------------------------------------------------------------
// SCHNITTSTELLE (alles reine Lesefunktionen, ändern den Spielstand nicht):
//   pairHarmony(g, idA, idB)              → Harmonie zweier Spieler desselben Vereins
//   lineupHarmony(g, clubId, tactics?)    → Nachbar-Paare der Startelf mit Harmonie + Mittelwert
//   playerHarmonyBoost(g, clubId, tactics?) → Stärke-Faktor je Spieler der Startelf (0,97 … 1,03)
//   GRADE_LABEL / GRADE_INFO (engine/harmony.ts) → Stufen in Worten
// Anzeige: nur die Stufe (`grade`) und die Sätze (`reasons`), nie die Zahl.
//
// ABLAUF:
//  - Pflichtspiele schreiben gemeinsame Minuten aller Vereine mit vollem Kader mit
//    (engine/match/finish.ts → `addPairMinutes`), Minuten als Nachbarn doppelt.
//  - `harmonyDaily` (game/day.ts): montags Abgänge austragen und seltene Ereignisse
//    (Rangelei im Training, Gehaltsneid nach einem teuren Neuzugang); am Tag einer
//    hohen Niederlage öffentliche Kritik. Zufall fest aus Verein + Datum → gleicher
//    Spielstand, gleiche Ereignisse.
//  - Trainingslager (`campHarmony`): kleiner Schub für alle, manchmal eine
//    Zimmer-Freundschaft. Meisterschaft (`harmonySeasonEnd`): Freundschaften.
//  - Streit klingt ab; Mannschaftsabend (`harmonyTeamEvent`) und ein beruhigendes
//    Gespräch (`harmonyTalk`) können ihn beenden. Kabinen-Streit zählt mit.
//  - Eigener Verein: kurze Nachricht bei Streit/Freundschaft zwischen Stammspielern,
//    höchstens `MAX_MESSAGES` je Saison.
//  - `migrateHarmony`: neues Spiel und alte Spielstände – jeder Verein mit Kader
//    bekommt seinen Speicher, die Stammelf wird aus den Vereinsjahren vorbelegt.
// Feld `Club.harmony` (optional).
// =============================================================================
import type { Club, Player, Tactics } from '../types';
import { getFormation } from '../data/formations';
import { withLayout } from '../data/pitchGrid';
import { hashStr, mulberry32 } from '../engine/leagues';
import { makeMessage, pushMessage } from '../engine/messages';
import { resolveLineup } from '../engine/match/team';
import { seasonYearOf } from '../engine/match/era';
import {
  HarmonyCause, HarmonyEvent, HarmonyGrade, HarmonyStore, PairHarmony, dayNo, emptyHarmony, gradeOf, harmonyOf, joinedDay,
  pairEvents, playerBoosts, pruneHarmony, seedPair, setHarmonyLand, validHarmony,
} from '../engine/harmony';
import { characterOf } from '../engine/harmonyPersonal';
import { LineupLink, linkKey, lineupLinks } from '../engine/lineupLinks';
import { personaOf } from '../engine/persona';
import { homeNat } from './registrationGame';
import type { Game } from './state';
import { isHumanClub } from './humanData';
import { personOf } from './person';

/** Höchstens so viele Harmonie-Nachrichten je Saison (eigener Verein). */
export const MAX_MESSAGES = 4;
/** Höchstens so viele neue Freundschaften bzw. Streitfälle je Verein und Saison. */
export const MAX_EVENTS = 3;

/** Landessprache für die Rechnung setzen (neues Spiel, Laden, täglich). */
export function bindHarmony(g: Game): void { setHarmonyLand(homeNat(g)); }

const squadOk = (c: Club | undefined): c is Club => !!c && !c.guest && (c.playerIds?.length ?? 0) >= 11;
const ctxOf = (g: Game, club: Club, bothPlay?: boolean) => ({ club, today: g.calendar.currentDate, bothPlay, clubName: (id: string) => g.clubs[id]?.name });

// -----------------------------------------------------------------------------
// Schnittstelle
// -----------------------------------------------------------------------------
/**
 * Harmonie zweier Spieler.
 * @returns `value` 0–100 (nicht anzeigen), `grade` Stufe, `parts` Bausteine play/past/personal (je 0–100),
 *   `reasons` ein bis drei kurze Sätze (wichtigste Ursache zuerst), `feud` aktiver Streit,
 *   `boost` Stärke-Faktor der Verbindung (−0,03 … +0,03). `null`, wenn die beiden nicht im selben Verein spielen.
 */
export function pairHarmony(g: Game, idA: string, idB: string): PairHarmony | null {
  const a = g.players[idA], b = g.players[idB];
  if (!a || !b || idA === idB || a.clubId !== b.clubId) return null;
  const club = g.clubs[a.clubId];
  if (!club) return null;
  const xi = new Set(Object.values(club.tactics?.lineupMap ?? {}));
  return harmonyOf(a, b, ctxOf(g, club, xi.has(idA) && xi.has(idB)));
}

/** Ein Nachbar-Paar der Startelf mit seiner Harmonie. */
export interface LinkHarmony extends PairHarmony {
  /** Spieler-IDs. */
  a: string;
  b: string;
  /** Formations-Slots der beiden. */
  slotA: string;
  slotB: string;
  /** Seitenpartner auf der Außenbahn. */
  wide: boolean;
}
export interface LineupHarmony {
  /** Alle Nachbar-Paare der Startelf (jede Verbindung einmal). */
  pairs: LinkHarmony[];
  /** Mittelwert aller Verbindungen 0–100 und seine Stufe (Reibung zählt hier über den Wert). */
  mean: number;
  grade: HarmonyGrade;
  /** Stärke-Faktor je Spieler (1 = neutral; 0,97 … 1,03). */
  boosts: Record<string, number>;
  /** Mittlere Wirkung auf die Elf in Prozent (z. B. 1,2). */
  effectPct: number;
}

/**
 * Slots mit Spieler. Eigener Verein bzw. übergebene Aufstellung: genau die belegten Slots (`lineupMap`, leere Slots
 * bleiben leer). KI-Vereine stellen zu jedem Spiel neu auf – für sie gilt die Elf, die sie heute aufstellen würden.
 */
function lineupSpots(g: Game, club: Club, t: Tactics | undefined, own: boolean): { slot: string; id: string; x: number; y: number; gk: boolean }[] {
  // Nur Spieler, die noch im Verein stehen (eine veraltete Aufstellung, z. B. nach dem Kader-Tausch beim Spielstart, fällt auf die Elf von heute zurück).
  const here = (id?: string) => !!id && g.players[id]?.clubId === club.id;
  const ids = Object.values(t?.lineupMap ?? {});
  const map = own && t?.lineupMap && ids.filter(here).length * 2 >= ids.length && ids.some(here) ? t.lineupMap : null;
  if (t && map) {
    const f = withLayout(getFormation(t.formation), t.slotLayout);
    return f.slots.filter((s) => here(map[s.id])).map((s) => ({ slot: s.id, id: map[s.id], x: s.x, y: s.y, gk: s.position === 'TW' }));
  }
  const lu = resolveLineup(t ? { ...club, tactics: t } : club, g.players, false, 5, { year: seasonYearOf(g.calendar.currentDate) });
  const by = new Map((lu.slots ?? []).map((s) => [s.id, s]));
  return lu.xi.filter((x) => x.slot && by.has(x.slot)).map((x) => { const s = by.get(x.slot!)!; return { slot: s.id, id: x.p.id, x: s.x, y: s.y, gk: x.pos === 'TW' }; });
}

/**
 * Nachbar-Paare der Startelf mit Harmonie.
 * @param tactics Aufstellung, für die gerechnet wird (Standard: die des Vereins) – z. B. ein Entwurf der Taktik-Seite
 *   mit `formation`, `lineupMap` (Slot → Spieler) und optional `slotLayout` (frei verschobene Slots).
 */
export function lineupHarmony(g: Game, clubId: string, tactics?: Tactics): LineupHarmony {
  const club = g.clubs[clubId];
  const empty: LineupHarmony = { pairs: [], mean: 0, grade: 'fremd', boosts: {}, effectPct: 0 };
  if (!club) return empty;
  const spots = lineupSpots(g, club, tactics ?? club.tactics, !!tactics || isHumanClub(g, clubId));
  if (spots.length < 2) return empty;
  const slotOf = new Map(spots.map((s) => [s.id, s.slot]));
  const links: LineupLink[] = lineupLinks(spots.map((s) => ({ id: s.id, x: s.x, y: s.y })), spots.find((s) => s.gk)?.id);
  const ctx = ctxOf(g, club, true);
  const pairs: LinkHarmony[] = links.map((l) => ({
    ...harmonyOf(g.players[l.a], g.players[l.b], ctx), a: l.a, b: l.b, slotA: slotOf.get(l.a)!, slotB: slotOf.get(l.b)!, wide: !!l.wide,
  }));
  const mean = pairs.length ? Math.round(pairs.reduce((s, p) => s + p.value, 0) / pairs.length) : 0;
  const boosts = playerBoosts(pairs);
  const vals = Object.values(boosts);
  const effectPct = vals.length ? Math.round((vals.reduce((s, v) => s + v, 0) / vals.length - 1) * 1000) / 10 : 0;
  return { pairs, mean, grade: gradeOf(mean, false), boosts, effectPct };
}

/**
 * Stärke-Faktor je Spieler der Startelf aus seinen Nachbar-Verbindungen (Wunsch Pascal: „Gute Chemie stärkt
 * beide Spieler um bis zu 3 %“): Mittelwert der Verbindungen (Blind +3 %, Gut +1,5 %, Okay 0, Fremd −1 %,
 * Reibung −3 %, dazwischen stetig), begrenzt auf 0,97 … 1,03. Genau dieser Faktor wirkt in der Match-Engine.
 */
export function playerHarmonyBoost(g: Game, clubId: string, tactics?: Tactics): Record<string, number> {
  return lineupHarmony(g, clubId, tactics).boosts;
}

// -----------------------------------------------------------------------------
// Speicher anlegen, Vorbelegung, Migration
// -----------------------------------------------------------------------------
/**
 * Speicher eines Vereins anlegen und die Stammelf vorbelegen: gemeinsame Jahre im Verein × 30 Spiele ×
 * Einsatzanteil (Elf 0,9, Bank 0,35), höchstens 120; Nachbarn der Elf zu 85 % nebeneinander, sonst 10 %.
 */
export function ensureHarmony(g: Game, club: Club, today = g.calendar.currentDate): HarmonyStore {
  if (validHarmony(club.harmony)) return club.harmony;
  const s = (club.harmony = emptyHarmony(today));
  const day = s.t0;
  const lu = resolveLineup(club, g.players, isHumanClub(g, club.id), 5, { year: seasonYearOf(today) });
  const by = new Map((lu.slots ?? []).map((x) => [x.id, x]));
  const spots = lu.xi.filter((x) => x.slot && by.has(x.slot)).map((x) => ({ id: x.p.id, x: by.get(x.slot!)!.x, y: by.get(x.slot!)!.y }));
  const linked = new Set(lineupLinks(spots, lu.xi.find((x) => x.pos === 'TW')?.p.id).map((l) => linkKey(l.a, l.b)));
  const list: { p: Player; share: number }[] = [...lu.xi.map((x) => ({ p: x.p, share: 0.9 })), ...lu.bench.map((p) => ({ p, share: 0.35 }))];
  const join = new Map(list.map((x) => [x.p.id, joinedDay(x.p, day)]));
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
    const a = list[i], b = list[j];
    const years = Math.max(0, (day - Math.max(join.get(a.p.id)!, join.get(b.p.id)!)) / 365.25);
    const games = Math.min(120, years * 30 * a.share * b.share);
    seedPair(s, a.p.id, b.p.id, games, games * (linked.has(linkKey(a.p.id, b.p.id)) ? 0.85 : 0.1), day);
  }
  return s;
}

/**
 * Neues Spiel und Spielstände von vor der Harmonie: alle Vereine mit Kader bekommen ihren Speicher.
 * Kennt der Spielstand die Harmonie schon, bleibt es beim Ablauf des laufenden Spiels (neue Vereine
 * bekommen ihren Speicher am nächsten Montag) – ein geladener Stand spielt so weiter wie der nie gespeicherte.
 */
export function migrateHarmony(g: Game): void {
  bindHarmony(g);
  const clubs = Object.values(g.clubs);
  if (clubs.some((c) => validHarmony(c.harmony))) return;
  for (const c of clubs) if (squadOk(c)) ensureHarmony(g, c);
}

// -----------------------------------------------------------------------------
// Ereignisse
// -----------------------------------------------------------------------------
const rngFor = (g: Game, club: Club, today: string, salt: string) => mulberry32(hashStr(`harm|${salt}|${club.id}|${today}|${g.managedClubId}|${g.startYear ?? 1975}`));
function counter(s: HarmonyStore, today: string): [number, number, number, number] {
  const y = seasonYearOf(today);
  if (!s.n || s.n[0] !== y) s.n = [y, 0, 0, 0];
  return s.n;
}
const hasEvent = (s: HarmonyStore, a: string, b: string, day: number) => pairEvents(s, a, b, day).length > 0;

/** Stammspieler: die 15 stärksten des Kaders oder in der letzten Startelf. */
function regulars(g: Game, club: Club): Set<string> {
  const ps = club.playerIds.map((id) => g.players[id]).filter(Boolean).sort((x, y) => y.overall - x.overall || (x.id < y.id ? -1 : 1));
  return new Set([...ps.slice(0, 15).map((p) => p.id), ...(club.cohesion?.xis?.[0] ?? [])]);
}

const FEUD_NEWS: Record<string, (a: Player, b: Player) => string> = {
  kritik: (a, b) => `${a.fullName} hat ${b.fullName} nach der hohen Niederlage vor der Presse kritisiert. ${b.lastName} ist tief gekränkt.`,
  neid: (a, b) => `${a.fullName} hat erfahren, was ${b.fullName} verdient – deutlich mehr als er selbst. Seitdem herrscht Funkstille.`,
  rangelei: (a, b) => `${a.fullName} und ${b.fullName} sind im Training nach einem Zweikampf aneinandergeraten. Mitspieler mussten die beiden trennen.`,
};
const FRIEND_NEWS: Record<string, (a: Player, b: Player) => string> = {
  zimmer: (a, b) => `${a.fullName} und ${b.fullName} haben sich im Trainingslager das Zimmer geteilt – seitdem sieht man die beiden nur noch zusammen.`,
  erfolg: (a, b) => `Der gemeinsame Erfolg hat ${a.fullName} und ${b.fullName} zusammengeschweißt.`,
  abend: (a, b) => `Beim Mannschaftsabend haben ${a.fullName} und ${b.fullName} bis zuletzt zusammengesessen – daraus ist eine Freundschaft geworden.`,
};

/**
 * Freundschaft oder Streit eintragen (Obergrenze je Saison, kein zweites Ereignis für dasselbe Paar).
 * Eigener Verein: Nachricht, wenn beide Stammspieler sind und das Saisonlimit nicht erreicht ist.
 */
export function addHarmonyEvent(g: Game, club: Club, a: Player, b: Player, kind: 'f' | 's', cause: HarmonyCause, today: string, days = 0): boolean {
  const s = ensureHarmony(g, club, today);
  const day = dayNo(today);
  const n = counter(s, today);
  if (a.id === b.id || hasEvent(s, a.id, b.id, day) || n[kind === 'f' ? 2 : 3] >= MAX_EVENTS) return false;
  const e: HarmonyEvent = { a: a.id, b: b.id, k: kind, c: cause, d: day };
  if (kind === 's') e.u = day + days;
  (s.e ??= []).push(e);
  n[kind === 'f' ? 2 : 3]++;
  if (club.id === g.managedClubId && n[1] < MAX_MESSAGES) {
    const reg = regulars(g, club);
    if (reg.has(a.id) && reg.has(b.id)) {
      n[1]++;
      const text = (kind === 's' ? FEUD_NEWS : FRIEND_NEWS)[cause](a, b);
      pushMessage(personOf(g).messages, makeMessage({
        date: today, category: 'general', from: 'Co-Trainer', relatedId: a.id,
        subject: kind === 's' ? `Streit: ${a.lastName} und ${b.lastName}` : `Freundschaft: ${a.lastName} und ${b.lastName}`,
        shortText: kind === 's' ? 'Zwischen zwei Spielern knirscht es.' : 'Zwei Spieler verstehen sich besonders gut.',
        bodyText: kind === 's'
          ? `${text}\n\nSolange der Streit schwelt, harmonieren die beiden auf dem Platz schlecht – stell sie möglichst nicht nebeneinander. Der Streit legt sich nach einigen Monaten von selbst; ein Mannschaftsabend oder ein beruhigendes Gespräch kann ihn früher beenden.`
          : `${text}\n\nNebeneinander aufgestellt, harmonieren die beiden jetzt besser.`,
      }));
    }
  }
  return true;
}

function pickWeighted<T>(rng: () => number, xs: T[], w: (x: T) => number): T | undefined {
  let total = 0;
  for (const x of xs) total += Math.max(0, w(x));
  if (total <= 0) return undefined;
  let r = rng() * total;
  for (const x of xs) { r -= Math.max(0, w(x)); if (r <= 0) return x; }
  return xs[xs.length - 1];
}
const squad = (g: Game, club: Club): Player[] => club.playerIds.map((id) => g.players[id]).filter((p): p is Player => !!p && !p.isYouth);

/** Montags je Verein: Rangelei im Training (selten), Gehaltsneid nach einem teuren Neuzugang. */
function weeklyEvents(g: Game, club: Club, today: string): void {
  const s = ensureHarmony(g, club, today);
  const day = dayNo(today);
  const rng = rngFor(g, club, today, 'w');
  const sq = squad(g, club);
  if (sq.length < 11) return;
  // Gehaltsneid: Neuzugang der letzten Woche verdient deutlich mehr als der bisherige Spitzenverdiener
  const fresh = sq.filter((p) => { const t = p.history?.transfers; const l = t?.[t.length - 1]; return !!l && !l.kind && day - dayNo(l.date) < 7 && day - dayNo(l.date) >= 0; });
  for (const nw of fresh) {
    const top = sq.filter((p) => p.id !== nw.id && !fresh.includes(p)).sort((x, y) => y.contract.weeklyWage - x.contract.weeklyWage || (x.id < y.id ? -1 : 1))[0];
    if (top && nw.contract.weeklyWage >= top.contract.weeklyWage * 1.35 && personaOf(top).geld >= 50 && rng() < 0.6) {
      addHarmonyEvent(g, club, top, nw, 's', 'neid', today, 120 + Math.floor(rng() * 80));
    }
  }
  // Rangelei: etwa alle zwei Saisons je Verein, Hitzköpfe zuerst
  if (rng() < 0.012) {
    const a = pickWeighted(rng, sq, (p) => (characterOf(p).temper - 30) ** 2);
    const b = a && pickWeighted(rng, sq.filter((p) => p.id !== a.id), (p) => (characterOf(p).temper - 30) ** 2 + 200);
    if (a && b) addHarmonyEvent(g, club, a, b, 's', 'rangelei', today, 60 + Math.floor(rng() * 90));
  }
  void s;
}

/** Am Tag einer Niederlage mit drei oder mehr Toren Unterschied: manchmal kritisiert ein Wortführer öffentlich einen Mitspieler. */
function defeatEvents(g: Game, today: string): void {
  for (const m of g.fixtures) {
    if (m.date !== today || !m.result) continue;
    const diff = m.result.homeGoals - m.result.awayGoals;
    if (Math.abs(diff) < 3) continue;
    const club = g.clubs[diff > 0 ? m.awayClubId : m.homeClubId];
    if (!squadOk(club)) continue;
    const rng = rngFor(g, club, today, 'k');
    if (rng() >= 0.2) continue;
    const xi = (club.cohesion?.xis?.[0] ?? []).map((id) => g.players[id]).filter((p): p is Player => !!p && p.clubId === club.id);
    if (xi.length < 8) continue;
    const critic = [...xi].sort((x, y) => characterOf(y).alpha - characterOf(x).alpha || (x.id < y.id ? -1 : 1))[0];
    const target = pickWeighted(rng, xi.filter((p) => p.id !== critic.id), (p) => 1 + (p.naturalPosition === 'TW' || p.naturalPosition === 'IV' || p.naturalPosition === 'LIB' ? 1 : 0));
    if (target) addHarmonyEvent(g, club, critic, target, 's', 'kritik', today, 45 + Math.floor(rng() * 75));
  }
}

/** Täglicher Ablauf (game/day.ts). */
export function harmonyDaily(g: Game, today: string): void {
  bindHarmony(g);
  defeatEvents(g, today);
  if (new Date(`${today}T00:00:00Z`).getUTCDay() !== 1) return;
  const day = dayNo(today);
  for (const club of Object.values(g.clubs)) {
    if (!squadOk(club)) continue;
    pruneHarmony(ensureHarmony(g, club, today), club.playerIds, day);
    weeklyEvents(g, club, today);
  }
}

/** Trainingslager (Rückkehr): kleiner Schub fürs Zusammenspiel des ganzen Kaders, manchmal eine Zimmer-Freundschaft. */
export function campHarmony(g: Game, club: Club, today: string): void {
  if (!squadOk(club)) return;
  const s = ensureHarmony(g, club, today);
  const day = dayNo(today);
  if (!s.c?.includes(day)) s.c = [...(s.c ?? []), day].slice(-4);
  const rng = rngFor(g, club, today, 'c');
  if (rng() < 0.6) {
    const sq = squad(g, club);
    const a = pickWeighted(rng, sq, () => 1);
    // Zimmerkollegen: ähnliches Alter, dieselbe Sprache passt eher
    const b = a && pickWeighted(rng, sq.filter((p) => p.id !== a.id), (p) => 1 / (1 + Math.abs(p.age - a.age)) + (p.nationality === a.nationality ? 0.3 : 0));
    if (a && b && !harmonyOf(a, b, ctxOf(g, club), false).feud) addHarmonyEvent(g, club, a, b, 'f', 'zimmer', today);
  }
}

/** Saisonende, solange die Endtabelle steht (game/season.ts): Meister der eigenen Liga und Aufsteiger schweißt der Erfolg zusammen. */
export function harmonySeasonEnd(g: Game, clubIds: readonly string[], today = g.calendar.currentDate): void {
  for (const id of new Set(clubIds)) {
    const club = g.clubs[id];
    if (!squadOk(club)) continue;
    const rng = rngFor(g, club, today, 'e');
    const xi = (club.cohesion?.xis?.[0] ?? []).map((pid) => g.players[pid]).filter((p): p is Player => !!p && p.clubId === club.id);
    for (let i = 0; i < 2 && xi.length >= 4; i++) {
      const a = pickWeighted(rng, xi, () => 1);
      const b = a && pickWeighted(rng, xi.filter((p) => p.id !== a.id), () => 1);
      if (a && b && !harmonyOf(a, b, ctxOf(g, club), false).feud) addHarmonyEvent(g, club, a, b, 'f', 'erfolg', today);
    }
  }
}

/** Streit beenden (Speicher des Vereins). */
function endFeud(s: HarmonyStore, e: HarmonyEvent): void { s.e = (s.e ?? []).filter((x) => x !== e); if (!s.e.length) delete s.e; }
const feudsOf = (s: HarmonyStore, day: number) => (s.e ?? []).filter((e) => e.k === 's' && (e.u ?? 0) >= day);

/**
 * Mannschaftsabend/Teamevent des eigenen Vereins (game/dressingRoomGame.ts `teamEvent`): jeder schwelende Streit
 * wird zur Hälfte beigelegt, sonst verkürzt; manchmal entsteht eine Freundschaft. Liefert einen Satz für die Rückmeldung.
 */
export function harmonyTeamEvent(g: Game, today = g.calendar.currentDate): string {
  const club = g.clubs[g.managedClubId];
  if (!squadOk(club)) return '';
  const s = ensureHarmony(g, club, today);
  const day = dayNo(today);
  const rng = rngFor(g, club, today, 'a');
  let ended = 0;
  for (const e of feudsOf(s, day)) {
    if (rng() < 0.5) { endFeud(s, e); ended++; } else e.u = day + Math.ceil(((e.u ?? day) - day) / 2);
  }
  if (rng() < 0.35) {
    const sq = squad(g, club);
    const a = pickWeighted(rng, sq, () => 1), b = a && pickWeighted(rng, sq.filter((p) => p.id !== a.id), () => 1);
    if (a && b && !harmonyOf(a, b, ctxOf(g, club), false).feud) addHarmonyEvent(g, club, a, b, 'f', 'abend', today);
  }
  return ended ? (ended === 1 ? ' Zwei Streithähne haben sich ausgesprochen.' : ' Mehrere Streithähne haben sich ausgesprochen.') : '';
}

/** Beruhigendes Einzelgespräch mit Erfolg (game/dressingRoomGame.ts `talkTo`): 40 % Chance, einen Streit des Spielers zu beenden. */
export function harmonyTalk(g: Game, pid: string, rng: () => number): boolean {
  const club = g.clubs[g.managedClubId];
  if (!club || !validHarmony(club.harmony)) return false;
  const e = feudsOf(club.harmony, dayNo(g.calendar.currentDate)).find((x) => x.a === pid || x.b === pid);
  if (!e || rng() >= 0.4) return false;
  endFeud(club.harmony, e);
  return true;
}
