// =============================================================================
// MatchSim – Minute-für-Minute-Simulation eines Spiels.
// Dieselbe Klasse dient der Schnellsimulation (runToEnd) und dem Textmodus
// (step() je Minute + Eingriffe des Trainers). Ergebnisse werden in finish()
// identisch verbucht.
// =============================================================================
import { applyTraitMinute, initTraits } from './traitMods';
import { TAKER_KINDS, firstPresent, takerOrder } from '../setPieceOrder'; // Reihenfolgen Kapitän/Standards (Wunsch Pascal)
import { simulateSeatSales, type SeatSale } from '../seating';
import { attendanceRestriction } from '../../data/history';
import type { Club, InjurySeverity, Player, Position } from '../../types';
import { POSITION_GROUPS } from '../../types';
import { mirrorPosition, positionSuitability } from '../positions';
import { eraRules, MAX_SUB_ENTRIES, seasonYearOf, type EraRules } from './era';
import { bench, emptyStats, subEntries, fieldPlayers, initRefs, lineupChanged, onPitch, refresh, tacticsOf, type TeamState } from './state';
import { energyDrain, ENERGY_FLOOR, makeMPlayer, matchBase, rating, resolveLineup } from './team';
import { teamMoodFactor } from './teamMood';
import { AI_TIRED_BELOW, AI_TIRED_NEED } from './fatigue';
import { openPlayFoul, maybeInjury, shootoutKick } from './actions';
import { aerial, attack } from './attack';
import { aerialSkill, countDuel, dayForm, dribbleSkill, duelP, duelSkill, refreshSkills, tackleSkill } from './skills';
import type { MPlayer, Mentality, ShoutId, Side, SimEvent, SimEventKind, TeamStats as TeamStatsT, TeamTalk } from './types';
import { assistantCoach, warmBeforeSub } from './sideline';
import { giveShout, shoutsLeft } from './shouts';
import { other } from './types';
import { NEUTRAL_TRAITS, teamworkBias, workRateF } from './traits';
import { aiFocus, dBias, linkMarks, wantsMarks } from './instr';
import { minutesHunger } from '../squadRoles';
import { aiHalftimeTalk } from './aiTalk';
import { aiPrepOf } from './aiPrep';
import { aiCoverShape, teamLanes, teamPress } from './cover';
import { airBias, duelCtrlF } from './physical';

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Wetter eines Spieltags fest aus Datum und Heimverein (Vorschau, Kartenverkauf). */
export function fixedWeather(date: string, homeId: string): Weather {
  const key = `wx:${date}:${homeId}`;
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) { h ^= key.charCodeAt(i); h = Math.imul(h, 16777619); }
  return rollWeather(date, mulberry32(h >>> 0));
}

export type Phase = 'pre' | 'play' | 'halftime' | 'et_break' | 'et_half' | 'shootout' | 'done';
export type Weather = 'sonnig' | 'bewoelkt' | 'regen' | 'schnee' | 'hitze' | 'wind' | 'nebel';

export interface SimOptions {
  seed?: number;
  date?: string;
  year: number;
  knockout?: boolean;
  /** Seiten, die der Mensch im Textmodus selbst coacht (keine KI-Wechsel). */
  humanSides?: Side[];
  /** Vereine, deren gespeicherte Aufstellung gilt (sonst KI-Aufstellung). */
  humanClubIds?: string[];
  /** Live-Modus (Textmodus): auch ruhige Minuten als Ereignis melden. */
  live?: boolean;
  /** Wettbewerb (Europapokal: ab 1998 nur Sitzplätze). */
  competition?: 'Liga' | 'Pokal' | 'Europapokal';
  /** K.-o.-Regel im Detail (Rückspiel mit Gesamtstand, Wiederholungsspiel statt Elfmeter). */
  ko?: KoRule;
  /** Bedeutung des Spiels 0–1 (z. B. Titel-/Abstiegsentscheidung), zusätzlich zu Derby/Pokal/Europapokal. */
  stakes?: number;
  /** Wetter vorgeben (Vorschau „Nächstes Spiel“, game/prematch.ts); sonst ausgewürfelt. */
  weather?: Weather;
  /** Vorbereitung auf den Gegner (game/oppReport.ts `prepBonusOf`): Anteil auf die Tagesform je Seite, z. B. 0,02. */
  prep?: Partial<Record<Side, number>>;
}

/**
 * K.-o.-Regel eines Spiels. Ohne Angabe gilt bei `knockout`: Verlängerung, dann Elfmeter.
 *   prev        Rückspiel: Tore [dieses Heimteams, dieses Gastteams] im Hinspiel
 *   awayGoals   Auswärtstorregel bei Gleichstand (auch in der Verlängerung)
 *   extraTime   Verlängerung bei Gleichstand (Standard true)
 *   shootout    Elfmeterschießen nach der Verlängerung (false = Wiederholungsspiel)
 */
export interface KoRule { prev?: [number, number]; awayGoals?: boolean; extraTime?: boolean; shootout?: boolean }

const PERIOD_END = [0, 45, 90, 105, 120];
/** Hintergrund-Zweikämpfe je Minute (dazu kommen die Duelle der Angriffe). */
const BG_DUELS = 1;
/** Angriffe ins letzte Drittel je Minute und Team (Grundwert). */
// (Nov. 2026, Energie Stufe 2: −1,7 %, weil frische Spieler bis Energie 80 nichts mehr verlieren und Schützen
// gegen den kaum müden Torwart etwas besser abschließen – sonst +3 % Tore und Schüsse.)
const ATTACK_PACE = 0.398;
const bgRole = (m: MPlayer) => (m.group === 'MID' ? 1.4 : m.group === 'ATT' ? 1 : 0.9);
/** Schnelle Auswahl nach Rolle für Hintergrund-Zweikämpfe (ohne Zwischenarrays). */
function bgPick(ms: MPlayer[], r: number): MPlayer {
  let sum = 0;
  for (let i = 0; i < ms.length; i++) sum += bgRole(ms[i]);
  let x = r * sum;
  for (let i = 0; i < ms.length; i++) { x -= bgRole(ms[i]); if (x <= 0) return ms[i]; }
  return ms[ms.length - 1];
}

