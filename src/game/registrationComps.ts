// =============================================================================
// MELDUNG JE WETTBEWERB (Wunsch Pascal: „Vor dem Beginn einer Saison und internationaler
// Pokale muss das Team registriert werden.“)
// -----------------------------------------------------------------------------
// Zwei Meldelisten des eigenen Vereins im optionalen `game.registration`:
// • Liga (gilt auch für Landespokal und nationalen Supercup): Frist = Tag vor dem ersten
//   Pflichtspiel der Saison; danach Nachmeldungen nur im Wechselfenster (Juli/August,
//   Januar), eigene Nachwuchsspieler bis 21 jederzeit. Regeln des Heimatlandes:
//   Meldeliste (`listMax`, England 25 ab 2010), Pflichtplätze (`listLocal`), Ausländer auf
//   der Liste (`listForeign`, Spanien drei Nicht-EU-Spieler), Arbeitserlaubnis.
// • Europapokal (A-Liste, game/registrationGame.ts): Frist = Tag vor dem ersten
//   Europapokalspiel, danach Winterpause laut UEFA.
// Wer bis zur Frist nicht meldet, dem meldet das Trainerteam den Vorschlag (Nachricht).
// Neuzugänge kommen automatisch auf die Liste, solange sie offen ist und Platz hat.
// Nicht Gemeldete sind nicht spielberechtigt (engine/registration.ts → resolveLineup).
// Jugend & zweite Mannschaft (Wunsch Pascal 13.12.2026): eigene Jugendspieler ab dem Mindestalter
// der Profis (17, ab 2020/21 16) lassen sich mitmelden (`league.youth`) – getrennt nach „Zweite
// Mannschaft“ (Elf des letzten Spieltags der Amateure) und „Jugend“. Sie zählen als Lizenzspieler
// für die Kaderauflagen (Einheimische, Local Player) und sind spielberechtigt, sobald sie bei den
// Profis aushelfen oder hochgezogen werden. „Automatisch auswählen“ füllt fehlende Auflagen damit.
// Oberfläche: views/squad/RegistrationBox.tsx + RegistrationModal.tsx.
// =============================================================================
import type { Game } from './state';
import type { Player } from '../types';
import { euroRulesFor } from '../data/registrationRules';
import { euroCompName } from '../data/euroFormats';
import { countsAsForeign, homeRules, isNational, lacksWorkPermit, matchForeignCap } from '../engine/registration';
import { permitRuleText } from '../engine/workPermit';
import { addDaysISO } from '../engine/trainingPlan';
import { inEuroCup } from './euroFixture';
import { superCupState } from './superCupGame';
import { inTransferWindow } from './transferTalks';
import { makeMessage, pushMessage } from '../engine/messages';
import {
  assocTrained, checkEuroList, clubTrained, domesticStatus, euroAList, euroListOpen, foreignLabel, ownInEurope, regState, seasonYear,
  setEuroList, squadOf, suggestEuroList,
} from './registrationGame';
import { personOf } from './person';

export type CompKey = 'league' | 'euro';
/** `info` = nur Anzeige, `soft` = Nachteil ohne Verstoß (Liste schrumpft) – beides kein „Fehler“-Status. */
export interface RegCounter { key: string; label: string; value: string; ok: boolean; info?: boolean; soft?: boolean }
export interface RegCheck { counters: RegCounter[]; errors: string[]; warnings: string[]; ok: boolean; effMax: number | null; count: number }
export type RegStatus = 'offen' | 'gemeldet' | 'fehler';

const isGK = (p: Player) => p.naturalPosition === 'TW';
const me = (g: Game) => g.clubs[g.managedClubId];
const today = (g: Game) => g.calendar.currentDate;
/** Junge Spieler, die nicht gegen die Obergrenze zählen (England/Italien/Spanien: bis 21). */
const youngFree = (g: Game, p: Player) => { const r = homeRules(seasonYear(g)); return r.youngFree != null && p.age <= r.youngFree; };
/** Eigener Nachwuchs bis 21 – jederzeit nachmeldbar. */
const ownYouth = (g: Game, p: Player) => p.age <= 21 && clubTrained(p, me(g));

