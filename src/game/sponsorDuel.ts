// =============================================================================
// SPONSOR-EREIGNISSE AM VERHANDLUNGSTISCH (Wunsch Pascal 19.12.2026: „die Verhandlungen
// sollen normal aussehen, nicht solch ein Popup, sondern wie bei Spielern – und mehr
// Möglichkeiten als nur eine Meisterprämie“; Mockups 05–07).
// -----------------------------------------------------------------------------
// „Verhandeln“ bei vorzeitiger Verlängerung (ein Partner) oder Abwerbeangebot (bisheriger
// Partner und Herausforderer zugleich) öffnet den Verhandlungstisch. Dieselbe Rechnung wie
// bei jedem Sponsor (engine/sponsorNegotiation.ts): Jahresbetrag, Laufzeit, alle Prämien,
// Klauseln streichen, Verlängerungsoption, Gegenleistungen. Beim Abwerbeangebot geht eine
// Forderung an beide; wer überboten wird, legt nach (bis zu seiner verdeckten Grenze). Der
// bisherige Partner hat dabei mehr Spielraum (`SponsorBase.stretch`, je nach Stimmung).
// Höchstens SPONSOR_MAX_ROUNDS Runden; leere Geduld = die Firma steigt aus. Nach der letzten
// Runde liegen die Angebote bis zur Frist des Ereignisses. Zustand: `SponsorEvent.duel`.
// Ersetzt die frühere Bieterrunde im Fenster (sponsorBidding.ts / BiddingPanel).
// Abwerbung (Wunsch Pascal 19.12.2026): vor der ersten Runde wählbar, ob du mit beiden
// gleichzeitig verhandelst (`mode` 'joint': eine Forderung an beide, sie überbieten sich –
// aber jede Firma hat eigene Vorlieben (`firmPrio`), passt die gemeinsame Forderung nicht
// dazu, kostet das zusätzlich Geduld) oder dir getrennte Angebote geben lässt ('separate':
// je Firma eigene Forderung und eigene Runden, niemand legt von selbst nach).
// Bildschirm: screens/negotiation/SponsorDuelTalk.tsx.
// =============================================================================
import { SPONSOR_OPEN, SPONSOR_REPLY } from '../data/sponsorTalkLines';
import { SLOT_BY_ID } from '../data/sponsorCatalog';
import { economyScale, yearOf } from '../engine/economy';
import {
  BONUS_KEYS, buildSponsorDemand, extraOpen, openTerms, SPONSOR_EXTRAS, SPONSOR_MAX_ROUNDS, sponsorAnswer, type SponsorBase, sponsorCost,
  type SponsorNegCtx, type SponsorTerms, termsClauses,
} from '../engine/sponsorNegotiation';
import { clauseFixed } from '../engine/sponsorship';
import { hash01 } from '../engine/transferMarket';
import type { SponsorBonuses, SponsorClause, SponsorDealOffer, SponsorIndustry } from '../types/sponsor';
import { fmtDM } from '../ui/format';
import { log, signDirect, syncLegacy } from './sponsorGame';
import { staffAccuracy } from './contractCtx';
import { dealOf, replaceDeal, sponsorEventById, type SponsorEvent } from './sponsorEvents';
import { moodOf, nudgeMood } from './sponsorMood';
import { sponsorCtx, type SponsorTalkLog, sponsorTermsLine } from './sponsorTalk';
import type { Game } from './state';

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const OPTION_SLOTS = new Set(['brust', 'ausruester', 'premium', 'copartner']);

export interface DuelFirm {
  side: 'old' | 'new';
  partner: string;
  industry: SponsorIndustry;
  country: string;
  base: SponsorBase;
  /** Aktuelles Angebot der Firma. */
  ask: SponsorTerms;
  patience: number;
  start: number;
  /** Hat deine letzte Forderung angenommen (würde so unterschreiben). */
  agreed?: boolean;
  out?: boolean;
  /** Getrennte Verhandlung: gespielte Runden mit dieser Firma. */
  rounds?: number;
}

/** Wie verhandelt wird (nur Abwerbung): gemeinsam mit beiden oder getrennte Angebote. Fehlt = gemeinsam. */
export type DuelMode = 'joint' | 'separate';

