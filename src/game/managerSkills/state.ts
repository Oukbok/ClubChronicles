// =============================================================================
// MANAGER-FÄHIGKEITEN — Zustand je Manager (game.humans[id].skills, Mehrspieler-Regel)
// -----------------------------------------------------------------------------
// Stufen, Punktekonto (jeder Punkt mit Rang und ggf. Bereich), Erfahrung (XP),
// erreichte Meilensteine. Startstufen: alle 1 (bis 12.12.2026: 2), dazu Startpunkte nach
// Schwierigkeitsgrad und Fähigkeitspunkte aus dem Werdegang (BG_POINTS, ggf. an einen
// Bereich gebunden), im Spielstart frei verteilt (ManagerProfile.skills).
// Alte Spielstände: `migrateManagerSkills` (loadMigrations) legt den Zustand an,
// verteilt nichts und trägt bereits gewonnene Titel als Meilensteine nach.
// =============================================================================
import { humanData, humanDataPeek, HUMAN_ID } from '../humanData';
import type { Game } from '../state';
import {
  AREA_OF, bgPointsOf, FULL_KEY_LEVEL, levelCost, MGR_BASE, MGR_MAX, MGR_SKILLS, RANK_CAP, START_POINTS,
  type MgrArea, type MgrSkill, type PointRank,
} from './skills';
import { personOf } from '../person';
import { MS_BY_ID } from './milestones';

export interface MgrPoint {
  rank: PointRank;
  /** Nur in diesem Bereich einsetzbar (Meilenstein mit Bereich); fehlt = frei. */
  area?: MgrArea;
  /** Herkunft (Meilenstein-ID oder „xp“/„start“). */
  src: string;
  date: string;
}

/** Ein Grund für neue Punkte (Fenster beim Punktgewinn). */
export interface MgrPointNews {
  /** Meilenstein-ID oder „xp“. */
  src: string;
  /** Anzahl Punkte (Erfahrung kann mehrere bringen). */
  n: number;
  date: string;
}

export interface MgrSkillState {
  v: 1;
  lv: Record<MgrSkill, number>;
  bank: MgrPoint[];
  /** Erfahrung seit dem letzten Erfahrungspunkt. */
  xp: number;
  /** Bisher aus Erfahrung verdiente Punkte (der nächste Balken wird länger). */
  xpPts: number;
  /** Erreichte Meilensteine: ID → Datum. */
  ms: Record<string, string>;
  /** Schon gezählte Titel (`<verein>|<art>|<saison>`). */
  seen: string[];
  /** Eigene Pflichtspiele als Manager. */
  games: number;
  /** Erstligasaison zuletzt gesehen (Aufstieg erkennen). */
  tier?: number;
  /** Konto war im Minus (Meilenstein „Raus aus den Schulden“). */
  wasNeg?: boolean;
  /** Stadionkapazität beim Amtsantritt im aktuellen Verein. */
  cap0?: { club: string; cap: number };
  /** Spielzeiten mit Europapokal bzw. Transferplus (Meilensteine über mehrere Jahre). */
  track?: { euro?: string[]; tplus?: string[] };
  /** Einsätze (game/managerSkills/uses.ts): Einsatz-ID → Saison des letzten Einsatzes. */
  uses?: Record<string, string>;
  /** Verfall (decay.ts): wie weit eine Fähigkeit schon veraltet ist (0…1), fehlt = 0. */
  wear?: Partial<Record<MgrSkill, number>>;
  /** Höchste je erreichte Stufe (Auffrischen bis dorthin kostet einen beliebigen Punkt), fehlt = aktuelle Stufe. */
  peak?: Partial<Record<MgrSkill, number>>;
  /** Saison, deren Saisonbilanz/Verfall schon gerechnet ist. */
  decaySeason?: string;
  /** Neue Punkte, die noch im Fenster „Neuer Fähigkeitspunkt“ gezeigt werden (shell/usePopupQueue.ts). */
  news?: MgrPointNews[];
  /** Protokoll (neueste zuerst, höchstens 40). */
  log: { d: string; t: string }[];
}

export function blankLevels(): Record<MgrSkill, number> {
  return Object.fromEntries(MGR_SKILLS.map((k) => [k, MGR_BASE])) as Record<MgrSkill, number>;
}

