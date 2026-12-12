// =============================================================================
// JUGEND EINES VEREINS SCOUTEN (Wunsch Pascal: „einen Scout auf einen Verein
// schicken, um die Jugendspieler zu scouten – kann mehrere Wochen dauern, in
// denen der Scout sonst nicht verfügbar ist, gibt dafür genaue Einblicke“;
// Zusatz: „wählen können, wie lange – mit geschätztem Ergebnis, wie vollständig
// die Spieler in der Zeit gescoutet werden“)
// -----------------------------------------------------------------------------
// Einstiege: Transfermarkt › Scouting › Jugend-Sichtung und Vereinsprofil › Jugend.
// Ein Scouting-Mitarbeiter (oder der nebenberufliche Vereinsscout) belegt für die
// gewählte Dauer (YOUTH_WEEKS) einen Scouting-Platz (`busySlots`) und steht für
// Auslandsreisen nicht zur Verfügung.
// PROGNOSE = ERGEBNIS (`youthTripTerms`, beim Start am Auftrag gespeichert):
//   Spieler je Woche: Inland 7, Ausland 5 (internationaler Scout 6), Ostblock vor
//   1990 bzw. ferne Region (Sprache) ×0,85, × Qualität des Scouts (q/10, 0,7–1,4),
//   Analysten +15 %; im Ausland geht eine halbe Woche für die Reise ab.
//   Gesichtet werden nur Spieler ohne guten Bericht (Kenntnis < 0,7, vorhandenes
//   Wissen), die am wenigsten bekannten zuerst – höchstens Tempo × Wochen.
//   Genauigkeit je gesichtetem Spieler: 0,50 + 0,25 × Abdeckung (Beobachtungen je
//   Spieler, bis 1) + 0,06 je weiterer voller Abdeckung (bis 3) + Qualität/Abteilung
//   + Länderwissen aus Auslandsreisen × 0,3; 0,45–0,93.
// Kosten je Woche nach Verbraucherpreisen (Inland 350, Ausland 900 in 1975-DM;
// Ostblock vor 1990 ×1,4, internationaler Scout ×0,85), gebucht beim Start.
// ERGEBNIS: Berichte (`reports`) über die gesichteten Spieler, Nachricht mit den
// größten Talenten, Kalender-Eintrag der Rückkehr.
// =============================================================================
import { CalendarEngine } from '../engine/calendar';
import { economyScale, yearOf } from '../engine/economy';
import { book } from '../engine/finances';
import { makeMessage, pushMessage } from '../engine/messages';
import { staffEffectsOf } from './staffGame';
import { busySlots, cpi, scoutReport, scoutSlots, scoutingOf } from './scoutingGame';
import { areaKnowledge, scoutStaff } from './scoutAbroad';
import { regionOfCountry } from '../data/scoutingProducts';
import { knowWord } from './playerPool';
import { knowCtx, poolRows, type PoolRow } from './playerPool';
import { knowledgeOfRow, viewOfRow } from './knowledge';
import { worldClubInfo } from './worldPool';
import { homeCountryKey, type Game } from './state';
import { clubMgmt } from './clubMgmt';
import { personOf } from './person';

import { decSep } from '../i18n';
export interface YouthTrip { club: string; clubName: string; country: string; staffId: string; staffName: string; start: string; days: number; /** Preisschild */ cost: number; k: number; /** Spieler, die gesichtet werden (Prognose beim Start) */ seen: number }
export interface YouthTripDone { club: string; clubName: string; staffName: string; end: string; k: number; n: number; top: string[] }

/** Wählbare Dauer in Wochen. */
export const YOUTH_WEEKS = [1, 2, 4, 6, 8] as const;
/** Bericht ab dieser Kenntnis gilt als „schon bekannt“ (wird nicht erneut gesichtet). */
const KNOWN_K = 0.7;
const FAR_REGIONS = new Set(['ost', 'nord']);
const EAST = new Set(['DDR', 'Sowjetunion', 'Polen', 'Ungarn', 'Tschechoslowakei', 'Rumaenien', 'Bulgarien', 'Albanien', 'Jugoslawien']);
const LOG_KEEP = 12;
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const h01 = (str: string) => { let h = 0x811c9dc5; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967296; };

/** Land eines Vereins (Schlüssel der Hintergrund-Welt bzw. Heimatland). */
export function clubCountry(g: Game, clubId: string): string {
  const w = worldClubInfo(g, clubId);
  if (w) return w.country;
  return g.euroClubs?.[clubId]?.country ?? homeCountryKey(g);
}
const clubName = (g: Game, id: string) => g.clubs[id]?.name ?? worldClubInfo(g, id)?.name ?? g.euroClubs?.[id]?.name ?? id;

/** Jugendspieler eines Vereins im Spielerpool (volle Jugend bzw. Weltjugend). */
export function youthRowsOf(g: Game, clubId: string): PoolRow[] {
  return poolRows(g).rows.filter((r) => r.clubId === clubId && (r.kind === 'youth' || (r.kind === 'world' && r.youth)));
}

