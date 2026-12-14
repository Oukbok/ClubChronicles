// =============================================================================
// Ganzes Set wie angezogen (Wunsch Pascal 14.12.2026): Trikot, darunter die Hose (vom Trikotsaum
// überdeckt), darunter mit Kniespalt die Stutzen. Hose und Stutzen kommen aus den Studio-Vorlagen
// (data/kitBottoms.ts) und tragen zum Trikot passende Muster. Ohne WebGL: gezeichnete Ersatzteile.
// =============================================================================
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { KitBuild } from '../../data/kitEra';
import { BOTTOM_GEOMETRY, bottomSpecs, type BottomSpec } from '../../data/kitBottoms';
import { kitKey } from '../../data/kits';
import type { KitSpec } from '../../data/kits';
import { cachedKit, kitCanvas, kitPixels } from './kitRenderer';
import { KitShorts, KitSocks } from './KitBottoms';

/** Hose oder Stutzen als quadratisches Bild (gleiche Pixelstufen wie die Trikots). */
export function KitPart({ spec, size, fallback }: { spec: BottomSpec; size: number; fallback: ReactNode }) {
  const key = kitKey(spec as unknown as KitSpec);
  const s = useMemo(() => spec, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  const px = kitPixels(size);
  const ref = useRef<HTMLCanvasElement | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let alive = true;
    const paint = (cv: HTMLCanvasElement) => {
      const el = ref.current;
      const x = el?.getContext('2d');
      if (!el || !x) return;
      if (el.width !== px) { el.width = px; el.height = px; }
      x.clearRect(0, 0, px, px);
      x.drawImage(cv, 0, 0, px, px);
    };
    const hit = cachedKit(s, null, px);
    if (hit) { paint(hit); return; }
    kitCanvas(s, null, px).then((cv) => { if (!alive) return; if (cv) paint(cv); else setFailed(true); });
    return () => { alive = false; };
  }, [s, px]);
  if (failed) return <>{fallback}</>;
  return <canvas ref={ref} width={px} height={px} style={{ width: size, height: size }} aria-hidden />;
}

/** Maße des Sets in Trikotbreiten (S = Kantenlänge des Trikotbilds). */
export const OUTFIT = {
  shorts: 0.78,   // Kantenlänge der Hosen-Vorlage
  shortsTop: 0.9, // Oberkante Bund (vom Trikotsaum überdeckt)
  socks: 0.92,    // Kantenlänge der Stutzen-Vorlage
  knee: 1.5,      // Oberkante Stutzen
  height: 2.26,   // ganze Höhe
};

/** Trikot (als Kind, Größe `size`) mit passender Hose und Stutzen darunter. */
export function KitOutfit({ b, size, children }: { b: KitBuild; size: number; children: ReactNode }) {
  const { shorts, socks } = useMemo(() => bottomSpecs(b), [b]);
  const gs = BOTTOM_GEOMETRY[shorts.cut], gk = BOTTOM_GEOMETRY[socks.cut];
  const Ss = Math.round(size * OUTFIT.shorts), Sk = Math.round(size * OUTFIT.socks);
  const shortsY = size * OUTFIT.shortsTop - gs.top * Ss;
  const socksY = size * OUTFIT.knee - gk.top * Sk;
  return (
    <div className="ko-set" style={{ width: size, height: Math.round(size * OUTFIT.height) }}>
      <div className="ko-part" style={{ left: (size - Sk) / 2, top: socksY }}>
        <KitPart spec={socks} size={Sk} fallback={<KitSocks b={b} height={Math.round(Sk * 0.8)} />} />
      </div>
      <div className="ko-part" style={{ left: (size - Ss) / 2, top: shortsY }}>
        <KitPart spec={shorts} size={Ss} fallback={<KitShorts b={b} width={Math.round(Ss * 0.7)} />} />
      </div>
      <div className="ko-part ko-shirt" style={{ left: 0, top: 0, width: size, height: size }}>{children}</div>
    </div>
  );
}
