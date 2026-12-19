// =============================================================================
// Trikotvorstellung zum Saisonstart (Wunsch Pascal 14.12.2026)
// Jedes Jahr stellt der Ausrüster dem eigenen Verein neue Trikots (Heim, Auswärts, ab 1993 Ausweich).
// Die Vereinsfarben gewinnen (data/kitLaunchDesign.ts). Zum Saisonstart werden sie vorgestellt
// (Fenster views/club/kits/KitLaunchModal.tsx, Fensterkette shell/usePopupQueue.ts): je Trikot ein
// Balken, wie es bei den Fans ankommt, und ein kurzes Urteil. Wirkung: Fanstimmung leicht ±.
// Ablage je Manager: `humans[…].kitLaunch` (game/humanData.ts); die Trikots selbst in `Club.kits`.
// Kein Satz, wenn der Verein im Vereins-Editor eigene Trikots hat (Override gewinnt sowieso).
// Zu Beginn der Rückrunde fragt der Ausrüster, ob du die Trikots der nächsten Saison selbst
// gestaltest (Verein › Trikots › „Trikots … gestalten“) oder ihm den Entwurf gegen eine kleine
// Gebühr überlässt (Wunsch Pascal 15.12.2026). Das Fan-Urteil bestimmt mit, wie viele Trikots
// im Fanshop verkauft werden (`MerchShop.kitAppeal`, engine/merch.ts).
// =============================================================================
import { CalendarEngine, seasonLabel } from '../engine/calendar';
import { economyScale, yearOf } from '../engine/economy';
import { fmtDM } from '../ui/format';
import { makeMessage, pushMessage } from '../engine/messages';
import { getClubOverrideForClub } from '../data/clubOverrides';
import { outfitterOf } from '../data/kitEra';
import { colorDist, resolveKit } from '../data/kits';
import { LOUD, SPECIAL_COLORS, THIRD_FROM, designKit, identityStyle, type KitSlot } from '../data/kitLaunchDesign';
import type { Club, Kit } from '../types';
import { clubMgmt } from './clubMgmt';
import { humanData, humanDataPeek } from './humanData';
import { personOf } from './person';
import { CHOICE_HANDLERS } from './choiceHandlers';
import { ensureMerchShop } from './merchGame';
import { checkWish, makerHonours, pickWish, wishDef, wishDesign, wishEffect, wishReaction, type KitWishId } from './kitWishes';
import type { Game } from './state';

export interface KitVerdict {
  slot: KitSlot;
  kit: Kit;
  /** Zustimmung der Fans 0–100. */
  score: number;
  /** Kurzes Urteil (deutsch, wird im DOM übersetzt). */
  text: string;
  /** Wunsch der Fans für dieses Trikot und ihre Reaktion bei der Enthüllung. */
  wish?: { title: string; level: 0 | 1 | 2; text: string };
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
  /** Eigener Entwurf des Managers (Rückrunden-Frage). */
  own?: boolean;
  /** Wunsch der Fans und ob er erfüllt wurde (0 nein, 1 teilweise, 2 ganz). */
  wish?: { id: KitWishId; level: 0 | 1 | 2 };
}

/** Plan für die Trikots der nächsten Saison (Frage zu Beginn der Rückrunde). */
export interface KitPlan {
  /** Saison, für die die Trikots gedacht sind (z. B. „1986/87“). */
  season: string;
  /** own = selbst gestalten, maker = Ausrüster entwirft (Gebühr bezahlt). Fehlt = noch offen. */
  mode?: 'own' | 'maker';
  /** Eigene Entwürfe je Trikot. */
  own?: Partial<Record<KitSlot, Kit>>;
  /** Wunsch der Fans für diese Trikots (game/kitWishes.ts). */
  wish?: KitWishId;
}

export interface KitLaunchState {
  /** Saison, deren Vorstellung noch gezeigt werden muss. */
  pending?: string;
  /** Vorstellungen, neueste zuletzt (höchstens 40). */
  log: KitLaunchRecord[];
  /** Trikots der nächsten Saison: selbst gestalten oder Ausrüster. */
  plan?: KitPlan;
}