export interface YouthTerms {
  weeks: number; days: number; cost: number; nominal: number; abroad: boolean;
  /** Jugendspieler des Vereins / davon schon gut bekannt / davon in der Zeit gesichtet */
  players: number; known: number; seen: number;
  /** Kenntnis je gesichtetem Spieler und in Worten */
  k: number; word: string;
  /** Spieler je Woche */
  rate: number;
}

/** Dauer, Kosten und Prognose (= Ergebnis) einer Sichtung von `weeks` Wochen. */
export function youthTripTerms(g: Game, clubId: string, weeks = 4, staffId?: string): YouthTerms {
  const year = yearOf(g.calendar.currentDate);
  const country = clubCountry(g, clubId);
  const home = homeCountryKey(g);
  const abroad = country !== home;
  const staff = clubMgmt(g).hiredStaff ?? [];
  const st = scoutStaff(g).find((m) => m.id === staffId) ?? scoutStaff(g).find((m) => !m.busy);
  const intl = st?.roleId === 'intl_scout';
  const rows = youthRowsOf(g, clubId);
  const known = rows.filter((r) => (scoutReport(g, r.id) ?? 0) >= KNOWN_K).length;
  const need = rows.length - known;
  let rate = abroad ? (intl ? 6 : 5) : 7;
  if (abroad && ((EAST.has(country) && year < 1990) || FAR_REGIONS.has(regionOfCountry(country, home)))) rate *= 0.85;
  rate *= clamp(((st?.q ?? 69) - 49) / 25, 0.7, 1.4);
  if (staff.includes('videoanalyst') || staff.includes('datenanalyst') || staff.includes('dateningenieur')) rate *= 1.15;
  const eff = Math.max(0.5, weeks - (abroad ? 0.5 : 0));
  const seen = Math.min(need, Math.round(rate * eff));
  const cover = need ? (rate * eff) / need : 0;
  const fx = staffEffectsOf(g).scouting ?? 0;
  const k = clamp(0.5 + 0.25 * Math.min(1, cover) + 0.06 * clamp(cover - 1, 0, 3) + ((st?.q ?? 69) - 74) * 0.0048 + fx * 0.8 + areaKnowledge(g, country) * 0.3, 0.45, 0.93);
  let perWeek = abroad ? 900 : 350;
  if (EAST.has(country) && year < 1990) perWeek *= 1.4;
  if (intl) perWeek *= 0.85;
  const nominal = Math.round((perWeek * weeks * cpi(year)) / 50) * 50;
  return { weeks, days: weeks * 7, nominal, cost: nominal / economyScale(year), abroad, players: rows.length, known, seen, k, word: knowWord(k), rate };
}

/** Kürzeste Dauer, in der alle noch unbekannten Spieler gesichtet werden (sonst die längste). */
export function suggestedWeeks(g: Game, clubId: string, staffId?: string): number {
  for (const w of YOUTH_WEEKS) { const t = youthTripTerms(g, clubId, w, staffId); if (t.seen >= t.players - t.known) return w; }
  return YOUTH_WEEKS[YOUTH_WEEKS.length - 1];
}

/** Prognose in Worten („ca. 9 von 14 Spielern, gut bekannt“). */
export function youthForecastText(t: YouthTerms): string {
  const need = t.players - t.known;
  if (!need) return `Alle ${t.players} Spieler sind schon gut bekannt.`;
  const who = t.seen === need ? (need === 1 ? 'der eine Spieler' : `alle ${need} Spieler`) : `ca. ${t.seen} von ${need} Spielern`;
  return `${who}${t.known ? ` (${t.known} schon bekannt)` : ''}, danach ${t.word}`;
}

export const youthTripOf = (g: Game, clubId: string): YouthTrip | undefined => personOf(g).scouting?.youthTrips?.find((t) => t.club === clubId);

export function youthTripProgress(g: Game, t: YouthTrip): number {
  return clamp((Date.parse(g.calendar.currentDate) - Date.parse(t.start)) / 864e5 / t.days, 0, 1);
}

/** Warum (noch) keine Sichtung möglich ist – null = möglich. */
export function youthTripBlocker(g: Game, clubId: string, staffId?: string, weeks = 4): string | null {
  if (clubId === g.managedClubId) return 'Deine eigene Jugend kennst du.';
  if (youthTripOf(g, clubId)) return 'Bei diesem Verein ist schon ein Scout.';
  if (!youthRowsOf(g, clubId).length) return 'Der Verein hat keine Jugendspieler, die man sichten könnte.';
  const staff = scoutStaff(g);
  const st = staffId ? staff.find((m) => m.id === staffId) : staff.find((m) => !m.busy);
  if (!st) return 'Alle Scouts sind unterwegs.';
  if (st.busy) return `${st.name} ist schon unterwegs.`;
  if (busySlots(g) >= scoutSlots(g)) return `Alle ${scoutSlots(g)} Scouting-Plätze sind belegt.`;
  const t = youthTripTerms(g, clubId, weeks, st.id);
  if (t.players === t.known) return 'Alle Jugendspieler sind schon gut bekannt.';
  if (g.clubs[g.managedClubId].finances.balance < t.nominal) return 'Für die Reise ist kein Geld in der Kasse.';
  return null;
}

