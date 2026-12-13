// =============================================================================
// Mannschaft im Spiel: Aufstellung auflösen, Spielerstärke auf der Position,
// Tagesform und die Mannschaftsteile (Angriff, Kontrolle, Abwehr, Torwart).
// =============================================================================
import { lineupView } from '../aiJudgeFx';
import { defStyleOf } from '../tacticEra';
import { defShapeFx } from '../defShape';
import { pickBench } from '../benchPick';
import { minutesHunger } from '../squadRoles';
import { countsAsForeign, cupTiedOf, euroListOf, isNational, leagueListOf, matchForeignCap } from '../registration';
import type { Club, Player, Position, Tactics } from '../../types';
import { POSITION_GROUPS } from '../../types';
import { getFormation, type FormationSlot } from '../../data/formations';
import { withLayout } from '../../data/pitchGrid';
import { getEraYear, getSkillRev, positionSuitability, sideOf } from '../positions';
import type { MPlayer, Mentality, ShoutId, Side } from './types';
import { NEUTRAL_RF, NEUTRAL_RU } from '../tacticRoles';
import { SHOUT_FX, shoutFactor } from './shouts';
import { fatigueFactor } from './fatigue';

/** Anzahl zwischengespeicherter Fähigkeiten je Spieler (engine/match/skills.ts). */
export const SKILL_SLOTS = 13;

const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);

export const isAvailable = (p: Player | undefined): p is Player =>
  !!p && p.availability === 'available' && !p.injury && !(p.suspensionMatches > 0);

const MORALE: Record<string, number> = { very_low: 0.95, low: 0.975, okay: 1, good: 1.015, excellent: 1.03 };

/**
 * Form (0–100, 50 = Durchschnitt) zeigt, wie gut der Spieler im System zurechtkommt.
 * Wirkt bewusst gering: Form 0 → −2,5 %, Form 100 → +2,5 % Positionsstärke.
 */
export const FORM_EFFECT = 0.025;
export const formFactor = (form: number | undefined) => 1 + ((clamp(form ?? 50, 0, 100) - 50) / 50) * FORM_EFFECT;

/** Tagesform: Form, Moral, Fitness und Frische (ohne Positionswert). */
export function conditionFactor(p: Player): number {
  const form = formFactor(p.form);
  const morale = MORALE[p.morale] ?? 1;
  const fit = 0.9 + (clamp(p.attributes.fitness ?? 80, 0, 100) / 100) * 0.1;
  const fr = typeof p.frische === 'number' ? p.frische : 100;
  const frische = 0.95 + (clamp(fr, 0, 100) / 100) * 0.05;
  return form * morale * fit * frische;
}

/** Startenergie aus der Frische: wer nicht ausgeruht ist, beginnt schon mit weniger (Frische 60 → 90). */
export function startEnergy(p: Player): number {
  const fr = typeof p.frische === 'number' ? p.frische : 100;
  return 75 + clamp(fr, 0, 100) * 0.25;
}

/**
 * Energieverlust im Spiel je Fünf-Minuten-Takt (Wunsch Pascal: Spieler werden spürbar müde,
 * Torwart deutlich weniger). Feldspieler: Grundwert nach Ausdauer × Taktik (Pressing/Tempo/
 * Einsatz/Ausrichtung, `TacticMods.drain`) × Rolle × Wetter × Verlängerung. Kalibrierung
 * (90 Min. von 100, Pause +6, Vereinstaktik; Stufe 2, Nov. 2026: im Schnitt 10 Punkte mehr):
 * Ausdauer < 60 ≈ 45–48, 60–74 ≈ 53–55, ≥ 75 ≈ 60–62; hohe Intensität ≈ 8–10 Punkte weniger;
 * Torwart ≈ 84–85. Annahmen: docs/research/match-energy.md. In der Nachspielzeit kostet jede Minute ein
 * Fünftel des Takts (sim.ts); seit 12/2026 deshalb K 2,83 statt 2,62 und Torwart 1,21 statt 1,1, damit das
 * Ende gleich bleibt.
 */
export const ENERGY_FIELD_K = 2.83;
/** Ausdauer-Achse des Feldverlusts: K × (ENERGY_FIELD_A − Ausdauer/100). */
export const ENERGY_FIELD_A = 1.66;
export const ENERGY_GK_K = 1.21;
export const ENERGY_FLOOR = 20;
export function energyDrain(m: MPlayer, teamDrain: number, heat: number, et: number): number {
  const st = m.p.attributes.stamina ?? 60;
  if (m.group === 'GK') return ENERGY_GK_K * (1.3 - st / 200) * (1 + (teamDrain - 1) * 0.3) * heat * et;
  return ENERGY_FIELD_K * (ENERGY_FIELD_A - st / 100) * teamDrain * (m.rd ?? 1) * heat * et * m.xd * m.md;
}