/**
 * Schongang (12/2026, Wunsch Pascal): Wer mit drei oder mehr Toren führt, nimmt Tempo raus – Kräfte sparen,
 * Ball laufen lassen, Spieler schonen. Angriffsrate −15 % je Tor über zwei Vorsprung, höchstens −45 %.
 */
export const EASE_STEP = 0.15, EASE_FLOOR = 0.55;
export const easeOff = (lead: number): number => (lead >= 3 ? Math.max(EASE_FLOOR, 1 - EASE_STEP * (lead - 2)) : 1);

/**
 * Sahnetag des Außenseiters (12/2026, Wunsch Pascal: „Außenseiter sollen wie im Pokal hin und wieder eine
 * Mini-Chance haben“). Ab UPSET_MIN_GAP Stärkeunterschied hat der Schwächere mit kleiner Wahrscheinlichkeit
 * seinen Tag (Kampf, Euphorie) und der Favorit unterschätzt ihn: der Unterschied schrumpft für dieses Spiel
 * um 90–130 % (je zur Hälfte hoch und runter; Chance 21 % bei 15 Punkten Unterschied, fällt auf 8 % ab 37). Eigener Zufall aus dem Startwert – die übrige Zufallsfolge
 * bleibt gleich. Gemessen (tests/gapbench.ts): Unterschied 20 ≈ 6 % Niederlagen des Favoriten, 35–45 ≈ 1–3 % (echte Pokalspiele
 * Erstligist gegen Unterklassige ≈ 10 %, Spitzenklub gegen Amateure ≈ 2–3 %).
 */
export const UPSET_MIN_GAP = 15;
export const upsetChance = (gap: number): number => (gap < UPSET_MIN_GAP ? 0 : Math.max(0.08, Math.min(0.25, 0.3 - gap * 0.006)));
/** Stärkeunterschied vor dem Sahnetag (letztes erzeugtes Spiel, nur für Messungen tests/gapbench.ts). */
export const START_GAP = { v: 0 };
function underdogDay(H: TeamState, A: TeamState, seed: number): Side | null {
  const avg = (t: TeamState) => onPitch(t).reduce((x, m) => x + rating(m), 0) / 11;
  const h = avg(H), a = avg(A), gap = Math.abs(h - a);
  START_GAP.v = gap;
  const r = mulberry32((seed ^ 0x5bd1e995) >>> 0);
  if (r() >= upsetChance(gap)) return null;
  const close = (0.9 + r() * 0.4) * gap / 2;
  const [U, F, us, fs] = h < a ? [H, A, h, a] : [A, H, a, h];
  for (const m of U.players) m.cond *= 1 + close / Math.max(1, us);
  for (const m of F.players) m.cond *= 1 - close / Math.max(1, fs);
  U.dirty = true; F.dirty = true; refreshSkills();
  return U.side;
}

export class MatchSim {
  readonly home: TeamState;
  readonly away: TeamState;
  readonly rng: () => number;
  /** Startwert der Zufallsfolge (auch für den Kommentar, damit er nicht von der Uhrzeit abhängt). */
  readonly seed: number;
  readonly era: EraRules;
  readonly year: number;
  readonly date?: string;
  readonly knockout: boolean;
  readonly ko?: KoRule;
  readonly derby: boolean;
  readonly weather: Weather;
  readonly live: boolean;
  readonly attendance: number;
  /** Verkauf je Platzkategorie (für die Buchung, nicht im Spielstand). */
  readonly seatSale: SeatSale;
  minute = 0;
  stoppage = 0;
  period: 1 | 2 | 3 | 4 | 5 = 1;
  phase: Phase = 'pre';
  readonly added = [0, 0, 0, 0, 0];
  readonly events: SimEvent[] = [];
  readonly momentum: number[] = [];
  /** Außenseiter mit Sahnetag (underdogDay), sonst null. */
  upset: Side | null = null;
  mom = 0;
  /** Bedrohung der Minute (für Druckphasen). */
  pulse = 0;
  halftimeScore: [number, number] = [0, 0];
  readonly injuries = new Map<string, InjurySeverity>();
  /** Diagnose und Ausfalltage je Verletztem (engine/injuries.ts). */
  readonly injuryInfo = new Map<string, { code: string; days: number }>();
  shoot = { home: 0, away: 0, kicksH: 0, kicksA: 0, next: 'home' as Side, done: false };
  private seq = 0;
  private incidents = 0;
  /** Vorbereitung je Seite (SimOptions.prep). */
  readonly prep: Partial<Record<Side, number>>;

