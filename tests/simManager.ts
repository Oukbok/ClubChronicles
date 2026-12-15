// =============================================================================
// MANAGER-AUTOPILOT für die Test-Vorlagen (scripts/make-test-saves.mjs, MANAGER=1 in tests/sim.ts)
// -----------------------------------------------------------------------------
// Wunsch Pascal: Die Test-Vorlagen (1980–2030) sollen aussehen, als hätte ein
// Mensch den Verein seit 1975 geführt. Kader, Verträge, Transfers, Jugend, Stadion,
// Gelände, Kredite und Eintrittspreise führt wie in jeder Simulation die KI
// (`simAutoManage`). Neu ist das Trainerteam: Mit `simOwnStaff` bleibt es wie im Spiel
// `g.staff` (game/staffWorld.ts `aiRunsOwnStaff`), zählt für Entwicklung, Spielstärke
// und Gehälter – und dieser Autopilot pflegt es wie ein Manager:
//   • Stellen besetzen, die ein Verein dieser Größe in dieser Epoche hat (wie die KI,
//     game/staffAi.ts `aiWantsRole`), dazu Jugendtrainer und Scouts; Co-Trainer so
//     viele, wie das Training braucht (engine/coaching.ts `need`);
//   • Kandidaten auf dem Niveau des Vereins (`aiStaffTarget`) zu ihrer Forderung;
//   • im Frühjahr gute Leute verlängern, schwache und Ältere auslaufen lassen;
//   • im Sommer klar schwache Leute ersetzen, Lücken jeden Monat schließen.
// Mit `simCareer` laufen außerdem Cheftrainer-Historie und Vorstand wie im Spiel.
// Seit 12/2026 (Wunsch Pascal: „alle Entscheidungen wie ein echter Manager“) außerdem:
//   • Postfach: Angebote, Anfragen, Kabine, Ereignisse (tests/simManagerInbox.ts, `simHuman`);
//   • Spieltag: Pressekonferenzen, Halbzeit-Ansprache, Versammlungen (tests/simManagerMatch.ts);
//   • Kalender: Testspiele, Sichtungstag, Tournee, Weihnachtsfeier (tests/simManagerPlans.ts);
//   • Manager-Fähigkeiten: verdiente Punkte verteilen (unten `spendSkills`).
// =============================================================================
import { managerBoardDaily, managerBoardReport } from './simManagerBoard';
import { STAFF_BY_ID, staffAvailable } from '../src/data/staff';
import { yearOf } from '../src/engine/economy';
import { roleFit, roleSlots } from '../src/engine/staffSkills';
import type { StaffMember } from '../src/engine/staffPeople';
import { ownCoaching } from '../src/game/coachingGame';
import { AI_STAFF_ROLES, aiStaffTarget, aiWantsRole } from '../src/game/staffAi';
import { ensureStaff } from '../src/game/staffGame';
import { staffMarket } from '../src/game/staffWorld';
import { canExtend, demandOf, dismiss, extendContract, offerContract, willMove } from '../src/game/trainerTeam';
import type { Game } from '../src/game/state';
import { managerBuildDaily, managerBuildReport } from './simManagerBuild';
import { managerInboxDaily, managerInboxReport } from './simManagerInbox';
import { managerMatchReport } from './simManagerMatch';
import { managerPlansDaily, managerPlansReport } from './simManagerPlans';
import { ensureMgrSkills, fittingPoints, isRefresh, nextCost, spendPoint } from '../src/game/managerSkills/state';
import { MGR_USES, spendUse, USE_COST } from '../src/game/managerSkills/uses';
import { MGR_MAX, type MgrSkill } from '../src/game/managerSkills/skills';

type G = Game & { simAutoManage?: boolean; simOwnStaff?: boolean; simCareer?: boolean; simManualBuild?: boolean; simHuman?: boolean };