/** Fehlende Pflichtplätze verkleinern die Liste (wie bei der UEFA). */
function localMissing(club: number, assoc: number, need: [number, number] | undefined): number {
  if (!need) return 0;
  const [needAssoc, needClub] = need;
  return Math.max(0, needClub - club) + Math.max(0, (needAssoc - needClub) - Math.max(0, assoc - Math.min(club, needClub)));
}

// ------------------------------------------------------------------ Jugend & zweite Mannschaft
type ResG = Game & { reserve?: { lastXI?: [string, string][] } };
/** Mindestalter für Pflichtspiele der Profis (wie game/youthCall.ts). */
const regYouthMinAge = (g: Game) => (seasonYear(g) >= 2020 ? 16 : 17);
export interface RegYouth { p: Player; reserve: boolean }
/** Eigene Jugendspieler, die für die Liga gemeldet werden können; `reserve` = spielt in der zweiten Mannschaft. */
export function regYouthPool(g: Game): RegYouth[] {
  const c = me(g);
  if (!c) return [];
  const min = regYouthMinAge(g);
  const res = new Set(((g as ResG).reserve?.lastXI ?? []).map(([id]) => id));
  return (c.youthPlayerIds ?? []).map((id) => g.youthPlayers?.[id]).filter((p): p is Player => !!p && p.age >= min)
    .map((p) => ({ p, reserve: res.has(p.id) })).sort((a, b) => b.p.overall - a.p.overall);
}
/** Spieler des eigenen Vereins für die Meldung: Profi oder meldbarer Jugendspieler. */
function regPlayer(g: Game, id: string): Player | undefined {
  const c = me(g);
  if (c.playerIds.includes(id)) return g.players[id];
  const p = c.youthPlayerIds?.includes(id) ? g.youthPlayers?.[id] : undefined;
  return p && p.age >= regYouthMinAge(g) ? p : undefined;
}
const inYouth = (g: Game, id: string) => !!me(g).youthPlayerIds?.includes(id) && !!g.youthPlayers?.[id];
/** Meldeliste aufteilen: Profis (`ids`) und Jugendspieler (`youth`). Abgestellte, die schon als Jugend gemeldet waren, bleiben dort. */
function splitIds(g: Game, ids: string[]): { ids: string[]; youth: string[] } {
  const c = me(g);
  const prev = new Set(regState(g).league?.youth ?? []);
  const youth = ids.filter((id) => inYouth(g, id) || (prev.has(id) && !!g.players[id]?.youthCall));
  return { ids: ids.filter((id) => c.playerIds.includes(id) && !youth.includes(id)), youth };
}
/** Gemeldete Jugendspieler, die gerade in der Jugend spielen (vor der Bestätigung: Vorschlag des Trainerteams). */
export function registeredYouth(g: Game): Player[] {
  const s = regState(g);
  const ids = s.league?.at ? (s.league.youth ?? []) : suggestLeagueList(g);
  return ids.filter((id) => inYouth(g, id)).map((id) => g.youthPlayers[id]);
}

