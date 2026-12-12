// „Stimmen des Stabs“ im Reiter Allgemein (Wunsch Pascal 6.12.2026, Mockup coach-assessment/4): drei Sätze
// aus dem Trainerteam – Cheftrainer (Einsatz und Lage im Kader), Co-Trainer bzw. Torwarttrainer (Stärke und
// Schwäche) und Konditionstrainer bzw. Arzt (Körper). Regel Pascal: nur was für die Position zählt – Stärke und
// Schwäche kommen nur aus den für die Position gewichteten Fähigkeiten (`attrTiers`) und werden mit Spielern
// derselben Position und ähnlicher Stärke verglichen, sonst stünde bei jedem Stürmer „verteidigt schwach“.
// Fremde Spieler: Lage in deinem Kader, Urteil der Scouts nur bei genug Kenntnis (Spannen aus game/knowledge.ts).
// Texte: data/staffVoiceTexts.ts (je Lage mindestens 10 Varianten; Wunsch Pascal: Spieler eines Kaders sollen sich
// unterscheiden). Variante = Platz des Spielers im eigenen Kader (nach ID) – Nachbarn bekommen verschiedene Sätze.
import type { Game } from '../../game/state';
import type { Player, Position } from '../../types';
import type { StaffMember } from '../../engine/staffPeople';
import { STAFF_BY_ID } from '../../data/staff';
import { POSITION_NAMES_DE } from '../../engine/positions';
import { ROLE_DEF, squadSpot } from '../../engine/squadRoles';
import { baseRoleOf, roleDemandFor, startersOf } from '../../game/squadRolesGame';
import { attrSpan, KNOW, knowledgeOf } from '../../game/knowledge';
import { hiddenFor } from '../../game/hiddenTraits';
import { isRetired } from '../../game/formerProfile';
import { fitness100, form100, freshness100 } from '../status';
import { BODY_TEXT, COACH_REMARK, COACH_STATUS, SKILL_TEXT } from '../../data/staffVoiceTexts';
import { ATTR_DE, attrTiers, type AttrKey } from './shared';
import { clubMgmt } from '../../game/clubMgmt';
import { exactText, getLang, tx } from '../../i18n';

export interface StaffVoice { role: string; name?: string; text: string }

/** Fähigkeit als Satzglied im Nominativ Singular (passt zu „… ist …“). */
const NP: Partial<Record<AttrKey | 'workRate' | 'aggression' | 'leadership', string>> = {
  crossing: 'sein Flankenspiel', dribbling: 'sein Dribbling', firstTouch: 'seine Ballannahme',
  longPassing: 'sein Spiel mit langen Bällen', passing: 'sein Passspiel', technique: 'seine Technik',
  heading: 'sein Kopfballspiel', longShots: 'sein Schuss aus der Distanz', shooting: 'sein Abschluss',
  shotPower: 'seine Schusskraft', marking: 'seine Deckung', positioning: 'sein Stellungsspiel', tackling: 'sein Tackling',
  corners: 'die Qualität seiner Ecken', freeKicks: 'die Qualität seiner Freistöße', penalties: 'seine Sicherheit vom Punkt',
  composure: 'seine Ruhe am Ball', concentration: 'seine Konzentration', decisions: 'seine Entscheidungsfindung',
  flair: 'seine Kreativität', interceptions: 'sein Spielgespür', offTheBall: 'sein Spiel ohne Ball', teamwork: 'sein Teamwork',
  vision: 'seine Übersicht', acceleration: 'sein Antritt', agility: 'seine Beweglichkeit', balance: 'seine Balance',
  jumping: 'seine Sprungkraft', speed: 'seine Schnelligkeit', stamina: 'seine Ausdauer', strength: 'seine Kraft im Zweikampf',
  aerialReach: 'seine Strafraumbeherrschung', communication: 'sein Kommando in der Abwehr', handling: 'seine Fangsicherheit',
  kicking: 'sein Abstoß', oneOnOnes: 'sein Spiel im Eins-gegen-eins', reflexes: 'sein Reaktionsvermögen',
  rushingOut: 'sein Herauslaufen', workRate: 'seine Laufbereitschaft', aggression: 'seine Zweikampfhärte',
  leadership: 'seine Ausstrahlung',
};
const en = () => getLang() !== 'de';
/** Andere Sprachen: Eintrag „sein Flankenspiel@np“ (code-terms.json, ein Fall für Nominativ und Dativ). */
const np = (k: AttrKey) => en()
  ? (NP[k] ? exactText(`${NP[k]}@np`) : null) ?? tx('sein Wert „{0}“', 'np').replace('{0}', tx(ATTR_DE[k], 'attr').toLowerCase())
  : NP[k] ?? `sein Wert „${ATTR_DE[k]}“`;
