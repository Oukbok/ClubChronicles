// =============================================================================
// STARSPIELER (früher „Ausnahmetalente“) – stiller Ablauf (Wunsch Pascal: keine
// Nachricht „ein Starspieler ist erschienen“, keine Markierung, verdeckte Werte nie
// als Zahl). Liste: data/legends/ (Datensatz-Feld `legendsV2`), zufällige Stars:
// game/starGen.ts, Vereine/Einsetzen: game/starPlace.ts, Regeln data/starRules.ts.
//
// HERKUNFT: Jeder Starspieler entsteht mit 15 in seinem Heimatland in der Jugend
//  eines Vereins – volle Kader (auch dein Verein) oder Weltjugend – gewichtet nach
//  Jugendqualität und etwas nach Ruf, fast immer 1. Liga, selten 2. Liga. Übersee
//  (Länder ohne Ligen in der Welt): wächst unsichtbar auf, wechselt im üblichen Alter
//  nach Europa (`overseasAge`). DDR-Jahrgänge bei BRD-Start: bis 1990 unsichtbar.
//  Danach keine Sonderregeln: Abwerbung in der Jugend, Wechsel, Verkäufe – alles über
//  die normalen Märkte (Weltfenster, KI, du). Ostblock: Sperre bis zur Öffnung.
// SPIELSTART MITTEN IN DER KARRIERE (1975/1995/2010 …): Ältere sitzen als Profis bei
//  starken Vereinen ihres Landes bzw. (wer zu gut für die Heimat ist) bei internationalen
//  Topvereinen – gewichtet nach Stärke, mit Ausländerregel, nie beim eigenen Verein.
// ENTWICKLUNG: Potenzial des Vorbilds; bis 16 folgt er dessen Kurve, mit 17 halb, ab 18
//  wie jeder Spieler. Keine feste Spitze: Entfaltung (volle Spieler) bzw. eine gleich
//  große Schwankung (Weltspieler, `drift`) heben oder senken ihn.
// KENNUNG: `done[eintrag]` = aktuelle Spieler-ID ('-' = entfallen, '~' = noch unsichtbar),
//  nachgeführt über game/starIds.ts `renameStar` und die Aufrück-Liste der Weltjugend.
// Alte Spielstände ohne `legends2`: keine Starspieler. Alte mit `legends2` (ohne `v`):
//  `migrateLegendCaps` (feste Spitze entfernt), danach läuft alles weiter wie neu.
// =============================================================================
import { baseMarketValue as youthMarketCap } from '../engine/youthShared';
import type { Club, Player } from '../types';
import type { Game } from './state';
import { homeCountryKey } from './state';
import { LEGENDS, isCentury, legendById, type LegendDef } from '../data/legends';
import { ageOn, decorateLegend, defPotential, legendHooks, legendPlayerId, legendStrengthAt, makeLegendYouth, seededRng, youthTargetOf } from './legendFactory';
import { natAt } from '../data/nationEras';
import { countsAsForeign, homeRules, isNational, matchForeignCap } from '../engine/registration';
import { isLeagueClub } from '../engine/clubEconomy';
import { recordTransfer } from '../engine/history';
import { bookTransfer } from '../engine/finances';
import { economyScale } from '../engine/economy';
import { GROUP_OF } from '../engine/aiManager';
import { academyLevelOf } from '../engine/youthAcademy';
import { refreshOverall, applyOverallChange } from '../engine/development';
import { closedForForeigners, eastClosed, OVERSEAS_DEFAULT, OVERSEAS_LINKS, overseasAge, worldKeyOf } from '../data/starRules';
import { genCenturyCount, genCount, genDef, replaceDef } from './starGen';
import { beginStartPlacement, endStartPlacement, pickW, placePro, placeYouth, proWeightOf, starCands, youthWeightOf, type StarCand } from './starPlace';
import { bumpStars, starRev } from './starIds';
import { setWorldPlayerDecorator, setWorldPlayerHooks, setWorldStarIds, WP_FIELD as W, type WP } from './worldPool';
import { setStarYouthCheck, setWorldYouthValues, worldYouthEntry } from './worldYouth';
import { applyCareerContract, applyCareerHistory, careerCand, careerCutoff, startStation } from './legendCareer';
import { CAREER_END } from '../data/legends';
import { isRealSquadClub, pruneRealSquads } from './realSquads';
import { legendAllowed, REPL_PREFIX, starAmountOf, type StarAmount } from './starAmount';
import { isHumanClub } from './humanData';