  constructor(homeClub: Club, awayClub: Club, readonly players: Record<string, Player>, opts: SimOptions) {
    const seed = opts.seed ?? Math.floor(Math.random() * 0xffffffff);
    this.seed = seed >>> 0;
    this.rng = mulberry32(seed);
    this.year = opts.year;
    this.date = opts.date;
    // Regeln gelten je Saison (Videobeweis ab 2017/18, fünf Wechsel ab 2020/21 …), nicht ab Januar.
    this.era = eraRules(opts.date ? seasonYearOf(opts.date) : opts.year);
    this.knockout = !!opts.knockout || !!opts.ko;
    this.ko = opts.ko;
    this.live = !!opts.live;
    this.derby = !!homeClub.city && homeClub.city === awayClub.city;
    this.stakes = Math.min(1, (this.derby ? 0.5 : 0) + (this.knockout ? 0.5 : 0) + (opts.competition === 'Europapokal' ? 0.4 : 0) + (opts.stakes ?? 0));
    const rolled = rollWeather(opts.date, this.rng); // Zufallsfolge bleibt gleich, auch mit Vorgabe
    // Eigenes Stadion (Blöcke): Wetter fest aus Datum und Verein wie in der Vorschau (game/matchWeather.ts),
    // damit Kartenverkauf und Prognose dasselbe Wetter rechnen.
    this.weather = opts.weather ?? (homeClub.stadium.blocks?.length && opts.date ? fixedWeather(opts.date, homeClub.id) : rolled);
    const month = opts.date ? Number(opts.date.slice(5, 7)) : 9;
    // Zuschauer je Platzkategorie (engine/seating.ts): eigene Nachfrage für Steh, Sitz, Dach, Premium,
    // Business, Logen und Gästeblock; im Europapokal ab 1998/99 nur Sitzplätze.
    this.seatSale = simulateSeatSales(homeClub, awayClub, {
      year: opts.year, date: opts.date, away: awayClub, derby: this.derby, weather: this.weather, month,
      euro: opts.competition === 'Europapokal', cup: opts.competition === 'Pokal', restriction: attendanceRestriction(opts.date),
    }, this.rng);
    this.attendance = this.seatSale.attendance;
    const humanSides = new Set(opts.humanSides ?? []);
    const humanClubs = new Set(opts.humanClubIds ?? []);
    // Vorbereitung: Mensch über den Gegnerbericht (SimOptions.prep), KI-Trainer nach Taktik-Fähigkeit (aiPrep.ts).
    const prep: Partial<Record<Side, number>> = { ...(opts.prep ?? {}) };
    for (const [side, club] of [['home', homeClub], ['away', awayClub]] as const) {
      if (prep[side] == null && !humanSides.has(side) && !humanClubs.has(club.id)) prep[side] = aiPrepOf(club, opts.year);
    }
    this.prep = prep;
    const reg = { year: opts.year, euro: opts.competition === 'Europapokal', league: opts.competition === 'Liga' || opts.competition === 'Pokal', cup: opts.competition === 'Pokal' };
    this.home = this.makeTeam('home', homeClub, humanSides.has('home'), humanClubs.has(homeClub.id), { ...reg, vs: awayClub.id });
    this.away = this.makeTeam('away', awayClub, humanSides.has('away'), humanClubs.has(awayClub.id), { ...reg, vs: homeClub.id });
    this.upset = underdogDay(this.home, this.away, this.seed);
    aiFocus(this, this.home, this.away); aiFocus(this, this.away, this.home); this.relink(); // Fokus der KI-Trainer, Manndecker (instr.ts)
    // Abdeckung gegen den Ball (match/cover.ts): KI-Trainer stellen ihre Form je nach Taktik-Fähigkeit auf den Gegner ein.
    for (const [T, O, side] of [[this.home, this.away, 'home'], [this.away, this.home, 'away']] as const) {
      if (!humanSides.has(side) && !humanClubs.has(T.club.id)) aiCoverShape(T, O, opts.year, this.rng); // setzt `dirty`
    }
    this.coverLanes();
  }

  /** Angriffswege beider Mannschaften neu (nach jeder Neuberechnung der Taktik). */
  private coverLanes(): void {
    this.home.lanes = teamLanes(this.home, this.away); this.away.lanes = teamLanes(this.away, this.home);
    this.home.pressWin = teamPress(this.home); this.away.pressWin = teamPress(this.away);
  }

  private makeTeam(side: Side, club: Club, human: boolean, savedLineup: boolean, reg: { year: number; euro: boolean; league?: boolean; cup?: boolean; vs?: string }): TeamState {
    const lu = resolveLineup(club, this.players, savedLineup, this.era.benchSize, reg);
    const ps: MPlayer[] = lu.xi.map(({ p, pos }) => makeMPlayer(p, side, pos, true, 0));
    const map: Record<string, string> = {};
    for (const x of lu.xi) if (x.slot) map[x.slot] = x.p.id;
    for (const p of lu.bench) ps.push(makeMPlayer(p, side, p.naturalPosition, false, 0));
    // Tagesleistung je Spieler (Konstanz): streut um 1, ohne den Schnitt zu verschieben.
    for (const m of ps) m.day = dayForm(m, this.rng);
    initTraits(ps); // Merkmale (match/traitMods.ts)
    // Teamstimmung der Kabine (match/teamMood.ts): wirkt wie die Moral auf jeden Spieler (alle Duelle + Mannschaftsteile).
    const moodF = teamMoodFactor(club.dressingRoom?.mood);
    if (moodF !== 1) for (const m of ps) m.cond *= moodF;
    // Mannschaftsversammlung vor genau diesem Spiel (game/teamMeeting.ts): Fokus wie die Tagesform.
    const focus = club.dressingRoom?.focus;
    if (focus && this.date && focus.date === this.date) for (const m of ps) m.cond *= focus.f;
    // Vorbereitung auf den Gegner (Gegnerbericht gelesen, Taktik passend): kleiner Bonus wie die Tagesform.
    const prep = this.prep[side];
    if (prep && prep > 0) for (const m of ps) m.cond *= 1 + Math.min(0.03, prep);
    refreshSkills();
    const t = club.tactics;
    const xiIds = new Set(lu.xi.map((x) => x.p.id));
    const orders = Object.fromEntries(TAKER_KINDS.map(({ kind }) => [kind, takerOrder(t, kind)])) as TeamState['orders'] & object;
    const firstXi = (kind: keyof typeof orders, legacy: string | null | undefined) => firstPresent(orders[kind] ?? [], (id) => xiIds.has(id)) ?? (legacy && xiIds.has(legacy) ? legacy : null);
    const team: TeamState = {
      side, club, human, own: savedLineup, players: ps, formation: lu.formation,
      refs: { attack: 1, control: 1, defense: 1 }, units: null as never, mods: null as never, plan: null as never, tr: NEUTRAL_TRAITS, year: this.era.year,
      goals: 0, stats: emptyStats(), mentality: 0, subsUsed: 0,
      shout: null, shoutUntil: 0, shoutPower: 0, shoutReadyAt: 0, shoutHistory: [], shoutHalf: 0, shoutsUsed: 0, talk: 1,
      penaltyTakerId: firstXi('penalty', t?.penaltyTakerId), freeKickTakerId: firstXi('fkDirect', t?.freeKickTakerId),
      cornerTakerId: firstXi('cornerL', t?.cornerTakerId), captainId: firstXi('captain', t?.captainId), orders, dirty: true, pitch: null, field: null,
      layout: lu.slots ? { formation: lu.formation, slots: lu.slots, map } : undefined,
      coach: human ? { autoSubs: false } : undefined,
      insAny: false, rDr: 1, rSt: 1, foulF: 1, manMarks: false, loose: 0, hardBy: undefined, focus: undefined, // instr.ts (feste Objektform)
      date: this.date, harmKey: undefined, harmLay: undefined, harmPairs: undefined, fric: null, // Harmonie (feste Objektform)
      lanes: null, // Angriffswege (match/cover.ts)
      pressWin: 0,
    };
    initRefs(team);
    refresh(team, 0);
    return team;
  }

