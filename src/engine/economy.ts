import { CURRENCIES, type CurrencyEra } from '../data/currencies';
import { homeCurrencyKey } from '../data/currencySuccessors';
// =============================================================================
// Pitchside Legacy — Wirtschafts-/Epochen-Engine (Makro-Finanzkurve)
// =============================================================================
// Bildet die über die Jahrzehnte STEIGENDE Finanzbasis des Profifußballs ab.
// Kernidee: eine jährlich wachsende „Erlös-Basis" (Makro-Index) interpoliert
// geometrisch zwischen historischen Stützwerten. Aus ihr wird ein
// Skalierungsfaktor abgeleitet, der Vereinseinnahmen über die Dekaden real
// mitwachsen lässt (1975 ≈ 1×, 2030 ≈ 130×).
//
// WÄHRUNGS-ÄRA
//   • Bis einschließlich 2001: Deutsche Mark (DM)
//   • Ab 2002:               Euro (EUR), 1 EUR = 1,95583 DM
// Interne Spielbeträge bleiben nominal in DM; die Anzeige rechnet ab 2002 in
// EUR um. Der Makro-Index selbst wird intern in EUR geführt (durchgehende Reihe),
// damit die Nachkrisen-Projektion ab 2030 mit ihrer EUR-Sättigungskonstante passt.
// =============================================================================

/** Umrechnungskurs der Währungsumstellung (fix): 1 EUR = 1,95583 DM. */
export const DM_PER_EUR = 1.95583;

/** Letztes Jahr der DM-Ära (2002 → Euro-Bargeld). */
export const LAST_DM_YEAR = 2001;

/** Startjahr des Spiels (Bezugsjahr für economyScale = 1,0). */
export const ECONOMY_BASE_YEAR = 1975;

/**
 * Historische Stützwerte der Erlös-Basis = Umsatz der deutschen 1. Liga (18 Vereine, mit Transfererlösen),
 * intern durchgehend in EUR geführt. DM-Ära-Werte sind aus nominalen DM umgerechnet (÷ 1,95583).
 * Wirksam ist nur das Verhältnis zu 1975 (economyScale), für alle Länder gleich.
 *
 *   1975 120 Mio DM · 1980 180 · 1985 300 · 1990 500 · 1995 900 · 2000 1,80 Mrd DM · 2001 2,00 Mrd DM
 *   (Schätzwerte) · 2005 1,30 Mrd € · 2010 1,80 · 2015 2,80 · 2020 3,80 · 2022 4,45 · 2023 4,80 ·
 *   2024 5,12 (DFL-Wirtschaftsreport, nur 1. Liga) · 2030 6,70 (Fortschreibung ≈ 4,5 %/Jahr).
 * Bis 11/2026 standen 2021–2024 die Werte von 1. und 2. Liga zusammen (bis 6,33 Mrd. €); die Umstellung
 * (Wunsch Pascal 12/2026) senkt die Teuerung 2024 um ≈ 19 %, gemessen mit `tests/econ-probe.ts`:
 * Umsatz der 1. Liga im Spiel 2010 1,94 / 2018 3,80 / 2024 4,78 Mrd. € (echt 1,94 / 4,02 / 5,12),
 * ohne Transfers 2024 4,26 (echt 4,25), Median 168 Mio. € (echt ≈ 165). Corona 2020/21 geglättet,
 * damit Preise nie fallen.
 */
const DM = (mrdDM: number) => (mrdDM * 1e9) / DM_PER_EUR; // Mrd DM → EUR
const EUR = (mrdEUR: number) => mrdEUR * 1e9;             // Mrd EUR → EUR

export interface Anchor { year: number; value: number; }
/** Stützwerte (EUR). Vom Datensatz (data/dataset) änderbar → danach resetEconomyCache(). */
export const ANCHORS: Anchor[] = [
  { year: 1975, value: DM(0.120) },
  { year: 1980, value: DM(0.180) },
  { year: 1985, value: DM(0.300) },
  { year: 1990, value: DM(0.500) },
  { year: 1995, value: DM(0.900) },
  { year: 2000, value: DM(1.800) },
  { year: 2001, value: DM(2.000) },
  { year: 2005, value: EUR(1.300) },
  { year: 2010, value: EUR(1.800) },
  { year: 2015, value: EUR(2.800) },
  { year: 2020, value: EUR(3.800) },
  { year: 2022, value: EUR(4.450) },
  { year: 2023, value: EUR(4.800) },
  { year: 2024, value: EUR(5.120) },
  { year: 2030, value: EUR(6.700) },
];


