// =============================================================================
// GENERATIONSWECHSEL 2 + VERMÄCHTNIS (Wunsch Pascal 12/2026)
// -----------------------------------------------------------------------------
// Ausbau des Generationswechsels aus dem Privatleben (game/private/succession.ts):
// • Nachfolger auch der Co-Trainer aus dem Trainerteam oder eine Vereinslegende
//   (eingefrorenes Profil, 35–62 Jahre) – nicht nur ein Kind oder ein Fremder.
// • Geht auch ohne Privatleben (dann nur Name, Geburt, Werdegang des Managers).
// • Übergabe ab MIN_HANDOVER_AGE; ohne Privatleben Hinweise mit 68 und 78.
// • Vermächtnis-Wert je Amtszeit: Erinnerungsstücke im Museum (Wert × 5), Saisons
//   im Amt (× 3), Spieler im Sammelalbum (× 1). Der Nachfolger erbt Ansehen daraus
//   (höchstens +LEGACY_REP_MAX). Generationen-Liste in game.humans[h].legacy.
// =============================================================================
import type { Game } from '../state';
import type { Player } from '../../types';
import { humanData, humanDataPeek } from '../humanData';
import { memorabiliaOf } from './museum';
import { albumOf } from './album';
import { privOn, ensurePrivate, ageOn } from '../private/privateState';
import { heirsOf } from '../private/privateGame';
import { handOver } from '../private/succession';
import { careerLog, ensureCareer } from '../careerState';
import { ensureStaff } from '../staffGame';
import { makeMessage, pushMessage } from '../../engine/messages';
import { LEGEND_APPS, LEGEND_APPS_STAR, LEGACY_REP_MAX, MIN_HANDOVER_AGE } from '../../data/legacyRules';
import { clubMgmt } from '../clubMgmt';
import { personOf } from '../person';
import { civilFirst, civilLast } from '../../engine/nickname';

export { MIN_HANDOVER_AGE, LEGACY_REP_MAX };

export type SuccessorKind = 'kind' | 'cotrainer' | 'legende' | 'extern';

/** Eine abgeschlossene Amtszeit. */
export interface LegacyGen {
  /** Name, Beginn, Ende (ISO), Vermächtnis, Saisons, Art der Übernahme */
  n: string; from: string; to: string; score: number; seasons: number; how: SuccessorKind | 'start';
}
export interface LegacyState { v: 1; gens: LegacyGen[]; since?: string; how?: SuccessorKind | 'start' }

export interface Successor {
  kind: SuccessorKind;
  /** Kind-ID, Mitarbeiter-ID oder Spieler-ID */
  ref: string;
  name: string; age: number;
  /** Eignung 0–100 (Anzeige) */
  fit: number;
  why: string;
}

function legacyState(g: Game): LegacyState {
  return (humanData(g).legacy ??= { v: 1, gens: [] });
}

/** Beginn der laufenden Amtszeit (fehlt = Spielstart). */
export function tenureStart(g: Game): string {
  return humanDataPeek(g)?.legacy?.since ?? `${g.startYear ?? 1975}-07-01`;
}

/** Wie die laufende Amtszeit begann. */
export function currentHow(g: Game): SuccessorKind | 'start' { return humanDataPeek(g)?.legacy?.how ?? 'start'; }

/** Name des Managers (mit Privatleben aus der eigenen Person). */
export function managerName(g: Game): string {
  if (privOn(g)) {
    const st = ensurePrivate(g);
    const self = st.persons[st.selfId];
    if (self?.first) return `${self.first} ${self.last}`.trim();
  }
  return personOf(g).manager.name || [personOf(g).manager.firstName, personOf(g).manager.lastName].filter(Boolean).join(' ') || 'Manager';
}

export function managerAge(g: Game): number {
  const today = g.calendar.currentDate;
  if (privOn(g)) {
    const st = ensurePrivate(g);
    const self = st.persons[st.selfId];
    if (self?.birth) return ageOn(self.birth, today);
  }
  const birth = personOf(g).manager.birthDate ?? `${personOf(g).manager.birthYear}-07-01`;
  return ageOn(birth, today);
}

export interface LegacyScore { total: number; pieces: number; piecePts: number; seasons: number; players: number }

/** Vermächtnis der laufenden Amtszeit. */
export function legacyScore(g: Game): LegacyScore {
  const since = tenureStart(g);
  const items = memorabiliaOf(g.clubs[g.managedClubId]).filter((x) => x.y >= since);
  const piecePts = items.reduce((s, x) => s + x.v, 0);
  const seasons = Math.max(0, Math.floor((Date.parse(g.calendar.currentDate) - Date.parse(since)) / (365.25 * 86_400_000)));
  // Nach einer Übergabe zählt das Album erst ab der nächsten Saison (die laufende gehört dem Vorgänger).
  const sinceSeason = Number(since.slice(0, 4)) + (Number(since.slice(5, 7)) >= 7 ? 0 : -1) + (humanDataPeek(g)?.legacy?.since ? 1 : 0);
  const players = new Set<string>();
  for (const [s, pg] of Object.entries(albumOf(g)?.pages ?? {})) {
    if (Number(s.slice(0, 4)) < sinceSeason) continue;
    for (const c of pg.cards) if (c.a > 0) players.add(c.i);
  }
  return { total: piecePts * 5 + seasons * 3 + players.size, pieces: items.length, piecePts, seasons, players: players.size };
}

