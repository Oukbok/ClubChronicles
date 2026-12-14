// =============================================================================
// INVESTOREN IM AUSLAND & KAUFKRAFT DER WELTVEREINE (Wunsch Pascal 11/2026)
// -----------------------------------------------------------------------------
// Daten/Quellen: data/worldInvestors.ts (große Geldschübe, Ligaprogramme) + data/worldInvestorsHistory.ts
// (viele Übernahmen unterschiedlicher Größe, Hintergrundprozess ab 2026). Optionales `game.worldInvest`.
// Realismus (gemeinsame Einstellung des Spielstarts, `game.realism` bzw. abgeleitet – game/realism.ts `realismOf`):
//   historic – jede Übernahme zum Jahr an ihrem echten Verein; ab 2026 neue Übernahmen in den Ligen, in
//              denen es sie heute gibt (Raten `GEN_RATE`: England am meisten, Deutschland wegen 50+1 kaum)
//   standard – überwiegend wie Historisch: Übernahmen zu 75 % am echten Verein (sonst ein anderer Verein
//              derselben Liga), neue Übernahmen zu 80 % nach den echten Raten, 20 % in gerade gefragten Ligen
//   free     – jede Übernahme sucht sich den attraktivsten Verein der Welt (Ligaruf × Kaufkraft × Größe ×
//              Zufall; auch KI-Vereine deiner Liga, nie dein Verein); neue Übernahmen in den Ligen, die
//              für Investoren gerade interessant sind (Ansehen × Kaufkraft × wechselnde „Mode“ je fünf Jahre)
//   Ligaprogramme (China, Saudi-Arabien) bleiben mit `homeStay` im Land. Vor dem Spielstart liegende
//   Einstiege gelten immer wie in echt.
// • Wirkung je Saison (nur solange aktiv): Weltverein → Größe/Stärke steigen (`investorWorld`, nach k =
//   Faktor − 1 gestaffelt), Übersee-Verein → Stärke-Zuschlag, voller KI-Verein deiner Liga → Geld vor dem
//   KI-Haushalt + Ruf (`investorHomeMoney`). Fremdfinanzierte Käufe (Faktor < 1) nehmen eher Geld heraus.
// • Kaufkraft `clubPower` (Liga × Größe × Investor) lenkt die Transfers der Welt (game/worldTransfers.ts,
//   game/starMarket.ts).
// =============================================================================
import type { Game } from './state';
import { homeCountryKey } from './state';
import { INVESTORS, leagueEconAt, type InvestorDef } from '../data/worldInvestors';
import { GEN_FROM, GEN_KINDS, GEN_RATE, GEN_RATE_DEFAULT, GEN_SHARE_MAX, HIST_INVESTORS } from '../data/worldInvestorsHistory';
import { realismOf } from './realism';
import { book } from '../engine/finances';
import { isLeagueClub, lastRevenue } from '../engine/clubEconomy';
import { playerLevel } from './state';
import { makeMessage, pushMessage } from '../engine/messages';
import { repTargetAt } from '../data/leagueReputation';
import { hashStr, mulberry32 } from '../engine/leagues';
import { isHumanClub } from './humanData';
import { personOf } from './person';

/** Platzierter Investor: Vereine (Spiel-IDs), erste/letzte Saison, Ligaprogramm im Heimatland aktiv. */
export interface InvestorPlace { c: string[]; y: number; e?: number; h?: 1 }
/** Neuer Investor aus dem Hintergrundprozess (ab 2026): Verein, erste/letzte Saison, Faktor × 100, Art. */
export interface GenInvestor { c: string; y: number; e: number; m: number; k: number }
/** `v` 2 = Liste der Übernahmen 11/2026 (ältere Stände holen die neuen Einträge wie beim Spielstart nach). */
export interface WorldInvestState { v: 1 | 2; a: Record<string, InvestorPlace | 0>; gn?: GenInvestor[] }
type G = Game & { worldInvest?: WorldInvestState };

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const stateOf = (g: Game): WorldInvestState => ((g as G).worldInvest ??= { v: 2, a: {} });
export const investState = (g: Game): WorldInvestState | undefined => (g as G).worldInvest;