export const KIT_PLAN_TYPE = 'trikotplan';

/** Saison nach der laufenden. */
export function nextSeasonOf(season: string): string {
  return seasonLabel(Number(season.slice(0, 4)) + 1);
}

/** Gebühr, wenn der Ausrüster entwirft (1975: 8.000 DM, mit der Wirtschaft skaliert). */
export function kitDesignFee(year: number): number {
  return Math.round((8000 * economyScale(year)) / 500) * 500;
}

/** Plan für die nächste Saison (nur lesen). */
export function kitPlanOf(g: Game): KitPlan | undefined {
  const p = humanDataPeek(g)?.kitLaunch?.plan;
  return p && p.season === nextSeasonOf(g.season) ? p : undefined;
}

/** Gilt für die laufende Saison noch ein Plan (zwischen Saisonwechsel und Vorstellung)? */
function planFor(g: Game, season: string): KitPlan | undefined {
  const p = humanDataPeek(g)?.kitLaunch?.plan;
  return p && p.season === season ? p : undefined;
}

/** Abgabeschluss für eigene Entwürfe: 31. März vor der Saison (Wunsch Pascal 15.12.2026). */
export function kitDeadline(season: string): string {
  return `${season.slice(0, 4)}-03-31`;
}

/** Darf der Manager gerade die Trikots der nächsten Saison gestalten (selbst gewählt, Abgabe noch offen)? */
export function canDesignNextKits(g: Game): boolean {
  const p = kitPlanOf(g);
  return p?.mode === 'own' && g.calendar.currentDate <= kitDeadline(p.season);
}

/** Eigenen Entwurf für ein Trikot der nächsten Saison speichern. */
export function setOwnKit(g: Game, slot: KitSlot, kit: Kit | undefined): void {
  const st = state(g);
  if (!st.plan || st.plan.season !== nextSeasonOf(g.season) || !canDesignNextKits(g)) return;
  const own = (st.plan.own ??= {});
  if (kit) own[slot] = kit; else delete own[slot];
}

/** Spielt der eigene Verein schon die Rückrunde (Hälfte der Ligaspiele)? */
function inSecondHalf(g: Game): boolean {
  const rows = g.table?.rows ?? [];
  const me = rows.find((r) => r.clubId === g.managedClubId);
  if (!me || rows.length < 4) return false;
  return me.played >= rows.length - 1;
}

/** Täglich: zu Beginn der Rückrunde einmal je Saison fragen. */
function kitPlanDaily(g: Game, today: string): void {
  const club = g.clubs[g.managedClubId];
  if (!club) return;
  const m = Number(today.slice(5, 7));
  if (m >= 4) return; // Planung ab Januar, Abgabe bis Ende März
  const next = nextSeasonOf(g.season);
  const st = humanDataPeek(g)?.kitLaunch;
  if (st?.plan?.season === next) return;
  if (!inSecondHalf(g)) return;
  const ov = getClubOverrideForClub(club);
  if (ov?.home || ov?.away) return;
  const year = yearOf(today);
  const lastWish = kitLaunchLog(g).filter((r) => r.clubId === club.id).slice(-1)[0]?.wish?.id;
  const wish = pickWish(club, next, year + 1, lastWish);
  state(g).plan = { season: next, wish };
  const fee = kitDesignFee(year);
  const maker = kitMaker(club, year);
  const msg = makeMessage({
    date: today, category: 'general', from: maker,
    subject: `Trikots für die Saison ${next}`,
    shortText: 'Die Rückrunde läuft, der Ausrüster plant schon die neuen Trikots. Gestaltest du sie selbst?',
    bodyText: `Die Rückrunde hat begonnen, und ${maker} plant schon die Trikots für die Saison ${next}. Vorgestellt werden sie Anfang Juli.\n\n`
      + '• Selbst gestalten: Du entwirfst die neuen Trikots selbst, unter Verein › Trikots. Abgabe ist bis Ende März; was du bis dahin nicht gestaltest, entwirft der Ausrüster ohne Aufpreis.\n'
      + `• Dem Ausrüster überlassen: ${maker} entwirft alle Trikots, für den Entwurf berechnet er ${fmtDM(fee)}.\n\n`
      + 'Wie gut die Trikots bei den Fans ankommen, entscheidet mit darüber, wie viele im Fanshop verkauft werden.',
    actionRequired: true,
  });
  msg.choices = [
    { id: 'selbst', label: 'Selbst gestalten', hint: 'Unter Verein › Trikots, Abgabe bis Ende März' },
    { id: 'ausruester', label: 'Dem Ausrüster überlassen', hint: `Entwurfsgebühr ${fmtDM(fee)}` },
  ];
  const answerBy = CalendarEngine.addDays(today, 10);
  msg.eventRef = { type: KIT_PLAN_TYPE, deadline: answerBy < kitDeadline(next) ? answerBy : kitDeadline(next), defaultChoice: 'ausruester', data: { season: next, fee } };
  pushMessage(personOf(g).messages, msg);
  const def = wishDef(wish)!;
  pushMessage(personOf(g).messages, makeMessage({
    date: today, category: 'general', from: 'Fanbeauftragter',
    subject: `Trikotwünsche der Fans: ${def.title}`,
    shortText: 'Die Fans haben Wünsche für die neuen Trikots.',
    bodyText: `${def.letter}

Wer die Trikots gestaltet, sollte das im Blick haben: Ein erfüllter Wunsch hebt die Zustimmung bei der Vorstellung im Juli und damit den Verkauf im Fanshop, ein übergangener Wunsch kostet Zustimmung.`,
  }));
}

