// =============================================================================
// STADION ALS RING VON OBEN (Wunsch Pascal 17.12.2026: Tribünen sollen ineinander
// übergehen statt einzelner Kästen). Gemeinsame Form für die kleinen Pläne im
// Planer (Orte der Anzeigen, Fankurve/Gästeblock), wie der Grundriss der
// Tribünenauswahl (StandPicker.tsx): vier Geraden und vier Kurven als Viertelkreise,
// lückenlos aneinander. Norden links, Haupttribüne unten – wie in der Szene.
// =============================================================================
import type { StandId } from '../../../types';

export interface Ring {
  /** Pfad je Tribüne (Reihenfolge im Ring wie StandId: haupt, ecke1 NW, tor1 N, ecke2 NO, gegen, ecke3 SO, tor2 S, ecke4 SW). */
  seg: Record<StandId, string>;
  /** Mitte jeder Tribüne (für Beschriftung und Marken). */
  mid: Record<StandId, [number, number]>;
  /** Spielfeld innen. */
  pitch: { x: number; y: number; w: number; h: number };
}

const f = (v: number) => v.toFixed(1);
/** Ring im Rechteck x0…x1 × y0…y1, Tribünentiefe t, äußerer Kurvenradius r (> t), Abstand Feld–Tribüne gap. */
export function stadiumRing(x0: number, y0: number, x1: number, y1: number, t: number, r: number, gap = 6): Ring {
  const ri = r - t;
  const c = { nw: [x0 + r, y1 - r], ne: [x0 + r, y0 + r], se: [x1 - r, y0 + r], sw: [x1 - r, y1 - r] } as const;
  const p = (cx: number, cy: number, rad: number, a: number) => `${f(cx + rad * Math.cos(a))} ${f(cy + rad * Math.sin(a))}`;
  const quarter = ([cx, cy]: readonly [number, number], a0: number) => {
    const a1 = a0 + Math.PI / 2;
    return `M${p(cx, cy, r, a0)} A${r} ${r} 0 0 1 ${p(cx, cy, r, a1)} L${p(cx, cy, ri, a1)} A${ri} ${ri} 0 0 0 ${p(cx, cy, ri, a0)} Z`;
  };
  const diag = (r + ri) / 2 * Math.SQRT1_2;
  const PI = Math.PI;
  return {
    seg: {
      haupt: `M${x0 + r} ${y1 - t} H${x1 - r} V${y1} H${x0 + r} Z`,
      ecke1: quarter(c.nw, PI / 2),
      tor1: `M${x0} ${y0 + r} H${x0 + t} V${y1 - r} H${x0} Z`,
      ecke2: quarter(c.ne, PI),
      gegen: `M${x0 + r} ${y0} H${x1 - r} V${y0 + t} H${x0 + r} Z`,
      ecke3: quarter(c.se, -PI / 2),
      tor2: `M${x1 - t} ${y0 + r} H${x1} V${y1 - r} H${x1 - t} Z`,
      ecke4: quarter(c.sw, 0),
    },
    mid: {
      haupt: [(x0 + x1) / 2, y1 - t / 2], gegen: [(x0 + x1) / 2, y0 + t / 2],
      tor1: [x0 + t / 2, (y0 + y1) / 2], tor2: [x1 - t / 2, (y0 + y1) / 2],
      ecke1: [c.nw[0] - diag, c.nw[1] + diag], ecke2: [c.ne[0] - diag, c.ne[1] - diag],
      ecke3: [c.se[0] + diag, c.se[1] - diag], ecke4: [c.sw[0] + diag, c.sw[1] + diag],
    },
    pitch: { x: x0 + t + gap, y: y0 + t + gap, w: x1 - x0 - 2 * (t + gap), h: y1 - y0 - 2 * (t + gap) },
  };
}

/** Linien des Spielfelds (Mittellinie, Strafräume) als ein Pfad. */
export function pitchLines({ x, y, w, h }: Ring['pitch']): string {
  const bw = w * 0.11, by = y + h * 0.28, bh = h * 0.44;
  return `M${f(x + w / 2)} ${f(y)} V${f(y + h)} M${f(x)} ${f(by)} h${f(bw)} v${f(bh)} h${f(-bw)} M${f(x + w)} ${f(by)} h${f(-bw)} v${f(bh)} h${f(bw)}`;
}
