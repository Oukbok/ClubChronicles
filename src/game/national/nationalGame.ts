// =============================================================================
// NATIONALMANNSCHAFTEN – Ablauf (Wunsch Pascal, #36). Optionales `game.national`.
// -----------------------------------------------------------------------------
// • Länderspielfenster je Saison fest nach Epoche (data/intlCalendar.ts `intlWindows`;
//   Liga, Pokal und Europapokal pausieren ab 1996/97 darin); alle Nationen spielen (Paarung
//   im Verband), Aufgebote aus der Spielwelt, Länderspiele/Tore an `Player.intl`.
//   Abgestellte Spieler sind vom Vortag bis zum letzten Spiel `availability =
//   'international'` (fehlen bei Spielen ihres Vereins), danach weniger frisch.
// • WM/EM: 25 Tage vor dem Anpfiff nominiert und komplett ausgespielt
//   (game/national/tournament.ts), Ergebnisse werden Tag für Tag sichtbar; die
//   Spieler sind ab 7 Tagen vor dem Anpfiff bis zum Aus ihrer Nation weg.
// • Folgen: Länderspiele erhöhen den Marktwert (Nationalspieler-Aufschlag),
//   ein starkes Turnier gibt einen Schub, der über zweieinhalb Jahre abklingt
//   (`intlValueFactor`, genutzt in engine/clubEconomy.ts `marketValueFor`).
//   Weltmeister/Europameister: Form und Moral hoch, dafür später im Training.
// • Kontinentalturniere (data/continentalCups.ts, Südamerika, Afrika, Asien, Nord-/
//   Mittelamerika, Ozeanien, Kontinentalmeister) laufen daneben in `cups` (optional),
//   gleicher Aufbau wie WM/EM; verteilte Turniere (`spread`, Hin- und Rückspiele über
//   Monate) ohne Abstellung, Einsätze werden am Ende gebucht.
// • Nachrichten nur für den eigenen Verein (Abstellungen, Nominierung, Turnier).
// Seite: views/stats/NationalView.tsx (Wettbewerbe › Nationalteams).
// =============================================================================
import { intlExperience } from '../../engine/experience';
import type { Player } from '../../types';
import type { Game } from '../state';
import { NATION_BY_CODE, confOf, nationExists, intlMatchLabel, squadSizeOf, tournamentsOfYear, type TournamentKind } from '../../data/nationalTeams';
import { activeNations, allStrengths, candidatesByNation, pickSquad, startingXI, type Cand } from './pool';
import { buildTournament, STAGE_LABEL, type NtMatch, type Tournament } from './tournament';
import { CHAMP_LABEL, KIND_CONF, KIND_SHORT, cupsStartingIn, isChampionResult } from '../../data/continentalCups';
import { HISTORIC_CUPS } from '../../data/continentalHistory';
import { WORLD_KINDS, isYouthKind } from '../../data/moreCups';
import { ageStrengths, pickAgeSquad } from './youthPool';
import { HISTORIC_TOURNAMENTS } from '../../data/nationalHistory';
import type { TournamentDef } from '../../data/nationalTeams';
import { addDaysISO } from '../../engine/trainingPlan';
import { intlWindows } from '../../data/intlCalendar';
import { hashStr, mulberry32, simMatchGoals } from '../../engine/leagues';
import { makeMessage, pushMessage } from '../../engine/messages';
import { injuryRateScale, rollInjury } from '../../engine/injuries';
import { recordInjury } from '../../engine/history';
import { marketValueFor } from '../../engine/clubEconomy';
export { intlValueFactor } from '../../engine/clubEconomy';
import { homeNat } from '../registrationGame';
import { countryInfo, countryOfNat } from '../../data/countryFlags';
import { moraleJolt } from '../moraleJolt';
import { nationalOnlyDaily } from './nationalOnly';
import { activeJob, nextCycleDef, bookOwnMatch, fixedTeamsFor, jobDaily, nationalVacancies, noteExpectations, tKey, tournamentJobDay } from './nationalJob';
import { jobSquadFor } from './nationalPick';
import { rankingDaily } from './ranking';
import { recordTournament, recordWindowMatches } from './intlRecord';
import { natTournamentName } from '../../data/competitions/overrides';
import { archiveTournament, type PastTournament } from './tournamentArchive';
import { fillById } from './fill';
import { natSalt } from './rngSalt';
import { campaignField, finishCampaigns, planCampaigns, playCampaignDate, type NlSeed, type QualCampaign } from './qualification';
import { personOf } from '../person';
import { tr } from '../../i18n';

