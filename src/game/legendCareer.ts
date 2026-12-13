// =============================================================================
// Laufbahn der Starspieler im Spiel (Wunsch Pascal 12/2026, Daten data/legends/career.ts).
// Spielstart: Wer eine Laufbahn hat, steht beim Verein seiner Station an diesem Tag –
// auch beim eigenen Verein (Entscheidung Pascal 6.12.2026: „wie in echt“) –, frühere
// Wechsel stehen mit Datum und Ablöse in Spielerprofil › Historie, Vertragsende und
// Leihe übernimmt er. Stationen nach dem Spielstart gelten nicht: ab dann schreibt
// das Spiel die Geschichte selbst. Weltspieler (ohne Historie) bekommen die Stationen,
// sobald sie zu vollen Spielern werden (legendsGame.ts, Weltspieler-Dekorierer).
// =============================================================================
import type { Player } from '../types';
import type { Game } from './state';
import { CAREER_ELSEWHERE, CAREER_END, careerUntil, parentOf, stationAt, stationDate, type LegendDef, type LegendStation } from '../data/legends';
import { recordTransfer } from '../engine/history';
import { DM_PER_EUR } from '../engine/economy';
import { countryWorld, realClubName, worldCountriesWithData } from '../data/world';
import { worldClubs } from './worldPool';
import type { StarCand } from './starPlace';

/** Beginn des Spiels (Stichtag der Laufbahnen). */
export function careerCutoff(g: Game): string {
  return g.legends2?.sd ?? `${g.startYear ?? 1975}-07-01`;
}

/** Kandidat zu einer Vereins-ID der Laufbahn (Datensatz-ID oder Weltdaten-ID, im Spiel auch `w_<id>`). */
export function careerCand(cands: StarCand[], id: string): StarCand | undefined {
  if (!id || id === CAREER_END || id === CAREER_ELSEWHERE) return undefined;
  return cands.find((x) => x.id === id) ?? cands.find((x) => x.id === `w_${id}`);
}

let nameIdx: Map<string, { cc: string; i: number }> | null = null;
/** Name eines Vereins im Jahr: im Spiel, sonst aus den Weltdaten, sonst die ID. */
export function careerClubName(g: Game, id: string, year: number): string {
  if (id === CAREER_END) return 'Karriereende';
  if (id === CAREER_ELSEWHERE) return 'Verein im Ausland';
  const c = g.clubs[id] ?? g.clubs[`w_${id}`];
  if (c) return c.name;
  const sim = g.simClubs?.[id];
  if (sim) return sim.name;
  const e = g.euroClubs?.[id] ?? g.euroClubs?.[`w_${id}`];
  if (e) return e.name;
  if (!nameIdx) {
    nameIdx = new Map();
    for (const cc of worldCountriesWithData()) (countryWorld(cc)?.clubs ?? []).forEach((x, i) => { if (!nameIdx!.has(x.id)) nameIdx!.set(x.id, { cc, i }); });
  }
  const hit = nameIdx.get(id.replace(/^w_/, ''));
  const rc = hit ? countryWorld(hit.cc)?.clubs[hit.i] : undefined;
  if (rc) return realClubName(rc, year);
  return worldClubs(g).get(id)?.name ?? worldClubs(g).get(`w_${id}`)?.name ?? id;
}
/** Zwischenspeicher der Namen leeren (Datensatz gewechselt). */
export function clearCareerNames(): void { nameIdx = null; }

/** Ablöse der Laufbahn (Euro) → Spielgeld (intern DM-Einheiten). */
export const careerFee = (eur?: number): number => Math.max(0, Math.round((eur ?? 0) * DM_PER_EUR));

/**
 * Frühere Wechsel bis zum Stichtag in die Historie schreiben (einmalig: hat der Spieler schon
 * Einträge vor dem Stichtag, passiert nichts). Erste Station = Beginn in `clubSince`.
 */
export function applyCareerHistory(g: Game, p: Player, def: LegendDef, cutoff: string): void {
  const past = careerUntil(def.career, cutoff).filter((s) => s.club !== CAREER_END);
  if (!past.length) return;
  const tr = p.history?.transfers ?? [];
  if (tr.some((t) => t.date < cutoff)) return;
  if (!def.since) p.clubSince = stationDate(past[0].from);
  const list: { date: string; from: string; to: string; fee: number; kind?: 'loan' | 'back' }[] = [];
  for (let i = 1; i < past.length; i++) {
    const a = past[i - 1], b = past[i];
    if (a.club === b.club && !b.kind) continue; // Jugend → Profivertrag im selben Verein
    const date = stationDate(b.from);
    const y = Number(date.slice(0, 4));
    list.push({ date, from: careerClubName(g, a.club, y), to: careerClubName(g, b.club, y), fee: careerFee(b.fee), kind: b.kind });
  }
  if (!list.length) return;
  // Vor die Wechsel des Spiels (Stichtag selbst eingeschlossen) stellen.
  const keep = tr.splice(0);
  for (const t of list) recordTransfer(p, t.from, t.to, t.fee, t.date, t.kind);
  p.history!.transfers!.push(...keep);
}

/** Vertrag und Leihe der Station am Stichtag auf einen vollen Spieler übertragen. */
export function applyCareerContract(g: Game, p: Player, def: LegendDef, date: string): void {
  const st = stationAt(def.career, date);
  if (!st) return;
  if (st.to && stationDate(st.to) > date) p.contract.expiryDate = stationDate(st.to);
  // Echtes Gehalt der Station (Euro brutto je Jahr) ersetzt das berechnete; Spielwährung wie bei Ablösen.
  if (st.wage != null && st.wage > 0) p.contract.weeklyWage = Math.max(1, Math.round(careerFee(st.wage) / 52));
  if (st.kind !== 'loan') return;
  const parent = parentOf(def.career, date);
  const pc = parent ? g.clubs[parent.club] ?? g.clubs[`w_${parent.club}`] : undefined;
  if (!pc || pc.id === p.clubId || (pc.playerIds.length ?? 0) < 11) return; // Stammverein ohne vollen Kader: bleibt fest beim Leihverein
  const y = Number(date.slice(0, 4));
  const until = st.to && stationDate(st.to) > date ? stationDate(st.to) : `${Number(date.slice(5, 7)) >= 7 ? y + 1 : y}-06-30`;
  p.loan = { fromClubId: pc.id, until, optionFee: 0, wage: p.contract.weeklyWage, noOption: true };
}

/** Station des Spielstarts: aktive Station oder Karriereende; undefined = Laufbahn beginnt später. */
export function startStation(def: LegendDef, date: string): LegendStation | undefined {
  return def.career?.length ? stationAt(def.career, date) : undefined;
}
