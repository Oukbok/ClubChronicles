// =============================================================================
// FOLGEVERTRAG FÜR DEN LETZTEN A-JUGEND-JAHRGANG (Wunsch Pascal: „Jugendspielerverträge
// laufen mit Ende der A-Jugend aus. Hinweis 2× per Nachricht … Ab der Rückrunde dürfen
// andere Vereine ihnen Angebote machen … man hat die Option, dem Spieler selbst einen
// Vertrag anzubieten.“)
// -----------------------------------------------------------------------------
//   • Letzter Jahrgang = eigene Jugendspieler, die am 1. Juli aus der A-Jugend
//     herauswachsen (Alter YOUTH_GRADUATE_AGE − 1). Ihr Jugend-/Fördervertrag endet am
//     30.6. (`normalizeYouthEnd`, täglich); ohne Folgevertrag verlassen sie den Verein –
//     das automatische Hochziehen der Besten entfällt für den eigenen Verein (außer in
//     Simulationen mit `simAutoManage`).
//   • Folgevertrag = Profivertrag ab 1. Juli, verhandelt am Verhandlungstisch wie eine
//     Verlängerung (game/contractTalk.ts, `kind: 'renew'`); am Spieler `Player.followUp`
//     (Gehalt, Datum), Laufzeit in `contract.expiryDate`. Am 1. Juli kommt er in den
//     Profikader (`followUpSeasonEnd`, vor dem Jahrgangsabschluss in dayYouthIntake.ts).
//   • Hinweise des Jugendleiters (reiner Hinweis, keine Entscheidung – Wunsch Pascal 12/2026;
//     Spielernamen sind Links, Vertrag per Rechtsklick › „Profivertrag anbieten“): zu
//     Saisonbeginn (2. Juli) und zum Beginn der Rückrunde (erster Spieltag der zweiten
//     Saisonhälfte der eigenen Liga), je Saison einmal (`game.youthNotes`).
//   • Ab der Rückrunde (bis Ende Mai) kann ein anderer Verein einem Talent ohne
//     Folgevertrag einen Vorvertrag anbieten (selten, montags, je nach Stärke/Potenzial;
//     realistisch: Amateure/Jugendspieler ohne Profivertrag sind zum 1. Juli frei, der
//     neue Verein zahlt eine Ausbildungsentschädigung – in Deutschland für den ersten
//     Lizenz-/Vertragsspielervertrag unter 23, international ab 2001 die FIFA-
//     Ausbildungsentschädigung). Nachricht mit „Profivertrag anbieten“ (→ Verhandlungstisch)
//     oder „Ziehen lassen“; Frist 14 Tage, ohne Vertrag unterschreibt er dort
//     (`contract.preContractClubId`) und wechselt zum 1. Juli, du bekommst die
//     Entschädigung (`youthCompensation`, engine/youthScouting.ts).
// =============================================================================
import { CalendarEngine } from '../engine/calendar';
import { economyScale, yearOf } from '../engine/economy';
import { bookTransfer } from '../engine/finances';
import { recordTransfer } from '../engine/history';
import { makeMessage, pushMessage } from '../engine/messages';
import { hash01 } from '../engine/transferMarket';
import { promoteYouth } from '../engine/youth';
import { moveYouth, youthCompensation } from '../engine/youthScouting';
import { YOUTH_GRADUATE_AGE, type InboxMessage, type Player } from '../types';
import { fmtPrice, fmtWage } from '../ui/format';
import { CHOICE_HANDLERS } from './choiceHandlers';
import { knowledgeView, potentialText } from './knowledge';
import type { Game } from './state';
import { clubMgmt } from './clubMgmt';
import { personOf } from './person';

