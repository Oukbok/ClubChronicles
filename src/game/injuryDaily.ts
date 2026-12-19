// =============================================================================
// Verletzungen im Tagesablauf (Wunsch Pascal 12/2026, Katalog data/injuryCatalog.ts):
//  • KI-Vereine trainieren auch – Trainingsverletzungen werktags mit der echten
//    Häufigkeit (4,1 je 1000 Trainingsstunden), gesenkt durch ihr medizinisches Personal.
//  • Vorgemerkte Rückfälle brechen auf (engine/injuries.ts `healInjury`).
//  • Eigener Verein: Ausfälle über einer Woche meldet der Mannschaftsarzt einzeln
//    (Diagnose, Hergang, Behandlung, Rückkehr) – mit Entscheidung, wo die Epoche zwei
//    Behandlungen kennt; kurze Ausfälle kommen montags gesammelt im Arztbericht.
//  • „Früher zurückholen“: bei langen Ausfällen bietet der Arzt kurz vor Schluss an,
//    die Reha abzukürzen – auf Kosten einer höheren Rückfallgefahr.
// =============================================================================
import { aiMedMissStrikes } from './aiMedical';
import { BODY_PART_LABEL, INJURY_BY_ID, careOptions } from '../data/injuryCatalog';
import { CalendarEngine } from '../engine/calendar';
import { recordInjury } from '../engine/history';
import { changeTreatment, dueRecurrence, recurWord, rollInjury, trainingRisk, treatmentOf } from '../engine/injuries';
import { makeMessage, pushMessage } from '../engine/messages';
import type { Injury, Player } from '../types';
import { fmtDay } from '../ui/format';
import { CHOICE_HANDLERS } from './choiceHandlers';
import { aiInjuryReductions } from './staffGame';
import type { Game } from './state';
import { personOf } from './person';

/** „1 Tag“ statt „1 Tage“. */
const tage = (n: number) => (n === 1 ? '1 Tag' : `${n} Tage`);

const TYPE_TREAT = 'verletzung_behandlung';
const TYPE_EARLY = 'verletzung_frueh';
/** Ab so vielen Ausfalltagen (mehr als zwei Wochen) meldet der Arzt einzeln, kürzere kommen montags im Arztbericht. */
const SINGLE_DAYS = 15;
/** „Früher zurückholen“ nur bei langen Ausfällen. */
const EARLY_MIN_TOTAL = 21;

const weekday = (iso: string) => new Date(iso + 'T00:00:00Z').getUTCDay(); // 0 = Sonntag

function setInjury(p: Player, inj: Injury, g?: Game): void {
  p.injury = inj;
  p.availability = 'injured';
  recordInjury(p, inj);
  // Übersehenes Problem eines KI-Neuzugangs bricht auf → Fehlkauf in der Presse (game/aiMedical.ts).
  if (g && p.medMiss && (inj.recur || inj.totalDays >= 28)) aiMedMissStrikes(g, p, !!inj.recur);
}


export function injuryDaily(g: Game, today: string): void {
  if (!g.injuriesEnabled) return;
  const mid = g.managedClubId;
  const wd = weekday(today);
  // KI-Vereine: Training Montag bis Freitag (der eigene Verein trainiert nach Plan, game/trainingWeek.ts).
  if (wd >= 1 && wd <= 5) {
    const red = aiInjuryReductions(g);
    for (const c of Object.values(g.clubs)) {
      if (c.id === mid) continue;
      const f = 1 - (red.get(c.id) ?? 0);
      for (const id of c.playerIds) {
        const p = g.players[id];
        if (!p || p.injury) continue;
        if (Math.random() < trainingRisk(p, f)) setInjury(p, rollInjury('training', today, p), g);
      }
    }
  }
  // Rückfälle (alle Vereine).
  for (const c of Object.values(g.clubs)) {
    for (const id of c.playerIds) {
      const p = g.players[id];
      if (!p?.injuryRecur) continue;
      const inj = dueRecurrence(p, today);
      if (inj) setInjury(p, inj, g);
    }
  }
  ownReports(g, today);
}

