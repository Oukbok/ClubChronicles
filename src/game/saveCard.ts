// =============================================================================
// SPIELSTAND-KARTE – kurze Angaben für das Fenster „Spiel laden“ (components/SaveBrowser.tsx,
// Wunsch Pascal 17.12.2026, Mockup 06 „Reihe hell“): Liga und Platz, Form, Kontostand, nächstes
// Spiel, Managerbild, Jahre im Amt. Wird beim Speichern in `SaveMeta.card` abgelegt (optional:
// ältere Stände zeigen dann nur Name, Verein und Datum). Für die Test-Vorlagen schreibt
// scripts/test-saves-cards.ts dieselben Angaben in public/saves/index.json.
// =============================================================================
import { divisionTitle } from '../engine/leagues';
import { seasonStartYear } from '../data/timeline';
import { managerFaceImage } from '../components/faces/managerFaces';
import { personOf } from './person';
import type { Game } from './state';

export interface SaveCard {
  /** Verein für das Wappen (ClubCrest löst das Bild über die ID auf). */
  club?: { id: string; name: string; shortName: string; colors: { primary: string; secondary: string } };
  league?: string;
  pos?: number;
  pts?: number;
  /** Letzte Spiele, älteste zuerst: W/D/L. */
  form?: string;
  /** Kontostand nominal (DM bis 2001, danach Euro-Betrag in DM-Rechnung wie im Spiel). */
  balance?: number;
  /** Heimatland für die Währung des Kontostands. */
  cc?: string;
  next?: { date: string; oppId: string; opp: string; home: boolean };
  /** Managerbild (Pfad); eigene hochgeladene Bilder bleiben draußen (zu groß für die Liste). */
  face?: string;
  /** Saison der Chronik (1 = erste Saison seit Spielstart) und Saisons beim jetzigen Verein. */
  chapter?: number;
  clubSeasons?: number;
}

/** Nächstes offenes Pflichtspiel des eigenen Vereins (Liga, Landespokal, Europapokal) – wie die Zentrale
 *  (views/office/dash/data.ts `ownGames`), hier ohne Anzeige-Abhängigkeiten. */
function nextOwnGame(g: Game): { date: string; opp: string; home: boolean } | undefined {
  const me = g.managedClubId, today = g.calendar.currentDate;
  let best: { date: string; opp: string; home: boolean } | undefined;
  const add = (date: string | undefined, h: string, a: string, open: boolean) => {
    if (!open || !date || date < today || (h !== me && a !== me)) return;
    if (!best || date < best.date) best = { date, opp: h === me ? a : h, home: h === me };
  };
  for (const m of g.fixtures ?? []) if (m.involvesPlayerClub) add(m.date, m.homeClubId, m.awayClubId, !m.result);
  for (const cup of [g.cup, g.euroCups?.ec, g.euroCups?.cwc, g.euroCups?.uefa]) {
    for (const r of cup?.rounds ?? []) {
      for (const t of r.ties ?? []) {
        if (t.legs?.length) for (const l of t.legs) add(l.date, l.home, l.away, !l.played);
        else add(t.date, t.homeClubId, t.awayClubId, !t.played);
      }
      for (const gr of r.groups ?? []) for (const m of gr.matches) add(m.date, m.home, m.away, m.hg == null);
    }
  }
  return best;
}

/** Letzte Ergebnisse (älteste zuerst) aus Liga, Landespokal und Europapokal. */
function lastForm(g: Game, n = 5): string {
  const me = g.managedClubId;
  const res: { date: string; r: string }[] = [];
  const add = (date: string | undefined, h: string, a: string, hg: number | null | undefined, ag: number | null | undefined) => {
    if (!date || hg == null || ag == null || (h !== me && a !== me)) return;
    const [f, x] = h === me ? [hg, ag] : [ag, hg];
    res.push({ date, r: f > x ? 'W' : f < x ? 'L' : 'D' });
  };
  for (const m of g.fixtures ?? []) if (m.involvesPlayerClub && m.result) add(m.date, m.homeClubId, m.awayClubId, m.result.homeGoals, m.result.awayGoals);
  for (const cup of [g.cup, g.euroCups?.ec, g.euroCups?.cwc, g.euroCups?.uefa]) {
    for (const r of cup?.rounds ?? []) {
      for (const t of r.ties ?? []) {
        if (t.legs?.length) for (const l of t.legs) { if (l.played) add(l.date, l.home, l.away, l.homeGoals, l.awayGoals); }
        else if (t.played) add(t.date, t.homeClubId, t.awayClubId, t.homeGoals, t.awayGoals);
      }
      for (const gr of r.groups ?? []) for (const m of gr.matches) add(m.date, m.home, m.away, m.hg, m.ag);
    }
  }
  return res.sort((a, b) => a.date.localeCompare(b.date)).slice(-n).map((x) => x.r).join('');
}

const nameOf = (g: Game, id: string) => g.clubs?.[id]?.name ?? (g as unknown as { simClubs?: Record<string, { name?: string }> }).simClubs?.[id]?.name ?? id;

const safe = <T>(f: () => T): T | undefined => { try { return f(); } catch { return undefined; } };

export function saveCardOf(g: Game): SaveCard {
  const me = g.managedClubId;
  const club = g.clubs?.[me];
  if (!club) return {};
  const year = seasonStartYear(g.season);
  const row = g.table?.rows?.find((r) => r.clubId === me);
  const person = safe(() => personOf(g));
  const mgr = person?.manager;
  const next = safe(() => nextOwnGame(g));
  const face = mgr && !mgr.faceUpload
    ? safe(() => managerFaceImage(mgr, Math.max(25, year - (mgr.birthYear || year - 40)), year)?.src)
    : undefined;
  const stint = person?.career?.stints?.find((s) => s.clubId === me && !s.to);
  const since = stint ? seasonStartYear(String(stint.from)) : NaN;
  return {
    club: { id: me, name: club.name, shortName: club.shortName, colors: club.colors },
    league: safe(() => divisionTitle(g.leagues.playerDivision)),
    pos: row?.position,
    pts: row?.points,
    form: safe(() => lastForm(g)) || undefined,
    balance: club.finances?.balance,
    cc: g.homeCountry,
    next: next ? { date: next.date, oppId: next.opp, opp: nameOf(g, next.opp), home: next.home } : undefined,
    face: face && !face.startsWith('data:') ? face : undefined,
    chapter: year - (g.startYear ?? 1975) + 1,
    clubSeasons: Number.isFinite(since) ? Math.max(1, year - since + 1) : undefined,
  };
}
