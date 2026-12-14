// =============================================================================
// FANS UND CHOREOS IM 3D-STADION (Wunsch Pascal 12/2026)
// -----------------------------------------------------------------------------
// Reine Rechnung ohne three.js: Was zeigen die Anhänger an einem Spieltag?
// Schals, Fahnen, Zaunfahnen, Doppelhalter, Choreos, Papierschnipsel, Pyrotechnik
// und Rauch – je nach Epoche, Land, Fanszene (engine/fanScene.ts), Rivalität des
// Gegners (engine/rivalry.ts) und Auslastung. Die Darstellung baut
// stadium3d/fans.ts; dieselbe Beschreibung kann die 3D-Torszene nutzen.
//
// Epochen (vereinfacht nach Pilz/Wölki 2006, Gabler 2010, Roversi 1992):
//  • 70er/80er: Kutten und gestrickte Schals, große Schwenkfahnen an langen
//    Stangen, kleine Fähnchen, Zaunfahnen der Fanclubs; Papierschnipsel und
//    Klopapierrollen (Südeuropa, Südamerika stärker).
//  • Südeuropa ab den 70ern (Italien) bzw. 80ern: Curva mit Rauch, Bengalos,
//    Papptafel-Choreos.
//  • Mitteleuropa ab Mitte 90er: Ultras – Doppelhalter, Blockfahnen, Choreos aus
//    Folien/Papptafeln; Fahnenstangen kürzer.
//  • Britische Inseln nach 1990: kaum Fahnen, Schals hochgehalten, keine Pyro.
//  • Ab 2005 überall: bedruckte Schals, Choreos bei großen Spielen, Pyro selten
//    und verboten (seltener je strenger das Land).
// Keine echten Gruppennamen, keine Schrift auf Fahnen: Motive sind Farbfelder.
// =============================================================================
import { FanGroupKind, eraWeights, ultrasFrom } from './fanScene';

export type TifoKind = 'mosaic' | 'sheet' | 'streamers';
export type TifoPattern = 'stripes' | 'diagonal' | 'ring' | 'halves' | 'chevron';

export interface FanDisplayInput {
  year: number;
  /** Land des Vereins (Kürzel wie in fanScene, z. B. `ger`, `ita`). */
  cc: string;
  /** Anteile der Fanszene je Gruppe (aus g.environment.scene); fehlt: typisch für Jahr und Land. */
  scene?: Partial<Record<FanGroupKind, number>>;
  /** Hitze der Rivalität mit dem Gegner 0–100 (fester Derbygegner zählt ≥ 55). */
  rivalHeat?: number;
  /** Auslastung 0–1. */
  rate: number;
  /** Besonderes Spiel (Pokalfinale, Europapokal, Spitzenspiel): mehr Choreo. */
  big?: boolean;
  /** Fester Zufall je Spiel (gleiche Eingabe = gleiches Bild). */
  seed?: string;
}

export interface FanDisplay {
  /** Anteil der Fans in der Kurve, die einen Schal hochhalten (0–1); auf der Gegengeraden ein Drittel davon. */
  scarves: number;
  /** Strickschal (70er–90er) oder bedruckter Schal mit Feldern (ab 1995). */
  scarfKind: 'knit' | 'printed';
  /** Kleine Fähnchen je 100 Fans in der Kurve. */
  flags: number;
  /** Große Schwenkfahnen in der Kurve (Anzahl). */
  swingFlags: number;
  /** Länge der Fahnenstangen in Metern (70er/80er lang, später kurz). */
  poleLength: number;
  /** Zaunfahnen am Zaun vor der Kurve (Anzahl). */
  banners: number;
  /** Doppelhalter (zwei Stangen, Tuch dazwischen) über der Kurve. */
  doubles: number;
  /** Choreo vor dem Anpfiff: Papptafel-Bild, Blockfahne über den Rang, Folienbahnen – oder keine. */
  tifo: TifoKind | null;
  tifoPattern: TifoPattern;
  /** Bengalische Feuer in der Kurve (Anzahl). */
  flares: number;
  /** Rauch (Rauchtöpfe, Rauch der Fackeln). */
  smoke: number;
  /** Papierschnipsel/Klopapierrollen beim Einlaufen (0–1). */
  paper: number;
  /** Gästeblock: eigene Schals/Fahnen (0–1 der Heimkurve). */
  away: number;
  /** Stärke des Torjubels (Springen, Fahnen schwenken) 0–1. */
  passion: number;
  /** Vorsänger auf einem Podest vor der Kurve (Ultras, Curva). */
  capo: boolean;
  /** Trommeln in den vorderen Reihen. */
  drums: number;
  /** Anteil der Kurve im Vereinstrikot (Wunsch Pascal 14.12.2026: im Fanblock mehr Trikots; Nachbauten erst ab den 80ern üblich). */
  jerseys: number;
  /** Anteil vermummter Ultras in der Kurve (Kapuze/Schal vor dem Gesicht; mit Ultras ab den 90ern). */
  masked: number;
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0) / 4294967296;
}