/** Deine Forderung an alle Firmen am Tisch: Klauseln werden je Art gestrichen. */
export interface DuelDemand {
  value: number;
  years: number;
  bonuses: SponsorBonuses;
  /** Klauselarten, die du streichen willst. */
  dropKinds: string[];
  option: boolean;
  add?: SponsorTerms['add'];
}

export interface SponsorDuelState {
  round: number;
  firms: DuelFirm[];
  log: SponsorTalkLog[];
  status: 'open' | 'agreed' | 'failed';
  mode?: DuelMode;
  endNote?: string;
  /** Abschluss: mit wem, zu welchen Bedingungen. */
  deal?: { side: DuelFirm['side']; terms: SponsorTerms };
  /** Laufender Vertrag beim Öffnen (Jahresbetrag, Restlaufzeit) – für den Vergleich nach dem Abschluss. */
  prev?: { value: number; yearsLeft: number; bonuses?: SponsorBonuses };
}

const pick = (list: string[], seed: string) => list[Math.floor(hash01(seed) * list.length) % list.length];
const say = (s: SponsorDuelState, d: string, who: SponsorTalkLog['who'] | 'old' | 'new', text: string) => {
  s.log.push({ d, who: who as SponsorTalkLog['who'], text });
  if (s.log.length > 40) s.log.splice(0, s.log.length - 40);
};

function baseFromOffer(o: SponsorDealOffer, interest: number, renewal: boolean): SponsorBase {
  const def = SLOT_BY_ID[o.slot];
  const option = o.clauses.some((k) => k.kind === 'option');
  return {
    value: o.annualValue, years: o.years, range: [Math.min(def.years[0], o.years), Math.max(def.years[1], o.years, 6)], bonuses: { ...o.bonuses },
    clauses: o.clauses.filter((k) => k.kind !== 'option').map((k) => ({ ...k })), option, optionOk: option || OPTION_SLOTS.has(o.slot),
    interest, renewal: renewal || undefined,
  };
}

const ctxOf = (g: Game, e: SponsorEvent, f: DuelFirm) => sponsorCtx(g, `duel|${e.id}|${f.side}`);

/** Verhandlung eröffnen bzw. fortsetzen (Knopf „Verhandeln“ im Ereignis). */
export function openDuel(g: Game, id: string): SponsorDuelState | null {
  const e = sponsorEventById(g, id);
  const c = e && g.clubs[e.clubId];
  const d = e && dealOf(g, e);
  if (!e || !c || !d || (e.kind !== 'poach' && e.kind !== 'extend') || !e.offer) return null;
  if (e.duel) return e.duel;
  if (e.status !== 'open') return null;
  const today = g.calendar.currentDate;
  const m = moodOf(g, c, d).mood / 100;
  const firms: DuelFirm[] = [];
  const patienceFor = (i: number) => Math.round(clamp(50 + 70 * i, 50, 120));
  if (e.kind === 'extend') {
    const interest = clamp(0.25 + m * 0.6, 0.2, 0.95);
    const base = baseFromOffer(e.offer, interest, true);
    firms.push({ side: 'old', partner: d.partner, industry: d.industry, country: d.country, base, ask: openTerms(base), patience: patienceFor(interest) + 10, start: patienceFor(interest) + 10 });
  } else {
    const ch = e.offer;
    // Bisheriger Partner: heutige Bedingungen, aber Spielraum bis über das Gebot des Herausforderers (je nach Stimmung).
    const cur: SponsorDealOffer = { ...ch, partner: d.partner, industry: d.industry, country: d.country, annualValue: d.annualValue, years: Math.max(3, d.yearsLeft), bonuses: { ...d.bonuses }, clauses: d.clauses.map((k) => ({ ...k })) };
    const reach = Math.max(ch.annualValue * (0.94 + m * 0.2), d.annualValue * (1.1 + m * 0.3)) * (0.97 + hash01(`duel|${e.id}|old`) * 0.06);
    const oldInterest = clamp(0.3 + m * 0.6, 0.2, 0.95);
    const oldBase: SponsorBase = { ...baseFromOffer(cur, oldInterest, true), stretch: Math.max(1, reach / Math.max(1, d.annualValue) / 1.12) };
    firms.push({ side: 'old', partner: d.partner, industry: d.industry, country: d.country, base: oldBase, ask: openTerms(oldBase), patience: patienceFor(oldInterest), start: patienceFor(oldInterest) });
    const newBase = baseFromOffer(ch, ch.interest, false);
    firms.push({ side: 'new', partner: ch.partner, industry: ch.industry, country: ch.country, base: newBase, ask: openTerms(newBase), patience: patienceFor(ch.interest), start: patienceFor(ch.interest) });
  }
  const s: SponsorDuelState = { round: 0, firms, log: [], status: 'open', prev: { value: d.annualValue, yearsLeft: d.yearsLeft, bonuses: { ...d.bonuses } } };
  const unit = economyScale(yearOf(today));
  for (const f of firms) {
    say(s, today, f.side, pick(f.side === 'old' ? SPONSOR_OPEN.renewal : SPONSOR_OPEN.fresh, `${e.id}|${f.side}|o`));
    say(s, today, f.side, `„Unser Angebot: ${sponsorTermsLine(f.ask, f.base, unit)}.“`);
  }
  e.duel = s;
  e.seen = true;
  return s;
}

