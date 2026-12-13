// =============================================================================
// FLUCHT AUS DEM OSTBLOCK (Wunsch Pascal: vor der politischen Öffnung kein Wechsel in
// den Westen – nur durch seltene Sonderereignisse mit Nachricht und Sperre; aus der DDR
// historisch deutlich häufiger als aus den anderen Ländern, Recherche docs/research/legends.md)
// -----------------------------------------------------------------------------
// Je Saison zwei Würfe an festen Tagen (Herbst oder Frühjahr = Europapokal- und Länderspiel-
// reisen, Vorbilder: Nachtweih/Pahl 1976 in der Türkei, Götz/Schlegel 1983 in Belgrad):
//  • DDR (`FLIGHT.ddr`): Fußball hatte die meisten Republikflüchtlinge des DDR-Leistungssports;
//    gemeinsame Sprache und die automatische Staatsbürgerschaft der Bundesrepublik machten den
//    Schritt leichter, der Weg führte fast immer in die Bundesliga.
//  • übrige Ostblockländer (`FLIGHT.east`, Gewicht je Land `FLIGHT_WEIGHT`): seltener – Polen,
//    Ungarn und die ČSSR ließen ältere Spieler ab Ende der 1970er legal ins Ausland wechseln.
// Kandidaten: gute Spieler (Stärke ≥ 74, 19–30) – Weltspieler geschlossener Länder, beim
// DDR-Start die Profis der DDR-Vereine (nie aus deinem Verein); beim BRD-Start (die DDR
// läuft ohne Kader) ein noch unsichtbarer DDR-Starspieler oder – meist – ein guter Oberliga-
// Spieler ohne Namen in der Welt, der neu bei einem Verein der Bundesrepublik auftaucht.
// Wie damals üblich sperren die Verbände ihn für ein Jahr (volle Spieler: 30 Pflichtspiele).
// =============================================================================
import type { Game } from './state';
import { homeCountryKey } from './state';
import { EAST_OPEN, FLIGHT, FLIGHT_WEIGHT, eastClosed } from '../data/starRules';
import { isDdrClub } from './ddrHome';
import { countryName, materializeWorldPlayer, numberWorldPool, removeWorldEntry, worldClubs, WP_FIELD as W, type WP } from './worldPool';
import { isLeagueClub } from '../engine/clubEconomy';
import { makeMessage, pushMessage } from '../engine/messages';
import { recordTransfer } from '../engine/history';
import { seededRng } from './legendFactory';
import { sellAbroad } from './aiOffers';
import { defectStar, defOfKey, legendIds } from './legendsGame';
import { legendById } from '../data/legends';
import { ORIGINS } from '../data/origins';
import { nameAndFace } from '../data/ethnicity';
import { ageOn, legendStrengthAt } from './legendFactory';
import { isHumanClub } from './humanData';
import { personOf } from './person';
import { joinName, legendShownName } from '../engine/nickname';

const MONTHS = ['10', '11', '03', '04', '09'];

/** Tag der Flucht in der Saison (fest je Spielstand); `n` = Wurf 0 (Ostblock) bzw. 1 (DDR). */
export function flightDay(g: Game, season: number, n = 0): string {
  const r = seededRng(`flight|${g.youthSalt ?? ''}|${season}${n ? `|${n}` : ''}`);
  const m = MONTHS[Math.floor(r() * MONTHS.length)];
  const y = Number(m) >= 7 ? season : season + 1;
  return `${y}-${m}-${String(2 + Math.floor(r() * 26)).padStart(2, '0')}`;
}

type Cand = { id: string; ov: number; name: string; land: string; club: string; kind: 'world' | 'full' | 'star' | 'anon'; w: number };
type Dest = { id: string; name: string; land: string; s: number; full: boolean };

export function starFlightDaily(g: Game, today: string): void {
  const m = Number(today.slice(5, 7));
  const season = Number(today.slice(0, 4)) - (m >= 7 ? 0 : 1);
  if (season >= 1991 || !g.worldPool) return;
  for (const n of [0, 1] as const) {
    if (today !== flightDay(g, season, n)) continue;
    const r = seededRng(`flight|${g.youthSalt ?? ''}|${season}|go${n ? `|${n}` : ''}`);
    if (r() >= (n ? FLIGHT.ddr : FLIGHT.east)) continue;
    const cands = n ? ddrCands(g, season) : eastCands(g, season);
    const tot = cands.reduce((a, c) => a + c.w, 0);
    if (tot <= 0) continue;
    let x = r() * tot;
    const f = cands.find((c) => (x -= c.w) <= 0) ?? cands[cands.length - 1];
    flee(g, f, season, today, r);
  }
}

