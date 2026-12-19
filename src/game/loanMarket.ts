// =============================================================================
// VERLEIHEN — eigene Spieler an andere Vereine (Wunsch Pascal)
// -----------------------------------------------------------------------------
// • „Zur Leihe anbieten“ (`Player.loanListed`, Spielerprofil/Rechtsklick/Seite
//   Transfermarkt › Leihen): Im Transferfenster melden sich KI-Vereine mit Bedarf auf
//   seiner Position, bei denen er spielen würde, montags und donnerstags mit einem
//   Leihangebot (Laufzeit, Gebühr, Gehaltsanteil, je nach Epoche Kaufoption/Kaufpflicht,
//   Einsatzgarantie, Rückrufklausel).
// • Auch ohne Angebot fragen Vereine nach jungen Ergänzungsspielern (25.7., 17.1.).
// • Antwort in der Nachricht oder unter Transfermarkt › Leihen › Angebote: Annehmen,
//   Bessere Bedingungen fordern (volles Gehalt + Leihgebühr; die KI geht mit oder
//   springt ab), Ablehnen. Frist fünf Tage.
// Nachrichten-Typ `ai_loan_request` (alte Anfragen ohne Bedingungen bleiben gültig).
// =============================================================================
import type { Club, Player } from '../types';
import { assessSquad, GROUP_OF, targetStrength } from '../engine/aiManager';
import { CalendarEngine } from '../engine/calendar';
import { yearOf } from '../engine/economy';
import { aiLoanBid, expectedRole, type LoanTerms, loanMonths, r5k, ROLE_DE, termsLines } from '../engine/loanDeal';
import { makeMessage, pushMessage } from '../engine/messages';
import { fmtPrice, fmtWage } from '../ui/format';
import { isAiClub, squadOf } from './aiClubs';
import { aiForeignRoom } from './aiForeign';
import { borrowedBy, loanCandidates, maxBorrowed } from './aiLoans';
import { noteSquad } from './aiSquadLog';
import { CHOICE_HANDLERS } from './choiceHandlers';
import { inTransferWindow, sellerOf } from './transferTalks';
import { loanLimitBlocker, loanRulesNow, makeLoan, seasonEndOf } from './loanLife';
import { repairSquadLists } from './squads';
import { lendToWorld, pickDest, worldLoanCtx, worldLoanName, worldLoanTaker, type LoanDest } from './aiLoansWorld';
import { worldClubs, type WorldClubInfo } from './worldPool';
import type { Game } from './state';
import { clubSquadSize } from './squadSizeGame';
import { simAiOnly } from './simHuman';
import { personOf } from './person';

export const LOAN_ASK_TYPE = 'ai_loan_request';
const ASK_DAYS = new Set(['07-25', '01-17']);
const sim = (g: Game) => !!(g as { simAutoManage?: boolean }).simAutoManage;
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const dateDe = (iso: string) => CalendarEngine.formatDateDe(iso);

/** Spieler zur Leihe anbieten bzw. zurückziehen. */
export function toggleLoanListed(g: Game, pid: string): string | null {
  const p = g.players[pid];
  if (!p || p.clubId !== g.managedClubId) return 'Nur Spieler deines Kaders.';
  if (p.isYouth) return 'Jugendspieler kannst du nicht verleihen.';
  if (p.loan) return 'Er ist selbst nur ausgeliehen.';
  p.loanListed = p.loanListed ? undefined : true;
  return null;
}

/** Verein mit Bedarf, bei dem der Spieler spielen würde (Leihe ist sonst für ihn uninteressant). */
export function loanTakerFor(g: Game, p: Player, lender: Club, relaxed: boolean, rnd: () => number = Math.random): Club | null {
  const group = GROUP_OF[p.naturalPosition];
  const opts: { c: Club; s: number }[] = [];
  for (const c of Object.values(g.clubs)) {
    if (c.id === lender.id || !isAiClub(g, c) || c.playerIds.length >= clubSquadSize(g, c).max || borrowedBy(g, c) >= maxBorrowed(yearOf(g.calendar.currentDate)) || !aiForeignRoom(g, c, p)) continue;
    if ((c.reputation ?? 60) > (lender.reputation ?? 60) + (relaxed ? 12 : -4)) continue;
    const squad = squadOf(g, c);
    if (expectedRole(p, squad) === 'bench') continue;
    const a = assessSquad(squad, c.tactics?.formation);
    const need = a.groups[group];
    if (p.overall < targetStrength(a, need).min - 3) continue;
    const s = need.score + (p.overall - a.level) * 0.5;
    if (s >= (relaxed ? 2 : 4) && !loanLimitBlocker(g, p, lender, c)) opts.push({ c, s });
  }
  if (!opts.length) return null;
  opts.sort((a, b) => b.s - a.s);
  return opts[Math.min(opts.length - 1, Math.floor(rnd() * Math.min(3, opts.length)))].c;
}