export interface IntlWindow {
  from: string; dates: string[]; matches: NtMatch[]; label: string; squads: Record<string, string[]>; done?: boolean;
  /** Reiner Freundschafts-Termin (August/Februar/November 1998–2013): keine Qualifikation. */
  fr?: boolean;
}
export interface TournamentRecord { kind: TournamentKind; year: number; place: string; winner: string; runnerUp: string; home: string; topScorer?: [string, string, number] }
export interface NationalState {
  v: 1;
  season: string;
  windows: IntlWindow[];
  tourn: Tournament | null;
  archive: TournamentRecord[];
  /** Abgestellte volle Spieler: ID → bis (einschließlich). */
  away: Record<string, string>;
  /** Beendete Turniere, schlank (optional, tournamentArchive.ts – Wettbewerbe › WM/EM). */
  past?: PastTournament[];
  /** Kontinentalturniere, die gerade laufen oder kürzlich endeten (optional, 12/2026). */
  cups?: Tournament[];
  /** Qualifikationsgruppen und Nationenliga (optional, game/national/qualification.ts). */
  quals?: QualCampaign[];
  nlSeed?: NlSeed;
  /** Zufall der Länderspiele je Spielstand (optional, game/national/rngSalt.ts). */
  salt?: number;
}
type G = Game & { national?: NationalState };

const yearOf = (iso: string) => parseInt(iso.slice(0, 4), 10);
export const natName = (code: string) => { const k = countryOfNat(code); return k ? countryInfo(k).name : code; };

export function nationalState(g: Game): NationalState {
  const gg = g as G;
  if (!gg.national) gg.national = { v: 1, season: '', windows: [], tourn: null, archive: [], away: {} };
  return gg.national;
}

/** Zustand mit den Länderspielfenstern der laufenden Saison (plant sie beim ersten Zugriff). */
export function nationalSeason(g: Game): NationalState {
  const st = nationalState(g);
  if (st.season !== g.season) { st.season = g.season; st.windows = planWindows(g); }
  return st;
}

// -----------------------------------------------------------------------------
// Länderspielfenster
// -----------------------------------------------------------------------------
function planWindows(g: Game): IntlWindow[] {
  const y0 = parseInt(g.season.slice(0, 4), 10);
  const today = g.calendar.currentDate;
  const nextT = nextTournamentKind(y0);
  const out: IntlWindow[] = [];
  // Feste Termine je Epoche: Liga/Pokal/Europapokal richten sich danach (data/intlCalendar.ts).
  for (const w of intlWindows(y0)) {
    if (w.to < today) continue;
    out.push({
      from: w.from, dates: [...w.dates], matches: [], squads: {},
      label: w.friendly ? 'Freundschaftsspiel' : intlMatchLabel(w.dates[0], nextT),
      ...(w.friendly ? { fr: true } : {}),
    });
  }
  return out;
}

function nextTournamentKind(y0: number): TournamentKind | null {
  for (const y of [y0 + 1, y0 + 2]) {
    const t = tournamentsOfYear(y, hostPick)[0];
    if (t) return t.kind;
  }
  return null;
}

export function hostPick(kind: TournamentKind, year: number): string {
  const conf = WORLD_KINDS.includes(kind) || kind === 'MU' ? null : KIND_CONF[kind] ?? 'UEFA';
  const list = activeNations(year).filter((c) => !conf || confOf(NATION_BY_CODE[c], year) === conf);
  return list[hashStr(`${kind}${year}host`) % list.length];
}

/** Spielstart: Qualifikationsgruppen/Nationenliga, die schon laufen, sofort anlegen (bisherige Spieltage gespielt). */
export function startQualifications(g: Game): void {
  const today = g.calendar.currentDate;
  planCampaigns(g, nationalState(g), today, () => allStrengths(g, today), hostPick, (k, before) => lastChampion(g, nationalState(g), k, before));
}

/** Ausschluss für die Nominierung (true = nicht berufen): volle Spieler bei Verletzung/Sperre, Weltspieler nie ausgeschlossen. */
export const available = (g: Game) => (c: Cand) => {
  if (!c.full) return false;
  const p = g.players[c.id];
  return !p || !!p.injury || (p.availability !== 'available' && p.availability !== 'international');
};

