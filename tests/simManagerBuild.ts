// =============================================================================
// MANAGER-AUTOPILOT, Teil Bauen & Nachwuchs (tests/simManager.ts, MANAGER=1)
// -----------------------------------------------------------------------------
// Wunsch Pascal 12/2026: Die Langzeit-Tests und Test-Vorlagen sollen aussehen, als
// hätte ein Mensch den Verein geführt – also auch selbst bauen und in die Jugend
// investieren, über dieselben Funktionen wie die Oberfläche:
//   • Akademie (game/youthInvest.ts): Jugendtrainer, Etat, jedes Jahr ein Ausbau,
//     solange Unterhalt und Kasse es tragen;
//   • Jugendcamps im Ausland (game/youthCamps.ts): ab den 1990ern bis zu drei Camps,
//     ausbauen bis zur Akademie (Stufe 3) bei großen Vereinen, Talente übernehmen;
//   • Stadion (game/stadiumGame.ts): Blöcke erweitern, wenn es voll ist, Dach/Sitze/
//     VIP für den Komfort, Neubau, wenn die Bausubstanz ausgereizt ist;
//   • Vereinsgelände (game/groundsGame.ts): Lizenzauflagen zuerst, dann ein Bauvorhaben.
// `simManualBuild` schaltet dafür die KI-Bauten des eigenen Vereins ab (Akademie in
// game/aiClubs.ts, Rangausbau in engine/clubEconomy.ts, Gelände in game/groundsGame.ts).
// =============================================================================
import { CAMP_SITES, CAMP_SITE_BY_ID, MAX_CAMPS } from '../src/data/youthCampSites';
import { GROUNDS_BY_KEY, licenseMin } from '../src/data/groundsCatalog';
import { lastRevenue } from '../src/engine/clubEconomy';
import { economyScale, yearOf } from '../src/engine/economy';
import { checkNext, levelOf } from '../src/engine/grounds';
import { BLOCK_SIDE, MAX_CAPACITY, seatAvailable, sideBlocks } from '../src/engine/stadiumBlocks';
import { loungeLimit, rebuildMaxLounges, stadiumComfort } from '../src/engine/stadiumStandard';
import { SIZE_ROWS, UNLOCK_ROWS, cornerBlock, sizeOf } from '../src/engine/stadiumRules';
import { annualCostBase, coachCountMax, ETAT_MAX, YOUTH_BLOCKS, type YouthBlockKey } from '../src/engine/youthAcademy';
import { ensureClubGrounds, startGroundsBuild } from '../src/game/groundsGame';
import { buildBlocker, groupPlanFor, rebuildPlanFor, startBlockBuild, startRebuild } from '../src/game/stadiumGame';
import { buildCamp, buildCost, campsOf, kidReady, levelOpen, takeKid } from '../src/game/youthCamps';
import { quoteUpgrade, setCoachCount, setYouthBudget, startUpgrade, youthInvestOf } from '../src/game/youthInvest';
import type { Game } from '../src/game/state';
import type { BlockSide } from "../src/types";
import type { GroundsModuleKey } from '../src/types/grounds';
import type { SeatType, StadiumBlock } from '../src/types';
import { clubMgmt } from '../src/game/clubMgmt';

export const buildStats = { academy: 0, camps: 0, campUp: 0, kids: 0, stadium: 0, rebuild: 0, grounds: 0, notes: [] as string[] };

const clubOf = (g: Game) => g.clubs[g.managedClubId];
/** Umsatz der Vorsaison (nominal), mindestens ein grober Wert, damit 1975 schon geplant werden kann. */
function revenue(g: Game): number {
  const c = clubOf(g), y = yearOf(g.calendar.currentDate);
  return Math.max(lastRevenue(c, y), 3_000_000 * economyScale(y));
}
/** Geld, das ohne Risiko ausgegeben werden kann: über einer Reserve von 25 % des Umsatzes. */
const spare = (g: Game) => clubOf(g).finances.balance - 0.25 * revenue(g);

// -----------------------------------------------------------------------------
// Akademie
// -----------------------------------------------------------------------------
const ACADEMY_ORDER: YouthBlockKey[] = ['coaches', 'pitches', 'scouting', 'boarding', 'school', 'reserve', 'science'];