/** Dativ: „an seinem Abschluss“, „bei seiner Deckung“. */
const dat = (k: AttrKey) => en() ? np(k) : np(k).replace(/^sein /, 'seinem ').replace(/^seine /, 'seiner ').replace(/^die /, 'der ');
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const hash = (str: string, salt: number) => {
  let h = salt * 2654435761;
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) | 0;
  return Math.abs(h);
};
/** Position des Spielers im eigenen Kader (nach ID), fremde Spieler: fester Wert aus der ID. */
let slotOf: (p: Player) => number = (p) => hash(p.id, 1);
/** Variante je Lage: verschiedene Spieler eines Kaders bekommen verschiedene Sätze, ein Spieler immer denselben. */
/** Satz in der Spielsprache (deutscher Satz = Schlüssel im Wörterbuch). */
const loc = (t: string) => en() ? exactText(t) ?? t : t;
const vary = (p: Player, key: string, xs: string[]): string => loc(xs[(hash(key, 7) + slotOf(p)) % xs.length]);
const fill = (t: string, v: Record<string, string>) => t.replace(/\{(\w+)\}/g, (_, k) => (v[k] == null ? '' : loc(v[k])));

// ---- Maßstab: Spieler derselben Position und ähnlicher Stärke --------------------------------------------
type Norm = Map<AttrKey, { mean: number; sd: number }>;
const NORM_CACHE = new WeakMap<Game, { day: string; m: Map<string, Norm> }>();

function positionNorm(g: Game, pos: Position, ov: number, keys: AttrKey[]): Norm {
  let c = NORM_CACHE.get(g);
  if (!c || c.day !== g.calendar.currentDate) { c = { day: g.calendar.currentDate, m: new Map() }; NORM_CACHE.set(g, c); }
  const id = `${pos}|${ov}`;
  const hit = c.m.get(id);
  if (hit) return hit;
  const same = Object.values(g.players).filter((x) => x && x.naturalPosition === pos && !x.isYouth && !isRetired(x));
  let peers: Player[] = [];
  for (const band of [4, 8, 14]) { peers = same.filter((x) => Math.abs(x.overall - ov) <= band); if (peers.length >= 25) break; }
  if (peers.length < 8) peers = same;
  const out: Norm = new Map();
  // Immer alle Positionswerte rechnen (der Zwischenspeicher gilt je Position und Stärke, nicht je Abfrage).
  for (const k of new Set([...attrTiers(pos).keys(), ...keys])) {
    const vals = peers.map((x) => x.attributes[k] ?? 0);
    const mean = vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : 50;
    const sd = vals.length > 1 ? Math.sqrt(vals.reduce((a, b) => a + (b - mean) ** 2, 0) / vals.length) : 10;
    out.set(k, { mean, sd: Math.max(4, sd) });
  }
  c.m.set(id, out);
  return out;
}