export const duelMode = (s: SponsorDuelState): DuelMode => s.mode ?? 'joint';
/** Gespielte Runden einer Firma (getrennt) bzw. am ganzen Tisch (gemeinsam). */
export const firmRounds = (s: SponsorDuelState, f: DuelFirm): number => (duelMode(s) === 'separate' ? f.rounds ?? 0 : s.round);
/** Die Art lässt sich nur vor der ersten Forderung wählen. */
export const duelModeOpen = (s: SponsorDuelState): boolean => s.status === 'open' && s.firms.length > 1 && s.round === 0 && s.firms.every((f) => !f.rounds);

export function setDuelMode(g: Game, id: string, mode: DuelMode): boolean {
  const s = sponsorEventById(g, id)?.duel;
  if (!s || !duelModeOpen(s)) return false;
  s.mode = mode;
  return true;
}

/** Was einer Firma besonders wichtig ist (fest je Ereignis und Firma): Laufzeit, eine ungeliebte Prämie, eine Klausel. */
export interface FirmPrio { years: number; hate: (typeof BONUS_KEYS)[number]; keep?: string }
export function firmPrio(e: SponsorEvent, f: DuelFirm): FirmPrio {
  const h = (k: string) => hash01(`duel|${e.id}|${f.side}|prio|${k}`);
  const [lo, hi] = f.base.range;
  const years = clamp(f.base.years + (h('y') < 0.5 ? -1 : 1) * Math.round(h('y2') * 2), lo, hi);
  const hate = BONUS_KEYS[Math.floor(h('b') * BONUS_KEYS.length) % BONUS_KEYS.length];
  const free = f.base.clauses.filter((k) => !clauseFixed(k));
  return { years, hate, keep: free.length ? free[Math.floor(h('k') * free.length) % free.length].kind : undefined };
}

/** Wie weit eine Forderung an den Vorlieben einer Firma vorbeigeht (0 … 1) und woran es hakt. */
function prioMiss(e: SponsorEvent, f: DuelFirm, dem: DuelDemand): { miss: number; why?: 'years' | 'bonus' | 'clause' } {
  const p = firmPrio(e, f);
  const parts: [number, 'years' | 'bonus' | 'clause'][] = [
    [Math.min(1, Math.abs(dem.years - p.years) * 0.3), 'years'],
    [(dem.bonuses[p.hate] ?? 0) > (f.ask.bonuses[p.hate] ?? 0) ? 0.45 : 0, 'bonus'],
    [p.keep && dem.dropKinds.includes(p.keep) ? 0.5 : 0, 'clause'],
  ];
  const miss = Math.min(1, parts.reduce((a, [v]) => a + v, 0));
  const top = parts.reduce((a, b) => (b[0] > a[0] ? b : a));
  return { miss, why: top[0] > 0 ? top[1] : undefined };
}

const MISS_LINE: Record<'years' | 'bonus' | 'clause', string> = {
  years: '„Die Laufzeit passt uns so nicht – und mit der Konkurrenz am Tisch kommen wir Ihnen da nicht entgegen.“',
  bonus: '„Diese Prämie wollen wir nicht. Dass Sie uns dieselbe Forderung stellen wie der Konkurrenz, gefällt uns nicht.“',
  clause: '„Diese Klausel ist uns wichtig. Eine Forderung für alle zugleich nimmt darauf keine Rücksicht.“',
};

