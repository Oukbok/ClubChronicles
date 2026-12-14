// =============================================================================
// Kalender › Planen (Wunsch Pascal 12/2026): acht planbare Termine in der rechten Spalte
// (views/office/calendar/PlanBoxes.tsx, Popups PlanModal.tsx + plans/*.tsx).
//   Freundschaftsspiel (Gegner mit Deal, Spielform)  · Trainingslager (geführter Planer, trainingCampGame.ts)
//   Teambuilding (Ziel, Sättigung: zwei Events je Halbjahr, ab dem dritten weniger Wirkung)
//   Benefizspiel (guter Zweck oder Verein in Not)    · Abschiedsspiel (verdiente Spieler mit angekündigtem Karriereende)
//   Jugendsichtungstag (1× im Jahr)                   · Sponsorentermin (1× pro Saison)   · Fanclubbesuche
// Hier: Auswahllisten, Bedingungen, Schätzungen und das Einplanen. Wirkung am Termin: game/calendarPlanFinish.ts.
// Neu dazu: Karriereende ankündigen (`retireAnnounceMonthly`) und Januar-Erinnerungen (`planRemindersMonthly`).
// =============================================================================
import { careerAge } from '../engine/ageCurve';
import { ACTIVITY_DEFS, type ActivityType, type PlannedActivity, activityId, addDaysUTC, daysInRange } from '../data/activities';
import { campPhoto } from '../data/campImages';
import { leagueName } from '../data/leagueNames';
import { pickPhoto, pressPhoto } from '../data/pressPhotos';
import { photoClubColors } from '../data/clubPhotos';
import { stadiumPhoto } from '../data/prematchImages';
import { clubTier, economyScale, yearOf } from '../engine/economy';
import { book, homeMatchForecast } from '../engine/finances';
import { hashStr, mulberry32 } from '../engine/leagues';
import { makeMessage, pushMessage } from '../engine/messages';
import type { Club, Player } from '../types';
import { fmtDM, fmtDay } from '../ui/format';
import { tripRemindersMonthly } from './clubTrips';
import { seasonOfDate } from './managerLog';
import { yearsAtClub } from './playerWishesGame';
import { type Game, homeCountryOf } from './state';
import { SPONSOR_SLOTS } from '../data/sponsorCatalog';
import { clubTierNow, freeSlots } from './sponsorGame';
import { isHumanClub } from './humanData';
import { clubMgmt } from './clubMgmt';
import { personOf } from './person';
import { tr } from '../i18n';

// -----------------------------------------------------------------------------
// Typen
// -----------------------------------------------------------------------------
export type TBGoal = 'zusammenhalt' | 'integrieren' | 'frust' | 'fuehrung' | 'feiern';
export type TBIdea = 'abend' | 'ausflug' | 'reise';
export type FriendlyDeal = 'gage' | 'split' | 'return' | 'pay';
export type FriendlyFormat = 'f90' | 'f2x60' | 'f3x30' | 'f90pen';
export type FarewellSplit = 'player' | 'half' | 'club';
export type FarewellOpp = 'mates' | 'select' | 'club';
export type SponsorKind = 'empfang' | 'golf' | 'gala';

/** Details einer Planung (an `PlannedActivity.plan`). Geldbeträge nominal. */
export interface PlanMeta {
  /** Gegner (Freundschafts-/Benefizspiel, Abschiedsspiel gegen einen Verein). */
  oppId?: string; deal?: FriendlyDeal; format?: FriendlyFormat; home?: boolean;
  /** Erwarteter Erlös (+) bzw. Kosten (−) am Termin; Planungskosten sind schon gebucht. */
  money?: number;
  goal?: TBGoal; idea?: TBIdea;
  /** Benefiz: Zweck (Name) oder Verein in Not. */
  cause?: string; forClubId?: string;
  /** Abschiedsspiel: Spieler, Erlös-Aufteilung, Gegner. */
  pid?: string; split?: FarewellSplit; opp?: FarewellOpp;
  /** Jugendsichtung: Einzugsgebiet 0–2, Jahrgänge, Aufwand 0–2. */
  area?: number; ages?: YouthAges; effort?: number;
  /** Sponsorentermin: Art; Spieler (auch Fanclubbesuche). */
  kind?: SponsorKind; pids?: string[];
  /** Sommertournee (data/clubTrips.ts `TOURS`), Weihnachtsfeier (Ort `xmasDefs`, Gäste). */
  tourId?: string; xmasId?: string; guests?: ('family' | 'sponsors')[];
}

