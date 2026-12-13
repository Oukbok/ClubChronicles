// =============================================================================
// Laufzeit-Zustand einer Mannschaft in der Simulation.
// =============================================================================
import { teamFit } from './tacticFit';
import { computeTraits, leadTeamF, type TeamTraits } from './traits';
import type { TakerKind } from '../../types';
import { teamBoostOf } from '../teamBoost';
import type { Club, Tactics } from '../../types';
import type { FormationSlot } from '../../data/formations';
import type { MPlayer, Mentality, ShoutId, Side, TeamStats } from './types';
import { tacticPlan, type TacticPlan } from './tacticPlan';
import { refreshSkills } from './skills';
import { computeUnits, referenceWeights, tacticMods, type TacticMods, type TeamRefs, type Units } from './team';
import { honourFx, staffStrength } from '../honourEffects';
import { effectiveTactics } from '../tacticEra';
import { autoRole, roleFitFactor, roleFor, roleRef, roleWeights, NEUTRAL_RU, THREE_BACK_PENALTY } from '../tacticRoles';
import { setInstr } from './instr';
import { FRICTION_PASS_BIAS, harmonyOf } from '../harmony';
import { lineupLinks, type LineupLink } from '../lineupLinks';
import { COHESION_NEUTRAL, cohesionErrors, cohesionFactor, cohesionOf, validCohesion } from '../cohesion';

export interface TeamState {
  side: Side;
  club: Club;
  human: boolean;
  /** Verein des Spielers (gespeicherte Aufstellung und Rollen); KI-Vereine wählen Rollen je Spiel selbst. */
  own?: boolean;
  players: MPlayer[]; // alle (Startelf + Bank), Reihenfolge stabil
  formation: string;
  refs: TeamRefs;
  units: Units;
  mods: TacticMods;
  /** Angriffswege und Duell-Verschiebungen aus der Taktik (engine/match/tacticPlan.ts). */
  plan: TacticPlan;
  /** Mannschafts-Eigenschaften aus den Attributen der Elf auf dem Platz (engine/match/traits.ts). */
  tr: TeamTraits;
  /** Saisonjahr (für den Epochen-Mix der Angriffswege). */
  year: number;
  goals: number;
  stats: TeamStats;
  mentality: Mentality;
  subsUsed: number;
  shout: ShoutId | null;
  shoutUntil: number;
  shoutPower: number;
  shoutReadyAt: number;
  shoutHistory: ShoutId[];
  /** Halbzeit des Zuruf-Kontingents (shouts.ts shoutHalf) und dort schon gegebene Zurufe. */
  shoutHalf: number;
  shoutsUsed: number;
  talk: number;
  penaltyTakerId: string | null;
  freeKickTakerId: string | null;
  cornerTakerId: string | null;
  captainId: string | null;
  /** Reihenfolgen für Kapitän/Standards (engine/setPieceOrder.ts); fehlt sie, gelten die Einzel-IDs. */
  orders?: Partial<Record<TakerKind, string[]>>;
  dirty: boolean;
  /** Zwischenspeicher der Spieler auf dem Platz (null = neu berechnen). */
  pitch: MPlayer[] | null;
  /** Zwischenspeicher der Feldspieler auf dem Platz. */
  field?: MPlayer[] | null;
  /** Formation mit Slots und Belegung (Slot-ID → Spieler-ID) – Anzeige/Umstellung im Textmodus. */
  layout?: { formation: string; slots: FormationSlot[]; map: Record<string, string> };
  /** Taktik nur für dieses Spiel (Änderungen im Wechsel-Bildschirm); sonst gilt club.tactics. */
  tactics?: Tactics;
  /** Menschlicher Trainer: Co-Trainer wechselt selbst (autoSubs) – sonst wartet ein Verletzter auf dich. */
  coach?: { autoSubs: boolean };
  // --- Einzelanweisungen / Gegenspieler im Fokus (engine/match/instr.ts; fehlt = keine Wirkung) ---
  /** Irgendeine Einzelanweisung aktiv; Faktoren auf die Angriffswege Dribbling/Steilpass; Fouls im Aufbau. */
  insAny?: boolean; rDr?: number; rSt?: number; foulF?: number;
  /** Jemand deckt Mann gegen Mann; Raum an anderer Stelle (Logit für den Gegner); Bewacher mit „hart angehen“. */
  manMarks?: boolean; loose?: number; hardBy?: MPlayer;
  /** Fokus eines KI-Trainers für dieses Spiel (eigener Verein: `Tactics.oppFocus`). */
  focus?: import('../../types').OppFocus;
  /** Spieltag (ISO) – für die Harmonie der Nachbarn. */
  date?: string;
  /** Harmonie: Stand, für den die Faktoren `MPlayer.hf` gelten, und Paare mit Reibung („id|id“). */
  harmKey?: string;
  harmLay?: TeamState['layout'];
  /** Zwischenspeicher je Paar für dieses Spiel („id|id“ → Faktor, −1 = Reibung). */
  harmPairs?: Map<string, number>;
  fric?: Set<string> | null;
  /** Angriffswege dieser Elf gegen die Abwehr des Gegners (engine/defCover.ts): Anteil je Weg und roter Rest; null = ohne Wirkung. */
  lanes?: import('../defCover').Lanes | null;
  /** Ballgewinn vorn: Anteil der gegnerischen Angriffe, die im Aufbau enden (vor dessen Widerstand, match/cover.ts). */
  pressWin?: number;
}

