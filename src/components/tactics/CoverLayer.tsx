// =============================================================================
// Abwehr-Karte auf dem Taktikfeld (Wunsch Pascal 13.12.2026, Rechnung engine/defCover.ts):
// rot = Räume, die der Gegner mit seiner Aufstellung und Taktik bespielt; was die eigene Form gegen den Ball
// abdeckt, wird grün. Wo der Gegner Übergewicht behält, bleibt es rot – dort bekommt sein Angriff einen Bonus.
// Ebene `under` von `ShapePitch`. Wahl Pascal 13.12.2026: Mockup 01 „Wärmebild“ (defense-cover-mockups/).
// =============================================================================
import type { Grid } from '../../engine/defCover';
import { PITCH_BOX } from './ShapePitch';

const { X, Y } = PITCH_BOX;

export function CoverLayer({ cover, demand, rings }: {
  cover: Grid; demand: Grid;
  /** Gegenspieler (Lage auf unserem Feld) als feine rote Ringe. */
  rings?: readonly { x: number; y: number }[];
}) {
  let max = 0;
  for (const v of demand.v) if (v > max) max = v;
  const cw = 100 / cover.cols, ch = 100 / cover.rows;
  const cells = (fn: (d: number, v: number) => number, cls: string) => {
    const out = [];
    for (let r = 0; r < cover.rows; r++) for (let c = 0; c < cover.cols; c++) {
      const i = r * cover.cols + c;
      const a = fn(max ? demand.v[i] / max : 0, cover.v[i]);
      if (a < 0.02) continue;
      out.push(<rect key={`${cls}${i}`} x={X(c * cw)} y={Y(r * ch)} width={X((c + 1) * cw) - X(c * cw) + 0.05} height={Y((r + 1) * ch) - Y(r * ch) + 0.05} className={cls} fillOpacity={Math.min(0.85, a)} />);
    }
    return out;
  };
  // Je Feld eine Farbe: rot, solange der Gegner dort Übergewicht hat, sonst grün; Deckkraft = wie oft er dort spielt
  const held = (v: number) => v >= HELD;
  return (
    <g className="cov">
      <defs><filter id="cov-blur" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation="1.3" /></filter></defs>
      <g filter="url(#cov-blur)">
        {cells((d, v) => (held(v) ? 0 : d * (0.75 + (HELD - v))), 'cov-red')}
        {cells((d, v) => (held(v) ? d * (0.3 + (v - HELD)) : 0), 'cov-green')}
      </g>
      {rings?.filter((p) => p.y > 40).map((p, i) => <circle key={`r${i}`} cx={X(p.x)} cy={Y(p.y)} r={1.6} className="cov-ring" />)}
    </g>
  );
}
/** Abdeckung, ab der ein Feld grün zählt. */
const HELD = 0.62;