export const FOLLOW_NOTE = 'jugend_folge';
export const FOLLOW_OFFER = 'jugend_angebot';
const LAST_AGE = YOUTH_GRADUATE_AGE - 1;
const auto = (g: Game) => !!(g as unknown as { simAutoManage?: boolean }).simAutoManage;
const seasonY0 = (d: string) => Number(d.slice(0, 4)) - (Number(d.slice(5, 7)) < 7 ? 1 : 0);
const fmtDay = (d: string) => `${d.slice(8, 10)}.${d.slice(5, 7)}.${d.slice(0, 4)}`;

/** Eigener Jugendspieler im letzten A-Jugend-Jahr (auch zeitweise bei den Profis)? */
export function isLastYearYouth(g: Game, p: Player | undefined): boolean {
  return !!p && p.isYouth === true && p.clubId === g.managedClubId && p.age >= LAST_AGE;
}

/** Spieler für den Verhandlungstisch: Kader oder letzter A-Jugend-Jahrgang. */
export function ownTalkPlayer(g: Game, pid: string): Player | undefined {
  const p = g.players[pid] ?? g.youthPlayers[pid];
  return p?.isYouth && !isLastYearYouth(g, p) ? undefined : p;
}

/** Eigene Jugendspieler im letzten Jahrgang (Jugend-Topf + zeitweise Abgestellte). */
export function lastYearYouth(g: Game): Player[] {
  const club = g.clubs[g.managedClubId];
  if (!club) return [];
  const ids = new Set([...(club.youthPlayerIds ?? []), ...club.playerIds]);
  return [...ids].map((id) => g.youthPlayers[id] ?? g.players[id]).filter((p): p is Player => !!p && isLastYearYouth(g, p));
}

/** Noch ohne Folgevertrag (und ohne Vorvertrag woanders). */
export function withoutFollowUp(g: Game): Player[] {
  return lastYearYouth(g).filter((p) => !p.followUp && !p.contract.preContractClubId);
}

/** Jugendvertrag endet mit der A-Jugend: 30.6. des Abschlussjahres (solange kein Folgevertrag). */
export function normalizeYouthEnd(g: Game, p: Player, today: string): void {
  if (p.followUp) return;
  const end = `${seasonY0(today) + 1}-06-30`;
  if (p.contract.expiryDate !== end) p.contract.expiryDate = end;
}

/** Beginn der Rückrunde der eigenen Liga (erster Spieltag der zweiten Hälfte); null ohne Spielplan. */
export function secondHalfStart(g: Game): string | null {
  const own = g.fixtures.filter((m) => m.homeClubId === g.managedClubId || m.awayClubId === g.managedClubId);
  if (!own.length) return null;
  const half = Math.max(...own.map((m) => m.matchday)) / 2;
  const dates = own.filter((m) => m.matchday > half).map((m) => m.moved?.orig ?? m.date).sort();
  return dates[0] ?? null;
}

function talentLine(g: Game, p: Player): string {
  const e = knowledgeView(g, p);
  const pot = e ? potentialText(e) : '';
  return `• ${p.fullName} (${p.naturalPosition}, Stärke ${p.overall}${pot ? `, Potenzial ${pot}` : ''})`;
}