/** Alle bisherigen Amtszeiten + laufende. */
export function legacyGens(g: Game): LegacyGen[] { return humanDataPeek(g)?.legacy?.gens ?? []; }

/** Mögliche Nachfolger (unter MIN_HANDOVER_AGE nur erwachsene Kinder). */
/** `preview`: Kandidaten auch vor dem Mindestalter zeigen (Anzeige „Nachfolge“, ohne Übergabe). */
export function successors(g: Game, preview = false): Successor[] {
  const out: Successor[] = [];
  const today = g.calendar.currentDate;
  const year = Number(today.slice(0, 4));
  if (privOn(g)) {
    const st = ensurePrivate(g);
    for (const k of heirsOf(g, st)) out.push({ kind: 'kind', ref: k.id, name: `${k.first} ${k.last}`.trim(), age: ageOn(k.birth, today), fit: Math.min(100, Math.round((k.fuehrung ?? 40) + (k.path === 'manager' ? 20 : 0))), why: k.path === 'manager' ? 'Dein Kind, hat Sportmanagement studiert.' : 'Dein Kind.' });
  }
  // Kinder dürfen wie bisher ab 18 übernehmen (Privatleben), alle anderen erst ab MIN_HANDOVER_AGE.
  if (!preview && managerAge(g) < MIN_HANDOVER_AGE) return out.sort((a, b) => b.fit - a.fit);
  for (const m of ensureStaff(g)) {
    if (m.roleId !== 'cotrainer' || m.age > 65) continue;
    out.push({ kind: 'cotrainer', ref: m.id, name: m.name, age: m.age, fit: Math.min(100, Math.round(Math.max(0, m.quality - 24) * 1.2 + (m.loyalty ?? 50) / 10)), why: `Dein Co-Trainer seit ${m.hired.slice(0, 4)}. Kennt Mannschaft und Abläufe.` });
  }
  const former = Object.values((g as { former?: { p?: Record<string, Player & { retiredOn?: string; leftAbroad?: boolean }> } }).former?.p ?? {});
  for (const p of former) {
    if (!p.retiredOn || p.leftAbroad) continue;
    const age = year - Number((p.dateOfBirth ?? '1900').slice(0, 4));
    if (age < 35 || age > 62) continue;
    const apps = (p.history?.stations ?? []).filter((s) => s.clubId === g.managedClubId).reduce((n, s) => n + (s.appearances ?? 0), 0);
    const peak = Math.max(p.overall, ...(p.development?.abilityHistory ?? []).map((h) => h.ability));
    if (apps < LEGEND_APPS && !(apps >= LEGEND_APPS_STAR && peak >= 80)) continue;
    out.push({ kind: 'legende', ref: p.id, name: p.fullName, age, fit: Math.min(100, Math.round(35 + apps / 12)), why: `Vereinslegende: ${apps} Pflichtspiele. Die Fans würden ihn lieben.` });
  }
  const top = out.sort((a, b) => b.fit - a.fit).slice(0, 7);
  if (!preview && managerAge(g) >= 70) top.push({ kind: 'extern', ref: 'extern', name: 'Nachfolger von außen', age: 34, fit: 50, why: 'Ein Fremder, den der Vorstand aussucht.' });
  return top;
}

function splitName(full: string): { first: string; last: string } {
  const i = full.lastIndexOf(' ');
  return i > 0 ? { first: full.slice(0, i), last: full.slice(i + 1) } : { first: full, last: full };
}

