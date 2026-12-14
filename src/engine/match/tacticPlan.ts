// =============================================================================
// Spielplan aus der Taktik: Wie oft greift eine Mannschaft über welchen Weg an
// (Kombination durch die Mitte, Flanke, Steilpass, Dribbling, langer Ball), wie
// hoch fliegen die Flanken, wie oft wird aus der Distanz geschossen, wie stark
// wirken Pressing, Linie, Härte und Abseitsfalle in den Einzelduellen?
// Neutral (alle Regler 50, kurz, gemischt) ergibt die Epochen-Grundverteilung.
// Aufbau „Gemischt“ liegt bei Wegen, Risiko und Passsicherheit zwischen Kurz und Lang.
// =============================================================================
import type { Tactics } from '../../types';
import type { TacticMods } from './team';
import { defStyleOf, markingOf, tacticLimits, zoneKnowhow } from '../tacticEra';
import { defShapeFx } from '../defShape';
import { NEUTRAL_FIT, type TeamFit } from './tacticFit';

export type Route = 'kurz' | 'flanke' | 'steil' | 'dribbling' | 'weit';
export const ROUTES: Route[] = ['kurz', 'flanke', 'steil', 'dribbling', 'weit'];

export interface TacticPlan {
  /** Gewichte der Angriffswege (Summe 1). */
  route: Record<Route, number>;
  /** Anteil hoher Flanken (Rest flach). */
  highCross: number;
  /** Neigung zum Distanzschuss nach einer Kombination (Anteil). */
  longShot: number;
  /** Logit-Verschiebungen in Duellen (positiv = Vorteil der eigenen Seite). */
  passBias: number;     // eigene Pässe kommen an (kurz/ruhig besser, Tempo/lang riskanter)
  pressBias: number;    // eigenes Pressing: gegnerische Pässe werden eher abgefangen
  tackleBias: number;   // eigene Zweikämpfe in der Abwehr (Härte, Einsatz)
  workBias: number;     // eigene Laufduelle/Dribblings im Angriff (Einsatz)
  lineHigh: number;     // -1 tief … +1 hoch: Raum hinter der Abwehr / Abseits
  /** Laufduell gegen die eigene Abwehr (hohe Linie × Tempo der Verteidiger, engine/match/tacticFit.ts). */
  lineRisk: number;
  /** Mehr Gefahr nach riskantem Aufbau, wenn die Passspieler es können (Abschluss nach Kombination/Steilpass). */
  threat: number;
  /** Dribblings bei hohem Tempo (nur mit guten Dribblern ein Vorteil). */
  dribBias: number;
  /** Flanken-Güte: Flügelspiel mit Flankengebern, hohe Flanken mit Kopfballspielern. */
  crossBias: number;
  trap: number;         // Abseitsfalle 0/1
  /** Raumdeckung 0…~1,1 (Güte aus Eingespieltheit und Epoche), Manndeckung 0. */
  zone: number;
  /** Mitspielender Torwart: läuft Steilpässe ab (Logit-Vorteil im Laufduell). */
  sweep: number;
  /** Eigene Konter nach Ballgewinn (Faktor). */
  counter: number;
  /** Fouls in Duellen (Faktor). */
  foul: number;
  /** Gegenpressing: Anteil sofort zurückeroberter Bälle nach eigenem Ballverlust im Spiel nach vorn (0 = aus). */
  regain: number;
  /** Tempo der Taktik −1 … +1 (Geduld im Ballbesitz, decide.ts). */
  tempo: number;
}

const norm = (v: number | undefined) => ((v ?? 50) - 50) / 50;
const DS_PRESS = { attacking: 0.06, balanced: 0, defensive: -0.04 } as const;

/** Grundverteilung der Angriffswege je Epoche (mehr Flanken und lange Bälle in den 70ern). */
function eraRoutes(year: number): Record<Route, number> {
  if (year < 1985) return { kurz: 0.24, flanke: 0.36, steil: 0.11, dribbling: 0.12, weit: 0.17 };
  if (year < 1995) return { kurz: 0.25, flanke: 0.36, steil: 0.11, dribbling: 0.12, weit: 0.16 };
  if (year < 2008) return { kurz: 0.28, flanke: 0.35, steil: 0.12, dribbling: 0.12, weit: 0.14 };
  return { kurz: 0.31, flanke: 0.33, steil: 0.13, dribbling: 0.13, weit: 0.1 };
}

/**
 * `cohesion` = Eingespieltheit 0–100 (80 neutral), `sweep` = mitspielender Torwart.
 * Raumdeckung (ab 1981): kompakter Block fängt mehr Pässe ab und deckt den Raum hinter der Linie besser,
 * ist im direkten Zweikampf und bei Flanken aber weniger eng am Mann – und braucht eine eingespielte Mannschaft.
 */