/** Alle benannten Übernahmen (große + historische). */
export const ALL_INVESTORS: InvestorDef[] = [...INVESTORS, ...HIST_INVESTORS];
const DEF = new Map(ALL_INVESTORS.map((d) => [d.id, d]));
const activeAt = (p: { y: number; e?: number }, year: number) => year >= p.y && (p.e == null || year <= p.e);

/** Aktive benannte Investoren eines Vereins im Jahr. */
function placesOf(g: Game, id: string, year: number): [InvestorDef, InvestorPlace][] {
  const st = investState(g);
  if (!st) return [];
  const out: [InvestorDef, InvestorPlace][] = [];
  for (const [k, p] of Object.entries(st.a)) if (p && activeAt(p, year) && p.c.includes(id)) { const d = DEF.get(k); if (d) out.push([d, p]); }
  return out;
}

/** Kaufkraft-Faktor durch Investoren (1 = keiner); wächst in den ersten Jahren auf den vollen Wert. */
export function investorMult(g: Game, id: string, year: number): number {
  let m = 1;
  for (const [d, p] of placesOf(g, id, year)) m *= 1 + (d.mult - 1) * Math.min(1, (year - p.y + 1) / 3);
  for (const n of investState(g)?.gn ?? []) if (n.c === id && activeAt(n, year)) m *= 1 + (n.m / 100 - 1) * Math.min(1, (year - n.y + 1) / 3);
  return m;
}

/** Stärke-Zuschlag eines Übersee-Vereins (game/overseasLeagues.ts): bis ≈ +3,5 je Kaufkraftpunkt über 1. */
export function investorStrengthBonus(g: Game, id: string, year: number): number {
  return Math.max(0, investorMult(g, id, year) - 1) * 3.5;
}

/** Ligaprogramm (China, Saudi-Arabien) eines Landes: Zuschlag auf Kaufkraft und Ansehen der ganzen Liga. */
export function leagueProgram(g: Game, key: string, year: number): { econ: number; rep: number } {
  const st = investState(g);
  let econ = 0, rep = 0;
  for (const d of INVESTORS) {
    const p = st?.a[d.id];
    if (!d.league || d.country !== key || !p || !p.h || !activeAt(p, year)) continue;
    const ramp = Math.min(1, (year - p.y + 1) / 2);
    econ += d.league.econ * ramp; rep += d.league.rep * ramp;
  }
  return { econ, rep };
}

/** Kaufkraft einer Liga im Jahr inkl. Ligaprogramm. */
export const leaguePower = (g: Game, key: string, year: number): number => leagueEconAt(key, year) + leagueProgram(g, key, year).econ;

/** Kaufkraft eines Vereins der Welt (Liga × Größe × Investor; 2. Ebene halb). Typisch 0,2 … 2,5, Spitzenklub einer großen Liga ≈ 1,5. */
export function clubPower(g: Game, c: { id: string; country: string; level: number; strength: number }, year: number): number {
  const key = c.country === 'Deutschland' && g.simClubs?.[c.id] ? homeCountryKey(g) : c.country;
  const size = g.world?.meta[c.id]?.size ?? clamp((c.strength - 50) / 35, 0.05, 0.95);
  return leaguePower(g, key, year) * (0.35 + size) * investorMult(g, c.id, year) * (c.level === 1 ? 1 : 0.5);
}

// -----------------------------------------------------------------------------
// Platzierung
// -----------------------------------------------------------------------------
/** Spiel-ID eines historischen Vereins (Weltverein `w_<id>`, Heimatverein `<id>`, Kontinentalverein `w_ct_…`); null = nicht im Spiel. */
function gameIdOf(g: Game, rid: string): string | null {
  if (rid.startsWith('w_ct_')) return g.euroClubs?.[rid] && g.world?.countries[g.euroClubs[rid].country]?.tiers[0].includes(rid) ? rid : null;
  if (g.clubs[rid] && isLeagueClub(g.clubs[rid])) return rid;
  if (g.simClubs?.[rid]) return rid;
  const w = `w_${rid}`;
  return g.euroClubs?.[w] && g.world?.meta[w] ? w : null;
}

interface Cand { id: string; key: string; size: number; top: boolean }