function ownReports(g: Game, today: string): void {
  const club = g.clubs[g.managedClubId];
  if (!club) return;
  const year = Number(today.slice(0, 4));
  for (const id of club.playerIds) {
    const p = g.players[id];
    const inj = p?.injury;
    if (!p || !inj || !inj.code) continue;
    if (!inj.told) {
      inj.told = true;
      if (inj.totalDays >= SINGLE_DAYS || inj.recur || inj.ends) reportInjury(g, p, inj, today, year);
      continue;
    }
    // Früher zurückholen: einmal, wenn noch etwa ein Viertel der Reha bleibt.
    if (!inj.offer && inj.totalDays >= EARLY_MIN_TOTAL && inj.daysRemaining >= 6 && inj.daysRemaining <= Math.ceil(inj.totalDays * 0.25)) {
      inj.offer = true;
      offerEarly(g, p, inj, today);
    }
  }
  if (weekday(today) === 1) weeklyReport(g, today);
}

function reportInjury(g: Game, p: Player, inj: Injury, today: string, year: number): void {
  const def = INJURY_BY_ID[inj.code!];
  const opts = careOptions(def, Number(inj.startDate.slice(0, 4)));
  const t = treatmentOf(inj, year) ?? opts[0];
  const where = inj.fromTraining ? 'im Training' : 'im Spiel';
  const lines = [
    `Diagnose: ${def.name} (${BODY_PART_LABEL[def.part]})${inj.recur ? ' – ein Rückfall' : ''}, ${where} am ${fmtDay(inj.startDate)}.`,
    `Wie es passiert: ${def.cause}`,
    `Behandlung: ${t.name}. ${t.text}`,
    `Voraussichtlich ${tage(inj.totalDays)} raus, zurück um den ${fmtDay(inj.expectedReturnDate)}.`,
    `Rückfallgefahr danach: ${recurWord(inj)}.`,
  ];
  if (inj.ends) lines.push(`Die Ärzte machen wenig Hoffnung: ${p.fullName} wird nach dieser Verletzung seine Karriere im Sommer beenden.`);
  else if (inj.loss) lines.push('Es ist gut möglich, dass etwas von seiner Schnelligkeit verloren geht.');
  const msg = makeMessage({
    date: today, category: 'injury', from: 'Mannschaftsarzt', relatedId: p.id,
    subject: `${p.fullName}: ${def.name}`,
    shortText: inj.ends ? 'Die Karriere ist wohl vorbei.' : `Fällt etwa ${tage(inj.totalDays)} aus.`,
    bodyText: lines.join('\n'),
  });
  if (opts.length > 1) {
    msg.bodyText += `\n\nEs gibt zwei Wege – der Arzt empfiehlt „${opts[0].name}“.`;
    msg.actionRequired = true;
    msg.choices = opts.map((o, i) => ({ id: o.id, label: o.name, hint: i === 0 ? `Empfehlung · ${o.text}` : o.text }));
    msg.eventRef = { type: TYPE_TREAT, playerId: p.id, deadline: CalendarEngine.addDays(today, 2), defaultChoice: opts[0].id, data: { inj: inj.id } };
  }
  pushMessage(personOf(g).messages, msg);
}

