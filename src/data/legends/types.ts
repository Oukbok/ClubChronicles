// =============================================================================
// Starspieler der Fußballgeschichte – Datenformat (Datensatz-Feld `legendsV2`)
// -----------------------------------------------------------------------------
// Jeder Eintrag beschreibt einen Spieler mit verfremdetem Namen, echtem
// Geburtsdatum, Land, Position, Spielertyp, Potenzial und seinen VERDECKTEN
// Werten. Das Spiel lässt ihn im passenden Jahr als Jugendspieler auftauchen
// (bzw. 1975 schon im Kader); danach entwickelt er sich über die normalen
// Systeme. Nichts davon erscheint als Zahl oder Markierung in der Oberfläche.
// Logik: game/legendsGame.ts, Erzeugung game/legendFactory.ts.
// =============================================================================
import type { AttributeKey, Position } from '../../types';
import type { LegendStation } from './career';

/** Spielertyp: hebt die typischen Attribute an (Profil des Spielers). */
export type LegendType =
  | 'libero' | 'vorstopper' | 'aussen' | 'abraeumer' | 'regisseur' | 'antreiber'
  | 'dribbler' | 'torjaeger' | 'wandspieler' | 'sprinter' | 'kuenstler' | 'reflex' | 'mitspielend';

export const LEGEND_TYPES: { id: LegendType; label: string; attrs: AttributeKey[] }[] = [
  { id: 'libero', label: 'Libero / Abwehrstratege', attrs: ['passing', 'vision', 'composure', 'positioning', 'interceptions', 'decisions'] },
  { id: 'vorstopper', label: 'Abwehrchef / Manndecker', attrs: ['tackling', 'marking', 'heading', 'strength', 'positioning', 'interceptions'] },
  { id: 'aussen', label: 'Offensiver Außenverteidiger', attrs: ['crossing', 'stamina', 'speed', 'acceleration', 'tackling', 'workRate'] },
  { id: 'abraeumer', label: 'Abräumer', attrs: ['tackling', 'interceptions', 'workRate', 'stamina', 'positioning', 'aggression'] },
  { id: 'regisseur', label: 'Regisseur', attrs: ['passing', 'longPassing', 'vision', 'technique', 'firstTouch', 'composure'] },
  { id: 'antreiber', label: 'Antreiber (Box-to-Box)', attrs: ['stamina', 'workRate', 'passing', 'shotPower', 'tackling', 'leadership'] },
  { id: 'dribbler', label: 'Dribbler / Flügelspieler', attrs: ['dribbling', 'agility', 'acceleration', 'flair', 'firstTouch', 'balance'] },
  { id: 'torjaeger', label: 'Torjäger', attrs: ['shooting', 'offTheBall', 'composure', 'firstTouch', 'acceleration', 'decisions'] },
  { id: 'wandspieler', label: 'Wandspieler / Kopfballstürmer', attrs: ['heading', 'strength', 'jumping', 'shooting', 'balance', 'firstTouch'] },
  { id: 'sprinter', label: 'Schneller Stürmer', attrs: ['speed', 'acceleration', 'shooting', 'dribbling', 'agility', 'shotPower'] },
  { id: 'kuenstler', label: 'Ballkünstler / Allrounder', attrs: ['technique', 'dribbling', 'vision', 'flair', 'shooting', 'passing'] },
  { id: 'reflex', label: 'Torwart (Reflexe)', attrs: ['reflexes', 'handling', 'oneOnOnes', 'agility', 'concentration', 'communication'] },
  { id: 'mitspielend', label: 'Torwart (mitspielend)', attrs: ['reflexes', 'kicking', 'oneOnOnes', 'passing', 'rushingOut', 'composure'] },
];

/**
 * Werte je 0–100 (Feldname `hidden` bleibt fürs Datensatz-Format): Charakter – Konstanz, Nervenstärke,
 * Professionalität, Ehrgeiz, Anpassungsfähigkeit – ist im Spiel sichtbar (game/characterView.ts);
 * verdeckt bleiben Verletzungsanfälligkeit (hoch = anfälliger) und Entwicklungstempo.
 */