/** Kandidaten: 1. Ligen der Welt + KI-Vereine deiner Liga (nie dein Verein, keine schon belegten). */
function candidates(g: Game, taken: Set<string>, onlyKey?: string): Cand[] {
  const out: Cand[] = [];
  const home = homeCountryKey(g);
  for (const c of Object.values(g.world?.countries ?? {})) {
    if (!c.active || (onlyKey && c.name !== onlyKey)) continue;
    const t1 = c.tiers[0];
    const order = c.lastTable.length ? c.lastTable : t1;
    for (const id of t1) {
      if (taken.has(id) || isHumanClub(g, id)) continue;
      out.push({ id, key: c.name, size: g.world!.meta[id]?.size ?? 0.4, top: order.indexOf(id) >= 0 && order.indexOf(id) < 2 });
    }
  }
  if (!onlyKey || onlyKey === home) {
    const league = Object.values(g.clubs).filter((c) => isLeagueClub(c) && !c.guest && !isHumanClub(g, c.id) && !taken.has(c.id));
    const ranked = [...league].sort((a, b) => (b.reputation ?? 0) - (a.reputation ?? 0));
    for (const c of league) out.push({ id: c.id, key: home, size: clamp((c.reputation ?? 50) / 100, 0.1, 0.95), top: ranked.indexOf(c) < 2 });
  }
  return out;
}

const repOf = (g: Game, key: string, year: number) => (g.world?.countries[key]?.rep ?? repTargetAt(key, year)) / 100;

/** Attraktivster Kandidat (Ansehen² × Kaufkraft × Größe; die zwei Größten des Landes seltener – Investoren kaufen Aufstrebende). */
function bestTarget(g: Game, cands: Cand[], year: number, r: () => number): string | null {
  let best: string | null = null, bs = -1;
  for (const c of cands) {
    const rep = repOf(g, c.key, year);
    if (rep < 0.45) continue;
    const s = rep * rep * leaguePower(g, c.key, year) * (0.5 + c.size) * (c.top ? 0.55 : 1) * (0.6 + r() * 0.8);
    if (s > bs) { bs = s; best = c.id; }
  }
  return best;
}

function nameOf(g: Game, id: string): string {
  return g.clubs[id]?.name ?? g.simClubs?.[id]?.name ?? g.euroClubs?.[id]?.name ?? id;
}

/** Belegte Vereine (benannte + neue Investoren) im Jahr. */
function takenAt(g: Game, year: number): Set<string> {
  const st = stateOf(g);
  const s = new Set(Object.values(st.a).flatMap((p) => (p && activeAt(p, year) ? p.c : [])));
  for (const n of st.gn ?? []) if (activeAt(n, year)) s.add(n.c);
  return s;
}

/** Land eines Vereins der Welt bzw. deiner Liga. */
function keyOfClub(g: Game, id: string): string | null {
  if (g.clubs[id] && !id.startsWith('w_')) return homeCountryKey(g);
  if (g.simClubs?.[id]) return homeCountryKey(g);
  return g.euroClubs?.[id]?.country ?? null;
}

function news(g: Game, label: string, where: string, mult: number, ids: string[]): void {
  // Nur spürbare Geldschübe oder Übernahmen im eigenen Land melden (sonst zu viele Nachrichten).
  const home = homeCountryKey(g);
  if (mult < 1.3 && !ids.some((id) => keyOfClub(g, id) === home)) return;
  pushMessage(personOf(g).messages, makeMessage({
    date: g.calendar.currentDate, category: 'milestone', from: 'Fußball-Chronik', subject: 'Neues Geld im Weltfußball',
    shortText: `${label}.${where}`,
    bodyText: `${label}.${where} ${mult >= 1.3 ? 'Mit dem neuen Geld kann der Verein deutlich höhere Gehälter und Ablösen zahlen – Stars wechseln eher dorthin.' : mult < 1 ? 'Die Übernahme ist fremdfinanziert – frisches Geld für Spieler gibt es kaum.' : 'Viel frisches Geld bringt der neue Eigentümer nicht mit, aber die Kasse wird etwas voller.'}`,
    actionRequired: false,
  }));
}