/** Ergebnis-Fenster am Tag eines Termins (Teambuilding, Fanclubbesuche; views/office/calendar/PlanResultModal.tsx). */
export interface PlanResult {
  id: string; type: ActivityType; date: string;
  sub: string; title: string; photo: string | null;
  grade: string; gradeTone: Tone; text: string;
  kv: [string, string][];
  rowsTitle: string;
  rows: { pid?: string; name: string; sub: string; note?: string; delta: string; tone: Tone }[];
  quotesTitle?: string; quotes?: { text: string; who: string; tone: Tone }[];
  adviceTitle?: string; advice?: string; adviceWho?: string;
  /** Teambuilding: Events im Halbjahr (Monatskürzel), „voll“ am Ende. */
  sat?: string[];
  foot: string; footSub?: string;
}
export type Tone = 'pos' | 'neg' | '';

const MON3 = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];
export const monShort = (iso: string) => tr(MON3[Number(iso.slice(5, 7)) - 1]);
const mine = (g: Game): Club => g.clubs[g.managedClubId];
const scaleNow = (g: Game) => economyScale(yearOf(g.calendar.currentDate));
const rngOf = (key: string) => mulberry32(hashStr(key));
const squadOf = (g: Game) => mine(g).playerIds.map((id) => g.players[id]).filter((p): p is Player => !!p && !p.isYouth);
/** Eigene Termine eines Typs, die zählen (eingeplant oder gelaufen). */
export const plansOf = (g: Game, type: ActivityType) => (clubMgmt(g).activities ?? []).filter((a) => a.type === type);

/** Foto der Kachel bzw. des Popups je Art (Epoche des Spieljahres). */
export function planPhoto(g: Game, type: ActivityType): string | null {
  const y = yearOf(g.calendar.currentDate);
  switch (type) {
    case 'friendly': return stadiumPhoto('small', y);
    case 'teambuilding': return campPhoto('schwarzwald');
    case 'benefit': return pressPhoto(y, ['stadion'], 'plan-benefit', photoClubColors());
    case 'farewell': return pressPhoto(y, ['pokal'], 'plan-farewell', photoClubColors());
    case 'youthday': return pressPhoto(y, ['nachwuchs'], 'plan-youth', photoClubColors());
    case 'sponsorday': return pickPhoto('news', 'news', y, ['marketing'], 'plan-sponsor');
    case 'fanvisit': return pickPhoto('news', 'news', y, ['fan-relations'], 'plan-fans');
    case 'tour': return campPhoto(y < 1995 ? 'spanien' : 'asien');
    case 'xmas': return pickPhoto('news', 'news', y, ['fan-relations'], 'plan-xmas');
    default: return null;
  }
}

// -----------------------------------------------------------------------------
// Einplanen (Kosten sofort, Wirkung am letzten Tag)
// -----------------------------------------------------------------------------
/** Tage, die schon belegt sind (eigene Pflichtspiele, Planungen), mit Grund. */
export function busyDays(g: Game): Map<string, string> {
  const out = new Map<string, string>();
  for (const ev of g.calendar.events) if (ev.type === 'matchday' || ev.type === 'cup_matchday') out.set(ev.date, ev.type === 'matchday' ? 'Ligaspiel' : 'Pokalspiel');
  for (const a of clubMgmt(g).activities ?? []) for (const d of daysInRange(a.startDate, a.endDate)) if (!out.has(d)) out.set(d, ACTIVITY_DEFS[a.type].name);
  return out;
}

/** Plant einen Termin; Fehlertext oder null. `cost` (nominal) wird sofort gebucht. */
export function planEvent(g: Game, type: ActivityType, start: string, days: number, cost: number, plan: PlanMeta, label: string, blocked: (iso: string) => string | undefined): string | null {
  const club = mine(g);
  const today = g.calendar.currentDate;
  const end = addDaysUTC(start, days - 1);
  if (start <= today) return 'Der Termin muss in der Zukunft liegen.';
  const clash = daysInRange(start, end).find((d) => blocked(d));
  if (clash) return `Am ${fmtDay(clash)} ist schon etwas: ${blocked(clash)}.`;
  if (cost > 0 && club.finances.balance < cost) return 'Kontostand zu niedrig.';
  const def = ACTIVITY_DEFS[type];
  if (cost > 0) book(club.finances, today, -cost, 'other', `${def.name} (geplant)`, true);
  const act: PlannedActivity = { id: activityId(), type, startDate: start, endDate: end, label, cost, applied: false, plan };
  (clubMgmt(g).activities ??= []).push(act);
  pushMessage(personOf(g).messages, makeMessage({
    date: today, category: 'board', from: 'Trainerstab', subject: `${def.name} eingeplant`,
    shortText: `${label}: ${days > 1 ? `${fmtDay(start)} – ${fmtDay(end)}` : fmtDay(start)}.`,
    bodyText: `${label}\n\nTermin: ${days > 1 ? `${fmtDay(start)} – ${fmtDay(end)}` : fmtDay(start)}\n${cost > 0 ? `Kosten (sofort gebucht): ${fmtDM(cost)}\n` : ''}${plan.money ? `Erwartet am Termin: ${plan.money > 0 ? '+' : ''}${fmtDM(plan.money)}\n` : ''}`,
  }));
  return null;
}

