// =============================================================================
// STARSPIELER – Vereine und Einsetzen (Wunsch Pascal: Stars entstehen in ihren
// Heimatländern in der Jugend eines Vereins; Verteilung nach Qualität des
// Jugendsystems und etwas nach Ruf, normalerweise 1. Liga, selten 2. Liga)
// -----------------------------------------------------------------------------
// Kandidaten (`starCands`) sind alle Vereine der Welt mit Jugend:
//  • volle Kader (Spielerliga, auch der eigene Verein): Jugend = g.youthPlayers,
//    Jugendqualität aus der Akademie-Stufe;
//  • Vereine ohne vollen Kader (game/worldPool.ts `worldClubs`): Jugend = Weltjugend
//    (game/worldYouth.ts), Jugendqualität `youthQuality`.
// Land eines Vereins = Schlüssel der Hintergrund-Welt; Vereine des Heimatlandes
// (volle Kader und simulierte Ligen) tragen das Heimatland, beim DDR-Start die
// DDR-Vereine 'DDR'. Profis (Spielstart mitten in der Karriere, Wechsel aus Übersee,
// DDR-Jahrgänge 1990) gehen zu starken Vereinen, gewichtet nach Stärke nahe der
// Zielstärke (`proWeight`) – nie zum eigenen Verein, volle Kader nur mit Platz nach
// der Ausländerregel (legendsGame.ts `foreignRoom`).
// =============================================================================
import type { Club, Player, Position } from '../types';
import type { Game } from './state';
import { homeCountryKey, playerLevel } from './state';
import type { LegendDef } from '../data/legends';
import { COUNTRY_FACE } from '../data/legends';
import { isDdrClub } from './ddrHome';
import { isLeagueClub } from '../engine/clubEconomy';
import { academyLevelOf } from '../engine/youthAcademy';
import { GROUP_OF } from '../engine/aiManager';
import { natAt } from '../data/nationEras';
import { numberWorldPool, worldClubs, WP_FIELD as W, type WP } from './worldPool';
import { addWorldYouth, youthQuality } from './worldYouth';
import { freezeWorldGone } from './formerPlayers';
import { ageOn, defPotential, legendStrengthAt, makeLegendPro, makeLegendYouth, originFor, seededRng, youthTargetOf } from './legendFactory';
import { joinName, legendShownName } from '../engine/nickname';

