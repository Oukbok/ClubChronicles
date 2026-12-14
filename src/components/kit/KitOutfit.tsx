// =============================================================================
// Ganzes Set wie angezogen (Wunsch Pascal 14.12.2026): Trikot, darunter mit kleinem Abstand die
// Hose, darunter die Stutzen (nichts überlappt). Hose und Stutzen kommen aus den Studio-Vorlagen
// (data/kitBottoms.ts) und tragen zum Trikot passende Muster. Ohne WebGL: gezeichnete Ersatzteile.
// =============================================================================
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { KitBuild } from '../../data/kitEra';
import { BOTTOM_GEOMETRY, bottomSpecs, type BottomSpec } from '../../data/kitBottoms';
import { kitKey } from '../../data/kits';
import type { KitSpec } from '../../data/kits';
import { cachedKit, kitCanvas, kitPixels } from './kitRenderer';
import { KitShorts, KitSocks } from './KitBottoms';
import { CUT_GEOMETRY } from '../../data/kitStudio';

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

/** Maße des Sets in Trikotbreiten (W = Kantenlänge des Trikotbilds). Wunsch Pascal 14.12.2026: nach
 *  menschlichen Proportionen – Hose kräftig wie eine weite Sporthose (etwa 1,3 × Rumpf des Trikots), Stutzen
 *  über die Hüftbreite, Höhen Trikot : Hose : Stutzen ≈ 1 : 0,63 : 0,8; zwischen Trikot und Hose
 *  derselbe kleine Abstand wie zwischen Hose und Stutzen, nichts überlappt. */
export const OUTFIT = {
  shirt: 1,       // Kantenlänge des Trikotbilds
  shorts: 0.86,   // Kantenlänge der Hosen-Vorlage (Pascal: Hose größer)
  socks: 1,       // Kantenlänge der Stutzen-Vorlage
  gap: 0.033,     // Abstand Trikotsaum → Hose und Hose → Stutzen
  height: 2.48,   // ganze Höhe (längste Hose)
};

/** Trikot (Kind-Funktion mit der Trikotgröße) mit passender Hose und Stutzen darunter. */
export function KitOutfit({ b, size, children }: { b: KitBuild; size: number; children: (shirtSize: number) => ReactNode }) {
  const { shorts, socks } = useMemo(() => bottomSpecs(b), [b]);
  const gs = BOTTOM_GEOMETRY[shorts.cut], gk = BOTTOM_GEOMETRY[socks.cut];
  const St = Math.round(size * OUTFIT.shirt);
  const Ss = Math.round(size * OUTFIT.shorts), Sk = Math.round(size * OUTFIT.socks);
  const hem = St * CUT_GEOMETRY[b.kit.cut].hem;
  const shortsTop = hem + size * OUTFIT.gap;
  const shortsY = shortsTop - gs.top * Ss;
  const socksY = shortsY + gs.bottom * Ss + size * OUTFIT.gap - gk.top * Sk;
  return (
    <div className="ko-set" style={{ width: size, height: Math.round(size * OUTFIT.height) }}>
      <div className="ko-part ko-shirt" style={{ left: (size - St) / 2, top: 0, width: St, height: St }}>{children(St)}</div>
      <div className="ko-part" style={{ left: (size - Ss) / 2, top: shortsY }}>
        <KitPart spec={shorts} size={Ss} fallback={<KitShorts b={b} width={Math.round(Ss * 0.7)} />} />
      </div>
      <div className="ko-part" style={{ left: (size - Sk) / 2, top: socksY }}>
        <KitPart spec={socks} size={Sk} fallback={<KitSocks b={b} height={Math.round(Sk * 0.8)} />} />
      </div>
    </div>
  );
}