/** Benannten Investor platzieren (siehe Kopf). `start` = vor dem Spielstart eingestiegen (immer wie in echt, keine Nachricht). */
function place(g: Game, d: InvestorDef, year: number, start: boolean): InvestorPlace | 0 {
  const r = mulberry32(hashStr(`invest|${d.id}|${g.youthSalt ?? ''}|${g.managedClubId}`));
  const taken = takenAt(g, year);
  const mode = start ? 'historic' : realismOf(g);
  const span = d.to != null ? d.to - d.year : undefined;
  // Mehrere Eigentümer nacheinander/zugleich am selben Verein sind historisch – hier zählt „belegt“ nicht.
  const hist = d.clubs.map((rid) => gameIdOf(g, rid)).filter((id): id is string => !!id && !isHumanClub(g, id));
  let c: string[] = [];
  let h: 1 | undefined;
  const stay = d.homeStay != null && r() < d.homeStay;
  const relocate = mode === 'free' ? !stay : mode === 'standard' ? !d.league && r() < 0.25 : false;
  if (!relocate) {
    // 50+1: Deutsche Ausnahmen gibt es nur an ihrem echten Verein.
    c = hist.length ? hist : d.country === 'Deutschland' ? [] : [bestTarget(g, candidates(g, taken, d.country), year, r)].filter((x): x is string => !!x);
    h = d.league && c.length ? 1 : undefined;
  } else {
    // Standard: anderer Verein derselben Liga; Frei: attraktivster Verein der Welt.
    const t = bestTarget(g, candidates(g, taken, mode === 'standard' ? d.country : undefined), year, r);
    if (t) c = [t];
  }
  if (!c.length) return 0;
  const p: InvestorPlace = { c, y: start ? d.year : year, ...(span != null ? { e: (start ? d.year : year) + span } : {}), ...(h ? { h } : {}) };
  if (!start) news(g, d.label, relocate && !hist.includes(c[0]) ? ` Diesmal trifft es ${c.map((id) => nameOf(g, id)).join(', ')}.` : ` Neuer Eigentümer: ${c.map((id) => nameOf(g, id)).join(', ')}.`, d.mult, c);
  return p;
}

// -----------------------------------------------------------------------------
// Neue Übernahmen nach den echten Daten (ab 2026)
// -----------------------------------------------------------------------------
/** „Mode“ einer Liga bei Investoren je fünf Jahre (nur Frei/Standard-Anteil): 0,3 … 2,5. */
function hotness(g: Game, key: string, year: number): number {
  const r = mulberry32(hashStr(`hot|${key}|${Math.floor(year / 5)}|${g.youthSalt ?? ''}`));
  const x = r();
  return 0.3 + x * x * 2.2;
}

/** Erwartete neue Übernahmen je Liga in dieser Saison nach Realismus. */
function genRates(g: Game, year: number): Record<string, number> {
  const mode = realismOf(g);
  const keys = new Set<string>([homeCountryKey(g)]);
  for (const c of Object.values(g.world?.countries ?? {})) if (c.active && c.tiers[0]?.length) keys.add(c.name);
  const real: Record<string, number> = {};
  let total = 0;
  for (const k of keys) {
    const v = GEN_RATE[k] ?? GEN_RATE_DEFAULT * clamp(repOf(g, k, year) / 0.6, 0.3, 1.5);
    real[k] = v; total += v;
  }
  if (mode === 'historic') return real;
  // Gerade gefragte Ligen: Ansehen² × Kaufkraft × Mode.
  const att: Record<string, number> = {};
  let sum = 0;
  for (const k of keys) { const a = repOf(g, k, year) ** 2 * leaguePower(g, k, year) * hotness(g, k, year); att[k] = a; sum += a; }
  const share = mode === 'free' ? 1 : 0.2;
  const out: Record<string, number> = {};
  for (const k of keys) out[k] = (1 - share) * real[k] + share * total * (sum > 0 ? att[k] / sum : 0);
  return out;
}

