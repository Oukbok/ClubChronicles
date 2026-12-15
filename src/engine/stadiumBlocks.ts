// =============================================================================
// STADION-BLÖCKE (eigener Verein): 14 Blöcke – je drei auf Haupttribüne (West)
// und Gegengerade (Ost), je zwei hinter den Toren (Nord/Süd), vier Kurven in
// den Ecken – mit je 1–3 Rängen, Platzart je Rang, Dach, VIP-Bereich, Logen,
// Anzeigetafel. Reine Rechenlogik – Spielablauf in game/stadiumGame.ts.
// -----------------------------------------------------------------------------
// Kapazität = Σ Reihen × Plätze pro Reihe × Dichte der Platzart.
//   Stehplätze zählen doppelt so viele Menschen wie Schalensitze, bringen aber
//   weniger Eintritt. Der Ticket-Faktor vergleicht den Preismix mit dem Stand
//   bei Einführung der Blöcke (Umbau zu Sitzen = mehr Erlös je Zuschauer).
// Dach: mehr Zuschauer bei Regen und im Winter. Platzarten, VIP-Bereich und
//   Logen ergeben die Platzkategorien (engine/seating.ts: blockCaps) mit eigener
//   Nachfrage und eigenem Preis; Ticket-Faktor und Logen-Pauschale sind abgelöst.
// Ab 1998 gilt im Europapokal: nur Sitzplätze.
// Alle Preise in 1975-Basis (DM), gebucht × economyScale.
// Bauregeln (vier Ausbaugrößen je Rang, Bau je Tribüne, Ecken, Platzangebot): engine/stadiumRules.ts.
// =============================================================================
import { BlockId, BlockSide, Club, RoofType, SeatType, StadiumBlock, StadiumTier } from '../types';
import { SPACE_FACTOR, fitStructure, followsRules, spaceOf, tierErrors } from './stadiumRules';

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

export const BLOCK_IDS: BlockId[] = ['main_n', 'main_m', 'main_s', 'opp_n', 'opp_m', 'opp_s', 'north_w', 'north_e', 'south_w', 'south_e',
  'curve_nw', 'curve_ne', 'curve_sw', 'curve_se'];
export const BLOCK_NAME: Record<BlockId, string> = {
  main_n: 'Haupttribüne Nord', main_m: 'Haupttribüne Mitte', main_s: 'Haupttribüne Süd',
  opp_n: 'Gegengerade Nord', opp_m: 'Gegengerade Mitte', opp_s: 'Gegengerade Süd',
  north_w: 'Nordtribüne West', north_e: 'Nordtribüne Ost', south_w: 'Südtribüne West', south_e: 'Südtribüne Ost',
  curve_nw: 'Kurve Nordwest', curve_ne: 'Kurve Nordost', curve_sw: 'Kurve Südwest', curve_se: 'Kurve Südost',
};
export const BLOCK_SIDE: Record<BlockId, BlockSide> = {
  main_n: 'main', main_m: 'main', main_s: 'main', opp_n: 'opposite', opp_m: 'opposite', opp_s: 'opposite',
  north_w: 'north', north_e: 'north', south_w: 'south', south_e: 'south',
  curve_nw: 'curve', curve_ne: 'curve', curve_sw: 'curve', curve_se: 'curve',
};
export const SIDE_NAME: Record<BlockSide, string> = { main: 'Haupttribüne', opposite: 'Gegengerade', north: 'Nordtribüne', south: 'Südtribüne', curve: 'alle Kurven' };
export const sideBlocks = (side: BlockSide): BlockId[] => BLOCK_IDS.filter((id) => BLOCK_SIDE[id] === side);
export const SEAT_NAME: Record<SeatType, string> = { steh: 'Stehplätze', bank: 'Holzbänke', schale: 'Schalensitze', komfort: 'Komfortsitze', business: 'Business-Seats' };
export const ROOF_NAME: Record<RoofType, string> = { none: 'kein Dach', partial: 'Teildach', full: 'volles Dach' };
export const TIER_NAME = ['Unterrang', 'Mittelrang', 'Oberrang'];