/** Stellen, die ein Mensch zusätzlich zur KI-Liste besetzt (Jugend, Scouting, Vermarktung). */
const EXTRA_ROLES = ['cheftrainer', 'jugendtrainer', 'scout_1975', 'chefscout', 'intl_scout', 'nachwuchskoord', 'pressesprecher', 'marketingmanager'];
const ROLES = [...new Set([...EXTRA_ROLES, ...AI_STAFF_ROLES])];
/** Ohne diese Stellen arbeitet kein Profiverein (unabhängig vom Zufall in `aiWantsRole`). */
const ALWAYS = new Set(['cheftrainer', 'cotrainer', 'mannschaftsarzt', 'masseur', 'jugendtrainer', 'zeugwart', 'torwarttrainer']);

export const managerStats = { hires: 0, extended: 0, letGo: 0, replaced: 0 };

/** Für Vergleichsläufe: MGR_OFF=staff,build,inbox,plans,match schaltet Teile des Autopiloten ab. */
export const mgrOff = new Set((process.env.MGR_OFF ?? '').split(',').filter(Boolean));

export function managerInit(g: Game): void {
  const x = g as G;
  x.simAutoManage = true;
  x.simOwnStaff = !mgrOff.has('staff');
  x.simCareer = true;
  x.simManualBuild = !mgrOff.has('build'); // Akademie, Camps, Stadion und Gelände baut der Manager selbst (tests/simManagerBuild.ts)
  x.simHuman = !mgrOff.has('inbox'); // Postfach eines Menschen (game/simHuman.ts), beantwortet in tests/simManagerInbox.ts
  ensureStaff(g);
}

function wanted(g: Game, role: string, year: number): boolean {
  const r = STAFF_BY_ID[role];
  if (!r || !staffAvailable(r, year)) return false;
  if (ALWAYS.has(role)) return true;
  return aiWantsRole(g.clubs[g.managedClubId], role, year);
}

function slotsFor(g: Game, role: string, year: number): number {
  const club = g.clubs[g.managedClubId];
  const rep = club?.reputation ?? 60;
  if (role === 'cotrainer') return Math.min(roleSlots(role, year), Math.max(1, ownCoaching(g).need));
  if (role === 'jugendtrainer') return rep >= 70 ? 2 : 1;
  if (role === 'scout_1975') return Math.min(roleSlots(role, year), rep >= 75 ? 2 : 1);
  return 1;
}

/** Anspruch an eine Stelle: Vereinsniveau, beim Cheftrainer etwas mehr. */
function targetFor(g: Game, role: string, year: number): number {
  const t = aiStaffTarget(g.clubs[g.managedClubId], year);
  return role === 'cheftrainer' ? Math.min(96.5, t + 2.5) : t;
}

const fitOf = (m: StaffMember, role = m.roleId) => roleFit(m.skills, role, m.quality);

/**
 * Kandidat wie ein Mensch nach Niveau und Preis (wer viel zu gut ist, ist zu teuer): zuerst Vereinslose;
 * findet sich niemand auf Vereinsniveau, wirbt der Manager jemanden bei einem anderen Verein ab
 * (Ablöse, game/trainerTeam.ts `offerContract`) – nur nicht dessen Cheftrainer.
 */
function pick(g: Game, role: string, target: number, minFit: number): StaffMember | null {
  const best = (free: boolean, min: number): StaffMember | null => {
    const rows = staffMarket(g, { role, onlyFree: free, onlyEmployed: !free })
      .filter((r) => r.fit >= min && r.m.age < 63 && (free || role !== 'cheftrainer') && willMove(g, r.m, role));
    let out: StaffMember | null = null, bs = -99;
    for (const r of rows) {
      const sc = r.fit - Math.max(0, r.fit - target - 5) * 0.9 - Math.max(0, r.m.age - 55) * 0.4;
      if (sc > bs) { bs = sc; out = r.m; }
    }
    return out;
  };
  return best(true, minFit) ?? best(false, minFit);
}

function hire(g: Game, role: string, m: StaffMember, replaceId?: string): boolean {
  const years = role === 'cheftrainer' ? 3 : 2 + (m.age < 50 ? 1 : 0);
  const r = offerContract(g, m.id, demandOf(g, m, role) * 1.05, years, { roleId: role, replaceId });
  if (r.ok) managerStats.hires++;
  return r.ok;
}