export function makeMPlayer(p: Player, side: Side, pos: Position, started: boolean, minuteIn: number): MPlayer {
  return {
    p, id: p.id, side, pos, group: POSITION_GROUPS[pos],
    base: matchBase(p, pos), cond: conditionFactor(p), energy: startEnergy(p),
    onPitch: started, started, minuteIn, minuteOut: null, sentOff: false, injured: false,
    goals: 0, ownGoals: 0, assists: 0, yellow: 0, yellowRed: 0, red: 0, shots: 0, shotsOnTarget: 0, xg: 0,
    bigMissed: 0, keyPasses: 0, passes: 0, passesOk: 0, duels: 0, duelsWon: 0, tackles: 0, saves: 0,
    errors: 0, distance: 0, impact: 0,
    // Felder der Einzelduelle gleich anlegen (stabile Objektform = schnelle Engine)
    fitF: 1, fitBase: -1, day: 1, sk: new Array<number>(SKILL_SLOTS).fill(0), skg: new Array<number>(SKILL_SLOTS).fill(0),
    crosses: 0, crossesOk: 0, dribbles: 0, dribblesOk: 0, aerials: 0, aerialsWon: 0,
    warmSince: null, talked: 0,
    role: undefined, roleKey: '', rf: NEUTRAL_RF, ru: NEUTRAL_RU, rd: 1, rfit: 1,
    ins: undefined, insKey: '', aF: 1, dF: 1, pF: 1, xd: 1, iu: undefined, mkF: 1, md: 1, hurtF: 1, mkT: 0, mkH: 0, mkBy: undefined, mkOn: undefined,
  };
}

/**
 * Stärke auf der gespielten Position. Ein Großteil kommt aus der Positionseignung,
 * ein kleiner Teil aus der Gesamtklasse (Spielintelligenz hilft auch fehlbesetzt).
 */
export function matchBase(p: Player, pos: Position): number {
  return cachedSuitability(p, pos) * 0.82 + Math.min(p.overall, cachedSuitability(p, p.naturalPosition)) * 0.18;
}

/** Tagesstärke eines Spielers auf seiner Position inkl. Energie (Kurve `fatigue.ts`, bis −20 %). */
export function rating(m: MPlayer): number {
  return m.base * m.cond * (m.hf ?? 1) * fatigueFactor(m.energy, 'rating');
}

// -----------------------------------------------------------------------------
// Aufstellung
// -----------------------------------------------------------------------------

/** Positionsstärke mit Zwischenspeicher (gültig, solange Overall, Spieljahr und Positionsvertrautheiten gleich bleiben). */
const suitCache = new WeakMap<Player, { stamp: string; v: Partial<Record<Position, number>> }>();
export function cachedSuitability(p: Player, pos: Position): number {
  const stamp = `${p.overall}|${getEraYear()}|${getSkillRev()}`;
  let c = suitCache.get(p);
  if (!c || c.stamp !== stamp) { c = { stamp, v: {} }; suitCache.set(p, c); }
  return c.v[pos] ?? (c.v[pos] = positionSuitability(p, pos));
}

export interface ResolvedLineup {
  xi: { p: Player; pos: Position; slot?: string }[];
  bench: Player[];
  formation: string;
  /** Slots der Formation (inkl. eigener Lagen) – für die Spielfeld-Anzeige im Textmodus. */
  slots?: FormationSlot[];
}

/**
 * Startelf + Bank.
 * - Vom Menschen geführter Verein: gespeicherte Startelf/Positionen, fehlende
 *   (verletzt/gesperrt) werden slotgenau mit dem passendsten Ersatz besetzt.
 * - KI-Verein: stellt in der eigenen Formation jedes Mal neu auf (Eignung × Frische).
 */