/** Deterministischer Pseudo-Zufall in [-1, 1] aus einem Jahr (reproduzierbar). */
function yearShock(year: number): number {
  let h = (year * 2654435761) >>> 0;
  h ^= h >>> 15;
  h = Math.imul(h, 2246822519) >>> 0;
  h ^= h >>> 13;
  h = h >>> 0; // WICHTIG: XOR liefert vorzeichenbehaftet → wieder unsigned machen.
  return (h / 0xffffffff) * 2 - 1; // [-1, 1]
}

// Cache für die iterative Projektion ab 2030 (monoton, deterministisch).
const _projCache: Record<number, number> = {};

/** Nach Änderung der Stützwerte (Datensatz) die Projektion neu berechnen. */
export function resetEconomyCache(): void { for (const k of Object.keys(_projCache)) delete _projCache[Number(k)]; }

/**
 * Erlös-Basis (Makro-Index) für ein Jahr, in EUR.
 *  • Zwischen zwei Stützwerten: geometrische Interpolation
 *      R(y) = R0 · (R1/R0)^((y−y0)/(y1−y0))
 *  • Nach dem letzten Stützwert (2030): jährliche Fortschreibung
 *      R_t = R_(t−1) · (1 + 0,037 − d_sat) · shock_t
 *      d_sat = 0,035 · R/(R + 12 Mrd €),  shock ∈ ±3 %
 */
export function revenueBaseline(year: number): number {
  if (year <= ANCHORS[0].year) return ANCHORS[0].value;
  // Innerhalb der Stützwerte interpolieren.
  for (let i = 0; i < ANCHORS.length - 1; i++) {
    const a = ANCHORS[i], b = ANCHORS[i + 1];
    if (year >= a.year && year <= b.year) {
      const t = (year - a.year) / (b.year - a.year);
      return a.value * Math.pow(b.value / a.value, t);
    }
  }
  // Projektion ab dem letzten Stützwert.
  if (year <= ANCHORS[ANCHORS.length - 1].year) return ANCHORS[ANCHORS.length - 1].value;
  if (_projCache[year] != null) return _projCache[year];
  let r = ANCHORS[ANCHORS.length - 1].value;
  for (let y = ANCHORS[ANCHORS.length - 1].year + 1; y <= year; y++) {
    const dSat = 0.035 * (r / (r + EUR(12)));
    const shock = 1 + yearShock(y) * 0.03; // ±3 %
    r = r * (1 + 0.037 - dSat) * shock;
    _projCache[y] = r;
  }
  return r;
}

/**
 * Skalierungsfaktor der Finanzbasis gegenüber 1975 (economyScale(1975) = 1,0).
 * Vereinseinnahmen werden hiermit über die Jahrzehnte real hochskaliert.
 */
export function economyScale(year: number): number {
  return revenueBaseline(year) / revenueBaseline(ECONOMY_BASE_YEAR);
}

/**
 * Anteil des Startguthabens (1975 ≈ ein Viertel des Jahresumsatzes, generate.ts `makeFinances`),
 * der in einem späteren Startjahr als flüssiges Geld bleibt. Profivereine halten heute nur
 * noch ≈ 10–15 % des Umsatzes als Kasse (DFL 24/25: Eigenkapital 2,17 Mrd. € bei 5,1 Mrd. €
 * Umsatz, Liquidität deutlich darunter); vorher startete ein Erstligist 2025 mit ≈ 60–90 Mio. €.
 * Schulden einzelner Vereine kommen als Kredite dazu (data/startDebts.ts).
 */
export function startCashShare(year: number): number {
  if (year <= 1980) return 1;
  if (year >= 2010) return 0.45;
  return 1 - 0.55 * ((year - 1980) / 30);
}

/**
 * Anteil am Wachstum der Vermarktung, den Fanartikel mitnehmen (engine/finances.ts `scalesFor().merch`,
 * Stückzahlen/Lager engine/merch.ts `unitGrowth`). Vorher 0,55: Median-Erstligist 2025 ≈ 18 Mio. € statt
 * ≈ 8 Mio. € (DFL 24/25: 285 Mio. € Merchandising der 18 Bundesligisten).
 */
