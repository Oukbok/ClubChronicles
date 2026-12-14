// =============================================================================
// Trikotvorstellung zum Saisonstart (Wunsch Pascal 14.12.2026)
// Jedes Jahr stellt der Ausrüster dem eigenen Verein neue Trikots (Heim, Auswärts, ab 1993 Ausweich).
// Die Vereinsfarben gewinnen (data/kitLaunchDesign.ts). Zum Saisonstart werden sie vorgestellt
// (Fenster views/club/kits/KitLaunchModal.tsx, Fensterkette shell/usePopupQueue.ts): je Trikot ein
// Balken, wie es bei den Fans ankommt, und ein kurzes Urteil. Wirkung: Fanstimmung leicht ±.
// Ablage je Manager: `humans[…].kitLaunch` (game/humanData.ts); die Trikots selbst in `Club.kits`.
// Kein Satz, wenn der Verein im Vereins-Editor eigene Trikots hat (Override gewinnt sowieso).
// =============================================================================
import { yearOf } from '../engine/economy';
import { makeMessage, pushMessage } from '../engine/messages';
import { getClubOverrideForClub } from '../data/clubOverrides';
import { outfitterOf } from '../data/kitEra';
import { colorDist, resolveKit } from '../data/kits';
import { LOUD, SPECIAL_COLORS, THIRD_FROM, designKit, identityStyle, type KitSlot } from '../data/kitLaunchDesign';
import type { Club, Kit } from '../types';
import { clubMgmt } from './clubMgmt';
import { humanData, humanDataPeek } from './humanData';
import { personOf } from './person';
import type { Game } from './state';

export interface KitVerdict {
  slot: KitSlot;
  kit: Kit;
  /** Zustimmung der Fans 0–100. */
  score: number;
  /** Kurzes Urteil (deutsch, wird im DOM übersetzt). */
  text: string;
}

export interface KitLaunchRecord {
  season: string;
  year: number;
  clubId: string;
  /** Wer die Trikots gestellt hat (Ausrüster-Sponsor oder erfundener Ausrüster). */
  maker: string;
  kits: KitVerdict[];
  /** Änderung der Fanstimmung. */
  mood: number;
}

export interface KitLaunchState {
  /** Saison, deren Vorstellung noch gezeigt werden muss. */
  pending?: string;
  /** Vorstellungen, neueste zuletzt (höchstens 40). */
  log: KitLaunchRecord[];
}

/** Ab wann im Juli die Trikots vorgestellt werden (Monat-Tag). */
const LAUNCH_DAY = '07-08';

function state(g: Game): KitLaunchState {
  const h = humanData(g);
  return (h.kitLaunch ??= { log: [] });
}

export function kitLaunchLog(g: Game): KitLaunchRecord[] {
  return humanDataPeek(g)?.kitLaunch?.log ?? [];
}

/** Ausrüster-Partner aus dem Sponsoring, sonst der erfundene Ausrüster der Epoche. */
export function kitMaker(club: Club, year: number): string {
  const deal = club.commerce?.deals?.find((d) => d.slot === 'ausruester');
  return deal?.partner ?? outfitterOf(club.id || club.name || 'x', year).name;
}

const sameLook = (a: Kit, b: Kit): boolean => {
  const x = resolveKit(a), y = resolveKit(b);
  return x.style === y.style && x.cut === y.cut && colorDist(x.primary, y.primary) < 0.1 && colorDist(x.secondary, y.secondary) < 0.15;
};

/** Fan-Urteil über ein Trikot: Gründe dafür und dagegen, daraus Wert und Satz. */
export function judgeKit(club: Club, slot: KitSlot, kit: Kit, prev: Kit | undefined, special: string | undefined, seed: string): { score: number; text: string } {
  const k = resolveKit(kit);
  const pros: [number, string][] = [];
  const cons: [number, string][] = [];
  const p = club.colors?.primary ?? k.primary;
  const s = club.colors?.secondary ?? k.secondary;
  if (slot === 'home') {
    if (colorDist(k.primary, p) < 0.1) pros.push([12, 'Den Fans gefallen die klaren Vereinsfarben']);
    if (k.style === identityStyle(club)) pros.push([9, 'Das traditionelle Muster kommt bei den Fans gut an']);
    else if (LOUD.includes(k.style)) cons.push([10, 'die laute Grafik passt nicht zu einem Heimtrikot']);
  } else if (slot === 'away') {
    if (colorDist(k.secondary, p) < 0.12 || colorDist(k.primary, s) < 0.12) pros.push([7, 'Dass die Vereinsfarben auch auswärts zu sehen sind, gefällt den Fans']);
    else cons.push([6, 'von den Vereinsfarben ist kaum etwas zu sehen']);
  } else {
    const sc = SPECIAL_COLORS.find((c) => c.key === special);
    if (sc?.noble) pros.push([12, `Das edle ${sc.name} begeistert die Fans`]);
    else if (sc) pros.push([4, `Der Mut zu ${sc.name} gefällt den Fans`]);
    if (LOUD.includes(k.style)) pros.push([4, 'Die moderne Grafik kommt bei jüngeren Fans gut an']);
  }
  if (prev && sameLook(prev, kit)) cons.push([14, 'es sieht dem Vorjahrestrikot zu ähnlich']);
  else if (prev && slot === 'home' && resolveKit(prev).style !== k.style && k.style !== identityStyle(club)) cons.push([4, 'es ist vielen zu ungewohnt']);
  // Ausführung des Ausrüsters (Zufall, fest je Saison)
  const q = hash01(seed);
  if (q > 0.78) pros.push([8, 'Die saubere Verarbeitung wird gelobt']);
  else if (q < 0.18) cons.push([8, 'der Stoff wirkt billig']);
  const score = Math.max(5, Math.min(98, Math.round(58 + pros.reduce((a, [v]) => a + v, 0) - cons.reduce((a, [v]) => a + v, 0) + (q - 0.5) * 8)));
  pros.sort((a, b) => b[0] - a[0]); cons.sort((a, b) => b[0] - a[0]);
  const pro = pros[0]?.[1], con = cons[0]?.[1];
  let text: string;
  if (pro && con) text = `${pro}, aber ${con}.`;
  else if (pro) text = `${pro}.`;
  else if (con) text = `Die Fans sind skeptisch: ${con[0].toUpperCase()}${con.slice(1)}.`;
  else text = 'Die Fans nehmen das Trikot gelassen hin.';
  return { score, text };
}