export interface LegendsState {
  on: boolean;
  /** Eintrag → aktuelle Spieler-ID ('-' = entfallen, '~' = wächst noch unsichtbar auf). */
  done: Record<string, string>;
  /** 2 = Starspieler weltweit (Stand Wunsch Pascal 11/2026). */
  v?: 2;
  /** Zufällige Starspieler (Kennung g…/c…/k…): [Art 1 Star / 2 Jahrhunderttalent, Potenzial, Frühreife × 100, Geburtsjahr]. */
  gen?: Record<string, [number, number, number, number]>;
  /** Letzter Spawn-Jahrgang zufälliger Starspieler. */
  gy?: number;
  /** Spielbeginn = Stichtag der Laufbahnen (game/legendCareer.ts); fehlt = 1. Juli des Startjahres. */
  sd?: string;
  /** Starspieler-Menge der Wahl beim Spielstart (game/starAmount.ts); fehlt = alle. */
  amount?: StarAmount;
}

const START = '1975-07-01';
const salt = (g: Game): string => g.youthSalt ?? '|';
/** Saison (Startjahr) zu einem Datum: ab 1. Juli die neue Saison. */
const seasonYearOf = (date: string) => Number(date.slice(0, 4)) - (Number(date.slice(5, 7)) >= 7 ? 0 : 1);

// -----------------------------------------------------------------------------
// Ausländerregel (volle Kader)
// -----------------------------------------------------------------------------
/**
 * Ausländerregel der Saison (data/registrationRules.ts, engine/registration.ts): Darf der
 * Verein den Profi `p` noch aufnehmen, ohne die Regel zu brechen? (Spielberichtsbogen,
 * Nicht-Europäer unter Vertrag, ab 2006 Pflichtzahl Einheimische; `drop` = geht dafür.)
 */
export function foreignRoom(g: Game, club: Club, p: Player, year: number, drop?: Player): boolean {
  const squad = club.playerIds.map((pid) => g.players[pid]).filter((x): x is Player => !!x && x.id !== drop?.id && x.id !== p.id);
  const r = homeRules(year);
  const cap = matchForeignCap(year);
  if (cap != null && countsAsForeign(p, year) && squad.filter((x) => countsAsForeign(x, year)).length >= cap) return false;
  if (r.contractForeign != null && countsAsForeign(p, year) && squad.filter((x) => countsAsForeign(x, year)).length >= r.contractForeign) return false;
  if (r.minNational != null && drop && isNational(drop, year) && !isNational(p, year)
    && squad.filter((x) => isNational(x, year)).length < r.minNational) return false;
  return true;
}

function weakestOf(g: Game, club: Club, def: LegendDef, ids: Set<string>): Player | undefined {
  const cand = club.playerIds.map((id) => g.players[id]).filter((x): x is Player => !!x && GROUP_OF[x.naturalPosition] === GROUP_OF[def.pos] && !ids.has(x.id));
  cand.sort((a, b) => a.overall - b.overall);
  return cand.length >= 2 ? cand[0] : undefined;
}

/** Wie `foreignRoom` für ein noch nicht erzeugtes Ausnahmetalent (Neuzugang ohne Stationen im Land). */
export function legendRoom(g: Game, club: Club, def: LegendDef, date: string, s: string, start: boolean): boolean {
  const year = seasonYearOf(date);
  const id = legendPlayerId(def, club.id, s, false, Number(date.slice(0, 4)));
  const nat = def.country === 'DDR' ? 'GER' : natAt(def.country, Number(date.slice(0, 4)), id);
  const probe = { id, nationality: nat, naturalPosition: def.pos, history: { stations: [] } } as unknown as Player;
  return foreignRoom(g, club, probe, year, start ? weakestOf(g, club, def, legendIds(g)) : undefined);
}

// -----------------------------------------------------------------------------
// Kennungen
// -----------------------------------------------------------------------------
let idCache: { g: Game; d: Record<string, string>; rev: number; set: Set<string>; key: Map<string, string> } | null = null;
/** Zwischenspeicher leeren (game/resetModuleState.ts). */
export function clearLegendCache(): void { idCache = null; }
const EMPTY_DONE: Record<string, string> = {};
// Gültig, solange derselbe Spielstand, dasselbe `done`-Objekt und derselbe Änderungszähler. Jede Stelle, die
// in `done` einen Eintrag hinzufügt oder löscht, zählt `bumpStars` hoch (Leistung 12/2026: vorher zählte
// jede Abfrage alle ≈ 27 000 Schlüssel, im Saisonwechsel zehntausende Male).
function cache(g: Game) {
  const d = g.legends2?.done ?? EMPTY_DONE;
  const rev = starRev(g);
  if (idCache && idCache.g === g && idCache.d === d && idCache.rev === rev) return idCache;
  const key = new Map<string, string>();
  for (const [k, v] of Object.entries(d)) if (v !== '-' && v !== '~') key.set(v, k);
  idCache = { g, d, rev, set: new Set(key.keys()), key };
  return idCache;
}
const hasOwn = (o: object, k: string) => Object.prototype.hasOwnProperty.call(o, k);
/** Eintrag in `done` hinzugekommen: Zähler hochzählen und einen gültigen Zwischenspeicher fortschreiben statt neu aufbauen
 *  (Leistung 12/2026: beim Spielstart mit ≈ 40 000 Kaderspielern sonst einmal je Eintrag alle Schlüssel). */
