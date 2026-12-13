// =============================================================================
// BAUSTELLEN IM STADION (Wunsch Pascal 12/2026): Was vom laufenden Umbau zu
// sehen ist. Aus Blöcken, Bauprojekt und Datum entsteht je Block der Stand der
// Baustelle – für das 3D-Modell (src/stadium3d/sites.ts) und das Standbild.
//   • Alles gleichzeitig: jeder Block des Projekts ist eingerüstet (der Bestand
//     steht, gebaut wird im Betrieb).
//   • In Etappen: nur die laufende Etappe ist Baustelle; fertige Etappen stehen
//     schon im Stadion (game/stadiumBuild.ts), spätere sind noch offen.
//   • Abriss & Ausweichstadion: alles abgeräumt, der Neubau wächst Rang für Rang.
//   • Neubau des ganzen Stadions: erst die eine Hälfte (Nord, Gegengerade), dann
//     die andere – so bleibt wie in der Rechnung ein Teil der Plätze offen.
// Reine Rechenlogik ohne Wirkung auf das Spiel.
// =============================================================================
import type { BlockId, BlockProject, StadiumBlock } from '../types';

export interface BlockSite {
  /** scaffold = Bestand eingerüstet, rising = abgeräumt, der neue Block wächst. */
  kind: 'scaffold' | 'rising';
  /** Fortschritt 0–1. */
  progress: number;
  /** Ziel des Umbaus (für den wachsenden Rohbau). */
  target: StadiumBlock;
}
export interface SiteView { blocks: StadiumBlock[]; sites: Partial<Record<BlockId, BlockSite>> }

const day = (iso: string) => Date.parse(iso.slice(0, 10) + 'T00:00:00Z') / 86400000;
const frac = (from: string, to: string, today: string) => Math.max(0, Math.min(1, (day(today) - day(from)) / Math.max(1, day(to) - day(from))));
/** Erste Hälfte eines Neubaus: Nordseite und Gegengerade. */
const FIRST_HALF = new Set<BlockId>(['north_w', 'north_e', 'curve_nw', 'curve_ne', 'opp_n', 'opp_m', 'opp_s']);

/** Baustellen eines Stadions am Tag `today` und die Blöcke, wie sie gerade dastehen. */
export function siteView(blocks: StadiumBlock[], p: BlockProject | undefined, today: string): SiteView {
  if (!p) return { blocks, sites: {} };
  const targets = [p.target, ...(p.more ?? [])];
  const sites: SiteView['sites'] = {};
  const all = frac(p.startDate, p.finishDate, today);
  if (p.rebuild) {
    // Zwei Hälften nacheinander; die fertige erste Hälfte steht schon im neuen Zustand da
    const second = all >= 0.5;
    const shown = blocks.map((b) => (second && FIRST_HALF.has(b.id) ? targets.find((t) => t.id === b.id) ?? b : b));
    for (const t of targets) if (FIRST_HALF.has(t.id) !== second) sites[t.id] = { kind: 'rising', progress: second ? all * 2 - 1 : all * 2, target: t };
    return { blocks: shown, sites };
  }
  if (p.mode === 'stages' && p.stages?.length) {
    let from = p.startDate;
    for (const s of p.stages) {
      if (!s.done) { for (const id of s.ids) { const t = targets.find((x) => x.id === id); if (t) sites[id] = { kind: 'scaffold', progress: frac(from, s.finish, today), target: t }; } break; }
      from = s.finish;
    }
    return { blocks, sites };
  }
  // Nur Ausstattung (Platzhalter-Ziel = unveränderter Block): keine Baustelle an den Rängen
  const changed = targets.filter((t) => JSON.stringify(t) !== JSON.stringify(blocks.find((b) => b.id === t.id)));
  for (const t of changed) sites[t.id] = { kind: p.mode === 'away' ? 'rising' : 'scaffold', progress: all, target: t };
  return { blocks, sites };
}
