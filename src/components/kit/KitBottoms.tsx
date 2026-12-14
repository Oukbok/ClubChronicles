// =============================================================================
// Hose und Stutzen zum Studio-Trikot (Verein › Trikots, Trikotvorstellung).
// Flache, freigestellte Zeichnung mit leichter Schattierung wie die Trikot-Vorlagen;
// Länge und Weite der Hose je Epoche (KitEra.shorts), Ringel an den Stutzen je Epoche.
// Farben kommen aus dem Trikot (data/kitEra.ts kitBuild), Schattierung über Tokens --kt-shade-*.
// =============================================================================
import { useId } from 'react';
import type { KitBuild } from '../../data/kitEra';
import { luma } from '../../data/kits';

function dist(a: string, b: string): number { return Math.abs(luma(a) - luma(b)); }

/** Absetzfarbe für Streifen auf Hose/Stutzen: Zweitfarbe, Kragen oder Schriftfarbe. */
function trimOn(base: string, b: KitBuild): string {
  for (const c of [b.kit.secondary, b.kit.collar, b.kit.accent ?? '', b.ink]) if (c && dist(c, base) > 0.18) return c;
  return b.ink;
}

const LEN: Record<string, { len: number; flare: number }> = {
  'sehr kurz': { len: 64, flare: 4 },
  kurz: { len: 76, flare: 8 },
  'kurz und schmal': { len: 80, flare: 4 },
  knielang: { len: 102, flare: 10 },
  'lang und weit': { len: 112, flare: 18 },
};

function Shade({ id, dir = 'h' }: { id: string; dir?: 'h' | 'v' }) {
  return (
    <linearGradient id={id} x1="0" y1="0" x2={dir === 'h' ? '1' : '0'} y2={dir === 'h' ? '0' : '1'}>
      <stop offset="0" style={{ stopColor: 'var(--kt-shade-lo)' }} />
      <stop offset="0.28" style={{ stopColor: 'var(--kt-shade-hi)' }} />
      <stop offset="0.5" style={{ stopColor: 'var(--kt-shade-mid)' }} />
      <stop offset="0.72" style={{ stopColor: 'var(--kt-shade-hi)' }} />
      <stop offset="1" style={{ stopColor: 'var(--kt-shade-lo)' }} />
    </linearGradient>
  );
}

export function KitShorts({ b, width }: { b: KitBuild; width: number }) {
  const uid = useId().replace(/:/g, '');
  const { len, flare } = LEN[b.era.shorts] ?? LEN.kurz;
  const top = 14, hem = top + len, crotch = top + len * 0.52;
  const L = 34 - flare, R = 166 + flare;
  const body = `M34,${top} L166,${top} L${R},${hem} Q${R - 34},${hem + 6} 109,${hem + 2} Q102,${(crotch + hem) / 2} 100,${crotch} Q98,${(crotch + hem) / 2} 91,${hem + 2} Q${L + 34},${hem + 6} ${L},${hem} Z`;
  const stripe = trimOn(b.shorts, b);
  const sideStripe = b.trim === 'seitenteil' || b.trim === 'schulterband' || b.era.from === 1980;
  const H = hem + 10;
  return (
    <svg className="kb-bottom" viewBox={`0 0 200 ${H}`} width={width} height={(width * H) / 200} aria-hidden>
      <defs>
        <Shade id={`s${uid}`} />
        <clipPath id={`c${uid}`}><path d={body} /></clipPath>
      </defs>
      <path d={body} fill={b.shorts} />
      <g clipPath={`url(#c${uid})`}>
        {/* Bund */}
        <rect x="0" y={top} width="200" height="11" fill={b.shorts} />
        <rect x="0" y={top + 10} width="200" height="1.4" style={{ fill: 'var(--kt-shade-lo)' }} />
        {sideStripe && (
          <>
            <path d={`M30,${top} L${L - 4},${hem + 4} L${L + 9},${hem + 4} L43,${top} Z`} fill={stripe} />
            <path d={`M170,${top} L${R + 4},${hem + 4} L${R - 9},${hem + 4} L157,${top} Z`} fill={stripe} />
          </>
        )}
        {b.trim === 'paspel' && (
          <path d={`M${L},${hem - 3} Q${L + 34},${hem + 3} 106,${hem - 1} M94,${hem - 1} Q${R - 34},${hem + 3} ${R},${hem - 3}`}
            stroke={stripe} strokeWidth="3" fill="none" />
        )}
        <rect x="0" y="0" width="200" height={H} fill={`url(#s${uid})`} />
        <path d={`M100,${top + 11} L100,${crotch}`} style={{ stroke: 'var(--kt-shade-lo)' }} strokeWidth="1.2" />
      </g>
      <path d={body} fill="none" style={{ stroke: 'var(--kt-edge)' }} strokeWidth="1" />
    </svg>
  );
}

export function KitSocks({ b, height }: { b: KitBuild; height: number }) {
  const uid = useId().replace(/:/g, '');
  const sock = 'M14,4 L50,4 L51,46 C51,78 45,110 43,140 L43,162 C43,172 56,176 66,180 C74,184 72,196 62,196 L26,196 C17,196 13,188 13,178 L13,140 C11,110 13,78 13,46 Z';
  const stripe = trimOn(b.socks, b);
  // Ringel: 1970er/80er zwei Streifen, 1990er einer, danach schlichter Rand
  const rings = b.era.from < 1990 ? [20, 30] : b.era.from < 2000 ? [24] : [];
  const one = (dx: number, flip: boolean) => (
    <g transform={flip ? `translate(${dx + 80},0) scale(-1,1)` : `translate(${dx},0)`}>
      <path d={sock} fill={b.socks} />
      <g clipPath={`url(#c${uid})`}>
        <rect x="0" y="4" width="80" height="12" fill={stripe} opacity={rings.length ? 0 : 1} />
        {rings.map((y) => <rect key={y} x="0" y={y} width="80" height="5" fill={stripe} />)}
        <rect x="0" y="0" width="80" height="200" fill={`url(#s${uid})`} />
      </g>
      <path d={sock} fill="none" style={{ stroke: 'var(--kt-edge)' }} strokeWidth="1" />
    </g>
  );
  return (
    <svg className="kb-bottom" viewBox="0 0 170 200" width={(height * 170) / 200} height={height} aria-hidden>
      <defs>
        <Shade id={`s${uid}`} />
        <clipPath id={`c${uid}`}><path d={sock} /></clipPath>
      </defs>
      {one(0, true)}
      {one(86, false)}
    </svg>
  );
}