/** Deine gemeinsame Forderung in die Bedingungen einer Firma übersetzen. */
export function termsFor(f: DuelFirm, dem: DuelDemand): SponsorTerms {
  const b = f.base;
  const bonuses: SponsorBonuses = {};
  for (const k of BONUS_KEYS) { const v = Math.max(0, Math.round((dem.bonuses[k] ?? 0) / 500) * 500); if (v > 0) bonuses[k] = v; }
  const add = SPONSOR_EXTRAS.filter((k) => dem.add?.includes(k) && extraOpen(b, k));
  return {
    value: Math.max(500, Math.round(dem.value / 500) * 500), years: clamp(Math.round(dem.years), b.range[0], b.range[1]), bonuses,
    drop: b.clauses.map((k, i) => (dem.dropKinds.includes(k.kind) && !clauseFixed(k) ? i : -1)).filter((i) => i >= 0),
    option: b.optionOk && dem.option, add: add.length ? add : undefined,
  };
}

/** Größter Jahresbetrag, den die Firma bei sonst gleichen Bedingungen noch trägt. */
function maxValue(g: Game, e: SponsorEvent, f: DuelFirm, t: SponsorTerms): number {
  const ctx = ctxOf(g, e, f);
  const lim = buildSponsorDemand(f.base, ctx).limit;
  let lo = t.value, hi = t.value * 3;
  if (sponsorCost({ ...t, value: lo }, f.base, ctx) > lim) return lo;
  for (let i = 0; i < 30; i++) { const mid = (lo + hi) / 2; if (sponsorCost({ ...t, value: mid }, f.base, ctx) <= lim) lo = mid; else hi = mid; }
  return Math.floor(lo / 500) * 500;
}

export interface DuelResult { done: boolean; text: string }

