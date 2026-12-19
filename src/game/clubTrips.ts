// =============================================================================
// SOMMERTOURNEE UND WEIHNACHTSFEIER (Wunsch Pascal 8.12.2026)
// -----------------------------------------------------------------------------
// Zwei planbare Termine im Kalender (Kalender › Planen, Kacheln „Sommertournee“ und
// „Weihnachtsfeier“), je einmal pro Saison:
//  • Sommertournee in der Vorbereitung (Sommerfenster `summerWindow`): Einladungen je Epoche
//    und Ruf – von der Provinztour bei Amateurvereinen bis zur Asien-Tour. Antrittsgeld als
//    Anteil am Umsatz, dazu Risiken: Verletzungen (Holperplatz, Hitze, starke Gegner),
//    Reisemüdigkeit, Zwischenfälle (Veranstalter zahlt nicht alles, Hitze, Spiel fällt aus,
//    Kritik der Fans an der Kommerzreise, Ausrutscher eines Spielers) und Chancen
//    (ausverkauft, Turniersieg, Marke im Ausland, Zusammenhalt).
//  • Weihnachtsfeier im Dezember (1.–23.12.): Ort je Epoche, Gäste (Familien, Sponsoren),
//    Feier mit den Fans mit Erlös. Stimmung und Zusammenhalt steigen; je wilder die Feier,
//    desto größer die Gefahr eines Ausrutschers, der in die Zeitung kommt (Entscheidung im
//    Postfach: Geldstrafe, Gespräch, Suspendierung).
// Stammdaten: data/clubTrips.ts. Ergebnis-Fenster wie Teambuilding (PlanResultModal.tsx).
// Verlauf je Manager gebündelt (Projektregel): `humanData(g).trips`.
// =============================================================================
import { type PlannedActivity, addDaysUTC } from '../data/activities';
import { campPhoto } from '../data/campImages';
import { TOURS, type TourDef, type XmasDef, type XmasGuest, scandalText, xmasDefs } from '../data/clubTrips';
import { stadiumPhoto } from '../data/prematchImages';
import { pickPhoto, pressPhoto } from '../data/pressPhotos';
import { photoClubColors } from '../data/clubPhotos';
import { CalendarEngine } from '../engine/calendar';
import { ensureBrand } from '../engine/clubBrand';
import { lastRevenue } from '../engine/clubEconomy';
import { economyScale, yearOf } from '../engine/economy';
import { book } from '../engine/finances';
import { recordInjury } from '../engine/history';
import { rollInjury } from '../engine/injuries';
import { hashStr, mulberry32 } from '../engine/leagues';
import { makeMessage, pushMessage } from '../engine/messages';
import { personaOf } from '../engine/persona';
import type { Club, Player } from '../types';
import { fmtDM, fmtDay } from '../ui/format';
import type { PlanMeta, PlanResult, Tone } from './calendarPlans';
import { addBoost, logRoom, roomOf } from './dressingRoomGame';
import { CHOICE_HANDLERS } from './choiceHandlers';
import { humanData } from './humanData';
import { seasonOfDate } from './managerLog';
import { moraleJolt } from './moraleJolt';
import { yearsAtClub } from './playerWishesGame';
import { type Game, homeCountryOf } from './state';
import { summerWindow } from './winterShared';
import { clubMgmt } from './clubMgmt';
import { personOf } from './person';

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const mine = (g: Game): Club => g.clubs[g.managedClubId];
const squadOf = (g: Game, c: Club) => c.playerIds.map((id) => g.players[id]).filter((p): p is Player => !!p && !p.isYouth);
const sign = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0');
const toneOf = (n: number): Tone => (n > 0 ? 'pos' : n < 0 ? 'neg' : '');
const round = (n: number) => (n >= 100_000 ? Math.round(n / 5000) * 5000 : Math.round(n / 500) * 500);
const y0 = (g: Game) => Number(g.season.slice(0, 4));

/** Verlauf je Manager (Projektregel: Daten des Menschen gebündelt). */
export interface TripLog { season: string; kind: 'tour' | 'xmas'; id: string; label: string; money: number; note?: string }
function logTrip(g: Game, e: TripLog): void {
  const h = humanData(g);
  const list = (h.trips ??= []);
  list.push(e);
  if (list.length > 60) list.splice(0, list.length - 60);
}
export const lastTrip = (g: Game, kind: 'tour' | 'xmas'): TripLog | undefined => [...(humanData(g).trips ?? [])].reverse().find((t) => t.kind === kind);

