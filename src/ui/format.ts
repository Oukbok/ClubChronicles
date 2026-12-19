import { currencyAt, economyScale, formatMoney, formatMoneyShort } from '../engine/economy';
import { getLang, isGerman, numLocale, tr } from '../i18n';

// -----------------------------------------------------------------------------
// Währung ära-gerecht: bis 2001 DM, ab 2002 EUR (1 EUR = 1,95583 DM). Damit die
// zahlreichen bestehenden fmtDM/fmtDMfull-Aufrufe ohne Jahr weiter funktionieren,
// hält ein Modul-Level-Jahr das aktuelle Spieljahr; es wird bei jeder Verarbeitung
// und jedem Render aktualisiert (setDisplayYear).
// -----------------------------------------------------------------------------
export let _displayYear = 1975;

export function setDisplayYear(year: number): void { _displayYear = year; }

export const fmtDM = (n: number) => formatMoneyShort(n, _displayYear);

export const fmtDMfull = (n: number) => formatMoney(n, _displayYear);
/** Kontostand in der Kopfleiste (Wunsch Pascal): voll bis unter 1 Milliarde, darüber „… Mrd.“ –
 *  so passt jeder Betrag in die feste Breite von `.hd-balance-val` (18-header.css). */
export const fmtBalance = (n: number) =>
  Math.abs(n * currencyAt(_displayYear).perDM) >= 1e9 ? formatMoney(n, _displayYear, true) : formatMoney(n, _displayYear);

/**
 * Preisschilder (Gehalt, Marktwert, Transferbudget) liegen in 1975-Basis vor und
 * werden für die Anzeige auf das aktuelle Spieljahr hochgerechnet.
 */
export const fmtPrice = (base: number) => formatMoneyShort(base * economyScale(_displayYear), _displayYear);
/** Betrag zusätzlich in der Währung eines anderen Landes – null, wenn dort dieselbe Währung gilt wie daheim. */
export const fmtPriceIn = (base: number, cc: string | undefined): string | null => {
  if (!cc) return null;
  const home = currencyAt(_displayYear);
  const other = currencyAt(_displayYear, undefined, cc);
  if (other.code === home.code) return null;
  return formatMoneyShort(base * economyScale(_displayYear), _displayYear, cc);
};
export const fmtPriceFull = (base: number) => formatMoney(Math.round(base * economyScale(_displayYear)), _displayYear);
/** Preisschild, kleine Beträge (unter 10.000 nominal) voll ausgeschrieben – z. B. Prämien je Einsatz. */
export const fmtPriceAuto = (base: number) => (Math.abs(base * economyScale(_displayYear)) < 10000 ? fmtPriceFull(base) : fmtPrice(base));

// -----------------------------------------------------------------------------
// GEHÄLTER — intern immer Wochengehalt in 1975-Basis (`contract.weeklyWage`,
// Gehaltsbudget). Angezeigt wird auf die Einserstelle, je nach Einstellung
// „pro Jahr“ (× 52), „pro Monat“ (× 52/12) oder „pro Woche“; Standard „landesüblich“ je Sprache. Die
// Einstellung setzt App.tsx bei jedem Render (`setWagePeriod`), wie `setDisplayYear`.
// -----------------------------------------------------------------------------
export type WagePeriod = 'jahr' | 'monat' | 'woche';
/** „Landesüblich“ (Standard, Wunsch Pascal 13.12.2026): Zeitraum, wie Gehälter in der Sprache des Spiels
 *  üblich genannt werden – Deutsch/Spanisch/Italienisch pro Jahr, Englisch (UK) pro Woche, Französisch/Portugiesisch (BR) pro Monat. */