/** Stärkste und schwächste Fähigkeit für die Position, gemessen an Spielern derselben Position und Klasse. */
function standouts(g: Game, p: Player, value: (k: AttrKey) => number | null) {
  const pos = p.naturalPosition;
  const tiers = attrTiers(pos);
  const keys = [...tiers.keys()];
  const norm = positionNorm(g, pos, p.overall, keys);
  let best: { k: AttrKey; z: number } | null = null, worst: { k: AttrKey; z: number } | null = null, low: { k: AttrKey; z: number } | null = null;
  for (const k of keys) {
    const v = value(k);
    const n = norm.get(k);
    if (v == null || !n) continue;
    const z = ((v - n.mean) / n.sd) * (tiers.get(k) === 'core' ? 1 : 0.75);
    if (z >= 0.5 && (!best || z > best.z)) best = { k, z };
    if (z <= -0.5 && (!worst || z < worst.z)) worst = { k, z };
    if (z < 0 && (!low || z < low.z)) low = { k, z };
  }
  return { best, worst, low };
}

function skillSentence(p: Player, s: ReturnType<typeof standouts>): string {
  const { best, worst, low } = s;
  const ph = (k: AttrKey) => ({ a: np(k), d: dat(k) });
  const strong = best && fill(vary(p, best.z >= 1.3 ? 'strongTop' : 'strongMid', SKILL_TEXT[best.z >= 1.3 ? 'strongTop' : 'strongMid']), ph(best.k));
  const weak = worst && fill(vary(p, worst.z <= -1.3 ? 'weakBig' : 'weakMild', SKILL_TEXT[worst.z <= -1.3 ? 'weakBig' : 'weakMild']), ph(worst.k));
  if (strong && weak) return `${cap(strong)}, ${weak}.`;
  if (strong && low) return `${cap(strong)}, ${fill(vary(p, 'lowMild', SKILL_TEXT.lowMild), ph(low.k))}.`;
  if (strong) return `${cap(strong)}, ${vary(p, 'noWeak', SKILL_TEXT.noWeak)}.`;
  if (weak) return `${vary(p, 'noStrong', SKILL_TEXT.noStrong)}, ${weak}.`;
  return vary(p, 'none', SKILL_TEXT.none);
}

// ---- Wer spricht ------------------------------------------------------------------------------------------
function speaker(g: Game, roles: string[]): { role: string; name?: string } | null {
  const staff: StaffMember[] = clubMgmt(g).staff ?? [];
  for (const r of roles) {
    const m = staff.find((x) => x.roleId === r);
    if (m) return { role: STAFF_BY_ID[r]?.name ?? r, name: m.name };
  }
  return null;
}
const head = (g: Game) => speaker(g, ['cheftrainer']) ?? { role: 'Cheftrainer' };

// ---- Die drei Stimmen -------------------------------------------------------------------------------------
/** Position als Person mitten im Satz („als rechter Verteidiger“, „als zentraler Mittelfeldspieler“). */
const POS_PERSON: Partial<Record<Position, string>> = {
  RV: 'rechter Verteidiger', LV: 'linker Verteidiger', DM: 'defensiver Mittelfeldspieler', ZM: 'zentraler Mittelfeldspieler',
  RM: 'rechter Mittelfeldspieler', LM: 'linker Mittelfeldspieler', OM: 'offensiver Mittelfeldspieler', HS: 'hängende Spitze',
};
const ORDER = ['star', 'key', 'rotation', 'sub', 'prospect', 'backup'];
const monthsUntil = (iso: string, today: string) =>
  (Number(iso.slice(0, 4)) - Number(today.slice(0, 4))) * 12 + Number(iso.slice(5, 7)) - Number(today.slice(5, 7));

