// =============================================================================
// ANGEBOTE VON BERATERN (Wunsch Pascal 12/2026)
// -----------------------------------------------------------------------------
// Berater suchen für ihre Klienten selbst einen neuen Verein und melden sich über
// das Newscenter – selten und nur, wenn es wirklich passt:
//   • Zeit: im Transferfenster (Juli/August, Januar); die mächtigen Berater schon
//     einige Wochen vorher (Juni, ab 10. Dezember); ab 1996 auch für Klienten, deren
//     Vertrag am 30.6. ausläuft („er ist im Sommer frei und will zu euch“).
//   • Spieler: besser als dein schwächster Stammspieler auf seiner Position, will
//     zu dir (Reiz ≥ 52, keine Absage), Ablöse und Gehalt passen ungefähr ins Budget.
//   • Berater: mit gemeinsamen Abschlüssen und gutem Verhältnis deutlich häufiger;
//     ein zerrüttetes Verhältnis bringt keine Angebote.
//   • Jedes Angebot senkt die Wahrscheinlichkeit weiterer im selben Fenster (× 0,75).
// Prüfung zweimal je Woche (Montag, Donnerstag), erst ab 1988 (persönliche Manager).
// Annehmen startet das normale Transfergespräch (game/transferTalks.ts `startTalk`).
// Außerdem heilt hier ein zerrüttetes Verhältnis langsam (+2 je Monat bis 0), damit
// Superberater den Spielspaß nicht dauerhaft verderben.
// Daten des Managers gebündelt im Schreibtisch `deskOf` (game/agents.ts).
// =============================================================================
import { agentRelationWord } from '../data/agents';
import { GROUP_OF } from '../engine/aiManager';
import { CalendarEngine } from '../engine/calendar';
import { yearOf } from '../engine/economy';
import { makeMessage, pushMessage } from '../engine/messages';
import { monthsLeft } from '../engine/contractTalks';
import { hash01 } from '../engine/transferMarket';
import type { Player } from '../types';
import { fmtPrice, fmtWage } from '../ui/format';
import { Agent, agentFor, agentKindLabel, agentPower, dealsWith, deskOf, noteAgent, relOf } from './agents';
import { CHOICE_HANDLERS } from './choiceHandlers';
import { wishesFor } from './playerWishesGame';
import type { Game } from './state';
import { windowKeyOf } from './transferLog';
import { refusesClub } from './transferRefusal';
import { startTalk, talkBlocker, talkFor } from './transferTalks';
import { simAiOnly } from './simHuman';
import { personOf } from './person';

export const AGENT_OFFER = 'agent_offer';
const FROM_YEAR = 1988;
const STARTERS: Record<string, number> = { TW: 1, IV: 2, RV: 1, LV: 1, ZM: 3, RF: 1, LF: 1, ST: 2 };

type Phase = 'window' | 'early' | 'free' | null;

/** Angebotszeit am Tag: im Fenster, kurz davor (nur mächtige Berater) oder Vertragsende-Hinweise. */
export function offerPhase(date: string): Phase {
  const m = Number(date.slice(5, 7)), d = Number(date.slice(8, 10));
  if (m === 7 || m === 8 || m === 1) return 'window';
  if (m === 6 || (m === 12 && d >= 10)) return 'early';
  if (m >= 2 && m <= 5 && yearOf(date) >= 1996) return 'free';
  return null;
}

/** Schwächster Stammspieler je Bereich deines Kaders (Maßstab „wirklich interessant“). */
function weakestStarters(g: Game): Record<string, number> {
  const own = g.clubs[g.managedClubId];
  const squad = own.playerIds.map((id) => g.players[id]).filter((p): p is Player => !!p && !p.isYouth);
  const out: Record<string, number> = {};
  for (const [grp, n] of Object.entries(STARTERS)) {
    const ovs = squad.filter((p) => GROUP_OF[p.naturalPosition] === grp).map((p) => p.overall).sort((a, b) => b - a);
    out[grp] = ovs.length >= n ? ovs[n - 1] : 0;
  }
  return out;
}