function noteAdded(g: Game, k: string, v: string): void {
  const c = idCache;
  const fresh = !!c && c.g === g && c.d === g.legends2?.done && c.rev === starRev(g);
  bumpStars(g);
  if (!fresh) return;
  c!.rev = starRev(g);
  if (v !== '-' && v !== '~') { c!.set.add(v); c!.key.set(v, k); }
}
/** Spieler-IDs aller erschienenen Starspieler. */
export function legendIds(g: Game): Set<string> { return cache(g).set; }
/** Eintrag eines Spielers (undefined = kein Starspieler). */
export const starKeyOf = (g: Game, id: string): string | undefined => cache(g).key.get(id);

/** Eintrag zu einer Kennung: Liste oder zufällig (g…/c…), sonst undefined. */
export function defOfKey(g: Game, key: string): LegendDef | undefined {
  const l = legendById(key);
  if (l) return l;
  if (key.startsWith(REPL_PREFIX)) { const o = legendById(key.slice(REPL_PREFIX.length)); return o ? replaceDef(salt(g), o) : undefined; }
  const m = /^([gc])(\d{4})_(\d+)$/.exec(key);
  return m ? genDef(salt(g), Number(m[2]), Number(m[3]), m[1] === 'c') : undefined;
}

// -----------------------------------------------------------------------------
// Einsetzen
// -----------------------------------------------------------------------------
interface Round { g: Game; date: string; year: number; start: boolean; s: string; cands: StarCand[]; per: Map<string, number>; /** Spieler ≥ 84 je Verein (Gehaltsgefüge). */ good: Map<string, number> }

function spreadW(rd: Round, c: StarCand, w: number): number { return w / (1 + 0.7 * (rd.per.get(c.id) ?? 0)); }

/** Ziel-Länder eines Wechsels aus Übersee bzw. ins Ausland. */
function abroadCands(rd: Round, from: string, links?: [string, number][]): { c: StarCand; w: number }[] {
  const lw = new Map(links ?? []);
  return rd.cands.filter((c) => c.level <= 1 && c.country !== from && !eastClosed(from, c.country, rd.year) && !closedForForeigners(c.country, rd.year) && (!links || lw.has(c.country)))
    .map((c) => ({ c, w: links ? lw.get(c.country)! : 1 }));
}

function fixedCand(rd: Round, def: LegendDef): StarCand | undefined {
  // Vereins-ID des Datensatzes bzw. der Weltdaten; Auslandsvereine laufen im Spiel als `w_<id>` (engine/worldData.ts).
  // Ohne Startverein: Jugendverein seiner Laufbahn, sofern er dort schon vor dem Spielbeginn war.
  const yc = !def.club ? startStation(def, careerCutoff(rd.g)) : undefined;
  const id = def.club || (yc?.youth ? yc.club : '');
  const c = id ? careerCand(rd.cands, id) : undefined;
  if (!c) return undefined;
  if (c.full && !clubMeets(rd.g, rd.g.clubs[c.id], def)) return undefined;
  if (c.own && !def.ownOk && !(yc?.youth && id === yc.club)) return undefined; // Laufbahn: auch der eigene Verein (Entscheidung Pascal 6.12.2026)
  return c;
}

function proPick(rd: Round, def: LegendDef, list: { c: StarCand; w: number }[], x: number, r: () => number): StarCand | undefined {
  const t = Math.max(x + 2, (x + defPotential(def)) / 2);
  // Vereine mit echtem Kader (game/realSquads.ts): beim Spielstart nur über die Laufbahn, keine zufälligen Stars.
  const ok = list.filter(({ c }) => !c.own && !(rd.start && isRealSquadClub(c.id, rd.year)) && (!c.full || legendRoom(rd.g, rd.g.clubs[c.id], def, rd.date, rd.s, rd.start)));
  return pickW(ok, ({ c, w }) => spreadW(rd, c, w * proWeightOf(c, t)) / Math.pow(1 + 0.6 * (rd.good.get(c.id) ?? 0), 2), r)?.c;
}