export interface LegendHidden {
  /** Konstanz: wie gleichmäßig er von Spiel zu Spiel spielt. */
  consistency: number;
  /** Nervenstärke in großen Spielen. */
  nerves: number;
  /** Verletzungsanfälligkeit (hoch = anfällig). */
  injury: number;
  /** Entwicklungstempo (Lerngeschwindigkeit). */
  tempo: number;
  /** Professionalität (Trainingsfleiß). */
  professionalism: number;
  /** Ehrgeiz. */
  ambition: number;
  /** Anpassungsfähigkeit. */
  adaptability: number;
}

/** Persönlichkeit (engine/persona.ts), 0–100; Ehrgeiz kommt aus `hidden.ambition`. */
export interface LegendPersona {
  loyalitaet: number;
  geld: number;
  heimat: number;
  abenteuer: number;
  rampenlicht: number;
  familie: number;
}

export interface LegendDef {
  /** Eindeutige Kennung (Kleinbuchstaben, Ziffern, _ und -). */
  id: string;
  firstName: string;
  lastName: string;
  /**
   * Spitzname (optional, Datei-Feld `nickname`): ersetzt im Spiel Vor- und Nachname (Listen, Ticker, Presse),
   * das Profil zeigt beide (engine/nickname.ts). Leer = Vor- und Nachname.
   */
  nickname?: string;
  /** Geburtsdatum JJJJ-MM-TT. */
  birth: string;
  /** Land (Nationalitätskürzel, z. B. GER, BRA; „DDR“ = bis 1990 in der DDR). */
  country: string;
  /** Gesichtstyp (optional, sonst nach Land). */
  face?: string;
  pos: Position;
  /** Weitere Positionen. */
  pos2?: Position[];
  foot: 'right' | 'left' | 'both';
  type: LegendType;
  /** Höchstpotenzial (Datensatz-Skala, 50–99); liegt in der Bezugsspanne der Sterne (`STAR_REF`), Spielwert `legendGamePot`. */
  potential: number;
  /**
   * Sternebewertung des Starspielers (Wunsch Pascal 11/2026): 0,5–5 in halben Schritten, legt das
   * Potenzial zum Karrierestart fest (Spanne `STAR_POT`, 5 = Jahrhunderttalent). Fehlt = aus dem
   * Potenzial abgeleitet (`starsOf`). Nur im Editor sichtbar, im Spiel nie.
   */
  stars?: number;
  /** Körpergröße in cm (optional). */
  height?: number;
  /**
   * Paradewerte (Wunsch Pascal 12/2026): bis zu zwei Fähigkeiten, die 99 erreichen dürfen
   * (Schlüssel oder Name wie im Profil, z. B. „Kopfball“). Leer = automatisch (engine/attrCaps.ts).
   */
  parade?: string[];
  /** Jugendverein (Vereins-ID des Datensatzes). Leer = zufällig im Land, gewichtet nach Jugendarbeit. */
  club?: string;
  /**
   * Im Startverein seit (JJJJ-MM-TT, Wunsch Pascal 12/2026): gilt für Starspieler, die schon zum
   * Spielstart bei ihrem Verein spielen – Beginn der ersten Station in Spielerprofil › Historie
   * (`Player.clubSince`). Leer = erzeugt aus Alter (game/careerSince.ts).
   */
  since?: string;
  /**
   * Laufbahn vor dem Spielstart (Wunsch Pascal 12/2026, data/legends/career.ts): Stationen mit Datum,
   * Verein, Ablöse (Euro), Leihe, Vertrag. Beim Spielstart steht der Spieler beim Verein seiner Station
   * an diesem Tag, frühere Wechsel kommen in die Historie; danach schreibt das Spiel weiter.
   */
  career?: LegendStation[];
  /**
   * Stärke je Saison (Wunsch Pascal 12/2026, echte Kader ab 2022): Stärke der Spielskala zum Saisonstart,
   * Schlüssel = Saisonjahr („2024“ = 2024/25). Beim Spielstart gilt der Wert der Saison; zwischen zwei
   * Einträgen linear, davor/danach der nächste Eintrag + Alterskurve. Leer = aus Sternen und Alter.
   */
  ratings?: Record<string, number>;
  /** Stärken: Fähigkeiten (Schlüssel oder Name wie im Profil), die deutlich über seinem Niveau liegen. */
  strengths?: string[];
  /** Schwächen: Fähigkeiten, die deutlich unter seinem Niveau liegen. */
  weaknesses?: string[];
  /**
   * Kaderspieler (Wunsch Pascal 12/2026): gehört zu den echten Kadern ab 2022. Erscheint nur bei einem
   * Spielstart, an dem seine Laufbahn ihn bei einem Verein führt – nie als Jugendlicher in früheren
   * Spielständen und nie zufällig später. Starspieler ohne Feld verhalten sich wie bisher.
   */
  squad?: boolean;
  /**
   * Erscheinungsjahr (Wunsch Pascal, Editor): taucht am 1. Juli dieses Jahres auf – unter 18
   * als Jugendspieler, sonst als Profi. Leer = nach Alter und Land wie gewohnt.
   */
  spawnYear?: number;
  /**
   * Bedingungen für den vorgegebenen Verein (`club`): nur, wenn er sie im Erscheinungsjahr
   * erfüllt; sonst `fallback` 'random' = zufälliger Verein (Standard), 'wait' = ein Jahr warten
   * (höchstens bis 23, dann zufällig).
   */
  clubIf?: { minRep?: number; maxRep?: number; tier1?: boolean; fallback?: 'random' | 'wait' };
  /** Darf auch beim Verein des Spielers erscheinen (Standard: nein). */
  ownOk?: boolean;
  /**
   * Jahrhunderttalent (Wunsch Pascal: nur 1–2 je Jahrzehnt, deutlich über 90). Fehlt = ab
   * Potenzial 98 (`isCentury`).
   */
  century?: boolean;
  /** Nur zufällige Starspieler (game/starGen.ts): Potenzial bereits auf der Spielskala. */
  gamePot?: number;
  /** Frühreife −1 (Spätentwickler) … +1 (früh fertig). */
  maturity: number;
  /** Langlebigkeit −1 (früher Abbau) … +1 (spielt lange auf hohem Niveau). */
  longevity: number;
  hidden: LegendHidden;
  persona?: LegendPersona;
}