function academy(g: Game): void {
  const club = clubOf(g), today = g.calendar.currentDate, year = yearOf(today);
  const inv = youthInvestOf(club, year);
  const rev = revenue(g) / economyScale(year); // 1975-Basis
  const rep = club.reputation ?? 60;
  // Wie ein jugendfreundlicher Mensch: rund 6–8 % des Umsatzes in die Jugend.
  const target = rev * (0.06 + Math.max(0, rep - 70) / 1000);
  setCoachCount(club, Math.min(coachCountMax(year), inv.coachCount + 1), year);
  setYouthBudget(club, Math.min(ETAT_MAX, target * 0.25), year);
  if (annualCostBase(inv) > target * 1.25) { setCoachCount(club, inv.coachCount - 1, year); return; }
  if (inv.builds.length || spare(g) <= 0) return;
  for (const key of ACADEMY_ORDER) {
    const q = quoteUpgrade(club, key, year);
    if (!q.ok) continue;
    if (annualCostBase(inv) + q.upkeepDelta > target) continue;
    if (q.build * economyScale(year) > spare(g) * 0.4) continue;
    if (!/fertig|aktiv/.test(startUpgrade(g, club, key, today))) continue;
    buildStats.academy++;
    return;
  }
}

// -----------------------------------------------------------------------------
// Jugendcamps im Ausland
// -----------------------------------------------------------------------------
function camps(g: Game): void {
  const club = clubOf(g), year = yearOf(g.calendar.currentDate);
  const st = campsOf(g);
  const rep = club.reputation ?? 60;
  // Höchste Stufe je nach Größe: kleine Vereine eine Partnerschule, große bis zur Akademie.
  const maxLv = rep >= 78 ? 3 : rep >= 68 ? 2 : 1;
  const maxCamps = Math.min(MAX_CAMPS, rep >= 80 ? 3 : rep >= 70 ? 2 : 1);
  // Erst ausbauen, dann neue Standorte.
  for (const c of st.camps) {
    const site = CAMP_SITE_BY_ID[c.site];
    if (!site || c.building || c.level <= 0 || c.level >= maxLv || !levelOpen(site, c.level + 1, year)) continue;
    if (buildCost(site, c.level + 1, c.level, year).nominal > spare(g) * 0.3) continue;
    if (!buildCamp(g, c.site, c.level + 1)) { buildStats.campUp++; return; }
  }
  if (st.camps.length >= maxCamps || st.camps.some((c) => c.building)) return;
  const free = CAMP_SITES.filter((s) => !st.camps.some((c) => c.site === s.id) && levelOpen(s, 1, year))
    .sort((a, b) => (b.talent - b.cost * 0.2) - (a.talent - a.cost * 0.2));
  for (const s of free) {
    if (buildCost(s, 1, 0, year).nominal > spare(g) * 0.2) continue;
    if (!buildCamp(g, s.id, 1)) { buildStats.camps++; return; }
  }
}

/** Talente übernehmen, sobald sie dürfen (bis zu vier je Jahr, beste Sterne zuerst). */
function campKids(g: Game): void {
  const st = clubMgmt(g).youthCamps;
  if (!st?.camps.length) return;
  let n = 0;
  for (const c of st.camps) {
    const site = CAMP_SITE_BY_ID[c.site];
    if (!site) continue;
    const ready = c.kids.filter((k) => kidReady(g, site, k)).sort((a, b) => b.st[1] - a.st[1]);
    for (const k of ready) {
      if (n >= 4 || k.st[1] < 2.5) break;
      if (!takeKid(g, c.site, k.id)) { n++; buildStats.kids++; }
    }
  }
}

// -----------------------------------------------------------------------------
// Stadion
// -----------------------------------------------------------------------------
const SIDES: BlockSide[] = ['north', 'south', 'opposite', 'main', 'curve'];

function seatFor(side: BlockSide, year: number): SeatType {
  if (year >= 1998 || side === 'main' || side === 'opposite') return seatAvailable('schale', year) ? 'schale' : 'bank';
  return 'steh';
}