/** Profi einsetzen und verbuchen. */
function putPro(rd: Round, def: LegendDef, c: StarCand, r: () => number, from: string): string {
  const { g, date } = rd;
  const { id, p } = placePro(g, def, c, date, rd.s, rd.start ? r() : r() * 0.6, rd.start, legendIds(g));
  if (p) {
    const club = g.clubs[c.id];
    if (rd.start) {
      // Schon vor Spielbeginn im Verein: Beginn der ersten Station aus dem Datensatz (Editor).
      if (def.since && /^\d{4}-\d{2}-\d{2}$/.test(def.since) && def.since <= date) p.clubSince = def.since;
      const w = weakestOf(g, club, def, legendIds(g));
      if (w && w.id !== p.id) { club.playerIds = club.playerIds.filter((x) => x !== w.id); delete g.players[w.id]; }
    } else {
      const fee = Math.max(0, Math.min(club.finances.transferBudget, Math.round(p.contract.transferValue * 0.8 / 5000) * 5000));
      if (fee > 0) { club.finances.transferBudget -= fee; bookTransfer(club, fee, true, p.fullName, date, false); }
      recordTransfer(p, from, club.name, Math.round(fee * economyScale(rd.year)), date);
    }
  }
  rd.per.set(c.id, (rd.per.get(c.id) ?? 0) + 1);
  rd.good.set(c.id, (rd.good.get(c.id) ?? 0) + 1);
  return id;
}

/** Weg eines Eintrags an einem 1. Juli (bzw. Spielstart). Rückgabe: neue ID, '~', '-' oder null (warten). */
function spawnOne(rd: Round, def: LegendDef): string | null {
  const { g, date, year } = rd;
  // Jahrgangsalter wie die Jugend (Saisonjahr − Geburtsjahr), damit U17/U19 und Profis zusammenpassen.
  const age = year - Number(def.birth.slice(0, 4));
  if (def.spawnYear && Number(date.slice(0, 4)) < def.spawnYear) return null;
  if (rd.start && def.career?.length) { const v = spawnByCareer(rd, def, age); if (v !== undefined) return v; }
  // Kaderspieler (echte Kader ab 2022) nur über ihre Laufbahn beim Spielstart, sonst nie.
  if (def.squad) return '-';
  if (age > 34) return '-';
  if (age < 15) return null;
  const r = seededRng(`${def.id}|${rd.s}|${date}`);
  const key = worldKeyOf(def.country, year);
  const home = key ? rd.cands.filter((c) => c.country === key) : [];
  const fixed = fixedCand(rd, def);
  if (def.club && !fixed && def.clubIf?.fallback === 'wait' && age < 23) return null;
  // Übersee mit vorgegebenem Verein in Europa (Editor): wächst unsichtbar auf, wechselt im üblichen Alter dorthin.
  if (!key && fixed) {
    const ea = overseasAge(Number(def.birth.slice(0, 4)) + 19, seededRng(`${def.id}|${rd.s}|ea`)(), def.maturity);
    if (age < ea) return '~';
    if (!fixed.full || legendRoom(g, g.clubs[fixed.id], def, date, rd.s, rd.start)) return putPro(rd, def, fixed, r, 'Ausland');
  }
  // Übersee bzw. (noch) keine Vereine im Land (DDR vor der Wende bei BRD-Start): unsichtbar.
  if (!home.length && !fixed) {
    if (key) return '~';
    const ea = overseasAge(Number(def.birth.slice(0, 4)) + 19, seededRng(`${def.id}|${rd.s}|ea`)(), def.maturity);
    if (age < ea) return '~';
    const to = proPick(rd, def, abroadCands(rd, '', OVERSEAS_LINKS[def.country] ?? OVERSEAS_DEFAULT), legendStrengthAt(def, age, 0), r);
    return to ? putPro(rd, def, to, r, 'Ausland') : '~';
  }
  if (age <= 18) {
    const c = fixed ?? pickW(home, (x) => spreadW(rd, x, youthWeightOf(x, defPotential(def))), r);
    if (!c) return null;
    rd.per.set(c.id, (rd.per.get(c.id) ?? 0) + 1);
    return placeYouth(g, def, c, date, rd.s, r) || null;
  }
  if (fixed && (!fixed.full || legendRoom(g, g.clubs[fixed.id], def, date, rd.s, rd.start))) return putPro(rd, def, fixed, r, 'Ausland');
  const x = legendStrengthAt(def, age, 0);
  // Zu gut für die Heimat? Dann (ohne Eisernen Vorhang) mit Wahrscheinlichkeit bei einem Topverein im Ausland.
  const bestHome = Math.max(...home.map((c) => c.s));
  const abroad = abroadCands(rd, key!);
  const bestAbroad = abroad.length ? Math.max(...abroad.map((a) => a.c.s)) : 0;
  const era = Math.min(1, 0.5 + Math.max(0, year - 1975) / 40);
  const pAbroad = Math.min(0.75, Math.max(0, (bestAbroad - bestHome - 2) / 10)) * era * (x >= bestHome - 2 ? 1 : 0.3);
  const goAbroad = abroad.length && r() < pAbroad;
  const to = proPick(rd, def, goAbroad ? abroad : home.map((c) => ({ c, w: 1 })), x, r) ?? (goAbroad ? undefined : proPick(rd, def, abroad, x, r));
  return to ? putPro(rd, def, to, r, key === 'DDR' || def.country === 'DDR' ? 'DDR' : 'Ausland') : null;
}