// -----------------------------------------------------------------------------
// Freundschaftsspiel: Vereine, die gerade einen Gegner suchen, mit Deal
// -----------------------------------------------------------------------------
export interface FriendlyOffer { club: Club; league: string; deals: FriendlyDeal[]; fee: number; top: boolean; strength: number }
export const DEAL_LABEL: Record<FriendlyDeal, string> = { gage: 'Antrittsgeld für uns', split: 'Einnahmen 50 : 50', return: 'Rückspiel zusagen', pay: 'Wir zahlen Antrittsgeld' };
export const DEAL_TEXT: Record<FriendlyDeal, string> = {
  gage: 'Auswärts: Der Gastgeber zahlt uns ein Antrittsgeld.',
  split: 'Bei uns: Die Einnahmen werden geteilt.',
  return: 'Bei uns, ohne Gage: Dafür spielen wir nächste Saison dort.',
  pay: 'Bei uns: Wir zahlen die Gage, die Kasse bleibt bei uns.',
};
export const FORMAT_LABEL: Record<FriendlyFormat, string> = { f90: '2 × 45 Minuten', f2x60: '2 × 60 Min., zwei Teams', f3x30: '3 × 30 Min., durchgewechselt', f90pen: '90 Min. + Elfmeterschießen' };
export const FORMAT_TEXT: Record<FriendlyFormat, string> = {
  f90: 'Ein normales Spiel: Die erste Elf bekommt Fitness +5 und Form +4, die Bank etwas weniger.',
  f2x60: 'Zwei komplette Elfen spielen je eine Stunde: Jeder Profi bekommt Spielpraxis, Fitness +6 für alle, danach etwas müder.',
  f3x30: 'Drei Drittel mit immer neuen Spielern: Fitness +4 und Form +2 für alle, kaum Verletzungsrisiko.',
  f90pen: 'Ein normales Spiel mit Elfmeterschießen danach: Übung für den Pokal, die erste Elf geht mit etwas mehr Selbstvertrauen raus.',
};
/** Gage eines Vereins (nominal): steigt mit dem Ansehen. */
export const feeOf = (g: Game, rep: number) => Math.round((3000 + Math.max(0, rep - 50) ** 2 * 40) * scaleNow(g) / 500) * 500;
/** Eintritt bei einem Testspiel im Stadion von `host` (nominal, etwa die Hälfte eines Ligaspiels). */
export function friendlyGate(g: Game, host: Club, guest: Club, factor = 0.5): number {
  const f = homeMatchForecast(host, yearOf(g.calendar.currentDate), guest.reputation);
  return Math.round((f.tickets * factor) / 500) * 500;
}
/** Bis zu neun Vereine mit Deal (fest je Monat, damit die Liste beim Öffnen gleich bleibt). */
export function friendlyOffers(g: Game): FriendlyOffer[] {
  const me = mine(g);
  const r = rngOf(`friendly|${me.id}|${g.calendar.currentDate.slice(0, 7)}`);
  const cc = homeCountryOf(g);
  const pool = Object.values(g.clubs).filter((c) => c.id !== me.id && clubTier(c) <= 4)
    .map((c) => ({ c, w: r() * 30 - Math.abs(c.reputation - me.reputation) * 0.6 + (clubTier(c) === clubTier(me) ? 8 : 0) }))
    .sort((a, b) => b.w - a.w).slice(0, 9).map((x) => x.c);
  return pool.map((c) => {
    const d = c.reputation - me.reputation;
    const deals: FriendlyDeal[] = d >= 6 ? ['pay', 'return'] : d <= -6 ? ['gage', 'split'] : r() < 0.5 ? ['split', 'return'] : ['return', 'split'];
    return {
      club: c, league: leagueName(cc, clubTier(c)), deals, fee: feeOf(g, d >= 6 ? c.reputation : me.reputation),
      top: c.reputation >= 80, strength: Math.round(c.reputation),
    };
  }).sort((a, b) => b.strength - a.strength);
}
/** Erwarteter Erlös (+) bzw. Kosten (−) eines Testspiels mit Deal. */
export function friendlyMoney(g: Game, o: FriendlyOffer, deal: FriendlyDeal): { money: number; home: boolean } {
  const me = mine(g);
  if (deal === 'gage') return { money: o.fee, home: false };
  const gate = friendlyGate(g, me, o.club);
  if (deal === 'split') return { money: Math.round(gate / 2), home: true };
  if (deal === 'pay') return { money: gate - o.fee, home: true };
  return { money: gate, home: true };
}

