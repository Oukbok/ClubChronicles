// =============================================================================
// WELTMARKT ZWISCHEN SPIELERLIGA UND WELT (Wunsch Pascal: Starspieler sind normale
// Marktteilnehmer weltweit – gilt für alle guten Spieler, nicht nur Stars)
// -----------------------------------------------------------------------------
// 1) KI-Vereine der Spielerliga kaufen echte Weltspieler (`buyWorldPlayer`, aus aiClubs.ts
//    `buyExternal` vor dem erzeugten Zugang): im Ausland (Alter 20–30, Anziehungskraft Ruf + 6,
//    ohne Eisernen Vorhang) oder bei Vereinen der Liga darunter (Alter bis 29, Ruf + 8, etwas
//    günstiger) – jede Stärke nach Bedarf (seit 12/2026, vorher nur ab 76); der Spieler muss
//    wollen (game/playerWishesGame.ts `willJoin`), Ausländerregel wie jeder Kauf, und seine
//    Mindestforderung muss in den Gehaltsrahmen passen (`canPay` = aiClubs.ts `aiCanPay`).
// 2) Topvereine im Ausland kaufen Leistungsträger der KI-Vereine (`worldBuysFromLeague`,
//    20. Juli): ab Stärke 82 (nach Bosman 79), 21–29 Jahre, Käufer mindestens so stark wie der
//    Spieler − 3 und stärker als sein Verein; selten in den 1970ern (Italien bis 1980 zu), höchstens
//    4 je Sommer (1995–2004: 7, ab 2005: 10). Der Spieler läuft als Weltspieler weiter (aiOffers.ts `sellAbroad`).
// =============================================================================
import type { Club, Player } from '../types';
import { FIXED_SHIRTS_FROM } from '../engine/shirtNumbers';
import type { Game } from './state';
import { homeCountryKey } from './state';
import { GROUP_OF, type PosGroup } from '../engine/aiManager';
import { isLeagueClub, marketValueFor } from '../engine/clubEconomy';
import { economyScale } from '../engine/economy';
import { capBase, frenzy, softCap } from '../engine/transferMarket';
import { bookTransfer } from '../engine/finances';
import { recordTransfer } from '../engine/history';
import { closedForForeigners, eastClosed } from '../data/starRules';
import { dropWorldPlayer, materializeWorldPlayer, numberWorldPool, removeWorldEntry, worldClubs, worldValue, WP_FIELD as W, type WP } from './worldPool';
import { isDdrClub } from './ddrHome';
import { willJoin } from './playerWishesGame';
import { aiCanLose, aiForeignRoom } from './aiForeign';
import { sellAbroad } from './aiOffers';
import { seededRng } from './legendFactory';
import { clubPower } from './worldInvestors';
import { OVERSEAS_MARKET } from '../data/worldInvestors';
import { clubSquadSize } from './squadSizeGame';
import { isHumanClub } from './humanData';
import { personOf } from './person';

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const r5k = (v: number) => Math.round(v / 5000) * 5000;

/** Weltspieler je Markttag einmal vorsortiert (Positionsgruppe → Einträge), damit nicht jeder Kauf den ganzen Pool durchläuft. */
let idxCache: { pool: unknown; day: string; n: number; by: Map<PosGroup, WP[]> } | null = null;
export function poolByGroup(g: Game, today: string): Map<PosGroup, WP[]> {
  const pool = g.worldPool!;
  if (idxCache && idxCache.pool === pool && idxCache.day === today && idxCache.n === pool.p.length) return idxCache.by;
  const year = Number(today.slice(0, 4));
  const loans = g.worldTransfers?.l ?? {};
  const by = new Map<PosGroup, WP[]>();
  for (const w of pool.p) {
    const age = year - w[W.born];
    if (w[W.youth] || age < 19 || age > 31 || loans[w[W.id]]) continue;
    const gr = GROUP_OF[w[W.pos]];
    let list = by.get(gr);
    if (!list) by.set(gr, list = []);
    list.push(w);
  }
  idxCache = { pool, day: today, n: pool.p.length, by };
  return by;
}

/**
 * Echter Weltspieler für den Bedarf eines KI-Vereins (siehe Kopf). `src`: „ausland“ = Vereine
 * anderer Länder, „unten“ = Vereine der Liga unter der Spielerliga (z. B. 2. Liga). Rückgabe: der
 * neue Spieler samt Ablöse und Herkunft – oder null (dann wie bisher ein erzeugter Zugang).
 */