function sendNotice(g: Game, today: string, half: boolean): void {
  const list = withoutFollowUp(g).sort((a, b) => b.overall - a.overall);
  const done = lastYearYouth(g).filter((p) => p.followUp);
  if (!list.length && !half) return;
  if (!list.length && !done.length) return;
  const y1 = seasonY0(today) + 1;
  const body = list.length
    ? `Die Verträge unseres letzten A-Jugend-Jahrgangs laufen am 30.06.${y1} aus. Ohne Folgevertrag verlassen uns diese Spieler zum 1. Juli ablösefrei:\n\n${list.map((p) => talentLine(g, p)).join('\n')}`
      + `\n\n${half ? 'Ab jetzt dürfen andere Vereine ihnen Angebote machen – meist mit einem Vorvertrag zum 1. Juli. Wir bekämen dann nur eine Ausbildungsentschädigung.' : 'Ab der Rückrunde dürfen andere Vereine ihnen Angebote machen.'} Einen Profivertrag bietest du ihnen am Verhandlungstisch an: Rechtsklick auf den Namen › „Profivertrag anbieten“.`
      + (done.length ? `\n\nFolgevertrag schon unterschrieben: ${done.map((p) => p.fullName).join(', ')}.` : '')
    : `Alle Spieler unseres letzten A-Jugend-Jahrgangs haben einen Folgevertrag: ${done.map((p) => p.fullName).join(', ')}.`;
  const m = makeMessage({
    date: today, category: 'training', from: 'Leiter Jugendakademie',
    subject: list.length ? `${list.length} A-Jugendliche${list.length === 1 ? 'r' : ''} ohne Folgevertrag` : 'A-Jugend: alle mit Folgevertrag',
    shortText: list.length ? `Ihre Verträge enden am 30.06.${y1}${half ? ' – ab jetzt dürfen andere Vereine anfragen.' : '.'}` : 'Kein Handlungsbedarf.',
    bodyText: body,
  });
  pushMessage(personOf(g).messages, m);
}

/** Interessent für ein Talent: Verein der eigenen Spielerliga mit mindestens ähnlichem Ruf. */
function suitorFor(g: Game, p: Player, today: string): string | null {
  const mine = g.clubs[g.managedClubId];
  const cands = Object.values(g.clubs).filter((c) => c.id !== mine.id && !c.guest && c.playerIds.length >= 15
    && !/^(am|eu_|w_|res-|amr-)/.test(c.id) && (c.reputation ?? 50) >= (mine.reputation ?? 50) - 6);
  if (!cands.length) return null;
  const w = cands.map((c) => Math.max(1, (c.reputation ?? 50) - (mine.reputation ?? 50) + 12));
  let r = hash01(`${p.id}|suitor|${today}`) * w.reduce((a, b) => a + b, 0);
  for (let i = 0; i < cands.length; i++) { r -= w[i]; if (r <= 0) return cands[i].id; }
  return cands[cands.length - 1].id;
}

/** Wöchentliche Chance auf ein Angebot (selten; starke/große Talente öfter). */
export function offerChance(p: Player): number {
  const q = Math.max(0, Math.min(1, (p.overall - 48) / 24));
  return 0.025 * q * q + (p.potentialStars >= 3.5 ? 0.01 : 0) + (p.potentialStars >= 4.25 ? 0.01 : 0);
}

/** Angebot eines anderen Vereins (Vorvertrag zum 1. Juli) als Nachricht mit Entscheidung. */
export function makeYouthOffer(g: Game, p: Player, to: string, today: string): InboxMessage {
  const club = g.clubs[to];
  const fee = youthCompensation(p, yearOf(today));
  const m = makeMessage({
    date: today, category: 'transfer', from: 'Leiter Jugendakademie', actionRequired: true, relatedId: p.id,
    subject: `${club.name} will ${p.fullName} verpflichten`,
    shortText: `Vorvertrag zum 1. Juli – er hat bei uns noch keinen Folgevertrag.`,
    bodyText: `${club.name} hat ${p.fullName} (${p.naturalPosition}, Stärke ${p.overall}) einen Vertrag ab dem 1. Juli angeboten. Sein Jugendvertrag bei uns endet am 30.06.${seasonY0(today) + 1}, einen Folgevertrag hat er nicht – er ist also frei, dort zu unterschreiben.\n\nWillst du ihn halten, biete ihm selbst einen Profivertrag an (Verhandlungstisch). Lässt du ihn ziehen, zahlt ${club.name} uns eine Ausbildungsentschädigung von etwa ${fmtPrice(fee)}.\n\nEntscheide bis ${fmtDay(CalendarEngine.addDays(today, 14))} – danach unterschreibt er bei ${club.name}.`,
  });
  m.choices = [{ id: `renew:${p.id}`, label: 'Profivertrag anbieten', hint: 'Zum Verhandlungstisch' }, { id: 'let', label: 'Ziehen lassen', hint: `Ausbildungsentschädigung ≈ ${fmtPrice(fee)}` }];
  m.eventRef = { type: FOLLOW_OFFER, playerId: p.id, deadline: CalendarEngine.addDays(today, 14), defaultChoice: 'let', data: { club: to } };
  pushMessage(personOf(g).messages, m);
  return m;
}