const SEATS_PER_ROW = 170;
const SIDE_LENGTH: Record<BlockSide, number> = { main: 1 / 3, opposite: 1 / 3, north: 0.31, south: 0.31, curve: 0.22 };
const LENGTH = (id: BlockId) => SIDE_LENGTH[BLOCK_SIDE[id]];
/** Relative Länge eines Blocks (Gerade = 1/3). */
export const blockLength = LENGTH;
export const ROOF_COVER = (r: RoofType) => ({ none: 0, partial: 0.5, full: 1 } as const)[r];
const DENSITY: Record<SeatType, number> = { steh: 2.0, bank: 1.25, schale: 1, komfort: 0.85, business: 0.55 };
/** Preisfaktor der Platzart (relativ zum Grundpreis). */
export const SEAT_PRICE: Record<SeatType, number> = { steh: 0.75, bank: 0.9, schale: 1.1, komfort: 1.45, business: 3.2 };
/** Baukosten je Platz (1975-Basis). */
const SEAT_COST: Record<SeatType, number> = { steh: 35, bank: 65, schale: 120, komfort: 210, business: 550 };
const ROOF_COST: Record<RoofType, number> = { none: 0, partial: 22, full: 55 };
const ROOF_SHARE: Record<RoofType, number> = { none: 0, partial: 0.5, full: 1 };
export const VIP_COST = 125000;
export const LOUNGE_COST = 55000;
export const MAX_LOUNGES: Record<BlockId, number> = {
  main_n: 3, main_m: 6, main_s: 3, opp_n: 3, opp_m: 4, opp_s: 3, north_w: 2, north_e: 2, south_w: 2, south_e: 2,
  curve_nw: 1, curve_ne: 1, curve_sw: 1, curve_se: 1,
};
/** VIP-Bereich nur auf den Geraden und hinter dem Tor, Anzeigetafel nur hinter dem Tor und in den Kurven. */
export const vipAllowed = (id: BlockId) => BLOCK_SIDE[id] !== 'curve';
export const scoreboardAllowed = (id: BlockId) => BLOCK_SIDE[id] !== 'main' && BLOCK_SIDE[id] !== 'opposite';
/** Obergrenze der Stadt (Wunsch Pascal 15.12.2026: reine Stehplatz-Stadien, eng gebaut, über 100.000 wie früher Hampden oder das große Rund in Rio). */
export const MAX_CAPACITY = 150000;

/** Verfügbarkeit der Platzarten je Epoche. */
export function seatAvailable(seat: SeatType, year: number): boolean {
  if (seat === 'bank') return year < 2000;
  if (seat === 'komfort') return year >= 1988;
  if (seat === 'business') return year >= 1992;
  return true;
}
export const vipAvailable = (year: number) => year >= 1980;
export const loungesAvailable = (year: number) => year >= 1985;
export const videoWall = (year: number) => year >= 1994;
/** Ab 1998: internationale Spiele nur mit Sitzplätzen. */
export const allSeaterEuro = (year: number) => year >= 1998;

export function tierCapacity(id: BlockId, t: StadiumTier): number {
  return Math.round((SEATS_PER_ROW * LENGTH(id) * t.rows * DENSITY[t.seat] * SPACE_FACTOR[spaceOf(t)]) / 50) * 50;
}
export function blockCapacity(b: StadiumBlock): number {
  return b.tiers.reduce((s, t) => s + tierCapacity(b.id, t), 0);
}
export function blocksCapacity(blocks: StadiumBlock[]): number {
  return blocks.reduce((s, b) => s + blockCapacity(b), 0);
}
/** Europapokal ab 1998: Stehränge werden mit Klappsitzen bestuhlt und fassen dann nur die Hälfte. */
export function euroCapacity(blocks: StadiumBlock[], capacity: number): number {
  const seated = seatedCapacity(blocks);
  return Math.max(1000, Math.min(capacity, Math.round(seated + (blocksCapacity(blocks) - seated) / 2)));
}
export function seatedCapacity(blocks: StadiumBlock[]): number {
  return blocks.reduce((s, b) => s + b.tiers.filter((t) => t.seat !== 'steh').reduce((a, t) => a + tierCapacity(b.id, t), 0), 0);
}