export function buyWorldPlayer(g: Game, club: Club, group: PosGroup, want: { min: number; ideal: number }, quality: boolean, today: string, rng: () => number,
  canPay?: (p: Player, wage: number) => boolean, src: 'ausland' | 'unten' = 'ausland'): { p: Player; fee: number; from: string } | null {
  const pool = g.worldPool;
  const lower = src === 'unten';
  // Anziehungskraft: Ruf als Obergrenze; von unten kommen eher Talente knapp unter dem Ideal.
  // Aufsteiger locken in der ersten Saison mit der neuen Liga auch Spieler über ihrem bisherigen Ruf (game/aiClubs.ts `isPromoted`).
  const pull = (club.reputation ?? 50) + (club.promotedSeason === g.season ? 8 : 0);
  const top = lower ? Math.min(want.ideal + (quality ? 2 : 0), pull + 8)
    : Math.min(want.ideal + (quality ? 4 : 1), pull + 6);
  if (!pool || top < want.min) return null;
  const year = Number(today.slice(0, 4));
  const clubs = worldClubs(g);
  const home = homeCountryKey(g);
  const land = g.ddrHome && isDdrClub(g, club.id) ? 'DDR' : home;
  const below = (g.leagues?.playerDivision?.tier ?? 1) + 1;
  const homeCap = capBase(year, 'germany');
  const cands: { id: string; s: number; from: string; fee: number; cid: string }[] = [];
  for (const w of poolByGroup(g, today).get(group) ?? []) {
    if (w[W.ov] < want.min || w[W.ov] > top) continue;
    const age = year - w[W.born];
    if (lower ? age > 29 : age < 20 || age > 30) continue;
    const c = clubs.get(w[W.club]);
    if (!c) continue;
    if (lower ? !g.simClubs?.[c.id] || c.level !== below : g.simClubs?.[c.id] || c.country === home || eastClosed(c.country, land, year)) continue;
    const raw = worldValue(w, year) * (lower ? 0.85 + rng() * 0.3 : (1.05 + rng() * 0.35) * (c.strength >= w[W.ov] - 2 ? 1.2 : 1));
    // Weiche Obergrenze des Heimatmarkts wie bei Käufen in der Liga (Realismus-Prüfung 12/2026: Spitzenablösen
    // deutscher Vereine lagen 2015–24 im Schnitt bei 170 % der Rekordkurve, echt ≈ 85 %).
    const fee = r5k(lower ? raw : softCap(raw, homeCap));
    if (fee > club.finances.transferBudget) continue;
    cands.push({ id: w[W.id], s: -Math.abs(w[W.ov] - want.ideal) * 2 + (quality ? Math.max(0, w[W.ov] - want.ideal) * 1.5 : 0) + Math.max(0, 25 - age) * (lower ? 0.6 : 0.4) + rng() * 5, from: c.name, fee, cid: c.id });
  }
  cands.sort((a, b) => b.s - a.s);
  for (const c of cands.slice(0, 3)) {
    const had = !!g.players[c.id];
    const p = materializeWorldPlayer(g, c.id);
    if (!p) continue;
    const join = aiForeignRoom(g, club, p) ? willJoin(g, p, club, rng) : null;
    const wage = join ? Math.round(join.wishes.demand.min) : 0;
    if (!join?.ok || (canPay && !canPay(p, wage))) { if (!had) dropWorldPlayer(g, c.id); continue; }
    removeWorldEntry(g, c.id);
    // Klassische Nummern (vor festen Rückennummern): Der abgebende Verein vergibt 1–11 neu, sonst fehlte eine.
    if (year < FIXED_SHIRTS_FROM) {
      for (const w of pool.p) if (w[W.club] === c.cid) w[W.shirt] = undefined;
      numberWorldPool(pool, year, c.cid);
    }
    p.clubId = club.id;
    p.shirtNumber = 0;
    p.contract.weeklyWage = wage;
    p.contract.expiryDate = `${year + 2 + Math.floor(rng() * 3)}-06-30`;
    p.contract.transferValue = marketValueFor(p, year);
    g.players[p.id] = p;
    club.playerIds.push(p.id);
    club.finances.transferBudget -= c.fee;
    bookTransfer(club, c.fee, true, p.fullName, today, club.isPlayerControlled);
    recordTransfer(p, c.from, club.name, Math.round(c.fee * economyScale(year)), today);
    return { p, fee: c.fee, from: c.from };
  }
  return null;
}