// -----------------------------------------------------------------------------
// Sommertournee
// -----------------------------------------------------------------------------
export interface TourOffer {
  def: TourDef; name: string; where: string; fee: number;
  days: number; games: number;
  /** Stufen 0 gering, 1 mittel, 2 hoch. */
  injRisk: 0 | 1 | 2; tired: 0 | 1 | 2;
  fansHome: number; intl: number;
}
export const LEVEL = ['gering', 'mittel', 'hoch'] as const;

/** Zugkraft des Vereins für Veranstalter (Ruf 50 → 0,5 … Ruf 86 → 1,4). */
const appeal = (rep: number) => clamp(0.5 + (rep - 50) / 40, 0.5, 1.4);

/** Einladungen dieser Saison (fest je Saison, damit Anzeige und Buchung übereinstimmen). */
export function tourOffers(g: Game): TourOffer[] {
  const club = mine(g);
  if (!club) return [];
  const year = y0(g);
  const rep = club.reputation ?? 50;
  const cc = homeCountryOf(g);
  const rev = lastRevenue(club, year);
  return TOURS.filter((t) => t.from <= year && (t.to == null || year <= t.to) && rep >= t.minRep && !t.notFrom?.includes(cc)).map((t) => {
    const r = mulberry32(hashStr(`tour|${club.id}|${g.season}|${t.id}`));
    // Vermarktungs-Touren ab 2010: Veranstalter und Sponsoren zahlen ein Vielfaches ([T4]: ≈ 10 Mio. € für 12 Tage Asien 2017).
    const boom = year >= 2010 && t.brand[2] >= 4 ? 1.8 : 1;
    const fee = round(rev * t.share * boom * appeal(rep) * (0.85 + r() * 0.3));
    const injScore = t.inj * t.games;
    const tiredScore = t.jet * 12 + t.heat * 5;
    return {
      def: t, name: t.name(year), where: t.where(year), fee, days: t.days, games: t.games,
      injRisk: injScore < 3 ? 0 : injScore < 4.6 ? 1 : 2,
      tired: tiredScore < 4 ? 0 : tiredScore < 9 ? 1 : 2,
      fansHome: t.fans(year), intl: t.brand[2],
    };
  });
}

/** Zeitraum für die Tournee: Sommerfenster der laufenden Saison. */
export const tourWindow = (g: Game) => summerWindow(g);
export const tourInSeason = (g: Game) => (clubMgmt(g).activities ?? []).find((a) => a.type === 'tour' && seasonOfDate(a.startDate) === g.season);
/** Noch planbar? (frühester Start morgen, Ende vor Fensterschluss). */
export function tourOpen(g: Game, days = 4): boolean {
  const w = tourWindow(g);
  const first = addDaysUTC(g.calendar.currentDate, 1);
  return addDaysUTC(first > w.from ? first : w.from, days - 1) <= w.to;
}
export function tourPhoto(def: TourDef, year: number): string | null {
  return def.photo === 'stadium' ? stadiumPhoto('small', year) : campPhoto(def.photo);
}

// -----------------------------------------------------------------------------
// Weihnachtsfeier
// -----------------------------------------------------------------------------
export const xmasWindow = (g: Game) => ({ from: `${y0(g)}-12-01`, to: `${y0(g)}-12-23` });
export const xmasInSeason = (g: Game) => (clubMgmt(g).activities ?? []).find((a) => a.type === 'xmas' && seasonOfDate(a.startDate) === g.season);
export const xmasOpen = (g: Game) => g.calendar.currentDate < xmasWindow(g).to;
export const SPONSOR_GUEST_BASE = 4000;
export const nominalBase = (g: Game, base: number) => Math.round(base * economyScale(yearOf(g.calendar.currentDate)) / 100) * 100;
export function xmasCost(g: Game, d: XmasDef, guests: XmasGuest[]): number {
  return nominalBase(g, d.costBase) + (guests.includes('sponsors') ? nominalBase(g, SPONSOR_GUEST_BASE) : 0) + (guests.includes('family') && !d.family ? nominalBase(g, d.costBase * 0.25) : 0);
}
/** Erlös der Feier mit den Fans (Karten, Glühwein, Verlosung). */
export function xmasGate(g: Game, d: XmasDef): number {
  const club = mine(g);
  return d.gate ? round(lastRevenue(club, y0(g)) * d.gate * appeal(club.reputation ?? 50)) : 0;
}
/** Gefahr eines Ausrutschers: Ort × Gäste × Professionalität der Mannschaft. */
export function xmasRisk(g: Game, d: XmasDef, guests: XmasGuest[]): number {
  const sq = squadOf(g, mine(g));
  const prof = sq.length ? sq.reduce((s, p) => s + (p.development.professionalism ?? 50), 0) / sq.length : 50;
  const fam = d.family || guests.includes('family') ? 0.5 : 1;
  const spon = guests.includes('sponsors') ? 0.85 : 1;
  return clamp(d.risk * fam * spon * (1 + (55 - prof) / 60), 0.01, 0.5);
}
export const riskLevel = (p: number): 0 | 1 | 2 => (p < 0.06 ? 0 : p < 0.14 ? 1 : 2);
export function xmasPhoto(g: Game, id?: string): string | null {
  const y = yearOf(g.calendar.currentDate);
  return id === 'fans' ? pressPhoto(y, ['fans'], 'plan-xmas-fans', photoClubColors()) : pickPhoto('news', 'news', y, ['fan-relations'], 'plan-xmas');
}