  /** Deckungs-Zuordnungen neu bestimmen, solange jemand Mann deckt oder einen Gegenspieler im Fokus hat. */
  private linked = false;
  private relink(): void { const want = wantsMarks(this.home) || wantsMarks(this.away); if (want || this.linked) linkMarks(this.home, this.away); this.linked = want; }

  team(s: Side): TeamState { return s === 'home' ? this.home : this.away; }
  score(): [number, number] { return [this.home.goals, this.away.goals]; }
  get finished(): boolean { return this.phase === 'done'; }

  emit(kind: SimEventKind, data: Partial<SimEvent> = {}): SimEvent {
    const ev: SimEvent = {
      seq: ++this.seq, minute: this.minute, period: this.period, kind, score: this.score(), ...data,
    };
    if (this.stoppage) ev.stoppage = this.stoppage;
    this.events.push(ev);
    if (this.live) this.statLog.push({ seq: ev.seq, goals: ev.score, home: countsOf(this.home.stats), away: countsOf(this.away.stats) });
    return ev;
  }

  /**
   * Zählwerte nach jedem Ereignis (nur live). Der Textmodus zeigt die Statistik so, wie der Ticker
   * sie schon erzählt hat (Wunsch Pascal 12/2026: keine Schüsse/Ecken/Karten vor ihrer Zeile).
   */
  readonly statLog: StatSnap[] = [];
  /** Stand der Zählwerte nach Ereignis `seq` (ohne Aufzeichnung: aktueller Stand). */
  statsAt(seq: number): StatSnap {
    const log = this.statLog;
    if (!this.live || (log.length && log[log.length - 1].seq <= seq)) {
      return { seq, goals: this.score(), home: countsOf(this.home.stats), away: countsOf(this.away.stats) };
    }
    let lo = 0, hi = log.length - 1, best = -1;
    while (lo <= hi) { const mid = (lo + hi) >> 1; if (log[mid].seq <= seq) { best = mid; lo = mid + 1; } else hi = mid - 1; }
    if (best >= 0) return log[best];
    const z = countsOf(emptyStats());
    return { seq: 0, goals: [0, 0], home: z, away: { ...z } };
  }

  /** Grundbedeutung des Spiels (Derby, K.-o.-Spiel, Europapokal, Vorgabe des Aufrufers). */
  readonly stakes: number;

  /** Druck in diesem Moment (0–1): Bedeutung + knappe Schlussphase. Wirkt über die Nervenstärke (skills.ts nerveF). */
  pressureNow(): number {
    let p = this.stakes;
    if (this.minute >= 75 && Math.abs(this.effDiff('home')) <= 1) p += 0.5;
    if (this.period >= 3) p += 0.3;
    return p > 1 ? 1 : p;
  }

  /** Ereignis nur für Kommentar/Analyse (Ballverluste): ohne Textmodus nicht gespeichert – spart Zeit in Sim-Ligen. */
  note(kind: SimEventKind, data: Partial<SimEvent> = {}): void {
    if (this.live || this.trace) this.emit(kind, data);
  }
  /** Auch ohne Textmodus alle Ereignisse aufzeichnen (Benchmarks). */
  trace = false;

  /** Ereignisse, die die Nachspielzeit verlängern. */
  incident(weight = 1): void { this.incidents += weight; }

  // ---------------------------------------------------------------------------
  // Ablauf
  // ---------------------------------------------------------------------------

  /** Simuliert die nächste Minute (bzw. den nächsten Abschnitt) und liefert die neuen Ereignisse. */
  step(): SimEvent[] {
    const from = this.events.length;
    this.tick();
    return this.events.slice(from);
  }

  private tick(): void {
    switch (this.phase) {
      case 'pre':
        this.phase = 'play';
        this.emit('kickoff', { side: 'home' });
        break;
      case 'halftime':
        this.period = 2; this.minute = 45; this.stoppage = 0; this.phase = 'play';
        this.home.dirty = this.away.dirty = true;
        this.emit('second_half', { side: 'away' });
        break;
      case 'et_break':
        this.period = 3; this.minute = 90; this.stoppage = 0; this.phase = 'play';
        this.emit('et_start');
        break;
      case 'et_half':
        this.period = 4; this.minute = 105; this.stoppage = 0; this.phase = 'play';
        this.emit('et_second');
        break;
      case 'shootout':
        shootoutKick(this);
        break;
      case 'play':
        if (this.advanceClock()) this.playMinute();
        else this.endPeriod();
        break;
      default:
        break;
    }
  }

  /** Spielt bis zum Ende durch (Schnellsimulation / Überspringen). */
  runToEnd(): void {
    let guard = 0;
    while (this.phase !== 'done' && guard++ < 600) this.tick();
  }