/** Sommer (20. Juli): Topvereine im Ausland kaufen Leistungsträger der KI-Vereine (siehe Kopf). */
export function worldBuysFromLeague(g: Game, today: string): number {
  if (today.slice(5) !== '07-20' || !g.worldPool) return 0;
  const year = Number(today.slice(0, 4));
  const rng = seededRng(`worldbuy|${g.youthSalt ?? ''}|${year}`);
  const sim = !!(g as Game & { simAutoManage?: boolean }).simAutoManage;
  const home = homeCountryKey(g);
  // Käufer nach Kaufkraft (Wunsch Pascal: das Ausland verhält sich nach Geld – Investoren, Übersee-Märkte).
  const buyers = [...worldClubs(g).values()].filter((c) => c.level === 1 && !g.simClubs?.[c.id] && c.country !== home && !closedForForeigners(c.country, year))
    .map((c) => ({ ...c, pw: clubPower(g, c, year) })).sort((a, b) => b.strength * b.pw - a.strength * a.pw).slice(0, 40);
  if (!buyers.length) return 0;
  const era = clamp(0.45 + (year - 1975) / 25, 0.45, 1);
  // Nach Bosman (Wunsch Pascal 12/2026: realistische Mengen) kauft das Ausland mehr und auch gute
  // Stammspieler unterhalb der Spitze: höchstens 4 je Sommer bis 1995, dann 7, ab 2005 10; Schwelle 82 → 79.
  const maxN = year < 1995 ? 4 : year < 2005 ? 7 : 10;
  const worldCap = capBase(year, 'world');
  const minOv = year < 1995 ? 82 : 79;
  const busy = new Set((personOf(g).transferTalks ?? []).filter((t) => t.phase !== 'done' && t.phase !== 'failed').map((t) => t.playerId));
  let n = 0;
  const clubs = Object.values(g.clubs).filter((c) => isLeagueClub(c) && !c.guest && (sim || !isHumanClub(g, c.id)));
  for (const club of clubs) {
    const land = g.ddrHome && isDdrClub(g, club.id) ? 'DDR' : home;
    const ovs = club.playerIds.map((id) => g.players[id]?.overall ?? 0).sort((a, b) => b - a).slice(0, 14);
    const level = ovs.reduce((a, b) => a + b, 0) / Math.max(1, ovs.length);
    for (const id of [...club.playerIds]) {
      const p = g.players[id];
      // Übersee-Märkte kaufen auch Ältere (bis 34, data/worldInvestors.ts OVERSEAS_MARKET), Europa 21–29.
      if (!p || n >= maxN || p.isYouth || p.loan || busy.has(p.id) || p.age < 21 || p.age > 34 || p.overall < minOv || p.contract.preContractClubId) continue;
      if (rng() >= 0.1 * era * clamp((p.overall - minOv + 1) / 6, 0.3, 1.5)) continue;
      const ageOk = (b: { country: string }) => { const m = OVERSEAS_MARKET[b.country]; return m ? p.age >= m.age[0] && p.age <= m.age[1] : p.age <= 29; };
      const to = buyers.filter((b) => ageOk(b) && (b.strength >= p.overall - 3 || (b.pw >= 1.6 && b.strength >= p.overall - 9)) && b.strength > level + 1 - (b.pw >= 1.6 ? 4 : 0) && !eastClosed(land, b.country, year));
      if (!to.length || club.playerIds.length < clubSquadSize(g, club).min - 1 || !aiCanLose(g, club, p)) continue;
      // Nach Kaufkraft gewichtet (statt gleich verteilt unter den acht Stärksten).
      const top = to.slice(0, 10), tot = top.reduce((s, x) => s + Math.pow(x.pw, 1.5), 0);
      let pick = rng() * tot, b = top[top.length - 1];
      for (const x of top) { pick -= Math.pow(x.pw, 1.5); if (pick <= 0) { b = x; break; } }
      // Weltrekord-Kurve als weiche Obergrenze (Langlauf 12/2026: ab etwa 2028 zahlten englische Mittelklasse-Vereine
      // bis 636 Mio. € für Spieler der Liga – Marktwert × 1,2–1,6 ohne Deckel); selten ein Bieterwettstreit darüber.
      const raw = p.contract.transferValue * (1.2 + rng() * 0.4);
      const fee = r5k(softCap(raw, worldCap) * frenzy(raw, worldCap, rng));
      sellAbroad(g, p, club, `${b.name}`, fee, today, b.id);
      n++;
    }
  }
  return n;
}
