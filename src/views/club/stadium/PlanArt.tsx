// =============================================================================
// LINIENZEICHNUNGEN FÜR DIE PLANER-KACHELN (Wunsch Pascal 15.12.2026): jede Wahl
// im Planer bekommt wie der Tribünenstil ein großes Symbol und kleine Vorschau-
// bilder zum Anklicken. Schlicht über currentColor, viewBox 120 × 64 wie StyleArt.
// Seit 15.12.2026 (Wahl 02) zeigen sie Bilder (seit 17.12.2026 aus dem 3D-Modell); die Zeichnung ist nur noch Ersatz.
// =============================================================================
import { useState, type ReactNode } from 'react';
import type { RoofType, SeatType } from '../../../types';
import type { CornerState, SpaceKind } from '../../../engine/stadiumRules';
import type { VipLevel } from '../../../engine/stadiumStands';

const svg = (body: ReactNode) => (
  <svg className="pt-art" viewBox="0 0 120 64" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{body}</svg>
);
const GROUND = <path d="M6 58 H114" />;

/** Bild der Wahl (Wahl Pascal 15.12.2026, Mockup 02 „große Fotokarten“): `images/stadium-planner/<datei>.webp`, 400 × 300
 *  auf hellgrauem Grund. Seit 17.12.2026 aus dem 3D-Modell statt KI-Bilder: je Kachel dasselbe Stadion mit fester Kamera,
 *  nur die Wahl ändert sich (`node tests/planner-previews.mjs`). Fehlt die Datei, bleibt die Linienzeichnung. */
export function Photo({ file, children }: { file: string; children: ReactNode }) {
  const [bad, setBad] = useState(false);
  if (bad) return <>{children}</>;
  return <img className="pt-photo" src={`assets/stadium-planner/${file}.webp`} alt="" draggable={false} onError={() => setBad(true)} />;
}

/** Platzart von der Seite: Steher am Wellenbrecher, Bänke, Schalensitze, gepolsterte Sitze, Sessel mit Tisch. */
export function SeatArt({ seat }: { seat: SeatType }) {
  const fig = (x: number) => <g key={x}><circle cx={x} cy="20" r="4" /><path d={`M${x} 24 V42 M${x} 42 L${x - 5} 58 M${x} 42 L${x + 5} 58 M${x} 30 L${x + 8} 36`} /></g>;
  const bench = (x: number) => <g key={x}><path d={`M${x} 42 H${x + 28}`} strokeWidth="3.4" /><path d={`M${x + 4} 42 V58 M${x + 24} 42 V58`} /></g>;
  const shell = (x: number) => <g key={x}><path d={`M${x - 10} 40 Q ${x} 47 ${x + 8} 40 Q ${x + 13} 30 ${x + 11} 20`} strokeWidth="2.8" /><path d={`M${x} 45 V58 M${x - 6} 58 H${x + 6}`} /></g>;
  const comfy = (x: number) => <g key={x}><rect x={x - 12} y="38" width="26" height="8" rx="3" /><rect x={x + 10} y="16" width="7" height="27" rx="3" /><path d={`M${x - 12} 31 H${x + 10} M${x - 8} 46 V58 M${x + 12} 46 V58`} /></g>;
  const p: Record<SeatType, ReactNode> = {
    steh: <>{GROUND}<path d="M8 36 H112 M14 36 V58 M106 36 V58" strokeWidth="2.6" />{[30, 52, 74, 96].map(fig)}</>,
    bank: <>{GROUND}{[8, 46, 84].map(bench)}</>,
    schale: <>{GROUND}{[18, 46, 74, 102].map(shell)}</>,
    komfort: <>{GROUND}{[22, 60, 98].map(comfy)}</>,
    business: <>{GROUND}<rect x="20" y="36" width="38" height="11" rx="4" /><rect x="54" y="10" width="11" height="37" rx="4" /><rect x="18" y="27" width="36" height="6" rx="3" />
      <path d="M28 47 V58 M58 47 V58 M80 32 H108 M94 32 V58 M86 58 H102" /><path d="M89 22 H97 L96 32 H90 Z" strokeWidth="1.6" /></>,
  };
  return <Photo file={`seat-${seat}`}>{svg(p[seat])}</Photo>;
}

