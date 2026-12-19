// =============================================================================
// Steckbrief einer Vereinslegende bzw. eines Kandidaten fürs Fenster „Vereinslegenden“
// (views/club/legacy/LegendsModal.tsx, Wunsch Pascal 19.12.2026): Spieler (aktiv oder
// eingefroren nach Karriereende, game/formerPlayers.ts), Jahre im Verein und die Titel, die
// der Verein in seinen Saisons gewann (Saison mit mindestens 8 Einsätzen, wie staffWorld).
// =============================================================================
import type { Game } from './state';
import type { Player } from '../types';
import { recordBook, TITLE_DE, type TitleKind } from './clubRecords';
import { formerState } from './formerPlayers';

/** Kurze Namen für die Titel-Etiketten; Jugendtitel zählen nicht. */
const SHORT: Partial<Record<TitleKind, string>> = {
  meister: 'Meister', ddr: 'DDR-Meister', pokal: 'Pokalsieger', ec: 'Landesmeister-Pokal', cwc: 'Pokalsieger-Pokal',
  uefa: 'Europa-Pokal', halle: 'Hallenpokal', super: 'Gipfelpokal', ligapokal: 'Auftaktpokal',
  uefasuper: 'Europ. Gipfelpokal', weltpokal: 'Transatlantik-Pokal', klubwm: 'Klub-Weltturnier', intercup: 'Kontinentalsieger-Pokal',
};
const ORDER: TitleKind[] = ['ec', 'uefa', 'cwc', 'weltpokal', 'klubwm', 'intercup', 'uefasuper', 'meister', 'ddr', 'pokal', 'super', 'ligapokal', 'halle'];

export interface LegendTitle { kind: TitleKind; label: string; full: string; n: number; seasons: string[] }
export interface LegendInfo {
  /** Spieler für Gesicht und Profil (fehlt bei sehr alten Archiv-Einträgen). */
  p?: Player;
  pos?: string;
  /** Erste und letzte Saison im Verein („1981–1992“). */
  years?: string;
  titles: LegendTitle[];
}

export function legendInfo(g: Game, id: string): LegendInfo {
  const club = g.clubs[g.managedClubId];
  const p = g.players[id] ?? formerState(g)?.p[id];
  if (!p || !club) return { titles: [] };
  const won = recordBook(g)?.titles[club.id] ?? [];
  const seasons = (p.history?.stations ?? []).filter((s) => s.clubId === club.id);
  const by = new Map<TitleKind, string[]>();
  for (const st of seasons) {
    if (st.appearances < 8) continue;
    for (const [kind, season] of won) if (season === st.season && SHORT[kind]) by.set(kind, [...(by.get(kind) ?? []), season]);
  }
  const startYears = seasons.map((s) => Number(s.season.slice(0, 4))).filter((y) => y > 0);
  if (p.clubId === club.id && !('retiredOn' in p)) startYears.push(Number(g.season.slice(0, 4)));
  const years = startYears.length ? `${Math.min(...startYears)}–${Math.max(...startYears) + 1}` : undefined;
  const titles = ORDER.filter((k) => by.has(k)).map((k) => ({ kind: k, label: SHORT[k]!, full: TITLE_DE[k], n: by.get(k)!.length, seasons: by.get(k)! }));
  return { p, pos: p.naturalPosition, years, titles };
}
