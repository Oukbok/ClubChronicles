// =============================================================================
// PLANUNGSMODUS „STADION AUSBAUEN“ (Wunsch Pascal) – nur Oberfläche, ohne eigene
// Bau-Rechnung: Der Entwurf ist eine Liste geplanter Blöcke (Zielzustand je Block).
// Kosten, Bauzeit, Fanstimmung und Genehmigung kommen aus groupPlanFor
// (game/stadiumGame.ts → engine/stadiumBlocks.ts planBlock), die gesperrten Plätze
// aus buildLoss, Kasse/Saisonbudget/Bank aus buildBlocker, Plätze je Kategorie aus
// blockCaps (engine/seating.ts), Eintritt/Zuschauer aus expectedSale, Komfort aus
// stadiumComfort. Gebaut wird mit startBlockBuild – alle Blöcke in einem Projekt.
// =============================================================================
import { addMonths, BLOCK_IDS, blocksCapacity } from '../../../engine/stadiumBlocks';
import { CAT_KEYS } from '../../../data/seatingCatalog';
import { blockCaps, capsFor, expectedSale, saleRevenue } from '../../../engine/seating';
import { comfortScore, stadiumComfort, stampBuilt } from '../../../engine/stadiumStandard';
import { extrasOf, freshExtras, type StadiumExtras } from '../../../engine/stadiumExtras';
import { yearOf } from '../../../engine/economy';
import { checkBudget } from '../../../game/budgetPlan';
import { buildBlocker, groupPlanFor, rebuildPlanFor } from '../../../game/stadiumGame';
import type { RebuildSpec } from '../../../engine/stadiumStandard';
import { buildPlanFor, type BuildMode, type BuildPlan } from '../../../game/stadiumBuild';
import type { Game } from '../../../game/state';
import type { BlockId, Club, SeatNums, StadiumBlock } from '../../../types';

export type PlanMap = Partial<Record<BlockId, StadiumBlock>>;
export type PlanFin = 'cash' | 10 | 20 | 30;

/** Gleicher Bau (das Baujahr `built` zählt nicht – es entsteht erst bei der Fertigstellung). */
const noBuilt = (b: StadiumBlock | undefined) => (b ? { ...b, built: undefined } : b);
const same = (a: StadiumBlock | undefined, b: StadiumBlock | undefined) => JSON.stringify(noBuilt(a)) === JSON.stringify(noBuilt(b));
const copy = <T,>(v: T): T => JSON.parse(JSON.stringify(v));

/** Stadion, wie es nach allen geplanten Umbauten aussieht. */
export function applyPlan(blocks: StadiumBlock[], plan: PlanMap): StadiumBlock[] {
  return blocks.map((b) => plan[b.id] ?? b);
}

/** Geplante Blöcke in fester Reihenfolge (nur solche, die sich wirklich ändern). */
export function planList(blocks: StadiumBlock[], plan: PlanMap): StadiumBlock[] {
  return BLOCK_IDS.map((id) => plan[id]).filter((t): t is StadiumBlock => !!t && !same(t, blocks.find((b) => b.id === t.id)) && blocks.some((b) => b.id === t.id));
}

/** Ziele in den Entwurf übernehmen; ein Block, der wieder dem Bestand entspricht, fällt heraus. */
export function putInPlan(blocks: StadiumBlock[], plan: PlanMap, targets: StadiumBlock[]): PlanMap {
  const next: PlanMap = { ...plan };
  for (const t of targets) {
    const cur = blocks.find((b) => b.id === t.id);
    if (!cur || same(t, cur)) delete next[t.id]; else next[t.id] = copy(t);
  }
  return next;
}

/** Entwurf an den heutigen Bestand anpassen (fertige Umbauten, fehlende Blöcke). */
export function cleanPlan(blocks: StadiumBlock[], plan: PlanMap): PlanMap {
  const out: PlanMap = {};
  for (const t of planList(blocks, plan)) out[t.id] = t;
  return out;
}

