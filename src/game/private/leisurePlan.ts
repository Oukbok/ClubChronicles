// =============================================================================
// FREIZEIT – Planung und Lehrgänge (Wahl Pascal 15.12.2026, Mockup 06-freizeit/01 + Fenster 02–05)
// -----------------------------------------------------------------------------
// Modus: automatisch (Standard: plant selbst, mehr Erholung bei wenig Energie, englische Wochen
// kürzen zuerst Kontakte/Weiterbildung, Urlaub in der Pause wird gebucht), fester Wochenrhythmus
// (Arbeitstier / Ausgewogen / Familienmensch) oder selbst geplant (st.plan in Abenden).
// Lehrgänge (Wunsch Pascal 15.12.2026): ein Lehrgang je Manager-Fähigkeit bringt am Ende direkt eine
// Stufe (Bronzepunkt über game/managerSkills, sofort gesetzt); je höher die Stufe, desto länger und
// teurer. Nur bis Stufe 6 (Bronze-Grenze), darüber nur über Titel.
// Felder optional in PrivateState (alte Stände: Modus fehlt = automatisch).
// =============================================================================
import type { Game } from '../state';
import { cpi, type PlanKey } from '../../data/privateLife';
import { yearOf } from '../../engine/economy';
import { ensureMgrSkills, grantPoint, mgrLog, spendPoint } from '../managerSkills/state';
import { MGR_LABEL, MGR_SKILLS, RANK_CAP, type MgrSkill } from '../managerSkills/skills';
import { ensurePrivate, kidsOf, ageOf, partnerOf, privLog, type PrivateState } from './privateState';
import { fmtDM } from '../../ui/format';

export type LeisureMode = 'auto' | 'rhythm' | 'self';
export type RhythmKey = 'arbeit' | 'ausgewogen' | 'familie';
type Plan = Record<PlanKey, number>;

/** Abende je Bereich in einer normalen Woche (6 Abende). */
export const RHYTHMS: { k: RhythmKey; label: string; text: string; fx: string[]; plan: Plan }[] = [
  { k: 'arbeit', label: 'Arbeitstier', text: 'Wenig Freizeit, viele Kontakte und Weiterbildung.', fx: ['Kontakte +', 'Weiterbildung +', 'Energie −'],
    plan: { erholung: 1.5, partner: 0.5, familie: 0.5, hobby: 0.5, netzwerk: 2, bildung: 1 } },
  { k: 'ausgewogen', label: 'Ausgewogen', text: 'Genug Schlaf, ein Abend für Partner und Hobby.', fx: ['Energie ±', 'Laune +'],
    plan: { erholung: 2, partner: 1.5, familie: 0.5, hobby: 1, netzwerk: 0.5, bildung: 0.5 } },
  { k: 'familie', label: 'Familienmensch', text: 'Abende zu Hause, Wochenende mit der Familie.', fx: ['Beziehung +', 'Kinder +', 'Kontakte −'],
    plan: { erholung: 1.5, partner: 2, familie: 2, hobby: 0.5, netzwerk: 0, bildung: 0 } },
];
export const rhythmOf = (k?: string) => RHYTHMS.find((r) => r.k === k) ?? RHYTHMS[1];
export const modeOf = (st: PrivateState): LeisureMode => st.mode ?? 'auto';

/** Plan, nach dem die Woche läuft (Gewichte, werden auf die Abende der Woche verteilt). */
export function effectivePlan(g: Game, st: PrivateState, matches: number): Plan {
  const mode = modeOf(st);
  if (mode === 'self') return { ...st.plan };
  const p: Plan = { ...rhythmOf(mode === 'auto' ? 'ausgewogen' : st.rhythm).plan };
  // Englische Wochen: zuerst bei Kontakten und Weiterbildung kürzen.
  if (matches >= 2) { p.netzwerk *= 0.4; p.bildung *= 0.4; }
  if (mode === 'auto') {
    if (st.energy < 40) p.erholung += 2; // freies Wochenende
    if (!kidsOf(st).some((k) => ageOf(g, k) < 18)) { p.partner += p.familie; p.familie = 0; }
    if (st.kurs) p.bildung = Math.max(p.bildung, 0.5);
  }
  return p;
}

/** Abende je Bereich bei `units` Abenden (gerundet auf halbe Abende). */
export function eveningsOf(plan: Plan, units: number): Plan {
  const sum = Object.values(plan).reduce((a, b) => a + b, 0) || 1;
  return Object.fromEntries(Object.entries(plan).map(([k, v]) => [k, Math.round((units * v / sum) * 2) / 2])) as Plan;
}

export function setMode(g: Game, mode: LeisureMode, rhythm?: RhythmKey): void {
  const st = ensurePrivate(g);
  st.mode = mode;
  if (rhythm) st.rhythm = rhythm;
}
/** Selbst geplante Woche speichern (gilt jede Woche, bis du es änderst). */
export function setSelfPlan(g: Game, plan: Plan): void {
  const st = ensurePrivate(g);
  st.plan = { ...plan };
  st.mode = 'self';
}

