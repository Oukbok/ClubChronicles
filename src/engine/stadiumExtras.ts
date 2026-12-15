// =============================================================================
// STADION-AUSSTATTUNG (eigener Verein, Wunsch Pascal): Anzeigetafel nach Art und
// Ort, Banden, Laufbahn – dazu die Fan-Tribünen (Gästeblock, Fankurve).
// -----------------------------------------------------------------------------
// • Anzeigetafel: Art je Epoche (Handtafel → Glühlampen-Tafel → Videowand →
//   LED-Wand → Videowürfel über dem Mittelkreis), an 1–2 Orten hinter den Toren
//   oder in den Ecken; der Würfel hängt unter dem Dach und braucht geschlossene
//   Dächer über beiden Geraden. Wirkt auf den Komfort (Teil „Anzeigetafel“).
// • Banden: Holz → Kunststoff → Prismenwender → LED; wirkt auf den Wert der
//   Bandenwerbung (engine/sponsorship.ts boardValue, nur eigener Verein).
// • Laufbahn: die Zuschauer sitzen weiter weg (Komfortteil „Nähe zum Feld“).
// • Fehlt `Stadium.extras` (alte Spielstände), wird sie aus den Blöcken und der
//   Epoche abgeleitet – ohne Änderung an Zuschauern oder Erlösen.
// • Fan-Tribünen (`Stadium.fans`): Gästeblock auf einer Tribüne (das Kontingent
//   kommt dann von dort, engine/seating.ts capsFor/standCaps) und die Fankurve
//   der eigenen Anhänger; günstige Stehplätze dort heben die Stimmung
//   (fanStandMood, game/environmentGame.ts). Gäste- und Heimbereich gibt es in
//   allen Ländern (DFL 10 %, England 3.000 bzw. 10 %, Uefa/Spanien 5 %); Stehen
//   ist nicht überall erlaubt (data/fanCulture.ts).
// • Kombinieren (Wunsch Pascal 15.12.2026): drei Typen – Anzeigetafel (Hand, elektronisch), Videowand (Videowand,
//   LED-Wand, Videoring ums ganze Stadion) und „über dem Spielfeld“ (Würfel, großer Würfel, Videoring am Dach).
//   Innerhalb eines Typs tauscht die Wahl, verschiedene Typen stehen nebeneinander (`StadiumExtras.boards`,
//   lesen über boardsOf, schreiben über withBoards; `board`/`spots` bleiben als wichtigste Anzeige erhalten).
// Reine Rechenlogik – Bau über game/stadiumGame.ts (startBlockBuild mit extras).
// =============================================================================
import type { BlockId, Club, StadiumBlock, StandId } from '../types';
import { BLOCK_SIDE, SIDE_NAME } from './stadiumBlocks';
import { loungeBand } from './stadiumRules';
import { profileOf } from '../stadium3d/layout';

export type BoardKind = 'hand' | 'elektro' | 'video' | 'led' | 'ring' | 'cube' | 'ledcube' | 'modcube' | 'halo';
export type BoardGroup = 'tafel' | 'wand' | 'mitte';
export const BOARD_GROUPS: BoardGroup[] = ['tafel', 'wand', 'mitte'];
export const boardGroup = (k: string): BoardGroup => (k === 'hand' || k === 'elektro' ? 'tafel' : k === 'video' || k === 'led' || k === 'ring' ? 'wand' : 'mitte');
/** Anzeigen, die an gewählten Orten stehen (hinter den Toren, in den Ecken). */
export const usesSpots = (k: string): boolean => k === 'hand' || k === 'elektro' || k === 'video' || k === 'led';
export interface BoardSet { kind: BoardKind; spots: BoardSpot[] }
/** Anzeigen, die unter dem Dach über dem Mittelkreis hängen (ein Ort „center“, volles Dach über beiden Geraden). */
export const isCube = (k: string): boolean => k === 'cube' || k === 'ledcube' || k === 'modcube';
export type BoardSpot = 'north' | 'south' | 'nw' | 'ne' | 'sw' | 'se' | 'center';
export type AdsKind = 'holz' | 'druck' | 'prisma' | 'led';
export interface StadiumExtras {
  board: BoardKind | 'none';
  spots: BoardSpot[];
  /** Alle Anzeigen nebeneinander, höchstens eine je Typ (fehlt = nur `board`/`spots`, ältere Stände). */
  boards?: BoardSet[];
  ads: AdsKind;
  track: boolean;
}

export interface KindDef<K extends string> { id: K; name: string; from: number; until?: number; text: string; cost: number; value: number }

