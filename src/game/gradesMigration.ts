// =============================================================================
// SPIELERNOTEN 0–10: Umrechnung alter Spielstände (Wunsch Pascal 12/2026)
// -----------------------------------------------------------------------------
// Bis 12/2026 waren Noten deutsche Schulnoten (1,0 sehr gut … 6,0 ungenügend).
// Einmalig beim Laden (Markierung `game.gradeScale = 10`, neue Spiele setzen sie
// beim Anlegen) wird alles Gespeicherte linear umgerechnet
// (engine/gradeScale.ts `gradeFromSchool`: 3,5 → 5,0, 1,0 → 9,0, 6,0 → 1,0):
//   · Saison-/Karrierestatistik (Schnitt + Summe), Karrierestationen
//   · Spielliste der Spieler (`history.matches[].rating`)
//   · Wettbewerbsstatistik (`compStats`, Notensumme an Stelle 7 mit Anzahl an Stelle 8)
//   · Aufstellungen gespeicherter Spielberichte (`…result.report.lineups`)
//   · Die Besten der Saison, Elf der Saison, Kristallstern (Archive samt Begründungstext)
// =============================================================================
import { gradeFromSchool, gradeSumFromSchool } from '../engine/gradeScale';
import type { PlayerStats } from '../types';
import type { Game } from './state';

import { decSep } from '../i18n';
export const GRADE_SCALE = 10;

const r2 = (v: number) => Math.round(v * 100) / 100;
const conv = (v: unknown): number | undefined => (typeof v === 'number' && v > 0 ? r2(gradeFromSchool(v)) : undefined);

function stats(s: PlayerStats | undefined): void {
  if (!s) return;
  const n = s.ratedMatches ?? 0;
  if (n > 0) {
    s.ratingSum = r2(gradeSumFromSchool(s.ratingSum ?? s.averageRating * n, n));
    s.averageRating = s.ratingSum / n;
  } else if (s.averageRating > 0) s.averageRating = gradeFromSchool(s.averageRating);
}

/** „Notenschnitt 2,45“ in gespeicherten Begründungen umrechnen. */
const text = (t: string | undefined): string | undefined =>
  t?.replace(/Notenschnitt (\d+),(\d+)/g, (_, a: string, b: string) => `Notenschnitt ${gradeFromSchool(Number(`${a}.${b}`)).toFixed(2).replace('.', decSep())}`);

type Rec = Record<string, unknown>;

/** Spielberichte überall im Spielstand (Liga, Pokal, Europapokal, Freundschaftsspiele …). */
function walkReports(o: unknown, depth: number, seen: Set<object>): void {
  if (!o || typeof o !== 'object' || depth > 9 || seen.has(o as object)) return;
  seen.add(o as object);
  if (Array.isArray(o)) {
    if (o.length && typeof o[0] !== 'object') return;
    for (const x of o) walkReports(x, depth + 1, seen);
    return;
  }
  const r = o as Rec;
  const lu = r.lineups as { home?: Rec[]; away?: Rec[] } | undefined;
  if (lu && typeof lu === 'object' && (Array.isArray(lu.home) || Array.isArray(lu.away))) {
    for (const side of [lu.home, lu.away]) for (const e of side ?? []) { const v = conv(e.grade); if (v != null) e.grade = v; }
    return;
  }
  for (const [k, v] of Object.entries(r)) {
    if (k === 'players' || k === 'youthPlayers' || k === 'messages' || k === 'worldPool' || k === 'world') continue;
    if (v && typeof v === 'object') walkReports(v, depth + 1, seen);
  }
}

/** Alte Schulnoten → 0–10. Idempotent über `game.gradeScale`. Gibt true zurück, wenn umgerechnet wurde. */
export function migrateGrades10(g: Game): boolean {
  if ((g.gradeScale ?? 6) >= GRADE_SCALE) return false;
  const people = [...Object.values(g.players ?? {}), ...Object.values((g as unknown as { youthPlayers?: Record<string, unknown> }).youthPlayers ?? {})];
  for (const raw of people) {
    const p = raw as Game['players'][string];
    if (!p || typeof p !== 'object') continue;
    stats(p.seasonStats); stats(p.careerStats);
    for (const m of p.history?.matches ?? []) { const v = conv(m.rating); if (v != null) m.rating = Math.round(v * 10) / 10; }
    for (const st of p.history?.stations ?? []) { const v = conv(st.averageRating); if (v != null) st.averageRating = v; }
    const cs = (p as unknown as { compStats?: Record<string, number[]> }).compStats;
    if (cs) for (const t of Object.values(cs)) {
      if (t && t[8] && typeof t[7] === 'number') t[7] = Math.round(gradeSumFromSchool(t[7], t[8]) * 10) / 10;
    }
  }
  walkReports(g, 0, new Set());

  // Archive der Auszeichnungen
  const aw = (g as unknown as { seasonAwards?: { seasons?: { cats?: Record<string, Rec[]>; rookie?: Rec }[]; wv?: { s?: Record<string, Record<string, unknown[]>> } } }).seasonAwards;
  const entry = (e: Rec | undefined) => { if (!e) return; const v = conv(e.g); if (v != null) e.g = v; if (typeof e.why === 'string') e.why = text(e.why); };
  for (const s of [...(aw?.seasons ?? []), ...((aw as { world?: typeof aw.seasons } | undefined)?.world ?? [])]) { for (const list of Object.values(s.cats ?? {})) for (const e of list) entry(e); entry(s.rookie); }
  // Ausland kompakt: Noten × 100 an festen Stellen (game/worldAwardsStore.ts)
  const wv = aw?.wv;
  if (wv?.s) for (const leagues of Object.values(wv.s)) for (const l of Object.values(leagues)) {
    const lg = l as [number, unknown[][], unknown[] | 0, unknown[] | 0];
    const h = (a: unknown[], i: number) => { const v = Number(a[i]); if (v > 0) a[i] = Math.round(gradeFromSchool(v / 100) * 100); };
    const WIN_LEN = [7, 8, 7, 7];
    (lg[1] ?? []).forEach((c, k) => {
      if (!c?.length) return;
      h(c, 3);
      for (let i = WIN_LEN[k]; i < c.length; i += 3) h(c, i + 2);
    });
    const rk = lg[2];
    if (rk && rk.length > 4) h(rk, 4); // [Kategorie, Sieger-Felder …]: Note ist das 4. Sieger-Feld
    const xi = lg[3];
    if (xi) for (let i = 0; i < xi.length;) {
      if (typeof xi[i] === 'number' && (xi[i] as number) < 0) { i++; continue; }
      h(xi, i + 2); i += 3;
    }
  }
  const ex = (g as unknown as { extraAwards?: { xi?: { x: [string, number, number, string?][] }[]; xiw?: { x: [string, number, number, string?][] }[] } }).extraAwards;
  for (const s of [...(ex?.xi ?? []), ...(ex?.xiw ?? [])]) for (const row of s.x ?? []) if (row[1] > 0) row[1] = Math.round(gradeFromSchool(row[1] / 100) * 100);
  const gb = (g as unknown as { goldenBall?: { years?: { top?: Rec[] }[] } }).goldenBall;
  for (const y of gb?.years ?? []) for (const e of y.top ?? []) entry(e);

  g.gradeScale = GRADE_SCALE;
  return true;
}