function offerEarly(g: Game, p: Player, inj: Injury, today: string): void {
  const save = Math.max(2, Math.floor(inj.daysRemaining / 2));
  const msg = makeMessage({
    date: today, category: 'injury', from: 'Mannschaftsarzt', relatedId: p.id, actionRequired: true,
    subject: `${p.fullName} drängt auf die Rückkehr`,
    shortText: `${tage(inj.daysRemaining)} Reha bleiben – ${tage(save)} früher wären möglich.`,
    bodyText: `${p.fullName} (${inj.description}) fühlt sich fit. Nach Plan fehlen noch ${tage(inj.daysRemaining)} Reha. `
      + `Wir könnten ihn ${tage(save)} früher zurückholen – aber wer zu früh zurückkommt, verletzt sich deutlich öfter erneut, `
      + 'die meisten Rückfälle passieren in den ersten zwei Monaten.',
  });
  msg.choices = [
    { id: 'plan', label: 'Reha nach Plan', hint: 'Empfehlung · keine zusätzliche Gefahr' },
    { id: 'frueh', label: `${tage(save)} früher zurück`, hint: 'Rückfallgefahr fast doppelt so hoch' },
  ];
  msg.eventRef = { type: TYPE_EARLY, playerId: p.id, deadline: CalendarEngine.addDays(today, 2), defaultChoice: 'plan', data: { inj: inj.id, save } };
  pushMessage(personOf(g).messages, msg);
}

/** Montags: kurze Ausfälle der vergangenen Woche gesammelt (Verlauf im Spielerprofil). */
function weeklyReport(g: Game, today: string): void {
  const club = g.clubs[g.managedClubId];
  const from = CalendarEngine.addDays(today, -7);
  const rows: string[] = [];
  for (const id of club.playerIds) {
    const p = g.players[id];
    for (const r of p?.history?.injuries ?? []) {
      if (r.date < from || r.date >= today || r.days >= SINGLE_DAYS || r.recur) continue;
      rows.push(`• ${p!.fullName}: ${r.description}, ${tage(r.days)} (${r.fromTraining ? 'Training' : 'Spiel'})`);
    }
  }
  if (!rows.length) return;
  pushMessage(personOf(g).messages, makeMessage({
    date: today, category: 'injury', from: 'Mannschaftsarzt',
    subject: `Arztbericht: ${rows.length} ${rows.length === 1 ? 'kleiner Ausfall' : 'kleine Ausfälle'}`,
    shortText: 'Kurze Ausfälle der letzten Woche.',
    bodyText: `Kurze Ausfälle der letzten Woche:\n${rows.join('\n')}\n\nNichts Ernstes – Prellungen und Verhärtungen gehören zum Alltag.`,
  }));
}

const injOf = (g: Game, pid: string | undefined, injId: unknown) => {
  const p = pid ? g.players[pid] : undefined;
  return p && p.injury && p.injury.id === injId ? { p, inj: p.injury } : null;
};

CHOICE_HANDLERS[TYPE_TREAT] = (g, ref, choice) => {
  const x = injOf(g, ref.playerId, ref.data?.inj);
  if (!x) return { text: 'Die Verletzung ist inzwischen ausgeheilt.' };
  const before = x.inj.totalDays;
  changeTreatment(x.inj, choice, x.p, g.calendar.currentDate);
  const list = x.p.history?.injuries ?? [];
  const rec = list[list.length - 1];
  if (rec && rec.date === x.inj.startDate) rec.days = x.inj.totalDays;
  return { text: x.inj.totalDays === before ? `${x.p.fullName} wird behandelt wie empfohlen.` : `${x.p.fullName} fällt jetzt etwa ${tage(x.inj.totalDays)} aus (zurück um den ${fmtDay(x.inj.expectedReturnDate)}).` };
};

CHOICE_HANDLERS[TYPE_EARLY] = (g, ref, choice) => {
  const x = injOf(g, ref.playerId, ref.data?.inj);
  if (!x) return { text: 'Er ist bereits wieder fit.' };
  if (choice !== 'frueh') return { text: `${x.p.fullName} macht die Reha zu Ende.` };
  const save = Math.min(Number(ref.data?.save ?? 0), x.inj.daysRemaining - 1);
  x.inj.daysRemaining -= save;
  x.inj.early = true;
  x.inj.expectedReturnDate = CalendarEngine.addDays(g.calendar.currentDate, x.inj.daysRemaining);
  return { text: `${x.p.fullName} kommt ${tage(save)} früher zurück – die Rückfallgefahr steigt.` };
};