export function resolveLineup(club: Club, players: Record<string, Player>, human: boolean, benchSize: number, ctx?: { year: number; euro?: boolean; /** Liga/Landespokal/nationaler Supercup: Liga-Meldeliste (engine/registration.ts `leagueListOf`). */ league?: boolean; /** Landespokal: Pokalbindung (engine/registration.ts `cupTiedOf`). */ cup?: boolean; /** Gegner: Leihspieler mit Einsatzverbot gegen ihren Stammverein fehlen (engine/loanDeal.ts). */ vs?: string; /** Planung der Rollen (game/squadRolesGame.ts): ohne Vorzug für Spielpraxis. */ plan?: boolean }): ResolvedLineup {
  const t: Tactics | undefined = club.tactics;
  // Eigene Slot-Lagen (frei verschobene Positionen) gelten für den gespeicherten Plan.
  const formation = withLayout(getFormation(t?.formation), human ? t?.slotLayout : undefined);
  // Spielberechtigung (engine/registration.ts): Europapokal bzw. Liga/Pokal nur Gemeldete, Ausländergrenze
  // je Saison für den ganzen Spielberichtsbogen (Startelf + Bank).
  const list = ctx?.euro ? euroListOf(club.id) : ctx?.league ? leagueListOf(club.id) : null;
  let cap = ctx ? matchForeignCap(ctx.year, ctx.euro) : null;
  let foreign = 0;
  const vs = ctx?.vs;
  const tied = ctx?.cup ? cupTiedOf(club.id) : null;
  const avail = club.playerIds.map((id) => players[id]).filter((p): p is Player => isAvailable(p) && !(vs && p.loan?.deal?.noParent && p.loan.fromClubId === vs) && !tied?.has(p.id));
  const listed = list ? avail.filter((p) => list.has(p.id)) : avail;
  // Sicherheitsnetz: reicht die Meldeliste nicht für eine Elf, spielt der Kader (sonst Spielabbruch).
  const pool = listed.length >= 11 ? listed : avail;
  // Die Grenze gilt nur für Vereine des Heimatlandes: Stellen „Ausländer“ die Mehrheit (DDR-Vereine,
  // Vereine anderer Länder Spiel für Spiel), ist es ein Verein eines anderen Landes – keine Grenze.
  if (cap != null && pool.filter((p) => !isNational(p, ctx!.year)).length * 2 > pool.length) cap = null;
  const isF = cap == null ? null : new Set(pool.filter((p) => countsAsForeign(p, ctx!.year, ctx!.euro)).map((p) => p.id));
  const fits = (p: Player) => !isF || !isF.has(p.id) || foreign < cap!;
  const take = (p: Player) => { if (isF?.has(p.id)) foreign++; };
  const inPool = new Set(pool.map((p) => p.id));
  const used = new Set<string>();
  const slotPlayer: Record<string, Player> = {};

  if (human && t?.startingXI?.length) {
    // gespeicherte Zuordnung übernehmen
    const map = t.lineupMap ?? {};
    for (const slot of formation.slots) {
      const pid = map[slot.id];
      const p = pid ? players[pid] : undefined;
      if (isAvailable(p) && inPool.has(p.id) && !used.has(p.id) && fits(p)) { slotPlayer[slot.id] = p; used.add(p.id); take(p); }
    }
    // Startelf ohne lineupMap (Altstand): der Reihe nach in die Slots
    if (!t.lineupMap) {
      const xi = t.startingXI.map((id) => players[id]).filter((p): p is Player => isAvailable(p) && inPool.has(p.id) && !used.has(p.id));
      for (const slot of formation.slots) {
        if (slotPlayer[slot.id]) continue;
        let p = xi.shift();
        while (p && !fits(p)) p = xi.shift();
        if (p) { slotPlayer[slot.id] = p; used.add(p.id); take(p); }
      }
    }
  }

  // Offene Slots füllen: je Slot (Tor, Abwehr, Mittelfeld, Sturm) der passendste Freie
  const open = formation.slots.filter((s) => !slotPlayer[s.id]);
  if (open.length) {
    const cands = pool.filter((p) => !used.has(p.id));
    const cond = cands.map((p) => (human ? 1 : conditionFactor(p)));
    const taken = new Array<boolean>(cands.length).fill(false);
    for (const s of open) {
      let bi = -1; let bv = -1;
      for (let i = 0; i < cands.length; i++) {
        if (taken[i] || !fits(cands[i])) continue;
        // KI: Fehleinschätzung je nach Trainerteam (engine/aiJudgeFx.ts; eigener Verein nie).
        const v = cachedSuitability(cands[i], s.position) * cond[i] * (human ? 1 : lineupView(club.id, cands[i].id));
        if (v > bv) { bv = v; bi = i; }
      }
      if (bi < 0) break;
      taken[bi] = true;
      slotPlayer[s.id] = cands[bi]; used.add(cands[bi].id); take(cands[bi]);
    }
  }

  const xi = formation.slots
    .filter((s) => slotPlayer[s.id])
    .map((s) => ({ p: slotPlayer[s.id], pos: s.position, slot: s.id }));

  // Bank: gespeicherte Ersatzspieler, Rest nach Positionen der Startelf (engine/benchPick.ts)
  const bench: Player[] = [];
  const pushBench = (p: Player | undefined) => {
    if (bench.length >= benchSize || !isAvailable(p) || used.has(p.id) || !inPool.has(p.id) || !fits(p)) return;
    bench.push(p); used.add(p.id); take(p);
  };
  if (human) for (const id of t?.substitutes ?? []) pushBench(players[id]);
  const rest = pool.filter((p) => !used.has(p.id) && isAvailable(p)).sort((a, b) => b.overall - a.overall);
  if (bench.length < benchSize) {
    // Gespeicherte Ersatzspieler decken ihre Positionen schon ab: nur die übrigen Teile planen.
    const covered = bench.map((p) => p.naturalPosition);
    const xiPos = xi.map((x) => x.pos).filter((pos) => !covered.includes(pos));
    if (bench.some((p) => p.naturalPosition === 'TW')) xiPos.splice(0, xiPos.length, ...xiPos.filter((x) => x !== 'TW'));
    // Spielpraxis (Wunsch Pascal): Wer für seine Rolle zu selten spielt, rückt bei ähnlicher Eignung in den Kader (bis +15 %).
    const year = ctx?.year ?? 2000;
    const bias = ctx?.plan ? undefined : (p: Player) => 1 + 0.15 * minutesHunger(p, year);
    pickBench(xiPos, rest, benchSize - bench.length, fits, pushBench, bias);
  }

  return { xi, bench, formation: formation.id, slots: formation.slots };
}