/** Fenster beginnt: Aufgebote, Spiele (alle Nationen), Abstellung. */
function startWindow(g: Game, st: NationalState, w: IntlWindow): void {
  const year = yearOf(w.dates[0]);
  // Kopie: die eigene Nation des Nationaltrainers spielt mit deinem Aufgebot (game/national/nationalPick.ts).
  const strength = new Map(allStrengths(g, w.from));
  const r = mulberry32(hashStr(`${g.season}|${w.dates[0]}|lsp|${natSalt(st)}`));
  // Nationen bei einem laufenden Turnier (WM/EM/Kontinentalturnier, Abstellung am Stück) spielen kein Fenster.
  const atTourney = new Set<string>();
  for (const t of [st.tourn, ...(st.cups ?? [])]) {
    if (!t || t.spread || isYouthKind(t.kind)) continue;
    if (w.dates[w.dates.length - 1] >= addDaysISO(t.start, -7) && w.from <= t.end) for (const c of t.teams) atTourney.add(c);
  }
  const nats = activeNations(year).filter((c) => strength.has(c) && !atTourney.has(c));
  const size = Math.min(23, squadSizeOf(year));
  const squads = new Map<string, Cand[]>();
  for (const n of nats) {
    const own = jobSquadFor(g, n, `w:${w.dates[0]}`, w.from, size);
    if (own) strength.set(n, own.strength);
    const sq = own?.squad ?? pickSquad(g, n, w.from, size, available(g));
    squads.set(n, sq);
    w.squads[n] = sq.map((c) => c.id);
  }
  for (const date of w.dates) {
    // Erst Qualifikation/Nationenliga (qualification.ts), dann Freundschaftsspiele im Verband (Zufall je Termin).
    const busy = new Set<string>();
    if (!w.fr) for (const m of playCampaignDate(st, date, (c) => strength.get(c) ?? 60, r, busy)) {
      m.scorers = [...pickScorers(squads.get(m.a) ?? [], m.a, m.ga, r), ...pickScorers(squads.get(m.b) ?? [], m.b, m.gb, r)];
      w.matches.push(m);
    }
    const byConf = new Map<string, string[]>();
    for (const n of nats) { if (busy.has(n)) continue; const c = confOf(NATION_BY_CODE[n], year); byConf.set(c, [...(byConf.get(c) ?? []), n]); }
    for (const list of byConf.values()) {
      const l = [...list].sort(() => r() - 0.5);
      for (let i = 0; i + 1 < l.length; i += 2) {
        const a = l[i], b = l[i + 1];
        const res = simMatchGoals(strength.get(a)!, strength.get(b)!, r);
        const m: NtMatch = { date, stage: 'Freundschaftsspiel', a, b, ga: res.home, gb: res.away };
        m.scorers = [...pickScorers(squads.get(a) ?? [], a, m.ga, r), ...pickScorers(squads.get(b) ?? [], b, m.gb, r)];
        w.matches.push(m);
      }
    }
  }
  const job = activeJob(g);
  if (job) noteExpectations(job, w.matches, (c) => strength.get(c) ?? 60);
  const until = w.dates[w.dates.length - 1];
  for (const sq of squads.values()) for (const c of sq) if (c.full) st.away[c.id] = until;
  // Nachricht: eigene Abstellungen
  const own = [...squads.values()].flat().filter((c) => c.full && c.clubId === g.managedClubId);
  if (own.length) {
    pushMessage(personOf(g).messages, makeMessage({
      date: g.calendar.currentDate, category: 'general', from: 'Verband', subject: `Länderspiele: ${own.length} Spieler abgestellt`,
      shortText: own.map((c) => c.name).join(', '),
      bodyText: `Zu den Länderspielen am ${w.dates.map(fmtD).join(' und ')} (${w.label}) sind abgestellt:\n${own.map((c) => `• ${c.name} (${natName(c.nat)})`).join('\n')}\n\nSie fehlen dir bis einschließlich ${fmtD(until)} und kommen weniger frisch zurück. Überblick: Wettbewerbe › Nationalteams.`,
    }));
  }
}

/** Bilanz-Schlüssel eines Länderspiels: „Qualifikation EM 1976“ bzw. „Freundschaftsspiel 1975/76“. */
function windowCompKey(g: Game, m: NtMatch): string {
  const job = activeJob(g);
  const def = job ? nextCycleDef(job.nat, m.date) : null;
  if (/^(WM|EM)-Qualifikation/.test(m.stage) && def && m.stage.startsWith(def.kind)) return `Qualifikation ${tKey(def)}`;
  return `${m.stage} ${g.season}`;
}

const fmtD = (d: string) => `${d.slice(8, 10)}.${d.slice(5, 7)}.`;

const SCORE_W: Record<string, number> = { MS: 5, HS: 4, RA: 3.2, LA: 3.2, OM: 2.4, ZM: 1.1, RM: 1.6, LM: 1.6, DM: 0.6, IV: 0.45, LIB: 0.45, RV: 0.35, LV: 0.35, TW: 0 };
function pickScorers(squad: Cand[], nat: string, goals: number, r: () => number): [string, string][] {
  const xi = startingXI(squad);
  const out: [string, string][] = [];
  if (!xi.length) return out;
  for (let k = 0; k < goals; k++) {
    const tot = xi.reduce((a, c) => a + (SCORE_W[c.pos] ?? 1) * (c.ov / 80), 0);
    let x = r() * tot;
    const c = xi.find((y) => (x -= (SCORE_W[y.pos] ?? 1) * (y.ov / 80)) <= 0) ?? xi[xi.length - 1];
    out.push([c.id, nat]);
  }
  return out;
}