/** Taktik, die gerade gilt (Spiel-Taktik vor Vereins-Taktik). */
export const tacticsOf = (t: TeamState): Tactics | undefined => t.tactics ?? t.club.tactics;

export function emptyStats(): TeamStats {
  return {
    shots: 0, shotsOnTarget: 0, xg: 0, bigChances: 0, corners: 0, fouls: 0, yellow: 0, red: 0, offsides: 0,
    possession: 0, passes: 0, passesOk: 0, duels: 0, duelsWon: 0, distance: 0, saves: 0,
    crosses: 0, crossesOk: 0, aerials: 0, aerialsWon: 0, dribbles: 0, dribblesOk: 0, counters: 0,
  };
}

export const onPitch = (t: TeamState): MPlayer[] => t.pitch ?? (t.pitch = t.players.filter((m) => m.onPitch));
/** Nach Wechsel/Platzverweis aufrufen. */
export function lineupChanged(t: TeamState): void { t.pitch = null; t.field = null; t.dirty = true; t.harmKey = undefined; refreshSkills(); }
export const fieldPlayers = (t: TeamState): MPlayer[] => t.field ?? (t.field = onPitch(t).filter((m) => m.group !== 'GK'));
/** Eingewechselte Spieler (auch wieder ausgewechselte oder vom Platz gestellte). */
export const subEntries = (t: TeamState): number => t.players.filter((m) => !m.started && (m.onPitch || m.minuteOut !== null)).length;
export const bench = (t: TeamState): MPlayer[] => t.players.filter((m) => !m.onPitch && m.minuteOut === null && !m.started && !m.sinBin);

export function initRefs(t: TeamState): void {
  t.refs = referenceWeights(onPitch(t));
}

/**
 * Rollen der Spieler auf dem Platz (engine/tacticRoles.ts): eigener Verein nach `Tactics.roles` (je Slot),
 * KI-Vereine die passendste Rolle. Neu gesetzt nur, wenn sich Position oder Vorgabe geändert hat.
 */
function assignRoles(t: TeamState, tac: Tactics | undefined, bySlot: Record<string, string>): number {
  if (t.own && t.layout) for (const k in t.layout.map) bySlot[t.layout.map[k]] = k;
  let changed = false, sweep = 0;
  // Dreier-/Fünferkette: mindestens drei Innenverteidiger/Libero (Schienenspieler, Halbverteidiger)
  let cbs = 0;
  for (const m of onPitch(t)) if (m.pos === 'IV' || m.pos === 'LIB') cbs++;
  const three = cbs >= 3;
  for (const m of onPitch(t)) {
    const want = t.own ? tac?.roles?.[bySlot[m.id] ?? ''] ?? '' : '*';
    const key = `${m.pos}|${want}|${three ? 3 : 4}`;
    if (m.roleKey !== key) {
      const ref = roleRef(m.p, m.base);
      const role = t.own ? roleFor(want || undefined, m.pos, t.year) : autoRole(m.p, m.pos, t.year, ref, three);
      m.roleKey = key;
      m.role = role.id;
      m.rf = roleWeights(role);
      m.ru = role.ru ?? NEUTRAL_RU;
      m.rd = role.rd ?? 1;
      m.rfit = roleFitFactor(m.p, role, ref) * (role.threeBack && !three ? THREE_BACK_PENALTY : 1);
      changed = true;
    }
    if (m.group === 'GK' && m.role === 'tw_mit') sweep = 0.12;
  }
  if (changed) refreshSkills();
  return sweep;
}