/** Kompakte Schreibweise für die eingebaute Liste. */
export function L(
  id: string, firstName: string, lastName: string, birth: string, country: string,
  pos: Position, pos2: Position[], foot: 'R' | 'L' | 'B', type: LegendType, potential: number, height: number,
  curve: [number, number], h: [number, number, number, number, number, number, number],
  pe: [number, number, number, number, number, number], face?: string,
): LegendDef {
  const d: LegendDef = {
    id, firstName, lastName, birth, country, pos, foot: foot === 'L' ? 'left' : foot === 'B' ? 'both' : 'right', type, potential, height,
    maturity: curve[0], longevity: curve[1],
    hidden: { consistency: h[0], nerves: h[1], injury: h[2], tempo: h[3], professionalism: h[4], ambition: h[5], adaptability: h[6] },
    persona: { loyalitaet: pe[0], geld: pe[1], heimat: pe[2], abenteuer: pe[3], rampenlicht: pe[4], familie: pe[5] },
  };
  if (pos2.length) d.pos2 = pos2;
  if (face) d.face = face;
  return d;
}

/** Jahrhunderttalent? (eigenes Feld, 5 Sterne oder – ohne Sterne – Potenzial ab 98) */
export const isCentury = (d: LegendDef): boolean => d.century ?? (d.stars != null ? d.stars >= 5 : d.potential >= 98);

/**
 * Sterne → Potenzial-Spanne auf der Spielskala (Wunsch Pascal 30.11.2026: 5 Sterne = Jahrhunderttalent
 * 96–100, 4,5 Sterne 90–95, 4 Sterne 85–89; 12/2026: darunter nach Liga-Ebenen bis 0,5 ★ 50–54). Die Spielskala endet bei 99
 * (Attribute, `truePotential`, Weltjugend-Speicher) – 5 Sterne ergeben deshalb 96–99.
 */
export const STAR_POT: Record<string, [number, number]> = {
  // Unter 4 Sternen (Wunsch Pascal 12/2026) nach den Stärkebereichen der Ligen (docs/research/legends.md,
  // „Sterne → Potenzial → typische Liga“): 3,5 ★ gute Erstligaspieler … 1 ★ unterste Ebene, 0,5 ★ Amateure.
  '0.5': [50, 54], '1': [55, 60], '1.5': [61, 65], '2': [66, 70], '2.5': [71, 74], '3': [75, 79], '3.5': [80, 84],
  '4': [85, 89], '4.5': [90, 95], '5': [96, 99],
};
/**
 * Bezugsspanne des Felds `potential` je Sterne (alte Spielskala bis 29.11.2026, `dataToGamePot`):
 * Liste, Editor-Datensätze und Dateien behalten ihre Zahlen; `legendGamePot` legt die Lage eines
 * Eintrags in dieser Spanne verhältnisgleich in die neue Spanne `STAR_POT` (Reihenfolge bleibt).
 */