/** Länderspiel(e) verbuchen: Einsätze, Tore, Frische, kleine Verletzungsgefahr, Form. */
function bookMatches(g: Game, matches: NtMatch[], squads: Record<string, string[]>, today: string): void {
  recordWindowMatches(g, matches, squads); // Pflichtländerspiele für die Arbeitserlaubnis (intlRecord.ts)
  const r = mulberry32(hashStr(`${today}|ntbook|${natSalt(nationalState(g))}`));
  for (const m of matches) {
    for (const [nat, gf, ga] of [[m.a, m.ga, m.gb], [m.b, m.gb, m.ga]] as [string, number, number][]) {
      const ids = squads[nat] ?? [];
      const players = ids.map((id) => g.players[id]).filter((p): p is Player => !!p);
      const cands: Cand[] = players.map((p) => ({ id: p.id, name: p.fullName, nat, pos: p.naturalPosition, ov: p.overall, age: p.age, clubId: p.clubId, full: true }));
      const xi = new Set(startingXI(cands).map((c) => c.id));
      const bench = players.filter((p) => !xi.has(p.id)).sort(() => r() - 0.5).slice(0, 3).map((p) => p.id);
      for (const p of players) {
        if (!xi.has(p.id) && !bench.includes(p.id)) continue;
        const I = (p.intl ??= { caps: 0, goals: 0 });
        I.caps++; I.last = today.slice(0, 4);
        intlExperience(p, 1, xi.has(p.id));
        I.goals += (m.scorers ?? []).filter(([id]) => id === p.id).length;
        p.frische = Math.max(40, p.frische - (xi.has(p.id) ? 14 : 6));
        p.form = Math.max(0, Math.min(100, p.form + (gf > ga ? 2 : gf < ga ? -2 : 0)));
        // Echte Häufigkeit: 27,5 Verletzungen je 1000 Spielstunden ≈ 4 % je Spieler und Spiel [E11] (data/injuryCatalog.ts).
        if (g.injuriesEnabled && xi.has(p.id) && r() < 0.041 * injuryRateScale() && !p.injury) {
          const inj = rollInjury('match', today, p, r);
          inj.description = `${inj.description} (Länderspiel)`;
          p.injury = inj; p.availability = 'injured'; recordInjury(p, inj);
          if (p.clubId === g.managedClubId) {
            inj.told = true;
            pushMessage(personOf(g).messages, makeMessage({
              date: today, category: 'injury', from: 'Mannschaftsarzt', subject: `${p.fullName} verletzt von der Nationalmannschaft zurück`,
              shortText: `${inj.description}, ${inj.totalDays === 1 ? '1 Tag' : `${inj.totalDays} Tage`}`, bodyText: `${p.fullName} hat sich beim Länderspiel ${natName(m.a)} – ${natName(m.b)} verletzt: ${inj.description}. Ausfallzeit etwa ${inj.totalDays === 1 ? '1 Tag' : `${inj.totalDays} Tage`}.`,
            }));
          }
        }
      }
    }
  }
}

// -----------------------------------------------------------------------------
// Turniere
// -----------------------------------------------------------------------------
function maybeBuildTournament(g: Game, st: NationalState, today: string): void {
  const y = yearOf(today);
  for (const def of [...tournamentsOfYear(y, hostPick), ...tournamentsOfYear(y + 1, hostPick)]) {
    const nominate = addDaysISO(def.start, -25);
    if (today < nominate || today > def.end) continue;
    if (st.tourn && st.tourn.kind === def.kind && st.tourn.year === def.year) return;
    if (st.archive.some((a) => a.kind === def.kind && a.year === def.year)) return;
    if (st.tourn?.done) archiveTournament(st, st.tourn); // ältere Spielstände: letztes Turnier vor dem Überschreiben sichern
    st.tourn = setupTournament(g, st, def, today, fixedTeamsFor(g, def) ?? campaignField(st, def, today, () => allStrengths(g, today)) ?? undefined);
    return;
  }
}

/** Kontinentalturniere: 25 Tage vor dem Anpfiff aufbauen (neben WM/EM, `st.cups`). */
function maybeBuildCups(g: Game, st: NationalState, today: string): void {
  const y = yearOf(today);
  const cups = (st.cups ??= []);
  for (const def of [...cupsStartingIn(y, hostPick), ...cupsStartingIn(y + 1, hostPick)]) {
    if (today < addDaysISO(def.start, -25) || today > def.end) continue;
    if (cups.some((t) => t.kind === def.kind && t.year === def.year) || (st.past ?? []).some((p) => p.kind === def.kind && p.year === def.year)) continue;
    cups.push(setupTournament(g, st, def, today, def.kind === 'KM' || def.kind === 'FI' ? championsField(g, st, def, today)
      : fixedTeamsFor(g, def) ?? campaignField(st, def, today, () => allStrengths(g, today)) ?? undefined));
  }
  // Beendete Turniere stehen im Archiv (`past`) – nach zwei Monaten aus `cups` nehmen.
  st.cups = cups.filter((t) => !t.done || t.end >= addDaysISO(today, -60));
}

/** Letzter Titelträger eines Turniers vor `before` (Spielstand, sonst echte Geschichte). */
export function lastChampion(g: Game, st: NationalState, kind: TournamentKind, before: string): string {
  let best: { end: string; w: string } | null = null;
  const consider = (end: string, w: string) => { if (w && end < before && (!best || end > best.end)) best = { end, w }; };
  for (const p of st.past ?? []) if (p.kind === kind) consider(p.end, p.winner);
  for (const a of st.archive) if (a.kind === kind) consider(`${a.year}-06-30`, a.winner);
  const startYear = g.startYear ?? parseInt(g.season.slice(0, 4), 10);
  if (!best) for (const h of [...HISTORIC_CUPS, ...HISTORIC_TOURNAMENTS]) if (h.kind === kind && h.year < startYear + 1 && h.winner) consider(`${h.year}-06-30`, h.winner);
  return (best as { end: string; w: string } | null)?.w ?? '';
}