function maybeOffers(g: Game, today: string): void {
  const open = new Set(personOf(g).messages.filter((m) => m.eventRef?.type === FOLLOW_OFFER && !m.eventRef.resolved).map((m) => m.eventRef!.playerId));
  for (const p of withoutFollowUp(g)) {
    if (open.has(p.id) || (personOf(g).messages.some((m) => m.eventRef?.type === FOLLOW_OFFER && m.eventRef.playerId === p.id && m.date >= `${seasonY0(today)}-07-01`))) continue;
    if (hash01(`${p.id}|yfo|${today}`) >= offerChance(p)) continue;
    const to = suitorFor(g, p, today);
    if (to) makeYouthOffer(g, p, to, today);
  }
}

/** Täglich (eigener Verein): Vertragsende setzen, Hinweise, Angebote anderer Vereine ab der Rückrunde. */
export function youthFollowUpDaily(g: Game, today: string): void {
  if (auto(g)) return;
  const last = lastYearYouth(g);
  for (const p of last) normalizeYouthEnd(g, p, today);
  const y0 = seasonY0(today);
  const notes = (clubMgmt(g).youthNotes ??= []);
  const mark = (k: string) => { notes.push(k); if (notes.length > 6) notes.splice(0, notes.length - 6); };
  const md = today.slice(5);
  if (md >= '07-02' && md <= '08-31' && !notes.includes(`${y0}-S`)) { mark(`${y0}-S`); sendNotice(g, today, false); }
  const rr = secondHalfStart(g) ?? `${y0 + 1}-01-20`;
  const inHalf = today >= rr && today < `${y0 + 1}-06-01`;
  if (inHalf && !notes.includes(`${y0}-R`)) { mark(`${y0}-R`); sendNotice(g, today, true); }
  if (inHalf && new Date(`${today}T00:00:00Z`).getUTCDay() === 1) maybeOffers(g, today);
  if (!clubMgmt(g).youthNotes.length) delete clubMgmt(g).youthNotes;
}

/** Nach Vertragsabschluss: Knöpfe/Angebote zu diesem Spieler erledigen. */
export function settleFollowUpMessages(g: Game, p: Player, today: string): void {
  for (const m of personOf(g).messages) {
    const ref = m.eventRef;
    if (!ref || ref.resolved) continue;
    if (ref.type === FOLLOW_OFFER && ref.playerId === p.id) {
      ref.resolved = 'vertrag'; m.actionRequired = false;
      m.resultText = `Erledigt: ${p.fullName} hat am ${fmtDay(today)} einen Profivertrag bei uns unterschrieben – das Angebot ist vom Tisch.`;
    }
    if (ref.type === FOLLOW_NOTE && m.choices) {
      m.choices = m.choices.filter((c) => c.id !== `renew:${p.id}`);
      if (!m.choices.some((c) => c.id.startsWith('renew:'))) { ref.resolved = 'vertrag'; m.actionRequired = false; m.resultText = 'Erledigt: Alle Spieler aus der Liste haben einen Folgevertrag.'; }
    }
  }
}

/**
 * Ältere Stände: Hinweis „… ohne Folgevertrag“ war eine Entscheidung mit Knöpfen (bis 12/2026).
 * Jetzt nur Hinweis – Knöpfe, Frist und „Entscheidung nötig“ entfernen. Idempotent.
 */