// -----------------------------------------------------------------------------
// Mannschaftsteile
// -----------------------------------------------------------------------------

/** Rollengewichte je Position: [Angriff, Kontrolle, Abwehr]. */
const ROLE: Record<Position, [number, number, number]> = {
  TW: [0, 0.1, 0],
  LIB: [0.1, 0.5, 1.0],
  IV: [0.08, 0.3, 1.0],
  RV: [0.3, 0.45, 0.85],
  LV: [0.3, 0.45, 0.85],
  DM: [0.3, 0.9, 0.7],
  ZM: [0.55, 1.0, 0.4],
  // Außen im Mittelfeld: etwas mehr Kontrolle und Rückwärtsarbeit als der Flügelstürmer.
  RM: [0.9, 0.55, 0.2],
  LM: [0.9, 0.55, 0.2],
  OM: [0.85, 0.9, 0.15],
  RA: [1.0, 0.45, 0.12],
  LA: [1.0, 0.45, 0.12],
  MS: [1.0, 0.3, 0.06],
  HS: [1.0, 0.55, 0.08],
};

export interface Units {
  attack: number;
  control: number;
  defense: number;
  keeper: number;
  /** Lufthoheit (Kopfball/Sprungkraft) in der Offensive und Defensive. */
  aerialAtt: number;
  aerialDef: number;
  /** Flankenqualität der Außen. */
  crossing: number;
  /** Zweikampfstärke. */
  duel: number;
  /** Ø Passspiel (für Passquote). */
  passing: number;
}

export interface TeamRefs { attack: number; control: number; defense: number }

export function referenceWeights(onPitch: MPlayer[]): TeamRefs {
  const r = { attack: 0, control: 0, defense: 0 };
  for (const m of onPitch) { const w = ROLE[m.pos]; r.attack += w[0]; r.control += w[1]; r.defense += w[2]; }
  return { attack: r.attack || 1, control: r.control || 1, defense: r.defense || 1 };
}

const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 50);