/** Feld der Kontinentalmeister: Gastgeber, Welt- und Kontinentalmeister (Duell: Europa gegen Südamerika). */
function championsField(g: Game, st: NationalState, def: TournamentDef, today: string): string[] {
  const y = def.year;
  const kinds: TournamentKind[] = def.kind === 'FI' ? ['EM', 'SA'] : [...(y >= 1997 ? ['WM'] as TournamentKind[] : []), ...(y >= 1995 ? ['EM'] as TournamentKind[] : []), 'SA', 'AF', 'AS', 'NA', ...(y >= 1997 ? ['OC'] as TournamentKind[] : [])];
  const field: string[] = def.kind === 'FI' ? [] : def.hosts.filter((h) => nationExists(NATION_BY_CODE[h], y));
  for (const k of kinds) {
    const c = lastChampion(g, st, k, today);
    if (c && !field.includes(c) && NATION_BY_CODE[c] && nationExists(NATION_BY_CODE[c], y)) field.push(c);
  }
  // Doppelte Titelträger: mit den Stärksten auffüllen.
  if (field.length < def.teams && def.kind !== 'FI') {
    const strength = allStrengths(g, today);
    for (const [c] of [...strength.entries()].sort((a, b) => b[1] - a[1])) { if (field.length >= def.teams) break; if (!field.includes(c)) field.push(c); }
  }
  return field.slice(0, def.teams);
}

/** Turnier aufbauen: Feld, Aufgebote, Torschützen, Abstellung, Nachricht. */
function setupTournament(g: Game, st: NationalState, def: TournamentDef, today: string, fixed: string[] | undefined): Tournament {
    const y = yearOf(today);
    // Jugend- und Olympiaturniere (data/moreCups.ts): eigene Stärke und Jahrgangsaufgebote, keine Abstellung.
    const youth = isYouthKind(def.kind);
    const strength = new Map(youth ? ageStrengths(g, today, def) : allStrengths(g, today));
    const place = def.place || `in ${natName(def.hosts[0])}`;
    const size = squadSizeOf(def.year);
    // Nationaltrainer: deine Nation spielt mit deinem Turnieraufgebot (nur wenn qualifiziert, nur A-Team).
    const job = youth ? null : activeJob(g);
    const ownSq = job && (fixed ?? []).includes(job.nat) ? jobSquadFor(g, job.nat, `t:${tKey(def)}`, today, size) : null;
    if (ownSq && job) strength.set(job.nat, ownSq.strength);
    const t = buildTournament(def, strength, y, place, fixed, natSalt(st));
    const r = mulberry32(hashStr(`${def.kind}${def.year}|sc|${natSalt(st)}`));
    const sq = new Map<string, Cand[]>();
    for (const n of t.teams) {
      const s = ownSq && n === job?.nat ? ownSq.squad : youth ? pickAgeSquad(g, n, today, def, available(g)) : pickSquad(g, n, today, size, available(g));
      sq.set(n, s);
      t.squads[n] = s.map((c) => c.id);
      for (const c of s) t.names[c.id] = [c.name, c.pos, c.ov, c.clubId];
    }
    for (const m of t.matches) m.scorers = [...pickScorers(sq.get(m.a) ?? [], m.a, m.ga, r), ...pickScorers(sq.get(m.b) ?? [], m.b, m.gb, r)];
    // Verteilte Turniere (Hin- und Rückspiele über Monate): keine Abstellung am Stück.
    const camp = addDaysISO(def.start, -7);
    if (!def.spread && !youth) for (const [n, s] of sq) for (const c of s) if (c.full) st.away[c.id] = `${camp}|${t.out[n]}`;
    const home = homeNat(g);
    const own = [...sq.values()].flat().filter((c) => c.full && c.clubId === g.managedClubId);
    const big = def.kind === 'WM' || def.kind === 'EM';
    // Kontinentalturnier ohne eigene Nation und ohne eigene Spieler: keine Nachricht.
    const homeIn = t.teams.includes(home);
    const homeCan = big ? def.kind === 'WM' || confOf(NATION_BY_CODE[home], def.year) === 'UEFA' : KIND_CONF[def.kind] === confOf(NATION_BY_CODE[home], def.year);
    if (!big && !homeIn && !own.length) return t;
    const name = natTournamentName(def.kind, def.year);
    const homeLine = homeIn ? `${natName(home)} ist qualifiziert.` : homeCan ? `${natName(home)} hat die Qualifikation verpasst.` : '';
    const away = youth
      ? 'Für dieses Turnier werden die Spieler nicht abgestellt – sie bleiben dir erhalten.'
      : def.spread
      ? 'Die Spiele sind über mehrere Monate verteilt und laufen neben der Saison – deine Spieler bleiben dir dabei erhalten.'
      : 'Sie reisen eine Woche vor dem Anpfiff ins Quartier und fehlen dir, bis ihre Mannschaft ausscheidet – mit einem starken Turnier steigt ihr Marktwert.';
    pushMessage(personOf(g).messages, makeMessage({
      date: today, category: 'media', from: 'Pressestelle', subject: `${name} ${def.year} ${t.place}: die Aufgebote stehen`,
      shortText: own.length ? `${own.length} Spieler von dir fahren hin.` : homeIn ? `${natName(home)} ist dabei.` : homeLine || `${t.teams.length} Mannschaften spielen um den Titel.`,
      bodyText: `Vom ${fmtD(def.start)}${def.start.slice(0, 4) !== def.end.slice(0, 4) ? def.start.slice(0, 4) : ''} bis ${fmtD(def.end)}${def.end.slice(0, 4)} spielen ${t.teams.length} Mannschaften ${t.place}.\n${homeLine}\n${own.length ? `\nAus deinem Kader nominiert:\n${own.map((c) => `• ${c.name} (${natName(c.nat)})`).join('\n')}\n\n${away}` : ''}\nSpielplan und Ergebnisse: Wettbewerbe › ${def.kind === 'WM' || def.kind === 'EM' ? def.kind : 'Kontinentalturniere'}.`,
    }));
    return t;
}