/**
 * Zielverein für einen deiner Spieler wie bei der KI (game/aiLoansWorld.ts `loanDestMix`): Spielerliga
 * oder ein Weltverein eine/zwei Klassen tiefer bzw. im Ausland. Rückgabe: Ligaverein oder Weltverein.
 */
function offerTaker(g: Game, p: Player, own: Club, relaxed: boolean, today: string, rng: () => number): { to: Club; world?: WorldClubInfo } | null {
  const year = yearOf(today);
  const dest = pickDest(year, rng);
  const league = () => { const c = loanTakerFor(g, p, own, relaxed, rng); return c ? { to: c } : null; };
  const world = () => {
    const ctx = worldLoanCtx(g, today);
    const w = worldLoanTaker(g, ctx, p, own, dest === 'liga' ? pickDest(year, rng, true) as Exclude<LoanDest, 'liga'> : dest, rng);
    const c = w ? sellerOf(g, w.id) : undefined;
    return w && c ? { to: c, world: w } : null;
  };
  return dest === 'liga' ? league() ?? world() : world() ?? league();
}

/** Bedingungen eines Weltvereins (Laufzeit bis Saisonende, volles Gehalt; Gebühr, Kaufoption bzw. Kaufpflicht je Epoche). */
function worldBidFor(g: Game, p: Player, today: string, rnd: () => number): LoanTerms {
  const r = loanRulesNow(g);
  const t = aiLoanBid(p, {
    year: r.year, until: seasonEndOf(today), months: loanMonths(today, seasonEndOf(today)), rich: 0.5, need: 0.6, rnd,
    clauses: { ...r.clauses, minApps: false, recall: false }, feeCommon: r.feeCommon, noParent: false, noSublet: false,
  });
  return { ...t, share: 1 };
}

/** Angebot eines KI-Vereins für einen deiner Spieler (Bedingungen nach Epoche und Lage). */
export function aiBidFor(g: Game, p: Player, to: Club, today: string, rnd: () => number = Math.random): LoanTerms {
  const r = loanRulesNow(g);
  const half = Number(today.slice(5, 7)) >= 7 && r.year < 2022 && rnd() < 0.12;
  const two = r.maxSeasons === 2 && Number(today.slice(5, 7)) >= 7 && p.age <= 21 && rnd() < 0.15;
  const end = seasonEndOf(today);
  const until = half ? `${yearOf(today)}-12-31` : two ? `${Number(end.slice(0, 4)) + 1}-06-30` : end;
  const own = g.clubs[g.managedClubId];
  const rich = clamp(((to.reputation ?? 60) - (own?.reputation ?? 60) + 20) / 40, 0, 1);
  const need = clamp(assessSquad(squadOf(g, to), to.tactics?.formation).groups[GROUP_OF[p.naturalPosition]].score / 10, 0, 1);
  return aiLoanBid(p, {
    year: r.year, until, months: loanMonths(today, until), rich, need, rnd, clauses: r.clauses, feeCommon: r.feeCommon,
    noParent: r.parentPlay === 'banned', noSublet: r.sublet === 'banned',
  });
}

const openFor = (g: Game, pid: string) => personOf(g).messages.some((m) => m.eventRef?.type === LOAN_ASK_TYPE && !m.eventRef.resolved && !m.resultText && m.eventRef.playerId === pid);