export function computeUnits(onPitch: MPlayer[], refs: TeamRefs): Units {
  let a = 0, c = 0, d = 0;
  let keeper = 0;
  const aerA: number[] = [], aerD: number[] = [], cross: number[] = [], duel: number[] = [], pass: number[] = [];
  for (const m of onPitch) {
    const r = rating(m) * (m.rfit ?? 1);
    const w = ROLE[m.pos], u = m.ru ?? NEUTRAL_RU;
    const iu = m.iu; // Einzelanweisung „Position“ (engine/match/instr.ts)
    if (iu) { a += w[0] * u[0] * r * iu[0]; c += w[1] * u[1] * r * iu[1]; d += w[2] * u[2] * r * iu[2]; }
    else { a += w[0] * u[0] * r; c += w[1] * u[1] * r; d += w[2] * u[2] * r; }
    const at = m.p.attributes;
    const phys = m.cond * (0.8 + 0.2 * m.energy / 100);
    if (m.group === 'GK') keeper = r;
    else {
      const aer = (at.heading * 0.55 + at.jumping * 0.3 + at.strength * 0.15) * phys;
      if (m.group === 'ATT' || m.pos === 'OM') aerA.push(aer);
      if (m.group === 'DEF') { aerD.push(aer); aerA.push(aer * 0.8); }
      if (sideOf(m.pos) !== 'C' || m.pos === 'OM') cross.push(at.crossing * phys);
      duel.push((at.tackling * 0.35 + at.strength * 0.25 + at.marking * 0.2 + at.aggression * 0.1 + at.balance * 0.1) * phys);
      pass.push(at.passing * 0.6 + at.vision * 0.2 + at.firstTouch * 0.2);
    }
  }
  // Ein fehlender Torwart (Feldspieler im Tor) wiegt schwer.
  if (!keeper) keeper = 25;
  // Unterzahl: fehlende Spieler senken die Summe (Referenz = Startformation).
  return {
    attack: a / refs.attack,
    control: c / refs.control,
    defense: d / refs.defense,
    keeper,
    aerialAtt: avg(aerA),
    aerialDef: avg(aerD),
    crossing: avg(cross),
    duel: avg(duel),
    passing: avg(pass),
  };
}

// -----------------------------------------------------------------------------
// Taktik-Einflüsse
// -----------------------------------------------------------------------------

export interface TacticMods {
  att: number;
  def: number;
  ctrl: number;
  /** Angriffshäufigkeit. */
  rate: number;
  /** Fouls/Härte. */
  foul: number;
  /** Energieverbrauch. */
  drain: number;
  /** Anteil Flankenspiel. */
  cross: number;
  /** Anfälligkeit für Konter (des Gegners). */
  exposed: number;
  /** Eigene Konterstärke. */
  counter: number;
  /** Abseitsfalle. */
  trap: number;
  /** Fehleranfälligkeit. */
  errors: number;
  /** Kartenrisiko. */
  cards: number;
  /** Zweikampf. */
  duel: number;
  /** Verletzungsrisiko der eigenen Spieler. */
  injury: number;
}

const norm = (v: number | undefined) => ((v ?? 50) - 50) / 50;