// ------------------------------------------------------------------ Liga
/** Prüft eine Liga-Meldeliste gegen die Regeln der Saison (inkl. Kaderauflagen als Hinweis). */
export function checkLeagueList(g: Game, ids: string[]): RegCheck {
  const year = seasonYear(g);
  const r = homeRules(year);
  const c = me(g);
  const ps = ids.map((id) => regPlayer(g, id)).filter((p): p is Player => !!p);
  const counted = ps.filter((p) => !youngFree(g, p));
  const club = counted.filter((p) => clubTrained(p, c)).length;
  const assoc = counted.filter((p) => assocTrained(p)).length;
  const missing = localMissing(club, assoc, r.listLocal);
  const effMax = r.listMax == null ? null : r.listMax - missing;
  const foreign = ps.filter((p) => countsAsForeign(p, year)).length;
  const noPermit = ps.filter((p) => lacksWorkPermit(p, year));
  const gk = ps.filter(isGK).length;
  const cap = matchForeignCap(year);
  const counters: RegCounter[] = [];
  const errors: string[] = [];
  const warnings: string[] = [];
  const young = ps.length - counted.length;
  counters.push({ key: 'size', label: effMax != null ? 'Gemeldet' : 'Gemeldet (keine Obergrenze)', value: `${counted.length}${effMax != null ? ` / ${effMax}` : ''}${young ? ` + ${young} U${r.youngFree}` : ''}`, ok: effMax == null || counted.length <= effMax });
  if (effMax != null && counted.length > effMax) errors.push(missing ? `Höchstens ${effMax} Spieler: ${missing} Pflichtplätze für lokal Ausgebildete unbesetzt.` : `Höchstens ${effMax} Spieler auf der Meldeliste.`);
  counters.push({ key: 'gk', label: 'Torhüter (mind. 2)', value: `${gk}`, ok: gk >= 2 });
  if (gk < 2) warnings.push(gk ? 'Nur ein Torhüter gemeldet – fällt er aus, steht ein Feldspieler im Tor.' : 'Kein Torhüter gemeldet.');
  if (r.listForeign != null) {
    counters.push({ key: 'foreign', label: `${foreignLabel(year)} auf der Liste`, value: `${foreign} / ${r.listForeign}`, ok: foreign <= r.listForeign });
    if (foreign > r.listForeign) errors.push(`Höchstens ${r.listForeign} ${foreignLabel(year)} dürfen gemeldet sein.`);
  } else if (cap != null) counters.push({ key: 'match', label: `${foreignLabel(year)} (je Spiel ${cap})`, value: `${foreign}`, ok: true, info: true });
  if (r.listLocal) {
    const [na, nc] = r.listLocal;
    counters.push({ key: 'local', label: nc ? `Lokal ausgebildet (davon im Verein)` : 'Homegrown', value: nc ? `${assoc}/${na} (${club}/${nc})` : `${assoc} / ${na}`, ok: !missing, soft: true });
    if (missing) warnings.push(`Zu wenig lokal ausgebildete Spieler: die Liste schrumpft um ${missing} Plätze.`);
  }
  if (noPermit.length) {
    counters.push({ key: 'permit', label: 'Ohne Arbeitserlaubnis', value: `${noPermit.length}`, ok: false });
    errors.push(`Ohne Arbeitserlaubnis nicht meldbar: ${noPermit.map((p) => p.lastName).join(', ')}.`);
  }
  // Kaderauflagen der Liga (unter Vertrag, nicht auf der Liste) – Hinweis, Prüfung am 1.9./1.2.
  const st = domesticStatus(g, c, ps.filter((p) => !c.playerIds.includes(p.id)));
  if (st.contractMax != null) counters.push({ key: 'contract', label: `${foreignLabel(year)} unter Vertrag`, value: `${st.contract} / ${st.contractMax}`, ok: st.contract <= st.contractMax });
  if (st.minNational != null) counters.push({ key: 'national', label: 'Einheimische unter Vertrag', value: `${st.national} / ${st.minNational}`, ok: st.national >= st.minNational });
  if (st.local) counters.push({ key: 'localSquad', label: 'Local Player (davon im Verein)', value: `${st.localAssoc}/${st.local[0]} (${st.localClub}/${st.local[1]})`, ok: st.localAssoc >= st.local[0] && st.localClub >= st.local[1] });
  warnings.push(...st.issues.map((x) => `Kaderauflage: ${x}`));
  return { counters, errors, warnings, ok: errors.length === 0, effMax, count: counted.length };
}

/** Vorschlag des Trainerteams: Pflichtplätze zuerst, drei Torhüter, dann die Stärksten – innerhalb aller Grenzen. */
export function suggestLeagueList(g: Game): string[] {
  const year = seasonYear(g);
  const r = homeRules(year);
  const c = me(g);
  // Abgestellte Jugendspieler (game/youthCall.ts) gehören nicht in den Vorschlag – sie sind über `calledIds` spielberechtigt.
  const sq = squadOf(g, c).filter((p) => !p.youthCall && !lacksWorkPermit(p, year)).sort((a, b) => b.overall - a.overall);
  if (r.listMax == null && r.listForeign == null) return [...sq.map((p) => p.id), ...youthForRules(g, sq, () => true)];
  const club = sq.filter((p) => !youngFree(g, p) && clubTrained(p, c)).length;
  const assoc = sq.filter((p) => !youngFree(g, p) && assocTrained(p)).length;
  const target = r.listMax == null ? Infinity : r.listMax - localMissing(club, assoc, r.listLocal);
  const pick: Player[] = [];
  let n = 0, f = 0;
  const add = (p: Player) => {
    if (pick.includes(p)) return;
    const yf = youngFree(g, p), fx = countsAsForeign(p, year);
    if (!yf && n >= target) return;
    if (fx && r.listForeign != null && f >= r.listForeign) return;
    pick.push(p); if (!yf) n++; if (fx) f++;
  };
  sq.filter(isGK).slice(0, 2).forEach(add);
  if (r.listLocal) {
    const [na, nc] = r.listLocal;
    sq.filter((p) => !youngFree(g, p) && clubTrained(p, c)).slice(0, nc).forEach(add);
    sq.filter((p) => !youngFree(g, p) && assocTrained(p)).slice(0, Math.max(0, na - pick.filter((p) => !youngFree(g, p) && assocTrained(p)).length)).forEach(add);
  }
  sq.filter(isGK).slice(2, 3).forEach(add);
  sq.forEach(add);
  const youth = youthForRules(g, pick, (p) => { add(p); return pick.includes(p); });
  return [...pick.filter((p) => !youth.includes(p.id)).map((p) => p.id), ...youth];
}

