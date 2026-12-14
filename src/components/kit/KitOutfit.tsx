// =============================================================================
// Ganzes Set (Wahl Pascal 14.12.2026, Mockup 02): Trikot groß links, rechts daneben Hose und
// Stutzen untereinander (nichts überlappt). Hose und Stutzen kommen aus den Studio-Vorlagen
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

/** Maße des Sets in Trikotbreiten (S = Kantenlänge des Trikotbilds). Wahl Pascal 14.12.2026 (Mockup 02):
 *  Trikot groß links, rechts daneben Hose und Stutzen untereinander, mit kleinem Abstand, nichts überlappt.
 *  Hose und Stutzen zusammen etwa so hoch wie das Trikot. */
export const OUTFIT = {
  shorts: 0.6,    // Kantenlänge der Hosen-Vorlage
  socks: 0.66,    // Kantenlänge der Stutzen-Vorlage
  gap: 0.03,      // Abstand Hose → Stutzen
  colGap: 0.04,   // Abstand Trikot → Spalte mit Hose und Stutzen
  width: 1.7,     // ganze Breite
  caption: 26,    // Platz für die Beschriftungen (px)
};

/** Trikot (Kind-Funktion mit der Trikotgröße) links, Hose und Stutzen rechts daneben. */
export function KitOutfit({ b, size, captions, children }: {
  b: KitBuild; size: number; captions?: [ReactNode, ReactNode]; children: (shirtSize: number) => ReactNode;
}) {
  const { shorts, socks } = useMemo(() => bottomSpecs(b), [b]);
  const gs = BOTTOM_GEOMETRY[shorts.cut], gk = BOTTOM_GEOMETRY[socks.cut];
  const S = size;
  const Ss = Math.round(S * OUTFIT.shorts), Sk = Math.round(S * OUTFIT.socks);
  const geo = CUT_GEOMETRY[b.kit.cut];
  // Spalte rechts: sichtbare Höhe von Hose + Abstand + Stutzen, mittig zum Trikot
  const colH = (gs.bottom - gs.top) * Ss + S * OUTFIT.gap + (gk.bottom - gk.top) * Sk;
  const colTop = (geo.top + geo.hem) / 2 * S - colH / 2;
  const colX = S * (1 + OUTFIT.colGap), colW = Math.max(Ss, Sk);
  const shortsY = colTop - gs.top * Ss;
  const socksY = shortsY + gs.bottom * Ss + S * OUTFIT.gap - gk.top * Sk;
  const capY = Math.max(S * geo.hem, socksY + gk.bottom * Sk) + 8;
  return (
    <div className="ko-set" style={{ width: Math.round(S * OUTFIT.width), height: Math.round(capY + (captions ? OUTFIT.caption : 0)) }}>
      <div className="ko-part ko-shirt" style={{ left: 0, top: 0, width: S, height: S }}>{children(S)}</div>
      <div className="ko-part" style={{ left: colX + (colW - Ss) / 2, top: shortsY }}>
        <KitPart spec={shorts} size={Ss} fallback={<KitShorts b={b} width={Math.round(Ss * 0.7)} />} />
      </div>
      <div className="ko-part" style={{ left: colX + (colW - Sk) / 2, top: socksY }}>
        <KitPart spec={socks} size={Sk} fallback={<KitSocks b={b} height={Math.round(Sk * 0.8)} />} />
      </div>
      {captions && <>
        <div className="ko-cap" style={{ left: 0, top: capY, width: S }}>{captions[0]}</div>
        <div className="ko-cap" style={{ left: colX, top: capY, width: colW }}>{captions[1]}</div>
      </>}
    </div>
  );
}