/** Nachricht mit Leihangebot schreiben. */
function postOffer(g: Game, p: Player, to: Club, t: LoanTerms, today: string, listed: boolean, world?: WorldClubInfo): void {
  const role = world ? (p.overall >= world.strength ? 'start' : 'rotation') : expectedRole(p, squadOf(g, to));
  const name = world ? worldLoanName(g, world) : to.name;
  const lines = termsLines(t, fmtPrice, dateDe, fmtWage(p.contract.weeklyWage * t.share));
  const msg = makeMessage({
    date: today, category: 'transfer', from: 'Sportdirektor', relatedId: p.id,
    subject: `${name} möchte ${p.fullName} ausleihen`,
    shortText: `Bis ${dateDe(t.until)}, ${Math.round(t.share * 100)} % Gehalt${t.fee ? `, ${fmtPrice(t.fee)} Leihgebühr` : ''}${t.optionFee ? `, Kaufoption ${fmtPrice(t.optionFee)}` : ''}${t.obligation ? `, Kaufpflicht ${fmtPrice(t.obligation.fee)}` : ''}.`,
    bodyText: `${listed ? `Auf deine Leihliste hin meldet sich ${name}.` : `${name} fragt an, ob wir ${p.fullName} ausleihen.`} ${p.fullName} (${p.naturalPosition}, ${p.age} J., Stärke ${Math.round(p.overall)}) wäre dort ${ROLE_DE[role]}.\n\n`
      + `Die Bedingungen:\n${lines.map((l) => `• ${l.k}: ${l.v}`).join('\n')}\n\n`
      + `Spielpraxis beschleunigt seine Entwicklung; sein Vertrag bei uns läuft weiter. Du kannst annehmen, bessere Bedingungen fordern (volles Gehalt und eine Leihgebühr – ${to.shortName ?? to.name} kann dann abspringen) oder ablehnen.\n\nOhne Antwort lehnen wir nach fünf Tagen ab.`,
    actionRequired: true,
  });
  msg.choices = [
    { id: 'leihen', label: 'Annehmen', hint: 'zu diesen Bedingungen' },
    ...(t.share < 1 || !t.fee ? [{ id: 'mehr', label: 'Bessere Bedingungen fordern', hint: 'volles Gehalt + Leihgebühr' }] : []),
    { id: 'nein', label: 'Ablehnen' },
  ];
  msg.eventRef = { type: LOAN_ASK_TYPE, playerId: p.id, deadline: CalendarEngine.addDays(today, 5), defaultChoice: 'nein', data: { to: to.id, option: t.optionFee ?? 0, terms: JSON.stringify(t), ...(world ? { world: 1, toName: name } : {}) } };
  pushMessage(personOf(g).messages, msg);
}

/** Täglich: Angebote für deine Leihliste und Anfragen nach jungen Ergänzungsspielern. */
export function loanMarketDaily(g: Game, today: string, rng: () => number = Math.random): void {
  if (simAiOnly(g)) return;
  const own = g.clubs[g.managedClubId];
  if (!own) return;
  const md = today.slice(5);
  // Nur im Fenster und nicht in den letzten Tagen (die Frist muss im Fenster enden).
  if (!inTransferWindow(today) || md >= '08-26' || (md >= '01-26' && md <= '01-31')) return;
  const r = loanRulesNow(g);
  const open = personOf(g).messages.filter((m) => m.eventRef?.type === LOAN_ASK_TYPE && !m.eventRef.resolved && !m.resultText).length;
  if (open >= 3) return;
  const dow = new Date(`${today}T00:00:00Z`).getUTCDay();
  if (dow === 1 || dow === 4) {
    for (const p of squadOf(g, own).filter((x) => x.loanListed && !x.loan && !openFor(g, x.id))) {
      if (rng() > 0.25 + 0.4 * r.frequency) continue;
      const o = offerTaker(g, p, own, true, today, rng);
      if (!o) continue;
      postOffer(g, p, o.to, o.world ? worldBidFor(g, p, today, rng) : aiBidFor(g, p, o.to, today, rng), today, true, o.world);
      return;
    }
  }
  if (!ASK_DAYS.has(md) || own.playerIds.length <= clubSquadSize(g, own).min || open) return;
  if (rng() > 0.35 + 0.4 * r.frequency) return;
  for (const p of loanCandidates(g, own, today)) {
    if (openFor(g, p.id)) continue;
    const o = offerTaker(g, p, own, false, today, rng);
    if (!o) continue;
    postOffer(g, p, o.to, o.world ? worldBidFor(g, p, today, rng) : aiBidFor(g, p, o.to, today, rng), today, false, o.world);
    return;
  }
}