/** Startpunkte nach Schwierigkeitsgrad. */
export function startPointsFor(diff: string | undefined): number {
  return START_POINTS[(diff === 'easy' || diff === 'hard' ? diff : 'normal') as keyof typeof START_POINTS];
}

/** Fähigkeitspunkte aus dem Werdegang (n, ggf. Bereich). */
export type StartBonus = { n: number; area?: MgrArea };

/** Startpunkte nach dem Verteilen: frei übrig, Werdegang-Punkte übrig (Werdegang-Punkte werden in ihrem Bereich zuerst genommen). */
export interface StartBudget { lv: Record<MgrSkill, number>; free: number; bonus: number }

/**
 * Gültige Startverteilung (Spielstart): alle Stufen Grundstufe…Startgrenze, Zusätze aus Startpunkten (`points`, frei)
 * und Werdegang-Punkten (`bonus`, nur in ihrem Bereich, ohne Bereich frei). Zu viel wird von hinten gekappt.
 */
export function startBudget(lv: Partial<Record<MgrSkill, number>> | undefined, points: number, bonus?: StartBonus): StartBudget {
  const out = blankLevels();
  // Negativer Werdegang (Quereinsteiger) zieht von den Startpunkten ab.
  let free = Math.max(0, points + Math.min(0, bonus?.n ?? 0));
  let bon = Math.max(0, bonus?.n ?? 0);
  for (const k of MGR_SKILLS) {
    const want = Math.max(MGR_BASE, Math.min(RANK_CAP.start, Math.round(lv?.[k] ?? MGR_BASE)));
    const fits = !bonus?.area || bonus.area === AREA_OF[k];
    while (out[k] < want) {
      if (fits && bon > 0) bon--;
      else if (free > 0) free--;
      else break;
      out[k]++;
    }
  }
  return { lv: out, free, bonus: bon };
}

export function sanitizeStart(lv: Partial<Record<MgrSkill, number>> | undefined, points: number, bonus?: StartBonus): Record<MgrSkill, number> {
  return startBudget(lv, points, bonus).lv;
}

/** Werdegang-Punkte eines Werdegangs als StartBonus. */
export function startBonusFor(bg: string | undefined): StartBonus {
  const b = bgPointsOf(bg);
  return { n: b.n, area: b.area };
}

/** Kann diese Fähigkeit im Spielstart noch eine Stufe bekommen? */
export function startCanRaise(b: StartBudget, k: MgrSkill, bonus?: StartBonus): boolean {
  if (b.lv[k] >= RANK_CAP.start) return false;
  return b.free > 0 || (b.bonus > 0 && (!bonus?.area || bonus.area === AREA_OF[k]));
}

export function spentOf(lv: Record<MgrSkill, number>): number {
  return MGR_SKILLS.reduce((s, k) => s + (lv[k] - MGR_BASE), 0);
}

/** Zustand lesen ohne anzulegen. */
export function mgrSkillsPeek(g: Game, id = HUMAN_ID): MgrSkillState | undefined {
  return humanDataPeek(g, id)?.skills;
}

/** Zustand anlegen: Spielstart mit Verteilung aus dem Assistenten, sonst alle auf der Grundstufe und volle Start- und Werdegang-Punkte auf dem Konto. */
export function ensureMgrSkills(g: Game, id = HUMAN_ID): MgrSkillState {
  const h = humanData(g, id);
  if (h.skills?.v === 1) {
    // Seit 12.12.2026 sind alle Punkte frei (Wunsch Pascal): Bereichsbindung alter Stände entfernen (idempotent).
    for (const p of h.skills.bank) if (p.area) delete p.area;
    return h.skills;
  }
  const pts = startPointsFor(g.difficulty);
  const m = personOf(g).manager;
  const bonus = startBonusFor(m?.background);
  const b = startBudget(m?.skills as Partial<Record<MgrSkill, number>> | undefined, pts, bonus);
  const lv = m?.skills ? b.lv : blankLevels();
  // Ohne Verteilung ergibt startBudget alle Punkte frei (Quereinsteiger: Abzug schon abgezogen).
  const free = b.free;
  const bon = b.bonus;
  const today = g.calendar.currentDate;
  const bank: MgrPoint[] = [
    ...Array.from({ length: Math.max(0, free) }, () => ({ rank: 'start' as const, src: 'start', date: today })),
    ...Array.from({ length: Math.max(0, bon) }, () => ({ rank: 'start' as const, src: 'bg', date: today, ...(bonus.area ? { area: bonus.area } : {}) })),
  ];
  const st: MgrSkillState = {
    v: 1, lv, bank,
    xp: 0, xpPts: 0, ms: {}, seen: [], games: 0, log: [],
  };
  h.skills = st;
  return st;
}