/** Auffälligstes Merkmal für den Zusatzsatz des Cheftrainers (oder keins). */
function remarkKey(g: Game, p: Player): string | null {
  const r = p.role;
  if (r?.out && r.out === g.season) return 'unhappy';
  if (r) {
    const diff = ORDER.indexOf(baseRoleOf(g, p, g.clubs[g.managedClubId])) - ORDER.indexOf(r.r);
    if (diff <= -1) return 'wantsMore';
    if (diff >= 2) return 'overrated';
  }
  const st = p.seasonStats;
  const avg = st && st.ratedMatches >= 4 ? st.averageRating : null;
  if ((avg != null && avg >= 6.6) || form100(p) >= 90) return 'hot';
  if ((avg != null && avg <= 4.3) || form100(p) <= 30) return 'cold';
  if (p.contract?.expiryDate && monthsUntil(p.contract.expiryDate, g.calendar.currentDate) <= 6) return 'contract';
  const pot = Math.max(p.overall, p.development?.basePotential ?? p.overall);
  if (p.age <= 23 && pot - p.overall >= 8) return 'talent';
  if (p.age >= 32) return 'veteran';
  const d = p.development;
  if ((d?.professionalism ?? 50) >= 82) return 'pro';
  if ((d?.professionalism ?? 50) <= 28) return 'lazy';
  if ((d?.ambition ?? 50) >= 85) return 'hungry';
  if ((d?.bigMatchTemperament ?? 50) >= 82) return 'bigGame';
  if ((d?.bigMatchTemperament ?? 50) <= 25) return 'nervous';
  return null;
}

function coachLine(g: Game, p: Player): string {
  const own = g.clubs[g.managedClubId];
  const pos = POS_PERSON[p.naturalPosition] ?? POSITION_NAMES_DE[p.naturalPosition];
  const squad = own.playerIds.map((id) => g.players[id]).filter((x): x is Player => !!x && !x.isYouth);
  const spot = squadSpot(p, squad, startersOf(own));
  // Nächster Konkurrent vor ihm (genau ein Name, Texte sind darauf geschrieben).
  const names = spot.better.length ? spot.better[spot.better.length - 1].name : '';
  const v = { pos, names };
  if (p.clubId !== own.id) {
    const role = ROLE_DEF[roleDemandFor(g, p, own).base].label;
    const key = spot.ahead === 0 || !names ? 'foreignTop' : 'foreignBehind';
    return fill(vary(p, key, COACH_STATUS[key]), { ...v, role });
  }
  if (p.isYouth) return vary(p, 'youth', COACH_STATUS.youth);
  const r = p.role?.r;
  const key = !r ? 'open'
    : r === 'key' ? (spot.ahead === 0 || !names ? 'keyTop' : 'keyBehind')
    : r === 'backup' ? (names ? 'backup' : 'backupAlone')
    : r;
  const head = fill(vary(p, key, COACH_STATUS[key] ?? COACH_STATUS.open), v);
  const rk = remarkKey(g, p);
  return rk ? `${head} ${vary(p, `r-${rk}`, COACH_REMARK[rk])}` : head;
}

function bodyKey(g: Game, p: Player, own: boolean, staminaZ: number | null): string {
  const hid = hiddenFor(g, p, 'verletzung');
  const prone = hid.word ? hid.level : null; // 0 kaum kleinzukriegen … 4 sehr verletzungsanfällig
  if (!own) return prone == null ? 'foreignUnknown' : prone >= 3 ? 'foreignProne' : prone <= 1 ? 'foreignRobust' : 'foreignNormal';
  if (p.availability === 'injured') return 'injured';
  if (p.availability === 'ill') return 'ill';
  if (freshness100(p) < 55) return 'tired';
  if (fitness100(p) < 60) return 'unfit';
  const twoYears = new Date(Date.parse(g.calendar.currentDate) - 730 * 86400000).toISOString().slice(0, 10);
  if ((p.history?.injuries ?? []).filter((x) => x.date >= twoYears && x.days >= 21).length >= 3) return 'oftHurt';
  if (prone != null && prone >= 3) return 'prone';
  if (p.age <= 19) return 'young';
  if (p.age >= 32) return 'veteran';
  if (staminaZ != null && staminaZ >= 1) return 'stamina';
  if (prone === 0) return 'robust';
  if (fitness100(p) >= 90 && freshness100(p) >= 85) return 'top';
  return 'normal';
}

/** Platz des Spielers unter allen Kaderspielern mit derselben Körper-Lage (je Spieltag gemerkt), damit im
 *  eigenen Kader bis zu zehn Spieler derselben Lage zehn verschiedene Sätze bekommen. */