  /** Spielt bis zur nächsten Pause (Halbzeit, Verlängerung, Ende). */
  runToBreak(): SimEvent[] {
    const from = this.events.length;
    let guard = 0;
    do { this.tick(); } while (this.phase === 'play' && guard++ < 300);
    return this.events.slice(from);
  }

  private advanceClock(): boolean {
    const end = PERIOD_END[this.period];
    if (this.minute < end) { this.minute++; return true; }
    if (this.stoppage === 0 && this.added[this.period] === 0) {
      this.added[this.period] = this.computeAdded();
      if (this.added[this.period] > 0) this.emit('stoppage', { value: this.added[this.period] });
    }
    if (this.stoppage < this.added[this.period]) { this.stoppage++; return true; }
    return false;
  }

  private computeAdded(): number {
    const p = this.period;
    const base = p === 1 ? 1 : p === 2 ? 2.5 : 0.5;
    // Genauere Erfassung (Chronik „Nachspielzeit wird genau erfasst“ 2023/24, fiktiv Trainer-Challenge): 40 % in der ersten, 60 % in der zweiten Halbzeit.
    const exact = p === 1 ? this.era.stoppageExtra * 0.4 : p === 2 ? this.era.stoppageExtra * 0.6 : 0;
    const extra = this.incidents * 0.35 + (this.era.var && p <= 2 ? 0.8 : 0) + (this.year < 1990 ? -0.6 : 0) + exact;
    this.incidents = 0;
    const v = Math.round(base + extra + (this.rng() - 0.5) * 1.6);
    return Math.max(p >= 3 ? 0 : 1, Math.min((p === 2 ? 9 : 5) + Math.ceil(exact * 1.5), v));
  }

  private endPeriod(): void {
    this.stoppage = 0;
    const [h, a] = this.score();
    if (this.period === 1) {
      this.halftimeScore = [h, a];
      this.phase = 'halftime';
      this.minute = 45;
      this.emit('halftime');
      for (const t of [this.home, this.away]) for (const m of onPitch(t)) m.energy = Math.min(100, m.energy + 6);
      // KI-Trainer halten ihre Halbzeitansprache (aiTalk.ts); der Mensch spricht im Wechsel-Bildschirm.
      for (const t of [this.home, this.away]) if (!t.human) aiHalftimeTalk(this, t);
      return;
    }
    if (this.period === 2 || this.period === 4) {
      const more = this.period === 2 ? this.ko?.extraTime !== false : this.ko?.shootout !== false;
      if (this.knockout && more && this.koLevel()) {
        if (this.period === 2) {
          this.phase = 'et_break'; this.minute = 90;
          this.emit('fulltime', { detail: 'et' });
          for (const t of [this.home, this.away]) for (const m of onPitch(t)) m.energy = Math.min(100, m.energy + 3);
        } else {
          this.phase = 'shootout'; this.minute = 120; this.period = 5;
          this.emit('shootout_start');
        }
        return;
      }
      this.minute = this.period === 2 ? 90 : 120;
      if (this.period === 4) this.emit('et_end');
      this.phase = 'done';
      this.emit('fulltime');
      return;
    }
    if (this.period === 3) {
      this.phase = 'et_half'; this.minute = 105;
      this.emit('et_half');
    }
  }

  /** Vorsprung aus Sicht einer Seite – im Rückspiel nach Gesamtstand (Auswärtstore ±0,4). */
  effDiff(side: Side): number {
    const [h, a] = this.score();
    let d = h - a;
    const r = this.ko;
    if (r?.prev) {
      d += r.prev[0] - r.prev[1];
      if (d === 0 && r.awayGoals && r.prev[0] !== a) d = r.prev[0] > a ? 0.4 : -0.4;
    }
    return side === 'home' ? d : -d;
  }

  /** Steht die Begegnung (inkl. Hinspiel und Auswärtstoren) noch unentschieden? */
  koLevel(): boolean {
    const [h, a] = this.score();
    const r = this.ko;
    if (!r?.prev) return h === a;
    const aggH = h + r.prev[0], aggA = a + r.prev[1];
    if (aggH !== aggA) return false;
    // Auswärtstore: dieses Heimteam traf im Hinspiel auswärts prev[0], das Gastteam heute a.
    return !r.awayGoals || r.prev[0] === a;
  }