export const MERCH_GROWTH = 0.3;

/** Währung einer Ära in Deutschland: DM bis 2001, EUR ab 2002 (für Rechnungen; Anzeige über currencyAt). */
export function currencyForYear(year: number): 'DM' | 'EUR' {
  return year <= LAST_DM_YEAR ? 'DM' : 'EUR';
}

// -----------------------------------------------------------------------------
// Anzeige in der Heimatwährung (Wunsch Pascal, data/currencies.ts): Beträge bleiben
// intern DM-nominal; angezeigt wird Betrag × Einheiten je DM der Währung, die am
// aktuellen Spieltag im Heimatland gilt (Umstellungen taggenau). Gesetzt von
// newGame/loadMigrations (`setHomeCurrency`) und GameShell (`setCurrencyDate`).
// -----------------------------------------------------------------------------
let _homeCc = 'ger';
let _curDate: string | null = null;
/** Heimatwährung setzen; `city` = Stadt des eigenen Vereins (Nachfolgestaat nach einer Auflösung, data/currencySuccessors.ts). */
export function setHomeCurrency(cc: string | undefined, city?: string | null): void {
  const key = homeCurrencyKey(cc, city);
  _homeCc = key && CURRENCIES[key] ? key : cc && CURRENCIES[cc] ? cc : 'ger';
}
export function homeCurrencyCc(): string { return _homeCc; }
export function setCurrencyDate(iso: string | null): void { _curDate = iso; }

export interface DisplayCurrency { code: string; unit: string; name: string; perDM: number; era: CurrencyEra }

function eraAt(cc: string, iso: string): CurrencyEra {
  const eras = CURRENCIES[cc] ?? CURRENCIES.ger;
  let e = eras[0];
  for (const x of eras) if (x.from <= iso) e = x;
  return e;
}
/** DM je Einheit im Jahr (Jahresdurchschnitt, geometrisch interpoliert). */
function dmPerUnit(era: CurrencyEra, year: number): number {
  const r = era.rates;
  if (year <= r[0][0]) return r[0][1];
  for (let i = 1; i < r.length; i++) {
    if (year <= r[i][0]) {
      const [y0, a] = r[i - 1], [y1, b] = r[i];
      return a * Math.pow(b / a, (year - y0) / (y1 - y0));
    }
  }
  return r[r.length - 1][1];
}
/** Währung eines Landes an einem Tag (Standard: Heimatland, Spieltag bzw. Jahresmitte). */
export function currencyAt(year: number, iso?: string, cc: string = _homeCc): DisplayCurrency {
  const date = iso ?? (_curDate && Number(_curDate.slice(0, 4)) === year ? _curDate : `${year}-07-01`);
  const era = eraAt(cc, date);
  return { code: era.code, unit: era.unit, name: era.name, perDM: 1 / dmPerUnit(era, year), era };
}
/** DM-Nominalbetrag → Anzeigewährung. */
export const toDisplayMoney = (amountDM: number, year: number, cc?: string) => amountDM * currencyAt(year, undefined, cc).perDM;
/** Anzeigewährung → DM-Nominalbetrag (Eingaben, z. B. Ticketpreise). */
export const fromDisplayMoney = (v: number, year: number, cc?: string) => v / currencyAt(year, undefined, cc).perDM;

/** Extrahiert das Jahr aus einem ISO-Datum ("1975-07-01" → 1975). */
export function yearOf(dateISO: string): number {
  return parseInt(dateISO.slice(0, 4), 10) || ECONOMY_BASE_YEAR;
}