const BODY_RANK = new WeakMap<Game, { day: string; rank: Map<string, number> }>();
function bodyRank(g: Game, p: Player): number | null {
  if (p.clubId !== g.managedClubId) return null;
  let c = BODY_RANK.get(g);
  if (!c || c.day !== g.calendar.currentDate) {
    const groups = new Map<string, string[]>();
    for (const id of [...g.clubs[g.managedClubId].playerIds].sort()) {
      const x = g.players[id];
      if (!x || x.isYouth) continue;
      const k = bodyKey(g, x, true, staminaZOf(g, x));
      groups.set(k, [...(groups.get(k) ?? []), id]);
    }
    const rank = new Map<string, number>();
    for (const ids of groups.values()) ids.forEach((id, i) => rank.set(id, i));
    c = { day: g.calendar.currentDate, rank };
    BODY_RANK.set(g, c);
  }
  return c.rank.get(p.id) ?? null;
}

function bodyLine(g: Game, p: Player, own: boolean, staminaZ: number | null): string {
  const key = bodyKey(g, p, own, staminaZ);
  const xs = BODY_TEXT[key];
  const r = own ? bodyRank(g, p) : null;
  const t = r != null ? xs[(hash(key, 7) + r) % xs.length] : vary(p, `b-${key}`, xs);
  return fill(t, { days: String(p.injury?.daysRemaining ?? '?') });
}

/** Ausdauer im Vergleich zu Spielern derselben Position (nur wenn sie für die Position zählt). */
function staminaZOf(g: Game, p: Player): number | null {
  if (!attrTiers(p.naturalPosition).has('stamina')) return null;
  const n = positionNorm(g, p.naturalPosition, p.overall, ['stamina']).get('stamina');
  return n ? (p.attributes.stamina - n.mean) / n.sd : null;
}

/** Drei Stimmen (oder keine, ohne Spielstand / nach dem Karriereende). */
export function staffVoices(g: Game | undefined, p: Player): StaffVoice[] {
  if (!g || isRetired(p) || !g.clubs[g.managedClubId]) return [];
  const own = p.clubId === g.managedClubId;
  const gk = p.naturalPosition === 'TW';
  if (own) {
    const ids = [...g.clubs[g.managedClubId].playerIds].sort();
    const at = ids.indexOf(p.id);
    slotOf = (x) => (x.id === p.id && at >= 0 ? at : hash(x.id, 1));
  } else slotOf = (x) => hash(x.id, 1);
  const out: StaffVoice[] = [{ ...head(g), text: coachLine(g, p) }];
  // Stärke/Schwäche: eigene Spieler genau, fremde nur bei genug Kenntnis und enger Spanne.
  const knows = own || knowledgeOf(g, p) >= KNOW.rough;
  const value = (k: AttrKey): number | null => {
    if (own) return p.attributes[k] ?? null;
    const s = attrSpan(p, k, g);
    return s.hi - s.lo <= 12 ? s.mid : null;
  };
  const so = knows ? standouts(g, p, value) : null;
  const skillWho = own ? (speaker(g, gk ? ['torwarttrainer', 'cotrainer'] : ['cotrainer']) ?? head(g)) : (speaker(g, ['chefscout']) ?? { role: 'Scouts' });
  out.push({ ...skillWho, text: so ? skillSentence(p, so) : vary(p, 'unknown', SKILL_TEXT.unknown) });
  // Körper: Ausdauer zählt nur, wenn sie für die Position gewichtet ist.
  const staminaZ = own ? staminaZOf(g, p) : so && attrTiers(p.naturalPosition).has('stamina')
    ? (() => { const n = positionNorm(g, p.naturalPosition, p.overall, ['stamina']).get('stamina'); const v = value('stamina'); return n && v != null ? (v - n.mean) / n.sd : null; })()
    : null;
  const bodyWho = own ? (speaker(g, ['athletiktrainer', 'konditionstrainer', 'mannschaftsarzt', 'physio_haupt']) ?? head(g)) : (speaker(g, ['mannschaftsarzt']) ?? { role: 'Ärzte' });
  out.push({ ...bodyWho, text: bodyLine(g, p, own, staminaZ) });
  return out;
}