/** Offene Stellen besetzen; mit `upgrade` auch klar schwache Leute ersetzen (nur im Sommer). */
function fill(g: Game, upgrade: boolean): void {
  const year = yearOf(g.calendar.currentDate);
  const club = g.clubs[g.managedClubId];
  if (!club) return;
  const broke = club.finances.balance < 0;
  for (const role of ROLES) {
    if (!wanted(g, role, year)) continue;
    // Ohne Geld nur die Stellen, ohne die es nicht geht.
    if (broke && !ALWAYS.has(role)) continue;
    const target = targetFor(g, role, year);
    const holders = ensureStaff(g).filter((m) => m.roleId === role);
    for (let i = holders.length; i < slotsFor(g, role, year); i++) {
      // Unverzichtbare Stellen notfalls mit dem Besten, der zu haben ist.
      const m = pick(g, role, target, Math.max(45, target - 12.5)) ?? (ALWAYS.has(role) ? pick(g, role, target, 45) : null);
      if (!m || !hire(g, role, m)) break;
    }
    if (!upgrade || broke) continue;
    const weakest = holders.sort((a, b) => fitOf(a) - fitOf(b))[0];
    if (weakest && fitOf(weakest) < target - 7.5) {
      const m = pick(g, role, target, fitOf(weakest) + 7.5);
      if (m && hire(g, role, m, weakest.id)) managerStats.replaced++;
    }
  }
}

/** Frühjahr: Verträge mit Ablauf zum Saisonende prüfen – gute Leute verlängern, die anderen gehen lassen. */
function renew(g: Game): void {
  const today = g.calendar.currentDate, year = yearOf(today);
  const end = `${year}-06-30`;
  for (const m of [...ensureStaff(g)]) {
    if (!m.contractEnd || m.contractEnd > end || !canExtend(g, m).ok) continue;
    const target = targetFor(g, m.roleId, year);
    const keep = m.age < 64 && fitOf(m) >= target - 6;
    if (keep) { extendContract(g, m.id, m.age < 55 ? 3 : 2); managerStats.extended++; }
    else if (m.age >= 66) { dismiss(g, m.id); managerStats.letGo++; } // Ruhestand: Stelle gleich neu besetzen
  }
}

/** Täglich aus tests/sim.ts: Termine wie ein Mensch (Frühjahr verlängern, Sommer umbauen, Monatsanfang Lücken). */
export function managerDaily(g: Game): void {
  const md = g.calendar.currentDate.slice(5);
  if (!mgrOff.has('staff')) {
    if (md === '04-15') renew(g);
    if (md === '07-03') fill(g, true);
    else if (md.endsWith('-02')) fill(g, false);
  }
  if (!mgrOff.has('board')) managerBoardDaily(g);
  if (!mgrOff.has('build')) managerBuildDaily(g);
  if (!mgrOff.has('inbox')) managerInboxDaily(g);
  if (!mgrOff.has('plans')) managerPlansDaily(g);
  if (new Date(`${g.calendar.currentDate}T00:00:00Z`).getUTCDay() === 0) spendSkills(g);
}