// -----------------------------------------------------------------------------
// Teambuilding: Ziele, Ideen, Sättigung (zwei Events je Halbjahr)
// -----------------------------------------------------------------------------
export const TB_GOALS: { id: TBGoal; label: string; fx: string }[] = [
  { id: 'zusammenhalt', label: 'Zusammenhalt', fx: 'Teamgeist ++' },
  { id: 'integrieren', label: 'Neue integrieren', fx: 'Eingewöhnung ++' },
  { id: 'frust', label: 'Frust abbauen', fx: 'Moral ++' },
  { id: 'fuehrung', label: 'Führungsspieler stärken', fx: 'Hierarchie +' },
  { id: 'feiern', label: 'Feiern', fx: 'Zufriedenheit +' },
];
/** Anlass je Ziel in Worten (aus dem Kader). */
export function goalReason(g: Game, goal: TBGoal): string {
  const sq = squadOf(g);
  const today = g.calendar.currentDate;
  if (goal === 'integrieren') { const n = sq.filter((p) => yearsAtClub(p, today) < 0.6).length; return n ? `${n} Neuzugänge seit dem Sommer` : 'Kaum Neue im Kader'; }
  if (goal === 'frust') { const n = winlessRun(g); return n >= 2 ? `${n} Spiele ohne Sieg` : 'Die Stimmung ist ordentlich'; }
  if (goal === 'fuehrung') return 'Kapitän und Mannschaftsrat einbinden';
  if (goal === 'feiern') return Number(today.slice(5, 7)) === 12 || Number(today.slice(5, 7)) <= 1 ? 'Hinrunde, Familien eingeladen' : 'Ein Abend nur für die Mannschaft';
  return 'Grüppchen in der Kabine aufbrechen';
}
function winlessRun(g: Game): number {
  const me = g.managedClubId;
  const played = g.fixtures.filter((m) => m.result && (m.homeClubId === me || m.awayClubId === me)).sort((a, b) => b.date.localeCompare(a.date));
  let n = 0;
  for (const m of played) {
    const own = m.homeClubId === me ? m.result!.homeGoals : m.result!.awayGoals;
    const opp = m.homeClubId === me ? m.result!.awayGoals : m.result!.homeGoals;
    if (own > opp) break;
    n++;
  }
  return n;
}
export interface TBIdeaDef { id: TBIdea; label: string; days: number; costBase: number; risk?: boolean }
export function tbIdeas(year: number): TBIdeaDef[] {
  return [
    { id: 'abend', label: year < 1990 ? 'Kegelabend im Vereinsheim' : year < 2005 ? 'Grillabend' : 'Mannschaftsabend im Restaurant', days: 1, costBase: 1500 },
    { id: 'ausflug', label: year < 1990 ? 'Wanderung mit Hüttenabend' : year < 2005 ? 'Kartbahn und Abendessen' : 'Hochseilgarten', days: 1, costBase: 4000 },
    { id: 'reise', label: year < 1990 ? 'Zwei Tage Skihütte' : year < 2005 ? 'Kurztrip ans Meer' : 'Städtereise', days: 2, costBase: 11000, risk: year < 1990 },
  ];
}
/** Halbjahr eines Datums („1985-2“ = Juli–Dezember). */
export const halfOf = (iso: string) => `${iso.slice(0, 4)}-${Number(iso.slice(5, 7)) <= 6 ? 1 : 2}`;
/** Erster Tag des nächsten Halbjahres. */
export const nextHalfStart = (iso: string) => (Number(iso.slice(5, 7)) <= 6 ? `${iso.slice(0, 4)}-07-01` : `${Number(iso.slice(0, 4)) + 1}-01-01`);
/** Wirkungsanteil des n-ten Events im Halbjahr (1-basiert): zwei voll, das dritte etwa halb, danach kaum. */
export const tbFactor = (n: number) => (n <= 2 ? 1 : n === 3 ? 0.55 : 0.25);
/** Teambuildings im Halbjahr von `date` vor diesem Tag (bzw. alle mit `all`). */
export function tbInHalf(g: Game, date: string, all = false): PlannedActivity[] {
  const h = halfOf(date);
  return plansOf(g, 'teambuilding').filter((a) => halfOf(a.startDate) === h && (all || a.startDate < date)).sort((a, b) => a.startDate.localeCompare(b.startDate));
}