/** Zielblöcke einer Seite: mehr Reihen bzw. neuer Rang, Dach, Sitze, VIP/Logen. */
function sideDraft(blocks: StadiumBlock[], side: BlockSide, year: number, grow: boolean, built?: number): StadiumBlock[] {
  const ids = new Set(sideBlocks(side));
  // Bauregeln (engine/stadiumRules.ts): Ecken schließen statt aufstocken, Tribünen in festen Größen.
  if (side === 'curve') {
    return blocks.filter((b) => ids.has(b.id)).map((b) => {
      const t = grow || !b.tiers.length ? cornerBlock(blocks, b.id, 'full', seatFor(side, year)) : JSON.parse(JSON.stringify(b)) as StadiumBlock;
      if (t.tiers.length) { if (year >= 1980 && t.roof === 'none') t.roof = 'partial'; else if (year >= 1995 && t.roof === 'partial') t.roof = 'full'; }
      return t;
    });
  }
  return blocks.filter((b) => ids.has(b.id)).map((b) => {
    const t: StadiumBlock = JSON.parse(JSON.stringify(b));
    if (grow) {
      const last = t.tiers[t.tiers.length - 1];
      if (!last) t.tiers.push({ seat: seatFor(side, year), rows: SIZE_ROWS[0] });
      else if (last.rows < SIZE_ROWS[3]) last.rows = SIZE_ROWS[sizeOf(last.rows)];
      else if (t.tiers.length < 3) t.tiers.push({ seat: seatFor(side, year), rows: SIZE_ROWS[0] });
    }
    if (!t.tiers.length) return t;
    // Komfort: Dach, Sitzplätze ab der Euro-Pflicht, VIP und Logen auf den Längsseiten.
    if (year >= 1980 && t.roof === 'none') t.roof = 'partial';
    else if (year >= 1995 && t.roof === 'partial') t.roof = 'full';
    if (year >= 1998 && (side === 'main' || side === 'opposite')) for (const r of t.tiers) if (r.seat === 'steh' || r.seat === 'bank') r.seat = 'schale';
    if (year >= 1980 && side === 'main' && !t.vip) t.vip = true;
    // Hospitality wie ein Mensch, der Geld verdienen will: Logen bis zur Grenze der Bausubstanz, ab 1995 ein Business-Rang.
    const long = side === 'main' || side === 'opposite';
    if (year >= 1995 && long && t.tiers.length < 3 && t.tiers[t.tiers.length - 1].rows >= UNLOCK_ROWS && !t.tiers.some((r) => r.seat === 'business')) t.tiers.push({ seat: 'business', rows: SIZE_ROWS[0] });
    if (year >= 1988 && side !== 'curve' && (t.tiers.length >= 2 || t.roof === 'full')) t.lounges = Math.max(t.lounges, loungeLimit(t.id, built));
    return t;
  });
}

function payStadium(g: Game, cost: number): ['cash' | 'loan', number] | null {
  if (spare(g) > cost * 1.3 && !buildBlocker(g, cost, 'cash', 0)) return ['cash', 0];
  if (!buildBlocker(g, cost, 'loan', 15)) return ['loan', 15];
  return null;
}

function stadium(g: Game): void {
  const club = clubOf(g), st = club.stadium, year = yearOf(g.calendar.currentDate);
  if (!st.blocks?.length || st.blockProject || club.stadiumProject) return;
  const comfort = stadiumComfort(club, year);
  // Neubau, wenn die Bausubstanz ausgereizt ist und die Fans deutlich mehr erwarten.
  // (Bausubstanz ausgereizt oder Stadion älter als 35 Jahre – Umbauten heben den Komfort dann kaum noch).
  const old = st.built != null && year - st.built >= 35;
  if (comfort && comfort.expect - comfort.comfort >= 8 && (comfort.cap * 0.97 <= comfort.comfort || old)) {
    const cap = Math.min(MAX_CAPACITY, Math.max(st.capacity, Math.round(st.capacity * Math.max(1, (st.averageAttendanceRate ?? 0.7) * 1.15) / 1000) * 1000));
    const spec = { capacity: cap, standing: (year >= 1998 ? 1 : 2) as 1 | 2, roof: 'full' as const, lounges: rebuildMaxLounges(year), vip: year >= 1980 };
    const plan = rebuildPlanFor(g, spec);
    const pay = plan.plan.errors.length ? null : payStadium(g, plan.cost);
    if (pay && startRebuild(g, spec, pay[0], pay[1]).ok) { buildStats.rebuild++; buildStats.notes.push(`${g.season} Neubau ${cap}`); }
    return;
  }
  const full = (st.averageAttendanceRate ?? 0) >= 0.88 && st.capacity < MAX_CAPACITY - 5000;
  const lacking = !!comfort && comfort.expect - comfort.comfort >= 3;
  const noBusiness = year >= 1995 && !st.blocks.some((b) => b.tiers.some((t) => t.seat === 'business'));
  if (!full && !lacking && !noBusiness) return;
  let best: { targets: StadiumBlock[]; cost: number; score: number } | null = null;
  for (const side of SIDES) {
    const { plan, cost, targets } = groupPlanFor(g, sideDraft(st.blocks, side, year, full, st.built));
    if (!plan.ok || !targets.length) continue;
    const score = (plan.addCapacity + plan.mood * 400 + 1) / Math.max(1, cost);
    if (!best || score > best.score) best = { targets, cost, score };
  }
  if (!best || best.cost > revenue(g) * 0.6) return;
  const pay = payStadium(g, best.cost);
  if (pay && startBlockBuild(g, best.targets, pay[0], pay[1]).ok) {
    buildStats.stadium++;
    buildStats.notes.push(`${g.season} Umbau ${BLOCK_SIDE[best.targets[0].id]} ${pay[0]}`);
  }
}