export function modeLabel(st: PrivateState): string {
  const m = modeOf(st);
  return m === 'auto' ? 'Automatisch' : m === 'self' ? 'Selbst geplant' : rhythmOf(st.rhythm).label;
}

/** Wochenverlauf (Box „Was zuletzt passiert ist“), neueste zuerst. */
export function weekLog(st: PrivateState, d: string, t: string): void {
  const list = (st.weeks ??= []);
  list.unshift({ d, t });
  if (list.length > 8) list.length = 8;
}

// -----------------------------------------------------------------------------
// Lehrgänge
// -----------------------------------------------------------------------------
/** Höchste Stufe, bis zu der ein Lehrgang reicht (Bronzepunkt). */
export const COURSE_CAP = RANK_CAP.bronze;
/** Fortschritt, den ein Lehrgang von Stufe `lv` auf `lv + 1` braucht (eine Woche ohne Weiterbildung = 0,5). */
export const courseNeed = (lv: number) => 6 + 4 * lv;
/** Kosten eines Lehrgangs (nominal, Preise der Zeit). */
export const courseCost = (g: Game, lv: number) => Math.round(2500 * lv * lv * cpi(yearOf(g.calendar.currentDate)) / 100) * 100;
/** Fortschritt je Woche: Grundwert plus Weiterbildungs-Abende. */
export const courseRate = (bildung: number) => 0.5 + bildung * 0.5;

export interface CourseInfo { k: MgrSkill; label: string; lv: number; need: number; prog: number; cost: number; paid: boolean; open: boolean; running: boolean }
export function courses(g: Game): CourseInfo[] {
  const st = ensurePrivate(g);
  const ms = ensureMgrSkills(g);
  return MGR_SKILLS.map((k) => {
    const lv = ms.lv[k];
    const paused = st.kursProg?.[k];
    const running = st.kurs?.k === k;
    return {
      k, label: MGR_LABEL[k], lv, need: courseNeed(lv), prog: running ? st.kurs!.prog : paused ?? 0,
      cost: courseCost(g, lv), paid: running || paused != null, open: lv < COURSE_CAP, running,
    };
  });
}

/** Lehrgang starten oder fortsetzen (Kosten nur beim ersten Start je Stufe). Rückmeldung oder ''. */
export function startCourse(g: Game, k: MgrSkill): string {
  const st = ensurePrivate(g);
  const c = courses(g).find((x) => x.k === k);
  if (!c || !c.open) return 'Dieser Lehrgang geht nur bis Stufe 6.';
  if (c.running) return '';
  if (!c.paid && c.cost > st.money) return `Dafür fehlen ${fmtDM(c.cost - st.money)}.`;
  if (st.kurs) (st.kursProg ??= {})[st.kurs.k] = st.kurs.prog;
  if (!c.paid) st.money -= c.cost;
  st.kurs = { k, prog: c.prog };
  if (st.kursProg) delete st.kursProg[k];
  privLog(st, g.calendar.currentDate, c.paid ? `Lehrgang ${c.label} fortgesetzt.` : `Lehrgang ${c.label} begonnen.`);
  return c.paid ? `Lehrgang ${c.label} läuft wieder.` : `Lehrgang ${c.label} gebucht.`;
}

/** Wöchentlich: Fortschritt; am Ende direkt eine Stufe der Fähigkeit. Gibt eine Zeile für den Wochenverlauf zurück. */
export function courseWeek(g: Game, st: PrivateState, monday: string, bildung: number): string {
  const kurs = st.kurs as { k: MgrSkill; prog: number } | undefined;
  if (!kurs) return '';
  const ms = ensureMgrSkills(g);
  const lv = ms.lv[kurs.k];
  if (lv >= COURSE_CAP) { st.kurs = undefined; return ''; }
  kurs.prog += courseRate(bildung);
  if (kurs.prog < courseNeed(lv)) return '';
  st.kurs = undefined;
  grantPoint(ms, { rank: 'bronze', src: 'kurs', date: monday });
  const done = spendPoint(g, kurs.k);
  const label = MGR_LABEL[kurs.k];
  mgrLog(ms, monday, done ? `Lehrgang ${label} abgeschlossen – Stufe ${ms.lv[kurs.k]}` : `Lehrgang ${label} abgeschlossen`);
  privLog(st, monday, `Lehrgang ${label} abgeschlossen.`);
  return done ? `Lehrgang ${label} fertig: Stufe ${ms.lv[kurs.k]}` : `Lehrgang ${label} fertig: Punkt im Konto`;
}

export const partnerName = (st: PrivateState) => partnerOf(st)?.first;