/** Platzangebot: Sitzreihen von oben, eng = viele kleine Plätze dicht, großzügig = wenige mit Abstand. */
export function SpaceArt({ space }: { space: SpaceKind }) {
  const n = space === 'tight' ? 9 : space === 'normal' ? 7 : 5;
  const w = space === 'tight' ? 8 : space === 'normal' ? 9 : 11;
  const step = (100 - w) / (n - 1);
  const rows = [12, 28, 44].map((y) => Array.from({ length: n }, (_, i) => <rect key={`${y}-${i}`} x={10 + i * step} y={y} width={w} height={space === 'wide' ? 11 : 9} rx="1.6" strokeWidth="1.6" />));
  return <Photo file={`space-${space}`}>{svg(<>{rows}</>)}</Photo>;
}

/** Tribüne im Querschnitt (Feld links), Dach keins / teilweise / ganz. */
export function RoofArt({ roof }: { roof: RoofType }) {
  const steps = <path d="M26 58 V52 H40 V46 H54 V40 H68 V34 H82 V28 H96 V58" />;
  const p: Record<RoofType, ReactNode> = {
    none: <>{GROUND}{steps}</>,
    partial: <>{GROUND}{steps}<path d="M98 58 V12 M100 12 L66 18" /><path d="M98 22 L82 28" strokeWidth="1.4" /></>,
    full: <>{GROUND}{steps}<path d="M100 58 V10 M102 10 L18 18" /><path d="M100 20 L60 18" strokeWidth="1.4" /><path d="M18 18 V22" strokeWidth="1.4" /></>,
  };
  return <Photo file={`roof-${roof}`}>{svg(p[roof])}</Photo>;
}

/** Tribüne von vorn mit Glasband: kein VIP-Bereich, Mittelblock, ganze Länge. */
export function VipArt({ vip }: { vip: VipLevel }) {
  const band = (x: number, w: number) => <><rect x={x} y="30" width={w} height="11" strokeWidth="2" />
    <path d={Array.from({ length: Math.floor(w / 8) - 1 }, (_, i) => `M${x + (i + 1) * 8} 30 V41`).join(' ')} strokeWidth="1.1" /></>;
  return <Photo file={`vip-${vip}`}>{svg(<>
    <path d="M8 58 V14 H112 V58 Z" />
    <path d="M8 22 H112 M8 50 H112" strokeWidth="1.2" />
    {vip === 'none' && <path d="M8 36 H112" strokeWidth="1.2" />}
    {vip === 'mid' && <><path d="M8 36 H40 M80 36 H112" strokeWidth="1.2" />{band(40, 40)}</>}
    {vip === 'all' && band(12, 96)}
  </>)}</Photo>;
}

/** Kurve im Querschnitt: offen, niedrig, voll. */
export function CornerArt({ state }: { state: CornerState }) {
  const p: Record<CornerState, ReactNode> = {
    open: <>{GROUND}<path d="M26 58 V52 H44 V46 H62 V40 H80 V58" strokeDasharray="3 4" strokeWidth="1.6" /></>,
    low: <>{GROUND}<path d="M26 58 V52 H44 V46 H62 V40 H80 V58" /></>,
    full: <>{GROUND}<path d="M18 58 V52 H32 V46 H46 V40 H60 V34 H74 V28 H88 V22 H102 V58" /></>,
  };
  return <Photo file={`corner-${state}`}>{svg(p[state])}</Photo>;
}

/** Stehplätze hinter den Toren: Spielfeld von oben, Stehbereiche schraffiert. */
export function GoalStandArt({ n }: { n: 0 | 1 | 2 }) {
  const end = (x: number, on: boolean) => on
    ? <g key={x}><rect x={x} y="12" width="16" height="40" /><path d={`M${x} 20 L${x + 16} 12 M${x} 30 L${x + 16} 22 M${x} 40 L${x + 16} 32 M${x} 50 L${x + 16} 42`} strokeWidth="1.2" /></g>
    : <rect key={x} x={x} y="12" width="16" height="40" strokeDasharray="3 4" strokeWidth="1.4" />;
  return <Photo file={`goal-${n}`}>{svg(<>
    <rect x="32" y="12" width="56" height="40" /><path d="M60 12 V52" strokeWidth="1.2" /><circle cx="60" cy="32" r="6" strokeWidth="1.2" />
    {end(10, n >= 1)}{end(94, n >= 2)}
  </>)}</Photo>;
}

/** Bauzeit als kleines Vorschaubild: Jahrzehnt in Schrift. */
export const EpochChip = ({ name }: { name: string }) => <span className="pt-chip-txt">{name}</span>;