// -----------------------------------------------------------------------------
// Vereinsgelände
// -----------------------------------------------------------------------------
const GROUNDS_ORDER: GroundsModuleKey[] = ['stewards', 'parking', 'transit', 'vereinsheim', 'hospitality', 'familyBlock', 'fanProject', 'onlineShop', 'megastore', 'press', 'choreoRoom', 'tours', 'museum', 'fanZone', 'floodlight'];

function grounds(g: Game): void {
  const club = clubOf(g), today = g.calendar.currentDate, year = yearOf(today);
  const gr = ensureClubGrounds(club, today);
  if (gr.projects.length >= 2) return;
  const tier = g.leagues?.playerDivision?.tier ?? 1;
  // Lizenzauflagen zuerst (sonst Geldstrafe).
  for (const key of ['floodlight', 'press'] as const) {
    if (levelOf(gr, key) < licenseMin(key, tier, year + 1) && startGroundsBuild(g, key).ok) { buildStats.grounds++; return; }
  }
  if (gr.projects.length) return;
  const money = spare(g) * 0.25;
  for (const key of GROUNDS_ORDER) {
    const chk = checkNext(club, gr, key, year);
    if (!chk.ok || chk.cost > money || !GROUNDS_BY_KEY[key]) continue;
    if (startGroundsBuild(g, key).ok) { buildStats.grounds++; return; }
  }
}

/** Täglich aus tests/simManager.ts. */
export function managerBuildDaily(g: Game): void {
  const md = g.calendar.currentDate.slice(5);
  if (md === '07-05') { academy(g); camps(g); }
  if (md === '07-10' || md === '01-10') stadium(g);
  if (md === '08-01' || md === '02-01') grounds(g);
  if (md === '07-15' || md === '01-15') campKids(g);
}

/** Bericht je Saison (eine Zeile). */
export function managerBuildReport(g: Game): string {
  const club = clubOf(g), year = yearOf(g.calendar.currentDate);
  const inv = youthInvestOf(club, year);
  const lv = YOUTH_BLOCKS.map((b) => `${b.key.slice(0, 3)}${inv.levels[b.key] ?? 0}`).join(' ');
  const cs = (clubMgmt(g).youthCamps?.camps ?? []).map((c) => `${c.site}${c.level}${c.building ? '*' : ''}`).join(',') || '-';
  const gr = club.grounds ? Object.entries(club.grounds.modules).filter(([, m]) => m && m.level > 0).length : 0;
  const cf = stadiumComfort(club, year);
  // Eigengewächse im Profikader (Akademie bzw. Camp-Talente).
  const pros = club.playerIds.map((id) => g.players[id]).filter((p) => p && p.id.startsWith(`${club.id}_y_`));
  const own = `Eigengewächse im Kader ${pros.length} (bester ${Math.max(0, ...pros.map((p) => p.overall))}, aus Camps ${pros.filter((p) => p.id.includes('camp_')).length})`;
  const r = `   BAU Akademie ${lv} Q ${inv.quality.toFixed(0)} Trainer ${inv.coachCount} | Camps ${cs} (Talente übernommen ${buildStats.kids}) | Stadion ${club.stadium.capacity} Plätze Auslastung ${Math.round((club.stadium.averageAttendanceRate ?? 0) * 100)} % Komfort ${cf ? `${cf.comfort.toFixed(0)}/${cf.expect.toFixed(0)}` : '-'} | Gelände ${gr} Module | ${own} | neu: Akademie ${buildStats.academy} Camps ${buildStats.camps}+${buildStats.campUp} Stadion ${buildStats.stadium}/${buildStats.rebuild} Gelände ${buildStats.grounds}${buildStats.notes.length ? ' | ' + buildStats.notes.join('; ') : ''}`;
  Object.assign(buildStats, { academy: 0, camps: 0, campUp: 0, kids: 0, stadium: 0, rebuild: 0, grounds: 0, notes: [] });
  return r;
}