// -----------------------------------------------------------------------------
// Benefizspiel: guter Zweck oder Verein in Not
// -----------------------------------------------------------------------------
export interface Cause { id: string; name: string; text: string; fx: string; icon: 'medCross' | 'weather' | 'staff' | 'home' }
export function benefitCauses(g: Game): Cause[] {
  const city = mine(g).city ?? 'der Stadt';
  const y = yearOf(g.calendar.currentDate);
  const r = rngOf(`causes|${g.season}`);
  const all: Cause[] = [
    { id: 'klinik', name: `Kinderklinik ${city}`, text: 'Neue Station für schwer kranke Kinder', fx: 'Ansehen ++ · Presse +', icon: 'medCross' },
    { id: 'flut', name: 'Hochwasserhilfe', text: 'Familien nach der Flut im Umland', fx: 'Fans ++ in der Region', icon: 'weather' },
    { id: 'sport', name: 'Behindertensportverband', text: y < 1990 ? 'Rollstuhlsport, neue Ausrüstung' : 'Inklusive Sportgruppen, Ausrüstung', fx: 'Ansehen +', icon: 'staff' },
    { id: 'obdach', name: `Obdachlosenhilfe ${city}`, text: 'Ein warmer Platz für den Winter', fx: 'Fans + · Ansehen +', icon: 'home' },
  ];
  const skip = Math.floor(r() * all.length);
  return all.filter((_, i) => i !== skip);
}
export interface NeedyClub { club: Club; league: string; debt: number; note: string }
/** Vereine in finanzieller Not (eigenes Land, Konto im Minus), schlimmste zuerst. */
export function needyClubs(g: Game): NeedyClub[] {
  const cc = homeCountryOf(g);
  return Object.values(g.clubs).filter((c) => !isHumanClub(g, c.id) && c.finances.balance < 0 && clubTier(c) <= 4)
    .sort((a, b) => a.finances.balance - b.finances.balance).slice(0, 3)
    .map((c) => ({ club: c, league: leagueName(cc, clubTier(c)), debt: -c.finances.balance, note: c.pointDeduction?.season === g.season ? 'Punktabzug, Lizenz in Gefahr' : 'Kasse leer, Lizenz in Gefahr' }));
}
/** Benefizspiel diese Saison schon (geplant oder gespielt)? */
export const benefitThisSeason = (g: Game) => plansOf(g, 'benefit').find((a) => seasonOfDate(a.startDate) === g.season);
/** Partner für das Benefizspiel: drei Vereine ähnlicher Größe, die auf die Gage verzichten. */
export function benefitPartners(g: Game): Club[] {
  const me = mine(g);
  const r = rngOf(`benefitp|${g.season}`);
  return Object.values(g.clubs).filter((c) => c.id !== me.id && clubTier(c) <= 2)
    .map((c) => ({ c, w: r() * 20 - Math.abs(c.reputation - me.reputation) })).sort((a, b) => b.w - a.w).slice(0, 3).map((x) => x.c);
}
/** Erwarteter Erlös eines Benefizspiels (nominal, Heimspiel bei uns) und eigene Kosten. */
export function benefitMoney(g: Game, opp: Club): { gate: number; cost: number } {
  const gate = friendlyGate(g, mine(g), opp, 0.75);
  return { gate, cost: Math.round(gate * 0.08 / 500) * 500 };
}