/** Eine Runde: Forderung an alle Firmen am Tisch (gemeinsam) bzw. an die Firma `side` (getrennt). */
export function sendDuelDemand(g: Game, id: string, dem: DuelDemand, side?: DuelFirm['side']): DuelResult {
  const e = sponsorEventById(g, id);
  const s = e?.duel;
  const c = e && g.clubs[e.clubId];
  if (!e || !s || !c || s.status !== 'open' || e.status !== 'open') return { done: true, text: 'Keine Verhandlung offen.' };
  const sep = duelMode(s) === 'separate' && s.firms.length > 1;
  const target = sep ? s.firms.find((f) => f.side === side && !f.out) : undefined;
  if (sep && !target) return { done: false, text: 'Wähle oben die Firma, an die die Forderung geht.' };
  if (target ? (target.rounds ?? 0) >= SPONSOR_MAX_ROUNDS : s.round >= SPONSOR_MAX_ROUNDS) {
    return { done: false, text: target ? `Mit ${target.partner} sind alle Runden gespielt – nimm ein Angebot an oder entscheide später.` : 'Alle Runden sind gespielt – nimm ein Angebot an oder entscheide später.' };
  }
  const today = g.calendar.currentDate;
  const unit = economyScale(yearOf(today));
  if (target) { target.rounds = (target.rounds ?? 0) + 1; s.round = Math.max(...s.firms.map((f) => f.rounds ?? 0)); } else s.round += 1;
  const live = target ? [target] : s.firms.filter((f) => !f.out);
  const line = sponsorTermsLine(termsFor(live[0], dem), live[0].base, unit);
  say(s, today, 'du', target ? `Forderung an ${target.partner.split(' ')[0]}: ${line}.` : live.length > 1 ? `Forderung an beide: ${line}.` : `Forderung: ${line}.`);
  const joint = !target && live.length > 1;
  for (const f of live) {
    const t = termsFor(f, dem);
    const ctx = ctxOf(g, e, f);
    const ans = sponsorAnswer(t, f.base, ctx, f.ask, target ? target.rounds! : s.round);
    const seed = `${e.id}|${f.side}|${s.round}`;
    f.agreed = false;
    if (ans.accepted) {
      f.ask = t; f.agreed = true;
      say(s, today, f.side, live.length > 1 ? '„Einverstanden – so würden wir unterschreiben.“' : pick(SPONSOR_REPLY.accept, seed));
      continue;
    }
    f.patience -= ans.patienceLoss;
    // Gemeinsam: eine Forderung für beide trifft nicht jede Vorliebe – das kostet zusätzlich Geduld.
    if (joint) {
      const pm = prioMiss(e, f, dem);
      if (pm.miss > 0) f.patience -= Math.round(4 + 14 * pm.miss);
      if (pm.why && pm.miss >= 0.3 && f.patience > 0) say(s, today, f.side, MISS_LINE[pm.why]);
    }
    if (f.patience <= 0) { f.out = true; say(s, today, f.side, pick(SPONSOR_REPLY.breakoff, seed)); continue; }
    if (ans.counter) f.ask = ans.counter;
    say(s, today, f.side, pick(SPONSOR_REPLY[ans.kind], seed));
  }
  // Wer überboten wird, legt nach – bis zu seiner Grenze.
  const still = s.firms.filter((f) => !f.out);
  if (joint && still.length > 1) {
    for (const f of still) {
      if (f.agreed) continue;
      const best = Math.max(...still.filter((x) => x !== f).map((x) => x.ask.value));
      if (f.ask.value >= best) continue;
      const v = Math.min(maxValue(g, e, f, f.ask), Math.round(best * 1.015 / 500) * 500);
      if (v > f.ask.value) { f.ask = { ...f.ask, value: v }; say(s, today, f.side, `„Wir legen nach: ${fmtDM(Math.round(v * unit))} pro Jahr.“`); }
    }
  }
  for (const f of live) if (!f.out && !f.agreed) say(s, today, f.side, `„Unser Vorschlag: ${sponsorTermsLine(f.ask, f.base, unit)}.“`);
  if (!still.length) {
    s.status = 'failed';
    s.endNote = e.kind === 'poach' ? 'Beide sind ausgestiegen – es bleibt beim bisherigen Vertrag.' : `${e.partner} lässt die Verlängerung fallen. Der Vertrag läuft wie bisher.`;
    say(s, today, 'info', s.endNote);
    const d = dealOf(g, e);
    if (d) nudgeMood(d, -6);
    close(g, e, s.endNote);
    return { done: true, text: s.endNote };
  }
  // Ein einzelner Partner (Verlängerung) unterschreibt sofort, wenn er zustimmt – wie an jedem Sponsortisch.
  if (s.firms.length === 1 && s.firms[0].agreed) return acceptDuel(g, id, 'old');
  return { done: false, text: '' };
}

function close(g: Game, e: SponsorEvent, text: string): void {
  const c = g.clubs[e.clubId];
  e.status = 'done'; e.outcome = text; e.seen = true; e.bid = undefined;
  if (c) log(c, g.calendar.currentDate, `${e.partner}: ${text}`);
}

/** Angebot einer Firma annehmen (zu ihren aktuellen Bedingungen). */
export function acceptDuel(g: Game, id: string, side: DuelFirm['side']): DuelResult {
  const e = sponsorEventById(g, id);
  const s = e?.duel;
  const c = e && g.clubs[e.clubId];
  const d = e && dealOf(g, e);
  const f = s?.firms.find((x) => x.side === side);
  if (!e || !s || !c || !d || !f || s.status !== 'open' || e.status !== 'open') return { done: true, text: 'Keine Verhandlung offen.' };
  if (f.out) return { done: false, text: `${f.partner} ist ausgestiegen.` };
  const today = g.calendar.currentDate;
  const t = f.ask;
  const clauses: SponsorClause[] = termsClauses(t, f.base);
  const offerOf = (o: SponsorDealOffer): SponsorDealOffer => ({ ...o, annualValue: t.value, years: t.years, bonuses: { ...t.bonuses }, clauses });
  let text: string;
  if (e.kind === 'extend') {
    const err = signDirect(g, c, offerOf(e.offer!), today);
    if (err) return { done: false, text: err };
    nudgeMood(d, 4);
    text = `Nach Verhandlung verlängert: ${t.years} weitere Jahre ab der nächsten Saison.`;
  } else if (side === 'new') {
    const err = replaceDeal(g, c, d, offerOf(e.offer!), today);
    if (err) return { done: false, text: err };
    text = `${f.partner} übernimmt die Fläche nach der Verhandlung sofort.`;
  } else {
    // Bisheriger Partner bleibt zu neuen Bedingungen, gültig ab sofort.
    d.annualValue = t.value;
    d.yearsTotal = d.yearsTotal - d.yearsLeft + t.years; d.yearsLeft = t.years; d.next = undefined;
    d.bonuses = { ...t.bonuses };
    const hadCamp = d.clauses.some((k) => k.kind === 'camp');
    d.clauses = clauses;
    if (hadCamp && !clauses.some((k) => k.kind === 'camp')) c.commerce!.campObligations = (c.commerce!.campObligations ?? []).filter((o) => o.dealId !== d.id || o.status !== 'open');
    nudgeMood(d, 8);
    syncLegacy(c);
    text = `${d.partner} bleibt nach der Verhandlung zu neuen Bedingungen, gültig ab sofort.`;
  }
  s.status = 'agreed'; s.deal = { side, terms: t }; s.endNote = text;
  say(s, today, 'info', text);
  close(g, e, text);
  return { done: true, text };
}