/** Preismix (kapazitätsgewichteter Preisfaktor). */
export function priceMix(blocks: StadiumBlock[]): number {
  let cap = 0, val = 0;
  for (const b of blocks) for (const t of b.tiers) { const c = tierCapacity(b.id, t); cap += c; val += c * SEAT_PRICE[t.seat]; }
  return cap ? val / cap : 1;
}
/** Ticket-Faktor gegenüber dem Stand bei Einführung der Blöcke (KI-Vereine: 1). */
export function ticketFactor(club: Club): number {
  const b = club.stadium.blocks;
  if (!b?.length || !club.stadium.priceBase) return 1;
  return clamp(priceMix(b) / club.stadium.priceBase, 0.7, 2.2);
}
export function roofShare(blocks: StadiumBlock[]): number {
  let cap = 0, cov = 0;
  for (const b of blocks) { const c = blockCapacity(b); cap += c; cov += c * ROOF_SHARE[b.roof]; }
  return cap ? cov / cap : 0;
}
/** Zuschauer-Faktor durch Überdachung (Regen, Winter). */
export function roofAttendanceFactor(club: Club, weather: string, month: number): number {
  const b = club.stadium.blocks;
  if (!b?.length) return 1;
  const share = roofShare(b);
  const bonus = weather === 'regen' ? 0.07 : (month >= 11 || month <= 2) ? 0.035 : 0.01;
  return 1 + share * bonus;
}
/** Ein VIP-Bereich zählt wie 6 Logen (Gerade bzw. hinter dem Tor). */
export function vipAreaBoxes(club: Club): number {
  return (club.stadium.blocks ?? []).reduce((s, b) => s + (b.vip ? Math.round(18 * LENGTH(b.id)) : 0), 0);
}
/** Ausbaustufe 1–5 aus dem Blockzustand (für Gelände, Wiki, Vergleiche). */
export function derivedLevel(blocks: StadiumBlock[]): number {
  const cap = blocksCapacity(blocks);
  const seated = cap ? seatedCapacity(blocks) / cap : 0;
  const score = cap / 16000 + seated * 1.2 + roofShare(blocks) * 1.2 + (blocks.some((b) => b.vip) ? 0.4 : 0);
  return clamp(Math.round(score), 1, 5);
}

type Legacy = Omit<StadiumBlock, 'id'> & { id: string };
const LEGACY_IDS = ['main', 'opposite', 'north', 'south'];
export const isLegacyBlocks = (blocks: { id: string }[] | undefined) => !!blocks?.some((b) => LEGACY_IDS.includes(b.id));

/** Platzart für einen neuen Rang: wie der oberste Rang des Blocks. */
const topSeat = (b: StadiumBlock): SeatType => b.tiers[b.tiers.length - 1]?.seat ?? 'steh';

/** Vier alte Seiten-Blöcke → 14 Blöcke (Kurven übernehmen die Hintertor-Tribüne). */
export function splitLegacyBlocks(old: Legacy[]): StadiumBlock[] {
  const get = (id: string) => old.find((b) => b.id === id) ?? old[0];
  const copy = (b: Legacy, id: BlockId, patch: Partial<StadiumBlock> = {}): StadiumBlock =>
    ({ ...JSON.parse(JSON.stringify(b)), vip: false, lounges: 0, scoreboard: false, ...patch, id });
  const share = (n: number, parts: number[], max: number[]) => {
    const tot = parts.reduce((a, b) => a + b, 0);
    let left = n;
    return parts.map((p, i) => { const v = i === parts.length - 1 ? left : Math.round((n * p) / tot); const r = Math.min(max[i], Math.max(0, v)); left -= r; return r; });
  };
  const out: StadiumBlock[] = [];
  for (const [side, ids] of [['main', ['main_n', 'main_m', 'main_s']], ['opposite', ['opp_n', 'opp_m', 'opp_s']]] as [string, BlockId[]][]) {
    const b = get(side);
    const l = share(b.lounges, [1, 2, 1], ids.map((id) => MAX_LOUNGES[id]));
    ids.forEach((id, i) => out.push(copy(b, id, { vip: b.vip && i === 1, lounges: l[i] })));
  }
  for (const [side, ids] of [['north', ['north_w', 'north_e']], ['south', ['south_w', 'south_e']]] as [string, BlockId[]][]) {
    const b = get(side);
    const l = share(b.lounges, [1, 1], [2, 2]);
    ids.forEach((id, i) => out.push(copy(b, id, { vip: b.vip && i === 0, lounges: l[i], scoreboard: !!b.scoreboard && i === 1 })));
  }
  for (const [id, from] of [['curve_nw', 'north'], ['curve_ne', 'north'], ['curve_sw', 'south'], ['curve_se', 'south']] as [BlockId, string][]) {
    const b = get(from);
    out.push(copy(b, id, { roof: b.roof === 'full' ? 'full' : 'none' }));
  }
  return out;
}