/**
 * Anzeigetafeln je Epoche (Kosten in 1975-Basis je Ort, Wert = Komfortanteil 0…1). Preise gesenkt (Pascal 15.12.2026):
 * 2025 kostet eine LED-Wand rund 2 Mio. €, der Würfel 5, der große Würfel und der Videoring 10, der Dachring 15 Mio. €.
 */
export const BOARD_KINDS: KindDef<BoardKind>[] = [
  { id: 'hand', name: 'Handanzeigetafel', from: 0, until: 1995, cost: 8000, value: 0.35, text: 'Zahlentafeln, von Hand umgesteckt – Spielstand ja, Spielzeit nein.' },
  { id: 'elektro', name: 'Elektronische Tafel', from: 1965, until: 2012, cost: 20000, value: 0.6, text: 'Glühlampen-Matrix mit Uhr, Torschützen und Laufschrift.' },
  { id: 'video', name: 'Videowand', from: 1994, cost: 60000, value: 0.8, text: 'Großbildleinwand mit Wiederholungen und Stadionprogramm.' },
  { id: 'led', name: 'LED-Videowand', from: 2004, cost: 45000, value: 0.9, text: 'Helle LED-Wand, auch bei Sonne gut lesbar, Werbung zwischen den Szenen.' },
  { id: 'ring', name: 'Videoring', from: 2012, cost: 220000, value: 1, text: 'Ein Videoband läuft rund um das ganze Stadion – braucht Ränge auf allen Seiten.' },
  { id: 'cube', name: 'Videowürfel', from: 2005, cost: 110000, value: 1, text: 'Vier Bildschirme über dem Mittelkreis unter dem Dach – jeder Platz sieht ein Bild.' },
  { id: 'ledcube', name: 'Videowände plus Würfel', from: 2010, cost: 200000, value: 1, text: 'Videowürfel über dem Mittelkreis, dazu LED-Videowände hinter beiden Toren.' },
  { id: 'modcube', name: 'Großer Videowürfel', from: 2018, cost: 220000, value: 1, text: 'Breiter Würfel mit vier großen Bildflächen und einem Laufband darunter.' },
  { id: 'halo', name: 'Videoring am Dach', from: 2019, cost: 330000, value: 1, text: 'Bildband an der Innenkante des Dachs rund um das Spielfeld, die Bilder zeigen zu den Rängen.' },
];
/** Banden je Epoche (Kosten in 1975-Basis für das ganze Feld, Wert = Faktor der Bandenwerbung). */
export const ADS_KINDS: KindDef<AdsKind>[] = [
  { id: 'holz', name: 'Holzbanden', from: 0, until: 2005, cost: 6000, value: 0.95, text: 'Von Hand bemalte Holztafeln, ein Motiv für die ganze Saison.' },
  { id: 'druck', name: 'Kunststoffbanden', from: 1978, cost: 30000, value: 1, text: 'Bedruckte Kunststoff- und Planenbanden, schnell gewechselt.' },
  { id: 'prisma', name: 'Prismenwender', from: 1990, until: 2015, cost: 90000, value: 1.08, text: 'Drehende Prismen zeigen drei Motive im Wechsel.' },
  { id: 'led', name: 'LED-Banden', from: 2006, cost: 300000, value: 1.2, text: 'Leuchtbanden mit wechselnden Motiven im Minutentakt – mehr Werbezeit je Spiel.' },
];
export const TRACK_ADD_COST = 80000;
export const TRACK_REMOVE_COST = 60000;

export const SPOT_NAME: Record<BoardSpot, string> = {
  north: 'Hinter dem Tor Nord', south: 'Hinter dem Tor Süd', nw: 'Ecke Nordwest', ne: 'Ecke Nordost', sw: 'Ecke Südwest', se: 'Ecke Südost', center: 'Über dem Mittelkreis',
};
/** Block, auf dem eine Tafel steht (Zeichnung). */
export const SPOT_BLOCK: Record<Exclude<BoardSpot, 'center'>, BlockId> = {
  north: 'north_e', south: 'south_w', nw: 'curve_nw', ne: 'curve_ne', sw: 'curve_sw', se: 'curve_se',
};
const BLOCK_SPOT: Partial<Record<BlockId, BoardSpot>> = {
  north_e: 'north', north_w: 'north', south_w: 'south', south_e: 'south', curve_nw: 'nw', curve_ne: 'ne', curve_sw: 'sw', curve_se: 'se',
};
export const MAX_SPOTS = 2;