// -----------------------------------------------------------------------------
// Ausrutscher (Reise oder Feier): Entscheidung im Postfach
// -----------------------------------------------------------------------------
const TYPE_SCANDAL = 'trip_scandal';
function pickCulprit(g: Game, ps: Player[], r: () => number): Player | undefined {
  const w = ps.map((p) => Math.max(1, 100 - (p.development.professionalism ?? 50)) * (p.age < 26 ? 1.6 : 1) * (0.6 + personaOf(p).rampenlicht / 100));
  const total = w.reduce((s, x) => s + x, 0);
  let roll = r() * total;
  for (let i = 0; i < ps.length; i++) { roll -= w[i]; if (roll <= 0) return ps[i]; }
  return ps[0];
}
function postScandal(g: Game, p: Player, today: string, trip: boolean, sponsors: boolean): string {
  const y = yearOf(today);
  const s = scandalText(y, p.lastName, trip);
  const club = mine(g);
  if (clubMgmt(g).environment) clubMgmt(g).environment.fanMood = clamp(clubMgmt(g).environment.fanMood - 2, 0, 100);
  club.boardConfidence = clamp((club.boardConfidence ?? 60) - (sponsors ? 3 : 1), 0, 100);
  const m = makeMessage({
    date: today, category: 'media', from: s.source === 'Lokalzeitung' || s.source === 'Boulevardzeitung' ? s.source : 'Pressestelle', subject: s.head,
    shortText: `${p.fullName}: Wie reagierst du?`,
    bodyText: `${s.body}${sponsors ? '\n\nUnsere Sponsoren waren dabei und sind wenig begeistert.' : ''}\n\nDie Mannschaft wartet ab, wie du reagierst.`,
    actionRequired: true, relatedId: p.id,
  });
  m.choices = [
    { id: 'strafe', label: 'Geldstrafe', hint: 'klare Linie, er ist sauer' },
    { id: 'gespraech', label: 'Gespräch unter vier Augen', hint: 'er dankt es dir, die Kabine sieht Nachsicht' },
    { id: 'suspendieren', label: 'Eine Woche suspendieren', hint: 'hart, der Vorstand ist zufrieden' },
  ];
  m.eventRef = { type: TYPE_SCANDAL, playerId: p.id, deadline: CalendarEngine.addDays(today, 7), defaultChoice: 'strafe' };
  pushMessage(personOf(g).messages, m);
  return s.head;
}
CHOICE_HANDLERS[TYPE_SCANDAL] = (g, ref, choice) => {
  const p = ref.playerId ? g.players[ref.playerId] : undefined;
  const club = mine(g);
  const today = g.calendar.currentDate;
  if (!p || p.clubId !== club.id) return { text: 'Er ist nicht mehr im Verein.' };
  const dr = roomOf(club);
  if (choice === 'gespraech') {
    moraleJolt(g, p, 4, 'Nachsicht nach dem Ausrutscher', today);
    addBoost(dr, '*', -1, 'Nachsicht nach einem Ausrutscher', today, 20);
    return { text: `${p.lastName} entschuldigt sich bei der Mannschaft.` };
  }
  if (choice === 'suspendieren') {
    moraleJolt(g, p, -12, 'Suspendiert nach dem Ausrutscher', today);
    p.development.professionalism = clamp((p.development.professionalism ?? 50) + 4, 0, 100);
    club.boardConfidence = clamp((club.boardConfidence ?? 60) + 3, 0, 100);
    return { text: `${p.lastName} trainiert eine Woche nicht mit. Der Vorstand begrüßt die harte Linie.` };
  }
  moraleJolt(g, p, -6, 'Geldstrafe nach dem Ausrutscher', today);
  p.development.professionalism = clamp((p.development.professionalism ?? 50) + 2, 0, 100);
  return { text: `${p.lastName} zahlt.`, money: { amount: nominalBase(g, 2500), text: `Geldstrafe ${p.lastName}` } };
};