/** Jugendspieler, die fehlende Kaderauflagen füllen (erst im Verein Ausgebildete, dann lokal Ausgebildete,
 *  dann Einheimische; je die Stärksten). `take` prüft Listengrenzen und meldet, ob der Spieler dazukam. */
function youthForRules(g: Game, pros: Player[], take: (p: Player) => boolean): string[] {
  const year = seasonYear(g);
  const r = homeRules(year);
  if (r.minNational == null && !r.local) return [];
  const c = me(g);
  const st = domesticStatus(g, c, []);
  const pool = regYouthPool(g).map((x) => x.p).filter((p) => !lacksWorkPermit(p, year) && !pros.includes(p));
  let nat = st.national, la = st.localAssoc, lc = st.localClub;
  const [needA, needC] = st.local ?? [0, 0];
  const out: string[] = [];
  const use = (p: Player) => {
    if (out.includes(p.id) || !take(p)) return;
    out.push(p.id);
    if (isNational(p, year)) nat++;
    if (assocTrained(p)) la++;
    if (clubTrained(p, c)) lc++;
  };
  for (const p of pool) { if (lc >= needC) break; if (clubTrained(p, c)) use(p); }
  for (const p of pool) { if (la >= needA) break; if (assocTrained(p)) use(p); }
  for (const p of pool) { if (nat >= (st.minNational ?? 0)) break; if (isNational(p, year)) use(p); }
  return out;
}

/** Ist die Liga-Meldung bestätigt (von dir oder vom Trainerteam)? */
export const leagueConfirmed = (g: Game) => !!regState(g).league?.at;
/** Gemeldete Liga-Spieler (vor der Bestätigung: Vorschlag des Trainerteams). */
export function leagueRegistered(g: Game): string[] {
  const s = regState(g);
  const c = me(g);
  // Gemeldete Jugendspieler zählen, sobald sie im Profikader stehen (abgestellt oder hochgezogen).
  const base = (s.league?.at ? [...s.league.ids, ...(s.league.youth ?? []).filter((id) => !s.league!.ids.includes(id))] : suggestLeagueList(g))
    .filter((id) => c.playerIds.includes(id));
  // Jugendspieler, die gerade bei den Profis aushelfen (game/youthCall.ts), sind als eigener Nachwuchs
  // für die Dauer der Abstellung spielberechtigt – ohne die gespeicherte Liste zu verändern.
  const called = calledIds(g).filter((id) => !base.includes(id));
  return called.length ? [...base, ...called] : base;
}
/** Abgestellte eigene Jugendspieler (nur solange sie im Kader stehen und keine Arbeitserlaubnis fehlt). */
function calledIds(g: Game): string[] {
  const c = me(g);
  const year = seasonYear(g);
  return c ? c.playerIds.filter((id) => { const p = g.players[id]; return !!p?.youthCall && !lacksWorkPermit(p, year); }) : [];
}
/** Liste für die Engine: bestätigt, oder der Vorschlag, wenn die Regeln die Liste begrenzen; sonst kein Filter. */
export function leagueListBound(g: Game): string[] | null {
  const r = homeRules(seasonYear(g));
  if (leagueConfirmed(g) || r.listMax != null || r.listForeign != null) return leagueRegistered(g);
  return null;
}