/**
 * Harmonie der Nachbarn (engine/harmony.ts): Jede Verbindung der Elf auf dem Platz gibt beiden Spielern
 * einen Stärke-Faktor (Blind +3 % … Reibung −3 %); der Faktor eines Spielers ist der Mittelwert seiner
 * Verbindungen (`MPlayer.hf`). Neu gerechnet nur, wenn sich die Besetzung der Slots geändert hat.
 */
const linkCache = new Map<string, LineupLink[]>();
/** Nachbar-Verbindungen der Slots einer Formation (IDs = Slot-IDs), zwischengespeichert nach den Lagen. */
export function slotLinks(slots: readonly FormationSlot[]): LineupLink[] {
  let key = '';
  for (const s of slots) key += `${s.id}:${s.x}:${s.y}:${s.position === 'TW' ? 1 : 0}|`;
  let l = linkCache.get(key);
  if (!l) {
    if (linkCache.size > 300) linkCache.clear();
    l = lineupLinks(slots, slots.find((s) => s.position === 'TW')?.id ?? '');
    linkCache.set(key, l);
  }
  return l;
}
function applyHarmony(t: TeamState): void {
  const lay = t.layout;
  if (!lay || !t.club?.playerIds) return;
  // Unverändert seit der letzten Rechnung (Wechsel/Platzverweis/Umstellung setzen `harmKey` zurück bzw. tauschen `layout`).
  if (t.harmKey !== undefined && t.harmLay === lay) return;
  t.harmLay = lay;
  const pitch = onPitch(t);
  const by = new Map<string, MPlayer>();
  for (const m of pitch) by.set(m.id, m);
  const at: Record<string, MPlayer> = {};
  let key = '';
  for (const s of lay.slots) {
    const m = by.get(lay.map[s.id]);
    if (!m) continue;
    m.slot = s.id;
    at[s.id] = m;
    key += `${s.id}:${m.id}:${s.x}:${s.y}|`;
  }
  if (key === t.harmKey) return;
  t.harmKey = key;
  const ctx = { club: t.club, today: t.date ?? `${t.year}-09-01`, bothPlay: true };
  const pairs = (t.harmPairs ??= new Map());
  const sum = new Map<string, number>(), n = new Map<string, number>();
  let fric: Set<string> | null = null;
  // Verbindungen der Formation; fehlt ein Spieler (Platzverweis), entfallen seine Verbindungen.
  for (const l of slotLinks(lay.slots)) {
    const a = at[l.a], b = at[l.b];
    if (!a || !b) continue;
    const k = a.id < b.id ? `${a.id}|${b.id}` : `${b.id}|${a.id}`;
    let boost = pairs.get(k);
    if (boost === undefined) {
      const h = harmonyOf(a.p, b.p, ctx, false);
      boost = h.grade === 'reibung' ? FRICTION_MARK : h.boost;
      pairs.set(k, boost);
    }
    if (boost === FRICTION_MARK) { (fric ??= new Set()).add(k); boost = -0.03; }
    sum.set(a.id, (sum.get(a.id) ?? 0) + boost); n.set(a.id, (n.get(a.id) ?? 0) + 1);
    sum.set(b.id, (sum.get(b.id) ?? 0) + boost); n.set(b.id, (n.get(b.id) ?? 0) + 1);
  }
  t.fric = fric;
  let changed = false;
  for (const m of pitch) {
    const c = n.get(m.id);
    const hf = c ? 1 + Math.max(-0.03, Math.min(0.03, sum.get(m.id)! / c)) : 1;
    if (hf !== (m.hf ?? 1)) { m.hf = hf; changed = true; }
  }
  if (changed) refreshSkills();
}
/** Merker im Paar-Zwischenspeicher: Reibung (Faktor −3 % und Fehlpässe). */
const FRICTION_MARK = -1;
/** Reibung zwischen Passgeber und Empfänger: Logit-Abzug (0 ohne Reibung). */
export function frictionBias(t: TeamState, a: MPlayer, b: MPlayer): number {
  return t.fric && t.fric.has(a.id < b.id ? `${a.id}|${b.id}` : `${b.id}|${a.id}`) ? FRICTION_PASS_BIAS : 0;
}