const inEra = (k: { from: number; until?: number }, year: number) => year >= k.from && (k.until == null || year <= k.until);
/** Wählbare Anzeigen; „Videowände plus Würfel“ ist seit dem Kombinieren nur noch eine alte Schreibweise. */
export const boardKindsFor = (year: number, keep: string[] = []) => BOARD_KINDS.filter((k) => k.id !== 'ledcube' && (inEra(k, year) || keep.includes(k.id)));

/** Alle Anzeigen eines Stadions (alte Stände: aus `board`/`spots`). */
export function boardsOf(x: Pick<StadiumExtras, 'board' | 'spots' | 'boards'>): BoardSet[] {
  if (x.boards) return x.boards;
  if (x.board === 'none') return [];
  if (x.board === 'ledcube') return [{ kind: 'led', spots: ['north', 'south'] }, { kind: 'cube', spots: ['center'] }];
  return [{ kind: x.board, spots: usesSpots(x.board) ? x.spots.filter((s) => s !== 'center') : x.spots }];
}
/** Anzeigen setzen; `board`/`spots` tragen die wertvollste (für ältere Leser). */
export function withBoards(x: StadiumExtras, sets: BoardSet[]): StadiumExtras {
  const list = [...sets].sort((a, b) => BOARD_GROUPS.indexOf(boardGroup(a.kind)) - BOARD_GROUPS.indexOf(boardGroup(b.kind)));
  const top = [...list].sort((a, b) => boardDef(b.kind).value - boardDef(a.kind).value)[0];
  return { ...x, board: top?.kind ?? 'none', spots: top?.spots ?? [], boards: list };
}
const setKey = (s: BoardSet) => `${s.kind}:${[...s.spots].sort().join(',')}`;
export const sameBoards = (a: StadiumExtras, b: StadiumExtras) => boardsOf(a).map(setKey).sort().join('|') === boardsOf(b).map(setKey).sort().join('|');
export const adsKindsFor = (year: number, keep?: string) => ADS_KINDS.filter((k) => inEra(k, year) || k.id === keep);
export const boardDef = (id: BoardKind) => BOARD_KINDS.find((k) => k.id === id)!;
export const adsDef = (id: AdsKind) => ADS_KINDS.find((k) => k.id === id)!;

/** Banden der Epoche (Standard für alte Spielstände und KI-Vereine). */
export function adsOfEra(year: number): AdsKind { return year < 1988 ? 'holz' : year < 1995 ? 'druck' : year < 2010 ? 'prisma' : 'led'; }
/** Tafel der Epoche, wenn ein Block eine Anzeigetafel hat. */
function boardOfEra(year: number): BoardKind { return year >= 2008 ? 'led' : year >= 1994 ? 'video' : year >= 1972 ? 'elektro' : 'hand'; }

function hashId(s: string): number { let h = 0; for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; }

/** Ausstattung eines Stadions (abgeleitet, wenn noch nicht gespeichert). */
export function extrasOf(club: Club, year: number): StadiumExtras {
  const st = club.stadium;
  if (st.extras) return st.extras;
  const spots = [...new Set((st.blocks ?? []).filter((b) => b.scoreboard).map((b) => BLOCK_SPOT[b.id]).filter((s): s is BoardSpot => !!s))].slice(0, MAX_SPOTS);
  return {
    board: spots.length ? boardOfEra(year) : 'none', spots, ads: adsOfEra(year),
    track: (st.built ?? 1970) < 1980 && hashId(club.id) % 4 === 0,
  };
}
/**
 * Ausstattung, die ein Neubau von sich aus mitbringt (im Baupreis enthalten): Tafel und Banden der Zeit an den Orten der
 * neuen Blöcke, keine Laufbahn. Was der Bauherr anders wählt (Wunsch Pascal 15.12.2026), kostet den Aufpreis aus planExtras.
 */
export function freshExtras(club: Club, blocks: StadiumBlock[], year: number): StadiumExtras {
  return { ...extrasOf({ ...club, stadium: { ...club.stadium, extras: undefined, blocks, built: year } } as Club, year), track: false };
}
/** Gespeicherte Ausstattung anlegen (idempotent). */
export function ensureExtras(club: Club, year: number): StadiumExtras {
  if (!club.stadium.extras) club.stadium.extras = extrasOf(club, year);
  return club.stadium.extras;
}

/** Würfel möglich? Geschlossenes Dach über beiden Geraden. */
export function cubeAllowed(blocks: StadiumBlock[]): boolean {
  const straight = blocks.filter((b) => BLOCK_SIDE[b.id] === 'main' || BLOCK_SIDE[b.id] === 'opposite');
  return straight.length > 0 && straight.every((b) => b.roof === 'full');
}

