// =============================================================================
// MANAGER-FÄHIGKEITEN — Spielablauf: Erfahrung aus Spielen, Meilensteine, Jugend
// -----------------------------------------------------------------------------
//   • `mgrAfterOwnMatch` (game/ownMatch.ts completeOwnMatch): XP je Sieg/Remis nach
//     Wettbewerb und Ebene, gegen klar Stärkere doppelt. Voller Balken = ein freier
//     Erfahrungspunkt (bis Stufe 6), der nächste Balken wird länger.
//   • `mgrWeekly` (game/day.ts, montags): Meilensteine prüfen und vergeben.
//   • `migrateManagerSkills` (loadMigrations): Zustand anlegen, frühere Titel still nachtragen.
//   • `youthPotBonus` (game/dayYouthIntake.ts): Jugendarbeit hebt das Potenzial des Jahrgangs.
// =============================================================================
import { makeMessage, pushMessage } from '../../engine/messages';
import { clampStars, potentialToStars, starsToPotential, type Player } from '../../types';
import { playerLevel, type Game } from '../state';
import type { OwnMatchInfo } from '../ownMatch';
import type { MatchOutcome } from '../../engine/match/types';
import { mgrYouthPotBonus } from './effects';
import { dueMilestones, MS_BY_ID, promotionMilestones } from './milestones';
import { ensureMgrSkills, grantPoint, mgrLog, mgrSkillsPeek, type MgrSkillState } from './state';
import { bgPointsOf, RANK_CAP, RANK_LABEL } from './skills';
import { personOf } from '../person';

/**
 * Erfahrung für den nächsten Punkt (wächst mit jedem Erfahrungspunkt). Seit 13.12.2026 steiler
 * (vorher 200 + 40 je Punkt): ein Spitzenverein sammelt ≈ 700 Erfahrung je Saison und kam so auf
 * fast 40 Erfahrungspunkte in 50 Jahren; jetzt ≈ 10 nach 20 und ≈ 16 nach 50 Jahren.
 */
// Seit 15.12.2026 (Verfall, decay.ts) wächst der Balken nur noch bis zum dritten Punkt: Erfahrung bleibt eine
// laufende Quelle (Spitzenverein ≈ ein Punkt je Saison), sonst trüge sie gegen den Verfall nichts mehr bei.
// 19.12.2026 (Pascal: „insgesamt zu viele Punkte“) 700 → 1400: Spitzenverein ≈ ein Punkt alle zwei Spielzeiten.
export const XP_NEED_CAP = 1400;
export function xpNeed(st: Pick<MgrSkillState, 'xpPts'>): number {
  return Math.min(XP_NEED_CAP, 200 + 250 * st.xpPts);
}

/** Erfahrung für ein Ergebnis (Sieg/Remis), ohne Gegnerzuschlag. */
export function xpForResult(info: Pick<OwnMatchInfo, 'kind' | 'euroComp' | 'label'>, tier: number, win: boolean): number {
  let base: number;
  if (info.kind === 'euro') base = info.euroComp === 'ec' ? 40 : info.euroComp === 'cwc' ? 25 : 15;
  else if (info.kind === 'pokal') {
    const r = info.label ?? '';
    base = /Halbfinale/.test(r) ? 18 : /Viertelfinale/.test(r) ? 12 : /Finale/.test(r) ? 25 : 6;
  } else base = tier <= 1 ? 10 : tier === 2 ? 6 : 3;
  return win ? base : Math.round(base / 3);
}

/** Für das Fenster „Neuer Fähigkeitspunkt“ vormerken (Erfahrung desselben Fensters zusammengefasst). */
function addNews(st: MgrSkillState, src: string, n: number, date: string): void {
  const list = (st.news ??= []);
  const same = src === 'xp' ? list.find((x) => x.src === 'xp') : undefined;
  if (same) { same.n += n; same.date = date; } else list.push({ src, n, date });
}

function addXp(g: Game, st: MgrSkillState, xp: number, date: string, quiet = false): void {
  // Werdegang Newcomer lernt schneller (BG_POINTS.xp, Wunsch Pascal 12.12.2026).
  st.xp += Math.round(xp * (bgPointsOf(personOf(g).manager?.background).xp ?? 1));
  let got = 0;
  while (st.xp >= xpNeed(st)) {
    st.xp -= xpNeed(st);
    st.xpPts += 1;
    grantPoint(st, { rank: 'xp', src: 'xp', date });
    got++;
  }
  if (!got) return;
  mgrLog(st, date, got > 1 ? `${got} Bronzepunkte aus Erfahrung erhalten` : 'Bronzepunkt aus Erfahrung erhalten');
  if (!quiet) addNews(st, 'xp', got, date);
  if (!quiet) pushMessage(personOf(g).messages, makeMessage({
    date, category: 'milestone', from: 'Deine Laufbahn',
    subject: got > 1 ? `${got} neue Fähigkeitspunkte` : 'Neuer Fähigkeitspunkt',
    shortText: got > 1 ? `Deine Erfahrung bringt dir ${got} Punkte für deine Fähigkeiten.` : 'Deine Erfahrung bringt dir einen Punkt für deine Fähigkeiten.',
    bodyText: `Aus der Erfahrung der letzten Spiele hast du ${got > 1 ? `${got} Bronzepunkte` : 'einen Bronzepunkt'} verdient. Bronzepunkte setzt du frei auf jede Fähigkeit bis Stufe ${RANK_CAP.xp}.\n\nVerteilen kannst du sie unter Privat › Fähigkeiten.`,
  }));
}