export type WagePeriodSetting = WagePeriod | 'auto';
const LANG_WAGE_PERIOD: Record<string, WagePeriod> = { de: 'jahr', es: 'jahr', en: 'woche', fr: 'monat', pt: 'monat', it: 'jahr' };
/** Landesüblicher Zeitraum einer Sprache. */
export const wagePeriodForLang = (lang: string): WagePeriod => LANG_WAGE_PERIOD[lang] ?? 'jahr';
let _wageSetting: WagePeriodSetting = 'auto';
export function setWagePeriod(p: WagePeriodSetting | undefined): void { _wageSetting = p === 'woche' || p === 'monat' || p === 'jahr' ? p : 'auto'; }
// Bei „Landesüblich“ zählt die Sprache im Moment der Anzeige (Sprachwechsel greift ohne Neustart).
const curPeriod = (): WagePeriod => (_wageSetting === 'auto' ? wagePeriodForLang(getLang()) : _wageSetting);
export const wagePeriod = (): WagePeriod => curPeriod();
/** „Jahr“, „Monat“ bzw. „Woche“ – für Beschriftungen wie „Gehalt / Jahr“. */
export const wageUnit = () => (curPeriod() === 'woche' ? 'Woche' : curPeriod() === 'monat' ? 'Monat' : 'Jahr');
/** Kurzform des Zeitraums für Spaltenköpfe und kurze Beträge. */
const wageAbbr = (short: boolean) => (curPeriod() === 'woche' ? 'Wo.' : curPeriod() === 'monat' ? 'Mon.' : short ? 'J.' : 'Jahr');
/** Kurzform für Spaltenköpfe („Gehalt/Jahr“, „Gehalt/Mon.“, „Gehalt/Wo.“). */
export const wageHead = (label = 'Gehalt') => `${label}/${wageAbbr(false)}`;
const periodFactor = () => (curPeriod() === 'woche' ? 1 : curPeriod() === 'monat' ? 52 / 12 : 52);
const currencyDiv = () => 1 / currencyAt(_displayYear).perDM;
const unitNow = () => currencyAt(_displayYear).unit;
/** Wochengehalt (1975-Basis) → angezeigter Betrag in der Währung der Epoche je Zeitraum (ungerundet). */
export const wageToDisplay = (weeklyBase: number) => (weeklyBase * economyScale(_displayYear) * periodFactor()) / currencyDiv();
/** Angezeigter/eingegebener Betrag je Zeitraum → Wochengehalt in 1975-Basis. */
export const wageFromDisplay = (amount: number) => (amount * currencyDiv()) / (economyScale(_displayYear) * periodFactor());
/** Gehalt auf die Einserstelle, z. B. „312.457 DM / Jahr“ (`unit: false` ohne Zeitraum). */
export function fmtWage(weeklyBase: number, opts: { unit?: boolean } = {}): string {
  const v = Math.round(wageToDisplay(weeklyBase));
  const s = `${v.toLocaleString('de-DE')} ${unitNow()}`;
  return opts.unit === false ? s : `${s} / ${wageUnit()}`;
}
/** Wochengehalt (1975-Basis) kurz im gewählten Zeitraum, z. B. „2,57 Mio. € / J.“ (Zentrale › Gehaltsbudget). */
export function fmtWageShort(weeklyBase: number): string {
  return `${formatMoneyShort(weeklyBase * economyScale(_displayYear) * periodFactor(), _displayYear)} / ${wageAbbr(true)}`;
}
const staffFactor = () => (curPeriod() === 'woche' ? 12 / 52 : curPeriod() === 'monat' ? 1 : 12);
/** Mitarbeitergehalt (nominal pro Monat, engine/staffPeople.ts) im gewählten Zeitraum, auf die Einserstelle. */
export function fmtStaffWage(monthlyNominal: number, opts: { unit?: boolean } = {}): string {
  const v = Math.round((monthlyNominal * staffFactor()) / currencyDiv());
  const s = `${v.toLocaleString('de-DE')} ${unitNow()}`;
  return opts.unit === false ? s : `${s} / ${wageUnit()}`;
}
/** Mitarbeitergehalt (nominal pro Monat) kurz im gewählten Zeitraum, z. B. „84 Tsd. DM / Jahr“. */
export const fmtStaffWageShort = (monthlyNominal: number) => `${formatMoneyShort(monthlyNominal * staffFactor(), _displayYear)} / ${wageUnit()}`;
/** Schrittweite für Gehalts-Schieberegler in Anzeige-Einheiten (≈ 1 % des Höchstwerts, glatte Zahl). */
export function wageStep(maxDisplay: number): number {
  return Math.max(1, 10 ** Math.max(0, Math.floor(Math.log10(Math.max(1, maxDisplay))) - 2));
}

/** Qualitätsskala für Werte (Attribute, Stärke, Eignung): monochrom – hell = gut, dunkel = schwach. */
export const vColor = (v: number) => v >= 80 ? 'var(--q-1)' : v >= 70 ? 'var(--q-2)' : v >= 55 ? 'var(--q-3)' : 'var(--q-4)';
/** Balkenfarbe passend zur Qualitätsskala (gedämpfter als die Ziffern). */
export const vBar = (v: number) => v >= 70 ? 'var(--bar-fill-hi)' : v >= 55 ? 'var(--bar-fill)' : 'var(--q-4)';
/** Zustandswerte (Frische, Fitness, Moral …): neutral, nur auffällig wenn wirklich niedrig. */
export const condColor = (v: number) => v < 45 ? 'var(--red)' : v < 60 ? 'var(--yellow)' : 'var(--text)';
export const condBar = (v: number) => v < 45 ? 'var(--red)' : v < 60 ? 'var(--yellow)' : 'var(--bar-fill-hi)';