function hash01(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return ((h >>> 0) % 10000) / 10000;
}

/** Neuer Trikotsatz für den eigenen Verein (setzt `Club.kits`, legt den Eintrag an). */
export function launchKits(g: Game, club: Club, today: string): KitLaunchRecord | undefined {
  const ov = getClubOverrideForClub(club);
  if (ov?.home || ov?.away) return undefined;
  const year = yearOf(today);
  const prevRec = kitLaunchLog(g).filter((r) => r.clubId === club.id).slice(-1)[0];
  const prevOf = (slot: KitSlot): Kit | undefined => prevRec?.kits.find((k) => k.slot === slot)?.kit ?? (slot === 'third' ? club.kits?.third : club.kits?.[slot]);
  const slots: KitSlot[] = year >= THIRD_FROM ? ['home', 'away', 'third'] : ['home', 'away'];
  const kits: KitVerdict[] = slots.map((slot) => {
    const d = designKit(club, slot, year, g.season);
    const v = judgeKit(club, slot, d.kit, prevOf(slot), d.special, `${club.id}|${g.season}|${slot}`);
    return { slot, kit: d.kit, ...v };
  });
  const avg = kits.reduce((a, k) => a + k.score, 0) / kits.length;
  const mood = Math.max(-3, Math.min(3, Math.round((avg - 60) / 8)));
  const env = clubMgmt(g).environment;
  if (env) env.fanMood = Math.max(0, Math.min(100, env.fanMood + mood));
  club.kits = { home: kits[0].kit, away: kits[1].kit, ...(kits[2] ? { third: kits[2].kit } : {}) };
  const rec: KitLaunchRecord = { season: g.season, year, clubId: club.id, maker: kitMaker(club, year), kits, mood };
  const st = state(g);
  st.log.push(rec);
  if (st.log.length > 40) st.log.splice(0, st.log.length - 40);
  st.pending = g.season;
  pushMessage(personOf(g).messages, makeMessage({
    date: today, category: 'general', from: rec.maker,
    subject: `Neue Trikots ${g.season}`,
    shortText: 'Die neuen Trikots sind vorgestellt.',
    bodyText: `${rec.maker} hat die neuen Trikots für die Saison ${g.season} vorgestellt.\n\n${kits.map((k) => `• ${SLOT_LABEL[k.slot]}: ${k.score} % Zustimmung. ${k.text}`).join('\n')}\n\nAlle Trikots findest du unter Verein › Trikots.`,
  }));
  return rec;
}

export const SLOT_LABEL: Record<KitSlot, string> = { home: 'Heimtrikot', away: 'Auswärtstrikot', third: 'Ausweichtrikot' };

/** Täglich: Anfang Juli (bis Ende August nachholen) einmal je Saison den neuen Satz vorstellen. */
export function kitLaunchDaily(g: Game, today: string): void {
  if (personOf(g).nationalOnly) return;
  const md = today.slice(5);
  if (md < LAUNCH_DAY || md > '08-31') return;
  const club = g.clubs[g.managedClubId];
  if (!club) return;
  if (kitLaunchLog(g).some((r) => r.season === g.season && r.clubId === club.id)) return;
  launchKits(g, club, today);
}

/** Vorstellung, die als Fenster gezeigt werden soll. */
export function pendingKitLaunch(g: Game): KitLaunchRecord | undefined {
  const st = humanDataPeek(g)?.kitLaunch;
  if (!st?.pending || st.pending !== g.season) return undefined;
  return st.log.filter((r) => r.season === st.pending && r.clubId === g.managedClubId).slice(-1)[0];
}

export function closeKitLaunch(g: Game): void {
  const st = humanDataPeek(g)?.kitLaunch;
  if (st) delete st.pending;
}