// -----------------------------------------------------------------------------
// Abschiedsspiel: verdiente Spieler, Bedingungen, Karriereende ankündigen
// -----------------------------------------------------------------------------
export const FAREWELL_APPS = 200;
export const FAREWELL_YEARS = 5;
export const FAREWELL_MONTHS = 6;
export interface FarewellCand { p: Player; apps: number; goals: number; years: number; monthsLeft: number; announced: boolean; done: boolean; ok: boolean; missing: string[] }
/** Spiele und Tore für den eigenen Verein (Saisons im Verlauf + laufende Saison). */
export function clubRecord(g: Game, p: Player): { apps: number; goals: number } {
  let apps = p.seasonStats.appearances, goals = p.seasonStats.goals;
  for (const s of p.history?.stations ?? []) if (s.clubId === g.managedClubId && s.season !== g.season) { apps += s.appearances; goals += s.goals; }
  return { apps, goals };
}
const monthsUntil = (from: string, to: string) => Math.max(0, Math.round((Date.parse(to + 'T00:00:00Z') - Date.parse(from + 'T00:00:00Z')) / (30.44 * 86400000)));
export function farewellCands(g: Game): FarewellCand[] {
  const today = g.calendar.currentDate;
  const done = new Set(plansOf(g, 'farewell').map((a) => a.plan?.pid));
  return squadOf(g).map((p) => {
    const { apps, goals } = clubRecord(g, p);
    const years = Math.floor(yearsAtClub(p, today));
    const monthsLeft = monthsUntil(today, p.contract.expiryDate);
    const announced = !!p.retireAnnounced;
    const missing = [
      apps < FAREWELL_APPS ? `${apps} von ${FAREWELL_APPS} Spielen` : '',
      years < FAREWELL_YEARS ? `${years} von ${FAREWELL_YEARS} Jahren im Verein` : '',
      monthsLeft > FAREWELL_MONTHS ? `Vertrag noch ${monthsLeft} Monate` : '',
      !announced ? 'Karriereende noch nicht angekündigt' : '',
    ].filter(Boolean);
    const isDone = done.has(p.id);
    return { p, apps, goals, years, monthsLeft, announced, done: isDone, ok: !missing.length && !isDone, missing };
  }).sort((a, b) => a.missing.length - b.missing.length || b.apps - a.apps);
}
/** Erwarteter Erlös (nominal) eines Abschiedsspiels: ausverkauftes Haus. */
export function farewellGate(g: Game, opp: FarewellOpp): number {
  const me = mine(g);
  const f = homeMatchForecast(me, yearOf(g.calendar.currentDate), me.reputation + 10);
  const full = f.attendance > 0 ? f.tickets * Math.max(1, me.stadium.capacity / f.attendance) : f.tickets;
  return Math.round(full * (opp === 'select' ? 1 : opp === 'club' ? 0.95 : 0.9) / 1000) * 1000;
}

/** Monatlich (1.) Oktober bis April: ältere Spieler mit auslaufendem Vertrag kündigen ihr Karriereende an. */
export function retireAnnounceMonthly(g: Game, today: string): void {
  const club = mine(g);
  if (!club) return;
  const mo = Number(today.slice(5, 7));
  const endYear = mo >= 7 ? Number(today.slice(0, 4)) + 1 : Number(today.slice(0, 4));
  const seasonEnd = `${endYear}-06-30`;
  for (const p of squadOf(g)) {
    // Verlängert: Ankündigung zurückgenommen.
    if (p.retireAnnounced && p.contract.expiryDate > seasonEnd) { delete p.retireAnnounced; continue; }
    if (p.retireAnnounced || (mo > 4 && mo < 10) || p.contract.expiryDate > seasonEnd || p.contract.preContractClubId) continue;
    const age = careerAge(p.age, p.naturalPosition); // Torhüter hören später auf
    if (age < 31) continue;
    const base = age >= 35 ? 0.55 : age >= 33 ? (p.overall < 70 ? 0.3 : 0.14) : (p.overall < 60 ? 0.1 : 0.025);
    if (rngOf(`retire|${p.id}|${today}`)() >= base) continue;
    p.retireAnnounced = today;
    const { apps } = clubRecord(g, p);
    const merit = apps >= FAREWELL_APPS && yearsAtClub(p, today) >= FAREWELL_YEARS;
    pushMessage(personOf(g).messages, makeMessage({
      date: today, category: 'contract', from: 'Sportdirektor', relatedId: p.id,
      subject: `${p.fullName} hört im Sommer auf`,
      shortText: `${p.fullName} (${p.age}) kündigt sein Karriereende zum Saisonende an.`,
      bodyText: `${p.fullName} hat uns heute gesagt, dass er seine Karriere zum Ende der Saison beendet. Sein Vertrag läuft am ${fmtDay(p.contract.expiryDate)} aus.`
        + (merit ? `\n\nNach ${apps} Spielen für den Verein hat er sich ein Abschiedsspiel verdient: Kalender › Planen › Abschiedsspiel.` : '')
        + '\n\nWer ihn doch noch verlängert, stimmt ihn vielleicht um.',
    }));
  }
}