/** Sichtung über `weeks` Wochen starten (ohne `staffId`: der erste freie Scout). Rückgabe: Fehlertext oder null. */
export function startYouthTrip(g: Game, clubId: string, weeks = 4, staffId?: string): string | null {
  const err = youthTripBlocker(g, clubId, staffId, weeks);
  if (err) return err;
  const st = staffId ? scoutStaff(g).find((m) => m.id === staffId)! : scoutStaff(g).find((m) => !m.busy)!;
  const t = youthTripTerms(g, clubId, weeks, st.id);
  const today = g.calendar.currentDate;
  const name = clubName(g, clubId);
  book(g.clubs[g.managedClubId].finances, today, -t.nominal, 'other', `Jugend-Sichtung: ${name}`, true);
  (scoutingOf(g).youthTrips ??= []).push({ club: clubId, clubName: name, country: clubCountry(g, clubId), staffId: st.id, staffName: st.name, start: today, days: t.days, cost: t.cost, k: t.k, seen: t.seen });
  return null;
}

/** Sichtung abbrechen (Reisegeld bleibt weg, kein Bericht). */
export function cancelYouthTrip(g: Game, clubId: string): void {
  const s = personOf(g).scouting;
  if (s?.youthTrips) s.youthTrips = s.youthTrips.filter((t) => t.club !== clubId);
}

/** Täglich: Rückkehr, Berichte über alle Jugendspieler, Nachricht. */
export function youthScoutDaily(g: Game, today: string): void {
  const s = personOf(g).scouting;
  if (!s?.youthTrips?.length) return;
  const done = s.youthTrips.filter((t) => CalendarEngine.addDays(t.start, t.days) <= today);
  if (!done.length) return;
  s.youthTrips = s.youthTrips.filter((t) => !done.includes(t));
  for (const t of done) {
    // Gesichtet: zuerst die noch unbekannten Spieler (feste Reihenfolge aus Auftrag und ID), so viele wie prognostiziert.
    const all = youthRowsOf(g, t.club);
    const order = (id: string) => h01(`${id}|${t.start}`);
    const kn = (id: string) => scoutReport(g, id) ?? 0;
    const fresh = all.filter((r) => kn(r.id) < KNOWN_K).sort((a, b) => kn(a.id) - kn(b.id) || order(a.id) - order(b.id)); // am wenigsten Bekannte zuerst
    const rows = fresh.slice(0, t.seen ?? fresh.length);
    for (const r of rows) { const old = s.reports[r.id]; s.reports[r.id] = { k: Math.max(t.k, old?.k ?? 0), date: today }; }
    const ctx = knowCtx(g);
    const top = rows.map((r) => ({ r, e: viewOfRow(r, knowledgeOfRow(ctx, r)) })).sort((a, b) => b.e.st - a.e.st || b.e.ov - a.e.ov).slice(0, 3);
    (s.youthLog ??= []).unshift({ club: t.club, clubName: t.clubName, staffName: t.staffName, end: today, k: t.k, n: rows.length, top: top.map((x) => x.r.id) });
    if (s.youthLog.length > LOG_KEEP) s.youthLog.length = LOG_KEEP;
    const line = ({ r, e }: typeof top[number]) => `• ${r.name} (${r.pos}, ${r.age} Jahre) – Potenzial etwa ${String(e.st).replace('.', decSep())} Sterne`;
    pushMessage(personOf(g).messages, makeMessage({
      date: today, category: 'transfer', from: 'Scouting',
      subject: `Jugend-Sichtung: ${t.clubName}`,
      shortText: `${t.staffName} hat ${rows.length} von ${all.length} Jugendspielern von ${t.clubName} gesehen.`,
      bodyText: `${t.staffName} ist nach ${Math.round(t.days / 7)} Wochen bei ${t.clubName} zurück und hat ${rows.length === all.length ? `alle ${all.length}` : `${rows.length} von ${all.length}`} Jugendspieler beobachtet. Stärke und Potenzial dieser Spieler sind jetzt ${knowWord(t.k)}.\n\n`
        + (top.length ? `Die größten Talente:\n${top.map(line).join('\n')}\n\n` : '')
        + 'Die Berichte findest du im Vereinsprofil › Jugend, unter Transfermarkt › Scouting und im Spielerpool (Filter „Gescoutet“). Große Talente gibt ein Verein nur ungern ab.',
    }));
  }
}

/** Rückkehrtermine (Kalender). */
export function youthTripReturns(g: Game): { date: string; club: string; name: string }[] {
  return (personOf(g).scouting?.youthTrips ?? []).map((t) => ({ date: CalendarEngine.addDays(t.start, t.days), club: t.club, name: t.clubName }));
}