/** Rundum Ränge? (Videoring ums Stadion) */
export const closedBowl = (blocks: StadiumBlock[]): boolean => blocks.length > 0 && blocks.every((b) => b.tiers.length > 0);
/**
 * Dachhöhe je Block, wie das 3D-Modell sie zeichnet (stadium3d/build.ts): Haben rundum alle Blöcke dieselben Ränge, liegt
 * das Dach als Ring auf der Höhe der höchsten Tribüne (auch wenn Stehränge flacher sind oder nur eine Seite Logen hat);
 * sonst richtet sich jedes Dach nach seiner Tribüne (Logenband je Seite, in den Kurven je Block).
 */
export function roofHeights(blocks: StadiumBlock[]): number[] {
  const key = (b: StadiumBlock) => b.tiers.map((t) => t.rows).join('/');
  const ring = blocks.length > 1 && blocks.every((b) => b.tiers.length && key(b) === key(blocks[0]));
  const band = (b: StadiumBlock) => (BLOCK_SIDE[b.id] === 'curve' ? b.lounges > 0 || b.vip : loungeBand(blocks, BLOCK_SIDE[b.id]));
  if (ring) { const any = blocks.some((b) => b.lounges > 0 || b.vip), top = Math.max(...blocks.map((b) => profileOf(b, any).height)); return blocks.map(() => top); }
  return blocks.map((b) => profileOf(b, band(b)).height);
}
const sides = (bs: StadiumBlock[]) => [...new Set(bs.map((b) => SIDE_NAME[BLOCK_SIDE[b.id]].replace('alle Kurven', 'Kurven')))].join(', ');
/** Was dem Videoring am Dach fehlt, mit den betroffenen Tribünen (leer = möglich). Höhen bis 2 m Unterschied gelten als gleich. */
export function haloNeeds(blocks: StadiumBlock[]): string {
  const open = blocks.filter((b) => !b.tiers.length);
  if (!blocks.length || open.length) return `Der Videoring am Dach braucht rundum Ränge – es fehlen: ${sides(open)}.`;
  const bare = blocks.filter((b) => b.roof !== 'full');
  if (bare.length) return `Der Videoring am Dach braucht rundum ein volles Dach – es fehlt über: ${sides(bare)}.`;
  const h = roofHeights(blocks), hi = Math.max(...h), lo = Math.min(...h);
  if (hi - lo <= 2) return '';
  const low = blocks.filter((_, i) => hi - h[i] > 2);
  return `Der Videoring am Dach braucht rundum ein gleich hohes Dach. Zu niedrig: ${sides(low)} (bis ${Math.round(hi - lo)} m unter dem höchsten Dach) – plane dort gleich viele Reihen wie auf der höchsten Tribüne.`;
}
export const haloAllowed = (blocks: StadiumBlock[]): boolean => !haloNeeds(blocks);
/** Was einer Anzeige am Bau fehlt (leer = möglich). */
export function boardNeeds(kind: BoardKind, blocks: StadiumBlock[]): string {
  if (isCube(kind)) return cubeAllowed(blocks) ? '' : 'Der Videowürfel hängt unter dem Dach – beide Geraden brauchen ein volles Dach.';
  if (kind === 'halo') return haloNeeds(blocks);
  if (kind === 'ring') return closedBowl(blocks) ? '' : 'Der Videoring braucht Ränge auf allen Seiten.';
  return '';
}

/** Komfortanteil der Anzeigetafel (0…1): die beste der Anzeigen zählt. */
export function boardComfort(x: StadiumExtras): number {
  return Math.max(0, ...boardsOf(x).map((s) => {
    const v = boardDef(s.kind).value;
    return !usesSpots(s.kind) ? v : !s.spots.length ? 0 : v * (s.spots.length >= 2 ? 1 : 0.75);
  }));
}
/** Komfortanteil „Nähe zum Feld“ (0…1). */
export const sightComfort = (x: StadiumExtras): number => (x.track ? 0.4 : 1);