export function tacticPlan(t: Tactics | undefined, year: number, mods?: TacticMods, cohesion = 80, sweep = 0, fit: TeamFit = NEUTRAL_FIT): TacticPlan {
  const r = eraRoutes(year);
  const width = norm(t?.widthFocus), tempo = norm(t?.tempo), press = norm(t?.pressing), line = norm(t?.defensiveLine);
  const hard = norm(t?.tackleHardness), eff = norm(t?.effort);
  const long = t?.buildup === 'long', mixed = t?.buildup === 'mixed';
  // Breite: Flügel ↔ Mitte
  r.flanke *= 0.88 * (1 + 0.75 * width);
  r.kurz *= 1 - 0.4 * width;
  r.steil *= 1 - 0.2 * width;
  r.dribbling *= 1 + 0.1 * width;
  // Aufbau: lang = direkt (lange Bälle, Steilpässe), kurz = Kombination
  if (long) { r.weit *= 2.1; r.steil *= 1.2; r.kurz *= 0.65; r.flanke *= 1.08; }
  else if (mixed) { r.weit *= 1.17; r.steil *= 1.1; r.kurz *= 0.85; r.flanke *= 1.04; } // zwischen beiden
  else { r.kurz *= 1.1; r.weit *= 0.65; }
  // Tempo: vertikaler, mehr Steilpässe und Dribblings, weniger Geduld
  r.steil *= 1 + 0.45 * tempo;
  r.dribbling *= 1 + 0.2 * tempo;
  r.kurz *= 1 - 0.2 * tempo;
  // Grundausrichtung
  if (t?.style === 'attacking') { r.dribbling *= 1.12; r.steil *= 1.1; }
  if (t?.style === 'defensive') { r.weit *= 1.25; r.kurz *= 0.92; }
  if (t?.style === 'counter') { r.steil *= 1.2; r.kurz *= 0.85; }
  if (t?.style === 'veryAttacking') { r.dribbling *= 1.18; r.steil *= 1.14; r.flanke *= 1.06; }
  // Zuruf „Über die Flügel“
  if (mods) r.flanke *= mods.cross;
  let sum = 0;
  for (const k of ROUTES) sum += r[k];
  for (const k of ROUTES) r[k] /= sum;

  const zone = t && markingOf(t, year) === 'zone' ? Math.max(0, Math.min(1.1, 0.4 + (cohesion - 60) / 50)) * zoneKnowhow(year) : 0;
  const zoneOn = t && markingOf(t, year) === 'zone' ? 1 : 0;
  const trapF = t ? tacticLimits(t, year).trapFactor : 1;
  const eraHigh = year < 1990 ? 0.72 : year < 2005 ? 0.62 : 0.52;
  const cs = t?.crossStyle ?? 'mixed';
  const highCross = cs === 'high' ? Math.min(0.92, eraHigh + 0.25) : cs === 'low' ? Math.max(0.15, eraHigh - 0.35) : eraHigh;
  const eraLong = year < 1985 ? 0.56 : year < 1995 ? 0.5 : year < 2008 ? 0.42 : 0.33;
  // Passt die Taktik zum Kader? (engine/match/tacticFit.ts) – Risiko im Aufbau = langer Ball + hohes Tempo.
  // Sicheres Kurzpassspiel liefert immer solide (+0,1), Risiko kostet Ballverluste je nach Passqualität,
  // bringt aber mehr Gefahr – mit guten Passspielern überwiegt die Gefahr.
  const risk = (long ? 1 : mixed ? 0.5 : 0) + Math.max(0, tempo);
  const lossPer = 0.22 * (1 - 0.9 * fit.pass) + 0.25 * Math.max(0, -fit.pass);
  const threat = risk * (0.07 * Math.max(0, fit.pass) + 0.13 * Math.min(0, fit.pass));
  const engineF = 1 + 0.4 * fit.engine;
  const lineRisk = line > 0 ? 0.7 * line * (1 - 0.9 * fit.pace) : 0.7 * line;
  const highCrossF = cs === 'high' ? 1 : cs === 'low' ? -0.5 : 0;
  return {
    route: r,
    highCross,
    longShot: eraLong * (1 - 0.15 * tempo) * (t?.style === 'defensive' ? 1.1 : t?.style === 'veryAttacking' ? 0.94 : 1),
    passBias: (long ? 0.02 : mixed ? 0.06 : 0.1) - 0.15 * Math.min(0, tempo) - risk * lossPer,
    // Mentalität gegen den Ball: nach vorn verteidigen erobert mehr Bälle hoch (dafür mehr Konter gegen, team.ts)
    pressBias: 0.3 * press * (press > 0 ? engineF : 1) + 0.1 * line + 0.09 * zone - 0.02 * zoneOn + (t ? DS_PRESS[defStyleOf(t)] : 0) + 0.025 * defShapeFx(t).front,
    tackleBias: 0.32 * hard + 0.22 * eff - 0.07 * zoneOn,
    workBias: 0.15 * eff,
    lineHigh: line,
    lineRisk, threat,
    dribBias: Math.max(0, tempo) * 0.14 * fit.dribble + 0.04 * fit.dribble * (t?.style === 'attacking' ? 1 : t?.style === 'veryAttacking' ? 1.5 : 0),
    crossBias: Math.max(0, width) * 0.2 * fit.cross + highCrossF * 0.15 * fit.aerial,
    trap: t?.offsideTrap ? trapF * (zoneOn ? 0.85 + 0.3 * zone : 1) : 0,
    zone, sweep,
    counter: (t?.style === 'counter' ? 1.55 : t?.style === 'attacking' ? 0.95 : t?.style === 'veryAttacking' ? 0.88 : 1) * (1 + 0.25 * tempo) * (1 + 0.3 * press),
    foul: (1 + 0.3 * hard + 0.15 * press) * (1 + 0.1 * eff) * (zoneOn ? 0.94 : 1),
    // Gegenpressing (ab 2008): laufstarke Elf holt den Ball öfter sofort zurück; Einsatz hilft.
    regain: t?.counterPress ? 0.06 * (1 + 0.5 * fit.engine) * (1 + 0.2 * eff) : 0,
    tempo,
  };
}