/** Saisonwechsel ab GEN_FROM: neue Übernahmen würfeln (fest aus Saat + Jahr). */
function genSeason(g: Game, year: number): void {
  if (year < GEN_FROM) return;
  const st = stateOf(g);
  const list = (st.gn ??= []);
  // Längst beendete aus dem Spielstand nehmen (die Anzeige zeigt nur aktive).
  st.gn = list.filter((n) => n.e >= year - 1);
  const r = mulberry32(hashStr(`gen|${year}|${g.youthSalt ?? ''}|${g.managedClubId}`));
  const rates = genRates(g, year);
  const home = homeCountryKey(g);
  for (const key of Object.keys(rates).sort()) {
    const rate = rates[key];
    let n = Math.floor(rate) + (r() < rate - Math.floor(rate) ? 1 : 0);
    if (!n) continue;
    const taken = takenAt(g, year);
    const cands = candidates(g, taken, key);
    const all = key === home ? Object.values(g.clubs).filter((c) => isLeagueClub(c) && !c.guest).length : g.world?.countries[key]?.tiers[0]?.length ?? 0;
    const busy = all - cands.length - (key === home ? 1 : 0);
    n = Math.min(n, Math.max(0, Math.floor(all * GEN_SHARE_MAX) - busy));
    for (let i = 0; i < n && cands.length; i++) {
      // Wahl: Größe × Zufall, die zwei Größten seltener
      let bi = -1, bs = -1;
      cands.forEach((c, j) => { const s = (0.5 + c.size) * (c.top ? 0.6 : 1) * (0.3 + r()); if (s > bs) { bs = s; bi = j; } });
      const c = cands.splice(bi, 1)[0];
      let x = r() * GEN_KINDS.reduce((a, k) => a + k.w, 0), k = 0;
      while (k < GEN_KINDS.length - 1 && (x -= GEN_KINDS[k].w) > 0) k++;
      const kd = GEN_KINDS[k];
      const m = Math.round((kd.mult[0] + r() * (kd.mult[1] - kd.mult[0])) * 100);
      const yrs = kd.years[0] + Math.floor(r() * (kd.years[1] - kd.years[0] + 1));
      st.gn.push({ c: c.id, y: year, e: year + yrs - 1, m, k });
      news(g, `${kd.label} ${nameOf(g, c.id)}`, '', m / 100, [c.id]);
    }
  }
}

/**
 * Saisonwechsel bzw. Spielstart (`start`): fällige Investoren platzieren. `year` = Startjahr der Saison.
 * Spielstart: alle bis dahin eingestiegenen (noch aktiven) wie in echt, Investoren nach dem Startjahr später.
 */
export function investorSeason(g: Game, year: number, start = false): void {
  if (!g.world || !g.euroClubs) return;
  // Älterer Spielstand ohne Investoren: beim ersten Saisonwechsel wie ein Spielstart (Einstiege bis dahin wie in echt).
  if (!investState(g)) start = true;
  const st = stateOf(g);
  // Stand vor der Liste 11/2026: neue Einträge wie beim Spielstart nachholen (die alten bleiben, wie sie sind).
  const catchUp = st.v !== 2;
  st.v = 2;
  for (const d of ALL_INVESTORS) {
    if (st.a[d.id] !== undefined) continue;
    const asStart = start || catchUp;
    if (asStart ? d.year > year : d.year !== year) {
      if (!asStart && d.year < year) st.a[d.id] = 0; // verpasst (alter Spielstand): nicht nachholen
      continue;
    }
    if (asStart && d.to != null && d.to < year) { st.a[d.id] = 0; continue; }
    st.a[d.id] = place(g, d, year, asStart && d.year < year ? true : start);
  }
  if (!start) genSeason(g, year);
}

/** Aktive Vereine mit Investor und ihr Faktor − 1 (benannt + neu). */
export function activeClubs(g: Game, year: number): Map<string, number> {
  const st = investState(g);
  const out = new Map<string, number>();
  if (!st) return out;
  for (const p of Object.values(st.a)) if (p && activeAt(p, year)) for (const id of p.c) out.set(id, investorMult(g, id, year) - 1);
  for (const n of st.gn ?? []) if (activeAt(n, year)) out.set(n.c, investorMult(g, n.c, year) - 1);
  return out;
}

