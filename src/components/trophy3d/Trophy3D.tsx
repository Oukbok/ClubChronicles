// =============================================================================
// <Trophy3D>: ein Pokal in 3D, drehbar (Ziehen) und langsam selbst drehend – Vitrine, Gala.
// <TrophyStill>: derselbe Pokal als Standbild (Museum-Kacheln, viele auf einmal).
// three.js wird erst hier nachgeladen (trophy3d/viewer.ts, eigenes Stück im Build). Bis dahin
// und ohne WebGL steht `fallback` da (Foto bzw. Zeichnung).
// =============================================================================
import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { TrophyDesignId } from '../../trophy3d/designs';
import type { TrophyViewer } from '../../trophy3d/viewer';

const hasWebGL = (() => {
  let ok: boolean | null = null;
  return () => {
    if (ok == null) { try { const c = document.createElement('canvas'); ok = !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { ok = false; } }
    return ok;
  };
})();

export function Trophy3D({ design, year, fallback, className = '', spin = true, title }: { design: TrophyDesignId; year: number; fallback?: ReactNode; className?: string; spin?: boolean; title?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const viewer = useRef<TrophyViewer | null>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'error'>(() => (hasWebGL() ? 'loading' : 'error'));
  const want = useRef({ design, year });
  want.current = { design, year };

  useEffect(() => {
    if (!hasWebGL()) return;
    let dead = false;
    let ro: ResizeObserver | null = null;
    import('../../trophy3d/viewer').then(async ({ TrophyViewer }) => {
      if (dead || !canvas.current) return;
      const v = new TrophyViewer(canvas.current, { spin });
      viewer.current = v;
      ro = new ResizeObserver(() => v.resize());
      ro.observe(canvas.current);
      await v.show(want.current.design, want.current.year);
      if (!dead) setState('ready');
    }).catch(() => { if (!dead) setState('error'); });
    return () => { dead = true; ro?.disconnect(); viewer.current?.dispose(); viewer.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => { void viewer.current?.show(design, year); }, [design, year]);

  return (
    <div className={`t3d ${className}`} data-state={state} title={title} data-design={design}>
      {state !== 'error' && <canvas ref={canvas} className="t3d-canvas" />}
      {state !== 'ready' && fallback && <div className="t3d-fallback">{fallback}</div>}
    </div>
  );
}

export function TrophyStill({ design, year, fallback, className = '' }: { design: TrophyDesignId; year: number; fallback?: ReactNode; className?: string }) {
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => {
    if (!hasWebGL()) return;
    let dead = false;
    import('../../trophy3d/viewer').then(({ trophyStill }) => trophyStill(design, year)).then((s) => { if (!dead) setSrc(s); }).catch(() => {});
    return () => { dead = true; };
  }, [design, year]);
  return src ? <img className={`t3d-still ${className}`} src={src} alt="" data-design={design} /> : <>{fallback}</>;
}