// -----------------------------------------------------------------------------
// Wirkung am letzten Tag (Aufruf aus game/calendarPlanFinish.ts)
// -----------------------------------------------------------------------------
function injure(g: Game, p: Player, today: string): boolean {
  if (!g.injuriesEnabled || p.injury) return false;
  const inj = rollInjury('match', today, p);
  p.injury = inj;
  p.availability = 'injured';
  recordInjury(p, inj);
  return true;
}
function fanMood(g: Game, d: number): [number, number] {
  const env = clubMgmt(g).environment;
  if (!env) return [0, 0];
  const before = Math.round(env.fanMood);
  env.fanMood = clamp(env.fanMood + d, 0, 100);
  return [before, Math.round(env.fanMood)];
}

type Row = PlanResult['rows'][number];

export function finishTour(g: Game, club: Club, act: PlannedActivity, plan: PlanMeta, today: string, r: () => number): PlanResult {
  const year = yearOf(today);
  const def = TOURS.find((t) => t.id === plan.tourId) ?? TOURS[0];
  const name = def.name(year);
  const sq = squadOf(g, club).filter((p) => !p.injury).sort((a, b) => b.overall - a.overall);
  let money = plan.money ?? 0;
  const dr = roomOf(club);
  // Zwischenfall (höchstens einer)
  const late = year >= 2010 && def.fans(year) < 0;
  const opts: [string, number][] = [
    ['promoter', year < 1995 ? 0.1 : 0.04],
    ['sellout', 0.15],
    ['trophy', def.opp === 'top' ? clamp(0.3 + ((club.reputation ?? 50) - 72) / 60, 0.1, 0.6) : 0],
    ['nightlife', 0.07 + (def.days >= 8 ? 0.04 : 0)],
    ['heat', def.heat * 0.25],
    ['criticism', late ? 0.35 : 0],
    ['cancel', def.games >= 3 ? 0.06 : 0.03],
  ];
  let roll = r(), incident = '';
  for (const [k, w] of opts) { if (roll < w) { incident = k; break; } roll -= w; }
  const notes: string[] = [];
  let fanExtra = 0, brandExtra = 0, frischeExtra = 0, scandal: Player | undefined;
  if (incident === 'promoter') { const lost = round(money * 0.4); money -= lost; notes.push(`Der Veranstalter zahlt nur einen Teil: ${fmtDM(lost)} fehlen.`); }
  else if (incident === 'sellout') { const plus = round(money * 0.25); money += plus; brandExtra = 1; notes.push(`Alle Spiele ausverkauft – der Veranstalter legt ${fmtDM(plus)} drauf.`); }
  else if (incident === 'trophy') { const plus = round(money * 0.15); money += plus; fanExtra = 2; notes.push(`Turniersieg! Der Pokal fährt mit nach Hause, dazu ${fmtDM(plus)} Siegprämie.`); }
  else if (incident === 'heat') { frischeExtra = 6; notes.push('Hitze über 35 Grad: Die Spieler kommen ausgelaugt zurück.'); }
  else if (incident === 'criticism') { fanExtra = -4; notes.push('Fans und Presse kritisieren die Reise als reine Geldmacherei.'); }
  else if (incident === 'cancel') { const lost = round((plan.money ?? 0) / def.games); money -= lost; notes.push(`Ein Spiel fällt wegen Unwetter aus: ${fmtDM(lost)} weniger.`); }
  else if (incident === 'nightlife' && sq.length) { scandal = pickCulprit(g, sq, r); }
  if (money) book(club.finances, today, money, 'other', `Sommertournee: ${name}`, true);

  // Kader: Spielpraxis, Müdigkeit, Verletzungen
  const tiredLoss = Math.round(def.jet * 12 + def.heat * 5) + frischeExtra;
  const rows: Row[] = [];
  const injured: Player[] = [];
  const injP = 0.009 * def.inj;
  sq.forEach((p, i) => {
    const played = Math.max(1, Math.round(def.games * (i < 14 ? 0.8 : 0.45)));
    p.attributes.fitness = Math.min(100, (p.attributes.fitness ?? 0) + Math.min(6, played * 1.5));
    p.form = clamp((p.form ?? 50) + 2, 0, 100);
    if (tiredLoss) p.frische = clamp((p.frische ?? 100) - tiredLoss, 0, 100);
    if (r() < 1 - Math.pow(1 - injP, played) && injure(g, p, today)) injured.push(p);
  });
  for (const p of injured.slice(0, 3)) rows.push({ pid: p.id, name: p.fullName, sub: `Verletzt: ${p.injury?.description ?? 'Verletzung'}`, note: p.injury ? `fällt etwa ${p.injury.daysRemaining} Tage aus` : undefined, delta: 'Ausfall', tone: 'neg' });
  // Persönlichkeit: Abenteurer genießen weite Reisen, Familienmenschen vermissen ihre Familie.
  const far = def.jet >= 0.5;
  const reac = sq.filter((p) => !injured.includes(p) && p !== scandal).map((p) => {
    const pe = personaOf(p);
    let d = 0, sub = '';
    if (def.jet >= 0.15 && pe.abenteuer >= 65) { d = far ? 3 : 2; sub = far ? 'Genießt die Reise in die Ferne' : 'Genießt die Reise'; }
    else if (far && pe.familie >= 68) { d = -3; sub = 'Vermisst seine Familie'; }
    else if (def.id === 'provinz' && pe.heimat >= 65) { d = 2; sub = 'Freut sich über die Nähe zu den Fans'; }
    else if (yearsAtClub(p, today) < 0.3) { d = 2; sub = 'Lernt die Mitspieler auf der Reise kennen'; }
    return { p, d, sub };
  }).filter((x) => x.d).sort((a, b) => Math.abs(b.d) - Math.abs(a.d)).slice(0, 6 - rows.length);
  for (const x of reac) { moraleJolt(g, x.p, x.d, `Sommertournee: ${name}`, today); rows.push({ pid: x.p.id, name: x.p.fullName, sub: x.sub, delta: `Moral ${sign(x.d)}`, tone: toneOf(x.d) }); }
  if (incident === 'trophy') for (const p of sq.slice(0, 14)) moraleJolt(g, p, 2, 'Turniersieg auf der Sommertournee', today);
  if (scandal) {
    const head = postScandal(g, scandal, today, true, false);
    notes.push(`${head}. Entscheide im Postfach, wie du reagierst.`);
    rows.unshift({ pid: scandal.id, name: scandal.fullName, sub: 'Ausrutscher auf der Reise', note: 'Entscheidung im Postfach', delta: 'Presse', tone: 'neg' });
  }

  // Zusammenhalt, Marke, Fans
  const coh = 4 + Math.min(4, def.days / 3);
  addBoost(dr, '#c', coh, name, today, 60);
  addBoost(dr, '*', far ? 1 : 2, name, today, 30);
  const b = ensureBrand(club);
  b.regional = Math.min(100, b.regional + def.brand[0]);
  b.national = Math.min(100, b.national + def.brand[1] + brandExtra);
  b.international = Math.min(100, b.international + def.brand[2] + brandExtra);
  const [m0, m1] = fanMood(g, def.fans(year) + fanExtra);
  logRoom(dr, today, `Sommertournee: ${name}.`);
  act.label = `Sommertournee: ${name}`;
  logTrip(g, { season: g.season, kind: 'tour', id: def.id, label: name, money, note: incident || undefined });

  const good = money >= (plan.money ?? 0) && !injured.length && !scandal;
  const bad = injured.length >= 2 || !!scandal || incident === 'promoter' || incident === 'criticism';
  return {
    id: act.id, type: 'tour', date: today, sub: `Sommertournee · ${fmtDay(act.startDate)} – ${fmtDay(act.endDate)}`, title: name,
    photo: tourPhoto(def, year), grade: incident === 'trophy' ? 'Turniersieg' : good ? 'Gelungen' : bad ? 'Mit Schattenseiten' : 'Ordentlich', gradeTone: bad ? 'neg' : 'pos',
    text: `${def.games} Spiele in ${def.days} Tagen. ${notes.join(' ') || 'Keine besonderen Vorkommnisse – der Veranstalter ist zufrieden.'}`,
    kv: [
      ['Erlös', `${money >= 0 ? '+' : ''}${fmtDM(money)}`],
      ['Verletzte', injured.length ? String(injured.length) : 'keine'],
      ['Frische', tiredLoss ? `−${tiredLoss}` : '='],
      ['Zusammenhalt', `+${Math.round(coh)}`],
      ['Ansehen im Ausland', def.brand[2] + brandExtra ? `+${def.brand[2] + brandExtra}` : '='],
      ['Fan-Stimmung', `${m0} → ${m1}`],
    ],
    rowsTitle: 'Die Spieler auf der Reise',
    rows: rows.length ? rows : [{ name: 'Mannschaft', sub: 'Alle kommen gesund zurück', delta: '=', tone: '' }],
    adviceTitle: 'Was der Co-Trainer sagt',
    advice: tiredLoss >= 8 ? '„Die Reise steckt den Jungs in den Knochen. Die erste Woche zu Hause machen wir locker.“'
      : injured.length ? '„Ärgerlich mit den Verletzungen. Auf solchen Reisen spielt man eben gegen jeden, der einlädt.“'
        : '„Gute Reise. Die Mannschaft ist zusammengewachsen, und die Spielpraxis tut gut.“',
    adviceWho: 'Co-Trainer',
    foot: `Tournee abgeschlossen · ${money >= 0 ? '+' : ''}${fmtDM(money)}`,
    footSub: scandal ? 'Ein Spieler ist negativ aufgefallen – die Entscheidung wartet im Postfach.' : undefined,
  };
}

