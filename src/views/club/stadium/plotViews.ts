// Gelände-Karte (engine/landMap.ts) → Grundstücke für das 3D-Modell (stadium3d/neighbourhood.ts).
import { LandPlot, LandState, clearProgress, statusOf } from '../../../engine/landMap';
import type { PlotView } from '../../../stadium3d/neighbourhood';

const SIDE = { south: 0, north: 1, west: 2, east: 3 } as const;

/** `levels` = Stufe je Einrichtung (Schlüssel wie in `LandState.sites`). */
export function plotViews(map: LandPlot[], st: LandState, today: string, levels: Record<string, number> = {}): PlotView[] {
  return map.map((p) => {
    const state = statusOf(st, p.id, today);
    const sites = Object.entries(st.sites).filter(([, s]) => s[p.id] > 0).map(([key, s]) => ({ key, level: levels[key] ?? 1, parcels: s[p.id] }));
    return { sites: state === 'built' ? sites : undefined, size: p.size, id: p.id, side: SIDE[p.side], u0: p.u0, u1: p.u1, v0: p.v0, v1: p.v1, kind: p.kind, state, progress: state === 'clearing' ? clearProgress(map, st, p.id, today) : undefined };
  });
}