/** Übergabe an einen Nachfolger. Liefert eine Meldung für die Anzeige. */
export function handOverTo(g: Game, s: Successor): string {
  if (!successors(g).some((x) => x.kind === s.kind && x.ref === s.ref)) return 'Diese Übergabe ist gerade nicht möglich.';
  const today = g.calendar.currentDate;
  const score = legacyScore(g);
  const oldName = managerName(g);
  const ls = legacyState(g);
  // Daten des Nachfolgers.
  let given: { first: string; last: string; birth: string; label: string; fuehrung: number; bg: 'legend' | 'ex_pro' | 'tactician' | 'rookie' } | null = null;
  if (s.kind === 'cotrainer') {
    const staff = ensureStaff(g);
    const m = staff.find((x) => x.id === s.ref);
    if (!m) return 'Der Co-Trainer ist nicht mehr da.';
    given = { ...splitName(m.name), birth: `${Number(today.slice(0, 4)) - m.age}-03-15`, label: `sein Co-Trainer ${m.name}`, fuehrung: Math.min(95, Math.round(m.quality * 0.8)), bg: m.exPro ? 'ex_pro' : 'tactician' };
    staff.splice(staff.indexOf(m), 1);
    clubMgmt(g).hiredStaff = staff.map((x) => x.roleId);
  } else if (s.kind === 'legende') {
    const p = (g as { former?: { p?: Record<string, Player> } }).former?.p?.[s.ref];
    if (!p) return 'Die Legende ist nicht zu finden.';
    given = { first: civilFirst(p), last: civilLast(p), birth: p.dateOfBirth, label: `Vereinslegende ${p.fullName}`, fuehrung: 60, bg: 'legend' };
  }
  let text: string;
  if (privOn(g)) {
    text = given
      ? handOver(g, 'extern', { first: given.first, last: given.last, birth: given.birth, sex: 'm', fuehrung: given.fuehrung, label: given.label })
      : handOver(g, s.kind === 'kind' ? s.ref : 'extern');
    if (given) personOf(g).manager.background = given.bg;
  } else {
    // Ohne Privatleben: nur die Person des Managers wechselt.
    const who = given ?? { ...splitName(`Nachfolger ${personOf(g).manager.lastName ?? ''}`.trim()), birth: `${Number(today.slice(0, 4)) - 38}-05-20`, label: 'sein Nachfolger', fuehrung: 55, bg: 'rookie' as const };
    if (!given && s.kind === 'extern') { who.first = 'Thomas'; who.last = 'Brandt'; }
    const c = ensureCareer(g);
    const before = c.rep;
    c.rep = Math.max(20, Math.min(90, c.rep * 0.75 + 12 + (who.fuehrung - 50) * 0.15));
    personOf(g).manager = { ...personOf(g).manager, name: `${who.first} ${who.last}`.trim(), firstName: who.first, lastName: who.last, birthYear: Number(who.birth.slice(0, 4)), birthDate: who.birth, background: who.bg, avatarSeed: `succ_${s.ref}_${today}` };
    careerLog(g, `Generationswechsel: ${personOf(g).manager.name} übernimmt von ${oldName}.`);
    pushMessage(personOf(g).messages, makeMessage({
      date: today, category: 'board', from: 'Vereinsvorstand', subject: `${personOf(g).manager.name} übernimmt`,
      shortText: `${oldName} übergibt den Verein.`,
      bodyText: `Auf der Pressekonferenz sitzt ${oldName} ein letztes Mal vorne – daneben ${who.label}.\n\nAnsehen ${Math.round(before)} → ${Math.round(c.rep)}. Du spielst ab jetzt als ${personOf(g).manager.name} weiter.`,
    }));
    text = `${personOf(g).manager.name} übernimmt den Verein.`;
  }
  // Vermächtnis festhalten und vererben.
  ls.gens.push({ n: oldName, from: tenureStart(g), to: today, score: score.total, seasons: score.seasons, how: ls.how ?? 'start' });
  ls.since = today; ls.how = s.kind;
  const bonus = Math.min(LEGACY_REP_MAX, Math.round(score.total / 60));
  if (bonus > 0) {
    const c = ensureCareer(g);
    c.rep = Math.min(95, c.rep + bonus);
    pushMessage(personOf(g).messages, makeMessage({
      date: today, category: 'milestone', from: 'Vereinschronist', subject: `Das Vermächtnis von ${oldName}`,
      shortText: `Vermächtnis ${score.total} – der Nachfolger erbt +${bonus} Ansehen.`,
      bodyText: `${score.seasons} Saisons, ${score.pieces} Erinnerungsstücke im Museum, ${score.players} Spieler im Sammelalbum. Wer so ein Erbe antritt, bekommt Kredit: +${bonus} Ansehen für ${managerName(g)}.`,
    }));
  }
  return text;
}

/** Ohne Privatleben: Hinweise des Vorstands mit 68 und 78 (1. Juli, aus dayYouthIntake.ts). */
export function generationsYearly(g: Game, today: string): void {
  if (privOn(g) || (g as { simAutoManage?: boolean }).simAutoManage) return;
  const age = managerAge(g);
  const ls = legacyState(g);
  const key = age >= 78 ? 78 : age >= 68 ? 68 : 0;
  if (!key || (ls as { told?: number }).told === key) return;
  (ls as { told?: number }).told = key;
  pushMessage(personOf(g).messages, makeMessage({
    date: today, category: 'board', from: 'Vereinsvorstand',
    subject: key >= 78 ? 'Zeit für einen Nachfolger' : 'Wie lange noch?',
    shortText: key >= 78 ? 'Der Vorstand bittet dich, die Übergabe vorzubereiten.' : 'Der Vorstand fragt vorsichtig nach deinen Plänen.',
    bodyText: `Mit ${age} fragt der Vorstand, wer eines Tages übernehmen soll. Unter Privat › Karriere › Vermächtnis kannst du den Verein deinem Co-Trainer, einer Vereinslegende oder einem Nachfolger von außen übergeben – dann spielst du mit ihm weiter.`,
  }));
}