export function tacticMods(t: Tactics | undefined, mentality: Mentality, shout: ShoutId | null, shoutPower: number, talk: number): TacticMods {
  const m: TacticMods = { att: 1, def: 1, ctrl: 1, rate: 1, foul: 1, drain: 1, cross: 1, exposed: 1, counter: 1, trap: 0, errors: 1, cards: 1, duel: 1, injury: 1 };
  // Mentalität mit Ball: Angriffe und Risiko nach vorn.
  switch (t?.style) {
    case 'attacking': m.att *= 1.07; m.rate *= 1.1; break;
    case 'defensive': m.att *= 0.93; m.rate *= 0.88; break;
    case 'counter': m.ctrl *= 0.95; m.counter *= 1.45; m.exposed *= 0.95; m.rate *= 0.95; break;
    // Sehr offensiv: noch mehr Spieler vor dem Ball – mehr Angriffe und Druck, aber hinten offen und mehr Laufarbeit.
    case 'veryAttacking': m.att *= 1.12; m.rate *= 1.18; m.def *= 0.97; m.exposed *= 1.12; m.drain *= 1.05; break;
    default: break;
  }
  // Mentalität gegen den Ball (Wunsch Pascal: eigene Wahl; ohne Wahl wie bisher aus `style` abgeleitet).
  switch (t ? defStyleOf(t) : 'balanced') {
    case 'attacking': m.def *= 0.95; m.exposed *= 1.15; break;
    case 'defensive': m.def *= 1.06; m.exposed *= 0.85; break;
    default: break;
  }
  const tempo = norm(t?.tempo), press = norm(t?.pressing), line = norm(t?.defensiveLine), hard = norm(t?.tackleHardness), width = norm(t?.widthFocus);
  m.rate *= 1 + tempo * 0.1 + press * 0.05;
  m.errors *= 1 + tempo * 0.12;
  m.ctrl *= 1 + press * 0.04 + (t?.buildup === 'short' ? 0.02 : t?.buildup === 'mixed' ? 0.005 : -0.01);
  m.def *= 1 + press * 0.02;
  m.exposed *= 1 + line * 0.18 + press * 0.06;
  m.drain *= 1 + press * 0.12 + tempo * 0.07;
  m.foul *= 1 + hard * 0.2 + press * 0.06;
  m.cards *= 1 + hard * 0.3;
  // Härte gewinnt Zweikämpfe (Balleroberung, Abwehr) – auf Kosten von Fouls und Karten.
  m.duel *= 1 + hard * 0.08;
  m.def *= 1 + hard * 0.02;
  m.ctrl *= 1 + hard * 0.01;
  // Einsatz: mehr Zweikämpfe/Pressing/Wucht, aber schnellerer Energieverlust, mehr Verletzungen und Karten.
  const eff = norm(t?.effort);
  m.duel *= 1 + eff * 0.07;
  m.def *= 1 + eff * 0.02;
  m.ctrl *= 1 + eff * 0.015;
  m.att *= 1 + eff * 0.015;
  m.rate *= 1 + eff * 0.03;
  m.drain *= 1 + eff * 0.13;
  m.foul *= 1 + eff * 0.1;
  m.cards *= 1 + eff * 0.08;
  m.injury *= 1 + eff * 0.3;
  m.cross *= 1 + width * 0.35 + (t?.buildup === 'long' ? 0.15 : t?.buildup === 'mixed' ? 0.075 : 0);
  m.trap = t?.offsideTrap ? 1 : 0;
  // Gegenpressing (ab 2008, engine/tacticEra.ts): Konter des Gegners werden früh gestoppt – das kostet Energie.
  if (t?.counterPress) { m.exposed *= 0.82; m.drain *= 1.07; m.ctrl *= 1.01; }
  // Formation gegen den Ball (engine/defShape.ts): mehr Leute hinten = weniger Konter, mehr vorn = schwächeres
  // eigenes Umschalten nach hinten; jede Umstellung zwischen den Phasen kostet etwas Laufarbeit.
  const sh = defShapeFx(t);
  if (sh.back || sh.front) {
    m.exposed *= 1 - 0.05 * sh.back + 0.03 * sh.front;
    m.def *= 1 + 0.012 * sh.back;
    m.counter *= 1 + 0.04 * sh.front;
    m.drain *= 1 + 0.012 * (Math.abs(sh.back) + Math.abs(sh.front));
  }
  // Ausrichtung im Spiel
  m.att *= 1 + mentality * 0.045;
  m.def *= 1 - mentality * 0.04;
  m.rate *= 1 + mentality * 0.11;
  m.exposed *= 1 + mentality * 0.14;
  m.drain *= 1 + Math.abs(mentality) * 0.05;
  // Zurufe
  if (shout && shoutPower > 0) for (const [k, c] of SHOUT_FX[shout]) (m[k] as number) *= shoutFactor(c, shoutPower);
  // Halbzeitansprache (Faktor um 1)
  m.att *= talk; m.def *= talk; m.ctrl *= talk;
  return m;
}

// -----------------------------------------------------------------------------
// Einzelwerte für Abschluss & Torwart
// -----------------------------------------------------------------------------

export function finishing(m: MPlayer, kind: 'foot' | 'header' | 'long' | 'penalty' | 'freekick'): number {
  const a = m.p.attributes;
  const phys = m.cond * (0.85 + 0.15 * m.energy / 100);
  let v: number;
  switch (kind) {
    case 'header': v = a.heading * 0.6 + a.jumping * 0.25 + a.strength * 0.15; break;
    case 'long': v = a.longShots * 0.6 + a.shotPower * 0.3 + a.technique * 0.1; break;
    case 'penalty': v = (a.penalties ?? 55) * 0.7 + a.composure * 0.3; break;
    case 'freekick': v = (a.freeKicks ?? 50) * 0.75 + a.shotPower * 0.15 + a.technique * 0.1; break;
    default: v = a.shooting * 0.45 + a.composure * 0.25 + a.technique * 0.15 + a.firstTouch * 0.15;
  }
  return v * phys;
}

export function keeperSkill(m: MPlayer | undefined): number {
  if (!m) return 25;
  if (m.group !== 'GK') return 25 + m.p.attributes.agility * 0.15;
  return rating(m);
}