/** Ausscheiden in Worten („scheidet im Viertelfinale aus“, „wird Zweiter“). */
export function outPhrase(res: string): string {
  if (res === 'Vorrunde') return 'scheidet in der Vorrunde aus';
  if (res === 'Zweiter' || res === 'Dritter' || res === 'Vierter') return `wird ${res}`;
  if (res === 'Zwischenrunde') return 'scheidet in der Zwischenrunde aus';
  if (res === 'Finalrunde') return 'verpasst in der Finalrunde den Titel';
  if (res === 'Finale') return 'verliert das Finale';
  return `scheidet im ${res} aus`;
}
/** Gewicht eines Turniers für Marktwert-Schub (WM/EM voll, Kontinent weniger). */
const KIND_WEIGHT: Record<TournamentKind, number> = { WM: 1, EM: 1, SA: 0.75, AF: 0.6, AS: 0.55, NA: 0.5, OC: 0.35, KM: 0.5, FI: 0.3, NL: 0.5, NN: 0.35, OL: 0.4, MU: 0.4, GC: 0.3, SE: 0.25, EA: 0.3, U20: 0.25, U17: 0.15, U21: 0.3 };

function tournamentDaily(g: Game, st: NationalState, t: Tournament | null, today: string): void {
  if (!t || t.done) return;
  if (!isYouthKind(t.kind)) tournamentJobDay(g, t, today); // Nationaltrainer (nur A-Team): eigene Spiele, Aus/Titel bewerten
  const home = homeNat(g);
  // Eigene Nation: Aus oder Titel melden.
  if (t.teams.includes(home) && t.out[home] === addDaysISO(today, -1)) {
    const res = t.result[home];
    const title = isChampionResult(res);
    pushMessage(personOf(g).messages, makeMessage({
      date: today, category: 'media', from: 'Pressestelle', subject: title ? `${natName(home)} ist ${res}!` : `${KIND_SHORT[t.kind]} ${t.year}: Aus für ${natName(home)} (${res})`,
      shortText: title ? 'Das ganze Land feiert.' : isYouthKind(t.kind) ? 'Die Auswahl reist heim.' : 'Die Nationalspieler kehren heim.',
      bodyText: title ? `${natName(home)} gewinnt die ${natTournamentName(t.kind, t.year)} ${t.place}. Die Spieler kommen gefeiert zurück – die Begeisterung trägt durch die nächsten Wochen.` : `${natName(home)} ${outPhrase(res)}.${isYouthKind(t.kind) ? '' : ' Die Nationalspieler sind ab sofort zurück bei ihren Vereinen.'}`,
    }));
  }
  if (today <= t.end) return;
  // Turnier vorbei: Wirkungen buchen.
  const year = yearOf(t.end);
  // Jugend-/Olympiaturnier: keine A-Länderspiele, kein Marktwert-Schub.
  const sq: Record<string, string[]> = isYouthKind(t.kind) ? {} : t.squads;
  const games = t.matches;
  if (!isYouthKind(t.kind)) recordTournament(g, t); // Pflichtländerspiele für die Arbeitserlaubnis (intlRecord.ts)
  const w = KIND_WEIGHT[t.kind] ?? 1;
  const boostOf = (res: string) => w * (isChampionResult(res) ? 0.3 : res === 'Finale' || res === 'Zweiter' ? 0.2 : res === 'Halbfinale' || res === 'Finalrunde' || res === 'Dritter' || res === 'Vierter' ? 0.12 : res === 'Viertelfinale' || res === 'Zwischenrunde' ? 0.06 : 0.02);
  for (const [nat, ids] of Object.entries(sq)) {
    const res = t.result[nat] ?? 'Vorrunde';
    const ms = games.filter((m) => m.a === nat || m.b === nat);
    const xi = new Set(startingXI(ids.map((id) => g.players[id]).filter(Boolean).map((p) => ({ id: p.id, name: p.fullName, nat, pos: p.naturalPosition, ov: p.overall, age: p.age, clubId: p.clubId, full: true }))).map((c) => c.id));
    for (const id of ids) {
      const p = g.players[id];
      if (!p) continue;
      const goals = ms.reduce((a, m) => a + (m.scorers ?? []).filter(([s]) => s === id).length, 0);
      const apps = xi.has(id) ? ms.length : Math.round(ms.length / 3);
      const I = (p.intl ??= { caps: 0, goals: 0 });
      I.caps += apps; I.goals += goals; I.last = String(year);
      intlExperience(p, apps, xi.has(id), true);
      (I.tourn ??= []).push({ t: `${t.kind} ${t.year}`, res, apps, goals });
      if (I.tourn.length > 8) I.tourn.shift();
      const b = (xi.has(id) ? boostOf(res) : boostOf(res) / 3) + Math.min(0.15, goals * 0.025);
      if (b > (I.boost?.v ?? 0) * Math.max(0, 1 - (year - (I.boost?.year ?? year)) / 2.5)) I.boost = { v: Math.round(b * 100) / 100, year };
      p.frische = Math.min(p.frische, 70);
      if (isChampionResult(res)) { p.form = Math.min(100, p.form + 6); if (p.clubId === g.managedClubId) moraleJolt(g, p, 8, `${res} geworden`); }
      p.contract.transferValue = marketValueFor(p, year);
    }
  }
  if (t.kind === 'WM') {
    // WM-Runde der Auf-/Abwertung: nur Teilnehmer aus den spielbaren Ligen (game/dayEvents.ts).
    const only: Record<string, { apps: number; goals: number; res?: string }> = {};
    for (const [nat, ids] of Object.entries(sq)) for (const id of ids) {
      const tl = g.players[id]?.intl?.tourn; const last = tl?.[tl.length - 1];
      if (last && last.t === `WM ${t.year}`) only[id] = { apps: last.apps, goals: last.goals, res: t.result[nat] };
    }
    if (Object.keys(only).length) g.wmRound = { due: addDaysISO(today, 1), year: t.year, only };
  }
  const scorers = new Map<string, number>();
  for (const m of games) for (const [id] of m.scorers ?? []) scorers.set(id, (scorers.get(id) ?? 0) + 1);
  const top = [...scorers.entries()].sort((a, b) => b[1] - a[1])[0];
  st.archive.push({
    kind: t.kind, year: t.year, place: t.place, winner: t.winner, runnerUp: t.runnerUp, home: t.result[home] ?? 'nicht qualifiziert',
    topScorer: top ? [t.names[top[0]]?.[0] ?? '', Object.entries(t.squads).find(([, ids]) => ids.includes(top[0]))?.[0] ?? '', top[1]] : undefined,
  });
  archiveTournament(st, t);
  t.done = true;
  if (t.kind === 'WM' || t.kind === 'EM') nationalVacancies(g, t, today); // Verbände suchen Nachfolger → evtl. Angebot an dich
}

