// =============================================================================
// Laufbahn eines Starspielers vor dem Spielstart (Wunsch Pascal 12/2026: zu jedem
// Startjahr realistische Kader – jeder Spieler hat vorab eingetragene Stationen,
// Wechsel, Ablösen, Leihen und Verträge; ab Spielstart schreibt das Spiel die
// Geschichte selbst, künftige echte Wechsel gelten nicht mehr).
// -----------------------------------------------------------------------------
// Datensatz-Feld `LegendDef.career` = Liste von Stationen in zeitlicher Reihenfolge,
// je Station der Wechsel ZU diesem Verein (wie die Transferliste eines Spielers):
//   from  Datum des Wechsels (JJJJ-MM-TT; „JJJJ“ allein = 1. Juli)
//   club  Vereins-ID (Datensatz bzw. Weltdaten, wie das Feld „Startverein“);
//         '-' = Karriereende
//   fee   Ablöse in Euro wie bei Transfermarkt (auch vor 2002 in Euro umgerechnet);
//         fehlt = ablösefrei bzw. unbekannt
//   kind  'loan' = Leihe zu diesem Verein, 'back' = Rückkehr vom Leihverein
//   to    Vertrag bis (JJJJ-MM-TT), optional
//   wage  Gehalt in Euro brutto je Jahr bei diesem Verein (Wunsch Pascal 12/2026), optional;
//         fehlt = aus der Stärke berechnet (engine/wageModel.ts)
//   youth Jugendstation (vor dem ersten Profivertrag)
// Eingebaute Laufbahnen stehen kompakt in `careers*.ts` (Kurzform siehe `parseCareer`).
// Logik im Spiel: game/legendCareer.ts.
// =============================================================================

import { intern } from './intern';
export interface LegendStation {
  from: string;
  club: string;
  fee?: number;
  kind?: 'loan' | 'back';
  to?: string;
  /** Jahresgehalt brutto in Euro; fehlt = berechnet. */
  wage?: number;
  youth?: boolean;
}

/** Kennzeichen „Karriereende“ im Feld `club`. */
export const CAREER_END = '-';
/** Kennzeichen „Verein unbekannt (Datenlücke)“ im Feld `club`: Station aus keiner Quelle bekannt; beim Spielstart nicht dabei. */
export const CAREER_ELSEWHERE = '?';

/** Datum einer Station als JJJJ-MM-TT („JJJJ“ oder „JJJJ-MM“ werden ergänzt). */
export function stationDate(s: string): string {
  const t = (s ?? '').trim();
  if (/^\d{4}$/.test(t)) return `${t}-07-01`;
  if (/^\d{4}-\d{2}$/.test(t)) return `${t}-01`;
  return t;
}

/**
 * Kurzform der eingebauten Laufbahnen: Stationen mit „|“ getrennt, Felder mit Leerzeichen:
 *   `Datum Verein [Ablöse] [Merkmale]`
 * Ablöse in Mio. Euro mit „m“ (`2.5m`) oder in Tausend mit „k“ (`300k`); Merkmale:
 * `L` = Leihe, `B` = Rückkehr von der Leihe, `J` = Jugend, `>JJJJ-MM-TT` = Vertrag bis,
 * `w` + Betrag = Jahresgehalt in Euro (`w4.5m`, `w800k`).
 * Beispiel: `1959 ger-muenchen J|1964 ger-muenchen|1977-05 usa-new-york 1.75m|1983 -`
 */
export function parseCareer(src: string): LegendStation[] {
  const out: LegendStation[] = [];
  for (const part of src.split('|')) {
    const f = part.trim().split(/\s+/).filter(Boolean);
    if (f.length < 2) continue;
    const st: LegendStation = { from: intern(stationDate(f[0])), club: intern(f[1]) };
    for (const x of f.slice(2)) {
      const m = /^(\d+(?:\.\d+)?)([mk])$/i.exec(x);
      const w = /^w(\d+(?:\.\d+)?)([mk])$/i.exec(x);
      if (w) st.wage = Math.round(Number(w[1]) * (w[2].toLowerCase() === 'm' ? 1e6 : 1e3));
      else if (m) st.fee = Math.round(Number(m[1]) * (m[2].toLowerCase() === 'm' ? 1e6 : 1e3));
      else if (x === 'L') st.kind = 'loan';
      else if (x === 'B') st.kind = 'back';
      else if (x === 'J') st.youth = true;
      else if (x.startsWith('>')) st.to = intern(stationDate(x.slice(1)));
    }
    out.push(st);
  }
  return out;
}

/** Stationen sortiert nach Datum (stabile Reihenfolge bei gleichem Datum). */
export function sortedCareer(c: LegendStation[] | undefined): LegendStation[] {
  return (c ?? []).filter((s) => s && typeof s.club === 'string' && /^\d{4}/.test(s.from ?? ''))
    .map((s, i) => ({ s, i, d: stationDate(s.from) })).sort((a, b) => a.d.localeCompare(b.d) || a.i - b.i).map((x) => x.s);
}

/** Stationen bis einschließlich `date` (Wechsel am Starttag zählt schon). */
export function careerUntil(c: LegendStation[] | undefined, date: string): LegendStation[] {
  return sortedCareer(c).filter((s) => stationDate(s.from) <= date);
}

/** Station am Datum; undefined = Laufbahn hat noch nicht begonnen (bzw. keine). */
export function stationAt(c: LegendStation[] | undefined, date: string): LegendStation | undefined {
  const past = careerUntil(c, date);
  return past[past.length - 1];
}

/** Fester Verein hinter einer Leihe (letzte Station ohne Leihe davor). */
export function parentOf(c: LegendStation[] | undefined, date: string): LegendStation | undefined {
  const past = careerUntil(c, date);
  for (let i = past.length - 1; i >= 0; i--) if (past[i].kind !== 'loan') return past[i];
  return undefined;
}

/** Prüfung für den Editor: Rückgabe Fehlertexte (leer = in Ordnung). */
export function checkCareer(c: LegendStation[] | undefined, birth: string, validClub: (id: string) => boolean): string[] {
  const out: string[] = [];
  const born = Number(birth.slice(0, 4));
  for (const s of c ?? []) {
    const d = stationDate(s.from);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) { out.push(`Datum „${s.from}“ ungültig (JJJJ-MM-TT)`); continue; }
    const age = Number(d.slice(0, 4)) - born;
    if (age < 5 || age > 50) out.push(`Station ${d}: Alter ${age} unplausibel`);
    if (!s.club) out.push(`Station ${d}: Verein fehlt`);
    else if (s.club !== CAREER_END && s.club !== CAREER_ELSEWHERE && !validClub(s.club)) out.push(`Station ${d}: unbekannte Vereins-ID „${s.club}“`);
    if (s.to && !/^\d{4}-\d{2}-\d{2}$/.test(stationDate(s.to))) out.push(`Station ${d}: Vertragsende „${s.to}“ ungültig`);
    if (s.fee != null && (!Number.isFinite(s.fee) || s.fee < 0)) out.push(`Station ${d}: Ablöse ungültig`);
  }
  return out;
}