/** Weltvereine mit Investor: Größe und Stärke steigen nach Höhe des Geldschubs (nach advanceWorldSeason; Übersee über overseasStrength). */
export function investorWorld(g: Game, year: number): void {
  const w = g.world, euro = g.euroClubs;
  if (!w || !euro) return;
  for (const [id, k] of activeClubs(g, year)) {
    if (k <= 0) continue; // fremdfinanziert: kein Schub
    const m = w.meta[id], e = euro[id];
    if (m && e && !id.startsWith('w_ct_')) {
      // Ab Faktor 1,8 voller Schub wie bisher; kleine Investoren heben die Größe nur bis 0,55 + k/2.
      const f = Math.min(1, k / 0.8);
      const sizeT = Math.min(0.95, 0.55 + k * 0.5);
      m.home = Math.max(m.home, m.home + (clamp(0.85 + k * 0.05, 0, 0.97) - m.home) * f);
      if (m.size < sizeT) m.size = clamp(m.size + (sizeT - m.size) * 0.3, 0, 1);
      e.strength = Math.round(clamp(e.strength + k * 0.8, 40, 86));
    }
    const s = g.simClubs?.[id];
    if (s && !isHumanClub(g, id)) s.strength = Math.round(clamp(s.strength + k * 1.2, 38, 90));
  }
}

/** Saisonstart (vor dem KI-Haushalt): volle KI-Vereine mit Investor bekommen Geld (Anteil des Liga-Medianumsatzes) und Ruf. */
export function investorHomeMoney(g: Game, year: number, date: string): void {
  const act = activeClubs(g, year);
  if (!act.size) return;
  const league = Object.values(g.clubs).filter(isLeagueClub);
  const mine = league.filter((c) => act.has(c.id) && !isHumanClub(g, c.id));
  if (!mine.length) return;
  const tier = playerLevel(g);
  const revs = league.map((c) => lastRevenue(c, year, tier)).sort((a, b) => a - b);
  const med = revs[revs.length >> 1] ?? 0;
  for (const c of mine) {
    const k = act.get(c.id) ?? 0;
    if (k <= 0) continue;
    const amount = Math.round(med * 0.6 * k);
    if (amount > 0) book(c.finances, date, amount, 'other', 'Investor: Kapitalerhöhung', false);
    c.reputation = Math.round(clamp((c.reputation ?? 60) + 2 * k, 20, 92));
  }
}

/** Anzeige (Wiki/Statistik): aktive Investoren im Jahr mit Vereinsnamen (größte zuerst). */
export function activeInvestors(g: Game, year: number): { id: string; label: string; clubs: string[]; clubIds: string[]; since: number; mult: number }[] {
  const st = investState(g);
  if (!st) return [];
  // Sitzt der Investor nicht an seinem echten Verein (Realismus Standard/Frei), passt die Beschreibung
  // des Originals nicht („Hauptstadtverein in Paris“ bei einem Verein aus Newcastle) – dann allgemein.
  const moved = (d: InvestorDef, p: InvestorPlace) => { const hist = d.clubs.map((rid) => gameIdOf(g, rid)); return !p.c.some((id) => hist.includes(id)); };
  const who = (m: number) => m >= 1.8 ? 'Ein Staatsfonds übernimmt' : m >= 1.25 ? 'Ein Milliardär übernimmt' : m < 1 ? 'Ein Finanzinvestor übernimmt' : 'Ein Investor übernimmt';
  const out = ALL_INVESTORS.flatMap((d) => {
    const p = st.a[d.id];
    if (!p || !activeAt(p, year)) return [];
    const names = p.c.map((id) => nameOf(g, id));
    return [{ id: d.id, label: moved(d, p) ? `${who(d.mult)} ${names.join(', ')}` : d.label, clubs: names, clubIds: p.c, since: p.y, mult: d.mult }];
  });
  for (const n of st.gn ?? []) {
    if (!activeAt(n, year)) continue;
    out.push({ id: `g${n.y}-${n.c}`, label: `${GEN_KINDS[n.k]?.label ?? 'Ein Investor übernimmt'} ${nameOf(g, n.c)}`, clubs: [nameOf(g, n.c)], clubIds: [n.c], since: n.y, mult: n.m / 100 });
  }
  return out.sort((a, b) => b.mult - a.mult || b.since - a.since);
}