export function finishXmas(g: Game, club: Club, act: PlannedActivity, plan: PlanMeta, today: string, r: () => number): PlanResult {
  const year = yearOf(today);
  const d = xmasDefs(year).find((x) => x.id === plan.xmasId) ?? xmasDefs(year)[0];
  const guests = (plan.guests ?? []) as XmasGuest[];
  const dr = roomOf(club);
  const sq = squadOf(g, club);
  const fam = d.family || guests.includes('family');
  addBoost(dr, '*', d.mood, `Weihnachtsfeier: ${d.label}`, today, 45);
  addBoost(dr, '#c', d.coh, `Weihnachtsfeier: ${d.label}`, today, 60);
  const notes: string[] = [];
  const gate = xmasGate(g, d);
  if (gate) book(club.finances, today, gate, 'other', `Weihnachtsfeier mit den Fans: Erlös`, true);
  const [m0, m1] = fanMood(g, d.fans ?? 0);
  if (guests.includes('sponsors')) {
    const b = ensureBrand(club); b.regional = Math.min(100, b.regional + 1);
    club.boardConfidence = clamp((club.boardConfidence ?? 60) + 1, 0, 100);
    notes.push('Die Sponsoren fühlen sich als Teil der Familie.');
  }
  // Reaktionen
  const rows: Row[] = [];
  const reac = sq.map((p) => {
    const pe = personaOf(p);
    let dd = 0, sub = '';
    if (yearsAtClub(p, today) < 0.5 && r() < 0.6) { dd = 3; sub = 'Hielt als Neuer die Pflicht-Rede – großer Applaus'; }
    else if (fam && pe.familie >= 65) { dd = 3; sub = 'Freut sich, dass die Familie dabei ist'; }
    else if (!fam && d.mood >= 8 && pe.abenteuer >= 60) { dd = 2; sub = 'Feierte bis zum Schluss'; }
    else if (d.id === 'fans' && pe.rampenlicht >= 65) { dd = 2; sub = 'Stand gern im Mittelpunkt bei den Fans'; }
    else if (fam && d.mood <= 4 && p.age <= 23 && r() < 0.4) { dd = -1; sub = 'Fand es zu brav'; }
    return { p, dd, sub };
  }).filter((x) => x.dd).sort((a, b) => b.dd - a.dd).slice(0, 6);
  for (const x of reac) { moraleJolt(g, x.p, x.dd, 'Weihnachtsfeier', today); rows.push({ pid: x.p.id, name: x.p.fullName, sub: x.sub, delta: `Moral ${sign(x.dd)}`, tone: toneOf(x.dd) }); }
  // Ausrutscher?
  const risk = xmasRisk(g, d, guests);
  let scandal: Player | undefined;
  if (sq.length && r() < risk) {
    scandal = pickCulprit(g, sq, r);
    if (scandal) {
      const head = postScandal(g, scandal, today, false, guests.includes('sponsors'));
      addBoost(dr, '*', -2, 'Ärger nach der Weihnachtsfeier', today, 20);
      notes.push(`${head}. Entscheide im Postfach, wie du reagierst.`);
      rows.unshift({ pid: scandal.id, name: scandal.fullName, sub: 'Ausrutscher nach der Feier', note: 'Entscheidung im Postfach', delta: 'Presse', tone: 'neg' });
    }
  }
  logRoom(dr, today, `Weihnachtsfeier: ${d.label}.`);
  act.label = `Weihnachtsfeier: ${d.label}`;
  logTrip(g, { season: g.season, kind: 'xmas', id: d.id, label: d.label, money: gate - act.cost, note: scandal ? 'scandal' : undefined });
  const kv: [string, string][] = [['Teamstimmung', `+${d.mood}`], ['Zusammenhalt', `+${d.coh}`], ['Kosten', act.cost ? fmtDM(act.cost) : 'keine']];
  if (gate) kv.push(['Erlös mit den Fans', `+${fmtDM(gate)}`]);
  if (d.fans) kv.push(['Fan-Stimmung', `${m0} → ${m1}`]);
  return {
    id: act.id, type: 'xmas', date: today, sub: `Weihnachtsfeier · ${fmtDay(act.startDate)}`, title: d.label, photo: xmasPhoto(g, d.id),
    grade: scandal ? 'Mit Nachspiel' : d.mood >= 8 ? 'Rauschendes Fest' : 'Schöner Abend', gradeTone: scandal ? 'neg' : 'pos',
    text: `${d.text}.${fam ? ' Die Familien waren dabei.' : ''} ${notes.join(' ')}`.trim(),
    kv,
    rowsTitle: 'So kam es an',
    rows: rows.length ? rows : [{ name: 'Mannschaft', sub: 'Ein ruhiger, schöner Abend', delta: '=', tone: '' }],
    foot: scandal ? 'Feier mit Nachspiel' : 'Frohe Weihnachten',
    footSub: scandal ? 'Die Entscheidung zum Ausrutscher wartet im Postfach.' : undefined,
  };
}

