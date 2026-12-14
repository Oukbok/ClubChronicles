// Wege auf dem Vorplatz (Wunsch Pascal 14.12.2026: Figuren gehen auf Wegen, nicht durch Gebäude).
// Der Rundweg läuft im festen Abstand D um das Stadion (gleiche Form wie der Vorplatz: gerade Seiten,
// runde Ecken), zwischen Pflanzbeeten und Baumreihe. Lage auf dem Weg = Strecke s in Metern. Ohne DOM.
import type { P } from './acc';
import type { Dim } from './layout';
import { ringOf } from './hull';

export function promenade(dim: Dim, D: number) {
  const ring = ringOf(dim, D), total = ring.total, wrap = (s: number) => ((s % total) + total) % total;
  /** Punkt zur Strecke s. */
  const at = (s: number): P => { const f = ring.at(wrap(s)); return [f.x + f.nx * D, f.y + f.ny * D]; };
  /** Strecke des nächstgelegenen Punkts auf dem Weg (auf einen Meter genau). */
  const of = ([x, y]: P): number => {
    let best = 0, bd = Infinity;
    for (let s = 0; s < total; s += 1) { const p = at(s), d = (p[0] - x) ** 2 + (p[1] - y) ** 2; if (d < bd) { bd = d; best = s; } }
    return best;
  };
  /** Punkte des kürzeren Wegs von a nach b über den Rundweg, alle paar Meter einer (folgt den runden Ecken). */
  const route = (a: P, b: P, step = 5): P[] => {
    const s0 = of(a), s1 = of(b), fwd = wrap(s1 - s0), dir = fwd <= total / 2 ? 1 : -1, len = dir > 0 ? fwd : total - fwd, n = Math.max(1, Math.ceil(len / step));
    return Array.from({ length: n + 1 }, (_, i) => at(s0 + (dir * len * i) / n));
  };
  return { at, of, route, total };
}
