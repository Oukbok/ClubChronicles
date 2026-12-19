// =============================================================================
// Sponsor-Ereignisse (Wunsch Pascal 15.12.2026, gewählt Mockups 02–07):
//   vorzeitige Verlängerung (vom begeisterten Partner oder auf Anfrage, einmal je
//   Saison und Partner), Abwerbeangebot eines Konkurrenten (+x %, er zahlt die
//   Ablöse), Schieflage in Wirtschaftskrisen, Neuverhandlung nach unten, Aufstockung,
//   Skandal – dazu Meldungen ohne Entscheidung (Sonderprämie, Trikotverkauf über
//   Plan, Fan-Protest, Übernahme). Häufigkeit je Epoche (data/sponsorEventEras.ts),
//   Auslöser aus Stimmung (game/sponsorMood.ts), Abschneiden und bestehenden
//   Ereignissen (Krise macht Abwerben wahrscheinlicher, Treue macht Partner großzügiger).
// Entscheidungen: Annehmen / Verhandeln / Ablehnen / Später entscheiden (Frist; danach
// entscheidet der Partner). „Verhandeln“ bei Verlängerung/Abwerbung: Verhandlungstisch, game/sponsorDuel.ts.
// Ablage je Manager: `humans[…].sponsorEvents` (game/humanData.ts). Nur eigener Verein.
// =============================================================================
import { POACH_SLOTS, crisisFor, sponsorEra } from '../data/sponsorEventEras';
import { SLOT_BY_ID, industryImage } from '../data/sponsorCatalog';
import { economyScale, formatMoney, yearOf } from '../engine/economy';
import { expectedPosition } from '../engine/environment';
import { book } from '../engine/finances';
import { hashStr, mulberry32 } from '../engine/leagues';
import { makeOffers, slotMarketValue } from '../engine/sponsorship';
import type { Club } from '../types';
import type { SponsorDeal, SponsorDealOffer, SponsorIndustry, SponsorSlotId } from '../types/sponsor';
import { clubMgmt } from './clubMgmt';
import { humanData, humanDataPeek } from './humanData';
import { log, msg, signDirect, syncLegacy, clubTierNow } from './sponsorGame';
import { moodOf, nudgeMood, updateSponsorMoods } from './sponsorMood';
import type { Game } from './state';

export type SpEvKind = 'extend' | 'poach' | 'crisis' | 'downward' | 'topup' | 'scandal' | 'bonus' | 'sales' | 'protest' | 'takeover';
export type SpChoice = 'accept' | 'counter' | 'reject';

export interface SponsorEvent {
  id: string;
  kind: SpEvKind;
  clubId: string;
  date: string;
  /** Frist (ISO); danach entscheidet der Partner selbst. */
  until: string;
  dealId: string;
  slot: SponsorSlotId;
  partner: string;
  industry: SponsorIndustry;
  country: string;
  /** Aufschlag bzw. Kürzung (Anteil). */
  pct?: number;
  /** Einmalbetrag (nominal). */
  amount?: number;
  /** Verlängerung (extend) bzw. Angebot des Herausforderers (poach). */
  offer?: SponsorDealOffer;
  /** Auslöser in Worten. */
  cause?: string;
  status: 'open' | 'done' | 'gone';
  /** Ergebnis in Worten (erledigt). */
  outcome?: string;
  /** Kommt als Fenster in die Fensterkette (nur Abwerbeangebot und Schieflage). */
  popup?: boolean;
  /** Fenster schon gezeigt („Später entscheiden“). */
  seen?: boolean;
  /** Alte Bieterrunde aus dem früheren Fenster (nur noch in alten Spielständen, wird nicht mehr genutzt). */
  bid?: unknown;
  /** Verhandlung am Verhandlungstisch (game/sponsorDuel.ts). */
  duel?: import('./sponsorDuel').SponsorDuelState;
}