// -----------------------------------------------------------------------------
// Erinnerungen: Einladungen zur Tournee (1. Juli), Weihnachtsfeier (1. November)
// -----------------------------------------------------------------------------
export function tripRemindersMonthly(g: Game, today: string): void {
  if ((g as { simAutoManage?: boolean }).simAutoManage || personOf(g).nationalOnly) return;
  const mon = today.slice(5, 7);
  if (mon === '07' && !tourInSeason(g) && tourOpen(g)) {
    const offers = tourOffers(g);
    if (!offers.length) return;
    pushMessage(personOf(g).messages, makeMessage({
      date: today, category: 'board', from: 'Kaufmännischer Leiter', subject: `${offers.length === 1 ? 'Eine Einladung' : `${offers.length} Einladungen`} zur Sommertournee`,
      shortText: offers.map((o) => `${o.name} (${fmtDM(o.fee)})`).join(' · '),
      bodyText: `Für die Vorbereitung liegen Einladungen vor:\n\n${offers.map((o) => `• ${o.name}: ${o.where}. ${o.days} Tage, ${o.games} Spiele, Antrittsgeld ${fmtDM(o.fee)}, Verletzungsgefahr ${LEVEL[o.injRisk]}.`).join('\n')}\n\nGeld bringt die Reise sicher, aber auch Müdigkeit und Risiken. Planen unter Kalender › Planen › Sommertournee.`,
    }));
  }
  if (mon === '11' && !xmasInSeason(g)) {
    pushMessage(personOf(g).messages, makeMessage({
      date: today, category: 'board', from: 'Mannschaftsrat', subject: 'Weihnachtsfeier noch nicht geplant',
      shortText: 'Die Mannschaft fragt, wo dieses Jahr gefeiert wird.',
      bodyText: 'Die Spieler fragen nach der Weihnachtsfeier. Ein schöner Abend stärkt Stimmung und Zusammenhalt vor der Winterpause, eine wilde Party birgt aber auch Risiken. Planen unter Kalender › Planen › Weihnachtsfeier (1. bis 23. Dezember).',
    }));
  }
}