// -----------------------------------------------------------------------------
// Jugendsichtungstag (1× im Jahr) und Sponsorentermin (1× pro Saison)
// -----------------------------------------------------------------------------
export type YouthAges = 'u13' | 'u15' | 'u17' | 'alle';
export const YOUTH_AREAS = ['Stadt', 'Umland bis 50 km', 'ganze Region'];
export const YOUTH_EFFORT: { label: string; costBase: number }[] = [
  { label: 'Klein: zwei Jugendtrainer', costBase: 2000 }, { label: 'Mittel: dazu die Scouts', costBase: 5000 }, { label: 'Groß: Profis schauen zu', costBase: 9000 },
];
/** Jugendsichtung im Kalenderjahr von `date` (geplant oder gelaufen). */
export const youthDayInYear = (g: Game, year: string) => plansOf(g, 'youthday').find((a) => a.startDate.slice(0, 4) === year);
/** Erwartete Teilnehmer und Chance in Worten. */
export function youthDayOutlook(g: Game, area: number, effort: number, ages: YouthAges): { people: number; chance: string; n: [number, number] } {
  const acad = mine(g).infrastructure.youthAcademy ?? 1;
  const people = Math.round((50 + area * 55 + effort * 20 + acad * 6) * (ages === 'alle' ? 1 : 0.55) / 5) * 5;
  const lo = area + effort >= 3 ? 1 : 0, hi = 1 + Math.min(2, Math.floor((area + effort + (acad >= 4 ? 1 : 0)) / 2));
  return { people, n: [lo, hi], chance: hi >= 3 ? 'gut · bis zu 3 Spieler für die Jugend' : hi === 2 ? 'ordentlich · 1–2 Spieler' : 'gering · vielleicht 1 Spieler' };
}

/** `reg`/`nat`: Zuwachs der Bekanntheit (club.brand) durch den Termin (calendarPlanFinish.ts `sponsorDay`). */
export const SPONSOR_KINDS: { id: SponsorKind; label: string; short: string; text: string; costBase: number; offers: number; boost: number; reg: number; nat: number; tired?: boolean }[] = [
  { id: 'empfang', label: 'Empfang im Stadion', short: 'Empfang', text: 'Pflege der Bestehenden', costBase: 3000, offers: 1, boost: 0.03, reg: 1, nat: 0 },
  { id: 'golf', label: 'Golfturnier', short: 'Golf', text: 'lockt neue, große Firmen', costBase: 9000, offers: 3, boost: 0.06, reg: 1, nat: 1 },
  { id: 'gala', label: 'Gala-Abend mit Mannschaft', short: 'Gala', text: 'Interesse +++, Spieler müde', costBase: 18000, offers: 4, boost: 0.1, reg: 2, nat: 1, tired: true },
];
/** Generelles Interesse der Firmen am Verein (Sponsorentermin, Box „Was ein Termin bringt“): Bekanntheit, freie Flächen, offene Angebote. */
export function sponsorInterest(g: Game): { regional: number; national: number; free: string[]; open: number } {
  const club = mine(g);
  const b = club.brand;
  const year = Number(g.calendar.currentDate.slice(0, 4));
  const tier = clubTierNow(g, club);
  const free = SPONSOR_SLOTS.filter((d) => freeSlots(club, d.id, year, tier) > 0).map((d) => d.short);
  const open = (club.commerce?.dealOffers ?? []).filter((o) => !o.renewal && o.until >= g.calendar.currentDate).length;
  return { regional: Math.round(b?.regional ?? 0), national: Math.round(b?.national ?? 0), free, open };
}
export const sponsorDayInSeason = (g: Game) => plansOf(g, 'sponsorday').find((a) => seasonOfDate(a.startDate) === g.season);
export interface SponsorVoice { slot: string; partner: string; score: number; mood: string; text: string }
/** Was die bestehenden Sponsoren sagen (aus Tabelle, Zuschauern und Vertrag). */
export function sponsorVoices(g: Game): SponsorVoice[] {
  const club = mine(g);
  const deals = club.commerce?.deals ?? [];
  const rows = g.table?.rows ?? [];
  const pos = rows.findIndex((r) => r.clubId === club.id) + 1;
  const n = rows.length || 18;
  const placeScore = pos ? 1 - (pos - 1) / Math.max(1, n - 1) : 0.5;
  const fan = clubMgmt(g).environment?.fanMood ?? 55;
  const SLOT: Record<string, string> = { brust: 'Trikot', ausruester: 'Ausrüster', banden: 'Bande', regional: 'Regional', premium: 'Premium', copartner: 'Co-Partner', trainingswear: 'Trainingsanzug', jugend: 'Nachwuchs', digital: 'Digital', wetten: 'Wetten', aermel: 'Ärmel', krypto: 'Krypto' };
  return deals.slice(0, 4).map((d) => {
    const r = rngOf(`voice|${d.id}|${g.calendar.currentDate.slice(0, 7)}`);
    const weight = d.slot === 'banden' || d.slot === 'regional' ? 'fans' : d.slot === 'ausruester' ? 'merch' : 'place';
    const score = Math.round(Math.max(5, Math.min(98, (weight === 'fans' ? fan : weight === 'merch' ? 50 + placeScore * 30 : placeScore * 80 + 15) + (r() - 0.5) * 24)));
    const mood = score >= 80 ? 'begeistert' : score >= 60 ? 'zufrieden' : score >= 40 ? 'abwartend' : 'unruhig';
    const text = weight === 'fans'
      ? (score >= 60 ? '„Die Ränge sind voll, unsere Werbung wird gesehen. So kann es weitergehen.“' : '„Halbleere Ränge. Wir erwarten mehr Zuschauer, sonst reden wir bei der Verlängerung neu.“')
      : weight === 'merch'
        ? (score >= 70 ? '„Die Trikots verkaufen sich sehr gut. Wir würden gern verlängern.“' : '„Der Absatz ist mäßig. Ein Pokalabend würde helfen.“')
        : (score >= 70 ? `„Platz ${pos || '–'} – genau dafür sind wir eingestiegen. Mehr Fernsehen wäre schön.“` : score >= 45 ? '„Ordentlich, aber wir hatten uns mehr erhofft.“' : '„Mit dem Tabellenplatz wird unser Name nicht gern gesehen.“');
    return { slot: SLOT[d.slot] ?? d.slot, partner: d.partner, score, mood, text };
  });
}