/** Erwarteter Eintritt je Heimspiel (alle Kategorien, nominal) und Zuschauer für einen Blockzustand. */
export function perMatch(club: Club, blocks: StadiumBlock[], year: number, awayRep?: number, extras?: StadiumExtras): { rev: number; visitors: number; sold: Required<SeatNums> } {
  const st = { ...club.stadium, blocks, capacity: blocksCapacity(blocks), extras: extras ?? club.stadium.extras };
  const c = { ...club, stadium: st } as Club;
  const sale = expectedSale(c, year, { awayRep });
  return { rev: Object.values(saleRevenue(c, sale.sold, year)).reduce((a, v) => a + (v ?? 0), 0), visitors: sale.attendance, sold: sale.sold };
}

/** Ruf der Gegner in der eigenen Liga: Durchschnitt, Topgegner, schwächster Gegner. */
export function opponentReps(g: Game): { avg: number; top: number; low: number } {
  const reps = g.table.rows.filter((r) => r.clubId !== g.managedClubId)
    .map((r) => g.clubs[r.clubId]?.reputation).filter((v): v is number => v != null);
  if (!reps.length) return { avg: 62, top: 75, low: 50 };
  return { avg: reps.reduce((a, v) => a + v, 0) / reps.length, top: Math.max(...reps), low: Math.min(...reps) };
}

export interface PlanCheck { key: string; label: string; ok: boolean; text: string; relevant: boolean }
export interface PlanSummary {
  build: BuildPlan;
  targets: StadiumBlock[];
  /** Erwartete Zuschauer je Kategorie nach dem Umbau bei einem Durchschnittsspiel, dazu Topspiel/schwacher Gegner (Zuschauer, gesamt). */
  avgSold: Required<SeatNums>; avgVisitors: number; topVisitors: number; lowVisitors: number;
  /** Kontingente eines Ligaspiels nach dem Umbau (mit Gästeblock). */
  gameCaps: SeatNums;
  rows: { t: StadiumBlock; add: number; cost: number; months: number; bad: boolean }[];
  cost: number; rate: number; monthly: (years: number) => number;
  months: number; finish: string; mood: number; addCapacity: number;
  capsBefore: Required<SeatNums>; capsAfter: Required<SeatNums>;
  capBefore: number; capAfter: number; capWhile: number; loss: number;
  before: { rev: number; visitors: number }; after: { rev: number; visitors: number };
  comfortBefore: number | null; comfortAfter: number | null; expect: number | null;
  /** Nur das Stadion selbst (ohne Umfeld): vorher/nachher und Höchstwert der Bausubstanz. */
  insideBefore: number | null; insideAfter: number | null; insideMax: number | null;
  notes: string[]; errors: string[];
  checks: PlanCheck[];
  /** Hinderungsgrund für die gewählte Finanzierung (null = Bauen möglich). */
  blocker: string | null;
}

/** Prüftext ohne den Verweis auf Finanzen › Budget – der Planer bietet Umschichten/Sonderbudget direkt an. */
const budgetLine = (t: string) => t.replace(' Du kannst die Budgets unter Finanzen › Budget umschichten.', '');