/**
 * Spielstart mit Laufbahn (game/legendCareer.ts): Verein der Station an diesem Tag, auch der eigene
 * Verein und ohne Rücksicht auf freie Ausländerplätze (so war es in echt). undefined = Laufbahn hilft
 * nicht weiter (beginnt später, Verein nicht in der Welt) → übliche Regeln.
 */
function spawnByCareer(rd: Round, def: LegendDef, age: number): string | null | undefined {
  const { g, date } = rd;
  const st = startStation(def, date);
  if (!st) return undefined;
  if (st.club === CAREER_END) return '-';
  if (age < 15 || age > 42) return age < 15 ? undefined : '-';
  const c = careerCand(rd.cands, st.club);
  if (!c) return undefined;
  const r = seededRng(`${def.id}|${rd.s}|${date}|car`);
  if (st.youth && age <= 18) {
    rd.per.set(c.id, (rd.per.get(c.id) ?? 0) + 1);
    return placeYouth(g, def, c, date, rd.s, r) || undefined;
  }
  const id = putPro(rd, def, c, r, 'Ausland');
  const p = g.players[id];
  if (p) { applyCareerHistory(g, p, def, date); applyCareerContract(g, p, def, date); makeForeignRoom(g, g.clubs[p.clubId], p, rd.year); }
  return id;
}

/** Laufbahn-Star über der Ausländerregel: erzeugte Ausländer (keine Starspieler) gehen dafür, schwächste zuerst. */
function makeForeignRoom(g: Game, club: Club | undefined, p: Player, year: number): void {
  const cap = matchForeignCap(year);
  if (!club || cap == null || !countsAsForeign(p, year)) return;
  const stars = legendIds(g);
  const foreign = () => club.playerIds.map((id) => g.players[id]).filter((x): x is Player => !!x && countsAsForeign(x, year));
  while (foreign().length > cap) {
    // Der neue Starspieler selbst steht noch nicht in `stars` (Eintrag folgt erst nach dem Einsetzen) – nie ihn selbst streichen.
    const w = foreign().filter((x) => x.id !== p.id && !stars.has(x.id)).sort((a, b) => a.overall - b.overall)[0];
    if (!w) return;
    club.playerIds = club.playerIds.filter((x) => x !== w.id);
    delete g.players[w.id];
  }
}

/** Zufällige Starspieler der Spawn-Jahrgänge bis `year` (Spielstart: die drei jüngsten Jahrgänge). */
function genKeys(g: Game, year: number, start: boolean): string[] {
  const st = g.legends2!;
  const from = start || st.gy == null ? year - 2 : st.gy + 1;
  const out: string[] = [];
  for (let y = Math.max(from, year - 3); y <= year; y++) {
    const n = genCount(salt(g), y);
    for (let i = 0; i < n; i++) out.push(`g${y}_${i}`);
    for (let i = 0; i < genCenturyCount(salt(g), y); i++) out.push(`c${y}_${i}`);
  }
  st.gy = year;
  return out;
}

function spawnDue(g: Game, date: string, start: boolean): void {
  const st = g.legends2;
  if (!st?.on) return;
  const year = seasonYearOf(date);
  const good = new Map<string, number>();
  for (const w of g.worldPool?.p ?? []) if (!w[W.youth] && w[W.ov] >= 84) good.set(w[W.club], (good.get(w[W.club]) ?? 0) + 1);
  for (const p of Object.values(g.players)) if (p.overall >= 84 && g.clubs[p.clubId]) good.set(p.clubId, (good.get(p.clubId) ?? 0) + 1);
  const rd: Round = { g, date, year, start, s: salt(g), cands: starCands(g, year), per: new Map(), good };
  for (const id of legendIds(g)) { const c = clubOfStar(g, id); if (c) rd.per.set(c, (rd.per.get(c) ?? 0) + 1); }
  const run = (key: string, def: LegendDef) => {
    const v = spawnOne(rd, def);
    if (v == null) return;
    if (def.squad && v === '-') return; // Kaderspieler ohne Platz beim Start: nichts speichern (kommt nie wieder)
    const added = !hasOwn(st.done, key);
    st.done[key] = v;
    if (added) noteAdded(g, key, v); // Eintrag hinzugekommen (Zwischenspeicher der Kennungen, `cache`)
    if (v !== '-' && v !== '~' && def.gamePot != null) (st.gen ??= {})[key] = [isCentury(def) ? 2 : 1, def.gamePot, Math.round(def.maturity * 100), Number(def.birth.slice(0, 4))];
  };
  const amount = starAmountOf(g);
  if (start) beginStartPlacement(g, Number(date.slice(0, 4)));
  try { spawnAll(g, st, start, year, amount, run); } finally { if (start) endStartPlacement(); }
  bumpStars(g);
}