/** Erster Termin des eigenen Vereins ab `from` (Liga, Landespokal, nationaler Supercup). */
function firstLeagueDate(g: Game): string | null {
  const id = g.managedClubId;
  const start = `${g.season.slice(0, 4)}-07-01`;
  let best: string | null = null;
  const see = (d: string | undefined) => { if (d && d >= start && (!best || d < best)) best = d; };
  for (const m of g.fixtures) if (m.homeClubId === id || m.awayClubId === id) see(m.date);
  for (const r of g.cup?.rounds ?? []) for (const t of r.ties ?? []) if (t.homeClubId === id || t.awayClubId === id) see(t.date);
  for (const ev of superCupState(g).events) if (ev.key === 'home') for (const m of ev.matches) if (m.home === id || m.away === id) see(m.date);
  return best;
}
function firstEuroDate(g: Game): string | null {
  const id = g.managedClubId;
  const start = `${g.season.slice(0, 4)}-07-01`;
  let best: string | null = null;
  for (const ev of g.calendar.events) {
    if (ev.type !== 'euro_matchday' || !ev.euroComp || ev.date < start || !inEuroCup(g.euroCups?.[ev.euroComp], id)) continue;
    if (!best || ev.date < best) best = ev.date;
  }
  for (const ev of superCupState(g).events) if (ev.key === 'uefa') for (const m of ev.matches) if ((m.home === id || m.away === id) && m.date >= start && (!best || m.date < best)) best = m.date;
  return best;
}
/** Meldefrist (Tag vor dem ersten Spiel des Wettbewerbs); null = kein Termin bekannt. */
export function compDeadline(g: Game, key: CompKey): string | null {
  const d = key === 'league' ? firstLeagueDate(g) : firstEuroDate(g);
  return d ? addDaysISO(d, -1) : null;
}

/** Ist die Liga-Meldung änderbar? */
export function leagueListOpen(g: Game): { open: boolean; youthOnly: boolean; text: string } {
  const dl = compDeadline(g, 'league');
  if (!dl || today(g) <= dl) return { open: true, youthOnly: false, text: dl ? 'Bis zur Frist frei änderbar.' : 'Frei änderbar.' };
  if (inTransferWindow(today(g))) return { open: true, youthOnly: false, text: 'Wechselfenster offen: Nachmeldungen möglich.' };
  return { open: false, youthOnly: true, text: 'Nachmeldungen erst im nächsten Wechselfenster (Juli/August oder Januar); eigene Nachwuchsspieler bis 21 jederzeit.' };
}

/** Liga-Meldeliste speichern (Popup). Rückgabe: Fehlertext oder null. */
export function setLeagueList(g: Game, ids: string[]): string | null {
  const chk = checkLeagueList(g, ids);
  if (!chk.ok) return chk.errors[0] ?? 'Meldeliste ungültig.';
  const o = leagueListOpen(g);
  if (!o.open) {
    const before = new Set(leagueRegistered(g));
    const bad = ids.map((id) => regPlayer(g, id)).filter((p): p is Player => !!p && !before.has(p.id) && !ownYouth(g, p));
    if (bad.length) return `${o.text} Nicht möglich: ${bad.map((p) => p.lastName).join(', ')}.`;
  }
  const s = regState(g);
  s.league = { ...splitIds(g, ids), at: today(g), auto: false, seen: [...me(g).playerIds] };
  return null;
}

// ------------------------------------------------------------------ Gemeinsam (Popup)
export function compList(g: Game, key: CompKey): string[] {
  if (key !== 'league') return euroAList(g);
  const s = regState(g);
  const youth = (s.league?.at ? (s.league.youth ?? []) : suggestLeagueList(g)).filter((id) => inYouth(g, id) && !!regPlayer(g, id));
  return [...leagueRegistered(g), ...youth];
}
export function compSuggest(g: Game, key: CompKey): string[] {
  return key === 'league' ? suggestLeagueList(g) : suggestEuroList(g);
}
export function compOpen(g: Game, key: CompKey): { open: boolean; text: string } {
  return key === 'league' ? leagueListOpen(g) : euroListOpen(g);
}
/** Ganzer Kader gemeldet, keine Auswahl (Europapokal vor 1999/2000). */
export const compWholeSquad = (g: Game, key: CompKey) => key === 'euro' && euroRulesFor(seasonYear(g)).listMax == null;