/** Übrige Ostblockländer: Weltspieler geschlossener Länder (ohne DDR), gewichtet nach Land. */
function eastCands(g: Game, year: number): Cand[] {
  const clubs = worldClubs(g);
  const out: Cand[] = [];
  for (const w of g.worldPool!.p) {
    const c = clubs.get(w[W.club]);
    const age = year - w[W.born];
    if (!c || c.country === 'DDR' || w[W.youth] || w[W.ov] < 74 || age < 19 || age > 30 || g.simClubs?.[c.id]) continue;
    if (EAST_OPEN[c.country] == null || year >= EAST_OPEN[c.country]) continue;
    out.push({ id: w[W.id], ov: w[W.ov], name: `${w[W.first]} ${w[W.last]}`.trim(), land: c.country, club: c.name, kind: 'world', w: FLIGHT_WEIGHT[c.country] ?? 1 });
  }
  return out;
}

/** DDR: Profis der DDR-Vereine (DDR-Start), Weltspieler der DDR (andere Heimat) bzw. beim BRD-Start Starspieler oder ein Oberliga-Spieler ohne Namen. */
function ddrCands(g: Game, year: number): Cand[] {
  if (year >= EAST_OPEN.DDR) return [];
  const out: Cand[] = [];
  if (g.ddrHome) {
    for (const c of Object.values(g.clubs)) {
      if (isHumanClub(g, c.id) || c.guest || !isDdrClub(g, c.id)) continue;
      for (const id of c.playerIds) { const p = g.players[id]; if (p && p.overall >= 72 && p.age >= 19 && p.age <= 30 && !p.loan) out.push({ id, ov: p.overall, name: p.fullName, land: 'DDR', club: c.name, kind: 'full', w: 1 }); }
    }
    return out;
  }
  const clubs = worldClubs(g);
  for (const w of g.worldPool!.p) {
    const c = clubs.get(w[W.club]);
    const age = year - w[W.born];
    if (c?.country === 'DDR' && !w[W.youth] && w[W.ov] >= 74 && age >= 19 && age <= 30) out.push({ id: w[W.id], ov: w[W.ov], name: `${w[W.first]} ${w[W.last]}`.trim(), land: 'DDR', club: c.name, kind: 'world', w: 1 });
  }
  if (out.length || homeCountryKey(g) !== 'Deutschland') return out;
  // BRD-Start: die DDR läuft ohne Kader. Noch unsichtbare DDR-Starspieler (selten – sie wurden besonders
  // überwacht und privilegiert) oder ein guter Spieler eines Oberligisten, der im Westen neu auftaucht.
  const date = `${year}-12-31`;
  for (const [key, v] of Object.entries(g.legends2?.on ? g.legends2.done : {})) {
    const def = v === '~' ? (legendById(key) ?? (key.startsWith('r_') ? defOfKey(g, key) : undefined)) : undefined;
    if (!def || def.country !== 'DDR') continue;
    const age = ageOn(def.birth, date);
    if (age < 19 || age > 30 || legendStrengthAt(def, age, 0.5) < 74) continue;
    out.push({ id: key, ov: legendStrengthAt(def, age, 0.5), name: joinName(legendShownName(def).first, legendShownName(def).last), land: 'DDR', club: ddrClubName(g, key), kind: 'star', w: FLIGHT.ddrStar });
  }
  out.push({ id: '', ov: 0, name: '', land: 'DDR', club: '', kind: 'anon', w: 1 });
  return out;
}

/** Oberligist (Name) eines geflohenen Spielers, fest je Kennung. */
function ddrClubName(g: Game, key: string): string {
  const ober = Object.values(g.simClubs ?? {}).filter((s) => s.tier === 101).sort((a, b) => a.id.localeCompare(b.id));
  if (!ober.length) return 'einem DDR-Oberligisten';
  return ober[Math.floor(seededRng(`flightclub|${key}`)() * ober.length)].name;
}

/** Westliche Ziele nahe der Stärke: Vereine ohne vollen Kader (1. Liga) und KI-Vereine deiner Liga. */
function destsFor(g: Game, year: number, from: string): Dest[] {
  const clubs = worldClubs(g);
  const home = homeCountryKey(g);
  // Aus der DDR fast immer in die Bundesrepublik (Sprache, Staatsbürgerschaft).
  const ddr = from === 'DDR';
  const dests: Dest[] = [...clubs.values()].filter((c) => (ddr ? c.country === 'Deutschland' && c.level <= 2 : c.level <= 1) && !eastClosed('Deutschland', c.country, year))
    .map((c) => ({ id: c.id, name: c.name, land: c.country, s: c.strength, full: false }));
  if (EAST_OPEN[home] == null && (!ddr || home === 'Deutschland')) {
    for (const c of Object.values(g.clubs)) {
      if (!isLeagueClub(c) || c.guest || isHumanClub(g, c.id) || c.playerIds.length < 11) continue;
      const ovs = c.playerIds.map((id) => g.players[id]?.overall ?? 0).sort((a, b) => b - a).slice(0, 14);
      dests.push({ id: c.id, name: c.name, land: home, s: ovs.reduce((a, b) => a + b, 0) / ovs.length + 2, full: true });
    }
  }
  return dests;
}