interface Cand { p: Player; a: Agent; w: number; free: boolean }

function candidates(g: Game, phase: Exclude<Phase, null>, today: string, offered: Set<string>): Cand[] {
  const own = g.clubs[g.managedClubId];
  const year = yearOf(today);
  const weak = weakestStarters(g);
  const wages = own.playerIds.reduce((s, id) => s + (g.players[id]?.contract.weeklyWage ?? 0), 0);
  const room = own.finances.wageBudget > 0 ? own.finances.wageBudget * 1.1 - wages : Infinity;
  const out: Cand[] = [];
  for (const p of Object.values(g.players)) {
    if (p.clubId === own.id || p.isYouth || p.loan || p.age > 32 || offered.has(p.id) || !g.clubs[p.clubId]) continue;
    const grp = GROUP_OF[p.naturalPosition];
    if (p.overall < (weak[grp] ?? 0) + 2) continue; // nur echte Verstärkungen
    const free = year >= 1996 && monthsLeft(today, p.contract.expiryDate) <= 6;
    if (phase === 'free' && !free) continue;
    if (!free && p.contract.transferValue > own.finances.transferBudget * 1.1) continue;
    if (p.contract.weeklyWage > room) continue;
    const a = agentFor(g, p);
    if (!a) continue;
    const pow = agentPower(a, year);
    const rel = relOf(g, a);
    if (rel <= -40) continue; // zerrüttet: kein Angebot
    if (phase === 'early' && pow < 0.55) continue; // früh melden sich nur die großen Berater
    const w = pow * (1 + 0.6 * Math.min(5, dealsWith(g, a))) * Math.max(0.2, 1 + rel / 100) * (1 + (p.overall - (weak[grp] ?? 0)) / 10);
    out.push({ p, a, w, free });
  }
  return out.sort((x, y) => y.w - x.w).slice(0, 12);
}

/** Wahrscheinlichkeit eines Angebots je Prüftag. */
export function offerChance(g: Game, year: number, n: number): number {
  const desk = deskOf(g);
  const deals = Object.values(desk.deals).reduce((s, x) => s + x, 0);
  const era = year < 1996 ? 0.5 : year < 2010 ? 0.85 : 1;
  return 0.09 * era * (1 + 0.15 * Math.min(6, deals)) * Math.pow(0.75, n);
}

/** Täglich aus game/day.ts. */
export function agentOffersDaily(g: Game, today: string): void {
  if (!g.clubs[g.managedClubId] || simAiOnly(g)) return;
  const year = yearOf(today);
  if (year < FROM_YEAR) return;
  if (today.slice(8, 10) === '01') healRelations(g, today);
  const phase = offerPhase(today);
  const dow = new Date(`${today}T00:00:00Z`).getUTCDay();
  if (!phase || (dow !== 1 && dow !== 4)) return;
  const desk = deskOf(g);
  const key = windowKeyOf(today);
  if (desk.offers?.key !== key) desk.offers = { key, n: 0, pids: [] };
  const st = desk.offers;
  if (hash01(`${g.managedClubId}|agoffer|${today}`) >= offerChance(g, year, st.n)) return;
  const list = candidates(g, phase, today, new Set(st.pids));
  const own = g.clubs[g.managedClubId];
  // Erst die teure Prüfung „will er zu dir?“ – nur für die wenigen Besten.
  const ok = list.filter((c) => {
    if (talkFor(g, c.p.id) || talkBlocker(g, c.p)) return false;
    const w = wishesFor(g, c.p, own, { freeAgent: c.free });
    return !w.appeal.dealBreaker && w.appeal.score >= 52 && !refusesClub(c.p, own, w);
  });
  if (!ok.length) return;
  const sum = ok.reduce((s, c) => s + c.w, 0);
  let x = hash01(`${g.managedClubId}|agpick|${today}`) * sum;
  const c = ok.find((y) => (x -= y.w) < 0) ?? ok[0];
  st.n += 1;
  st.pids.push(c.p.id);
  sendOffer(g, c, today, phase);
}