/** Bedingungen aus der Nachricht (alte Anfragen: volle Gehaltsübernahme, ggf. Kaufoption). */
export function offerTerms(g: Game, data: Record<string, number | string> | undefined, today: string): LoanTerms {
  try { if (data?.terms) return JSON.parse(String(data.terms)) as LoanTerms; } catch { /* alte Anfrage */ }
  const option = Number(data?.option ?? 0);
  return { until: seasonEndOf(today), fee: 0, share: 1, optionFee: option || undefined };
}

CHOICE_HANDLERS[LOAN_ASK_TYPE] = (g, ref, choice) => {
  const p = ref.playerId ? g.players[ref.playerId] : undefined;
  const own = g.clubs[g.managedClubId];
  const world = Number(ref.data?.world ?? 0) === 1 ? worldClubs(g).get(String(ref.data?.to ?? '')) : undefined;
  const to = g.clubs[String(ref.data?.to ?? '')] ?? (world ? sellerOf(g, world.id) : undefined);
  if (choice === 'nein') return { text: `${to?.shortName ?? 'Der Verein'} sucht sich eine andere Lösung.` };
  if (!p || !own || !to || p.clubId !== own.id || p.loan) return { text: 'Die Leihe ist nicht mehr möglich.' };
  const today = g.calendar.currentDate;
  let t = offerTerms(g, ref.data, today);
  if (choice === 'option') t = { ...t, optionFee: Number(ref.data?.option ?? 0) || t.optionFee }; // alte Nachrichten
  else if (choice === 'leihen' && !ref.data?.terms) t = { ...t, optionFee: undefined };
  if (world) {
    // Weltverein (2. Liga abwärts, Ausland): Leihe wie bei der KI, game/aiLoansWorld.ts.
    if (choice === 'mehr') {
      const fee = r5k(Math.max(t.fee * 1.5, p.contract.transferValue * 0.05, 5000));
      if (Math.random() >= 0.45) return { text: `${worldLoanName(g, world)} ist das zu teuer – die Anfrage ist vom Tisch.` };
      t = { ...t, share: 1, fee };
    }
    lendToWorld(g, p, own, world, today, t.until, { fee: t.fee, optionFee: t.optionFee, obligation: t.obligation });
    noteSquad(g, 'loansFromYou');
    repairSquadLists(g);
    return { text: `${p.fullName} spielt bis ${dateDe(t.until)} für ${worldLoanName(g, world)} (volles Gehalt${t.fee ? `, ${fmtPrice(t.fee)} Leihgebühr` : ''}${t.optionFee ? `, Kaufoption ${fmtPrice(t.optionFee)}` : ''}${t.obligation ? `, Kaufpflicht ${fmtPrice(t.obligation.fee)}` : ''}).` };
  }
  const block = loanLimitBlocker(g, p, own, to);
  if (block) return { text: `Die Leihe ist nicht möglich: ${block}` };
  if (choice === 'mehr') {
    // Volles Gehalt und eine Leihgebühr: Wer den Spieler dringend braucht, geht mit.
    const need = clamp(assessSquad(squadOf(g, to), to.tactics?.formation).groups[GROUP_OF[p.naturalPosition]].score / 10, 0, 1);
    const fee = r5k(Math.max(t.fee * 1.5, p.contract.transferValue * 0.05, 5000));
    const accept = Math.random() < 0.3 + need * 0.4 && fee <= Math.max(0, to.finances.transferBudget);
    if (!accept) return { text: `${to.shortName ?? to.name} ist das zu teuer – die Anfrage ist vom Tisch.` };
    t = { ...t, share: 1, fee };
  }
  makeLoan(g, p, own, to, today, t);
  noteSquad(g, 'loansFromYou');
  repairSquadLists(g);
  return { text: `${p.fullName} spielt bis ${dateDe(t.until)} für ${to.name} (${Math.round(t.share * 100)} % Gehalt${t.fee ? `, ${fmtPrice(t.fee)} Leihgebühr` : ''}${t.optionFee ? `, Kaufoption ${fmtPrice(t.optionFee)}` : ''}).` };
};