export const STAR_REF: Record<string, [number, number]> = {
  '0.5': [72, 74], '1': [75, 77], '1.5': [78, 79], '2': [80, 81], '2.5': [82, 83], '3': [84, 85], '3.5': [86, 87], '4': [88, 90], '4.5': [91, 94], '5': [93, 96],
};
export const STAR_STEPS = [0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5];
/** Sterne auf halbe Schritte 0,5–5 runden. */
export const clampLegendStars = (s: number): number => Math.max(0.5, Math.min(5, Math.round((Number.isFinite(s) ? s : 3) * 2) / 2));
/** Spanne der Spielskala zu einer Sternezahl. */
export const starPotRange = (s: number): [number, number] => STAR_POT[String(clampLegendStars(s))];
/** Bezugsspanne des Felds `potential` (alte Spielskala) zu einer Sternezahl. */
export const starRefRange = (s: number): [number, number] => STAR_REF[String(clampLegendStars(s))];
/** Datensatz-Skala → alte Spielskala (wie engine/talent.ts `legendPotential`). */
export const dataToGamePot = (p: number): number => (p <= 88 ? p : Math.round(88 + (p - 88) * 0.6));
/** Alte Spielskala → Datensatz-Skala (Umkehrung, gerundet). */
export const gameToDataPot = (p: number): number => (p <= 88 ? p : Math.min(99, Math.round(88 + (p - 88) / 0.6)));
/** Höchster Wert der Spielskala. */
export const GAME_POT_MAX = 99;

/** Sterne zu einem Potenzial der (neuen) Spielskala; ohne Jahrhunderttalent höchstens 4,5. */
export function starsForGamePot(g: number, century = false): number {
  if (century) return 5;
  for (let i = STAR_STEPS.length - 2; i >= 0; i--) if (g >= STAR_POT[String(STAR_STEPS[i])][0]) return STAR_STEPS[i];
  return STAR_STEPS[0];
}

/** Sterne eines Eintrags: eigenes Feld oder abgeleitet (zufällige: neue Spielskala, Liste: Feld `potential`). */
export function starsOf(d: LegendDef): number {
  if (d.stars != null) return clampLegendStars(d.stars);
  if (d.gamePot != null) return starsForGamePot(d.gamePot, !!d.century);
  if (d.century ?? d.potential >= 98) return 5;
  const g = dataToGamePot(d.potential);
  return g >= 91 ? 4.5 : g >= 88 ? 4 : g >= 86 ? 3.5 : g >= 84 ? 3 : g >= 82 ? 2.5 : g >= 80 ? 2 : g >= 78 ? 1.5 : 1;
}

/**
 * Potenzial auf der Spielskala (Wunsch Pascal: die Sterne legen es fest). Zufällige Starspieler
 * tragen es direkt (`gamePot`, in die Spanne begrenzt). Einträge der Liste/des Editors: Lage des
 * Felds `potential` (alte Skala, Jahrhunderttalente +1) in der Bezugsspanne `STAR_REF` →
 * gleiche Lage in `STAR_POT`. So bleiben die abgestimmten Abstufungen der Liste erhalten, und eine
 * geänderte Sternezahl im Editor wirkt sofort.
 */
export function legendGamePot(d: LegendDef): number {
  const s = starsOf(d);
  const [lo, hi] = starPotRange(s);
  if (d.gamePot != null) return Math.min(GAME_POT_MAX, Math.max(lo, Math.min(hi, d.gamePot)));
  const raw = dataToGamePot(Number.isFinite(d.potential) ? d.potential : 0) + (isCentury(d) ? 1 : 0);
  const [a, b] = starRefRange(s);
  const f = b > a ? Math.max(0, Math.min(1, (raw - a) / (b - a))) : 0.5;
  return Math.min(GAME_POT_MAX, lo + Math.round(f * (hi - lo)));
}