// -----------------------------------------------------------------------------
// Tagesablauf (day.ts)
// -----------------------------------------------------------------------------
export function nationalDaily(g: Game, today: string): void {
  const st = nationalSeason(g);
  jobDaily(g, st.windows, today); // Nationaltrainer: Nominierungstermine, Qualifikation
  nationalOnlyDaily(g, today); // nur Nationaltrainer: nach dem Amtsende ein neues Angebot (nationalOnly.ts)
  planCampaigns(g, st, today, () => allStrengths(g, today), hostPick, (k, before) => lastChampion(g, nationalState(g), k, before)); // Qualifikationsgruppen/Nationenliga anlegen (qualification.ts)
  finishCampaigns(st, today, () => allStrengths(g, today));
  maybeBuildTournament(g, st, today);
  maybeBuildCups(g, st, today);
  for (const w of st.windows) {
    if (w.done) continue;
    if (today === w.from && !w.matches.length) startWindow(g, st, w);
    for (const d of w.dates) if (d === addDaysISO(today, -1) && w.matches.length) {
      bookMatches(g, w.matches.filter((m) => m.date === d), w.squads, d);
      for (const m of w.matches) if (m.date === d) bookOwnMatch(g, m, windowCompKey(g, m), /^(WM|EM)-Qualifikation/.test(m.stage));
    }
    if (today > w.dates[w.dates.length - 1]) w.done = true;
  }
  tournamentDaily(g, st, st.tourn, today);
  for (const c of st.cups ?? []) tournamentDaily(g, st, c, today);
  rankingDaily(g, st, today, () => allStrengths(g, today)); // Weltrangliste: gestrige Länderspiele (Elo), Ausgabe am Monatsersten (ranking.ts)
  // Abstellungen: weg setzen bzw. zurück. Hat der Verein heute ein Pflichtspiel (z. B. Pokalfinale
  // während eines Turniers), spielt der Spieler für ihn – der Verband gibt ihn frei.
  // Die Spiele eines Tages laufen in processDay VOR diesem Schritt (dayEvents.ts): Freigabe deshalb schon am
  // Vortag (Kontrolllauf 11/2026: Pokalspiele im Länderspielfenster liefen mit 4–5 Spielern, die Engine brach ab).
  const playing = new Set<string>();
  if (Object.keys(st.away).length) {
    const tomorrow = addDaysISO(today, 1);
    const on = (d?: string) => d === today || d === tomorrow;
    const add = (h: string, a: string) => { playing.add(h); playing.add(a); };
    for (const m of g.fixtures) if (on(m.date)) add(m.homeClubId, m.awayClubId);
    for (const r of g.cup?.rounds ?? []) for (const t of r.ties ?? []) {
      if (on(t.date)) add(t.homeClubId, t.awayClubId);
      for (const l of t.legs ?? []) if (on(l.date)) add(l.home, l.away);
    }
    for (const cup of Object.values(g.euroCups ?? {})) for (const r of cup?.rounds ?? []) for (const t of r.ties ?? []) {
      if (on(t.date)) add(t.homeClubId, t.awayClubId);
      for (const l of t.legs ?? []) if (on(l.date)) add(l.home, l.away);
    }
  }
  for (const [id, span] of Object.entries(st.away)) {
    const p = g.players[id];
    const [from, to] = span.includes('|') ? span.split('|') : [today, span];
    if (!p || today > to) {
      if (p?.availability === 'international') p.availability = 'available';
      delete st.away[id];
      continue;
    }
    if (playing.has(p.clubId)) { if (p.availability === 'international') p.availability = 'available'; continue; }
    if (today >= from && p.availability === 'available') p.availability = 'international';
  }
}