function sendOffer(g: Game, c: Cand, today: string, phase: Exclude<Phase, null>): void {
  const { p, a } = c;
  const club = g.clubs[p.clubId];
  const own = g.clubs[g.managedClubId];
  const w = wishesFor(g, p, own, { freeAgent: c.free });
  const deals = dealsWith(g, a);
  const known = deals ? `Wir haben schon ${deals === 1 ? 'einmal' : `${deals}-mal`} gut zusammengearbeitet. ` : '';
  const when = c.free ? `Sein Vertrag bei ${club?.name ?? 'seinem Verein'} läuft am 30.06. aus – er ist im Sommer ablösefrei.`
    : phase === 'early' ? 'Ich melde mich vor dem Transferfenster, damit Sie in Ruhe planen können.'
      : `Er steht bei ${club?.name ?? 'seinem Verein'} unter Vertrag bis ${p.contract.expiryDate.slice(0, 4)}, Marktwert etwa ${fmtPrice(p.contract.transferValue)}.`;
  const msg = makeMessage({
    date: today, category: 'transfer', from: `${a.name}${a.agency ? ` (${a.agency})` : ''}`, relatedId: p.id, actionRequired: true,
    subject: `${agentKindLabel(a)} ${a.name} bietet dir ${p.fullName} an`,
    shortText: `${p.age} Jahre, ${p.naturalPosition}, Stärke ${p.overall} – ${c.free ? 'im Sommer ablösefrei' : 'hat Interesse an deinem Verein'}.`,
    bodyText: `${known}Mein Klient ${p.fullName} (${p.age}, ${p.naturalPosition}) hat Interesse an ${own.name}. ${when}\n\n`
      + `Seine Vorstellung: rund ${fmtWage(w.demand.ask)}${w.demand.agentFee ? `, dazu meine Provision von etwa ${fmtPrice(w.demand.agentFee)}` : ''}.\n\n`
      + `Euer Verhältnis: ${agentRelationWord(relOf(g, a))}. Sagst du zu, beginnt das Gespräch unter Transfers › Verhandlungen.`,
  });
  msg.choices = [{ id: 'gespraech', label: 'Gespräch aufnehmen' }, { id: 'nein', label: 'Kein Interesse' }];
  msg.eventRef = { type: AGENT_OFFER, playerId: p.id, deadline: CalendarEngine.addDays(today, 7), defaultChoice: 'nein', data: { agent: a.id } };
  pushMessage(personOf(g).messages, msg);
}

CHOICE_HANDLERS[AGENT_OFFER] = (g, ref, choice) => {
  const p = ref.playerId ? g.players[ref.playerId] : undefined;
  const a = p ? agentFor(g, p) : null;
  if (!p) return { text: 'Der Spieler ist nicht mehr verfügbar.' };
  if (choice !== 'gespraech') return { text: `${a?.name ?? 'Der Berater'} nimmt die Absage zur Kenntnis.` };
  const free = yearOf(g.calendar.currentDate) >= 1996 && monthsLeft(g.calendar.currentDate, p.contract.expiryDate) <= 6;
  const t = startTalk(g, p.id, { preContract: free });
  if (typeof t === 'string') return { text: t };
  // Er kam selbst auf dich zu: etwas mehr Geduld am Tisch, und der Berater merkt sich das Interesse.
  t.pPatience = Math.min(100, t.pPatience + 10);
  noteAgent(g, a, 2, `Angebot für ${p.fullName} aufgegriffen`);
  return { text: `Das Gespräch über ${p.fullName} läuft – unter Transfers › Verhandlungen.` };
};

/** Zerrüttete Verhältnisse heilen langsam (+2 je Monat bis 0), damit niemand dauerhaft gesperrt bleibt. */
function healRelations(g: Game, _today: string): void {
  const d = deskOf(g);
  for (const [id, r] of Object.entries(d.rel)) if (r < 0) d.rel[id] = Math.min(0, r + 2);
}