export function summarize(g: Game, blocks: StadiumBlock[], plan: PlanMap, fin: PlanFin, extras: StadiumExtras | null = null, mode: BuildMode = 'stages', awayId?: string): PlanSummary {
  const club = g.clubs[g.managedClubId];
  const st = club.stadium;
  const today = g.calendar.currentDate;
  const year = yearOf(today);
  const targets = planList(blocks, plan);
  const planned = applyPlan(blocks, plan);
  const curX = extrasOf(club, year);
  const xAfter = extras ?? curX;
  const bp = buildPlanFor(g, targets, extras, mode, awayId);
  const rows = targets.map((t) => { const one = groupPlanFor(g, [t], { part: true }); return { t, add: one.plan.addCapacity, cost: one.cost, months: one.plan.months, bad: !one.plan.ok }; });
  const capsOf = (bl: StadiumBlock[]) => blockCaps(bl).caps as Required<SeatNums>;
  const withSt = (bl: StadiumBlock[], x: StadiumExtras) => ({ ...club, stadium: { ...st, blocks: bl, capacity: blocksCapacity(bl), extras: x } } as Club);
  const cB = stadiumComfort(withSt(blocks, curX), year), cA = stadiumComfort(withSt(planned.map((b) => stampBuilt(blocks.find((c) => c.id === b.id), b, year)), xAfter), year);
  const changed = bp.changed;
  const cost = changed ? bp.cost : 0;
  const busy = !!st.blockProject || !!club.stadiumProject;
  const budget = changed ? checkBudget(g, 'infra', cost) : null;
  const loan = (y: number) => (changed ? buildBlocker(g, cost, 'loan', y) : null);
  const approval = changed ? bp.errors : [];
  const checks: PlanCheck[] = [
    { key: 'permit', label: 'Genehmigung', ok: !approval.length, relevant: true, text: approval.length ? approval[0] : 'Stadt und Bauamt haben keine Einwände.' },
    { key: 'site', label: 'Baustelle', ok: !busy, relevant: true, text: busy ? 'Im Stadion wird gerade gebaut – der Entwurf wartet, bis der Umbau fertig ist.' : 'Frei – es läuft kein anderer Umbau.' },
    { key: 'cash', label: 'Kasse', ok: club.finances.balance >= cost, relevant: fin === 'cash', text: club.finances.balance >= cost ? 'Der Kontostand reicht für eine Barzahlung.' : 'Der Kontostand reicht für eine Barzahlung nicht.' },
    { key: 'budget', label: 'Saisonbudget', ok: !budget, relevant: fin === 'cash', text: budget ? budgetLine(budget) : 'Das Infrastruktur-Budget deckt die Kosten.' },
    { key: 'bank', label: 'Bank', ok: !loan(fin === 'cash' ? 10 : fin), relevant: fin !== 'cash', text: loan(fin === 'cash' ? 10 : fin) ?? 'Die Bank gibt den Kredit.' },
  ];
  const blocker = !changed ? 'Noch ist nichts geplant.' : approval.length ? approval[0]
    : buildBlocker(g, cost, fin === 'cash' ? 'cash' : 'loan', fin === 'cash' ? 0 : fin);
  const months = changed ? bp.months : 0;
  const reps = opponentReps(g);
  const avg = perMatch(club, planned, year, reps.avg, xAfter), top = perMatch(club, planned, year, reps.top, xAfter), low = perMatch(club, planned, year, reps.low, xAfter);
  const gameCaps = capsFor(withSt(planned, xAfter), year).caps;
  const avgSold = {} as Required<SeatNums>;
  for (const k of CAT_KEYS) avgSold[k] = avg.sold[k] ?? 0;
  return {
    build: bp, targets, rows, cost, rate: bp.rate, monthly: bp.monthly,
    months, finish: addMonths(today, months), mood: changed ? bp.mood : 0, addCapacity: bp.addCapacity,
    capsBefore: capsOf(blocks), capsAfter: capsOf(planned),
    capBefore: blocksCapacity(blocks), capAfter: blocksCapacity(planned), capWhile: changed ? bp.capWhile : st.capacity, loss: changed ? bp.loss : 0,
    before: perMatch(club, blocks, year, reps.avg, curX), after: avg,
    avgSold, avgVisitors: avg.visitors, topVisitors: top.visitors, lowVisitors: low.visitors, gameCaps,
    comfortBefore: cB ? cB.comfort : null, comfortAfter: cA ? cA.comfort : null, expect: cB ? cB.expect : null,
    insideBefore: cB ? cB.score.inside : null, insideAfter: cA ? cA.score.inside : null, insideMax: cA ? 100 : null,
    notes: changed ? bp.notes : [], errors: approval, checks, blocker,
  };
}

/**
 * Zusammenfassung eines Neubaus in derselben Form wie ein Umbau (für den Planer): Kosten und Bauzeit aus
 * rebuildPlanFor, Plätze und Eintritt für das neue Stadion, Komfort mit neuem Baujahr.
 */
