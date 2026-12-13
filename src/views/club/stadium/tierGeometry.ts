// =============================================================================
// RANG-GEOMETRIE FÜR DIE GEZEICHNETE GELÄNDE-ANSICHT (views/club/grounds/GroundsScene):
// Tiefe und Höhe der Ränge eines Blocks in Zeichen-Einheiten. Die Stadionseite
// selbst zeigt das 3D-Modell (src/stadium3d/, dort eigene Maße in Metern).
// =============================================================================
import type { StadiumBlock } from '../../../types';

/**
 * Blöcke ohne Rang (offene Ecke, fehlende Tribüne; engine/stadiumRules.ts) zeichnet die Szene als flache Stufe,
 * damit das kleine Stadion im Geländebild vollständig bleibt.
 */
export const drawable = (blocks: StadiumBlock[]): StadiumBlock[] => blocks.map((b) => (b.tiers.length ? b
  : { ...b, tiers: [{ seat: 'steh', rows: 2 }], roof: 'none', lounges: 0, vip: false, scoreboard: false }));

const RAKE = 0.55, DEPTH_PER_ROW = 0.19;
export interface TierGeo { v0: number; v1: number; zb: number; zt: number }
/** Geometrie der Ränge: Tiefe aus den Reihen, Rang über Rang mit Umgang/Logenband. */
export function tierGeometry(b: StadiumBlock): TierGeo[] {
  const out: TierGeo[] = [];
  let v = 0, z = 0.35;
  b.tiers.forEach((t, i) => {
    const dep = t.rows * DEPTH_PER_ROW;
    const band = i === 0 ? 0 : i === 1 && b.lounges > 0 ? 1.15 : 0.55;
    const zb = z + band;
    out.push({ v0: v, v1: v + dep, zb, zt: zb + dep * RAKE });
    v += dep + 0.25;
    z = zb + dep * RAKE;
  });
  return out;
}