// =============================================================================
// KALENDER-ZEITSTRAHL (Header) — 7 „Kalenderblatt"-Kacheln
// =============================================================================
// Spiegelt die Events aus „Zentrale → Kalender" (Liga-/Pokalspiele, Transfer-
// fenster, Bewertungen, Winterpause, Saisonende + geplante Aktivitäten). Kachel
// 2 von links ist IMMER „heute"; links davon das jüngste vergangene Event, rechts
// die nächsten kommenden Events. Alles wird rein aus g.calendar/g.activities +
// g.calendar.currentDate abgeleitet und schreibt so automatisch mit den Tagen fort.
export const CAL_DAYS = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];

export const CAL_MONTHS = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];

/** Zerlegt ein ISO-Datum (UTC) in Tag/Monatskürzel/Wochentag. */
export function calParts(iso: string): { day: number; mon: string; wd: string } {
  const d = new Date(iso + 'T00:00:00Z');
  return { day: d.getUTCDate(), mon: tr(CAL_MONTHS[d.getUTCMonth()]), wd: tr(CAL_DAYS[d.getUTCDay()]) };
}

export const WD_FULL = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];

export const MON_FULL = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];

export const WD_SHORT = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];

export function fmtDateFull(iso: string): string {
  const d = new Date(iso + 'T00:00:00Z');
  if (!isGerman()) {
    // Gebietsschema der Sprache („Tuesday 1 July 1975“, „martes, 1 de julio de 1975“); Französisch „1er“.
    let s = d.toLocaleDateString(numLocale(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
    if (getLang() === 'fr' && d.getUTCDate() === 1) s = s.replace(/(^|\s)1(?=\s)/, '$11er');
    if (getLang() === 'it' && d.getUTCDate() === 1) s = s.replace(/(^|\s)1(?=\s)/, '$11º');
    return s.charAt(0).toUpperCase() + s.slice(1);
  }
  return `${WD_FULL[d.getUTCDay()]}, ${d.getUTCDate()}. ${MON_FULL[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

export function fmtDateShort(iso: string): { wd: string; dmy: string } {
  const d = new Date(iso + 'T00:00:00Z');
  const p2 = (n: number) => String(n).padStart(2, '0');
  return { wd: WD_SHORT[d.getUTCDay()], dmy: `${p2(d.getUTCDate())}.${p2(d.getUTCMonth() + 1)}.${d.getUTCFullYear()}` };
}

export function zoneClass(pos: number, rowCount: number): string {
  if (pos <= 1) return 'zone-cl';
  if (pos <= 4) return 'zone-eu';
  if (pos >= rowCount - 2) return 'zone-rel';
  return '';
}

// =============================================================================
// FINANZEN
// =============================================================================
/** Umrechnung nominaler DM-Werte in die angezeigte Währung (für runde Achsen-Teilstriche, ui/LineChart `axisFactor`). */
export const moneyAxisFactor = () => currencyAt(_displayYear).perDM;
/** Voller Betrag ära-gerecht (DM bis 2001, danach EUR), z. B. "1.240.000 DM". */
export const fmtFullDM = (n: number) => formatMoney(n, _displayYear);
/** Vereinsansehen mit höchstens zwei Nachkommastellen (Wunsch Pascal), z. B. „72,35“. */
export const fmtRep = (v: number | null | undefined) => (v == null || !Number.isFinite(v) ? '–' : v.toLocaleString('de-DE', { maximumFractionDigits: 2 }));

/** Kompakte Darstellung ära-gerecht: Tsd. für kleine, Mio. für große Beträge. */
export const fmtCompactDM = (n: number) => {
  const c = currencyAt(_displayYear);
  const v = n * c.perDM;
  const unit = c.unit;
  const a = Math.abs(v);
  if (a >= 1e12) return `${(v / 1e12).toLocaleString('de-DE', { maximumFractionDigits: 2 })} Bio. ${unit}`;
  if (a >= 1e9) return `${(v / 1e9).toLocaleString('de-DE', { maximumFractionDigits: 2 })} Mrd. ${unit}`;
  if (a >= 1_000_000) return `${(v / 1_000_000).toLocaleString('de-DE', { maximumFractionDigits: 2 })} Mio. ${unit}`;
  return `${Math.round(v / 1000).toLocaleString('de-DE')} Tsd. ${unit}`;
};

/** Kurzes Datum "15.08.1980" (UTC). */
export function fmtDay(iso: string): string {
  return `${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(0, 4)}`;
}

/** Zwei Beträge als Spanne mit gemeinsamer Einheit: „780–880 Tsd. DM“ (gleich → ein Betrag). */
function joinRange(a: string, b: string): string {
  if (a === b) return a;
  const ma = /^([\d.,−-]+)\s(.+)$/.exec(a), mb = /^([\d.,−-]+)\s(.+)$/.exec(b);
  return ma && mb && ma[2] === mb[2] ? `${ma[1]}–${mb[1]} ${ma[2]}` : `${a} – ${b}`;
}
/** Preisschild-Spanne (1975-Basis), z. B. geschätzter Transferwert. */
export const fmtPriceRange = (lo: number, hi: number) => joinRange(fmtPrice(lo), fmtPrice(hi));
/** Gehalts-Spanne (Wochengehalt 1975-Basis) kompakt im gewählten Zeitraum, z. B. „150–190 Tsd. DM“. */
export function fmtWageRange(loWeekly: number, hiWeekly: number): string {
  const nom = (w: number) => formatMoneyShort(w * economyScale(_displayYear) * periodFactor(), _displayYear);
  return joinRange(nom(loWeekly), nom(hiWeekly));
}

/** Auf drei geltende Stellen runden (Spannen der Spielerinfo-Box: „4.700.000 – 7.220.000 €“). */
const nice3 = (v: number) => { const a = Math.abs(v); if (a < 1000) return Math.round(v); const step = 10 ** (Math.floor(Math.log10(a)) - 2); return Math.round(v / step) * step; };
const fullJoin = (a: number, b: number, unit: string) => (a === b ? `${a.toLocaleString('de-DE')} ${unit}` : `${a.toLocaleString('de-DE')} – ${b.toLocaleString('de-DE')} ${unit}`);
/** Preisschild-Spanne (1975-Basis) mit vollen Zahlen, z. B. „420.000 – 560.000 DM“. */
export function fmtPriceFullRange(lo: number, hi: number): string {
  const c = currencyAt(_displayYear);
  const f = (b: number) => nice3(b * economyScale(_displayYear) * c.perDM);
  return fullJoin(f(lo), f(hi), c.unit);
}
/** Gehalts-Spanne (Wochengehalt 1975-Basis) mit vollen Zahlen im gewählten Zeitraum, z. B. „95.000 – 120.000 DM / Jahr“. */
export function fmtWageFullRange(loWeekly: number, hiWeekly: number): string {
  return `${fullJoin(nice3(wageToDisplay(loWeekly)), nice3(wageToDisplay(hiWeekly)), unitNow())} / ${wageUnit()}`;
}

// -----------------------------------------------------------------------------
// EINGABE VON BETRÄGEN (Verhandlungstisch, Wunsch Pascal 19.12.2026): Wie viele angezeigte
// Währungseinheiten ein interner Wert ausmacht – für Felder, in die man einen Betrag tippt.
// -----------------------------------------------------------------------------
/** Nominalbetrag (DM-Rechnung, z. B. Sponsorbeträge) → angezeigte Währung je Einheit. */
export const nominalPerUnit = () => currencyAt(_displayYear).perDM;
/** Preisschild in 1975-Basis (`fmtPrice`) → angezeigte Währung je Einheit. */
export const pricePerUnit = () => economyScale(_displayYear) * currencyAt(_displayYear).perDM;
/** Wochengehalt in 1975-Basis (`fmtWage`) → angezeigter Betrag je Einheit im gewählten Zeitraum. */
export const wagePerUnit = () => wageToDisplay(1);
/** Mitarbeitergehalt nominal pro Monat (`fmtStaffWage`) → angezeigter Betrag je Einheit im gewählten Zeitraum. */
export const staffWagePerUnit = () => staffFactor() / currencyDiv();

/** Getippten Betrag lesen: „1.500.000“, „1,5 Mio“, „450 Tsd“, „450k“ → Zahl (null bei Unsinn). */
export function parseAmount(raw: string): number | null {
  const s = raw.trim().toLowerCase().replace(/\s+/g, ' ');
  const m = s.match(/^([0-9.,' ]+)\s*(mio\.?|mill?\.?|m|tsd\.?|k|t)?\b/);
  if (!m) return null;
  let num = m[1].replace(/[ ']/g, '');
  // Tausenderpunkte (de) bzw. -kommas (en) entfernen, Dezimaltrennzeichen vereinheitlichen
  const lastSep = Math.max(num.lastIndexOf(','), num.lastIndexOf('.'));
  if (lastSep >= 0) {
    const tail = num.slice(lastSep + 1);
    const dec = tail.length !== 3 || /[.,].*[.,]/.test(num) && num[lastSep] !== num.replace(/[^.,]/g, '')[0];
    num = dec ? num.slice(0, lastSep).replace(/[.,]/g, '') + '.' + tail : num.replace(/[.,]/g, '');
  }
  const n = Number(num);
  if (!Number.isFinite(n)) return null;
  const u = m[2] ?? '';
  return u.startsWith('m') ? n * 1e6 : u ? n * 1e3 : n;
}