export function compCheck(g: Game, key: CompKey, ids: string[]): RegCheck {
  if (key === 'league') return checkLeagueList(g, ids);
  const year = seasonYear(g);
  const r = euroRulesFor(year);
  const e = checkEuroList(g, ids);
  const counters: RegCounter[] = [{ key: 'size', label: r.listMax != null ? 'A-Liste' : 'Gemeldet (ganzer Kader)', value: `${e.count}${e.effMax != null ? ` / ${e.effMax}` : ''}`, ok: e.effMax == null || e.count <= e.effMax }];
  const errors: string[] = [];
  const warnings: string[] = [];
  if (r.listMax != null) {
    counters.push({ key: 'gk', label: `Torhüter (mind. ${r.minGK ?? 2})`, value: `${e.gk}`, ok: e.gk >= (r.minGK ?? 2) });
    if (e.reason) errors.push(e.reason);
    if (e.gk < (r.minGK ?? 2) && !e.reason) warnings.push('Der Kader hat zu wenig Torhüter für die Pflicht des Europaverbands.');
  }
  if (r.homegrown) {
    counters.push({ key: 'local', label: 'Homegrown (davon im Verein)', value: `${e.assoc}/${e.needAssoc} (${e.club}/${e.needClub})`, ok: e.club >= e.needClub && e.assoc >= e.needAssoc, soft: true });
    if (e.club < e.needClub || e.assoc < e.needAssoc) warnings.push('Unbesetzte Homegrown-Plätze verkleinern die A-Liste.');
  }
  if (r.matchForeign != null) {
    const f = ids.map((id) => g.players[id]).filter((p) => p && countsAsForeign(p, year, true)).length;
    counters.push({ key: 'match', label: `Ausländer (je Spiel ${r.matchForeign})`, value: `${f}`, ok: true, info: true });
  }
  return { counters, errors, warnings, ok: errors.length === 0, effMax: e.effMax, count: e.count };
}

export function compSave(g: Game, key: CompKey, ids: string[]): string | null {
  if (key === 'league') return setLeagueList(g, ids);
  if (compWholeSquad(g, key)) { const s = regState(g); s.euroAt = today(g); s.euroAuto = false; return null; }
  return setEuroList(g, ids);
}

export const compConfirmed = (g: Game, key: CompKey) => (key === 'league' ? leagueConfirmed(g) : !!regState(g).euroAt);

/** Regeltexte für das Popup. */
export function compRuleTexts(g: Game, key: CompKey): string[] {
  const year = seasonYear(g);
  if (key === 'euro') return [euroRulesFor(year).text];
  const r = homeRules(year);
  const out = [r.text];
  if (r.workPermit) out.push(permitRuleText(r.permitRule));
  if (r.minNational != null || r.local || r.contractForeign != null) out.push('Kaderauflagen prüft die Liga nach jedem Wechselfenster (1.9. und 1.2.); Verstöße kosten eine Geldstrafe.');
  out.push('Nachmeldungen nur im Wechselfenster; eigene Nachwuchsspieler bis 21 jederzeit. Nicht Gemeldete sind in Liga, Pokal und Gipfelpokal nicht spielberechtigt.');
  out.push('Jugendspieler ab dem Mindestalter der Profis und Spieler der zweiten Mannschaft lassen sich mitmelden: Sie zählen als Lizenzspieler für die Kaderauflagen und spielen bei den Profis, sobald du sie verfügbar machst oder hochziehst.');
  return out;
}

