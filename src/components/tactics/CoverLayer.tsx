// =============================================================================
// Abwehr-Karte auf dem Taktikfeld (Wunsch Pascal 13.12.2026, Rechnung engine/defCover.ts):
// rot = Räume, die der Gegner mit seiner Aufstellung und Taktik bespielt; was die eigene Form gegen den Ball
// abdeckt, wird grün. Wo der Gegner Übergewicht behält, bleibt es rot – dort bekommt sein Angriff einen Bonus.
// Ebene `under` von `ShapePitch`. Varianten für die Mockups: heat · lanes · zones · steps.
// =============================================================================
import type { Grid, Lanes } from '../../engine/defCover';
import { LANE_X } from '../../engine/defCover';
import { PITCH_BOX } from './ShapePitch';

export type CoverStyle = 'heat' | 'lanes' | 'zones' | 'steps';
const { X, Y } = PITCH_BOX;

export function CoverLayer({ cover, demand, lanes, style, step = 2, rings }: {
  cover: Grid; demand: Grid; lanes: Lanes; style: CoverStyle;
  /** Nur Variante „steps“: 1 = nur der Gegner (rot), 2 = mit deiner Abwehr. */
  step?: 1 | 2;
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
  const ringEls = rings?.filter((p) => p.y > 40).map((p, i) => <circle key={`r${i}`} cx={X(p.x)} cy={Y(p.y)} r={1.6} className="cov-ring" />);

  if (style === 'heat' || style === 'steps') {
    const only = style === 'steps' && step === 1;
    // Je Feld eine Farbe: rot, solange der Gegner dort Übergewicht hat, sonst grün; Deckkraft = wie oft er dort spielt
    const held = (v: number) => v >= 0.62;
    return (
      <g className="cov">
        <defs><filter id="cov-blur" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation="1.3" /></filter></defs>
        <g filter="url(#cov-blur)">
          {cells((d, v) => (only ? d * 0.95 : held(v) ? 0 : d * (0.75 + (0.62 - v))), 'cov-red')}
          {!only && cells((d, v) => (held(v) ? d * (0.3 + (v - 0.62)) : 0), 'cov-green')}
        </g>
        {ringEls}
      </g>
    );
  }
  if (style === 'lanes') {
    const y0 = 42;
    return (
      <g className="cov">
        {[0, 1, 2].map((l) => {
          const red = lanes.red[l], share = lanes.p[l];
          const x0 = LANE_X[l], x1 = LANE_X[l + 1];
          return (
            <g key={l}>
              <rect x={X(x0) + 0.4} y={Y(y0)} width={X(x1) - X(x0) - 0.8} height={Y(100) - Y(y0)} rx={1}
                className={red > 0.27 ? 'cov-red' : 'cov-green'} fillOpacity={(red > 0.27 ? 0.4 : 0.22) + 0.5 * share} />
              <text x={(X(x0) + X(x1)) / 2} y={Y(y0) - 4.4} className="cov-lab">{Math.round(share * 100)} %</text>
              <text x={(X(x0) + X(x1)) / 2} y={Y(y0) - 1.8} className="cov-sub">{red > 0.33 ? 'offen' : red > 0.24 ? 'knapp' : 'gedeckt'}</text>
            </g>
          );
        })}
        {ringEls}
      </g>
    );
  }
  // Zonen 3 × 3 in der eigenen Hälfte
  const Ys = [40, 60, 80, 100];
  const tiles = [];
  for (let row = 0; row < 3; row++) for (let l = 0; l < 3; l++) {
    let d = 0, r = 0;
    for (let rr = 0; rr < cover.rows; rr++) {
      const y = (rr + 0.5) * ch;
      if (y < Ys[row] || y >= Ys[row + 1]) continue;
      for (let c = 0; c < cover.cols; c++) {
        const x = (c + 0.5) * cw;
        if (x < LANE_X[l] || x >= LANE_X[l + 1]) continue;
        const i = rr * cover.cols + c;
        d += demand.v[i]; r += demand.v[i] * (1 - cover.v[i]);
      }
    }
    const red = d ? r / d : 0, w = max ? d / (max * 40) : 0;
    const open = red > 0.27;
    tiles.push(
      <g key={`${row}${l}`}>
        <rect x={X(LANE_X[l]) + 0.35} y={Y(Ys[row]) + 0.35} width={X(LANE_X[l + 1]) - X(LANE_X[l]) - 0.7} height={Y(Ys[row + 1]) - Y(Ys[row]) - 0.7} rx={0.8}
          className={open ? 'cov-red' : 'cov-green'} fillOpacity={Math.min(0.7, (open ? 0.3 : 0.12) + w * (open ? 0.8 : 0.5))} />
        {w > 0.08 && <text x={(X(LANE_X[l]) + X(LANE_X[l + 1])) / 2} y={Y(Ys[row]) + 1.9} className="cov-sub">{open ? 'offen' : red > 0.2 ? 'knapp' : 'gedeckt'}</text>}
      </g>,
    );
  }
  return <g className="cov">{tiles}{ringEls}</g>;
}