/** Verhandlung abbrechen: Das Ereignis bleibt offen (Annehmen/Ablehnen im Fenster), der Tisch ist zu. */
export function cancelDuel(g: Game, id: string): void {
  const e = sponsorEventById(g, id);
  if (!e?.duel || e.duel.status !== 'open') return;
  e.duel = undefined;
}

export interface DuelFirmView {
  f: DuelFirm;
  ctx: SponsorNegCtx;
  /** Kosten deiner Forderung für diese Firma relativ zu ihrer verdeckten Grenze (1 = genau an der Grenze). */
  worth: (dem: DuelDemand) => number;
  /** Dasselbe für ihr aktuelles Angebot. */
  askWorth: number;
  /** Einschätzung deines Marketings, wo die Grenze liegt (Schärfe wie am Sponsortisch). */
  zone: [number, number];
}

/** Ansicht für den Tisch: je Firma Kostenrechnung und Einschätzung der Grenze. */
export function duelView(g: Game, id: string): DuelFirmView[] {
  const e = sponsorEventById(g, id);
  if (!e?.duel) return [];
  const width = 0.12 - 0.07 * staffAccuracy(g);
  return e.duel.firms.map((f) => {
    const ctx = ctxOf(g, e, f);
    const lim = Math.max(1, buildSponsorDemand(f.base, ctx).limit);
    const askWorth = sponsorCost(f.ask, f.base, ctx) / lim;
    const bias = (hash01(`duel|${e.id}|${f.side}|zone`) - 0.5) * width * 0.8;
    const hi = Math.max(askWorth + 0.01, 1 + bias + width / 2);
    const lo = Math.max(askWorth, Math.min(hi - 0.01, 1 + bias - width / 2));
    return { f, ctx, worth: (dem) => sponsorCost(termsFor(f, dem), f.base, ctx) / lim, askWorth, zone: [lo, hi] };
  });
}

/** Erste Forderung am Tisch: das beste Angebot, Jahresbetrag etwas darüber. */
export function duelStart(s: SponsorDuelState): DuelDemand {
  const live = s.firms.filter((f) => !f.out);
  const top = live.reduce((a, f) => (f.ask.value > a.ask.value ? f : a), live[0] ?? s.firms[0]);
  const bonuses: SponsorBonuses = {};
  for (const k of BONUS_KEYS) { const v = Math.max(0, ...live.map((f) => f.ask.bonuses[k] ?? 0)); if (v > 0) bonuses[k] = v; }
  return { value: Math.round(top.ask.value * 1.15 / 500) * 500, years: top.ask.years, bonuses, dropKinds: [], option: live.some((f) => f.ask.option) };
}

/** Erste Forderung an eine einzelne Firma (getrennte Verhandlung): ihr Angebot, Jahresbetrag etwas darüber. */
export function duelStartFor(f: DuelFirm): DuelDemand {
  const bonuses: SponsorBonuses = {};
  for (const k of BONUS_KEYS) { const v = f.ask.bonuses[k] ?? 0; if (v > 0) bonuses[k] = v; }
  return { value: Math.round(f.ask.value * 1.15 / 500) * 500, years: f.ask.years, bonuses, dropKinds: [], option: f.ask.option };
}

export { SPONSOR_MAX_ROUNDS };