  private playMinute(): void {
    const H = this.home, A = this.away;
    const nEvents = this.events.length;
    this.pulse = 0;
    applyTraitMinute(this, H); applyTraitMinute(this, A);
    for (const t of [H, A]) sinBinMinute(t);
    const again = H.dirty || A.dirty || this.minute % 10 === 0;
    const changed = H.dirty || A.dirty; // Wechsel, Platzverweis, Taktik: Angriffswege neu (match/cover.ts)
    if (H.dirty || this.minute % 10 === 0) refresh(H, this.minute);
    if (A.dirty || this.minute % 10 === 0) refresh(A, this.minute);
    if (again) this.relink();
    if (changed) this.coverLanes();
    // Energie: Takt alle fünf Minuten; in der Nachspielzeit bleibt die Uhr auf 45/90 stehen, dort kostet jede
    // Minute ein Fünftel (vorher zog jede Nachspielminute einen vollen Fünf-Minuten-Takt ab: Knick vor der Pause).
    if (this.stoppage > 0) { this.drain(H, 0.2); this.drain(A, 0.2); }
    else if (this.minute % 5 === 0) { this.drain(H); this.drain(A); }
    for (const t of [H, A]) if (t.shout && this.minute === t.shoutUntil) { t.shout = null; t.dirty = true; }

    // --- Ballbesitz aus der Spielkontrolle ---
    const lead = (t: TeamState) => this.effDiff(t.side);
    // 0,35 → 0,25 seit dem höheren Heimvorteil 12/2026 (Ballbesitz der Heimelf unverändert).
    const homeCtrl = 1 + (this.era.homeAdvantage - 1) * 0.25;
    const ctrl = (t: TeamState) => t.units.control * t.mods.ctrl * (t.side === 'home' ? homeCtrl : 1) * (1 - 0.025 * Math.max(-2, Math.min(2, lead(t))))
      * (this.weather === 'schnee' ? 0.97 : 1);
    // Zweikampfhärte und Lufthoheit (physical.ts): wer die Duelle gewinnt, hat mehr vom Spiel
    const dcf = duelCtrlF(H, A);
    const ch = (ctrl(H) * dcf) ** 1.6, ca = (ctrl(A) / dcf) ** 1.6;
    let ph = ch / (ch + ca) + (this.rng() - 0.5) * 0.12;
    ph = Math.max(0.2, Math.min(0.8, ph));
    H.stats.possession += ph; A.stats.possession += 1 - ph;
    this.passStats(H, ph); this.passStats(A, 1 - ph);
    this.duels(H, A, ph);

    // --- Angriffe ---
    const pace = ATTACK_PACE * (this.year < 1990 ? 1.04 : this.year < 2005 ? 0.97 : this.year < 2015 ? 0.93 : this.year < 2020 ? 0.92 : 0.94);
    // Mehr Tore nach der Pause (Daten 1994–2026: 54–58 %): Müdigkeit, Wechsel, Risiko in der Schlussphase
    // (2026: nach stärkerem Energieverlust – weniger Laufbereitschaft auf beiden Seiten – leicht nachgezogen)
    const late = this.period >= 2 ? (this.minute > 75 ? 1.2 : 1.09) : 0.95;
    // Laufbereitschaft (× Energie): mehr Spieler gehen mit nach vorn (engine/match/traits.ts)
    // Unentschieden in der Schlussphase: beide gehen weniger Risiko (Remis 1985–94: 29 %, sonst 24–26 %;
    // Zwei-Punkte-Regel bis 1994/95 – 1975–84 12/2026 0,9 → 0,8, mit echten Kadern sonst nur 20–21 % Remis)
    const level = this.minute > 60 && this.effDiff('home') === 0 ? (this.year < 1985 ? 0.8 : this.year < 1995 ? 0.7 : 0.9) : 1;
    const rateH = pace * H.mods.rate * (0.75 + 0.5 * ph) * late * level * workRateF(H.tr) * easeOff(this.effDiff('home'));
    const rateA = pace * A.mods.rate * (0.75 + 0.5 * (1 - ph)) * late * level * workRateF(A.tr) * easeOff(this.effDiff('away'));
    const first: Side = this.rng() < 0.5 ? 'home' : 'away';
    for (const s of [first, other(first)]) {
      const t = this.team(s);
      if (this.rng() < (s === 'home' ? rateH : rateA)) attack(this, t, this.team(other(s)));
    }

    // --- Fouls im Spielaufbau, Verletzungen ---
    openPlayFoul(this, H, A); openPlayFoul(this, A, H);
    maybeInjury(this, H, A); maybeInjury(this, A, H);

    // --- KI-Trainer ---
    if (!H.human) this.aiManager(H); else if (H.coach?.autoSubs) assistantCoach(this, H);
    if (!A.human) this.aiManager(A); else if (A.coach?.autoSubs) assistantCoach(this, A);

    // --- Druckphasen ---
    this.mom = this.mom * 0.8 + Math.max(-1, Math.min(1, this.pulse)) * 0.2;
    if (this.stoppage === 0 && this.period <= 4) this.momentum[this.minute - 1] = Math.round(this.mom * 100) / 100;

    if (this.live && this.events.length === nEvents) {
      const side: Side = this.rng() < ph ? 'home' : 'away';
      const r = this.rng();
      this.emit('flow', { side, zone: r < 0.3 ? 'def' : r < 0.78 ? 'mid' : 'att' });
    }
  }

  private drain(t: TeamState, part = 1): void {
    const heat = this.weather === 'hitze' ? 1.18 : 1;
    const et = this.period >= 3 ? 1.15 : 1;
    for (const m of t.players) if (m.onPitch) m.energy = Math.max(ENERGY_FLOOR, m.energy - part * energyDrain(m, t.mods.drain, heat, et));
  }

  private passStats(t: TeamState, share: number): void {
    const rate = this.year < 1985 ? 5.6 : this.year < 1995 ? 6.4 : this.year < 2005 ? 7.6 : this.year < 2015 ? 9 : 9.8;
    const n = rate * share * (0.85 + this.rng() * 0.3);
    // Passquote: Epoche (weniger Technik, schlechtere Plätze früher), Passspiel des Teams,
    // eigene Taktik (kurz/Tempo) und das Pressing des Gegners.
    const o = this.team(other(t.side));
    const eraAcc = this.year < 1985 ? 0.69 : this.year < 1995 ? 0.72 : this.year < 2005 ? 0.75 : this.year < 2015 ? 0.78 : 0.8;
    // Teamwork: Laufwege und Abstimmung (±1 % Passquote bei ±12 Punkten)
    const accBase = eraAcc + (t.units.passing - 62) / 100 * 0.45 + t.plan.passBias * 0.12 - o.plan.pressBias * 0.08 + teamworkBias(t.tr) * 0.05;
    const acc = Math.max(0.5, Math.min(0.93, accBase + (share - 0.5) * 0.12 - (this.weather === 'regen' || this.weather === 'schnee' ? 0.025 : 0)));
    t.stats.passes += n; t.stats.passesOk += n * acc;
  }