/** Erinnerung am 21. März und Abgabe am 1. April (nur bei „Selbst gestalten“). */
function kitDeadlineDaily(g: Game, today: string): void {
  const md = today.slice(5);
  if (md !== '03-21' && md !== '04-01') return;
  const club = g.clubs[g.managedClubId];
  const st = humanDataPeek(g)?.kitLaunch;
  const plan = st?.plan;
  if (!club || !plan || plan.mode !== 'own' || plan.season !== nextSeasonOf(g.season)) return;
  const year = yearOf(today);
  const slots: KitSlot[] = year + 1 >= THIRD_FROM ? ['home', 'away', 'third'] : ['home', 'away'];
  const open = slots.filter((s) => !plan.own?.[s]).map((s) => SLOT_LABEL[s]);
  const maker = kitMaker(club, year);
  if (md === '03-21') {
    if (!open.length) return;
    pushMessage(personOf(g).messages, makeMessage({
      date: today, category: 'general', from: maker, subject: 'Trikotentwürfe: Abgabe in zehn Tagen',
      shortText: 'Bis Ende März müssen deine Trikotentwürfe vorliegen.',
      bodyText: `Bis zum 31. März brauchen wir deine Entwürfe für die Saison ${plan.season}, sonst entwerfen wir die fehlenden Trikots selbst.\n\nNoch offen: ${open.join(', ')}.\n\nDu gestaltest sie unter Verein › Trikots.`,
    }));
    return;
  }
  pushMessage(personOf(g).messages, makeMessage({
    date: today, category: 'general', from: maker, subject: `Trikotentwürfe ${plan.season} abgegeben`,
    shortText: open.length ? 'Die Abgabe ist vorbei, fehlende Trikots entwirft der Ausrüster.' : 'Deine Trikotentwürfe sind eingegangen.',
    bodyText: open.length === slots.length
      ? `Bis Ende März ist kein Entwurf eingegangen. ${maker} entwirft die Trikots für die Saison ${plan.season} selbst und stellt sie Anfang Juli vor.`
      : open.length
        ? `Deine Entwürfe sind eingegangen. Noch offen war: ${open.join(', ')} – diese Trikots entwirft ${maker} selbst. Vorgestellt wird Anfang Juli.`
        : `Alle deine Entwürfe sind eingegangen. ${maker} fertigt die Trikots und stellt sie Anfang Juli vor.`,
  }));
}

/** Grundfarben früherer Trikots eines Platzes (für „noch nie getragen“). */
function pastColors(g: Game, club: Club, slot: KitSlot): string[] {
  return kitLaunchLog(g).filter((r) => r.clubId === club.id).flatMap((r) => r.kits.filter((k) => k.slot === slot).map((k) => k.kit.primary));
}