export function migrateYouthFollowNotes(g: Game): void {
  for (const m of personOf(g).messages) {
    if (m.eventRef?.type !== FOLLOW_NOTE) continue;
    delete m.eventRef; delete m.choices; m.actionRequired = false;
    if (m.bodyText) m.bodyText = m.bodyText.replace(' an (Knöpfe unten oder Rechtsklick › „Profivertrag anbieten“)', ' an: Rechtsklick auf den Namen › „Profivertrag anbieten“');
  }
}

CHOICE_HANDLERS[FOLLOW_NOTE] = () => ({ text: 'Ohne Folgevertrag verlassen die Spieler den Verein zum 1. Juli.' });
CHOICE_HANDLERS[FOLLOW_OFFER] = (g, ref, choice) => {
  const p = ref.playerId ? g.youthPlayers[ref.playerId] ?? g.players[ref.playerId] : undefined;
  const to = g.clubs[String(ref.data?.club ?? '')];
  if (!p || !to || p.clubId !== g.managedClubId || p.followUp) return { text: 'Das Angebot hat sich erledigt.' };
  if (choice === 'let') {
    p.contract.preContractClubId = to.id;
    return { text: `${p.fullName} unterschreibt einen Vorvertrag bei ${to.name} und wechselt zum 1. Juli. Wir erhalten eine Ausbildungsentschädigung.` };
  }
  return { text: '' };
};

/**
 * 1. Juli vor dem Jahrgangsabschluss (game/dayYouthIntake.ts): Folgeverträge → Profikader,
 * Vorverträge → neuer Verein mit Ausbildungsentschädigung. Rückgabe: Anzahl verarbeitet.
 */
export function followUpSeasonEnd(g: Game, today: string): number {
  if (auto(g)) return 0;
  const club = g.clubs[g.managedClubId];
  if (!club) return 0;
  const year = yearOf(today);
  const up: string[] = [], gone: string[] = [];
  for (const p of lastYearYouth(g)) {
    if (p.followUp) {
      const wage = p.followUp.wage;
      if (promoteYouth(club, p.id, g.players, g.youthPlayers, 99, today).ok) {
        p.contract.weeklyWage = wage;
        delete p.followUp;
        up.push(`• ${p.fullName} (${p.naturalPosition}) – ${fmtWage(wage)}, bis ${fmtDay(p.contract.expiryDate)}`);
      }
      continue;
    }
    const to = p.contract.preContractClubId ? g.clubs[p.contract.preContractClubId] : undefined;
    if (!to || !g.youthPlayers[p.id]) continue;
    const fee = youthCompensation(p, year);
    p.contract.preContractClubId = undefined;
    moveYouth(p, club, to);
    if (!promoteYouth(to, p.id, g.players, g.youthPlayers, 99, today).ok) continue;
    p.contract.expiryDate = `${year + 3}-06-30`;
    p.contract.weeklyWage = Math.max(p.contract.weeklyWage, Math.round(p.overall * 12));
    bookTransfer(club, fee, false, `${p.fullName} (Ausbildungsentschädigung)`, today, true);
    bookTransfer(to, fee, true, `${p.fullName} (Ausbildungsentschädigung)`, today, false);
    recordTransfer(p, club.name, to.name, Math.round(fee * economyScale(year)), today);
    gone.push(`• ${p.fullName} → ${to.name} (Ausbildungsentschädigung ${fmtPrice(fee)})`);
  }
  if (up.length || gone.length) {
    pushMessage(personOf(g).messages, makeMessage({
      date: today, category: 'training', from: 'Leiter Jugendakademie',
      subject: 'A-Jugend: Folgeverträge und Abgänge',
      shortText: `${up.length} mit Profivertrag im Kader${gone.length ? `, ${gone.length} zu anderen Vereinen` : ''}.`,
      bodyText: [up.length ? `Mit Folgevertrag jetzt im Profikader:\n${up.join('\n')}` : '', gone.length ? `Mit Vorvertrag zu anderen Vereinen gewechselt:\n${gone.join('\n')}` : ''].filter(Boolean).join('\n\n'),
    }));
  }
  return up.length + gone.length;
}