export function mgrLog(st: MgrSkillState, d: string, t: string): void {
  st.log.unshift({ d, t });
  if (st.log.length > 40) st.log.length = 40;
}

/** Kann dieser Punkt auf diese Fähigkeit? */
export function pointFits(p: MgrPoint, k: MgrSkill, level: number): boolean {
  // Bereichsbindung gilt seit 12.12.2026 nicht mehr (alle Punkte frei), nur die Stufengrenze des Rangs.
  void k;
  return level < Math.min(MGR_MAX, RANK_CAP[p.rank]);
}

const RANK_ORDER: PointRank[] = ['start', 'xp', 'bronze', 'silver', 'gold', 'platinum'];
const rankIx = (p: MgrPoint) => RANK_ORDER.indexOf(p.rank);

/**
 * Punkte für die nächste Stufe einer Fähigkeit (Indizes ins Konto) oder null.
 * Kosten nach `levelCost`; ein Schlüsselpunkt mit passendem Rang (der niedrigste, der reicht),
 * dazu die niedrigsten übrigen Punkte – so bleiben die wertvollen Punkte übrig.
 */
export function planRaise(bank: readonly MgrPoint[], level: number, refresh = false): number[] | null {
  const to = level + 1;
  if (to > MGR_MAX) return null;
  const order = bank.map((p, i) => i).sort((a, b) => rankIx(bank[a]) - rankIx(bank[b]));
  // Auffrischen (verlorene Stufe bis zur höchsten je erreichten, decay.ts): ein beliebiger Punkt, der niedrigste.
  if (refresh) return order.length ? [order[0]] : null;
  const key = order.find((i) => pointFits(bank[i], 'angriff', level));
  if (key == null) return null;
  // Stufe 10: auch die übrigen Punkte müssen reichen (zwei Goldpunkte, Wahl Pascal 14.12.2026).
  const restPool = order.filter((i) => i !== key && (to < FULL_KEY_LEVEL || pointFits(bank[i], 'angriff', level)));
  const rest = restPool.slice(0, levelCost(to) - 1);
  if (rest.length < levelCost(to) - 1) return null;
  return [key, ...rest];
}

/** Höchste je erreichte Stufe einer Fähigkeit. */
export function peakOf(st: MgrSkillState, k: MgrSkill): number {
  return Math.max(st.peak?.[k] ?? 0, st.lv[k]);
}

/** Ist die nächste Stufe ein Auffrischen (verlorene Stufe, kostet einen beliebigen Punkt)? */
export function isRefresh(st: MgrSkillState, k: MgrSkill): boolean {
  return st.lv[k] < peakOf(st, k);
}

/** Punkte für die nächste Stufe dieser Fähigkeit (Auffrischen beachtet). */
export function planFor(st: MgrSkillState, k: MgrSkill): number[] | null {
  return planRaise(st.bank, st.lv[k], isRefresh(st, k));
}

/** Bester Schlüsselpunkt für eine Fähigkeit (Index) oder −1 (ältere Aufrufer). */
export function pickPoint(st: MgrSkillState, k: MgrSkill): number {
  return planFor(st, k)?.[0] ?? -1;
}

/** Eine Stufe auf eine Fähigkeit setzen (true = gesetzt). Vergebene Punkte bleiben (kein Umverteilen). */
export function spendPoint(g: Game, k: MgrSkill): boolean {
  const st = ensureMgrSkills(g);
  const plan = planFor(st, k);
  if (!plan) return false;
  const peak = peakOf(st, k);
  for (const i of [...plan].sort((a, b) => b - a)) st.bank.splice(i, 1);
  st.lv[k] += 1;
  (st.peak ??= {})[k] = Math.max(peak, st.lv[k]);
  return true;
}

