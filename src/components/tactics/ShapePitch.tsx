// =============================================================================
// Ruhiges Spielfeld mit Punkten (Taktik-Seite links, Taktikerstellung, Fenster je Anweisung;
// Mockups runde4/01, 05, 06): Spielermarker = Scheibe in der Farbe der Positionsgruppe wie PosBadge
// (Wahl Pascal 12.12.2026, player-marker-mockups/08), gegen den Ball blasser und gestrichelt; Kapitän
// „C“ oben rechts, verletzt rotes Kreuz unten rechts, Namen mit grünem Rand gegen die Feldlinien;
// Gegen den Ball überall dieselben Marker (mit Namen) wie mit Ball, ohne Linien (Wunsch Pascal 13.12.2026; `kind:
// 'against'` + `from` nur noch als Möglichkeit), Namen unter den Markern; Taktikseite: Hover zeigt die Spieler-Infokarte. Auf Wunsch dünne Linien von der Lage mit Ball zur Lage gegen den Ball, Positionskürzel im Punkt
// und Name darunter. Zeichenfläche 68 × 105 (Seitenverhältnis wie ein
// echtes Feld), skaliert ohne Verzerrung. Formen gegen den Ball: engine/defShape.ts.
// CSS `.shp-*` in 28-tactic-wizard.css.
// =============================================================================
import type { ReactNode } from 'react';
import type { Position, Tactics } from '../../types';
import type { Formation, FormationSlot } from '../../data/formations';
import { defFormationOf, mapShape, squeezeShape, type ShapeSpot } from '../../engine/defShape';
import { instructionState } from './instructions';
import { posGroupKey } from '../../ui/positionBadges';

export interface Dot { id: string; x: number; y: number; kind: 'with' | 'against'; pos?: Position; name?: string; from?: { x: number; y: number }; /** Kapitän, verletzt. */ cap?: boolean; inj?: boolean; /** false = Kürzel nur für die Farbe, nicht anzeigen. */ label?: boolean }

const W = 68, H = 105, PAD = 2.2;
const X = (x: number) => PAD + (x / 100) * (W - 2 * PAD);
const Y = (y: number) => PAD + (y / 100) * (H - 2 * PAD);

/** Form gegen den Ball für die Slots `slots` (eigene Form der Taktik oder `def`, Höhe aus Pressing/Linie). */
export function againstSpots(t: Tactics, year: number, slots: readonly FormationSlot[], def?: Formation | null): ShapeSpot[] {
  const st = instructionState(t, year);
  const d = def === undefined ? defFormationOf(t) : def;
  const base: ShapeSpot[] = d ? mapShape(slots, d) : slots.map((s) => ({ id: s.id, position: s.position, x: s.x, y: s.y }));
  return squeezeShape(base, st.pressing.i, st.line.i);
}

/** Feld-% → Zeichenfläche (für Ebenen wie die Abwehr-Karte). */
export const PITCH_BOX = { W, H, PAD, X, Y } as const;

export function ShapePitch({ dots, big = false, sel, onPick, hover, under, className = '' }: {
  dots: readonly Dot[]; big?: boolean; sel?: string | null; onPick?: (id: string) => void;
  /** Ebene zwischen Rasen und Markern (Abwehr-Karte `CoverLayer`). */
  under?: ReactNode;
  /** Ereignisse je Punkt (Taktikseite: Spieler-Infokarte beim Hover, `useDelayedPlayerCard`). */
  hover?: (id: string) => Record<string, unknown>; className?: string;
}) {
  const r = big ? 2.7 : 2.6;
  const L = { className: 'shp-line', fill: 'none' } as const;
  const lines = dots.filter((d) => d.from);
  return (
    <svg className={`shp ${big ? 'big' : 'mini'} ${className}`} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid meet">
      <rect width={W} height={H} rx="1.5" className="shp-grass-b" />
      {Array.from({ length: 10 }, (_, i) => (i % 2 ? <rect key={i} x={PAD} y={PAD + (i * (H - 2 * PAD)) / 10} width={W - 2 * PAD} height={(H - 2 * PAD) / 10} className="shp-grass-a" /> : null))}
      {under}
      <rect x={PAD} y={PAD} width={W - 2 * PAD} height={H - 2 * PAD} {...L} />
      <line x1={PAD} y1={H / 2} x2={W - PAD} y2={H / 2} {...L} />
      <circle cx={W / 2} cy={H / 2} r={8.5} {...L} />
      <rect x={X(21)} y={PAD} width={X(79) - X(21)} height={16} {...L} /><rect x={X(37)} y={PAD} width={X(63) - X(37)} height={5.5} {...L} />
      <rect x={X(21)} y={H - PAD - 16} width={X(79) - X(21)} height={16} {...L} /><rect x={X(37)} y={H - PAD - 5.5} width={X(63) - X(37)} height={5.5} {...L} />
      {lines.map((d) => <line key={`l${d.id}`} x1={X(d.from!.x)} y1={Y(d.from!.y)} x2={X(d.x)} y2={Y(d.y)} className="shp-move" />)}
      {/* Namen unter allen Markern: Marker liegen oben und verdecken im Zweifel lange Namen (Wunsch Pascal 13.12.2026) */}
      {big && dots.map((d) => d.name ? <text key={`n${d.kind}${d.id}`} x={X(d.x)} y={Y(d.y) + r + 1.2} className="shp-name">{d.name}</text> : null)}
      {dots.map((d) => {
        const cx = X(d.x), cy = Y(d.y), on = sel === d.id;
        const grp = posGroupKey(d.pos ?? '') ?? 'mid';
        const b = r * 0.78;
        return (
          <g key={`${d.kind}${d.id}`} className={`shp-dot ${d.kind} g-${grp}${on ? ' sel' : ''}${onPick ? ' pick' : ''}`} data-slot={d.id}
            onClick={onPick ? () => onPick(d.id) : undefined} role={onPick ? 'button' : undefined} aria-label={onPick ? d.name ?? d.pos : undefined}
            {...(hover ? hover(d.id) : {})}>
            {on && <circle cx={cx} cy={cy} r={r + 1.05} className="shp-halo" />}
            <circle cx={cx} cy={cy} r={r} className="shp-disc" />
            {big && d.pos && d.label !== false && <text x={cx} y={cy + 0.08} className="shp-pos">{d.pos}</text>}
            {big && d.cap && <g className="shp-cap"><circle cx={cx + b} cy={cy - b} r={1.05} /><text x={cx + b} y={cy - b + 0.08}>C</text></g>}
            {big && d.inj && <g className="shp-inj"><circle cx={cx + b} cy={cy + b} r={1.05} /><path d={`M${cx + b - 0.55},${cy + b}h1.1M${cx + b},${cy + b - 0.55}v1.1`} /></g>}
          </g>
        );
      })}
    </svg>
  );
}