export interface RegRow {
  key: CompKey; label: string; sub: string; status: RegStatus; statusText: string;
  deadline: string | null; open: boolean; count: number; max: number | null;
}
/** Zeilen der Box „Registrierung“ (Liga immer, Europapokal wenn dabei). */
export function regRows(g: Game): RegRow[] {
  const rows: RegRow[] = [];
  const year = seasonYear(g);
  const add = (key: CompKey, label: string, sub: string) => {
    const ids = compList(g, key);
    const chk = compCheck(g, key, ids);
    const conf = compConfirmed(g, key);
    const bad = chk.counters.some((c) => !c.ok && !c.info && !c.soft);
    const status: RegStatus = !conf ? 'offen' : bad ? 'fehler' : 'gemeldet';
    const s = regState(g);
    const auto = key === 'league' ? s.league?.auto : s.euroAuto;
    rows.push({
      key, label, sub, status, deadline: compDeadline(g, key), open: compOpen(g, key).open, count: chk.count, max: chk.effMax,
      statusText: status === 'offen' ? 'offen' : status === 'fehler' ? 'Fehler' : auto ? 'gemeldet (Trainerteam)' : 'gemeldet',
    });
  };
  add('league', g.leagues?.playerDivision?.name ?? 'Liga', 'auch Landespokal und Gipfelpokal');
  if (ownInEurope(g)) {
    const comp = (['ec', 'cwc', 'uefa'] as const).find((k) => inEuroCup(g.euroCups?.[k], g.managedClubId));
    add('euro', comp ? euroCompName(comp, year) : 'Europapokal', compWholeSquad(g, 'euro') ? 'ganzer Kader' : `A-Liste, ${euroRulesFor(year).listMax} Spieler`);
  }
  return rows;
}

// ------------------------------------------------------------------ Tageslauf
function coMessage(g: Game, d: string, subject: string, body: string): void {
  pushMessage(personOf(g).messages, makeMessage({ date: d, category: 'general', from: 'Co-Trainer', subject, shortText: body.split('\n')[0], bodyText: body }));
}

/** Täglich: Frist → Trainerteam meldet; Neuzugänge auf offene Listen nachmelden. */
export function regCompsDaily(g: Game, d: string): void {
  const s = regState(g);
  const c = me(g);
  if (!c) return;
  const dl = compDeadline(g, 'league');
  if (!s.league?.at && dl && d >= dl) {
    const sp = splitIds(g, suggestLeagueList(g));
    s.league = { ...sp, at: d, auto: true, seen: [...c.playerIds] };
    const yt = sp.youth.length ? ` Dazu ${sp.youth.length} aus Jugend und zweiter Mannschaft für die Kaderauflagen.` : '';
    coMessage(g, d, 'Kader für die Saison gemeldet', `Die Meldefrist für ${g.leagues?.playerDivision?.name ?? 'die Liga'} lief heute ab. Ich habe ${sp.ids.length} Spieler nach meinem Vorschlag gemeldet.${yt}\nÄnderungen sind im Wechselfenster möglich: Kader › Kader, Box „Registrierung“.`);
  } else if (s.league?.at) {
    const seen = new Set(s.league.seen ?? []);
    // Abgestellte Jugendspieler nicht dauerhaft nachmelden (spielberechtigt über `leagueRegistered`).
    const fresh = c.playerIds.filter((id) => !seen.has(id) && !s.league!.ids.includes(id) && !g.players[id]?.youthCall);
    if (fresh.length) {
      const o = leagueListOpen(g);
      for (const id of fresh) {
        const p = g.players[id];
        if (!p || !(o.open || ownYouth(g, p))) continue;
        if (checkLeagueList(g, [...s.league.ids, id]).ok) s.league.ids.push(id);
      }
    }
    s.league.seen = [...c.playerIds];
  }
  if (!ownInEurope(g)) return;
  const de = compDeadline(g, 'euro');
  if (!s.euroAt && de && d >= de) {
    s.euroAt = d; s.euroAuto = true;
    if (!compWholeSquad(g, 'euro')) { s.euro = suggestEuroList(g); s.manual = true; }
    coMessage(g, d, 'Meldeliste für den Europapokal abgegeben', compWholeSquad(g, 'euro')
      ? 'Für den Europapokal ist der ganze Kader gemeldet. Ich habe die Meldung zur Frist bestätigt.'
      : `Die Frist des Europaverbands lief heute ab. Ich habe ${s.euro.length} Spieler nach meinem Vorschlag auf die A-Liste gesetzt.\nNachmeldungen gibt es erst wieder in der Winterpause: Kader › Kader, Box „Registrierung“.`);
  } else if (s.euroAt && s.manual && !compWholeSquad(g, 'euro')) {
    const o = euroListOpen(g);
    const seen = new Set(s.euroSeen ?? s.euro);
    if (o.open && !o.winter) for (const id of c.playerIds) if (!seen.has(id) && !s.euro.includes(id) && !g.players[id]?.youthCall && checkEuroList(g, [...s.euro, id]).ok) s.euro.push(id);
    s.euroSeen = [...c.playerIds];
  }
}