/** Feld `potential` (Datensatz-Skala) in die Bezugsspanne der Sterne schieben (Editor, Import). */
export function fitPotentialToStars(d: LegendDef): void {
  if (d.stars == null) return;
  d.stars = clampLegendStars(d.stars);
  const [lo, hi] = starRefRange(d.stars);
  const g = Number.isFinite(d.potential) ? dataToGamePot(d.potential) + (isCentury(d) ? 1 : 0) : NaN;
  if (g >= lo && g <= hi) return;
  const t = Math.max(lo, Math.min(hi, Number.isFinite(g) ? g : Math.round((lo + hi) / 2)));
  d.potential = gameToDataPot(t - (isCentury(d) ? 1 : 0));
}

/** Herkunft für Sprache/Namenspool (Nationalität und Gesicht kommen aus dem Eintrag). */
export const COUNTRY_ORIGIN: Record<string, string> = {
  GER: 'ger', DDR: 'ger_ost', NED: 'ned', FRA: 'fra', ITA: 'ita', ESP: 'esp', ENG: 'eng', SCO: 'sco', POR: 'por',
  BEL: 'bel', DEN: 'den', SWE: 'swe', NOR: 'nor', POL: 'pol', UKR: 'rus', RUS: 'rus', CZE: 'cze', BUL: 'yug', CRO: 'cro',
  YUG: 'yug', SRB: 'srb', AUT: 'aut', SUI: 'sui', HUN: 'hun', TUR: 'tur', GRE: 'gre', BRA: 'bra', ARG: 'arg', URU: 'uru',
  LBR: 'gha', GHA: 'gha', NGA: 'nga', CMR: 'cmr', CIV: 'civ', EGY: 'egy', MAR: 'mar', JPN: 'jpn', KOR: 'kor', USA: 'usa',
  NIR: 'eng', IRL: 'eng', ROU: 'yug', CHI: 'chi', PER: 'per', COL: 'col', MEX: 'mex', WAL: 'eng',
  ALG: 'alg', TUN: 'tun', SEN: 'civ', MLI: 'civ', GAB: 'cmr', TOG: 'gha', COD: 'cod', RSA: 'rsa', ZAM: 'rsa', PAR: 'par', ECU: 'ecu',
  CRC: 'crc', AUS: 'aus', CAN: 'usa', FIN: 'swe', ISL: 'nor', SVK: 'cze', SVN: 'cro', BIH: 'yug', MKD: 'yug', MNE: 'srb', ALB: 'yug',
  GEO: 'rus', ISR: 'eng', IRN: 'irn', KSA: 'ksa', CHN: 'chn', JAM: 'eng',
  // Heutige Kaderspieler (ab 2022): weitere Länder
  GUI: 'civ', KOS: 'yug', VEN: 'col', GAM: 'civ', EQG: 'cmr', DOM: 'mex', LUX: 'fra', ANG: 'cod', IDN: 'ned',
  CGO: 'cod', GNB: 'civ', MAD: 'fra_af', BFA: 'civ', NZL: 'nzl', ZIM: 'rsa', CTA: 'cmr', CPV: 'por', HAI: 'fra_af',
  SUR: 'ned', PHI: 'esp', CUW: 'ned', SYR: 'egy', MLT: 'ita', ARM: 'rus', KAZ: 'rus', IRQ: 'egy', LTU: 'pol',
  UZB: 'rus', SIN: 'chn', UGA: 'gha', LBY: 'tun', COM: 'fra_af', CUB: 'mex', LBN: 'egy', BLR: 'rus', RWA: 'cod',
  MTN: 'mar', THA: 'chn', TAN: 'gha', GIB: 'eng', BAN: 'irn', GRN: 'eng', HON: 'mex', QAT: 'qat', DJI: 'fra_af',
  MOZ: 'por', NIG: 'civ', AND: 'esp', CYP: 'gre', MDA: 'yug', PAN: 'mex', JOR: 'egy', KEN: 'gha', BEN: 'civ',
  AZE: 'tur', LVA: 'pol', EST: 'swe', FRO: 'den', UAE: 'uae', BOL: 'per', SLE: 'gha', LIE: 'sui', TRI: 'eng',
  SLV: 'mex', GUA: 'mex',
};
/** Gesichtstyp nach Land (Vorgabe, wenn `face` fehlt). */
export const COUNTRY_FACE: Record<string, string> = {
  GER: 'mitteleuropa', DDR: 'mitteleuropa', NED: 'mitteleuropa', FRA: 'mitteleuropa', ENG: 'mitteleuropa', SCO: 'mitteleuropa',
  BEL: 'mitteleuropa', ITA: 'suedeuropa', ESP: 'suedeuropa', POR: 'suedeuropa', BRA: 'lateinamerika', ARG: 'lateinamerika',
  URU: 'lateinamerika', DEN: 'nordeuropa', SWE: 'nordeuropa', NOR: 'nordeuropa', POL: 'osteuropa', UKR: 'osteuropa',
  CZE: 'osteuropa', BUL: 'balkan', CRO: 'balkan', LBR: 'westafrika', CMR: 'westafrika', CIV: 'westafrika', EGY: 'nordafrika',
  NIR: 'mitteleuropa', IRL: 'mitteleuropa', ROU: 'balkan', YUG: 'balkan', HUN: 'osteuropa', RUS: 'osteuropa', GHA: 'westafrika',
  CHI: 'lateinamerika', PER: 'lateinamerika', COL: 'lateinamerika', MEX: 'lateinamerika', JPN: 'ostasien', KOR: 'ostasien',
  SRB: 'balkan', AUT: 'mitteleuropa', SUI: 'mitteleuropa', TUR: 'tuerkei', GRE: 'suedeuropa', NGA: 'westafrika', MAR: 'nordafrika', USA: 'mitteleuropa',
  ALG: 'nordafrika', TUN: 'nordafrika', SEN: 'westafrika', MLI: 'westafrika', GAB: 'westafrika', TOG: 'westafrika', COD: 'westafrika',
  RSA: 'westafrika', ZAM: 'westafrika', PAR: 'lateinamerika', ECU: 'lateinamerika', CRC: 'lateinamerika', AUS: 'mitteleuropa',
  CAN: 'mitteleuropa', WAL: 'mitteleuropa', FIN: 'nordeuropa', ISL: 'nordeuropa', SVK: 'osteuropa', SVN: 'balkan', BIH: 'balkan',
  MKD: 'balkan', MNE: 'balkan', ALB: 'balkan', GEO: 'osteuropa', ISR: 'suedeuropa', IRN: 'tuerkei', KSA: 'nordafrika', CHN: 'ostasien',
  JAM: 'westafrika',
  // Heutige Kaderspieler (ab 2022): weitere Länder
  GUI: 'westafrika', KOS: 'balkan', VEN: 'lateinamerika', GAM: 'westafrika', EQG: 'westafrika', DOM: 'lateinamerika',
  LUX: 'mitteleuropa', ANG: 'westafrika', IDN: 'ostasien', CGO: 'westafrika', GNB: 'westafrika', MAD: 'westafrika',
  BFA: 'westafrika', NZL: 'mitteleuropa', ZIM: 'westafrika', CTA: 'westafrika', CPV: 'westafrika', HAI: 'westafrika',
  SUR: 'westafrika', PHI: 'ostasien', CUW: 'westafrika', SYR: 'nordafrika', MLT: 'suedeuropa', ARM: 'tuerkei',
  KAZ: 'osteuropa', IRQ: 'nordafrika', LTU: 'osteuropa', UZB: 'osteuropa', SIN: 'ostasien', UGA: 'westafrika',
  LBY: 'nordafrika', COM: 'westafrika', CUB: 'lateinamerika', LBN: 'nordafrika', BLR: 'osteuropa', RWA: 'westafrika',
  MTN: 'nordafrika', THA: 'ostasien', TAN: 'westafrika', GIB: 'mitteleuropa', BAN: 'tuerkei', GRN: 'westafrika',
  HON: 'lateinamerika', QAT: 'nordafrika', DJI: 'westafrika', MOZ: 'westafrika', NIG: 'westafrika', AND: 'suedeuropa',
  CYP: 'suedeuropa', MDA: 'osteuropa', PAN: 'lateinamerika', JOR: 'nordafrika', KEN: 'westafrika', BEN: 'westafrika',
  AZE: 'tuerkei', LVA: 'osteuropa', EST: 'osteuropa', FRO: 'mitteleuropa', UAE: 'nordafrika', BOL: 'lateinamerika',
  SLE: 'westafrika', LIE: 'mitteleuropa', TRI: 'westafrika', SLV: 'lateinamerika', GUA: 'lateinamerika',
};