export interface StarCand {
  id: string;
  /** Kader komplett im Spiel (g.clubs) oder Verein ohne vollen Kader (Weltpool). */
  full: boolean;
  /** Land (Schlüssel der Hintergrund-Welt bzw. Heimatland, 'DDR'). */
  country: string;
  /** Liga-Ebene im Land (1 = höchste). */
  level: number;
  /** Stärke (volle Kader: Schnitt der 14 Besten). */
  s: number;
  /** Jugendqualität 0…1. */
  q: number;
  own: boolean;
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

function top14(g: Game, c: Club): number {
  const ovs = c.playerIds.map((id) => g.players[id]?.overall ?? 0).sort((a, b) => b - a).slice(0, 14);
  return ovs.length ? ovs.reduce((a, b) => a + b, 0) / ovs.length : 60;
}

/** Alle Vereine mit Jugend (siehe Kopf). */
export function starCands(g: Game, year: number): StarCand[] {
  const out: StarCand[] = [];
  const home = homeCountryKey(g);
  const lvl = playerLevel(g);
  for (const c of Object.values(g.clubs)) {
    if (!isLeagueClub(c) || c.guest || c.playerIds.length < 11 || c.id.startsWith('res-') || c.id.startsWith('am')) continue; // keine zweiten Mannschaften
    out.push({ id: c.id, full: true, country: g.ddrHome && isDdrClub(g, c.id) ? 'DDR' : home, level: lvl, s: top14(g, c), q: clamp((academyLevelOf(c) - 1) / 4, 0, 1), own: c.id === g.managedClubId });
  }
  for (const w of worldClubs(g).values()) {
    const sim = g.simClubs?.[w.id];
    if ((sim && sim.tier >= 100) || w.id.startsWith('res-') || w.id.endsWith('-ii')) continue; // DDR-Ligen ohne Weltkader, zweite Mannschaften
    const level = sim ? (sim.tier >= 9 ? 5 : sim.tier) : w.level;
    out.push({ id: w.id, full: false, country: sim ? home : w.country, level, s: w.strength, q: clamp((youthQuality(w, year) + 1) / 2.2, 0, 1), own: false });
  }
  return out;
}

/**
 * Gewicht eines Vereins für ein Jugend-Talent: Jugendqualität, Liga-Ebene, etwas Ruf/Stärke.
 * Unter 2,5 Sternen (Potenzial < 71, Wunsch Pascal 12/2026: 1 ★ = Spieler der untersten Ligen)
 * passt die Liga-Ebene zum Potenzial: 2 ★ eher 2./3. Liga, 1 ★ die unterste Ebene.
 */
export function youthWeightOf(c: StarCand, pot = 99): number {
  const want = pot >= 71 ? 0 : pot >= 66 ? 2.5 : pot >= 61 ? 3.2 : 4.2;
  const lf = want ? Math.exp(-Math.abs(c.level - want) * 1.3) : c.level <= 1 ? 1 : c.level === 2 ? 0.12 : 0.015;
  return Math.pow(0.15 + c.q, 2.5) * (c.own ? Math.max(lf, 0.4) : lf) * (0.7 + 0.3 * clamp((c.s - 60) / 25, 0, 1));
}

/** Gewicht eines Vereins für einen Profi der Zielstärke `t`: nahe Stärke, 1. Liga. */
export function proWeightOf(c: StarCand, t: number): number {
  return Math.exp(-Math.abs(c.s - t) / 4) * (c.level <= 1 ? 1 : 0.12);
}

export function pickW<T>(list: T[], w: (x: T) => number, r: () => number): T | undefined {
  const ws = list.map((x) => Math.max(0, w(x)));
  const tot = ws.reduce((a, b) => a + b, 0);
  if (tot <= 0) return undefined;
  let x = r() * tot;
  for (let i = 0; i < list.length; i++) { x -= ws[i]; if (x <= 0) return list[i]; }
  return list[list.length - 1];
}

const faceOf = (def: LegendDef) => def.face ?? COUNTRY_FACE[def.country] ?? originFor(def).face;
const natOf = (def: LegendDef, year: number, key: string) => (def.country === 'DDR' ? 'GER' : natAt(def.country, year, key));
const footOf = (def: LegendDef) => (def.foot === 'left' ? 1 : def.foot === 'both' ? 2 : 0);

/** Jugend-Talent einsetzen. Rückgabe: Spieler-ID. */
export function placeYouth(g: Game, def: LegendDef, c: StarCand, date: string, salt: string, r: () => number): string {
  if (c.full) {
    const club = g.clubs[c.id];
    const p = makeLegendYouth(def, { clubId: club.id, date, salt, academyLevel: academyLevelOf(club) });
    g.youthPlayers[p.id] = p;
    club.youthPlayerIds.push(p.id);
    return p.id;
  }
  const year = Number(date.slice(0, 4));
  const age = ageOn(def.birth, date);
  const pot = defPotential(def);
  const ov = youthTargetOf(pot, age, def.maturity, r());
  const id = addWorldYouth(g, c.id, { born: Number(def.birth.slice(0, 4)), pos: def.pos, ov, pot, first: legendShownName(def).first, last: legendShownName(def).last, nat: natOf(def, year, def.id + salt), face: faceOf(def) });
  return id ?? '';
}

/** Schwächster Weltspieler derselben Positionsgruppe (Startkader: Größe bleibt), nie ein Starspieler. */
function dropWeakestWorld(g: Game, clubId: string, pos: Position, keep: Set<string>): void {
  const pool = g.worldPool!;
  const bulk = startBulk?.pool === pool ? startBulk : null;
  if (bulk) {
    // Spielstart (beginStartPlacement): nur die Liste des Vereins durchsehen, entfernen erst am Ende der Runde.
    let worst: WP | undefined;
    for (const w of bulk.by.get(clubId) ?? []) {
      if (bulk.gone.has(w) || w[W.youth] || keep.has(w[W.id]) || GROUP_OF[w[W.pos]] !== GROUP_OF[pos]) continue;
      if (!worst || w[W.ov] < worst[W.ov]) worst = w;
    }
    if (worst) bulk.gone.add(worst);
    return;
  }
  let worst = -1;
  pool.p.forEach((w, i) => {
    if (w[W.club] !== clubId || w[W.youth] || keep.has(w[W.id]) || GROUP_OF[w[W.pos]] !== GROUP_OF[pos]) return;
    if (worst < 0 || w[W.ov] < pool.p[worst][W.ov]) worst = i;
  });
  // Geehrte (Auszeichnungen, Elf der Saison …) behalten ihr Profil (game/formerPlayers.ts).
  if (worst >= 0) freezeWorldGone(g, pool.p.splice(worst, 1), Number(g.calendar.currentDate.slice(0, 4)));
}

// Leistung 12/2026 (echte Kader aller ersten Ligen Europas, ≈ 40 000 Kaderspieler): beim Spielstart durchsuchte jeder
// eingesetzte Weltspieler den ganzen Weltpool (schwächsten verdrängen, Rückennummern). Während der Startrunde gilt ein
// Verzeichnis je Verein; Verdrängte und Rückennummern werden am Ende einmal erledigt (endStartPlacement).
let startBulk: { pool: NonNullable<Game['worldPool']>; by: Map<string, WP[]>; gone: Set<WP>; year: number } | null = null;
/** Startrunde beginnen (legendsGame.ts spawnDue beim Spielstart). */
export function beginStartPlacement(g: Game, year: number): void {
  const pool = g.worldPool;
  if (!pool) { startBulk = null; return; }
  const by = new Map<string, WP[]>();
  for (const w of pool.p) { const l = by.get(w[W.club]); if (l) l.push(w); else by.set(w[W.club], [w]); }
  startBulk = { pool, by, gone: new Set(), year };
}
/** Startrunde abschließen: Verdrängte entfernen, Rückennummern vergeben. */
export function endStartPlacement(): void {
  const bulk = startBulk;
  startBulk = null;
  if (!bulk) return;
  if (bulk.gone.size) bulk.pool.p = bulk.pool.p.filter((w) => !bulk.gone.has(w));
  numberWorldPool(bulk.pool, bulk.year);
}

/**
 * Profi einsetzen (Spielstart bzw. Wechsel aus Übersee/der DDR). `noise` 0…1 = Umfeld der
 * bisherigen Karriere. Rückgabe: Spieler-ID (volle Kader: auch das Objekt für Buchungen).
 */
export function placePro(g: Game, def: LegendDef, c: StarCand, date: string, salt: string, noise: number, start: boolean, stars: Set<string>): { id: string; p?: Player } {
  if (c.full) {
    const p = makeLegendPro(def, { clubId: c.id, date, salt }, noise);
    // Startkader: Laufzeiten wie bei den übrigen Spielern 1–4 Jahre (sonst läuft bei Vereinen mit echtem Kader
    // in der ersten Saison kein Vertrag aus). Wechsel unterschreiben weiter 2–4 Jahre (legendFactory.ts).
    if (start) p.contract.expiryDate = `${Number(date.slice(0, 4)) + 1 + Math.floor(seededRng(`${p.id}|vertrag`)() * 4)}-06-30`;
    g.players[p.id] = p;
    g.clubs[c.id].playerIds.push(p.id);
    return { id: p.id, p };
  }
  const pool = g.worldPool!;
  const year = Number(date.slice(0, 4));
  const age = ageOn(def.birth, date);
  const ov = legendStrengthAt(def, age, noise, date);
  const id = `wp${(pool.next++).toString(36)}`;
  const w: WP = [id, c.id, legendShownName(def).first, legendShownName(def).last, natOf(def, year, def.id + salt), faceOf(def), Number(def.birth.slice(0, 4)), def.pos, ov, Math.max(ov, defPotential(def)), footOf(def), def.height ?? 180, 0];
  if (start) dropWeakestWorld(g, c.id, def.pos, stars);
  pool.p.push(w);
  if (startBulk?.pool === pool) { const l = startBulk.by.get(c.id); if (l) l.push(w); else startBulk.by.set(c.id, [w]); return { id }; }
  numberWorldPool(pool, year, c.id);
  return { id };
}