/** Wunsch der Fans für die geplanten Trikots und wie weit der Entwurf ihn schon erfüllt (Gestaltungsfenster). */
export function planWishCheck(g: Game, kits: Partial<Record<KitSlot, Kit>>) {
  const plan = kitPlanOf(g);
  const club = g.clubs[g.managedClubId];
  if (!plan?.wish || !club) return undefined;
  const def = wishDef(plan.wish)!;
  return { def, check: checkWish(club, plan.wish, kits, Number(plan.season.slice(0, 4)), pastColors(g, club, def.slot)) };
}

CHOICE_HANDLERS[KIT_PLAN_TYPE] = (g, ref, choice) => {
  const st = state(g);
  const season = String(ref.data?.season ?? '');
  if (!st.plan || st.plan.season !== season) st.plan = { season };
  if (choice === 'selbst') {
    st.plan.mode = 'own';
    return { text: `Gestalte die Trikots ${season} unter Verein › Trikots. Abgabe ist bis Ende März, der Ausrüster fertigt sie zur Vorstellung im Juli.` };
  }
  st.plan.mode = 'maker';
  const fee = Number(ref.data?.fee ?? 0);
  return { text: 'Der Ausrüster entwirft die neuen Trikots und stellt sie Anfang Juli vor.', money: fee > 0 ? { amount: -fee, text: `Trikotentwurf ${season} durch den Ausrüster` } : undefined };
};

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
export function judgeKit(club: Club, slot: KitSlot, kit: Kit, prev: Kit | undefined, special: string | undefined, seed: string, extra?: { pro?: [number, string]; con?: [number, string] }): { score: number; text: string } {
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
  if (extra?.pro) pros.push(extra.pro);
  if (extra?.con) cons.push(extra.con);
  // Ausführung des Ausrüsters (Zufall, fest je Saison)
  const q = hash01(seed);
  if (q > 0.78) pros.push([8, 'Die saubere Verarbeitung wird gelobt']);
  else if (q < 0.18) cons.push([8, 'der Stoff wirkt billig']);
  const score = Math.max(5, Math.min(98, Math.round(58 + pros.reduce((a, [v]) => a + v, 0) - cons.reduce((a, [v]) => a + v, 0) + (q - 0.5) * 8)));
  pros.sort((a, b) => b[0] - a[0]); cons.sort((a, b) => b[0] - a[0]);
  // Gründe ohne Text (Fanwunsch, eigene Zeile bei der Enthüllung) zählen nur für den Wert
  const pro = pros.find(([, t]) => t)?.[1], con = cons.find(([, t]) => t)?.[1];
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
  const plan = planFor(g, g.season);
  const own = plan?.mode === 'own' ? plan.own ?? {} : {};
  const wish = plan?.wish && wishDef(plan.wish) && slots.includes(wishDef(plan.wish)!.slot) ? plan.wish : undefined;
  const wslot = wish ? wishDef(wish)!.slot : undefined;
  const past = wslot ? pastColors(g, club, wslot) : [];
  const designs = slots.map((slot) => {
    const mine = own[slot];
    if (mine) return { slot, kit: mine, special: undefined as string | undefined };
    if (wish && slot === wslot && makerHonours(club, wish, g.season)) return { slot, ...wishDesign(club, wish, year, g.season, past) };
    return { slot, ...designKit(club, slot, year, g.season) };
  });
  const wc = wish ? checkWish(club, wish, Object.fromEntries(designs.map((d) => [d.slot, d.kit])), year, past) : undefined;
  const level = wc?.level;
  const eff = wish && level !== undefined ? wishEffect(wish, level) : undefined;
  const kits: KitVerdict[] = designs.map((d) => {
    const v = judgeKit(club, d.slot, d.kit, prevOf(d.slot), d.special, `${club.id}|${g.season}|${d.slot}`, d.slot === wslot && eff ? { pro: eff.pro && [eff.pro[0], ''], con: eff.con && [eff.con[0], ''] } : undefined);
    const w = wish && wc && d.slot === wslot
      ? { title: wishDef(wish)!.title, level: wc.level, text: wishReaction(wish, wc.level, wc.parts.filter((x) => !x.ok).map((x) => x.label)) }
      : undefined;
    return { slot: d.slot, kit: d.kit, ...v, ...(w ? { wish: w } : {}) };
  });
  const isOwn = slots.some((slot) => own[slot]);
  const avg = kits.reduce((a, k) => a + k.score, 0) / kits.length;
  const mood = Math.max(-3, Math.min(3, Math.round((avg - 60) / 8) + (eff?.mood ?? 0)));
  const env = clubMgmt(g).environment;
  if (env) env.fanMood = Math.max(0, Math.min(100, env.fanMood + mood));
  club.kits = { home: kits[0].kit, away: kits[1].kit, ...(kits[2] ? { third: kits[2].kit } : {}) };
  const rec: KitLaunchRecord = { season: g.season, year, clubId: club.id, maker: kitMaker(club, year), kits, mood, ...(isOwn ? { own: true } : {}), ...(wish && level !== undefined ? { wish: { id: wish, level } } : {}) };
  const st = state(g);
  if (plan) delete st.plan;
  setKitAppeal(g, kits[0].score, avg);
  st.log.push(rec);
  if (st.log.length > 40) st.log.splice(0, st.log.length - 40);
  st.pending = g.season;
  pushMessage(personOf(g).messages, makeMessage({
    date: today, category: 'general', from: rec.maker,
    subject: `Neue Trikots ${g.season}`,
    shortText: 'Die neuen Trikots sind vorgestellt.',
    bodyText: `${rec.maker} hat die neuen Trikots für die Saison ${g.season} vorgestellt${isOwn ? ' – nach deinem Entwurf' : ''}.\n\n${kits.map((k) => `• ${SLOT_LABEL[k.slot]}: ${k.score} % Zustimmung. ${k.text}`).join('\n')}${wish && level !== undefined ? `\n\n${wishLine(wish, level)}` : ''}\n\nWie gut die Trikots ankommen, merkt auch der Fanshop: ${appealText(kits[0].score)}\n\nAlle Trikots findest du unter Verein › Trikots.`,
  }));
  return rec;
}