  /**
   * Zweikämpfe abseits der Torszenen (Mittelfeld, zweite Bälle, Luftduelle): je Minute ein bis drei,
   * jeweils zwischen zwei konkreten Spielern. Zählt für Spieler- und Teamstatistik.
   */
  private duels(H: TeamState, A: TeamState, ph: number): void {
    const n = BG_DUELS + (this.rng() < 0.5 ? 1 : 0);
    const fH = fieldPlayers(H), fA = fieldPlayers(A);
    if (!fH.length || !fA.length) return;
    const airP = (this.year < 1990 ? 0.32 : 0.27);
    for (let i = 0; i < n; i++) {
      const homeBall = this.rng() < ph;
      const T = homeBall ? H : A, O = homeBall ? A : H;
      const carrier = bgPick(homeBall ? fH : fA, this.rng());
      let chal = bgPick(homeBall ? fA : fH, this.rng());
      // Bewacher sucht seinen Gegenspieler auch abseits der Torszenen (instr.ts)
      if (carrier.mkBy && carrier.mkBy.onPitch && this.rng() < 0.45) chal = carrier.mkBy;
      const bu = tacticsOf(T)?.buildup, air = this.rng() < airP * (bu === 'long' ? 1.3 : bu === 'mixed' ? 1.15 : 1);
      const bias = (T.mods.duel - O.mods.duel) * 3 + (T.plan.tackleBias - O.plan.tackleBias) * 0.5 - dBias(chal, carrier);
      const p = air ? duelP(aerialSkill(carrier), aerialSkill(chal), bias + airBias(carrier, chal)) : duelP(duelSkill(carrier) * 0.5 + dribbleSkill(carrier) * 0.5, tackleSkill(chal), bias);
      const w = this.rng() < p;
      if (air) aerial(T, O, w ? carrier : chal, w ? chal : carrier, w);
      else countDuel(w ? carrier : chal, w ? chal : carrier, w ? T.stats : O.stats, w ? O.stats : T.stats);
      if (!w && !air) chal.tackles++;
    }
  }

  // ---------------------------------------------------------------------------
  // Auswechslungen
  // ---------------------------------------------------------------------------

  /** Übrige Wechsel: Kontingent der Epoche, dazu die feste Obergrenze aller Einwechslungen
   *  (Kopfverletzungs-Wechsel zählen nicht zum Kontingent, aber zur Obergrenze). */
  subsLeft(t: TeamState): number { return Math.max(0, Math.min(this.era.maxSubs - t.subsUsed, MAX_SUB_ENTRIES - subEntries(t))); }

  /** Wechsel; der Neue übernimmt die Position des Ausgewechselten. */
  /** `free`: zählt nicht zum Kontingent (Kopfverletzungs-Wechsel, Chronik). */
  substitute(side: Side, outId: string, inId: string, reason?: string, free = false): boolean {
    const t = this.team(side);
    if ((!free && this.subsLeft(t) <= 0) || subEntries(t) >= MAX_SUB_ENTRIES || this.phase === 'done' || this.phase === 'shootout') return false;
    const out = t.players.find((m) => m.id === outId && m.onPitch);
    const inn = bench(t).find((m) => m.id === inId);
    if (!out || !inn) return false;
    out.onPitch = false;
    out.minuteOut = this.minute;
    inn.onPitch = true;
    inn.minuteIn = this.minute;
    inn.pos = out.pos;
    inn.group = out.group;
    inn.base = matchBase(inn.p, out.pos);
    if (t.layout) for (const k in t.layout.map) if (t.layout.map[k] === outId) t.layout.map[k] = inId;
    if (!free) t.subsUsed++;
    lineupChanged(t);
    if (t.captainId === out.id) t.captainId = firstPresent(t.orders?.captain ?? [], (id) => t.players.some((m) => m.id === id && m.onPitch)); // Binde an den Nächsten der Reihenfolge
    // Schützen: setpieces.ts nimmt den Nächsten der Reihenfolge, der auf dem Platz steht.
    this.incident(0.5);
    warmBeforeSub(this, side, inn);
    this.emit('sub', { side, player: inId, other: outId, detail: reason });
    return true;
  }

  /** Bester Ersatz für eine Position (Eignung × Tagesform). */
  bestReplacement(t: TeamState, out: MPlayer): MPlayer | undefined {
    let best: MPlayer | undefined; let bv = -1;
    for (const b of bench(t)) {
      if ((out.group === 'GK') !== (b.p.naturalPosition === 'TW')) continue;
      // Spielpraxis für die Rolle (engine/squadRoles.ts `minutesHunger`): bis +10 % Vorzug.
      const v = subValue(b.p, out.pos) * b.cond * (1 + 0.1 * minutesHunger(b.p, this.era.year));
      if (v > bv) { bv = v; best = b; }
    }
    return best;
  }

  setMentality(side: Side, m: Mentality): void {
    const t = this.team(side);
    if (t.mentality === m || this.phase === 'done') return;
    t.mentality = m; t.dirty = true;
    this.emit('mentality', { side, value: m });
  }

  /** Zuruf (Regeln in shouts.ts, ersetzt einen laufenden); false, wenn er gerade nicht geht. */
  shout(side: Side, id: ShoutId): boolean { return giveShout(this, side, id); }

  /** Übrige Zurufe dieser Halbzeit. */
  shoutsLeft(side: Side): number { return shoutsLeft(this, side); }

  /** Halbzeitansprache (wirkt in der zweiten Hälfte). */
  teamTalk(side: Side, talk: TeamTalk): 'gut' | 'neutral' | 'schlecht' {
    const t = this.team(side);
    const [h, a] = this.score();
    const diff = side === 'home' ? h - a : a - h;
    let f = 1;
    const r = (this.rng() - 0.5) * 0.02;
    if (talk === 'loben') f = diff > 0 ? 1.02 : diff === 0 ? 1.01 : 0.985;
    if (talk === 'analyse') f = 1.012;
    if (talk === 'predigt') f = diff < 0 ? 1.035 : diff === 0 ? 1.01 : 0.98;
    // Mut machen: richtet eine zurückliegende Elf auf, bei Führung eher überflüssig.
    if (talk === 'mut') f = diff < 0 ? 1.028 : diff === 0 ? 1.01 : 0.995;
    // Druck rausnehmen: hilft in engen, aufgeladenen Spielen; bei klarer Lage kaum.
    if (talk === 'druck') f = this.pressureNow() > 0.5 || Math.abs(diff) <= 1 ? 1.016 : 1.002;
    t.talk = f + r;
    if (talk === 'predigt') for (const m of t.players) m.energy = Math.min(100, m.energy + 2);
    t.dirty = true;
    const res = t.talk >= 1.02 ? 'gut' : t.talk < 0.995 ? 'schlecht' : 'neutral';
    this.emit('talk', { side, value: talk, detail: res });
    return res;
  }