const SOUTH = ['ita', 'esp', 'por', 'gre', 'tur', 'yug', 'srb', 'cro', 'mar', 'tun', 'alg', 'egy', 'arg', 'bra', 'uru', 'chi', 'par', 'col', 'mex'];
const BRITISH = ['eng', 'sco', 'wal', 'nir', 'irl'];
/** Wie streng Pyrotechnik verfolgt wird (1 = sehr streng). */
function pyroBan(cc: string, year: number): number {
  if (BRITISH.includes(cc)) return year < 1985 ? 0.7 : 1;
  if (['ger', 'aut', 'sui', 'ned', 'bel', 'den', 'swe', 'nor', 'fin', 'fra'].includes(cc)) return year < 1990 ? 0.35 : year < 2008 ? 0.55 : 0.75;
  if (SOUTH.includes(cc)) return year < 2000 ? 0.1 : 0.35;
  return year < 1995 ? 0.3 : 0.5;
}

/** Beschreibung der Fankurve für ein Heimspiel. */
export function fanDisplay(inp: FanDisplayInput): FanDisplay {
  const { year, cc } = inp;
  const w = { ...eraWeights(year, cc), ...(inp.scene ?? {}) };
  const tot = Object.values(w).reduce((a, x) => a + (x ?? 0), 0) || 1;
  const sh = (k: FanGroupKind) => (w[k] ?? 0) / tot;
  const ultras = sh('ultras'), fanclub = sh('fanclub'), hools = sh('hools'), family = sh('familie');
  const heat = clamp(inp.rivalHeat ?? 0, 0, 100);
  const derby = heat >= 40, arch = heat >= 70;
  const rate = clamp(inp.rate, 0, 1);
  const r = (k: string) => hash(`${inp.seed ?? ''}|${year}|${cc}|${k}`);
  const south = SOUTH.includes(cc), british = BRITISH.includes(cc);
  const ultraYears = Math.max(0, year - ultrasFrom(cc));
  // Stimmung im Block: volle Kurve, Derby und aktive Gruppen heizen an
  const passion = clamp(0.35 + rate * 0.3 + ultras * 0.5 + fanclub * 0.15 + (derby ? 0.15 : 0) + (arch ? 0.1 : 0) - family * 0.25, 0.2, 1);

  const scarves = clamp((british ? 0.38 : 0.2) + fanclub * 0.25 + ultras * 0.15 + (derby ? 0.1 : 0) + (year >= 1995 ? 0.06 : 0), 0.08, 0.7) * (0.7 + rate * 0.3);
  // Fahnen: große Schwenkfahnen an langen Stangen bis Ende der 80er, danach weniger und kürzer; auf den Britischen Inseln selten
  const flagEra = year < 1990 ? 1.6 : year < 2000 ? 1.3 : 1.1;
  const swingFlags = Math.round((british ? (year < 1985 ? 4 : 1) : 6 + fanclub * 10 + ultras * 14) * flagEra * (derby ? 1.35 : 1) * (0.5 + rate * 0.5));
  const flags = +(clamp((year < 1985 ? 3.2 : year < 1995 ? 2.4 : 1.6) * (british ? 0.3 : 1) * (derby ? 1.3 : 1), 0, 4.5)).toFixed(2);
  const poleLength = year < 1992 ? 3.2 : 2.2;
  const banners = Math.round(clamp(3 + fanclub * 8 + ultras * 10 + (year >= 1995 ? 2 : 0), 3, 18));
  // Doppelhalter sparsam (Pascal 14.12.2026: „mehr Fahnen als diese Plakate“)
  const doubles = ultraYears <= 3 || british ? 0 : Math.round(clamp(ultras * 16 * clamp(ultraYears / 12, 0, 1) * (derby ? 1.3 : 1), 0, 8));

  // Choreo: braucht eine Gruppe, die sie vorbereitet – Ultras (oder in den 70ern/80ern die Curva Südeuropas)
  const choreoBase = ultras * 1.6 * clamp(ultraYears / 10, 0, 1) + (south && year < 1995 ? 0.25 : 0) + (year >= 2005 ? 0.08 : 0);
  const choreoChance = clamp(choreoBase * (inp.big ? 2 : 1) * (arch ? 2.2 : derby ? 1.5 : 0.45), 0, 0.95);
  let tifo: TifoKind | null = null;
  if (r('tifo') < choreoChance) {
    const t = r('tifoKind');
    // Papptafel-Mosaik seit den 80ern in Italien, in Mitteleuropa mit den Ultras; Blockfahne über den Rang ab Ende der 90er; Folienbahnen früh
    if (year < 1985) tifo = 'streamers';
    else if (year < 1997) tifo = t < 0.6 ? 'mosaic' : 'streamers';
    else tifo = t < 0.45 ? 'mosaic' : t < 0.85 ? 'sheet' : 'streamers';
  }
  const PATTERNS: TifoPattern[] = ['stripes', 'diagonal', 'ring', 'halves', 'chevron'];
  const tifoPattern = PATTERNS[Math.floor(r('pattern') * PATTERNS.length)];

  // Pyrotechnik: Ultras und Südeuropa/Südamerika, im Derby mehr; je strenger das Verbot, desto seltener
  const ban = pyroBan(cc, year);
  const pyroWill = (ultras * 1.4 + hools * 0.6 + (south ? 0.35 : 0)) * (arch ? 1.8 : derby ? 1.3 : 1) * (1 - ban);
  const flares = r('pyro') < clamp(pyroWill * 1.6, 0, 0.9) ? Math.round(clamp(pyroWill * 30 * (0.5 + r('pyroN')), 2, 40)) : 0;
  const smoke = clamp((south && year < 2000 ? 0.4 : 0) + (flares ? 0.25 : 0) + (arch ? 0.15 : 0), 0, 1) * (1 - ban * 0.5);
  // Papierschnipsel/Rollen: 70er bis Mitte 90er, im Süden stärker
  const paper = clamp((year < 1996 ? (south ? 0.8 : 0.4) : south ? 0.25 : 0.05) * (derby || inp.big ? 1.2 : 0.8), 0, 1);
  const away = clamp(0.5 + heat / 150, 0.4, 1);
  const capo = !british && (ultraYears > 3 || (south && year >= 1975)) && ultras + (south ? 0.1 : 0) > 0.08;
  const drums = british && year >= 1990 ? 0 : Math.round(clamp((south ? 2 : year >= 1980 ? 1 : 0) + ultras * 4, 0, 4));
  const jerseys = +clamp((year < 1980 ? 0.06 : year < 1990 ? 0.18 : year < 2000 ? 0.35 : 0.5) + fanclub * 0.1 - hools * 0.1, 0.03, 0.65).toFixed(2);
  const masked = +clamp(ultraYears > 3 ? ultras * (year >= 2000 ? 0.45 : 0.2) * (derby ? 1.3 : 1) + hools * 0.1 : 0, 0, 0.3).toFixed(2);
  return { jerseys, masked, capo, drums, scarves: +scarves.toFixed(3), scarfKind: year < 1995 ? 'knit' : 'printed', flags, swingFlags, poleLength, banners, doubles, tifo, tifoPattern, flares, smoke: +smoke.toFixed(2), paper: +paper.toFixed(2), away: +away.toFixed(2), passion: +passion.toFixed(2) };
}