/** Länder für die Auswahl im Editor (Kürzel → Anzeigename). */
export const LEGEND_COUNTRIES: Record<string, string> = {
  GER: 'Deutschland', DDR: 'DDR (bis 1990)', NED: 'Niederlande', FRA: 'Frankreich', ITA: 'Italien', ESP: 'Spanien', ENG: 'England',
  SCO: 'Schottland', POR: 'Portugal', BEL: 'Belgien', DEN: 'Dänemark', SWE: 'Schweden', NOR: 'Norwegen', POL: 'Polen',
  UKR: 'Ukraine', CZE: 'Tschechien', BUL: 'Bulgarien', CRO: 'Kroatien', BRA: 'Brasilien', ARG: 'Argentinien', URU: 'Uruguay',
  LBR: 'Liberia', CMR: 'Kamerun', CIV: 'Elfenbeinküste', EGY: 'Ägypten', AUT: 'Österreich', SUI: 'Schweiz', HUN: 'Ungarn',
  YUG: 'Jugoslawien', TUR: 'Türkei', GRE: 'Griechenland', RUS: 'Russland', USA: 'USA', JPN: 'Japan', KOR: 'Südkorea',
  GHA: 'Ghana', NGA: 'Nigeria', MAR: 'Marokko', NIR: 'Nordirland', IRL: 'Irland', ROU: 'Rumänien', CHI: 'Chile', PER: 'Peru',
  COL: 'Kolumbien', MEX: 'Mexiko', ALG: 'Algerien', TUN: 'Tunesien', SEN: 'Senegal', MLI: 'Mali', GAB: 'Gabun', TOG: 'Togo',
  COD: 'DR Kongo', RSA: 'Südafrika', ZAM: 'Sambia', PAR: 'Paraguay', ECU: 'Ecuador', AUS: 'Australien',
  CAN: 'Kanada', WAL: 'Wales', FIN: 'Finnland', ISL: 'Island', SVK: 'Slowakei', SVN: 'Slowenien', BIH: 'Bosnien-Herzegowina',
  MKD: 'Nordmazedonien', MNE: 'Montenegro', ALB: 'Albanien', GEO: 'Georgien', ISR: 'Israel', IRN: 'Iran', KSA: 'Saudi-Arabien',
  CHN: 'China', JAM: 'Jamaika', SRB: 'Serbien',
  // Heutige Kaderspieler (ab 2022): weitere Länder
  GUI: 'Guinea', KOS: 'Kosovo', VEN: 'Venezuela', GAM: 'Gambia', EQG: 'Äquatorialguinea',
  DOM: 'Dominikanische Republik', LUX: 'Luxemburg', ANG: 'Angola', IDN: 'Indonesien', CGO: 'Kongo',
  GNB: 'Guinea-Bissau', MAD: 'Madagaskar', BFA: 'Burkina Faso', NZL: 'Neuseeland', ZIM: 'Simbabwe',
  CTA: 'Zentralafrikanische Republik', CPV: 'Kap Verde', HAI: 'Haiti', SUR: 'Suriname', PHI: 'Philippinen', CRC: 'Costa Rica',
  CUW: 'Curaçao', SYR: 'Syrien', MLT: 'Malta', ARM: 'Armenien', KAZ: 'Kasachstan', IRQ: 'Irak', LTU: 'Litauen',
  UZB: 'Usbekistan', SIN: 'Singapur', UGA: 'Uganda', LBY: 'Libyen', COM: 'Komoren', CUB: 'Kuba', LBN: 'Libanon',
  BLR: 'Belarus', RWA: 'Ruanda', MTN: 'Mauretanien', THA: 'Thailand', TAN: 'Tansania', GIB: 'Gibraltar',
  BAN: 'Bangladesch', GRN: 'Grenada', HON: 'Honduras', QAT: 'Katar', DJI: 'Dschibuti', MOZ: 'Mosambik', NIG: 'Niger',
  AND: 'Andorra', CYP: 'Zypern', MDA: 'Moldau', PAN: 'Panama', JOR: 'Jordanien', KEN: 'Kenia', BEN: 'Benin',
  AZE: 'Aserbaidschan', LVA: 'Lettland', EST: 'Estland', FRO: 'Färöer', UAE: 'Vereinigte Arabische Emirate',
  BOL: 'Bolivien', SLE: 'Sierra Leone', LIE: 'Liechtenstein', TRI: 'Trinidad und Tobago', SLV: 'El Salvador',
  GUA: 'Guatemala',
};

/** Länder mit simulierten deutschen Vereinen (Spawn bei einem Verein des Landes). */
export const DOMESTIC = new Set(['GER', 'DDR']);