  // ---------------------------------------------------------------------------
  // KI an der Seitenlinie
  // ---------------------------------------------------------------------------

  private aiManager(t: TeamState): void {
    const min = this.minute;
    if (this.stoppage || min % 3 !== 0 || min < 55) return;
    const diff = Math.round(this.effDiff(t.side));
    // Ausrichtung
    let want: Mentality = 0;
    if (this.period <= 2) {
      if (diff === -1 && min >= 70) want = min >= 82 ? 2 : 1;
      else if (diff <= -2 && min >= 60) want = 1;
      else if (diff === 1 && min >= 80) want = -1;
      else if (diff >= 2 && min >= 75) want = 0;
    } else if (diff < 0) want = 1;
    if (want !== t.mentality) this.setMentality(t.side, want);

    // Wechsel
    if (this.subsLeft(t) <= 0) return;
    const window = this.era.maxSubs >= 5 ? 55 : 58;
    if (min < window) return;
    const keepOne = this.subsLeft(t) === 1 && min < 78;
    if (keepOne) return;
    const decided = this.period <= 2 && diff >= 2 && min >= 65;
    const hungry = decided && bench(t).some((b) => b.p.naturalPosition !== 'TW' && minutesHunger(b.p, this.era.year) >= 0.3);
    const cands = onPitch(t).filter((m) => m.group !== 'GK')
      .map((m) => ({ m, need: (AI_TIRED_NEED - m.energy) / 10 + (m.impact < -0.5 ? 1.2 : 0) + (m.yellow && m.p.attributes.aggression > 65 ? 0.8 : 0)
        + (diff < 0 && min > 65 && m.group === 'DEF' ? 0.6 : 0) + (min - 55) / 12
        // Entschiedenes Spiel: Minuten für Bankspieler, die für ihre Rolle zu selten spielen.
        + (decided && hungry ? 0.7 : 0) }))
      .sort((x, y) => y.need - x.need);
    let budget = this.era.maxSubs >= 5 && min >= 60 ? 2 : 1;
    for (const c of cands.slice(0, 4)) {
      if (budget <= 0 || this.subsLeft(t) <= 0 || c.need < 0.4) break;
      const rep = this.bestReplacement(t, c.m);
      if (!rep) continue;
      const newR = subValue(rep.p, c.m.pos) * rep.cond;
      if (newR < rating(c.m) * 0.72) continue;
      if (this.substitute(t.side, c.m.id, rep.id, c.m.energy < AI_TIRED_BELOW ? 'muede' : 'taktik')) budget--;
    }
  }
}

/**
 * Eignung eines Einwechselspielers: die Position selbst oder (leicht abgewertet) ihr Spiegelbild –
 * ein Rechtsverteidiger kann auch links aushelfen. Seitengebundene Positionen sollen Wechsel nicht blockieren.
 */
function subValue(p: Player, pos: Position): number {
  const own = positionSuitability(p, pos);
  const mir = mirrorPosition(pos);
  let v = mir === pos ? own : Math.max(own, positionSuitability(p, mir) * 0.95);
  // Spieler derselben Gruppe (z. B. ZM für DM, LA für RM) als Notlösung zulassen
  if (POSITION_GROUPS[p.naturalPosition] === POSITION_GROUPS[pos]) v = Math.max(v, positionSuitability(p, p.naturalPosition) * 0.86);
  return v;
}

/** Wetter nach Monat (auch für die Vorhersage in game/prematch.ts). */
export function rollWeather(date: string | undefined, rng: () => number): Weather {
  const month = date ? Number(date.slice(5, 7)) : 9;
  const r = rng();
  if (month === 12 || month <= 2) return r < 0.14 ? 'schnee' : r < 0.42 ? 'regen' : r < 0.52 ? 'nebel' : r < 0.85 ? 'bewoelkt' : 'sonnig';
  if (month >= 6 && month <= 8) return r < 0.22 ? 'hitze' : r < 0.32 ? 'regen' : r < 0.75 ? 'sonnig' : 'bewoelkt';
  return r < 0.3 ? 'regen' : r < 0.4 ? 'wind' : r < 0.7 ? 'bewoelkt' : 'sonnig';
}

/** Zeitstrafe: Minute herunterzählen, danach kehrt der Spieler auf den Platz zurück (falls nicht inzwischen vom Platz gestellt). */
function sinBinMinute(t: TeamState): void {
  for (const m of t.players) {
    if (!m.sinBin) continue;
    if (--m.sinBin > 0) continue;
    m.sinBin = undefined;
    if (!m.sentOff && m.minuteOut === null) { m.onPitch = true; lineupChanged(t); }
  }
}

/** Zählwerte der Statistik, die der Ticker einzeln erzählt (Schüsse, Ecken, Fouls, Karten …). */
export type StatCounts = Pick<TeamStatsT, 'shots' | 'shotsOnTarget' | 'xg' | 'bigChances' | 'corners' | 'fouls' | 'yellow' | 'red' | 'offsides' | 'saves'>;
export interface StatSnap { seq: number; goals: [number, number]; home: StatCounts; away: StatCounts }
function countsOf(s: TeamStatsT): StatCounts {
  return { shots: s.shots, shotsOnTarget: s.shotsOnTarget, xg: s.xg, bigChances: s.bigChances, corners: s.corners, fouls: s.fouls, yellow: s.yellow, red: s.red, offsides: s.offsides, saves: s.saves };
}