/** Nach jedem eigenen Pflichtspiel. */
export function mgrAfterOwnMatch(g: Game, info: OwnMatchInfo, o: MatchOutcome): void {
  if (personOf(g).nationalOnly) return;
  const st = ensureMgrSkills(g);
  st.games += 1;
  const hg = o.result.homeGoals, ag = o.result.awayGoals;
  const [gf, ga] = info.side === 'home' ? [hg, ag] : [ag, hg];
  if (gf < ga) return;
  let xp = xpForResult(info, playerLevel(g), gf > ga);
  const me = g.clubs[g.managedClubId];
  const oppId = info.side === 'home' ? info.awayId : info.homeId;
  const opp = g.clubs[oppId]?.reputation ?? g.euroClubs?.[oppId]?.strength;
  if (me && opp != null && opp >= (me.reputation ?? 0) + 8) xp *= 2; // Sieg gegen klar Stärkere
  addXp(g, st, xp, info.date);
}

function award(g: Game, st: MgrSkillState, id: string, date: string, quiet: boolean): void {
  const m = MS_BY_ID[id];
  if (!m || st.ms[id]) return;
  st.ms[id] = date;
  grantPoint(st, { rank: m.rank, src: id, date });
  mgrLog(st, date, `Meilenstein „${m.label}“ (${RANK_LABEL[m.rank]})`);
  if (!quiet) addNews(st, id, 1, date);
  if (!quiet) {
    const where = 'frei auf jede Fähigkeit';
    pushMessage(personOf(g).messages, makeMessage({
      date, category: 'milestone', from: 'Deine Laufbahn',
      subject: `Meilenstein: ${m.label}`,
      shortText: `${m.text} Dafür gibt es einen Punkt (${RANK_LABEL[m.rank]}).`,
      bodyText: `${m.text}\n\nDafür erhältst du einen ${RANK_LABEL[m.rank]}-Punkt. Du setzt ihn ${where} ein, bis Stufe ${RANK_CAP[m.rank]}.\n\nVerteilen kannst du ihn unter Privat › Fähigkeiten.`,
    }));
  }
  if (m.xp) addXp(g, st, m.xp, date, quiet);
}

/** Meilensteine prüfen und vergeben (montags, beim Laden still). */
export function checkMilestones(g: Game, quiet = false): void {
  if (personOf(g).nationalOnly) return;
  const st = ensureMgrSkills(g);
  const own = g.clubs[g.managedClubId];
  const date = g.calendar.currentDate;
  if (own) {
    if (own.finances.balance < 0) st.wasNeg = true;
    if (st.cap0?.club !== own.id) st.cap0 = { club: own.id, cap: own.stadium?.capacity ?? 0 };
  }
  const ids = [...promotionMilestones(g, st)];
  const due = dueMilestones(g, st);
  for (const k of due.seen) st.seen.push(k);
  for (const id of [...ids, ...due.ids]) award(g, st, id, date, quiet);
}

/** Montags im Tagesablauf. */
export function mgrWeekly(g: Game, today: string): void {
  if (new Date(`${today}T00:00:00Z`).getUTCDay() !== 1) return;
  checkMilestones(g);
}

/** Jugendarbeit: Potenzial des neuen Jahrgangs anheben bzw. senken. */
export function youthPotBonus(g: Game, cohort: Player[]): void {
  const b = mgrYouthPotBonus(g);
  if (!b) return;
  for (const p of cohort) {
    const pot = Math.max(30, Math.min(99, (p.development.potentialAbility ?? starsToPotential(p.potentialStars)) + b));
    p.development.potentialAbility = pot;
    p.potentialStars = clampStars(potentialToStars(pot));
  }
}

/** Alter Spielstand: Zustand anlegen, schon gewonnene Titel und Ziele still als Meilensteine nachtragen. Idempotent. */
export function migrateManagerSkills(g: Game): void {
  // Platin gibt es seit 14.12.2026 nicht mehr (Pascal): alte Platinpunkte werden Goldpunkte (idempotent).
  const old = mgrSkillsPeek(g);
  if (old) for (const p of old.bank) if (p.rank === 'platinum') p.rank = 'gold';
  // Übervolle Balken alter Stände (vor dem Deckel XP_NEED_CAP) nicht mehr auf einen Schlag auszahlen
  // (Pascal 19.12.2026: „4 neue Fähigkeitspunkte“ beim Laden), sondern knapp unter den nächsten Punkt kappen.
  if (old && old.xp >= xpNeed(old)) old.xp = xpNeed(old) - 1;
  if (personOf(g).nationalOnly || old) return;
  const st = ensureMgrSkills(g);
  st.tier = playerLevel(g);
  checkMilestones(g, true);
  if (st.bank.length) mgrLog(st, g.calendar.currentDate, `${st.bank.length} Punkte zum Verteilen`);
}