/** Alte Spielstände: vier Blöcke in 14 umwandeln, Kapazität und Ticketfaktor bleiben. */
export function convertLegacyBlocks(club: Club): boolean {
  const st = club.stadium;
  if (!isLegacyBlocks(st.blocks)) return false;
  let old = st.blocks as unknown as Legacy[];
  // laufender Umbau eines alten Blocks: sofort fertigstellen
  const p = st.blockProject as unknown as { blockId: string; target: Legacy; capacityLoss: number } | undefined;
  if (p && LEGACY_IDS.includes(p.blockId)) {
    old = old.map((b) => (b.id === p.blockId ? p.target : b));
    st.blockProject = undefined;
  }
  const oldCap = legacyCapacity(old);
  const factor = st.priceBase ? priceMixLegacy(old) / st.priceBase : 1;
  const blocks = splitLegacyBlocks(old);
  fitStructure(blocks, oldCap, topSeat);
  st.blocks = blocks;
  st.rules = 2;
  st.capacity = blocksCapacity(blocks);
  st.vipBoxes = blocks.reduce((s, b) => s + b.lounges, 0);
  st.priceBase = priceMix(blocks) / (factor || 1);
  return true;
}
const legacyLen = (id: string) => (id === 'main' || id === 'opposite' ? 1 : 0.62);
function legacyCapacity(old: Legacy[]): number {
  return old.reduce((s, b) => s + b.tiers.reduce((a, t) => a + Math.round((SEATS_PER_ROW * legacyLen(b.id) * t.rows * DENSITY[t.seat]) / 50) * 50, 0), 0);
}
function priceMixLegacy(old: Legacy[]): number {
  let cap = 0, val = 0;
  for (const b of old) for (const t of b.tiers) { const c = t.rows * DENSITY[t.seat] * legacyLen(b.id); cap += c; val += c * SEAT_PRICE[t.seat]; }
  return cap ? val / cap : 1;
}

// -----------------------------------------------------------------------------
// Einführung: Blöcke aus Kapazität, Stufe, Logen und Epoche ableiten
// -----------------------------------------------------------------------------
export function migrateBlocks(club: Club, year: number): StadiumBlock[] {
  const L = club.infrastructure?.stadium ?? 1;
  const V = club.stadium.vipBoxes ?? 0;
  const seatMain: SeatType = year < 1985 ? 'bank' : 'schale';
  const modern = year >= 1998;
  const roofMain: RoofType = L >= 4 || (modern && L >= 3) ? 'full' : 'partial';
  const roofOther: RoofType = L >= 5 || (modern && L >= 4) ? 'full' : L >= 4 ? 'partial' : 'none';
  const t = (seat: SeatType, rows = 20): StadiumTier => ({ seat, rows });
  // Einnahmen-neutral: ein VIP-Bereich ersetzt sechs der bisherigen Logen.
  const vipMain = vipAvailable(year) && V >= 6;
  const Vl = loungesAvailable(year) ? (vipMain ? V - 6 : V) : 0;
  const lMain = Math.min(12, Math.round(Vl * 0.6));
  const legacy: Legacy[] = [
    { id: 'main', tiers: L >= 3 ? [t(seatMain), t(modern ? 'schale' : seatMain, 14)] : [t(seatMain)], roof: roofMain, vip: vipMain, lounges: lMain },
    { id: 'opposite', tiers: L >= 4 ? [t(modern ? 'schale' : 'steh'), t(modern ? 'schale' : 'bank', 14)] : [t(modern ? 'schale' : 'steh')], roof: roofOther,
      vip: false, lounges: Math.max(0, Math.min(10, Vl - lMain)) },
    { id: 'north', tiers: L >= 5 ? [t('steh'), t(modern ? 'schale' : 'steh', 14)] : [t('steh')], roof: roofOther, vip: false, lounges: 0, scoreboard: true },
    { id: 'south', tiers: L >= 5 ? [t(modern ? 'schale' : 'steh'), t(modern ? 'schale' : 'steh', 14)] : [t(modern ? 'schale' : 'steh')], roof: roofOther, vip: false, lounges: 0 },
  ];
  const blocks = splitLegacyBlocks(legacy);
  growToCapacity(blocks, club.stadium.capacity, topSeat);
  return blocks;
}