function flee(g: Game, f: Cand, year: number, today: string, r: () => number): void {
  let toName = '', toLand = 'Deutschland', name = f.name, club = f.club, relatedId: string | undefined;
  if (f.kind === 'star') {
    const res = defectStar(g, f.id, today);
    if (!res) return;
    toName = res.club; relatedId = legendIds(g).has(res.id) ? res.id : undefined;
  } else {
    const ov = f.kind === 'anon' ? 70 + Math.floor(r() * 7) : f.ov;
    const dests = destsFor(g, year, f.land).filter((d) => f.kind !== 'anon' || !d.full);
    const near = dests.map((d) => ({ d, k: Math.abs(d.s - (ov - 2)) })).sort((a, b) => a.k - b.k).slice(0, 6);
    if (!near.length) return;
    const to = near[Math.floor(r() * near.length)].d;
    toName = to.name; toLand = to.land;
    if (f.kind === 'anon') {
      const w = anonDefector(g, to.id, ov, year, r);
      name = `${w[W.first]} ${w[W.last]}`.trim(); club = ddrClubName(g, w[W.id]); relatedId = w[W.id];
    } else if (f.kind === 'full') {
      const p = g.players[f.id];
      sellAbroad(g, p, g.clubs[p.clubId], to.name, 0, today, to.id);
    } else if (to.full) {
      const p = materializeWorldPlayer(g, f.id);
      if (!p) return;
      removeWorldEntry(g, f.id);
      const c = g.clubs[to.id];
      p.clubId = c.id; p.shirtNumber = 0;
      p.suspensionMatches = Math.max(p.suspensionMatches ?? 0, 30); // ein Jahr Sperre
      c.playerIds.push(p.id);
      recordTransfer(p, f.club, c.name, 0, today);
      relatedId = p.id;
    } else {
      const w = g.worldPool!.p.find((t) => t[W.id] === f.id)!;
      w[W.club] = to.id; w[W.youth] = 0;
      if (w.length > W.shirt) w.length = W.shirt;
      relatedId = f.id;
    }
  }
  const landName = f.land === 'DDR' ? 'der DDR' : countryName(f.land);
  pushMessage(personOf(g).messages, makeMessage({
    date: today, category: 'general', from: 'Sportpresse', relatedId,
    subject: `Flucht in den Westen: ${name} setzt sich ab`,
    shortText: `Der Spieler von ${club} kehrt von einer Auslandsreise nicht zurück und schließt sich ${toName} an.`,
    bodyText: `${name} (${club}, ${landName}) ist von einer Auslandsreise seines Vereins nicht zurückgekehrt. Er hat sich in den Westen abgesetzt und will künftig für ${toName} (${toLand === 'DDR' ? 'DDR' : countryName(toLand)}) spielen.\n\n`
      + `Wie in solchen Fällen üblich, sperren ihn die Verbände für ein Jahr. In seiner Heimat gilt er als Republikflüchtling – zurück kann er vorerst nicht.`,
  }));
}

/** Geflohener Oberliga-Spieler ohne vollen Kader: zusätzlicher Weltspieler beim Zielverein (Name aus der DDR). */
function anonDefector(g: Game, clubId: string, ov: number, year: number, r: () => number): WP {
  const pool = g.worldPool!;
  const id = `wp${(pool.next++).toString(36)}`;
  const born = year - 21 - Math.floor(r() * 7);
  const nf = nameAndFace(ORIGINS.ger_ost ?? ORIGINS.ger, seededRng(`${id}|${g.youthSalt ?? ''}|flight`), born, id);
  const POS = ['IV', 'LV', 'RV', 'DM', 'ZM', 'OM', 'LA', 'RA', 'MS', 'TW'] as const;
  const pos = POS[Math.floor(r() * POS.length)];
  const w: WP = [id, clubId, nf.firstName, nf.lastName, 'GER', // Flüchtlinge bekamen die Staatsbürgerschaft der Bundesrepublik
    nf.face, born, pos, ov, Math.min(90, ov + Math.floor(r() * 4)), r() < 0.2 ? 1 : 0, pos === 'TW' ? 186 : 176 + Math.floor(r() * 12), 0];
  pool.p.push(w);
  numberWorldPool(pool, year, clubId);
  return w;
}