/** Kann die Fähigkeit mit dem Konto gerade eine Stufe steigen? (Früher: Zahl passender Punkte.) */
export function fittingPoints(st: MgrSkillState, k: MgrSkill): number {
  return planFor(st, k) ? 1 : 0;
}

/** Höchste Stufe, die mit dem ganzen Konto für diese Fähigkeit allein erreichbar wäre (gestrichelte Kästchen). */
export function reachLevel(st: MgrSkillState, k: MgrSkill): number {
  const bank = [...st.bank];
  let lv = st.lv[k];
  const peak = peakOf(st, k);
  for (;;) {
    const plan = planRaise(bank, lv, lv < peak);
    if (!plan) return lv;
    for (const i of [...plan].sort((a, b) => b - a)) bank.splice(i, 1);
    lv++;
  }
}

/** Punkte, die die nächste Stufe kostet (0 = höchste Stufe). */
export function nextCost(st: MgrSkillState, k: MgrSkill): number {
  return st.lv[k] >= MGR_MAX ? 0 : isRefresh(st, k) ? 1 : levelCost(st.lv[k] + 1);
}

/** Stufe einer Fähigkeit des Menschen (ohne Zustand: neutral). */
export function mgrLevel(g: Game, k: MgrSkill): number {
  return mgrSkillsPeek(g)?.lv[k] ?? 4;
}

/** Punkt gutschreiben. */
export function grantPoint(st: MgrSkillState, p: MgrPoint): void {
  st.bank.push(p);
}

/** Neue Punkte für das Fenster „Neuer Fähigkeitspunkt“ (leer = nichts zu zeigen). */
export function pendingSkillNews(g: Game, id = HUMAN_ID): MgrPointNews[] | undefined {
  const st = mgrSkillsPeek(g, id);
  if (!st) return undefined;
  trimSkillNews(st);
  const n = st.news;
  return n?.length ? n : undefined;
}

/**
 * Vormerkungen auf die Punkte kürzen, die noch auf dem Konto liegen (idempotent). Sonst meldete das Fenster
 * „59 neue Fähigkeitspunkte“, obwohl die Punkte längst gesetzt waren (Test-Vorlagen: der Autopilot setzt Punkte,
 * schloss das Fenster aber nie; Fehler Pascal 14.12.2026). Die neuesten Gründe bleiben stehen.
 */
export function trimSkillNews(st: MgrSkillState): void {
  if (!st.news?.length) return;
  // Je Münzsorte nur so viele Gründe wie Münzen dieser Sorte auf dem Konto (Fehler Pascal 14.12.2026:
  // „Das Triple +1 Goldpunkt“, aber kein Goldpunkt mehr im Konto). Erfahrung/Start = Bronze, Platin = Gold.
  const coin = (r: PointRank) => (r === 'start' || r === 'xp' ? 'bronze' : r === 'platinum' ? 'gold' : r);
  const room: Record<string, number> = {};
  for (const p of st.bank) room[coin(p.rank)] = (room[coin(p.rank)] ?? 0) + 1;
  const keep: MgrPointNews[] = [];
  for (let i = st.news.length - 1; i >= 0; i--) {
    const n = st.news[i];
    const r = coin(newsRank(n.src));
    const take = Math.min(n.n, room[r] ?? 0);
    if (take <= 0) continue;
    keep.unshift(take === n.n ? n : { ...n, n: take });
    room[r] -= take;
  }
  if (keep.length) st.news = keep;
  else delete st.news;
}

/** Rang der Punkte einer Vormerkung: Erfahrung = Bronze, Saisonbilanz (decay.ts, `season-b/s/g`), sonst Meilenstein. */
export function newsRank(src: string): PointRank {
  if (src === 'season-b') return 'bronze';
  if (src === 'season-s') return 'silver';
  if (src === 'season-g') return 'gold';
  return src === 'xp' ? 'xp' : MS_BY_ID[src]?.rank ?? 'xp';
}

/** Fenster geschlossen: Vormerkung löschen (die Punkte bleiben auf dem Konto). */
export function clearSkillNews(g: Game, id = HUMAN_ID): void {
  const st = mgrSkillsPeek(g, id);
  if (st) delete st.news;
}