function spawnAll(g: Game, st: NonNullable<Game['legends2']>, start: boolean, year: number, amount: ReturnType<typeof starAmountOf>, run: (key: string, def: LegendDef) => void): void {
  for (const def of LEGENDS) {
    if (def.squad && !start) continue;
    // Weniger Starspieler gewählt (game/starAmount.ts): an ihre Stelle tritt ein erzeugter Star gleicher Stärke.
    const key = legendAllowed(amount, def) ? def.id : REPL_PREFIX + def.id;
    const d = st.done[key];
    if (!d || d === '~') run(key, key === def.id ? def : replaceDef(salt(g), def));
  }
  for (const key of Object.keys(st.done)) if (st.done[key] === '~' && !legendById(key) && !key.startsWith(REPL_PREFIX)) { const def = defOfKey(g, key); if (def) run(key, def); }
  for (const key of genKeys(g, year, start)) if (!st.done[key]) run(key, defOfKey(g, key)!);
}

/**
 * Flucht eines noch unsichtbaren DDR-Starspielers beim BRD-Start (game/starFlight.ts): er setzt sich
 * vor der Wende in den Westen ab und spielt bei einem Verein des Heimatlandes passender Stärke
 * (volle Kader mit Ausländerregel, nie dein Verein); volle Spieler ein Jahr gesperrt.
 * Rückgabe: Name des neuen Vereins oder null (kein passender Verein).
 */
export function defectStar(g: Game, key: string, date: string): { club: string; id: string } | null {
  const st = g.legends2, def = st ? defOfKey(g, key) : undefined;
  if (!st?.on || !def || st.done[key] !== '~') return null;
  const year = seasonYearOf(date);
  const good = new Map<string, number>();
  const rd: Round = { g, date, year, start: false, s: salt(g), cands: starCands(g, year), per: new Map(), good };
  const home = homeCountryKey(g);
  const list = rd.cands.filter((c) => c.country === home && c.level <= 2).map((c) => ({ c, w: c.level <= 1 ? 1 : 0.3 }));
  const r = seededRng(`${key}|${rd.s}|flight|${date}`);
  const to = proPick(rd, def, list, legendStrengthAt(def, year - Number(def.birth.slice(0, 4)), 0.5), r);
  if (!to) return null;
  const id = putPro(rd, def, to, r, 'DDR');
  const added = !hasOwn(st.done, key);
  st.done[key] = id;
  if (added) bumpStars(g);
  const p = g.players[id];
  if (p) p.suspensionMatches = Math.max(p.suspensionMatches ?? 0, 30);
  bumpStars(g);
  return { club: to.full ? g.clubs[to.id]?.name ?? to.id : g.simClubs?.[to.id]?.name ?? to.id, id };
}

// -----------------------------------------------------------------------------
// Jahreslauf: Kennungen nachführen, Führung bis 17, Schwankung der Weltspieler
// -----------------------------------------------------------------------------
function clubOfStar(g: Game, id: string): string | undefined {
  return g.players[id]?.clubId ?? g.youthPlayers[id]?.clubId;
}

/** Aufgerückte Weltjugendliche (`pm`) übernehmen, Liste der Weltjugend kürzen. */
function followIds(g: Game): void {
  const st = g.legends2!, pm = g.worldYouth?.pm;
  if (!pm || !st) return;
  for (const [k, v] of Object.entries(st.done)) {
    let id = v;
    for (let i = 0; i < 4 && pm[id]; i++) { const nx = pm[id]; delete pm[id]; id = nx; }
    if (id !== v) st.done[k] = id;
  }
  // Übernommene Zuordnungen sind oben entfernt; ist nichts mehr übrig, fällt das Feld weg.
  if (!Object.keys(pm).length) delete g.worldYouth!.pm;
  bumpStars(g);
}

/** Potenzial/Frühreife/Geburtsjahr eines Eintrags. */
function infoOf(g: Game, key: string): { pot: number; m: number; born: number; century: boolean } | undefined {
  const gen = g.legends2?.gen?.[key];
  if (gen) return { pot: gen[1], m: gen[2] / 100, born: gen[3], century: gen[0] === 2 };
  const def = legendById(key);
  return def ? { pot: defPotential(def), m: def.maturity, born: Number(def.birth.slice(0, 4)), century: isCentury(def) } : undefined;
}