/** Ausbaugrößen je Tribüne und Ecken so wählen, dass die Kapazität ungefähr `target` ergibt (neue Ränge: Platzart aus `seatFor`; engine/stadiumRules.ts). */
export function growToCapacity(blocks: StadiumBlock[], target: number, seatFor: (b: StadiumBlock) => SeatType): void {
  fitStructure(blocks, target, seatFor);
}

/**
 * Alte Spielstände (freie Reihen 3–36, ungleich hohe Blöcke): Stadion auf die Bauregeln umstellen.
 * Kapazität bleibt ungefähr gleich, Platzarten, Dächer, Logen und der Ticketfaktor bleiben. Idempotent;
 * wartet, solange ein Umbau läuft.
 */
export function convertToRules(club: Club): boolean {
  const st = club.stadium;
  if (!st.blocks?.length || st.rules === 2 || st.blockProject || isLegacyBlocks(st.blocks)) return false;
  if (!followsRules(st.blocks)) {
    const factor = st.priceBase ? priceMix(st.blocks) / st.priceBase : 1;
    fitStructure(st.blocks, blocksCapacity(st.blocks), topSeat);
    st.capacity = blocksCapacity(st.blocks);
    st.vipBoxes = st.blocks.reduce((s, b) => s + b.lounges, 0);
    if (st.priceBase) st.priceBase = priceMix(st.blocks) / (factor || 1);
  }
  st.rules = 2;
  return true;
}

// -----------------------------------------------------------------------------
// Umbau planen: Kosten, Kapazität, Bauzeit, Stimmung, Prüfungen
// -----------------------------------------------------------------------------
export interface BlockPlan {
  ok: boolean;
  errors: string[];
  /** Kosten in 1975-Basis. */
  costBase: number;
  addCapacity: number;
  months: number;
  /** Erwartete Wirkung auf die Fanstimmung (Punkte). */
  mood: number;
  notes: string[];
  changed: boolean;
}