export function summarizeNew(g: Game, blocks: StadiumBlock[], spec: RebuildSpec, design: StadiumBlock[], fin: PlanFin, extras?: StadiumExtras | null): PlanSummary & { newCap: number; oldCap: number | null } {
  const club = g.clubs[g.managedClubId];
  const st = club.stadium;
  const today = g.calendar.currentDate;
  const year = yearOf(today);
  const rb = rebuildPlanFor(g, spec, design, extras);
  const planned = rb.plan.blocks;
  // Erlöse und Komfort mit der Ausstattung des Neubaus (gewählt oder mitgeliefert)
  const curX = extras ?? freshExtras(club, planned, year);
  const capsOf = (bl: StadiumBlock[]) => blockCaps(bl).caps as Required<SeatNums>;
  const newClub = { ...club, stadium: { ...st, blocks: planned, capacity: blocksCapacity(planned), built: year + 2, extras: curX } } as Club;
  const cB = stadiumComfort(club, year), cA = stadiumComfort(newClub, year);
  const cost = rb.cost;
  const busy = !!st.blockProject || !!club.stadiumProject;
  const budget = checkBudget(g, 'infra', cost);
  const loan = (y: number) => buildBlocker(g, cost, 'loan', y, 0.2);
  const errors = rb.plan.errors;
  const checks: PlanCheck[] = [
    { key: 'permit', label: 'Genehmigung', ok: !errors.length, relevant: true, text: errors.length ? errors[0] : 'Stadt und Bauamt haben keine Einwände.' },
    { key: 'site', label: 'Baustelle', ok: !busy, relevant: true, text: busy ? 'Im Stadion wird gerade gebaut – der Neubau wartet, bis der Umbau fertig ist.' : 'Frei – es läuft kein anderer Umbau.' },
    { key: 'cash', label: 'Kasse', ok: club.finances.balance >= cost, relevant: fin === 'cash', text: club.finances.balance >= cost ? 'Der Kontostand reicht für eine Barzahlung.' : 'Der Kontostand reicht für eine Barzahlung nicht.' },
    { key: 'budget', label: 'Saisonbudget', ok: !budget, relevant: fin === 'cash', text: budget ? budgetLine(budget) : 'Das Infrastruktur-Budget deckt die Kosten.' },
    { key: 'bank', label: 'Bank', ok: !loan(fin === 'cash' ? 20 : fin), relevant: fin !== 'cash', text: loan(fin === 'cash' ? 20 : fin) ?? 'Die Bank gibt den Kredit.' },
  ];
  const blocker = errors.length ? errors[0] : busy ? 'Es läuft bereits ein Umbau im Stadion.' : buildBlocker(g, cost, fin === 'cash' ? 'cash' : 'loan', fin === 'cash' ? 0 : fin, 0.2);
  const reps = opponentReps(g);
  const avg = perMatch(newClub, planned, year, reps.avg, curX), top = perMatch(newClub, planned, year, reps.top, curX), low = perMatch(newClub, planned, year, reps.low, curX);
  const avgSold = {} as Required<SeatNums>;
  for (const k of CAT_KEYS) avgSold[k] = avg.sold[k] ?? 0;
  const build = { changed: true, cost, months: rb.plan.months, mood: 0, notes: [], errors, stages: [], rate: rb.rate, monthly: rb.monthly, addCapacity: rb.plan.capacity - blocksCapacity(blocks), capWhile: rb.plan.capWhile, loss: Math.max(0, blocksCapacity(blocks) - rb.plan.capWhile) } as unknown as BuildPlan;
  return {
    build, targets: planned, rows: [], cost, rate: rb.rate, monthly: rb.monthly,
    months: rb.plan.months, finish: addMonths(today, rb.plan.months), mood: 0, addCapacity: rb.plan.capacity - blocksCapacity(blocks),
    capsBefore: capsOf(blocks), capsAfter: capsOf(planned),
    capBefore: blocksCapacity(blocks), capAfter: rb.plan.capacity, capWhile: rb.plan.capWhile, loss: Math.max(0, blocksCapacity(blocks) - rb.plan.capWhile),
    before: perMatch(club, blocks, year, reps.avg, curX), after: avg,
    avgSold, avgVisitors: avg.visitors, topVisitors: top.visitors, lowVisitors: low.visitors, gameCaps: capsFor(newClub, year).caps,
    comfortBefore: cB ? cB.comfort : null, comfortAfter: cA ? cA.comfort : null, expect: cB ? cB.expect : null,
    insideBefore: cB ? cB.score.inside : null, insideAfter: cA ? cA.score.inside : null, insideMax: cA ? 100 : null,
    notes: [`Gespielt wird während der Bauzeit im alten Stadion mit ${rb.plan.capWhile.toLocaleString('de-DE')} Plätzen.`, `Das neue Stadion setzt das Baujahr neu und hebt die Komfort-Obergrenze auf ${comfortScore(rb.plan.newCap, year)} von 100.`],
    errors, checks, blocker, newCap: rb.plan.newCap, oldCap: cB ? cB.cap : null,
  };
}
