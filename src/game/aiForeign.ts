// =============================================================================
// AUSLÄNDERREGEL BEI KAUF UND KADERBILDUNG DER KI (Wunsch Pascal)
// -----------------------------------------------------------------------------
// Anbindung von engine/foreignQuota.ts an den Spielstand: Kaufentscheidungen
// (aiClubs, aiStarMarket, KI-Leihen, Vorverträge, ablösefreie Wechsel, KI-Haushalt),
// Nachrücker und Startkader fragen hier, ob ein Spieler in die Quote passt.
// Der eigene Verein ist frei (Spieler entscheidet; Hinweise/Sperren bleiben) –
// außer in der Simulation ohne Oberfläche (`simAutoManage`), dort führt ihn die KI.
// Liegt ein KI-Verein über der Quote (Startdaten, Leih-Rückkehr, alter Spielstand),
// wird nichts gelöscht: er kauft keine weiteren Ausländer und gibt an Markttagen
// welche ab (`aiForeignTrim` in game/aiClubs.ts).
// =============================================================================
import type { Club, Player } from '../types';
import { quotaCanLose, quotaRoom, quotaSplit } from '../engine/foreignQuota';
import { getHomeOrigin, ORIGINS, originNat } from '../data/origins';
import { nameAndFace } from '../data/ethnicity';
import { hashSeed, mulberry32 } from '../engine/youthShared';
import type { Game } from './state';
import { isHumanClub } from './humanData';

/** Saison (Startjahr), deren Regel gilt – im Januar noch die laufende Saison. */
export const quotaYear = (g: Game) => Number((g.season ?? '').slice(0, 4)) || Number(g.calendar.currentDate.slice(0, 4));
const freeClub = (g: Game, c: Club) => isHumanClub(g, c.id) && !(g as { simAutoManage?: boolean }).simAutoManage;
const squad = (g: Game, c: Club) => c.playerIds.map((id) => g.players[id]).filter((p): p is Player => !!p);

/** Passt `p` in den Kader von `club` (KI-Verein), ohne die Ausländerregel der Saison zu brechen? */
export function aiForeignRoom(g: Game, club: Club, p: Player, drop?: Player): boolean {
  return freeClub(g, club) || quotaRoom(squad(g, club), p, quotaYear(g), drop);
}

/** Darf der KI-Verein `p` abgeben (ab 2006: nicht unter zwölf Einheimische)? */
export function aiCanLose(g: Game, club: Club, p: Player): boolean {
  return freeClub(g, club) || quotaCanLose(squad(g, club), p, quotaYear(g));
}

/** Probe: ein Nicht-Europäer ohne Stationen im Land (zählt in jeder Epoche als Ausländer). */
const PROBE = { id: '_quota_probe', nationality: 'BRA', history: { stations: [] } } as unknown as Player;
/** Kein Platz mehr für einen weiteren Ausländer → neu erzeugte Spieler kommen aus dem Inland. */
export function aiForeignFull(g: Game, club: Club): boolean {
  return !aiForeignRoom(g, club, PROBE);
}

/** Erzeugter Spieler wird Einheimischer (Name/Gesicht/Herkunft fest aus der ID). */
function domesticate(p: Player, year: number): void {
  const o = ORIGINS[getHomeOrigin() ?? 'ger'] ?? ORIGINS.ger;
  const n = nameAndFace(o, mulberry32(hashSeed(`${p.id}|dom`)), year - p.age, p.id);
  Object.assign(p, { origin: o.id, nationality: originNat(o, year, p.id), face: n.face, firstName: n.firstName, lastName: n.lastName, fullName: `${n.firstName} ${n.lastName}`.trim() });
  if (n.birthName) p.birthName = n.birthName; else delete p.birthName;
  delete (p as Player & { nationality2?: string }).nationality2;
}

/**
 * Startkader-Erzeugung (newGame.ts, Aufsteiger ohne Weltkader in season.ts): Erzeugte Spieler
 * (ID `<verein>_p<n>`) über der Ausländerquote der Saison werden Einheimische – die Stärksten
 * bleiben Ausländer, niemand wird gelöscht. Starspieler und Weltspieler bleiben unberührt.
 * Eigener Verein unverändert. Rückgabe: Zahl der geänderten Spieler.
 */
export function fitStartSquads(g: Game, clubs: Club[], year = quotaYear(g)): number {
  let n = 0;
  for (const c of clubs) {
    if (freeClub(g, c) || c.guest) continue;
    const sq = squad(g, c).sort((a, b) => b.overall - a.overall);
    for (const p of quotaSplit(sq, sq.length, year, (x) => x).rest) {
      if (!p.id.startsWith(`${c.id}_p`) || !/_p\d+$/.test(p.id)) continue;
      domesticate(p, year);
      n++;
    }
  }
  return n;
}
