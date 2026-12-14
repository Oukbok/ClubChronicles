// =============================================================================
// MANAGER-FÄHIGKEITEN — Einsätze: Punkte für einen einmaligen Vorteil (Wunsch Pascal 13.12.2026)
// -----------------------------------------------------------------------------
// „Hier gibt es viel zu viele übrige Fähigkeitspunkte, die auch sonst vergeben werden können
// müssten.“ Punkte, die nicht (mehr) in eine Fähigkeit passen – oder die man lieber sofort
// nutzt –, setzt der Manager hier ein: je Einsatz zwei Punkte (jeder Rang, die niedrigsten zuerst),
// jeder Einsatz einmal je Saison, Wirkung bewusst klein (nur kleiner Vorteil durch gutes Management).
// Zustand je Manager: `MgrSkillState.uses` (Einsatz → Saison). Seite Privat › Fähigkeiten und
// Fenster „Neuer Fähigkeitspunkt“ (views/private/SkillUses.tsx).
// =============================================================================
import { economyScale } from '../../engine/economy';
import { book } from '../../engine/financeBook';
import { clubMgmt } from '../clubMgmt';
import { moraleJolt } from '../moraleJolt';
import type { Game } from '../state';
import { ensureMgrSkills, mgrLog, type MgrPoint, type MgrSkillState } from './state';
import type { PointRank } from './skills';

export type MgrUse = 'team' | 'board' | 'fans' | 'sponsor';
export const MGR_USES: MgrUse[] = ['team', 'board', 'fans', 'sponsor'];

/** Münzen je Einsatz (Wunsch Pascal 14.12.2026 abends: zwei Münzen in zwei Felder ziehen, die Kombination bestimmt die Stärke). */
export const USE_COST = 2;
/** Wirkung je Einsatz mit zwei Silbermünzen (klein, Wunsch Pascal). */
export const USE_FX = { team: 5, board: 5, fans: 4 } as const;
/** Stärke einer Münze: Bronze 1, Silber 2, Gold 3 (Erfahrung/Start = Bronze; alte Platinpunkte zählen wie Gold). */
export const COIN_POWER: Record<PointRank, number> = { start: 1, xp: 1, bronze: 1, silver: 2, gold: 3, platinum: 3 };
/** Faktor der Kombination: Summe der Stärken / 4 (2 × Bronze 0,5 … 2 × Silber 1 … 2 × Gold 1,5); ohne Münzen 0. */
export function useFactor(coins: PointRank[]): number {
  return coins.reduce((s, r) => s + COIN_POWER[r], 0) / 4;
}
/** Wirkung eines Einsatzes mit diesen Münzen (Moral/Vertrauen/Fanstimmung in Punkten); keine Münze = 0. */
export function useFx(u: Exclude<MgrUse, 'sponsor'>, coins: PointRank[]): number {
  return coins.length ? Math.max(1, Math.round(USE_FX[u] * useFactor(coins))) : 0;
}
/** Sponsorenabend: Einnahme in 1975-Basis bei mittlerem Ansehen (×0,4 … ×1,6 nach Ansehen). */
export const SPONSOR_BASE = 30000;

/** Texte (an einer Stelle, für die Übersetzung; deutscher Text = Schlüssel). */
export const USE_TEXT: Record<MgrUse, { label: string; text: string; fx: string }> = {
  team: { label: 'Mannschaft einschwören', text: 'Eine Ansprache mit allem, was du in deiner Laufbahn gelernt hast.', fx: 'Moral für den ganzen Kader' },
  board: { label: 'Vorstand überzeugen', text: 'Deine Erfolge sprechen für dich, wenn es im Vorstand knirscht.', fx: 'Vorstandsvertrauen' },
  fans: { label: 'Fans mitnehmen', text: 'Ein Abend im Fanclub, Fragen und Geschichten aus deiner Laufbahn.', fx: 'Fanstimmung' },
  sponsor: { label: 'Sponsorenabend', text: 'Dein Name zieht: ein Abend mit Geldgebern bringt eine einmalige Einnahme.', fx: 'Einmalige Einnahme' },
};

const RANK_ORDER = ['start', 'xp', 'bronze', 'silver', 'gold', 'platinum'];