/** Mannschaftsteile + Taktik neu berechnen. */
export function refresh(t: TeamState, minute: number): void {
  const active = t.shout && minute < t.shoutUntil ? t.shout : null;
  // Taktik mit den Grenzen der Epoche und der Formation (engine/tacticEra.ts)
  const tac = effectiveTactics(tacticsOf(t), t.year);
  const bySlot: Record<string, string> = {};
  const sweep = assignRoles(t, tac, bySlot);
  applyHarmony(t);
  t.mods = tacticMods(tac, t.mentality, active, active ? t.shoutPower : 0, t.talk);
  // Eingespieltheit (engine/cohesion.ts): 80 = neutral; wenig eingespielt = schwächer und fehleranfälliger.
  // Stammelf-Anteil aus der Startelf gegen die letzten drei Pflichtspiele (Wechsel ändern ihn nicht).
  const co = t.club?.cohesion;
  const coh = tac && validCohesion(co) ? cohesionOf(co, tac, t.year, t.formation, t.players.filter((m) => m.started).map((m) => m.id)).total : COHESION_NEUTRAL;
  if (coh !== COHESION_NEUTRAL) {
    const cf = cohesionFactor(coh);
    t.mods = { ...t.mods, att: t.mods.att * cf, ctrl: t.mods.ctrl * cf, def: t.mods.def * cf, errors: t.mods.errors * cohesionErrors(coh) };
  }
  const sf = staffStrength(t.club?.id); // Stab (game/staffGame.ts bindStaffFactor)
  if (sf !== 1) t.mods = { ...t.mods, att: t.mods.att * sf, ctrl: t.mods.ctrl * sf, def: t.mods.def * sf };
  if (t.side === 'home') { // Festung (game/clubHonours.ts): etwas mehr Heimstärke
    const hs = honourFx(t.club?.id, 'homeStrength');
    if (hs) { t.mods = { ...t.mods, att: t.mods.att * (1 + hs), ctrl: t.mods.ctrl * (1 + hs), def: t.mods.def * (1 + hs) }; }
  }
  // Teamstimmung der Kabine: wirkt seit 11/2026 direkt auf die Spielerstärke (MatchSim.makeTeam, match/teamMood.ts).
  // Teambonus der Führungsspieler auf dem Platz – nur ihr eigener Mannschaftsteil (engine/teamBoost.ts).
  const tb = teamBoostOf(onPitch(t).map((m) => ({ p: m.p, group: m.group })));
  if (tb.att || tb.ctrl || tb.def) t.mods = { ...t.mods, att: t.mods.att * (1 + tb.att), ctrl: t.mods.ctrl * (1 + tb.ctrl), def: t.mods.def * (1 + tb.def) };
  const pitch = onPitch(t);
  t.plan = tacticPlan(tac, t.year, t.mods, coh, sweep, teamFit(pitch.map((m) => ({ p: m.p, pos: m.pos }))));
  setInstr(t, t.own ? bySlot : null); // Einzelanweisungen (nach den Rollen, vor den Mannschaftsteilen)
  t.units = computeUnits(pitch, t.refs);
  t.tr = computeTraits(pitch, t.captainId);
  // Führung auf dem Platz (traits.ts): ein starker Kapitän hebt die Elf leicht an, ein schwacher kostet etwas
  const lf = leadTeamF(t.tr);
  if (lf !== 1) t.mods = { ...t.mods, att: t.mods.att * lf, ctrl: t.mods.ctrl * lf, def: t.mods.def * lf };
  t.dirty = false;
}