function fmtNum(n: number, decimals = 0): string {
  return n.toLocaleString('de-DE', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
}

/**
 * Formatiert einen NOMINALEN DM-Betrag ära-gerecht:
 *   • Jahr ≤ 2001 → „… DM"
 *   • Jahr ≥ 2002 → in EUR umgerechnet (÷ 1,95583), „… €"
 * `compact` gibt kompakte Tsd./Mio./Mrd.-Schreibweise aus.
 */
export function formatMoney(amountDM: number, year: number, compact = false, cc?: string): string {
  const c = currencyAt(year, undefined, cc);
  const value = amountDM * c.perDM;
  const unit = c.unit;
  const abs = Math.abs(value);
  if (compact) {
    if (abs >= 1e12) return `${fmtNum(value / 1e12, 2)} Bio. ${unit}`;
    if (abs >= 1e9) return `${fmtNum(value / 1e9, 2)} Mrd. ${unit}`;
    if (abs >= 1e6) return `${fmtNum(value / 1e6, 2)} Mio. ${unit}`;
    if (abs >= 1e4) return `${fmtNum(value / 1e3, 0)} Tsd. ${unit}`;
    return `${fmtNum(value, 0)} ${unit}`;
  }
  return `${fmtNum(Math.round(value))} ${unit}`;
}

/** Kurzform „… Tsd./Mio. …" ára-gerecht (ersetzt das alte fmtDM). */
export function formatMoneyShort(amountDM: number, year: number, cc?: string): string {
  const c = currencyAt(year, undefined, cc);
  const value = amountDM * c.perDM;
  const unit = c.unit;
  const abs = Math.abs(value);
  if (abs >= 1e12) return `${fmtNum(value / 1e12, 2)} Bio. ${unit}`;
  if (abs >= 1e9) return `${fmtNum(value / 1e9, 2)} Mrd. ${unit}`;
  if (abs >= 1e6) return `${fmtNum(value / 1e6, 2)} Mio. ${unit}`;
  if (abs < 1e3 && abs > 0) return `${fmtNum(value, abs < 10 ? 2 : 0)} ${unit}`;
  return `${fmtNum(Math.round(value / 1e3))} Tsd. ${unit}`;
}

// -----------------------------------------------------------------------------
// Erlös-Mix je Epoche (Finanzen 2.0)
// -----------------------------------------------------------------------------
// Anteile am Umsatz eines durchschnittlichen Erstligisten. 1975 lebt der Fußball
// vom Stadion; ab Ende der 1980er wachsen TV-Gelder (Privatfernsehen, Pay-TV),
// ab den 2000ern Sponsoring/Vermarktung. Die Anteile steuern, wie stark jede
// Erlösart gegenüber der allgemeinen Wirtschafts-Basis (economyScale) wächst.

export type RevenueKind = 'matchday' | 'tv' | 'commercial';

/**
 * Anteile am Umsatz der 1. Liga (mit Transfers, wie im DFL-Report; Rest = Transfers und Sonstiges).
 * 2014 bpb (2014/15), 2023 und 2024 DFL-Wirtschaftsreport (2023/24, 2024/25); ältere Jahre Schätzwerte.
 */
export const REVENUE_MIX: { year: number; matchday: number; tv: number; commercial: number }[] = [
  { year: 1975, matchday: 0.60, tv: 0.07, commercial: 0.24 },
  { year: 1980, matchday: 0.58, tv: 0.08, commercial: 0.25 },
  { year: 1985, matchday: 0.55, tv: 0.10, commercial: 0.27 },
  { year: 1988, matchday: 0.50, tv: 0.14, commercial: 0.28 },
  { year: 1992, matchday: 0.42, tv: 0.22, commercial: 0.29 },
  { year: 1996, matchday: 0.33, tv: 0.30, commercial: 0.30 },
  { year: 2000, matchday: 0.26, tv: 0.36, commercial: 0.31 },
  { year: 2005, matchday: 0.24, tv: 0.33, commercial: 0.36 },
  { year: 2010, matchday: 0.22, tv: 0.33, commercial: 0.38 },
  { year: 2014, matchday: 0.199, tv: 0.279, commercial: 0.297 },
  { year: 2023, matchday: 0.109, tv: 0.320, commercial: 0.269 },
  { year: 2024, matchday: 0.117, tv: 0.332, commercial: 0.279 },
  { year: 2030, matchday: 0.110, tv: 0.340, commercial: 0.290 },
];

/** Anteil einer Erlösart am Umsatz im Jahr X (linear interpoliert). */
export function revenueShare(kind: RevenueKind, year: number): number {
  const MIX = REVENUE_MIX;
  if (year <= MIX[0].year) return MIX[0][kind];
  for (let i = 0; i < MIX.length - 1; i++) {
    const a = MIX[i], b = MIX[i + 1];
    if (year <= b.year) return a[kind] + (b[kind] - a[kind]) * ((year - a.year) / (b.year - a.year));
  }
  return MIX[MIX.length - 1][kind];
}

/**
 * Skalierung einer Erlösart gegenüber 1975: Wirtschafts-Basis × Verschiebung im Mix.
 * Beispiel 2000: Stadion wächst nur ~40 % so stark wie der Gesamtmarkt, TV ~5×.
 */
export function revenueScale(kind: RevenueKind, year: number): number {
  return economyScale(year) * (revenueShare(kind, year) / revenueShare(kind, ECONOMY_BASE_YEAR));
}

// -----------------------------------------------------------------------------
// Zuschauer-Nachfrage je Epoche (Bundesliga-Schnitt relativ zu 1975/76 = 23.180)
// -----------------------------------------------------------------------------
// Die Auslastung eines Stadions = Grund-Auslastung des Vereins × Nachfrage der Epoche.
// Tal Mitte der 1980er (rund 19.000), Boom nach der WM 1990 und in den 2000ern
// (rund 40.000 ab 2010). Weil mehr Zuschauer kommen, wachsen die Preise je Besucher
// entsprechend langsamer als der Stadionumsatz (matchdayPriceScale).
export const ATTENDANCE_DEMAND: Anchor[] = [
  // Realismus 12/2026: echte Saisonschnitte (Wikipedia „Bundesliga attendance“) / 23.180 (1975/76),
  // Stützpunkt = Saisonmitte (Jahr + 0,5); vorher fehlten der Boom 1977/78 und das Tal 1985/86. Alle Werte × 1,06:
  // das Spiel lag in allen Epochen ≈ 6–11 % unter den echten Schnitten (Grundauslastung der Vereine).
  { year: 1975.5, value: 1.06 },
  { year: 1977.5, value: 1.24 },
  { year: 1980.5, value: 1.1 },
  { year: 1983.5, value: 0.94 },
  { year: 1985.5, value: 0.85 },
  { year: 1988.5, value: 0.88 },
  { year: 1990.5, value: 1.0 },
  { year: 1993.5, value: 1.24 },
  { year: 1995.5, value: 1.38 },
  { year: 2000.5, value: 1.44 },
  { year: 2005.5, value: 1.72 },
  { year: 2011.5, value: 1.95 },
  { year: 2016.5, value: 1.93 },
  { year: 2024.5, value: 1.8 },
];

/** Zuschauer-Nachfrage im Jahr X gegenüber 1975 (linear interpoliert). */
export function attendanceDemand(year: number): number {
  const A = ATTENDANCE_DEMAND;
  if (year <= A[0].year) return A[0].value;
  for (let i = 0; i < A.length - 1; i++) {
    const a = A[i], b = A[i + 1];
    if (year <= b.year) return a.value + (b.value - a.value) * ((year - a.year) / (b.year - a.year));
  }
  return A[A.length - 1].value;
}

/**
 * Preis-Skala je Besucher (Eintritt, Catering, Programmheft, Logen): Stadionumsatz-
 * Skala geteilt durch die Zuschauer-Nachfrage. Zuschauer × Preis wächst damit
 * genau wie revenueScale('matchday').
 */
export function matchdayPriceScale(year: number): number {
  return revenueScale('matchday', year) / attendanceDemand(year);
}

/**
 * Angemessener Eintrittspreis (1975-Basis, DM) nach Ruf: Ruf 65 ≈ 7,5 DM,
 * 75 ≈ 8,3 DM, 86 ≈ 9 DM (Recherche: Modellpreis 5–10 DM, Schnitt 8 DM).
 * Bezugspunkt der Preis-Reaktion der Zuschauer.
 */
export function fairTicketPrice(reputation: number): number {
  return Math.round((3 + reputation * 0.07) * 10) / 10;
}

// -----------------------------------------------------------------------------
// Liga-Ebene: Unterklassige wachsen nur teilweise mit
// -----------------------------------------------------------------------------
// 1975 lagen Erst- und Zweitligisten bei Sponsoren und Eintritt nicht weit auseinander;
// der Boom von Vermarktung und Stadiongeschäft kam vor allem oben an (heute: Trikot
// 2. Liga ≈ 1–3 Mio. € gegen 5–60 Mio. €, Eintritt 3. Liga ≈ 15 € gegen ≈ 45 €).
// Die Skala einer Ebene wächst deshalb nur mit einem Anteil über 1975 hinaus.
const TIER_SHARE: Record<'commercial' | 'matchday', number[]> = {
  //            –  1.    2.    3.    4.    5. (Amateure)
  commercial: [1, 1, 0.35, 0.15, 0.08, 0.04],
  matchday: [1, 1, 0.7, 0.45, 0.3, 0.2],
};

/** Skala `scale` (1975 = 1) für eine Liga-Ebene: 1 + (scale − 1) × Anteil der Ebene. */
export function tierScale(scale: number, tier: number, kind: 'commercial' | 'matchday'): number {
  const share = TIER_SHARE[kind][Math.max(1, Math.min(5, Math.round(tier || 1)))];
  return scale <= 1 ? scale : 1 + (scale - 1) * share;
}

/** Gehaltsniveau einer Ebene 1975 gegenüber der 1. Liga (2. Liga halbprofessionell). */
const TIER_WAGE_BASE = [1, 1, 0.45, 0.2, 0.1, 0.05];

/**
 * Gehaltsniveau einer Liga-Ebene gegenüber der 1. Liga (1. Liga = 1): Grundniveau 1975 ×
 * Anteil am Wachstum (Stadion 60 %, Vermarktung 40 %). Heute verdient ein Zweitligist
 * im Schnitt rund ein Viertel, ein Drittligist rund 7 %, ein Viertligist rund 2 % eines Erstligisten.
 * Marktgehälter (wageForOverall) gelten für die 1. Liga; Zugänge unterklassiger Vereine
 * werden mit diesem Niveau bezahlt.
 */
export function tierWageLevel(tier: number, year: number): number {
  const t = Math.max(1, Math.min(5, Math.round(tier || 1)));
  if (t === 1) return 1;
  const s = economyScale(year);
  const growth = s <= 1 ? 1 : (0.6 * tierScale(s, t, 'matchday') + 0.4 * tierScale(s, t, 'commercial')) / s;
  return TIER_WAGE_BASE[t] * growth;
}

/** Liga-Ebene eines Vereins (Amateure des Pokals = 5, sonst aus der Saisoneröffnung, fehlt = 1). */
export function clubTier(club: { id: string; finances?: { leagueTier?: number } }): number {
  if (club.id.startsWith('am')) return 5;
  return club.finances?.leagueTier ?? 1;
}

/** Gehaltsniveau eines Vereins (1. Liga = 1), siehe tierWageLevel. */
export function clubWageLevel(club: { id: string; finances?: { leagueTier?: number } }, year: number): number {
  return tierWageLevel(clubTier(club), year);
}

// -----------------------------------------------------------------------------
// Marktgehalt (1975-Basis, DM/Woche): engine/wageModel.ts (je Epoche steilere Spitze)
// -----------------------------------------------------------------------------
export { wageForOverall, wageForOverallBase } from './wageModel';

/**
 * Europapokal-Faktor: Ab 1992 (Meisterliga mit Gruppenphase) explodieren die
 * Prämien im Landesmeister-Wettbewerb; die übrigen Wettbewerbe ziehen langsamer nach.
 */
export function euroMoneyFactor(comp: 'ec' | 'cwc' | 'uefa', year: number): number {
  const ramp = Math.max(0, Math.min(1, (year - 1991) / 9));
  return comp === 'ec' ? 1 + 4 * ramp : 1 + 1 * ramp;
}

/**
 * Startgeld-Faktor (zusätzlich zu euroMoneyFactor): Mit der Gruppenphase der Champions
 * League (ab 1992/94) und später dem Marktpool und der Koeffizienten-Säule bekommen
 * Teilnehmer schon fürs Dabeisein zweistellige Millionen. Kalibrierung: CL-Teilnehmer
 * 1999/2000 ≈ 8 Mio. €, 2024/25 ≈ 45 Mio. € fürs Dabeisein (FC Bayern 2024/25 insgesamt
 * 105,9 Mio. € von der UEFA, Viertelfinale; docs/research/fcbayern_2026.md). UEFA-Pokal/
 * Europa League ab der Gruppenphase 2004/05 und dem Europa-League-Format 2009/10.
 */
export function euroStartFactor(comp: 'ec' | 'cwc' | 'uefa', year: number): number {
  const lerp = (a: number, b: number, t: number) => a + (b - a) * Math.max(0, Math.min(1, t));
  if (comp === 'ec') {
    if (year < 1992) return 1;
    if (year <= 2000) return lerp(1, 11, (year - 1992) / 8);
    return lerp(11, 9.5, (year - 2000) / 24);
  }
  if (comp === 'uefa') return year < 2004 ? 1 : lerp(1, 12, (year - 2004) / 6);
  return 1;
}