export interface SponsorEventState {
  list: SponsorEvent[];
  /** Ruf des Vereins bei Sponsoren 0–100 (50 = neutral). */
  rep: number;
  /** Einmal je Saison: Schlüssel → Saison (Anfrage auf Verlängerung, Krisen je Vertrag). */
  once?: Record<string, string>;
  seq: number;
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
export const DECIDE: SpEvKind[] = ['extend', 'poach', 'crisis', 'downward', 'topup', 'scandal'];

export function sponsorEventState(g: Game): SponsorEventState {
  return (humanData(g).sponsorEvents ??= { list: [], rep: 50, seq: 0 });
}

/** Ereignisse des eigenen Vereins (neueste zuerst). */
export function sponsorEvents(g: Game): SponsorEvent[] {
  return (humanDataPeek(g)?.sponsorEvents?.list ?? []).filter((e) => e.clubId === g.managedClubId);
}
export const openSponsorEvents = (g: Game) => sponsorEvents(g).filter((e) => e.status === 'open');
export function sponsorEventById(g: Game, id: string): SponsorEvent | undefined {
  return humanDataPeek(g)?.sponsorEvents?.list.find((e) => e.id === id);
}

/** Nächstes Fenster der Fensterkette (Abwerbeangebot/Schieflage, noch nicht gezeigt). */
export function pendingSponsorPopup(g: Game): SponsorEvent | undefined {
  return openSponsorEvents(g).find((e) => e.popup && !e.seen);
}
/** „Später entscheiden“: Fenster zu, Entscheidung bleibt bis zur Frist offen. */
export function deferSponsorEvent(g: Game, id: string): void {
  const e = sponsorEventById(g, id);
  if (e) e.seen = true;
}

function addDays(iso: string, n: number): string {
  const d = new Date(iso + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10);
}
const fmt = (v: number, year: number) => formatMoney(v, year, true);
const seasonEnd = (season: string) => `${Number(season.slice(0, 4)) + 1}-06-30`;
export const dealOf = (g: Game, e: SponsorEvent): SponsorDeal | undefined => g.clubs[e.clubId]?.commerce?.deals?.find((d) => d.id === e.dealId);

function push(g: Game, e: Omit<SponsorEvent, 'id' | 'status'> & { status?: SponsorEvent['status'] }): SponsorEvent {
  const st = sponsorEventState(g);
  const ev: SponsorEvent = { ...e, id: `spe${++st.seq}`, status: e.status ?? 'open' };
  st.list.unshift(ev);
  // Erledigte Ereignisse nicht unbegrenzt aufheben.
  const done = st.list.filter((x) => x.status !== 'open');
  if (done.length > 30) st.list = st.list.filter((x) => x.status === 'open' || done.indexOf(x) < 30);
  return ev;
}
const base = (d: SponsorDeal, c: Club) => ({ clubId: c.id, dealId: d.id, slot: d.slot, partner: d.partner, industry: d.industry, country: d.country });
function once(g: Game, key: string): boolean {
  const st = sponsorEventState(g);
  const m = (st.once ??= {});
  if (m[key] === g.season) return false;
  m[key] = g.season; return true;
}
function rep(g: Game, delta: number): void {
  const st = sponsorEventState(g);
  st.rep = clamp(st.rep + delta, 0, 100);
}

// -----------------------------------------------------------------------------
// Angebote bauen
// -----------------------------------------------------------------------------
/** Vorzeitige Verlängerung: Wert über dem heutigen, zusätzliche Jahre, gilt ab der nächsten Saison. */
function extendOffer(g: Game, c: Club, d: SponsorDeal, mood: number, rng: () => number, today: string, ask = false): SponsorDealOffer {
  const year = yearOf(today);
  const market = slotMarketValue(c, d.slot, year, clubTierNow(g, c)) / economyScale(year);
  const raise = (ask ? 1.02 : 1.06) + clamp((mood - 70) / 100, 0, 0.3) * 0.5 + rng() * 0.06;
  const def = SLOT_BY_ID[d.slot];
  const years = clamp(2 + Math.floor(rng() * 3), def.years[0], def.years[1]);
  const bon = Object.fromEntries(Object.entries(d.bonuses).map(([k, v]) => [k, Math.round((v ?? 0) * 1.1)]));
  return {
    id: `${d.id}-x${today}`, slot: d.slot, partner: d.partner, industry: d.industry, country: d.country,
    annualValue: Math.round(Math.max(d.annualValue, market * 0.95) * raise / 500) * 500, years, bonuses: bon,
    clauses: d.clauses.filter((x) => x.kind !== 'option').map((x) => ({ ...x })), interest: 0.8, rounds: 0,
    until: addDays(today, 45), renewal: true,
  };
}

// -----------------------------------------------------------------------------
// Monat
// -----------------------------------------------------------------------------
export function sponsorEventsMonthly(g: Game, c: Club, today: string): void {
  updateSponsorMoods(g, c);
  expireEvents(g, c, today);
  generateEvents(g, c, today);
}

/** Täglich: abgelaufene Fristen sofort entscheiden (sonst stünde eine Frist bis zum Monatsende in der Vergangenheit). */
export function sponsorEventsDaily(g: Game, today: string): void {
  const c = g.clubs[g.managedClubId];
  if (!c || !openSponsorEvents(g).some((e) => e.until < today)) return;
  expireEvents(g, c, today);
}

function expireEvents(g: Game, c: Club, today: string): void {
  for (const e of openSponsorEvents(g)) {
    if (e.until >= today) continue;
    const d = dealOf(g, e);
    if (!d) { e.status = 'gone'; e.outcome = 'Vertrag besteht nicht mehr.'; continue; }
    // Frist verstrichen: der Partner entscheidet selbst.
    if (e.kind === 'crisis') { applyCut(c, d, e.pct ?? 0.3); e.status = 'done'; e.outcome = `Keine Antwort – ${d.partner} kürzt selbst um ${Math.round((e.pct ?? 0.3) * 100)} %.`; }
    else if (e.kind === 'downward') { endAtSeason(d); e.status = 'done'; e.outcome = `Keine Antwort – ${d.partner} steigt zum Saisonende aus.`; nudgeMood(d, -6); }
    else if (e.kind === 'scandal') { e.status = 'done'; e.outcome = 'Der Verein hat nichts gesagt, der Vertrag läuft weiter.'; }
    else { e.status = 'gone'; e.outcome = e.kind === 'poach' ? `${e.offer?.partner ?? 'Der Herausforderer'} hat das Angebot zurückgezogen.` : 'Das Angebot ist verfallen.'; }
    e.bid = undefined; e.duel = undefined;
    log(c, today, `${e.partner}: ${e.outcome}`);
  }
}

function generateEvents(g: Game, c: Club, today: string): void {
  const year = yearOf(today);
  const month = Number(today.slice(5, 7));
  const era = sponsorEra(year);
  const rng = mulberry32(hashStr(`spev|${c.id}|${today}`));
  const deals = c.commerce?.deals ?? [];
  const open = openSponsorEvents(g);
  const busy = new Set(open.map((e) => e.dealId));
  const startPhase = (humanDataPeek(g)?.sponsorStart?.until ?? '') >= today;
  let decisions = open.length >= 3 ? 0 : year >= 2000 ? 2 : 1;
  let infos = 1;
  const tier = clubTierNow(g, c);
  const rows = g.table?.rows ?? [];
  const row = rows.find((r) => r.clubId === c.id);
  const aboveExp = !!row && row.played >= 4 && row.position <= expectedPosition(c.boardExpectation ?? '', rows.length);
  for (const d of [...deals].sort(() => rng() - 0.5)) {
    if (busy.has(d.id) || d.inherited && startPhase) continue;
    const { mood } = moodOf(g, c, d);
    const crisis = crisisFor(d.industry, year);
    const market = slotMarketValue(c, d.slot, year, tier) / economyScale(year);
    const ratio = d.annualValue > 0 ? market / d.annualValue : 1;
    if (decisions > 0) {
      // Schieflage in der Wirtschaftskrise (einmal je Saison und Vertrag).
      if (crisis && rng() < 0.3 && once(g, `crisis|${d.id}`)) {
        const pct = 0.25 + Math.floor(rng() * 3) * 0.05;
        push(g, { ...base(d, c), kind: 'crisis', date: today, until: addDays(today, 21), pct, cause: crisis.cause, popup: true });
        msg(g, today, `${d.partner} in Schieflage`, `${crisis.cause} ${d.partner} bittet, den Vertrag um ${Math.round(pct * 100)} % zu kürzen. Antwort bis ${addDays(today, 21).split('-').reverse().join('.')} (Finanzen › Sponsoring).`, true);
        decisions--; busy.add(d.id); continue;
      }
      // Abwerbeangebot: der Verein ist mehr wert geworden, der Partner wirkt unzufrieden oder in der Krise.
      if (POACH_SLOTS.includes(d.slot) && d.yearsLeft >= 1 && month !== 6) {
        const p = 0.022 * era.pace * (1 + Math.max(0, ratio - 1) * 3) * (crisis ? 2 : 1) * (mood < 42 ? 1.5 : 1);
        if (rng() < p) {
          const ch = makeOffers({ club: c, year, season: g.season, tier, deals, until: addDays(today, 30) }, d.slot, 3, `poach${today}`)
            .filter((o) => o.industry !== d.industry || rng() < 0.5)[0];
          if (ch) {
            const pct = Math.round(clamp(Math.max(0.15 + rng() * (era.poachMax - 0.15), ratio - 1), 0.15, era.poachMax + 0.15) * 100) / 100;
            const def = SLOT_BY_ID[d.slot];
            const offer: SponsorDealOffer = { ...ch, annualValue: Math.round(d.annualValue * (1 + pct) / 500) * 500, years: Math.max(d.yearsLeft + 1, def.years[1]), until: addDays(today, 30), renewal: undefined, reopen: undefined };
            const cause = crisis ? `${d.partner} steckt in der Krise – die Konkurrenz wittert ihre Chance.` : ratio > 1.15 ? 'Der Verein ist mehr wert geworden, als der laufende Vertrag zahlt.' : mood < 42 ? `${d.partner} wirkt unzufrieden – das hat sich herumgesprochen.` : `${ch.partner} will mit dem Verein bekannt werden.`;
            push(g, { ...base(d, c), kind: 'poach', date: today, until: addDays(today, 30), pct, offer, cause, popup: true });
            msg(g, today, `${ch.partner} will ${d.partner} ablösen`, `${ch.partner} bietet für „${def.name}“ ${Math.round(pct * 100)} % mehr als ${d.partner} (${fmt(offer.annualValue * economyScale(year), year)} pro Jahr) und übernimmt die Ablöse. Antwort bis ${offer.until.split('-').reverse().join('.')} (Finanzen › Sponsoring).`, true);
            decisions--; busy.add(d.id); continue;
          }
        }
      }
      // Vorzeitige Verlängerung vom begeisterten Partner.
      if (mood >= 72 && d.yearsLeft >= 2 && !d.next && rng() < 0.06 * era.pace * (mood - 62) / 35 && once(g, `extend|${d.id}`)) {
        const offer = extendOffer(g, c, d, mood, rng, today);
        const pct = Math.round((offer.annualValue / d.annualValue - 1) * 100) / 100;
        push(g, { ...base(d, c), kind: 'extend', date: today, until: offer.until, pct, offer, cause: aboveExp ? 'Der Verein spielt über den Erwartungen.' : 'Der Partner ist mit der Zusammenarbeit sehr zufrieden.' });
        msg(g, today, `${d.partner} will vorzeitig verlängern`, `${d.partner} bietet ${offer.years} weitere Jahre zu ${fmt(offer.annualValue * economyScale(year), year)} pro Jahr (${pct >= 0 ? '+' : ''}${Math.round(pct * 100)} %) ab der nächsten Saison. Angebot bis ${offer.until.split('-').reverse().join('.')}.`, true);
        decisions--; busy.add(d.id); continue;
      }
      // Neuverhandlung nach unten: verärgerter Partner.
      if (mood <= 30 && d.yearsLeft >= 2 && rng() < 0.06 * era.pace) {
        const pct = 0.15 + Math.floor(rng() * 3) * 0.05;
        push(g, { ...base(d, c), kind: 'downward', date: today, until: addDays(today, 30), pct, cause: 'Die Stimmung des Partners ist schlecht.' });
        msg(g, today, `${d.partner} will weniger zahlen`, `${d.partner} ist unzufrieden und will ${Math.round(pct * 100)} % weniger zahlen – sonst steigt der Partner zum Saisonende aus.`, true);
        decisions--; busy.add(d.id); continue;
      }
      // Aufstockung: zufriedener Partner zahlt mehr für einen zusätzlichen Auftritt.
      if (mood >= 76 && rng() < 0.025 * era.pace) {
        const pct = Math.round((0.08 + rng() * 0.08) * 100) / 100;
        push(g, { ...base(d, c), kind: 'topup', date: today, until: addDays(today, 30), pct, cause: 'Der Partner will mehr Sichtbarkeit.' });
        msg(g, today, `${d.partner} will aufstocken`, `${d.partner} bietet ${Math.round(pct * 100)} % mehr pro Jahr, wenn die Mannschaft einmal je Saison zu einem Freundschaftsspiel beim Partner antritt.`, true);
        decisions--; busy.add(d.id); continue;
      }
      // Skandal beim Partner (selten).
      if (rng() < 0.0012 * (0.5 + era.pace)) {
        const env = clubMgmt(g).environment;
        if (env) env.fanMood = clamp(env.fanMood - 3, 0, 100);
        push(g, { ...base(d, c), kind: 'scandal', date: today, until: addDays(today, 21), cause: 'Ein Bericht über Missstände beim Partner macht Schlagzeilen.' });
        msg(g, today, `Skandal bei ${d.partner}`, `Ein Bericht über Missstände bei ${d.partner} macht Schlagzeilen. Die Fans fragen, ob der Verein am Partner festhält.`, true);
        decisions--; busy.add(d.id); continue;
      }
    }
    if (infos > 0) {
      const v = d.annualValue * economyScale(year);
      // Sonderprämie eines begeisterten Partners bei gutem Abschneiden.
      if (mood >= 80 && aboveExp && rng() < 0.04 * era.pace) {
        const amount = Math.round(v * (0.05 + rng() * 0.05) / 1000) * 1000;
        book(c.finances, today, amount, 'sponsorship', `Sonderprämie ${d.partner}`, true);
        push(g, { ...base(d, c), kind: 'bonus', date: today, until: today, amount, status: 'done', outcome: `Freiwillige Prämie über ${fmt(amount, year)}.` });
        log(c, today, `Sonderprämie: ${d.partner}`, amount);
        msg(g, today, `${d.partner} zahlt eine Sonderprämie`, `Aus Freude über die Saison überweist ${d.partner} freiwillig ${fmt(amount, year)}.`);
        infos--; continue;
      }
      // Ausrüster: Trikotverkauf über Plan (Herbst).
      if (d.slot === 'ausruester' && mood >= 66 && month >= 9 && month <= 11 && rng() < 0.08 * era.pace && once(g, `sales|${d.id}`)) {
        const amount = Math.round(v * (0.04 + rng() * 0.04) / 1000) * 1000;
        book(c.finances, today, amount, 'sponsorship', `Absatzprämie ${d.partner}`, true);
        nudgeMood(d, 5);
        push(g, { ...base(d, c), kind: 'sales', date: today, until: today, amount, status: 'done', outcome: `Trikots über Plan verkauft: ${fmt(amount, year)} Absatzprämie.` });
        msg(g, today, `${d.partner}: Trikot über Plan verkauft`, `Das neue Trikot verkauft sich besser als erwartet. ${d.partner} zahlt eine Absatzprämie von ${fmt(amount, year)}.`);
        infos--; continue;
      }
      // Fan-Protest gegen umstrittene Partner.
      if (industryImage(d.industry, year, d.country) > 0 && rng() < 0.03 * (0.5 + era.pace)) {
        const env = clubMgmt(g).environment;
        if (env) env.fanMood = clamp(env.fanMood - 1.5, 0, 100);
        nudgeMood(d, -6);
        push(g, { ...base(d, c), kind: 'protest', date: today, until: today, status: 'done', outcome: 'Banner in der Kurve, der Partner ist verstimmt.' });
        msg(g, today, `Fans protestieren gegen ${d.partner}`, `In der Kurve hängen Banner gegen ${d.partner}. Der Partner fragt, ob der Verein hinter ihm steht.`);
        infos--; continue;
      }
      // Übernahme des Partners: neuer Eigentümer prüft alle Verträge.
      if (rng() < 0.003 * era.pace) {
        d.mood = 50; d.moodAdj = undefined;
        push(g, { ...base(d, c), kind: 'takeover', date: today, until: today, status: 'done', outcome: 'Neuer Eigentümer, die Stimmung beginnt von vorn.' });
        msg(g, today, `${d.partner} wurde übernommen`, `Ein Konzern hat ${d.partner} gekauft. Der Vertrag läuft weiter, die neuen Eigentümer schauen aber genau hin.`);
        infos--; continue;
      }
    }
  }
}

// -----------------------------------------------------------------------------
// Entscheidungen
// -----------------------------------------------------------------------------
function applyCut(c: Club, d: SponsorDeal, pct: number): void {
  d.annualValue = Math.round(d.annualValue * (1 - pct) / 500) * 500;
  if (d.next) d.next.annualValue = Math.round(d.next.annualValue * (1 - pct) / 500) * 500;
  syncLegacy(c);
}
function endAtSeason(d: SponsorDeal): void {
  d.yearsTotal -= d.yearsLeft - 1; d.yearsLeft = 1; d.next = undefined;
  d.clauses = d.clauses.filter((x) => x.kind !== 'option');
}
/** Vertrag ohne Ablöse entfernen, neue Interessenten für die Fläche. */
export function dropDeal(g: Game, c: Club, d: SponsorDeal, today: string): void {
  const k = c.commerce!;
  k.deals = (k.deals ?? []).filter((x) => x !== d);
  k.campObligations = (k.campObligations ?? []).filter((o) => o.dealId !== d.id || o.status !== 'open');
  k.dealOffers = (k.dealOffers ?? []).filter((o) => !(o.renewal && o.partner === d.partner));
  const year = yearOf(today);
  if (!(k.dealOffers ?? []).some((o) => o.slot === d.slot && !o.renewal)) {
    k.dealOffers = [...(k.dealOffers ?? []), ...makeOffers({ club: c, year, season: g.season, tier: clubTierNow(g, c), deals: k.deals, until: seasonEnd(g.season) }, d.slot, 2, `drop${today}`)];
  }
  syncLegacy(c);
}

/** Herausforderer übernimmt die Fläche sofort (er zahlt die Ablöse). */
export function replaceDeal(g: Game, c: Club, d: SponsorDeal, offer: SponsorDealOffer, today: string): string | null {
  const keep = [...(c.commerce?.deals ?? [])];
  dropDeal(g, c, d, today);
  c.commerce!.dealOffers = (c.commerce!.dealOffers ?? []).filter((o) => !(o.slot === d.slot && !o.renewal && o.id.includes('drop')));
  const err = signDirect(g, c, { ...offer, renewal: undefined, reopen: undefined }, today);
  if (err) { c.commerce!.deals = keep; syncLegacy(c); return err; }
  const nd = c.commerce!.deals!.find((x) => x.partner === offer.partner && x.slot === offer.slot);
  if (nd) nd.mood = 70;
  return null;
}

/**
 * Entscheidung zu einem Ereignis. „counter“ (Verhandeln) bei Abwerbeangebot und Verlängerung öffnet die
 * Verhandlung am Tisch (game/sponsorDuel.ts) und ist hier nicht zuständig. Liefert eine Meldung oder Fehler.
 */
export function decideSponsorEvent(g: Game, id: string, choice: SpChoice): { ok: boolean; text: string } {
  const e = sponsorEventById(g, id);
  const c = e && g.clubs[e.clubId];
  const d = e && dealOf(g, e);
  if (!e || !c || e.status !== 'open') return { ok: false, text: 'Ereignis nicht mehr offen.' };
  if (!d) { e.status = 'gone'; return { ok: false, text: 'Der Vertrag besteht nicht mehr.' }; }
  const today = g.calendar.currentDate;
  const year = yearOf(today);
  const rng = mulberry32(hashStr(`spdec|${e.id}|${today}`));
  const { mood } = moodOf(g, c, d);
  const done = (text: string) => { e.status = 'done'; e.outcome = text; e.seen = true; e.bid = undefined; log(c, today, `${e.partner}: ${text}`); return { ok: true, text }; };
  const pctTxt = (p?: number) => `${Math.round((p ?? 0) * 100)} %`;
  switch (e.kind) {
    case 'extend': {
      if (choice === 'accept') {
        const err = signDirect(g, c, e.offer!, today);
        if (err) return { ok: false, text: err };
        nudgeMood(d, 6);
        return done(`Vorzeitig verlängert: ${e.offer!.years} weitere Jahre, ${fmt(e.offer!.annualValue * economyScale(year), year)} pro Jahr ab der nächsten Saison.`);
      }
      if (choice === 'reject') { nudgeMood(d, -4); return done('Verlängerung abgelehnt, der Vertrag läuft wie bisher.'); }
      break;
    }
    case 'poach': {
      if (choice === 'accept') {
        const err = replaceDeal(g, c, d, e.offer!, today);
        if (err) return { ok: false, text: err };
        rep(g, -2);
        return done(`${e.offer!.partner} übernimmt „${SLOT_BY_ID[e.slot].name}“ sofort und zahlt die Ablöse. ${d.partner} geht verärgert.`);
      }
      if (choice === 'reject') { nudgeMood(d, 12); rep(g, 2); return done(`Abgelehnt: Der Verein hält zu ${d.partner}. Der Partner ist dankbar.`); }
      break;
    }
    case 'crisis': {
      if (choice === 'accept') { applyCut(c, d, e.pct ?? 0.3); nudgeMood(d, 18); rep(g, 3); return done(`Kürzung um ${pctTxt(e.pct)} angenommen. ${d.partner} vergisst das nicht.`); }
      if (choice === 'counter') {
        const win = rng() < 0.35 + mood / 200;
        const p = win ? Math.round((e.pct ?? 0.3) * 50) / 100 : (e.pct ?? 0.3);
        applyCut(c, d, p); nudgeMood(d, win ? 8 : 10); rep(g, 1);
        return done(win ? `Nachverhandelt: nur ${pctTxt(p)} weniger.` : `${d.partner} kann nicht anders: ${pctTxt(p)} weniger.`);
      }
      if (choice === 'reject') { dropDeal(g, c, d, today); rep(g, -4); return done('Vertrag ohne Ablöse aufgelöst, die Fläche ist frei. Andere Partner halten den Verein für hart.'); }
      break;
    }
    case 'downward': {
      if (choice === 'accept') { applyCut(c, d, e.pct ?? 0.2); nudgeMood(d, 14); return done(`Kürzung um ${pctTxt(e.pct)} angenommen, der Partner bleibt.`); }
      if (choice === 'counter') {
        if (rng() < 0.3 + mood / 150) { const p = Math.round((e.pct ?? 0.2) * 50) / 100; applyCut(c, d, p); nudgeMood(d, 8); return done(`Nachverhandelt: nur ${pctTxt(p)} weniger.`); }
        endAtSeason(d); nudgeMood(d, -6); return done(`${d.partner} lehnt ab und steigt zum Saisonende aus.`);
      }
      if (choice === 'reject') { endAtSeason(d); nudgeMood(d, -6); return done(`Abgelehnt: ${d.partner} steigt zum Saisonende aus.`); }
      break;
    }
    case 'topup': {
      if (choice === 'accept') {
        d.annualValue = Math.round(d.annualValue * (1 + (e.pct ?? 0.1)) / 500) * 500;
        if (!d.clauses.some((x) => x.kind === 'friendly')) d.clauses.push({ kind: 'friendly' });
        nudgeMood(d, 6); syncLegacy(c);
        return done(`Aufgestockt: +${pctTxt(e.pct)} pro Jahr, dafür ein Freundschaftsspiel beim Partner je Saison.`);
      }
      if (choice === 'counter') {
        if (rng() < 0.45 + (mood - 75) / 60) {
          const p = Math.round((e.pct ?? 0.1) * 70) / 100;
          d.annualValue = Math.round(d.annualValue * (1 + p) / 500) * 500; syncLegacy(c);
          return done(`Nachverhandelt: +${pctTxt(p)} pro Jahr ohne zusätzliches Freundschaftsspiel.`);
        }
        nudgeMood(d, -3); return done(`${d.partner} zieht das Angebot zurück.`);
      }
      if (choice === 'reject') { nudgeMood(d, -3); return done('Aufstockung abgelehnt.'); }
      break;
    }
    case 'scandal': {
      const env = clubMgmt(g).environment;
      if (choice === 'accept') { nudgeMood(d, 12); if (env) env.fanMood = clamp(env.fanMood - 2, 0, 100); return done(`Der Verein hält zu ${d.partner}. Die Fans murren.`); }
      if (choice === 'counter') {
        if (rng() < 0.5) {
          const amount = Math.round(d.annualValue * economyScale(year) * 0.1 / 1000) * 1000;
          book(c.finances, today, amount, 'sponsorship', `Entschädigung ${d.partner}`, true);
          return done(`${d.partner} zahlt ${fmt(amount, year)} Entschädigung für den Imageschaden.`);
        }
        nudgeMood(d, -5); return done(`${d.partner} lehnt eine Entschädigung ab.`);
      }
      if (choice === 'reject') { dropDeal(g, c, d, today); if (env) env.fanMood = clamp(env.fanMood + 2, 0, 100); return done('Vertrag ohne Ablöse beendet. Die Fans applaudieren.'); }
      break;
    }
  }
  return { ok: false, text: 'Diese Entscheidung gibt es hier nicht.' };
}

/**
 * Der Verein fragt selbst nach einer vorzeitigen Verlängerung (einmal je Saison und Partner). Zufriedene Partner
 * machen ein Angebot (Ereignis „extend“), andere wollen abwarten.
 */
export function askEarlyRenewal(g: Game, dealId: string): { event?: SponsorEvent; text: string } {
  const c = g.clubs[g.managedClubId];
  const d = c?.commerce?.deals?.find((x) => x.id === dealId);
  if (!c || !d) return { text: 'Vertrag nicht gefunden.' };
  if (d.yearsLeft < 2) return { text: 'Im letzten Vertragsjahr kommt das Verlängerungsangebot im Januar.' };
  if (openSponsorEvents(g).some((e) => e.dealId === d.id)) return { text: 'Mit diesem Partner läuft schon ein Gespräch.' };
  if (!canAskRenewal(g, d)) return { text: 'Diese Saison wurde schon gefragt.' };
  once(g, `ask|${d.id}`);
  const today = g.calendar.currentDate;
  const { mood } = moodOf(g, c, d);
  if (mood < 58) { nudgeMood(d, -2); return { text: `${d.partner} möchte abwarten, wie die Saison läuft.` }; }
  const rng = mulberry32(hashStr(`ask|${d.id}|${today}`));
  const offer = extendOffer(g, c, d, mood, rng, today, true);
  const pct = Math.round((offer.annualValue / d.annualValue - 1) * 100) / 100;
  const event = push(g, { ...base(d, c), kind: 'extend', date: today, until: offer.until, pct, offer, cause: 'Der Verein hat angefragt.', seen: true });
  return { event, text: `${d.partner} macht ein Angebot.` };
}
export function canAskRenewal(g: Game, d: SponsorDeal): boolean {
  return humanDataPeek(g)?.sponsorEvents?.once?.[`ask|${d.id}`] !== g.season;
}