/** Fähigkeiten-Punkte wie ein Trainer mit Schwerpunkt Taktik/Jugend/Führung, aber ohne Lücken. */
const SKILL_PREF: MgrSkill[] = ['taktik', 'jugend', 'fuehrung', 'athletik', 'abwehr', 'angriff', 'verhandlung', 'marketing'];
/** Bericht je Saison: Punkte nach Herkunft und wofür sie ausgegeben wurden (Kalibrierung Verfall, 15.12.2026). */
const skillFlow = { xp: 0, ms: 0, season: 0, refresh: 0, raise: 0, uses: 0, lost: 0 };
const seenPts = new WeakSet<object>();
function spendSkills(g: Game): void {
  const st = ensureMgrSkills(g);
  for (const p of st.bank) {
    if (seenPts.has(p)) continue;
    seenPts.add(p);
    if (p.src === 'xp') skillFlow.xp++;
    else if (p.src.startsWith('season-')) skillFlow.season++;
    else if (p.src !== 'start' && p.src !== 'bg') skillFlow.ms++;
  }
  for (let guard = 0; guard < 30 && st.bank.length; guard++) {
    // Zuerst Verlorenes auffrischen (billig), dann wie bisher die schwächste Fähigkeit nach Vorliebe.
    const order = [...SKILL_PREF].sort((a, b) => (Number(isRefresh(st, b)) - Number(isRefresh(st, a)))
      || ((st.lv[a] - SKILL_PREF.indexOf(a) * 0.35) - (st.lv[b] - SKILL_PREF.indexOf(b) * 0.35)));
    const k = order.find((x) => st.lv[x] < MGR_MAX && fittingPoints(st, x) > 0);
    if (!k) break;
    const ref = isRefresh(st, k);
    const cost = nextCost(st, k);
    // Neue Stufen ab 9 nur mit Reserve für die Einsätze (ein Mensch nutzt die Aktionen auch).
    if (!ref && st.lv[k] >= 8 && st.bank.length < cost + USE_COST) break;
    if (!spendPoint(g, k)) break;
    if (ref) skillFlow.refresh += cost; else skillFlow.raise += cost;
  }
  // Der Autopilot hat das Fenster „Neuer Fähigkeitspunkt“ damit gesehen (sonst stauten sich die Gründe seit 1975).
  delete st.news;
  // Übrige Punkte (nichts passt mehr) wie ein Mensch einsetzen.
  if (MGR_SKILLS_ALL.some((k) => st.lv[k] < MGR_MAX && fittingPoints(st, k) > 0 && (isRefresh(st, k) || st.lv[k] < 8))) return;
  for (const u of MGR_USES) if (st.bank.length >= USE_COST && spendUse(g, u)) skillFlow.uses += USE_COST;
}
const MGR_SKILLS_ALL = SKILL_PREF;

/** Bericht je Saison (eine Zeile). */
export function managerReport(g: Game): string {
  const staff = ensureStaff(g);
  const year = yearOf(g.calendar.currentDate);
  const head = staff.find((m) => m.roleId === 'cheftrainer');
  const team = ownCoaching(g);
  const r = `   MANAGER Stab ${staff.length} (Ziel ${aiStaffTarget(g.clubs[g.managedClubId], year).toFixed(1)}) | Chef ${head ? `${head.name} ${head.age} J. Eignung ${fitOf(head).toFixed(1)}` : '—'} | Co ${team.assistants.length}/${team.need} Niveau ${team.level.toFixed(0)} | neu ${managerStats.hires} verlängert ${managerStats.extended} ersetzt ${managerStats.replaced} Ruhestand ${managerStats.letGo}`;
  managerStats.hires = managerStats.extended = managerStats.letGo = managerStats.replaced = 0;
  const sk = ensureMgrSkills(g);
  const avg = SKILL_PREF.reduce((a, k) => a + sk.lv[k], 0) / SKILL_PREF.length;
  const f = skillFlow;
  const skills = `   FÄHIGKEITEN ${SKILL_PREF.map((k) => `${k.slice(0, 4)} ${sk.lv[k]}`).join(' · ')} | Ø ${avg.toFixed(2)} | Konto ${sk.bank.length} | Erfahrungspunkte ${sk.xpPts} | Meilensteine ${Object.keys(sk.ms).length} | Einsätze ${Object.keys(sk.uses ?? {}).length}`
    + `\n   SKILLFLOW ein xp ${f.xp} ms ${f.ms} saison ${f.season} = ${f.xp + f.ms + f.season} | aus auffrischen ${f.refresh} neu ${f.raise} einsätze ${f.uses} | Ø ${avg.toFixed(2)}`;
  for (const k of Object.keys(f) as (keyof typeof f)[]) f[k] = 0;
  return [r, skills, managerBoardReport(), managerBuildReport(g), managerInboxReport(), managerMatchReport(), managerPlansReport()].join(String.fromCharCode(10));
}