function guide(g: Game, year: number): void {
  const st = g.legends2!;
  const wmap = new Map<string, WP>();
  for (const w of g.worldPool?.p ?? []) wmap.set(w[W.id], w);
  for (const [key, id] of Object.entries(st.done)) {
    if (id === '-' || id === '~') continue;
    const info = infoOf(g, key);
    if (!info) continue;
    const age = year - info.born;
    // Zufällige Stars nach dem Karriereende vergessen (Spielstand klein halten).
    if (age > 37 && st.gen?.[key]) { delete st.done[key]; delete st.gen[key]; bumpStars(g); continue; }
    const w = age <= 16 ? 1 : age === 17 ? 0.5 : 0;
    const r = seededRng(`${key}|${salt(g)}|${year}|g`);
    const target = youthTargetOf(info.pot, age, info.m, 0.5);
    const p = g.youthPlayers[id] ?? g.players[id];
    if (p) {
      if (!w) continue;
      const d = p.development;
      const base = d.potentialAbility ?? d.basePotential ?? info.pot;
      const np = Math.round(base + w * (info.pot - base));
      d.potentialAbility = np; d.basePotential = np; d.unfold = Math.round((d.unfold ?? 0) * (1 - w));
      if (Math.abs(target - p.overall) > 2) {
        applyOverallChange(p, Math.round(w * (target - p.overall))); refreshOverall(p);
        // Jugend-Marktwert wie überall nach Stärkeänderung begrenzen (sonst kürzte erst das Laden ihn, migrateYouthContracts).
        if (g.youthPlayers[id]) p.contract.transferValue = Math.min(p.contract.transferValue, youthMarketCap(p));
      }
      continue;
    }
    const e = worldYouthEntry(g, id);
    const t = wmap.get(id);
    const ov = e?.ov ?? t?.[W.ov], pot = e?.pot ?? t?.[W.pot];
    if (ov == null || pot == null) continue;
    let nov = ov, npot = pot;
    if (w) {
      npot = Math.round(pot + w * (info.pot - pot));
      if (Math.abs(target - ov) > 2) nov = Math.round(ov + w * (target - ov));
    } else if (age >= 18 && age <= 22 && r() < 0.3) {
      // Wie die Entfaltung bei vollen Spielern: höchstens ±6 um das Potenzial des Vorbilds.
      const step = [-2, -1, -1, 1, 1, 2][Math.floor(r() * 6)];
      npot = Math.max(nov, Math.min(info.pot + 6, Math.max(info.pot - 6, pot + step)));
    }
    if (nov === ov && npot === pot) continue;
    if (e) setWorldYouthValues(g, id, { ov: nov, pot: Math.max(nov, npot) });
    else if (t) { t[W.ov] = nov; t[W.pot] = Math.max(nov, npot); }
  }
}

// -----------------------------------------------------------------------------
// Öffentliche Abläufe
// -----------------------------------------------------------------------------
/** Spielstart: Zustand anlegen und die Jahrgänge bis zum Startjahr einsetzen (nach `ensureWorldPool`). */
export function initLegends(g: Game, on: boolean, amount?: StarAmount): void {
  const sd = g.calendar?.currentDate?.slice(0, 10) || START;
  g.legends2 = { on, done: {}, v: 2, sd };
  if (on && amount && amount !== 'all') g.legends2.amount = amount;
  spawnDue(g, sd, true);
  if (!on) return;
  // Echte Kader der Top-100-Vereine: erzeugte Profis dort gehen (nur echte Spieler mit Laufbahn zählen).
  const real = new Set<string>();
  for (const [key, v] of Object.entries(g.legends2.done)) if (v !== '-' && v !== '~' && legendById(key)?.career?.length) real.add(v);
  pruneRealSquads(g, seasonYearOf(sd), real);
}

/** Täglich (wirksam nur am 1. Juli): neue Jahrgänge, fällige Wechsel, Führung der Jungen. */
export function legendsDaily(g: Game, today: string): void {
  if (!g.legends2?.on || today.slice(5) !== '07-01') return;
  followIds(g);
  spawnDue(g, today, false);
  guide(g, seasonYearOf(today));
}

/**
 * Alte Spielstände: die frühere feste Spitze (`development.potCap`) entfernen (Wunsch Pascal:
 * keine harte Kappe) und auf Stand 2 heben – nicht erschienene Einträge entstehen ab dem
 * nächsten 1. Juli nach den neuen Wegen, erschienene bleiben, wo sie sind.
 */