export interface ExtrasPlan { costBase: number; months: number; mood: number; notes: string[]; errors: string[]; changed: boolean }
/** Umbau der Ausstattung: Kosten (1975-Basis), Bauzeit, Stimmung, Prüfung. */
export function planExtras(cur: StadiumExtras, target: StadiumExtras, year: number, blocks: StadiumBlock[]): ExtrasPlan {
  const errors: string[] = [], notes: string[] = [];
  let cost = 0, months = 0, mood = 0;
  const boardChanged = !sameBoards(cur, target);
  if (boardChanged) {
    const was = boardsOf(cur), now = boardsOf(target);
    if (new Set(now.map((t) => boardGroup(t.kind))).size < now.length) errors.push('Je Typ ist nur eine Anzeige möglich.');
    const placed = now.filter((t) => usesSpots(t.kind)).flatMap((t) => t.spots);
    if (new Set(placed).size < placed.length) errors.push('An einem Ort steht nur eine Anzeige.');
    for (const t of now) {
      const old = was.find((c) => c.kind === t.kind);
      if (old && setKey(old) === setKey(t)) continue;
      const def = boardDef(t.kind);
      if (!inEra(def, year) && !old) errors.push(`${def.name} gibt es ${year < def.from ? 'erst ab ' + def.from : 'nicht mehr'}.`);
      const need = old ? '' : boardNeeds(t.kind, blocks);
      if (need) errors.push(need);
      if (usesSpots(t.kind)) {
        if (t.spots.includes('center')) errors.push('Über dem Mittelkreis hängt nur ein Videowürfel.');
        if (!t.spots.length) errors.push('Wähle mindestens einen Ort für die Anzeigetafel.');
        if (t.spots.length > MAX_SPOTS) errors.push(`Höchstens ${MAX_SPOTS} Anzeigetafeln je Typ.`);
      }
      const fresh = usesSpots(t.kind) ? t.spots.filter((sp) => !old || !old.spots.includes(sp)).length : 1;
      cost += def.cost * Math.max(1, fresh);
      months = Math.max(months, !usesSpots(t.kind) ? 5 : def.cost >= 40000 ? 3 : 1);
    }
    if (boardComfort(target) > boardComfort(cur)) mood += 0.5;
  }
  if (cur.ads !== target.ads) {
    const def = adsDef(target.ads);
    if (!inEra(def, year)) errors.push(`${def.name} gibt es ${year < def.from ? 'erst ab ' + def.from : 'nicht mehr'}.`);
    cost += def.cost;
    months = Math.max(months, 1);
  }
  if (cur.track !== target.track) {
    cost += target.track ? TRACK_ADD_COST : TRACK_REMOVE_COST;
    months = Math.max(months, 4);
    mood += target.track ? -2 : 2;
    notes.push(target.track ? 'Eine Laufbahn rückt die Zuschauer vom Spielfeld weg – die Fans mögen das nicht.' : 'Ohne Laufbahn sitzen die Fans näher am Spielfeld – die Stimmung profitiert.');
  }
  const changed = boardChanged || cur.ads !== target.ads || cur.track !== target.track;
  return { costBase: Math.round(cost / 1000) * 1000, months, mood, notes, errors, changed };
}

// -----------------------------------------------------------------------------
// Fan-Tribünen
// -----------------------------------------------------------------------------
export interface FanStands {
  /** Gästeblock: erste Tribüne (ältere Stände, und so lesen ihn alte Fassungen). */
  away?: StandId;
  /** Gästeblock über mehrere Tribünen (Wunsch Pascal 15.12.2026); `away` ist dann die erste davon. */
  aways?: StandId[];
  /** Fankurve: eine Tribüne (ältere Stände). */
  home?: StandId;
  /** Fankurve über mehrere Tribünen (Wunsch Pascal: z. B. Hintertor + Ecke). */
  homes?: StandId[];
  /** Ränge des Gästeblocks (0 = Unterrang …; fehlt = alle), Wunsch Pascal 15.12.2026. */
  awayTiers?: number[];
  /** Ränge der Fankurve je Tribüne (fehlt = alle). */
  homeTiers?: Partial<Record<StandId, number[]>>;
}
export const fansOf = (club: Club): FanStands => club.stadium.fans ?? {};
/** Nur die gewählten Ränge der Blöcke (keine Wahl = alle). */
export function onlyTiers(blocks: StadiumBlock[], tiers?: number[]): StadiumBlock[] {
  return tiers?.length ? blocks.map((b) => ({ ...b, tiers: b.tiers.filter((_, i) => tiers.includes(i)) })) : blocks;
}
/** Tribünen des Gästeblocks (neu: `aways`, alt: `away`). */
export const awayStands = (f: FanStands | undefined): StandId[] => f?.aways ?? (f?.away ? [f.away] : []);
/** Tribünen der Fankurve (neu: `homes`, alt: `home`). */
export const homeStands = (f: FanStands | undefined): StandId[] => f?.homes ?? (f?.home ? [f.home] : []);