/** Sponsorenabend: Einnahme in 1975-Basis (nach Ansehen des Vereins). */
export function sponsorBase(g: Game): number {
  const rep = g.clubs[g.managedClubId]?.reputation ?? 50;
  return Math.round(SPONSOR_BASE * Math.max(0.4, Math.min(1.6, rep / 60)));
}

/** Schon in dieser Saison eingesetzt? */
export function usedThisSeason(g: Game, st: MgrSkillState, u: MgrUse): boolean {
  return st.uses?.[u] === g.season;
}

/** Warum der Einsatz gerade nicht geht (null = geht). */
export function useBlock(g: Game, st: MgrSkillState, u: MgrUse): 'season' | 'points' | 'club' | null {
  if (!g.clubs[g.managedClubId]) return 'club';
  if (usedThisSeason(g, st, u)) return 'season';
  if (st.bank.length < USE_COST) return 'points';
  return null;
}

/** Die niedrigsten Punkte vom Konto nehmen. */
function takeLowest(st: MgrSkillState, n: number): MgrPoint[] {
  const idx = st.bank.map((p, i) => i).sort((a, b) => RANK_ORDER.indexOf(st.bank[a].rank) - RANK_ORDER.indexOf(st.bank[b].rank)).slice(0, n);
  const out = idx.map((i) => st.bank[i]);
  for (const i of idx.sort((a, b) => b - a)) st.bank.splice(i, 1);
  return out;
}

/** Bronze, Erfahrung und Startpunkte zählen als eine Münzsorte (Bronze). */
export const coinOf = (r: PointRank): 'bronze' | 'silver' | 'gold' => (r === 'start' || r === 'xp' ? 'bronze' : r === 'platinum' ? 'gold' : r);

/** Eine Münze dieses Rangs vom Konto nehmen (Bronze: zuerst Start-/Erfahrungspunkte); ohne Rang die niedrigste. */
function takeCoin(st: MgrSkillState, coin?: 'bronze' | 'silver' | 'gold'): MgrPoint | undefined {
  if (!coin) return takeLowest(st, 1)[0];
  const i = st.bank.map((p, ix) => ix).filter((ix) => coinOf(st.bank[ix].rank) === coin)
    .sort((a, b) => RANK_ORDER.indexOf(st.bank[a].rank) - RANK_ORDER.indexOf(st.bank[b].rank))[0];
  return i == null ? undefined : st.bank.splice(i, 1)[0];
}

/** Einsatz ausführen mit zwei Münzen (true = ausgeführt). Ohne Angabe die zwei niedrigsten vom Konto. */
export function spendUse(g: Game, u: MgrUse, coins?: ('bronze' | 'silver' | 'gold')[]): boolean {
  const st = ensureMgrSkills(g);
  if (useBlock(g, st, u)) return false;
  if (coins && coins.length !== USE_COST) return false;
  const club = g.clubs[g.managedClubId];
  const today = g.calendar.currentDate;
  const taken: MgrPoint[] = [];
  for (const c of coins ?? [undefined, undefined]) {
    const p = takeCoin(st, c);
    if (!p) { st.bank.push(...taken); return false; }
    taken.push(p);
  }
  const ranks = taken.map((p) => p.rank);
  (st.uses ??= {})[u] = g.season;
  if (u === 'team') {
    for (const id of club.playerIds) moraleJolt(g, g.players[id], useFx('team', ranks), USE_TEXT.team.label, today);
  } else if (u === 'board') {
    club.boardConfidence = Math.max(0, Math.min(100, (club.boardConfidence ?? 60) + useFx('board', ranks)));
  } else if (u === 'fans') {
    const env = clubMgmt(g).environment;
    if (env) env.fanMood = Math.max(0, Math.min(100, env.fanMood + useFx('fans', ranks)));
  } else {
    const year = Number(today.slice(0, 4));
    // Preisschild in 1975-Basis, gebucht nominal (Geld-Regel, docs/systems/finance.md).
    book(club.finances, today, Math.round(sponsorBase(g) * useFactor(ranks) * economyScale(year)), 'commercial', USE_TEXT.sponsor.label, true);
  }
  mgrLog(st, today, `Einsatz „${USE_TEXT[u].label}“ (${USE_COST} Punkte)`);
  return true;
}