export function planBlock(cur: StadiumBlock, target: StadiumBlock, year: number, totalCapacity: number, tradition: number,
  /** Baujahr des Stadions und Bauweisen-Vergleich (engine/stadiumStandard.ts); fehlt = alte Regeln. */
  age?: { built?: number; lookChanged?: boolean; maxLounges?: number }): BlockPlan {
  const errors: string[] = [], notes: string[] = [];
  let cost = 0, demolish = 0, converted = 0, addedStanding = 0;
  errors.push(...tierErrors(target));
  target.tiers.forEach((t, i) => {
    if (!seatAvailable(t.seat, year) && cur.tiers[i]?.seat !== t.seat) errors.push(`${SEAT_NAME[t.seat]} gibt es ${t.seat === 'bank' ? 'nicht mehr' : 'noch nicht'}.`);
    const old = cur.tiers[i];
    const cap = tierCapacity(target.id, t);
    const rare = t.seat === 'schale' && year < 1985 ? 1.4 : 1;
    if (!old) { cost += cap * SEAT_COST[t.seat] * rare * 1.3; if (t.seat === 'steh') addedStanding += cap; return; }
    const oldCap = tierCapacity(cur.id, old);
    if (old.seat !== t.seat) {
      cost += cap * SEAT_COST[t.seat] * rare * 0.6;
      if (old.seat === 'steh' && t.seat !== 'steh') converted += oldCap;
      if (t.seat === 'steh' && old.seat !== 'steh') addedStanding += cap;
    }
    if (t.rows > old.rows) cost += (t.rows - old.rows) / t.rows * cap * SEAT_COST[t.seat] * rare;
    if (t.rows < old.rows) demolish += Math.max(0, oldCap - cap);
    // Anderes Platzangebot bei gleicher Platzart: Reihen neu bestuhlen.
    if (old.seat === t.seat && spaceOf(old) !== spaceOf(t)) cost += cap * SEAT_COST[t.seat] * rare * 0.25;
  });
  for (let i = target.tiers.length; i < cur.tiers.length; i++) demolish += tierCapacity(cur.id, cur.tiers[i]);
  cost += demolish * 15;
  const newCap = blockCapacity(target), oldCap = blockCapacity(cur);
  if (ROOF_SHARE[target.roof] > ROOF_SHARE[cur.roof]) cost += newCap * (ROOF_COST[target.roof] - ROOF_COST[cur.roof]);
  else if (target.roof === cur.roof && newCap > oldCap) cost += (newCap - oldCap) * ROOF_COST[target.roof];
  if (target.vip && !cur.vip) { if (!vipAvailable(year)) errors.push('VIP-Bereiche gibt es erst ab 1980.'); cost += VIP_COST; }
  // Bauliche Grenzen für Hospitality: Business-Ränge nur auf den Geraden, höchstens einer je Block.
  const bizTiers = target.tiers.filter((t) => t.seat === 'business').length;
  if (bizTiers > cur.tiers.filter((t) => t.seat === 'business').length) {
    if (BLOCK_SIDE[target.id] !== 'main' && BLOCK_SIDE[target.id] !== 'opposite') errors.push('Business-Seats gibt es nur auf Haupttribüne und Gegengerade.');
    if (bizTiers > 1) errors.push('Höchstens ein Business-Rang je Block.');
  }
  if (target.lounges > cur.lounges) {
    if (!loungesAvailable(year)) errors.push('Logen gibt es erst ab 1985.');
    cost += (target.lounges - cur.lounges) * LOUNGE_COST;
  }
  const maxL = age?.maxLounges ?? MAX_LOUNGES[target.id];
  if (target.lounges > maxL && target.lounges > cur.lounges) errors.push(`Höchstens ${maxL} Logen in diesem Block.`);
  if (target.vip && !cur.vip && !vipAllowed(target.id)) errors.push('In den Kurven gibt es keinen VIP-Bereich.');
  if (target.scoreboard && !cur.scoreboard && !scoreboardAllowed(target.id)) errors.push('Anzeigetafeln stehen hinter dem Tor oder in den Kurven.');
  if (target.lounges > 0 && target.tiers.length > 0 && target.tiers.length < 2 && target.roof !== 'full') errors.push('Logen brauchen einen zweiten Rang oder ein volles Dach.');
  if (target.scoreboard && !cur.scoreboard) cost += videoWall(year) ? 250000 : 20000;
  if (totalCapacity - oldCap + newCap > MAX_CAPACITY) errors.push(`Mehr als ${MAX_CAPACITY.toLocaleString('de-DE')} Plätze genehmigt die Stadt nicht.`);

  // Stimmung: Sitze statt Stehplätze tun Traditionsvereinen und Ultras weh.
  const ultra = year >= 2005 && year < 2015;
  let mood = 0;
  if (converted) mood -= Math.min(12, (converted / 1500) * (tradition >= 70 || ultra ? 1.5 : 0.8));
  if (addedStanding && year >= 2005) mood += Math.min(3, addedStanding / 3000);
  if (ROOF_SHARE[target.roof] > ROOF_SHARE[cur.roof]) mood += 2;
  if ((target.vip && !cur.vip) || target.lounges > cur.lounges) mood -= tradition >= 70 ? 1 : 0;
  if (converted) notes.push(`${converted.toLocaleString('de-DE')} Stehplätze werden zu Sitzplätzen.`);
  if (allSeaterEuro(year) && target.tiers.some((t) => t.seat === 'steh')) notes.push('Im Europapokal werden Stehränge bestuhlt und fassen nur die Hälfte.');

  // Andere Bauweise: Fassade, Dachrand und Sitze werden erneuert.
  if (age?.lookChanged) { cost += newCap * 25; notes.push('Der Block wird in einer anderen Bauweise erneuert – er passt dann nicht mehr zu den Nachbarn im alten Look.'); }
  const added = Math.max(0, newCap - oldCap);
  const months = clamp(Math.round(3 + added / 2500 + (target.roof !== cur.roof ? 3 : 0) + (target.tiers.length > cur.tiers.length ? 2 : 0) + (age?.lookChanged ? 1 : 0)), 2, 18);
  const changed = JSON.stringify(cur) !== JSON.stringify(target);
  if (!changed) errors.push('Es ist nichts geändert.');
  return { ok: !errors.length, errors, costBase: Math.round(cost / 1000) * 1000, addCapacity: newCap - oldCap, months, mood: Math.round(mood * 10) / 10, notes, changed };
}

/** Datum + Monate (UTC, ISO). */
export function addMonths(date: string, months: number): string {
  const d = new Date(date + 'T00:00:00Z');
  d.setUTCMonth(d.getUTCMonth() + months);
  return d.toISOString().slice(0, 10);
}