export const SLOT_LABEL: Record<KitSlot, string> = { home: 'Heimtrikot', away: 'Auswärtstrikot', third: 'Ausweichtrikot' };

/** Zugkraft der Trikots im Fanshop aus dem Fan-Urteil (Heimtrikot zählt doppelt): 50 % → ×1,0, 90 % → ×1,24, 20 % → ×0,82. */
export function kitAppealOf(home: number, avg: number): number {
  const s = (2 * home + avg) / 3;
  return Math.max(0.78, Math.min(1.3, Math.round((0.7 + s * 0.006) * 100) / 100));
}

function setKitAppeal(g: Game, home: number, avg: number): void {
  const shop = ensureMerchShop(g);
  if (shop) shop.kitAppeal = kitAppealOf(home, avg);
}

export function wishLine(id: KitWishId, level: 0 | 1 | 2): string {
  const t = wishDef(id)!.title;
  return `Wunsch der Fans: ${t} – ${level === 2 ? 'erfüllt' : level === 1 ? 'zum Teil erfüllt' : 'nicht erfüllt'}.`;
}

function appealText(home: number): string {
  if (home >= 75) return 'Das Heimtrikot dürfte sich sehr gut verkaufen.';
  if (home >= 58) return 'Das Heimtrikot dürfte sich ordentlich verkaufen.';
  if (home >= 45) return 'Beim Verkauf ist nicht viel zu erwarten, aber auch kein Einbruch.';
  return 'Das Heimtrikot dürfte im Fanshop liegen bleiben.';
}

/** Täglich: Anfang Juli (bis Ende August nachholen) einmal je Saison den neuen Satz vorstellen. */
export function kitLaunchDaily(g: Game, today: string): void {
  if (personOf(g).nationalOnly) return;
  if (!(g as any).simAutoManage) { kitPlanDaily(g, today); kitDeadlineDaily(g, today); }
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