// -----------------------------------------------------------------------------
// Fanclubbesuche
// -----------------------------------------------------------------------------
/** Spieler, die die Fans sehen wollen: die Stärksten und die Dienstältesten. */
export function fanVisitCands(g: Game): Player[] {
  const today = g.calendar.currentDate;
  return squadOf(g).filter((p) => !p.injury).sort((a, b) => (b.overall + yearsAtClub(b, today) * 1.5) - (a.overall + yearsAtClub(a, today) * 1.5)).slice(0, 8);
}
export const lastFanVisit = (g: Game) => plansOf(g, 'fanvisit').filter((a) => a.applied).sort((a, b) => b.startDate.localeCompare(a.startDate))[0];

// -----------------------------------------------------------------------------
// Januar-Erinnerungen (Jugendsichtung im Jahr, Sponsorentermin in der Saison)
// -----------------------------------------------------------------------------
export function planRemindersMonthly(g: Game, today: string): void {
  tripRemindersMonthly(g, today); // Sommertournee (Juli), Weihnachtsfeier (November) – game/clubTrips.ts
  if ((g as { simAutoManage?: boolean }).simAutoManage || today.slice(5, 7) !== '01') return;
  if (!youthDayInYear(g, today.slice(0, 4))) {
    pushMessage(personOf(g).messages, makeMessage({
      date: today, category: 'training', from: 'Leiter Jugendakademie', subject: 'Jugendsichtungstag noch nicht geplant',
      shortText: `Für ${today.slice(0, 4)} steht noch kein Sichtungstag im Kalender.`,
      bodyText: `Einmal im Jahr laden wir die Talente der Region ein. Für ${today.slice(0, 4)} ist noch nichts geplant. Am besten ein Wochenende ohne Spiel: Kalender › Planen › Jugendsichtungstag.`,
    }));
  }
  if (!sponsorDayInSeason(g)) {
    pushMessage(personOf(g).messages, makeMessage({
      date: today, category: 'board', from: 'Kaufmännischer Leiter', subject: 'Sponsorentermin noch offen',
      shortText: `In der Saison ${g.season} gab es noch keinen Sponsorentermin.`,
      bodyText: 'Unsere Partner möchten einmal pro Saison eingeladen werden, und neue Firmen lernen uns dabei kennen. Bitte plane einen Termin: Kalender › Planen › Sponsorentermin.',
    }));
  }
}

/** Kosten (nominal) aus einem 1975-Basisbetrag. */
export const nominal = (g: Game, base: number) => Math.round(base * scaleNow(g) / 100) * 100;