export function migrateLegendCaps(g: Game): void {
  for (const p of [...Object.values(g.players), ...Object.values(g.youthPlayers)]) {
    const d = p.development as (typeof p.development & { potCap?: number }) | undefined;
    if (d && d.potCap != null) delete d.potCap;
  }
  const st = g.legends2;
  if (st && !st.v) { st.v = 2; st.gy ??= seasonYearOf(g.calendar.currentDate) - (g.calendar.currentDate.slice(5) >= '07-01' ? 0 : 1); }
}

/** Liga-Ebene eines Vereins (1 = oberste Liga des Heimatlandes); unbekannt = 9. */
function tierOf(g: Game, clubId: string): number {
  const L = g.leagues;
  if (g.table.rows.some((r) => r.clubId === clubId)) return g.leagues?.playerDivision?.tier ?? 1;
  if (L) for (const d of L.otherDivisions) if (d.table?.rows.some((r) => r.clubId === clubId)) return d.tier;
  return 9;
}

/** Bedingungen des Editors für den vorgegebenen Verein (Ansehen, oberste Liga). */
export function clubMeets(g: Game, c: Club, def: LegendDef): boolean {
  const k = def.clubIf;
  if (!k) return true;
  const rep = c.reputation ?? 50;
  if (k.minRep != null && rep < k.minRep) return false;
  if (k.maxRep != null && rep > k.maxRep) return false;
  if (k.tier1 && tierOf(g, c.id) !== 1) return false;
  return true;
}

/**
 * Saisonwechsel: Starspieler in Vereinen, die die Spielerliga verlassen und KEINEN Weltkader
 * bekommen (DDR-Pool), wechseln vorher still zu einem verbleibenden Verein. Alle anderen
 * ziehen mit ihrem Verein in die Welt (game/worldSquad.ts `squadToWorld`/`youthToWorld`).
 */
export function rescueLegends(g: Game, stay: Set<string>, date: string, noWorld: (clubId: string) => boolean): void {
  if (!g.legends2?.on) return;
  const targets = Object.values(g.clubs).filter((c) => stay.has(c.id) && isLeagueClub(c) && !isHumanClub(g, c.id));
  if (!targets.length) return;
  for (const pid of legendIds(g)) {
    const youth = g.youthPlayers[pid], pro = g.players[pid];
    const p = youth ?? pro;
    if (!p || stay.has(p.clubId) || !g.clubs[p.clubId] || p.loan || !noWorld(p.clubId)) continue;
    const from = g.clubs[p.clubId];
    const r = seededRng(`${pid}|${salt(g)}|rescue|${date}`);
    const roomy = youth ? targets : targets.filter((c) => foreignRoom(g, c, pro!, seasonYearOf(date)));
    const to = (roomy.length ? roomy : targets)[Math.floor(r() * (roomy.length || targets.length))];
    if (youth) { from.youthPlayerIds = from.youthPlayerIds.filter((id) => id !== pid); to.youthPlayerIds.push(pid); }
    else { from.playerIds = from.playerIds.filter((id) => id !== pid); to.playerIds.push(pid); p.shirtNumber = 0; recordTransfer(p, from.name, to.name, 0, date); }
    p.clubId = to.id;
  }
}


// Weltspieler, die zu vollen Spielern werden, tragen die Merkmale ihres Eintrags (game/worldPool.ts).
setWorldPlayerDecorator((g, p, ov, pot) => {
  const key = g.legends2 ? starKeyOf(g, p.id) : undefined;
  const def = key ? defOfKey(g, key) : undefined;
  if (def) decorateLegend(p, def, g.calendar.currentDate, ov, pot, true);
  if (def?.career?.length) applyCareerHistory(g, p, def, careerCutoff(g));
});
// Charakter und Spielertyp schon im Laufbahn-Vorlauf (engine/careerShape.ts): der Typ altert mit.
setWorldPlayerHooks((g, id) => {
  const key = g.legends2 ? starKeyOf(g, id) : undefined;
  const def = key ? defOfKey(g, key) : undefined;
  if (!def) return undefined;
  const { prepare, lift } = legendHooks(def, id);
  return { prepare, lift };
});

// Nur erschienene Starspieler wachsen im Weltpool über den Deckel POT_CAP hinaus (game/worldPool.ts).
setWorldStarIds((g) => (g.legends2?.on ? legendIds(g) : new Set()));

// Starspieler in der Weltjugend (auch nach Abstieg ihres Vereins, game/youthCarry.ts) rücken mit 19 immer auf.
setStarYouthCheck((g, id) => {
  if (!g.legends2?.on) return false;
  const pm = g.worldYouth?.pm;
  if (pm && Object.keys(pm).some((k) => legendIds(g).has(k))) followIds(g); // gerade gewechselte Kennungen (Abstieg/Aufstieg) zuerst nachführen
  return legendIds(g).has(id);
});