// -----------------------------------------------------------------------------
// Anzeige
// -----------------------------------------------------------------------------
export interface NatMatchRow extends NtMatch { label: string }
/** Länderspiele einer Nation (bisherige Saison + Turnier), neueste zuerst, nur bis heute. */
export function nationMatches(g: Game, nat: string): NatMatchRow[] {
  const st = nationalState(g);
  const today = g.calendar.currentDate;
  const rows: NatMatchRow[] = [];
  for (const w of st.windows) for (const m of w.matches) if ((m.a === nat || m.b === nat) && m.date <= today) rows.push({ ...m, label: m.stage });
  for (const t of [st.tourn, ...(st.cups ?? [])]) if (t) for (const m of t.matches) if ((m.a === nat || m.b === nat) && m.date <= today) rows.push({ ...m, label: `${KIND_SHORT[t.kind]} · ${STAGE_LABEL[m.stage] ?? m.stage}` });
  return rows.sort((a, b) => b.date.localeCompare(a.date));
}

/** Turnier für die Anzeige einer Nation: laufendes/letztes mit ihr, sonst WM/EM (ab Nominierung). */
export function relevantTournament(g: Game, nat: string): Tournament | null {
  const st = nationalState(g);
  const today = g.calendar.currentDate;
  const open = [st.tourn, ...(st.cups ?? [])].filter((t): t is Tournament => !!t && today >= t.nominate);
  const withNat = open.filter((t) => t.teams.includes(nat) && today <= addDaysISO(t.end, 45)).sort((a, b) => b.start.localeCompare(a.start));
  return withNat[0] ?? (st.tourn && today >= st.tourn.nominate ? st.tourn : null);
}

/** Nächste Termine (Fenster / Turnier). */
/** `text` bleibt deutsch (für Abfragen), `shown` ist in Teilen übersetzt – zusammengesetzt findet die Übersetzung den Satz nicht. */
export function upcoming(g: Game): { date: string; text: string; shown: string; hosts?: string[] }[] {
  const st = nationalState(g);
  const today = g.calendar.currentDate;
  const out: { date: string; text: string; shown: string; hosts?: string[] }[] = [];
  for (const w of st.windows) if (w.dates[0] >= today) {
    const dates = ` (${w.dates.map(fmtD).join(', ')})`;
    out.push({ date: w.dates[0], text: w.label + dates, shown: tr(w.label) + dates });
  }
  const y = yearOf(today);
  const home = homeNat(g);
  const homeConf = confOf(NATION_BY_CODE[home], y);
  for (const def of [y, y + 1, y + 2].flatMap((yy) => [...tournamentsOfYear(yy, hostPick), ...cupsStartingIn(yy, hostPick).filter((c) => KIND_CONF[c.kind] === homeConf)])) {
    if (def.end >= today) {
      const name = natTournamentName(def.kind, def.year), place = def.place || `in ${natName(def.hosts[0])}`;
      out.push({ date: def.start, text: `${name} ${def.year} ${place}`, shown: `${tr(name)} ${def.year} ${tr(place)}`, hosts: def.hosts });
    }
  }
  return out.sort((a, b) => a.date.localeCompare(b.date)).slice(0, 6);
}

/** Aktuelles bzw. letztes Aufgebot einer Nation (Namen, Stärke, Verein, Kennung voll/Welt). */
export function currentSquad(g: Game, nat: string): { id: string; name: string; pos: string; ov: number; clubId: string; full: boolean }[] {
  const st = nationalState(g);
  const today = g.calendar.currentDate;
  const t = [st.tourn, ...(st.cups ?? [])].find((x) => x && !x.done && today >= x.nominate && x.squads[nat]) ?? null;
  let ids = t?.squads[nat];
  if (!ids) ids = [...st.windows].reverse().find((w) => w.squads[nat]?.length && w.from <= today)?.squads[nat];
  const cand = candidatesByNation(g).get(nat) ?? [];
  const byId = new Map(cand.map((c) => [c.id, c]));
  const list = ids ? ids.map((id) => byId.get(id) ?? (t?.names[id] ? { id, name: t.names[id][0], pos: t.names[id][1], ov: t.names[id][2], clubId: t.names[id][3], full: !!g.players[id] } : fillById(id, yearOf(today)))).filter(Boolean) as Cand[]
    : pickSquad(g, nat, today);
  return list.map((c) => ({ id: c.id, name: c.name, pos: c.pos, ov: c.ov, clubId: c.clubId, full: !!g.players[c.id] }));
}
